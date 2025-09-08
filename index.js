const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion } = require("mongodb");
require("dotenv").config();
const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.twbtqfo.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    await client.connect();

    const usersCollections = client.db("faithfulWords").collection("users");

    app.post("/users", async (req, res) => {
      const user = req.body;
      const existing = await usersCollection.findOne({ email: user.email });
      if (existing) return res.send({ message: "User already exists" });

      const result = await usersCollection.insertOne({
        ...user,
        role: "user",
      });
      res.send(result);
    });

    const auth = (req, res, next) => {
      const token = req.header("Authorization")?.replace("Bearer ", "");
      if (!token)
        return res
          .status(401)
          .send({ message: "No token, authorization denied" });

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
      } catch (err) {
        res.status(401).send({ message: "Token is not valid" });
      }
    };

    const adminOnly = (req, res, next) => {
      if (req.user.role !== "admin")
        return res.status(403).send({ message: "Admin access required" });
      next();
    };

    // Register
    app.post("/register", async (req, res) => {
      try {
        const { name, email, password } = req.body;
        const existing = await usersCollection.findOne({ email });
        if (existing)
          return res.status(400).send({ message: "User already exists" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await usersCollection.insertOne({
          name,
          email,
          password: hashedPassword,
          role: "user",
        });

        const token = jwt.sign(
          { id: result.insertedId, role: "user" },
          process.env.JWT_SECRET,
          { expiresIn: "1d" }
        );
        res.send({ token });
      } catch (err) {
        res.status(500).send({ message: err.message });
      }
    });

    // Login
    app.post("/login", async (req, res) => {
      try {
        const { email, password } = req.body;
        const user = await usersCollection.findOne({ email });
        if (!user)
          return res.status(400).send({ message: "Invalid credentials" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch)
          return res.status(400).send({ message: "Invalid credentials" });

        const token = jwt.sign(
          { id: user._id, role: user.role },
          process.env.JWT_SECRET,
          { expiresIn: "1d" }
        );
        res.send({ token });
      } catch (err) {
        res.status(500).send({ message: err.message });
      }
    });

    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Faithful Words server is running");
});

app.listen(port, () => {
  console.log("Faithful Words is running on port:", port);
});

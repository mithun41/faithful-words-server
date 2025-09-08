const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion } = require("mongodb");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// MongoDB URI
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
    // await client.connect();
    const usersCollection = client.db("faithfulWords").collection("users");
    const quotesCollection = client.db("faithfulWords").collection("quotes");

    app.post("/users", async (req, res) => {
      try {
        const { name, email, firebaseUid } = req.body;

        const existing = await usersCollection.findOne({ email });
        if (existing) {
          return res.send({ message: "User already exists" });
        }

        const result = await usersCollection.insertOne({
          name,
          email,
          firebaseUid,
          role: "user",
        });

        res.send(result);
      } catch (err) {
        res.status(500).send({ message: err.message });
      }
    });

    app.get("/users/:uid", async (req, res) => {
      try {
        const uid = req.params.uid;
        const user = await usersCollection.findOne({ firebaseUid: uid });
        res.send(user);
      } catch (err) {
        res.status(500).send({ message: err.message });
      }
    });

    app.post("/quotes", async (req, res) => {
      try {
        const { quote, author, userId, approved } = req.body;
        if (!quote) return res.status(400).send({ message: "Quote required" });

        const result = await quotesCollection.insertOne({
          quote,
          author: author || "Anonymous",
          userId,
          approved: false,
          createdAt: new Date(),
        });

        res.send({ message: "Quote submitted", quoteId: result.insertedId });
      } catch (err) {
        res.status(500).send({ message: err.message });
      }
    });
    app.get("/quotes", async (req, res) => {
      try {
        const quotes = await quotesCollection
          .find({ approved: true })
          .sort({ createdAt: -1 }) // latest first
          .toArray();
        res.send(quotes);
      } catch (err) {
        res.status(500).send({ message: err.message });
      }
    });

    app.get("/quotes/pending", async (req, res) => {
      try {
        const quotes = await quotesCollection
          .find({ approved: false })
          .sort({ createdAt: -1 })
          .toArray();
        res.send(quotes);
      } catch (err) {
        res.status(500).send({ message: err.message });
      }
    });

    app.patch("/quotes/approve/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const ObjectId = require("mongodb").ObjectId;
        const result = await quotesCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: { approved: true } }
        );
        res.send({
          message: "Quote approved",
          modifiedCount: result.modifiedCount,
        });
      } catch (err) {
        res.status(500).send({ message: err.message });
      }
    });

    // DELETE a quote
    app.delete("/quotes/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const ObjectId = require("mongodb").ObjectId;
        const result = await quotesCollection.deleteOne({
          _id: new ObjectId(id),
        });
        res.send({
          message: "Quote deleted",
          deletedCount: result.deletedCount,
        });
      } catch (err) {
        res.status(500).send({ message: err.message });
      }
    });

    app.get("/users/email/:email", async (req, res) => {
      try {
        const email = req.params.email;
        const user = await usersCollection.findOne({ email });
        if (!user) return res.status(404).send({ message: "User not found" });
        res.send(user);
      } catch (err) {
        res.status(500).send({ message: err.message });
      }
    });

    console.log("Connected to MongoDB ✅");
  } catch (err) {
    console.error(err);
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Faithful Words server is running ✅");
});

app.listen(port, () => {
  console.log("Faithful Words is running on port:", port);
});

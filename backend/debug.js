const { MongoClient } = require("mongodb");
const { GoogleGenAI } = require("@google/genai");
const dns = require("dns");

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const client = new MongoClient(process.env.MONGODB_URI);
const col = client.db("rag").collection("pdf chunks");

async function debug(documentId) {
  await client.connect();

  await col.updateMany({ file: { $exists: true } }, { $rename: { file: "documentId" } });

  console.log("collections:", (await db.listCollections().toArray()).map(c => c.name));
  console.log("total docs:", await col.countDocuments());
  console.log("docs for this id:", await col.countDocuments({ documentId }), "| id passed:", documentId);

  const d = await col.findOne({}, { projection: { embedding: 0 } });
  console.log(d);
  console.log(JSON.stringify(await col.listSearchIndexes().toArray(), null, 2));
}

debug("c4745af3-d1e9-47be-970a-c12368588011")
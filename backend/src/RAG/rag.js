const { MongoClient } = require("mongodb");
const { GoogleGenAI } = require("@google/genai");
const dns = require("dns");

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const client = new MongoClient(process.env.MONGODB_URI);
const col = client.db("rag").collection("pdf chunks");

async function embed(text) {
  const res = await ai.models.embedContent({
    model: "gemini-embedding-2",
    contents: text,
  });
  return res.embeddings[0].values;
}

async function ask(question, documentId) {
  // 1. Retrieve
  const results = await col.aggregate([
    {
      $vectorSearch: {
        index: "vector_index",
        path: "embedding",
        queryVector: await embed(question),
        numCandidates: 50,
        limit: 8,
        filter: { documentId },
      },
    },
    { $project: { _id: 0, page: 1, text: 1, score: { $meta: "vectorSearchScore" } } },
  ]).toArray();
  const context = results.map(r => `[Page ${r.page}]\n${r.text}`).join("\n\n");

  // 2. Augment: build the prompt
  const prompt = `Answer only from the context. The question can be in Hinglish, so understand it first, then answer in 1 or 2 English sentences. After the answer, list the pages you used, like (page 1). If the answer isn't there, say "I don't know".
Context: ${context}
Question: ${question}`;

  // 3. Generate
  const res = await ai.interactions.create({
    model: "gemini-3.5-flash-lite",
    input: prompt,
  });
  return { answer: res.output_text, sources: [...new Set(results.map(r => r.page))] };
}

module.exports = { ask };
const { extractText, getDocumentProxy } = require("unpdf");
const { MongoClient } = require("mongodb");
const { GoogleGenAI } = require("@google/genai");
const dns = require("dns");

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const extractTextFromPDF = async (url) => {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.error(`Download failed with status ${res.status}`);
      return null;
    }
    const pdf = await getDocumentProxy(new Uint8Array(await res.arrayBuffer()));
    const { text } = await extractText(pdf, { mergePages: false });
    return text;
  } catch (error) {
    console.error(error);
  }
}

const chunkPages = function (pages, size = 500, overlap = 100) {
  const chunks = [];
  for (const { page, content } of pages) {
    const text = content.trim();
    for (let i = 0; i < text.length; i += size - overlap) {
      chunks.push({ page, text: text.slice(i, i + size) });
      if (i + size >= text.length) break;
    }
  }
  return chunks;
};

const extractChunksAndEmbed = async (url) => {
  const text = await extractTextFromPDF(url);
  const pages = text.map((content, i) => ({ page: i + 1, content }));
  const chunks = chunkPages(pages);

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const client = new MongoClient(process.env.MONGODB_URI);

  try {
    const col = client.db("rag").collection("pdf chunks");
    await col.deleteMany({ file: "syllabus.pdf" });

    for (const chunk of chunks) {
      const res = await ai.models.embedContent({
        model: "gemini-embedding-2",
        contents: chunk.text,
      });
      await col.insertOne({
        file: "syllabus.pdf",
        page: chunk.page,
        text: chunk.text,
        embedding: res.embeddings[0].values,
      });
    }

    console.log("Stored", chunks.length, "chunks");

    await col.createSearchIndex({
      name: "vector_index",
      type: "vectorSearch",
      definition: {
        fields: [
          { type: "vector", path: "embedding", numDimensions: 3072, similarity: "cosine" },
        ],
      },
    });
  } finally {
    await client.close();
  }
};

module.exports = { extractChunksAndEmbed };
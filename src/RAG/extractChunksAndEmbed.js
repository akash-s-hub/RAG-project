const { extractText, getDocumentProxy } = require("unpdf");
const { MongoClient } = require("mongodb");
const { GoogleGenAI } = require("@google/genai");
const dns = require("dns");

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const extractTextFromPDF = async (url) => {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Download failed with status ${res.status}`);

    const pdf = await getDocumentProxy(new Uint8Array(await res.arrayBuffer()));
    const { text } = await extractText(pdf, { mergePages: false });
    return text;
  } catch (error) {
    console.error("Error reading PDF:", error);
    throw error;
  }
};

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

const extractChunksAndEmbed = async (url, onProgress = () => { }) => {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const client = new MongoClient(process.env.MONGODB_URI);

  try {
    onProgress({ stage: "chunking" });
    const text = await extractTextFromPDF(url);
    const pages = text.map((content, i) => ({ page: i + 1, content }));
    const chunks = chunkPages(pages);
    if (chunks.length === 0) throw new Error("No text found in PDF");

    const col = client.db("rag").collection("pdf chunks");
    const documentId = crypto.randomUUID();
    const docs = [];

    for (const chunk of chunks) {
      const res = await ai.models.embedContent({
        model: "gemini-embedding-2",
        contents: chunk.text,
      });
      docs.push({
        documentId,
        page: chunk.page,
        text: chunk.text,
        embedding: res.embeddings[0].values,
      });
      onProgress({ stage: "embedding", done: docs.length, total: chunks.length });
    }

    onProgress({ stage: "saving in db" });
    await col.insertMany(docs);
    console.log("Stored", docs.length, "chunks");
    return documentId;
  } catch (error) {
    console.error("Error in extractChunksAndEmbed:", error);
    throw error;
  } finally {
    await client.close();
  }
};

module.exports = { extractChunksAndEmbed };
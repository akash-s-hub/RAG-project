const { uploadToCloudinary } = require("../services/cloudinary.service");
const { ask } = require("../RAG/rag");
const { extractChunksAndEmbed } = require("../RAG/extractChunksAndEmbed")
const db = require("../db");

const askQuery = async (req, res) => {
  const { question, documentId } = req.body ?? {};
  if (!question || !documentId)
    return res.status(400).json({
      success: false,
      message: "question and documentId are required",
    });
  try {
    const ownerId = req.get("x-user-id");
    const document = await db.collection("documents").findOne({ documentId, ownerId });
    if (!ownerId || !document)
      return res.status(404).json({
        success: false,
        message: "document not found",
      });
    const result = await ask(question, documentId);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    console.error("error in /ask", err);
    return res.status(500).json({
      success: false,
      message: "Api error",
    });
  }
}

const uploadFile = async (req, res) => {
  if (!req.file)
    return res.status(400).json({ message: "file is required" });

  const ownerId = req.get("x-user-id");
  if (!ownerId)
    return res.status(400).json({ message: "user id is required" });

  res.setHeader("Content-Type", "application/x-ndjson"); // one JSON per line
  res.setHeader("Cache-Control", "no-cache");
  const send = (data) => res.write(JSON.stringify(data) + "\n");

  try {
    send({ stage: "saving" });
    const resultCloudinary = await uploadToCloudinary(req.file);
    const documentId = await extractChunksAndEmbed(resultCloudinary.secure_url, send);
    await db.collection("documents").insertOne({
      documentId,
      ownerId,
      fileName: req.file.originalname,
      url: resultCloudinary.secure_url,
      createdAt: new Date(),
    });
    send({ stage: "done", documentId, cloudinary_url: resultCloudinary.secure_url });
  } catch (error) {
    console.error("error in /upload", error);
    send({ stage: "error", message: "error uploading file" });
  } finally {
    res.end();
  }
};

const listDocuments = async (req, res) => {
  const ownerId = req.get("x-user-id");
  if (!ownerId)
    return res.status(400).json({ message: "user id is required" });
  try {
    const documents = await db.collection("documents").find({ ownerId }).toArray();
    return res.status(200).json({ documents });
  } catch (err) {
    console.error("error in /documents", err);
    return res.status(500).json({ message: "Api error" });
  }
};

module.exports = { askQuery, uploadFile, listDocuments };
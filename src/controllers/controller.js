const { uploadToCloudinary } = require("../services/cloudinary.service");
const { ask } = require("../RAG/rag");
const { extractChunksAndEmbed } = require("../RAG/extractChunksAndEmbed")

const askQuery = async (req, res) => {
  const { question } = req.body ?? {};
  if (!question)
    return res.status(400).json({
      success: false,
      message: "question can't be empty",
    });
  try {
    const result = await ask(question);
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
  try {
    const resultCloudinary = await uploadToCloudinary(req.file);
    extractChunksAndEmbed(resultCloudinary.secure_url);
    return res.status(200).json({
      message: "upload successfull",
      resultCloudinary,
      cloudinary_url: resultCloudinary.secure_url,
    });
  } catch (error) {
    console.log("error while uploading", error);
    return res.status(400).json({
      message: "error uploading file",
    });
  }
}

module.exports = { askQuery, uploadFile };
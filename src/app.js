const express = require("express");
const upload = require("./middlewares/multer.middleware");
const { askQuery, uploadFile } = require("./controllers/controller")

const app = express();

app.use(express.json());

app.post("/ask", askQuery);
app.post("/upload", upload.single("file"), uploadFile);

module.exports = app;
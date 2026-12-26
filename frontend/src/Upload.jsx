import { useState } from "react";
import userId from "./userId";

const LABELS = {
  saving: { text: "Uploading your file...", percent: 5 },
  chunking: { text: "Reading the PDF...", percent: 10 },
  "saving in db": { text: "Almost done...", percent: 95 },
};

function Upload({ onUploaded }) {
  const [progress, setProgress] = useState(null); // { text, percent }
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const busy = progress !== null;

  async function upload(file) {
    if (!file || busy) return;
    if (file.type !== "application/pdf") {
      setError("Please choose a PDF file");
      return;
    }

    setError("");
    setProgress({ text: "Uploading your file...", percent: 2 });

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/upload", {
        method: "POST",
        headers: { "x-user-id": userId },
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop(); // last piece may be incomplete

        for (const line of lines) {
          const data = JSON.parse(line);

          if (data.stage === "error") {
            setError("Upload failed. Please try again.");
          } else if (data.stage === "done") {
            onUploaded({ documentId: data.documentId, fileName: file.name, url: data.cloudinary_url });
          } else if (data.stage === "embedding") {
            const ratio = data.done / data.total;
            setProgress({
              text: `Indexing... ${Math.round(ratio * 100)}%`,
              percent: 10 + ratio * 80,
            });
          } else if (LABELS[data.stage]) {
            setProgress(LABELS[data.stage]);
          }
        }
      }
    } catch (err) {
      console.error(err);
      setError("Upload failed. Please try again.");
    } finally {
      setProgress(null);
    }
  }

  return (
    <div>
      <label
        className={`dropzone ${dragging ? "dragging" : ""} ${busy ? "busy" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          accept="application/pdf"
          className="visually-hidden"
          disabled={busy}
          onChange={(e) => {
            upload(e.target.files[0]);
            e.target.value = ""; // lets you pick the same file again
          }}
        />
        <strong>{busy ? "Processing..." : "Upload PDF"}</strong>
        <span className="muted">Click or drop a file here</span>
      </label>

      {progress && (
        <div role="status">
          <div className="bar">
            <div style={{ width: `${progress.percent}%` }} />
          </div>
          <span className="muted">{progress.text}</span>
        </div>
      )}
      {error && <p className="upload-error" role="alert">{error}</p>}
    </div>
  );
}

export default Upload;
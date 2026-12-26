import { useState } from "react";
import userId from "./userId";

function Upload({ onUploaded }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState("");

  async function handleChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = ""; // lets you pick the same file again

    const formData = new FormData();
    formData.append("file", file);

    setBusy(true);
    setFileName(file.name);
    setStatus("Uploading...");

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
            setStatus(data.message);
          } else if (data.stage === "done") {
            setStatus("Done");
            onUploaded({ documentId: data.documentId, fileName: file.name, url: data.cloudinary_url });
          } else if (data.stage === "embedding") {
            // setStatus(`Embedding ${data.done}/${data.total}`);
            setStatus(`Embedding ${(data.done / data.total * 100).toFixed(2)}%`);
          } else {
            setStatus(data.stage);
          }
        }
      }
    } catch (err) {
      console.error(err);
      setStatus("Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <input type="file" accept="application/pdf" onChange={handleChange} disabled={busy} />
      {status && <p><strong>{fileName}</strong>: {status}</p>}
    </div>
  );
}

export default Upload;
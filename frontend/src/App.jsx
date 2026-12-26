import { useEffect, useState } from "react";
import userId from "./userId";
import Upload from "./Upload";
import Ask from "./Ask";

function App() {
  const [documents, setDocuments] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetch("/documents", { headers: { "x-user-id": userId } })
      .then((res) => res.json())
      .then((data) => setDocuments(data.documents))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    function handleClick(e) {
      // clicks on a PDF name or inside the viewer keep the selection
      if (!e.target.closest("li button, .viewer")) setSelected(null);
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);



  return (
    <div>
      <h1>StudyDesk</h1>
      <div className={selected ? "split" : ""}>
        <div>
          <Upload onUploaded={(doc) => setDocuments((prev) => [...prev, doc])} />
          <h2>Your PDFs</h2>
          {documents.length === 0 && <p>No PDFs yet</p>}
          <ul>
            {documents.map((doc) => (
              <li key={doc.documentId}>
                <button
                  className={selected?.documentId === doc.documentId ? "active" : ""}
                  onClick={() => setSelected(doc)}
                >
                  {doc.fileName}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {selected && (
          <div className="viewer">
            <iframe src={selected.url} title={selected.fileName} />
            <Ask key={selected.documentId} documentId={selected.documentId} />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
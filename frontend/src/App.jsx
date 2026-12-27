import { useEffect, useState } from "react";
import userId from "./userId";
import Upload from "./Upload";
import Ask from "./Ask";

function App() {
  const [documents, setDocuments] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [chats, setChats] = useState({});
  const [target, setTarget] = useState(null);

  function jumpToPage(documentId, page) {
    setTarget((prev) => ({ documentId, page, n: (prev?.n || 0) + 1 }));
  }

  function addMessage(documentId, message) {
    setChats((prev) => ({
      ...prev,
      [documentId]: [...(prev[documentId] || []), message],
    }));
  }

  useEffect(() => {
    fetch("/documents", { headers: { "x-user-id": userId } })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load documents");
        return res.json();
      })
      .then((data) => setDocuments(data.documents))
      .catch((err) => {
        console.error(err);
        setError("Couldn't load your PDFs");
      })
      .finally(() => setLoading(false));
  }, []);

  function handleUploaded(doc) {
    setDocuments((prev) => [...prev, doc]);
    setSelected(doc); // open the new PDF right away
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h1>StudyDesk</h1>
        <p className="muted">Ask questions about your PDFs</p>
        <Upload onUploaded={handleUploaded} />

        <h2>Your PDFs</h2>
        {loading && <p className="muted">Loading...</p>}
        {error && <p className="muted">{error}</p>}
        {!loading && !error && documents.length === 0 && (
          <p className="muted">No PDFs yet</p>
        )}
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
      </aside>

      {selected ? (
        <>
          <main className="viewer">
            <a className="open-pdf" href={selected.url} target="_blank" rel="noreferrer">
              Open PDF
            </a>
            <iframe
              key={`${selected.documentId}-${target?.n || 0}`}
              src={`${selected.url}#page=${target?.documentId === selected.documentId ? target.page : 1}&view=FitH`}
              title={selected.fileName}
            />
          </main>
          <section className="chat">
            <header>Ask this PDF</header>
            <Ask
              key={selected.documentId}
              documentId={selected.documentId}
              messages={chats[selected.documentId] || []}
              onMessage={addMessage}
              onPageClick={jumpToPage}
            />
          </section>
        </>
      ) : (
        <main className="empty">
          <h2>Chat with your study material</h2>
          <p className="muted">
            Upload a PDF or pick one from the list. Answers come from your
            document, with page numbers.
          </p>
        </main>
      )}
    </div>
  );
}

export default App;
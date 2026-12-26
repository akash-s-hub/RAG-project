import { useEffect, useRef, useState } from "react";
import userId from "./userId";

function Ask({ documentId, messages, onMessage, onPageClick }) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);

  // keep the newest message in view
  useEffect(() => {
    const list = listRef.current;
    const last = [...list.querySelectorAll(".msg.user")].pop();
    if (last) list.scrollTop = last.offsetTop - list.offsetTop - 16;
  }, [messages.length]);

  async function handleSubmit(e) {
    e.preventDefault();
    const text = question.trim();
    if (!text || loading) return;

    onMessage(documentId, { role: "user", text });
    setQuestion("");
    setLoading(true);

    try {
      const res = await fetch("/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": userId },
        body: JSON.stringify({ question: text, documentId }),
      });
      const data = await res.json();
      onMessage(documentId, {
        role: data.success ? "bot" : "error",
        text: data.success ? data.answer : data.message,
        sources: data.success && !data.answer.startsWith("I don't know") ? data.sources : [],
      });
    } catch (err) {
      console.error(err);
      onMessage(documentId, { role: "error", text: "Something went wrong" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ask">
      <div className="messages" ref={listRef}>
        {messages.length === 0 && (
          <p className="muted">Ask your first question about this PDF.</p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.text}
            {m.sources?.length > 0 && (
              <div className="sources">
                <span className="muted">Pages searched:</span>
                {[...m.sources].sort((a, b) => a - b).map((page) => (
                  <button
                    key={page}
                    type="button"
                    className="chip"
                    onClick={() => onPageClick(documentId, page)}
                  >
                    {page}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && <div className="msg bot muted">Thinking...</div>}
      </div>

      <form onSubmit={handleSubmit}>
        <textarea
          rows={2}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form.requestSubmit();
            }
          }}
          placeholder="Ask something about this PDF"
          aria-label="Your question"
        />
        <button disabled={loading || !question.trim()}>Ask</button>
      </form>
    </div>
  );
}

export default Ask;
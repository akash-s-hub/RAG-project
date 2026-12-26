import { useState } from "react";
import userId from "./userId";

function Ask({ documentId }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setAnswer("");

    try {
      const res = await fetch("/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": userId },
        body: JSON.stringify({ question, documentId }),
      });
      const data = await res.json();
      setAnswer(data.success ? data.answer : data.message);
    } catch (err) {
      console.error(err);
      setAnswer("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask something about this PDF"
      />
      <button disabled={loading}>{loading ? "Thinking..." : "Ask"}</button>
      <p>{answer}</p>
    </form>
  );
}

export default Ask;
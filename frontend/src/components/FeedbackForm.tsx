import { useState } from "react";
import { api } from "../api";
import { Button, Message, Tag } from "./ui";

const TAGS = ["Clear communicator", "Well prepared", "Patient", "On time", "Engaging"];

// Rating (1-5) plus optional tags, shown after a completed session.
export default function FeedbackForm({ sessionId, onDone }: { sessionId: number; onDone: () => void }) {
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState("");

  function toggleTag(tag: string) {
    setTags(tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag]);
  }

  async function submit() {
    try {
      await api(`/api/sessions/${sessionId}/feedback`, "POST", { rating, tags });
      onDone();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="stack">
      <div className="row">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} className={`rating-btn${rating === n ? " active" : ""}`} onClick={() => setRating(n)}>
            {n}
          </button>
        ))}
        <span className="muted small">out of 5</span>
      </div>
      <div className="row wrap">
        {TAGS.map((tag) => (
          <Tag key={tag} muted={!tags.includes(tag)} onClick={() => toggleTag(tag)}>
            {tag}
          </Tag>
        ))}
      </div>
      {error && <Message error>{error}</Message>}
      <div>
        <Button onClick={submit} disabled={!rating}>Submit feedback</Button>
      </div>
    </div>
  );
}

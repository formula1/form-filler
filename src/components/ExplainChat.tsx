import { useState } from "react";
import type { VisionInput } from "../types";
import type { ChatMessage } from "../tools/vision-ai";
import { useSettings } from "../data/settings";
import { useSession } from "../data/session";
import { Lightbox } from "./Lightbox";

/**
 * "Tell me more about this input" — a small chat with the configured
 * assistant, grounded in the input's description and the page image.
 */
export function ExplainChat({ input, onClose }: {
  input: VisionInput,
  onClose: () => void,
}) {
  const { assistant } = useSettings();
  const { getRender } = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("What is this field asking for?");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    if (!assistant || !draft.trim() || busy) return;
    const question = draft.trim();
    setDraft("");
    setBusy(true);
    setError(null);
    try {
      const rendered = await getRender(input.pdf_location.page).catch(() => null);
      const answer = await assistant.explainInput({
        input,
        image: rendered?.image ?? null,
        history: messages,
        question,
      });
      setMessages((prev) => [
        ...prev,
        { role: "user", content: question },
        { role: "assistant", content: answer },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setDraft(question);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Lightbox title="Ask about this input" onClose={onClose}>
      {!assistant && <p className="error">Configure an API key in Settings first.</p>}
      <div className="chat-log">
        {messages.length === 0 && !busy && (
          <p className="hint">Ask anything about what this field means or how to answer it.</p>
        )}
        {messages.map((message, index) => (
          <p key={index} className={`chat-${message.role}`}>{message.content}</p>
        ))}
        {busy && <p className="hint">Thinking…</p>}
        {error && <p className="error">{error}</p>}
      </div>
      <form
        className="chat-composer"
        onSubmit={(event) => { event.preventDefault(); void send(); }}
      >
        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Your question…"
          disabled={busy || !assistant}
        />
        <button type="submit" disabled={busy || !assistant || !draft.trim()}>Send</button>
      </form>
    </Lightbox>
  );
}

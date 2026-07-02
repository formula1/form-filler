import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useSession } from "../data/session";
import { useSettings } from "../data/settings";
import { hasValue } from "../types";

export function FormMenuPage() {
  const navigate = useNavigate();
  const { session, pageStatus, extractionError, ensureExtraction, exportSession, publish } = useSession();
  const { assistant } = useSettings();
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  useEffect(() => {
    if (session && assistant) ensureExtraction(assistant);
  }, [session, assistant, ensureExtraction]);

  if (!session) return <Navigate to="/" replace />;

  const extractionDone = session.extractedPages.length >= session.pageCount;
  const answeredCount = session.inputs.filter((input) => hasValue(session.values[input.id])).length;
  const complete = extractionDone && session.inputs.length > 0 && answeredCount === session.inputs.length;
  const firstUnanswered = session.inputs.findIndex((input) => !hasValue(session.values[input.id]));
  const continueOffset = firstUnanswered === -1 ? 0 : firstUnanswered;

  const handlePublish = async () => {
    setPublishing(true);
    setPublishError(null);
    try {
      await publish();
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : String(err));
    } finally {
      setPublishing(false);
    }
  };

  return (
    <main className="page narrow">
      <header className="page-header">
        <h1>{session.name}</h1>
        <Link to="/">← All forms</Link>
      </header>

      <section>
        <h2>Reading the form</h2>
        {!assistant && (
          <p className="warning">
            Add an API key in <Link to="/settings">Settings</Link> to start extracting inputs.
          </p>
        )}
        <ul className="page-progress">
          {Array.from({ length: session.pageCount }, (_, index) => {
            const page = index + 1;
            const status = pageStatus[page] ?? "pending";
            return (
              <li key={page} className={`page-chip ${status}`}>
                Page {page}: {status === "extracting" ? "reading…" : status}
              </li>
            );
          })}
        </ul>
        {extractionError && (
          <p className="error">
            {extractionError}{" "}
            {assistant && (
              <button type="button" onClick={() => ensureExtraction(assistant)}>Retry</button>
            )}
          </p>
        )}
        <p className="hint">
          {session.inputs.length} input{session.inputs.length === 1 ? "" : "s"} found · {answeredCount} answered
        </p>
      </section>

      <section className="menu">
        <button
          type="button" className="primary"
          disabled={complete || session.inputs.length === 0}
          onClick={() => navigate(`/input-form/${continueOffset}`)}
        >
          {complete ? "Form completed" : "Continue form"}
        </button>
        <button type="button" onClick={exportSession}>Save session file</button>
        <button type="button" disabled={publishing || session.inputs.length === 0} onClick={() => void handlePublish()}>
          {publishing ? "Publishing…" : "Publish PDF"}
        </button>
        <Link className="button-link" to="/input-list">Review inputs</Link>
        <Link className="button-link" to="/pdf-view">View PDF</Link>
      </section>
      {publishError && <p className="error">{publishError}</p>}
    </main>
  );
}

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSession } from "../data/session";
import { useSettings } from "../data/settings";
import { deleteSession, listSessions } from "../data/db";
import type { SessionMeta } from "../types";

export function IndexPage() {
  const navigate = useNavigate();
  const { startFromFile, openSaved, importFromFile } = useSession();
  const { assistant } = useSettings();
  const [recent, setRecent] = useState<SessionMeta[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const refreshRecent = () => {
    listSessions().then(setRecent).catch(() => setRecent([]));
  };
  useEffect(refreshRecent, []);

  const handlePdf = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      await startFromFile(file);
      navigate("/form");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      await importFromFile(file);
      navigate("/form");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const open = async (id: string) => {
    setBusy(true);
    try {
      if (await openSaved(id)) navigate("/form");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page narrow">
      <header className="page-header">
        <h1>Form Filler</h1>
        <Link to="/settings">Settings</Link>
      </header>
      <p>
        Upload a PDF form. A vision assistant finds every input, then you
        answer simple questions one at a time — calendar for dates, choices
        for checkboxes — and get back a filled-in PDF.
      </p>

      {!assistant && (
        <p className="warning">
          No API key configured yet — add your Anthropic or Google key in{" "}
          <Link to="/settings">Settings</Link> before starting a form.
        </p>
      )}
      {error && <p className="error">{error}</p>}

      <div className="button-row">
        <input
          ref={pdfInputRef} type="file" accept="application/pdf" hidden
          onChange={(event) => void handlePdf(event.target.files?.[0])}
        />
        <input
          ref={importInputRef} type="file" accept=".json,application/json" hidden
          onChange={(event) => void handleImport(event.target.files?.[0])}
        />
        <button type="button" className="primary" disabled={busy}
          onClick={() => pdfInputRef.current?.click()}>
          {busy ? "Working…" : "Upload PDF"}
        </button>
        <button type="button" disabled={busy}
          onClick={() => importInputRef.current?.click()}>
          Import saved session
        </button>
      </div>

      <h2>Recent forms</h2>
      {recent.length === 0 && <p className="hint">Nothing yet — upload a PDF to get started.</p>}
      <ul className="session-list">
        {recent.map((meta) => (
          <li key={meta.id}>
            <button type="button" className="session-open" onClick={() => void open(meta.id)}>
              <strong>{meta.name}</strong>
              <small>
                {meta.pageCount} page{meta.pageCount === 1 ? "" : "s"} ·{" "}
                {meta.answeredCount}/{meta.inputCount} answered ·{" "}
                {new Date(meta.updatedAt).toLocaleString()}
              </small>
            </button>
            <button
              type="button" className="icon-button" aria-label={`Delete ${meta.name}`}
              onClick={() => { void deleteSession(meta.id).then(refreshRecent); }}
            >
              🗑
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}

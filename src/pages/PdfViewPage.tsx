import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useSession } from "../data/session";
import { formatValue, hasValue, type VisionInput } from "../types";
import type { RenderedPage } from "../data/pdf";

/**
 * Review view: each page image with the user's answers drawn on top at
 * their extracted locations. Clicking an answer jumps to its question.
 */
export function PdfViewPage() {
  const { session } = useSession();

  if (!session) return <Navigate to="/" replace />;

  return (
    <main className="page wide">
      <header className="page-header">
        <h1>Review: {session.name}</h1>
        <Link to="/form">Menu</Link>
      </header>
      {Array.from({ length: session.pageCount }, (_, index) => (
        <PageWithOverlays
          key={index + 1}
          pageNumber={index + 1}
          inputs={session.inputs.filter((input) => input.pdf_location.page === index + 1)}
        />
      ))}
    </main>
  );
}

function PageWithOverlays({ pageNumber, inputs }: {
  pageNumber: number,
  inputs: VisionInput[],
}) {
  const navigate = useNavigate();
  const { session, renders, getRender } = useSession();
  const [rendered, setRendered] = useState<RenderedPage | null>(renders[pageNumber] ?? null);

  useEffect(() => {
    let cancelled = false;
    getRender(pageNumber).then((page) => {
      if (!cancelled) setRendered(page);
    }).catch(() => { /* page stays as placeholder */ });
    return () => { cancelled = true; };
  }, [pageNumber, getRender]);

  const offsetOf = (input: VisionInput) =>
    session?.inputs.findIndex((candidate) => candidate.id === input.id) ?? -1;

  return (
    <section className="pdf-page" id={`page-${pageNumber}`}>
      <h2>Page {pageNumber}</h2>
      <div className="pdf-page-canvas">
        {rendered
          ? <img src={rendered.dataUrl} alt={`Page ${pageNumber}`} />
          : <div className="pdf-page-placeholder">Rendering…</div>}
        {rendered && inputs.map((input) => {
          const value = session?.values[input.id];
          const answered = hasValue(value);
          const { location, size } = input.pdf_location;
          return (
            <button
              key={input.id}
              type="button"
              className={`pdf-overlay ${answered ? "answered" : "unanswered"}`}
              style={{
                left: `${location.x_pct}%`,
                top: `${location.y_pct}%`,
                width: `${size.x_pct}%`,
                minHeight: `${size.y_pct}%`,
              }}
              title={input.input.description}
              onClick={() => navigate(`/input-form/${offsetOf(input)}`, { state: { from: "pdf-view" } })}
            >
              {answered ? formatValue(value!) : "?"}
            </button>
          );
        })}
      </div>
    </section>
  );
}

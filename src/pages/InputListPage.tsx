import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useSession } from "../data/session";
import { formatValue, hasValue, type VisionInput } from "../types";
import { Lightbox } from "../components/Lightbox";

function inputTitle(input: VisionInput): string {
  const description = input.input.description;
  return description.length > 80 ? `${description.slice(0, 77)}…` : description;
}

export function InputListPage() {
  const navigate = useNavigate();
  const { session } = useSession();
  const [detail, setDetail] = useState<VisionInput | null>(null);

  if (!session) return <Navigate to="/" replace />;

  return (
    <main className="page narrow">
      <header className="page-header">
        <h1>All inputs</h1>
        <Link to="/form">Menu</Link>
      </header>

      {session.inputs.length === 0 && <p className="hint">No inputs extracted yet.</p>}

      <ul className="input-list">
        {session.inputs.map((input, offset) => {
          const value = session.values[input.id];
          const answered = hasValue(value);
          return (
            <li key={input.id} id={input.id} className={answered ? "answered" : "unanswered"}>
              <div className="input-list-main">
                <strong>{inputTitle(input)}</strong>
                <small>
                  Page {input.pdf_location.page} · {input.input.type}
                  {input.input.required ? " · required" : ""}
                </small>
                <span className="input-list-value">
                  {answered ? formatValue(value!) : "— not answered —"}
                </span>
              </div>
              <div className="input-list-actions">
                <button type="button" onClick={() => setDetail(input)}>Details</button>
                <button
                  type="button" className="primary"
                  onClick={() => navigate(`/input-form/${offset}`, { state: { from: "input-list" } })}
                >
                  Edit
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {detail && (
        <Lightbox title="Input description" onClose={() => setDetail(null)}>
          <p>{detail.input.description}</p>
        </Lightbox>
      )}
    </main>
  );
}

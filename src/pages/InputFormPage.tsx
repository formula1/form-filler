import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useSession } from "../data/session";
import { InputControl } from "../components/inputs/InputControl";
import { InputSnippet } from "../components/InputSnippet";
import { ExplainChat } from "../components/ExplainChat";

/**
 * One question at a time. Values save as they're edited; the buttons
 * only navigate. Where "continue" goes depends on where the user came
 * from (input list, pdf view, or the normal sequence) per docs/pages.md.
 */
export function InputFormPage() {
  const { offset: offsetParam } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { session, setValue } = useSession();
  const [showChat, setShowChat] = useState(false);

  if (!session) return <Navigate to="/" replace />;

  const offset = Number(offsetParam);
  const input = Number.isInteger(offset) ? session.inputs[offset] : undefined;
  if (!input) return <Navigate to="/form" replace />;

  const from = (location.state as { from?: string } | null)?.from;
  const isLast = offset === session.inputs.length - 1;

  const continueTo = () => {
    if (from === "input-list") return navigate("/input-list");
    if (from === "pdf-view") return navigate("/pdf-view");
    if (isLast) return navigate("/pdf-view");
    return navigate(`/input-form/${offset + 1}`);
  };

  return (
    <main className="page narrow">
      <header className="page-header">
        <h1>
          Question {offset + 1} of {session.inputs.length}
          {input.input.required && <span className="required-badge">required</span>}
        </h1>
        <Link to="/form">Menu</Link>
      </header>

      <InputSnippet input={input} />

      <p className="input-description">{input.input.description}</p>

      <InputControl
        input={input}
        value={session.values[input.id]}
        onChange={(value) => setValue(input.id, value)}
      />

      <div className="button-row">
        <button type="button" className="primary" onClick={continueTo}>
          {isLast && !from ? "Finish & review" : "Continue"}
        </button>
        {!from && !isLast && (
          <button type="button" onClick={() => navigate(`/input-form/${offset + 1}`)}>
            Skip for now
          </button>
        )}
        {offset > 0 && !from && (
          <button type="button" onClick={() => navigate(`/input-form/${offset - 1}`)}>
            Back
          </button>
        )}
        <button type="button" onClick={() => setShowChat(true)}>
          Tell me more
        </button>
      </div>

      {showChat && <ExplainChat input={input} onClose={() => setShowChat(false)} />}
    </main>
  );
}

import type { ReactNode } from "react";

export function Lightbox({ title, onClose, children }: {
  title: string,
  onClose: () => void,
  children: ReactNode,
}) {
  return (
    <div className="lightbox-backdrop" onClick={onClose}>
      <div className="lightbox" onClick={(event) => event.stopPropagation()}>
        <header>
          <h3>{title}</h3>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">✕</button>
        </header>
        <div className="lightbox-body">{children}</div>
      </div>
    </div>
  );
}

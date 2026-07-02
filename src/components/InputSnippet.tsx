import { useEffect, useState } from "react";
import type { VisionInput } from "../types";
import { useSession } from "../data/session";
import type { RenderedPage } from "../data/pdf";

const MARGIN_X = 6; // extra page-percent shown around the input
const MARGIN_Y = 4;

/**
 * Shows the region of the rendered PDF page around one input, with the
 * input's bounding box highlighted, so the user can see the field in
 * its original context.
 */
export function InputSnippet({ input }: { input: VisionInput }) {
  const { renders, getRender } = useSession();
  const pageNumber = input.pdf_location.page;
  const [rendered, setRendered] = useState<RenderedPage | null>(renders[pageNumber] ?? null);

  useEffect(() => {
    let cancelled = false;
    getRender(pageNumber).then((page) => {
      if (!cancelled) setRendered(page);
    }).catch(() => { /* snippet is optional context */ });
    return () => { cancelled = true; };
  }, [pageNumber, getRender]);

  if (!rendered) return <div className="snippet snippet-loading">Loading page…</div>;

  const { location, size } = input.pdf_location;
  const cx = Math.max(0, location.x_pct - MARGIN_X);
  const cy = Math.max(0, location.y_pct - MARGIN_Y);
  const cw = Math.min(100 - cx, size.x_pct + MARGIN_X * 2);
  const ch = Math.min(100 - cy, size.y_pct + MARGIN_Y * 2);

  const { width: imgW, height: imgH } = rendered.image;
  const aspect = (cw / 100 * imgW) / (ch / 100 * imgH);
  const posX = cw >= 100 ? 0 : (cx / (100 - cw)) * 100;
  const posY = ch >= 100 ? 0 : (cy / (100 - ch)) * 100;

  return (
    <div
      className="snippet"
      style={{
        aspectRatio: `${aspect}`,
        backgroundImage: `url(${rendered.dataUrl})`,
        backgroundSize: `${(100 / cw) * 100}% auto`,
        backgroundPosition: `${posX}% ${posY}%`,
      }}
    >
      <div
        className="snippet-highlight"
        style={{
          left: `${((location.x_pct - cx) / cw) * 100}%`,
          top: `${((location.y_pct - cy) / ch) * 100}%`,
          width: `${(size.x_pct / cw) * 100}%`,
          height: `${(size.y_pct / ch) * 100}%`,
        }}
      />
    </div>
  );
}

import { useEffect, type RefObject } from "react";

/** Decorative affordance only. Native scrolling and photo interactions remain the owners. */
export function usePhotoTrackEdges(track: RefObject<HTMLDivElement | null>, enabled: boolean) {
  useEffect(() => {
    const el = track.current;
    if (!el || !enabled) return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      const max = el.scrollWidth - el.clientWidth;
      const x = el.scrollLeft;
      const left = max > 2 && x > 2;
      const right = max > 2 && x < max - 2;
      const next = left ? (right ? "both" : "left") : (right ? "right" : "");
      if (next && el.dataset['photoEdges'] !== next) el.dataset['photoEdges'] = next;
      if (!next && el.hasAttribute("data-photo-edges")) el.removeAttribute("data-photo-edges");
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(sync); };
    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(queue) : null;
    resize?.observe(el);
    for (const child of el.children) resize?.observe(child);
    el.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    sync();
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      resize?.disconnect();
      el.removeAttribute("data-photo-edges");
    };
  }, [enabled, track]);
}

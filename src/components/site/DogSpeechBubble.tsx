import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import "./dog-speech-bubble.css";

type Geometry = { width: number; height: number; radius: number; tail: number; at: number };

// Background and outline follow the same closed silhouette. The tail never
// needs its own color, border, shadow or separate overlap seam.
export function DogSpeechBubble({ className, children, slimTail = false }: { className?: string; children: ReactNode; slimTail?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<Geometry>();
  const id = "dog-speech-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  useEffect(() => {
    const body = box.current, tip = marker.current;
    if (!body || !tip) return;
    const measure = () => {
      if (!body.clientWidth || !body.clientHeight) return;
      const next = {
        width: body.clientWidth, height: body.clientHeight, tail: tip.offsetWidth,
        at: tip.offsetTop, radius: parseFloat(getComputedStyle(body).borderRadius) || 20,
      };
      setSize(old => old && Object.keys(next).every(key => {
        const prop = key as keyof Geometry;
        return next[prop] === old[prop];
      }) ? old : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    observer.observe(tip);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  const shape = size && (() => {
    const { width, height: h, tail: t } = size, w = width + t;
    const r = Math.min(size.radius, h / 3);
    if (slimTail) {
      // Keep both joins inside the straight edge even on the compact heading.
      const join = Math.min(5.5, (h - 2 * r) / 2 - .8);
      const y = Math.max(r + join + .3, Math.min(h - r - join - .3, size.at));
      return `M ${t + r} 0.6 H ${w-r} Q ${w-.6} 0.6 ${w-.6} ${r} V ${h-r} Q ${w-.6} ${h-.6} ${w-r} ${h-.6} H ${t+r} Q ${t} ${h-.6} ${t} ${h-r} V ${y+join} C ${t} ${y+join*.35} ${t*.46} ${y-1.6} 1.2 ${y-3.6} Q .4 ${y-3.9} 1.35 ${y-4} C ${t*.52} ${y-3.8} ${t} ${y-join*.72} ${t} ${y-join} V ${r} Q ${t} .6 ${t+r} .6 Z`;
    }
    const y = Math.max(r + 12, Math.min(h - r - 12, size.at));
    return `M ${t + r} 0.6 H ${w-r} Q ${w-.6} 0.6 ${w-.6} ${r} V ${h-r} Q ${w-.6} ${h-.6} ${w-r} ${h-.6} H ${t+r} Q ${t} ${h-.6} ${t} ${h-r} V ${y+10} C ${t} ${y+5} ${t*.38} ${y+3} 1 ${y-3} Q -.2 ${y-4} 2 ${y-5} C ${t*.54} ${y-2} ${t} ${y-7} ${t} ${y-11} V ${r} Q ${t} .6 ${t+r} .6 Z`;
  })();
  return <div ref={box} data-dog-speech className={"dog-speech " + (className ?? "")} data-dog-speech-ready={shape ? "true" : undefined}>
    <span ref={marker} className="dog-speech__marker" aria-hidden="true" />
    {shape && size && <>
      <span aria-hidden="true" className="dog-speech__glass" style={{ clipPath: `url(#${id}-clip)` }} />
      <svg className="dog-speech__surface" aria-hidden="true" viewBox={`0 0 ${size.width+size.tail} ${size.height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={id+"-fill"} x1="0%" y1="0%" x2="95%" y2="100%">
            <stop className="dog-speech__start" offset="0%" />
            <stop className="dog-speech__middle" offset="53%" />
            <stop className="dog-speech__end" offset="100%" />
          </linearGradient>
          <clipPath id={id+"-clip"}><path d={shape} /></clipPath>
        </defs>
        <path data-dog-speech-outline d={shape} fill={`url(#${id}-fill)`} />
      </svg>
    </>}
    {children}
  </div>;
}

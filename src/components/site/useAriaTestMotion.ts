import { useEffect, useState } from "react";
import "./aria-test-motion.css";
import framesUrl from "@/assets/aria-approved-frames.webp";

type Phase = "welcome" | "scrolling" | "idle";

/** Opt-in test-route presentation only. Never changes the shared chat state. */
export function useAriaTestMotion(enabled: boolean, paused: boolean) {
  const [blocked, setBlocked] = useState(false);
  const [motion, setMotion] = useState({ mobile: false, ready: false, phase: "welcome" as Phase, frame: 4 });
  useEffect(() => {
    if (!enabled || !motion.mobile || paused) { setBlocked(false); return; }
    let raf = 0;
    const guide = document.querySelector<HTMLElement>("[data-aria-test-motion]");
    const speech = guide?.querySelector<HTMLElement>("[data-aria-message]");
    const measure = () => {
      raf = 0;
      const box = speech?.getBoundingClientRect();
      if (!box) return;
      // Protect actual form controls, not entire sections or invisible inputs.
      const controls = document.querySelectorAll<HTMLElement>("main form button, main form input:not([type=hidden]), main form textarea, main form select");
      setBlocked([...controls].some(control => {
        const r = control.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(control).visibility !== "hidden" &&
          r.top < innerHeight && r.bottom > 0 && r.top < box.bottom + 8 && r.bottom > box.top - 8 && r.left < box.right && r.right > box.left;
      }));
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    if (speech) resize.observe(speech);
    const main = document.querySelector("main");
    const changes = new MutationObserver(schedule);
    if (main) changes.observe(main, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-lead-step", "hidden"] });
    window.addEventListener("scroll", schedule, { passive: true });
    window.visualViewport?.addEventListener("resize", schedule);
    schedule();
    return () => { cancelAnimationFrame(raf); resize.disconnect(); changes.disconnect(); window.removeEventListener("scroll", schedule); window.visualViewport?.removeEventListener("resize", schedule); };
  }, [enabled, paused, motion.mobile, motion.phase]);
  useEffect(() => {
    if (!enabled) return;
    const mobile = matchMedia("(max-width: 639px)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let phase: Phase = "welcome", frame = 4, raf = 0, lastY = scrollY;
    let distance = 0, sequence: number[] = [], lastFrame = 0;
    let active = true, ready = false;
    let settle = 0, blink = 0;
    const publish = () => setMotion({ mobile: mobile.matches, ready, phase, frame });
    const cancelSequence = () => { cancelAnimationFrame(raf); raf = 0; sequence = []; };
    const play = (frames: number[]) => {
      cancelSequence();
      if (reduced.matches || document.hidden || !mobile.matches || paused) {
        frame = frames[frames.length - 1]!; publish(); return;
      }
      sequence = [...frames]; lastFrame = 0;
      const step = (now: number) => {
        if (!lastFrame || now - lastFrame >= 120) {
          frame = sequence.shift()!; lastFrame = now; publish();
        }
        raf = sequence.length ? requestAnimationFrame(step) : 0;
      };
      raf = requestAnimationFrame(step);
    };
    const scheduleBlink = () => {
      clearTimeout(blink);
      if (ready && !paused && mobile.matches && !reduced.matches && !document.hidden && phase !== "scrolling") {
        blink = window.setTimeout(() => { play([4, 5, 6, 4]); scheduleBlink(); }, 18000 + Math.random() * 10000);
      }
    };
    const change = (next: Phase) => {
      if (phase === next) return;
      phase = next;
      clearTimeout(blink);
      play(next === "scrolling" ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4]);
      scheduleBlink();
    };
    const onScroll = () => {
      if (!ready || !mobile.matches || paused || document.hidden) return;
      const y = Math.max(0, scrollY), delta = Math.abs(y - lastY); lastY = y;
      if (y <= 12) { clearTimeout(settle); distance = 0; change("welcome"); return; }
      distance += delta;
      // Ignore subpixel movements/browser chrome jitter. Accumulate real travel.
      if (distance < 12 && phase !== "scrolling") return;
      if (delta < 0.5) return;
      distance = 0;
      change("scrolling");
      clearTimeout(settle);
      // Native scrollend is not available in all supported WebKit versions.
      settle = window.setTimeout(() => change(scrollY <= 12 ? "welcome" : "idle"), 650);
    };
    const reset = () => {
      clearTimeout(settle); clearTimeout(blink); cancelSequence();
      lastY = scrollY; distance = 0; phase = scrollY <= 12 ? "welcome" : "idle";
      frame = 4; publish(); scheduleBlink();
    };
    mobile.addEventListener("change", reset);
    reduced.addEventListener("change", reset);
    document.addEventListener("visibilitychange", reset);
    window.addEventListener("scroll", onScroll, { passive: true });
    reset();
    const image = new Image();
    const load = () => {
      if (!mobile.matches || ready) return;
      image.src = framesUrl;
      void image.decode().then(() => {
        if (!active) return;
        ready = true; reset();
        // A single short entrance after decoding: no empty image or GIF loop.
        if (!paused && scrollY <= 12) play([0, 1, 2, 3, 4]);
      }).catch(() => { /* Keep the original LEAD portrait on decode failure. */ });
    };
    mobile.addEventListener("change", load);
    load();
    return () => {
      active = false;
      clearTimeout(settle); clearTimeout(blink); cancelSequence();
      mobile.removeEventListener("change", reset);
      mobile.removeEventListener("change", load);
      reduced.removeEventListener("change", reset);
      document.removeEventListener("visibilitychange", reset);
      window.removeEventListener("scroll", onScroll);
    };
  }, [enabled, paused]);
  return { ...motion, blocked };
}

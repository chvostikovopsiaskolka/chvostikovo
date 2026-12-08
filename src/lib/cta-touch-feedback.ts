// Some touch browsers do not set :active until release. Mirror only the
// visual pressed state; leave clicks, focus, scroll and analytics untouched.
export function bindCtaTouchFeedback() {
  let active: HTMLElement | null = null;
  let pointerId: number | null = null;
  let started = 0;
  let timer: number | undefined;
  const clear = () => {
    window.clearTimeout(timer);
    timer = undefined;
    active?.removeAttribute("data-cta-touch-pressed");
    active = null;
    pointerId = null;
  };
  const down = (event: PointerEvent) => {
    if (event.pointerType !== "touch" || !event.isPrimary || !(event.target instanceof Element)) return;
    clear();
    const target = event.target.closest<HTMLElement>("button, a[href]");
    if (!target || target.matches(':disabled,[aria-disabled="true"]') ||
        getComputedStyle(target).getPropertyValue("--chv-cta-press").trim() !== "1") return;
    active = target;
    pointerId = event.pointerId;
    started = performance.now();
    active.setAttribute("data-cta-touch-pressed", "");
  };
  const up = (event: PointerEvent) => {
    if (event.pointerId === pointerId) timer = window.setTimeout(clear, Math.max(0, 100 - (performance.now() - started)));
  };
  const cancel = (event: PointerEvent) => {
    if (event.pointerId === pointerId) clear();
  };
  document.addEventListener("pointerdown", down, { capture: true, passive: true });
  document.addEventListener("pointerup", up, { capture: true, passive: true });
  document.addEventListener("pointercancel", cancel, { capture: true, passive: true });
  window.addEventListener("blur", clear);
  return () => {
    clear();
    document.removeEventListener("pointerdown", down, true);
    document.removeEventListener("pointerup", up, true);
    document.removeEventListener("pointercancel", cancel, true);
    window.removeEventListener("blur", clear);
  };
}

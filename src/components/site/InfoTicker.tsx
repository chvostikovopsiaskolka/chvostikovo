import { useEffect, useRef } from "react";

interface InfoTickerProps {
  className?: string;
  compact?: boolean;
  language?: "sk" | "en";
}

const ITEMS = {
  sk: [
    { icon: "★", text: "52 recenzií · 5 z 5", afterIcon: "na Google a Facebooku", accent: true },
    { text: "Viac ako 100 spokojných psíkov" },
    { icon: "🚕", text: "Vyzdvihnutie / dovoz psíka" },
    { icon: "📍", text: "Poľská 6" },
    { icon: "✅", text: "Úvodná návšteva zadarmo" },
    { text: "Aktívny deň" },
    { text: "Celodenný dohľad" },
    { text: "Vlastný výbeh" },
  ],
  en: [
    { icon: "★", text: "52 reviews · 5 out of 5", afterIcon: "on Google and Facebook", accent: true },
    { text: "More than 100 happy dogs" },
    { icon: "🚕", text: "Dog pick-up / drop-off" },
    { icon: "📍", text: "Poľská 6" },
    { icon: "✅", text: "Free introductory visit" },
    { text: "Active day" },
    { text: "All-day supervision" },
    { text: "Private outdoor run" },
  ],
} as const;

function TickerItems({
  items,
  hidden = false,
  compact = false,
}: {
  items: readonly { icon?: string; text: string; afterIcon?: string; accent?: boolean }[];
  hidden?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <div key={item.text} className="flex shrink-0 items-center">
          <span className="mx-4 text-coral/60" aria-hidden="true">
            •
          </span>
          <span
            className={`flex items-center gap-2 whitespace-nowrap font-display font-bold leading-none ${compact ? "text-[10px]" : "text-xs sm:text-sm"} ${item.accent ? "text-[#26322b]" : "text-forest"}`}
          >
            {item.afterIcon ? item.text + " " : null}
            {item.icon ? (
              <span
                className={`leading-none ${item.accent ? "text-sm text-[#F5B301] sm:text-base" : "text-sm sm:text-base"}`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
            ) : null}
            {item.afterIcon ? " " + item.afterIcon : item.text}
          </span>
        </div>
      ))}
    </div>
  );
}

export function InfoTicker({ className = "", compact = false, language = "sk" }: InfoTickerProps) {
  const items = ITEMS[language];
  const ariaLabel = language === "en" ? "Chvostíkovo dog daycare highlights" : "Výhody psej škôlky Chvostíkovo";
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof window === "undefined") return;

    const updateSpeed = () => {
      const loopDistance = track.scrollWidth / 2;
      if (!loopDistance) return;

      const isMobile = window.matchMedia("(max-width: 767px)").matches;
      const isNarrowMobile = window.matchMedia("(max-width: 390px)").matches;
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const pixelsPerSecond = prefersReducedMotion ? 22 : isNarrowMobile ? 58 : isMobile ? 88 : 30;
      const minimumDuration = prefersReducedMotion ? 24 : isNarrowMobile ? 16 : isMobile ? 11 : 28;
      const duration = Math.max(loopDistance / pixelsPerSecond, minimumDuration);

      track.style.setProperty("--ticker-duration", `${duration.toFixed(2)}s`);
    };

    updateSpeed();
    window.addEventListener("resize", updateSpeed);
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateSpeed) : null;
    resizeObserver?.observe(track);

    return () => {
      window.removeEventListener("resize", updateSpeed);
      resizeObserver?.disconnect();
    };
  }, [compact, language]);

  return (
    <section className={`w-full overflow-hidden bg-card ${className}`} aria-label={ariaLabel}>
      <div className={`group flex touch-pan-y items-center overflow-hidden border-y border-border bg-card ${compact ? "h-9" : "h-11 sm:h-12"}`}>
        <div
          ref={trackRef}
          className="info-ticker-track flex w-max items-center lg:group-hover:[animation-play-state:paused]"
        >
          <TickerItems items={items} compact={compact} />
          <TickerItems items={items} hidden compact={compact} />
        </div>
      </div>
    </section>
  );
}

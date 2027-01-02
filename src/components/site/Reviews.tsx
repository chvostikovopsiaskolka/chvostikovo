import { useRouterState } from "@tanstack/react-router";
import { REVIEWS_EN } from "@/content/reviews-en";
import { HERO_LEADING_REVIEWS_SK, HERO_LEADING_REVIEWS_EN, HERO_LEADING_REVIEW_PHOTOS } from "@/content/leading-public-reviews";
import { useEffect, useLayoutEffect, useRef, useState, type TouchEvent } from "react";
import { REVIEWS } from "@/content/site";
import { useIsMobile } from "@/hooks/use-mobile";
import { ChvostikovoPaw } from "./ChvostikovoPaw";
import { ArrowDown, ChevronLeft, ChevronRight, HeartHandshake, PawPrint, Play, Sparkles, type LucideIcon } from "lucide-react";
import happyDog from "@/assets/lead-hero-user-1.jpg";
import skolkariVideo from "@/assets/skolkari.mp4";
import skolkariAutoplayCompat from "@/assets/skolkari-autoplay-compat.webm";
import skolkariPoster from "@/assets/skolkari-poster.webp";
import schoolmatesLineup from "@/assets/skolkari-lineup.webp";
import schoolmatesCutout from "@/assets/skolkari-lineup-transparent.png";
import reviewGaston from "@/assets/review-gaston.webp";
import reviewLeraie from "@/assets/review-leraie.webp";
import reviewMonty from "@/assets/review-monty.webp";
import reviewAron from "@/assets/review-aron.webp";
import reviewBelisha from "@/assets/review-belisha.webp";
import reviewBella from "@/assets/review-bella.webp";
import reviewBora from "@/assets/review-bora.webp";
import reviewBecky from "@/assets/review-becky.webp";
import reviewEros from "@/assets/review-eros.webp";
import reviewArsi from "@/assets/review-arsi.webp";
import reviewKevin from "@/assets/review-kevin.webp";
import { trackMarketingInteraction } from "@/lib/analytics";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";
import { SectionAmbientPaws } from "./SectionAmbientPaws";
import "./review-carousel.css";

// Public review releases opt in by route. Preview consumers retain the original catalog.
const EDITORIAL_REVIEW_PATHS = new Set(["/", "/psia-skolka-kosice", "/en/dog-daycare-kosice", "/psia-skolka-pre-steniatka", "/strazenie-psov-kosice", "/v-com-je-chvostikovo-ine"]);
const ORIGINAL_REVIEW_ORDER = [
  "Heka & Leraie",
  "Ľubka & Aron",
  "Erik & Gaston",
  "Dagmar & Merlin",
  "Alžbeta & Eliška",
  "Richard a Bella",
  "Helena & Colin",
  "Bianka & Monty",
  "Martina & Belisha",
  "Alena & Becky",
  "Ján & Max",
  "Gabriela & Arsi",
  "Zuzana & Bullo",
  "Anita & Bora",
  "Martin & Monty",
  "Dominika & Eros",
];
const ORIGINAL_REVIEWS = ORIGINAL_REVIEW_ORDER.flatMap(name => REVIEWS.filter(review => review.name === name));
// Keep one editorial order where these placements show existing reviews; do not
// add missing reviews to translated catalogs or change TEST/other route orders.
const SHARED_REVIEW_ORDER_PATHS = new Set(["/", "/psia-skolka-kosice", "/psia-skolka-pre-steniatka", "/en/dog-daycare-kosice", "/v-com-je-chvostikovo-ine"]);
const REVIEW_ORDER_SWAPS = new Map([
  ["Ľubka & Aron", "Ján & Max"], ["Ján & Max", "Ľubka & Aron"],
  ["Dominika & Eros", "Erik & Gaston"], ["Erik & Gaston", "Dominika & Eros"],
  ["Alena & Becky", "Heka & Leraie"], ["Heka & Leraie", "Alena & Becky"],
]);
const reviewIdentity = (name: string) => name === "Richard & Bella" ? "Richard a Bella" : name;
const reviewRank = new Map(REVIEWS.map((review, i) => [REVIEW_ORDER_SWAPS.get(review.name) ?? review.name, i]));
const reviewPositionSwaps = new Map([
  ["Zuzana & Bullo", "Gabriela & Arsi"], ["Gabriela & Arsi", "Zuzana & Bullo"],
  ["Ján & Max", "Richard a Bella"], ["Richard a Bella", "Ján & Max"],
]);
const rankOfReview = (name: string, catalogIdentities: Set<string>) => {
  const identity = reviewIdentity(name);
  const partner = reviewPositionSwaps.get(identity);
  // Only swap an existing pair; never add a missing English testimonial.
  return reviewRank.get(partner && catalogIdentities.has(partner) ? partner : identity) ?? Number.MAX_SAFE_INTEGER;
};
/** Compact, decorative source attribution shared by all Google review cards. */
export function GoogleReviewMark() {
  return (
    <span
      data-google-review-logo
      role="img"
      aria-label="Google"
      className="pointer-events-none inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-white/85"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
        <path fill="#4285F4" d="M21.35 11.1H12v3.8h5.35c-.23 1.22-.92 2.25-1.96 2.94v2.46h3.17c1.85-1.7 2.91-4.22 2.91-7.2 0-.68-.06-1.33-.12-2Z" />
        <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.61-2.45l-3.17-2.46c-.88.59-2.01.94-3.44.94-2.65 0-4.9-1.79-5.7-4.19H3.04v2.63A10 10 0 0 0 12 22Z" />
        <path fill="#FBBC05" d="M6.3 13.84A6.05 6.05 0 0 1 5.98 12c0-.64.11-1.26.32-1.84V7.53H3.04A10 10 0 0 0 2 12c0 1.61.39 3.12 1.04 4.47l3.26-2.63Z" />
        <path fill="#EA4335" d="M12 5.98c1.47 0 2.79.51 3.83 1.52l2.87-2.87C16.96 2.99 14.7 2 12 2A10 10 0 0 0 3.04 7.53l3.26 2.63c.8-2.4 3.05-4.18 5.7-4.18Z" />
      </svg>
    </span>
  );
}

// Keyed by the original review identity, not its carousel position or dog name.
type SchoolmateReview = { dog: string; src: string; parent: "mom" | "dad"; dogGender?: "male" | "female" };
const SCHOOLMATE_REVIEWS: Partial<Record<string, SchoolmateReview>> = {
  "Erik & Gaston": { dog: "Gaston", src: reviewGaston, parent: "dad", dogGender: "male" },
  "Heka & Leraie": { dog: "Leraie", src: reviewLeraie, parent: "mom", dogGender: "male" },
  "Bianka & Monty": { dog: "Monty", src: reviewMonty, parent: "mom", dogGender: "male" },
  "Ľubka & Aron": { dog: "Aron", src: reviewAron, parent: "mom", dogGender: "male" },
  "Martina & Belisha": { dog: "Belisha", src: reviewBelisha, parent: "mom", dogGender: "female" },
  "Richard a Bella": { dog: "Bella", src: reviewBella, parent: "dad", dogGender: "female" },
  "Richard & Bella": { dog: "Bella", src: reviewBella, parent: "dad", dogGender: "female" },
  "Anita & Bora": { dog: "Bora", src: reviewBora, parent: "mom", dogGender: "female" },
  ...HERO_LEADING_REVIEW_PHOTOS,
};

const NEW_PUBLIC_REVIEW_PHOTOS: Partial<Record<string, SchoolmateReview>> = {
  "Alena & Becky": { dog: "Becky", src: reviewBecky, parent: "mom", dogGender: "female" },
  "Dominika & Eros": { dog: "Eros", src: reviewEros, parent: "mom", dogGender: "male" },
  "Gabriela & Arsi": { dog: "Arsi", src: reviewArsi, parent: "mom" },
};

function SchoolmateReviewNote({ schoolmate, language, initialPortrait }: { schoolmate: SchoolmateReview; language: "sk" | "en"; initialPortrait: boolean }) {
  const bubbleRef = useRef<HTMLParagraphElement>(null);
  const [geometry, setGeometry] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    const bubble = bubbleRef.current;
    if (!bubble) return;
    const measure = () => {
      const width = bubble.clientWidth, height = bubble.clientHeight;
      if (width > 0 && height > 0) setGeometry(previous =>
        previous?.width === width && previous.height === height ? previous : { width, height });
    };
    measure();
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure(); });
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(bubble);
    window.addEventListener("resize", schedule);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener("resize", schedule); };
  }, []);
  // As in Aria's speech balloon, a single closed path owns the body and curved tail.
  // The tail extends into the existing 8px gap, keeping the portrait and copy in flow.
  const path = geometry ? (() => {
    const { width: w, height: h } = geometry;
    const r = Math.min(12, w / 2, h / 2), mid = h / 2;
    const half = Math.min(9, Math.max(0, mid - r));
    return [
      `M ${r} 0 L ${w-r} 0 Q ${w} 0 ${w} ${r}`,
      `L ${w} ${h-r} Q ${w} ${h} ${w-r} ${h} L ${r} ${h} Q 0 ${h} 0 ${h-r}`,
      `L 0 ${mid+half} C 0 ${mid+5} -4 ${mid+3} -7 ${mid+1}`,
      `Q -8 ${mid} -7 ${mid-1} C -4 ${mid-3} 0 ${mid-5} 0 ${mid-half}`,
      `L 0 ${r} Q 0 0 ${r} 0 Z`,
    ].join(" ");
  })() : null;
  const copy = language === "en"
    ? `My ${schoolmate.parent === "dad" ? "dad" : "mum"} wrote this about the daycare I love visiting.`
    : `Toto napísal${schoolmate.parent === "dad" ? " môj oco" : "a moja mamča"} o škôlke${schoolmate.dogGender ? `, ktorú veľmi ${schoolmate.dogGender === "female" ? "rada" : "rád"} navštevujem.` : ", kam chodím."}`;
  return (
    <div data-review-schoolmate={schoolmate.dog} className="mt-1 flex w-full min-w-0 items-center gap-2">
      <img src={schoolmate.src} alt={schoolmate.dog} width={256} height={256} loading={initialPortrait ? "eager" : "lazy"} decoding="async" className="size-12 shrink-0 rounded-lg object-cover sm:size-14" />
      <p ref={bubbleRef} data-review-schoolmate-copy className={"relative isolate flex min-h-12 min-w-0 flex-1 items-center px-2.5 lg:w-fit lg:flex-[0_1_auto] py-2 text-xs font-bold leading-snug text-forest sm:text-[13px]" + (path ? "" : " rounded-xl bg-secondary/60")}>
        {geometry && path && <svg aria-hidden="true" focusable="false" data-review-speech-outline viewBox={`0 0 ${geometry.width} ${geometry.height}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 -z-10 h-full w-full overflow-visible fill-secondary/60">
          <path d={path} />
        </svg>}
        <span className="min-w-0">{copy}</span>
      </p>
    </div>
  );
}

const INLINE_REVIEW_LABEL = "inline whitespace-nowrap font-display text-xs font-semibold leading-none text-coral underline underline-offset-2 sm:text-sm";
const REVIEW_QUOTE_STYLE = "w-full text-left text-[0.88rem] leading-[1.4] text-forest/85 sm:text-[0.93rem]";

function CompactReviewQuote({ text, language }: { text: string; language: "sk" | "en" }) {
  const [expanded, setExpanded] = useState(false);
  const [measurement, setMeasurement] = useState<{
    width: number;
    fontsReady: boolean;
    excerpt: { prefix: string; last: string } | null;
  }>();
  const excerpt = measurement?.excerpt;
  const quote = useRef<HTMLQuoteElement>(null);
  const probeRef = useRef<HTMLQuoteElement>(null);
  const prefixRef = useRef<HTMLSpanElement>(null);
  const tailRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const more = language === "en" ? "Read more" : "Zobraziť viac";
  const less = language === "en" ? "Show less" : "Zobraziť menej";

  useEffect(() => {
    const body = quote.current, probe = probeRef.current, prefix = prefixRef.current;
    const tail = tailRef.current, word = wordRef.current;
    if (!body || !probe || !prefix || !tail || !word) return;
    let active = true;
    let lastWidth = 0;
    const words = text.trim().split(/\s+/);
    const measure = () => {
      if (!active || body.clientWidth === 0) return;
      const width = body.clientWidth;
      lastWidth = width;
      const fontAvailable = (element: HTMLElement, sample: string) => {
        if (!document.fonts) return true;
        const {fontStyle, fontWeight, fontSize, fontFamily} = getComputedStyle(element);
        return document.fonts.check(`${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`, sample);
      };
      const publish = (next: NonNullable<typeof measurement>["excerpt"]) => {
        const action = tail.querySelector("button");
        // A later font on another widget must not invalidate an already
        // measured quote. Only gate the faces that draw this excerpt/action.
        const fontsReady = fontAvailable(body, `„${text}…“`)
          && (!next || !action || fontAvailable(action, more + less));
        setMeasurement(previous =>
          previous?.width === width && previous.fontsReady === fontsReady &&
          previous.excerpt?.prefix === next?.prefix && previous.excerpt?.last === next?.last
            ? previous : { width, fontsReady, excerpt: next });
      };
      const limit = parseFloat(getComputedStyle(probe).lineHeight) * 3 + 0.5;
      const fits = () => probe.getBoundingClientRect().height <= limit && probe.scrollWidth <= probe.clientWidth + 1;
      prefix.textContent = `„${text}“`;
      tail.hidden = true;
      if (fits()) {
        publish(null);
        return;
      }
      tail.hidden = false;
      const sample = (count: number) => ({
        prefix: count > 1 ? `„${words.slice(0, count - 1).join(" ")} ` : "„",
        last: `${words[count - 1] ?? ""}…`,
      });
      // Match the visible button, whitespace and unbreakable final fragment
      // exactly. WebKit can wrap plain spans and actual buttons differently.
      let low = 0, high = words.length - 1;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        const part = sample(mid);
        prefix.textContent = part.prefix;
        word.textContent = part.last;
        if (fits()) low = mid;
        else high = mid - 1;
      }
      publish(sample(low));
    };
    measure();
    let frame = 0;
    const schedule = () => {
      if (active && !frame) frame = requestAnimationFrame(() => { frame = 0; measure(); });
    };
    // Measuring writes to the hidden probe and may resize the visible quote.
    // Leave ResizeObserver delivery before changing either element.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => {
      if (body.clientWidth !== lastWidth) schedule();
    });
    observer?.observe(body);
    const onResize = () => { if (body.clientWidth !== lastWidth) schedule(); };
    window.addEventListener("resize", onResize);
    const fonts = document.fonts;
    void fonts?.ready.then(schedule);
    // A responsive width can request further faces after the first ready
    // promise settles. Font events are outside ResizeObserver delivery, so
    // re-measure at readiness without waiting for another resize/paint.
    const onFontsSettled = () => { void fonts?.ready.then(measure); };
    fonts?.addEventListener("loadingdone", onFontsSettled);
    fonts?.addEventListener("loadingerror", onFontsSettled);
    return () => {
      active = false;
      fonts?.removeEventListener("loadingdone", onFontsSettled);
      fonts?.removeEventListener("loadingerror", onFontsSettled);
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [text, more]);

  const shortened = !expanded && excerpt != null;
  return (
    <div data-review-compact data-review-measured-width={measurement?.fontsReady ? measurement.width : undefined} className="relative mt-2 w-full min-w-0">
      <blockquote ref={quote} className={REVIEW_QUOTE_STYLE + (excerpt === undefined ? " line-clamp-3" : "")}>
        <span data-review-excerpt>{shortened ? excerpt.prefix : `„${text}“`}</span><span className="whitespace-nowrap">
          {shortened && <span data-review-final-fragment>{excerpt.last}</span>}
          {(excerpt != null || expanded) && <>{shortened ? " " : " "}
            <button type="button" aria-expanded={expanded} data-review-read-more
              className={INLINE_REVIEW_LABEL} onClick={() => setExpanded(value => !value)}>
              {expanded ? less : more}
            </button>
          </>}
        </span>
      </blockquote>
      <div aria-hidden="true" className="invisible pointer-events-none absolute inset-x-0 top-0 h-0 overflow-hidden">
        <blockquote ref={probeRef} className={REVIEW_QUOTE_STYLE}>
          <span ref={prefixRef} /><span ref={tailRef} className="whitespace-nowrap"><span ref={wordRef} />{" "}<button type="button" tabIndex={-1} className={INLINE_REVIEW_LABEL}>{more}</button></span>
        </blockquote>
      </div>
    </div>
  );
}

function ReviewCard({ name, text, language = "sk", paired = false, editorialUpdates = false, newPublicPhotos = false, initialPortrait = false }: { name: string; text: string; language?: "sk" | "en"; paired?: boolean; editorialUpdates?: boolean; newPublicPhotos?: boolean; initialPortrait?: boolean }) {
  const [open, setOpen] = useState(false);
  const body = useRef<HTMLQuoteElement>(null);
  const [clamped, setClamped] = useState(false);
  const schoolmate = editorialUpdates ? (newPublicPhotos ? NEW_PUBLIC_REVIEW_PHOTOS[name] : undefined) ?? SCHOOLMATE_REVIEWS[name] : undefined;

  useEffect(() => {
    const el = body.current;
    if (!el || editorialUpdates) return;
    setClamped(el.scrollHeight - el.clientHeight > 2);
  }, [text, editorialUpdates]);

  return (
    <figure data-review-card className={"relative flex shrink-0 flex-col items-start justify-start rounded-3xl bg-card px-4 py-3 text-left shadow-card sm:px-5 sm:py-3.5 " + (paired ? "w-full min-w-0" : "w-[82%] sm:w-[46%] lg:w-[31%]")}>
      <div data-review-byline className="flex w-full min-w-0 items-center gap-1.5 whitespace-nowrap">
        <GoogleReviewMark />
        <figcaption className="min-w-0 truncate font-display text-[12px] font-bold text-forest sm:text-sm">{name}</figcaption>
        <span data-review-stars className="ml-auto shrink-0 text-[12px] leading-none tracking-[-0.04em] text-[#F5B301] sm:text-sm" aria-label={language === "en" ? "5 out of 5 stars" : "5 z 5 hviezdičiek"}>★★★★★</span>
      </div>
      {editorialUpdates ? <CompactReviewQuote text={text} language={language} /> : <>
      <blockquote
        ref={body}
        className={`mt-2 w-full min-h-[3.75rem] text-left text-[0.88rem] leading-[1.4] text-forest/85 sm:min-h-[4rem] sm:text-[0.93rem] ${open ? "" : "line-clamp-3"}`}
      >
        „{text}“
      </blockquote>
      <div className="w-full min-h-[1.5rem] sm:min-h-[1.75rem]">
        {(clamped || open) && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            data-review-read-more className="mt-1 font-display text-xs font-semibold text-coral underline underline-offset-4 sm:text-sm"
          >
            {open ? (language === "en" ? "Show less" : "Zobraziť menej") : (language === "en" ? "Read more" : "Prečítaj si viac")}
          </button>
        )}
      </div>
      </>}
      {schoolmate && <SchoolmateReviewNote schoolmate={schoolmate} language={language} initialPortrait={initialPortrait} />}
    </figure>
  );
}

function ReviewCarousel({ reviews, hero = false, language = "sk", editorialUpdates = false, newPublicPhotos = false }: { reviews: typeof REVIEWS; hero?: boolean; language?: "sk" | "en"; editorialUpdates?: boolean; newPublicPhotos?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const resumeTimer = useRef<number | null>(null);
  const holdTimer = useRef<number | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const touchPaused = useRef(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const narrowQuery = window.matchMedia("(max-width: 390px)");
    let speed = narrowQuery.matches ? 32 : isMobile ? 50 : 36; // px / s
    const updateSpeed = () => {
      speed = narrowQuery.matches ? 32 : isMobile ? 50 : 36;
    };
    narrowQuery.addEventListener("change", updateSpeed);
    window.addEventListener("resize", updateSpeed);
    let raf = 0;
    let last = performance.now();
    let carry = 0;

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;

      if (!paused.current) {
        carry += speed * dt;
        const delta = Math.floor(carry);

        if (delta > 0) {
          carry -= delta;
          const half = el.scrollWidth / 2;
          const next = el.scrollLeft + delta;
          el.scrollLeft = half > 0 && next >= half ? next - half : next;
        }
      } else {
        carry = 0;
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      narrowQuery.removeEventListener("change", updateSpeed);
      window.removeEventListener("resize", updateSpeed);
      if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
      if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
    };
  }, [isMobile]);

  const pause = () => {
    if (resumeTimer.current) {
      window.clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }
    paused.current = true;
  };

  const resume = () => {
    if (resumeTimer.current) {
      window.clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }
    paused.current = false;
  };

  const pauseForReading = () => {
    pause();
    resumeTimer.current = window.setTimeout(() => {
      paused.current = false;
      resumeTimer.current = null;
    }, 8000);
  };

  // Let the browser handle vertical scrolling; only pause on a deliberate hold
  // or horizontal swipe. No preventDefault() or programmatic page scrolling.
  const clearHoldTimer = () => {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };
  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    clearHoldTimer();
    if (event.touches.length !== 1) return;
    const finger = event.touches[0]!;
    touchStart.current = { x: finger.clientX, y: finger.clientY };
    touchPaused.current = false;
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null;
      touchPaused.current = true;
      pause();
    }, 500);
  };
  const onTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const origin = touchStart.current;
    if (!origin || event.touches.length !== 1) return;
    const finger = event.touches[0]!;
    const dx = Math.abs(finger.clientX - origin.x);
    const dy = Math.abs(finger.clientY - origin.y);
    if (Math.max(dx, dy) <= 8) return;
    clearHoldTimer();
    touchStart.current = null;
    if (dx > dy) {
      touchPaused.current = true;
      pause();
    } else if (!touchPaused.current) {
      resume();
    }
  };
  const onTouchFinish = (cancelled = false) => {
    clearHoldTimer();
    touchStart.current = null;
    if (!cancelled && touchPaused.current) pauseForReading();
    else resume();
    touchPaused.current = false;
  };

  return (
    <div
      ref={track}
      data-gesture-track="reviews"
      onMouseEnter={() => {
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) pause();
      }}
      onMouseLeave={() => {
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) resume();
      }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={() => onTouchFinish()}
      onTouchCancel={() => onTouchFinish(true)}
      onFocusCapture={pause}
      onBlurCapture={resume}
      className={"relative left-1/2 mt-3 flex w-screen max-w-none -translate-x-1/2 items-stretch gap-4 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [touch-action:auto] [will-change:scroll-position] sm:gap-5 [&::-webkit-scrollbar]:hidden " + (hero ? "pb-6 sm:pb-7" : "pb-2")}
    >
      {[...reviews, ...reviews].map((r, i) => (
        <ReviewCard key={`${r.name}-${i}`} name={r.name} text={r.text} language={language} editorialUpdates={editorialUpdates} newPublicPhotos={newPublicPhotos} />
      ))}
    </div>
  );
}

/** One or two real reviews per slide. Native touch scrolling, no autoplay; loop copies are inert. */
function ManualReviewCarousel({ reviews, language, pageSize = 2, depth = false, editorialUpdates = false, newPublicPhotos = false, initialPortraits = false }: { reviews: typeof REVIEWS; language: "sk" | "en"; pageSize?: 1 | 2 | 9; depth?: boolean; editorialUpdates?: boolean; newPublicPhotos?: boolean; initialPortraits?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const target = useRef<number | null>(null);
  const [physical, setPhysical] = useState(depth ? 1 : 0);
  const pairs = Array.from({ length: Math.ceil(reviews.length / pageSize) }, (_, i) => {const start=pageSize===9?Math.min(i*pageSize,Math.max(0,reviews.length-pageSize)):i*pageSize;return reviews.slice(start,start+pageSize);});
  const count = pairs.length;
  const loops = depth && count > 1;
  const logical = (index: number) => loops ? (index - 1 + count) % count : index;
  const active = logical(physical);
  const slides = loops ? [pairs[count - 1]!, ...pairs, pairs[0]!] : pairs;
  const scrollTimer = useRef<number | undefined>(undefined);

  function position(el: HTMLDivElement, index: number) {
    const pages = Array.from(el.querySelectorAll<HTMLElement>(":scope > [data-review-slide]"));
    return Math.max(0, Math.min(el.scrollWidth - el.clientWidth, (pages[index]?.offsetLeft ?? 0) - (pages[0]?.offsetLeft ?? 0)));
  }
  useLayoutEffect(() => {
    const el = track.current;
    if (!el || !loops) return;
    // The static track is already visible but non-scrollable. Give the
    // router's rendered-layout scroll restoration a chance to finish on that
    // static track, then enable the copies and move to #1 together before paint.
    let observer: ResizeObserver | undefined;
    const frame = requestAnimationFrame(() => {
      el.dataset['reviewLoopReady'] = "true";
      el.scrollTo({ left: position(el, 1), behavior: "instant" });
      setPhysical(1);
      const reflow = () => {
        const current = el.querySelector<HTMLElement>('[data-review-depth-state="center"]');
        const index = Number(current?.dataset['reviewSlide'] ?? 1);
        target.current = null;
        el.scrollTo({ left: position(el, index), behavior: "instant" });
      };
      observer = new ResizeObserver(reflow);
      observer.observe(el);
    });
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.clearTimeout(scrollTimer.current);
      delete el.dataset['reviewLoopReady'];
    };
  }, [loops, count]);
  function updateActive() {
    const el = track.current;
    if (!el || (loops && !el.dataset['reviewLoopReady'])) return;
    let best = 0;
    for (let i = 1; i < slides.length; i++) {
      if (Math.abs(el.scrollLeft - position(el, i)) < Math.abs(el.scrollLeft - position(el, best))) best = i;
    }
    setPhysical(best);
    if (!loops) return;
    window.clearTimeout(scrollTimer.current);
    const nearest = best;
    scrollTimer.current = window.setTimeout(() => {
      target.current = null;
      if (nearest === 0 || nearest === count + 1) {
        const original = nearest === 0 ? count : 1;
        el.scrollTo({ left: position(el, original), behavior: "instant" });
        setPhysical(original);
      }
    }, 110);
  }
  function go(index: number) {
    const el = track.current;
    if (!el || index < 0 || index >= slides.length) return;
    if (loops) target.current = Math.abs(el.scrollLeft - position(el, index)) > 1 ? index : null;
    el.scrollTo({ left: position(el, index), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  function step(direction: -1 | 1) {
    const base = target.current ?? physical;
    const index = base + direction;
    if (loops && (index < 0 || index > count + 1)) return;
    go(index);
  }
  function depthButton(direction: -1 | 1) {
    const Icon = direction === -1 ? ChevronLeft : ChevronRight;
    const label = direction === -1 ? (language === "en" ? "Previous reviews" : "Predchádzajúce recenzie") : (language === "en" ? "Next reviews" : "Ďalšie recenzie");
    return <button type="button" aria-label={label} data-review-step={direction} onClick={() => step(direction)}
      className="hidden size-11 shrink-0 place-items-center rounded-full border-0 bg-transparent text-forest shadow-none hover:text-coral-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest md:inline-grid">
      <Icon aria-hidden="true" size={16} />
    </button>;
  }
  return (
    <>
      <div className={depth ? "review-depth-stage" : "contents"}>
      <div ref={track} data-gesture-track="reviews" data-review-manual="true" data-review-page-size={pageSize} data-review-depth={depth || undefined} tabIndex={0}
        role="region" aria-label={language === "en" ? "Customer reviews" : "Recenzie zákazníkov"}
        onScroll={updateActive}
        onKeyDown={event => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            step(event.key === "ArrowRight" ? 1 : -1);
          }
        }}
        className={"mt-3 flex snap-x snap-mandatory items-start gap-3 overflow-x-auto overscroll-x-contain pb-6 [scrollbar-width:none] [touch-action:auto] [&::-webkit-scrollbar]:hidden " + (depth ? "review-depth-track" : pageSize===9?"relative w-full max-w-full":"relative left-1/2 w-screen max-w-[760px] -translate-x-1/2 px-4 scroll-px-4")}>
        {slides.map((pair, i) => {
          const clone = loops && (i === 0 || i === count + 1);
          return <div key={i} data-review-slide={i} data-review-pair={clone ? undefined : logical(i)} data-review-loop-copy={clone || undefined}
            data-review-depth-state={depth ? (i === physical ? "center" : i < physical ? "previous" : "next") : undefined}
            inert={clone || (depth && i !== physical) || undefined} aria-hidden={clone || undefined}
            className={pageSize===9?"grid w-full min-w-0 shrink-0 snap-start grid-cols-3 gap-3":"flex min-w-0 shrink-0 flex-col gap-3 " + (depth ? "review-depth-pair snap-center" : "w-[86%] " + (i === pairs.length - 1 ? "snap-end" : "snap-start"))}>
            {pair.map((review) => <ReviewCard key={review.name} name={review.name} text={review.text} language={language} editorialUpdates={editorialUpdates} newPublicPhotos={newPublicPhotos} initialPortrait={initialPortraits && !clone && logical(i) === 0} paired />)}
          </div>;
        })}
      </div>
      </div>
      {pairs.length > 1 && <div className={depth || pageSize===9 ? "flex items-center justify-center gap-2" : "contents"}>
        {(depth || pageSize===9) && depthButton(-1)}
        <div data-review-pagination className={"flex flex-wrap justify-center " + (editorialUpdates ? "gap-0" : "gap-0.5")} role="group" aria-label={language === "en" ? "Review pages" : "Strany recenzií"}>
        {pairs.map((_, i) => <button key={i} type="button" data-review-page={i}
          aria-label={language === "en" ? "Review page " + (i + 1) : "Strana recenzií " + (i + 1)}
          aria-current={active === i ? "true" : undefined} onClick={() => go(loops ? i + 1 : i)}
          className="inline-flex size-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
          <span aria-hidden="true" className={"h-2 rounded-full transition-[width,background-color] motion-reduce:transition-none " + (active === i ? "w-4 bg-coral-dark" : "w-2 bg-forest/30")} />
        </button>)}
        </div>
        {(depth || pageSize===9) && depthButton(1)}
      </div>}
    </>
  );
}

const REVIEW_REASONS = [
  {
    title: "Psíkovia sa k nám tešia",
    text: "Tešia sa na kamošov, pohyb aj akčný deň v škôlke. Často už cestou do škôlky presne vedia, kam idú a do Chvostíkova sa radi vracajú.",
    icon: PawPrint,
  },
  {
    title: "V dobrých rukách",
    text: "Majitelia oceňujú láskavý prístup, dôveru a pokoj, že je o ich psíka počas celého dňa dobre postarané. Ku každému pristupujeme osobne a podľa jeho potrieb.",
    icon: HeartHandshake,
  },
  {
    title: "Spokojní a príjemne unavení",
    text: "Pohyb, aktivity, kamaráti, oddych aj mojkanie – psíkovia od nás odchádzajú spokojní, vybehaní a príjemne unavení, pripravení doma oddychovať so svojimi rodičmi.",
    icon: Sparkles,
  },
];

const HOME_REVIEW_REASONS = [
  {
    title: "Miesto, kam sa tešia",
    text: "Najviac nám povedia samotní škôlkari — keď nás vítajú pri dverách a tešia sa na svojich kamošov. Ich radosť môžete vidieť vo videách aj v skúsenostiach majiteľov.",
    icon: PawPrint,
  },
  {
    title: "Pokojnejší deň pre vás",
    text: "Zveriť niekomu svojho psíka je veľká vec. Chceme, aby ste poznali ľudí, ktorí sa oňho starajú, mohli sa na nás obrátiť a počas svojho dňa mali pokojnejšiu hlavu.",
    icon: HeartHandshake,
  },
  {
    title: "Pekný deň aj pre vášho psíka",
    text: "Kým vy máte svoje povinnosti, on má spoločnosť, pozornosť a program. Večer sa opäť stretnete a môžete si užiť spoločný čas po dni, v ktorom mal aj svoje zážitky.",
    icon: Sparkles,
  },
];

/** Existing daycare video, reusable in the combined Why section without changing the lead video. */
export function InlineDaycareVideo({ language = "sk", natural = false, autoplayOnVisible = false }: { language?: "sk" | "en"; natural?: boolean; autoplayOnVisible?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [sourcesReady,setSourcesReady]=useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video || (natural && !autoplayOnVisible) || typeof IntersectionObserver === "undefined") return;
    if (!autoplayOnVisible) {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) void video.play().catch(() => undefined);
        else video.pause();
      }, { rootMargin: "200px 0px" });
      observer.observe(video);
      return () => observer.disconnect();
    }
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection;
    let inView=false, manuallyPaused=false;
    const allowed=()=>!motion.matches&&!connection?.saveData&&!document.hidden;
    const update=()=>{
      // Some engines probe <source> even with preload=none. Reveal the real
      // typed sources only when the viewer reaches this video (or focuses it).
      if(inView&&!sourcesReady){setSourcesReady(true);return;}
      if(inView&&allowed()&&!manuallyPaused){void video.play().catch(()=>undefined);}
      else if(!inView||!allowed()){video.pause();}
    };
    const onPause=()=>{if(inView&&allowed())manuallyPaused=true;};
    const onPlay=()=>{manuallyPaused=false;};
    const observer=new IntersectionObserver(([entry])=>{if(!entry)return;inView=entry.isIntersecting&&entry.intersectionRatio>=0.25;update();},{threshold:[0,0.25]});
    observer.observe(video);
    motion.addEventListener("change",update);document.addEventListener("visibilitychange",update);
    video.addEventListener("pause",onPause);video.addEventListener("play",onPlay);
    return ()=>{observer.disconnect();motion.removeEventListener("change",update);document.removeEventListener("visibilitychange",update);video.removeEventListener("pause",onPause);video.removeEventListener("play",onPlay);};
  }, [natural,autoplayOnVisible,sourcesReady]);

  return (
    <div data-daycare-video-frame className={natural ? "relative mx-auto aspect-[9/16] w-full max-w-[248px] overflow-hidden rounded-3xl bg-forest/40" : "relative h-full min-h-[260px] w-full overflow-hidden rounded-3xl bg-forest/40 shadow-card ring-1 ring-cream/20"}>
      <video
        ref={ref}
        src={autoplayOnVisible?undefined:skolkariVideo}
        className={"absolute inset-0 size-full "+(natural?"object-contain":"object-cover")}
        poster={natural?skolkariPoster:undefined}
        muted
        loop
        playsInline
        controls
        preload="none"
        data-autoplay-visible={autoplayOnVisible || undefined}
        onFocus={autoplayOnVisible?()=>setSourcesReady(true):undefined}
        aria-label={language === "en" ? "Video from Chvostíkovo dog daycare – dogs excited to arrive" : "Video zo psiej škôlky Chvostíkovo – škôlkári sa tešia do škôlky"}
      >
        {autoplayOnVisible&&sourcesReady&&<>
          <source src={skolkariVideo} type={'video/mp4; codecs="avc1.640020, mp4a.40.2"'} />
          <source src={skolkariAutoplayCompat} type={'video/webm; codecs="vp9, opus"'} />
        </>}
      </video>
    </div>
  );
}

type VideoBenefit = { title: string; text: string; icon: LucideIcon };

/** Homepage-specific editorial emphasis; no extra copy or hidden truncation. */
function ReasonText({ title, text }: { title: string; text: string }) {
  const emphasis = "font-extrabold text-cream";
  if (title === "Miesto, kam sa tešia") return <>
    <strong className={emphasis}>Najviac nám povedia samotní škôlkari</strong> — <strong className={emphasis}>keď nás vítajú pri dverách</strong> a tešia sa na svojich kamošov. Ich radosť môžete vidieť vo videách aj v skúsenostiach majiteľov.
  </>;
  if (title === "Pokojnejší deň pre vás") return <>
    Zveriť niekomu svojho psíka je veľká vec. Chceme, aby ste poznali ľudí, ktorí sa oňho starajú, mohli sa na nás obrátiť a počas svojho dňa mali <strong className={emphasis}>pokojnejšiu hlavu</strong>.
  </>;
  if (title === "Pekný deň aj pre vášho psíka") return <>
    Kým vy máte svoje povinnosti, on má <strong className={emphasis}>spoločnosť, pozornosť a program</strong>. Večer sa opäť stretnete a môžete si užiť spoločný čas po dni, v ktorom mal aj svoje zážitky.
  </>;
  return text;
}

/** Homepage mobile: video beside two stacked reasons; third full width below.
 *  Desktop retains all three reasons in the right column. */
export function VideoReasonsGrid({ items, language = "sk", homeMobileLayout = false }: { items: VideoBenefit[]; language?: "sk" | "en"; homeMobileLayout?: boolean }) {
  return (
    <div data-video-reasons-grid data-home-video-layout={homeMobileLayout || undefined}
      className={"mt-7 grid items-stretch gap-3 rounded-3xl bg-cream/10 p-3 shadow-card ring-1 ring-cream/20 backdrop-blur-xl sm:rounded-none sm:bg-transparent sm:p-0 sm:shadow-none sm:ring-0 sm:backdrop-blur-none sm:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] sm:gap-7 lg:gap-10 " +
        "grid-cols-2"}>
      <div className={homeMobileLayout ? "relative row-span-2 min-w-0 self-stretch [&>div]:absolute [&>div]:inset-0 [&>div]:h-full [&>div]:min-h-0 sm:[&>div]:relative sm:[&>div]:min-h-[260px] sm:row-span-1" : "min-w-0"}>
        <InlineDaycareVideo language={language} />
      </div>
      {homeMobileLayout && <div className="relative col-start-1 row-start-3 min-w-0 self-stretch sm:hidden"><img data-home-reason-photo src={happyDog} alt={language === "en" ? "Happy dog at Chvostíkovo" : "Spokojný psík v Chvostíkove"} loading="lazy" className="absolute inset-0 size-full rounded-3xl object-cover" /></div>}
      <div data-video-reasons-copy className="contents sm:flex sm:min-w-0 sm:flex-col sm:justify-around sm:rounded-3xl sm:bg-cream/10 sm:px-5 sm:shadow-card sm:ring-1 sm:ring-cream/20 sm:backdrop-blur-xl">
        {items.map(({ title, text, icon: Icon }) => (
          <article key={title} className={homeMobileLayout ? ((title === "Pekný deň aj pre vášho psíka" || title === "A lovely day for your dog") ? "col-start-2 row-start-3 min-w-0 text-cream sm:col-auto sm:rounded-none sm:border-0 sm:px-0 sm:py-4" : "col-start-2 min-w-0 text-cream sm:col-auto sm:py-4") : "min-w-0 px-1 py-3 text-cream sm:px-0 sm:py-4"}>
            <h3 className={"flex min-w-0 items-start gap-1.5 font-display font-bold leading-snug text-cream sm:gap-2 sm:text-lg lg:text-xl " +
              (homeMobileLayout ? "text-[12px] min-[390px]:text-[13px]" : "text-[13px] min-[390px]:text-[15px]")}>
              <span className={"grid shrink-0 place-items-center rounded-full bg-coral text-primary-foreground sm:size-9 " + (homeMobileLayout ? "size-5" : "size-6")}>
                <Icon className="size-3.5 sm:size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 pt-0.5">{title}</span>
            </h3>
            <p className={"text-cream/90 sm:mt-2 sm:text-[15px] sm:leading-relaxed lg:text-base " +
              (homeMobileLayout ? "mt-1.5 text-[11px] leading-[1.4] min-[390px]:text-[12px]" : "mt-2 text-[12px] leading-[1.5] min-[390px]:text-[13px]")}>
              {homeMobileLayout ? <ReasonText title={title} text={text} /> : text}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

export function ReviewReasons({
  language = "sk",
  ctaLabel = "Ako sa postaráme o vášho psíka",
  onCtaClick,
  variant = "default",
  withVideo = false,
  showCta = true,
}: {
  language?: "sk" | "en";
  ctaLabel?: string;
  onCtaClick?: () => void;
  variant?: "default" | "home";
  withVideo?: boolean;
  showCta?: boolean;
} = {}) {
  return (
    <section id={language === "en" ? "en-benefits" : "preco-chvostikovo"} className={"relative scroll-mt-24 overflow-hidden bg-forest pt-10 pb-0 text-cream sm:pt-12 sm:pb-0 " + (variant === "home" ? "mt-20 sm:mt-0" : "")}>
      <div className="relative z-10 mx-auto max-w-6xl px-4">
        <div className="text-center">
          <h2 className="font-display text-3xl text-cream sm:text-4xl">{language === "en" ? "Why choose Chvostíkovo?" : "Prečo si vybrať Chvostíkovo?"}</h2>
        </div>

        {withVideo ? (
          <VideoReasonsGrid items={language === "en" ? HOME_REVIEW_REASONS.map((item, i) => ({ ...item, title: ["A place they love", "Peace of mind for you", "A lovely day for your dog"][i]!, text: ["Our daycare dogs tell us the most when they greet us at the door and look forward to seeing their friends. Watch their joy in our videos and read owners’ experiences.", "Entrusting your dog to someone else is a big step. We want you to know the people caring for them and feel at ease throughout your day.", "While you take care of your responsibilities, your dog enjoys company, attention and activities. In the evening, you can enjoy time together after a day full of experiences."][i]! })) : variant === "home" ? HOME_REVIEW_REASONS : REVIEW_REASONS} language={language} homeMobileLayout={variant === "home"} />
        ) : (
          <div className="mt-7 overflow-hidden rounded-3xl bg-cream/10 px-5 text-cream shadow-card ring-1 ring-cream/20 backdrop-blur-xl md:grid md:grid-cols-3 md:px-3">
            {(variant === "home" ? HOME_REVIEW_REASONS : REVIEW_REASONS).map(({ title, text, icon: Icon }) => (
              <article key={title} className="flex min-w-0 items-start gap-3 py-6 md:block md:px-5 md:py-8">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-coral text-primary-foreground md:size-12"><Icon className="size-6" aria-hidden /></span>
                <div className="min-w-0 md:mt-4">
                  <h3 className="font-display text-lg font-bold leading-snug text-cream sm:text-xl">{title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-cream/90 sm:text-[1.05rem]">{text}</p>
                </div>
              </article>
            ))}
          </div>
        )}

        {showCta && <div className="relative z-20 mt-7 flex justify-center">
          <button
            type="button"
            onClick={() => {
              if (onCtaClick) {
                onCtaClick();
                return;
              }
              trackMarketingInteraction("view_care", "why_chvostikovo_care_20261028");
              void trackCookielessInteraction("explore_daycare", "why_chvostikovo_care_20261028");
              document.getElementById("starostlivost")?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              });
            }}
            className="btn-coral inline-flex w-auto max-w-[340px] items-center justify-center gap-2 whitespace-nowrap px-6 py-3.5 text-center text-[15px] leading-none sm:min-w-[360px] sm:max-w-none sm:px-10 sm:py-4 sm:text-lg"
          >
            {ctaLabel}
            <ArrowDown className="size-5 shrink-0" />
          </button>
        </div>}

        <div data-schoolmates-frame className={"relative isolate mx-auto h-[138px] w-full max-w-[820px] overflow-hidden sm:h-[225px] " + (showCta ? "-mt-1 sm:mt-2" : "mt-8 sm:mt-10")} aria-hidden="true">
          {/* Keep decorative paws in a clipped, text-free region instead of behind headings. */}
          <div data-review-reasons-paws className="pointer-events-none absolute inset-0 -z-10 opacity-10">
            <ChvostikovoPaw outline square className="absolute top-[34%] right-[8%] size-7 rotate-[20deg] text-cream sm:size-10" />
            <ChvostikovoPaw outline square className="absolute bottom-[18%] left-[14%] size-8 rotate-12 text-cream sm:size-11" />
            <ChvostikovoPaw outline square className="absolute right-[18%] bottom-8 size-6 -rotate-[18deg] text-cream sm:size-9" />
          </div>
          <img
            src={variant === "home" ? schoolmatesCutout : schoolmatesLineup}
            data-schoolmates-cutout={variant === "home" || undefined}
            alt=""
            loading="lazy"
            decoding="async"
            width={1200}
            height={630}
            className="block h-full w-full scale-[1.08] object-cover object-bottom sm:scale-[1.04]"
          />
        </div>
      </div>

    </section>
  );
}

/** Existing authentic review portraits are reused as decorative social proof. */
export function SchoolmatesProof({ language = "sk" }: { language?: "sk" | "en" }) {
  return <div data-schoolmates-proof className="mx-auto flex w-fit max-w-full items-center justify-center gap-2 px-2 font-display font-bold text-[#26322b] sm:gap-3">
    <span aria-hidden="true" className="flex shrink-0 -space-x-2">
      {[reviewMonty, reviewArsi, reviewKevin].map(src => <img key={src} src={src} alt="" width={36} height={36} decoding="async" className="size-8 rounded-full border-2 border-white object-cover sm:size-10" />)}
    </span>
    <span className="text-[clamp(13px,3.8vw,18px)] leading-tight">{language === "en" ? "100+ happy dogs" : "100+ spokojných psíkov"}</span>
  </div>;
}

/** Public rating proof: retain natural wrapping for larger text settings. */
export function ReviewRating({ language, hero = false }: { language: "sk" | "en"; hero?: boolean }) {
  const en = language === "en";
  return <span data-review-summary data-hero-review-summary={hero || undefined} className="inline-block max-w-full text-center text-[clamp(0.6875rem,calc(0.45rem+1.25vw),0.875rem)] leading-tight sm:text-base">
    {hero ? (en ? "52 reviews rated 5 out of 5" : "52 recenzií s hodnotením 5 z 5") : (en ? "52 reviews · 5 out of 5" : "52 recenzií · 5 z 5")}{" "}<span data-review-summary-star className={hero ? "mx-[0.12em] text-[#F5B301] sm:mx-[0.35em]" : "text-[#F5B301]"} aria-hidden="true">★</span>{" "}{en ? "on Google and Facebook" : "na Google a Facebooku"}
  </span>;
}

function ReviewVerification({ language }: { language: "sk" | "en" }) {
  return <p data-review-verification className="review-verification-note">{language === "en" ? "Verified reviews from Google and Facebook" : "Overené recenzie z Google a Facebooku"}</p>;
}

export function Reviews({ reviews, variant = "default", language = "sk", manualPairs = false, reviewGroup, depthLower = false, ratingOnly = false, homeMobileSeparated = false }: { reviews?: typeof REVIEWS; variant?: "default" | "hero" | "lead" | "after-pricing"; language?: "sk" | "en"; manualPairs?: boolean; reviewGroup?: "upper" | "lower"; depthLower?: boolean; ratingOnly?: boolean; homeMobileSeparated?: boolean } = {}) {
  const pathname = useRouterState({ select: state => state.location.pathname.replace(/\/$/, "") || "/" });
  const approachHub = pathname === "/v-com-je-chvostikovo-ine" || pathname === "/en/what-makes-chvostikovo-different";
  const editorialUpdates = approachHub || EDITORIAL_REVIEW_PATHS.has(pathname);
  const t = (sk: string, en: string) => language === "en" ? en : sk;
  const catalog = reviews ?? (language === "en" ? REVIEWS_EN : editorialUpdates ? REVIEWS : ORIGINAL_REVIEWS);
  const newPublicPhotos = approachHub || SHARED_REVIEW_ORDER_PATHS.has(pathname);
  const catalogIdentities = new Set(catalog.map(({ name }) => reviewIdentity(name)));
  const allReviews = newPublicPhotos
    ? [...catalog].sort((a, b) => rankOfReview(a.name, catalogIdentities) - rankOfReview(b.name, catalogIdentities))
    : catalog;
  // Keep the upper set short and complete (two cards per page). For the ten
  // existing EN translations this yields 6 + 4; the sixteen SK reviews yield 8 + 8.
  const splitAt = Math.min(8, Math.ceil(allReviews.length / 4) * 2);
  const selectedReviews = reviewGroup === "upper" ? allReviews.slice(0, splitAt) : reviewGroup === "lower" ? allReviews.slice(splitAt) : allReviews;
  // Include only the primary review carousel on each approved placement.
  const publicHero = approachHub ||
    (reviewGroup === "upper" && variant === "hero" &&
      ((pathname === "/" && language === "sk") || (pathname === "/en/dog-daycare-kosice" && language === "en"))) ||
    (language === "sk" && variant === "lead" &&
      ((pathname === "/psia-skolka-kosice" && reviewGroup === "upper") ||
        (pathname === "/psia-skolka-pre-steniatka" && reviewGroup === "upper")));
  const visibleReviews = publicHero
    ? [...(language === "en" ? HERO_LEADING_REVIEWS_EN : HERO_LEADING_REVIEWS_SK), ...selectedReviews]
    : selectedReviews;
  const afterPricing = variant === "after-pricing";
  const homeLower = afterPricing && reviewGroup === "lower" && (pathname === "/" || pathname === "/en/dog-daycare-kosice");
  const lowerHomeDepth = language === "sk" && afterPricing && reviewGroup === "lower" && (pathname === "/" || depthLower);
  if (visibleReviews.length === 0) return null;
  return (
    <section id={reviewGroup === "lower" ? t("recenzie-dalsie", "more-reviews") : t("recenzie", approachHub ? "en-review-archive" : "reviews")} data-review-group={reviewGroup} data-home-separated-reviews={homeMobileSeparated || undefined} className={"relative scroll-mt-24 " + (afterPricing ? "overflow-hidden bg-white pt-6 pb-8 sm:pt-10 sm:pb-10" : variant === "lead" ? "overflow-hidden bg-white pt-8 pb-6 sm:pt-12 sm:pb-9" : variant === "hero" ? "overflow-visible bg-transparent pt-1 pb-12 sm:pt-2 sm:pb-14" : "overflow-hidden bg-secondary/50 pt-3 pb-9 sm:pt-8 sm:pb-14")}>
      {homeMobileSeparated ? <div className="hidden lg:contents"><SectionAmbientPaws /></div> : <SectionAmbientPaws />}
      <div className="relative z-10 mx-auto max-w-6xl px-4 text-center">
        {approachHub ? (
          <div data-lead-review-heading className="space-y-2"><h2 data-aria-review-proof className="font-display text-xl font-bold leading-tight text-forest sm:text-3xl">{t("Čo o nás napísali majitelia škôlkarov", "What our daycare dog owners wrote about us")}</h2><ReviewVerification language={language} /><p className="flex items-center justify-center gap-2 text-sm font-semibold text-[#26322b] sm:text-base"><ReviewRating language={language} /></p></div>
        ) : ratingOnly && pathname === "/psia-skolka-kosice" && variant === "lead" ? (
          <div data-lead-review-heading><h2 data-aria-review-proof className="font-display text-xl font-bold leading-tight text-forest sm:text-3xl">Čo o nás napísali majitelia škôlkarov</h2>{editorialUpdates && <ReviewVerification language={language} />}</div>
        ) : ratingOnly ? (
          <div data-lead-review-heading={variant === "lead" || undefined} data-hero-review-lane={variant === "hero" && publicHero || undefined} className={variant === "hero" && publicHero ? "-mx-2 sm:mx-0" : undefined}><h2 data-aria-review-proof className={"mx-auto w-fit max-w-full items-center justify-center gap-2 font-display text-sm font-bold text-[#26322b] sm:text-base " + (homeMobileSeparated ? "hidden lg:flex" : "flex")}>{editorialUpdates ? <ReviewRating language={language} hero={variant === "hero" && publicHero} /> : <><span>{t("5 z 5 na Google", "5/5 on Google")}</span><span className="text-lg text-[#F5B301]" aria-hidden="true">★</span></>}</h2>{homeMobileSeparated && <h2 data-home-mobile-review-heading className="font-display font-bold text-forest lg:hidden">{t("Čo o nás napísali majitelia škôlkarov", "What our daycare dog owners wrote about us")}</h2>}{editorialUpdates && <ReviewVerification language={language} />}</div>
        ) : afterPricing ? (
          <div className="space-y-2">
            <h2 className="font-display text-xl font-bold leading-tight text-forest sm:text-3xl">{homeLower ? <><span className="lg:hidden">{t("Čo napísali ďalší majitelia psíkov", "What other dog owners wrote")}</span><span className="hidden lg:inline">{t("Čo hovoria ďalší majitelia psíkov", "What other dog owners say")}</span></> : t("Čo hovoria ďalší majitelia psíkov", "What other dog owners say")}</h2>
            {editorialUpdates && <ReviewVerification language={language} />}
            <p className={"items-center justify-center gap-2 text-sm font-semibold text-[#26322b] sm:text-base " + (homeLower ? "hidden lg:flex" : "flex")}>{editorialUpdates ? <ReviewRating language={language} /> : <><span className="text-lg text-[#F5B301]" aria-hidden="true">★</span>{t("5 z 5 na Google", "5/5 on Google")}</>}</p>
          </div>
        ) : variant === "lead" ? (
          <div data-lead-review-heading className="space-y-2">
            <h2 data-aria-review-proof className="font-display text-xl font-bold leading-tight text-forest sm:text-3xl">{t("Viac ako 100 spokojných psíkov", "Over 100 happy dogs")}</h2>
            {editorialUpdates && <ReviewVerification language={language} />}
            <p className="flex items-center justify-center gap-2 text-sm font-semibold text-[#26322b] sm:text-base">{editorialUpdates ? <ReviewRating language={language} /> : <><span className="text-lg text-[#F5B301]" aria-hidden="true">★</span>{t("5 z 5 na Google", "5/5 on Google")}</>}</p>
          </div>
        ) : variant === "hero" ? (
          <h2 data-aria-review-proof className="mx-auto flex w-fit max-w-full items-center justify-center gap-1 whitespace-nowrap font-display text-[clamp(9px,2.8vw,16px)] font-bold leading-tight tracking-[-0.02em] text-forest sm:gap-2 sm:text-base">
            <span>{t("Viac ako 100 spokojných psíkov", "Over 100 happy dogs")}</span>
            <span aria-hidden="true" className="text-forest/55">·</span>
            <span className="font-semibold text-[#26322b]"><span className="text-[#F5B301]" aria-hidden="true">★</span>{" "}{t("5 z 5 na Google", "5/5 on Google")}</span>
          </h2>
        ) : (
          <>
            <h2 className="section-title whitespace-nowrap text-[clamp(14px,4.7vw,36px)] leading-tight">{t("Viac ako 100 spokojných psíkov", "Over 100 happy dogs")}</h2>
            {editorialUpdates && <ReviewVerification language={language} />}
            <p className="mt-2.5 text-sm text-[#26322b] sm:text-base">{editorialUpdates ? <ReviewRating language={language} /> : <><span className="text-[#F5B301]" aria-hidden="true">★</span>{" "}{t("5 z 5 na Google", "5/5 on Google")}</>}</p>
          </>
        )}

        {approachHub ? <><div data-hub-reviews-mobile className="lg:hidden"><ManualReviewCarousel reviews={visibleReviews} language={language} pageSize={1} editorialUpdates={editorialUpdates} newPublicPhotos={newPublicPhotos}/></div><div data-hub-reviews-desktop className="hidden lg:block"><ManualReviewCarousel reviews={visibleReviews} language={language} pageSize={9} editorialUpdates={editorialUpdates} newPublicPhotos={newPublicPhotos}/></div></> : manualPairs || variant === "lead" || afterPricing ? <ManualReviewCarousel reviews={visibleReviews} language={language} pageSize={afterPricing ? 1 : 2} depth={publicHero || lowerHomeDepth} initialPortraits={publicHero} editorialUpdates={editorialUpdates} newPublicPhotos={newPublicPhotos} /> : <ReviewCarousel reviews={visibleReviews} hero={variant === "hero"} language={language} editorialUpdates={editorialUpdates} newPublicPhotos={newPublicPhotos} />}
      </div>
    </section>
  );
}

export function VideoSection({ language = "sk" }: { language?: "sk" | "en" } = {}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const isEnglish = language === "en";

  // Only one play UI at a time: Safari draws its own large Play glyph
  // over the poster whenever the native controls attribute is present.
  // Show native controls only after playback actually starts.
  function startPlayback() {
    const video = videoRef.current;
    if (!video) return;
    setPlaybackError(false);
    void video.play().catch(() => setPlaybackError(true));
  }

  return (
    <section className="relative scroll-mt-24 overflow-hidden bg-card pt-6 pb-8 sm:pt-10 sm:pb-12">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-6xl px-4 text-center">
        <h3 className="section-title whitespace-nowrap text-[18px] sm:text-3xl">
          {isEnglish ? "How our dogs look forward to daycare" : "Ako sa naši škôlkári tešia do škôlky"}
        </h3>
        <div className="mt-4 flex justify-center sm:mt-6">
          <div className="relative w-full max-w-[250px] overflow-hidden rounded-3xl bg-forest/20 shadow-card sm:max-w-[300px] lg:max-w-[320px]">
            <video
              ref={videoRef}
              src={skolkariVideo}
              poster={schoolmatesLineup}
              className="aspect-[9/16] w-full object-cover"
              muted
              loop
              playsInline
              controls={started}
              preload="metadata"
              onPlaying={() => { setStarted(true); setPlaybackError(false); }}
              onError={() => setPlaybackError(true)}
              aria-label={isEnglish ? "Video from Chvostíkovo dog daycare – dogs excited to arrive" : "Video zo psiej škôlky Chvostíkovo – škôlkári sa tešia do škôlky"}
            />
            {!started && !playbackError && (
              <button type="button" onClick={startPlayback}
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-forest/15 text-white focus-visible:outline-4 focus-visible:outline-coral"
                aria-label={isEnglish ? "Play daycare video" : "Prehrať video zo škôlky"}
              >
                <span className="grid size-16 place-items-center rounded-full bg-forest/85 shadow-card">
                  <Play className="ml-1 size-7 fill-current" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-forest/85 px-4 py-2 font-display text-sm font-semibold">
                  {isEnglish ? "Play video" : "Prehrať video"}
                </span>
              </button>
            )}
            {playbackError && (
              <div role="status" className="absolute inset-x-3 bottom-4 rounded-2xl bg-card/95 p-3 text-sm text-forest shadow-card">
                <p>{isEnglish ? "Video could not play in this browser." : "Video sa v tomto prehliadači nepodarilo prehrať."}</p>
                <a href={skolkariVideo} target="_blank" rel="noopener noreferrer"
                  className="mt-2 inline-block font-display font-bold text-coral-dark underline underline-offset-2">
                  {isEnglish ? "Open video separately" : "Otvoriť video samostatne"}
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}


/** HOME preview uses three existing verified owner reviews; full archive is on the approach hub. */
export function HomeShortReviews({language="sk"}:{language?:"sk"|"en"}={}) {
  const en=language==="en";const originals=en?REVIEWS_EN:REVIEWS;const identities=new Set(originals.map(({name})=>reviewIdentity(name)));
  const catalog=[...(en?HERO_LEADING_REVIEWS_EN:HERO_LEADING_REVIEWS_SK),...[...originals].sort((a,b)=>rankOfReview(a.name,identities)-rankOfReview(b.name,identities))];
  return <section id={en?"more-reviews":"recenzie-dalsie"} data-home-short-reviews className="scroll-mt-24 bg-white px-4 py-10 sm:px-8 sm:py-14"><div className="mx-auto max-w-5xl text-center"><h2 className="section-title text-3xl sm:text-4xl">{en?"What our daycare dog owners wrote about us":"Čo o nás napísali majitelia škôlkarov"}</h2><ReviewVerification language={language}/><div className="mt-6"><div data-home-reviews-mobile className="lg:hidden"><ManualReviewCarousel reviews={catalog.slice(0,6)} language={language} pageSize={1} depth editorialUpdates newPublicPhotos/></div><div data-home-reviews-desktop className="hidden lg:block"><ManualReviewCarousel reviews={catalog.slice(0,3)} language={language} pageSize={1} depth editorialUpdates newPublicPhotos/></div></div></div></section>;
}

/** The English page retains every existing translated review without linking to an untranslated hub. */
export function EnglishReviewArchive(){const identities=new Set(REVIEWS_EN.map(({name})=>reviewIdentity(name)));const catalog=[...HERO_LEADING_REVIEWS_EN,...[...REVIEWS_EN].sort((a,b)=>rankOfReview(a.name,identities)-rankOfReview(b.name,identities))];return <section id="en-review-archive" className="scroll-mt-24 bg-white px-4 py-10"><div className="mx-auto max-w-5xl text-center"><h2 className="section-title text-3xl">More reviews from dog owners</h2><ReviewVerification language="en"/><div data-hub-reviews-mobile className="lg:hidden"><ManualReviewCarousel reviews={catalog} language="en" pageSize={1} editorialUpdates newPublicPhotos/></div><div data-hub-reviews-desktop className="hidden lg:block"><ManualReviewCarousel reviews={catalog} language="en" pageSize={9} editorialUpdates newPublicPhotos/></div></div></section>}

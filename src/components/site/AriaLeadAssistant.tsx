import { ARIA_QUESTION_LABELS, PUBLIC_ARIA_GREETING } from "@/content/aria-question-labels";
import { lazy, Suspense, useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { BookOpen, Euro, Menu, PawPrint, ShieldCheck, UsersRound, X, ArrowRight } from "lucide-react";
import { AriaChatBoundary } from "./AriaChatBoundary";
import { AriaChatBadge } from "./AriaChatBadge";
import { AriaWelcomeShape } from "./AriaWelcomeShape";
import { AriaReturnToTop } from "./AriaReturnToTop";
import { useAriaTestMotion } from "./useAriaTestMotion";
import { ARIA_HEAD_DATA_URI } from "@/assets/aria-assistant-head";
// Keep the chat chunk cached; preload on LEAD for an immediate first open.
const loadAriaChat = () => import("./AriaGuidedChat").then((module) => ({ default: module.AriaGuidedChat }));
const AriaGuidedChat = lazy(loadAriaChat);
import { publicRasterLogoSources, ariaPortraitSources } from "@/lib/public-responsive-images";
import { DAYCARE_ELIGIBILITY_ANSWER } from "@/content/daycare-eligibility";
import { FIRST_VISIT_ANSWER, PRICING } from "@/content/site";
import { AdmissionVaccinationList, ARIA_PREVIEW_REQUIREMENTS, AriaHighlightedText } from "@/components/site/AriaPreviewText";
import { trackCookielessInteraction, trackAriaChatAction } from "@/lib/cookieless-interactions";
import { trackMarketingInteraction } from "@/lib/analytics";

type Panel = "pricing" | "requirements" | "faq" | "menu" | null;

const QUESTIONS = [
  {
    title: ARIA_QUESTION_LABELS.eligibility,
    answer: DAYCARE_ELIGIBILITY_ANSWER,
  },
  {
    title: ARIA_QUESTION_LABELS.puppy,
    answer: "Áno. Potrebujú platné očkovania proti besnote, DHPPi+L podľa požadovanej schémy a kotercovému kašľu. Vek a pripravenosť na kolektív posudzujeme individuálne.",
  },
  {
    title: ARIA_QUESTION_LABELS.first_visit,
    answer: FIRST_VISIT_ANSWER,
  },
] as const;

export function AriaLeadAssistant({
  onOpenInfo,
  onOpenInterest,
  onOpenPuppyChecker,
  onRevealInlineForm,
  openChatRef,
  hidden = false,
  trackingPrefix = "aria_preview_v3",
  requirementsSectionId = "lead-requirements",
  puppyStartSectionId,
  anchorOverrides,
  guidedChatPreview = false,
  leadChat = false,
  compactPricingLauncher = false,
  desktopRequirements = false,
  priceOnlyLauncher = false,
  minimizeOutsideHero = false,
  useHomeLauncher = false,
  useRefinedBubbles = false,
  hidePuppyQuestion = false,
  portraitSrc = ARIA_HEAD_DATA_URI,
  portraitOnRight = false,
  sectionNavigation = false,
  testMotion = false,
}: {
  onOpenInfo: () => void;
  onOpenInterest: () => void;
  onOpenPuppyChecker: () => void;
  onRevealInlineForm?: (() => void) | undefined;
  /** Optional entry point for the paid Hero CTA; reuse the same tracked chat. */
  openChatRef?: Ref<{ open: () => void }> | undefined;
  hidden?: boolean;
  trackingPrefix?: string;
  requirementsSectionId?: string;
  /** Starts the puppy speech only once the visitor reaches this section. */
  puppyStartSectionId?: string;
  anchorOverrides?: Record<string, string>;
  /** Enables the guided Aria on the lead landing and its QA twin. */
  guidedChatPreview?: boolean;
  /** Existing chat behavior with the approved paid left-side launcher, without its navigation. */
  leadChat?: boolean;
  /** Public campaign/puppy only: one persistent external pricing shortcut. */
  compactPricingLauncher?: boolean;
  desktopRequirements?: boolean;
  /** Keep the greeting with exactly one external question; the full chat remains available. */
  priceOnlyLauncher?: boolean;
  minimizeOutsideHero?: boolean;
  useHomeLauncher?: boolean;
  /** Reuse the approved speech design without changing when the launcher is shown. */
  useRefinedBubbles?: boolean;
  /** Puppy landing already has the single eligibility checker in its Hero. */
  hidePuppyQuestion?: boolean;
  /** Optional approved high-resolution portrait, scoped to this route. */
  portraitSrc?: string;
  /** Reuse the preview\'s right-side speech outline without enabling its chatbot. */
  portraitOnRight?: boolean;
  /** Paid LEAD shortcuts stay separate from preview chatbot. */
  sectionNavigation?: boolean;
  /** Approved frame experiment: opt-in only on /test-aria/. */
  testMotion?: boolean;
}) {
  const rightAlignedBubble = guidedChatPreview || portraitOnRight;
  const refinedBubbles = leadChat && compactPricingLauncher && (minimizeOutsideHero || useRefinedBubbles) && !rightAlignedBubble;
  const liquidFillId = "aria-liquid-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [stage, setStage] = useState<"intro" | "puppy" | "contact">("intro");
  const stageRef = useRef<"intro" | "puppy" | "contact">("intro");
  const [panel, setPanel] = useState<Panel>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const unifiedLauncher = useHomeLauncher || trackingPrefix === "lead_landing_aria";
  const [launcherHydrated, setLauncherHydrated] = useState(false);
  useEffect(() => { if (unifiedLauncher) setLauncherHydrated(true); }, [unifiedLauncher]);
  // Paint the public welcome on the server, but only expose its action once
  // React can handle the first click. No dependency on storage or the lazy chat.
  const launcherPending = unifiedLauncher && !launcherHydrated;
  const motion = useAriaTestMotion(testMotion, hidden || chatOpen);
  const idlePrompt = testMotion && motion.mobile && motion.phase === "idle";
  const scrolling = testMotion && motion.mobile && (motion.phase === "scrolling" || motion.blocked);
  const [chatReady, setChatReady] = useState(false);
  useEffect(() => {
    if (!leadChat) return;
    let active = true;
    void loadAriaChat().then(() => { if (active) setChatReady(true); }).catch(() => {});
    return () => { active = false; };
  }, [leadChat]);
  const [chatActivated, setChatActivated] = useState(false);
  const [requestedChatQuestion, setRequestedChatQuestion] = useState<"pricing" | "requirements" | null>(null);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);
  const [pricingVisitOpen, setPricingVisitOpen] = useState(false);
  const [activeLeadSection, setActiveLeadSection] = useState("");
  const [pastLeadHero, setPastLeadHero] = useState(false);
  const [pastScrollStart, setPastScrollStart] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [formInUse, setFormInUse] = useState(false);
  const [chatDismissed, setChatDismissed] = useState(false);
  const minimized = minimizeOutsideHero && mobile && !chatOpen && ((unifiedLauncher ? pastScrollStart : pastLeadHero) || chatDismissed);
  const launcherSuppressed = minimizeOutsideHero && formInUse;
  const assistantRef = useRef<HTMLElement>(null);

  // Paid-only: use the actual Hero boundary, not a timer or raw scrollY.
  useEffect(() => {
    if (!leadChat || (compactPricingLauncher && !minimizeOutsideHero) || hidden) return;
    const hero = document.querySelector<HTMLElement>("main > section.hero-safe-top");
    if (useHomeLauncher) {
      // Puppy uses the same fixed scroll threshold as HOME, not the paid
      // landing's optional Hero/enquiry geometry.
      const read = () => setPastScrollStart(window.scrollY > 50);
      read();
      window.addEventListener("scroll", read, { passive: true });
      return () => window.removeEventListener("scroll", read);
    }
    if (!hero) return;
    // A standalone visit form later on the page must not extend the Hero launcher zone.
    const paidForm = minimizeOutsideHero
      ? hero.parentElement?.querySelector<HTMLElement>("[data-paid-hero-inline]:not([data-paid-single-visit] [data-paid-hero-inline])") ?? null
      : null;
    let frame = 0;
    const update = () => {
      frame = 0;
      const openForm = paidForm?.getClientRects().length ? paidForm : null;
      const bottom = (openForm || hero).getBoundingClientRect().bottom;
      const viewport = window.visualViewport;
      // Fold when the fixed bubble would begin to cover the next section,
      // not when the entire padded Hero finally leaves the screen.
      const boundary = openForm ? (viewport?.height ?? window.innerHeight) + (viewport?.offsetTop ?? 0) - 125 : 0;
      if (unifiedLauncher) setPastScrollStart(window.scrollY > 50);
      setPastLeadHero(previous => previous ? bottom <= boundary + 24 : bottom <= boundary);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    observer.observe(hero);
    if (paidForm) observer.observe(paidForm);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    // A modal can restore the page to the same scroll offset in WebKit.
    // Re-measure after the launcher remounts, even if no scroll event arrives.
    schedule();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [leadChat, compactPricingLauncher, hidden, minimizeOutsideHero, unifiedLauncher, useHomeLauncher]);

  useEffect(() => {
    if (!minimizeOutsideHero || hidden) return;
    const smallScreen = window.matchMedia(useHomeLauncher ? "(max-width: 1023px)" : "(max-width: 639px)");
    const viewport = window.visualViewport;
    let frame = 0;
    const measure = () => {
      frame = 0;
      setMobile(smallScreen.matches);
      const focused = document.activeElement;
      // DialogContent is portaled, so an input in our open chat is not
      // necessarily a DOM descendant of the floating launcher.
      // Focus is restored to the launcher after closing. The closed
      // launcher is not the chat, and must still yield to the keyboard.
      const inChat = chatOpen && Boolean(assistantRef.current?.contains(focused) ||
        focused?.closest('[data-aria-chat][data-state="open"]'));
      // A heading focused for step announcements is not an active form control.
      const form = focused?.matches("input, select, textarea, button, [contenteditable=true]") &&
        focused.closest("form, [data-aria-puppy-card]");
      const keyboard = viewport && viewport.scale === 1 &&
        window.innerHeight - viewport.height > 120;
      // Keep the form state mounted when a visitor briefly uses another form.
      setFormInUse(!inChat && Boolean(form || keyboard));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    document.addEventListener("focusin", schedule);
    document.addEventListener("focusout", schedule);
    viewport?.addEventListener("resize", schedule);
    smallScreen.addEventListener("change", schedule);
    measure();
    return () => {
      document.removeEventListener("focusin", schedule);
      document.removeEventListener("focusout", schedule);
      viewport?.removeEventListener("resize", schedule);
      smallScreen.removeEventListener("change", schedule);
      cancelAnimationFrame(frame);
    };
  }, [minimizeOutsideHero, hidden, chatOpen, useHomeLauncher]);

  const speechRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLImageElement>(null);
  // Avoid fake SVG tail coordinates in SSR and before the first measurement.
  const [speechGeometry, setSpeechGeometry] = useState<{
    width: number; height: number; tipX: number; tipY: number;
  } | null>(null);

  // One path owns both the speech balloon and its tail. The tip follows
  // the portrait itself rather than nominal dock padding.
  useEffect(() => {
    if (hidden) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const bubble = speechRef.current?.getBoundingClientRect();
      const head = portraitRef.current?.getBoundingClientRect();
      if (!bubble?.width || !bubble.height || !head?.width || !head.height) return;
      const next = {
        width: Math.round(bubble.width),
        height: Math.round(bubble.height),
        tipX: Math.round(head.left + head.width * (rightAlignedBubble ? 0.32 : refinedBubbles ? 0.72 : sectionNavigation ? 0.88 : 0.68) - bubble.left),
        tipY: Math.round(head.top + head.height * (rightAlignedBubble ? 0.65 : refinedBubbles ? 0.78 : sectionNavigation ? 0.62 : 0.43) - bubble.top),
      };
      setSpeechGeometry(prev =>
        prev && Object.keys(next).every(key => prev[key as keyof typeof next] === next[key as keyof typeof next]) ? prev : next);
    };
    const requestMeasure = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(requestMeasure);
    if (speechRef.current) observer.observe(speechRef.current);
    if (portraitRef.current) observer.observe(portraitRef.current);
    window.addEventListener("resize", requestMeasure);
    window.visualViewport?.addEventListener("resize", requestMeasure);
    requestMeasure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", requestMeasure);
      window.visualViewport?.removeEventListener("resize", requestMeasure);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [hidden, stage, guidedChatPreview, rightAlignedBubble, chatOpen, panel, idlePrompt, minimized, launcherSuppressed, refinedBubbles, sectionNavigation]);

  // Stable sections rather than flipping a bubble on every scroll pixel.
  // Hysteresis keeps iOS browser chrome resizing from thrashing the dock.
  useEffect(() => {
    if (leadChat) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // Reuse the homepage dock's measured section threshold in this existing RAF.
      if (sectionNavigation) {
        let active = "", lastTop = -Infinity;
        for (const [id, key] of [["aria-hero-form", "interest"], ["aria-caretakers", "about"], ["aria-about", "about"], ["lead-pricing", "pricing"], ["lead-requirements", "requirements"], ["aria-first-visit-form", "interest"]]) {
          const el = document.getElementById(id!);
          const top = el?.getBoundingClientRect().top;
          if (el && !el.hidden && el.getClientRects().length && top !== undefined && top <= window.innerHeight * 0.34 && top >= lastTop) {
            active = key!;
            lastTop = top;
          }
        }
        setActiveLeadSection(active);
      }
      const previous = stageRef.current;
      const endOfRequirements = document.getElementById(requirementsSectionId)?.getBoundingClientRect().bottom ?? Infinity;
      const transition = Math.round(window.innerHeight * 0.4);
      let next: typeof previous;
      if (previous === "contact" ? endOfRequirements < transition + 36 : endOfRequirements < transition - 18) {
        next = "contact";
      } else if (puppyStartSectionId) {
        const caretakerTop = document.getElementById(puppyStartSectionId)?.getBoundingClientRect().top;
        // Only switch when the caretaker heading has entered the central
        // part of the screen, not while the first enquiry form is being read.
        const entryLine = window.innerHeight * 0.5;
        // Enter when the caretakers section actually reaches the viewport,
        // not merely after a few scroll pixels. The small hysteresis avoids
        // oscillating speech during iOS browser chrome resizing.
        const beforeCaretakers = caretakerTop === undefined ||
          caretakerTop > entryLine + (previous === "intro" ? 0 : 32);
        next = beforeCaretakers ? "intro" : "puppy";
      } else if (previous === "intro" ? window.scrollY < 170 : window.scrollY < 80) {
        // Preserve the puppy-focused organic page's existing schedule.
        next = "intro";
      } else {
        next = "puppy";
      }
      if (previous !== next) {
        stageRef.current = next;
        setStage(next);
      }
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [requirementsSectionId, puppyStartSectionId, sectionNavigation, leadChat]);

  useEffect(() => {
    // Reserve the desktop scrollbar gutter while this assistant is mounted.
    const html = document.documentElement;
    const previous = html.style.scrollbarGutter;
    html.style.scrollbarGutter = "stable";
    return () => { html.style.scrollbarGutter = previous; };
  }, []);

  useEffect(() => {
    if (!panel) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    const prevBodyPadding = body.style.paddingRight;
    // Fallback for Safari versions that do not support scrollbar-gutter.
    const supportsGutter = CSS.supports("scrollbar-gutter", "stable");
    const scrollbarWidth = window.innerWidth - html.clientWidth;
    if (!supportsGutter && scrollbarWidth > 0) {
      body.style.paddingRight = (parseFloat(getComputedStyle(body).paddingRight) + scrollbarWidth) + "px";
    }
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      body.style.paddingRight = prevBodyPadding;
    };
  }, [panel]);

  useEffect(() => {
    if (!panel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel]);

  function track(action: string) {
    void trackCookielessInteraction("nav_click", trackingPrefix + "_" + action, "sk");
  }

  function jump(id: string, action: string) {
    track(action);
    if (id === "aria-hero-form" && onRevealInlineForm) {
      setPanel(null);
      onRevealInlineForm();
      return;
    }
    if (guidedChatPreview && id === "lead-pricing")
      trackMarketingInteraction("view_pricing", trackingPrefix + "_pricing");
    setPanel(null);
    const target = document.getElementById(anchorOverrides?.[id] ?? id);
    if (!target) return;
    const top = window.scrollY + target.getBoundingClientRect().top - 86;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      window.scrollTo({ top: Math.max(top, 0), behavior: reduceMotion ? "auto" : "smooth" });
    }));
  }

  function goToLeadSection(id: string, action: string) {
    // Preserve the existing pricing-view signal while replacing the paid
    // above-dock pricing popup with navigation to the real pricing section.
    if (id === "lead-pricing") {
      trackMarketingInteraction("view_pricing", trackingPrefix + "_pricing");
    }
    jump(id, action);
  }

  function toggle(next: Exclude<Panel, null>) {
    if (guidedChatPreview) setChatOpen(false);
    track(next);
    // Keep the previous dock's GA4 / Meta pricing-view signal, separate from
    // the cookieless nav_click and any later, successful Lead conversion.
    if (next === "pricing" && panel !== "pricing") {
      trackMarketingInteraction("view_pricing", trackingPrefix + "_pricing");
    }
    setPanel(panel === next ? null : next);
  }


  function openInfo() {
    setChatOpen(false);
    track("info");
    setPanel(null);
    onOpenInfo();
  }

  function openInterest() {
    setChatOpen(false);
    track("interest");
    setPanel(null);
    onOpenInterest();
  }

  function openPuppy() {
    setChatOpen(false);
    track("puppy_checker_modal");
    setPanel(null);
    onOpenPuppyChecker();
  }

  const optionClass = "flex min-h-11 w-full items-center justify-between gap-2 rounded-2xl border border-forest/10 bg-white/75 px-3 py-2.5 text-left text-sm font-semibold text-forest transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral";
  const ctaClass = "flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-coral px-4 py-2.5 text-center font-display text-sm font-bold text-white shadow-sm transition hover:bg-coral-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest";
  const itemClass = "flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[10px] px-0.5 text-center text-forest transition-colors aria-expanded:bg-secondary/75 hover:bg-white/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral";


  function closeTrackedChat() {
    if (trackingPrefix === "lead_landing_aria") trackAriaChatAction("close");
    setChatDismissed(true);
    setChatOpen(false);
    if (unifiedLauncher) requestAnimationFrame(() => {
      assistantRef.current?.querySelector<HTMLButtonElement>("[data-aria-chat-trigger]")?.focus({ preventScroll: true });
    });
  }

  useEffect(() => {
    if (!chatOpen || trackingPrefix !== "lead_landing_aria") return;
    const leave = () => trackAriaChatAction("leave");
    const resume = (event: PageTransitionEvent) => { if (event.persisted) trackAriaChatAction("resume"); };
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", resume);
    return () => { window.removeEventListener("pagehide", leave); window.removeEventListener("pageshow", resume); };
  }, [chatOpen, trackingPrefix]);

  function openChat(questionId?: "pricing" | "requirements", launcher = false) {
    if ((!guidedChatPreview && !leadChat) || chatOpen) return;
    if (trackingPrefix === "lead_landing_aria") {
      trackAriaChatAction("open");
      if (launcher) trackAriaChatAction("launcher_click");
    }
    setPanel(null);
    setRequestedChatQuestion(questionId ?? null);
    setChatActivated(true);
    setChatOpen(true);
    void trackCookielessInteraction("explore_daycare", trackingPrefix + "_chat_open", "sk");
    if (questionId) void trackCookielessInteraction("explore_daycare", trackingPrefix + "_chat_bubble_" + questionId, "sk");
  }

  useImperativeHandle(openChatRef, () => ({ open: () => openChat() }));

  const outlineReady = speechGeometry !== null;
  const { width: sw, height: sh, tipX, tipY } =
    speechGeometry ?? (leadChat ? { width: 240, height: 104, tipX: -12, tipY: 52 } : { width: 0, height: 0, tipX: 0, tipY: 0 });
  // The preview portrait stays ABOVE the centered floating menu.
  // Keep the balloon's full rounded bottom border. Its right edge opens into
  // a short pair of Bezier curves: broad at the balloon, tapering to Aria's face.
  // Clamping both attachment heights keeps the tail away from the corner even
  // when the intro copy wraps differently on narrow iPhones.
  const tailTopY = Math.max(18, Math.min(sh - 37, tipY + 10));
  const tailBottomY = Math.min(sh - 16, Math.max(tailTopY + 24, tipY + 34));
  const rightSpeechPath = [
    "M 16 1",
    `L ${sw - 16} 1 Q ${sw - 1} 1 ${sw - 1} 16`,
    `L ${sw - 1} ${tailTopY}`,
    `C ${sw + 7} ${tailTopY - 5} ${tipX - 13} ${tipY + 2} ${tipX} ${tipY}`,
    `C ${tipX - 15} ${tipY + 12} ${sw - 1} ${tailBottomY - 7} ${sw - 1} ${tailBottomY}`,
    `L ${sw - 1} ${sh - 16} Q ${sw - 1} ${sh - 1} ${sw - 16} ${sh - 1}`,
    `L 16 ${sh - 1} Q 1 ${sh - 1} 1 ${sh - 16}`,
    "L 1 16 Q 1 1 16 1 Z",
  ].join(" ");
  // APP-01: the portrait is consistently anchored above/right of the dock.
  // A tail attached to the measured portrait tip folded into a spike when
  // the speech height changed. Keep the preview tail short, smooth and
  // *inside the side contour*, while the entire bottom remains rounded.
  // This is independent of viewport-induced portrait geometry/tipY.
  const previewBaseTop = Math.max(16, Math.min(sh - 36, Math.round(sh * 0.3)));
  const previewBaseBottom = Math.min(sh - 16, previewBaseTop + 20);
  const previewTipX = sw + 24;
  const previewTipY = Math.round((previewBaseTop + previewBaseBottom) / 2);
  const stablePreviewSpeechPath = [
    "M 16 1",
    `L ${sw - 16} 1 Q ${sw - 1} 1 ${sw - 1} 16`,
    `L ${sw - 1} ${previewBaseTop}`,
    `C ${sw + 5} ${previewBaseTop} ${sw + 16} ${previewTipY - 6} ${previewTipX} ${previewTipY}`,
    `C ${sw + 16} ${previewTipY + 6} ${sw + 5} ${previewBaseBottom} ${sw - 1} ${previewBaseBottom}`,
    `L ${sw - 1} ${sh - 16} Q ${sw - 1} ${sh - 1} ${sw - 16} ${sh - 1}`,
    `L 16 ${sh - 1} Q 1 ${sh - 1} 1 ${sh - 16}`,
    "L 1 16 Q 1 1 16 1 Z",
  ].join(" ");
  const leftSpeechPath = [
    "M 16 1",
    `L ${sw - 16} 1 Q ${sw - 1} 1 ${sw - 1} 16`,
    `L ${sw - 1} ${sh - 16} Q ${sw - 1} ${sh - 1} ${sw - 16} ${sh - 1}`,
    `L 30 ${sh - 1}`,
    `C 11 ${sh - 1} ${tipX + 15} ${tipY - 15} ${tipX} ${tipY}`,
    `C ${tipX + 12} ${tipY - 13} 2 ${sh - 11} 1 ${sh - 19}`,
    `L 1 16 Q 1 1 16 1 Z`,
  ].join(" ");
  // Paid navigation keeps Aria on the left. The tip is still measured against
  // her outer cheek, shortening the pointer rather than crossing her face;
  // neither the top nor the rounded bottom is interrupted.
  // The side tail must land on the LEFT of the balloon, outside its text
  // surface. Its base follows the head vertically, but stays clear of the
  // rounded corners for short puppy/contact as well as taller desktop copy.
  const paidTipY = Math.max(22, Math.min(sh - 22, tipY));
  const paidLeftBaseTop = Math.max(16, Math.min(sh - 36, paidTipY - 9));
  const paidLeftBaseBottom = Math.min(sh - 16, paidLeftBaseTop + 18);
  const paidLeftSpeechPath = [
    "M 16 1",
    `L ${sw - 16} 1 Q ${sw - 1} 1 ${sw - 1} 16`,
    `L ${sw - 1} ${sh - 16} Q ${sw - 1} ${sh - 1} ${sw - 16} ${sh - 1}`,
    `L 16 ${sh - 1} Q 1 ${sh - 1} 1 ${sh - 16}`,
    `L 1 ${paidLeftBaseBottom}`,
    ...(leadChat ? [
      `C 1 ${paidLeftBaseBottom - 5} ${tipX + 8} ${paidTipY + 5} ${tipX + 1.5} ${paidTipY + 1.5}`,
      `Q ${tipX - 1.5} ${paidTipY} ${tipX + 1.5} ${paidTipY - 1.5}`,
      `C ${tipX + 8} ${paidTipY - 5} 1 ${paidLeftBaseTop + 5} 1 ${paidLeftBaseTop}`,
    ] : [
    `C -6 ${paidLeftBaseBottom} ${tipX + 12} ${paidTipY + 7} ${tipX} ${paidTipY}`,
    `C ${tipX + 10} ${paidTipY + 1} -4 ${paidLeftBaseTop + 3} 1 ${paidLeftBaseTop}`,
    ]),
    "L 1 16 Q 1 1 16 1 Z",
  ].join(" ");
  // A single outline joins the rounded silhouette and the short mouth-side tail.
  const refinedTipX = Math.max(-20, Math.min(-6, tipX));
  const refinedTipY = Math.max(23, Math.min(sh - 23, tipY));
  const refinedTop = refinedTipY - 5;
  const refinedBottom = refinedTipY + 1;
  const refinedPath = [
    "M 19 .5",
    `H ${sw - 19} Q ${sw - .5} .5 ${sw - .5} 19`,
    `V ${sh - 19} Q ${sw - .5} ${sh - .5} ${sw - 19} ${sh - .5}`,
    `H 19 Q .5 ${sh - .5} .5 ${sh - 19}`,
    `V ${refinedBottom} Q -5 ${refinedBottom + .3} ${refinedTipX} ${refinedBottom + .5}`,
    `Q -4 ${refinedTop + 3} .5 ${refinedTop}`,
    "V 19 Q .5 .5 19 .5 Z",
  ].join(" ");
  // The paid shell has one continuous fill and perimeter: the corner curves
  // to the portrait instead of adding a pointer to the middle of the side.
  const paidCornerTop = sh - 24;
  const paidCornerBottom = sh - 1;
  const paidCornerTipY = Math.max(sh - 14, Math.min(sh + 1, tipY));
  const paidCornerPath = [
    "M 23 .5",
    `H ${sw - 23} Q ${sw - .5} .5 ${sw - .5} 23`,
    `V ${sh - 23} Q ${sw - .5} ${sh - .5} ${sw - 23} ${sh - .5}`,
    `H 21 Q 11 ${sh - .5} 7 ${sh - 5}`,
    `Q -4 ${sh + 2} ${refinedTipX} ${paidCornerTipY}`,
    `C -6 ${paidCornerTipY - 2} .5 ${sh - 14} .5 ${paidCornerTop}`,
    "V 23 Q .5 .5 23 .5 Z",
  ].join(" ");
  const speechPath = priceOnlyLauncher ? paidCornerPath : refinedBubbles ? refinedPath : guidedChatPreview ? stablePreviewSpeechPath :
    sectionNavigation && !portraitOnRight ? paidLeftSpeechPath :
    rightAlignedBubble ? rightSpeechPath : leftSpeechPath;

  if (hidden) return null;

  return (
    <aside ref={assistantRef} data-aria-mobile-minimized={minimized || undefined} data-aria-launcher-suppressed={launcherSuppressed || undefined} inert={launcherSuppressed} aria-hidden={launcherSuppressed || undefined} aria-label="Aria – sprievodkyňa Chvostíkovom" data-aria-guide data-home-public-aria={useHomeLauncher || undefined} data-puppy-aria-parity={useHomeLauncher || undefined} data-public-aria-launcher={unifiedLauncher || undefined} data-public-aria-ready={unifiedLauncher ? launcherHydrated : undefined} data-aria-price-only-launcher={priceOnlyLauncher || undefined} data-aria-refined-bubbles={refinedBubbles || undefined} data-aria-lead-chat={leadChat || undefined} data-aria-compact-pricing={compactPricingLauncher || undefined} data-aria-test-motion={testMotion ? motion.phase : undefined} data-aria-controls-blocked={testMotion && motion.blocked || undefined} data-aria-motion-ready={testMotion ? motion.ready : undefined} data-intro={stage === "intro" ? "true" : "false"} data-aria-stage={stage}
      className="pointer-events-none fixed inset-x-0 bottom-[max(94px,calc(env(safe-area-inset-bottom)+78px))] z-40 px-2 sm:bottom-4 sm:px-4">
      <div className="pointer-events-none relative mx-auto w-full max-w-[690px] pb-0">
        {panel && (
          <div role="region" aria-label={"Aria: " + panel} data-aria-panel={panel}
            className="pointer-events-auto absolute bottom-[calc(100%+9px)] left-0 right-0 z-20 max-h-[min(63dvh,500px)] overflow-y-auto overscroll-contain rounded-[26px] border border-white/75 bg-card/95 p-3 text-forest shadow-[0_14px_45px_rgba(17,65,41,.22)] ring-1 ring-forest/10 backdrop-blur-2xl sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {panel === "menu" ? (
                  <>
                    <img data-aria-menu-head {...ariaPortraitSources(portraitSrc, "36px")} alt="" width={36} height={36} className="size-8 shrink-0 object-contain sm:size-9" />
                    <h2 className="shrink-0 font-display text-[11px] font-bold min-[390px]:text-sm sm:text-base">Menu Chvostíkova</h2>
                    <img data-aria-menu-logo {...publicRasterLogoSources} alt="Chvostíkovo" width={120} height={24}
                      className="ml-1 h-4 w-auto max-w-[58px] min-w-0 object-contain min-[390px]:max-w-[82px] sm:max-w-[104px]" />
                  </>
                ) : (
                  <>
                    <img {...ariaPortraitSources(portraitSrc, "48px")} alt="" width={48} height={48} className="size-11 shrink-0 object-contain drop-shadow-md" />
                    <h2 className="font-display text-base font-bold">
                      {panel === "pricing" ? "Cenník škôlky" : panel === "requirements" ? "Podmienky prijatia" : "Aria odpovedá"}
                    </h2>
                  </>
                )}
              </div>
              <button type="button" aria-label="Zavrieť panel Arie" onClick={() => setPanel(null)}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral">
                <X size={20} aria-hidden />
              </button>
            </div>

            {panel === "pricing" && (
              <div className="mt-3 space-y-2" data-aria-pricing>
                {PRICING.map((item) => (
                  <article key={item.name} className="rounded-[18px] border border-forest/10 bg-white/85 px-3 py-3 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-sm font-bold text-forest">{item.highlight ? "Permanentka – 10 vstupov" : item.name}</h3>
                        {!item.highlight && <p className="mt-1 text-xs text-forest/65">1 vstup</p>}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-display text-2xl font-bold text-coral-dark">{item.price}</p>
                        {item.highlight && <p className="mt-1 text-xs font-bold text-forest">Ušetríte 50 €</p>}
                      </div>
                    </div>
                  </article>
                ))}
                <div className="rounded-[18px] border border-forest/10 bg-secondary/60 p-3">
                  <button type="button" aria-expanded={pricingVisitOpen} onClick={() => {
                      if (!pricingVisitOpen) void trackCookielessInteraction("explore_daycare", trackingPrefix + "_first_visit_pricing_details");
                      setPricingVisitOpen((v) => !v);
                    }}
                    className="mt-2 flex min-h-11 w-full items-center justify-between rounded-2xl border border-forest/15 bg-white/80 px-3 text-left text-sm font-semibold">
                    {ARIA_QUESTION_LABELS.first_visit} <span className="text-coral">{pricingVisitOpen ? "−" : "+"}</span>
                  </button>
                  {pricingVisitOpen && <div data-aria-first-visit className="mt-2 space-y-2 rounded-2xl bg-white/80 p-3">
                    {FIRST_VISIT_ANSWER.split(/\n+/).filter(Boolean).map((paragraph, i) =>
                      <p key={i} className="text-xs leading-relaxed text-forest/80"><AriaHighlightedText text={paragraph.trim()} /></p>)}
                    <button type="button" onClick={() => jump("lead-first-visit", "pricing_visit_steps")}
                      className="mx-auto mt-3 flex min-h-11 w-fit items-center justify-center rounded-full border border-coral/30 bg-card px-4 text-center text-sm font-bold text-coral-dark shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral">
                      Pozrieť 3 kroky prvej návštevy
                    </button>
                  </div>}
                </div>
                <button type="button" className={ctaClass} onClick={openInterest}>Mám záujem <ArrowRight size={16} aria-hidden /></button>
              </div>
            )}

            {panel === "requirements" && (
              <div className="mt-3 space-y-2" data-aria-requirements>
                {ARIA_PREVIEW_REQUIREMENTS.map((item, index) => (
                  <article key={item.title} className="rounded-2xl border border-forest/10 bg-white/85 px-3 py-3">
                    <div className="flex items-start gap-2">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-forest">{index + 1}</span>
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold">{item.title}</h3>
                        {index === 0 ? <AdmissionVaccinationList className="mt-1 space-y-1.5 text-xs leading-relaxed text-forest/75 sm:text-sm" /> : <p className="mt-1 text-xs leading-relaxed text-forest/75 sm:text-sm"><AriaHighlightedText text={item.text} /></p>}
                      </div>
                    </div>
                  </article>
                ))}
                <button type="button" className={ctaClass} onClick={openInfo}>Chcem sa informovať o škôlke</button>
              </div>
            )}

            {panel === "faq" && (
              <div className="mt-3 space-y-2" data-aria-faq>
                {QUESTIONS.map((entry, index) => (
                  <div key={entry.title} className="overflow-hidden rounded-2xl border border-forest/10 bg-white/80">
                    <button type="button" onClick={() => {
                        if (faqOpen !== index) {
                          const topic = index === 2 ? "faq_first_visit" : "faq_" + (index + 1);
                          void trackCookielessInteraction("explore_daycare", trackingPrefix + "_" + topic);
                        }
                        setFaqOpen(faqOpen === index ? null : index);
                      }}
                      aria-expanded={faqOpen === index}
                      className="flex min-h-11 w-full items-center justify-between gap-2 p-3 text-left text-sm font-bold">
                      {entry.title}<span className="text-coral">{faqOpen === index ? "−" : "+"}</span>
                    </button>
                    {faqOpen === index && (
                      <div className="space-y-3 border-t border-forest/10 px-3 py-3">
                        {entry.answer.split(/\n+/).map((paragraph, i) => <p key={i} className="text-xs leading-relaxed text-forest/80 sm:text-sm"><AriaHighlightedText text={paragraph.trim()} /></p>)}
                        {index === 1 && (
                          <button type="button" className={ctaClass} onClick={openPuppy}>
                            Overiť vhodnosť šteniatka <ArrowRight size={16} aria-hidden />
                          </button>
                        )}
                        {index === 2 && <button type="button" className={optionClass} onClick={() => jump("lead-first-visit", "visit_steps")}>Pozrieť 3 kroky prvej návštevy</button>}
                      </div>
                    )}
                  </div>
                ))}
                <button type="button" className={optionClass} onClick={() => jump("lead-faq", "all_faq")}>Ďalšie otázky na stránke <ArrowRight size={16} aria-hidden /></button>
              </div>
            )}

            {panel === "menu" && (
              <nav aria-label="Rozšírené menu Arie" className="mt-3 space-y-2" data-aria-menu>
                <button type="button" className={optionClass} onClick={() => jump("lead-benefits", "why")}>
                  <span><strong className="block text-sm">Prečo Chvostíkovo</strong><small className="block text-[11px] font-normal text-forest/65">3 dôvody, prečo si vybrať nás</small></span><ArrowRight size={16} aria-hidden />
                </button>
                <button type="button" className={optionClass} onClick={() => jump(sectionNavigation ? "lead-photo-carousel" : "aria-mosaic", "gallery")}>
                  <span><strong className="block text-sm">Fotogaléria</strong><small className="block text-[11px] font-normal text-forest/65">Nahliadnite do života škôlkarov</small></span><ArrowRight size={16} aria-hidden />
                </button>
                <button type="button" className={optionClass} onClick={() => jump("lead-first-visit", "first_visit")}>
                  <span><strong className="block text-sm">Prvá návšteva zadarmo</strong><small className="block text-[11px] font-normal text-forest/65">Ako fungujú naše tri kroky</small></span><ArrowRight size={16} aria-hidden />
                </button>
                <button type="button" className={optionClass} onClick={() => jump("aria-puppy-check", "puppy_section")}>
                  <span><strong className="block text-sm">Máte šteniatko?</strong><small className="block whitespace-nowrap text-[clamp(8px,2.3vw,10.5px)] font-normal tracking-[-0.02em] text-forest/65">Zistite, či vaše šteniatko spĺňa podmienky</small></span><ArrowRight size={16} aria-hidden />
                </button>
                <button type="button" className={optionClass} onClick={() => guidedChatPreview ? jump("aria-first-visit-form", "menu_interest_scroll") : openInfo()}>
                  <span><strong className="block text-sm">Chcem sa informovať</strong><small className="block text-[11px] font-normal text-forest/65">Nechajte nám kontakt a ozveme sa</small></span><ArrowRight size={16} aria-hidden />
                </button>
                <button type="button" className={optionClass} onClick={() => jump("lead-faq", "menu_all_faq")}>Všetky časté otázky <ArrowRight size={16} aria-hidden /></button>
              </nav>
            )}
          </div>
        )}

        {!minimized && !panel && !(chatOpen && (!leadChat || chatReady)) && (
          <div data-aria-message data-aria-suppressed={scrolling ? "true" : "false"} inert={scrolling} aria-hidden={scrolling || undefined}
            className={rightAlignedBubble ? "pointer-events-none mb-3 flex w-full justify-end pr-[85px] sm:pr-[110px]" : sectionNavigation ? "pointer-events-none mx-auto mb-3 flex w-[calc(100%-12px)] max-w-[440px] justify-start pl-[106px] sm:max-w-[500px] sm:pl-[120px]" : "pointer-events-none mb-2 flex w-full justify-start pl-[75px] sm:pl-[96px]"}>
            <div ref={speechRef} data-aria-speech data-aria-outline-ready={outlineReady}
              className={"relative isolate inline-flex min-h-[48px] w-fit max-w-[min(75vw,390px)] items-center px-3 py-2 text-forest sm:max-w-[390px]" +
                (unifiedLauncher || outlineReady || leadChat ? "" : " rounded-[16px] bg-card ring-2 ring-forest/70")}>
              {!unifiedLauncher && (outlineReady || leadChat) && <svg aria-hidden="true" data-aria-initial-outline={leadChat && !outlineReady ? true : undefined} data-aria-tail={outlineReady ? true : undefined} data-tip-x={refinedBubbles ? refinedTipX : guidedChatPreview ? previewTipX : tipX} data-tip-y={priceOnlyLauncher ? paidCornerTipY : refinedBubbles ? refinedTipY : guidedChatPreview ? previewTipY : sectionNavigation && !portraitOnRight ? paidTipY : tipY}
                data-tail-base-top={priceOnlyLauncher ? paidCornerTop : refinedBubbles ? refinedTop : guidedChatPreview ? previewBaseTop : sectionNavigation && !portraitOnRight ? paidLeftBaseTop : rightAlignedBubble ? tailTopY : undefined}
                data-tail-base-bottom={priceOnlyLauncher ? paidCornerBottom : refinedBubbles ? refinedBottom : guidedChatPreview ? previewBaseBottom : sectionNavigation && !portraitOnRight ? paidLeftBaseBottom : rightAlignedBubble ? tailBottomY : undefined}
                viewBox={`0 0 ${sw} ${sh}`} preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 -z-10 h-full w-full overflow-visible text-forest/70">
                {leadChat && !refinedBubbles && <defs>
                  <linearGradient id={liquidFillId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fff" stopOpacity=".96" />
                    <stop offset="42%" stopColor="#fff" stopOpacity=".88" />
                    <stop offset="72%" stopColor="var(--aria-liquid-warm)" stopOpacity=".90" />
                    <stop offset="100%" stopColor="var(--aria-liquid-rose)" stopOpacity=".92" />
                  </linearGradient>
                </defs>}
                <path d={speechPath} fill={unifiedLauncher ? "#763654" : priceOnlyLauncher ? "#fff" : refinedBubbles ? "#fffaf4" : leadChat ? "url(#" + liquidFillId + ")" : "var(--card)"} stroke={unifiedLauncher ? "#49213a" : priceOnlyLauncher ? "#231d22" : refinedBubbles ? "rgba(24,18,21,.58)" : "currentColor"} strokeWidth={refinedBubbles ? 1 : sectionNavigation && !portraitOnRight ? 1.4 : 1.8}
                  strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>}
              {unifiedLauncher ? (
                <button type="button" className="home-aria-bubble home-aria-prompt public-aria-invite" data-aria-bubble-greeting data-public-aria-open
                  disabled={launcherPending} style={launcherPending ? { cursor: "wait" } : undefined} aria-haspopup="dialog" aria-expanded={chatOpen} onClick={() => openChat(undefined, true)}>
                  <AriaWelcomeShape outlineReady={outlineReady} />
                  <span className="home-aria-greeting">{PUBLIC_ARIA_GREETING}</span>
                </button>
              ) : idlePrompt ? (
                <div className="pointer-events-auto relative z-10 min-w-0">
                  <p data-aria-idle-prompt className="font-display font-medium">Opýtaj sa ma na čokoľvek.</p>
                  <button type="button" data-aria-idle-chat-cta onClick={() => openChat(undefined, true)}
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[#b82e7f]/25 bg-white/85 px-3 py-1 text-center font-display text-xs font-bold text-[#26322b] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#9e336f]">
                    Opýtaj sa Arie
                  </button>
                </div>
              ) : stage === "intro" ? (
                (guidedChatPreview || leadChat) ? (
                  <div className={"pointer-events-auto relative z-10 min-w-0" + (leadChat ? " w-full" : "")}>
                    {leadChat ? (
                      <>
                        <p data-aria-bubble-greeting className="rounded-[14px_14px_14px_5px] bg-white/90 px-2 py-1.5 font-display font-medium text-[#26322b] shadow-sm">
                          {priceOnlyLauncher && <svg data-aria-greeting-tail aria-hidden="true" focusable="false" viewBox="0 0 16 10" preserveAspectRatio="none">
                            <path d="M16 0 H10 C10 4 6 8 0 9 C5 10 10 9 13 7 L16 8 Z" fill="currentColor" />
                          </svg>}
                          {refinedBubbles ? <>Ahoj, <strong className="font-bold">opýtaj sa</strong> ma, čo ťa <strong className="font-bold">zaujíma o škôlke</strong>.</> :
                            <>Ahoj, volám sa <strong className="font-extrabold text-coral-dark">Aria.</strong>
                            {compactPricingLauncher ? <>{" "}<strong className="font-extrabold">Čo ťa zaujíma o škôlke?</strong></> : <>{" "}<strong className="font-extrabold sm:hidden">Čo ťa zaujíma?</strong><strong className="hidden font-extrabold sm:inline">Čo ťa zaujíma v našej škôlke?</strong></>}</>}
                        </p>
                        <div data-aria-bubble-choices className={"mt-1.5 grid gap-1.5 " + (priceOnlyLauncher ? "grid-cols-1" : compactPricingLauncher ? (desktopRequirements ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1") : "grid-cols-2")}>
                          <button type="button" data-aria-bubble-question="pricing" onClick={() => openChat("pricing", true)}
                            className="min-h-11 min-w-0 rounded-xl border border-[#b82e7f]/25 bg-white/85 px-1 py-1 text-center font-display text-[11px] font-bold leading-tight text-[#26322b] shadow-sm hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#9e336f] sm:text-xs">
                            {refinedBubbles ? <span data-aria-price-label>{ARIA_QUESTION_LABELS.pricing}{priceOnlyLauncher && <svg data-aria-price-tail aria-hidden="true" focusable="false" viewBox="0 0 16 10" preserveAspectRatio="none">
                              <path d="M0 0 H6 C6 4 10 8 16 9 C11 10 6 9 3 7 L0 8 Z" fill="var(--paid-price-fill)" />
                            </svg>}</span> : ARIA_QUESTION_LABELS.pricing}
                          </button>
                          {!priceOnlyLauncher && (!compactPricingLauncher || desktopRequirements) && (!desktopRequirements && pastLeadHero ? (
                            <button type="button" data-aria-bubble-interest-cta aria-haspopup="dialog" onClick={openInterest}
                              className="min-h-11 min-w-0 rounded-xl border border-transparent bg-[#ffa414] px-1 py-1 text-center font-display text-[11px] font-bold leading-tight text-white shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#9e336f] sm:text-xs">
                              Mám záujem
                            </button>
                          ) : (
                            <button type="button" data-aria-bubble-question="requirements" onClick={() => openChat("requirements", true)}
                              className={"min-h-11 min-w-0 rounded-xl border border-[#b82e7f]/25 bg-white/85 px-1 py-1 text-center font-display text-[11px] font-bold leading-tight text-[#26322b] shadow-sm hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#9e336f] sm:text-xs" + (desktopRequirements ? " hidden lg:block" : "")}>
                              {ARIA_QUESTION_LABELS.requirements}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="font-display text-[11px] font-semibold leading-[1.4] tracking-normal sm:text-[13px]">
                          Ahoj, volám sa <strong className="font-extrabold text-coral-dark">Aria.</strong>{" "}
                          <strong className="font-extrabold text-forest">Čo ťa zaujíma o škôlke?</strong>
                        </p>
                        <button type="button" data-aria-bubble-chat-cta onClick={() => openChat(undefined, true)}
                          className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#ffa414] px-3 py-2 text-center text-[11px] font-extrabold leading-snug text-[#26322b] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9e336f] sm:text-xs">
                          Klikni a zisti viac <ArrowRight aria-hidden size={15} className="shrink-0" />
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="relative z-10 font-display text-[12px] leading-[1.4] font-semibold tracking-normal sm:text-[13px]">
                    Ahoj, volám sa <strong className="font-extrabold text-coral-dark">Aria.</strong>{" "}
                    <strong className="font-extrabold text-forest">Čo ťa zaujíma o škôlke?</strong>
                    <span className="mt-1.5 block text-[11px] font-medium leading-[1.35] text-forest/85 sm:text-xs">Zisti viac z našej ponuky nižšie.</span>
                  </p>
                )
              ) : stage === "puppy" ? (
                <div className="relative z-10 flex min-w-0 items-center justify-between gap-2">
                  <strong className="min-w-0 font-display text-[11px] font-semibold leading-tight text-forest">
                    Máte šteniatko? <span className="font-bold text-coral-dark">Zistite, či spĺňa podmienky.</span>
                  </strong>
                  <button type="button" onClick={() => jump("aria-puppy-check", "scroll_puppy_cta")}
                    className="pointer-events-auto ml-auto min-h-9 shrink-0 rounded-[11px] bg-coral px-3 text-xs font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest">
                    Overiť
                  </button>
                </div>
              ) : (
                <div className="relative z-10 flex min-w-0 items-center justify-between gap-2">
                  <strong className="min-w-0 font-display text-[11px] font-semibold leading-tight text-forest">
                    Chcete sa informovať? <span className="text-coral-dark">Vyplňte <strong>nezáväzný formulár</strong>.</span>
                  </strong>
                  <button type="button" onClick={() => guidedChatPreview ? jump("aria-first-visit-form", "bubble_contact_scroll") : openInfo()}
                    className="pointer-events-auto ml-auto min-h-9 shrink-0 rounded-[11px] bg-coral px-2.5 text-[11px] font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest">
                    Vyplniť
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        <div className={leadChat ? "pointer-events-none relative mx-auto h-0 w-[calc(100%-12px)] max-w-[440px] sm:max-w-[500px]" : "pointer-events-auto relative rounded-[16px] border border-forest/20 bg-card/95 px-1 py-0.5 text-forest shadow-[0_4px_18px_rgba(18,68,43,.13)] sm:px-2 " + (rightAlignedBubble || sectionNavigation ? "mx-auto w-[calc(100%-12px)] max-w-[440px] sm:max-w-[500px]" : "ml-[83px] sm:ml-[104px]")} data-aria-dock>
          {leadChat && <AriaReturnToTop enabled={!hidden && !chatOpen && !panel} />}
          {!leadChat && <div className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />}
          {leadChat ? (
            <button type="button" data-aria-chat-trigger aria-label="Porozprávať sa s Ariou" aria-haspopup="dialog" aria-expanded={chatOpen}
              disabled={launcherPending} onClick={() => openChat(undefined, true)} style={{ cursor: launcherPending ? "wait" : undefined, WebkitTapHighlightColor: "transparent", WebkitTouchCallout: "none", userSelect: "none" }}
              className="pointer-events-auto absolute bottom-[calc(100%+12px)] left-1 h-[92px] w-[92px] appearance-none rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:left-0 sm:h-[104px] sm:w-[104px]">
              <img ref={portraitRef} {...ariaPortraitSources(portraitSrc, "128px")} alt="Aria, psia pomocníčka" width={128} height={128}
                className="pointer-events-none h-full w-full object-contain contrast-[1.07] saturate-[1.03] drop-shadow-[0_3px_5px_rgba(0,0,0,.25)]" />
              {unifiedLauncher && <AriaChatBadge />}
              {testMotion && <span aria-hidden="true" data-aria-approved-frame={motion.frame} style={{ backgroundPosition: `${motion.frame * 100 / 6}% 0` }} />}
            </button>
          ) : guidedChatPreview ? (
            <button type="button" aria-label="Porozprávať sa s Ariou" aria-expanded={chatOpen}
              data-aria-chat-trigger onClick={() => openChat(undefined, true)} style={{ WebkitTapHighlightColor: "transparent", WebkitTouchCallout: "none", userSelect: "none" }}
              className={"aria-chat-portrait pointer-events-auto absolute bottom-[calc(100%+12px)] -right-1 h-[92px] w-[92px] max-w-none appearance-none rounded-full border-0 bg-transparent p-0 outline-none transition-none hover:bg-transparent active:bg-transparent focus:bg-transparent focus-visible:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:bottom-[calc(100%+12px)] sm:right-0 sm:h-[104px] sm:w-[104px] " + (panel ? "z-0" : "z-30")}> 
              <img ref={portraitRef} {...ariaPortraitSources(portraitSrc, "128px")} alt="Aria, psia pomocníčka" width={128} height={128}
                className="pointer-events-none h-full w-full object-contain contrast-[1.1] saturate-[1.05] drop-shadow-[0_3px_5px_rgba(0,0,0,.23)]" />
            </button>
          ) : (
            <img ref={portraitRef} {...ariaPortraitSources(portraitSrc, "128px")} alt="Aria, psia pomocníčka" width={128} height={128}
              className={portraitOnRight ? "pointer-events-none absolute bottom-[calc(100%+12px)] right-1 h-[92px] w-[92px] max-w-none object-contain contrast-[1.07] saturate-[1.03] drop-shadow-[0_3px_5px_rgba(0,0,0,.25)] sm:right-0 sm:h-[104px] sm:w-[104px]" : sectionNavigation ? "pointer-events-none absolute bottom-[calc(100%+12px)] left-1 h-[92px] w-[92px] max-w-none object-contain contrast-[1.07] saturate-[1.03] drop-shadow-[0_3px_5px_rgba(0,0,0,.25)] sm:left-0 sm:h-[104px] sm:w-[104px]" : "pointer-events-none absolute -bottom-1 -left-[86px] h-[84px] w-[84px] max-w-none object-contain contrast-[1.07] saturate-[1.03] drop-shadow-[0_3px_5px_rgba(0,0,0,.25)] sm:-left-[106px] sm:h-[99px] sm:w-[99px]"} />
          )}
          {!leadChat && <div data-aria-section-navigation={sectionNavigation || undefined} className="flex h-[52px] items-center gap-0.5">
            {sectionNavigation ? (
              <>
                <button type="button" className={itemClass} data-lead-nav-key="about" aria-current={activeLeadSection === "about" ? "location" : undefined} aria-label="O nás" onClick={() => goToLeadSection("aria-about", "about")}><UsersRound size={20} strokeWidth={1.9} aria-hidden /><span className="text-[9px] font-semibold sm:text-xs">O nás</span></button>
                <button type="button" className={itemClass} data-lead-nav-key="pricing" aria-current={activeLeadSection === "pricing" ? "location" : undefined} aria-label="Cenník škôlky" onClick={() => goToLeadSection("lead-pricing", "pricing")}><Euro size={20} strokeWidth={1.9} aria-hidden /><span className="text-[9px] font-semibold sm:text-xs">Cenník</span></button>
                <button type="button" className={itemClass} data-lead-nav-key="requirements" aria-current={activeLeadSection === "requirements" ? "location" : undefined} aria-label="Podmienky prijatia" onClick={() => goToLeadSection("lead-requirements", "requirements")}><ShieldCheck size={20} strokeWidth={1.9} aria-hidden /><span className="text-[9px] font-semibold sm:text-xs">Podmienky</span></button>
                <button type="button" className={itemClass} data-aria-interest-cta data-lead-nav-key="interest" aria-current={activeLeadSection === "interest" ? "location" : undefined} aria-label="Mám záujem o škôlku" onClick={() => goToLeadSection("aria-hero-form", "interest")}><PawPrint size={20} strokeWidth={1.9} aria-hidden /><span className="text-[9px] font-bold sm:text-xs">Záujem</span></button>
                <button type="button" className={itemClass} aria-label="Otvoriť menu" aria-expanded={panel === "menu"} onClick={() => toggle("menu")}><Menu size={20} strokeWidth={1.9} aria-hidden /><span className="text-[9px] font-semibold sm:text-xs">Menu</span></button>
              </>
            ) : (
              <>
            <button type="button" className={itemClass} aria-label="Cenník škôlky" aria-expanded={guidedChatPreview ? undefined : panel === "pricing"} onClick={() => guidedChatPreview ? jump("lead-pricing", "pricing_scroll") : toggle("pricing")}>
              <Euro size={20} strokeWidth={1.9} aria-hidden /><span className="text-[9px] font-semibold sm:text-xs">Cenník</span>
            </button>
            <button type="button" className={itemClass} aria-label="Podmienky prijatia" aria-expanded={guidedChatPreview ? undefined : panel === "requirements"} onClick={() => guidedChatPreview ? jump("lead-requirements", "requirements_scroll") : toggle("requirements")}>
              <ShieldCheck size={20} strokeWidth={1.9} aria-hidden /><span className="text-[9px] font-semibold sm:text-xs">Podmienky</span>
            </button>
            <button type="button" className={itemClass}
              aria-label={guidedChatPreview ? "O nás" : "Časté otázky"}
              aria-expanded={guidedChatPreview ? undefined : panel === "faq"}
              onClick={() => guidedChatPreview ? jump("aria-about", "about_scroll") : toggle("faq")}>
              {guidedChatPreview
                ? <UsersRound size={20} strokeWidth={1.9} aria-hidden />
                : <BookOpen size={20} strokeWidth={1.9} aria-hidden />}
              <span className="text-[9px] font-semibold sm:text-xs">{guidedChatPreview ? "O nás" : "FAQ"}</span>
            </button>
            <button type="button" className={itemClass} aria-label="Mám záujem o škôlku" onClick={() => guidedChatPreview ? jump("aria-first-visit-form", "interest_scroll") : openInterest()}>
              <PawPrint size={20} strokeWidth={1.9} aria-hidden /><span className="text-[9px] font-bold sm:text-xs">Záujem</span>
            </button>
            <button type="button" className={itemClass} aria-label="Otvoriť menu" aria-expanded={panel === "menu"} onClick={() => toggle("menu")}>
              <Menu size={20} strokeWidth={1.9} aria-hidden /><span className="text-[9px] font-semibold sm:text-xs">Menu</span>
            </button>

              </>
            )}
          </div>}
        </div>
        {(guidedChatPreview || leadChat) && (chatActivated || leadChat) && (
          <AriaChatBoundary open={chatOpen} onClose={closeTrackedChat}>
            <Suspense fallback={null}>
              <AriaGuidedChat open={chatOpen} publicPanel={useHomeLauncher ? "home" : unifiedLauncher ? "campaign" : undefined} initialQuestionId={requestedChatQuestion} dockless={leadChat} compactGreeting={refinedBubbles} refinedBubbles={refinedBubbles} briskTyping={compactPricingLauncher} portraitSrc={portraitSrc} hidePuppyQuestion={hidePuppyQuestion}
                trackingPrefix={trackingPrefix === "lead_landing_aria" ? "lead_landing_aria_chat" : hidePuppyQuestion ? trackingPrefix + "_chat" : "aria_preview_v3_chat"}
                formPrefix={trackingPrefix === "lead_landing_aria" ? "lead_landing_aria_chat" : hidePuppyQuestion ? trackingPrefix + "_chat" : "aria_preview_chat"}
                onClose={closeTrackedChat} />
            </Suspense>
          </AriaChatBoundary>
        )}
      </div>
    </aside>
  );
}

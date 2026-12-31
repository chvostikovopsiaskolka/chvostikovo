import { LanguageSwitch } from "./LanguageSwitch";
import { useEffect, useState, type MouseEvent } from "react";
import { ChevronDown, Menu, Package, Phone, X } from "lucide-react";
import { publicRasterLogoSources } from "@/lib/public-responsive-images";
import { PHONE, PHONE_PRETTY, APPLICATION_TITLE, APPLICATION_SUBTITLE } from "@/content/site";
import { FormDialog } from "./FormDialog";
import { LongForm } from "./Forms";
import { MobileDock } from "./MobileDock";
import { trackMarketingInteraction } from "@/lib/analytics";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";

const NAV_MOBILE_BEFORE_ABOUT = [
  { href: "#recenzie", label: "Recenzie" },
  { href: "#priestory", label: "Priestory" },
  { href: "#starostlivost", label: "Ako sa postaráme" },
  { href: "#preco", label: "Prečo škôlka" },
  { href: "#podmienky", label: "Podmienky" },
];

const NAV_MOBILE_AFTER_INFO = [
  { href: "#cennik", label: "Cenník" },
  { href: "#faq", label: "Časté otázky" },
  { href: "#kontakt", label: "Kontakt" },
];

const NAV_DESKTOP_BEFORE_ABOUT: { href: string; label: string }[] = [];

const NAV_DESKTOP_AFTER_ABOUT = [
  { href: "#starostlivost", label: "Ako sa postaráme" },
  { href: "#preco", label: "Prečo škôlka" },
  { href: "#faq", label: "Časté otázky" },
];

export function Header({
  homeSectionLinks = false,
  landingMinimal = false,
  landingTrackingSource = "landing_header",
  hideMobileDock = false,
  desktopHome = false,
  standaloneHome = false,
}: {
  homeSectionLinks?: boolean;
  landingMinimal?: boolean;
  landingTrackingSource?: string;
  hideMobileDock?: boolean;
  desktopHome?: boolean;
  standaloneHome?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [applicationSent, setApplicationSent] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  const sectionHref = (href: string) => (href.startsWith("/") ? href : homeSectionLinks ? `/${href}` : href);
  const logoHref = homeSectionLinks ? "/" : "#top";
  // Navigation-only events. These are not Meta leads or form conversions.
  const trackDesktopNav = (target: string) => {
    if (typeof window === "undefined" || window.innerWidth < 1024) return;
    void trackCookielessInteraction("nav_click", "desktop_nav_main_" + target, "sk");
  };

  useEffect(() => {
    if (!menuOpen) return;

    // iOS Safari can still scroll the page with overflow:hidden on body alone.
    // Freeze its position without changing the independently scrollable menu.
    const body = document.body;
    const html = document.documentElement;
    const scrollY = window.scrollY;
    const bodyProperties = ["position", "top", "left", "right", "width", "overflow"] as const;
    const htmlProperties = ["overflow", "overscroll-behavior"] as const;
    const savedBody = bodyProperties.map((name) => ({
      name,
      value: body.style.getPropertyValue(name),
      priority: body.style.getPropertyPriority(name),
    }));
    const savedHtml = htmlProperties.map((name) => ({
      name,
      value: html.style.getPropertyValue(name),
      priority: html.style.getPropertyPriority(name),
    }));

    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";

    return () => {
      for (const { name, value, priority } of savedBody) {
        if (value) body.style.setProperty(name, value, priority);
        else body.style.removeProperty(name);
      }
      for (const { name, value, priority } of savedHtml) {
        if (value) html.style.setProperty(name, value, priority);
        else html.style.removeProperty(name);
      }
      window.scrollTo(0, scrollY);
    };
  }, [menuOpen]);

  const closeMobileMenu = () => {
    setMenuOpen(false);
    setInfoOpen(false);
  };

  const handleSectionClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (homeSectionLinks || !href.startsWith("#")) {
      closeMobileMenu();
      return;
    }

    const target = document.getElementById(href.slice(1));
    if (!target) return;

    event.preventDefault();
    closeMobileMenu();

    // Wait until the mobile menu is removed before measuring the floating header.
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const headerBar = document.querySelector<HTMLElement>("header > div");
        const headerBottom = headerBar?.getBoundingClientRect().bottom ?? 72;
        const heading = target.querySelector<HTMLElement>("h1, h2");
        const previous = heading?.previousElementSibling;
        const anchor =
          previous instanceof HTMLElement && previous.classList.contains("uppercase")
            ? previous
            : heading ?? target;
        const top = window.scrollY + anchor.getBoundingClientRect().top - headerBottom - 12;

        window.history.replaceState(null, "", href);
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      });
    });
  };

  if (desktopHome && !landingMinimal) {
    return <>
      <MobileDock desktopHome standaloneHome={standaloneHome || homeSectionLinks} onApplicationOpen={() => { setApplicationSent(false); setOpen(true); }} />
      <FormDialog open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); if (!nextOpen) setApplicationSent(false); }} hideHeader={applicationSent} title={applicationSent ? "Prihláška odoslaná" : APPLICATION_TITLE} subtitle={APPLICATION_SUBTITLE}><LongForm onSent={() => setApplicationSent(true)} /></FormDialog>
    </>;
  }

  if (landingMinimal) {
    return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 hidden px-2 pt-2.5 lg:block min-[390px]:px-3 min-[390px]:pt-3">
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full bg-card/95 px-4 py-2.5 shadow-soft backdrop-blur-md min-[390px]:px-5 sm:px-6">
          <a href="/" className="shrink-0" aria-label="Chvostíkovo - domov">
            <img {...publicRasterLogoSources} alt="Chvostíkovo – psia škôlka Košice" className="h-5 w-auto sm:h-6" />
          </a>

          <a
            href={`tel:${PHONE}`}
            onClick={() => trackMarketingInteraction("phone_click", landingTrackingSource)}
            className="btn-coral inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[12px] leading-none whitespace-nowrap min-[390px]:px-5 min-[390px]:text-[13px] sm:px-6 sm:py-3 sm:text-sm"
          >
            <Phone className="size-4" />
            {PHONE_PRETTY}
          </a>
        </div>
      </header>
      {!hideMobileDock && <MobileDock onApplicationOpen={() => { setApplicationSent(false); setOpen(true); }} />}
      <FormDialog open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); if (!nextOpen) setApplicationSent(false); }} hideHeader={applicationSent} title={applicationSent ? "Prihláška odoslaná" : APPLICATION_TITLE} subtitle={APPLICATION_SUBTITLE}>
        <LongForm onSent={() => setApplicationSent(true)} />
      </FormDialog>
    </>
    );
  }

  return (
    <>
    <header className="fixed inset-x-0 top-0 z-50 hidden px-2 pt-2.5 lg:block min-[390px]:px-3 min-[390px]:pt-3">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-1 rounded-full bg-card/95 px-2.5 py-2 shadow-soft backdrop-blur-md min-[390px]:gap-1.5 min-[390px]:px-4 sm:gap-3 sm:px-6">
        <a href={logoHref} onClick={() => trackDesktopNav("top")} className="shrink-0">
          <img {...publicRasterLogoSources} alt="Chvostíkovo – psia škôlka Košice" className="h-[17px] w-auto min-[390px]:h-5 sm:h-6" />
        </a>

        <nav className="absolute left-[48%] hidden -translate-x-1/2 items-center gap-6 lg:flex">
          {NAV_DESKTOP_BEFORE_ABOUT.map((item) => (
            <a key={item.href} href={sectionHref(item.href)} onClick={(event) => { trackDesktopNav(item.href.slice(1)); handleSectionClick(event, item.href); }} className="font-display text-xs font-semibold whitespace-nowrap text-forest/80 transition-colors hover:text-coral">
              {item.label}
            </a>
          ))}

          <a
            href={sectionHref("#o-nas")}
            onClick={(event) => { trackDesktopNav("o-nas"); handleSectionClick(event, "#o-nas"); }}
            className="font-display text-xs font-semibold whitespace-nowrap text-forest/80 transition-colors hover:text-coral"
          >
            O nás
          </a>

          {[
            { href: "#cennik", label: "Cenník" },
            { href: "#podmienky", label: "Podmienky" },
          ].map((item) => (
            <a key={item.href} href={sectionHref(item.href)}
              onClick={(event) => { trackDesktopNav(item.href.slice(1)); handleSectionClick(event, item.href); }}
              className="font-display text-xs font-semibold whitespace-nowrap text-forest/80 transition-colors hover:text-coral">
              {item.label}
            </a>
          ))}

          <a
            href="/produkty"
            onClick={() => trackDesktopNav("produkty")}
            className="font-display text-xs font-semibold whitespace-nowrap text-forest/80 transition-colors hover:text-coral"
          >
            Produkty
          </a>

          {NAV_DESKTOP_AFTER_ABOUT.map((item) => (
            <a key={item.href} href={sectionHref(item.href)} onClick={(event) => { trackDesktopNav(item.href.slice(1)); handleSectionClick(event, item.href); }} className="font-display text-xs font-semibold whitespace-nowrap text-forest/80 transition-colors hover:text-coral">{item.label}</a>
          ))}
        </nav>

        <div className="flex items-center gap-1 min-[390px]:gap-1.5 sm:gap-3">
          <LanguageSwitch language="sk" />
          <button type="button" onClick={() => { trackDesktopNav("application"); closeMobileMenu(); setOpen(true); }} className="btn-coral px-2.5 py-2 text-[0.58rem] leading-none whitespace-nowrap min-[390px]:px-3 min-[390px]:text-[0.65rem] sm:px-6 sm:py-3 sm:text-sm">Prihláška do škôlky</button>
          <button type="button" aria-label="Otvoriť menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)} className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-forest transition-colors hover:bg-coral-soft min-[390px]:size-9 lg:hidden">
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mx-auto mt-2 max-h-[calc(100vh-5.5rem)] max-w-6xl overflow-y-auto overscroll-contain rounded-3xl bg-card/98 p-3 shadow-soft backdrop-blur-md lg:hidden">
          <nav className="flex flex-col">
            {NAV_MOBILE_BEFORE_ABOUT.map((item) => (
              <a key={item.href} href={sectionHref(item.href)} onClick={(event) => handleSectionClick(event, item.href)} className="rounded-2xl px-4 py-3 font-display text-sm font-semibold text-forest transition-colors hover:bg-secondary hover:text-coral">{item.label}</a>
            ))}

{NAV_MOBILE_AFTER_INFO.slice(0, 2).map((item) => (
              <a key={item.href} href={sectionHref(item.href)} onClick={(event) => handleSectionClick(event, item.href)} className="rounded-2xl px-4 py-3 font-display text-sm font-semibold text-forest transition-colors hover:bg-secondary hover:text-coral">{item.label}</a>
            ))}

            <a
              href={sectionHref("#o-nas")}
              onClick={(event) => handleSectionClick(event, "#o-nas")}
              className="rounded-2xl px-4 py-3 font-display text-sm font-semibold text-forest transition-colors hover:bg-secondary hover:text-coral"
            >
              O nás
            </a>

            <a
              href="/produkty"
              onClick={closeMobileMenu}
              className="flex items-center gap-2 rounded-2xl px-4 py-3 font-display text-sm font-semibold text-forest transition-colors hover:bg-secondary hover:text-coral"
            >
              <Package className="size-4 shrink-0 text-coral" /> Naše produkty
            </a>

            <button type="button" aria-expanded={infoOpen} onClick={() => setInfoOpen((value) => !value)} className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left font-display text-sm font-semibold text-forest transition-colors hover:bg-secondary hover:text-coral">
              Užitočné informácie <ChevronDown className={`size-4 transition-transform ${infoOpen ? "rotate-180" : ""}`} />
            </button>
            {infoOpen && (
              <div className="mx-2 mb-2 rounded-2xl bg-secondary/45 p-2">
                <a href="/psia-skolka-pre-steniatka" onClick={closeMobileMenu} className="block rounded-xl px-3 py-2.5 font-display text-sm font-semibold text-forest hover:bg-card">Psia škôlka pre šteniatka</a>
                <a href="/strazenie-psov-kosice" onClick={closeMobileMenu} className="block rounded-xl px-3 py-2.5 font-display text-sm font-semibold text-forest hover:bg-card">Stráženie psov Košice</a>
                <a href="/en/dog-daycare-kosice" lang="en" onClick={closeMobileMenu} className="block rounded-xl px-3 py-2.5 font-display text-sm font-semibold text-forest hover:bg-card">English information</a>
              </div>
            )}

            {NAV_MOBILE_AFTER_INFO.slice(2).map((item) => (
              <a key={item.href} href={sectionHref(item.href)} onClick={(event) => handleSectionClick(event, item.href)} className="rounded-2xl px-4 py-3 font-display text-sm font-semibold text-forest transition-colors hover:bg-secondary hover:text-coral">{item.label}</a>
            ))}
          </nav>
          <a href={`tel:${PHONE}`} onClick={closeMobileMenu} className="btn-coral mt-2 flex w-full items-center justify-center gap-2 py-3 text-sm"><Phone className="size-4" /> Zavolajte nám</a>
        </div>
      )}

      <FormDialog open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); if (!nextOpen) setApplicationSent(false); }} hideHeader={applicationSent} title={applicationSent ? "Prihláška odoslaná" : APPLICATION_TITLE} subtitle={APPLICATION_SUBTITLE}>
        <LongForm onSent={() => setApplicationSent(true)} />
      </FormDialog>
    </header>
    {!hideMobileDock && <MobileDock onApplicationOpen={() => { closeMobileMenu(); setApplicationSent(false); setOpen(true); }} />}
    </>
  );
}

import { DAYCARE_INTRO_ID } from "./DaycareIntro";
import { EnglishInquiryForm } from "./EnglishInquiryForm";
import { useEffect, useRef, useState } from "react";
import { FIRST_VISIT_HEADING, FIRST_VISIT_SUBHEADING, LeadStepForm } from "./LeadStepForm";
import { LEAD_REVIEW_GAP_PHOTOS } from "./DaycarePhotoCarousel";
import { PhotoLightbox } from "./PhotoLightbox";
import { FormDialog } from "./FormDialog";
import { LeadFormIntro } from "./LeadFormIntro";
import { Reviews } from "./Reviews";
import { PawTrailBackground } from "./PawTrailBackground";
import { SchoolmatesFormCrown } from "./SchoolmatesFormCrown";
import { trackMarketingInteraction } from "@/lib/analytics";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";

export function Hero({ onMobileInquiryOpen, mobileInquiryOpen, language = "sk" }: {
  onMobileInquiryOpen?: () => void;
  mobileInquiryOpen?: boolean;
  language?: "sk" | "en";
}) {
  const t = (sk: string, en: string) => language === "en" ? en : sk;
  const desktopSource = t("hero_desktop_inline", "en_hero_desktop_inline");
  const mobileSource = t("home_hero_interest_mobile", "en_hero_mobile_form");
  const visitCta = t("Dohodnite si úvodnú návštevu", "Arrange a first visit");
  const visitNote = t("Úvodná návšteva je bezplatná.", "The first visit is free.");
  const isHome = language === "sk";
  const [homeMobileInquiryOpen, setHomeMobileInquiryOpen] = useState(false);
  const [homeDesktopInquiryOpen, setHomeDesktopInquiryOpen] = useState(false);
  const desktopInquiryButtonRef = useRef<HTMLButtonElement>(null);
  const homeMobileInquiryRef = useRef<HTMLDivElement>(null);
  function focusHomeMobileInquiry() {
    const panel = homeMobileInquiryRef.current;
    panel?.querySelector<HTMLElement>("[data-lead-form-intro]")?.focus({ preventScroll: true });
    panel?.scrollIntoView({ block: "start" });
  }
  useEffect(() => {
    if (homeMobileInquiryOpen) focusHomeMobileInquiry();
  }, [homeMobileInquiryOpen]);

  function openInquiry(source: string) {
    trackMarketingInteraction("inquiry_cta", source, visitCta);
    void trackCookielessInteraction("inquiry_cta", source, language);
    if (isHome) {
      if (homeMobileInquiryOpen) focusHomeMobileInquiry();
      else setHomeMobileInquiryOpen(true);
    } else {
      onMobileInquiryOpen?.();
    }
  }
  const learnMore = () => <a id="home-hero-learn-more" data-home-hero-learn={isHome || undefined}
    href={isHome ? "#" + DAYCARE_INTRO_ID : "#en-benefits"} onClick={() => {
      trackMarketingInteraction("hero_learn_more", t("hero_desktop", "en_hero_desktop_cta"));
      void trackCookielessInteraction("explore_daycare", t("home_hero_desktop_20261028", "en_hero_desktop_cta"), language);
    }} className={isHome ? "hero-cta-primary min-h-11 max-w-[320px]" : "min-h-11 inline-flex items-center font-semibold text-forest hover:underline"}>{t("Chcem zistiť viac", "Learn more")}</a>;
  const [activePhoto, setActivePhoto] = useState<number | null>(null);

  return (
    <section id="top" className="hero-safe-top hero-safe-top-main relative overflow-hidden pt-7 pb-0 sm:pt-9 lg:pt-24 lg:pb-1">
      <PawTrailBackground />

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-0 text-center lg:pb-2 lg:text-left">
        {/* Mobile layout */}
        <div className="lg:hidden">
          <p className="mx-auto mt-1 min-[360px]:whitespace-nowrap font-display text-[8.5px] font-bold uppercase tracking-[0.12em] text-coral-dark min-[390px]:mt-2 min-[390px]:text-[9px] min-[430px]:text-[10px] sm:text-sm sm:tracking-[0.16em]">
            {t("Denná starostlivosť o stredných a veľkých psíkov", "Daycare for medium and large dogs")}
          </p>

          <h1 data-marketing-hero-title className="mt-4 text-[clamp(22px,7.2vw,33px)] leading-[1.06] tracking-[-0.035em] text-forest min-[480px]:text-[37px] min-[560px]:text-[43px] sm:text-5xl">
            <span className="block">{t("Psia škôlka v Košiciach,", "Dog daycare in Košice")}</span>
            <span className="block">{t("ktorú si ", "your dog ")}<span data-home-mobile-orange-phrase className="text-coral-dark">{t("váš psík zamiluje", "will love")}</span></span>
          </h1>

          {/* Reuse the exact two approved LEAD photos, without new assets. */}
          <div data-home-hero-photos className="mx-auto mt-6 grid w-full max-w-xl grid-cols-2 gap-2.5 sm:gap-4">
            {LEAD_REVIEW_GAP_PHOTOS.map((photo, index) => (
              <button key={photo.src} data-home-hero-photo={index + 1}
                type="button" aria-label={language === "en" ? `Open daycare photo ${index + 1}` : `Zobraziť fotografiu: ${photo.alt}`}
                onClick={() => setActivePhoto(index)}
                className="group relative h-[132px] min-w-0 overflow-hidden rounded-[19px] bg-secondary shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral min-[390px]:h-[154px] min-[480px]:h-[175px] sm:h-[210px]">
                <img src={photo.src} alt={language === "en" ? `Daycare photo ${index + 1}` : photo.alt} width={672} height={896} loading="eager"
                  decoding="async" fetchPriority={index === 0 ? "high" : "auto"}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" />
              </button>
            ))}
          </div>
          <div className="home-hero-cta mx-auto mt-4 flex w-full max-w-[320px] flex-col items-center">
            <button type="button" data-home-hero-interest-cta aria-controls="home-hero-interest"
              aria-expanded={isHome ? homeMobileInquiryOpen : (mobileInquiryOpen ?? false)}
              onClick={() => openInquiry(mobileSource)}
              className="hero-cta-primary min-h-[46px] w-full rounded-full font-display text-base font-bold">
              {visitCta}
            </button>
            <p className="mt-1 text-xs text-forest/80">{visitNote}</p>
          </div>

        </div>

        {/* Desktop layout */}
        <div data-home-desktop-hero={isHome || undefined} className={isHome ? "hidden lg:block" : "hidden lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:items-end lg:gap-10"}>
          <div className="home-hero-column self-start flex min-w-0 flex-col lg:pt-12">
            <p className="order-1 mx-0 mb-3 mt-0 font-display text-sm font-bold uppercase tracking-[0.16em] text-coral-dark">
              {t("Denná starostlivosť o stredných a veľkých psíkov", "Daycare for medium and large dogs")}
            </p>

            <h1 data-marketing-hero-title className="order-2 text-[clamp(2rem,3.2vw,2.95rem)] leading-[1.06] tracking-[-0.035em] text-forest">
              <span className="block">{t("Psia škôlka v Košiciach,", "Dog daycare in Košice")}</span>
              <span data-home-hero-title-line className="block">{t("ktorú si váš psík ", "your dog ")}<span className="text-coral-dark">{t("zamiluje", "will love")}</span></span>
            </h1>

            <div className="home-hero-desktop-cta order-3 mt-5 grid justify-items-start gap-1">
              {!isHome && <>
                <button type="button" className="hero-cta-primary" data-home-hero-desktop-interest-cta
                  aria-expanded={mobileInquiryOpen} aria-controls="home-hero-inline-form"
                  onClick={() => openInquiry(desktopSource)}>{visitCta}</button>
                <p className="text-sm text-forest/80">{visitNote}</p>
              </>}
              {isHome ? <button type="button" ref={desktopInquiryButtonRef} className="hero-cta-primary min-h-11 max-w-[360px]"
                data-home-hero-desktop-interest-cta aria-haspopup="dialog" aria-expanded={homeDesktopInquiryOpen} onClick={() => {
                  trackMarketingInteraction("inquiry_cta", desktopSource, FIRST_VISIT_HEADING);
                  void trackCookielessInteraction("inquiry_cta", desktopSource, language);
                  setHomeDesktopInquiryOpen(true);
                }}>{FIRST_VISIT_HEADING}</button> : learnMore()}
            </div>
          </div>

          {!isHome && mobileInquiryOpen && <div id="home-hero-inline-form" className="min-w-0 scroll-mt-24 lg:w-[95%] lg:justify-self-end">
            {language === "en" && <SchoolmatesFormCrown compact />}
            <div data-lead-form-shell data-home-form-panel data-compact-hero-form className="form-liquid-surface rounded-4xl border border-white/50 bg-card/20 px-8 pt-9 pb-8 shadow-soft ring-1 ring-forest/8 backdrop-blur-[1px]">
              <h2 data-lead-form-intro tabIndex={-1} className="text-center text-xl text-forest focus:outline-none">
                {t(FIRST_VISIT_HEADING, "Would you and your dog like to meet us?")}
              </h2>
              <p data-lead-form-intro className="mt-2 mb-4 text-center text-sm text-muted-foreground">
                <LeadFormIntro text={t(FIRST_VISIT_SUBHEADING, "Fill in a short, no-obligation enquiry and we’ll be in touch.")} />
              </p>

              <EnglishInquiryForm questionInHeading compact trackingSource="en_hero_desktop_inline" />
            </div>
          </div>}
        </div>
      </div>
      <div className="relative z-10 mt-6 sm:mt-10 lg:mt-5"><Reviews variant="hero" language={language} manualPairs reviewGroup="upper" /></div>
      {isHome && <div id="home-hero-interest" ref={homeMobileInquiryRef} hidden={!homeMobileInquiryOpen} data-home-hero-revealed-form className="relative z-10 mx-auto mt-5 w-full max-w-xl scroll-mt-24 px-4 lg:hidden">
        {homeMobileInquiryOpen && <HomeHeroVisitPanel trackingSource={mobileSource} />}
      </div>}
      {isHome && <FormDialog open={homeDesktopInquiryOpen} onOpenChange={setHomeDesktopInquiryOpen}
        title={FIRST_VISIT_HEADING} subtitle={FIRST_VISIT_SUBHEADING} returnFocusRef={desktopInquiryButtonRef}>
        <div data-home-hero-desktop-form>
          <LeadStepForm questionInHeading compact sharedVisit trackingSource={desktopSource} />
        </div>
      </FormDialog>}
      <PhotoLightbox photos={LEAD_REVIEW_GAP_PHOTOS} active={activePhoto}
        onChange={setActivePhoto} onClose={() => setActivePhoto(null)} language={language} />
    </section>
  );
}


function HomeHeroVisitPanel({trackingSource}:{trackingSource:string}) {
  return <div data-lead-form-shell data-home-form-panel data-compact-hero-form
    className="form-liquid-surface rounded-[26px] border border-white/50 bg-card/20 px-4 py-5 shadow-soft ring-1 ring-forest/8 min-[390px]:px-6 lg:rounded-4xl lg:px-8 lg:py-7">
    <h2 data-lead-form-intro tabIndex={-1} className="text-center text-xl text-forest focus:outline-none">{FIRST_VISIT_HEADING}</h2>
    <p data-lead-form-intro className="mb-4 mt-2 text-center text-sm text-muted-foreground"><LeadFormIntro text={FIRST_VISIT_SUBHEADING} /></p>
    <LeadStepForm questionInHeading compact sharedVisit trackingSource={trackingSource} />
  </div>;
}

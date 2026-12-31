import { DAYCARE_APPLICATION_PATHS } from "@/content/site";
import { LongForm } from "./Forms";
import { EnglishInquiryForm } from "./EnglishInquiryForm";
import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { LeadStepForm } from "./LeadStepForm";
import { LEAD_REVIEW_GAP_PHOTOS } from "./DaycarePhotoCarousel";
import mobileCollies384 from "@/assets/lead-review-border-collies-card-384w.webp";
import mobileRetrievers384 from "@/assets/lead-review-retrievers-aussie-card-384w.webp";
import { PhotoLightbox } from "./PhotoLightbox";
import { MontyContact } from "./MontyContact";
import { Reviews, ReviewRating, SchoolmatesProof } from "./Reviews";
import { SectionAmbientPaws } from "./SectionAmbientPaws";
import { PawTrailBackground } from "./PawTrailBackground";
import { trackMarketingInteraction } from "@/lib/analytics";
import { trackCookielessInteraction } from "@/lib/cookieless-interactions";

// The full carousel/lightbox originals remain unchanged. Serve the original
// crop at high density and a smaller derivative to narrow low-density screens.
const mobileHeroPhotoSources = [mobileCollies384, mobileRetrievers384];
const heroMediaSizes = "(min-width: 640px) 280px, (min-width: 610px) 283px, calc((100vw - 42px) / 2)";
const heroMediaSrcSet = (src: string, index: number) => `${mobileHeroPhotoSources[index]} 384w, ${src} 672w`;

// React does not auto-preload images under <picture>. Preserve early discovery
// on mobile only; source selection exactly matches the actual img.
function preloadHeroPhotos() {
  LEAD_REVIEW_GAP_PHOTOS.forEach((photo, index) => preload(photo.src, {
    as: "image", media: "(max-width: 1023.98px)",
    imageSrcSet: heroMediaSrcSet(photo.src, index), imageSizes: heroMediaSizes,
    fetchPriority: index === 0 ? "high" : "auto",
  }));
}
const hiddenDesktopPhoto = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export function Hero({ onMobileInquiryOpen, mobileInquiryOpen, language = "sk", standaloneApplication = false, separateReviews=false }: {
  onMobileInquiryOpen?: () => void;
  mobileInquiryOpen?: boolean;
  language?: "sk" | "en";
  standaloneApplication?: boolean;
  separateReviews?:boolean;
}) {
  preloadHeroPhotos();
  const t = (sk: string, en: string) => language === "en" ? en : sk;
  const mobileSource = t("home_hero_interest_mobile", "en_hero_mobile_form");
  const visitCta = t("Dohodnite si úvodnú návštevu", "Arrange a first visit");
  const isHome = language === "sk";
  const applicationHref=DAYCARE_APPLICATION_PATHS[language], applicationLabel=t("Chcem prihlásiť psíka","Apply for daycare");
  const [homeMobileInquiryOpen, setHomeMobileInquiryOpen] = useState(false);
  const homeMobileInquiryRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!standaloneApplication && !separateReviews) return;
    const hero=heroRef.current, reviews=hero?.nextElementSibling;
    if (!hero || !reviews?.hasAttribute("data-home-short-reviews")) return;
    const measure=()=>hero.style.setProperty("--home-review-height",`${Math.ceil(reviews.getBoundingClientRect().height)}px`);
    measure(); const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;
    observer?.observe(reviews);window.addEventListener("resize",measure);
    return ()=>{observer?.disconnect();window.removeEventListener("resize",measure);hero.style.removeProperty("--home-review-height");};
  },[standaloneApplication,separateReviews]);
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
  const [activePhoto, setActivePhoto] = useState<number | null>(null);
  // One EN form survives responsive changes; its source and target follow the
  // visible surface, instead of mounting a second hidden form and tracking it.
  const [desktopInquiry, setDesktopInquiry] = useState(false);
  useEffect(() => {
    if (isHome) return;
    const media = window.matchMedia("(min-width: 1024px)");
    const sync = () => setDesktopInquiry(media.matches);
    sync(); media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [isHome]);

  return (
    <section ref={heroRef} id="top" data-home-hero-layout data-home-review-backdrop={standaloneApplication||separateReviews||undefined} data-home-stage3-hero={standaloneApplication || undefined} data-home-en-form-open={!isHome && mobileInquiryOpen || undefined} className="hero-safe-top hero-safe-top-main relative overflow-hidden pt-7 pb-0 sm:pt-9 lg:pt-24 lg:pb-1">
      <div data-home-hero-core className="relative overflow-hidden lg:contents">
      <PawTrailBackground />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-0 text-center lg:order-1 lg:pb-2 lg:text-left">
        {/* Mobile layout */}
        <div className="lg:hidden">
          <p className="mx-auto mt-1 min-[360px]:whitespace-nowrap font-display text-[8.5px] font-bold uppercase tracking-[0.12em] text-coral-dark min-[390px]:mt-2 min-[390px]:text-[9px] min-[430px]:text-[10px] sm:text-sm sm:tracking-[0.16em]">
            {t("Profesionálna denná starostlivosť o psíkov", "Professional dog daycare")}
          </p>

          <h1 data-marketing-hero-title className="mt-2.5 text-[clamp(22px,7.2vw,33px)] leading-[1.06] tracking-[-0.04em] text-forest min-[480px]:text-[37px] min-[560px]:text-[43px] sm:text-5xl">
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
                <picture className="block h-full w-full">
                  <source media="(min-width: 1024px)" srcSet={hiddenDesktopPhoto} />
                  <img src={photo.src} srcSet={heroMediaSrcSet(photo.src, index)}
                    sizes={heroMediaSizes}
                    alt={language === "en" ? `Daycare photo ${index + 1}` : photo.alt} width={672} height={896} loading="eager"
                    decoding="async" fetchPriority={index === 0 ? "high" : "auto"}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" />
                </picture>
              </button>
            ))}
          </div>
          <div className="home-hero-cta mx-auto mt-5 flex w-full max-w-[320px] flex-col items-center">
            {standaloneApplication ? <a href={applicationHref} data-home-hero-interest-cta onClick={() => { trackMarketingInteraction("inquiry_cta", mobileSource, applicationLabel); void trackCookielessInteraction("inquiry_cta", mobileSource, language); }} className="hero-cta-primary inline-flex min-h-[46px] items-center justify-center rounded-full font-display text-base font-bold">{applicationLabel}</a> : <button type="button" data-home-hero-interest-cta aria-controls="home-hero-interest"
              aria-expanded={isHome ? homeMobileInquiryOpen : (mobileInquiryOpen ?? false)}
              onClick={() => openInquiry(mobileSource)}
              className="hero-cta-primary min-h-[46px] w-full rounded-full font-display text-base font-bold">
              {visitCta}
            </button>}
          </div>

        </div>

        {/* Desktop layout */}
        <div data-home-desktop-hero className="hidden lg:block">{standaloneApplication?<div data-home-hero-application-layout className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]"><div data-home-hero-desktop-copy className="min-w-0 text-center"><p className="mb-3 font-display text-sm font-bold uppercase tracking-[0.16em] text-coral-dark">{t("Profesionálna denná starostlivosť o psíkov","Professional dog daycare")}</p><h1 data-marketing-hero-title className="text-[clamp(2rem,3.2vw,2.95rem)] leading-[1.06] tracking-[-0.04em] text-forest">{t("Psia škôlka v Košiciach,","Dog daycare in Košice")}<br/>{t("ktorú si váš psík ","your dog ")}<span className="text-coral-dark">{t("zamiluje","will love")}</span></h1><div className="mt-6"><SchoolmatesProof language={language}/><div className="mt-2 flex justify-center"><ReviewRating language={language} hero/></div></div></div><div className="form-liquid-surface rounded-4xl bg-card/80 p-6 shadow-soft ring-1 ring-forest/8"><LongForm collapsible heroHandoff language={language} /></div></div>:<>
          <div data-home-hero-desktop-copy className="home-hero-column self-start flex min-w-0 flex-col text-center lg:pt-12">
            <p className="order-1 mx-0 mb-3 mt-0 font-display text-sm font-bold uppercase tracking-[0.16em] text-coral-dark">
              {t("Profesionálna denná starostlivosť o psíkov", "Professional dog daycare")}
            </p>

            <h1 data-marketing-hero-title className="order-2 text-[clamp(2rem,3.2vw,2.95rem)] leading-[1.06] tracking-[-0.04em] text-forest">
              <span className="block">{t("Psia škôlka v Košiciach,", "Dog daycare in Košice")}</span>
              <span data-home-hero-title-line className="block">{t("ktorú si váš psík ", "your dog ")}<span className="text-coral-dark">{t("zamiluje", "will love")}</span></span>
            </h1>

            {standaloneApplication && <>
              <div data-home-stage3-desktop-photos className="order-3 mt-5 grid w-full max-w-[560px] grid-cols-2 gap-3">
                {LEAD_REVIEW_GAP_PHOTOS.map((photo,index) => <button key={photo.src} type="button" data-home-hero-photo={index+1} aria-label={`Zobraziť fotografiu: ${photo.alt}`} onClick={()=>setActivePhoto(index)} className="h-[180px] overflow-hidden rounded-3xl shadow-card"><picture className="block size-full"><source media="(max-width: 1023.98px)" srcSet={hiddenDesktopPhoto} /><img src={photo.src} srcSet={heroMediaSrcSet(photo.src, index)} sizes="(min-width: 1024px) 280px, 1px" width={672} height={896} alt={photo.alt} decoding="async" className="size-full object-cover" /></picture></button>)}
              </div>
              <a href="/prihlaska-do-skolky/" data-home-stage3-desktop-cta onClick={()=>{trackMarketingInteraction("inquiry_cta","home_hero_interest_desktop","Chcem prihlásiť psíka");void trackCookielessInteraction("inquiry_cta","home_hero_interest_desktop",language);}} className="hero-cta-primary order-4 mt-5 inline-flex min-h-11 items-center justify-center">Chcem prihlásiť psíka</a>
            </>}
          </div>

        </>}
        </div>
      </div>
      <div data-home-hero-proof className={"relative z-10 mt-5 sm:mt-5 lg:order-3 lg:mt-5 "+(standaloneApplication?"lg:hidden":"")}>
        <SchoolmatesProof language={language} />
        <div data-home-mobile-rating data-hero-review-lane className={"mx-auto mt-1 flex w-[calc(100%-16px)] max-w-full items-center justify-center font-display font-bold text-[#26322b] " + (standaloneApplication || separateReviews ? "" : "lg:hidden")}>
          <ReviewRating language={language} hero />
        </div>
      </div>
      </div>
      {isHome && !standaloneApplication && <div id="home-hero-interest" ref={homeMobileInquiryRef} hidden={!homeMobileInquiryOpen} data-home-hero-revealed-form className="relative z-10 mx-auto mt-5 w-full max-w-xl scroll-mt-24 bg-white px-4 lg:hidden">
        {homeMobileInquiryOpen && <HomeHeroVisitPanel trackingSource={mobileSource} />}
      </div>}
      {!isHome && mobileInquiryOpen && <section id={desktopInquiry ? "home-hero-inline-form" : "home-hero-interest"} data-home-hero-revealed-form={!desktopInquiry || undefined} data-compact-hero-form className={desktopInquiry ? "relative z-10 mx-auto mt-8 w-full min-w-0 max-w-[560px] scroll-mt-24 lg:order-2" : "relative z-10 scroll-mt-20 overflow-hidden bg-card px-4 pb-11 pt-6"}>
        {!desktopInquiry && <SectionAmbientPaws />}
        <div className={desktopInquiry ? "contents" : "relative z-10 mx-auto max-w-xl"}>
          <MontyContact placement="home-hero" language="en" focusHeading />
          <div data-lead-form-shell data-home-form-panel={desktopInquiry || undefined} data-compact-hero-form className={desktopInquiry ? "form-liquid-surface rounded-4xl border border-white/50 bg-card/20 px-8 py-6 shadow-soft ring-1 ring-forest/8 backdrop-blur-[1px]" : "form-liquid-surface relative z-10 overflow-hidden rounded-[26px] px-4 py-6 min-[390px]:px-6"}>
            <EnglishInquiryForm questionInHeading compact trackingSource={desktopInquiry ? "en_hero_desktop_inline" : "en_hero_mobile_form"} />
          </div>
        </div>
      </section>}
      {!standaloneApplication && !separateReviews && <div data-home-hero-review-section className="relative z-10 lg:order-4"><Reviews variant="hero" language={language} manualPairs reviewGroup="upper" ratingOnly homeMobileSeparated /></div>}
      <PhotoLightbox photos={LEAD_REVIEW_GAP_PHOTOS} active={activePhoto}
        onChange={setActivePhoto} onClose={() => setActivePhoto(null)} language={language} />
    </section>
  );
}


function HomeHeroVisitPanel({trackingSource}:{trackingSource:string}) {
  return <>
    <MontyContact placement="home-hero" focusHeading />
    <div data-lead-form-shell data-home-form-panel data-compact-hero-form
      className="form-liquid-surface rounded-[26px] border border-white/50 bg-card/20 px-4 py-5 shadow-soft ring-1 ring-forest/8 min-[390px]:px-6 lg:rounded-4xl lg:px-8 lg:py-7">
      <LeadStepForm montyIntro questionInHeading compact sharedVisit trackingSource={trackingSource} />
    </div>
  </>;
}

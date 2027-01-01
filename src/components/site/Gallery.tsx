import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { Car, MapPin, ChevronLeft, ChevronRight } from "lucide-react";
import { FaqAnswer } from "./ContextFaq";
import { PhotoLightbox } from "./PhotoLightbox";
import { GALLERY, MAP_LINK, DAYCARE_LOCATION_WEB_COPY, DAYCARE_LOCATION_QUESTION } from "@/content/site";
import { highQualityMosaicSrc } from "./AriaMosaicGallery";
import { SectionAmbientPaws } from "./SectionAmbientPaws";
import indoorDogs1288 from "@/assets/facilities-interior-1288.webp";
import indoorDogs0964 from "@/assets/facilities-interior-0964.webp";

const HYGIENE_SK = [
  {
    icon: "🧼",
    title: "Pravidelná dezinfekcia",
    text: "Naše priestory pravidelne dezinfikujeme, aby boli pre psíkov vždy čisté a bezpečné.",
  },
  {
    icon: "💡",
    title: "Germicídna lampa s ozónom",
    text: "Pravidelne využívame germicídnu lampu s ozónom na dezinfekciu priestorov, hračiek a pomôcok, čím znižujeme množstvo baktérií a vírusov a udržiavame zdravé prostredie.",
  },
  {
    icon: "🐾",
    title: "Každodenná čistota",
    text: "Po každom dni priestory dôkladne upratujeme a pripravujeme na ďalší deň, aby sa u nás psíkovia cítili príjemne a bezpečne.",
  },
];

const HYGIENE_EN = [
  {
    icon: "🧼",
    title: "Regular disinfection",
    text: "We regularly disinfect our spaces so they stay clean and safe for the dogs in our care.",
  },
  {
    icon: "💡",
    title: "Germicidal ozone lamp",
    text: "We regularly use a germicidal ozone lamp to disinfect rooms, toys and equipment, helping reduce bacteria and viruses and maintain a healthy environment.",
  },
  {
    icon: "🐾",
    title: "Cleaned every day",
    text: "At the end of each day we thoroughly clean and prepare the daycare for the next day so dogs can enjoy a pleasant, safe environment.",
  },
];

const GALLERY_EN = [
  "Indoor spaces",
  "Outdoor run",
  "Daycare dogs during the day",
  "Playtime in the outdoor run",
  "Our pack",
  "Rest during the day",
  "80 m² outdoor run",
  "Secure outdoor run",
];

export function Gallery({ language = "sk", homeMosaic = false }: { language?: "sk" | "en"; homeMosaic?: boolean }) {
  const [active, setActive] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const isEnglish = language === "en";
  const hygiene = isEnglish ? HYGIENE_EN : HYGIENE_SK;
  const localHomeMosaic = homeMosaic && !isEnglish;
  const photos = GALLERY.map(photo => ({ ...photo, src: homeMosaic ? highQualityMosaicSrc(photo.src) : photo.src }));

  function slide(dir: -1 | 1) {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 260), behavior: "smooth" });
  }

  return (
    <section id={isEnglish ? "spaces" : "priestory"} className="relative scroll-mt-24 overflow-hidden pt-8 pb-14 sm:pt-14 sm:pb-20">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-6xl px-4">
        <div data-home-spaces-intro={localHomeMosaic || undefined} className={localHomeMosaic ? "flex flex-col items-center gap-3 text-center" : "flex flex-col items-center gap-4 text-center"}>
          <div className={localHomeMosaic ? "contents" : undefined}>
            <h2 className="section-title text-3xl sm:text-4xl">
              {isEnglish ? "Where will your dog spend the day?" : "Kde bude váš psík počas dňa?"}
            </h2>
            <p data-home-spaces-description={localHomeMosaic || undefined} className={localHomeMosaic ? "order-2 w-full text-base leading-relaxed text-forest/80" : "mt-3 max-w-2xl text-forest/80"}>
              {isEnglish
                ? "At Chvostíkovo your dog has heated indoor rooms and a secure outdoor run of approximately 80 m² for movement, play and rest."
                : "V Chvostíkove má váš psík k dispozícii vykurované vnútorné miestnosti a bezpečný vonkajší výbeh s rozlohou približne 80 m² na hry, šantenie a oddych."}
            </p>
          </div>
          <div data-home-location-chips={localHomeMosaic || undefined} className={localHomeMosaic ? "order-1 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2" : "flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"}>
            <a
              href={MAP_LINK}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1.5 text-[11px] font-semibold text-forest min-[390px]:px-3 min-[390px]:text-xs sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            >
              <MapPin className="size-4" /> Poľská 6, Košice
            </a>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1.5 text-[11px] font-semibold text-forest min-[390px]:px-3 min-[390px]:text-xs sm:gap-2 sm:px-4 sm:py-2 sm:text-sm">
              <Car className="size-4 text-coral" /> {isEnglish ? "Free parking by the daycare" : "Bezplatné parkovanie pri škôlke"}
            </span>
          </div>
        </div>

        {localHomeMosaic && <div data-daycare-location-copy className="mt-3 w-full text-center text-base leading-relaxed text-forest/80"><FaqAnswer question={DAYCARE_LOCATION_QUESTION} answer={DAYCARE_LOCATION_WEB_COPY} compact /></div>}
        {homeMosaic ? (
          <div data-home-spaces-mosaic className={(localHomeMosaic ? "mt-4 sm:mt-6" : "mt-8") + " grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4"}>
            {photos.map((photo, i) => (
              <Fragment key={photo.src}>
                <button data-home-space-photo type="button" onClick={() => setActive(i)}
                  aria-label={isEnglish ? "Open daycare photo" : "Otvoriť fotografiu: " + photo.alt}
                  className={"group relative block w-full overflow-hidden rounded-3xl bg-secondary shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral aspect-[5/4]"}>
                  <img src={photo.src} srcSet={GALLERY[i]!.src + " 900w, " + photo.src + " 1600w"}
                    sizes="(min-width: 1152px) 362px, (min-width: 1024px) 31vw, 46vw" width={1600} height={1600}
                    alt={photo.alt} loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" />
                  <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-forest-deep/85 to-transparent p-3 text-left text-xs font-semibold text-cream sm:text-sm">{photo.caption}</span>
                </button>
                {i % 2 === 1 && i < 6 && (() => { const h = hygiene[(i - 1) / 2]!; return (
                  <article data-home-mosaic-hygiene aria-label={(isEnglish ? "Daycare cleaning – " : "Čistota priestorov – ") + h.title}
                    className="col-span-2 rounded-3xl border border-forest/10 bg-card p-5 shadow-card lg:hidden">
                    <p className="mb-3 font-display text-xs font-bold uppercase tracking-wide text-coral">{isEnglish ? "How we keep the daycare clean" : "Ako zabezpečujeme čistotu priestorov"}</p>
                    <div className="flex items-center gap-3"><span aria-hidden="true" className="shrink-0 text-2xl">{h.icon}</span><h3 className="font-display text-lg font-bold leading-snug text-forest">{h.title}</h3></div>
                    <p className="mt-3 text-sm leading-relaxed text-forest/80">{h.text}</p>
                  </article>
                ); })()}
              </Fragment>
            ))}
          </div>
        ) : (
        <div className="relative left-1/2 mt-8 w-[calc(100vw-24px)] -translate-x-1/2 sm:w-[calc(100vw-48px)]">
          <div
            ref={track}
            className="flex w-full touch-auto snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {GALLERY.map((item, i) => (
              <Fragment key={item.src}>
              <button
                key={item.src}
                type="button"
                onClick={() => setActive(i)}
                className="group relative h-64 w-[82vw] shrink-0 snap-start overflow-hidden rounded-4xl shadow-card sm:h-80 sm:w-[46vw] lg:w-[31vw]"
              >
                <img
                  src={item.src}
                  alt={isEnglish ? `Chvostíkovo dog daycare in Košice – photo ${i + 1}` : item.alt}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-forest-deep/85 to-transparent p-4 text-left text-sm font-semibold text-cream">
                  {isEnglish ? GALLERY_EN[i] : item.caption}
                </span>
              </button>
              {i < hygiene.length && (
                <article
                  aria-label={isEnglish ? `Daycare cleaning – ${hygiene[i]!.title}` : `Čistota priestorov – ${hygiene[i]!.title}`}
                  className="flex min-h-64 w-[82vw] shrink-0 snap-start flex-col justify-center rounded-4xl border border-forest/10 bg-card p-5 text-left shadow-card sm:hidden"
                >
                  <p className="mb-4 font-display text-xs font-bold tracking-wide text-coral uppercase">
                    {isEnglish ? "How we keep the daycare clean" : "Ako zabezpečujeme čistotu priestorov"}
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="shrink-0 text-2xl leading-none" aria-hidden="true">{hygiene[i]!.icon}</span>
                    <h3 className="min-w-0 font-display text-lg font-bold leading-snug text-forest">{hygiene[i]!.title}</h3>
                  </div>
                  <p className="mt-3 text-[13px] leading-relaxed text-forest/80 min-[390px]:text-sm">{hygiene[i]!.text}</p>
                </article>
              )}
              </Fragment>
            ))}
          </div>

          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              aria-label={isEnglish ? "Previous photos" : "Predchádzajúce fotky"}
              onClick={() => slide(-1)}
              className="flex size-11 items-center justify-center rounded-full border-0 bg-transparent text-forest shadow-none transition-colors hover:text-coral-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label={isEnglish ? "Next photos" : "Ďalšie fotky"}
              onClick={() => slide(1)}
              className="flex size-11 items-center justify-center rounded-full border-0 bg-transparent text-forest shadow-none transition-colors hover:text-coral-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        </div>
        )}

        {/* On desktop retain the three hygiene cards, now readable without an extra click. */}
        <div data-spaces-hygiene className={homeMosaic ? "mt-10 hidden lg:block" : "mt-10 hidden sm:block"}>
          <h3 className="section-title text-center text-xl sm:text-2xl">
            {isEnglish ? "How do we keep the daycare clean?" : "Ako zabezpečujeme čistotu priestorov?"}
          </h3>
          <div className="mt-6 grid items-stretch gap-4 sm:grid-cols-3">
            {hygiene.map((h) => (
              <article key={h.title} className="rounded-[2rem] bg-card p-6 shadow-card">
                <div className="flex items-center gap-3">
                  <span className="shrink-0 text-2xl leading-none" aria-hidden="true">{h.icon}</span>
                  <h4 className="min-w-0 font-display text-lg font-bold leading-snug text-forest">{h.title}</h4>
                </div>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-forest/80">{h.text}</p>
              </article>
            ))}
          </div>
        </div>
      </div>

      <PhotoLightbox
        photos={photos.map((photo, index) => ({
          src: photo.src,
          alt: isEnglish ? `Chvostíkovo dog daycare in Košice – photo ${index + 1}` : photo.alt,
          caption: isEnglish ? GALLERY_EN[index] : photo.caption,
        }))}
        active={active} onChange={setActive} onClose={() => setActive(null)} language={language}
      />
    </section>
  );
}


/** A dedicated spaces group on the approach hub; the original HOME gallery remains unchanged. */
function SpacesPhotoGroup({ heading, photoIndexes, description, additionalPhotos = [], language="sk" }: { language?:"sk"|"en"; heading: string; photoIndexes: readonly number[]; description?: ReactNode; additionalPhotos?: ReadonlyArray<{src:string;alt:string;caption:string}> }) {
  const photos = [...photoIndexes.map(index => language==="en"?{...GALLERY[index]!,alt:GALLERY_EN[index]??"Daycare photo",caption:GALLERY_EN[index]??"Daycare photo"}:GALLERY[index]!), ...additionalPhotos];
  const desktopCarousel = photos.length > 3;
  const [api, setApi] = useState<CarouselApi>();
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(photos.length);
  const [opened, setOpened] = useState<number | null>(null);
  useEffect(() => {
    if (!api) return;
    const update = () => {setPage(api.selectedScrollSnap());setPageCount(api.scrollSnapList().length);};
    update();
    api.on("select", update).on("reInit", update);
    return () => { api.off("select", update).off("reInit", update); };
  }, [api]);
  return <div data-approach-space-group className="min-w-0">
    <h3 className="section-title mb-5 text-center text-2xl sm:text-3xl">{heading}</h3>
    {description && <p className="mx-auto mb-5 max-w-3xl text-center text-base leading-relaxed text-forest/80">{description}</p>}
    <Carousel setApi={setApi} opts={{ align: "start", containScroll: "trimSnaps", breakpoints: { "(min-width: 1024px)": { active: desktopCarousel } } }} aria-label={heading}>
      <CarouselContent>{photos.map((photo, i) => <CarouselItem key={photo.src} className="basis-full lg:basis-1/3">
        <button type="button" className="group relative block aspect-[5/4] w-full overflow-hidden rounded-3xl bg-secondary shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral"
          aria-label={(language==="en"?"Open photo: ":"Otvoriť fotografiu: ") + photo.alt} onClick={() => setOpened(i)}>
          <img src={highQualityMosaicSrc(photo.src)} srcSet={photo.src.startsWith("https:")?`${photo.src} 900w, ${highQualityMosaicSrc(photo.src)} 1600w`:undefined} sizes="(min-width: 1024px) 360px, calc(100vw - 32px)" width={1600} height={1600} alt={photo.alt} loading="lazy" decoding="async" className={"size-full object-cover "+(photo.src.startsWith("https:")?"object-center":"object-[center_66%]")} />
        </button>
      </CarouselItem>)}</CarouselContent>
      <div data-approach-space-dots role="group" aria-label={heading + (language==="en"?" – select photo":" – výber fotografie")} className={"mt-1 flex items-center justify-center "+(desktopCarousel?"":"lg:hidden")}>
        {desktopCarousel&&<button type="button" className="hidden size-11 items-center justify-center rounded-full text-forest focus-visible:outline-2 focus-visible:outline-coral disabled:opacity-30 lg:inline-flex" aria-label={language==="en"?"Previous photos":"Predchádzajúce fotografie"} disabled={page===0} onClick={()=>api?.scrollPrev()}><ChevronLeft aria-hidden="true"/></button>}
        {Array.from({length:pageCount},(_,i) => <button key={i} type="button" className="inline-flex size-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-coral" aria-label={`${language==="en"?"Photo":"Fotografia"} ${i+1}`} aria-current={page === i ? "true" : undefined} onClick={() => api?.scrollTo(i, window.matchMedia("(prefers-reduced-motion: reduce)").matches)}>
          <span aria-hidden="true" className={`h-2 rounded-full transition-[width,background-color] motion-reduce:transition-none ${page === i ? "w-4 bg-coral-dark" : "w-2 bg-forest/30"}`} />
        </button>)}
        {desktopCarousel&&<button type="button" className="hidden size-11 items-center justify-center rounded-full text-forest focus-visible:outline-2 focus-visible:outline-coral disabled:opacity-30 lg:inline-flex" aria-label={language==="en"?"Next photos":"Ďalšie fotografie"} disabled={page>=pageCount-1} onClick={()=>api?.scrollNext()}><ChevronRight aria-hidden="true"/></button>}
      </div>
    </Carousel>
    <PhotoLightbox photos={photos.map(photo => ({ src: highQualityMosaicSrc(photo.src), alt: photo.alt, caption: photo.caption }))} active={opened} onChange={setOpened} onClose={() => setOpened(null)} language={language} />
  </div>;
}

export function GroupedSpacesGallery({language="sk"}:{language?:"sk"|"en"}={}) { const en=language==="en";
  return <section id={en?"spaces":"priestory"} data-approach-spaces className="relative scroll-mt-24 overflow-hidden px-4 py-10 sm:px-8 sm:py-14 max-lg:pt-6" aria-labelledby="approach-spaces-heading">
    <SectionAmbientPaws />
    <div className="relative z-10 mx-auto max-w-5xl space-y-9 sm:space-y-12">
      <h2 id="approach-spaces-heading" className="sr-only">{en?"Daycare facilities":"Priestory škôlky"}</h2>
      <section data-spaces-arrival aria-labelledby="spaces-arrival-title" className="mx-auto max-w-3xl text-center">
        <h3 id="spaces-arrival-title" className="section-title text-2xl sm:text-3xl">{en?"How to find us":"Ako sa k nám dostanete"}</h3>
        <p className="mx-auto mt-3 max-w-2xl leading-relaxed text-forest/85">{en?<>Find us at <strong>Poľská 6 in Košice</strong>, between the <strong>Old Hospital and the Public Cemetery</strong>. <strong>Free parking</strong> is available in front of the building.</>:<>Sme na <strong>Poľskej 6 v Košiciach</strong>, medzi <strong>Starou nemocnicou a Verejným cintorínom</strong>. Priamo pred budovou je <strong>bezplatné parkovisko</strong>.</>}</p>
        <p className="mx-auto mt-3 max-w-2xl leading-relaxed text-forest/85">{en?<>From the <strong>Old Hospital</strong>, follow <strong>Rastislavova Street</strong>. <strong>Turn onto Poľská Street by the car wash</strong>, continue to the end and <strong>turn left into the premises</strong>. You will find us in the building <strong>behind Telekom</strong>.</>:<>Ak prichádzate autom od <strong>Starej nemocnice</strong>, pokračujte po <strong>Rastislavovej ulici</strong>. <strong>Pri autoumyvárni odbočte na Poľskú ulicu</strong>, prejdite až na jej koniec a odbočte <strong>doľava do areálu</strong>. Nájdete nás v budove <strong>za Telekomom</strong>.</>}</p>
        <p data-spaces-public-transport className="mx-auto mt-3 max-w-2xl leading-relaxed text-forest/85">{en?<>For public transport, the nearest bus stop is <strong>Poľská</strong> (<strong>buses 12 and 54</strong>).</>:<>Ak prídete <strong>MHD</strong>, najbližšia je autobusová zastávka <strong>Poľská</strong> (<strong>autobusy č. 12 a 54</strong>).</>}</p>
        <a href={MAP_LINK} target="_blank" rel="noopener noreferrer" className="btn-coral mt-5 inline-flex min-h-11 items-center justify-center gap-2"><MapPin aria-hidden="true" className="size-5"/>{en?"Find us on Maps":"Pozrite si nás v Mapách"}</a>
      </section>
      <SpacesPhotoGroup language={language} heading={en?"Indoor spaces":"Vnútorné priestory"} photoIndexes={[0,4,5]} additionalPhotos={[{src:indoorDogs1288,alt:en?"Dogs inside Chvostíkovo":"Skupina psích škôlkarov vo vnútorných priestoroch Chvostíkova",caption:en?"Indoor daycare spaces":"Vnútorné priestory so škôlkarmi"},{src:indoorDogs0964,alt:en?"Dog friends inside Chvostíkovo":"Psí kamaráti vo vnútorných priestoroch Chvostíkova",caption:en?"Resting together":"Spoločný oddych"}]} description={en?<>At Chvostíkovo your dog has <strong>heated indoor rooms</strong> and a <strong>secure outdoor run</strong> of <strong>approximately 80 m²</strong> for play and rest.</>:<>V Chvostíkove má váš psík k dispozícii <strong>vykurované vnútorné miestnosti</strong> a <strong>bezpečný vonkajší výbeh</strong> s rozlohou <strong>približne 80 m²</strong> na hry, šantenie a oddych.</>} />
      <SpacesPhotoGroup language={language} heading={en?"Outdoor run":"Výbeh"} photoIndexes={[1,6,7]} />
      <div data-approach-space-hygiene className="mx-auto max-w-4xl">
        <h3 className="section-title mb-4 text-center text-2xl sm:text-3xl">{en?"Cleanliness and hygiene":"Čistota a hygiena"}</h3>
        <div className="grid items-stretch gap-4 lg:grid-cols-3">{(en?HYGIENE_EN:HYGIENE_SK).map((h,i) => <article key={h.title} className="rounded-3xl border border-forest/10 bg-card p-5 text-left shadow-card lg:rounded-[2rem] lg:border-0 lg:p-6">
          <div className="flex items-center gap-3">
            <span className="shrink-0 text-2xl leading-none" aria-hidden="true">{h.icon}</span>
            <h4 className="min-w-0 font-display text-lg font-bold leading-snug text-forest">{h.title}</h4>
          </div>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-forest/80">{h.text.split(["pravidelne dezinfikujeme","germicídnu lampu s ozónom","dôkladne upratujeme"][i]!).map((part,j)=><Fragment key={j}>{j>0&&<strong>{["pravidelne dezinfikujeme","germicídnu lampu s ozónom","dôkladne upratujeme"][i]}</strong>}{part}</Fragment>)}</p>
        </article>)}</div>
      </div>
    </div>
  </section>;
}

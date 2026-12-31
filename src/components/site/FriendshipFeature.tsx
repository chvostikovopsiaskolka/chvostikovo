import friendshipPhoto from "@/assets/friendship-feature.avif";
import { SectionAmbientPaws } from "./SectionAmbientPaws";

type FriendshipFeatureProps = {
  language?: "sk" | "en";
  embedded?: boolean;
  ctaLabel?: string;
  onCtaClick?: () => void;
  applicationMode?: boolean;
  applicationHref?: string;
};

export function FriendshipFeature({ language = "sk", embedded = false, ctaLabel, onCtaClick, applicationMode = false, applicationHref }: FriendshipFeatureProps) {
  const isEnglish = language === "en";
  const content = (
    <div data-aria-friendship-card className="grid overflow-hidden rounded-4xl bg-secondary/55 shadow-card ring-1 ring-forest/5 md:grid-cols-[1.05fr_0.95fr] md:items-center">
      <img
        src={friendshipPhoto}
        alt={isEnglish ? "Two daycare dogs resting close together on the sofa at Chvostíkovo" : "Dvaja psí kamaráti oddychujú spolu na gauči v Chvostíkove"}
        width={960}
        height={1280}
        loading="lazy"
        decoding="async"
        className="h-[275px] w-full object-cover object-[50%_53%] sm:h-[340px] md:h-[345px] lg:h-[390px]"
      />
      <div className="px-6 py-7 text-center sm:px-9 sm:py-10 md:text-left lg:px-12">
        <p className={"font-display text-xs font-bold uppercase tracking-[0.15em] text-coral-dark" + (applicationMode ? " text-center" : "")}>
          {applicationMode ? (isEnglish ? "Daycare application" : "Prihláška do škôlky") : isEnglish ? "More than playtime" : "Viac než len hra"}
        </p>
        <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-forest sm:text-3xl lg:text-4xl">
          {isEnglish ? "Where dog friendships begin." : "Miesto, kde vznikajú psie priateľstvá."}
        </h2>
        <p className="mt-4 text-[0.95rem] leading-relaxed text-forest/80 sm:text-base">
          {applicationMode
            ? isEnglish ? <>Planning to visit daycare <strong>regularly</strong> with your dog? Fill in the application, tell us more about your dog and we will agree on the next steps.</> : <>Plánujete so svojím psíkom navštevovať škôlku <strong>pravidelne</strong>? Vyplňte prihlášku, povedzte nám viac o svojom psíkovi a dohodneme sa na ďalšom postupe.</>
            : isEnglish
            ? "After playtime with their dog friends, there is also time to rest. At Chvostíkovo, every dog has space to enjoy the day at their own pace."
            : "Po hrách a šantení s kamošmi prichádza aj čas na oddych. V Chvostíkove má každý psík priestor užiť si deň vlastným tempom."}
        </p>
        {applicationHref && (
          <div className="mt-5 flex justify-center"><a data-home-friendship-cta className="btn-coral inline-flex min-h-11 items-center justify-center px-5 text-sm" href={applicationHref}>
            {isEnglish?"Daycare application":"Prihláška do škôlky"}
          </a></div>
        )}
      </div>
    </div>
  );

  const body = (
    <>
      {content}
      {ctaLabel && onCtaClick && (
        <div className="mt-7 flex justify-center">
          <button type="button" className="btn-coral" onClick={onCtaClick}>{ctaLabel}</button>
        </div>
      )}
    </>
  );

  if (embedded) {
    return <div className="mt-9">{body}</div>;
  }

  return (
    <section className="relative overflow-hidden bg-card pt-9 pb-6 sm:pt-12 sm:pb-8">
      <SectionAmbientPaws />
      <div className="relative z-10 mx-auto max-w-6xl px-4">{body}</div>
    </section>
  );
}

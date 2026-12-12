import homeDog from "@/assets/daycare-intro-home.webp";
import campaignDogs from "@/assets/daycare-intro-campaign.webp";

export const DAYCARE_INTRO_ID = "co-je-psia-skolka";
export const DAYCARE_TAGLINE_FIRST = "Vy do práce,";
export const DAYCARE_TAGLINE_SECOND = "váš psík za kamošmi do škôlky";
export const DAYCARE_TAGLINE = DAYCARE_TAGLINE_FIRST + " " + DAYCARE_TAGLINE_SECOND;

const points = [
  ["Čo je psia škôlka?", "Ako škôlka pre deti, len pre psíkov. Ráno ho privediete, cez deň je s inými psami pod dohľadom a popoludní si ho vyzdvihnete."],
  ["Kedy vám pomôže?", "Keď ho cez deň nestíhate vyvenčiť, nechcete, aby bol dlho sám, alebo mu chcete dopriať deň s kamošmi."],
  ["Pre koho je?", "Pre stredné a veľké psy v Košiciach, ktorým vyhovuje spoločnosť iných psov."],
] as const;

export function DaycareIntro({ campaign = false }: { campaign?: boolean }) {
  return (
    <section id={DAYCARE_INTRO_ID} data-daycare-intro={campaign ? "campaign" : "home"} aria-labelledby="daycare-intro-heading"
      className="scroll-mt-24 border-t border-[#f3e8e1] bg-[#fffaf6] px-[18px] pb-7 pt-6 sm:px-8 sm:pb-12 sm:pt-[42px]">
      <div className={`mx-auto grid grid-cols-[clamp(68px,23vw,110px)_minmax(0,1fr)] items-center gap-x-2 gap-y-3 sm:gap-x-[30px] ${campaign ? "max-w-[850px] sm:grid-cols-[clamp(150px,17vw,215px)_minmax(0,1fr)]" : "max-w-[760px] sm:grid-cols-[174px_minmax(0,1fr)]"}`}>
        <img src={campaign ? campaignDogs : homeDog} alt="" width={campaign ? 452 : 439} height={550} loading="lazy" decoding="async"
          className="block h-auto max-h-36 w-full object-contain sm:row-span-2 sm:max-h-[234px]" />
        <h2 id="daycare-intro-heading"
          className={`m-0 grid gap-1 text-left font-['Plus_Jakarta_Sans',sans-serif] text-[clamp(23px,6.65vw,34px)] font-extrabold leading-[1.12] tracking-[-0.032em] ${campaign ? "md:block md:whitespace-nowrap md:text-[clamp(25px,3vw,34px)]" : ""}`}>
          <span className="text-[#b82e7f]">{campaign ? "Miesto, ktoré si" : DAYCARE_TAGLINE_FIRST}</span>{" "}
          <span className="text-[#a95400]">{campaign ? "váš psík zamiluje" : DAYCARE_TAGLINE_SECOND}</span>
        </h2>
        <ul className="col-span-2 m-0 grid list-none gap-[9px] p-0 text-[15px] font-semibold leading-[1.44] text-[#392d36] sm:col-span-1 sm:col-start-2 sm:text-[17px]">
          {points.map(([label, copy]) => (
            <li key={label} className="relative pl-[15px] before:absolute before:left-px before:top-[0.66em] before:size-[5px] before:rounded-full before:bg-[#a95400]">
              <strong className="font-extrabold text-[#493140]">{label}</strong>{" "}{copy}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

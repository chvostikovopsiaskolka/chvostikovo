import homeDog from "@/assets/daycare-intro-home.webp";
import campaignDogs from "@/assets/daycare-intro-campaign.webp";

export const DAYCARE_INTRO_ID = "co-je-psia-skolka";
export const DAYCARE_TAGLINE_FIRST = "Vy do práce,";
export const DAYCARE_TAGLINE_SECOND = "váš psík za kamošmi do škôlky";

const points = [
  ["Čo je psia škôlka?", "Je to skoro ako škôlka pre deti, len pre psíkov. Ráno psíka privediete, cez deň sa pod dohľadom hrá s kamošmi a popoludní si ho vyzdvihnete."],
  ["Kedy vám pomôže?", "Keď ho cez deň nestíhate vyvenčiť, nechcete, aby bol dlho sám, alebo mu chcete dopriať aktívny deň s kamošmi."],
  ["Pre koho je?", "Pre psíkov, ktorí chcú mať vlastnú partiu. Tentoraz bez rodičov. Vítame stredné a veľké psíky aj šteniatka od 4 mesiacov, ak spĺňajú podmienky prijatia a sú pripravené na kolektív."],
] as const;

export function DaycareIntro({ campaign = false }: { campaign?: boolean }) {
  return (
    <section id={DAYCARE_INTRO_ID} data-daycare-intro={campaign ? "campaign" : "home"} aria-labelledby="daycare-intro-heading"
      className="scroll-mt-24 border-t border-[#f3e8e1] bg-[#fffaf6] px-[18px] pb-7 pt-6 sm:px-8 sm:pb-12 sm:pt-[42px]">
      <div className={`mx-auto grid items-center gap-y-3 ${campaign ? "max-w-[880px] grid-cols-1 justify-items-center md:grid-cols-[minmax(150px,210px)_minmax(0,1fr)] md:gap-x-8" : "max-w-[760px] grid-cols-[clamp(68px,23vw,110px)_minmax(0,1fr)] gap-x-2 sm:grid-cols-[174px_minmax(0,1fr)] sm:gap-x-[30px]"}`}>
        <img src={campaign ? campaignDogs : homeDog} alt="" width={campaign ? 452 : 439} height={550} loading="lazy" decoding="async"
          className={`block h-auto w-full object-contain ${campaign ? "col-start-1 row-start-1 max-h-[130px] max-w-[190px] drop-shadow-[0_6px_7px_#8f634229] sm:max-h-[175px] md:row-span-2 md:max-h-[222px] md:max-w-[210px]" : "max-h-36 sm:row-span-2 sm:max-h-[234px]"}`} />
        <h2 id="daycare-intro-heading"
          className={`m-0 grid gap-1 text-left font-['Plus_Jakarta_Sans',sans-serif] text-[clamp(23px,6.65vw,34px)] font-extrabold leading-[1.12] tracking-[-0.032em] ${campaign ? "col-start-1 row-start-2 block! text-center! whitespace-nowrap! text-[clamp(16px,5.25vw,34px)]! md:col-start-2 md:row-start-1 md:text-[clamp(24px,3vw,34px)]!" : ""}`}>
          <span className="text-[#b82e7f]">{campaign ? "Miesto, ktoré si" : DAYCARE_TAGLINE_FIRST}</span>{" "}
          <span className="text-[#a95400]">{campaign ? "váš psík zamiluje" : DAYCARE_TAGLINE_SECOND}</span>
        </h2>
        <ul className={`m-0 grid list-none gap-[9px] p-0 text-[15px] font-semibold leading-[1.44] text-[#392d36] sm:text-[17px] ${campaign ? "col-start-1 row-start-3 w-full md:col-start-2 md:row-start-2" : "col-span-2 sm:col-span-1 sm:col-start-2"}`}>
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

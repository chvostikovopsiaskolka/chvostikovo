import "./daycare-intro.css";
import { DaycareCheck } from "./DaycareCheck";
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

const highlights = [
  ["pod dohľadom", "popoludní si ho vyzdvihnete"],
  ["nestíhate vyvenčiť", "aktívny deň s kamošmi"],
  ["stredné a veľké psíky", "šteniatka od 4 mesiacov"],
] as const;

export function DaycareIntro({ campaign = false }: { campaign?: boolean }) {
  return (
    <section id={DAYCARE_INTRO_ID} data-daycare-intro={campaign ? "campaign" : "home"} aria-labelledby="daycare-intro-heading"
      className="daycare-intro scroll-mt-24 border-t border-[#f3e8e1] bg-[#fffaf6] px-[18px] sm:px-8">
      <div className="daycare-intro__layout">
        <div className="daycare-intro__title">
          <img src={campaign ? campaignDogs : homeDog} alt="" width={campaign ? 452 : 439} height={550} loading="lazy" decoding="async" />
          <h2 id="daycare-intro-heading" className="daycare-intro__heading font-['Plus_Jakarta_Sans',sans-serif] font-extrabold">
            {campaign ? (
              <><span className="daycare-intro__accent">Miesto, ktoré si</span>{" "}<span>váš psík zamiluje</span></>
            ) : (
              <><span className="daycare-intro__line"><span className="daycare-intro__accent">{DAYCARE_TAGLINE_FIRST}</span>{" váš psík za"}</span>{" "}<span className="daycare-intro__line">kamošmi do škôlky</span></>
            )}
          </h2>
        </div>
        <ul role="list" className="daycare-intro__points m-0 list-none text-[15px] leading-[1.44] text-[#392d36] sm:text-[17px]">
          {points.map(([label, copy], index) => {
            const phrases: readonly string[] = highlights[index] ?? [];
            return (
              <li key={label}>
                <DaycareCheck />
                <div>
                  <strong className="daycare-intro__label">{label}</strong>{" "}
                  {(phrases.length ? copy.split(new RegExp(`(${phrases.join("|")})`, "u")) : [copy]).map((part, partIndex) =>
                    phrases.includes(part) ? <strong key={partIndex} className="daycare-intro__emphasis">{part}</strong> : part
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

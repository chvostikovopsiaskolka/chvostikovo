import "./daycare-intro.css";
import { DaycareCheck } from "./DaycareCheck";
import homeDog from "@/assets/care-happy-dog-square.webp";
import campaignDogs from "@/assets/daycare-intro-campaign.webp";

export const DAYCARE_INTRO_ID = "co-je-psia-skolka";
export const DAYCARE_TAGLINE_FIRST = "Vy do práce,";
export const DAYCARE_TAGLINE_SECOND = "váš psík za kamošmi do škôlky";

const points = [
  ["Čo je psia škôlka?", "Je to skoro ako škôlka pre deti, len pre psíkov. Ráno psíka privediete, cez deň sa pod dohľadom hrá s kamošmi a popoludní si ho vyzdvihnete."],
  ["Kedy vám pomôže?", "Keď ho cez deň nestíhate vyvenčiť, nechcete, aby bol dlho sám, alebo mu chcete dopriať aktívny deň s kamošmi."],
  ["Pre koho je?", "Pre psíkov, ktorí chcú mať vlastnú partiu. Tentoraz bez rodičov. Vítame stredné a veľké psíky aj šteniatka od 4 mesiacov, ak spĺňajú podmienky prijatia a sú pripravené na kolektív."],
] as const;

const paidHelp = "Keď ho cez deň nestíhate vyvenčiť, máte dlhú smenu, nechcete, aby bol dlho sám, alebo mu chcete dopriať aktívny deň s kamošmi v kolektíve psov.";

const highlights = [
  ["pod dohľadom", "popoludní si ho vyzdvihnete"],
  ["nestíhate vyvenčiť", "aktívny deň s kamošmi"],
  ["stredné a veľké psíky", "šteniatka od 4 mesiacov"],
] as const;

export function DaycareIntro({ campaign = false, inHero = false, language = "sk" }: { campaign?: boolean; inHero?: boolean; language?: "sk" | "en" }) {
  const en = language === "en" && !campaign;
  const compactPaid = campaign && inHero;
  return (
    <section id={en ? "en-what-is-daycare" : DAYCARE_INTRO_ID} data-daycare-intro-en={en || undefined} data-daycare-intro-in-hero={campaign && inHero || undefined} data-daycare-intro={campaign ? "campaign" : "home"} aria-labelledby="daycare-intro-heading"
      className="daycare-intro scroll-mt-24 border-t border-[#f3e8e1] bg-[#fffaf6] px-[18px] sm:px-8">
      <div className="daycare-intro__layout">
        {!compactPaid && <div className="daycare-intro__title">
          {!(campaign && inHero) && <img src={campaign ? campaignDogs : homeDog} alt="" width={campaign ? 452 : 720} height={campaign ? 550 : 720} className={campaign?undefined:"rounded-3xl"} loading="lazy" decoding="async" />}
          <h2 id="daycare-intro-heading" className="daycare-intro__heading font-['Plus_Jakarta_Sans',sans-serif] font-extrabold">
            {campaign ? (
              <><span className="daycare-intro__accent">Miesto, ktoré si</span>{" "}<span>váš psík zamiluje</span></>
            ) : (
              en ? "What is dog daycare?" : "Čo je psia škôlka?"
            )}
          </h2>
        </div>}
        {campaign ? <ul role="list" className="daycare-intro__points m-0 list-none text-[15px] leading-[1.44] text-[#392d36] sm:text-[17px]">
          {points.map(([label, defaultCopy], index) => {
            const copy = compactPaid && index === 1 ? paidHelp : defaultCopy;
            const phrases: readonly string[] = highlights[index] ?? [];
            const Heading = compactPaid ? (index === 0 ? "h2" : "h3") : "strong";
            return (
              <li key={label}>
                {!compactPaid && <DaycareCheck />}
                <div>
                  <Heading id={compactPaid && index === 0 ? "daycare-intro-heading" : undefined} className="daycare-intro__label">{label}</Heading>{" "}
                  {(phrases.length ? copy.split(new RegExp(`(${phrases.join("|")})`, "u")) : [copy]).map((part, partIndex) =>
                    phrases.includes(part) ? <strong key={partIndex} className="daycare-intro__emphasis">{part}</strong> : part
                  )}
                </div>
              </li>
            );
          })}
        </ul> : <div data-home-daycare-explanation className="mx-auto mt-3 max-w-[42rem] space-y-3 text-[15px] leading-relaxed text-[#392d36] sm:text-[17px]">
          <p>{en ? <>Chvostíkovo is a <strong>daytime dog daycare in Košice</strong> for small, medium and large dogs, including puppies.</>
            : <>Je to <strong>denné stráženie psíkov v kolektíve pod celodenným dohľadom</strong>. V Chvostíkove vítame <strong>malé, stredné aj veľké psy vrátane šteniatok</strong>, ktoré si chcú užiť deň s kamošmi bez rodičov.</>}</p>
          {" "}
          <p>{en ? <>Drop your dog off in the morning and pick them up in the afternoon. Unlike at a dog hotel, dogs don’t stay overnight. Daycare can give your dog company while you’re away, but it does not treat separation anxiety.</>
            : <>Ráno psíka privediete, popoludní si ho vyzdvihnete. Na rozdiel od psieho hotela <strong>u nás psíkovia neprespávajú</strong>. Škôlka môže pomôcť, keď psík potrebuje počas vašej neprítomnosti spoločnosť.</>}</p>
        </div>}
      </div>
    </section>
  );
}

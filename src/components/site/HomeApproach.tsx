import { approach } from "@/content/approach";
import { InlineDaycareVideo } from "./Reviews";

const benefits = [
  ["Psie priateľstvá", "Pravidelne stretáva známych kamošov, učí sa s nimi komunikovať a môže si medzi nimi nájsť svojho najlepšieho parťáka."],
  ["Pohyb a kondícia", "Hra, prechádzky a pobyt vo výbehu mu dávajú príležitosť hýbať sa primerane jeho veku a možnostiam."],
  ["Nové zážitky", "Objavuje nové podnety, skúša jednoduché úlohy a prirodzene sa učí fungovať v kolektíve."],
  ["Oddych aj v spoločnosti", "Učí sa, že pri iných psíkoch nemusí byť stále v strehu ani sa s nimi neustále hrať."],
] as const;

export function HomeApproach() {
  return <section id="preco-chvostikovo" data-home-approach-preview className="scroll-mt-24 bg-[#fff9f3] px-4 py-10 sm:px-8 sm:py-14">
    <div className="mx-auto max-w-5xl">
      <h2 className="section-title mb-7 text-center text-3xl sm:text-4xl">V čom je Chvostíkovo iné?</h2>
      <div data-home-video-layout className="grid items-stretch gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-10">
        <div className="order-2 min-w-0 md:order-1"><InlineDaycareVideo /></div>
        <div data-video-reasons-copy className="order-1 min-w-0 divide-y divide-forest/15 md:order-2">{approach.map(([heading,body])=><article key={heading} className="py-4 first:pt-0 last:pb-0"><h3 className="font-display text-xl font-bold text-forest">{heading}</h3><p className="mt-2 text-base leading-relaxed text-forest/85">{body}</p></article>)}</div>
      </div>
      <div className="mt-6 text-center"><a href="/v-com-je-chvostikovo-ine/" className="btn-coral inline-flex min-h-11 items-center justify-center">Spoznajte Chvostíkovo</a></div>
    </div>
  </section>;
}
export function HomeRegularBenefits() {
  return <section data-home-regular-benefits className="bg-white px-4 py-10 sm:px-8 sm:py-14">
    <div className="mx-auto max-w-5xl">
      <h2 className="section-title text-center text-3xl sm:text-4xl">Čo vášmu psíkovi prináša pravidelná návšteva škôlky?</h2>
      <div className="mt-7 grid gap-5 sm:grid-cols-2">{benefits.map(([heading,body])=><article key={heading} className="border-t border-forest/15 pt-4"><h3 className="font-display text-xl font-bold text-forest">{heading}</h3><p className="mt-2 text-base leading-relaxed text-forest/85">{body}</p></article>)}</div>
      <p className="mx-auto mt-8 max-w-3xl text-center text-base leading-relaxed text-forest/85">Každý psík má trochu iné predstavy o peknom dni. Niektorí sa najviac tešia na hru s kamošmi, iní na pokojný oddych v našej spoločnosti. Preto u nás striedame pohyb, hru, nové podnety aj chvíle pokoja podľa toho, čo psíkom vyhovuje.</p>
    </div>
  </section>;
}

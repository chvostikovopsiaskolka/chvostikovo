import { createFileRoute } from "@tanstack/react-router";
import { LongForm } from "@/components/site/Forms";
import { Footer } from "@/components/site/Contact";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import logo from "@/assets/logo-home-sidebar.svg";

const applicationUrl = "https://chvostikovo.sk/prihlaska-do-skolky/";
const applicationIntro = "Chcete, aby váš psík trávil dni v spoločnosti psích kamošov? Vyplňte krátku prihlášku, aby sme ho mohli lepšie spoznať. Ozveme sa vám a dohodneme si bezplatnú úvodnú návštevu.";
const title = "Prihláška do psej škôlky | Chvostíkovo Košice";

export const Route = createFileRoute("/prihlaska-do-skolky")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: applicationIntro },
      { property: "og:title", content: title },
      { property: "og:description", content: applicationIntro },
      { property: "og:type", content: "website" },
      { property: "og:url", content: applicationUrl },
    ],
    links: [{ rel: "canonical", href: applicationUrl }],
  }),
  component: ApplicationPage,
});

function ApplicationPage() {
  return (
    <div className="min-h-screen bg-background" data-standalone-application>
      <header className="border-b border-forest/10 bg-card px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <a href="/" aria-label="Chvostíkovo – hlavná stránka" className="inline-flex min-h-11 items-center">
            <img src={logo} width={2005} height={400} alt="Chvostíkovo" className="h-auto w-36 sm:w-48" />
          </a>
          <a href="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest underline-offset-4 hover:underline">
            Späť na hlavnú stránku
          </a>
        </div>
      </header>
      <main className="relative isolate overflow-hidden bg-[#fff9f3] px-4 pb-12 pt-6 sm:px-8 sm:pb-16 sm:pt-12">
        <SectionAmbientPaws />
        <section aria-labelledby="application-heading" className="relative z-10 mx-auto max-w-3xl">
          <div className="mx-auto max-w-xl text-center">
            <h1 id="application-heading" className="section-title text-3xl leading-tight sm:text-4xl lg:text-5xl">Prihláška do psej škôlky</h1>
            <p className="mt-3 text-base leading-relaxed text-forest/80 sm:mt-4">{applicationIntro}</p>
          </div>
          <div className="form-liquid-surface mx-auto mt-6 rounded-[2rem] bg-card p-4 shadow-soft sm:mt-8 sm:p-8">
            <LongForm />
          </div>
        </section>
      </main>
      <Footer staticArrivalMap />
    </div>
  );
}

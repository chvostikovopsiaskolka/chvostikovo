import { createFileRoute } from "@tanstack/react-router";
import { LongForm } from "@/components/site/Forms";
import { Footer } from "@/components/site/Contact";
import { SectionAmbientPaws } from "@/components/site/SectionAmbientPaws";
import { MobileDock } from "@/components/site/MobileDock";
import "@/components/site/home-desktop-sidebar.css";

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
    <div className="min-h-screen bg-background" data-standalone-application data-home-sidebar-layout>
      <MobileDock desktopHome standaloneHome />
      <main className="relative isolate overflow-hidden bg-[#fff9f3] px-4 pb-12 pt-6 sm:px-8 sm:pb-16 sm:pt-12">
        <SectionAmbientPaws />
        <section aria-labelledby="application-heading" className="relative z-10 mx-auto max-w-3xl">
          <div className="mx-auto max-w-xl text-center">
            <h1 id="application-heading" className="section-title text-3xl leading-tight sm:text-4xl lg:text-5xl">Prihláška do psej škôlky</h1>
            <p className="mt-3 text-base leading-relaxed text-forest/80 sm:mt-4">{applicationIntro}</p>
          </div>
          <div className="form-liquid-surface mx-auto mt-6 rounded-[2rem] bg-card p-4 shadow-soft sm:mt-8 sm:p-8">
            <LongForm collapsible resumeHandoff />
          </div>
        </section>
      </main>
      <Footer staticArrivalMap />
    </div>
  );
}

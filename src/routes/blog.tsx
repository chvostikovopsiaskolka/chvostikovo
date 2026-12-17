import "@/components/site/home-desktop-sidebar.css";
import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Contact";
import { BlogCard } from "@/components/site/BlogCard";
import { blogArticles, blogCards } from "@/content/blog";

const PAGE_URL = "https://chvostikovo.sk/blog/";
const title = "Rady pre majiteľov psov: škôlka, stojany a tréning | Chvostíkovo";
const description = "Praktické rady z Chvostíkova: psia škôlka v Košiciach, stojany na misky a prvé cviky s dreveným targetom pre psov.";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
      { property: "og:image", content: new URL(blogArticles[0]!.image.src, "https://chvostikovo.sk").href },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  return (
    <div data-home-sidebar-layout data-blog-sidebar-layout className="min-h-screen bg-background">
      <Header homeSectionLinks desktopHome />
      <main>
        <section className="bg-secondary/50 px-4 pb-12 pt-10 sm:pt-14">
          <div className="mx-auto max-w-6xl">
            <nav className="text-sm text-forest/70"><a href="/" className="hover:underline">Domov</a> / Užitočné informácie</nav>
            <h1 className="mt-6 font-display text-4xl text-forest sm:text-5xl">Užitočné informácie</h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-forest/80">
              Praktické skúsenosti zo psej škôlky, výber pomôcok pre psíkov aj tipy na jednoduchý tréning. Bez zbytočných sľubov.
            </p>
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16" aria-label="Články Chvostíkova">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {blogCards.map(card => <BlogCard key={card.id} card={card} />)}
          </div>
          <p className="mt-10 text-sm text-forest/65">
            Hľadáte skôr podmienky prijatia alebo ceny? <a className="text-coral underline underline-offset-4" href="/#cennik">Pozrite si cenník a ponuku škôlky.</a>
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}

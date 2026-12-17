import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BlogCard } from "./BlogCard";
import type { BlogCardData } from "@/content/blog";

/** Shared cards; related articles stay in a single row at every viewport. */
export function BlogCardCarousel({ cards, label, product = false, singleRow = false }: {
  cards: BlogCardData[];
  label: string;
  product?: boolean;
  singleRow?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ overflow: false, start: true, end: true });
  const [announcement, setAnnouncement] = useState("");
  const firstVisible = useRef(0);

  const updateEdges = (el: HTMLDivElement) => {
    const max = el.scrollWidth - el.clientWidth;
    const next = { overflow: max > 2, start: el.scrollLeft < 2, end: el.scrollLeft > max - 2 };
    setEdges(previous =>
      previous.overflow === next.overflow && previous.start === next.start && previous.end === next.end ? previous : next
    );
  };

  useEffect(() => {
    const el = track.current;
    if (!singleRow || !el) return;
    let timer: number | undefined;
    const resize = new ResizeObserver(() => updateEdges(el));
    resize.observe(el);
    updateEdges(el);
    function onScroll() {
      if (!el) return;
      updateEdges(el);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const left = el.getBoundingClientRect().left;
        const index = Array.from(el.children).findIndex(child => child.getBoundingClientRect().left >= left - 2);
        if (index >= 0 && firstVisible.current !== index) {
          firstVisible.current = index;
          setAnnouncement(`Článok ${index + 1} z ${el.children.length}`);
        }
      }, 150);
    }
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      resize.disconnect();
      el.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, [singleRow, cards.length]);

  function move(direction: -1 | 1) {
    const el = track.current;
    if (!el || (direction < 0 ? edges.start : edges.end)) return;
    const first = el.children[0]?.getBoundingClientRect();
    const second = el.children[1]?.getBoundingClientRect();
    if (!first || !second) return;
    el.scrollBy({ left: direction * (second.left - first.left) });
  }

  return (
    <div role={singleRow ? "region" : undefined} aria-label={singleRow ? label : undefined}
      aria-roledescription={singleRow ? "karusel" : undefined} className={singleRow ? "min-w-0" : undefined}>
      {singleRow && edges.overflow && (
        <div className="mt-4 flex justify-end gap-2">
          {([[-1, ChevronLeft, "Predchádzajúce články"], [1, ChevronRight, "Ďalšie články"]] as const).map(([direction, Icon, title]) => (
            <button type="button" key={direction} aria-label={title} aria-disabled={direction < 0 ? edges.start : edges.end}
              onClick={() => move(direction)}
              className="grid size-11 place-items-center rounded-full border border-forest/40 text-forest hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest aria-disabled:opacity-40">
              <Icon size={20} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      <div ref={track} role={singleRow ? "group" : "region"} aria-label={singleRow ? "Články" : label} tabIndex={0}
        data-blog-card-carousel data-product-article-carousel={product ? "" : undefined}
        data-blog-single-row={singleRow ? "" : undefined}
        className={singleRow
          ? "-mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-4 motion-safe:scroll-smooth md:mx-0 md:gap-6"
          : "-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-auto md:grid md:max-w-6xl md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0"}>
        {cards.map((card, index) => (
          <div key={card.id} role={singleRow ? "group" : undefined}
            aria-roledescription={singleRow ? "snímka" : undefined}
            aria-label={singleRow ? `${index + 1} z ${cards.length}` : undefined}
            className={singleRow
              ? "w-[86%] min-w-0 shrink-0 snap-start sm:w-[46%] md:w-[31%]"
              : "w-[86%] shrink-0 snap-start sm:w-[46%] md:w-auto md:shrink"}>
            <BlogCard card={card} />
          </div>
        ))}
      </div>
      {singleRow && <p className="sr-only" role="status">{announcement}</p>}
    </div>
  );
}

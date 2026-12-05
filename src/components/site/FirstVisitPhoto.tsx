import firstVisitTwoDogs from "@/assets/first-visit-cutout-1.webp";
import firstVisitDogFriends from "@/assets/first-visit-cutout-2.webp";
import firstVisitYoungDog from "@/assets/first-visit-cutout-3.webp";

const portraits = [
  { src: firstVisitTwoDogs, width: 800, height: 745, alt: "Dvaja psíkovia v škôlke Chvostíkovo", altEn: "Two dogs sitting together at Chvostíkovo daycare" },
  { src: firstVisitDogFriends, width: 708, height: 800, alt: "Skupina psích kamarátov v škôlke Chvostíkovo", altEn: "Group of friendly dogs at Chvostíkovo daycare" },
  { src: firstVisitYoungDog, width: 544, height: 800, alt: "Svetlý psík v škôlke Chvostíkovo", altEn: "Young light-coloured dog sitting at Chvostíkovo daycare" },
] as const;

/** Shared owner-approved cutouts: no photo frame or backplate. */
export function FirstVisitPhoto({ number, language = "sk" }: { number: number; language?: "sk" | "en" }) {
  const photo = portraits[number - 1];
  if (!photo) return null;
  return (
    <div className="mx-auto mb-4 h-44 w-full max-w-[300px] sm:h-52 lg:h-56">
      <img data-first-visit-cutout src={photo.src} alt={language === "en" ? photo.altEn : photo.alt}
        width={photo.width} height={photo.height} loading="lazy" decoding="async"
        className="h-full w-full object-contain object-bottom drop-shadow-[0_8px_9px_#35142459]" />
    </div>
  );
}

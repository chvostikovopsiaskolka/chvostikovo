import reviewKevin from "@/assets/review-kevin.webp";
import reviewTeo from "@/assets/review-teo.webp";
import reviewLara from "@/assets/review-lara.webp";
import reviewPaddy from "@/assets/review-paddy.webp";

// The same supplied testimonials lead the existing public hero review placements.
export const HERO_LEADING_REVIEWS_SK = [
  { name: "Danka & Kevin", text: "Výborná škôlka, veľmi milí a ústretoví majitelia. 😊 Kevin chodí zo škôlky stále spokojný, vybehaný a poriadne socializovaný. Ako veľké plus vnímam aj každodenné instastories, pretože ma vždy poteší vidieť ako sa Kevo zabáva s otatnými psíkmi kým ja som v práci a nemôžem sa mu venovať. Ďakujeme 🤗🤍" },
  { name: "Daniel & Teo", text: "Chvostíkovo môžem len a len odporučiť! 🐾❤️ Úžasný prístup, milí ľudia a hlavne je vidieť, že psíkov majú naozaj radi a venujú sa im s láskou. Človek má hneď dobrý pocit a vie, že svojho štvornohého člena rodiny necháva v tých najlepších rukách. 🥰\n\nNáš Teo sa vždy vráti spokojný, vybehaný a plný zážitkov. 😊 Veľmi oceňujeme starostlivosť, prístup aj prostredie, ktoré pre psíkov vytvorili. Pre nás je najdôležitejšie, že ho tam môžeme nechať úplne bez stresu a s dôverou, že je oňho výborne postarané.\n\nZa nás jednoznačne 5 ⭐ a veľké ĎAKUJEME celému Chvostíkovu! ❤️🐶 Určite sa budeme radi vracať." },
  { name: "Dávid & Lara", text: "Larka sa vždy teší do škôlky za svojimi kamošami, kde má dostatok pohybu, pozornosti a všetkého čo by potrebovala. Po škôlke vždy nasleduje dlhý oddych spolu so snívaním o ďalšej návšteve." },
  { name: "Zuzana & Paddy", text: "aké šťastie, že máme možnosť dať psíkov do takej škôlky! super služba a ochota, ďakujeme" },
];

export const HERO_LEADING_REVIEWS_EN = [
  { name: "Danka & Kevin", text: "Excellent daycare and very kind, accommodating owners. 😊 Kevin always comes home from daycare happy, well exercised and well socialised. The daily Instagram Stories are a big plus for me, because it always makes me happy to see Kevo having fun with the other dogs while I’m at work and can’t spend time with him. Thank you 🤗🤍" },
  { name: "Daniel & Teo", text: "I can’t recommend Chvostíkovo enough! 🐾❤️ A wonderful approach, lovely people, and above all you can see that they truly love dogs and care for them with love. You feel at ease straight away, knowing you’re leaving your four-legged family member in the best hands. 🥰\n\nOur Teo always comes home happy, well exercised and full of new experiences. 😊 We really appreciate the care, their approach and the environment they’ve created for the dogs. What matters most to us is that we can leave him there without any stress, confident that he’s exceptionally well looked after.\n\nA definite 5 ⭐ from us and a huge THANK YOU to everyone at Chvostíkovo! ❤️🐶 We’ll definitely be happy to come back." },
  { name: "Dávid & Lara", text: "Larka always looks forward to going to daycare to see her friends, where she gets plenty of exercise, attention and everything she might need. After daycare, she always has a long rest and dreams about her next visit." },
  { name: "Zuzana & Paddy", text: "how lucky we are to be able to bring our dogs to a daycare like this! great service and helpfulness, thank you" },
];

export const HERO_LEADING_REVIEW_PHOTOS = {
  "Danka & Kevin": { dog: "Kevin", src: reviewKevin, parent: "mom", dogGender: "male" },
  "Daniel & Teo": { dog: "Teo", src: reviewTeo, parent: "dad", dogGender: "male" },
  "Dávid & Lara": { dog: "Lara", src: reviewLara, parent: "dad" },
  "Zuzana & Paddy": { dog: "Paddy", src: reviewPaddy, parent: "mom" },
} as const;

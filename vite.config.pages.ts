// Statický build pre GitHub Pages: `bun run build:pages`.
// Neobsahuje Lovable/Nitro server runtime — výsledkom sú čisté statické súbory.
// Produkčný build pre Lovable hosting zostáva nezmenený vo `vite.config.ts`.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  // Žiadny server bundle — iba statické HTML/JS/CSS.
  nitro: false,
  tanstackStart: {
    // SPA + prerender: každá routa dostane vlastný statický HTML súbor,
    // takže priame otvorenie /cookies funguje aj bez servera.
    prerender: {
      enabled: true,
      crawlLinks: false,
    },
    pages: [
      { path: "/" },
      { path: "/v-com-je-chvostikovo-ine" },
      { path: "/priestory-skolky" },
      { path: "/en/what-makes-chvostikovo-different" },
      { path: "/en/daycare-facilities" },
      { path: "/prihlaska-do-skolky" },
      { path: "/en/daycare-application" },
      { path: "/psia-skolka-kosice" },
      { path: "/caste-otazky" },
      { path: "/cookies" },
      { path: "/ochrana-osobnych-udajov" },
      { path: "/udaje-prevadzkovatela" },
      { path: "/psia-skolka-pre-steniatka" },
      { path: "/strazenie-psov-kosice" },
      { path: "/blog" },
      { path: "/blog/kam-so-psom-pocas-pracovneho-dna" },
      { path: "/blog/je-psia-skolka-vhodna-pre-kazdeho-psa" },
      { path: "/blog/stojan-na-misky-pre-psa-vyhody-a-vyber" },
      { path: "/blog/target-na-cvicenie-psov-prve-cviky" },
      { path: "/blog/target-pri-rehabilitacii-psa" },
      { path: "/produkty" },
      { path: "/stojan-na-misky-pre-psa" },
      { path: "/target-na-cvicenie-pre-psov" },
      { path: "/kosik" },
      { path: "/objednavka" },
      { path: "/en/dog-daycare-kosice" },
      { path: "/en/puppy-daycare-kosice" },
      { path: "/en/cookies" },
      { path: "/en/privacy" },
      { path: "/en/operator-details" },
    ],
  },
  vite: {
    // Ak by web bežal na https://<user>.github.io/<repo>/, nastav BASE_PATH=/<repo>/.
    base: process.env["BASE_PATH"] ?? "/",
  },
});

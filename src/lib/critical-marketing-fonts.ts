// Only the already-used first-view local faces; preserve unicode subsets and CDN base/hash.
import font0 from "@/assets/fonts/plus-jakarta-sans-v12-latin-500-800.woff2?url&no-inline";
import font1 from "@/assets/fonts/plus-jakarta-sans-v12-latin-ext-500-800.woff2?url&no-inline";
import font2 from "@/assets/fonts/poppins-v24-latin-700.woff2?url&no-inline";
import font3 from "@/assets/fonts/poppins-v24-latin-ext-700.woff2?url&no-inline";
import font4 from "@/assets/fonts/nunito-sans-v19-latin.woff2?url&no-inline";
import font5 from "@/assets/fonts/nunito-sans-v19-latin-ext.woff2?url&no-inline";

export const criticalMarketingFontLinks = [font0, font1, font2, font3, font4, font5].map((href) => ({
  rel: "preload", as: "font", type: "font/woff2", crossOrigin: "anonymous" as const, href,
}));

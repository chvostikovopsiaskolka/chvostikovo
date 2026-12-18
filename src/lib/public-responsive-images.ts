import aria from "@/assets/aria-fluffy-head.webp";
import aria240 from "@/assets/aria-fluffy-head-240w.webp";
import aria360 from "@/assets/aria-fluffy-head-360w.webp";
import aria480 from "@/assets/aria-fluffy-head-480w.webp";
import logo from "@/assets/logo.png";
import logo401 from "@/assets/logo-401w.png";
import logo802 from "@/assets/logo-802w.png";

// Keep the approved originals as src and as high-density fallbacks. Widths
// describe the encoded variants, not CSS dimensions. Custom Aria art is untouched.
export function ariaPortraitSources(src: string, sizes: string) {
  return src === aria
    ? { src, srcSet: `${aria240} 240w, ${aria360} 360w, ${aria480} 480w, ${aria} 1024w`, sizes }
    : { src };
}

export const publicRasterLogoSources = {
  src: logo,
  srcSet: `${logo401} 401w, ${logo802} 802w, ${logo} 2005w`,
  sizes: "161px",
};

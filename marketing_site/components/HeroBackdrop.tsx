import Image from "next/image";
import depotSunrise from "@/public/hero/depot-sunrise.jpg";

/** Photo behind the home-page hero: a UK haulage depot at first light (made in
 * Higgsfield, GPT Image 2.6, 21:9). It is decoration only, so it is hidden from
 * assistive tech and has empty alt text. The photo carries no text, logos, readable
 * plates or app screens.
 *
 * The hero copy is centred and the photo's subject sits on its right, so the
 * image is anchored to the right and three dark layers keep the white copy readable:
 * an even tint, a darker pool behind the centred text block, and a fade at the foot
 * where the hero meets the next section. The charcoal base colour shows while the
 * photo loads (with `placeholder="blur"` it shows a blurred preview instead). */
export function HeroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-charcoal">
      <Image
        src={depotSunrise}
        alt=""
        fill
        preload
        placeholder="blur"
        // object-cover on a tall phone screen scales the photo to the hero's height, so it is
        // drawn far wider than the viewport. Ask for a bigger file there, or it looks soft.
        sizes="(max-width: 767px) 300vw, 100vw"
        className="object-cover object-[78%_50%] md:object-[70%_50%]"
      />
      <div className="absolute inset-0 bg-charcoal/55" />
      <div className="absolute inset-0 [background-image:radial-gradient(ellipse_70%_60%_at_50%_42%,rgba(17,17,17,0.55),transparent)]" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-charcoal/80 to-transparent" />
    </div>
  );
}

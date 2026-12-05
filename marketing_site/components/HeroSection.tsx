"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";
import { Reveal } from "./Reveal";

/** 21st.dev "Hero" (hero-4) by ravikatiyar162: same layout and same
 * behaviour. A centred title, a typewriter line that types, pauses, deletes and
 * moves to the next phrase inside a dashed box, then subtitle, call to action
 * and a trust row where the original had avatar social proof.
 *
 * Adapted to Tachyo rather than copied blindly:
 *  - shadcn theme tokens are mapped to our palette (charcoal, brand red), the
 *    CTA uses our own Button, and a second, secondary button is allowed.
 *  - Presentation follows the rest of the site: the info badge is the same
 *    uppercase eyebrow pill used on every section header, the typed line sits
 *    in a design-tool style selection box (dashed outline, corner handles), the
 *    dotted backdrop echoes the closing call to action, and each block enters
 *    with the site's standard fade-up Reveal.
 *  - The avatar row is replaced by a strip of plain facts. The original shows
 *    "100,000+ people joined" with faces; we have no figure like that to claim.
 *  - The typewriter is one timer chain instead of an interval plus an
 *    uncleared timeout, so nothing leaks or double-fires between phrases.
 *  - The phrase being typed is hidden from screen readers and crawlers, with the
 *    first phrase in the heading as plain text, so the H1 reads in full without
 *    JavaScript. With reduced motion requested it shows the first phrase still. */

export interface TrustPoint {
  /** A rendered icon element (e.g. `<Clock size={16} />`): the page is a server component, and
   * component functions can't be passed from a server component into this client one. */
  icon: React.ReactNode;
  label: string;
}

export interface HeroSectionProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  title: React.ReactNode;
  animatedTexts: string[];
  subtitle: string;
  /** Optional eyebrow pill above the heading. Leave it out and no pill is drawn. */
  infoBadgeText?: string;
  primaryCta: { label: React.ReactNode; href: string };
  secondaryCta?: { label: React.ReactNode; href: string };
  /** Short plain facts shown where the original has avatars + social proof. */
  trustPoints?: TrustPoint[];
  /** "dark" is for a photo or dark backdrop behind the hero: white copy, a lighter red for the typed
   * line (brand red is only about 3:1 on dark), a dark pill behind the badge and typed line, and no dotted
   * pattern. The default "light" is the original look on a white page. */
  tone?: "light" | "dark";
}

const TONES = {
  light: {
    badge: "border-brand-red/20 bg-brand-red-light text-brand-red",
    title: "text-charcoal",
    selection: "border-brand-red/70 bg-brand-red/[0.04]",
    typed: "text-brand-red",
    subtitle: "text-charcoal-mid",
    trust: "bg-white/80",
  },
  dark: {
    badge: "border-white/25 bg-black/45 text-white backdrop-blur-sm",
    title: "text-white",
    selection: "border-[#ff6b6b]/70 bg-black/55 backdrop-blur-sm",
    typed: "text-[#ff6b6b]",
    subtitle: "text-white/85",
    trust: "bg-white/90",
  },
} as const;

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const TYPE_MS = 150;
const DELETE_MS = 75;
const HOLD_MS = 2000;

const HANDLES = ["-left-[5px] -top-[5px]", "-right-[5px] -top-[5px]", "-bottom-[5px] -left-[5px]", "-bottom-[5px] -right-[5px]"];

const HeroSection = React.forwardRef<HTMLElement, HeroSectionProps>(
  (
    { className, title, animatedTexts, subtitle, infoBadgeText, primaryCta, secondaryCta, trustPoints, tone = "light", ...props },
    ref,
  ) => {
    const t = TONES[tone];
    const [textIndex, setTextIndex] = React.useState(0);
    const [displayText, setDisplayText] = React.useState("");
    const [isDeleting, setIsDeleting] = React.useState(false);
    const reducedMotion = React.useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);

    // Typewriter: one timeout per step, so every state change comes from a callback.
    React.useEffect(() => {
      if (reducedMotion) return;
      const fullText = animatedTexts[textIndex];
      const finishedTyping = !isDeleting && displayText === fullText;
      const finishedDeleting = isDeleting && displayText === "";
      const delay = finishedTyping ? HOLD_MS : isDeleting ? DELETE_MS : TYPE_MS;

      const id = setTimeout(() => {
        if (finishedTyping) {
          setIsDeleting(true);
        } else if (finishedDeleting) {
          setIsDeleting(false);
          setTextIndex((i) => (i + 1) % animatedTexts.length);
        } else if (isDeleting) {
          setDisplayText(displayText.slice(0, -1));
        } else {
          setDisplayText(fullText.slice(0, displayText.length + 1));
        }
      }, delay);
      return () => clearTimeout(id);
    }, [displayText, isDeleting, textIndex, animatedTexts, reducedMotion]);

    const shown = reducedMotion ? animatedTexts[0] : displayText;

    return (
      <section
        className={cn(
          "relative isolate mx-auto flex w-full max-w-6xl flex-col items-center justify-center px-6 py-20 text-center md:py-28 lg:px-8",
          className,
        )}
        ref={ref}
        {...props}
      >
        {/* Dotted backdrop, fading out toward the edges: the same dot pattern as the closing call to action.
            Only on the light tone; over a photo it would just be noise. */}
        {tone === "light" && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 [background-image:radial-gradient(circle_at_1px_1px,rgba(51,51,51,0.14)_1px,transparent_0)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_75%_70%_at_50%_35%,black,transparent)] [-webkit-mask-image:radial-gradient(ellipse_75%_70%_at_50%_35%,black,transparent)]"
          />
        )}

        <div className="flex max-w-4xl flex-col items-center">
          {/* Eyebrow: the same pill used above every section heading on the site, with a live dot. */}
          {infoBadgeText && (
            <Reveal>
              <span className={cn("inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-wide", t.badge)}>
                <span aria-hidden className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-red opacity-60 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-red" />
                </span>
                {infoBadgeText}
              </span>
            </Reveal>
          )}

          {/* Main heading */}
          <Reveal delay={infoBadgeText ? 0.08 : 0} className={infoBadgeText ? "mt-7" : undefined}>
            <h1 className={cn("text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl", t.title)}>
              {title}
              <span className="relative mx-auto mt-4 block w-fit px-3">
                {/* Selection box: dashed outline, soft tint, corner handles. */}
                <span aria-hidden className="absolute inset-0 -z-10 -mx-1 -my-1">
                  <span className={cn("absolute inset-0 rounded-xl border-[1.5px] border-dashed", t.selection)} />
                  {HANDLES.map((pos) => (
                    <span key={pos} className={`absolute h-[9px] w-[9px] rounded-[2px] border border-brand-red bg-white ${pos}`} />
                  ))}
                </span>
                {/* The plain first phrase is what assistive tech and crawlers read. */}
                <span className="sr-only">{animatedTexts[0]}</span>
                <span aria-hidden className={cn("inline-block min-h-[1.2em] whitespace-nowrap", t.typed)}>
                  {shown}
                  <span className="animate-pulse font-light motion-reduce:animate-none">|</span>
                </span>
              </span>
            </h1>
          </Reveal>

          {/* Subtitle */}
          <Reveal delay={0.16}>
            <p className={cn("mx-auto mt-8 max-w-2xl text-lg leading-8 sm:text-xl sm:leading-9", t.subtitle)}>
              {subtitle}
            </p>
          </Reveal>

          {/* CTAs */}
          <Reveal delay={0.24} className="mt-10">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button href={primaryCta.href} size="lg">
                {primaryCta.label}
              </Button>
              {secondaryCta && (
                <Button href={secondaryCta.href} variant="secondary" size="lg">
                  {secondaryCta.label}
                </Button>
              )}
            </div>
          </Reveal>

          {/* Trust strip (the original's social proof slot) */}
          {trustPoints && trustPoints.length > 0 && (
            <Reveal delay={0.32} className="mt-12 w-full">
              <ul className={cn("mx-auto grid w-full max-w-2xl divide-y divide-border overflow-hidden rounded-2xl border border-border shadow-sm shadow-charcoal/5 backdrop-blur sm:grid-flow-col sm:auto-cols-fr sm:divide-x sm:divide-y-0", t.trust)}>
                {trustPoints.map(({ icon, label }) => (
                  <li key={label} className="flex items-center justify-center gap-3 px-5 py-4 text-sm font-semibold text-charcoal">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-red-light text-brand-red">
                      {icon}
                    </span>
                    {label}
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
        </div>
      </section>
    );
  },
);

HeroSection.displayName = "HeroSection";

export { HeroSection };

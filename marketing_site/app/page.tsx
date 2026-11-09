import { ArrowRight, Clock, ShieldCheck, Smartphone } from "lucide-react";
import { Container } from "@/components/Container";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/Button";
import { HeroGlow } from "@/components/HeroGlow";
import { HeroSection } from "@/components/HeroSection";
import { Reveal } from "@/components/Reveal";
import { CarrierLogos } from "@/components/CarrierLogos";
import { PlatformVideo } from "@/components/PlatformVideo";
import { DriverJourneyDemo } from "@/components/DriverJourneyDemo";
import { PlatformOverview } from "@/components/PlatformOverview";
import { TestimonialsMarquee } from "@/components/TestimonialsMarquee";
import { REQUEST_ACCESS_PATH } from "@/lib/config";
import { TRIAL_CTA, TRIAL_DAYS } from "@/lib/pricing";

export default function HomePage() {
  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <div className="relative isolate overflow-hidden border-b border-border bg-white">
        <HeroGlow />
        <HeroSection
          id="platform"
          title="Your trucks are moving."
          animatedTexts={["Is your margin?", "Is fuel adding up?", "Are checks rushed?", "Is proof on file?"]}
          subtitle="Idle stops, rushed checks and missing proof of delivery all cost real money — and most fleets only find out at month-end. Tachyo catches every one the moment it happens, through the phone your drivers already carry."
          infoBadgeText="Real Numbers From a Real Fleet"
          primaryCta={{
            href: REQUEST_ACCESS_PATH,
            label: (
              <>
                {TRIAL_CTA} <ArrowRight size={18} />
              </>
            ),
          }}
          secondaryCta={{ href: "/features", label: "Explore the Platform" }}
          trustPoints={[
            { icon: <Clock size={16} strokeWidth={2.25} />, label: `${TRIAL_DAYS} day free trial` },
            { icon: <ShieldCheck size={16} strokeWidth={2.25} />, label: "No contract" },
            { icon: <Smartphone size={16} strokeWidth={2.25} />, label: "No hardware to fit" },
          ]}
        />
      </div>

      {/* ── Platform overview: every module, before any further scrolling ── */}
      <section className="border-b border-border bg-bg-alt py-16 sm:py-20">
        <Container className="flex flex-col items-center gap-12">
          <Reveal>
            <SectionHeader
              kicker="The Platform"
              title="Everything Tachyo Covers, At a Glance"
              subtitle="One system for dispatch, compliance, fuel, payroll and reporting — the full picture in one section, not six."
            />
          </Reveal>
          <Reveal className="w-full">
            <PlatformOverview />
          </Reveal>
        </Container>
      </section>

      {/* ── Carrier logos ────────────────────────────────────── */}
      <section className="border-b border-border bg-white py-8">
        <Container className="flex flex-col items-center gap-5">
          <span className="text-xs font-bold uppercase tracking-wide text-charcoal-light">
            Auto-Reconciles Loads From
          </span>
          <CarrierLogos />
        </Container>
      </section>

      {/* ── The costs, and the fix: 15 second overview video ──── */}
      <section className="bg-white py-20 sm:py-28">
        <Container className="flex flex-col items-center gap-12">
          <Reveal>
            <SectionHeader
              kicker="See It in 15 Seconds"
              title="Every Haulage Business Runs Into These Costs"
              subtitle="Idle drivers, loads delivered but never billed, Working Time breaches and lapsed MOTs hide in the gaps between systems. Watch Tachyo put all of it on one screen, live."
            />
          </Reveal>
          <Reveal className="w-full">
            <PlatformVideo />
          </Reveal>
        </Container>
      </section>

      {/* ── A shift's paperwork, start to finish ──────────────── */}
      <section className="border-y border-border bg-bg-alt py-20 sm:py-28">
        <Container className="flex flex-col items-center gap-14">
          <Reveal>
            <SectionHeader
              kicker="From the Cab to the Office"
              title="Every Check, Trailer and Delivery — Proven"
              subtitle="The driver does it once on their phone. The office sees it the same second — photos, times and all."
            />
          </Reveal>
          <Reveal className="w-full">
            <DriverJourneyDemo />
          </Reveal>
        </Container>
      </section>

      {/* ── Testimonials ──────────────────────────────────────── */}
      <section className="bg-white py-16 sm:py-20">
        <Container>
          <Reveal className="w-full">
            <TestimonialsMarquee />
          </Reveal>
        </Container>
      </section>

      {/* ── Final CTA ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-charcoal py-20 sm:py-24">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        <Container className="relative flex flex-col items-center gap-6 text-center">
          <Reveal>
            <h2 className="max-w-2xl text-3xl font-black tracking-tight text-white sm:text-4xl">
              Stop reconciling margin after the fact.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="max-w-xl text-base text-white/70 sm:text-lg">
              Tell us about your fleet and we&apos;ll walk you through Tachyo
              against your own routes and rates — then set up your account.
            </p>
          </Reveal>
          <Reveal delay={0.2}>
            <Button href={REQUEST_ACCESS_PATH} size="lg" className="mt-2">
              {TRIAL_CTA} <ArrowRight size={18} />
            </Button>
          </Reveal>
        </Container>
      </section>
    </>
  );
}

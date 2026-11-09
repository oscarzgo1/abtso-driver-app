import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/Container";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/Button";
import { Reveal } from "@/components/Reveal";
import { PricingTable } from "@/components/PricingTable";
import { TRIAL_DAYS, hasPublishedPrices } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Pricing",
  description: hasPublishedPrices
    ? `Tachyo pricing per driver, per month, with a ${TRIAL_DAYS} day free trial and no contract. Pick a plan and your fleet size to see exactly what you'd pay.`
    : `Tachyo plans and everything each one includes, with a ${TRIAL_DAYS} day free trial. Pricing is built around your fleet size, so talk to us for a quote.`,
};

export default function PricingPage() {
  return (
    <>
      <section className="border-b border-border bg-white py-20 sm:py-24">
        <Container>
          <SectionHeader
            kicker="Pricing"
            title="Simple Plans, Built Around Your Fleet"
            subtitle={
              hasPublishedPrices
                ? `Priced per driver, per month, with a ${TRIAL_DAYS} day free trial and no contract. Choose your fleet size and see exactly what each plan costs. Running multiple depots or need something bespoke? Talk to us.`
                : `Every haulage operation is different — pricing is quoted against your fleet size and the plan you need, not a one-size-fits-all number. Compare what each plan includes, then talk to us and we'll put a quote together. Every plan starts with a ${TRIAL_DAYS} day free trial.`
            }
          />
        </Container>
      </section>

      <section className="py-20 sm:py-24">
        <Container>
          <Reveal>
            <PricingTable />
          </Reveal>
          <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-relaxed text-charcoal-light">
            {hasPublishedPrices && "Prices are per active driver, per month. "}Monthly plans are billed
            monthly and charged automatically to your payment method, with no minimum term and
            cancellation at any time; annual plans are paid for the full 12 months in advance. Nothing
            is charged during the free trial. Plans are for businesses and are governed by our{" "}
            <Link href="/legal/terms" className="underline hover:text-brand-red">
              Customer Terms
            </Link>
            .
          </p>
        </Container>
      </section>

      <section className="border-t border-border bg-bg-alt py-20">
        <Container className="flex flex-col items-center gap-6 text-center">
          <h2 className="max-w-xl text-2xl font-black tracking-tight text-charcoal sm:text-3xl">
            Not sure which plan fits your fleet?
          </h2>
          <p className="max-w-lg text-charcoal-mid">
            Tell us your fleet size and how you run dispatch today — we&apos;ll recommend the right starting point.
          </p>
          <Button href="/contact" size="lg">
            Talk to Us <ArrowRight size={18} />
          </Button>
        </Container>
      </section>
    </>
  );
}

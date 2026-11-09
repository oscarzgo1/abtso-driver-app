"use client";

/** Layout from 21st.dev's "Pricing Card" by dgearsonu1: a bordered
 * Monthly / Annually switch with a "Save %" pill, three plan cards with the
 * middle one ringed and marked "Most Popular", a short key-features list on
 * each card, and a full feature comparison table underneath.
 *
 * Adapted to Tachyo rather than copied: shadcn's theme tokens are mapped to
 * our palette, our own Button is used, and, because Tachyo is priced per
 * driver rather than as a flat figure, the cards are driven by a fleet size
 * the visitor can type in. Every card then shows the working behind its price
 * (billable drivers x rate, the plan's free allowance or minimum, and for
 * annual billing the year's total and the discount), so the figure on a card
 * can be checked by hand.
 *
 * All the numbers and rules live in lib/pricing.ts. Money is computed there in
 * whole pence, so totals are exact for any fleet size.
 *
 * While SHOW_PRICES is off (lib/pricing.ts) the cards keep every plan and
 * feature but show "Contact us" instead of a price, with no billing toggle or
 * fleet-size entry, and each button goes to the contact form. */

import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "./Button";
import { cn } from "@/lib/utils";
import { REQUEST_ACCESS_PATH } from "@/lib/config";
import {
  DRIVERS,
  SLIDER,
  TRIAL_CTA,
  TRIAL_DAYS,
  breakdown,
  driversFromSlider,
  formatPence,
  hasPublishedPrices,
  maxAnnualSavingPercent,
  rateLine,
  sliderFromDrivers,
  type Tier,
} from "@/lib/pricing";

type Cycle = "monthly" | "annually";

const TIER_RANK: Record<Tier, number> = { starter: 0, growth: 1, enterprise: 2 };

const PLANS: { id: Tier; name: string; forWhom: string; popular?: boolean }[] = [
  {
    id: "starter",
    name: "Starter",
    forWhom: "Fleets getting off spreadsheets for the first time.",
  },
  {
    id: "growth",
    name: "Growth",
    forWhom: "Fleets ready to see margin, not just movement.",
    popular: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    forWhom: "Larger operations with multiple depots and custom needs.",
  },
];

/** What each plan includes, built from what is actually in the product today. The split follows how the
 * product itself enforces plans (migration 067): the five gated feature groups below (loads and proof of
 * delivery, fuel audit, payroll, analytics, reports and exports) plus the defect registry and driver hours
 * arrive with Growth; everything listed under Starter is open to every plan; and only Enterprise lifts the
 * one-depot limit. The service items under Enterprise are commercial commitments rather than product gates.
 * A tier includes every feature of the tiers below it, so Enterprise always has the most. */
const FEATURES: { name: string; minTier: Tier }[] = [
  // Starter: dispatch, driver app, walk-around checks, alerts and compliance
  { name: "Operations dashboard with live shift KPIs", minTier: "starter" },
  { name: "Live map with depot geofences (one depot)", minTier: "starter" },
  { name: "Driver app for iOS and Android: geofenced clock in, shift history, SOS", minTier: "starter" },
  { name: "Walk-around checks with camera-only photo evidence", minTier: "starter" },
  { name: "Custom inspection types for vehicles and trailers", minTier: "starter" },
  { name: "Alert Monitors: SOS, idle drivers and approvals in one queue", minTier: "starter" },
  { name: "Employee database, driver ID and PIN logins, CSV / Excel bulk import", minTier: "starter" },
  { name: "Weekly rota with driver confirmation", minTier: "starter" },
  { name: "Holiday requests and approvals", minTier: "starter" },
  { name: "MOT, tax and inspection due-date tracking", minTier: "starter" },
  { name: "Vehicle, tractor and trailer register with status history", minTier: "starter" },
  { name: "Admin sign-in with enforced two-factor (MFA)", minTier: "starter" },
  { name: "Secure, isolated company data", minTier: "starter" },
  // Growth: loads and proof of delivery, fuel, payroll, analytics, reports, defects and driver hours
  { name: "Loads with proof of delivery photos and signatures", minTier: "growth" },
  { name: "Shipments page with a tracking timeline for every load", minTier: "growth" },
  { name: "Dispatch loads to drivers from the carrier load pool", minTier: "growth" },
  { name: "Carrier settlement import", minTier: "growth" },
  { name: "Fuel receipts with odometer and dashboard photo evidence", minTier: "growth" },
  { name: "Fuel theft detection: MPG checks and anomaly alerts", minTier: "growth" },
  { name: "Fuel bonus scheme settings", minTier: "growth" },
  { name: "Compensation summary: hourly, fixed-rate, agency, weekend and night-out pay", minTier: "growth" },
  { name: "Overnight parking and expense claims paid through payroll", minTier: "growth" },
  { name: "Payroll templates, pay-day modes and pay rules", minTier: "growth" },
  { name: "True profit analytics with a fixed-cost ledger", minTier: "growth" },
  { name: "Driver, vehicle and customer performance rankings", minTier: "growth" },
  { name: "Excel and PDF reports and exports", minTier: "growth" },
  { name: "Partner share links for reports", minTier: "growth" },
  { name: "Weekly profit summary emailed to you", minTier: "growth" },
  { name: "Defect registry with photos, severity and VOR status", minTier: "growth" },
  { name: "Driver hours and Working Time Directive monitoring", minTier: "growth" },
  // Enterprise: more depots and the service around them
  { name: "Multiple depots and geofences, no depot limit", minTier: "enterprise" },
  { name: "Multi depot analytics and benchmarking", minTier: "enterprise" },
  { name: "Dedicated onboarding", minTier: "enterprise" },
  { name: "Custom reporting", minTier: "enterprise" },
  { name: "Priority support and SLA", minTier: "enterprise" },
];

const KEY_FEATURES_SHOWN = 5;

const n = (value: number) => value.toLocaleString("en-GB");

/** Big prices shrink as they get longer, so a very large fleet's total can never overflow its card. */
const priceSize = (text: string) => (text.length <= 8 ? "text-4xl" : text.length <= 11 ? "text-3xl" : "text-2xl");

export function PricingTable() {
  const [cycle, setCycle] = useState<Cycle>("monthly");
  // The field is kept as text so it can be cleared and retyped freely; the number used for
  // pricing is derived from it and is never below the minimum.
  const [draft, setDraft] = useState(String(DRIVERS.initial));

  const parsed = parseInt(draft, 10);
  const drivers = Number.isFinite(parsed) && parsed >= DRIVERS.min ? parsed : DRIVERS.min;
  const annual = cycle === "annually";
  const savingPercent = maxAnnualSavingPercent();

  const onType = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, DRIVERS.maxDigits);
    setDraft(digits.replace(/^0+(?=\d)/, ""));
  };

  return (
    <div className="flex w-full flex-col gap-10">
      <div className="flex justify-center">
        <span className="rounded-full bg-brand-red-light px-5 py-2 text-xs font-bold uppercase tracking-wide text-brand-red">
          {TRIAL_DAYS} day free trial on every plan · No contract
        </span>
      </div>

      {/* Billing cycle: only meaningful while prices are shown */}
      {hasPublishedPrices && (
        <div className="mt-2 flex justify-center">
          <div role="group" aria-label="Billing cycle" className="inline-flex rounded-lg border border-border bg-bg-alt p-1">
            {(["monthly", "annually"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setCycle(opt)}
                aria-pressed={cycle === opt}
                className={cn(
                  "relative rounded-md px-6 py-1.5 text-sm font-medium transition-colors",
                  cycle === opt
                    ? "border border-border bg-white text-charcoal shadow-sm ring-1 ring-brand-red/20"
                    : "border border-transparent text-charcoal-light hover:text-charcoal",
                )}
              >
                {opt === "monthly" ? "Monthly" : "Annually"}
                {opt === "annually" && savingPercent > 0 && (
                  <span className="absolute -top-3 right-0 whitespace-nowrap rounded-full bg-brand-red-light px-1.5 text-xs font-semibold text-brand-red">
                    Save {savingPercent}%
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Plan cards */}
      <div className="grid gap-8 md:grid-cols-3 md:gap-6 lg:gap-8">
        {PLANS.map((plan) => {
          const b = hasPublishedPrices ? breakdown(plan.id, drivers) : null;
          const headlinePence = b ? (annual ? b.yearlyPence : b.monthlyPence) : null;
          const own = FEATURES.filter((f) => f.minTier === plan.id);
          const totalIncluded = FEATURES.filter((f) => TIER_RANK[f.minTier] <= TIER_RANK[plan.id]).length;
          const shown = own.slice(0, KEY_FEATURES_SHOWN);
          const hidden = own.length - shown.length;
          const previous = PLANS[TIER_RANK[plan.id] - 1];

          return (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col rounded-2xl border border-border bg-white shadow-md shadow-charcoal/5 transition-all duration-300 hover:shadow-lg",
                plan.popular && "shadow-xl shadow-brand-red/10 ring-2 ring-brand-red md:scale-[1.02] md:hover:scale-[1.04]",
              )}
            >
              <div className="p-6 pb-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-2xl font-black tracking-tight text-charcoal">{plan.name}</h3>
                  {plan.popular && (
                    <span className="shrink-0 rounded-full bg-brand-red px-3 py-1 text-xs font-semibold text-white">Most Popular</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-charcoal-light">{plan.forWhom}</p>

                <div className="mt-5 min-h-[8.5rem]">
                  {headlinePence === null || !b ? (
                    <>
                      <p className="text-4xl font-extrabold text-charcoal">Contact us</p>
                      <p className="mt-2 text-sm text-charcoal-light">
                        Quoted for your fleet size and the plan you need. Tell us about your operation and we&apos;ll
                        send you a price.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className={cn("break-words font-extrabold tabular-nums text-charcoal", priceSize(headlinePence === 0 ? "Free" : formatPence(headlinePence)))}>
                        {headlinePence === 0 ? "Free" : formatPence(headlinePence)}
                        {headlinePence !== 0 && (
                          <span className="ml-1 text-base font-normal text-charcoal-light">{annual ? "/year" : "/month"}</span>
                        )}
                      </p>
                      <p className="mt-1 text-xs text-charcoal-light">{rateLine(plan.id)}</p>
                      {annual && headlinePence !== 0 && (
                        <>
                          <p className="mt-1 text-xs text-charcoal-light">
                            {formatPence(Math.round(b.yearlyPence / 12))} a month, billed annually
                          </p>
                          {b.dealSavingPence > 0 && (
                            <p className="mt-1 text-xs text-charcoal-light">
                              <span className="line-through opacity-70">{formatPence(b.yearBeforeDealPence)}/year</span> at monthly billing ·{" "}
                              <span className="font-semibold text-brand-red">save {formatPence(b.dealSavingPence)}</span>
                            </p>
                          )}
                        </>
                      )}
                      {headlinePence === 0 && (
                        <p className="mt-1 text-xs text-charcoal-light">Your whole fleet is inside the free allowance.</p>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="flex-grow px-6">
                {/* Fleet size: one shared value, so typing in any card re-prices all three. */}
                {b && (
                  <div>
                    <div className="flex items-center gap-2">
                      <input
                        id={`fleet-size-${plan.id}`}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        autoComplete="off"
                        spellCheck={false}
                        aria-label={`Your fleet size, number of drivers (${plan.name} plan)`}
                        value={draft}
                        onChange={(e) => onType(e.target.value)}
                        onFocus={(e) => e.target.select()}
                        onBlur={() => setDraft(String(drivers))}
                        className="w-24 min-w-0 rounded-lg border border-border bg-white px-2 py-1 text-center text-base font-bold tabular-nums text-charcoal transition-colors focus:border-brand-red focus:outline-none focus:ring-1 focus:ring-brand-red"
                      />
                      <span className="shrink-0 text-xs font-bold text-charcoal-mid">drivers</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={SLIDER.steps}
                      step={5}
                      value={sliderFromDrivers(drivers)}
                      onChange={(e) => onType(String(driversFromSlider(Number(e.target.value))))}
                      aria-label={`Drag to set your fleet size for ${plan.name}`}
                      aria-valuetext={`${n(drivers)} drivers`}
                      className="mt-3 w-full accent-brand-red"
                    />
                    <div aria-hidden className="relative mx-1 mt-0.5 h-4 text-[10px] font-medium text-charcoal-light">
                      {SLIDER.ticks.map((t, i) => (
                        <span
                          key={t}
                          className="absolute -translate-x-1/2 whitespace-nowrap"
                          style={{ left: `${(sliderFromDrivers(t) / SLIDER.steps) * 100}%` }}
                        >
                          {n(t)}
                          {i === SLIDER.ticks.length - 1 ? "+" : ""}
                        </span>
                      ))}
                    </div>
                    {b.minimumApplied && (
                      <p className="mt-2 text-xs text-charcoal-light">Billed at the {n(b.minBilledDrivers)} driver minimum.</p>
                    )}
                  </div>
                )}

                <p className="mt-6 text-xs font-bold uppercase tracking-wide text-brand-red">{totalIncluded} features included</p>
                <h4 className="mb-2 mt-1 text-sm font-semibold text-charcoal/80">
                  {previous ? `Everything in ${previous.name}, plus:` : "Key features:"}
                </h4>
                <ul className="list-none space-y-0">
                  {shown.map((f) => (
                    <li key={f.name} className="flex items-start gap-3 py-1.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" aria-hidden />
                      <span className="text-sm text-charcoal">{f.name}</span>
                    </li>
                  ))}
                  {hidden > 0 && <li className="mt-1 text-sm text-charcoal-light">+ {hidden} more features</li>}
                </ul>
              </div>

              <div className="p-6">
                <Button
                  href={REQUEST_ACCESS_PATH}
                  size="lg"
                  variant={plan.popular ? "primary" : "secondary"}
                  className="w-full"
                >
                  {hasPublishedPrices ? TRIAL_CTA : "Contact Us for Pricing"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed comparison */}
      <section aria-label="Feature comparison" className="mt-6">
        <h3 className="mb-6 text-center text-2xl font-black tracking-tight text-charcoal">Detailed Feature Comparison</h3>
        <div className="overflow-x-auto rounded-2xl border border-border bg-white shadow-sm">
          <table className="min-w-[560px] w-full divide-y divide-border">
            <thead>
              <tr className="bg-bg-alt">
                <th scope="col" className="px-6 py-4 text-left text-sm font-semibold text-charcoal/80">
                  Feature
                </th>
                {PLANS.map((plan) => (
                  <th
                    key={plan.id}
                    scope="col"
                    className={cn(
                      "px-6 py-4 text-center text-sm font-semibold text-charcoal/80",
                      plan.popular && "bg-brand-red/10 text-brand-red",
                    )}
                  >
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              {FEATURES.map((feature, i) => (
                <tr key={feature.name} className={cn("transition-colors hover:bg-brand-red/[0.03]", i % 2 === 0 ? "bg-white" : "bg-bg-alt/60")}>
                  <td className="px-6 py-3 text-left text-sm font-medium text-charcoal">{feature.name}</td>
                  {PLANS.map((plan) => {
                    const included = TIER_RANK[plan.id] >= TIER_RANK[feature.minTier];
                    const Icon = included ? Check : X;
                    return (
                      <td key={plan.id} className={cn("px-6 py-3 text-center", plan.popular && "bg-brand-red/5")}>
                        <Icon
                          className={cn("mx-auto h-5 w-5", included ? "text-brand-red" : "text-charcoal-light/50")}
                          aria-label={included ? "Included" : "Not included"}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

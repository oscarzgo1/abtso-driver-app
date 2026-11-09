// Single source of truth for what the pricing page charges. Prices are in
// pounds, per driver per month, exactly as shown to customers. A plan with a
// `null` rate has no published price and the pricing page shows "Custom
// quote" for it instead, so nothing here is ever a guess: fill a number in
// only when it's a price Tachyo will honour.
//
// Changing a number here changes the page; nothing else needs touching.

export type Tier = "starter" | "growth" | "enterprise";

export type AnnualDeal =
  | { kind: "none" }
  /** e.g. 10 = the whole year's price is 10% lower than 12 monthly payments. */
  | { kind: "percentOff"; percent: number }
  /** e.g. 2 = pay for 10 months, get 12. */
  | { kind: "monthsFree"; months: number };

export interface PlanPricing {
  /** £ per driver per month. `null` = not published, shows "Custom quote". */
  perDriverMonthly: number | null;
  /** Drivers covered free before the per-driver rate starts. */
  freeDrivers: number;
  /** Fewest drivers ever billed, so a small fleet on this plan still pays this much (0 = no minimum). */
  minBilledDrivers: number;
  annual: AnnualDeal;
}

export const PRICING: Record<Tier, PlanPricing> = {
  starter: { perDriverMonthly: 2, freeDrivers: 5, minBilledDrivers: 0, annual: { kind: "none" } },
  growth: { perDriverMonthly: 6, freeDrivers: 0, minBilledDrivers: 0, annual: { kind: "percentOff", percent: 10 } },
  enterprise: { perDriverMonthly: 10, freeDrivers: 0, minBilledDrivers: 50, annual: { kind: "percentOff", percent: 10 } },
};

/** Free trial offered on every plan, in days. The Terms of Service (clause 7.4),
 * the Refund Policy (clause 1.1) and legal/terms-of-service.md (clause 5.1) quote
 * the same number as plain text, so change those too if this changes. */
export const TRIAL_DAYS = 120;

/** The label on every button that sends someone to the sign-up form. */
export const TRIAL_CTA = `Start ${TRIAL_DAYS} Day Free Trial`;

/** Fleet-size entry on the pricing cards. Any whole number can be typed, up to `maxDigits` digits;
 * the slider is the quick way to get near it. */
export const DRIVERS = { min: 1, initial: 10, maxDigits: 7 } as const;

/** The slider has 1,000 positions. The first fifth is one driver per step (1 to 20, where every single driver
 * matters), and the rest is logarithmic up to `max`, so a fleet of 3,500 is as easy to reach as one of 12.
 * Typing is how you reach an exact number; typing beyond `max` is fine, the slider just stays at its end. */
export const SLIDER = {
  steps: 1000,
  linearUntil: 20,
  linearSteps: 200,
  max: 5000,
  /** Where the labels under the slider sit. */
  ticks: [1, 20, 100, 1000, 5000],
} as const;

/** Slider position to a fleet size. Large sizes are rounded to a tidy figure (nearest 5, 10 or 50) so dragging
 * doesn't land on 1,847. */
export function driversFromSlider(position: number): number {
  const p = Math.min(SLIDER.steps, Math.max(0, position));
  if (p <= SLIDER.linearSteps) {
    return Math.round(DRIVERS.min + (p / SLIDER.linearSteps) * (SLIDER.linearUntil - DRIVERS.min));
  }
  const raw = SLIDER.linearUntil * Math.pow(SLIDER.max / SLIDER.linearUntil, (p - SLIDER.linearSteps) / (SLIDER.steps - SLIDER.linearSteps));
  const tidy = raw < 100 ? Math.round(raw) : raw < 500 ? Math.round(raw / 5) * 5 : raw < 1000 ? Math.round(raw / 10) * 10 : Math.round(raw / 50) * 50;
  return Math.min(SLIDER.max, Math.max(SLIDER.linearUntil, tidy));
}

/** Fleet size to a slider position (the inverse of the above; sizes beyond the end sit at the end). */
export function sliderFromDrivers(drivers: number): number {
  const d = Math.min(SLIDER.max, Math.max(DRIVERS.min, drivers));
  if (d <= SLIDER.linearUntil) {
    return Math.round(((d - DRIVERS.min) / (SLIDER.linearUntil - DRIVERS.min)) * SLIDER.linearSteps);
  }
  return Math.round(
    SLIDER.linearSteps +
      (SLIDER.steps - SLIDER.linearSteps) * (Math.log(d / SLIDER.linearUntil) / Math.log(SLIDER.max / SLIDER.linearUntil)),
  );
}

/** Master switch for showing prices on the site. While it is `false` the pricing page keeps every plan and
 * feature but shows "Contact us" instead of any price, fleet-size entry or billing toggle, so prospects get in
 * touch for a quote. The numbers in PRICING above are kept, so setting this to `true` brings the priced page back. */
export const SHOW_PRICES = false;

export const hasPublishedPrices = SHOW_PRICES && Object.values(PRICING).some((p) => p.perDriverMonthly !== null);

/** Every step of one plan's price at one fleet size. All money is in whole pence (integers), so
 * totals are exact: no floating point drift, however large the fleet. */
export interface Breakdown {
  drivers: number;
  /** Drivers covered by the plan's free allowance. */
  freeCovered: number;
  /** Drivers actually charged for, after the free allowance and any plan minimum. */
  billedDrivers: number;
  /** True when the plan's minimum raised the billed count above what the fleet size alone would give. */
  minimumApplied: boolean;
  minBilledDrivers: number;
  ratePence: number;
  /** billedDrivers x rate: one month's price. */
  monthlyPence: number;
  /** monthly x 12: a year at monthly billing. */
  yearBeforeDealPence: number;
  dealLabel: string | null;
  dealSavingPence: number;
  /** The year's price billed annually, with the annual deal applied. */
  yearlyPence: number;
}

export function breakdown(tier: Tier, driversInput: number): Breakdown | null {
  const { perDriverMonthly, freeDrivers, minBilledDrivers, annual } = PRICING[tier];
  if (perDriverMonthly === null) return null;

  const drivers = Math.max(0, Math.floor(driversInput));
  const freeCovered = Math.min(drivers, freeDrivers);
  const overFree = drivers - freeCovered;
  const billedDrivers = Math.max(minBilledDrivers, overFree);
  const ratePence = Math.round(perDriverMonthly * 100);

  const monthlyPence = billedDrivers * ratePence;
  const yearBeforeDealPence = monthlyPence * 12;
  const dealSavingPence =
    annual.kind === "percentOff"
      ? Math.round((yearBeforeDealPence * annual.percent) / 100)
      : annual.kind === "monthsFree"
        ? monthlyPence * annual.months
        : 0;

  return {
    drivers,
    freeCovered,
    billedDrivers,
    minimumApplied: minBilledDrivers > 0 && minBilledDrivers > overFree,
    minBilledDrivers,
    ratePence,
    monthlyPence,
    yearBeforeDealPence,
    dealLabel: annualDealLabel(tier),
    dealSavingPence,
    yearlyPence: yearBeforeDealPence - dealSavingPence,
  };
}

/** Short label for the annual deal, or `null` when there isn't one. */
export function annualDealLabel(tier: Tier): string | null {
  const { annual } = PRICING[tier];
  if (annual.kind === "percentOff") return `${annual.percent}% off`;
  if (annual.kind === "monthsFree") return `${annual.months} month${annual.months === 1 ? "" : "s"} free`;
  return null;
}

/** "First 5 drivers free, then £2.00 per driver" / "£6.00 per driver" / "£10.00 per driver, minimum 50 drivers". */
export function rateLine(tier: Tier): string | null {
  const { perDriverMonthly, freeDrivers, minBilledDrivers } = PRICING[tier];
  if (perDriverMonthly === null) return null;
  const rate = `${formatPence(Math.round(perDriverMonthly * 100), true)} per driver`;
  if (freeDrivers > 0) return `First ${freeDrivers} drivers free, then ${rate}`;
  return minBilledDrivers > 0 ? `${rate}, minimum ${minBilledDrivers} drivers` : rate;
}

/** The biggest annual saving on offer across the plans, as a whole percentage (0 when there's none). */
export function maxAnnualSavingPercent(): number {
  return Math.round(
    Math.max(
      0,
      ...Object.values(PRICING).map(({ annual }) =>
        annual.kind === "percentOff" ? annual.percent : annual.kind === "monthsFree" ? (annual.months / 12) * 100 : 0,
      ),
    ),
  );
}

/** Pounds from whole pence. Whole-pound amounts drop the ".00" unless `alwaysPence` is set. */
export function formatPence(pence: number, alwaysPence = false): string {
  const showPence = alwaysPence || pence % 100 !== 0;
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: showPence ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(pence / 100);
}

// Single source of truth for the facts every legal page repeats. Anything
// that can only come from the business owner is `null` until supplied —
// the pages render a visible [INSERT …] marker for a null field (see
// components/LegalBlocks.tsx) rather than a guess, because publishing a
// wrong company number or registered office is worse than publishing a gap.
//
// To go live: fill the nulls below, then search the legal pages for any
// remaining "INSERT" markers.

export const LEGAL_UPDATED = "20 October 2026";

export const CONTACT = {
  general: "hello@tachyo.co.uk",
  privacy: "privacy@tachyo.co.uk",
  legal: "legal@tachyo.co.uk",
  support: "support@tachyo.co.uk",
} as const;

/** Statutory identity of the contracting company. Verify every value
 * against the Companies House register before filling it in. */
export const COMPANY: {
  legalName: string | null;
  companyNumber: string | null;
  registeredOffice: string | null;
  /** ICO data protection fee registration number (format Z1234567). */
  icoRegistrationNumber: string | null;
  /** Only if the company is VAT-registered; leave null otherwise. */
  vatNumber: string | null;
} = {
  legalName: null,
  companyNumber: null,
  registeredOffice: null,
  icoRegistrationNumber: null,
  vatNumber: null,
};

/** How long uploaded photographs and files are kept after the account,
 * driver or company they belong to has been deleted. Set to cover the
 * longest vehicle-safety / working-time record period below (2 years). */
export const FILE_RETENTION_MONTHS = 24;

/** Record-keeping periods the law puts on operators (not on Tachyo). Kept
 * here so every document quotes the same figures and sources. Re-check
 * against GOV.UK before relying on them — they are guidance, not advice. */
export const STATUTORY_RECORDS: { record: string; period: string; source: string }[] = [
  {
    record: "Vehicle safety inspections, driver defect (walkaround) reports and the repair records that follow them",
    period: "at least 15 months",
    source: "DVSA Guide to maintaining roadworthiness",
  },
  {
    record: "Working-time records (hours and shifts worked)",
    period: "2 years",
    source: "Road Transport (Working Time) Regulations 2005",
  },
  {
    record: "Pay, payroll, expense and tax records",
    period: "generally 6 years",
    source: "HMRC record-keeping requirements and the Limitation Act 1980",
  },
];

export interface SubProcessor {
  name: string;
  role: string;
  location: string;
  data: string;
}

/** Providers that process Customer or website-visitor personal data on
 * Tachyo's behalf. Kept in one list so the Privacy Policy and the DPA
 * can never disagree about who they are. */
export const SUB_PROCESSORS: SubProcessor[] = [
  {
    name: "Supabase, Inc. (infrastructure: Amazon Web Services)",
    role: "Database, user authentication, private file storage and server functions for the Tachyo platform.",
    location:
      "Data stored in the AWS London region (eu-west-2), United Kingdom. Supabase server functions run on a global edge network, so data in transit (for example a sign-in request) may be handled outside the UK before it reaches the London database.",
    data: "All Customer Data held in the platform, including driver records, shift and location records, photographs, signatures, pay-rate and payroll records, and administrator account data.",
  },
  {
    name: "Vercel Inc.",
    role: "Hosting and delivery of the Tachyo admin dashboard and this website, and running the website's contact-form handler.",
    location: "Global edge network; server functions may run in the United States.",
    data: "Technical request data (IP address, browser type, pages requested) and the contact-form details a prospective customer submits. Vercel does not hold the platform database.",
  },
  {
    name: "Resend, Inc.",
    role: "Sending service emails: account set-up and sign-in links, access-request notifications and scheduled analytics report emails.",
    location: "Sending region: EU (Ireland). Resend, Inc. is a United States company.",
    data: "Recipient email address, sender and the content of the email being sent (for example, a sign-in link or a weekly profit summary).",
  },
];

/** Third-party resources a user's browser or phone contacts directly while
 * using the product. They receive technical data (at least the IP
 * address) but not the platform database. */
export const THIRD_PARTY_RESOURCES: { name: string; purpose: string; data: string }[] = [
  {
    name: "OpenFreeMap / OpenStreetMap contributors",
    purpose: "Map tiles and map styles for the live map and journey history in the dashboard, and the map in the driver app.",
    data: "IP address and the map area being viewed. Driver identities are not sent.",
  },
  {
    name: "OpenStreetMap Foundation (Nominatim and embedded map)",
    purpose: "Address look-up when an administrator uses a location to fill in an address, and the map preview shown when an administrator compares a fuel receipt's recorded location.",
    data: "IP address and the coordinates being looked up or displayed.",
  },
  {
    name: "Google Fonts (Google LLC)",
    purpose: "Delivers the typefaces used by the admin dashboard.",
    data: "IP address and browser details of the person loading the dashboard.",
  },
];

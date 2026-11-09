import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/LegalContent";
import { CompanyIdentity, CompanyValue, MailLink } from "@/components/LegalBlocks";
import { COMPANY, LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Legal",
  description:
    "Tachyo's legal documents: customer terms, privacy, driver privacy, data processing, telematics, acceptable use, cookies, refunds and account deletion.",
};

const DOCS: { slug: string; title: string; summary: string }[] = [
  { slug: "terms", title: "Customer Terms of Service", summary: "The agreement between Tachyo and the businesses that use the platform." },
  { slug: "website-terms", title: "Website Terms of Use", summary: "The rules for using this website and the limits of its content." },
  { slug: "privacy", title: "Privacy Policy", summary: "How we handle personal data, including website visitors and customer administrators." },
  { slug: "driver-privacy", title: "Driver Privacy Notice", summary: "A plain-English notice for drivers who use the Tachyo Driver app." },
  { slug: "driver-terms", title: "Driver App Terms of Use", summary: "The terms for drivers who use the Tachyo Driver app." },
  { slug: "dpa", title: "Data Processing Addendum", summary: "The Article 28 UK GDPR terms for data we process for customers." },
  { slug: "telematics", title: "Telematics & GPS Policy", summary: "Exactly when and how the app collects location, and its limits." },
  { slug: "acceptable-use", title: "Acceptable Use Policy", summary: "What you may and may not do with the platform and the app." },
  { slug: "cookies", title: "Cookie Policy", summary: "Cookies and similar technologies on the website, dashboard and app." },
  { slug: "refund-policy", title: "Refunds & Cancellation", summary: "Cancelling, refunds and what happens to your data afterwards." },
  { slug: "delete-account", title: "Delete Your Account", summary: "How drivers ask for their account and data to be deleted." },
];

export default function LegalIndexPage() {
  return (
    <LegalPage
      title="Legal"
      updated={LEGAL_UPDATED}
      intro="These documents explain how Tachyo works with its customers, how we handle personal data, and the rules for using the platform and this website."
    >
      <LegalSection heading="Our documents">
        <ul className="flex flex-col gap-3">
          {DOCS.map((doc) => (
            <li key={doc.slug}>
              <Link href={`/legal/${doc.slug}`} className="font-bold text-brand-red underline">
                {doc.title}
              </Link>
              <span className="block text-charcoal-mid">{doc.summary}</span>
            </li>
          ))}
        </ul>
      </LegalSection>

      <LegalSection heading="Company information">
        <p>
          Tachyo is a trading name of <CompanyIdentity />.
        </p>
        <p>
          ICO registration number:{" "}
          <CompanyValue value={COMPANY.icoRegistrationNumber} label="ICO registration number" />.
        </p>
        <p>
          General enquiries: <MailLink to="general" />. Legal notices: <MailLink to="legal" />.
          Privacy: <MailLink to="privacy" />. Support: <MailLink to="support" />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

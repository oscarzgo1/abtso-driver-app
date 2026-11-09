import type { ReactNode } from "react";
import Link from "next/link";
import { Insert } from "./LegalContent";
import {
  COMPANY,
  CONTACT,
  STATUTORY_RECORDS,
  SUB_PROCESSORS,
  THIRD_PARTY_RESOURCES,
} from "@/lib/legal";

/** In-text link to another legal document, so cross-references stay
 * consistent and can't point at a slug that doesn't exist. */
export function LegalLink({
  to,
  children,
}: {
  to:
    | "terms"
    | "website-terms"
    | "privacy"
    | "driver-privacy"
    | "driver-terms"
    | "dpa"
    | "telematics"
    | "acceptable-use"
    | "cookies"
    | "refund-policy"
    | "delete-account";
  children: ReactNode;
}) {
  return (
    <Link href={`/legal/${to}`} className="text-brand-red underline">
      {children}
    </Link>
  );
}

export function MailLink({ to }: { to: keyof typeof CONTACT }) {
  return (
    <a href={`mailto:${CONTACT[to]}`} className="text-brand-red underline">
      {CONTACT[to]}
    </a>
  );
}

/** The bulleted list every legal clause uses, so the markup lives in one
 * place instead of being repeated on every list. */
export function LegalList({ children, nested = false }: { children: ReactNode; nested?: boolean }) {
  return (
    <ul className={`list-disc space-y-1.5 pl-5${nested ? " mt-1.5" : ""}`}>{children}</ul>
  );
}

/** A company fact that is either filled in (lib/legal.ts) or shown as a
 * visible [INSERT …] marker — never silently blank. */
export function CompanyValue({
  value,
  label,
}: {
  value: string | null;
  label: string;
}) {
  return value ? <>{value}</> : <Insert>INSERT {label}</Insert>;
}

/** "Tachyo" as a legal person: name, number, registered office. */
export function CompanyIdentity() {
  return (
    <>
      <CompanyValue value={COMPANY.legalName} label="registered company name" />, a company
      registered in England and Wales with company number{" "}
      <CompanyValue value={COMPANY.companyNumber} label="company number" />, whose registered
      office is at <CompanyValue value={COMPANY.registeredOffice} label="registered office address" />
    </>
  );
}

/** The record-keeping periods operators must meet, with their source. */
export function StatutoryRecordsList() {
  return (
    <LegalList>
      {STATUTORY_RECORDS.map((r) => (
        <li key={r.record}>
          {r.record}: <strong>{r.period}</strong> ({r.source}).
        </li>
      ))}
    </LegalList>
  );
}

export function SubProcessorList() {
  return (
    <LegalList>
      {SUB_PROCESSORS.map((sp) => (
        <li key={sp.name}>
          <strong>{sp.name}</strong> — {sp.role} <em>Location:</em> {sp.location} <em>Data involved:</em>{" "}
          {sp.data}
        </li>
      ))}
    </LegalList>
  );
}

export function ThirdPartyResourceList() {
  return (
    <LegalList>
      {THIRD_PARTY_RESOURCES.map((r) => (
        <li key={r.name}>
          <strong>{r.name}</strong> — {r.purpose} <em>Data involved:</em> {r.data}
        </li>
      ))}
    </LegalList>
  );
}

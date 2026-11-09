import type { Metadata } from "next";
import { LegalPortalShell, LegalClause, type LegalPortalSection } from "@/components/LegalPortal";
import { LegalLink, LegalList, MailLink } from "@/components/LegalBlocks";
import { FILE_RETENTION_MONTHS, LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Delete Your Account",
  description:
    "How to ask Tachyo Driver to delete your account and personal data, what is deleted, what is not, and how long it takes.",
};

const sections: LegalPortalSection[] = [
  { id: "how-to-request", label: "1. How to request deletion" },
  { id: "what-happens", label: "2. What happens next" },
  { id: "deleted", label: "3. What is deleted" },
  { id: "not-deleted", label: "4. What is not deleted" },
  { id: "office-users", label: "5. Office and administrator accounts" },
  { id: "contact", label: "6. Help and contact" },
];

export default function DeleteAccountPage() {
  return (
    <LegalPortalShell
      activeSlug="delete-account"
      title="Delete Your Account"
      updated={LEGAL_UPDATED}
      sections={sections}
      intro={
        <p>
          This page explains how drivers using the <strong>Tachyo Driver</strong> app can ask for their
          account and personal data to be deleted. Tachyo Driver accounts are created by your
          employer, who is the data controller for your driver records, so your employer&rsquo;s
          administrator decides each request. See also our{" "}
          <LegalLink to="privacy">Privacy Policy</LegalLink> and{" "}
          <LegalLink to="driver-privacy">Driver Privacy Notice</LegalLink>.
        </p>
      }
    >
      <LegalClause id="how-to-request" heading="1. How to request deletion">
        <p><strong>1.1 In the app, signed in:</strong></p>
        <LegalList>
          <li>(a) Open Tachyo Driver and go to Settings;</li>
          <li>(b) Tap &ldquo;Request Account Deletion&rdquo;, optionally add a reason, and tap &ldquo;Send request&rdquo;.</li>
        </LegalList>
        <p><strong>1.2 In the app, signed out (for example, you forgot your PIN):</strong></p>
        <LegalList>
          <li>(a) On the sign-in screen, enter your company code and your username or driver ID;</li>
          <li>(b) Tap &ldquo;Request Account Deletion&rdquo; and then &ldquo;Send request&rdquo;. For your security, the app gives the same answer whether or not the details matched an account.</li>
        </LegalList>
        <p>
          <strong>1.3 By email:</strong> if you can no longer use the app, email <MailLink to="general" />{" "}
          from your work address with your name, your company name and your driver ID. We will pass
          the request to your employer&rsquo;s administrator.
        </p>
      </LegalClause>

      <LegalClause id="what-happens" heading="2. What happens next">
        <LegalList>
          <li>(a) Your request goes to your employer&rsquo;s administrator, who sees it in the Tachyo admin panel;</li>
          <li>(b) Nothing is deleted until the administrator confirms the request;</li>
          <li>(c) Your employer may complete the request, or decline it where it has a legal duty to keep your records, or has a legal claim to deal with. Completing a request deletes everything listed in Clause 3. If your employer declines, it should tell you why;</li>
          <li>(d) We aim to see requests dealt with within one calendar month, in line with Article 12(3) UK GDPR, which your employer, as controller, must meet;</li>
          <li>(e) Once your request is completed, your account stops working.</li>
        </LegalList>
      </LegalClause>

      <LegalClause id="deleted" heading="3. What is deleted">
        <p>When a request is completed, we delete your driver profile and sign-in and the records linked to it, including:</p>
        <LegalList>
          <li>(a) your name, driver ID, phone number, PIN and other profile details;</li>
          <li>(b) your shifts, and the location history, alerts, loads, revenue entries, delivery proofs and signatures attached to them;</li>
          <li>(c) your walkaround checks and incident reports;</li>
          <li>(d) your fuel, AdBlue and parking claims;</li>
          <li>(e) your holiday and rota records, pay rates and activation codes.</li>
        </LegalList>
        <p>
          The deletion request itself is cleared of your name and details; we keep only a note that
          a deletion happened. Photographs and files are treated differently; see Clause 4(b).
        </p>
        <p>
          <strong>Employers:</strong> completing a request removes these records from your account. If
          you must keep any of them (see Clause 4(a)), export them first or decline the request and
          tell the driver why.
        </p>
      </LegalClause>

      <LegalClause id="not-deleted" heading="4. What is not deleted">
        <LegalList>
          <li>(a) <strong>Records that your employer must keep.</strong> If your employer declines your request for a legal reason, your records stay in its account under its own retention rules. The law requires operators to keep vehicle safety-inspection and defect records for at least 15 months (DVSA Guide to maintaining roadworthiness), working-time records for two years (Road Transport (Working Time) Regulations 2005) and pay and tax records generally for six years. Tachyo only deletes on the employer&rsquo;s confirmation. Ask your employer which records it keeps and for how long.</li>
          <li>(b) <strong>Photographs and files you uploaded</strong> (defect and walkaround photographs, delivery proofs and receipts). These are not removed straight away: they can form part of the safety, working-time and delivery records an operator must keep by law, so they are held in restricted private storage for {FILE_RETENTION_MONTHS} months from the day they were uploaded and are then deleted. After your account is deleted they are no longer linked to your profile or to records in the app. You can ask us for a copy, or raise a concern, at <MailLink to="privacy" />.</li>
          <li>(c) <strong>Documents already produced.</strong> Files your employer already generated or sent, such as payroll files, exported reports, shared report links and emailed summaries, are separate copies and are not changed when your account is deleted. Your employer is responsible for those copies.</li>
          <li>(d) <strong>Information about other people</strong> that does not identify you.</li>
          <li>(e) <strong>Copies in provider backups</strong>, which are overwritten in the ordinary course of our hosting provider&rsquo;s backup cycle.</li>
        </LegalList>
      </LegalClause>

      <LegalClause id="office-users" heading="5. Office and administrator accounts">
        <p>
          If you are an office user or administrator of a Tachyo customer and want your own account
          deleted, ask your company&rsquo;s administrator to remove it, or email{" "}
          <MailLink to="privacy" />. Account and security records about administrators are handled as
          described in our <LegalLink to="privacy">Privacy Policy</LegalLink>.
        </p>
      </LegalClause>

      <LegalClause id="contact" heading="6. Help and contact">
        <p>
          Questions about a deletion request: <MailLink to="general" />. You also have the right to
          complain to the Information Commissioner&rsquo;s Office (ico.org.uk).
        </p>
      </LegalClause>
    </LegalPortalShell>
  );
}

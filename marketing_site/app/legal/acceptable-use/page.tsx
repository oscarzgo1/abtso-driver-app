import type { Metadata } from "next";
import { LegalPortalShell, LegalClause, type LegalPortalSection } from "@/components/LegalPortal";
import { LegalLink, LegalList, MailLink } from "@/components/LegalBlocks";
import { LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Acceptable Use Policy",
  description:
    "The rules for using the Tachyo platform and Driver app: lawful use, honest records, road safety, security testing and what happens if the rules are broken.",
};

const sections: LegalPortalSection[] = [
  { id: "scope", label: "1. Who this applies to" },
  { id: "lawful", label: "2. Lawful and honest use" },
  { id: "safety", label: "3. Road safety" },
  { id: "monitoring", label: "4. Monitoring people" },
  { id: "security", label: "5. Security & fair use" },
  { id: "enforcement", label: "6. Enforcement" },
  { id: "report", label: "7. Reporting a problem" },
];

export default function AcceptableUsePage() {
  return (
    <LegalPortalShell
      activeSlug="acceptable-use"
      title="Acceptable Use Policy"
      updated={LEGAL_UPDATED}
      sections={sections}
      intro={
        <p>
          This policy sets out what you may and may not do with the Tachyo platform and Driver app. It
          forms part of the <LegalLink to="terms">Customer Terms</LegalLink>.
        </p>
      }
    >
      <LegalClause id="scope" heading="1. Who this applies to">
        <p>
          It applies to every customer, administrator, office user and driver who uses Tachyo. The
          customer is responsible for making sure its users follow it.
        </p>
      </LegalClause>

      <LegalClause id="lawful" heading="2. Lawful and honest use">
        <p>You must not use Tachyo to:</p>
        <LegalList>
          <li>break any law or regulation, or help anyone else to;</li>
          <li>enter false, misleading or fabricated records, including invented shifts, inspections, receipts, delivery proofs or signatures;</li>
          <li>use mock-location or GPS-spoofing tools, alter the app, or otherwise manipulate location or time records;</li>
          <li>upload material that infringes someone else&rsquo;s intellectual property, privacy or other rights, or that you have no right to use;</li>
          <li>upload malware or anything designed to harm systems or data;</li>
          <li>enter special category data (such as health information) or criminal-offence data in notes, reasons or other free text;</li>
          <li>harass, threaten or defame anyone in notes or other free text; or</li>
          <li>get a signature from a delivery recipient other than for the purpose of proving the delivery.</li>
        </LegalList>
      </LegalClause>

      <LegalClause id="safety" heading="3. Road safety">
        <p>
          <strong>3.1 Do not use the app while driving.</strong> Drivers must not hold or operate a
          phone while driving. Clock in or out, complete checks, photograph receipts and handle loads
          only when the vehicle is safely stopped and it is legal to do so. Nothing in the app asks you
          to take a risk.
        </p>
        <p>
          <strong>3.2 Employers.</strong> Employers must not set expectations, targets or
          pay settings that encourage drivers to use their phone while driving or to ignore rest
          breaks, speed limits or other safety rules.
        </p>
      </LegalClause>

      <LegalClause id="monitoring" heading="4. Monitoring people">
        <p>You must not use Tachyo to:</p>
        <LegalList>
          <li>track anyone who has not been told they are tracked, or outside their working time;</li>
          <li>monitor anyone in a way that breaches data protection, employment or human-rights law; or</li>
          <li>make a pay deduction or take disciplinary action based only on an automatic flag, alert or calculation without a person checking the record and giving the individual a chance to respond.</li>
        </LegalList>
        <p>See Clause 8 of the Customer Terms for an employer&rsquo;s duties.</p>
      </LegalClause>

      <LegalClause id="security" heading="5. Security & fair use">
        <p>You must not, and must not try to:</p>
        <LegalList>
          <li>access another person&rsquo;s account, another customer&rsquo;s data or any part of our systems you are not authorised to use;</li>
          <li>scan, probe or test the security of the platform, or run penetration tests, without our prior written permission;</li>
          <li>interfere with, overload or disrupt the platform, or use automated tools to collect data from it (scraping), other than through features we provide;</li>
          <li>reverse-engineer or copy the software;</li>
          <li>share a PIN or password, or let another person use your account;</li>
          <li>resell the service, run a bureau for other hauliers, or provide access to anyone outside your own business, without our written consent; or</li>
          <li>get around plan limits or the way drivers are counted.</li>
        </LegalList>
      </LegalClause>

      <LegalClause id="enforcement" heading="6. Enforcement">
        <p>
          If we reasonably believe this policy has been broken, we may remove content, suspend or
          end access, and report unlawful activity to the authorities, in line with Clause 6.6 of the
          Customer Terms. Where we can, and where it is safe and lawful, we will tell the customer
          what happened and give it the chance to put it right first. An employer decides what, if
          anything, happens to a driver who breaches this policy.
        </p>
      </LegalClause>

      <LegalClause id="report" heading="7. Reporting a problem">
        <p>
          To report misuse, or a security weakness you have found, email <MailLink to="support" /> with
          &ldquo;Security&rdquo; in the subject. Please give us reasonable time to fix a weakness
          before you tell anyone else, and do not access or change other people&rsquo;s data while
          investigating. We will not take action against someone who reports a weakness in good faith
          and follows these rules.
        </p>
      </LegalClause>
    </LegalPortalShell>
  );
}

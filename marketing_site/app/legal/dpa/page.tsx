import type { Metadata } from "next";
import {
  LegalPortalShell,
  LegalClause,
  UnreviewedDraftNotice,
  type LegalPortalSection,
} from "@/components/LegalPortal";
import {
  CompanyIdentity,
  LegalLink,
  LegalList,
  MailLink,
  SubProcessorList,
  ThirdPartyResourceList,
} from "@/components/LegalBlocks";
import { FILE_RETENTION_MONTHS, LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Data Processing Addendum",
  description:
    "Tachyo's Data Processing Addendum under Article 28 UK GDPR: roles, instructions, security, sub-processors, transfers, breach notification, audit and deletion.",
};

const sections: LegalPortalSection[] = [
  { id: "scope", label: "1. Scope & roles" },
  { id: "instructions", label: "2. Instructions & our duties" },
  { id: "security", label: "3. Security" },
  { id: "sub-processors", label: "4. Sub-processors" },
  { id: "transfers", label: "5. International transfers" },
  { id: "assistance", label: "6. Assistance" },
  { id: "breach", label: "7. Breach notification" },
  { id: "controller", label: "8. Controller responsibilities" },
  { id: "audit", label: "9. Audit & information" },
  { id: "end", label: "10. Return & deletion" },
  { id: "liability", label: "11. Liability" },
  { id: "annex1", label: "Annex 1: Processing details" },
  { id: "annex2", label: "Annex 2: Security measures" },
  { id: "annex3", label: "Annex 3: Sub-processors" },
];

export default function DpaPage() {
  return (
    <LegalPortalShell
      activeSlug="dpa"
      title="Data Processing Addendum"
      updated={LEGAL_UPDATED}
      sections={sections}
      intro={
        <div className="flex flex-col gap-2">
          <p>
            This Data Processing Addendum (&ldquo;DPA&rdquo;) is part of the agreement between
            Tachyo and the Customer under the <LegalLink to="terms">Customer Terms</LegalLink>. It
            meets the requirements of Article 28 of the UK GDPR and applies whenever Tachyo
            processes personal data on the Customer&rsquo;s behalf. It takes effect when the Customer
            first uses the Services, including a free trial.
          </p>
          <p className="text-sm">
            Parties: <CompanyIdentity /> (&ldquo;Tachyo&rdquo;, the processor) and the Customer (the
            controller).
          </p>
        </div>
      }
    >
      <LegalClause id="scope" heading="1. Scope, roles & definitions">
        <p>
          <strong>1.1 Roles.</strong> In respect of personal data contained in Customer Data, the
          Customer is the controller and Tachyo is the processor. For other data (see our{" "}
          <LegalLink to="privacy">Privacy Policy</LegalLink>), Tachyo is a controller and this DPA does
          not apply.
        </p>
        <p>
          <strong>1.2 Terms.</strong> &ldquo;Controller&rdquo;, &ldquo;processor&rdquo;,
          &ldquo;personal data&rdquo;, &ldquo;personal data breach&rdquo;, &ldquo;processing&rdquo;
          and &ldquo;data subject&rdquo; have the meanings in the UK GDPR. &ldquo;Data Protection
          Law&rdquo; means the UK GDPR, the Data Protection Act 2018, PECR and other UK data
          protection law. Other capitalised terms have the meaning in the Customer Terms.
        </p>
        <p>
          <strong>1.3 Details of processing.</strong> The subject matter, duration, nature, purpose,
          types of personal data and categories of data subject are set out in Annex 1.
        </p>
      </LegalClause>

      <LegalClause id="instructions" heading="2. Instructions & Tachyo's duties">
        <p>
          <strong>2.1 Documented instructions.</strong> Tachyo will process personal data only on the
          Customer&rsquo;s documented instructions, which are: this DPA and the Customer Terms; the
          Customer&rsquo;s use and configuration of the Services (including settings its
          administrators choose); and any further written instructions Tachyo accepts. Tachyo may
          also process where UK law requires it to, and will tell the Customer first unless the law
          forbids it.
        </p>
        <p>
          <strong>2.2 Unlawful instructions.</strong> Tachyo will tell the Customer if it believes an
          instruction breaches Data Protection Law, and is not obliged to follow it.
        </p>
        <p>
          <strong>2.3 Confidentiality.</strong> Tachyo will make sure everyone it authorises to
          process personal data is under a duty of confidentiality, and limits access to those who
          need it to provide the Services.
        </p>
        <p>
          <strong>2.4 No other use.</strong> Tachyo will not sell personal data or use it for its own
          marketing. Tachyo may create aggregated and de-identified data as permitted by Clause 7.2
          of the Customer Terms; before de-identification it acts as a controller only so far as
          needed to do that.
        </p>
      </LegalClause>

      <LegalClause id="security" heading="3. Security">
        <p>
          Tachyo will keep in place technical and organisational measures appropriate to the risk, as
          required by Article 32 UK GDPR, including those in Annex 2. Tachyo may update the measures
          provided it does not reduce the overall level of protection.
        </p>
      </LegalClause>

      <LegalClause id="sub-processors" heading="4. Sub-processors">
        <p>
          <strong>4.1 General authorisation.</strong> The Customer gives Tachyo general written
          authorisation to use the sub-processors in Annex 3.
        </p>
        <p>
          <strong>4.2 Changes.</strong> Tachyo will give the Customer at least 30 days&rsquo; notice
          (by email to its administrators or in the Admin Platform) before adding or replacing a
          sub-processor. The Customer may object on reasonable data protection grounds within 14 days
          of the notice. The parties will try to resolve the objection; if they cannot, the Customer
          may end the affected Services and Tachyo will refund prepaid Fees for the period after the
          end date.
        </p>
        <p>
          <strong>4.3 Flow-down and responsibility.</strong> Tachyo will bind each sub-processor by
          written contract to data protection obligations that are materially the same as those in
          this DPA, and remains responsible to the Customer for each sub-processor&rsquo;s
          performance.
        </p>
      </LegalClause>

      <LegalClause id="transfers" heading="5. International transfers">
        <p>
          <strong>5.1 Location.</strong> Tachyo stores Customer Data in the UK (AWS London region).
        </p>
        <p>
          <strong>5.2 Transfers.</strong> Tachyo will transfer personal data outside the UK only
          where permitted by Data Protection Law, for example under UK adequacy regulations, the UK
          International Data Transfer Addendum or an International Data Transfer Agreement, and will
          put those safeguards in place with the relevant sub-processor. Annex 3 identifies where a
          sub-processor may process data outside the UK.
        </p>
      </LegalClause>

      <LegalClause id="assistance" heading="6. Assistance">
        <p>
          <strong>6.1 Data subject requests.</strong> Taking into account the nature of the
          processing, Tachyo will provide reasonable technical and organisational help so the
          Customer can respond to requests from data subjects, including through export and deletion
          tools in the Services and, where the tools do not cover it, by acting on the
          Customer&rsquo;s written instruction. If a data subject contacts Tachyo about Customer Data,
          Tachyo will not respond on the substance, will tell the data subject who the controller
          is and will pass the request to the Customer within three business days.
        </p>
        <p>
          <strong>6.2 Other assistance.</strong> Tachyo will give reasonable help with the
          Customer&rsquo;s obligations on security, breach notification, data protection impact
          assessments and consultation with the ICO, so far as they relate to Tachyo&rsquo;s
          processing and the information Tachyo holds. Tachyo may charge reasonable costs for help
          that goes beyond what is built into the Services.
        </p>
      </LegalClause>

      <LegalClause id="breach" heading="7. Personal data breach notification">
        <p>
          <strong>7.1 Notice.</strong> Tachyo will notify the Customer&rsquo;s administrator without
          undue delay, and where it can within 48 hours, after confirming a personal data breach
          affecting Customer Data.
        </p>
        <p>
          <strong>7.2 Content.</strong> The notice will describe, as far as Tachyo then knows, the
          nature of the breach, the categories and approximate numbers of people and records
          concerned, the likely consequences, the measures taken or proposed, and a contact point.
          Tachyo will provide further information as it becomes available.
        </p>
        <p>
          <strong>7.3 Responsibility.</strong> The Customer decides whether to notify the ICO and
          the people affected, and Tachyo will not do so on the Customer&rsquo;s behalf unless the
          law requires it or the Customer asks.
        </p>
      </LegalClause>

      <LegalClause id="controller" heading="8. Controller responsibilities">
        <UnreviewedDraftNotice>
          How responsibility is shared between a controller and a processor, and how far the
          Customer indemnifies Tachyo, depends on the facts and on Article 82 UK GDPR, under which a
          person can claim directly against either party. Have a UK solicitor review this clause
          alongside Clauses 15 and 16 of the Customer Terms.
        </UnreviewedDraftNotice>
        <p>The Customer confirms and agrees that it:</p>
        <LegalList>
          <li>(a) is responsible for having a lawful basis for the processing it instructs, and for the lawfulness of its instructions and of the settings it chooses;</li>
          <li>(b) will give each Driver and other data subject the privacy information required by Articles 13 and 14 before their data is collected, including that their location is tracked while on shift and any pay-related settings it switches on;</li>
          <li>(c) will complete a data protection impact assessment where the law or ICO guidance requires one, including for location monitoring of workers, and will consult workers or their representatives where required;</li>
          <li>(d) is responsible for the accuracy of Customer Data and for not entering special category data or criminal-offence data;</li>
          <li>(e) is responsible for responding to data subjects, and for deciding how long each kind of record is kept; and</li>
          <li>(f) will comply with the Information Commissioner&rsquo;s guidance on monitoring workers and with employment law.</li>
        </LegalList>
        <p>
          The Customer&rsquo;s indemnity to Tachyo for failures to meet these responsibilities is in
          Clause 16 of the Customer Terms.
        </p>
      </LegalClause>

      <LegalClause id="audit" heading="9. Audit & information">
        <p>
          <strong>9.1 Information.</strong> Tachyo will make available the information reasonably
          necessary to show it is complying with Article 28 UK GDPR, including answers to reasonable
          security questionnaires.
        </p>
        <p>
          <strong>9.2 Audits.</strong> If that information is not enough, the Customer (or an
          independent auditor bound by confidentiality) may audit Tachyo&rsquo;s compliance, no more
          than once in any 12 months unless a regulator requires it or there has been a personal data
          breach, on at least 30 days&rsquo; written notice, during UK business hours, in a way that
          does not disrupt the Services, at the Customer&rsquo;s cost. An audit does not give access to
          source code, to other customers&rsquo; data, or to information that would breach a duty of
          confidentiality owed to others.
        </p>
      </LegalClause>

      <LegalClause id="end" heading="10. Return & deletion">
        <p>
          <strong>10.1 Return.</strong> When the agreement ends, Tachyo will on request provide a copy
          of Customer Data in a structured, commonly used format such as CSV.
        </p>
        <p>
          <strong>10.2 Deletion.</strong> Tachyo will delete the Customer Data as set out in Clause 6.8
          of the Customer Terms: it is held suspended for 30 days after the agreement ends and then
          deleted from live systems and databases, with copies in the hosting provider&rsquo;s backups
          overwritten in the ordinary course of that provider&rsquo;s cycle. On the Customer&rsquo;s
          written request Tachyo will confirm in writing that deletion has been completed.
        </p>
        <p>
          <strong>10.3 Photographs and files.</strong> The Customer instructs Tachyo to keep uploaded
          photographs and files in restricted private storage for {FILE_RETENTION_MONTHS} months from
          their upload date, even after the agreement ends or a Driver record is deleted, because they
          can form part of vehicle safety, working-time and delivery records that the Customer must
          keep by law, and then to delete them (Clause 6.9 of the Customer Terms). During that time
          Tachyo will give the Customer a copy of the files on request, and will delete files sooner
          if the Customer asks in writing.
        </p>
        <p>
          <strong>10.4 Exceptions.</strong> Tachyo may keep personal data that UK law requires it to
          keep, and will protect it and use it only for that purpose.
        </p>
      </LegalClause>

      <LegalClause id="liability" heading="11. Liability">
        <p>
          Each party&rsquo;s liability under this DPA is subject to the limits and exclusions in
          Clause 15 of the Customer Terms, to the extent the law allows. Nothing in this DPA limits a
          data subject&rsquo;s rights against either party, or either party&rsquo;s liability that cannot
          lawfully be limited.
        </p>
      </LegalClause>

      <LegalClause id="annex1" heading="Annex 1: Details of processing">
        <p><strong>A1.1 Subject matter and purpose.</strong> Providing the Tachyo fleet-management platform to the Customer: hosting, storing, retrieving, calculating, displaying, transmitting and deleting Customer Data so that the Customer can run dispatch, shifts, inspections, fuel and parking claims, deliveries, payroll calculations, analytics and related functions, and so that Tachyo can give support and keep the Services secure.</p>
        <p><strong>A1.2 Duration.</strong> The term of the agreement plus the suspension and file-retention periods in Clause 10.</p>
        <p><strong>A1.3 Nature.</strong> Collection, recording, organisation, storage, retrieval, consultation, use, calculation, disclosure by transmission to the Customer&rsquo;s authorised users, restriction, erasure and destruction. Processing is continuous while the account is active.</p>
        <p><strong>A1.4 Categories of data subject.</strong></p>
        <LegalList>
          <li>The Customer&rsquo;s Drivers: employees, workers, agency drivers and self-employed sub-contractors.</li>
          <li>The Customer&rsquo;s administrators and office staff.</li>
          <li>People who receive deliveries and sign for them.</li>
          <li>Any other person named by the Customer in free-text fields.</li>
        </LegalList>
        <p><strong>A1.5 Types of personal data.</strong></p>
        <LegalList>
          <li>Identity and contact: full name, driver ID, phone number, work email, company code, role.</li>
          <li>Authentication: hashed PIN, activation and sign-in events, IP addresses in security logs.</li>
          <li>Location: latitude, longitude, speed, accuracy and timestamp during a shift; last known position when signal is lost; device location at the time a receipt, delivery photo or signature is submitted.</li>
          <li>Working time: shift start and end, depot, vehicle and trailer, idle and GPS-offline events, rota, holiday requests.</li>
          <li>Inspections and incidents: walkaround results, notes, photographs and incident reports.</li>
          <li>Expenses: fuel, AdBlue and parking receipts, dashboard photographs, odometer readings.</li>
          <li>Deliveries: proof-of-delivery photographs and the first name, last name and drawn signature of the signatory.</li>
          <li>Pay: rates, extra payments, pay calculations and payroll records.</li>
        </LegalList>
        <p><strong>A1.6 Special category data.</strong> None is intended. Incident reports and notes are free text and could include details such as an injury. The Customer is responsible for having a lawful basis and any further condition that applies to anything of that kind, and should keep it to what it needs. The Customer must not enter criminal-offence data.</p>
      </LegalClause>

      <LegalClause id="annex2" heading="Annex 2: Technical and organisational security measures">
        <LegalList>
          <li><strong>Hosting.</strong> The database and file storage are hosted in the AWS London region through Supabase. Physical and infrastructure security is provided by the hosting provider.</li>
          <li><strong>Encryption.</strong> Data is encrypted in transit using TLS, and encrypted at rest by the hosting provider.</li>
          <li><strong>Customer separation.</strong> Row-level security in the database limits each administrator and driver to their own company&rsquo;s records, and a driver to their own records. Feature and plan limits are enforced in the database, not just in the interface.</li>
          <li><strong>Driver authentication.</strong> A six-digit PIN stored only as a salted hash; easy PINs (repeated or sequential digits) are rejected; single-use activation codes that expire after 48 hours; progressive lock-outs after repeated wrong attempts; deactivated drivers cannot sign in.</li>
          <li><strong>Administrator authentication.</strong> Email and password sign-in with two-step verification (authenticator app) supported; once an administrator has enrolled, the database refuses access that has not completed the second step.</li>
          <li><strong>File storage.</strong> Photographs and receipts are kept in private storage, readable only by the company that owns them, with limits on file type and size.</li>
          <li><strong>Audit logging.</strong> Driver activations, PIN changes, administrator sign-ins and failed attempts are logged with time and IP address and are visible to the Customer&rsquo;s administrators.</li>
          <li><strong>Data minimisation.</strong> Location is collected only while a driver is clocked in. The product does not use biometrics or record audio or video.</li>
          <li><strong>Anti-spoofing.</strong> The Driver App rejects locations flagged by the phone as mock or simulated.</li>
          <li><strong>Access control.</strong> Access to production systems is limited to those who need it, protected by individual credentials, and server-side keys are kept out of the apps and the website.</li>
          <li><strong>Deletion tools.</strong> Administrators can delete records, and an employee&rsquo;s account and related data can be deleted on a confirmed request.</li>
          <li><strong>Resilience.</strong> We use a managed provider; we do not commit to a particular backup frequency or recovery time unless an Order says so.</li>
        </LegalList>
      </LegalClause>

      <LegalClause id="annex3" heading="Annex 3: Authorised sub-processors">
        <SubProcessorList />
        <p>
          <strong>Other services your browser or phone contacts.</strong> These are not sub-processors
          of Customer Data because they do not receive the platform database, but they do receive
          technical data directly from users&rsquo; browsers or phones:
        </p>
        <ThirdPartyResourceList />
        <p>
          Questions about this DPA: <MailLink to="privacy" />.
        </p>
      </LegalClause>
    </LegalPortalShell>
  );
}

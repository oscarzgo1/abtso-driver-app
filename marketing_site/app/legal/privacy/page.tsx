import type { Metadata } from "next";
import { LegalPortalShell, LegalClause, type LegalPortalSection } from "@/components/LegalPortal";
import {
  CompanyIdentity,
  CompanyValue,
  LegalLink,
  LegalList,
  MailLink,
  StatutoryRecordsList,
  SubProcessorList,
  ThirdPartyResourceList,
} from "@/components/LegalBlocks";
import { COMPANY, FILE_RETENTION_MONTHS, LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Tachyo collects, uses, shares and protects personal data under UK GDPR and the Data Protection Act 2018, including website visitors, customer administrators and driver data.",
};

const sections: LegalPortalSection[] = [
  { id: "who", label: "1. Who we are" },
  { id: "roles", label: "2. Controller and processor" },
  { id: "collect", label: "3. What we collect" },
  { id: "uses", label: "4. Why we use it" },
  { id: "sharing", label: "5. Who we share it with" },
  { id: "transfers", label: "6. International transfers" },
  { id: "retention", label: "7. How long we keep it" },
  { id: "rights", label: "8. Your rights" },
  { id: "driver-data", label: "9. Driver & fleet data" },
  { id: "automated", label: "10. Automated processing" },
  { id: "security", label: "11. Security" },
  { id: "breach", label: "12. Data breaches" },
  { id: "marketing", label: "13. Cookies & marketing" },
  { id: "disclosure", label: "14. Legal disclosures" },
  { id: "children", label: "15. Children" },
  { id: "changes", label: "16. Changes & complaints" },
];

export default function PrivacyPage() {
  return (
    <LegalPortalShell
      activeSlug="privacy"
      title="Privacy Policy"
      updated={LEGAL_UPDATED}
      sections={sections}
      intro={
        <div className="flex flex-col gap-2">
          <p>
            This policy explains how Tachyo handles personal data under the UK General Data
            Protection Regulation (UK GDPR), the Data Protection Act 2018 and the Privacy and
            Electronic Communications Regulations (PECR). It is written for website visitors,
            people who ask us about Tachyo, and the administrators and office staff of our
            customers.
          </p>
          <p className="text-sm">
            <strong>Drivers:</strong> if you use the Tachyo Driver app, your employer or the company
            you drive for decides what is collected and why. Please read our{" "}
            <LegalLink to="driver-privacy">Driver Privacy Notice</LegalLink>, which is written for
            you.
          </p>
        </div>
      }
    >
      <LegalClause id="who" heading="1. Who we are">
        <p>
          <strong>1.1 Controller.</strong> For the data described in Clauses 3.1 to 3.4, the data
          controller is <CompanyIdentity /> (&ldquo;Tachyo&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;).
          We trade as Tachyo.
        </p>
        <p>
          <strong>1.2 Registration.</strong> We are registered with the Information
          Commissioner&rsquo;s Office (ICO) under registration number{" "}
          <CompanyValue value={COMPANY.icoRegistrationNumber} label="ICO registration number" />.
        </p>
        <p>
          <strong>1.3 Contact.</strong> For any privacy question or to use your rights, contact our
          data protection contact at <MailLink to="privacy" />, or write to us at our registered
          office above. We have not appointed a statutory data protection officer.
        </p>
      </LegalClause>

      <LegalClause id="roles" heading="2. Controller and processor">
        <p>
          <strong>2.1 When we are a controller.</strong> We decide why and how we use: details of
          people who contact us or visit our website; account, billing and security records about our
          customers and their administrators; and support correspondence.
        </p>
        <p>
          <strong>2.2 When we are a processor.</strong> When a customer uses Tachyo to run its fleet,
          the customer is the controller of the driver, vehicle, shift, location, inspection, fuel,
          parking, delivery and pay data in its account, and we process that data only on its
          instructions under our <LegalLink to="dpa">Data Processing Addendum</LegalLink>. If you want
          to exercise your rights over that data, start with the customer. Clause 9 explains how we
          help.
        </p>
      </LegalClause>

      <LegalClause id="collect" heading="3. What we collect">
        <p><strong>3.1 People who visit the website or contact us.</strong></p>
        <LegalList>
          <li>The details you type into the contact form: name, company, work email, optional phone number, fleet size range and your message.</li>
          <li>Technical data in our hosting provider&rsquo;s server logs when you load a page: IP address, browser and device type, pages requested and time.</li>
          <li>Anything you send us by email, and our replies.</li>
        </LegalList>
        <p><strong>3.2 Customer administrators and office staff.</strong></p>
        <LegalList>
          <li>Name, work email address, role and permissions.</li>
          <li>Sign-in and security records: when you sign in, failed attempts, password and two-step verification changes, and the IP address from which they happened.</li>
          <li>Your actions in the Admin Platform that change records (for example approving a claim or resolving an alert).</li>
          <li>Preferences kept in your browser, such as a remembered email address and alert-sound settings (see Clause 13).</li>
        </LegalList>
        <p>
          <strong>3.3 Account and billing records.</strong> Company name and address, billing
          contacts, plan, number of drivers, invoices and payment records. Card or bank details are
          entered with our payment provider; we receive confirmation of payments and basic details
          such as the card type and last four digits, and we do not store full card numbers.
        </p>
        <p><strong>3.4 Support.</strong> Messages and attachments you send to our support mailboxes and what we need to resolve the issue.</p>
        <p>
          <strong>3.5 Data about drivers and fleet operations (we process this for customers).</strong>{" "}
          So that you can see what is in the product, this is the kind of data a customer may hold in
          Tachyo about its drivers and operations:
        </p>
        <LegalList>
          <li>Driver profile: full name, driver ID, phone number, a hashed PIN (we cannot read it), company code, active status, and when the driver accepted the in-app terms.</li>
          <li>Shifts: start and end times, depot, vehicle and trailer used, load and revenue details and notes.</li>
          <li>Location during a shift: latitude, longitude, speed, accuracy and time, reported about every three minutes while the driver is clocked in; the last known position when signal is lost.</li>
          <li>Alerts: idle, GPS-offline and SOS events, whether the driver was notified and what the employer&rsquo;s settings did.</li>
          <li>Walkaround checks and defects: checklist results, notes, photographs and incident reports.</li>
          <li>Fuel, AdBlue and overnight-parking claims: receipt photographs, a dashboard photograph, litres, cost, vendor, odometer reading and the device location at submission, plus the employer&rsquo;s review decision.</li>
          <li>Deliveries: proof-of-delivery photographs with time and device location, and the first name, last name and drawn signature of the person who received a load where a signature is taken. This is data about the person who signs, who is usually not our customer.</li>
          <li>Rota, rota confirmations and holiday requests.</li>
          <li>Pay: hourly, day or per-mile rates, extra payments, pay calculations and payroll records the employer chooses to keep in Tachyo.</li>
        </LegalList>
        <p>
          <strong>3.6 What we do not intend to collect.</strong> The product does not use facial
          recognition or other biometric identification, does not record audio or video, and does not
          collect location outside a clocked-in shift. It is not designed to hold special category
          data (such as health information) or criminal-offence data. Incident reports and notes are
          free text, however, and could contain such details, for example about an injury. We do not
          look for or use that information; the customer is responsible for having a lawful basis
          and any further condition the law requires for anything of that kind it or its drivers
          enter.
        </p>
      </LegalClause>

      <LegalClause id="uses" heading="4. Why we use it, and our lawful bases">
        <p><strong>4.1 People who contact us (Article 6(1)(b) and (f)).</strong> To reply to your enquiry, arrange a walk-through, set up a free trial and create your company&rsquo;s account. This is necessary to take steps at your request before a contract, and is in our legitimate interest in running our business.</p>
        <p><strong>4.2 Providing the Services to customers (Article 6(1)(b)).</strong> Creating and maintaining accounts, authenticating users, sending sign-in links and service emails, providing support, and sending the scheduled reports a customer switches on.</p>
        <p><strong>4.3 Billing and legal compliance (Article 6(1)(b) and (c)).</strong> Invoicing, collecting payment, and keeping accounting and tax records.</p>
        <p>
          <strong>4.4 Security, fraud prevention and service improvement (Article 6(1)(f)).</strong>{" "}
          Monitoring for misuse, investigating incidents, keeping audit logs, fixing faults, and
          producing aggregated and de-identified statistics. Our legitimate interest is a secure,
          reliable product; we limit this use to what is needed and do not use it to profile
          individuals.
        </p>
        <p><strong>4.5 Legal claims and obligations (Article 6(1)(c) and (f)).</strong> Establishing, exercising or defending legal claims and responding to lawful requests from authorities.</p>
        <p>
          <strong>4.6 Marketing.</strong> We only send marketing in line with PECR (see Clause 13).
          Where we rely on consent you can withdraw it at any time.
        </p>
        <p>
          <strong>4.7 Driver and fleet data.</strong> We process it only on a customer&rsquo;s
          instructions. The customer is responsible for having its own lawful basis, which we expect
          to be legitimate interests, compliance with legal obligations or performance of a contract
          rather than consent, given the imbalance of power in employment.
        </p>
      </LegalClause>

      <LegalClause id="sharing" heading="5. Who we share it with">
        <p><strong>5.1 Our sub-processors.</strong> We use these providers to run Tachyo. Each is bound by a data processing agreement:</p>
        <SubProcessorList />
        <p><strong>5.2 Third-party services your browser or phone contacts directly.</strong> To show maps and load typefaces, the product contacts these services, which receive technical data (at least your IP address) directly from your browser or phone:</p>
        <ThirdPartyResourceList />
        <p>
          <strong>5.3 Payment provider.</strong> Our third-party payment provider processes
          subscription payments, which includes your billing contact details and payment method. We
          will name it when you set up payment.
        </p>
        <p><strong>5.4 Your employer or our customer.</strong> If you are a driver or office user, your employer&rsquo;s authorised administrators can see the data in their account, including activity records.</p>
        <p><strong>5.5 Professional advisers and insurers.</strong> Lawyers, accountants, auditors and insurers, under confidentiality duties.</p>
        <p><strong>5.6 Authorities.</strong> Courts, regulators, the police and tax authorities where the law requires or allows (Clause 14).</p>
        <p><strong>5.7 Business changes.</strong> A buyer or investor in a merger, sale or financing, who must respect this policy.</p>
        <p><strong>5.8 We do not sell personal data</strong>, and we do not share it for third-party advertising.</p>
      </LegalClause>

      <LegalClause id="transfers" heading="6. International transfers">
        <p>
          <strong>6.1 Where data is stored.</strong> The platform database and uploaded files are
          stored in the United Kingdom (AWS London region).
        </p>
        <p>
          <strong>6.2 Transfers outside the UK.</strong> Some providers in Clause 5 are United States
          companies or process data in other countries: for example, Vercel may handle contact-form
          submissions and request logs on servers outside the UK, Resend sends email from an EU
          region but is a United States company, and our database provider&rsquo;s staff may access
          systems from outside the UK to support them, and its server functions run on a global
          edge network. Where personal data is transferred outside the
          UK we rely on an adequacy regulation, the UK International Data Transfer Addendum or
          another safeguard recognised by UK law, as set out in the provider&rsquo;s data processing
          terms. You can ask us for details at <MailLink to="privacy" />.
        </p>
      </LegalClause>

      <LegalClause id="retention" heading="7. How long we keep it">
        <p><strong>7.1 Enquiries.</strong> Contact-form and email enquiries: while we are dealing with them and for up to 24 months after our last contact, then deleted or anonymised. If you become a customer, the details join your account record.</p>
        <p><strong>7.2 Accounts and security records.</strong> For as long as the customer account exists. When the account is deleted the data is deleted as set out in the Customer Terms (Clause 6.8).</p>
        <p><strong>7.3 Billing records.</strong> For six years after the end of the financial year to which they relate, to meet tax and accounting needs and the limitation period for claims.</p>
        <p><strong>7.4 Server and email logs.</strong> For the short periods set by our hosting and email providers.</p>
        <p>
          <strong>7.5 Driver and fleet data.</strong> The customer decides how long it needs each kind
          of record. We keep the data in a customer&rsquo;s account for as long as the account is
          active and do not automatically delete operational records on a fixed timetable. The
          customer can delete records through the Admin Platform and ask us to delete accounts. When
          the account ends, the end-of-agreement process in the{" "}
          <LegalLink to="terms">Customer Terms</LegalLink> (Clauses 6.8 and 6.9) applies. Customers
          must set their own retention periods and are responsible for keeping the records the law
          requires, which include:
        </p>
        <StatutoryRecordsList />
        <p>
          <strong>7.6 Photographs and files.</strong> Defect and walkaround photographs, delivery
          proofs and receipts can form part of those records. They are therefore kept in restricted,
          private storage for {FILE_RETENTION_MONTHS} months from the date they were uploaded, even if
          the driver account, driver record or customer account they belong to has been deleted. They
          are then deleted. Once the record they belong to has been deleted they are no longer linked
          to it in the platform, and the driver&rsquo;s profile no longer exists. We rely on legal
          obligation and legitimate interests for this, as the customer has instructed us, and it is
          why deleted drivers&rsquo; photographs do not disappear at once. Customers can ask us for
          a copy of the files we hold, or for earlier deletion, in writing.
        </p>
      </LegalClause>

      <LegalClause id="rights" heading="8. Your rights">
        <p>You have these rights over personal data we hold about you as a controller:</p>
        <LegalList>
          <li>to be told about our use of it (this policy);</li>
          <li>to access a copy (Article 15);</li>
          <li>to have inaccurate data corrected or completed (Article 16);</li>
          <li>to have it erased in some situations (Article 17);</li>
          <li>to restrict our use of it in some situations (Article 18);</li>
          <li>to receive data you gave us in a portable form where we rely on contract or consent (Article 20);</li>
          <li>to object to processing based on legitimate interests, and to direct marketing at any time (Article 21); and</li>
          <li>to withdraw consent where we rely on it.</li>
        </LegalList>
        <p>
          To use a right, email <MailLink to="privacy" />. We may ask for proof of identity. We will
          respond within one month, which the law allows us to extend by up to two further months for
          complex or numerous requests, and we will tell you if we do. There is no fee unless a
          request is manifestly unfounded or excessive. Rights are not absolute; we will explain if
          we cannot fully comply, for example where we must keep a record by law.
        </p>
      </LegalClause>

      <LegalClause id="driver-data" heading="9. Driver and fleet data (when we are the processor)">
        <p>
          <strong>9.1 Requests from drivers.</strong> If a driver contacts us to see, correct or
          delete their data, we are not the controller and cannot lawfully decide that on our own. We
          will tell the driver who the controller is, and within three business days pass the request
          to the customer&rsquo;s administrator, who is responsible for answering within the legal
          time limit. We will give the customer the technical help it needs to do so.
        </p>
        <p>
          <strong>9.2 Account deletion.</strong> Drivers can ask the app to delete their account. The
          request goes to the employer&rsquo;s administrator, who confirms it. See{" "}
          <LegalLink to="delete-account">Delete Your Account</LegalLink>.
        </p>
        <p>
          <strong>9.3 Employer duties.</strong> Our customers must give drivers their own privacy
          notice, have a lawful basis, and do any required impact assessment before using Tachyo.
          Our <LegalLink to="telematics">Telematics &amp; GPS Policy</LegalLink> explains exactly when
          and how location is collected.
        </p>
        <p>
          <strong>9.4 Our own access.</strong> Tachyo staff do not browse customer data routinely.
          We access it only to provide support the customer asked for, to keep the Services secure
          or working, or where the law requires, and our staff are bound by confidentiality.
        </p>
      </LegalClause>

      <LegalClause id="automated" heading="10. Automated processing and profiling">
        <p>
          <strong>10.1 What the product does automatically.</strong> To be open about it, the product
          carries out some automatic processing:
        </p>
        <LegalList>
          <li>It marks vehicle and inspection status (for example red, amber or green) from recorded dates and results.</li>
          <li>It flags fuel entries that look unusual by comparing receipts, odometer readings, tank capacity and submission location.</li>
          <li>It raises idle, GPS-offline and SOS alerts to the employer&rsquo;s office.</li>
          <li>If the employer switches the setting on, it can deduct an idle or GPS-offline stretch from paid hours, or end a shift automatically after a loss of GPS signal. These actions are off by default.</li>
          <li>It automatically approves a fuel or parking claim that the employer has not reviewed within 10 hours, and an approved parking claim is added to the linked shift&rsquo;s extra payments.</li>
        </LegalList>
        <p>
          <strong>10.2 Who decides.</strong> These features operate on settings and thresholds the
          employer chooses, and the employer remains responsible for pay and disciplinary
          decisions. Tachyo does not decide to discipline, dismiss or pay any person. Under
          Article 22 UK GDPR a person has the right not to be subject to a decision based solely on
          automated processing that has a legal or similarly significant effect on them. Our terms
          require customers to ensure a person reviews the record before taking significant action
          based on a flag or calculation, and to give the driver the chance to respond. If you are a
          driver and a calculation affects your pay, you can ask your employer for a human review and
          an explanation.
        </p>
      </LegalClause>

      <LegalClause id="security" heading="11. Security">
        <p>
          We use technical and organisational measures appropriate to the risk, described in full in
          the <LegalLink to="dpa">Data Processing Addendum</LegalLink> (Annex 2). They include
          encryption in transit and at rest provided by our hosting provider, separation of each
          customer&rsquo;s data so that one customer cannot read another&rsquo;s, private file
          storage, hashed PINs with lock-outs after repeated wrong attempts, single-use activation
          codes, two-step verification for administrators, and security audit logs. No system is
          perfectly secure and we cannot guarantee absolute security.
        </p>
      </LegalClause>

      <LegalClause id="breach" heading="12. Data breaches">
        <p>
          <strong>12.1 Customer data.</strong> If we confirm a personal data breach affecting data we
          process for a customer, we will tell the customer without undue delay and, where we can, within
          48 hours of confirming it, with the information it needs to meet its own duties.
        </p>
        <p>
          <strong>12.2 Our own data.</strong> If a breach affects data we control and is likely to
          result in a risk to people&rsquo;s rights and freedoms, we will report it to the ICO within 72
          hours of becoming aware of it and will tell affected people where the risk is high.
        </p>
      </LegalClause>

      <LegalClause id="marketing" heading="13. Cookies & marketing">
        <p>
          <strong>13.1 Cookies.</strong> Our website does not set advertising or analytics cookies.
          The Admin Platform keeps sign-in session information and a few preferences in your
          browser&rsquo;s local storage. See the <LegalLink to="cookies">Cookie Policy</LegalLink>.
        </p>
        <p>
          <strong>13.2 Marketing.</strong> We use the details you give us to respond to your enquiry
          and to run your trial. We will only send you marketing emails where PECR allows it (for
          example to a business contact, about similar services, with a clear opt-out), or with your
          consent, and every marketing email will include a way to unsubscribe. You can also tell us
          at <MailLink to="privacy" />.
        </p>
      </LegalClause>

      <LegalClause id="disclosure" heading="14. Legal disclosures">
        <p>
          <strong>14.1 Requests.</strong> We disclose personal data to a court, regulator, the police
          or another authority only where the law requires it, or allows it and we are satisfied the
          request is valid and proportionate. We check each request and disclose no more than needed.
        </p>
        <p>
          <strong>14.2 Customer data.</strong> Where a request concerns data we process for a
          customer, we will normally refer the authority to the customer, and will tell the customer
          about the request unless the law prevents us.
        </p>
        <p>
          <strong>14.3 Regulators.</strong> Customers may be asked by DVSA or a Traffic Commissioner
          for records held in Tachyo. Customers are responsible for producing them, and our exports
          are there to help.
        </p>
      </LegalClause>

      <LegalClause id="children" heading="15. Children">
        <p>
          Our services are for businesses and their staff. They are not aimed at, and we do not
          knowingly collect personal data from, anyone under 16.
        </p>
      </LegalClause>

      <LegalClause id="changes" heading="16. Changes & complaints">
        <p>
          <strong>16.1 Changes.</strong> We may update this policy. The date at the top shows when it
          was last changed, and we will tell account administrators about material changes.
        </p>
        <p>
          <strong>16.2 Complaints.</strong> Please contact us first at <MailLink to="privacy" /> so
          we can try to put things right. You also have the right to complain to the Information
          Commissioner&rsquo;s Office: ico.org.uk, telephone 0303 123 1113.
        </p>
      </LegalClause>
    </LegalPortalShell>
  );
}

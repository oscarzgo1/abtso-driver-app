import type { Metadata } from "next";
import { LegalPortalShell, LegalClause, type LegalPortalSection } from "@/components/LegalPortal";
import { LegalLink, LegalList, MailLink } from "@/components/LegalBlocks";
import { FILE_RETENTION_MONTHS, LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Driver Privacy Notice",
  description:
    "A plain-English privacy notice for drivers who use the Tachyo Driver app: what is collected, who sees it, how long it is kept and how to use your rights.",
};

const sections: LegalPortalSection[] = [
  { id: "who", label: "1. Who is responsible" },
  { id: "collect", label: "2. What the app collects" },
  { id: "location", label: "3. Your location" },
  { id: "use", label: "4. How your employer may use it" },
  { id: "sees", label: "5. Who can see it" },
  { id: "keep", label: "6. How long it is kept" },
  { id: "rights", label: "7. Your rights" },
  { id: "security", label: "8. Keeping it safe" },
];

export default function DriverPrivacyPage() {
  return (
    <LegalPortalShell
      activeSlug="driver-privacy"
      title="Driver Privacy Notice"
      updated={LEGAL_UPDATED}
      sections={sections}
      intro={
        <p>
          This notice is for drivers who use the <strong>Tachyo Driver</strong> app. It explains in
          plain English what the app does with your data. It does not replace the privacy notice your
          employer should give you about how it uses your data, which is your employer&rsquo;s
          responsibility.
        </p>
      }
    >
      <LegalClause id="who" heading="1. Who is responsible for your data">
        <p>
          <strong>1.1 Your employer decides.</strong> You use this app because the company you drive
          for (&ldquo;your employer&rdquo;, even if you are agency or self-employed) uses Tachyo to
          run dispatch, shifts, checks and pay. Your employer decides what is collected and why. In
          data protection law your employer is the &ldquo;controller&rdquo;.
        </p>
        <p>
          <strong>1.2 Tachyo runs the app.</strong> Tachyo provides and looks after the app and the
          systems behind it on your employer&rsquo;s instructions. In data protection law Tachyo is
          the &ldquo;processor&rdquo;. Tachyo has no contract with you about your work, your pay or
          how you are managed.
        </p>
        <p>
          <strong>1.3 Your first contact.</strong> For questions about why your data is collected or
          how it is used, ask your employer first. Tachyo will help your employer answer.
        </p>
      </LegalClause>

      <LegalClause id="collect" heading="2. What the app collects">
        <LegalList>
          <li><strong>You:</strong> your name, driver ID, phone number and company code, as set up by your employer; a PIN you choose (stored only in scrambled form that nobody at Tachyo can read); and when you accepted the app terms.</li>
          <li><strong>Your shifts:</strong> when you clock in and out, the depot, the vehicle and trailer you chose, and any loads or notes you add.</li>
          <li><strong>Your location during a shift:</strong> see Clause 3.</li>
          <li><strong>Checks and reports:</strong> your walkaround check answers, defect notes and photographs, and any incident reports.</li>
          <li><strong>Fuel, AdBlue and parking claims:</strong> what you type in (litres, cost, vendor, odometer), photographs of the receipt and your dashboard, and where your phone was when you sent it.</li>
          <li><strong>Deliveries:</strong> proof-of-delivery photographs, with the time and place, and where a recipient signs on your phone, their first name, last name and signature.</li>
          <li><strong>Rota and holidays:</strong> shifts you are rostered for, whether you confirmed them, and holiday requests.</li>
          <li><strong>Alerts:</strong> idle or GPS-offline events during a shift, and SOS alerts you send.</li>
          <li><strong>Pay:</strong> your employer may record your pay rates and extras in Tachyo, and Tachyo works out pay figures from your hours and those rates.</li>
        </LegalList>
        <p>
          The app does not use your face to identify you, does not record sound or video, and does
          not read your contacts, messages or other apps. Notes on checks and incident reports are
          seen by your employer, so only include what is needed to describe what happened.
        </p>
      </LegalClause>

      <LegalClause id="location" heading="3. Your location">
        <LegalList>
          <li>Location is collected <strong>only while you are clocked in</strong>. It starts when you clock in and stops when you clock out.</li>
          <li>The app records latitude, longitude, speed, accuracy and the time, and sends one position about every three minutes.</li>
          <li>While tracking is on, Android shows a notification and iPhone shows a blue location indicator.</li>
          <li>Your phone&rsquo;s motion sensors (iPhone) are used on the phone only, to tell if you are moving or parked. That is not sent to your employer.</li>
          <li>The full details are in the <LegalLink to="telematics">Telematics &amp; GPS Policy</LegalLink>.</li>
        </LegalList>
      </LegalClause>

      <LegalClause id="use" heading="4. How your employer may use it">
        <p>Your employer&rsquo;s office staff can use the app&rsquo;s data to:</p>
        <LegalList>
          <li>see where clocked-in drivers are and review the route of a shift;</li>
          <li>dispatch and confirm loads and deliveries;</li>
          <li>check vehicle safety checks and defects;</li>
          <li>review and approve fuel, AdBlue and parking claims;</li>
          <li>get alerts if a vehicle is idle for longer than their limit, or if your phone has stopped sending location while you are clocked in, or if you press SOS; and</li>
          <li>work out hours, pay and the cost of running vehicles.</li>
        </LegalList>
        <p>
          <strong>4.1 Pay-related settings.</strong> Your employer can choose to switch on settings
          that deduct idle time or time without GPS from your paid hours, or end your shift
          automatically after a loss of GPS signal. These are off unless your employer turns them on,
          and your employer should tell you which apply. A fuel or parking claim that is not reviewed
          within 10 hours is approved automatically.
        </p>
        <p>
          <strong>4.2 People make the decisions.</strong> Tachyo does not decide to discipline,
          dismiss or pay you. Alerts and flags (for example a fuel entry marked as unusual) only point
          your employer to something to look at. They are not proof that you did anything wrong. If an
          automatic calculation affects your pay or your job, you can ask your employer to have a
          person review it, to explain it, and to listen to your side.
        </p>
        <p>
          <strong>4.3 SOS.</strong> SOS tells your employer&rsquo;s dispatch where you are. It does not
          call the emergency services. In an emergency call 999.
        </p>
      </LegalClause>

      <LegalClause id="sees" heading="5. Who can see it">
        <LegalList>
          <li><strong>Your employer&rsquo;s authorised staff</strong> through the Tachyo admin dashboard.</li>
          <li><strong>Tachyo staff</strong> do not look at your data as a matter of routine. They may access it to give your employer support, to keep the service working and secure, or where the law requires it, and are bound by confidentiality.</li>
          <li><strong>Tachyo&rsquo;s service providers</strong> that host and run the service, listed in our <LegalLink to="privacy">Privacy Policy</LegalLink>. Your data is stored in the UK.</li>
          <li><strong>Mapping services</strong> receive your device&rsquo;s IP address and the map area when a map is shown in the app.</li>
          <li><strong>Authorities</strong> such as DVSA, the police or a court, only through your employer or where the law requires.</li>
          <li><strong>Apple or Google</strong> handle your download and updates of the app under their own privacy policies.</li>
        </LegalList>
        <p>We do not sell your data or use it for advertising.</p>
      </LegalClause>

      <LegalClause id="keep" heading="6. How long it is kept">
        <p>
          Your employer decides how long it keeps each kind of record, and records are kept in its
          Tachyo account until your employer deletes them or the account ends. Tachyo does not
          automatically delete shift or location records on a fixed timetable. Your employer may
          have to keep some records for legal reasons: vehicle safety and defect records for at least
          15 months, working-time records for two years, and pay records generally for six years. Ask
          your employer how long it keeps yours. When an employer&rsquo;s account ends, its data is
          deleted as set out in our Customer Terms.
        </p>
        <p>
          <strong>6.1 Photographs.</strong> Photographs and files you upload (defect and walkaround
          photographs, delivery proofs and receipts) can form part of those records. They are kept in
          restricted private storage for {FILE_RETENTION_MONTHS} months from the day they were uploaded, even if your
          account or your employer&rsquo;s account is deleted, and are then deleted. After your account
          is deleted they are no longer linked to your profile in the app.
        </p>
      </LegalClause>

      <LegalClause id="rights" heading="7. Your rights">
        <p>
          You have the right to ask to see your data, have it corrected, have it deleted in some
          situations, restrict or object to how it is used, and receive a copy in a portable form. You
          also have rights in relation to decisions made by automated means.
        </p>
        <LegalList>
          <li><strong>How to ask:</strong> ask your employer, who is responsible for answering within one month. If you contact Tachyo instead, we will pass your request to your employer&rsquo;s administrator within three business days and tell you we have.</li>
          <li><strong>Deleting your account:</strong> you can send a deletion request from the app, signed in or from the sign-in screen, or see <LegalLink to="delete-account">Delete Your Account</LegalLink>.</li>
          <li><strong>Complaints:</strong> you can complain to the Information Commissioner&rsquo;s Office at ico.org.uk or on 0303 123 1113. You can raise a concern with your employer first.</li>
        </LegalList>
      </LegalClause>

      <LegalClause id="security" heading="8. Keeping it safe">
        <p>
          Your PIN is stored only as a scrambled value. New accounts are activated with a single-use
          code that expires after 48 hours. Repeated wrong PINs lock the account for increasing
          periods. Photographs are kept in private storage. Please keep your PIN to yourself and
          never let anyone else use your account. Questions about the app: <MailLink to="privacy" />.
        </p>
      </LegalClause>
    </LegalPortalShell>
  );
}

import type { Metadata } from "next";
import { LegalPortalShell, LegalClause, type LegalPortalSection } from "@/components/LegalPortal";
import { CompanyIdentity, LegalLink, LegalList, MailLink } from "@/components/LegalBlocks";
import { LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Driver App Terms of Use",
  description:
    "The terms for drivers who use the Tachyo Driver app: your licence, your account, road safety, honest records, Apple and Google terms, and liability.",
};

const sections: LegalPortalSection[] = [
  { id: "about", label: "1. About these terms" },
  { id: "licence", label: "2. Your licence to use the app" },
  { id: "account", label: "3. Your account" },
  { id: "safety", label: "4. Road safety" },
  { id: "records", label: "5. Honest records" },
  { id: "data", label: "6. Your data" },
  { id: "availability", label: "7. Availability & support" },
  { id: "liability", label: "8. Liability" },
  { id: "ending", label: "9. Ending" },
  { id: "stores", label: "10. Apple & Google" },
  { id: "general", label: "11. General" },
];

export default function DriverTermsPage() {
  return (
    <LegalPortalShell
      activeSlug="driver-terms"
      title="Driver App Terms of Use"
      updated={LEGAL_UPDATED}
      sections={sections}
      intro={
        <p>
          These terms are between you, the driver using the <strong>Tachyo Driver</strong> app, and
          Tachyo. They cover your use of the app only. They are{" "}
          <strong>not an employment or engagement contract</strong>: your work, pay and terms are
          agreed between you and your employer, and Tachyo is not part of that.
        </p>
      }
    >
      <LegalClause id="about" heading="1. About these terms">
        <p>
          <strong>1.1 Who we are.</strong> The app is provided by <CompanyIdentity /> (&ldquo;Tachyo&rdquo;,
          &ldquo;we&rdquo;, &ldquo;us&rdquo;).
        </p>
        <p>
          <strong>1.2 Why you are using it.</strong> Your employer (or the company you drive for) is
          Tachyo&rsquo;s customer and has given you access. Its use of Tachyo is covered by our{" "}
          <LegalLink to="terms">Customer Terms</LegalLink>, which you are not a party to. By using the
          app you accept these terms.
        </p>
        <p>
          <strong>1.3 Related documents.</strong> Please also read the{" "}
          <LegalLink to="driver-privacy">Driver Privacy Notice</LegalLink>, the{" "}
          <LegalLink to="telematics">Telematics &amp; GPS Policy</LegalLink> and the{" "}
          <LegalLink to="acceptable-use">Acceptable Use Policy</LegalLink>.
        </p>
      </LegalClause>

      <LegalClause id="licence" heading="2. Your licence to use the app">
        <p>
          <strong>2.1</strong> We give you a personal, non-exclusive, non-transferable, revocable
          licence to use the app on your phone for your work for your employer, while your employer
          keeps your account active.
        </p>
        <p>
          <strong>2.2</strong> You must not copy, modify, reverse-engineer or try to extract the source
          code of the app (except where the law does not allow this restriction), resell or share it,
          or use it for anything other than that work. We and our licensors keep all rights in the app.
        </p>
      </LegalClause>

      <LegalClause id="account" heading="3. Your account">
        <LegalList>
          <li>Your account is for you only. Keep your PIN confidential and do not let anyone else use your account or phone while you are signed in. Activity under your account, including clock-in and clock-out times, is treated as done by you.</li>
          <li>Choose a PIN that is hard to guess. Tell your employer straight away if you think someone else knows it.</li>
          <li>Your employer controls your account and can deactivate it at any time.</li>
          <li>The app needs the phone permissions described in the Telematics &amp; GPS Policy to work. If you turn them off, features such as clocking in may not work. That does not change what you owe your employer, which is a matter between you and them.</li>
        </LegalList>
      </LegalClause>

      <LegalClause id="safety" heading="4. Road safety">
        <p>
          <strong>4.1</strong> Do not hold or use your phone, or this app, while driving. Clock in or
          out, complete checks, photograph receipts and handle loads only when the vehicle is safely
          stopped and it is legal to do so. Nothing in the app asks you to take a risk.
        </p>
        <p>
          <strong>4.2</strong> The app is not a navigation, tachograph or emergency system. Hours
          counters are estimates; the tachograph and driver card are the legal record. The SOS button
          alerts your employer&rsquo;s dispatch team only. In an emergency, call 999.
        </p>
      </LegalClause>

      <LegalClause id="records" heading="5. Honest records">
        <p>
          Use the app honestly. Do not falsify clock-in and clock-out times, locations, walkaround
          checks, receipts, delivery proofs or signatures, and do not use mock-location or GPS-spoofing
          tools, or tamper with the app. The app rejects locations the phone reports as simulated.
          What your employer does about a breach is a matter between you and them. See the{" "}
          <LegalLink to="acceptable-use">Acceptable Use Policy</LegalLink>.
        </p>
      </LegalClause>

      <LegalClause id="data" heading="6. Your data">
        <p>
          How your data is collected and used, who decides, how long it is kept and how to use your
          rights are in the <LegalLink to="driver-privacy">Driver Privacy Notice</LegalLink>. You can
          ask the app to delete your account (<LegalLink to="delete-account">Delete Your Account</LegalLink>).
        </p>
      </LegalClause>

      <LegalClause id="availability" heading="7. Availability & support">
        <p>
          We provide the app as it is and will use reasonable care to keep it working, but we do not
          promise it will always be available or error-free, for example because of your phone, your
          signal or planned maintenance. We may update it, and some updates may be needed to keep
          using it. For help, contact your employer first, or <MailLink to="support" />.
        </p>
      </LegalClause>

      <LegalClause id="liability" heading="8. Liability">
        <p>
          <strong>8.1</strong> Nothing in these terms limits or excludes our liability for death or
          personal injury caused by our negligence, for fraud, or for anything else that cannot be
          limited by law.
        </p>
        <p>
          <strong>8.2</strong> Otherwise, to the extent the law allows, we are not liable to you for
          losses caused by your phone or network, by events outside our control, or by decisions your
          employer makes (for example about pay, shifts or discipline), which are between you and your
          employer. We are not liable for indirect or consequential loss.
        </p>
      </LegalClause>

      <LegalClause id="ending" heading="9. Ending">
        <p>
          You can stop using the app at any time and ask for your account to be deleted. Your licence
          ends when your employer deactivates your account, ends its agreement with us, or if you
          breach these terms. Clauses that by their nature should continue (including liability) do so.
        </p>
      </LegalClause>

      <LegalClause id="stores" heading="10. Apple & Google">
        <p>
          <strong>10.1 Between you and Tachyo.</strong> These terms are between you and Tachyo only,
          not with Apple Inc. or Google LLC (the &ldquo;Stores&rdquo;). Tachyo, not the Stores, is
          responsible for the app and its content. The Stores have no obligation to provide
          maintenance or support for it.
        </p>
        <p>
          <strong>10.2 Warranty and claims.</strong> If the app does not meet any warranty that applies
          by law, tell us. As between you and the Stores, Tachyo is responsible for any claims about the
          app, including product liability, legal compliance and intellectual-property claims.
        </p>
        <p>
          <strong>10.3 Store terms.</strong> You must also comply with the terms of your phone&rsquo;s
          platform and Store (for example Apple&rsquo;s standard licensed-application terms, or
          Google Play&rsquo;s terms), and you confirm you are not located in a country subject to a
          government embargo or listed as a restricted party.
        </p>
        <p>
          <strong>10.4 Third-party beneficiary.</strong> If you downloaded the app from the Apple App
          Store, Apple and its subsidiaries are third-party beneficiaries of these terms and, once you
          accept them, may enforce them against you.
        </p>
        <p>
          <strong>10.5 Questions or claims.</strong> Contact us at <MailLink to="support" /> or at the
          address of our registered office above.
        </p>
      </LegalClause>

      <LegalClause id="general" heading="11. General">
        <p>
          <strong>11.1 Changes.</strong> We may update these terms and will tell you in the app. Using
          the app after an update means you accept it.
        </p>
        <p>
          <strong>11.2 Law.</strong> These terms are governed by the law of England and Wales and its
          courts have jurisdiction, but you may also bring a claim in the courts of the part of the UK
          where you live, and you keep any rights the law gives you that cannot be excluded.
        </p>
        <p>
          <strong>11.3 Contact.</strong> <MailLink to="support" />.
        </p>
      </LegalClause>
    </LegalPortalShell>
  );
}

import type { Metadata } from "next";
import { LegalPortalShell, LegalClause, type LegalPortalSection } from "@/components/LegalPortal";
import { CompanyIdentity, CompanyValue, LegalLink, LegalList, MailLink } from "@/components/LegalBlocks";
import { COMPANY, LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Website Terms of Use",
  description:
    "Who runs tachyo.co.uk, the rules for using this website, and the limits of the information on it.",
};

const sections: LegalPortalSection[] = [
  { id: "about", label: "1. About us" },
  { id: "use", label: "2. Using the website" },
  { id: "information", label: "3. The information here" },
  { id: "trademarks", label: "4. Third-party names & logos" },
  { id: "ip", label: "5. Our intellectual property" },
  { id: "links", label: "6. Links & availability" },
  { id: "liability", label: "7. Liability" },
  { id: "law", label: "8. Law" },
];

export default function WebsiteTermsPage() {
  return (
    <LegalPortalShell
      activeSlug="website-terms"
      title="Website Terms of Use"
      updated={LEGAL_UPDATED}
      sections={sections}
      intro={
        <p>
          These terms apply to your use of tachyo.co.uk and its sub-sites (the &ldquo;Website&rdquo;).
          They are separate from the <LegalLink to="terms">Customer Terms</LegalLink>, which apply
          once a business uses the Tachyo platform. By using the Website you accept these terms. If
          you do not agree, please do not use it.
        </p>
      }
    >
      <LegalClause id="about" heading="1. About us">
        <p>
          <strong>1.1 Who we are.</strong> The Website is operated by <CompanyIdentity /> (&ldquo;Tachyo&rdquo;,
          &ldquo;we&rdquo;, &ldquo;us&rdquo;), trading as Tachyo.
        </p>
        <p>
          <strong>1.2 How to reach us.</strong> Email <MailLink to="general" />. Legal notices:{" "}
          <MailLink to="legal" />. Privacy: <MailLink to="privacy" />.
        </p>
        <p>
          <strong>1.3 VAT.</strong> VAT registration number:{" "}
          <CompanyValue value={COMPANY.vatNumber} label="VAT number, or delete this clause if not VAT-registered" />.
        </p>
      </LegalClause>

      <LegalClause id="use" heading="2. Using the website">
        <p>You may use the Website for lawful business purposes, to learn about Tachyo and to contact us. You must not:</p>
        <LegalList>
          <li>use it in a way that is unlawful, fraudulent or harmful;</li>
          <li>try to gain unauthorised access to the Website, the servers it runs on, or any connected system;</li>
          <li>introduce malware, or send automated or excessive requests that could disrupt it;</li>
          <li>copy or scrape its content other than for ordinary personal browsing, or reuse it commercially without our permission; or</li>
          <li>submit false details through the contact form, or details about another person without their knowledge.</li>
        </LegalList>
      </LegalClause>

      <LegalClause id="information" heading="3. The information on this website">
        <p>
          <strong>3.1 General information.</strong> The Website describes our products and plans in
          general terms. It is not an offer capable of acceptance, is not legal, regulatory,
          financial, payroll or tax advice, and is not a promise of any result. Using Tachyo does not
          make an operator compliant with any law; see Clause 10 of the Customer Terms.
        </p>
        <p>
          <strong>3.2 Accuracy.</strong> We try to keep the Website accurate and up to date, but
          features, screens, plans and prices change and some content may be out of date.
          Screenshots, videos, charts and demonstrations may use example or simulated data and may
          show features that depend on a plan. Statements and figures on the Website are
          illustrative unless confirmed in your order.
        </p>
        <p>
          <strong>3.3 Prices.</strong> We quote prices to each business according to its fleet size and
          plan. The price that applies to you is the one in your quote or order; see Clause 5 of the
          Customer Terms for how Fees are calculated and charged.
        </p>
        <p>
          <strong>3.4 Examples.</strong> Customer names, quotations, company and driver names, and
          figures shown as examples on the Website are samples used to illustrate the product and are
          not statements by, or endorsements from, real customers unless the Website says so.
        </p>
      </LegalClause>

      <LegalClause id="trademarks" heading="4. Third-party names and logos">
        <p>
          Names, logos and trademarks of other businesses (for example carriers and brokers) that
          appear on the Website belong to their owners. We show them only to identify the kinds of
          operations and file formats the product is built to work with. Tachyo is not affiliated
          with, sponsored by or endorsed by those businesses unless the Website says so, and their use
          does not imply any partnership.
        </p>
      </LegalClause>

      <LegalClause id="ip" heading="5. Our intellectual property">
        <p>
          The Website, including its text, design, graphics, video, software and the Tachyo name and
          logo, is owned by us or our licensors and protected by copyright, trademark and other laws.
          You may view it and print or save single copies for your own business use of evaluating
          Tachyo. Any other use needs our written permission.
        </p>
      </LegalClause>

      <LegalClause id="links" heading="6. Links and availability">
        <p>
          <strong>6.1 Other sites.</strong> The Website may link to other sites. We do not control them
          and are not responsible for their content or privacy practices.
        </p>
        <p>
          <strong>6.2 Availability.</strong> We try to keep the Website available, but we do not
          promise it will be uninterrupted or free from errors, and we may change or withdraw it at
          any time.
        </p>
      </LegalClause>

      <LegalClause id="liability" heading="7. Liability">
        <p>
          <strong>7.1 What is not limited.</strong> Nothing in these terms limits or excludes our
          liability for death or personal injury caused by negligence, for fraud or fraudulent
          misrepresentation, or for anything else that cannot lawfully be limited or excluded.
        </p>
        <p>
          <strong>7.2 Otherwise.</strong> The Website is provided free of charge and as it is. To the
          extent the law allows, we are not liable for loss or damage from using or being unable to use
          the Website, or from relying on its content, including loss of profit, business or data, or
          indirect loss. If you are a consumer, this does not affect your statutory rights; the
          Website is aimed at businesses.
        </p>
        <p>
          <strong>7.3 Your equipment.</strong> You are responsible for protecting your own devices
          against viruses and for the security of any information you send us by email.
        </p>
      </LegalClause>

      <LegalClause id="law" heading="8. Law and changes">
        <p>
          <strong>8.1 Law.</strong> These terms and any dispute about the Website are governed by the
          law of England and Wales, and its courts have exclusive jurisdiction, except that a consumer
          may also have the right to bring proceedings in the courts of the part of the UK where they
          live.
        </p>
        <p>
          <strong>8.2 Changes.</strong> We may update these terms and the date above shows when. Your
          continued use of the Website after a change means you accept it.
        </p>
      </LegalClause>
    </LegalPortalShell>
  );
}

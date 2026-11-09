import type { Metadata } from "next";
import { LegalPortalShell, LegalClause, type LegalPortalSection } from "@/components/LegalPortal";
import { LegalLink, LegalList, MailLink, ThirdPartyResourceList } from "@/components/LegalBlocks";
import { LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "What cookies and similar technologies the Tachyo website, admin dashboard and driver app use, and why.",
};

const sections: LegalPortalSection[] = [
  { id: "what", label: "1. What this covers" },
  { id: "website", label: "2. This website" },
  { id: "dashboard", label: "3. The admin dashboard" },
  { id: "app", label: "4. The driver app" },
  { id: "third-party", label: "5. Third-party resources" },
  { id: "control", label: "6. Your choices" },
];

export default function CookiesPage() {
  return (
    <LegalPortalShell
      activeSlug="cookies"
      title="Cookie Policy"
      updated={LEGAL_UPDATED}
      sections={sections}
      intro={
        <p>
          This policy explains what cookies and similar technologies Tachyo uses, as required by the
          Privacy and Electronic Communications Regulations (PECR). It should be read with our{" "}
          <LegalLink to="privacy">Privacy Policy</LegalLink>.
        </p>
      }
    >
      <LegalClause id="what" heading="1. What this covers">
        <p>
          Cookies are small files a website stores on your device. Similar technologies, such as
          your browser&rsquo;s local storage, work in much the same way. PECR requires consent for
          most of them, but not for those that are strictly necessary to provide a service you asked
          for.
        </p>
      </LegalClause>

      <LegalClause id="website" heading="2. This website (tachyo.co.uk)">
        <LegalList>
          <li>We do <strong>not</strong> set advertising, analytics, social-media or other tracking cookies on this website, so there is no cookie banner to accept or reject.</li>
          <li>The contact form and pricing calculator do not use cookies. The pricing calculator&rsquo;s fleet-size figure is kept only in the page while you use it.</li>
          <li>Typefaces are delivered from our own servers, not from a third party.</li>
          <li>Our hosting provider keeps standard server logs (IP address, browser type and the pages requested) for security and to run the service, as described in the Privacy Policy.</li>
        </LegalList>
        <p>If we add analytics or other non-essential cookies in future, we will ask for your consent first and update this policy.</p>
      </LegalClause>

      <LegalClause id="dashboard" heading="3. The admin dashboard (app.tachyo.co.uk)">
        <p>
          When you sign in, the dashboard stores the following in your browser&rsquo;s local storage.
          These are strictly necessary for the service you asked for, or are settings you chose, so no
          consent is needed:
        </p>
        <LegalList>
          <li>your sign-in session (a token issued by our authentication provider) so you stay signed in;</li>
          <li>a flag and your role, used to show the right screens after sign-in (access is still enforced on the server);</li>
          <li>your email address, only if you tick &ldquo;remember me&rdquo; on the sign-in screen;</li>
          <li>which alerts you have cleared; and</li>
          <li>your alert-sound preferences.</li>
        </LegalList>
        <p>None of these is used for advertising or to track you across other sites.</p>
      </LegalClause>

      <LegalClause id="app" heading="4. The driver app">
        <p>
          The Tachyo Driver app stores your sign-in session and settings on your phone so you stay
          signed in and the app works. It does not contain advertising identifiers or third-party
          analytics or advertising software.
        </p>
      </LegalClause>

      <LegalClause id="third-party" heading="5. Third-party resources">
        <p>
          The dashboard and the driver app load a few resources directly from third parties, such as
          map tiles and typefaces. They do not set cookies for us, but they receive your IP address
          when they are loaded:
        </p>
        <ThirdPartyResourceList />
      </LegalClause>

      <LegalClause id="control" heading="6. Your choices">
        <p>
          You can clear local storage and cookies at any time in your browser settings; signing out
          of the dashboard also removes your session. If you clear them you will have to sign in
          again. Questions: <MailLink to="privacy" />.
        </p>
      </LegalClause>
    </LegalPortalShell>
  );
}

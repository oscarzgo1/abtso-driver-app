import type { Metadata } from "next";
import { LegalPortalShell, LegalClause, type LegalPortalSection } from "@/components/LegalPortal";
import { LegalLink, LegalList, MailLink } from "@/components/LegalBlocks";
import { LEGAL_UPDATED } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Telematics & GPS Policy",
  description:
    "Exactly when and how the Tachyo Driver app collects location, which device permissions it needs, what its limits are, and what employers can do with the data.",
};

const sections: LegalPortalSection[] = [
  { id: "permissions", label: "1. Permissions the app needs" },
  { id: "when", label: "2. When location is collected" },
  { id: "accuracy", label: "3. Accuracy & limits" },
  { id: "features", label: "4. What employers can do with it" },
  { id: "camera", label: "5. Camera, photos & receipts" },
  { id: "integrity", label: "6. Integrity & misuse" },
  { id: "your-controls", label: "7. Your controls" },
  { id: "employer", label: "8. Employer responsibilities" },
];

export default function TelematicsPage() {
  return (
    <LegalPortalShell
      activeSlug="telematics"
      title="Telematics, GPS & Driver App Policy"
      updated={LEGAL_UPDATED}
      sections={sections}
      intro={
        <div className="flex flex-col gap-2">
          <p>
            This policy describes how the Tachyo Driver app handles location and other phone
            features. It is part of the <LegalLink to="terms">Customer Terms</LegalLink> and is
            written so that drivers can see it too. Your employer decides what is collected and
            why; for how your data is used and your rights, read the{" "}
            <LegalLink to="driver-privacy">Driver Privacy Notice</LegalLink>.
          </p>
        </div>
      }
    >
      <LegalClause id="permissions" heading="1. Permissions the app needs">
        <p><strong>1.1 Location.</strong> To record your route during a shift the app needs location permission, including background location so it keeps working while the screen is off or another app is in front:</p>
        <LegalList>
          <li>Android: fine and coarse location, background location, a location foreground service (which shows a persistent notification while a shift is active), permission to run while the screen is off, a request to be excluded from battery optimisation, and permission to restart tracking after the phone restarts.</li>
          <li>iPhone: location access set to &ldquo;While Using&rdquo; or &ldquo;Always&rdquo;, with background location. While tracking is active iOS shows its blue location indicator.</li>
        </LegalList>
        <p><strong>1.2 Camera and photos.</strong> Used only when you choose to take or attach a photograph (see Clause 5).</p>
        <p><strong>1.3 Notifications.</strong> Used for reminders and notices from the app, for example that tracking has stopped or a policy action was applied. The app uses notifications generated on your phone; it does not use a third-party push-notification service.</p>
        <p><strong>1.4 Motion sensors (iPhone).</strong> While you are clocked in, motion data is used on the phone itself to tell whether the vehicle is moving or parked, which keeps your route accurate and saves battery. It is not sent to us or to your employer.</p>
        <p>
          <strong>1.5 Operating system control.</strong> Your phone&rsquo;s operating system, not the
          app, controls the location hardware and the permission prompts. You can withdraw a
          permission in your phone&rsquo;s settings at any time, but the app may then be unable to
          record a shift (see Clause 7).
        </p>
      </LegalClause>

      <LegalClause id="when" heading="2. When location is collected">
        <p>
          <strong>2.1 Shift-bound.</strong> Location tracking starts when you clock in and stops when
          you clock out. The app does not track your location before you clock in or after you clock
          out.
        </p>
        <p>
          <strong>2.2 What is recorded.</strong> Latitude, longitude, speed, accuracy and the time.
          The app keeps the phone&rsquo;s location running during the shift so that it works
          reliably in the background, but sends one position to the server about every three
          minutes. The phone may also record a position at the moment you submit a receipt, a
          delivery photo or a signature.
        </p>
        <p>
          <strong>2.3 Restart.</strong> If your phone restarts or the app is closed during a shift,
          the app tries to resume tracking so the shift is not lost. Tracking stops for good when you
          clock out.
        </p>
        <p>
          <strong>2.4 What you will see.</strong> While tracking is on, Android shows a notification
          (&ldquo;Shift active. Tracking location in background.&rdquo;) and iPhone shows its blue
          location indicator, so you can always tell tracking is on.
        </p>
        <p>
          <strong>2.5 Depot checks.</strong> The app compares the phone&rsquo;s position with the
          depot locations your employer has set up, for example to show whether you are within range
          of a depot when you clock in.
        </p>
        <p>
          <strong>2.6 Outside a shift.</strong> Every position the app records belongs to a shift.
          The live map shows drivers who are currently clocked in, and your employer&rsquo;s
          administrators can look back at the route of earlier shifts until that data is deleted.
          The app does not collect location outside a shift. Your phone and your other apps may
          collect location under their own settings, which the Tachyo Driver app does not control.
        </p>
      </LegalClause>

      <LegalClause id="accuracy" heading="3. Accuracy & limits">
        <p><strong>3.1 Things outside our control.</strong> Accuracy, continuity and timeliness of location depend on:</p>
        <LegalList>
          <li>signal blockage in tunnels, underground or covered loading bays, large metal buildings and built-up areas;</li>
          <li>phone battery-saving features such as Low Power Mode, Doze and manufacturer memory managers;</li>
          <li>mobile signal and data, including roaming;</li>
          <li>the phone, its operating system and its settings; and</li>
          <li>the phone being switched off, out of battery, or the app being force-closed.</li>
        </LegalList>
        <p><strong>3.2 Not a continuous record.</strong> Because positions are sent about every three minutes, a route drawn from them is an approximation. It does not show exact paths, stops or speed between points.</p>
        <p>
          <strong>3.3 Tachograph takes precedence.</strong> Any driving-time or working-time counter in
          the app is an estimate for convenience. The digital tachograph and driver card are the
          legal record; if they differ, they take precedence under the drivers&rsquo; hours rules.
          Tachyo is not responsible for a drivers&rsquo; hours infringement caused by an inaccurate
          estimate, a lost position or a flat battery.
        </p>
        <p>
          <strong>3.4 Errors.</strong> Location and sensor data can be wrong. An employer must not
          rely on it alone to decide pay or discipline (see Clause 8 and Clause 9 of the Customer
          Terms).
        </p>
      </LegalClause>

      <LegalClause id="features" heading="4. What employers can do with it">
        <p>Depending on the employer&rsquo;s plan and settings, administrators can use location and shift data to:</p>
        <LegalList>
          <li>see clocked-in drivers on a live map and review the journey history of a shift;</li>
          <li>check that a delivery proof, signature, fuel receipt or parking claim was submitted near where it should be;</li>
          <li>receive an alert if a vehicle has been stationary for longer than the employer&rsquo;s idle threshold;</li>
          <li>receive an alert if no location has arrived from a clocked-in driver for longer than the employer&rsquo;s threshold (&ldquo;GPS offline&rdquo;); and</li>
          <li>receive an SOS alert, with your location, if you press SOS in the app.</li>
        </LegalList>
        <p>
          <strong>4.1 Actions the employer can switch on.</strong> The employer can choose what
          happens after an idle or GPS-offline alert. By default it is only an alert. The employer can
          instead choose to deduct the idle or offline stretch from paid hours, and for GPS-offline
          events to end the shift automatically at the last received position after a set time. The
          app can tell you in the app when this happens, if the employer leaves that notice on, and
          you should ask your employer which settings apply to you.
        </p>
        <p>
          <strong>4.2 Human decisions.</strong> These actions follow rules the employer chose; Tachyo
          does not decide to discipline or pay anyone. See the{" "}
          <LegalLink to="driver-privacy">Driver Privacy Notice</LegalLink> for how to ask for a
          review.
        </p>
        <p>
          <strong>4.3 SOS.</strong> SOS notifies your employer&rsquo;s dispatch team and sends your
          location. It does not call the emergency services. In an emergency, call 999.
        </p>
      </LegalClause>

      <LegalClause id="camera" heading="5. Camera, photos & receipts">
        <p><strong>5.1 Only when you choose.</strong> The camera opens only when you tap to take a photograph for a walkaround defect, fuel or AdBlue receipt, dashboard reading, parking receipt or proof of delivery. The app has no background access to the camera, does not record video or audio, and does not use facial recognition. Where you attach an existing picture, the app can read only the picture you choose.</p>
        <p><strong>5.2 What is stored with a photo.</strong> The photograph, the time it was taken or submitted and, for receipts, deliveries and signatures, the phone&rsquo;s location at that moment. Photographs are kept in private storage that only you and your employer&rsquo;s authorised users can open.</p>
        <p><strong>5.3 Receipts.</strong> You type in the litres, cost, vendor and odometer reading for a fuel or AdBlue receipt and attach the photographs; the app does not currently read figures from the photograph automatically. Your employer reviews the claim; a claim not reviewed within 10 hours is approved automatically. Check what you enter, because errors can affect your employer&rsquo;s records.</p>
        <p><strong>5.4 Signatures.</strong> Where a recipient signs on your phone, the app records their first name, last name and drawn signature. Please only ask them to sign for a delivery, and tell them it is kept by your employer.</p>
      </LegalClause>

      <LegalClause id="integrity" heading="6. Integrity & misuse">
        <p><strong>6.1 Your account is personal.</strong> Do not share your PIN or let anyone else use your account or your phone while you are clocked in under your name.</p>
        <p><strong>6.2 Vehicle details.</strong> You are responsible for choosing the right vehicle and trailer when you start a shift.</p>
        <p>
          <strong>6.3 Tampering.</strong> Do not use mock-location or GPS-spoofing tools or try to
          alter the app or its data. The app rejects locations that the phone reports as simulated
          and may stop an action when it detects spoofing. Your employer may treat tampering as
          misconduct, and Tachyo may suspend access in line with the Customer Terms. Rooted or
          jailbroken devices may not work reliably.
        </p>
        <p><strong>6.4 Honest records.</strong> Walkaround checks, receipts and delivery proofs must be genuine and made at the time they describe.</p>
      </LegalClause>

      <LegalClause id="your-controls" heading="7. Your controls">
        <LegalList>
          <li>You can clock out to stop tracking.</li>
          <li>You can withdraw location permission in your phone settings. The app may warn you, may be unable to start or continue a shift, and your employer may see that tracking stopped.</li>
          <li>You can ask your employer to see, correct or delete your data, and you can ask the app to delete your account (<LegalLink to="delete-account">Delete Your Account</LegalLink>).</li>
          <li>You can ask us a question about the app at <MailLink to="privacy" />, and you can complain to the Information Commissioner&rsquo;s Office (ico.org.uk).</li>
        </LegalList>
      </LegalClause>

      <LegalClause id="employer" heading="8. Employer responsibilities">
        <p>
          Employers must tell drivers about location monitoring before they use the app, have a lawful
          basis, carry out any required impact assessment, choose pay-related settings lawfully and
          explain them to drivers, and act on alerts. These duties are set out in Clause 8 of the{" "}
          <LegalLink to="terms">Customer Terms</LegalLink> and Clause 8 of the{" "}
          <LegalLink to="dpa">Data Processing Addendum</LegalLink>.
        </p>
      </LegalClause>
    </LegalPortalShell>
  );
}

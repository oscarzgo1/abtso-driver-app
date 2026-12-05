# Tachyo Driver - Google Play submission pack

Package: `com.tachyo.driver` - Version 1.0.0 (1) - minSdk 26 - App name: **Tachyo Driver**
Developer / data controller: Tachyo LTD (UK) - Contact: hello@tachyo.co.uk
Items marked **TODO** need your input or a decision before you submit.

---

## 1. Store listing

**Short description (80 max)**
Clock in, log shifts, report defects and keep your fleet manager updated.

**Full description**
Tachyo Driver is the driver's companion to the Tachyo fleet management platform. It is for drivers whose employer has set up a Tachyo account. You cannot sign up on your own; your manager gives you a company code and an activation code.

- Clock in and out and see your shift history and rota
- Daily walkaround and defect reports with photos
- Fuel and receipt capture
- Live shift tracking, so your manager knows where the vehicle is during your shift only
- Clear notices if tracking stops, so your pay is never paused without you knowing

Location is used only while you are clocked in to a shift.

**Category:** Business (alternative: Maps & Navigation - not recommended) - **Tags:** fleet, logistics
**Contact:** email hello@tachyo.co.uk - website https://tachyo.co.uk
**Privacy policy URL:** https://tachyo.co.uk/legal/privacy (live page exists in `marketing_site/app/legal/privacy`) - **TODO** confirm it is deployed and publicly reachable without login.

Graphics **TODO**: 512x512 icon, 1024x500 feature graphic, 2-8 phone screenshots (login, home/clock-in, shift, defect report, rota).

---

## 2. App access (reviewers need to log in)

The app is invite-only. Google requires working credentials.

**TODO - create a dedicated review account and paste it into Play Console > App content > App access:**
- Company code: `<review org code>`
- Username / driver ID: `<review driver id>`
- PIN: `<6-digit PIN>`
- Note: "Tracking only starts after clock-in. Please allow location 'all the time' when prompted."

Recommendation: do **not** use `azorr_sec` (your live org with DEMO.* data). Make a separate review org so reviewers can't touch real data. The account must stay active while the app is under review and after.

---

## 3. Content & policy declarations

| Section | Answer |
|---|---|
| Ads | No ads |
| Target audience | 18+ only (employee tool) - not designed for children |
| Content rating (IARC) | Utility / productivity; no violence, sexual, gambling, UGC sharing between users. Expect "Everyone". Answer "shares user location" = **Yes** if asked. |
| News app / Government / Health / Financial features | No / No / No / No |
| COVID, gambling, etc. | No |
| Account creation | Yes (invite-only, created by employer) |
| **Account deletion** | In-app: login screen > "Request Account Deletion" (`account_deletion_dialog.dart`, RPCs `request_account_deletion` / `_public`). **TODO** Play also needs a **web URL** for deletion requests. Point it to a page on tachyo.co.uk, e.g. `/legal/privacy#rights` or a new `/delete-account` page that explains the process and the retention exceptions (privacy policy cl. 8.4), and give hello@tachyo.co.uk as fallback. |

---

## 4. Data safety form

Data is encrypted in transit (HTTPS to Supabase, AWS London eu-west-2). Users can request deletion. Data is **not sold**, **not used for ads**. Data is shared with the employer (their own controller) and Supabase (processor) - processors are not counted as "sharing" if used only to run the service.

| Data type | Collected | Shared | Purpose | Optional? |
|---|---|---|---|---|
| Precise location | Yes | No (processor only) | App functionality (shift tracking, route record, idle/no-GPS alerts) | Required to clock in |
| Approximate location | Yes (same signal) | No | App functionality | Required |
| Name | Yes | No | App functionality, account management | Required |
| User IDs (driver ID, org) | Yes | No | App functionality, account management | Required |
| Email / phone | **TODO** only if the driver profile stores them - confirm against `drivers` table | No | Account management | - |
| Photos | Yes (defect + fuel receipt photos) | No | App functionality | Optional per report |
| Device or other IDs / diagnostics | Yes (model, OS, battery %, permission state - privacy policy s.3) | No | App functionality, analytics of tracking health | Required |
| Financial info (pay / rates) | Yes - computed pay/shift values shown to the driver | No | App functionality | - |
| Crash logs | **TODO** - the privacy policy mentions "telemetry crash reports"; the app has no Crashlytics/Sentry in `pubspec.yaml`, so answer **No** unless you add one |

Data handling answers: encrypted in transit = **Yes**; deletion request mechanism = **Yes** (URL above).
Background location is collected **only during an active shift** (privacy policy 5.2(c)).

---

## 5. Permissions declarations (the usual rejection points)

Declared in `AndroidManifest.xml`:

### 5a. `ACCESS_BACKGROUND_LOCATION` - Play Console > App content > Sensitive permissions > Location
**Core functionality statement:**
"Tachyo Driver lets a fleet employer record a driver's working time and route. While the driver is clocked in, the app records the vehicle's position every 3 minutes, even when the screen is off or another app (e.g. navigation) is in the foreground. This is needed to verify working hours and pay, to alert the manager if the driver has stopped or tracking has failed, and to keep a route record. Tracking starts only on clock-in and stops on clock-out. A persistent notification is shown while tracking."

**Demo video (required, YouTube unlisted, max ~30s) - TODO record on a real Android phone:**
1. Open app, log in, show the in-app disclosure (see gap below).
2. Tap clock-in, accept the system location dialog, choose "Allow all the time".
3. Show the persistent tracking notification.
4. Press Home / open another app, show the notification still present.
5. Clock out, notification disappears.

### 5b. `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_LOCATION` (service type `location`)
"A foreground service of type location keeps recording the driver's position during an active shift while the app is in the background. It shows a persistent notification and stops at clock-out." Include the same video.

### 5c. `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` - **high rejection risk**
Play restricts this to apps where battery exemption is core function. Justification: "Without exemption Android suspends the tracking service during a shift; the app's core purpose (verifying a driver's shift route and detecting a stopped tracker) fails. The app asks the user to exempt it only when clocking in." If you want to remove the risk, the alternative is to drop the permission and send the user to the system battery settings screen instead (`ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS`), which needs no declaration. **TODO decide.**

### 5d. Other permissions (no form, but expect questions)
`CAMERA` (defect/receipt photos, on tap only), `POST_NOTIFICATIONS` (tracking-stopped and idle warnings), `RECEIVE_BOOT_COMPLETED` (reschedules the "tracking stopped" notification after reboot), `WAKE_LOCK`, `INTERNET`, `ACCESS_FINE/COARSE_LOCATION`.

---

## 6. GAP to fix before submitting: prominent in-app disclosure

Google requires an in-app screen shown **before** the system location prompt that says (a) location is collected in the background / when the app is closed or not in use, (b) what for, and has an explicit accept button. Currently:
- The only pre-prompt screen is `tracking_setup_sheet.dart` ("Keep Tachyo tracking"). It does not state that location is collected when the app is closed, and the permission is requested earlier by `LocationService` (`Geolocator.requestPermission()`, `location_service.dart:23`) / `shift_provider.dart:901`.
- Without a compliant disclosure this is the most likely reason for rejection.

**Suggested text (title + body + buttons "Agree" / "No thanks"):**
> **Location during your shift**
> Tachyo collects your location **in the background, even when the app is closed or not in use**, from clock-in until clock-out. This lets your employer verify your working hours and route and warns you if tracking stops. Your location is not collected outside a shift.

It must appear before the system dialog and re-appear if permission is not granted. I have **not** changed code (per your batch-release rule); tell me when to add it and I'll make it part of the next build.

---

## 7. Release setup checklist

- [ ] **Signing:** no keystore/`key.properties` exists locally, so the CI (Step 7 "Build signed App Bundle") must hold the upload key. Confirm Play App Signing is enabled and the CI signing key is the **upload** key.
- [ ] Build an **AAB** (`bundleRelease`) - not APK - for Play. The ktlint Gradle fix was pushed (f328bae); confirm the CI build now passes.
- [ ] `targetSdk` follows `flutter.targetSdkVersion` - must meet Play's current requirement (check the Flutter version used by CI).
- [ ] Version `1.0.0+1` is fine for the first upload; increase `+N` for each later upload.
- [ ] **New personal developer accounts:** closed testing with 12+ testers for 14 days is required before production access (organisation accounts are exempt). Check which account type you have.
- [ ] Add testers/internal testing track first (fastest path to a download link).
- [ ] Org account: provide D-U-N-S number and a verified developer address/phone if prompted.
- [ ] Tracking pings: the iOS background-ping fix is separate; Android uses the `location` foreground service.

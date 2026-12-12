# CAPTAIN AHMED — Travel, Visa & C.G.T Institute

Public site + hidden admin dashboard (HTML/CSS/vanilla JS modules, Firebase).

## Structure
- `index.html`, `css/`, `js/`, `translations/` — public site (3 languages: Badini default, Arabic, English; RTL/LTR; no reload)
- `ca-09d50d12c310/` — **hidden admin dashboard** (not linked anywhere, noindex, no-store). Admin texts: `translations/*.admin.js`
- `services/` — Firebase init, offers/bookings/messages access, visa lookup client
- `security/firestore.rules`, `security/storage.rules`
- `backend/functions/` — `trackVisa` (public, code + phone, rate limited) and admin functions `saveVisa`, `bulkVisaStatus`, `deleteVisa`, `listStaff`, `createStaff`, `updateStaff`
- `firebase.json`, `.env.example`

## How the owner and admins get in
1. Open `https://YOUR-DOMAIN/ca-09d50d12c310/` — it looks like a plain 404 page.
2. Click the small (c) mark **5 times quickly** — the sign-in form appears.
3. Sign in with email + password. Only accounts with an `owner` or `admin` role get through; anyone else is signed out immediately.

**Change the folder name to your own secret** (rename the folder AND the `source` of the second header rule in `firebase.json`). Never put the URL on the public site or in robots.txt.
The hidden URL and knock only make the door hard to find. Real protection is the role claims, Firestore/Storage rules and Cloud Functions. Use long unique passwords and turn on 2-step verification (MFA) for the owner account in Firebase Auth.
Sessions end when the tab closes or after 30 idle minutes. After 5 wrong attempts the form locks for 5 minutes (on top of Firebase's own throttling).

## Roles
- **owner** — everything, including creating admins, choosing their permissions, disabling them, deleting records, reading the audit log. The owner role can only be set with `scripts/set-owner.js`; the dashboard can never create or change an owner.
- **admin** — only the sections granted by the owner (`offers`, `bookings`, `visas`, `messages`). Cannot delete bookings/messages/visas, cannot manage admins.
- Permission changes made through functions are checked live. Direct Firestore access follows the token, so a removed permission can take up to 1 hour to expire in the browser unless the admin is disabled (which also revokes their refresh tokens).

## Deploy (order matters)
1. Firebase console → Authentication → Settings → User actions: **turn off "Enable create (sign-up)"**. Keep Email/Password enabled.
2. `cd backend/functions && npm install`
3. `firebase deploy --only functions`
4. Create your account in Authentication (Users → Add user), then `node scripts/set-owner.js you@example.com` (needs `GOOGLE_APPLICATION_CREDENTIALS`)
5. **Old visa files**: open each in the dashboard (Visas → Edit), add the customer's phone number and save. Lookups fail for files without a phone, on purpose.
6. `firebase deploy --only firestore:rules,storage`  (the old rules are replaced; clients can no longer write `visas` or read it directly)
7. `firebase deploy --only hosting`
Run locally with `npx serve .` (ES modules need http).

## Visa tracking
Customers need the private code AND the phone number on the file. Only status, visa type, public note and (when it really exists) the last-update date are returned. Codes are generated server-side (`CA-` + 6 characters, no look-alike letters). Phone-number OTP by SMS is not included: it needs an SMS provider and Firebase's paid plan.

## Not done yet
Coupons, C.G.T teachers/students records, the language exam (still only in the old file), App Check, CSP header, backup/restore plan, auto-translation checks by a native reader.

## Verification status
Only syntax checks and translation-key checks were run (all JS files parse; ku/ar/en have identical key sets). Nothing has run against the real Firebase project: test sign-in, each dashboard section, the rules and the functions on a staging project before going live.

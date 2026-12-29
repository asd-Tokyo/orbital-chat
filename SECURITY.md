# ORBITAL r17 security, moderation and retention

ORBITAL is a public prototype, not a private messaging or supervised classroom service. Use a non-identifying alias. Do not submit real names, school names, addresses, contact details or other personal information. Messages are rendered as plain text.

## Accounts and access
- The independent Firebase Spark project uses anonymous authentication for public participation, and a dedicated email/password administrator account. Administrator authorization requires both the designated UID and the password sign-in provider; it is not a client-side password comparison. The admin page uses a separate named Firebase app with in-memory authentication. No password is contained in source or persisted by the app.
- Before online registration the client records explicit r17 consent. Existing clients without consent are denied registration and sends; their own cleanup remains allowed. Count-only preview and fully offline preview are separate from chat.
- The 19 valid room IDs are independent. Same-room membership expires after 45 seconds; the client renews every 12 seconds. Presence and live message collections use bounded indexed queries (100 records). Individual public history slots 0–19 are separately readable only by current same-room members for the latest 10 minutes. Expired slots are denied even to custom clients, but may remain physically stored until overwritten.
- The administrator can close/reopen online entry or block a current anonymous session ID. Server rules deny affected registration, updates, room reads and sends. Active clients observe the control and exit; reopening requires a fresh user action. This is not a permanent identity ban: a new anonymous identity can circumvent it. There is no automatic abuse classifier or continuous monitoring.

## Moderation archive
- On an explicitly consenting online send, a single RTDB multi-location update atomically writes the live message, a new admin-only archive record and the consenting sender's monotonic last-send timestamp. Rules cross-check the merged state, exact server timestamp, authenticated UID, name/presence, room, message text, identifier and rate; archive records cannot be edited by anonymous callers or by the administrator. Authorized administrator deletion is allowed. This is not a guarantee of externally verifiable forensic evidence.
- Archive fields: nickname, anonymous session UID, room ID, server timestamp and message text. IP addresses, device fingerprints, audio, and external AI uploads are not recorded by this app. A trusted backend would be required to collect reliable client IP information; service infrastructure may have its own network logs.
- The archive is managed for moderation purposes. Thirty days is a manual management/deletion target, NOT a server TTL. The admin page defaults to recent 30-day search, supports selected or expired record deletion with confirmation, and file-local pseudonymized export. Text may itself contain identifiers; the operator must review and redact any exported material before using external tools. No automatic AI upload.
- Consent/rate metadata and blocked UID records contain version/timestamps but no message text. They can be removed by the authorized administrator after they are no longer needed via Firebase console; archive purge does not implicitly delete these records. Do not erase rate metadata while a session is active.
- Backups and exported files are separately controlled by the operator; remove unnecessary exports securely. There is no automated deletion while the service is inactive.

## Deployment / tests
Apply the r17 database rules and matching frontend together; the old clients must reload and consent. Enable Anonymous and Email/Password providers; create the designated admin account in Firebase without storing password in code. Do not weaken rules to fix deployment errors.

Offline: `node security-static.test.mjs` (889 assertions), `node room-history-rules.test.mjs` (451), `node moderation-rules.test.mjs` (67), `node room-history.test.mjs`, `node network-smoke.test.mjs`, `node station-moderation-ui.test.mjs`, `node admin.test.mjs`, `node admin-ui.test.mjs`. These are simulated rules/SDK/UI tests, not actual Firebase engine validation.

`security-emulator.test.mjs` has been updated for r17 consent and atomic archive, but must be run against a local Firebase RTDB emulator before claiming emulator verification. It refuses to run without FIREBASE_DATABASE_EMULATOR_HOST:

```sh
npm install --no-save @firebase/rules-unit-testing firebase
FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node security-emulator.test.mjs
```

After production deployment, verify an approved small test: anonymous entry/consent, one atomic test send, archive view by moderator but not anonymous visitor, block/reopen, emergency shutdown with active clients, cleanup, expiry and export. Never include student information in test messages.

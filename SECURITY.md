# ORBITAL data handling and deployment

ORBITAL is a prototype public chat station, not a private messaging or supervised classroom service. Anyone with access can join its fixed rooms. Use a non-identifying alias; do not submit real names, school names, addresses, face images, contact details, or private information. Messages must be rendered as plain text.

- The dedicated Firebase project uses Anonymous Authentication, Realtime Database and the Spark plan. Do not reuse a project containing student data or loosen the database rules.
- The root is deny-by-default. An authenticated anonymous user can write only their own membership, location and latest-message records. The nineteen valid room IDs are `plaza`, `room1`–`room6`, and their twelve `a`/`b` annex IDs. Each is an independent chat scope. r10 draft rules must be applied together with the matching client before enabling online r10 annexes; older clients remain compatible. No production rule change is made by this source package.
- A room membership expires after 45 seconds unless renewed. The ordinary client renews every 12 seconds and requires successful disconnect cleanup registration before chat. The rules accept only same-room bounded reads ordered by `at`, with at most 100 records per collection.
- The server accepts a nickname of at most 24 characters; one of thirty-seven explicit integer avatar IDs (0–36; existing 0–16 unchanged); coordinates ±100, yaw ±10, and timestamps within the specified server window. Chat is limited to 160 characters, requires recent presence, and normally cannot overwrite that user's latest message faster than once per second.
- Each room stores only each connected user's latest message, rather than a permanent transcript. The client clears local chat on room change and registers disconnect deletion for presence, message and membership. Failed/disrupted cleanup, modified clients and service failures can leave records behind. Firebase does not supply automatic expiry/deletion in this design.
- The rate limit is not a comprehensive abuse-prevention system: deliberate delete/recreate, room re-entry, or fresh anonymous accounts can circumvent it. No moderator service, reliable identity, private room guarantee, or automated content classification is provided. The nearby view is a client-side display filter, not a confidentiality boundary.
- Treat the system as an optional demonstration for supervised use only. Establish suitable monitoring and deletion procedures before making it broadly available. Public aliases/messages may be visible to other room participants; refrain from collecting personally identifiable or educational records.

## Tests

`node security-static.test.mjs` evaluates the actual expressions against a local snapshot stand-in (81 logic checks; it is not an emulator).

`security-emulator.test.mjs` was run against Firebase Database Emulator 4.11.2 using Firebase CLI 14.20.0 and OpenJDK 21, passing 113 access/validation/disconnect-cleanup tests for all 17 avatar IDs; ID 17 and fractional IDs were rejected. These tests use only a `demo-orbital-rules` emulator project, not production. Install the Firebase testing SDKs and run against an already running local RTDB emulator:

```sh
npm install --no-save @firebase/rules-unit-testing firebase
FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node security-emulator.test.mjs
```

Production Rules and Anonymous Authentication must still be verified after deployment. Do not run these tests against production.

# Phase 2B Paw Pass recovery

## Local demo

This phase wires recovery to the existing Paw Pass screens and the local SQLite demonstration API. It does not create a Cloudflare database or change the hosted site.

Start the loopback-only demo from the repository root in PowerShell. Keep the same process secret while reusing the local demo database.

```powershell
if (-not $env:PAW_DEMO_PEPPER) {
    $env:PAW_DEMO_PEPPER = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
}
node .\scripts\phase2a-demo.mjs
```

Open `http://localhost:8789/?cloud-test=1`. Use a made-up nickname and account name for this local demo.

1. Choose **Get Started**, enter a username and four-digit PIN, choose three secret stickers, and create the Paw Pass.
2. Review the card. The PIN is masked. Download the card and keep its one-time recovery code private with a grown-up.
3. Complete setup, reach Level 1, and advance the first story panel. Refresh to confirm the acknowledged checkpoint resumes.
4. Open Settings → **View & Save Paw Pass**, re-enter the PIN, and download the card again. If the device-local encrypted card data is missing, the verified flow lets the player choose stickers and issues a replacement recovery code.
5. Log out, choose **Forgot PIN**, enter the username and card code, choose a new PIN and three new stickers, download the replacement card, then return to sign in. Confirm the profile and Level 1 checkpoint remain.
6. To check replacement-device recovery, open the same local origin in a separate browser profile and use the current card code from **Forgot PIN**. The recovery succeeds without the old browser's IndexedDB keys.
7. To check sticker recovery, use the original browser profile where that account's trusted device key was enrolled. Choose **Forgot PIN** → secret stickers, reset the PIN, then sign in again.

The old recovery code is invalid after successful reset. Every account session is revoked. The player must sign in again. If the player loses both the card code and every trusted device, recovery is not possible without another previously established proof. Caregiver-assisted recovery is not implemented, and the UI does not claim it is available. No email address or phone number is collected.

## API and storage

- `POST /api/v1/accounts`: creates a cloud Paw Pass with PIN verifier, sticker verifier, first trusted-device public key, recovery-code verifier, and session. The client generates the 80-bit recovery code with Web Crypto and saves it in the encrypted device vault before sending the enrollment request; the server stores only its verifier.
- `POST /api/v1/accounts/availability`: checks case-insensitive username availability in Step 1. It is debounced by the client, source-rate-limited, and never replaces the authoritative uniqueness check during enrollment.
- `POST /api/v1/sessions`: verifies the PIN proof and updates the trusted-device key for the signed-in browser.
- `POST /api/v1/recovery/challenges` and `POST /api/v1/recovery/verify`: create a short-lived nonce and verify either a card code or sticker sequence plus an ECDSA signature from an enrolled device. Success sets a short-lived, HttpOnly recovery-grant cookie.
- `POST /api/v1/recovery/reset`: atomically consumes the grant, updates the PIN and stickers, rotates the recovery code, replaces trusted-device binding, and revokes sessions. Profile and story rows are preserved.
- `POST /api/v1/me/reauth/challenges` and `POST /api/v1/me/reauth`: re-verify PIN plus device signature before showing a device-local card.
- `POST /api/v1/me/recovery-code`: after the same re-verification, rotates a missing local card code and updates the sticker verifier. The new code is returned once.

`migrations/0002_pawpass_recovery.sql` adds recovery and trusted-device tables/columns. `migrations/0003_recovery_grant_revision.sql` invalidates all grants from an older credential revision after a reset. `migrations/0004_idempotent_enrollment.sql` stores a keyed enrollment-attempt verifier so a retry after a lost response can complete the same enrollment without changing account or recovery credentials. All are additive. The demo SQLite adapter applies unapplied migrations by `PRAGMA user_version`; Wrangler's D1 migration runner uses the versioned SQL files.

The server stores a domain-separated HMAC verifier for the 80-bit code and stickers, never the plaintext values. Challenges store nonce hashes; session and recovery cookies are HttpOnly, Secure, SameSite=Strict, and represented in SQLite only by token digests. The client stores the card code and sticker sequence only as AES-GCM ciphertext in IndexedDB, protected by a non-exportable device-local key; the server re-verifies PIN and device signature before the card is displayed. A successful recovery code reset rotates the code and device binding.

## Tests

Run `npm.cmd test`. The recovery tests use the actual migration SQL through the local SQLite adapter. The Chromium integration test covers signup, the card and PNG, settings re-verification, code recovery after clearing the browser device database, PIN reset, login, local-account isolation, and progress restoration. The test suite does not use remote D1.

Cloudflare D1 deployment and runtime checks remain for a separately approved future step. Do not run the hosted-test instructions in `PHASE2A.md` as part of this local verification.

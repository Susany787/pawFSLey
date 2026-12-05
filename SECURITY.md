# Security Notes — PawFSLey

PawFSLey is a client-side educational web app. Accounts and game progress are stored in browser `localStorage`; the local server only serves static files and does not authenticate users or sync data.

## HTTP security headers

`server.js` sends the headers defined in `js/core/security.js`. Static deployments use [`_headers`](./_headers), which also sets HSTS.

The Content Security Policy restricts scripts to the site, allows inline styles and Google Fonts, and limits fonts, images, media, and connections to the documented sources. Other headers prevent framing, MIME sniffing, and unwanted browser capabilities.

## Input and stored data

- Dynamic text is escaped with `esc()` before it is placed in HTML.
- `sanitizeStoredState` bounds progress values and accepts only known sign IDs, badge IDs, practice modes, theme and language values, and valid profile fields.
- Profile authentication methods are allowlisted (`pawpass`, `email`, and `guest`). Usernames are retained only when they meet Paw Pass rules: 2–16 ASCII letters, digits, underscores, or hyphens.
- These checks help with malformed or corrupted data; they do not prevent a device owner from editing local storage.

## Paw Pass accounts

Paw Pass is local profile protection, not server-side authentication. A player uses a username and 4-digit PIN. Account recovery accepts the player's ordered secret stickers or a generated `PAW-XXX` backup code from the Paw Pass Card. PINs, sticker sequences, and backup codes are stored as salted SHA-256 hashes. The recovery vault encrypts the sticker sequence and backup code with AES-GCM using a key derived from the PIN and account salt.

Login, vault unlock, sticker recovery, and backup-code recovery each track failures in a separate per-username local-storage bucket. Three failed attempts start a 15-minute lockout for that operation. Correct attempts are refused while the relevant lockout is active; successful login, vault unlock, or recovery clears that operation's failure count. Unknown usernames are also counted for login and recovery attempts.

Hash comparisons use a constant-time comparison helper, and unknown login/recovery usernames perform a dummy hash. Because this logic runs in the browser, someone with control of the browser can change the clock or local storage to bypass lockouts.

## Local server

- Dotfiles, path traversal, backslashes, null bytes, server source, package metadata, documentation, hosting configuration, tests, and `node_modules` are blocked.
- Static content permits only `GET` and `HEAD`; other methods receive `405` with an `Allow` header.
- Invalid percent encoding receives `400`, missing assets receive `404`, and unexpected server errors return a generic page without a stack trace.
- The server has no application API endpoint. It has no npm runtime dependencies.

## Known limitations

- Accounts, progress, and lockout state are stored in one browser and are not synced. Local storage and browser-side timers are not trusted enforcement boundaries.
- A 4-digit PIN has only 10,000 combinations. Secrets use one round of SHA-256 without a slow key-derivation function, so someone with the stored hashes can attempt offline guessing.
- Backup codes have a small search space (`PAW-` plus three characters). The per-username lockout slows guesses through the app, but cannot prevent offline analysis or local-storage tampering.
- The CSP permits inline styles for the existing UI. Google Fonts are loaded for typography.

## Verification

Run `npm test` to execute the Node.js tests. The security tests cover headers, blocked paths, method checks, escaping, and profile/state sanitization. Paw Pass tests cover account creation, secret hashing, login and recovery lockouts, backup recovery, and the encrypted vault.

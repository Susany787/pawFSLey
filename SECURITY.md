# Security Implementation — PawFSLey

PawFSLey is designed as a **zero-dependency, privacy-first children's educational web application** with defense-in-depth protections aligned with **OWASP Top 10** best practices.

## 1. HTTP Security Headers (`server.js` & `_headers`)

Every response served by the Node.js server (`server.js`) and static edge hosts (Cloudflare Pages / Netlify via `_headers`) includes:

| Header | Policy | Threat Mitigated |
| --- | --- | --- |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'` | Blocks XSS, unauthorized inline script execution, code injection, and clickjacking |
| `X-Frame-Options` | `DENY` | Prevents clickjacking / UI redressing inside third-party `<iframe>`s |
| `X-Content-Type-Options` | `nosniff` | Prevents MIME-type confusion / drive-by script execution |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Limits referrer leakage on outbound navigation |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` | Disables sensitive browser hardware APIs not required by the app |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isolates browsing context from cross-origin popups |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` (production `_headers`) | Enforces HTTPS on deployed hosts |

## 2. XSS Prevention & Output Encoding (`js/core/html.js`, `js/core/security.js`)

- **Strict CSP (`script-src 'self'`):** Zero inline `<script>` blocks and zero inline `on*=` event handlers anywhere in the codebase.
- **Contextual HTML Escaping:** All dynamic user data (nicknames, route params, HTTP error messages, i18n text) is passed through `esc()` (`&`, `<`, `>`, `"`, `'`) before DOM interpolation.
- **Safe URL Validation:** `safeExternalUrl()` rejects dangerous protocols (`javascript:`, `data:`, `vbscript:`) and protocol-relative open redirects (`//evil.example`).

## 3. Input Validation & Tamper-Resistant State (`js/core/security.js`, `js/core/store.js`)

- **Profile Sanitization (`sanitizeProfile`):** Strips ASCII control characters, normalizes whitespace, caps nicknames to 16 characters, validates email syntax, and enforces strict allowlists for `gender`, `mode`, and `authMethod`.
- **Storage Schema Validation (`sanitizeStoredState`):** Rebuilds loaded `localStorage` data into a clean object using allowlisted fields—mitigating **prototype pollution** (`__proto__`, `constructor`) and clamping out-of-range `hearts` (`0–5`), `completedLevels` (`1–10`), `badges`, `theme`, and `lang`.

## 4. Server Hardening (`server.js`)

- **Path Traversal & Sensitive File Blocking (`isBlockedPath`):** Blocks `..`, null bytes (`\0`), backslashes, dotfiles (`/.git`, `/.env`, `/.wrangler`, `/.vscode`), and non-public files (`/server.js`, `/package.json`, `/tests/`, `/node_modules/`) with HTTP `403 Forbidden`.
- **HTTP Method Enforcement:** Only allows `GET`/`HEAD` for static pages and `GET`/`HEAD`/`POST` for `/api/status`; all other verbs return `405 Method Not Allowed` with an explicit `Allow` header.
- **Malformed URI Handling:** Catches invalid percent-encoding cleanly with `400 Bad Request` rather than leaking stack traces.
- **API Rate Limiting (`createRateLimiter`):** Protects `/api/status` with a per-IP sliding window (`60 req / 60s`), returning `429 Too Many Requests` and `Retry-After`.
- **Zero Third-Party Runtime Dependencies:** Eliminates supply-chain risk from external npm packages.

## 5. Verification

Run the automated security and game-logic test suite:

```sh
npm test
```

Inspect `tests/security.test.js` for live HTTP header checks, path-traversal/dotfile attack tests, method-enforcement tests, rate-limiter tests, XSS escaping tests, and prototype-pollution state tests.

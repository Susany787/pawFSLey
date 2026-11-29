# PawFSLey: An FSL Adventure

An interactive story-driven web game for kids aged 7–11 to learn **Filipino Sign Language (FSL)** while following paw prints across 10 Filipino neighborhood stops to reunite with Parsley the puppy.

Built with **pure HTML, CSS, and Vanilla JavaScript (ES Modules)** — **zero third-party runtime dependencies**, responsive across Mobile, Tablet, Laptop, and Desktop, and hardened with OWASP security controls.

## Key Features

- **Interactive Prologue & Story Adventure:** 10 sequential story stops (Home, School, Playground, Karinderya, Beach, Zoo, Farm, Clinic, Town Plaza, Fiesta) teaching **50 Filipino Sign Language (FSL) signs**.
- **Pure-CSS Cel-Shaded Design System:** Custom matte 2-tone scrapbook UI (`css/cozy-ui.css`) with strong visual hierarchy, responsive breakpoints (`390px`–`1440px+`), and zero cropped UI assets.
- **Paw Trail Interactive Map:** Visual trail progression with completed/available/locked paw stops, Explorer Field Card preview, and live session goals.
- **Practice Arcade & Daily Quests:** 4 heart-free mini-games (*Name the Sign*, *Sign Selection*, *Match Pairs*, *Build a Conversation*) plus a 7-day activity streak tracker.
- **Storybook Sign Library:** Collectible illustrated FSL workbooks that unlock as players progress, complete with sign flashcards and gold completion stamps.
- **Badges & Rewards Cabinet:** 10 Place Pins + 3 Story Honors celebrating milestones.
- **Accessibility & Localization:** Bilingual **English / Tagalog** toggle, **Light / Dark mode**, heart cooldown system (5 hearts + 3-minute refill), Web Audio sound effects, and keyboard navigation.

## Security Implementation

PawFSLey enforces defense-in-depth security controls documented in [`SECURITY.md`](./SECURITY.md) and verified by automated tests in [`tests/security.test.js`](./tests/security.test.js):

- **OWASP HTTP Security Headers** (`server.js` & production [`_headers`](./_headers)): Strict `Content-Security-Policy` (`script-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and `HSTS`.
- **XSS Protection:** Zero inline `<script>` tags or `on*=` handlers; all dynamic text escaped via `esc()`.
- **Tamper-Resistant Client State:** `localStorage` hydration validates schemas, clamps out-of-range values, sanitizes player nicknames, and blocks prototype pollution (`__proto__`).
- **Server Hardening:** Path-traversal & dotfile/source blocking (`/.git`, `/server.js`, `/package.json`, `/tests/` → `403`), HTTP method allowlisting (`405`), malformed URI handling (`400`), and sliding-window rate limiting on `/api/status` (`429`).

## Project Structure

```text
pawfsley-fsl-adventure/
├── index.html                  # App entry point
├── server.js                   # Hardened zero-dependency Node.js server + /api/status
├── _headers                    # Production OWASP security headers (Cloudflare Pages / Netlify)
├── netlify.toml                # Static SPA hosting configuration
├── SECURITY.md                 # Security controls & verification guide
├── assets/                     # Optimized artwork (only active runtime media — zero unused files)
│   ├── map/buttons/            # Paw trail state sprites
│   └── ui/                     # Badges, Home, Library, Map, Places, and Practice artwork
├── css/
│   ├── tokens.css              # Light & Dark palette tokens, shadows, motion
│   ├── base.css                # Typography, patterns, accessible defaults
│   ├── layout.css              # Responsive shell, sidebar, mobile/tablet/desktop grids
│   ├── components.css          # Gameplay modals, quizzes, hearts, HTTP error cards
│   └── cozy-ui.css             # Pure-CSS matte 2-tone cel-shaded UI design system
├── js/
│   ├── main.js                 # App boot, router dispatch, 1s cooldown tick
│   ├── core/                   # Security, store, rules, questions, router, sound, HTTP status
│   ├── data/                   # Clean asset registry, 10 levels / 50 signs, EN/TL i18n
│   ├── components/             # AppShell, GameFrame, SignVideo, Quiz/Story/Clue phases
│   └── pages/                  # Welcome, Setup, Home, Map, Level, Practice, Library, Badges, Settings, Help
└── tests/                      # Automated unit & security tests (`node --test`)
```

## Git Branching Strategy

| Branch | Purpose |
| --- | --- |
| `main` | Production-ready release branch deployed to live hosting |
| `staging` | Integration branch for QA & responsive verification before release |
| `feature/design-system` | Pure-CSS matte 2-tone cel-shaded UI & responsive layout system |
| `feature/home-dashboard` | Home scrapbook postcard, badges pinboard, daily quest & sign of the day |
| `feature/paw-trail-map` | Interactive Paw Trail map, Explorer Field Card & session goals |
| `feature/practice-arcade` | Daily Quest clipboard, weekly streak calendar, 5-segment HUD & 4 practice modes |
| `feature/gameplay` | 4-pill Story/Lesson/Quiz/Clue stepper, no-skip first-play Story, Lesson flashcards, Clue, Hearts Recharging & Level Done |
| `feature/storybook-library` | Wooden bookshelf, gold-rivet bookplates & stitched pagination |
| `feature/badges-rewards` | Place Pins & Story Honors collection cabinet |
| `feature/security-and-hosting` | OWASP security headers, state sanitization, server hardening, tests & hosting config |

## Running Locally & Testing

```sh
# Start hardened local server (defaults to http://localhost:8080)
npm start

# Run all 25 automated unit & security tests
npm test
```

## Deploying Live (Free Hosting)

Because PawFSLey uses zero build tools and ships with [`_headers`](./_headers) and [`netlify.toml`](./netlify.toml), it deploys in under 60 seconds:

1. **Cloudflare Pages (Recommended — full security headers via `_headers`):**
   Connect your GitHub repo → Framework preset: `None` → Build command: *(empty)* → Output directory: `.` → Deploy.
2. **Netlify (full security headers via `_headers` + `netlify.toml`):**
   Import from GitHub → Publish directory: `.` → Deploy.
3. **GitHub Pages:**
   Repository **Settings → Pages → Source: Deploy from branch (`main` / root `/`)**.

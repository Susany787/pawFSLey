# PawFSLey: An FSL Adventure

An interactive story-driven web game for kids aged 7–11 to learn **Filipino Sign Language (FSL)** while following paw prints across 10 Filipino neighborhood stops to reunite with Parsley the puppy.

Built with **plain HTML, CSS, and Vanilla JavaScript (ES Modules)**: no framework, no build step, and no npm dependencies.

## Team & Course

| | |
| --- | --- |
| **Section** | CS 3103 |
| **Members** | `[Member 1]`, `[Member 2]`, `[Member 3]` |
| **Course** | IT 321 - HUMAN COMPUTER INTERACTION / IT 314 - WEB SYSTEMS AND TECHNOLOGY |
| **School** | Batangas State University — College of Informatics and Computing Sciences |

## Key Features

- **Story adventure:** 10 stops, each with a comic story, FSL lessons, a quiz, and a clue to the next place.
- **159 FSL signs:** 169 sign videos, including alternate variations, with Replay and Slow motion.
- **Paw Pass accounts:** local profiles protected by a 4-digit PIN, with sticker and backup-code recovery.
- **Practice arcade:** four heart-free practice modes, a Daily Quest checklist, and a weekly streak calendar.
- **Hearts:** 5 hearts; one heart regenerates every 3 minutes until full.
- **Paw Trail map, Sign Library, and Badges:** track progress, revisit signs, and collect 13 badges.
- **Settings & accessibility:** English / Tagalog, Light / Dark mode, sound effects, and keyboard shortcuts.

## Architecture

PawFSLey is a **client-side Single Page Application (SPA)**. All game logic runs in the browser. For local use it is served by a small **zero-dependency Node.js static server** (`server.js`); it can also be served by any static host. There is no database and no front-end framework.

```text
Browser (Vanilla JS ES Modules)
├─ Presentation → css/, js/components/, js/pages/
│                 screens, comic reader, quiz UI, widgets
├─ Application  → js/core/
│                 router, store, game rules, quiz builder, Paw Pass auth, sanitizers, sound
├─ Data         → js/data/, assets/
│                 10 levels, 159 signs, comic panels, EN/TL text, images, videos
└─ Persistence  → localStorage
                  per-account progress, Paw Pass accounts, encrypted recovery vault
        │  HTTP
Server → server.js (Node.js) or a static host using _headers / netlify.toml
         static files, video byte-range streaming, security headers
```

**How it fits together**

- **Routing:** a hash-based router (`js/core/router.js`, URLs like `#/home`, `#/level/3`). `js/main.js` matches the route, checks that a player profile exists, and mounts the page. It also accepts clean paths and GitHub Pages sub-paths.
- **Rendering:** each page is a `mount…Page(root)` function that builds HTML from template strings and escapes dynamic text with `esc()`. There is no virtual DOM.
- **State:** `js/core/store.js` is a small observable store (`getGame`, `actions`, `subscribe`). It saves one game state per Paw Pass account in `localStorage` and validates it with `sanitizeStoredState` when loading.
- **Game rules:** `js/core/rules.js` and `js/core/questions.js` hold pure functions (hearts timer, streaks, quiz picking, unlocking). They have no DOM code, so they are unit tested directly.
- **Content as data:** levels, signs, quiz groups, and badges live in `js/data/content.js`, with comic panels in `comicPanels.js` and text in `i18n.js`.
- **Authentication:** Paw Pass creates local accounts with a username and PIN. Players can recover access with their secret sticker sequence or a backup code from their Paw Pass Card.
- **Server:** the local Node.js server serves static files and video byte ranges, and applies security headers. The game has no application API or backend.
- **External resources:** the only third-party requests are the Google Fonts stylesheet and font files.

**Known limitations**

- Progress and accounts live only in the browser's `localStorage`; nothing syncs across devices.
- The heart timer, streaks, and PIN lockout are enforced in the browser, so someone who edits local storage or the device clock can bypass them.

## Security

Security measures are documented in [`SECURITY.md`](./SECURITY.md) and covered by `tests/security.test.js` and `tests/pawpass.test.js`:

- **Security headers:** Content-Security-Policy, `X-Frame-Options`, `X-Content-Type-Options`, and more, sent by `server.js` and defined for static hosts in [`_headers`](./_headers).
- **XSS prevention:** no inline scripts or `on*=` handlers; dynamic text is escaped with `esc()`.
- **Stored data:** saved game data is validated and sanitized when loaded.
- **Paw Pass:** basic protection for children's local profiles (salted SHA-256 PIN hash, AES-GCM recovery vault, browser-side lockout), not a replacement for server-side authentication.
- **Server:** blocks dotfiles and source files, allows only expected HTTP methods, and returns generic error pages without exposing stack traces.

## Project Structure

```text
pawFSLey/
├── index.html                    # App entry point
├── server.js                     # Zero-dependency Node.js static server
├── _headers                      # Security headers for Cloudflare Pages / Netlify
├── netlify.toml                  # Static SPA hosting configuration
├── SECURITY.md                   # Security notes and known limitations
├── assets/
│   ├── clues/                    # Level clue media
│   ├── comics/                   # Story comic illustrations
│   ├── ui/                       # Badges, Home, Library, Map, Places, Practice artwork
│   ├── videos/                   # FSL sign videos for Levels 1–9
│   └── logo.png and prologue-*.jpg
├── css/
│   ├── tokens.css                # Color tokens (light/dark), shadows, motion
│   ├── base.css                  # Typography and defaults
│   ├── layout.css                # Responsive shell and grids
│   ├── components.css            # Modals, quizzes, hearts, error cards
│   └── pages/                    # One stylesheet per area (home, map, gameplay, practice, ...)
├── js/
│   ├── main.js                   # App boot, route dispatch, heart-timer tick
│   ├── core/                     # router, store, rules, questions, Paw Pass, security, sound
│   ├── data/                     # content, comic panels, i18n, asset registry
│   ├── components/               # AppShell, GameFrame, HeartPill, SignVideo, QuestionView, ...
│   │   └── level/                # Story, Lesson, Quiz, Clue, and Done phases
│   └── pages/                    # Welcome, Setup, Home, Map, Level, Practice, Library, Badges, Settings, Help
└── tests/                        # Node.js test suites (node --test)
```

## Running Locally & Testing

**Requires Node.js 18 or newer** (developed and tested on Node 24; 18 is the minimum for the built-in test runner and `fetch`/`Response`).

```sh
# Start the local server (http://localhost:8080; tries the next port if busy)
npm start

# Run the automated tests (37 at the time of writing)
npm test
```

## Git Branching Strategy

| Branch | Purpose |
| --- | --- |
| `main` | Release branch |
| `staging` | Integration branch for QA before release |
| `feature/design-system` | Shared CSS design system and responsive layout |
| `feature/landing-page` | Welcome screen and Paw Pass sign-up / login / recovery |
| `feature/home-dashboard` | Home dashboard |
| `feature/paw-trail-map` | Paw Trail map |
| `feature/practice-arcade` | Practice modes, Daily Quest, streak calendar |
| `feature/gameplay` | Story / Lesson / Quiz / Clue flow, hearts, sign videos |
| `feature/storybook-library` | Sign Library |
| `feature/badges-rewards` | Badges cabinet |
| `feature/settings` | Settings dashboard and Paw Pass vault |
| `feature/ui-ux-polish` | Typography, layout, and celebration-screen polish |
| `feature/security-and-hosting` | Security headers, sanitizing, server hardening, hosting config |

## Hosting

The project needs no build step. [`_headers`](./_headers) and [`netlify.toml`](./netlify.toml) are ready for Cloudflare Pages or Netlify (build command: empty, publish directory: `.`), and the router also works on GitHub Pages. Account data remains local to the browser on every host.

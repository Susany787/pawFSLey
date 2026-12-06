# PawFSLey: An FSL Adventure

*Learn signs. Make friends. Find Parsley!*  ૮꒰˵• ﻌ •˵꒱ა

Oh no, little Parsley the puppy is missing! Follow the paw prints through 10 Filipino neighborhood stops, from home and school to the playground, the karinderya, the beach and even a Christmas fiesta, and meet friendly faces along the way. Every new friend teaches you a little **Filipino Sign Language (FSL)**: one hello, one smile, one sign at a time. ₊˚⊹ 𐂯

PawFSLey is a story-driven web game made for kids aged 7–11, and for the siblings, parents and friends who want to play along. Ready to help bring Parsley home? ♡

Built with love using **plain HTML, CSS, and Vanilla JavaScript**! ♡

## The Team ૮₍ • ᴥ • ₎ა

<div align="center">⠀⠀⠀
   
*Made with care by three students who love stories, puppies and learning something new together.* 💜

<table>
<tr>
    <th><b>Members</b></th>
    <td>Abril, Rheigne</td>
    <td>Bautista, Angelica</td>
    <td>Estil, Susan</td>
</tr>
<tr>
    <th><b>GitHub Account</b></th>
    <td>🐾 <a href="https://github.com/rainrain-lili">@rainrain-lili</a></td>
    <td>🐾 <a href="https://github.com/AnicaJoy118">@AnicaJoy118</a></td>
    <td>🐾 <a href="https://github.com/Susany787">@Susany787</a></td>
</tr>
</table>

<i> CS 3103  </i>

<i> IT 321 - HUMAN COMPUTER INTERACTION / IT 314 - WEB SYSTEMS AND TECHNOLOGY </i>

<i>Batangas State University — College of Informatics and Computing Sciences </i>

</div>

## Key Features

- 🐾 **Story adventure:** 10 stops, each with a comic story, FSL lessons, a quiz, and a clue that leads to the next place.
- 🤟 **159 FSL signs:** 169 sign videos, including alternate variations, with Replay and Slow motion so you can learn at your own pace.
- 🎟️ **Paw Pass accounts:** your own pass to the adventure! Local profiles protected by a 4-digit PIN, with sticker and backup-code recovery.
- 🎮 **Practice arcade:** four heart-free practice modes, a Daily Quest checklist, and a weekly streak calendar, so mistakes are always okay here.
- ❤️ **Hearts:** 5 hearts keep you going, and one heart comes back every 3 minutes until full.
- 🗺️ **Paw Trail map, Sign Library, and Badges:** follow your progress, revisit your favorite signs, and collect 13 badges.
- ♿ **Settings & accessibility:** Light Mode, English / Tagalog, sound effects, and keyboard shortcuts.

## Architecture

*Curious how it all works? Here's a peek behind the scenes.* 🔍

PawFSLey is a **client-side Single Page Application (SPA)**. All game logic runs in the browser. For local use it is served by a small **zero-dependency Node.js static server** (`server.js`); any static host can also serve it. There is no database and no front-end framework.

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
- **Game rules:** `js/core/rules.js` and `js/core/questions.js` hold pure functions (hearts timer, streaks, quiz picking, unlocking). They contain no DOM code, so we unit-test them directly.
- **Content as data:** levels, signs, quiz groups, and badges live in `js/data/content.js`, with comic panels in `comicPanels.js` and text in `i18n.js`.
- **Authentication:** Paw Pass creates local accounts with a username and PIN. Players can recover access with their secret sticker sequence or a backup code from their Paw Pass Card.
- **Server:** the local Node.js server serves static files and video byte ranges, and applies security headers.
- **External resources:** the only third-party requests are the Google Fonts stylesheet and font files.

**Known limitations**

- Progress and accounts live only in the browser's `localStorage`; nothing syncs across devices.
- The heart timer, streaks, and PIN lockout are enforced in the browser, so someone who edits local storage or the device clock can bypass them.

## Security

*Keeping our little explorers safe.* 🛡️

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
├── _headers                      # Security headers for Hosting
├── netlify.toml                  # Static SPA hosting configuration
├── SECURITY.md                   # Security notes and known limitations
├── assets/
│   ├── clues/                    # Level clue media
│   ├── comics/                   # Story comic illustrations
│   ├── ui/                       # Badges, Home, Library, Map, Places, Practice artwork
│   ├── videos/                   # FSL sign videos
│   └── logo.png and prologue-*.jpg
├── css/
│   ├── tokens.css                # Color tokens, shadows, motion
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

*Want to play on your own computer? It only takes a minute.* 💻

**Requires Node.js 18 or newer** (developed and tested on Node 24; 18 is the minimum for the built-in test runner and `fetch`/`Response`).

```sh
# Start the local server (http://localhost:8080; tries the next port if busy)
npm start

# Run the automated tests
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

### Cloudflare Workers Static Assets

Run `npm run build:cloudflare` to generate `dist/cloudflare/`. The command regenerates that directory from the public HTML, favicon, headers, styles, browser JavaScript, and game assets. The packaged HTML sets a root base for direct links such as `/level/2`.

With Wrangler already available, start a local preview:

```sh
wrangler dev --local --config wrangler.jsonc
```

The Worker handles HTTP ranges for lesson and clue videos. Every media request to those paths counts against the Workers Free invocation quota. Check real iOS Safari playback, response headers, and peak media demand on an approved preview before changing production DNS.

Keep the existing HTTPS origin for browser-local Paw Pass records and progress. If the origin must change, agree on a transfer plan before moving players. Keep the Netlify deployment available for rollback during cutover.

---
<div align="center">⠀
<i>Thank you for visiting PawFSLey! Keep signing, keep smiling, and keep following those paw prints.* 🐾💛 ૮˶- ﻌ -˶ა⌒)ᦱ</i>
</div>
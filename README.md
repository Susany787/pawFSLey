<div align="center">
<br/>
  <img src="assets/pawFSLey-header.png" alt="pawFSLey Header" width="1000" />
<br/>
</div>

# PawFSLey: An FSL Adventure ૮꒰˵• ﻌ •˵꒱ა

*Learn signs. Make friends. Find Parsley!* ૮₍ • ᴥ • ₎ა

Oh no, little Parsley the puppy is missing! ૮˶- ﻌ -˶ა Follow the paw prints through 10 Filipino neighborhood stops, from home and school to the playground, the karinderya, the beach and even a Christmas fiesta, and meet friendly faces along the way. Every new friend teaches you a little **Filipino Sign Language (FSL)**: one hello, one smile, one sign at a time. ₊˚⊹ 𐂯

PawFSLey is a story-driven web game made for kids aged 7–11, and for the siblings, parents and friends who want to play along. Ready to help bring Parsley home? ♡ ૮ ˶ᵔ ᵕ ᵔ˶ ა

Built with love using **HTML, CSS, Vanilla JavaScript, Cloudflare Workers, and Cloudflare D1**! ♡

## Play PawFSLey 🐾

*Your little adventure starts here!* ₍ᐢ•ﻌ•ᐢ₎

**Live Website:** [PawFSLey: An FSL Adventure](https://pawfsley-production.susanyestil2005.workers.dev)

**Hosted on:** Cloudflare Workers

## The Team ૮₍ • ᴥ • ₎ა

<div align="center">

*Made with care by three students who love stories, puppies and learning something new together.* 💜 ૮꒰˵• ﻌ •˵꒱ა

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

<i>CS 3103</i>

<i>IT 321 - HUMAN COMPUTER INTERACTION / IT 314 - WEB SYSTEMS AND TECHNOLOGY</i>

<i>Batangas State University — College of Informatics and Computing Sciences</i>

</div>

## Features ૮ ˶ᵔ ᵕ ᵔ˶ ა

*So many fun things to explore!* ₊˚⊹

- 🐾 **Story adventure:** 10 neighborhood stops featuring comic stories, FSL lessons, quizzes, and clues throughout the adventure.
- 🤟 **159 FSL signs:** Learn Filipino Sign Language through video demonstrations with Replay and Slow Motion controls.
- 🎟️ **Paw Pass accounts:** Personalized player accounts protected by a 4-digit PIN, trusted-device authentication, secret stickers, and recovery codes.
- 🎮 **Practice arcade:** Four heart-free practice modes, daily quests, and a weekly streak calendar.
- ❤️ **Hearts:** Five hearts keep you going during quizzes and clue discovery, with one heart restored every three minutes until full. Practice activities do not consume hearts.
- 🗺️ **Paw Trail map, Sign Library, and Badges:** Follow your progress, revisit learned signs, and collect 13 badges.
- ☁️ **Persistent progress:** Player profiles, gameplay progress, learned signs, and achievements are saved in the cloud database.
- ♿ **Settings & accessibility:** English / Tagalog, sound effects, and keyboard shortcuts.

## Technology Stack

| Component | Technology |
| --- | --- |
| Frontend | HTML, CSS, Vanilla JavaScript |
| Backend | Cloudflare Workers (JavaScript) |
| API | REST API |
| Client–Server Communication | Fetch API, HTTPS, JSON |
| Database | Cloudflare D1 (SQLite-based) |
| Hosting | Cloudflare Workers with Static Assets |
| Local Development | Node.js |
| Architecture | Three-tier architecture |
| Version Control | Git and GitHub |

## Architecture

*Curious how it all works? Here's a peek behind the scenes.* 🔍 ૮₍ ˃ ⤙ ˂ ₎ა

PawFSLey is a browser-based Single Page Application (SPA) that follows a **three-tier architecture**, separating the presentation, application, and data layers.

```text
Presentation Layer
Browser — HTML, CSS, Vanilla JavaScript
          │
          │ HTTPS / REST API / JSON
          ▼
Application Layer
Cloudflare Workers
Authentication, validation, gameplay logic,
quiz grading, progress management
          │
          │ D1 database binding / SQL
          ▼
Data Layer
Cloudflare D1
Accounts, profiles, sessions, gameplay progress,
quiz records, learned signs, and activity
```

### How It Fits Together

- **Presentation layer:** Displays the interface, comic stories, FSL videos, quizzes, and interactive gameplay.
- **Application layer:** Handles authenticated API requests, account recovery, gameplay validation, quiz grading, hearts, and progress synchronization.
- **Data layer:** Stores player accounts, profiles, sessions, progress, learned signs, and activity using Cloudflare D1.
- **Static asset delivery:** Cloudflare Workers Static Assets serves the frontend, illustrations, stylesheets, JavaScript, and videos.

### Known Limitations

**Cross-device login is a usability trade-off.** Children aged 7–11 may want to continue playing on a parent's phone, a school computer, or another device. Because Paw Pass uses device-bound authentication, accessing an account on a new device currently requires account recovery using a valid recovery code. Secret sticker recovery requires verification through a trusted device. The cloud database already saves progress persistently, but ordinary cross-device login with only a username and PIN is not currently supported.

## Security

*Keeping our little explorers safe.* 🛡️ ૮⍝• ᴥ •⍝ა

- **HTTPS:** Encrypts communication between the browser and the backend.
- **Authentication:** Device-bound authentication, server-side cryptographic verification of PIN-derived authentication proofs, and rate limiting.
- **Session management:** Secure, HttpOnly, and SameSite=Strict session cookies.
- **Account recovery:** Trusted-device verification for secret sticker recovery and securely generated, single-use recovery codes.
- **Database security:** Parameterized SQL queries and account-level access validation.
- **Input validation:** Server-side validation of user-provided data and gameplay requests.
- **XSS prevention:** Escaping dynamic content and applying a Content Security Policy (CSP).
- **Security headers:** Protection against common browser-based vulnerabilities.
- **Environment isolation:** Separate testing and production environments and databases.
- **Secret management:** Sensitive authentication secrets are stored securely outside the repository and public frontend assets.

## Project Structure

*A little map of our paw prints.* 🐾

```text
pawFSLey/
├── assets/                    # Illustrations, videos, and game assets
│   ├── clues/
│   ├── comics/
│   ├── ui/
│   ├── videos/
│   ├── pawFSLey-header.png
│   ├── pawFSLey-footer.png
│   ├── logo.png
│   └── prologue-p1.jpg through prologue-p4.jpg
├── css/                       # Stylesheets and responsive layouts
├── js/
│   ├── entry.js and main.js    # Environment selection and app startup
│   ├── core/                  # State, routing, authentication, API client
│   ├── data/                  # Game content and translations
│   ├── components/            # Reusable interface components
│   └── pages/                 # Application screens
├── worker/                    # Cloudflare Worker and REST API
├── migrations/                # D1 database migrations
├── scripts/                   # Build and development utilities
├── tests/                     # Automated test suites
├── index.html                 # Application entry point
├── favicon.ico                # Browser icon
├── server.js                  # Local static server
├── package.json               # Project scripts and dependencies
├── package-lock.json           # Locked npm dependency versions
├── wrangler.jsonc             # Cloudflare hosting configuration
├── wrangler.phase2a.jsonc      # Backend test configuration template
├── wrangler.production.jsonc  # Production configuration template
├── netlify.toml                # Netlify static hosting configuration
├── SECURITY.md                # Security documentation
└── README.md                  # Project documentation
```

## Running Locally & Testing

*Want to play on your own computer?* 💻 ૮˶- ﻌ -˶ა

Tested with Node.js v26.13.1 and npm 11.20.0 in the current environment. The project does not declare a minimum Node.js version.

```sh
# Install project dependencies
npm ci

# Start the local static server
npm start

# Run automated tests
npm test
```

The local static server supports browser-local gameplay. Cloud-backed development requires the appropriate backend configuration.

### Cloudflare Builds

```sh
# Build the testing package
npm run build:cloudflare

# Build the production package
npm run build:cloudflare:production
```

Production deployment requires a configured Cloudflare Worker, D1 database binding, applied migrations, and an authentication secret.

## Git Branching Strategy

*Many paws make light work!* ₍ᐢ•ﻌ•ᐢ₎

| Branch | Purpose |
| --- | --- |
| `main` | Stable release branch |
| `staging` | Integration branch for QA before release |
| `feature/landing-page` | Welcome screen and Paw Pass authentication |
| `feature/home-dashboard` | Home dashboard |
| `feature/paw-trail-map` | Paw Trail map |
| `feature/practice-arcade` | Practice modes, daily quests, and streaks |
| `feature/gameplay` | Story, lessons, quizzes, clues, and hearts |
| `feature/storybook-library` | Sign Library |
| `feature/badges-rewards` | Badges cabinet |
| `feature/settings` | Settings dashboard and Paw Pass vault |
| `feature/ui-ux-polish` | UI/UX improvements |
| `feature/cloudflare-backend-integration` | REST API, D1 database, and production deployment |

Changes are integrated through pull requests:

```text
Feature Branch → staging → main
```

## Hosting

*Where Parsley's adventure lives.* ☁️ ૮ ˶ᵔ ᵕ ᵔ˶ ა

PawFSLey is hosted on **Cloudflare Workers with Static Assets**, with Cloudflare D1 providing persistent database storage.

The production environment is isolated from the testing environment to protect player accounts and gameplay progress.

**Official Website:** [Play PawFSLey](https://pawfsley-production.susanyestil2005.workers.dev)

### Deployment Verification

- 101/101 automated tests passed for the latest verified release candidate, including browser integration, gameplay, security, and backend tests.
- Hosted functional testing and manual verification completed in the isolated test environment.
- Nine database migrations successfully applied to the production database.
- Production testing records cleared before launch.
- Production database backed up before the latest migration.
- The previous production release passed essential hosted smoke checks.

---

<div align="center">

<i>Thank you for visiting PawFSLey! Keep signing, keep smiling, and keep following those paw prints. </i> 🐾💛 ૮˶- ﻌ -˶ა⌒)ᦱ

<br/>
  <img src="assets/pawFSLey-footer.png" alt="pawFSLey Footer" width="1000" />
<br/>
</div>

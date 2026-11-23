# PawFSLey: An FSL Adventure

An interactive story game for kids aged 7–11 to learn **Filipino Sign Language (FSL)** while helping find Parsley the puppy.

## Built With

- **HTML** (`index.html`)
- **CSS** (`css/tokens.css`, `css/base.css`, `css/layout.css`, `css/components.css`)
- **JavaScript** (`js/` ES modules + optional zero-dependency Node.js `server.js` for live `/api/status` endpoints)

## Project Structure

```text
pawfsley-fsl-adventure/
├── index.html                  # App entry point
├── server.js                   # Static server + /api/status (2xx/4xx/5xx) endpoint
├── assets/                     # Artwork, character portraits, comic pages & placeholders/
├── css/
│   ├── tokens.css              # Light & Dark mode palette, shadows, animations
│   ├── base.css                # Typography, paw patterns, buttons
│   ├── layout.css              # Sidebar, mobile nav, gameplay frame, responsive grids
│   └── components.css          # Hearts cooldown, HTTP error cards, comic & quiz styles
├── js/
│   ├── main.js                 # App boot, route dispatch, 1s heart cooldown tick
│   ├── data/                   # Assets map, 10 levels & 50 signs, EN/Tagalog dictionary
│   ├── core/                   # Rules, localStorage store, sound, HTTP status, router
│   ├── components/             # Reusable UI widgets, HeartPill, HttpErrorCard, level phases
│   └── pages/                  # Welcome, setup/comic, home, map, level, practice, library, badges, settings, help
└── tests/                      # Unit tests runnable via `node --test`
```

## Running Locally

### Option 1: Static Preview (VS Code Live Server)
1. Open this folder in VS Code.
2. Right-click `index.html` and choose **Open with Live Server**.

### Option 2: Node Server (with live `/api/status` HTTP codes)
```sh
node server.js
```
Then open `http://localhost:8080`.

### Running Tests
```sh
npm test
```

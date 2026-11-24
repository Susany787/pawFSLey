/*
 * Hand-crafted Cozy Cartoon SVG Icons tailored to PawFSLey's pastel storybook style:
 * rounded plum/indigo outlines, warm pastel two-tone fills, and soft specular highlights.
 */

function svg(content, cls = "size-5", vb = "0 0 24 24") {
  return `<svg class="${cls}" viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
}

export const icons = {
  // Navigation & Primary Tabs (cozy two-tone filled storybook style)
  home: (cls) =>
    svg(
      `<path d="M4 11.5 12 4.5l8 7v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="var(--butter)" fill-opacity="0.45"/>
       <path d="m3 11 9-7.5 9 7.5" stroke-width="2.3"/>
       <path d="M5.5 10.5V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-8.5"/>
       <rect x="9.5" y="13.5" width="5" height="7" rx="1.2" fill="var(--heart-soft)"/>`,
      cls,
    ),

  map: (cls) =>
    svg(
      `<polygon points="3 6.5 9 3.5 15 6.5 21 3.5 21 17.5 15 20.5 9 17.5 3 20.5" fill="var(--mint)" fill-opacity="0.55"/>
       <line x1="9" x2="9" y1="3.5" y2="17.5"/>
       <line x1="15" x2="15" y1="6.5" y2="20.5"/>
       <circle cx="12" cy="11.5" r="2.2" fill="var(--heart)"/>`,
      cls,
    ),

  target: (cls) =>
    svg(
      `<circle cx="12" cy="12" r="9.5" fill="var(--mint)" fill-opacity="0.5"/>
       <circle cx="12" cy="12" r="5.5" fill="var(--butter)" fill-opacity="0.7"/>
       <circle cx="12" cy="12" r="2.2" fill="var(--heart)"/>`,
      cls,
    ),

  bookOpen: (cls) =>
    svg(
      `<path d="M2.5 5.5A2.5 2.5 0 0 1 5 3h5a2 2 0 0 1 2 2v14.5a2 2 0 0 0-2-2H4.5a2 2 0 0 1-2-2z" fill="var(--lavender-soft)"/>
       <path d="M21.5 5.5A2.5 2.5 0 0 0 19 3h-5a2 2 0 0 0-2 2v14.5a2 2 0 0 1 2-2h5.5a2 2 0 0 0 2-2z" fill="var(--cream)"/>
       <path d="M5.5 8h3.5M5.5 11.5h3.5M15 8h3.5M15 11.5h2.5"/>`,
      cls,
    ),

  award: (cls) =>
    svg(
      `<path d="M8.5 13.5 7 21.5l5-2.6 5 2.6-1.5-8" fill="var(--lavender)" fill-opacity="0.65"/>
       <circle cx="12" cy="8.5" r="6" fill="var(--butter)"/>
       <path d="m12 5.7.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z" fill="var(--orange)" stroke-width="1.4"/>`,
      cls,
    ),

  settings: (cls) =>
    svg(
      `<path d="M12.22 2.5h-.44a1.8 1.8 0 0 0-1.8 1.6l-.15.9a1.8 1.8 0 0 1-1.2 1.4l-.85.32a1.8 1.8 0 0 1-1.75-.3l-.72-.6a1.8 1.8 0 0 0-2.45.22l-.3.36a1.8 1.8 0 0 0 .12 2.45l.68.62a1.8 1.8 0 0 1 .48 1.65l-.2.9a1.8 1.8 0 0 1-1.35 1.35l-.9.2a1.8 1.8 0 0 0-1.38 1.75v.44a1.8 1.8 0 0 0 1.6 1.8l.9.15a1.8 1.8 0 0 1 1.4 1.2l.32.85a1.8 1.8 0 0 1-.3 1.75l-.6.72a1.8 1.8 0 0 0 .22 2.45l.36.3a1.8 1.8 0 0 0 2.45-.12l.62-.68a1.8 1.8 0 0 1 1.65-.48l.9.2a1.8 1.8 0 0 1 1.35 1.35l.2.9a1.8 1.8 0 0 0 1.75 1.38h.44a1.8 1.8 0 0 0 1.8-1.6l.15-.9a1.8 1.8 0 0 1 1.2-1.4l.85-.32a1.8 1.8 0 0 1 1.75.3l.72.6a1.8 1.8 0 0 0 2.45-.22l.3-.36a1.8 1.8 0 0 0-.12-2.45l-.68-.62a1.8 1.8 0 0 1-.48-1.65l.2-.9a1.8 1.8 0 0 1 1.35-1.35l.9-.2a1.8 1.8 0 0 0 1.38-1.75v-.44a1.8 1.8 0 0 0-1.6-1.8l-.9-.15a1.8 1.8 0 0 1-1.4-1.2l-.32-.85a1.8 1.8 0 0 1 .3-1.75l.6-.72a1.8 1.8 0 0 0-.22-2.45l-.36-.3a1.8 1.8 0 0 0-2.45.12l-.62.68a1.8 1.8 0 0 1-1.65.48l-.9-.2a1.8 1.8 0 0 1-1.35-1.35l-.2-.9A1.8 1.8 0 0 0 12.22 2.5Z" fill="var(--lavender-soft)" stroke-width="1.9"/>
       <circle cx="12" cy="12" r="3.4" fill="var(--butter)"/>`,
      cls,
    ),

  help: (cls) =>
    svg(
      `<circle cx="12" cy="12" r="9.5" fill="var(--butter)" fill-opacity="0.65"/>
       <path d="M9.3 9.2a2.9 2.9 0 0 1 5.6 1c0 1.8-2.9 2.5-2.9 3.6" stroke-width="2.4"/>
       <circle cx="12" cy="17.2" r="1.2" fill="currentColor" stroke="none"/>`,
      cls,
    ),

  // Check, X, Hearts, Locks (chunky rounded sticker feel)
  check: (cls) =>
    svg(
      `<path d="M5.2 12.6 9.8 17.2 19 7.6" stroke-width="3.2"/>`,
      cls,
    ),

  x: (cls) =>
    svg(
      `<path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" stroke-width="3.1"/>`,
      cls,
    ),

  heart: (cls, filled = false) =>
    svg(
      `<path d="M19 13.8c1.5-1.45 3-3.15 3-5.4A5.4 5.4 0 0 0 16.6 3c-1.75 0-3.05.6-4.6 2.15C10.45 3.6 9.15 3 7.4 3A5.4 5.4 0 0 0 2 8.4c0 2.25 1.5 3.95 3 5.4l7 6.9z"${filled ? ' fill="currentColor"' : ' fill="var(--heart-soft)" fill-opacity="0.55"'}/>
       ${filled ? `<path d="M6.3 6.8a2.3 2.3 0 0 1 2.2-1.2" stroke="rgba(255,255,255,0.65)" stroke-width="1.8"/>` : ""}`,
      cls,
    ),

  heartCrack: (cls) =>
    svg(
      `<path d="M19 13.8c1.5-1.45 3-3.15 3-5.4A5.4 5.4 0 0 0 16.6 3c-1.75 0-3.05.6-4.6 2.15C10.45 3.6 9.15 3 7.4 3A5.4 5.4 0 0 0 2 8.4c0 2.25 1.5 3.95 3 5.4l7 6.9z" fill="var(--heart-soft)"/>
       <path d="m12 6.2-1.8 3.2 2.8 2.2-2.2 3.2 1.2 2.4" stroke-width="2.2"/>`,
      cls,
    ),

  timer: (cls) =>
    svg(
      `<line x1="9.5" x2="14.5" y1="2.5" y2="2.5" stroke-width="2.4"/>
       <circle cx="12" cy="13.5" r="8" fill="var(--butter)" fill-opacity="0.55"/>
       <path d="M12 13.5 15 10.5" stroke-width="2.3"/>
       <circle cx="12" cy="13.5" r="1.2" fill="currentColor" stroke="none"/>`,
      cls,
    ),

  play: (cls, filled = true) =>
    svg(
      `<path d="M7.5 5.2c0-1 1.1-1.6 1.9-1l10.2 6.8c.7.5.7 1.5 0 2l-10.2 6.8c-.8.6-1.9 0-1.9-1z"${filled ? ' fill="currentColor"' : ' fill="var(--butter)"'} stroke-width="2.2"/>`,
      cls,
    ),

  pause: (cls) =>
    svg(
      `<rect x="6" y="4.5" width="4.4" height="15" rx="2" fill="currentColor"/>
       <rect x="13.6" y="4.5" width="4.4" height="15" rx="2" fill="currentColor"/>`,
      cls,
    ),

  rotateCcw: (cls) =>
    svg(
      `<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6.1L3.5 8.2" stroke-width="2.3"/>
       <path d="M3.5 3.5v4.8h4.8" stroke-width="2.3"/>`,
      cls,
    ),

  arrowLeft: (cls) => svg(`<path d="m12 18.5-6.5-6.5L12 5.5" stroke-width="2.4"/><path d="M18.5 12H6" stroke-width="2.4"/>`, cls),
  arrowRight: (cls) => svg(`<path d="M5.5 12H18" stroke-width="2.4"/><path d="m12 5.5 6.5 6.5-6.5 6.5" stroke-width="2.4"/>`, cls),
  chevronLeft: (cls) => svg(`<path d="m14.5 18-6-6 6-6" stroke-width="2.6"/>`, cls),
  chevronRight: (cls) => svg(`<path d="m9.5 18 6-6-6-6" stroke-width="2.6"/>`, cls),

  lock: (cls) =>
    svg(
      `<path d="M7.5 10.5V7.5a4.5 4.5 0 0 1 9 0v3" stroke-width="2.3"/>
       <rect x="4" y="10.5" width="16" height="10.5" rx="3" fill="var(--butter)"/>
       <circle cx="12" cy="15.5" r="1.4" fill="currentColor" stroke="none"/>`,
      cls,
    ),

  sparkles: (cls) =>
    svg(
      `<path d="m12 2.5-1.8 5.4-5.4 1.8 5.4 1.8L12 17l1.8-5.5 5.4-1.8-5.4-1.8z" fill="var(--butter)"/>
       <path d="M5.5 16.5v3M4 18h3M18.5 4v2.5M17.25 5.25h2.5" stroke-width="1.9"/>`,
      cls,
    ),

  flame: (cls) =>
    svg(
      `<path d="M12.2 2.8c.6 2.8 2.4 4.8 4.2 6.6 1.8 1.8 2.8 3.6 2.8 5.6a7.2 7.2 0 1 1-14.4 0c0-1.4.5-2.6 1.3-3.7a2.6 2.6 0 0 0 2.7 2.4c1.3 0 2.4-1 2.4-2.4 0-1.5-.6-2.2-1.1-3.3-.8-1.7.2-3.7 2.1-5.2Z" fill="var(--orange)"/>
       <path d="M12 12.2c1.2 1.2 2.2 2.4 2.2 3.9a2.2 2.2 0 1 1-4.4 0c0-1 .5-1.9 1.2-2.7" fill="var(--butter)" stroke="none"/>`,
      cls,
    ),

  paw: (cls) =>
    svg(
      `<ellipse cx="12" cy="15.2" rx="4.6" ry="3.8" fill="currentColor"/>
       <circle cx="6.2" cy="10.2" r="1.9" fill="currentColor"/>
       <circle cx="9.8" cy="6.8" r="2" fill="currentColor"/>
       <circle cx="14.4" cy="6.8" r="2" fill="currentColor"/>
       <circle cx="17.8" cy="10.2" r="1.9" fill="currentColor"/>`,
      cls,
    ),

  squarePlay: (cls) =>
    svg(
      `<rect x="3" y="3.5" width="18" height="17" rx="4" fill="var(--butter)" fill-opacity="0.65"/>
       <path d="m9.8 8.4 6 3.6-6 3.6z" fill="var(--brand)" stroke-width="1.8"/>`,
      cls,
    ),

  star: (cls) =>
    svg(
      `<polygon points="12 2.8 14.9 8.6 21.2 9.5 16.6 14 17.7 20.3 12 17.3 6.3 20.3 7.4 14 2.8 9.5 9.1 8.6" fill="var(--butter)"/>`,
      cls,
    ),

  users: (cls) =>
    svg(
      `<circle cx="9" cy="7.5" r="3.4" fill="var(--lavender-soft)"/>
       <path d="M3 20v-1.5a4.5 4.5 0 0 1 4.5-4.5h3A4.5 4.5 0 0 1 15 18.5V20" fill="var(--mint)" fill-opacity="0.6"/>
       <circle cx="16.5" cy="8.5" r="2.6" fill="var(--butter)"/>
       <path d="M16.8 14.2A4 4 0 0 1 21 18.2V20"/>`,
      cls,
    ),

  userPlus: (cls) =>
    svg(
      `<circle cx="9.5" cy="7.5" r="3.5" fill="var(--butter)"/>
       <path d="M3 20v-1.5a4.5 4.5 0 0 1 4.5-4.5h4a4.5 4.5 0 0 1 4.5 4.5V20"/>
       <path d="M19 8v5M16.5 10.5h5" stroke-width="2.3"/>`,
      cls,
    ),

  mail: (cls) =>
    svg(
      `<rect x="2.5" y="4.5" width="19" height="15" rx="3" fill="var(--butter)" fill-opacity="0.45"/>
       <path d="m3.5 6.5 8.5 6 8.5-6"/>`,
      cls,
    ),

  maximize: (cls) =>
    svg(`<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/>`, cls),

  lightbulb: (cls) =>
    svg(
      `<path d="M15 14c.3-1 .8-1.7 1.6-2.5A6 6 0 1 0 7.4 11.5c.8.8 1.3 1.5 1.6 2.5Z" fill="var(--butter)"/>
       <path d="M9.5 18h5M10.5 21h3"/>`,
      cls,
    ),

  mapPin: (cls) =>
    svg(
      `<path d="M19.5 10c0 5.5-7.5 11.5-7.5 11.5S4.5 15.5 4.5 10a7.5 7.5 0 0 1 15 0Z" fill="var(--heart-soft)"/>
       <circle cx="12" cy="10" r="2.8" fill="var(--heart)"/>`,
      cls,
    ),

  party: (cls) =>
    svg(
      `<path d="M5.8 11.3 2.5 21.5l10.2-3.3z" fill="var(--butter)"/>
       <path d="m14.5 9.5 4-4M19.5 13.5l2.2.8M8.5 4.5l.6-2.2" stroke="var(--heart)" stroke-width="2.2"/>
       <circle cx="19" cy="9" r="1.4" fill="var(--teal)" stroke="none"/>`,
      cls,
    ),

  volume2: (cls) =>
    svg(
      `<polygon points="10.5 5.5 6 9 2.5 9 2.5 15 6 15 10.5 18.5" fill="var(--butter)"/>
       <path d="M14.8 8.8a4.5 4.5 0 0 1 0 6.4M18 6a8.5 8.5 0 0 1 0 12"/>`,
      cls,
    ),

  volumeX: (cls) =>
    svg(
      `<polygon points="10.5 5.5 6 9 2.5 9 2.5 15 6 15 10.5 18.5" fill="var(--cloud)"/>
       <path d="m21 9.5-5 5M16 9.5l5 5"/>`,
      cls,
    ),

  sun: (cls) =>
    svg(
      `<circle cx="12" cy="12" r="4.5" fill="var(--butter)"/>
       <path d="M12 2.5v2M12 19.5v2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M2.5 12h2M19.5 12h2M5.2 18.8l1.4-1.4M17.4 6.6l1.4-1.4"/>`,
      cls,
    ),

  moon: (cls) =>
    svg(
      `<path d="M13 3.2a7 7 0 0 0 7.8 9.8A8.5 8.5 0 1 1 13 3.2Z" fill="var(--lavender)"/>`,
      cls,
    ),

  languages: (cls) =>
    svg(`<path d="m5 8 6 6M4 14l6-6 2-3M2.5 5h11.5M7 2.5v2.5m14.5 16.5-4.5-9.5-4.5 9.5M14 18h6"/>`, cls),

  keyboard: (cls) =>
    svg(
      `<rect x="2.5" y="4.5" width="19" height="15" rx="3" fill="var(--surface)"/>
       <path d="M6.5 8.5h.01M10 8.5h.01M13.5 8.5h.01M17 8.5h.01M8 12h.01M12 12h.01M16 12h.01M7.5 15.8h9"/>`,
      cls,
    ),

  video: (cls) =>
    svg(
      `<rect x="2.5" y="6" width="13.5" height="12" rx="3" fill="var(--lavender-soft)"/>
       <path d="m16 10.2 5-2.8a.6.6 0 0 1 .9.5v8.2a.6.6 0 0 1-.9.5l-5-2.8z" fill="var(--butter)"/>`,
      cls,
    ),

  eye: (cls) =>
    svg(
      `<path d="M2.2 12S5.8 5.5 12 5.5 21.8 12 21.8 12s-3.6 6.5-9.8 6.5S2.2 12 2.2 12Z" fill="var(--surface)"/>
       <circle cx="12" cy="12" r="3.2" fill="var(--teal)"/>`,
      cls,
    ),

  puzzle: (cls) =>
    svg(
      `<path d="M5 7.5a2 2 0 0 1 2-2h2.2a1.8 1.8 0 1 1 3.6 0H15a2 2 0 0 1 2 2v2.2a1.8 1.8 0 1 1 0 3.6V16a2 2 0 0 1-2 2h-2.5a1.8 1.8 0 1 0-3.6 0H7a2 2 0 0 1-2-2z" fill="var(--heart-soft)"/>`,
      cls,
    ),

  arrowUpDown: (cls) => svg(`<path d="m17 19-3.5-3.5M17 19l3.5-3.5M17 19V5M7 5 3.5 8.5M7 5l3.5 3.5M7 5v14"/>`, cls),
  terminal: (cls) => svg(`<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>`, cls),
  activity: (cls) => svg(`<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>`, cls),
  alertCircle: (cls) => svg(`<circle cx="12" cy="12" r="9.5" fill="var(--butter)" fill-opacity="0.6"/><line x1="12" x2="12" y1="8" y2="12"/><circle cx="12" cy="16" r="1" fill="currentColor" stroke="none"/>`, cls),
  alertTriangle: (cls) => svg(`<path d="m21.3 18.2-7.8-13.6a1.7 1.7 0 0 0-3 0L2.7 18.2a1.7 1.7 0 0 0 1.5 2.5h15.6a1.7 1.7 0 0 0 1.5-2.5Z" fill="var(--butter)"/><line x1="12" x2="12" y1="9.5" y2="13.5"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/>`, cls),
  checkCircle: (cls) => svg(`<circle cx="12" cy="12" r="9.5" fill="var(--mint)"/><path d="m8.2 12.4 2.5 2.6 5.2-5.4" stroke-width="2.5"/>`, cls),
  searchX: (cls) => svg(`<circle cx="10.8" cy="10.8" r="7.5" fill="var(--butter)" fill-opacity="0.5"/><path d="m13 8.6-4.4 4.4M8.6 8.6l4.4 4.4M20.5 20.5l-4.2-4.2"/>`, cls),
  serverCrash: (cls) => svg(`<rect x="3" y="3.5" width="18" height="6.5" rx="2" fill="var(--heart-soft)"/><rect x="3" y="14" width="18" height="6.5" rx="2" fill="var(--heart-soft)"/><path d="m13 6-3.5 6h5l-3.5 6" stroke-width="2.2"/>`, cls),
  snail: (cls) =>
    svg(
      `<circle cx="10" cy="13.5" r="5.2" fill="var(--orange)" fill-opacity="0.65"/>
       <path d="M10 13.5a2 2 0 1 0-2-2 3.5 3.5 0 0 0 3.5 3.5M3.5 20h12c3.5 0 6-2.5 6-6v-3a1.6 1.6 0 1 0-3.2 0v3"/>
       <path d="M18.2 7.5 17 5M21 7.5 22 5"/>`,
      cls,
    ),
};

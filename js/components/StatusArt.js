/*
 * Custom cozy-cartoon storybook illustrations for status banners, HTTP error cards,
 * and the 3-minute heart cooldown card — keeping PawFSLey warm and consistent.
 */

export function renderStatusArt(kind) {
  if (kind === "2xx") {
    return `
      <svg viewBox="0 0 96 96" class="size-20" fill="none" aria-hidden="true">
        <circle cx="48" cy="48" r="42" fill="var(--mint)" stroke="#352768" stroke-width="3.5"/>
        <circle cx="48" cy="48" r="32" fill="var(--butter)" stroke="#352768" stroke-width="2.5" stroke-dasharray="6 4"/>
        <path d="m32 50 11 11 22-24" stroke="#2D8A68" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="m32 50 11 11 22-24" stroke="#45C486" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M22 26 24 21 26 26 31 28 26 30 24 35 22 30 17 28Z" fill="#FFD452"/>
        <circle cx="76" cy="24" r="4" fill="#F493AA"/>
      </svg>
    `;
  }

  if (kind === "403") {
    return `
      <svg viewBox="0 0 96 96" class="size-20" fill="none" aria-hidden="true">
        <circle cx="48" cy="48" r="42" fill="var(--butter)" stroke="#352768" stroke-width="3.5"/>
        <path d="M33 43V33a15 15 0 0 1 30 0v10" stroke="#352768" stroke-width="6" stroke-linecap="round"/>
        <path d="M33 43V33a15 15 0 0 1 30 0v10" stroke="#C7BCEF" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="24" y="42" width="48" height="34" rx="11" fill="#FFB347" stroke="#352768" stroke-width="3.5"/>
        <path d="M30 48h16" stroke="rgba(255,255,255,0.65)" stroke-width="3" stroke-linecap="round"/>
        <circle cx="48" cy="56" r="5" fill="#352768"/>
        <path d="M46 58h4l1.5 8h-7z" fill="#352768"/>
      </svg>
    `;
  }

  if (kind === "404") {
    return `
      <svg viewBox="0 0 96 96" class="size-20" fill="none" aria-hidden="true">
        <circle cx="48" cy="48" r="42" fill="var(--lavender-soft)" stroke="#352768" stroke-width="3.5"/>
        <ellipse cx="44" cy="44" rx="20" ry="20" fill="#FFFFFF" stroke="#352768" stroke-width="4"/>
        <path d="M59 59 74 74" stroke="#352768" stroke-width="8" stroke-linecap="round"/>
        <path d="M59 59 74 74" stroke="#E08F4F" stroke-width="4" stroke-linecap="round"/>
        <path d="M40 37a5.5 5.5 0 0 1 9 4.2c0 3-4.6 3.8-4.6 6.2" stroke="#5948D6" stroke-width="4" stroke-linecap="round"/>
        <circle cx="44.4" cy="53" r="2.6" fill="#F26B8A"/>
        <circle cx="24" cy="24" r="3.5" fill="#FFD452"/>
      </svg>
    `;
  }

  if (kind === "cooldown") {
    return `
      <svg viewBox="0 0 96 96" class="size-20" fill="none" aria-hidden="true">
        <circle cx="48" cy="48" r="42" fill="var(--heart-soft)" stroke="#352768" stroke-width="3.5"/>
        <path d="M48 74S22 57 22 39a14 14 0 0 1 26-7.2A14 14 0 0 1 74 39c0 18-26 35-26 35Z" fill="#F77B98" stroke="#352768" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M30 34a7 7 0 0 1 6.5-4" stroke="rgba(255,255,255,0.75)" stroke-width="3" stroke-linecap="round"/>
        <circle cx="66" cy="28" r="13" fill="#FFF2B2" stroke="#352768" stroke-width="3"/>
        <path d="M66 22v6l4 2.5" stroke="#352768" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M22 65 24 60 26 65 31 67 26 69 24 74 22 69 17 67Z" fill="#9E8CF2"/>
      </svg>
    `;
  }

  // 500 Server Error (cozy bandaged cloud / gear)
  return `
    <svg viewBox="0 0 96 96" class="size-20" fill="none" aria-hidden="true">
      <circle cx="48" cy="48" r="42" fill="var(--heart-soft)" stroke="#352768" stroke-width="3.5"/>
      <path d="M28 62c-6 0-11-4.5-11-10.5 0-5.4 4-9.8 9.2-10.4A16 16 0 0 1 56 32c7.8.4 14 6.8 14 14.6h1c5.5 0 10 4.2 10 9.6 0 5.4-4.5 9.8-10 9.8H28Z" fill="#FFFFFF" stroke="#352768" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="m48 41-5.5 9.5h7L45 59" stroke="#F26B8A" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="57" y="42" width="16" height="8" rx="3" transform="rotate(-22 57 42)" fill="#FFE082" stroke="#352768" stroke-width="2.5"/>
    </svg>
  `;
}

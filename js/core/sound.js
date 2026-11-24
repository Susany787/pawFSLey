import { getGame } from "./store.js";

let ctx = null;
let installed = false;

/**
 * Organized sound categories so every interaction shares a consistent, kid-friendly audio cue:
 * - nav:      sidebar tabs, mobile nav, close/back buttons
 * - primary:  main story/level CTAs (START, GET STARTED, CONTINUE, Next Panel)
 * - select:   choice cards, map pins, quiz options, stepper dots
 * - toggle:   settings switches, language toggle, heart popover, video controls
 * - peek:     playful Parsley mascot greeting chirp
 * - correct:  right answer / 2xx HTTP success
 * - wrong:    wrong answer / 4xx-5xx HTTP error
 * - win:      level complete / practice complete fanfare
 */
export const SOUND_PROFILES = {
  nav: { freqs: [520, 620], dur: 0.05, type: "triangle", gain: 0.1 },
  primary: { freqs: [440, 587, 784], dur: 0.055, type: "triangle", gain: 0.13 },
  select: { freqs: [660], dur: 0.055, type: "triangle", gain: 0.12 },
  toggle: { freqs: [587, 740], dur: 0.04, type: "sine", gain: 0.1 },
  peek: { freqs: [784, 987, 1175], dur: 0.055, type: "sine", gain: 0.11 },
  correct: { freqs: [660, 880, 1175], dur: 0.095, type: "triangle", gain: 0.15 },
  wrong: { freqs: [320, 230], dur: 0.13, type: "triangle", gain: 0.12 },
  win: { freqs: [523, 659, 784, 1046, 1318], dur: 0.11, type: "triangle", gain: 0.16 },
};

function tone(freqs, dur = 0.1, type = "triangle", peakGain = 0.14) {
  if (typeof window === "undefined" || !getGame().settings.sound) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AudioCtx) ctx = new AudioCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();
    const c = ctx;
    freqs.forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.value = f;
      const t0 = c.currentTime + i * dur;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(c.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    });
  } catch {
    /* audio unavailable — game continues silently */
  }
}

export function playSound(category) {
  if (!category || category === "none") return;
  const p = SOUND_PROFILES[category];
  if (!p) return;
  tone(p.freqs, p.dur, p.type, p.gain);
}

export const sfx = {
  nav: () => playSound("nav"),
  primary: () => playSound("primary"),
  select: () => playSound("select"),
  tap: () => playSound("select"),
  toggle: () => playSound("toggle"),
  peek: () => playSound("peek"),
  correct: () => playSound("correct"),
  wrong: () => playSound("wrong"),
  win: () => playSound("win"),
};

/** Determines the organized sound category for any clickable button or nav link. */
export function classifyButtonSound(el) {
  if (!el || typeof el.closest !== "function") return "none";
  if (el.disabled || el.getAttribute("aria-disabled") === "true") return "none";

  const explicit = el.getAttribute("data-sfx");
  if (explicit) return explicit;

  // Quiz / Clue / Match interactive tiles already trigger explicit sfx (tap/correct/wrong/win)
  if (
    el.closest(
      ".option-btn, [data-qv-opt], [data-qv-check], [data-mp-sign], [data-mp-word], [data-bc-id], [data-clue-opt], [data-clue-check], [data-test-code]",
    )
  ) {
    return "none";
  }

  // Mascot greeting peek button
  if (el.matches("[data-peek-now]")) return "peek";

  // Navigation items, close button, back arrows, breadcrumbs
  if (
    el.matches(
      ".sidebar-link, .mobile-nav-link, .sidebar-logo, .mobile-brand-logo, .game-close-btn, [data-setup-back], [data-go-welcome], [data-lv-prev], [data-lv-next]",
    )
  ) {
    return "nav";
  }

  // Settings toggles, language switch, audio/video controls, popovers, & modals
  if (
    el.matches(
      '[role="radio"], [data-lang-toggle], [data-heart-toggle], [data-toggle-wide], [data-sv-replay], [data-sv-toggle], [data-sv-slow], [data-open-sotd], [data-close-sotd], [data-set-sound], [data-set-theme], [data-set-lang], [data-nick-chip]',
    )
  ) {
    return "toggle";
  }

  // Primary call-to-action buttons
  if (
    el.matches(
      '.btn-brand, .btn-teal, .btn-butter, .btn-flame, [type="submit"], [data-next-shot], [data-step0-next], [data-go-home], [data-go-level1]',
    )
  ) {
    return "primary";
  }

  // Map stops, gender selection cards, dot steppers, soft buttons
  if (el.matches("[data-level], [data-pick-gender], [data-jump-shot], [data-lv-dot], .btn-soft, .btn-outline, button")) {
    return "select";
  }

  return "none";
}

export function installButtonSounds() {
  if (installed || typeof document === "undefined") return;
  installed = true;

  document.addEventListener(
    "click",
    (e) => {
      const target = e.target instanceof Element ? e.target.closest("button, a, [role='radio']") : null;
      if (!target) return;
      const category = classifyButtonSound(target);
      playSound(category);
    },
    true, // capture phase fires reliably even if inner handler immediately re-renders/removes the button
  );
}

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
  nav: { freqs: [523, 659], dur: 0.075, type: "triangle", gain: 0.2 },
  primary: { freqs: [440, 587, 784], dur: 0.08, type: "triangle", gain: 0.24 },
  select: { freqs: [659], dur: 0.075, type: "triangle", gain: 0.22 },
  toggle: { freqs: [587, 784], dur: 0.065, type: "sine", gain: 0.2 },
  peek: { freqs: [784, 987, 1175], dur: 0.075, type: "sine", gain: 0.22 },
  correct: { freqs: [659, 880, 1175], dur: 0.1, type: "triangle", gain: 0.25 },
  wrong: { freqs: [311, 220], dur: 0.14, type: "triangle", gain: 0.22 },
  win: { freqs: [523, 659, 784, 1046, 1318], dur: 0.11, type: "triangle", gain: 0.26 },
};

function ensureAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!ctx && AudioCtx) ctx = new AudioCtx();
  return ctx;
}

async function tone(freqs, dur = 0.1, type = "triangle", peakGain = 0.22) {
  if (typeof window === "undefined" || !getGame().settings.sound) return;
  try {
    const c = ensureAudioContext();
    if (!c) return;
    if (c.state !== "running") {
      await c.resume();
    }
    const baseTime = c.currentTime + 0.005;
    freqs.forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.value = f;
      const t0 = baseTime + i * dur;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peakGain, t0 + 0.012);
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
  void tone(p.freqs, p.dur, p.type, p.gain);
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

  const unlock = () => {
    const c = ensureAudioContext();
    if (c && c.state !== "running") void c.resume();
  };
  document.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  document.addEventListener("keydown", unlock, { capture: true, passive: true });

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

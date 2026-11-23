import { getGame } from "./store.js";

let ctx = null;

function tone(freqs, dur = 0.12, type = "triangle") {
  if (typeof window === "undefined" || !getGame().settings.sound) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AudioCtx) ctx = new AudioCtx();
    if (!ctx) return;
    const c = ctx;
    freqs.forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.value = f;
      const t0 = c.currentTime + i * dur;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(c.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    });
  } catch {
    /* audio unavailable */
  }
}

export const sfx = {
  tap: () => tone([660], 0.06),
  correct: () => tone([660, 880, 1175], 0.1),
  wrong: () => tone([300, 220], 0.16, "sawtooth"),
  win: () => tone([523, 659, 784, 1046, 1318], 0.12),
};

import { BADGES, LEVELS } from "../data/content.js";
import { MAX_HEARTS, carryIntoClue, dayKey, loseHeart, recordActivityDay, settleHearts } from "./rules.js";

const KEY = "pawfsley:v1";

export const DEFAULT_STATE = {
  hydrated: false,
  profile: null,
  completedLevels: [],
  learnedSigns: [],
  badges: [],
  hearts: MAX_HEARTS,
  restoreAt: null,
  streak: { count: 0, lastDate: null, activeDays: [] },
  quest: { date: "", done: [] },
  settings: { sound: true, theme: "light", lang: "en" },
};

let state = structuredClone(DEFAULT_STATE);
let loaded = false;
const listeners = new Set();

function syncDocumentThemeAndLang(s) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", s.settings.theme === "dark");
  document.documentElement.lang = s.settings.lang === "tl" ? "tl" : "en";
}

export function load() {
  if (loaded) return state;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    const saved = raw ? JSON.parse(raw) : {};
    state = {
      ...structuredClone(DEFAULT_STATE),
      ...saved,
      settings: { ...DEFAULT_STATE.settings, ...(saved.settings ?? {}) },
      streak: { ...DEFAULT_STATE.streak, ...(saved.streak ?? {}) },
      quest: { ...DEFAULT_STATE.quest, ...(saved.quest ?? {}) },
      hydrated: true,
    };
  } catch {
    state = { ...structuredClone(DEFAULT_STATE), hydrated: true };
  }
  syncDocumentThemeAndLang(state);
  return state;
}

function set(updater) {
  state = updater(load());
  syncDocumentThemeAndLang(state);
  try {
    const { hydrated: _h, ...persist } = state;
    window.localStorage.setItem(KEY, JSON.stringify(persist));
  } catch {
    /* keep playing in memory */
  }
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getGame() {
  return load();
}

const today = () => dayKey(new Date());

export const actions = {
  setProfile(profile) {
    set((s) => ({ ...s, profile }));
  },
  setSettings(patch) {
    set((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  },
  settleHearts() {
    const s = load();
    const next = settleHearts({ hearts: s.hearts, restoreAt: s.restoreAt }, Date.now());
    if (next.hearts !== s.hearts || next.restoreAt !== s.restoreAt) {
      set((cur) => ({ ...cur, ...next }));
    }
  },
  loseHeart() {
    set((s) => ({ ...s, ...loseHeart({ hearts: s.hearts, restoreAt: s.restoreAt }, Date.now()) }));
  },
  carryIntoClue() {
    set((s) => ({ ...s, ...carryIntoClue({ hearts: s.hearts, restoreAt: s.restoreAt }, Date.now()) }));
  },
  recordActivity() {
    set((s) => ({ ...s, streak: recordActivityDay(s.streak, today()) }));
  },
  learnSigns(ids) {
    set((s) => ({ ...s, learnedSigns: Array.from(new Set([...s.learnedSigns, ...ids])) }));
  },
  completeLevel(levelId) {
    set((s) => {
      const completedLevels = Array.from(new Set([...s.completedLevels, levelId])).sort((a, b) => a - b);
      const badges = new Set([...s.badges, `level-${levelId}`]);
      if (levelId === LEVELS.length) {
        ["found-parsley", "new-friends", "community"].forEach((b) => badges.add(b));
      }
      const level = LEVELS.find((l) => l.id === levelId);
      const learnedSigns = Array.from(new Set([...s.learnedSigns, ...(level?.signs.map((x) => x.id) ?? [])]));
      return {
        ...s,
        completedLevels,
        learnedSigns,
        badges: BADGES.map((b) => b.id).filter((id) => badges.has(id)),
        streak: recordActivityDay(s.streak, today()),
      };
    });
  },
  completePractice(mode) {
    set((s) => {
      const t = today();
      const done = s.quest.date === t ? s.quest.done : [];
      return {
        ...s,
        quest: { date: t, done: done.includes(mode) ? done : [...done, mode] },
        streak: recordActivityDay(s.streak, t),
      };
    });
  },
  resetProgress() {
    set((s) => ({ ...structuredClone(DEFAULT_STATE), hydrated: true, profile: s.profile, settings: s.settings }));
  },
  resetAll() {
    set(() => ({ ...structuredClone(DEFAULT_STATE), hydrated: true }));
  },
};

export function questDoneToday(s) {
  return s.quest.date === today() ? s.quest.done : [];
}

export function currentLevelId(s) {
  const next = LEVELS.find((l) => !s.completedLevels.includes(l.id));
  return next ? next.id : LEVELS.length;
}

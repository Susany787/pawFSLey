import { ALL_SIGNS, BADGES, LEVELS } from "../data/content.js";
import { MAX_HEARTS, carryIntoClue, dayKey, loseHeart, recordActivityDay, settleHearts } from "./rules.js";
import { sanitizeProfile, sanitizeSettings, sanitizeStoredState } from "./security.js";

const LEGACY_KEY = "pawfsley:v1";
const ACCOUNT_KEY_PREFIX = "pawfsley:v1:";
const ACTIVE_USER_KEY = "pawfsley:active-user-v1";
const VALID_BADGE_IDS = new Set(BADGES.map((b) => b.id));
const VALID_SIGN_IDS = new Set(ALL_SIGNS.map((s) => s.id));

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
  levelProgress: {},
  settings: { sound: true, lang: "en" },
};

let state = structuredClone(DEFAULT_STATE);
let loaded = false;
let activeAccount = "";
const listeners = new Set();

function normalizeAccount(username) {
  return String(username ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
}

function getStorage() {
  if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  if (typeof globalThis !== "undefined" && globalThis.localStorage) return globalThis.localStorage;
  return null;
}

function storageKeyFor(account) {
  return account ? `${ACCOUNT_KEY_PREFIX}${account}` : LEGACY_KEY;
}

function readRawJson(storage, key) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeRawJson(storage, key, value) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
  }
}

function backfillLearnedSigns(completedLevels, learnedSigns) {
  if (!Array.isArray(completedLevels) || completedLevels.length === 0) return learnedSigns;
  const merged = new Set(learnedSigns);
  for (const levelId of completedLevels) {
    const level = LEVELS.find((l) => l.id === levelId);
    if (!level) continue;
    for (const sign of level.signs) {
      merged.add(sign.id);
    }
  }
  return Array.from(merged);
}

function hydrateFromSaved(saved) {
  const cleaned = sanitizeStoredState(saved, DEFAULT_STATE, {
    maxLevels: LEVELS.length,
    maxHearts: MAX_HEARTS,
    maxSigns: ALL_SIGNS.length,
    validSignIds: VALID_SIGN_IDS,
    validBadgeIds: VALID_BADGE_IDS,
  });
  const settledHearts = settleHearts({ hearts: cleaned.hearts, restoreAt: cleaned.restoreAt }, Date.now());
  return {
    ...cleaned,
    ...settledHearts,
    learnedSigns: backfillLearnedSigns(cleaned.completedLevels, cleaned.learnedSigns),
    hydrated: true,
  };
}

function removeSavedThemePreferences(storage) {
  if (!storage) return;
  try {
    const keys = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key === LEGACY_KEY || key?.startsWith(ACCOUNT_KEY_PREFIX)) keys.push(key);
    }
    for (const key of keys) {
      const saved = readRawJson(storage, key);
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) continue;
      let changed = false;
      const hasSettingsTheme =
        saved.settings &&
        typeof saved.settings === "object" &&
        !Array.isArray(saved.settings) &&
        Object.prototype.hasOwnProperty.call(saved.settings, "theme");
      if (hasSettingsTheme) {
        const { theme: _theme, ...settings } = saved.settings;
        saved.settings = settings;
        changed = true;
      }
      const hasProfileTheme =
        saved.profile &&
        typeof saved.profile === "object" &&
        !Array.isArray(saved.profile) &&
        Object.prototype.hasOwnProperty.call(saved.profile, "theme");
      if (hasProfileTheme) {
        const { theme: _theme, ...profile } = saved.profile;
        saved.profile = profile;
        changed = true;
      }
      if (changed) writeRawJson(storage, key, saved);
    }
  } catch {
    // A blocked or read-only storage area must not prevent the game from loading.
  }
}

function syncDocumentLang(s) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = s.settings.lang === "tl" ? "tl" : "en";
}

function persistState(s, account) {
  const storage = getStorage();
  if (!storage) return;
  const { hydrated: _h, ...persist } = s;
  writeRawJson(storage, storageKeyFor(account), persist);
  if (account) {
    try {
      storage.setItem(ACTIVE_USER_KEY, account);
    } catch {
    }
  }
}

export function getActiveAccount() {
  load();
  return activeAccount;
}

export function load() {
  if (loaded) return state;
  loaded = true;
  const storage = getStorage();
  removeSavedThemePreferences(storage);

  try {
    const storedActive = normalizeAccount(storage?.getItem(ACTIVE_USER_KEY));
    if (storedActive) {
      activeAccount = storedActive;
      let saved = readRawJson(storage, storageKeyFor(activeAccount));
      if (!saved) {
        const legacy = readRawJson(storage, LEGACY_KEY);
        if (legacy && normalizeAccount(legacy.profile?.username) === activeAccount) {
          saved = legacy;
          writeRawJson(storage, storageKeyFor(activeAccount), legacy);
        }
      }
      state = hydrateFromSaved(saved);
    } else {
      const legacy = readRawJson(storage, LEGACY_KEY);
      const legacyUser = normalizeAccount(legacy?.profile?.username);
      if (legacyUser) {
        activeAccount = legacyUser;
        const existingScoped = readRawJson(storage, storageKeyFor(legacyUser));
        state = hydrateFromSaved(existingScoped || legacy);
        persistState(state, activeAccount);
      } else {
        activeAccount = "";
        state = hydrateFromSaved(legacy);
      }
    }
  } catch {
    activeAccount = "";
    state = { ...structuredClone(DEFAULT_STATE), hydrated: true };
  }

  syncDocumentLang(state);
  return state;
}

export function switchAccount(username, { reset = false } = {}) {
  const prevSettings = loaded ? state.settings : load().settings;
  const normalized = normalizeAccount(username);
  const storage = getStorage();

  activeAccount = normalized;
  loaded = true;

  if (reset) {
    state = {
      ...structuredClone(DEFAULT_STATE),
      hydrated: true,
      settings: sanitizeSettings(prevSettings, DEFAULT_STATE.settings),
    };
    persistState(state, activeAccount);
  } else {
    let saved = readRawJson(storage, storageKeyFor(activeAccount));
    if (!saved && activeAccount) {
      const legacy = readRawJson(storage, LEGACY_KEY);
      if (legacy && normalizeAccount(legacy.profile?.username) === activeAccount) {
        saved = legacy;
        writeRawJson(storage, storageKeyFor(activeAccount), legacy);
      }
    }
    state = hydrateFromSaved(saved);
    if (!saved) {
      state.settings = sanitizeSettings(prevSettings, DEFAULT_STATE.settings);
    }
    if (activeAccount && storage) {
      try {
        storage.setItem(ACTIVE_USER_KEY, activeAccount);
      } catch {
      }
    }
  }

  syncDocumentLang(state);
  listeners.forEach((fn) => fn(state));
  return state;
}

export function logOutAccount() {
  const prevSettings = loaded ? state.settings : load().settings;
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(ACTIVE_USER_KEY);
    } catch {
    }
  }
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.removeItem("pawfsley:draftAuth");
    }
  } catch {
  }
  activeAccount = "";
  loaded = true;
  state = {
    ...structuredClone(DEFAULT_STATE),
    hydrated: true,
    settings: sanitizeSettings(prevSettings, DEFAULT_STATE.settings),
  };
  syncDocumentLang(state);
  listeners.forEach((fn) => fn(state));
  return state;
}

export function resetStoreCacheForTests() {
  state = structuredClone(DEFAULT_STATE);
  loaded = false;
  activeAccount = "";
}

function set(updater) {
  state = updater(load());
  syncDocumentLang(state);
  persistState(state, activeAccount);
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
    const clean = sanitizeProfile(profile);
    if (!clean) return;
    const profileAccount = normalizeAccount(clean.username);
    if (profileAccount && profileAccount !== activeAccount) {
      activeAccount = profileAccount;
    }
    set((s) => ({ ...s, profile: clean }));
  },
  setSettings(patch) {
    set((s) => ({ ...s, settings: sanitizeSettings({ ...s.settings, ...patch }, s.settings) }));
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
    const safeIds = Array.isArray(ids) ? ids.filter((id) => typeof id === "string" && id.length <= 48) : [];
    set((s) => ({ ...s, learnedSigns: Array.from(new Set([...s.learnedSigns, ...safeIds])) }));
  },
  saveLevelProgress(levelId, patch) {
    if (!Number.isInteger(levelId) || levelId < 1 || levelId > LEVELS.length) return;
    const key = String(levelId);
    set((s) => {
      const prev = s.levelProgress?.[key] || {
        phaseIndex: 0,
        highestStepIndex: 0,
        storyPage: 0,
        storyFurthest: 0,
        lessonIndex: 0,
        lessonFurthest: 0,
        updatedAt: 0,
      };
      const phaseIndex = Number.isInteger(patch.phaseIndex) && patch.phaseIndex >= 0 ? patch.phaseIndex : prev.phaseIndex;
      const highestStepIndex = Math.max(
        prev.highestStepIndex || 0,
        Number.isInteger(patch.highestStepIndex) ? patch.highestStepIndex : 0,
        phaseIndex,
      );
      const storyPage = Number.isInteger(patch.storyPage) && patch.storyPage >= 0 ? patch.storyPage : prev.storyPage;
      const storyFurthest = Math.max(
        prev.storyFurthest || 0,
        Number.isInteger(patch.storyFurthest) ? patch.storyFurthest : 0,
        storyPage,
      );
      const lessonIndex = Number.isInteger(patch.lessonIndex) && patch.lessonIndex >= 0 ? patch.lessonIndex : prev.lessonIndex;
      const lessonFurthest = Math.max(
        prev.lessonFurthest || 0,
        Number.isInteger(patch.lessonFurthest) ? patch.lessonFurthest : 0,
        lessonIndex,
      );
      return {
        ...s,
        levelProgress: {
          ...(s.levelProgress || {}),
          [key]: {
            phaseIndex,
            highestStepIndex,
            storyPage,
            storyFurthest,
            lessonIndex,
            lessonFurthest,
            updatedAt: Date.now(),
          },
        },
      };
    });
  },
  clearLevelProgress(levelId) {
    if (!Number.isInteger(levelId) || levelId < 1 || levelId > LEVELS.length) return;
    const key = String(levelId);
    set((s) => {
      if (!s.levelProgress?.[key]) return s;
      const nextProgress = { ...s.levelProgress };
      delete nextProgress[key];
      return { ...s, levelProgress: nextProgress };
    });
  },
  completeLevel(levelId) {
    if (!Number.isInteger(levelId) || levelId < 1 || levelId > LEVELS.length) return;
    set((s) => {
      const completedLevels = Array.from(new Set([...s.completedLevels, levelId])).sort((a, b) => a - b);
      const badges = new Set([...s.badges, `level-${levelId}`]);
      if (levelId === LEVELS.length) {
        ["found-parsley", "new-friends", "community"].forEach((b) => badges.add(b));
      }
      const level = LEVELS.find((l) => l.id === levelId);
      const learnedSigns = Array.from(new Set([...s.learnedSigns, ...(level?.signs.map((x) => x.id) ?? [])]));
      const nextProgress = { ...(s.levelProgress || {}) };
      delete nextProgress[String(levelId)];
      return {
        ...s,
        completedLevels,
        learnedSigns,
        levelProgress: nextProgress,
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

export function getLevelCheckpoint(s, levelId) {
  const entry = s?.levelProgress?.[String(levelId)];
  return entry && typeof entry === "object" ? entry : null;
}

export function currentLevelId(s) {
  const next = LEVELS.find((l) => !s.completedLevels.includes(l.id));
  return next ? next.id : LEVELS.length;
}

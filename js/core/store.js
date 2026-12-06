import { ALL_SIGNS, BADGES, LEVELS } from "../data/content.js";
import { MAX_HEARTS, carryIntoClue, dayKey, loseHeart, recordActivityDay, settleHearts } from "./rules.js";
import { sanitizeProfile, sanitizeSettings, sanitizeStoredState } from "./security.js";

import { api, cloudMode } from "./cloud-client.js";

import { createCheckpointQueue } from "./checkpoint-queue.js";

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
let cloudRevision = 0;
let checkpointQueue;
let cloudHeartRefreshKey = null;
let cloudHeartRevision = -1;
const listeners = new Set();

export const cloudMapState = new Map();

function normalizeAccount(username) {
  return String(username ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
}

function getStorage() {
  if (cloudMode) return null;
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

export function hydrateCloudAccount(account) {
  if (!cloudMode) throw new Error("Cloud mode required");
  cloudMapState.clear();
  activeAccount = account?.username || "";
  const settings = state.settings;
  state = structuredClone(DEFAULT_STATE);
  state.settings = account?.settings ? sanitizeSettings(account.settings,DEFAULT_STATE.settings) : settings;
  state.settingsRevision=account?.settings?.revision ?? 0;
  if(account?.activity) Object.assign(state,{quest:account.activity.quest,streak:account.activity.streak,activity:account.activity});
  state.hydrated = true;
  loaded = true;
  cloudRevision = Number.isSafeInteger(account?.progress?.revision) ? account.progress.revision : 0;
  checkpointQueue = undefined;
  cloudHeartRefreshKey = null;
  cloudHeartRevision = Number.isSafeInteger(account?.hearts?.revision) ? account.hearts.revision : -1;
  const remoteProgress = account?.progress;
  if (remoteProgress) {
    const clean = sanitizeStoredState({
      completedLevels: remoteProgress.completedLevels,
      levelProgress: remoteProgress.levelProgress,
    }, DEFAULT_STATE, { maxLevels: LEVELS.length, maxHearts: MAX_HEARTS, maxSigns: ALL_SIGNS.length,
      validSignIds: VALID_SIGN_IDS, validBadgeIds: VALID_BADGE_IDS });
    state.learnedSigns = remoteProgress.learnedSigns ?? [];
    state.badges = remoteProgress.badges ?? [];
    state.clues = remoteProgress.clues ?? {};
    state.completedLevels = clean.completedLevels;
    state.levelProgress = clean.levelProgress;
  }
  if (account?.profile) {
    state.profile = sanitizeProfile({ ...account.profile, username: activeAccount, mode: "together", authMethod: "pawpass" });
  }
  if (account?.hearts && Number.isInteger(account.hearts.hearts)) {
    state.hearts = account.hearts.hearts;
    state.restoreAt = account.hearts.restoreAt;
    state.heartServerNow = account.hearts.serverNow;
    state.heartSyncedAt = Date.now();
  }
  if (account?.run && !state.completedLevels.includes(1)) {
    state.levelProgress["1"] ??= {
      phaseIndex: 0, highestStepIndex: 0, storyPage: account.run.page, storyFurthest: account.run.page,
      lessonIndex: 0, lessonFurthest: 0, updatedAt: 0,
    };
  }
  syncDocumentLang(state);
  listeners.forEach(fn => fn(state));
  if (activeAccount) {
    const accountName=activeAccount;
    const queue=createCheckpointQueue(accountName,{
      current:()=>checkpointQueue===queue,
      revision:()=>cloudRevision,
      apply:(snapshot,pending)=>{
        if (snapshot.revision<cloudRevision) return;
        cloudRevision=snapshot.revision;
        if (Number.isInteger(snapshot.levelId) && snapshot.checkpoint) {
          set(s=>{
            const levelProgress={...s.levelProgress,[String(snapshot.levelId)]:snapshot.checkpoint};
            for (const event of pending) levelProgress[event.levelId]=event.checkpoint;
            return {...s,levelProgress,learnedSigns:snapshot.learnedSign
              ? Array.from(new Set([...s.learnedSigns,snapshot.learnedSign])) : s.learnedSigns};
          });
          if(snapshot.hearts) actions.setCloudHearts(snapshot.hearts,accountName);
          return;
        }
        const levelProgress={...snapshot.levelProgress};
        if (!levelProgress[1] && account.run && !snapshot.completedLevels.includes(1))
          levelProgress[1]={phaseIndex:0,highestStepIndex:0,storyPage:account.run.page,storyFurthest:account.run.page,lessonIndex:0,lessonFurthest:0};
        for (const event of pending) levelProgress[event.levelId]=event.checkpoint;
        set(s=>({...s,levelProgress,completedLevels:snapshot.completedLevels,learnedSigns:snapshot.learnedSigns,
          badges:snapshot.badges,clues:snapshot.clues}));
        if(snapshot.hearts) actions.setCloudHearts(snapshot.hearts,accountName);
      },
      failed:error=>set(s=>({...s,checkpointError:error})),
    });
    checkpointQueue=queue;
  }
}

function queueCloudCheckpoint(levelId, checkpoint) {
  checkpointQueue?.add({eventId:crypto.randomUUID(),type:"checkpoint",levelId,checkpoint});
}

function checkpointChanged(a, b) {
  return ["phaseIndex","highestStepIndex","storyPage","storyFurthest","lessonIndex","lessonFurthest"]
    .some(key => (a?.[key] ?? 0) !== b[key]);
}

export function getActiveAccount() {
  load();
  return activeAccount;
}

export async function adventureEvent(levelId,action,eventId,choice) {
  const account=activeAccount;
  await waitForCloudSync();
  if(account!==activeAccount) throw new Error("session_changed");
  const body={eventId,revision:cloudRevision,...(action==="clue" && {choice})};
  let result;
  try {
    result=await api("/me/levels/"+levelId+"/"+action,"POST",body,account);
  } catch(error) {
    if(error.message==="stale_checkpoint" || error.message==="clue_changed"){
      const latest=await api("/me","GET",undefined,account);
      if(account===activeAccount) hydrateCloudAccount(latest);
    }
    throw error;
  }
  if(account!==activeAccount) throw new Error("session_changed");
  const progress=result.progress;
  if(progress.revision>=cloudRevision){
    cloudRevision=progress.revision;
    set(s=>({...s,completedLevels:progress.completedLevels,badges:progress.badges,learnedSigns:progress.learnedSigns,
      levelProgress:progress.levelProgress,clues:progress.clues}));
    actions.setCloudHearts(result.hearts,account);
    applyActivity(result.activity,account);
    if(action==="reset") cloudMapState.clear();
  }
  return result;
}

export function applyActivity(activity,account){
  if(!activity || account!==activeAccount || activity.serverNow<(state.activity?.serverNow ?? 0)) return;
  set(s=>({...s,activity,quest:activity.quest,streak:activity.streak}));
}

export async function savePreference(key,value){
  if(!cloudMode || !activeAccount){ actions.setSettings({[key]:value}); return; }
  const account=activeAccount;
  try {
    const saved=await api("/me/settings","PATCH",{key,value,revision:state.settingsRevision},account);
    if(account===activeAccount && saved.revision>=state.settingsRevision)
      set(s=>({...s,settings:sanitizeSettings(saved,s.settings),settingsRevision:saved.revision}));
  } catch(error){
    if(error.message==="stale_settings"){
      const {settings}=await api("/me","GET",undefined,account);
      if(account===activeAccount && settings.revision>=state.settingsRevision)
        set(s=>({...s,settings:sanitizeSettings(settings,s.settings),settingsRevision:settings.revision}));
    }
    throw error;
  }
}

export async function waitForCloudSync(timeoutMs) {
  const sync=checkpointQueue?.wait();
  if (!timeoutMs) return sync;
  let timer;
  try {
    await Promise.race([sync,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new Error("unconfirmed")),timeoutMs);
    })]);
  } finally { clearTimeout(timer); }
}

export async function retryCloudCheckpoint() {
  const queue=checkpointQueue;
  await queue?.retry();
  if (queue===checkpointQueue) set(s=>({...s,checkpointError:null}));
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
    if (!cloudMode && typeof window !== "undefined" && window.sessionStorage) {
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

export function gameNow() {
  const current=load();
  if (cloudMode && Number.isFinite(current.heartServerNow) && Number.isFinite(current.heartSyncedAt)) {
    return current.heartServerNow+Math.max(0,Date.now()-current.heartSyncedAt);
  }
  return Date.now();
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
    if (cloudMode && activeAccount) {
      const account=activeAccount;
      const key=`${s.hearts}:${s.restoreAt}`;
      if (cloudHeartRefreshKey===key) return;
      cloudHeartRefreshKey=key;
      api("/me/hearts","GET",undefined,account).then(value=>{
        if (activeAccount!==account) return;
        if (cloudHeartRefreshKey===key) cloudHeartRefreshKey=null;
        if (!Number.isSafeInteger(value?.revision) || value.revision<cloudHeartRevision) return;
        if (value.revision===cloudHeartRevision && value.serverNow<state.heartServerNow) return;
    cloudHeartRevision=value.revision;
        set(cur=>({...cur,hearts:value.hearts,restoreAt:value.restoreAt,heartServerNow:value.serverNow,heartSyncedAt:Date.now()}));
      }).catch(()=>{ cloudHeartRefreshKey=null; });
      return;
    }
    const next = settleHearts({ hearts: s.hearts, restoreAt: s.restoreAt }, Date.now());
    if (next.hearts !== s.hearts || next.restoreAt !== s.restoreAt) {
      set((cur) => ({ ...cur, ...next }));
    }
  },
  setCloudHearts(value, account=activeAccount) {
    if (!cloudMode || !value || !Number.isInteger(value.hearts)) return;
    if (normalizeAccount(account)!==normalizeAccount(activeAccount)) return;
    if (!Number.isSafeInteger(value.revision) || value.revision<cloudHeartRevision) return;
    cloudHeartRevision=value.revision;
    cloudHeartRefreshKey=null;
    set(s=>({...s,hearts:value.hearts,restoreAt:value.restoreAt,heartServerNow:value.serverNow,heartSyncedAt:Date.now()}));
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
    if (cloudMode && state.checkpointError) return;
    const key = String(levelId);
    const previous = getLevelCheckpoint(load(), levelId);
    if (cloudMode && previous && !checkpointChanged(previous,patch)) return;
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
    const next = getLevelCheckpoint(state, levelId);
    if (cloudMode && next && checkpointChanged(previous, next)) queueCloudCheckpoint(levelId, {
      phaseIndex: next.phaseIndex, highestStepIndex: next.highestStepIndex,
      storyPage: next.storyPage, storyFurthest: next.storyFurthest,
      lessonIndex: next.lessonIndex, lessonFurthest: next.lessonFurthest,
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
  return cloudMode && s.activity ? s.activity.quest.done : s.quest.date === today() ? s.quest.done : [];
}

export function getLevelCheckpoint(s, levelId) {
  const entry = s?.levelProgress?.[String(levelId)];
  return entry && typeof entry === "object" ? entry : null;
}

export function currentLevelId(s) {
  const next = LEVELS.find((l) => !s.completedLevels.includes(l.id));
  return next ? next.id : LEVELS.length;
}

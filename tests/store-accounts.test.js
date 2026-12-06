import assert from "node:assert/strict";
import test from "node:test";
import { actions, getActiveAccount, getGame, logOutAccount, resetStoreCacheForTests, switchAccount } from "../js/core/store.js";
import { ALL_SIGNS, TOTAL_SIGNS } from "../js/data/content.js";

function createMemoryStorage() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    key(i) {
      return [...map.keys()][i] ?? null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    clear() {
      map.clear();
    },
  };
}

test("removes saved theme preferences while preserving progress, account data, and other storage", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;
  const activeSave = {
    profile: { mode: "together", gender: "girl", nickname: "Mochi", username: "Mochi", authMethod: "pawpass", theme: "dark" },
    completedLevels: [1, 2],
    learnedSigns: ["dog", "hello"],
    badges: ["level-1"],
    hearts: 3,
    restoreAt: null,
    streak: { count: 4, lastDate: "2026-12-04", activeDays: ["2026-12-04"] },
    quest: { date: "2026-12-04", done: ["name-the-sign"] },
    levelProgress: { 2: { phaseIndex: 1, highestStepIndex: 1, storyPage: 2, storyFurthest: 2, lessonIndex: 0, lessonFurthest: 0, updatedAt: 100 } },
    settings: { sound: false, theme: "dark", lang: "tl" },
  };
  storage.setItem("pawfsley:active-user-v1", "mochi");
  storage.setItem("pawfsley:v1:mochi", JSON.stringify(activeSave));
  storage.setItem("pawfsley:v1:other", JSON.stringify({ profile: null, settings: { sound: true, theme: "dark", lang: "en" } }));
  storage.setItem("pawfsley:v1", JSON.stringify({ settings: { sound: true, theme: "dark", lang: "en" } }));
  storage.setItem("pawfsley:accounts-v1", '{"mochi":{"pinHash":"keep"}}');
  storage.setItem("unrelated:key", "keep this too");

  const toggles = [];
  globalThis.document = {
    documentElement: {
      classList: { toggle: (...args) => toggles.push(args) },
      lang: "",
    },
  };
  resetStoreCacheForTests();
  const state = getGame();

  assert.deepEqual(state.settings, { sound: false, lang: "tl" });
  assert.equal(Object.hasOwn(state.settings, "theme"), false);
  assert.deepEqual(state.completedLevels, [1, 2]);
  assert.ok(state.learnedSigns.includes("dog"));
  assert.ok(state.learnedSigns.includes("hello"));
  assert.deepEqual(state.badges, ["level-1"]);
  assert.equal(state.hearts, 3);
  assert.equal(state.streak.count, 4);
  assert.equal(state.profile.username, "Mochi");
  const migratedActiveSave = JSON.parse(storage.getItem("pawfsley:v1:mochi"));
  const expectedActiveSave = structuredClone(activeSave);
  delete expectedActiveSave.settings.theme;
  delete expectedActiveSave.profile.theme;
  assert.deepEqual(migratedActiveSave, expectedActiveSave);
  assert.equal(JSON.parse(storage.getItem("pawfsley:v1:other")).settings.theme, undefined);
  assert.equal(JSON.parse(storage.getItem("pawfsley:v1")).settings.theme, undefined);
  assert.equal(storage.getItem("pawfsley:accounts-v1"), '{"mochi":{"pinHash":"keep"}}');
  assert.equal(storage.getItem("unrelated:key"), "keep this too");
  assert.deepEqual(toggles, []);
  assert.equal(globalThis.document.documentElement.lang, "tl");

  delete globalThis.document;
  delete globalThis.localStorage;
  resetStoreCacheForTests();
});

test("creating a new account keeps existing account progress intact and restores it on re-login", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;
  resetStoreCacheForTests();

  switchAccount("OldHero", { reset: true });
  actions.setProfile({ mode: "together", gender: "girl", nickname: "Hero", username: "OldHero", authMethod: "pawpass" });
  for (let lvl = 1; lvl <= 10; lvl += 1) {
    actions.completeLevel(lvl);
  }
  assert.equal(getGame().completedLevels.length, 10);
  assert.equal(getGame().badges.length, 13);

  switchAccount("FreshKid", { reset: true });
  actions.setProfile({ mode: "together", gender: "boy", nickname: "Fresh", username: "FreshKid", authMethod: "pawpass" });
  assert.equal(getActiveAccount(), "freshkid");
  assert.equal(getGame().completedLevels.length, 0);
  assert.equal(getGame().badges.length, 0);

  resetStoreCacheForTests();
  const restored = switchAccount("oldhero");
  assert.equal(getActiveAccount(), "oldhero");
  assert.equal(restored.profile?.nickname, "Hero");
  assert.equal(restored.completedLevels.length, 10);
  assert.equal(restored.badges.length, 13);
  assert.equal(restored.learnedSigns.length, TOTAL_SIGNS);

  const freshAgain = switchAccount("FreshKid");
  assert.equal(freshAgain.profile?.nickname, "Fresh");
  assert.equal(freshAgain.completedLevels.length, 0);
  assert.equal(freshAgain.badges.length, 0);
});

test("migrates legacy single-slot pawfsley:v1 save into its per-account slot", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;
  storage.setItem(
    "pawfsley:v1",
    JSON.stringify({
      profile: { mode: "together", gender: "girl", nickname: "Legacy", username: "LegacyUser", authMethod: "pawpass" },
      completedLevels: [1, 2, 3],
      learnedSigns: ["dog"],
      badges: ["level-1", "level-2", "level-3"],
      hearts: 5,
      restoreAt: null,
      streak: { count: 2, lastDate: "2026-12-01", activeDays: ["2026-12-01"] },
      quest: { date: "", done: [] },
      settings: { sound: true, lang: "en" },
    }),
  );
  resetStoreCacheForTests();

  const state = getGame();
  assert.equal(getActiveAccount(), "legacyuser");
  assert.deepEqual(state.completedLevels, [1, 2, 3]);
  assert.ok(storage.getItem("pawfsley:v1:legacyuser"));
});

test("logOutAccount clears active session without deleting saved progress", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;
  resetStoreCacheForTests();

  switchAccount("RainExplorer", { reset: true });
  actions.setProfile({ mode: "together", gender: "girl", nickname: "Rain", username: "RainExplorer", authMethod: "pawpass" });
  actions.completeLevel(1);
  actions.completeLevel(2);

  logOutAccount();
  assert.equal(getActiveAccount(), "");
  assert.equal(getGame().profile, null);
  assert.equal(getGame().completedLevels.length, 0);

  const restored = switchAccount("RainExplorer");
  assert.equal(restored.profile?.nickname, "Rain");
  assert.deepEqual(restored.completedLevels, [1, 2]);
});

test("recovers previously 120-truncated learnedSigns from completedLevels on load", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;
  const truncatedSigns = ALL_SIGNS.slice(0, 120).map((s) => s.id);
  storage.setItem("pawfsley:active-user-v1", "fullclear");
  storage.setItem(
    "pawfsley:v1:fullclear",
    JSON.stringify({
      profile: { mode: "together", gender: "girl", nickname: "FullClear", username: "FullClear", authMethod: "pawpass" },
      completedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      learnedSigns: truncatedSigns,
      badges: [],
      hearts: 5,
      restoreAt: null,
      streak: { count: 0, lastDate: null, activeDays: [] },
      quest: { date: "", done: [] },
      settings: { sound: true, lang: "en" },
    }),
  );
  resetStoreCacheForTests();

  const state = getGame();
  assert.equal(state.learnedSigns.length, TOTAL_SIGNS);
  assert.ok(state.learnedSigns.includes("cold"));
  assert.ok(state.learnedSigns.includes("cold-illness"));
});

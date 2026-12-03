import assert from "node:assert/strict";
import test from "node:test";
import { dayKey } from "../js/core/rules.js";
import {
  actions,
  dailyQuestModesFor,
  getActiveAccount,
  getGame,
  logOutAccount,
  resetStoreCacheForTests,
  switchAccount,
} from "../js/core/store.js";

function createMemoryStorage() {
  const map = new Map();
  return {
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
      settings: { sound: true, theme: "light", lang: "en" },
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

test("Story Mode levels do not grant a Daily Quest streak; completing 1 Daily Quest stage does", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;
  resetStoreCacheForTests();

  const today = dayKey(new Date());
  switchAccount("QuestTester", { reset: true });
  actions.setProfile({ mode: "together", gender: "girl", nickname: "Quest", username: "QuestTester", authMethod: "pawpass" });

  // Finishing Level 1 unlocks Practice but must NOT start a streak or mark today active.
  actions.completeLevel(1);
  assert.equal(getGame().streak.count, 0);
  assert.equal(getGame().streak.lastDate, null);
  assert.equal(getGame().streak.activeDays.includes(today), false);

  // Before build-conversation is unlocked, Daily Quest only uses the 3 base modes.
  const lockedModes = dailyQuestModesFor(getGame(), today);
  assert.equal(lockedModes.length, 3);
  assert.equal(lockedModes.includes("build-conversation"), false);

  // Completing even 1 stage of today's Daily Quest starts the 1-day streak and marks today active.
  actions.completePractice(lockedModes[0]);
  assert.equal(getGame().streak.count, 1);
  assert.equal(getGame().streak.lastDate, today);
  assert.equal(getGame().streak.activeDays.includes(today), true);
  assert.deepEqual(getGame().quest, { date: today, done: [lockedModes[0]] });
});

test("hydrating a save with a false Story Mode streak today reconciles it back to 0 when quest is 0/3", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;
  const today = dayKey(new Date());
  storage.setItem("pawfsley:active-user-v1", "stalestreak");
  storage.setItem(
    "pawfsley:v1:stalestreak",
    JSON.stringify({
      profile: { mode: "together", gender: "boy", nickname: "Stale", username: "StaleStreak", authMethod: "pawpass" },
      completedLevels: [1],
      learnedSigns: [],
      badges: ["level-1"],
      hearts: 5,
      restoreAt: null,
      streak: { count: 1, lastDate: today, activeDays: [today] },
      quest: { date: "", done: [] },
      settings: { sound: true, theme: "light", lang: "en" },
    }),
  );
  resetStoreCacheForTests();

  const state = getGame();
  assert.equal(state.streak.count, 0);
  assert.equal(state.streak.lastDate, null);
  assert.equal(state.streak.activeDays.includes(today), false);
});

test("unlocking conversations allows build-conversation to enter the Daily Quest shuffle and count for streak", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;
  resetStoreCacheForTests();

  switchAccount("ConvoHero", { reset: true });
  actions.setProfile({ mode: "together", gender: "girl", nickname: "Convo", username: "ConvoHero", authMethod: "pawpass" });
  actions.completeLevel(1);
  actions.completeLevel(2);

  // Completing levels with conversations must still keep streak at 0.
  assert.equal(getGame().streak.count, 0);

  // Across a 2-week range, build-conversation should appear in the shuffled Daily Quest.
  let foundBuildConvo = false;
  for (let day = 1; day <= 14; day += 1) {
    const key = `2026-12-${String(day).padStart(2, "0")}`;
    const modes = dailyQuestModesFor(getGame(), key);
    if (modes.includes("build-conversation")) {
      foundBuildConvo = true;
      break;
    }
  }
  assert.equal(foundBuildConvo, true);
});

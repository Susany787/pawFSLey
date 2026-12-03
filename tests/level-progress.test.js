import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeStoredState } from "../js/core/security.js";
import {
  DEFAULT_STATE,
  actions,
  getGame,
  getLevelCheckpoint,
  resetStoreCacheForTests,
  switchAccount,
} from "../js/core/store.js";

function installMemoryStorage() {
  const map = new Map();
  globalThis.localStorage = {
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
  return map;
}

test("saveLevelProgress persists Story, Lesson, Quiz, and Clue checkpoints while preserving highestStepIndex", () => {
  installMemoryStorage();
  resetStoreCacheForTests();
  switchAccount("kid_checkpoint", { reset: true });

  actions.saveLevelProgress(1, { phaseIndex: 0, storyPage: 2, storyFurthest: 2 });
  let cp = getLevelCheckpoint(getGame(), 1);
  assert.equal(cp.phaseIndex, 0);
  assert.equal(cp.highestStepIndex, 0);
  assert.equal(cp.storyPage, 2);

  actions.saveLevelProgress(1, { phaseIndex: 1, lessonIndex: 3, lessonFurthest: 3 });
  cp = getLevelCheckpoint(getGame(), 1);
  assert.equal(cp.phaseIndex, 1);
  assert.equal(cp.highestStepIndex, 1);
  assert.equal(cp.lessonIndex, 3);

  actions.saveLevelProgress(1, { phaseIndex: 2 });
  cp = getLevelCheckpoint(getGame(), 1);
  assert.equal(cp.phaseIndex, 2);
  assert.equal(cp.highestStepIndex, 2);

  actions.saveLevelProgress(1, { phaseIndex: 1, lessonIndex: 1 });
  cp = getLevelCheckpoint(getGame(), 1);
  assert.equal(cp.phaseIndex, 1);
  assert.equal(cp.highestStepIndex, 2);
  assert.equal(cp.lessonIndex, 1);
  assert.equal(cp.lessonFurthest, 3);

  actions.saveLevelProgress(1, { phaseIndex: 3 });
  cp = getLevelCheckpoint(getGame(), 1);
  assert.equal(cp.phaseIndex, 3);
  assert.equal(cp.highestStepIndex, 3);
});

test("completeLevel clears levelProgress checkpoint so replay starts fresh", () => {
  installMemoryStorage();
  resetStoreCacheForTests();
  switchAccount("kid_done", { reset: true });

  actions.saveLevelProgress(2, { phaseIndex: 3, highestStepIndex: 3, lessonIndex: 4 });
  assert.ok(getLevelCheckpoint(getGame(), 2));

  actions.completeLevel(2);
  assert.equal(getLevelCheckpoint(getGame(), 2), null);
});

test("sanitizeStoredState validates and clamps levelProgress safely", () => {
  const clean = sanitizeStoredState(
    {
      levelProgress: {
        1: { phaseIndex: 2, highestStepIndex: 1, storyPage: 3, lessonIndex: 999, updatedAt: 12345 },
        99: { phaseIndex: 1 },
        bad: { phaseIndex: 1 },
      },
    },
    DEFAULT_STATE,
    { maxLevels: 10, maxHearts: 5 },
  );

  assert.deepEqual(Object.keys(clean.levelProgress), ["1"]);
  assert.equal(clean.levelProgress["1"].phaseIndex, 2);
  assert.equal(clean.levelProgress["1"].highestStepIndex, 2);
  assert.equal(clean.levelProgress["1"].storyPage, 3);
  assert.equal(clean.levelProgress["1"].lessonIndex, 100);
});

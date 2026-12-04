import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildLevelBank } from "../js/core/questions.js";
import {
  COOLDOWN_MS,
  canResetProgress,
  carryIntoClue,
  isLevelUnlocked,
  isOutOfHearts,
  loseHeart,
  pickQuiz,
  recordActivityDay,
  settleHearts,
  visibleStreak,
} from "../js/core/rules.js";
import { BADGES, LEVELS, TOTAL_SIGNS } from "../js/data/content.js";

describe("hearts & 3-minute per-heart regeneration", () => {
  it("starts a 3-minute timer immediately on the first lost heart and does not reset it on further mistakes", () => {
    assert.equal(COOLDOWN_MS, 180_000);
    // 5/5 -> 4/5 at t=0: timer starts at 3:00 
    const after1 = loseHeart({ hearts: 5, restoreAt: null }, 0);
    assert.deepEqual(after1, { hearts: 4, restoreAt: 180_000 });

    // Another mistake at 1:59 left -> 3/5, timer continues from 1:59 without resetting
    const after2 = loseHeart(after1, 61_000);
    assert.deepEqual(after2, { hearts: 3, restoreAt: 180_000 });

    // Timer ends at 3mins = 180k ms -> 4/5 and starts another 3-minute timer
    const regen1 = settleHearts(after2, 180_000);
    assert.deepEqual(regen1, { hearts: 4, restoreAt: 360_000 });

    // Timer ends at t=360k ms -> 5/5 and timer stops
    const regen2 = settleHearts(regen1, 360_000);
    assert.deepEqual(regen2, { hearts: 5, restoreAt: null });
  });

  it("keeps the ongoing timer when reaching 0 hearts and unlocks play as soon as 1 heart restores", () => {
    let h = { hearts: 5, restoreAt: null };
    h = loseHeart(h, 0);      // 4/5
    h = loseHeart(h, 20_000); // 3/5
    h = loseHeart(h, 40_000); // 2/5
    h = loseHeart(h, 60_000); // 1/5
    h = loseHeart(h, 90_000); // 0/5, ongoing timer continues without resetting
    assert.deepEqual(h, { hearts: 0, restoreAt: 180_000 });
    assert.equal(isOutOfHearts(h, 179_999), true);

    // At 3mins, 1 heart restores so player can play again while remaining hearts keep regenerating
    assert.equal(isOutOfHearts(h, 180_000), false);
    const back1 = settleHearts(h, 180_000);
    assert.deepEqual(back1, { hearts: 1, restoreAt: 360_000 });

    // Multiple 3-minute intervals elapsed restores multiple hearts one-by-one up to max
    assert.deepEqual(settleHearts(h, 400_000), { hearts: 2, restoreAt: 540_000 });
    assert.deepEqual(settleHearts(h, 900_000), { hearts: 5, restoreAt: null });
  });

  it("at least 2 hearts carry into the clue step while preserving regeneration until full", () => {
    const low = carryIntoClue({ hearts: 1, restoreAt: 120_000 }, 10_000);
    assert.deepEqual(low, { hearts: 2, restoreAt: 120_000 });
    const four = carryIntoClue({ hearts: 4, restoreAt: 120_000 }, 10_000);
    assert.deepEqual(four, { hearts: 4, restoreAt: 120_000 });
  });
});

describe("quiz & progression", () => {
  it("every lesson level has a bank of 10 questions", () => {
    for (const level of LEVELS.filter((l) => l.signs.length)) {
      assert.equal(buildLevelBank(level).length, 10);
    }
  });

  it("a quiz picks 5 questions with no sign tested twice", () => {
    for (const level of LEVELS.filter((l) => l.signs.length)) {
      const picked = pickQuiz(buildLevelBank(level));
      assert.equal(picked.length, 5);
      assert.equal(new Set(picked.map((q) => q.target)).size, 5);
    }
  });

  it("streaks count consecutive days and reset after skipped days", () => {
    let s = recordActivityDay({ count: 0, lastDate: null, activeDays: [] }, "2026-04-10");
    s = recordActivityDay(s, "2026-04-11");
    assert.equal(s.count, 2);
    assert.equal(visibleStreak(s, "2026-04-11"), 2);
    assert.equal(visibleStreak(s, "2026-04-12"), 2);
    assert.equal(visibleStreak(s, "2026-04-13"), 0);
  });

  it("unlocks levels sequentially and requires all 10 to reset", () => {
    assert.equal(isLevelUnlocked(1, []), true);
    assert.equal(isLevelUnlocked(2, []), false);
    assert.equal(isLevelUnlocked(2, [1]), true);
    assert.equal(canResetProgress([1, 2, 3]), false);
    assert.equal(canResetProgress([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), true);
  });

  it("content keeps 10 levels, 159 unique signs, and 13 badges", () => {
    assert.equal(LEVELS.length, 10);
    assert.equal(TOTAL_SIGNS, 159);
    assert.equal(BADGES.length, 13);

    const allIds = LEVELS.flatMap((l) => l.signs.map((s) => s.id));
    assert.equal(new Set(allIds).size, allIds.length);
  });
});

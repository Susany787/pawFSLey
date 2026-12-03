import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildLevelBank } from "../js/core/questions.js";
import {
  COOLDOWN_MS,
  canResetProgress,
  carryIntoClue,
  isLevelUnlocked,
  loseHeart,
  pickQuiz,
  recordActivityDay,
  settleHearts,
  visibleStreak,
} from "../js/core/rules.js";
import { BADGES, LEVELS, TOTAL_SIGNS } from "../js/data/content.js";

describe("hearts & 3-minute cooldown", () => {
  it("a wrong answer costs one heart", () => {
    assert.deepEqual(loseHeart({ hearts: 5, restoreAt: null }, 0), { hearts: 4, restoreAt: null });
  });

  it("losing the last heart starts a 3-minute cooldown", () => {
    const now = 1_000;
    assert.deepEqual(loseHeart({ hearts: 1, restoreAt: null }, now), { hearts: 0, restoreAt: now + 180_000 });
    assert.equal(COOLDOWN_MS, 180_000);
  });

  it("hearts refill to 5 only after the cooldown ends", () => {
    const out = { hearts: 0, restoreAt: 180_000 };
    assert.equal(settleHearts(out, 179_999).hearts, 0);
    assert.deepEqual(settleHearts(out, 180_000), { hearts: 5, restoreAt: null });
  });

  it("at least 2 hearts carry into the clue step", () => {
    assert.equal(carryIntoClue({ hearts: 1, restoreAt: null }, 0).hearts, 2);
    assert.equal(carryIntoClue({ hearts: 4, restoreAt: null }, 0).hearts, 4);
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

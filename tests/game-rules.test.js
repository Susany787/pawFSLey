import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildLevelBank } from "../js/core/questions.js";
import {
  COOLDOWN_MS,
  canResetProgress,
  carryIntoClue,
  getDailyQuestModes,
  isLevelUnlocked,
  loseHeart,
  pickQuiz,
  reconcileTodayStreak,
  recordActivityDay,
  settleHearts,
  visibleStreak,
} from "../js/core/rules.js";
import { BADGES, DAILY_QUEST_MODES, LEVELS, PRACTICE_MODES, TOTAL_SIGNS } from "../js/data/content.js";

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

  it("reconcileTodayStreak clears false today activity when no Daily Quest stage was completed", () => {
    const soloToday = { count: 1, lastDate: "2026-12-03", activeDays: ["2026-12-03"] };
    assert.deepEqual(reconcileTodayStreak(soloToday, "2026-12-03", false), {
      count: 0,
      lastDate: null,
      activeDays: [],
    });

    const carried = {
      count: 3,
      lastDate: "2026-12-03",
      activeDays: ["2026-12-01", "2026-12-02", "2026-12-03"],
    };
    assert.deepEqual(reconcileTodayStreak(carried, "2026-12-03", false), {
      count: 2,
      lastDate: "2026-12-02",
      activeDays: ["2026-12-01", "2026-12-02"],
    });

    assert.deepEqual(reconcileTodayStreak(soloToday, "2026-12-03", true), soloToday);
  });

  it("getDailyQuestModes shuffles deterministically per day and includes build-conversation only when available", () => {
    const lockedDay1 = getDailyQuestModes("2026-12-03", DAILY_QUEST_MODES);
    assert.equal(lockedDay1.length, 3);
    assert.deepEqual(lockedDay1, getDailyQuestModes("2026-12-03", DAILY_QUEST_MODES));
    assert.equal(lockedDay1.includes("build-conversation"), false);

    const lockedOrders = new Set();
    const unlockedOrders = new Set();
    let sawBuildConversation = false;
    for (let day = 1; day <= 14; day += 1) {
      const key = `2026-12-${String(day).padStart(2, "0")}`;
      const locked = getDailyQuestModes(key, DAILY_QUEST_MODES);
      const unlocked = getDailyQuestModes(key, PRACTICE_MODES);
      assert.equal(locked.length, 3);
      assert.equal(unlocked.length, 3);
      assert.equal(locked.includes("build-conversation"), false);
      if (unlocked.includes("build-conversation")) sawBuildConversation = true;
      lockedOrders.add(locked.join(","));
      unlockedOrders.add(unlocked.join(","));
    }
    assert.ok(lockedOrders.size > 1, "locked 3-mode quest should shuffle across days");
    assert.ok(unlockedOrders.size > 1, "unlocked 4-mode quest should shuffle across days");
    assert.equal(sawBuildConversation, true);

    // Mid-day unlock preserves already completed mode in today's 3-mode list.
    for (let day = 1; day <= 14; day += 1) {
      const key = `2026-12-${String(day).padStart(2, "0")}`;
      const unlockedWithDone = getDailyQuestModes(key, PRACTICE_MODES, ["name-the-sign"]);
      assert.equal(unlockedWithDone.length, 3);
      assert.equal(unlockedWithDone.includes("name-the-sign"), true);
    }
  });

  it("unlocks levels sequentially and requires all 10 to reset", () => {
    assert.equal(isLevelUnlocked(1, []), true);
    assert.equal(isLevelUnlocked(2, []), false);
    assert.equal(isLevelUnlocked(2, [1]), true);
    assert.equal(canResetProgress([1, 2, 3]), false);
    assert.equal(canResetProgress([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), true);
  });

  it("content keeps 10 levels, 158 signs, and 13 badges", () => {
    assert.equal(LEVELS.length, 10);
    assert.equal(TOTAL_SIGNS, 158);
    assert.equal(BADGES.length, 13);
  });
});

/** Pure game rules for PawFSLey (hearts, cooldown, streaks, quizzes, progression). */

export const MAX_HEARTS = 5;
export const COOLDOWN_MS = 3 * 60 * 1000;
export const CLUE_MIN_HEARTS = 2;
export const QUIZ_BANK_SIZE = 10;
export const QUIZ_LENGTH = 5;
export const DAILY_QUEST_GOAL = 3;

export function settleHearts(h, now) {
  if (h.restoreAt !== null && now >= h.restoreAt) {
    return { hearts: MAX_HEARTS, restoreAt: null };
  }
  return h;
}

export function loseHeart(h, now) {
  const cur = settleHearts(h, now);
  if (cur.hearts <= 0) return cur;
  const hearts = cur.hearts - 1;
  return { hearts, restoreAt: hearts === 0 ? now + COOLDOWN_MS : null };
}

export function carryIntoClue(h, now) {
  const cur = settleHearts(h, now);
  if (cur.hearts < CLUE_MIN_HEARTS) return { hearts: CLUE_MIN_HEARTS, restoreAt: null };
  return cur;
}

export function isOutOfHearts(h, now) {
  return settleHearts(h, now).hearts <= 0;
}

export function formatCountdown(msLeft) {
  const total = Math.max(0, Math.ceil(msLeft / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function dayKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function prevDayKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}

export function recordActivityDay(s, today) {
  if (s.lastDate === today) return s;
  const count = s.lastDate !== null && prevDayKey(today) === s.lastDate ? s.count + 1 : 1;
  const activeDays = [...s.activeDays.filter((d) => d !== today), today].slice(-30);
  return { count, lastDate: today, activeDays };
}

export function visibleStreak(s, today) {
  if (s.lastDate === today || (s.lastDate !== null && prevDayKey(today) === s.lastDate)) {
    return s.count;
  }
  return 0;
}

export function reconcileTodayStreak(s, today, hasQuestDoneToday) {
  if (hasQuestDoneToday) return s;
  const hadToday = s.lastDate === today || s.activeDays.includes(today);
  if (!hadToday) return s;

  const activeDays = s.activeDays.filter((d) => d !== today).sort();
  if (activeDays.length === 0) {
    return { count: 0, lastDate: null, activeDays: [] };
  }

  const lastDate = activeDays[activeDays.length - 1];
  let count = 1;
  let cursor = lastDate;
  const daySet = new Set(activeDays);
  while (daySet.has(prevDayKey(cursor))) {
    cursor = prevDayKey(cursor);
    count += 1;
  }
  return { count, lastDate, activeDays: activeDays.slice(-30) };
}

function seededRng(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyQuestModes(dateKey, availableModes, doneToday = [], goal = DAILY_QUEST_GOAL) {
  const pool = Array.from(new Set(availableModes));
  const count = Math.min(goal, pool.length);
  const picked = shuffle(pool, seededRng(`daily-quest:${dateKey}:${pool.length}`)).slice(0, count);
  const validDone = Array.from(new Set(doneToday.filter((m) => pool.includes(m))));
  for (const doneMode of validDone) {
    if (picked.includes(doneMode)) continue;
    const replaceIdx = picked.findLastIndex((m) => !validDone.includes(m));
    if (replaceIdx >= 0) {
      picked[replaceIdx] = doneMode;
    }
  }
  return picked;
}

export function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickQuiz(bank, rng = Math.random, length = QUIZ_LENGTH) {
  const out = [];
  const used = new Set();
  for (const q of shuffle(bank, rng)) {
    if (used.has(q.target)) continue;
    used.add(q.target);
    out.push(q);
    if (out.length === length) break;
  }
  return out;
}

export function canResetProgress(completedLevels, totalLevels = 10) {
  return completedLevels.length >= totalLevels;
}

export function isLevelUnlocked(levelId, completedLevels) {
  return levelId === 1 || completedLevels.includes(levelId - 1);
}

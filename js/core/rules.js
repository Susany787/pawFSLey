/** Pure game rules for PawFSLey (hearts, cooldown, streaks, quizzes, progression). */

export const MAX_HEARTS = 5;
export const COOLDOWN_MS = 3 * 60 * 1000;
export const CLUE_MIN_HEARTS = 2;
export const QUIZ_BANK_SIZE = 10;
export const QUIZ_LENGTH = 5;
export const DAILY_QUEST_GOAL = 3;

export function settleHearts(h, now) {
  if (h.hearts >= MAX_HEARTS) {
    return h.restoreAt === null ? h : { hearts: MAX_HEARTS, restoreAt: null };
  }
  if (h.restoreAt === null) {
    return { hearts: h.hearts, restoreAt: now + COOLDOWN_MS };
  }
  if (now < h.restoreAt) return h;

  const gained = Math.floor((now - h.restoreAt) / COOLDOWN_MS) + 1;
  const hearts = Math.min(MAX_HEARTS, h.hearts + gained);
  const restoreAt = hearts >= MAX_HEARTS ? null : h.restoreAt + gained * COOLDOWN_MS;
  return { hearts, restoreAt };
}

export function loseHeart(h, now) {
  const cur = settleHearts(h, now);
  if (cur.hearts <= 0) return cur;
  const hearts = cur.hearts - 1;
  const restoreAt = cur.restoreAt !== null ? cur.restoreAt : now + COOLDOWN_MS;
  return { hearts, restoreAt };
}

export function carryIntoClue(h, now) {
  const cur = settleHearts(h, now);
  if (cur.hearts < CLUE_MIN_HEARTS) {
    return {
      hearts: CLUE_MIN_HEARTS,
      restoreAt: cur.restoreAt !== null ? cur.restoreAt : now + COOLDOWN_MS,
    };
  }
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

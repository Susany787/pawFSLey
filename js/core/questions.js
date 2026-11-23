import { ALL_SIGNS, getSign } from "../data/content.js";
import { QUIZ_BANK_SIZE, shuffle } from "./rules.js";

function distractors(target, pool, n, rng) {
  const fromPool = shuffle(pool.filter((s) => s.id !== target.id), rng);
  const extra = shuffle(ALL_SIGNS.filter((s) => s.id !== target.id && !fromPool.includes(s)), rng);
  return [...fromPool, ...extra].slice(0, n);
}

export function makeQuestion(kind, target, pool, rng = Math.random, level) {
  switch (kind) {
    case "name-the-sign":
      return { kind, target: target.id, sign: target, options: shuffle([target, ...distractors(target, pool, 3, rng)], rng) };
    case "sign-selection":
      return { kind, target: target.id, sign: target, options: shuffle([target, ...distractors(target, pool, 3, rng)], rng) };
    case "match-pairs":
      return { kind, target: target.id, pairs: [target, ...distractors(target, pool, 3, rng)] };
    case "build-conversation": {
      const conv = level?.conversation;
      if (conv && conv.signIds.includes(target.id)) {
        const seq = conv.signIds.map((id) => getSign(id)).filter(Boolean);
        return { kind, target: target.id, sequence: seq, meaning: conv.meaning };
      }
      const seq = [target, ...distractors(target, pool, 2, rng)];
      return {
        kind,
        target: target.id,
        sequence: seq,
        meaning: { en: seq.map((s) => s.word.en).join(" → "), tl: seq.map((s) => s.word.tl).join(" → ") },
      };
    }
    default:
      return null;
  }
}

export function buildLevelBank(level, rng = Math.random) {
  const signs = level.signs;
  if (signs.length === 0) return [];
  const types = ["name-the-sign", "sign-selection", "match-pairs"];
  const bank = [];
  const convTarget = level.conversation?.signIds.find((id) => signs.some((s) => s.id === id));
  let i = 0;
  while (bank.length < QUIZ_BANK_SIZE) {
    const sign = signs[i % signs.length];
    const round = Math.floor(i / signs.length);
    let kind = types[(i + round) % types.length];
    if (sign.id === convTarget && (round === 1 || signs.length >= QUIZ_BANK_SIZE)) {
      kind = "build-conversation";
    }
    bank.push(makeQuestion(kind, sign, signs, rng, level));
    i++;
  }
  return bank;
}

import { ALL_SIGNS, LEVELS, getSign } from "../data/content.js";
import { QUIZ_BANK_SIZE, shuffle, pickQuiz } from "./rules.js";

const similarSignGroups = [
  ["hi", "hello", "hi-hello"],
  ["fine", "ok"],
  ["not-fine", "not-ok"],
  ["good-evening", "good-night"],
  ["yes", "yes-polite"],
  ["lamb", "sheep"],
];

function areSimilarSigns(a, b) {
  return a.id === b.id ||
    a.word.en.toLowerCase() === b.word.en.toLowerCase() ||
    a.word.tl.toLowerCase() === b.word.tl.toLowerCase() ||
    similarSignGroups.some((group) => group.includes(a.id) && group.includes(b.id));
}

function distractors(target, pool, n, rng) {
  const selected = [];
  const candidates = [...shuffle(pool, rng), ...shuffle(ALL_SIGNS, rng)];

  for (const sign of candidates) {
    if (areSimilarSigns(target, sign)) continue;
    if (selected.some((item) => areSimilarSigns(item, sign))) continue;

    selected.push(sign);

    if (selected.length >= n) break;
  }

  return selected;
}

export function getAvailableConversations(game) {
  return LEVELS.filter((level) => {
    const conv = level.conversation;

    return (
      game.completedLevels.includes(level.id) &&
      Array.isArray(conv?.signIds) &&
      conv.signIds.length >= 2 &&
      conv.signIds.every((id) =>
        !id.startsWith("letter-") &&
        getSign(id) &&
        game.learnedSigns.includes(id)
      )
    );
  });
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

      if (
        !Array.isArray(conv?.signIds) ||
        conv.signIds.length < 2 ||
        !conv.signIds.includes(target.id)
      ) {
        return null;
      }

      const seq = conv.signIds.map((id) => getSign(id));

      if (seq.some((sign) =>
        !sign || sign.id.startsWith("letter-")
      )) {
        return null;
      }

      return {
        kind,
        target: target.id,
        sequence: seq,
        meaning: conv.meaning,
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
    const question =
      makeQuestion(kind, sign, signs, rng, level) ??
      makeQuestion("name-the-sign", sign, signs, rng, level);

    bank.push(question);
    i++;
  }
  return bank;
}

export function buildLevelQuiz(level, rng = Math.random) {
  if (!level.quizGroups?.length) {
    return pickQuiz(buildLevelBank(level, rng), rng);
  }

  const taughtIds = new Set(
    level.quizGroups.flatMap((group) => group.signIds),
  );

  const taughtSigns = level.signs.filter((sign) =>
    taughtIds.has(sign.id),
  );

  const questions = level.quizGroups.map((group) => {
    const candidates = taughtSigns.filter((sign) =>
      group.signIds.includes(sign.id),
    );

    const target = shuffle(candidates, rng)[0];

    if (!target) {
      throw new Error("Quiz group has no valid signs.");
    }

    const pool = [...candidates, ...taughtSigns.filter((sign) => !candidates.includes(sign))];

    return makeQuestion(group.kind, target, pool, rng, level);
  });

  return shuffle(questions, rng).slice(0, 5);
}

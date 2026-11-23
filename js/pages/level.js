import { bindGameFrame, renderGameFrame } from "../components/GameFrame.js";
import { renderHttpErrorCard } from "../components/HttpErrorCard.js";
import { icons } from "../components/icons.js";
import { mountCluePhase } from "../components/level/CluePhase.js";
import { mountDonePhase } from "../components/level/DonePhase.js";
import { mountLessonViewer } from "../components/level/LessonViewer.js";
import { mountQuizPhase } from "../components/level/QuizPhase.js";
import { mountStoryPhase } from "../components/level/StoryPhase.js";
import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { isLevelUnlocked } from "../core/rules.js";
import { actions, getGame } from "../core/store.js";
import { getLevel } from "../data/content.js";
import { t } from "../data/i18n.js";

export function mountLevelPage(root, levelIdParam, signal) {
  const level = getLevel(Number(levelIdParam));
  const g = getGame();

  if (!level) {
    const card = renderHttpErrorCard({
      code: 404,
      path: `/level/${levelIdParam}`,
      detail: `Level ID "${levelIdParam}" does not match any stop on the PawFSLey map.`,
      extraActionHtml: `<a href="${hrefFor("/map")}" class="btn btn-brand btn-lg">${esc(t("backToMap"))}</a>`,
    });
    root.innerHTML = renderGameFrame({ bodyHtml: `<div style="padding:1.5rem 0">${card}</div>`, showHearts: false });
    return null;
  }

  if (!isLevelUnlocked(level.id, g.completedLevels)) {
    const card = renderHttpErrorCard({
      code: 403,
      path: `/level/${levelIdParam}`,
      detail: `Level ${level.id} (${level.place.en}) is locked until prior levels are completed.`,
      extraActionHtml: `<a href="${hrefFor("/map")}" class="btn btn-brand btn-lg">${esc(t("backToMap"))}</a>`,
    });
    root.innerHTML = renderGameFrame({ bodyHtml: `<div style="padding:1.5rem 0">${card}</div>`, showHearts: true });
    bindGameFrame(root, () => {});
    return null;
  }

  let phase = "story";
  let quizProgress = { p: 0, label: "" };
  let phaseAc = null;
  let phaseController = null;

  const steps = level.signs.length
    ? level.clue
      ? ["story", "lesson", "quiz", "clue"]
      : ["story", "lesson", "quiz"]
    : ["story"];

  const stepLabel = () => ({ story: t("story"), lesson: t("lesson"), quiz: t("quiz"), clue: t("clue"), done: "" });

  const paintShellOnly = () => {
    const stepIndex = steps.indexOf(phase);
    const labels = stepLabel();
    const progress = phase === "done" ? undefined : phase === "quiz" ? quizProgress.p : stepIndex / steps.length;
    const progressLabel = phase === "quiz" ? quizProgress.label : `${labels[phase]} · ${stepIndex + 1}/${steps.length}`;
    root.innerHTML = renderGameFrame({
      bodyHtml: `<div data-level-stage></div>`,
      progress,
      progressLabel,
      showHearts: phase === "quiz" || phase === "clue",
    });
    bindGameFrame(root, () => {
      const holder = root.querySelector("[data-level-stage]");
      const existing = holder?.innerHTML;
      paintShellOnly();
      if (holder && existing) root.querySelector("[data-level-stage]").innerHTML = existing;
    });
  };

  const paintPhase = () => {
    phaseAc?.abort();
    phaseAc = new AbortController();
    const mergedSignal = signal ? AbortSignal.any([signal, phaseAc.signal]) : phaseAc.signal;
    phaseController = null;

    paintShellOnly();
    const stage = root.querySelector("[data-level-stage]");
    if (!stage) return;

    if (phase === "story") {
      mountStoryPhase(
        stage,
        level,
        () => {
          phase = level.signs.length ? "lesson" : "done";
          paintPhase();
        },
        mergedSignal,
      );
    } else if (phase === "lesson") {
      mountLessonViewer(
        stage,
        {
          signs: level.signs,
          finishHtml: `<button type="button" data-lv-finish class="btn btn-butter btn-xl flex-1">${esc(t("startQuiz"))}</button>`,
          onFinish: () => {
            phase = "quiz";
            paintPhase();
          },
        },
        mergedSignal,
      );
    } else if (phase === "quiz") {
      phaseController = mountQuizPhase(
        stage,
        {
          level,
          onPass: () => {
            actions.learnSigns(level.signs.map((x) => x.id));
            phase = level.clue ? "clue" : "done";
            paintPhase();
          },
          onProgress: (p, label) => {
            quizProgress = { p, label };
            const fillEl = root.querySelector(".game-progress-fill");
            const lblEl = root.querySelector(".game-progress-label");
            if (fillEl) fillEl.style.width = `${Math.max(4, p * 100)}%`;
            if (lblEl) lblEl.textContent = label;
          },
        },
        mergedSignal,
      );
    } else if (phase === "clue") {
      phaseController = mountCluePhase(
        stage,
        {
          level,
          onSolved: () => {
            phase = "done";
            paintPhase();
          },
        },
        mergedSignal,
      );
    } else if (phase === "done") {
      mountDonePhase(stage, level);
    }
  };

  paintPhase();
  signal?.addEventListener("abort", () => phaseAc?.abort());

  return {
    onHeartRefill: () => {
      phaseController?.onHeartRefill?.();
    },
  };
}

import { bindGameFrame, renderGameFrame } from "../components/GameFrame.js";
import { bindHeartPill, renderHeartPill } from "../components/HeartPill.js";
import { renderHttpErrorCard } from "../components/HttpErrorCard.js";
import { mountCluePhase } from "../components/level/CluePhase.js";
import { mountDonePhase } from "../components/level/DonePhase.js";
import { mountLessonViewer } from "../components/level/LessonViewer.js";
import { mountQuizPhase } from "../components/level/QuizPhase.js";
import { mountStoryPhase } from "../components/level/StoryPhase.js";
import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { isLevelUnlocked } from "../core/rules.js";
import { actions, getGame, subscribe } from "../core/store.js";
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

  let phaseIndex = 0;
  let quizSub = "";
  let phaseAc = null;
  let phaseController = null;

  const defaultFlow = level.signs.length
    ? [
        { type: "story" },
        { type: "lesson" },
        { type: "quiz" },
        ...(level.clue ? [{ type: "clue" }] : []),
        { type: "done" },
      ]
    : [
        { type: "story" },
        { type: "done" },
      ];

  const flow = level.flow ?? defaultFlow;

  let phase = flow[phaseIndex].type;

  const steps = flow
    .filter((step) => step.type !== "done")
    .map((step) => step.type);

  const advancePhase = () => {
    if (phaseIndex >= flow.length - 1) return;

    phaseIndex += 1;
    phase = flow[phaseIndex].type;

    if (phase === "quiz") {
      quizSub = `1/${level.quizGroups?.length || 5}`;
    }

    paintPhase();
  };

  const stepLabel = () => ({ story: t("story"), lesson: t("lesson"), quiz: t("quiz"), clue: t("clue") });

  const paintShellOnly = () => {
    const labels = stepLabel();
    root.innerHTML = renderGameFrame({
      bodyHtml: `<div class="gp-stage" data-level-stage></div>`,
      stepper: {
        steps,
        active: phase,
        activeIndex: phaseIndex,
        doneAll: phase === "done",
        labels,
        sub: phase === "quiz" ? quizSub : "",
      },
      showHearts: phase !== "done",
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
    const currentStep = flow[phaseIndex];
    const nextStep = flow[phaseIndex + 1];
    if (phase === "story") {
      mountStoryPhase(
        stage,
        {
          ...level,
          story: currentStep.slides ?? level.story,
        },
        advancePhase,
        mergedSignal,
      );
    } else if (phase === "lesson") {
      const lessonSigns = currentStep.signIds
        ? currentStep.signIds
            .map((id) => level.signs.find((sign) => sign.id === id))
            .filter(Boolean)
        : level.signs;

      mountLessonViewer(stage, {
          signs: lessonSigns,
          groups: currentStep.groups,
          restrictNavigation: !getGame().completedLevels.includes(level.id),
          finishHtml: `<button type="button" data-lv-finish class="cel-btn cel-btn--teal qv-dock-cta"><span>${esc(t(nextStep?.type === "quiz" ? "startQuiz" : "next"))}</span></button>`,
          onFinish: advancePhase,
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
            advancePhase();
          },
          onProgress: (_p, label) => {
            const match = /(\d+)\D+(\d+)/.exec(label || "");
            quizSub = match ? `${match[1]}/${match[2]}` : "";
            const subEl = root.querySelector("[data-stepper-sub]");
            if (subEl) subEl.textContent = quizSub;
          },
        },
        mergedSignal,
      );
    } else if (phase === "clue") {
      phaseController = mountCluePhase(
        stage,
        {
          level,
          onSolved: advancePhase,
        },
        mergedSignal,
      );
    } else if (phase === "done") {
      mountDonePhase(stage, level);
    }
  };

  const syncHeartPill = () => {
    const slot = root.querySelector("[data-heart-pill]");
    if (!slot || !slot.parentElement) return;
    slot.outerHTML = renderHeartPill("sm");
    bindHeartPill(root, syncHeartPill);
  };

  paintPhase();
  const unsubHearts = subscribe(() => syncHeartPill());
  signal?.addEventListener("abort", () => {
    unsubHearts();
    phaseAc?.abort();
  });

  return {
    onHeartRefill: () => {
      phaseController?.onHeartRefill?.();
    },
  };
}

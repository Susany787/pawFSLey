import { bindGameFrame, renderGameFrame } from "../components/GameFrame.js";
import { bindHeartPill, renderHeartPill } from "../components/HeartPill.js";
import { renderHttpErrorCard } from "../components/HttpErrorCard.js";
import { renderPlayerAvatar } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { mountCluePhase } from "../components/level/CluePhase.js";
import { mountDonePhase } from "../components/level/DonePhase.js";
import { mountLessonViewer } from "../components/level/LessonViewer.js";
import { mountQuizPhase } from "../components/level/QuizPhase.js";
import { mountStoryPhase } from "../components/level/StoryPhase.js";
import { esc } from "../core/html.js";
import { hrefFor, navigate } from "../core/router.js";
import { isLevelUnlocked } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { actions, getGame, getLevelCheckpoint, subscribe } from "../core/store.js";
import { img } from "../data/assets.js";
import { getLevel } from "../data/content.js";
import { t, tx } from "../data/i18n.js";

const EXIT_MODAL_ID = "gp-exit-modal-portal";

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
  const maxActiveStep = Math.max(0, flow.length - 2);
  const saved = getLevelCheckpoint(g, level.id);

  let phaseIndex = saved ? Math.max(0, Math.min(maxActiveStep, saved.phaseIndex)) : 0;
  let highestStepIndex = saved
    ? Math.max(phaseIndex, Math.min(maxActiveStep, saved.highestStepIndex))
    : 0;
  let storyPage = saved ? saved.storyPage : 0;
  let storyFurthest = saved ? saved.storyFurthest : 0;
  let lessonIndex = saved ? saved.lessonIndex : 0;
  let lessonFurthest = saved ? saved.lessonFurthest : 0;

  let phase = flow[phaseIndex].type;
  let quizGateOpen = phase === "quiz";
  let quizSub = "";
  let phaseAc = null;
  let phaseController = null;

  const steps = flow
    .filter((step) => step.type !== "done")
    .map((step) => step.type);

  const isQuizActive = () => phase === "quiz" && !quizGateOpen;

  const persistCheckpoint = (extra = {}) => {
    if (phase === "done") return;
    actions.saveLevelProgress(level.id, {
      phaseIndex,
      highestStepIndex,
      storyPage,
      storyFurthest,
      lessonIndex,
      lessonFurthest,
      ...extra,
    });
  };

  const canJumpToStep = (idx) => {
    if (phase === "done") return false;
    if (isQuizActive()) return false;
    if (!Number.isInteger(idx) || idx < 0 || idx >= steps.length) return false;
    if (idx === phaseIndex) return false;
    if (idx > highestStepIndex) return false;
    const stepType = flow[idx]?.type;
    if (stepType !== "story" && stepType !== "lesson") return false;
    return true;
  };

  const jumpToStep = (targetIdx, { openGateIfQuiz = true } = {}) => {
    if (!Number.isInteger(targetIdx) || targetIdx < 0 || targetIdx >= flow.length) return;
    sfx.tap();
    phaseIndex = targetIdx;
    highestStepIndex = Math.max(highestStepIndex, Math.min(maxActiveStep, phaseIndex));
    phase = flow[phaseIndex].type;
    quizGateOpen = phase === "quiz" ? openGateIfQuiz : false;
    quizSub = phase === "quiz" && !quizGateOpen ? "1/5" : "";
    persistCheckpoint();
    paintPhase();
  };

  const advancePhase = () => {
    if (phaseIndex >= flow.length - 1) return;

    let nextIndex = phaseIndex + 1;
    if (flow[nextIndex]?.type === "quiz" && highestStepIndex > nextIndex) {
      nextIndex = highestStepIndex;
    }

    phaseIndex = nextIndex;
    if (flow[phaseIndex].type !== "done") {
      highestStepIndex = Math.max(highestStepIndex, Math.min(maxActiveStep, phaseIndex));
    }
    phase = flow[phaseIndex].type;
    quizGateOpen = false;
    quizSub = phase === "quiz" ? "1/5" : "";

    persistCheckpoint();
    paintPhase();
  };

  const closeExitModal = () => {
    document.getElementById(EXIT_MODAL_ID)?.remove();
  };

  const openExitModal = () => {
    if (phase === "done") {
      navigate("/map");
      return;
    }
    closeExitModal();
    const inQuiz = isQuizActive();
    const title = inQuiz ? t("exitQuizTitle") : t("exitBreakTitle");
    const body = inQuiz
      ? t("exitQuizBody")
      : t("exitBreakBody", { n: level.id });

    const portal = document.createElement("div");
    portal.id = EXIT_MODAL_ID;
    portal.className = "ooh-backdrop gp-exit-backdrop";
    portal.setAttribute("role", "dialog");
    portal.setAttribute("aria-modal", "true");
    portal.setAttribute("aria-labelledby", "gp-exit-title");
    portal.innerHTML = `
      <div class="gp-exit-card ${inQuiz ? "is-quiz" : ""} animate-pop">
        <img class="gp-exit-watermark" src="${esc(img.home.pawWatermark)}" alt="" aria-hidden="true" draggable="false" />
        <p class="gp-exit-eyebrow">${esc(t("levelN", { n: level.id }))} · ${esc(tx(level.place))}</p>
        <h2 id="gp-exit-title" class="gp-exit-title">${esc(title)}</h2>
        <p class="gp-exit-body">${esc(body)}</p>
        <div class="gp-exit-actions">
          <button type="button" data-exit-leave class="qv-btn-secondary gp-exit-btn">
            <span>${esc(t("leaveLevel"))}</span>
          </button>
          <button type="button" data-exit-stay class="cel-btn cel-btn--purple gp-exit-btn">
            <span>${esc(t("keepPlaying"))}</span>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(portal);

    portal.addEventListener("click", (e) => {
      if (e.target === portal) {
        sfx.tap();
        closeExitModal();
      }
    });
    portal.querySelector("[data-exit-stay]")?.addEventListener("click", () => {
      sfx.tap();
      closeExitModal();
    });
    portal.querySelector("[data-exit-leave]")?.addEventListener("click", () => {
      sfx.tap();
      persistCheckpoint();
      closeExitModal();
      navigate("/map");
    });
  };

  const stepLabel = () => ({ story: t("story"), lesson: t("lesson"), quiz: t("quiz"), clue: t("clue") });

  const bindShellEvents = () => {
    bindGameFrame(
      root,
      () => {
        const holder = root.querySelector("[data-level-stage]");
        const existing = holder?.innerHTML;
        paintShellOnly();
        if (holder && existing) root.querySelector("[data-level-stage]").innerHTML = existing;
      },
      {
        onClose: openExitModal,
        onStepJump: (idx) => {
          if (canJumpToStep(idx)) {
            jumpToStep(idx, { openGateIfQuiz: true });
          }
        },
      },
    );
  };

  const paintShellOnly = () => {
    const labels = stepLabel();
    root.innerHTML = renderGameFrame({
      bodyHtml: `<div class="gp-stage" data-level-stage></div>`,
      stepper: {
        steps,
        active: phase,
        activeIndex: phaseIndex,
        highestIndex: highestStepIndex,
        doneAll: phase === "done",
        lockedDuringQuiz: isQuizActive(),
        canJumpTo: canJumpToStep,
        labels,
        sub: isQuizActive() ? quizSub : "",
      },
      showHearts: phase !== "done",
    });
    bindShellEvents();
  };

  const findNearestLessonIndex = () => {
    for (let k = phaseIndex - 1; k >= 0; k -= 1) {
      if (flow[k]?.type === "lesson") return k;
    }
    const anyLesson = flow.findIndex((s) => s.type === "lesson");
    return anyLesson >= 0 ? anyLesson : 0;
  };

  const renderQuizGate = (stage) => {
    const lessonIdx = findNearestLessonIndex();
    const sceneSrc = img.scenes[level.id - 1] || level.scene || img.mapPlaces[level.id];
    stage.innerHTML = `
      <section class="gp-quiz-gate-wrap">
        <div class="gp-quiz-gate-card animate-pop">
          <span class="postcard-tape postcard-tape--left" aria-hidden="true"></span>
          <span class="postcard-tape postcard-tape--right" aria-hidden="true"></span>

          <div class="gp-quiz-gate-visual">
            <div class="gp-quiz-gate-scene">
              <img src="${esc(sceneSrc)}" alt="" draggable="false" />
              <div class="gp-quiz-gate-avatar" aria-hidden="true">
                ${renderPlayerAvatar(undefined, "width:100%;height:100%")}
              </div>
              <span class="gp-quiz-gate-stamp">5 QUESTIONS</span>
            </div>
          </div>

          <div class="gp-quiz-gate-main">
            <img class="gp-quiz-gate-watermark" src="${esc(img.home.pawWatermark)}" alt="" aria-hidden="true" draggable="false" />
            <p class="gp-quiz-gate-eyebrow">${esc(t("levelN", { n: level.id }))} · ${esc(tx(level.place))}</p>
            <h2 class="gp-quiz-gate-title">${esc(t("quizGateTitle"))}</h2>
            <p class="gp-quiz-gate-body">${esc(t("quizGateBody"))}</p>
            <div class="gp-quiz-gate-rule">
              ${icons.lock("size-4")}
              <span>${esc(t("quizGateRule"))}</span>
            </div>
            <div class="gp-quiz-gate-actions">
              <button type="button" data-gate-review class="qv-btn-secondary gp-quiz-gate-btn">
                ${icons.bookOpen("size-4")}
                <span>${esc(t("reviewFslSigns"))}</span>
              </button>
              <button type="button" data-gate-start class="cel-btn cel-btn--teal gp-quiz-gate-btn">
                <span>${esc(t("startQuiz"))}</span>
                ${icons.chevronRight("size-5")}
              </button>
            </div>
          </div>
        </div>
      </section>
    `;

    stage.querySelector("[data-gate-review]")?.addEventListener("click", () => {
      jumpToStep(lessonIdx, { openGateIfQuiz: false });
    });
    stage.querySelector("[data-gate-start]")?.addEventListener("click", () => {
      sfx.tap();
      quizGateOpen = false;
      quizSub = "1/5";
      persistCheckpoint();
      paintPhase();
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
        {
          initialPage: storyPage,
          initialFurthest: storyFurthest,
          onPageChange: (page, furthest) => {
            storyPage = page;
            storyFurthest = Math.max(storyFurthest, furthest);
            persistCheckpoint();
          },
        },
      );
    } else if (phase === "lesson") {
      const lessonSigns = currentStep.signIds
        ? currentStep.signIds
            .map((id) => level.signs.find((sign) => sign.id === id))
            .filter(Boolean)
        : level.signs;

      const alreadyPassedQuiz = nextStep?.type === "quiz" && highestStepIndex > phaseIndex + 1;
      const finishLabelKey = alreadyPassedQuiz
        ? "clue"
        : nextStep?.type === "quiz"
          ? "startQuiz"
          : "next";

      mountLessonViewer(
        stage,
        {
          signs: lessonSigns,
          groups: currentStep.groups,
          restrictNavigation: !getGame().completedLevels.includes(level.id) && highestStepIndex <= phaseIndex,
          initialIndex: lessonIndex,
          initialFurthest: lessonFurthest,
          onIndexChange: (idx, furthest) => {
            lessonIndex = idx;
            lessonFurthest = Math.max(lessonFurthest, furthest);
            persistCheckpoint();
          },
          onLearnSign: (signId) => {
            if (signId) actions.learnSigns([signId]);
          },
          finishHtml: `<button type="button" data-lv-finish class="cel-btn cel-btn--teal qv-dock-cta"><span>${esc(t(finishLabelKey))}</span></button>`,
          onFinish: advancePhase,
        },
        mergedSignal,
      );
    } else if (phase === "quiz") {
      if (quizGateOpen) {
        renderQuizGate(stage);
      } else {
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
      }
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

  persistCheckpoint();
  paintPhase();
  const unsubHearts = subscribe(() => syncHeartPill());
  signal?.addEventListener("abort", () => {
    closeExitModal();
    unsubHearts();
    phaseAc?.abort();
  });

  return {
    onHeartRefill: () => {
      phaseController?.onHeartRefill?.();
    },
  };
}

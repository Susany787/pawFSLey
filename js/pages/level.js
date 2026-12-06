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
import { api, cloudMode } from "../core/cloud-client.js";
import { actions, adventureEvent, getGame, getLevelCheckpoint, subscribe, waitForCloudSync } from "../core/store.js";
import { img } from "../data/assets.js";
import { getLevel } from "../data/content.js";
import { cloudMessage, t, tx } from "../data/i18n.js";

const EXIT_MODAL_ID = "gp-exit-modal-portal";

export function mountLevelPage(root, levelIdParam, signal, run) {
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

  if (run?.page === 1 && !g.completedLevels.includes(1) && phaseIndex === 0 && storyFurthest === 0) {
    storyPage = storyFurthest = run.page;
  }
  let phase = flow[phaseIndex].type;
  let quizGateOpen = phase === "quiz";
  let quizSub = "";
  let phaseAc = null;
  let phaseController = null;
  let quizAttempt = null;

  const username = g.profile?.username;
  let firstEventId;
  async function confirmFirstPanel() {
    if (run.page === 1) return;
    firstEventId ??= crypto.randomUUID();
    try {
      run = await api("/me/runs/" + run.id + "/events", "POST", {
        eventId: firstEventId, revision: run.revision, type: "advanceStory",
      }, username);
    } catch (error) {
      if (error.message === "stale_checkpoint") {
        const latest = await api("/me", "GET", undefined, username);
        if (latest.run?.id === run.id && latest.run.page === 1) { run = latest.run; return; }
      }
      throw error;
    }
  }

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
    quizSub = "";
    persistCheckpoint();
    paintPhase();
  };

  let completing=false, completionEvent, wasReplay;
  const advancePhase = async () => {
    if (phaseIndex >= flow.length - 1) return;

    let nextIndex = phaseIndex + 1;
    if (flow[nextIndex]?.type === "quiz" && highestStepIndex > nextIndex) {
      nextIndex = highestStepIndex;
    }

    if(cloudMode && flow[nextIndex].type==="done"){
      if(completing) return;
      completing=true;
      completionEvent ??= crypto.randomUUID();
      wasReplay=g.completedLevels.includes(level.id);
      try {
        await adventureEvent(level.id,"complete",completionEvent);
        if(signal?.aborted) return;
      } catch(error){
        if(!signal?.aborted){
          let note=root.querySelector("[data-completion-error]");
          if(!note){ note=document.createElement("div"); note.dataset.completionError=""; note.setAttribute("role","status"); root.querySelector("[data-level-stage]").append(note); }
          note.innerHTML=esc(cloudMessage(error))+' <button type="button" class="qv-btn-secondary">'+esc(t("tryAgain"))+'</button>';
          note.querySelector("button").onclick=advancePhase;
        }
        return;
      } finally { completing=false; }
    }
    phaseIndex = nextIndex;
    if (flow[phaseIndex].type !== "done") {
      highestStepIndex = Math.max(highestStepIndex, Math.min(maxActiveStep, phaseIndex));
    }
    phase = flow[phaseIndex].type;
    quizGateOpen = cloudMode && phase === "quiz";
    quizSub = "";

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
    const body = cloudMode ? t(inQuiz ? "cloudQuizExit" : "cloudScope") : inQuiz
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
      syncHeartPill,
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
            <p class="qv-dock-hint" data-gate-loading role="status" hidden></p>
            <p class="gp-quiz-gate-error" data-gate-error role="status" aria-live="polite" hidden></p>
          </div>
        </div>
      </section>
    `;

    stage.querySelector("[data-gate-review]")?.addEventListener("click", () => {
      jumpToStep(lessonIdx, { openGateIfQuiz: false });
    });
    let startEventId;
    stage.querySelector("[data-gate-start]")?.addEventListener("click", async (event) => {
      sfx.tap();
      const button=event.currentTarget;
      if (button.disabled) return;
      button.disabled=true;
      const loadingNote=stage.querySelector("[data-gate-loading]");
      const errorNote=stage.querySelector("[data-gate-error]");
      if (errorNote) { errorNote.hidden=true; errorNote.textContent=""; }
      let started=null;
      try {
        if (cloudMode) {
          button.setAttribute("aria-busy","true");
          loadingNote.textContent=t("cloudSavingProgress"); loadingNote.hidden=false;
          await waitForCloudSync();
          if (!button.isConnected) return;
          const confirmed=getLevelCheckpoint(getGame(),level.id);
          if (confirmed?.phaseIndex!==phaseIndex) throw new Error("lesson_required");
          loadingNote.textContent=t("cloudGettingQuiz");
          startEventId ??= crypto.randomUUID();
          for(let attempt=0;attempt<3;attempt+=1) {
            try {
              started=await api(`/me/levels/${level.id}/quiz`,"POST",{eventId:startEventId},username);
              break;
            } catch(error) {
              const transient=error.name==="TimeoutError"||!error.status||error.status>=500;
              if(!transient||attempt===2||!button.isConnected) throw error;
              await new Promise(resolve=>setTimeout(resolve,150*(attempt+1)));
            }
          }
          if (!button.isConnected) return;
          quizAttempt=started;
          actions.setCloudHearts(started.hearts,username);
        }
      } catch (error) {
        button.disabled=false; button.removeAttribute("aria-busy"); loadingNote.hidden=true;
        if (errorNote) { errorNote.textContent=cloudMessage(error); errorNote.hidden=false; }
        return;
      }
      quizGateOpen = false;
      quizSub = started?.status === "active" && Number.isInteger(started.questionIndex) && started.questions?.length
        ? `${started.questionIndex + 1}/${started.questions.length}`
        : "";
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

    if (phase === "story" || phase === "lesson") {
      window.addEventListener("keydown", event => {
        if (event.key !== "Enter" || event.defaultPrevented || event.isComposing ||
            event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const next = stage.querySelector("[data-story-next], [data-lv-next], [data-lv-finish]");
        const target = event.target === window || event.target === document ? document.activeElement : event.target;
        if (!next || (target !== document.body && target !== document.documentElement && target !== next)) return;
        if (document.querySelector('dialog[open], [role="dialog"]:not([hidden]), [aria-modal="true"]:not([hidden])')) {
          if (target === next) event.preventDefault();
          return;
        }
        event.preventDefault();
        if (!event.repeat && !next.disabled) next.click();
      }, { signal: mergedSignal });
    }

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
          confirmFirstPanel: cloudMode && level.id === 1 && phaseIndex === 0 ? confirmFirstPanel : undefined,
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
            if (!cloudMode && signId) actions.learnSigns([signId]);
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
            username,
            quizAttempt,
            onPass: () => {
              quizSub = "";
              root.querySelector("[data-stepper-sub]")?.remove();
              if (!cloudMode) actions.learnSigns(level.signs.map((x) => x.id));
              advancePhase();
            },
            onProgress: (_progress, _label, questionIndex, questionCount) => {
              quizSub = Number.isInteger(questionIndex) && Number.isInteger(questionCount) && questionCount > 0
                ? `${questionIndex + 1}/${questionCount}`
                : "";
              const subEl = root.querySelector("[data-stepper-sub]");
              if (subEl) {
                subEl.textContent = quizSub;
                subEl.hidden = !quizSub;
              }
            },
          },
          mergedSignal,
        );
      }
    } else if (phase === "clue") {
      const mountClue=()=>{
        if(mergedSignal.aborted) return;
        phaseController = mountCluePhase(
        stage,
        {
          level,
          onSolved: advancePhase,
        },
        mergedSignal,
      );
      };
      if(cloudMode) waitForCloudSync().then(mountClue, () => {});
      else mountClue();
    } else if (phase === "done") {
      mountDonePhase(stage, level, wasReplay);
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
  let previous=getGame();
  const unsubHearts = subscribe(state => {
    if (state.hearts!==previous.hearts || state.restoreAt!==previous.restoreAt) syncHeartPill();
    previous=state;
  });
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

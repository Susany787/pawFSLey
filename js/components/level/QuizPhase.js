import { buildLevelQuiz } from "../../core/questions.js";
import { actions, getGame } from "../../core/store.js";
import { t } from "../../data/i18n.js";
import { getHeartStatus } from "../HeartPill.js";
import { renderOutOfHearts } from "../OutOfHearts.js";
import { mountQuestionView } from "../QuestionView.js";
import { api, cloudMode } from "../../core/cloud-client.js";

export function mountQuizPhase(container, { level, onPass, onProgress, username, quizAttempt }, signal) {
  let attempt = quizAttempt || null;
  let questions = cloudMode ? quizAttempt.questions : buildLevelQuiz(level);
  let i = attempt?.questionIndex || 0;
  let failed = attempt?.status === "failed";
  let pending = false;
  let failedSubmission = null;
  let qAc = null;

  const startAttempt = async () => {
    if (pending) return;
    pending=true;
    try {
      attempt=await api(`/me/levels/${level.id}/quiz`,"POST",{eventId:crypto.randomUUID()},username);
      if (signal?.aborted) return;
      questions=attempt.questions; i=attempt.questionIndex; failed=attempt.status==="failed";
      actions.setCloudHearts(attempt.hearts,username);
      pending=false;
      paint();
    } catch { if (!signal?.aborted) showCloudError(); }
    finally { pending=false; }
  };

  const showCloudError = (retry=startAttempt) => {
    if (!cloudMode) return;
    let box=container.querySelector("[data-quiz-sync-error]");
    if (!box) { box=document.createElement("div"); box.dataset.quizSyncError=""; box.className="qv-cloud-error"; container.append(box); }
    box.innerHTML=`<span>${t("cloudError")}</span> <button type="button" class="qv-btn-secondary" data-quiz-answer-retry>${t("tryAgain")}</button>`;
    box.querySelector("[data-quiz-answer-retry]")?.addEventListener("click",()=>{
      box.remove();
      retry();
    });
  };

  const submitCloudAnswer = async (answer,eventId=crypto.randomUUID()) => {
    if (!attempt || pending || attempt.status!=="active") return null;
    pending=true; failedSubmission={answer,eventId};
    const body={eventId,attemptId:attempt.attemptId,revision:attempt.revision,heartRevision:attempt.hearts.revision,
      questionIndex:attempt.questionIndex,answer};
    try {
      let result;
      for (let n=0;n<3;n+=1) {
        try { result=await api(`/me/levels/${level.id}/quiz/answers`,"POST",body,username); break; }
        catch(error) {
          if (signal?.aborted) return null;
          if (error.message==="stale_quiz" || error.message==="quiz_not_active") {
            const latest=await api(`/me/levels/${level.id}/quiz`,"POST",{eventId:crypto.randomUUID()},username);
            if (signal?.aborted) return null;
            attempt=latest; questions=latest.questions; i=latest.questionIndex; actions.setCloudHearts(latest.hearts,username);
            failed=latest.status==="failed"; pending=false; failedSubmission=null; container.querySelector("[data-quiz-sync-error]")?.remove(); if (!signal?.aborted) paint(); return null;
          }
          if (error.name==="TimeoutError" || error.status || n===2) throw error;
          await new Promise(resolve=>setTimeout(resolve,150*(n+1)));
        }
      }
      if (!result) throw new Error("unconfirmed");
      attempt={...attempt,revision:result.revision,questionIndex:result.questionIndexNext,status:result.status,
        matchedIds:result.matchedIds,hearts:result.hearts};
      actions.setCloudHearts(result.hearts,username);
      if (signal?.aborted) return null;
      failedSubmission=null; container.querySelector("[data-quiz-sync-error]")?.remove();
      if (result.status==="failed") { failed=true; window.setTimeout(()=>{ if(!signal?.aborted) showOverlay(); },650); }
      return {correct:result.correct,confirmed:true};
    } catch {
      if (signal?.aborted) return null;
      return new Promise(resolve => showCloudError(() => resolve(submitCloudAnswer(answer,eventId))));
    }
    finally { pending=false; }
  };

  const restart = () => {
    if (cloudMode) { void startAttempt(); return; }
    questions = buildLevelQuiz(level); i = 0; failed = false; paint();
  };

  const showOverlay = () => {
    const existing = container.querySelector(".ooh-backdrop");
    if (existing) existing.remove();

    const under = container.querySelector("[data-quiz-under]");
    if (under) {
      under.setAttribute("inert", "");
      under.setAttribute("aria-hidden", "true");
      under.classList.add("is-under-modal");
    }

    container.insertAdjacentHTML("beforeend", renderOutOfHearts(true));
    container.querySelector("[data-out-retry]")?.addEventListener("click", restart);
  };

  const paint = () => {
    if (cloudMode && attempt?.status==="passed") { onPass(); return; }
    qAc?.abort();
    qAc = new AbortController();
    const mergedSignal = signal ? AbortSignal.any([signal, qAc.signal]) : qAc.signal;

    const { out } = getHeartStatus();
    onProgress(i / questions.length, t("question", { i: i + 1, n: questions.length }), i, questions.length);

    const isBlocked = failed || (out && i === 0);
    const q = questions[i];

    container.innerHTML = `<div class="gp-quiz-under ${isBlocked ? "is-under-modal" : ""}" data-quiz-under ${isBlocked ? 'inert aria-hidden="true"' : ""}></div>`;
    const underEl = container.querySelector("[data-quiz-under]");

    mountQuestionView(
      underEl,
      {
        q,
        practice: false,
        onAnswer: cloudMode ? (answer)=>submitCloudAnswer(answer) : undefined,
        onWrong: (answer) => {
          actions.loseHeart();
          if (getGame().hearts <= 0) {
            window.setTimeout(() => {
              if (!signal?.aborted) {
                failed = true;
                showOverlay();
              }
            }, 650);
          }
        },
        onCorrect: () => undefined,
        onMatchPair: undefined,
        onNext: () => {
          if (pending || failedSubmission) return;
          if (cloudMode) {
            if (attempt?.status==="passed" && i>=questions.length-1) { onPass(); return; }
            i=attempt?.questionIndex ?? i+1; questions=attempt?.questions ?? questions; paint(); return;
          }
          if (i + 1 >= questions.length) onPass();
          else {
            i += 1;
            paint();
          }
        },
        isLocked: () => pending || Boolean(failedSubmission) || getHeartStatus().out,
      },
      mergedSignal,
    );

    if (isBlocked) {
      failed = true;
      showOverlay();
    }
  };

  paint();
  signal?.addEventListener("abort", () => qAc?.abort());
  return {
    onHeartRefill: () => {
      if (failed) showOverlay();
    },
  };
}

import { buildLevelBank } from "../../core/questions.js";
import { pickQuiz } from "../../core/rules.js";
import { actions, getGame } from "../../core/store.js";
import { t } from "../../data/i18n.js";
import { getHeartStatus } from "../HeartPill.js";
import { renderOutOfHearts } from "../OutOfHearts.js";
import { mountQuestionView } from "../QuestionView.js";

export function mountQuizPhase(container, { level, onPass, onProgress }, signal) {
  let questions = pickQuiz(buildLevelBank(level));
  let i = 0;
  let failed = false;
  let qAc = null;

  const restart = () => {
    questions = pickQuiz(buildLevelBank(level));
    i = 0;
    failed = false;
    paint();
  };

  const showOverlay = () => {
    // Keep the dimmed quiz visible underneath the floating 2-column pop-up!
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
    qAc?.abort();
    qAc = new AbortController();
    const mergedSignal = signal ? AbortSignal.any([signal, qAc.signal]) : qAc.signal;

    const { out } = getHeartStatus();
    onProgress(i / questions.length, t("question", { i: i + 1, n: questions.length }));

    const isBlocked = failed || (out && i === 0);
    const q = questions[i];

    container.innerHTML = `<div class="gp-quiz-under ${isBlocked ? "is-under-modal" : ""}" data-quiz-under ${isBlocked ? 'inert aria-hidden="true"' : ""}></div>`;
    const underEl = container.querySelector("[data-quiz-under]");

    mountQuestionView(
      underEl,
      {
        q,
        practice: false,
        onWrong: () => {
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
        onCorrect: () => {},
        onNext: () => {
          if (i + 1 >= questions.length) onPass();
          else {
            i += 1;
            paint();
          }
        },
        isLocked: () => getHeartStatus().out,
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

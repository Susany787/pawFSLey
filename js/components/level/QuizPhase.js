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

  const paint = () => {
    qAc?.abort();
    qAc = new AbortController();
    const mergedSignal = signal ? AbortSignal.any([signal, qAc.signal]) : qAc.signal;

    const { out } = getHeartStatus();
    onProgress(i / questions.length, t("question", { i: i + 1, n: questions.length }));

    if (failed || (out && i === 0)) {
      container.innerHTML = renderOutOfHearts(true);
      container.querySelector("[data-out-retry]")?.addEventListener("click", restart);
      return;
    }

    const q = questions[i];
    mountQuestionView(
      container,
      {
        q,
        practice: false,
        onWrong: () => {
          actions.loseHeart();
          if (getGame().hearts <= 0) {
            window.setTimeout(() => {
              if (!signal?.aborted) {
                failed = true;
                paint();
              }
            }, 700);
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
  };

  paint();
  signal?.addEventListener("abort", () => qAc?.abort());
  return { onHeartRefill: () => failed && paint() };
}

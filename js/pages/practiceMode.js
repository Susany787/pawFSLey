import { renderGameFrame } from "../components/GameFrame.js";
import { renderHttpErrorCard } from "../components/HttpErrorCard.js";
import { mountQuestionView } from "../components/QuestionView.js";
import { MODE_LABEL } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { makeQuestion } from "../core/questions.js";
import { hrefFor } from "../core/router.js";
import { shuffle } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { actions, getGame } from "../core/store.js";
import { ALL_SIGNS, LEVELS, PRACTICE_MODES } from "../data/content.js";
import { t } from "../data/i18n.js";

const ROUNDS = 5;

export function mountPracticeModePage(root, mode, signal) {
  if (!PRACTICE_MODES.includes(mode)) {
    const card = renderHttpErrorCard({
      code: 404,
      path: `/practice/${mode}`,
      detail: `Practice mode "${mode}" does not exist.`,
      extraActionHtml: `<a href="${hrefFor("/practice")}" class="btn btn-brand btn-lg">${esc(t("back"))}</a>`,
    });
    root.innerHTML = renderGameFrame({ bodyHtml: `<div style="padding:1.5rem 0">${card}</div>`, showHearts: false, closeTo: "/practice" });
    return;
  }

  let questions = [];
  let i = 0;
  let done = false;
  let qAc = null;

  const initSession = () => {
    const g = getGame();
    const learned = ALL_SIGNS.filter((s) => g.learnedSigns.includes(s.id));
    const pool = learned.length >= 4 ? learned : LEVELS[0].signs;
    questions = shuffle(pool)
      .slice(0, ROUNDS)
      .map((sign) => {
        const level = LEVELS.find((l) => l.signs.some((x) => x.id === sign.id));
        return makeQuestion(mode, sign, pool, Math.random, level);
      });
    i = 0;
    done = false;
  };

  const paint = () => {
    qAc?.abort();
    qAc = new AbortController();
    const mergedSignal = signal ? AbortSignal.any([signal, qAc.signal]) : qAc.signal;

    if (done) {
      root.innerHTML = renderGameFrame({
        closeTo: "/practice",
        showHearts: false,
        bodyHtml: `
          <div style="margin:0 auto;display:flex;max-width:28rem;flex-direction:column;align-items:center;padding:3rem 0;text-align:center">
            <span class="animate-pop" style="color:var(--orange)">${icons.party("size-20")}</span>
            <h1 class="font-display" style="margin-top:1rem;font-size:2.25rem;font-weight:800;color:var(--ink)">${esc(t("practiceDone"))}</h1>
            <p style="margin-top:0.5rem;border-radius:9999px;background:var(--mint);padding:0.375rem 1rem;font-weight:600;color:var(--forest)">${esc(t("practiceSub"))}</p>
            <div style="margin-top:2rem;display:flex;width:100%;flex-wrap:wrap;gap:0.75rem">
              <button type="button" data-pm-again class="btn btn-soft btn-xl flex-1">${esc(t("practiceAgain"))}</button>
              <a href="${hrefFor("/practice")}" class="btn btn-brand btn-xl flex-1">${esc(t("continueBtn"))}</a>
            </div>
          </div>
        `,
      });
      root.querySelector("[data-pm-again]")?.addEventListener("click", () => {
        initSession();
        paint();
      });
      return;
    }

    const q = questions[i];
    root.innerHTML = renderGameFrame({
      closeTo: "/practice",
      showHearts: false,
      progress: i / questions.length,
      progressLabel: `${t(MODE_LABEL[mode])} · ${i + 1}/${questions.length}`,
      bodyHtml: `
        <p style="margin:0 auto 0.75rem;max-width:64rem;font-size:0.875rem;font-weight:700;color:var(--forest)">💚 ${esc(t("practiceSub"))}</p>
        <div data-pm-stage></div>
      `,
    });

    mountQuestionView(
      root.querySelector("[data-pm-stage]"),
      {
        q,
        practice: true,
        onWrong: () => {},
        onCorrect: () => {},
        onNext: () => {
          if (i + 1 >= questions.length) {
            actions.completePractice(mode);
            sfx.win();
            done = true;
          } else {
            i += 1;
          }
          paint();
        },
        isLocked: () => false,
      },
      mergedSignal,
    );
  };

  initSession();
  paint();
  signal?.addEventListener("abort", () => qAc?.abort());
}

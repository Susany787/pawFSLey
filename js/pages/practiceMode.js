import { renderGameFrame } from "../components/GameFrame.js";
import { renderHttpErrorCard } from "../components/HttpErrorCard.js";
import { mountQuestionView } from "../components/QuestionView.js";
import { MODE_LABEL, getQuestSummary, renderConfetti, renderPlayerAvatar } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { makeQuestion, getAvailableConversations } from "../core/questions.js";
import { hrefFor } from "../core/router.js";
import { DAILY_QUEST_GOAL, shuffle } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { actions, getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { ALL_SIGNS, LEVELS, PRACTICE_MODES } from "../data/content.js";
import { currentLang, t } from "../data/i18n.js";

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

  if (mode === "build-conversation" && getAvailableConversations(getGame()).length === 0) {
    const card = renderHttpErrorCard({
      code: 403,
      path: `/practice/${mode}`,
      detail: currentLang() === "tl"
        ? "Matuto muna ng mga pag-uusap sa Story Mode."
        : "Learn conversations in Story Mode first.",
      extraActionHtml: `<a href="${hrefFor("/practice")}" class="btn btn-brand btn-lg">${esc(t("back"))}</a>`,
    });

    root.innerHTML = renderGameFrame({
      bodyHtml: `<div style="padding:1.5rem 0">${card}</div>`,
      showHearts: false,
      closeTo: "/practice",
    });

    return;
  }

  let questions = [];
  let i = 0;
  let done = false;
  let qAc = null;

  const initSession = () => {
    const g = getGame();

    const learned = ALL_SIGNS.filter((s) =>
      g.learnedSigns.includes(s.id)
    );

    if (mode === "build-conversation") {
      const available = getAvailableConversations(g);

      questions = shuffle(available)
        .slice(0, ROUNDS)
        .map((level) => {
          const target = learned.find((sign) => sign.id === level.conversation.signIds[0]);
          return makeQuestion( mode, target, learned, Math.random, level);
        })
        .filter(Boolean);
    } else {
      const pool =
        learned.length >= 4 ? learned : LEVELS[0].signs;

      questions = shuffle(pool)
        .slice(0, ROUNDS)
        .map((sign) => {
          const level = LEVELS.find((l) => l.signs.some((x) => x.id === sign.id));
          return makeQuestion(mode, sign, pool, Math.random, level);
        });
    }

    i = 0;
    done = false;
  };

  const paint = () => {
    qAc?.abort();
    qAc = new AbortController();
    const mergedSignal = signal ? AbortSignal.any([signal, qAc.signal]) : qAc.signal;

    if (done) {
      const tl = currentLang() === "tl";
      const { count, streak } = getQuestSummary();
      const totalRounds = questions.length || ROUNDS;
      const modeTheme = {
        "name-the-sign": "teal",
        "sign-selection": "amber",
        "match-pairs": "coral",
        "build-conversation": "sky",
      }[mode] || "purple";
      const streakVal = streak > 0
        ? (tl ? `${streak} ${streak === 1 ? "ARAW" : "ARAW"}` : `${streak} ${streak === 1 ? "DAY" : "DAYS"}`)
        : (tl ? "Simulan!" : "Started!");
      const roundsLabel = tl ? "Mga Tanong" : "Rounds Done";
      const backPracticeLabel = tl ? "Bumalik sa Practice" : "Back to Practice";

      root.innerHTML = renderGameFrame({
        closeTo: "/practice",
        showHearts: false,
        bodyHtml: `
          <section class="pm-done-open">
            <div class="pm-done-canvas">
              <div class="pm-done-glow" aria-hidden="true"></div>
              ${renderConfetti(28)}

              <div class="pm-done-stage animate-pop">
                <div class="pm-done-hero-row">
                  <img class="pm-done-sparkle pm-done-sparkle--l" src="${esc(img.home.sparkles)}" alt="" aria-hidden="true" draggable="false" />
                  <div class="pm-done-avatar-wrap animate-bob">
                    ${renderPlayerAvatar(undefined, "width:100%;height:100%")}
                    <span class="pm-done-avatar-check" aria-hidden="true">${icons.check("size-5")}</span>
                  </div>
                  <img class="pm-done-sparkle pm-done-sparkle--r" src="${esc(img.home.sparkles)}" alt="" aria-hidden="true" draggable="false" />
                </div>

                <span class="pm-done-mode-pill pm-done-mode-pill--${modeTheme}">${esc(t(MODE_LABEL[mode]))}</span>

                <h1 class="pm-done-title">${esc(t("practiceDone"))}</h1>
                <p class="pm-done-sub">${esc(t("practiceSub"))}</p>

                <div class="pm-done-ticket" role="list" aria-label="Practice summary">
                  <div class="pm-done-ticket-cell" role="listitem">
                    <img class="pm-done-ticket-art" src="${esc(img.practice.targetIcon)}" alt="" aria-hidden="true" draggable="false" />
                    <strong class="pm-done-ticket-val">${count} / ${DAILY_QUEST_GOAL}</strong>
                    <span class="pm-done-ticket-lbl">${esc(t("dailyQuest"))}</span>
                  </div>

                  <div class="pm-done-ticket-cell" role="listitem">
                    <img class="pm-done-ticket-art" src="${esc(img.practice.flameIcon)}" alt="" aria-hidden="true" draggable="false" />
                    <strong class="pm-done-ticket-val">${esc(streakVal)}</strong>
                    <span class="pm-done-ticket-lbl">${esc(t("myStreak"))}</span>
                  </div>

                  <div class="pm-done-ticket-cell" role="listitem">
                    <img class="pm-done-ticket-art" src="${esc(img.map.starIcon)}" alt="" aria-hidden="true" draggable="false" />
                    <strong class="pm-done-ticket-val">${totalRounds} / ${totalRounds}</strong>
                    <span class="pm-done-ticket-lbl">${esc(roundsLabel)}</span>
                  </div>
                </div>
              </div>
            </div>

            <footer class="qv-dock-bar is-idle pm-done-dock">
              <div class="qv-dock-inner">
                <div class="qv-dock-left">
                  <a href="${hrefFor("/practice")}" class="qv-btn-secondary pm-done-back-btn">
                    ${icons.arrowLeft("size-5")} <span>${esc(backPracticeLabel)}</span>
                  </a>
                </div>
                <div class="qv-dock-right pm-done-dock-right">
                  <button type="button" data-pm-again class="qv-btn-secondary pm-done-again-btn">
                    ${icons.rotateCcw("size-5")} <span>${esc(t("practiceAgain"))}</span>
                  </button>
                  <a href="${hrefFor("/practice")}" class="cel-btn cel-btn--purple qv-dock-cta">
                    <span>${esc(t("continueBtn"))}</span> ${icons.arrowRight("size-5")}
                  </a>
                </div>
              </div>
            </footer>
          </section>
        `,
      });
      root.querySelector("[data-pm-again]")?.addEventListener("click", () => {
        initSession();
        paint();
      });
      return;
    }

    const q = questions[i];
    const tl = currentLang() === "tl";
    const freeLabel = tl ? "Libreng Pagsasanay" : "Free Practice";
    const freePill = `<span class="pm-free-pill" title="${esc(t("practiceSub"))}">${icons.heart("size-4", true)} <span>${esc(freeLabel)}</span></span>`;

    root.innerHTML = renderGameFrame({
      closeTo: "/practice",
      showHearts: false,
      modeTag: t(MODE_LABEL[mode]),
      segments: { current: i, total: questions.length },
      rightBadgeHtml: freePill,
      bodyHtml: `<div class="pm-stage" data-pm-stage></div>`,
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

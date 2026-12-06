import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { icons } from "../components/icons.js";
import {
  MODE_LABEL,
  bindSpritePressStates,
  getQuestSummary,
  renderSpriteButton,
} from "../components/UiWidgets.js";
import { esc } from "../core/html.js";
import { getAvailableConversations } from "../core/questions.js";
import { hrefFor } from "../core/router.js";
import { DAILY_QUEST_GOAL, dayKey } from "../core/rules.js";
import { currentLevelId, getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { DAILY_QUEST_MODES, PRACTICE_MODES } from "../data/content.js";
import { currentLang, t } from "../data/i18n.js";
import { sfx } from "../core/sound.js";

const CONV_MODAL_ID = "practice-conv-lock-modal";

const WEEK = { en: ["M", "T", "W", "TH", "F", "S", "S"], tl: ["L", "M", "M", "H", "B", "S", "L"] };

const PLAY_SVG =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.8c0-1 1.1-1.6 1.9-1l11.2 7.2c.7.5.7 1.5 0 2L8.4 20.2c-.8.6-1.9 0-1.9-1V4.8z"/></svg>';

const CLIPBOARD_CLIP_SVG = `
  <svg class="practice-clip-handle" viewBox="0 -4 140 48" overflow="visible" fill="none" aria-hidden="true">
    <path d="M52 18a18 18 0 0 1 36 0v4H52v-4Z" fill="#D4DAE8" stroke="#7A86A3" stroke-width="3.5"/>
    <circle cx="70" cy="14" r="5" fill="#F8E1EA" stroke="#7A86A3" stroke-width="2.5"/>
    <rect x="8" y="18" width="124" height="22" rx="11" fill="#B9C2D6" stroke="#7A86A3" stroke-width="3.5"/>
    <rect x="10" y="18" width="120" height="16" rx="8" fill="#E3E8F2"/>
  </svg>`;

export function mountPracticeIndexPage(root, signal) {
  const closeConvModal = () => {
    document.getElementById(CONV_MODAL_ID)?.remove();
  };

  const openConvModal = (g, lang) => {
    closeConvModal();
    const isTl = lang === "tl";
    const nextHref = hrefFor(`/level/${currentLevelId(g)}`);
    const portal = document.createElement("div");
    portal.id = CONV_MODAL_ID;
    portal.className = "ooh-backdrop gp-exit-backdrop";
    portal.setAttribute("role", "dialog");
    portal.setAttribute("aria-modal", "true");
    portal.setAttribute("aria-labelledby", "practice-conv-title");
    portal.innerHTML = `
      <div class="gp-exit-card animate-pop">
        <img class="gp-exit-watermark" src="${esc(img.home.pawWatermark)}" alt="" aria-hidden="true" draggable="false" />
        <p class="gp-exit-eyebrow">${esc(t("modeBuildConversation"))}</p>
        <h2 id="practice-conv-title" class="gp-exit-title">
          ${esc(isTl ? "Buksan sa Story Mode!" : "Unlock in Story Mode!")}
        </h2>
        <p class="gp-exit-body">
          ${esc(
            isTl
              ? "Matuto muna ng mga pag-uusap sa Story Mode para ma-unlock ang Build a Conversation."
              : "Learn conversations in Story Mode first to unlock Build a Conversation.",
          )}
        </p>
        <div class="gp-exit-actions">
          <button type="button" data-conv-close class="qv-btn-secondary gp-exit-btn">
            <span>${esc(isTl ? "Isara" : "Close")}</span>
          </button>
          <a href="${nextHref}" data-conv-go class="cel-btn cel-btn--purple gp-exit-btn" data-sfx="primary">
            <span>${esc(isTl ? "Pumunta sa Story Mode" : "Go to Story Mode")}</span>
            ${icons.arrowRight("size-4")}
          </a>
        </div>
      </div>
    `;
    document.body.appendChild(portal);

    portal.addEventListener("click", (e) => {
      if (e.target === portal) {
        sfx.tap();
        closeConvModal();
      }
    });
    portal.querySelector("[data-conv-close]")?.addEventListener("click", () => {
      sfx.tap();
      closeConvModal();
    });
    portal.querySelector("[data-conv-go]")?.addEventListener("click", () => {
      closeConvModal();
    });
  };

  const paint = () => {
    const g = getGame();
    const lang = currentLang();
    const { done, count, streak, next } = getQuestSummary();
    const unlocked = g.completedLevels.length > 0;
    const conversationUnlocked = getAvailableConversations(g).length > 0;
    const today = g.activity ? new Date(g.activity.quest.date+"T12:00:00") : new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const key = dayKey(d);
      return {
        key,
        active: g.streak.activeDays.includes(key),
        isToday: key === dayKey(today),
      };
    });

    const questRowsHtml = DAILY_QUEST_MODES.map((m) => {
      const isDone = done.includes(m);
      const isNext = !isDone && m === next;
      const cls = isDone ? "is-done" : isNext ? "is-next" : "";
      const checkImg = isDone
        ? img.practice.checkboxDone
        : isNext
          ? img.practice.checkboxNext
          : img.practice.checkboxPending;
      return `
        <div class="practice-quest-row ${cls}">
          <img class="practice-quest-check" src="${esc(checkImg)}" alt="" draggable="false" />
          <span class="practice-quest-name">${esc(t(MODE_LABEL[m]))}</span>
          ${isNext ? `<span class="practice-next-chip">${esc(t("next"))}</span>` : ""}
        </div>
      `;
    }).join("");

    const bodyHtml = `
      ${
        !unlocked
          ? `
            <div class="practice-lock-banner" role="status">
              <span class="practice-lock-banner-text">${esc(t("needLevel1"))}</span>
              <a href="${hrefFor("/level/1")}" class="practice-lock-cta" data-sfx="primary">
                ${lang === "tl" ? "Simulan ang Level 1 →" : "Start Level 1 →"}
              </a>
            </div>
          `
          : ""
      }

      <div class="practice-top-grid">
        <section class="practice-quest-card" aria-labelledby="quest">
          ${CLIPBOARD_CLIP_SVG}
          <div>
            <div class="practice-card-head">
              <h2 id="quest" class="practice-quest-title">
                <img src="${esc(img.practice.targetIcon)}" alt="" draggable="false" />
                ${esc(t("dailyQuest"))}
              </h2>
              <span class="ui-pill ui-pill--lavender tabular-nums">${count} / ${DAILY_QUEST_GOAL}</span>
            </div>
            <div class="practice-quest-rows">${questRowsHtml}</div>
          </div>

          <div>
            ${
              unlocked
                ? next
                  ? `<a href="${hrefFor(`/practice/${next}`)}" class="cel-btn cel-btn--teal" data-sfx="primary">${PLAY_SVG}<span>${lang === "tl" ? "IPAGPATULOY ANG QUEST" : "CONTINUE QUEST"}</span></a>`
                  : `<p class="font-display" role="status" style="border-radius:9999px;border:2.5px solid #8ee0c5;background:#e1f8f0;padding:0.75rem 1.25rem;text-align:center;font-size:1.05rem;font-weight:700;color:var(--forest)">✓ ${esc(t("completed"))}</p>`
                : `<button type="button" class="cel-btn cel-btn--locked" disabled>${esc(t("needLevel1"))}</button>`
            }
          </div>
        </section>

        <section class="practice-streak-card" aria-labelledby="streak">
          <div class="practice-cal-rings" aria-hidden="true"><span></span><span></span></div>
          <div class="practice-card-head" style="width:100%">
            <h2 id="streak" class="home-card-title">${esc(t("myStreak"))}</h2>
            <span class="ui-pill ui-pill--peach">${lang === "tl" ? "Lingguhan" : "Weekly"}</span>
          </div>

          <div class="practice-flame-wrap">
            <img class="practice-flame-icon" src="${esc(img.practice.flameIcon)}" alt="" draggable="false" />
            <p class="practice-streak-count">
              ${streak} ${lang === "tl" ? "ARAW" : streak === 1 ? "DAY" : "DAYS"}
            </p>
          </div>

          <div class="practice-week-pad">
            <ol class="practice-week-list" aria-label="This week">
              ${week
                .map((d, i) => {
                  const iconSrc = d.isToday
                    ? d.active
                      ? img.practice.dayTodayDone
                      : img.practice.dayTodayPending
                    : d.active
                      ? img.practice.dayDone
                      : img.practice.dayEmpty;
                  return `
                    <li>
                      <img class="practice-day-icon" src="${esc(iconSrc)}" alt="${WEEK.en[i]}: ${d.active ? "played" : "not played"}" draggable="false" />
                      <span class="practice-day-letter">${WEEK[lang][i]}</span>
                    </li>
                  `;
                })
                .join("")}
            </ol>
          </div>
          <p class="practice-streak-hint">${esc(streak > 0 ? t("keepStreak") : t("noStreak"))}</p>
        </section>
      </div>

      <h2 class="practice-modes-heading">${lang === "tl" ? "Iba pang paraan ng pagsasanay!" : "More ways to practice!"}</h2>
      <div class="practice-arcade-grid">
        ${PRACTICE_MODES.map((m) => {
          const modeUnlocked =
            unlocked &&
            (m !== "build-conversation" || conversationUnlocked);

          const isConvLocked = unlocked && m === "build-conversation" && !conversationUnlocked;
          const btnHtml = renderSpriteButton({
            tag: modeUnlocked ? "a" : "button",
            href: modeUnlocked ? hrefFor(`/practice/${m}`) : "",
            className: `practice-arcade-btn ${modeUnlocked ? "" : "is-locked-mode"} ${isConvLocked ? "is-locked-clickable" : ""}`,
            attrs: modeUnlocked ? 'data-sfx="select"' : isConvLocked ? 'data-locked-conv data-sfx="tap"' : "",
            states: img.practice.modes[m],
            label: t(MODE_LABEL[m]),
            disabled: !modeUnlocked && !isConvLocked,
          });

          const lockBadgeHtml = isConvLocked
            ? `<span class="practice-mode-lock-badge" aria-hidden="true">${icons.lock("size-5")}</span>`
            : "";

          const slotBtnHtml = isConvLocked
            ? btnHtml.replace("</button>", `${lockBadgeHtml}</button>`)
            : btnHtml;

          return `
            <div class="practice-arcade-slot">
              ${slotBtnHtml}
            </div>
          `;
        }).join("")}
      </div>
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/practice",
      title: esc(t("practiceTitle")),
      subtitle: t("practiceSub"),
      bodyHtml,
    });
    bindAppShell(root, paint);
    bindSpritePressStates(root);
    root.querySelector("[data-locked-conv]")?.addEventListener("click", () => {
      sfx.tap();
      openConvModal(g, lang);
    });
  };
  paint();
  signal?.addEventListener("abort", closeConvModal);
}

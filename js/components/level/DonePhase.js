import { esc } from "../../core/html.js";
import { hrefFor } from "../../core/router.js";
import { sfx } from "../../core/sound.js";
import { actions, getGame } from "../../core/store.js";
import { img } from "../../data/assets.js";
import { BADGES, LEVELS } from "../../data/content.js";
import { t, tx } from "../../data/i18n.js";
import { renderBadgeMedal, renderConfetti } from "../UiWidgets.js";
import { icons } from "../icons.js";

function renderStatBookSvg() {
  return `
    <svg class="gp-stat-svg" viewBox="0 0 36 30" fill="none" aria-hidden="true">
      <path d="M4 6.5C4 5 5.3 4 7 4H14.5C16.8 4 18 5.4 18 7.5V25C18 23.6 16.4 22.8 14.5 22.8H6.5C5 22.8 4 21.8 4 20.5V6.5Z" fill="#EFE8FF" stroke="#4D2EA8" stroke-width="2.4" stroke-linejoin="round" />
      <path d="M32 6.5C32 5 30.7 4 29 4H21.5C19.2 4 18 5.4 18 7.5V25C18 23.6 19.6 22.8 21.5 22.8H29.5C31 22.8 32 21.8 32 20.5V6.5Z" fill="#FFFFFF" stroke="#4D2EA8" stroke-width="2.4" stroke-linejoin="round" />
      <path d="M8.5 10.5H14M8.5 15H13.5M22 10.5H27.5M22 15H27" stroke="#9A84E3" stroke-width="2" stroke-linecap="round" />
    </svg>
  `;
}

function renderStatHouseSvg() {
  return `
    <svg class="gp-stat-svg" viewBox="0 0 36 32" fill="none" aria-hidden="true">
      <path d="M6 15.5L18 5.5L30 15.5V27.5C30 28.6 29.1 29.5 28 29.5H8C6.9 29.5 6 28.6 6 27.5V15.5Z" fill="#FFE7A0" stroke="#7B4616" stroke-width="2.3" stroke-linejoin="round" />
      <path d="M3.5 16L18 4L32.5 16" stroke="#EE5A52" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M3.5 16L18 4L32.5 16" stroke="#9E2525" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.45" />
      <rect x="14" y="18" width="8" height="11.5" rx="2" fill="#89DCFA" stroke="#366E8C" stroke-width="2" />
      <circle cx="6.5" cy="27.5" r="3.5" fill="#6BCB58" stroke="#3B822D" stroke-width="1.8" />
      <circle cx="29.5" cy="27.5" r="3.5" fill="#6BCB58" stroke="#3B822D" stroke-width="1.8" />
    </svg>
  `;
}

export function mountDonePhase(container, level) {
  const isReplay = getGame().completedLevels.includes(level.id);

  actions.completeLevel(level.id);
  sfx.win();

  const finale = level.id === LEVELS.length;
  const next = LEVELS.find((l) => l.id === level.id + 1);
  const rewards = BADGES.filter((b) => b.kind === "reward");
  const placeName = tx(level.place);

  container.innerHTML = `
    <section class="gp-done-open">
      <div class="gp-done-canvas">
        <div class="gp-done-glow" aria-hidden="true"></div>
        ${renderConfetti(30)}

        <div class="gp-done-content animate-pop">
          <div class="gp-done-hero">
            ${finale ? `
              <img src="${img.parsley}" alt="Parsley" class="gp-done-parsley animate-bob" draggable="false" />
            ` : `
              ${renderBadgeMedal({ id: `level-${level.id}`, earned: true, maxW: "12.5rem" })}
            `}
          </div>

          <h2 class="gp-done-title">
            ${esc(t(isReplay ? "levelReplayed" : "levelDone", { n: level.id }))}
          </h2>

          <p class="gp-done-sub">
            ${esc(t(isReplay
              ? (finale ? "finaleReplayed" : "replayReview")
              : (finale ? "finaleBadges" : "newBadge")))}
          </p>

          ${level.signs.length > 0 ? `
            <div class="gp-done-stats">
              <span class="gp-done-stat">
                ${renderStatBookSvg()}
                <span>
                  ${level.signs.length} ${esc(t(isReplay ? "signsReviewed" : "signsLearned"))}
                </span>
              </span>
              <span class="gp-done-stat-dot" aria-hidden="true">•</span>
              <span class="gp-done-stat">
                ${renderStatHouseSvg()}
                <span>
                  ${esc(isReplay
                    ? t("badgeAlreadyEarned")
                    : t("placeUnlocked", { place: placeName }))}
                </span>
              </span>
            </div>
          ` : ""}

          ${finale ? `
            <div class="gp-finale-badges">
              ${rewards
                .map(
                  (b) => `
                <div class="gp-finale-item">
                  ${renderBadgeMedal({ id: b.id, earned: true, maxW: "6.25rem" })}
                  <span>${esc(tx(b.label))}</span>
                </div>
              `,
                )
                .join("")}
            </div>
          ` : ""}
        </div>
      </div>

      <footer class="qv-dock-bar is-idle gp-done-dock">
        <div class="qv-dock-inner">
          <div class="qv-dock-left">
            <a href="${hrefFor("/map")}" class="qv-btn-secondary gp-done-map-btn">
              ${icons.map("size-5")} <span>${esc(t("backToMap"))}</span>
            </a>
          </div>
          <div class="qv-dock-right">
            ${next ? `
              <a href="${hrefFor(`/level/${next.id}`)}" class="cel-btn cel-btn--purple qv-dock-cta" autofocus>
                <span>${esc(t("continueBtn"))}</span> ${icons.arrowRight("size-5")}
              </a>
            ` : `
              <a href="${hrefFor("/home")}" class="cel-btn cel-btn--purple qv-dock-cta" autofocus>
                <span>${esc(t("goHome"))}</span> ${icons.arrowRight("size-5")}
              </a>
            `}
          </div>
        </div>
      </footer>
    </section>
  `;
}

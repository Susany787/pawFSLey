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

function renderFinaleBody({ isReplay, rewards, game }) {
  const placesDone = game.completedLevels.length;
  const totalPlaces = LEVELS.length;
  const signsDone = game.learnedSigns.length;
  const badgesDone = game.badges.length;
  const totalBadges = BADGES.length;
  const subKey = isReplay ? "finaleBannerSubReplay" : "finaleBannerSub";

  return `
    <div class="gp-fin-wrap animate-pop">
      <header class="gp-fin-header">
        <div class="gp-fin-title-row">
          <img class="gp-fin-sparkle gp-fin-sparkle--left" src="${esc(img.home.sparkles)}" alt="" aria-hidden="true" draggable="false" />
          <h2 class="gp-fin-title">${esc(t("finaleBannerTitle"))}</h2>
          <img class="gp-fin-sparkle gp-fin-sparkle--right" src="${esc(img.home.sparkles)}" alt="" aria-hidden="true" draggable="false" />
        </div>
        <p class="gp-fin-subtitle">${esc(t(subKey))}</p>
      </header>

      <div class="gp-fin-desk">
        <div class="gp-fin-polaroid-col">
          <div class="gp-fin-polaroid">
            <span class="gp-fin-tape gp-fin-tape--coral" aria-hidden="true"></span>
            <span class="gp-fin-tape gp-fin-tape--mint" aria-hidden="true"></span>

            <div class="gp-fin-photo-frame">
              <img
                src="${esc(img.home.finalParsleyFound)}"
                alt="Parsley found and smiling"
                class="gp-fin-photo"
                draggable="false"
              />
            </div>

            <div class="gp-fin-polaroid-caption">
              <img class="gp-fin-cap-paw" src="${esc(img.home.pawWatermark)}" alt="" aria-hidden="true" draggable="false" />
              <span>${esc(t("finalePhotoCaption"))}</span>
            </div>
          </div>
        </div>

        <div class="gp-fin-right">
          <div class="gp-fin-ticket" role="list" aria-label="Adventure summary">
            <div class="gp-fin-ticket-cell" role="listitem">
              <img class="gp-fin-stat-art" src="${esc(img.map.compass)}" alt="" aria-hidden="true" draggable="false" />
              <div class="gp-fin-ticket-copy">
                <strong class="gp-fin-stat-val">${placesDone} / ${totalPlaces}</strong>
                <span class="gp-fin-stat-lbl">${esc(t("finalePlacesVisited"))}</span>
              </div>
            </div>

            <div class="gp-fin-ticket-cell" role="listitem">
              <img class="gp-fin-stat-art" src="${esc(img.library.iconOpenBook)}" alt="" aria-hidden="true" draggable="false" />
              <div class="gp-fin-ticket-copy">
                <strong class="gp-fin-stat-val">${signsDone}</strong>
                <span class="gp-fin-stat-lbl">${esc(t("finaleSignsLearned"))}</span>
              </div>
            </div>

            <div class="gp-fin-ticket-cell" role="listitem">
              <img class="gp-fin-stat-art" src="${esc(img.map.starIcon)}" alt="" aria-hidden="true" draggable="false" />
              <div class="gp-fin-ticket-copy">
                <strong class="gp-fin-stat-val">${badgesDone} / ${totalBadges}</strong>
                <span class="gp-fin-stat-lbl">${esc(t("finaleBadgesEarned"))}</span>
              </div>
            </div>
          </div>

          <section class="gp-fin-pinboard" aria-label="${esc(t("finaleStoryHonors"))}">
            <span class="gp-fin-tack gp-fin-tack--l" aria-hidden="true"></span>
            <span class="gp-fin-tack gp-fin-tack--r" aria-hidden="true"></span>

            <div class="gp-fin-pinboard-sheet">
              <div class="gp-fin-honors-banner-wrap">
                <img
                  class="gp-fin-honors-banner"
                  src="${esc(img.badges.bannerStoryHonors)}"
                  alt="${esc(t("finaleStoryHonors"))}"
                  draggable="false"
                />
              </div>

              <div class="gp-fin-honors-grid">
                ${rewards
                  .map(
                    (b) => `
                      <div class="gp-fin-honor-item">
                        <div class="gp-fin-honor-badge">
                          <img src="${esc(img.badges.byId[b.id])}" alt="${esc(tx(b.label))}" class="gp-fin-honor-img" draggable="false" />
                        </div>
                        <span class="gp-fin-honor-name">${esc(tx(b.label))}</span>
                      </div>
                    `,
                  )
                  .join("")}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  `;
}

export function mountDonePhase(container, level, confirmedReplay) {
  const isReplay = confirmedReplay ?? getGame().completedLevels.includes(level.id);

  if (confirmedReplay===undefined) actions.completeLevel(level.id);
  sfx.win();

  const game = getGame();
  const finale = level.id === LEVELS.length;
  const next = LEVELS.find((l) => l.id === level.id + 1);
  const rewards = BADGES.filter((b) => b.kind === "reward");
  const placeName = tx(level.place);

  container.innerHTML = `
    <section class="gp-done-open ${finale ? "is-finale" : ""}">
      <div class="gp-done-canvas ${finale ? "gp-done-canvas--finale" : ""}">
        <div class="gp-done-glow" aria-hidden="true"></div>
        ${renderConfetti(finale ? 36 : 30)}

        ${finale ? renderFinaleBody({ isReplay, rewards, game }) : `
          <div class="gp-done-content animate-pop">
            <div class="gp-done-hero">
              ${renderBadgeMedal({ id: `level-${level.id}`, earned: true, maxW: "15.5rem" })}
            </div>

            <h2 class="gp-done-title">
              ${esc(t(isReplay ? "levelReplayed" : "levelDone", { n: level.id }))}
            </h2>

            <p class="gp-done-sub">
              ${esc(t(isReplay ? "replayReview" : "newBadge"))}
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
          </div>
        `}
      </div>

      <footer class="qv-dock-bar is-idle gp-done-dock">
        <div class="qv-dock-inner">
          <div class="qv-dock-left">
            <a href="${hrefFor("/map")}" class="qv-btn-secondary gp-done-map-btn">
              ${icons.map("size-5")} <span>${esc(t("backToMap"))}</span>
            </a>
          </div>
          <div class="qv-dock-right ${finale ? "gp-fin-dock-right" : ""}">
            ${finale ? `
              <a href="${hrefFor("/badges")}" class="qv-btn-secondary gp-fin-badges-btn">
                ${icons.award("size-5")} <span>${esc(t("viewAllBadges"))}</span>
              </a>
            ` : ""}
            ${next ? `
              <a href="${hrefFor(`/level/${next.id}`)}" class="cel-btn cel-btn--purple qv-dock-cta">
                <span>${esc(t("continueBtn"))}</span> ${icons.arrowRight("size-5")}
              </a>
            ` : `
              <a href="${hrefFor("/home")}" class="cel-btn cel-btn--purple qv-dock-cta">
                <span>${esc(t("goHome"))}</span> ${icons.arrowRight("size-5")}
              </a>
            `}
          </div>
        </div>
      </footer>
    </section>
  `;
}

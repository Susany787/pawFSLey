import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { getHeartStatus } from "../components/HeartPill.js";
import { closeOutOfHeartsModal, openOutOfHeartsModal, refreshOutOfHeartsModal } from "../components/OutOfHearts.js";
import { renderLegendPawIcon, renderPawButton3D } from "../components/PawButton3D.js";
import { bindSpritePressStates, getQuestSummary } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { DAILY_QUEST_GOAL, isLevelUnlocked } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { currentLevelId, getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { LEVELS, getLevel } from "../data/content.js";
import { currentLang, t, tx } from "../data/i18n.js";

const SEEN_STAGES_KEY = "pawfsley:seenStages";
const ZONE_SLIDE_MS = 520;

const PLAY_SVG =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.8c0-1 1.1-1.6 1.9-1l11.2 7.2c.7.5.7 1.5 0 2L8.4 20.2c-.8.6-1.9 0-1.9-1V4.8z"/></svg>';

const PAPERCLIP_SVG = `
  <svg class="cel-paperclip" viewBox="0 0 44 58" fill="none" aria-hidden="true">
    <path d="M27 7.5 12.8 34.8c-2.6 5-.6 11.1 4.4 13.7s11.1.6 13.7-4.4L42 22.8c1.9-3.7.5-8.2-3.2-10.1-3.7-1.9-8.2-.5-10.1 3.2L18 36.4c-1.1 2.1-.3 4.6 1.8 5.7 2.1 1.1 4.6.3 5.7-1.8l8.8-16.9" stroke="#C08922" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M27 6 12.8 33.3c-2.6 5-.6 11.1 4.4 13.7s11.1.6 13.7-4.4L42 21.3c1.9-3.7.5-8.2-3.2-10.1-3.7-1.9-8.2-.5-10.1 3.2L18 34.9c-1.1 2.1-.3 4.6 1.8 5.7 2.1 1.1 4.6.3 5.7-1.8l8.8-16.9" stroke="#F8CE53" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

const SPOTS = {
  1: { x: 10.5, y: 38, zone: 0 },
  2: { x: 18.0, y: 71, zone: 0 },
  3: { x: 26.5, y: 45, zone: 0 },
  4: { x: 45.0, y: 54, zone: 1 },
  5: { x: 54.0, y: 44, zone: 1 },
  6: { x: 61.5, y: 70, zone: 1 },
  7: { x: 74.5, y: 48, zone: 2 },
  8: { x: 79.0, y: 73, zone: 2 },
  9: { x: 89.2, y: 38, zone: 2 },
  10: { x: 90.0, y: 71, zone: 2 },
};

const ZONES = [
  { en: "Neighborhood", tl: "Komunidad" },
  { en: "Town & Shore", tl: "Bayan at Dagat" },
  { en: "Fiesta Trail", tl: "Daan sa Piyesta" },
];

function readSeenStages() {
  try {
    const raw = window.localStorage.getItem(SEEN_STAGES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSeenStages(ids) {
  try {
    window.localStorage.setItem(SEEN_STAGES_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    /* ignore storage limits */
  }
}

function buildSessionGoals(game, questCount, lang) {
  const isTl = lang === "tl";
  return [
    {
      done: game.completedLevels.length >= 1,
      label: isTl ? "Tapusin ang 1 Hintuan" : "Finish 1 Story Stop",
      sub: `${Math.min(game.completedLevels.length, 1)} / 1 ${isTl ? "hintuan" : "stop"}`,
    },
    {
      done: game.learnedSigns.length >= 5,
      label: isTl ? "Matuto ng 5 Senyas" : "Learn 5 FSL Signs",
      sub: `${Math.min(game.learnedSigns.length, 5)} / 5 ${isTl ? "senyas" : "signs"}`,
    },
    {
      done: questCount >= 1,
      label: isTl ? "Magsanay ng 1 Quest" : "Complete 1 Daily Quest",
      sub: `${Math.min(questCount, 1)} / 1 ${isTl ? "pagsasanay" : `of ${DAILY_QUEST_GOAL}`}`,
    },
  ];
}

function renderMapStop(level, game, selectedId, newlyUnlockedIds) {
  const spot = SPOTS[level.id];
  if (!spot) return "";

  const isDone = game.completedLevels.includes(level.id);
  const isOpen = isLevelUnlocked(level.id, game.completedLevels);
  const status = isDone ? t("completed") : isOpen ? t("available") : t("locked");
  const pawState = isDone ? "done" : isOpen ? "open" : "locked";
  const placeSrc = isOpen ? img.mapPlaces[level.id] : "";
  const isDropping = isOpen && newlyUnlockedIds.has(level.id);

  return `
    <button
      type="button"
      data-level="${level.id}"
      data-sfx="${isOpen ? "select" : "wrong"}"
      aria-label="${esc(`${t("levelN", { n: level.id })}: ${tx(level.place)} (${status})`)}"
      aria-pressed="${selectedId === level.id}"
      class="map-paw-btn map-stop-anchor is-${pawState} ${placeSrc ? "has-place" : ""} ${selectedId === level.id ? "is-selected" : ""}"
      style="left:${spot.x}%;top:${spot.y}%"
    >
      <span class="map-stop-visual">
        <span class="map-paw-sprite">
          ${renderPawButton3D({ state: pawState, levelNum: level.id })}
        </span>
        ${
          placeSrc
            ? `<span class="map-place-art ${isDropping ? "is-dropping" : ""}" aria-hidden="true">
                 <img src="${esc(placeSrc)}" alt="" draggable="false" />
               </span>`
            : ""
        }
      </span>
      <span class="map-spot-tag">${level.id}. ${esc(tx(level.place))}</span>
    </button>
  `;
}

function renderExplorerCard(level, { done, unlocked }) {
  const stagePreviewImg = unlocked
    ? img.scenes[level.id - 1] || level.scene || img.mapPlaces[level.id]
    : img.map.sceneLocked;

  const statusKey = done ? "done" : unlocked ? "open" : "locked";
  const statusLabel = done ? t("completed") : unlocked ? t("available") : t("locked");

  const ctaHtml = unlocked
    ? done
      ? `<a href="${hrefFor(`/level/${level.id}`)}" data-map-start-btn class="cel-btn cel-btn--green map-explorer-cta" data-sfx="primary">${icons.rotateCcw("size-5")}<span>${esc(t("replay"))}</span></a>`
      : `<a href="${hrefFor(`/level/${level.id}`)}" data-map-start-btn class="cel-btn cel-btn--purple map-explorer-cta" data-sfx="primary">${PLAY_SVG}<span>${esc(t("start"))}</span></a>`
    : `<button type="button" class="cel-btn cel-btn--locked map-explorer-cta" disabled>${icons.lock("size-5")}<span>${esc(t("locked"))}</span></button>`;

  return `
    <aside class="map-explorer-card" aria-label="${esc(tx(level.place))}">
      <div class="map-explorer-body">
        <div class="map-preview-window ${unlocked ? "" : "is-locked"}">
          <img src="${esc(stagePreviewImg)}" alt="" draggable="false" />
        </div>

        <div class="map-explorer-meta">
          <span class="map-explorer-eyebrow">${esc(t("levelN", { n: level.id }))}</span>
          <span class="map-explorer-status map-explorer-status--${statusKey}">${esc(statusLabel)}</span>
        </div>

        <h2 class="map-explorer-title">${esc(tx(level.place))}</h2>

        <div class="map-explorer-topic-wrap">
          <span class="home-topic-pill">
            <img
              class="home-topic-pill-paw"
              src="${esc(img.home.pawWatermark)}"
              alt=""
              aria-hidden="true"
              draggable="false"
            />
            <span class="home-topic-pill-inner">${esc(tx(level.topic))}</span>
          </span>
        </div>

        <p class="map-explorer-desc">
          ${esc(unlocked ? tx(level.description) : t("lockedHint"))}
        </p>
      </div>

      ${ctaHtml}
    </aside>
  `;
}

function renderSessionGoalsCard(sessionGoals, lang) {
  return `
    <section class="session-goals-card" aria-labelledby="session-goals-title">
      ${PAPERCLIP_SVG}

      <div class="session-goals-head">
        <div class="session-goals-title-wrap">
          <img src="${esc(img.map.starIcon)}" alt="" draggable="false" />
          <h2 id="session-goals-title" class="session-goals-title">
            ${lang === "tl" ? "MGA LAYUNIN" : "SESSION GOALS"}
          </h2>
        </div>
      </div>

      <span class="session-goals-divider" aria-hidden="true"></span>

      <ul class="session-goals-grid">
        ${sessionGoals
          .map(
            (sg) => `
              <li class="session-goal-item ${sg.done ? "is-done" : ""}">
                <img
                  class="session-goal-box"
                  src="${esc(sg.done ? img.map.checkedBox : img.map.uncheckedBox)}"
                  alt=""
                  draggable="false"
                />
                <div class="session-goal-text">
                  <span class="session-goal-label">${esc(sg.label)}</span>
                  <span class="session-goal-sub">${esc(sg.sub)}</span>
                </div>
              </li>
            `,
          )
          .join("")}
      </ul>
    </section>
  `;
}

export function mountMapPage(root) {
  const gInitial = getGame();
  let selected = currentLevelId(gInitial);
  let activeZone = SPOTS[selected]?.zone ?? 0;

  const unlockedNow = LEVELS.filter((l) => isLevelUnlocked(l.id, gInitial.completedLevels)).map((l) => l.id);
  const seenBefore = readSeenStages();
  const newlyUnlockedIds = new Set(unlockedNow.filter((id) => !seenBefore.includes(id)));

  if (newlyUnlockedIds.size > 0) {
    writeSeenStages([...seenBefore, ...unlockedNow]);
  }

  let playedDropSound = false;
  let scrollAnimFrame = 0;

  const cancelScrollAnim = () => {
    if (scrollAnimFrame) {
      window.cancelAnimationFrame(scrollAnimFrame);
      scrollAnimFrame = 0;
    }
  };

  const scrollToZone = (scroller, z, smooth = true) => {
    if (!scroller) return;
    cancelScrollAnim();
    const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    const target = Math.round((maxScroll / (ZONES.length - 1)) * z);
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (!smooth || reduceMotion) {
      scroller.scrollLeft = target;
      return;
    }

    const start = scroller.scrollLeft;
    const distance = target - start;
    if (Math.abs(distance) < 1) {
      scroller.scrollLeft = target;
      return;
    }

    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / ZONE_SLIDE_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      scroller.scrollLeft = start + distance * eased;
      if (progress < 1) {
        scrollAnimFrame = window.requestAnimationFrame(step);
      } else {
        scroller.scrollLeft = target;
        scrollAnimFrame = 0;
      }
    };
    scrollAnimFrame = window.requestAnimationFrame(step);
  };

  const paint = (preservedScrollLeft = null) => {
    const g = getGame();
    const lang = currentLang();
    const level = getLevel(selected);
    const done = g.completedLevels.includes(selected);
    const unlocked = isLevelUnlocked(selected, g.completedLevels);
    const { count: questCount } = getQuestSummary();
    const sessionGoals = buildSessionGoals(g, questCount, lang);
    const stopsHtml = LEVELS.map((l) => renderMapStop(l, g, selected, newlyUnlockedIds)).join("");

    const bodyHtml = `
      <div class="map-page-stack">
        <div class="map-layout">
          <div class="map-stage-card">
            <div class="map-viewport-frame">
              <img class="map-compass-badge" src="${esc(img.map.compass)}" alt="" draggable="false" />

              <button
                type="button"
                class="cel-arrow-btn map-nav-arrow map-nav-arrow--left"
                data-map-prev
                data-sfx="select"
                aria-label="Previous map zone"
                ${activeZone <= 0 ? "disabled" : ""}
              >${icons.chevronLeft("size-5")}</button>

              <button
                type="button"
                class="cel-arrow-btn map-nav-arrow map-nav-arrow--right"
                data-map-next
                data-sfx="select"
                aria-label="Next map zone"
                ${activeZone >= ZONES.length - 1 ? "disabled" : ""}
              >${icons.chevronRight("size-5")}</button>

              <div class="map-scroller" data-map-scroller>
                <div class="map-segment">
                  <img class="map-bg-img" src="${esc(img.mapTrail)}" alt="" draggable="false" />
                  ${stopsHtml}
                </div>
              </div>
            </div>

            <div class="map-bottom-bar">
              <span class="cel-paw-pill cel-paw-pill--butter">
                <span class="cel-paw-pill-inner" data-map-zone-label>
                  ${esc(ZONES[activeZone][lang] || ZONES[activeZone].en)}
                </span>
              </span>

              <div class="map-zone-dots" role="tablist" aria-label="Map zones">
                ${ZONES.map(
                  (z, i) => `
                    <button
                      type="button"
                      class="map-zone-dot ${activeZone === i ? "is-active" : ""}"
                      data-map-zone="${i}"
                      aria-label="${esc(z[lang] || z.en)}"
                      aria-selected="${activeZone === i}"
                    ></button>
                  `,
                ).join("")}
              </div>

              <span class="map-bottom-divider" aria-hidden="true"></span>

              <div class="map-legend-row" aria-label="Map legend">
                <span class="map-legend-chip map-legend-chip--done">
                  ${renderLegendPawIcon("done")}
                  ${esc(t("completed"))}
                </span>

                <span class="map-legend-chip map-legend-chip--open">
                  ${renderLegendPawIcon("open")}
                  ${esc(t("available"))}
                </span>

                <span class="map-legend-chip map-legend-chip--locked">
                  ${renderLegendPawIcon("locked")}
                  ${esc(t("locked"))}
                </span>
              </div>
            </div>
          </div>

          ${renderExplorerCard(level, { done, unlocked })}
        </div>

        ${renderSessionGoalsCard(sessionGoals, lang)}
      </div>
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/map",
      title: esc(t("mapTitle")),
      subtitle: t("mapSub"),
      bodyHtml,
    });

    bindAppShell(root, () => {
      refreshOutOfHeartsModal();
      const currentScroller = root.querySelector("[data-map-scroller]");
      paint(currentScroller ? currentScroller.scrollLeft : null);
    });
    bindSpritePressStates(root);

    const scroller = root.querySelector("[data-map-scroller]");
    const prevBtn = root.querySelector("[data-map-prev]");
    const nextBtn = root.querySelector("[data-map-next]");
    const zoneLabel = root.querySelector("[data-map-zone-label]");
    const zoneDots = root.querySelectorAll("[data-map-zone]");

    const syncZoneChrome = (z) => {
      if (prevBtn) prevBtn.disabled = z <= 0;
      if (nextBtn) nextBtn.disabled = z >= ZONES.length - 1;
      if (zoneLabel) {
        zoneLabel.textContent = ZONES[z][lang] || ZONES[z].en;
        zoneLabel.classList.remove("is-zone-pop");
        void zoneLabel.offsetWidth;
        zoneLabel.classList.add("is-zone-pop");
      }
      zoneDots.forEach((dot, idx) => {
        const isCurrent = idx === z;
        dot.classList.toggle("is-active", isCurrent);
        dot.setAttribute("aria-selected", String(isCurrent));
      });
    };

    const goToZone = (nextZone) => {
      const clamped = Math.max(0, Math.min(ZONES.length - 1, nextZone));
      if (clamped === activeZone) return;
      activeZone = clamped;
      syncZoneChrome(activeZone);
      scrollToZone(scroller, activeZone, true);
    };

    prevBtn?.addEventListener("click", () => goToZone(activeZone - 1));
    nextBtn?.addEventListener("click", () => goToZone(activeZone + 1));

    zoneDots.forEach((dot) => {
      dot.addEventListener("click", () => {
        goToZone(Number(dot.getAttribute("data-map-zone")));
      });
    });

    root.querySelector("[data-map-start-btn]")?.addEventListener("click", (e) => {
      if (getHeartStatus().out) {
        e.preventDefault();
        sfx.wrong();
        openOutOfHeartsModal({
          continueHref: hrefFor(`/level/${level.id}`),
          continueLabel: done ? t("replay") : t("start"),
          dismissLabel: t("backToMap"),
        });
      }
    });

    root.querySelectorAll("[data-level]").forEach((btn) => {
      const press = () => btn.classList.add("is-pressed");
      const release = () => btn.classList.remove("is-pressed");

      btn.addEventListener("pointerdown", press);
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointerleave", release);
      btn.addEventListener("pointercancel", release);
      btn.addEventListener("keydown", (e) => {
        if (e.key === " " || e.key === "Enter") press();
      });
      btn.addEventListener("keyup", release);
      btn.addEventListener("blur", release);

      btn.addEventListener("click", () => {
        const currentScroll = scroller ? scroller.scrollLeft : null;
        selected = Number(btn.getAttribute("data-level"));
        activeZone = SPOTS[selected]?.zone ?? activeZone;
        newlyUnlockedIds.clear();
        paint(currentScroll);
      });
    });

    if (typeof preservedScrollLeft === "number" && scroller) {
      scroller.scrollLeft = preservedScrollLeft;
      scrollToZone(scroller, activeZone, true);
    } else {
      scrollToZone(scroller, activeZone, false);
    }

    if (newlyUnlockedIds.size > 0 && !playedDropSound) {
      playedDropSound = true;
      window.setTimeout(() => sfx.peek(), 320);
    }
  };

  paint(null);

  return () => {
    cancelScrollAnim();
    closeOutOfHeartsModal();
  };
}

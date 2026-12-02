import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { renderHeartCooldownBanner } from "../components/HeartPill.js";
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

const PLAY_SVG =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.8c0-1 1.1-1.6 1.9-1l11.2 7.2c.7.5.7 1.5 0 2L8.4 20.2c-.8.6-1.9 0-1.9-1V4.8z"/></svg>';

const PAPERCLIP_SVG = `
  <svg class="cel-paperclip" viewBox="0 0 44 58" fill="none" aria-hidden="true">
    <path d="M27 7.5 12.8 34.8c-2.6 5-.6 11.1 4.4 13.7s11.1.6 13.7-4.4L42 22.8c1.9-3.7.5-8.2-3.2-10.1-3.7-1.9-8.2-.5-10.1 3.2L18 36.4c-1.1 2.1-.3 4.6 1.8 5.7 2.1 1.1 4.6.3 5.7-1.8l8.8-16.9" stroke="#C08922" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M27 6 12.8 33.3c-2.6 5-.6 11.1 4.4 13.7s11.1.6 13.7-4.4L42 21.3c1.9-3.7.5-8.2-3.2-10.1-3.7-1.9-8.2-.5-10.1 3.2L18 34.9c-1.1 2.1-.3 4.6 1.8 5.7 2.1 1.1 4.6.3 5.7-1.8l8.8-16.9" stroke="#F8CE53" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

const SPOTS = {
  1: { x: 10.5, y: 38, zone: 0 },
  2: { x: 26.5, y: 45, zone: 0 },
  3: { x: 18.0, y: 71, zone: 0 },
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
  let initialScrollDone = false;

  const scrollToZone = (scroller, z, smooth = true) => {
    if (!scroller) return;
    const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    const target = Math.round((maxScroll / 2) * z);
    scroller.scrollTo({ left: target, behavior: smooth ? "smooth" : "auto" });
  };

  const paint = (smoothMapScroll = true) => {
    const g = getGame();
    const lang = currentLang();
    const level = getLevel(selected);
    const done = g.completedLevels.includes(selected);
    const unlocked = isLevelUnlocked(selected, g.completedLevels);
    const stagePreviewImg = unlocked
      ? img.scenes[selected - 1] || level.scene || img.mapPlaces[selected]
      : img.map.sceneLocked;
    const { count: questCount } = getQuestSummary();

    const sessionGoals = [
      {
        done: g.completedLevels.length >= 1,
        label: lang === "tl" ? "Tapusin ang 1 Hintuan" : "Finish 1 Story Stop",
        sub: `${Math.min(g.completedLevels.length, 1)} / 1 ${lang === "tl" ? "hintuan" : "stop"}`,
      },
      {
        done: g.learnedSigns.length >= 5,
        label: lang === "tl" ? "Matuto ng 5 Senyas" : "Learn 5 FSL Signs",
        sub: `${Math.min(g.learnedSigns.length, 5)} / 5 ${lang === "tl" ? "senyas" : "signs"}`,
      },
      {
        done: questCount >= 1,
        label: lang === "tl" ? "Magsanay ng 1 Quest" : "Complete 1 Daily Quest",
        sub: `${Math.min(questCount, 1)} / 1 ${lang === "tl" ? "pagsasanay" : `of ${DAILY_QUEST_GOAL}`}`,
      },
    ];

    const stopsHtml = LEVELS.map((l) => {
      const spot = SPOTS[l.id];
      if (!spot) return "";

      const isDone = g.completedLevels.includes(l.id);
      const isOpen = isLevelUnlocked(l.id, g.completedLevels);
      const status = isDone ? t("completed") : isOpen ? t("available") : t("locked");
      const stateCls = isDone ? "is-done" : isOpen ? "is-open" : "is-locked";
      const restImg = isDone ? img.mapButtons.done : isOpen ? img.mapButtons.open : img.mapButtons.locked;
      const pressImg = isDone
        ? img.mapButtons.donePressed
        : isOpen
          ? img.mapButtons.openPressed
          : img.mapButtons.lockedPressed;

      const badgeInner = isDone ? icons.check("size-4") : isOpen ? l.id : icons.lock("size-4");
      const placeSrc = isOpen ? img.mapPlaces[l.id] : "";
      const isDropping = isOpen && newlyUnlockedIds.has(l.id);

      return `
        <button
          type="button"
          data-level="${l.id}"
          data-sfx="${isOpen ? "select" : "wrong"}"
          aria-label="${esc(`${t("levelN", { n: l.id })}: ${tx(l.place)} — ${status}`)}"
          aria-pressed="${selected === l.id}"
          class="map-paw-btn map-stop-anchor ${stateCls} ${placeSrc ? "has-place" : ""} ${selected === l.id ? "is-selected" : ""}"
          style="left:${spot.x}%;top:${spot.y}%"
        >
          <span class="map-stop-visual">
            <span class="map-paw-sprite">
              <img class="paw-img-rest" src="${esc(restImg)}" alt="" draggable="false" />
              <img class="paw-img-press" src="${esc(pressImg)}" alt="" draggable="false" />
              <span class="map-paw-overlay">${badgeInner}</span>
            </span>
            ${
              placeSrc
                ? `<span class="map-place-art ${isDropping ? "is-dropping" : ""}" aria-hidden="true">
                     <img src="${esc(placeSrc)}" alt="" draggable="false" />
                   </span>`
                : ""
            }
          </span>
          <span class="map-spot-tag">${l.id}. ${esc(tx(l.place))}</span>
        </button>
      `;
    }).join("");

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
                <span class="cel-paw-pill-inner">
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
                  <img src="/assets/ui/map/label_completed.png" alt="" draggable="false" />
                  ${esc(t("completed"))}
                </span>

                <span class="map-legend-chip map-legend-chip--open">
                  <img src="/assets/ui/map/label_available.png" alt="" draggable="false" />
                  ${esc(t("available"))}
                </span>

                <span class="map-legend-chip map-legend-chip--locked">
                  <img src="/assets/ui/map/label_locked.png" alt="" draggable="false" />
                  ${esc(t("locked"))}
                </span>
              </div>
            </div>
          </div>

          <aside class="map-explorer-card">
            <div>
              <div class="map-preview-window ${unlocked ? "" : "is-locked"}">
                <img src="${esc(stagePreviewImg)}" alt="" draggable="false" />
              </div>

              <p class="map-explorer-eyebrow">
                ${esc(t("levelN", { n: level.id }))}
              </p>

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

              <h2 class="map-explorer-title">${esc(tx(level.place))}</h2>

              <p class="map-explorer-desc">
                ${esc(unlocked ? tx(level.description) : t("lockedHint"))}
              </p>

              ${unlocked ? renderHeartCooldownBanner(true, "margin-top:0.65rem") : ""}
            </div>

            ${
              unlocked
                ? done
                  ? `<a href="${hrefFor(`/level/${level.id}`)}" class="cel-btn cel-btn--green" data-sfx="primary">${icons.rotateCcw("size-5")}<span>${esc(t("replay"))}</span></a>`
                  : `<a href="${hrefFor(`/level/${level.id}`)}" class="cel-btn cel-btn--purple" data-sfx="primary">${PLAY_SVG}<span>${esc(t("start"))}</span></a>`
                : `<button type="button" class="cel-btn cel-btn--locked" disabled>${icons.lock("size-5")}<span>${esc(t("locked"))}</span></button>`
            }
          </aside>
        </div>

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
      </div>
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/map",
      title: esc(t("mapTitle")),
      subtitle: t("mapSub"),
      bodyHtml,
    });

    bindAppShell(root, paint);
    bindSpritePressStates(root);

    const scroller = root.querySelector("[data-map-scroller]");

    root.querySelector("[data-map-prev]")?.addEventListener("click", () => {
      if (activeZone > 0) {
        activeZone -= 1;
        paint();
        scrollToZone(root.querySelector("[data-map-scroller]"), activeZone, true);
      }
    });

    root.querySelector("[data-map-next]")?.addEventListener("click", () => {
      if (activeZone < ZONES.length - 1) {
        activeZone += 1;
        paint();
        scrollToZone(root.querySelector("[data-map-scroller]"), activeZone, true);
      }
    });

    root.querySelectorAll("[data-map-zone]").forEach((dot) => {
      dot.addEventListener("click", () => {
        activeZone = Number(dot.getAttribute("data-map-zone"));
        paint();
        scrollToZone(root.querySelector("[data-map-scroller]"), activeZone, true);
      });
    });

    root.querySelectorAll("[data-level]").forEach((btn) => {
      btn.addEventListener("pointerdown", () => btn.classList.add("is-pressed"));

      const release = () => btn.classList.remove("is-pressed");
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointerleave", release);
      btn.addEventListener("pointercancel", release);

      btn.addEventListener("click", () => {
        selected = Number(btn.getAttribute("data-level"));
        activeZone = SPOTS[selected]?.zone ?? activeZone;
        newlyUnlockedIds.clear();
        paint();
      });
    });

    scrollToZone(scroller, activeZone, false);
    initialScrollDone = true;

    if (newlyUnlockedIds.size > 0 && !playedDropSound) {
      playedDropSound = true;
      window.setTimeout(() => sfx.peek(), 320);
    }
  };

  paint(false);
}
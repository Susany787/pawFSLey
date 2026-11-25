import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { renderHeartCooldownBanner } from "../components/HeartPill.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { isLevelUnlocked } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { currentLevelId, getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { LEVELS, getLevel } from "../data/content.js";
import { t, tx } from "../data/i18n.js";

const SEEN_STAGES_KEY = "pawfsley:seenStages";

// Coordinates align each stage ground-anchor (sx, sy) and trail paw button (bx, by)
// cleanly across the 3 connected panoramic meadow panels (Prologue-3, 4-6, 7-10).
const SPOTS = {
  1: { sx: 11.0, sy: 32.5, bx: 10.5, by: 37.5 },
  2: { sx: 25.0, sy: 42.5, bx: 25.5, by: 48.0 },
  3: { sx: 27.0, sy: 70.0, bx: 20.0, by: 69.0 },
  4: { sx: 34.5, sy: 44.5, bx: 41.5, by: 54.0 },
  5: { sx: 50.5, sy: 73.0, bx: 50.8, by: 47.0 },
  6: { sx: 51.0, sy: 39.0, bx: 59.5, by: 57.0 },
  7: { sx: 75.5, sy: 68.5, bx: 67.5, by: 72.5 },
  8: { sx: 70.5, sy: 40.5, bx: 71.5, by: 47.0 },
  9: { sx: 84.5, sy: 31.0, bx: 86.5, by: 34.5 },
  10: { sx: 91.0, sy: 68.5, bx: 88.0, by: 76.0 },
};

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

  const unlockedNow = LEVELS.filter((l) => isLevelUnlocked(l.id, gInitial.completedLevels)).map((l) => l.id);
  const seenBefore = readSeenStages();
  const newlyUnlockedIds = new Set(unlockedNow.filter((id) => !seenBefore.includes(id)));
  if (newlyUnlockedIds.size > 0) {
    writeSeenStages([...seenBefore, ...unlockedNow]);
  }

  let playedDropSound = false;
  let initialScrollDone = false;

  const paint = () => {
    const g = getGame();
    const current = currentLevelId(g);
    const level = getLevel(selected);
    const done = g.completedLevels.includes(selected);
    const unlocked = isLevelUnlocked(selected, g.completedLevels);
    const stagePreviewImg = unlocked ? img.mapPlaces[selected] || level.scene : img.coverLocked;

    const stagesHtml = LEVELS.map((l) => {
      const isOpen = isLevelUnlocked(l.id, g.completedLevels);
      if (!isOpen) return "";
      const spot = SPOTS[l.id];
      const placeSrc = img.mapPlaces[l.id];
      if (!spot || !placeSrc) return "";
      const isDropping = newlyUnlockedIds.has(l.id);
      return `
        <div
          class="map-stage-item ${selected === l.id ? "is-selected" : ""} ${isDropping ? "is-dropping" : ""}"
          data-stage-id="${l.id}"
          style="left:${spot.sx}%;top:${spot.sy}%"
          aria-hidden="true"
        >
          <img src="${esc(placeSrc)}" alt="" draggable="false" />
        </div>
      `;
    }).join("");

    const buttonsHtml = LEVELS.map((l) => {
      const spot = SPOTS[l.id];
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
      const badgeInner = isDone ? icons.check("size-5") : isOpen ? l.id : icons.lock("size-4");

      return `
        <button
          type="button"
          data-level="${l.id}"
          data-sfx="${isOpen ? "select" : "wrong"}"
          aria-label="${esc(`${t("levelN", { n: l.id })}: ${tx(l.place)} — ${status}`)}"
          aria-pressed="${selected === l.id}"
          class="map-paw-btn ${stateCls} ${selected === l.id ? "is-selected" : ""}"
          style="left:${spot.bx}%;top:${spot.by}%"
        >
          <span class="map-paw-sprite">
            <img class="paw-img-rest" src="${esc(restImg)}" alt="" draggable="false" />
            <img class="paw-img-press" src="${esc(pressImg)}" alt="" draggable="false" />
            <span class="map-paw-overlay">${badgeInner}</span>
          </span>
          <span class="map-spot-tag">${l.id}. ${esc(tx(l.place))}</span>
        </button>
      `;
    }).join("");

    const bodyHtml = `
      <div class="map-layout">
        <div style="align-self:start;overflow:hidden;border-radius:1.5rem;border:2px solid var(--border);background:var(--surface);box-shadow:var(--shadow-soft)">
          <div class="map-scroller" data-map-scroller>
            <div class="map-segment">
              <img class="map-bg-img" src="${esc(img.mapTrail)}" alt="" draggable="false" />
              ${stagesHtml}
              ${buttonsHtml}
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:1.15rem;background:var(--surface);padding:0.65rem 1rem;font-size:0.875rem;font-weight:600;color:var(--ink)">
            <span style="display:flex;align-items:center;gap:0.375rem"><img src="${esc(img.mapButtons.done)}" alt="" style="width:1.45rem;height:1.45rem;object-fit:contain" /> ${esc(t("completed"))}</span>
            <span style="display:flex;align-items:center;gap:0.375rem"><img src="${esc(img.mapButtons.open)}" alt="" style="width:1.45rem;height:1.45rem;object-fit:contain" /> ${esc(t("available"))}</span>
            <span style="display:flex;align-items:center;gap:0.375rem"><img src="${esc(img.mapButtons.locked)}" alt="" style="width:1.45rem;height:1.45rem;object-fit:contain" /> ${esc(t("locked"))}</span>
          </div>
        </div>

        <aside class="card-surface" style="display:flex;flex-direction:column;justify-content:space-between">
          <div>
            <div style="position:relative;overflow:hidden;border-radius:1rem;border:1px solid var(--border);background:var(--lavender-soft)">
              <img src="${esc(stagePreviewImg)}" alt="" style="aspect-ratio:4/3;width:100%;max-height:11.5rem;object-fit:contain;padding:0.4rem" />
              <span style="position:absolute;left:0.625rem;top:0.625rem;border-radius:9999px;background:var(--butter);padding:0.25rem 0.75rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">
                ${esc(t("dayOf", { day: level.day }))}
              </span>
            </div>
            <p style="margin-top:1rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--heart-ink)">${esc(t("levelN", { n: level.id }))}</p>
            <h2 class="font-display" style="margin-top:0.15rem;font-size:1.65rem;font-weight:800;color:var(--ink)">${esc(tx(level.place))}</h2>
            <p style="margin-top:0.25rem;display:inline-block;border-radius:9999px;background:var(--lavender-soft);padding:0.15rem 0.75rem;font-size:0.75rem;font-weight:700;color:var(--brand)">${esc(tx(level.topic))}</p>
            <p style="margin-top:0.75rem;font-size:0.875rem;line-height:1.55;color:var(--ink-soft)">${esc(unlocked ? tx(level.description) : t("lockedHint"))}</p>
            ${unlocked ? renderHeartCooldownBanner(true, "margin-top:1rem") : ""}
          </div>
          ${unlocked ? `
            <a href="${hrefFor(`/level/${level.id}`)}" class="btn ${done ? "btn-soft" : "btn-brand"} btn-xl w-full" style="margin-top:1.25rem">
              ${done ? icons.rotateCcw("size-5") : icons.play("size-5", true)} ${esc(done ? t("replay") : t("start"))}
            </a>
          ` : `
            <button type="button" class="btn btn-soft btn-xl w-full" style="margin-top:1.25rem;opacity:0.75" disabled>
              ${icons.lock("size-5")} ${esc(t("locked"))}
            </button>
          `}
        </aside>
      </div>
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/map",
      title: esc(t("mapTitle")),
      subtitle: t("mapSub"),
      bodyHtml,
    });

    bindAppShell(root, paint);

    root.querySelectorAll("[data-level]").forEach((btn) => {
      btn.addEventListener("pointerdown", () => btn.classList.add("is-pressed"));
      const release = () => btn.classList.remove("is-pressed");
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointerleave", release);
      btn.addEventListener("pointercancel", release);
      btn.addEventListener("click", () => {
        selected = Number(btn.getAttribute("data-level"));
        newlyUnlockedIds.clear();
        paint();
      });
    });

    const el = root.querySelector(`[data-map-scroller] [data-level="${selected}"]`);
    el?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: initialScrollDone ? "smooth" : "auto",
    });
    initialScrollDone = true;

    if (newlyUnlockedIds.size > 0 && !playedDropSound) {
      playedDropSound = true;
      window.setTimeout(() => sfx.peek(), 320);
    }
  };

  paint();
}

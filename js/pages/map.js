import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { renderHeartCooldownBanner } from "../components/HeartPill.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { isLevelUnlocked } from "../core/rules.js";
import { currentLevelId, getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { LEVELS, getLevel } from "../data/content.js";
import { t, tx } from "../data/i18n.js";

const SPOTS = {
  1: { map: 0, x: 20.5, y: 64 },
  2: { map: 0, x: 31.1, y: 64 },
  3: { map: 0, x: 42.5, y: 64 },
  4: { map: 0, x: 53.7, y: 64 },
  5: { map: 0, x: 65.2, y: 64 },
  6: { map: 0, x: 76.9, y: 64 },
  7: { map: 0, x: 90.5, y: 64 },
  8: { map: 1, x: 19, y: 62.5 },
  9: { map: 1, x: 48.5, y: 62.5 },
  10: { map: 1, x: 83.3, y: 62.5 },
};

export function mountMapPage(root) {
  const gInitial = getGame();
  let selected = currentLevelId(gInitial);

  const paint = () => {
    const g = getGame();
    const current = currentLevelId(g);
    const level = getLevel(selected);
    const done = g.completedLevels.includes(selected);
    const unlocked = isLevelUnlocked(selected, g.completedLevels);

    const bodyHtml = `
      <div class="map-layout">
        <div style="align-self:start;overflow:hidden;border-radius:1.5rem;border:2px solid var(--border);background:var(--surface);box-shadow:var(--shadow-soft)">
          <div class="map-scroller" data-map-scroller>
            ${[img.mapTrail1, img.mapTrail2]
              .map(
                (src, mi) => `
              <div class="map-segment">
                <img src="${src}" alt="" style="position:absolute;inset:0;width:100%;height:100%" draggable="false" />
                ${LEVELS.filter((l) => SPOTS[l.id].map === mi)
                  .map((l) => {
                    const spot = SPOTS[l.id];
                    const isDone = g.completedLevels.includes(l.id);
                    const isOpen = isLevelUnlocked(l.id, g.completedLevels);
                    const isCurrent = l.id === current && !isDone;
                    const status = isDone ? t("completed") : isOpen ? t("available") : t("locked");
                    const circleCls = isDone ? "is-done" : isOpen ? "is-open animate-pulse-ring" : "is-locked";
                    return `
                      <button
                        type="button"
                        data-level="${l.id}"
                        aria-label="${esc(`${t("levelN", { n: l.id })}: ${tx(l.place)} — ${status}`)}"
                        aria-pressed="${selected === l.id}"
                        class="map-spot-btn"
                        style="left:${spot.x}%;top:${spot.y}%"
                      >
                        ${isCurrent ? `<span class="animate-bob" style="margin-bottom:0.25rem;color:var(--heart-ink);display:flex">${icons.paw("size-7")}</span>` : ""}
                        <span class="map-spot-circle ${circleCls} ${selected === l.id ? "is-selected" : ""}">
                          ${isDone ? icons.check("size-6") : isOpen ? l.id : icons.lock("size-5")}
                        </span>
                        <span style="margin-top:0.25rem;white-space:nowrap;border-radius:9999px;background:color-mix(in oklab,var(--surface) 95%,transparent);padding:0.125rem 0.5rem;font-size:0.75rem;font-weight:700;color:var(--ink);box-shadow:0 2px 6px rgba(0,0,0,0.15)">
                          ${l.id}. ${esc(tx(l.place))}
                        </span>
                      </button>
                    `;
                  })
                  .join("")}
              </div>
            `,
              )
              .join("")}
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:1rem;background:var(--surface);padding:0.65rem 1rem;font-size:0.875rem;font-weight:600;color:var(--ink)">
            <span style="display:flex;align-items:center;gap:0.375rem"><span style="display:flex;width:1.25rem;height:1.25rem;align-items:center;justify-content:center;border-radius:9999px;background:var(--success);color:var(--success-foreground)">${icons.check("size-3")}</span> ${esc(t("completed"))}</span>
            <span style="display:flex;align-items:center;gap:0.375rem"><span style="width:1.25rem;height:1.25rem;border-radius:9999px;background:var(--heart)"></span> ${esc(t("available"))}</span>
            <span style="display:flex;align-items:center;gap:0.375rem"><span style="display:flex;width:1.25rem;height:1.25rem;align-items:center;justify-content:center;border-radius:9999px;background:var(--cloud)">${icons.lock("size-3")}</span> ${esc(t("locked"))}</span>
          </div>
        </div>

        <aside class="card-surface" style="display:flex;flex-direction:column;justify-content:space-between">
          <div>
            <div style="position:relative;overflow:hidden;border-radius:1rem;border:1px solid var(--border)">
              <img src="${esc(unlocked ? level.scene : img.coverLocked)}" alt="" style="aspect-ratio:4/3;width:100%;object-fit:${unlocked ? "cover" : "contain"};background:var(--lavender-soft)" />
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
      btn.addEventListener("click", () => {
        selected = Number(btn.getAttribute("data-level"));
        paint();
      });
    });

    const el = root.querySelector(`[data-map-scroller] [data-level="${selected}"]`);
    el?.scrollIntoView({ inline: "center", block: "nearest" });
  };

  paint();
}

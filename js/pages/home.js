import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { renderHeartCooldownBanner } from "../components/HeartPill.js";
import { mountSignVideo } from "../components/SignVideo.js";
import {
  getQuestSummary,
  getSignOfDay,
  renderBadgeMedal,
  renderPlayerAvatar,
  renderQuestBar,
  renderSignOfDayCard,
  renderSignsRing,
  renderStreakChip,
} from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { DAILY_QUEST_GOAL } from "../core/rules.js";
import { currentLevelId, getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { BADGES, LEVELS, getLevel } from "../data/content.js";
import { t, tx } from "../data/i18n.js";

export function mountHomePage(root, signal) {
  let modalOpen = false;
  let videoAc = null;

  const paint = () => {
    videoAc?.abort();
    videoAc = null;
    const g = getGame();
    const { count, streak } = getQuestSummary();
    const allDone = g.completedLevels.length >= LEVELS.length;
    const level = getLevel(currentLevelId(g));
    const earned = BADGES.filter((b) => g.badges.includes(b.id));
    const shown = [...earned.slice(-4), ...BADGES.filter((b) => !g.badges.includes(b.id))].slice(0, 4);

    const bodyHtml = `
      ${renderHeartCooldownBanner(false, "margin-bottom:1.25rem")}
      <div class="home-grid">
        <section class="card-hero" aria-labelledby="next-stop">
          <div>
            <div style="position:relative;overflow:hidden;border-radius:1rem;border:2px solid var(--surface);box-shadow:var(--shadow-soft)">
              <img src="${esc(allDone ? img.scenes[8] : level.scene)}" alt="" style="aspect-ratio:16/8;width:100%;object-fit:cover" />
              ${allDone ? `<img src="${img.parsley}" alt="Parsley" class="animate-bob" style="position:absolute;bottom:0.5rem;right:1rem;width:7rem" />` : ""}
              <span style="position:absolute;left:0.75rem;top:0.75rem;border-radius:9999px;border:1px solid var(--lavender);background:color-mix(in oklab,var(--surface) 92%,transparent);padding:0.25rem 0.75rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">
                ${esc(t("dayOf", { day: level.day }))}
              </span>
            </div>
            <div style="margin-top:1rem;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:0.5rem">
              <p id="next-stop" style="font-size:0.75rem;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:var(--brown)">${allDone ? "" : esc(t("nextStop"))}</p>
              ${!allDone ? `<span style="border-radius:9999px;background:color-mix(in oklab,var(--surface) 85%,transparent);border:1px solid var(--border);padding:0.15rem 0.65rem;font-size:0.75rem;font-weight:700;color:var(--ink)">${esc(tx(level.topic))}</span>` : ""}
            </div>
            <h2 class="font-display" style="margin-top:0.25rem;font-size:2rem;font-weight:800;line-height:1.1;color:var(--ink)">
              ${allDone ? esc(t("allDone")) : `${esc(t("levelN", { n: level.id }))}: ${esc(tx(level.place))}`}
            </h2>
          </div>
          ${allDone ? `
            <a href="${hrefFor("/map")}" class="btn btn-brand btn-xl w-full" style="margin-top:1.25rem">${esc(t("replayAny"))}</a>
          ` : `
            <a href="${hrefFor(`/level/${level.id}`)}" class="btn btn-brand btn-xl w-full" style="margin-top:1.25rem;font-size:1.5rem">
              ${icons.play("size-6", true)} ${esc(t("start"))}
            </a>
          `}
        </section>

        <section class="card-lavender" aria-labelledby="my-badges">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:0.5rem;border-bottom:1px solid color-mix(in oklab,var(--lavender) 70%,transparent);padding-bottom:0.75rem">
            <div>
              <div style="display:flex;align-items:center;gap:0.5rem">
                <h2 id="my-badges" class="font-display" style="font-size:1.25rem;font-weight:700;color:var(--ink)">${esc(t("myBadges"))}</h2>
                <span style="border-radius:9999px;background:var(--surface);border:1px solid var(--border);padding:0.125rem 0.625rem;font-size:0.75rem;font-weight:800;color:var(--ink)">${earned.length} / ${BADGES.length}</span>
              </div>
              <p style="margin-top:0.15rem;font-size:0.75rem;font-weight:500;color:var(--ink-soft)">${esc(t("badgesSub", { n: earned.length }))}</p>
            </div>
            <a href="${hrefFor("/badges")}" style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--brand);text-decoration:underline">${esc(t("seeAll"))}</a>
          </div>
          <div style="margin-top:1rem;display:grid;flex:1;grid-template-columns:repeat(2,minmax(0,1fr));gap:0.75rem">
            ${shown
              .map((b) => {
                const has = g.badges.includes(b.id);
                return `
                  <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:1rem;border:1px solid var(--border);background:color-mix(in oklab,var(--surface) 85%,transparent);padding:0.65rem;text-align:center">
                    ${renderBadgeMedal({ id: b.id, earned: has, emoji: b.emoji, maxW: "5rem" })}
                    <p style="margin-top:0.35rem;font-size:0.875rem;font-weight:700;color:var(--ink)">${esc(tx(b.label))}</p>
                    <span style="font-size:0.7rem;font-weight:600;color:var(--ink-soft)">${esc(has ? t("completed") : t("locked"))}</span>
                  </div>
                `;
              })
              .join("")}
          </div>
        </section>

        <a href="${hrefFor("/practice")}" class="card-mint card-mint-link">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem">
            <h2 class="font-display" style="display:flex;align-items:center;gap:0.5rem;font-size:1.25rem;font-weight:700;color:var(--forest)">
              <span style="color:var(--teal-deep);display:flex">${icons.target("size-6")}</span> ${esc(t("dailyQuest"))}
            </h2>
            ${streak > 0 ? renderStreakChip(streak) : `<span style="font-size:0.75rem;font-weight:700;color:var(--forest)">${esc(t("noStreak"))}</span>`}
          </div>
          <p class="font-display" style="margin-top:0.625rem;font-size:1.05rem;font-weight:700;color:var(--teal-deep)">
            ${esc(t("modeNameTheSign"))} · ${esc(t("modeSignSelection"))} · ${esc(t("modeMatchPairs"))}
          </p>
          <div style="margin-top:0.75rem;display:flex;align-items:center;gap:0.75rem">
            ${renderQuestBar(count)}
            <span class="font-display tabular-nums" style="font-size:1rem;font-weight:800;color:var(--forest)">${count}/${DAILY_QUEST_GOAL}</span>
          </div>
        </a>

        <div class="home-subgrid">
          ${renderSignOfDayCard()}
          <div class="mobile-only-ring">${renderSignsRing(true)}</div>
        </div>
      </div>

      ${modalOpen ? `
        <div class="dialog-backdrop" data-sotd-backdrop>
          <div class="dialog-card" style="background:var(--cream)" role="dialog" aria-modal="true" aria-labelledby="sotd-title">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;margin-bottom:0.75rem">
              <div>
                <h2 id="sotd-title" class="font-display" style="font-size:1.875rem;font-weight:800;color:var(--brown)">${esc(tx(getSignOfDay().word))}</h2>
                <p style="font-size:1rem;color:var(--brown)">${esc(tx(getSignOfDay().example))}</p>
              </div>
              <button type="button" data-close-sotd style="display:flex;width:2.25rem;height:2.25rem;align-items:center;justify-content:center;border-radius:9999px;border:1px solid var(--border);background:var(--surface);cursor:pointer" aria-label="Close">
                ${icons.x("size-5")}
              </button>
            </div>
            <div data-sotd-video></div>
          </div>
        </div>
      ` : ""}
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/home",
      title: esc(t("hi", { name: g.profile?.nickname ?? "" })),
      subtitle: t("homeSub"),
      leadingHtml: `<div style="width:4.5rem;height:4.5rem;flex-shrink:0">${renderPlayerAvatar(undefined, "width:100%;height:100%")}</div>`,
      bodyHtml,
    });

    bindAppShell(root, paint);

    root.querySelector("[data-open-sotd]")?.addEventListener("click", () => {
      modalOpen = true;
      paint();
    });

    if (modalOpen) {
      videoAc = new AbortController();
      const merged = AbortSignal.any([signal, videoAc.signal]);
      mountSignVideo(root.querySelector("[data-sotd-video]"), { sign: getSignOfDay(), hotkeys: true }, merged);
      root.querySelector("[data-close-sotd]")?.addEventListener("click", () => {
        modalOpen = false;
        paint();
      });
      root.querySelector("[data-sotd-backdrop]")?.addEventListener("click", (e) => {
        if (e.target.hasAttribute("data-sotd-backdrop")) {
          modalOpen = false;
          paint();
        }
      });
    }
  };

  paint();
  signal.addEventListener("abort", () => videoAc?.abort());
}

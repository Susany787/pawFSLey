import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { getHeartStatus } from "../components/HeartPill.js";
import { closeOutOfHeartsModal, openOutOfHeartsModal, refreshOutOfHeartsModal } from "../components/OutOfHearts.js";
import { mountSignVideo } from "../components/SignVideo.js";
import {
  MODE_LABEL,
  bindSpritePressStates,
  getQuestSummary,
  getSignOfDay,
  renderPlayerAvatar,
  renderSignsRing,
} from "../components/UiWidgets.js";
import { api, cloudTest } from "../core/cloud-client.js";
import { applyActivity, cloudMapState, getActiveAccount } from "../core/store.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { DAILY_QUEST_GOAL } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { currentLevelId, getGame, getLevelCheckpoint } from "../core/store.js";
import { img } from "../data/assets.js";
import { BADGES, LEVELS, getLevel } from "../data/content.js";
import { t, tx } from "../data/i18n.js";

const PLAY_SVG =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.8c0-1 1.1-1.6 1.9-1l11.2 7.2c.7.5.7 1.5 0 2L8.4 20.2c-.8.6-1.9 0-1.9-1V4.8z"/></svg>';

const PAPERCLIP_SVG = `
  <svg class="cel-paperclip" viewBox="0 0 44 58" fill="none" aria-hidden="true">
    <path d="M27 7.5 12.8 34.8c-2.6 5-.6 11.1 4.4 13.7s11.1.6 13.7-4.4L42 22.8c1.9-3.7.5-8.2-3.2-10.1-3.7-1.9-8.2-.5-10.1 3.2L18 36.4c-1.1 2.1-.3 4.6 1.8 5.7 2.1 1.1 4.6.3 5.7-1.8l8.8-16.9" stroke="#C08922" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M27 6 12.8 33.3c-2.6 5-.6 11.1 4.4 13.7s11.1.6 13.7-4.4L42 21.3c1.9-3.7.5-8.2-3.2-10.1-3.7-1.9-8.2-.5-10.1 3.2L18 34.9c-1.1 2.1-.3 4.6 1.8 5.7 2.1 1.1 4.6.3 5.7-1.8l8.8-16.9" stroke="#F8CE53" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

export function mountHomePage(root, signal) {
  let modalOpen = false;
  let videoAc = null;

  const paint = () => {
    videoAc?.abort();
    videoAc = null;
    const g = getGame();
    const { count, streak, next } = getQuestSummary();
    const allDone = g.completedLevels.length >= LEVELS.length;
    const level = getLevel(currentLevelId(g));
    const earned = BADGES.filter((b) => g.badges.includes(b.id));
    const shown = [...earned.slice(-4), ...BADGES.filter((b) => !g.badges.includes(b.id))].slice(0, 4);
    const signOfDay = getSignOfDay();
    const hasCheckpoint = !allDone && Boolean(getLevelCheckpoint(g, level.id));
    const ctaText = hasCheckpoint
      ? t("resumeBtn")
      : g.completedLevels.length > 0 && !allDone
        ? t("continueBtn")
        : t("start");

    const bodyHtml = `
      <div class="home-scrapbook-grid">
        <section class="home-postcard" aria-labelledby="next-stop">
          <span class="postcard-tape postcard-tape--left" aria-hidden="true"></span>
          <span class="postcard-tape postcard-tape--right" aria-hidden="true"></span>

          <div>
            <div class="home-postcard-photo">
              <img class="home-scene-img" src="${esc(allDone ? img.home.finalParsleyFound : level.scene)}" alt="" draggable="false" />
              ${
                !allDone
                  ? `
                    <div class="home-topic-wrap home-topic-wrap--overlay">
                      <span class="home-topic-pill">
                        <img
                          class="home-topic-pill-paw"
                          src="${esc(img.home.pawWatermark)}"
                          alt=""
                          aria-hidden="true"
                          draggable="false"
                        />
                        <span class="home-topic-pill-inner">
                          ${esc(tx(level.topic))}
                        </span>
                      </span>
                    </div>
                  `
                  : ""
              }
            </div>
              <div class="home-postcard-body">
                <img
                  class="home-paw-watermark"
                  src="${esc(img.home.pawWatermark)}"
                  alt=""
                  draggable="false"
                />

                <p id="next-stop" class="home-eyebrow">
                  ${allDone ? esc(t("completed")) : `${esc(t("nextStop").replace(/:\s*$/, ""))} · ${esc(t("levelN", { n: level.id }))}`}
                </p>

                <h2 class="home-level-heading">
                  ${allDone ? esc(t("allDone")) : esc(tx(level.place))}
                </h2>

                <p class="home-level-desc">
                  ${esc(allDone ? t("replayAny") : tx(level.description))}
                </p>
              </div>
          </div>

          <div class="home-cta-wrap">
            ${
              allDone
                ? `<a href="${hrefFor("/map")}" class="cel-btn cel-btn--green home-replay-cta" data-sfx="primary">${icons.rotateCcw("size-5")}<span>${esc(t("replayBtn"))}</span></a>`
                : `<a href="${hrefFor(`/level/${level.id}`)}" data-home-start-btn class="cel-btn cel-btn--purple" data-sfx="primary">${PLAY_SVG}<span>${esc(ctaText)}</span></a>`
            }
          </div>
        </section>

        <div class="home-right-stack">
          <section class="home-pinboard" aria-labelledby="my-badges">
            <span class="home-tack home-tack--l" aria-hidden="true"></span>
            <span class="home-tack home-tack--r" aria-hidden="true"></span>
            <div class="home-pinboard-inner">
              <div class="home-pinboard-head">
                <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap">
                  <h2 id="my-badges" class="home-card-title">${esc(t("myBadges"))}</h2>
                  <span class="ui-pill ui-pill--butter tabular-nums">${earned.length} / ${BADGES.length}</span>
                </div>
                <a href="${hrefFor("/badges")}" class="home-view-all">${esc(t("seeAll"))}</a>
              </div>
              <div class="home-badges-row">
                ${shown
                  .map((b) => {
                    const has = g.badges.includes(b.id);
                    const artSrc = has ? img.badges.byId[b.id] : img.badges.emptyById[b.id];
                    return `
                      <div class="home-badge-slot" title="${esc(tx(b.label))}">
                        <img src="${esc(artSrc)}" alt="${esc(tx(b.label))}" draggable="false" />
                      </div>
                    `;
                  })
                  .join("")}
              </div>
            </div>
          </section>

          <a href="${hrefFor("/practice")}" class="home-notepad">
            <div class="notepad-spirals" aria-hidden="true">
              <span></span><span></span><span></span><span></span><span></span><span></span>
            </div>
            <div class="home-notepad-head">
              <h2 class="home-notepad-title">
                <img src="${esc(img.practice.targetIcon)}" alt="" draggable="false" />
                ${esc(t("dailyQuest"))}
              </h2>
              <span class="home-streak-pill">
                <img src="${esc(img.practice.flameIcon)}" alt="" draggable="false" />
                ${streak > 0 ? esc(t("dayStreak", { n: streak })) : esc(t("noStreak"))}
              </span>
            </div>
            <p class="home-quest-sub">
              ${next ? `${esc(t("next"))}: ${esc(t(MODE_LABEL[next]))}` : `✓ ${esc(t("completed"))}`}
            </p>
            <div class="home-quest-progress">
              <div class="home-quest-segments" aria-hidden="true">
                ${Array.from({ length: DAILY_QUEST_GOAL }, (_, i) => `<span class="home-quest-seg ${i < count ? "is-filled" : ""}"></span>`).join("")}
              </div>
              <span class="home-quest-ratio tabular-nums">${count}/${DAILY_QUEST_GOAL}</span>
            </div>
          </a>

          <button type="button" data-open-sotd class="home-flashcard">
            ${PAPERCLIP_SVG}
            <span class="home-flashcard-head">
              <img src="${esc(img.home.sparkles)}" alt="" draggable="false" />
              ${esc(t("signOfDay"))}
            </span>
            <span class="home-flashcard-body">
              <img class="home-video-icon" src="${esc(img.home.signVideoIcon)}" alt="" draggable="false" />
              <span style="min-width:0">
                <span class="home-sotd-word">${esc(tx(signOfDay.word))}</span>
                <span class="home-watch-pill">${esc(t("tapToSee"))}</span>
              </span>
            </span>
          </button>

          <div class="mobile-only-ring">${renderSignsRing(true)}</div>
        </div>
      </div>

      ${modalOpen ? `
        <div class="dialog-backdrop" data-sotd-backdrop>
          <div class="dialog-card" style="background:var(--cream)" role="dialog" aria-modal="true" aria-labelledby="sotd-title">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;margin-bottom:0.75rem">
              <div>
                <h2 id="sotd-title" class="font-display" style="font-size:1.875rem;font-weight:800;color:var(--brown)">${esc(tx(signOfDay.word))}</h2>
                <p style="font-size:1rem;color:var(--brown)">${esc(tx(signOfDay.example))}</p>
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
      title: `<span style="white-space:nowrap">${esc(t("hi", { name: g.profile?.nickname ?? "" }))}</span>`,
      subtitle: t("homeSub"),
      leadingHtml: `<div class="home-header-avatar">${renderPlayerAvatar(undefined, "width:100%;height:100%")}</div>`,
      bodyHtml,
    });
    
    bindAppShell(root, () => {
      refreshOutOfHeartsModal();
      paint();
    });
    bindSpritePressStates(root);

    root.querySelector(".home-replay-cta")?.addEventListener("click", () => {
      try {
        if (cloudTest) cloudMapState.set("replay", true);
        else window.sessionStorage.setItem("pawfsley:mapReplayStart", "1");
      } catch {
      }
    });

    root.querySelector("[data-home-start-btn]")?.addEventListener("click", (e) => {
      if (getHeartStatus().out) {
        e.preventDefault();
        sfx.wrong();
        openOutOfHeartsModal({
          continueHref: hrefFor(`/level/${level.id}`),
          continueLabel: ctaText,
          dismissLabel: t("goHome"),
        });
      }
    });

    root.querySelector("[data-open-sotd]")?.addEventListener("click", () => {
      modalOpen = true;
      paint();
    });

    if (modalOpen) {
      videoAc = new AbortController();
      const merged = AbortSignal.any([signal, videoAc.signal]);
      mountSignVideo(root.querySelector("[data-sotd-video]"), { sign: signOfDay, hotkeys: true }, merged);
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
  if(cloudTest){
    const account=getActiveAccount();
    let timer, busy=false;
    async function refresh(){
      if(busy || signal.aborted) return;
      busy=true;
      clearTimeout(timer);
      let delay=30000;
      try {
        const activity=await api("/me/activity","GET",undefined,account);
        if(signal.aborted || account!==getActiveAccount()) return;
        const before=getGame().activity;
        applyActivity(activity,account);
        if(before?.quest.date!==activity.quest.date || before.quest.done.length!==activity.quest.done.length ||
           before.visibleStreak!==activity.visibleStreak) paint();
        delay=Math.max(1,activity.nextDayAt-activity.serverNow);
      } catch {}
      finally {busy=false;if(!signal.aborted) timer=setTimeout(refresh,delay);}
    }
    void refresh();
    window.addEventListener("focus",refresh,{signal});
    signal.addEventListener("abort",()=>clearTimeout(timer));
  }
  signal.addEventListener("abort", () => {
    videoAc?.abort();
    closeOutOfHeartsModal();
  });
}

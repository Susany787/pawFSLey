import { esc } from "../../core/html.js";
import { sfx } from "../../core/sound.js";
import { cloudMode } from "../../core/cloud-client.js";
import { actions, adventureEvent, getGame } from "../../core/store.js";
import { getLevel } from "../../data/content.js";
import { t, tx } from "../../data/i18n.js";
import { getHeartStatus } from "../HeartPill.js";
import { renderOutOfHearts } from "../OutOfHearts.js";
import { mountSignVideo } from "../SignVideo.js";
import { icons } from "../icons.js";

function renderClueDock({ status, canCheck, out }) {
  const toneCls = status === "correct" ? "is-correct" : status === "wrong" ? "is-wrong" : "is-idle";

  let leftHtml = `<span class="qv-dock-hint">${esc(t("clueKeysHint"))}</span>`;
  if (status === "correct") {
    leftHtml = `
      <div class="qv-dock-feedback is-correct" role="status" aria-live="polite">
        <span class="qv-dock-badge is-correct" aria-hidden="true">${icons.check("size-5")}</span>
        <div class="qv-dock-copy">
          <strong class="qv-dock-heading">${esc(t("correct"))}</strong>
          <span class="qv-dock-sub">${esc(t("dockCorrectSub"))}</span>
        </div>
      </div>
    `;
  } else if (status === "wrong") {
    leftHtml = `
      <div class="qv-dock-feedback is-wrong" role="status" aria-live="polite">
        <span class="qv-dock-badge is-wrong" aria-hidden="true">${icons.x("size-5")}</span>
        <div class="qv-dock-copy">
          <strong class="qv-dock-heading">${esc(t("notQuite"))}</strong>
          <span class="qv-dock-sub">${esc(t("dockWrongSub"))}</span>
        </div>
      </div>
    `;
  }

  let rightHtml = "";
  if (status === "correct") {
    rightHtml = `<button type="button" data-clue-solved class="cel-btn cel-btn--teal qv-dock-cta"><span>${esc(t("continueBtn"))}</span> ${icons.arrowRight("size-5")}</button>`;
  } else if (status === "wrong") {
    rightHtml = `<button type="button" data-clue-retry class="cel-btn cel-btn--coral qv-dock-cta" ${out ? "disabled" : ""}>${icons.rotateCcw("size-5")} <span>${esc(t("tryAgain"))}</span></button>`;
  } else {
    rightHtml = `<button type="button" data-clue-check class="cel-btn cel-btn--teal qv-dock-cta" ${!canCheck ? "disabled" : ""}><span>${esc(t("check"))}</span></button>`;
  }

  return `
    <footer class="qv-dock-bar ${toneCls}">
      <div class="qv-dock-inner">
        <div class="qv-dock-left">${leftHtml}</div>
        <div class="qv-dock-right">${rightHtml}</div>
      </div>
    </footer>
  `;
}

export function mountCluePhase(container, { level, onSolved }, signal) {
  if (!cloudMode) actions.carryIntoClue();
  const clue = level.clue;

  const saved=cloudMode && getGame().clues?.[level.id];
  let stage = saved?.solved ? "answer" : "watch";
  let hint = Boolean(saved?.hint);
  let selected = saved?.solved ? clue.answer : null;
  let status = saved?.solved ? "correct" : "idle";
  let failed = false;
  let videoAc = null;

  let pending=false;
  async function submit(choice,eventId=crypto.randomUUID()){
    if(pending) return;
    pending=true;
    container.querySelector("section, .qv-shell")?.setAttribute("inert","");
    try {
      const result=await adventureEvent(level.id,"clue",eventId,choice);
      if(signal?.aborted) return;
      hint=Boolean(result.progress.clues[level.id]?.hint);
      if(choice!=="hint"){
        status=result.correct?"correct":"wrong";
        sfx[result.correct?"win":"wrong"]();
        failed=!result.correct && result.hearts.hearts===0;
      }
      paint();
    } catch(error) {
      if(signal?.aborted) return;
      if(error.message==="stale_checkpoint" || error.message==="clue_changed"){
        const current=getGame().clues?.[level.id];
        if(current?.solved || (choice==="hint" && current?.hint)){
          hint=current.hint;
          if(current.solved){ stage="answer"; status="correct"; selected=clue.answer; }
          paint();
          return;
        }
      }
      container.querySelector("[data-clue-error]")?.remove();
      const note=document.createElement("div");
      note.dataset.clueError=""; note.setAttribute("role","status");
      note.innerHTML=esc(t("cloudError"))+' <button class="qv-btn-secondary">'+esc(t("tryAgain"))+'</button>';
      container.append(note);
      note.querySelector("button").onclick=()=>submit(choice,eventId);
    } finally { pending=false; }
  }
  const paint = () => {
    videoAc?.abort();
    videoAc = new AbortController();
    const mergedSignal = signal ? AbortSignal.any([signal, videoAc.signal]) : videoAc.signal;
    const { hearts, out } = getHeartStatus();
    const overlayHtml = failed ? renderOutOfHearts(true) : "";

    if (stage === "watch") {
      container.innerHTML = `
        <section class="gp-docked-phase ${failed ? "is-under-modal" : ""}" ${failed ? 'aria-hidden="true"' : ""}>
          <div class="gp-split-wrap">
            <div class="gp-split gp-split--lesson">
              <div class="gp-lesson-video" data-clue-video></div>

              <article class="gp-cream-card gp-lesson-card--docked gp-clue-card">
                <div class="gp-card-top gp-card-top--center">
                  <div class="gp-clue-icon" aria-hidden="true">${icons.search("size-8")}</div>
                  <p class="gp-eyebrow gp-clue-pill">${esc(t("clue"))}</p>
                  <h2 class="gp-heading">${esc(tx(clue.helper))}</h2>
                  <p class="gp-body">${esc(t("watchClue"))}!</p>
                  <div class="gp-clue-question">${esc(t("whereNext"))}</div>

                  ${hint ? `
                    <div class="gp-hint-callout animate-pop" role="status">
                      <span class="gp-hint-ico" aria-hidden="true">${icons.lightbulb("size-5")}</span>
                      <span>${esc(tx(clue.hint))}</span>
                    </div>
                  ` : ""}
                </div>
              </article>
            </div>
          </div>

          <footer class="qv-dock-bar is-idle">
            <div class="qv-dock-inner">
              <div class="qv-dock-left">
                <button type="button" data-clue-hint class="qv-btn-secondary" ${hint || hearts <= 1 ? "disabled" : ""}>
                  ${icons.lightbulb("size-5")} <span>${esc(t("hintCost"))}</span>
                </button>
              </div>
              <div class="qv-dock-right">
                <button type="button" data-clue-answer class="cel-btn cel-btn--purple qv-dock-cta">
                  ${icons.mapPin("size-5")} <span>${esc(t("iKnowWhere"))}</span>
                </button>
              </div>
            </div>
          </footer>
        </section>
        ${overlayHtml}
      `;

      mountSignVideo(container.querySelector("[data-clue-video]"), { sign: clue.video ? { video: clue.video } : undefined, image: level.scene, caption: tx(clue.signed), clueLayout: true }, mergedSignal);
      container.querySelector("[data-clue-hint]")?.addEventListener("click", () => {
        sfx.tap();
        if(cloudMode) { void submit("hint"); return; }
        actions.loseHeart();
        hint = true;
        paint();
      });
      container.querySelector("[data-clue-answer]")?.addEventListener("click", () => {
        sfx.tap();
        stage = "answer";
        paint();
      });
      return;
    }

    const stateOf = (id) => (id !== selected ? "idle" : status === "correct" ? "correct" : status === "wrong" ? "wrong" : "selected");

    container.innerHTML = `
      <div class="qv-shell qv-shell--docked qv-shell--name qv-shell--clue ${failed ? "is-under-modal" : ""}" ${failed ? 'aria-hidden="true"' : ""}>
        <div class="qv-stage-main">
          <header class="qv-head">
            <h2 class="qv-title">${esc(t("whereNext"))}</h2>
          </header>

          <div class="qv-video-wrap" data-clue-video></div>

          <div class="gp-clue-grid">
            ${clue.options
              .map((id, idx) => {
                const l = getLevel(id);
                const st = stateOf(id);
                const stCls =
                  st === "selected"
                    ? "is-selected"
                    : st === "correct"
                      ? "is-correct animate-pop"
                      : st === "wrong"
                        ? "is-wrong animate-shake"
                        : "";
                const rightMark =
                  st === "selected" || st === "correct"
                    ? `<span class="qv-selected-mark ${st === "correct" ? "is-correct" : ""}" aria-hidden="true">${icons.check("size-4")}</span>`
                    : st === "wrong"
                      ? `<span class="qv-selected-mark is-wrong" aria-hidden="true">${icons.x("size-4")}</span>`
                      : "";
                return `
                  <button type="button" data-clue-opt="${id}" ${status !== "idle" || failed ? "disabled" : ""} aria-pressed="${st === "selected"}" class="qv-choice-card qv-tone--${idx % 4} ${stCls}">
                    <span class="qv-num-badge qv-num-badge--${idx % 4}" aria-hidden="true">${idx + 1}</span>
                    <span class="qv-choice-label">${esc(tx(l.place))}</span>
                    ${rightMark}
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>

        <div class="qv-dock-host">
          ${renderClueDock({ status, canCheck: selected !== null && !failed, out })}
        </div>
      </div>
      ${overlayHtml}
    `;

    mountSignVideo(container.querySelector("[data-clue-video]"), { sign: clue.video ? { video: clue.video } : undefined, image: level.scene, caption: tx(clue.signed), clueLayout: true }, mergedSignal);
    
    if (failed) {
      container.querySelector("[data-out-retry]")?.addEventListener("click", () => {
        failed = false;
        selected = null;
        status = "idle";
        paint();
      });
      return;
    }

    container.querySelectorAll("[data-clue-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx.tap();
        selected = Number(btn.getAttribute("data-clue-opt"));
        paint();
      });
    });
    container.querySelector("[data-clue-check]")?.addEventListener("click", () => {
      if (selected === null || status !== "idle") return;
      if(cloudMode) { void submit(selected); return; }
      if (selected === clue.answer) {
        status = "correct";
        sfx.win();
      } else {
        status = "wrong";
        sfx.wrong();
        actions.loseHeart();
        if (getGame().hearts <= 0) {
          window.setTimeout(() => {
            if (!signal?.aborted) {
              failed = true;
              paint();
            }
          }, 650);
        }
      }
      paint();
    });
    container.querySelector("[data-clue-retry]")?.addEventListener("click", () => {
      selected = null;
      status = "idle";
      paint();
    });
    container.querySelector("[data-clue-solved]")?.addEventListener("click", onSolved);
  };

  window.addEventListener("keydown", (e) => {
    if (pending || container.querySelector("[data-clue-error]") || stage !== "answer" || failed || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.target instanceof HTMLElement && (e.target.matches("input, textarea, select") || e.target.isContentEditable)) return;

    if (status === "idle" && /^[1-9]$/.test(e.key)) {
      const btn = container.querySelectorAll("[data-clue-opt]")[Number(e.key) - 1];
      if (btn && !btn.disabled) {
        e.preventDefault();
        btn.click();
      }
    }

    if (e.key === "Enter") {
      if (e.target instanceof HTMLElement && e.target.closest("button, a")) return;

      const selector = status === "correct" ? "[data-clue-solved]" : status === "wrong" ? "[data-clue-retry]" : "[data-clue-check]";
      const btn = container.querySelector(selector);

      if (btn && !btn.disabled) {
        e.preventDefault();
        btn.click();
      }
    }
  }, { signal });

  paint();
  signal?.addEventListener("abort", () => videoAc?.abort());
  return { onHeartRefill: () => failed && paint() };
}

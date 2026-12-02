import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { bindHeartPill, renderHeartPill } from "./HeartPill.js";
import { icons } from "./icons.js";

function stepperIcon(key, isActive) {
  if (key === "story") return icons.bookOpen("size-4");
  if (key === "lesson") return icons.play("size-4", isActive);
  if (key === "quiz") return icons.starOutline("size-4");
  if (key === "clue") return icons.search("size-4");
  return icons.check("size-4");
}

export function renderGameFrame({
  bodyHtml,
  progress = undefined,
  progressLabel = "",
  segments = null,
  stepper = null,
  modeTag = "",
  showHearts = true,
  rightBadgeHtml = "",
  closeTo = "/map",
}) {
  let centerHtml = `<div style="flex:1"></div>`;

  if (stepper && Array.isArray(stepper.steps) && stepper.steps.length > 0) {
    const activeIdx = stepper.doneAll
      ? stepper.steps.length
      : Number.isInteger(stepper.activeIndex)
        ? stepper.activeIndex
        : stepper.steps.indexOf(stepper.active);
    centerHtml = `
      <nav class="gp-stepper" aria-label="Level progress">
        ${stepper.steps
          .map((step, idx) => {
            const isDone = idx < activeIdx;
            const isActive = idx === activeIdx;
            const label = stepper.labels?.[step] || step;
            const cls = isActive ? "is-active" : isDone ? "is-done" : "is-upcoming";
            const sub = isActive && stepper.sub ? `<span class="gp-step-sub" data-stepper-sub>${esc(stepper.sub)}</span>` : "";
            const doneBadge = isDone ? `<span class="gp-step-check" aria-hidden="true">${icons.check("size-3")}</span>` : "";
            const connector =
              idx < stepper.steps.length - 1
                ? `<span class="gp-step-link ${isDone ? "is-done" : ""}" aria-hidden="true"></span>`
                : "";
            return `
              <span class="gp-step-pill ${cls}" ${isActive ? 'aria-current="step"' : ""}>
                <span class="gp-step-ico" aria-hidden="true">${stepperIcon(step, isActive)}</span>
                <span class="gp-step-lbl">${esc(label)}</span>
                ${sub}
                ${doneBadge}
              </span>
              ${connector}
            `;
          })
          .join("")}
      </nav>
    `;
  } else if (segments && segments.total > 0) {
    const { current, total } = segments;
    centerHtml = `
      <div class="game-seg-wrap" role="progressbar" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${Math.min(total, current + 1)}" aria-label="${esc(modeTag || "Progress")}">
        <div class="game-seg-track">
          ${Array.from({ length: total }, (_, idx) => {
            const cls = idx < current ? "is-done" : idx === current ? "is-current" : "";
            return `<span class="game-seg ${cls}" aria-hidden="true"></span>`;
          }).join("")}
        </div>
        <span class="game-seg-count tabular-nums">${Math.min(total, current + 1)} / ${total}</span>
      </div>
    `;
  } else if (progress !== undefined) {
    centerHtml = `
      <div class="game-progress-wrap">
        <div class="game-progress-track" aria-hidden="true">
          <div class="game-progress-fill" style="width:${Math.max(4, progress * 100)}%"></div>
        </div>
        ${progressLabel ? `<span class="game-progress-label">${esc(progressLabel)}</span>` : ""}
      </div>
    `;
  }

  return `
    <div class="game-shell">
      <div class="game-panel paw-pattern">
        <div class="game-topbar">
          <div class="game-topbar-left">
            <a href="${hrefFor(closeTo)}" class="game-close-btn" aria-label="Close">
              ${icons.x("size-6")}
            </a>
            ${modeTag ? `<span class="game-mode-tag">${esc(modeTag)}</span>` : ""}
          </div>
          ${centerHtml}
          ${rightBadgeHtml || (showHearts ? renderHeartPill("sm") : "")}
        </div>
        <div class="game-frame-body" data-frame-body>${bodyHtml}</div>
      </div>
    </div>
  `;
}

export function bindGameFrame(root, rerender) {
  bindHeartPill(root, rerender);
}

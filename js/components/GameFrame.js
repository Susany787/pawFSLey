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
    const highestIdx = Number.isInteger(stepper.highestIndex)
      ? Math.max(activeIdx, stepper.highestIndex)
      : activeIdx;
    const lockedDuringQuiz = Boolean(stepper.lockedDuringQuiz);
    const isCompact = stepper.steps.length >= 8;
    const isMedium = stepper.steps.length >= 6 && stepper.steps.length <= 7;

    centerHtml = `
      <nav class="gp-stepper ${isCompact ? "gp-stepper--compact" : isMedium ? "gp-stepper--medium" : ""} ${lockedDuringQuiz ? "is-quiz-locked" : ""}" aria-label="Level progress">
        ${stepper.steps
          .map((step, idx) => {
            const isActive = idx === activeIdx;
            const isDone = stepper.doneAll || (idx < highestIdx && !isActive);
            const isUnlockedAhead = !isActive && !isDone && idx <= highestIdx;
            const label = stepper.labels?.[step] || step;
            const stepTitle = `${label} (${idx + 1}/${stepper.steps.length})`;
            const canJump = typeof stepper.canJumpTo === "function" ? stepper.canJumpTo(idx) : false;
            const isCompactNode = isCompact && !isActive;
            const cls = [
              isActive ? "is-active" : isDone ? "is-done" : isUnlockedAhead ? "is-unlocked" : "is-upcoming",
              isCompactNode ? "is-compact-node" : "",
              canJump ? "is-clickable" : "",
              lockedDuringQuiz && !isActive && isDone ? "is-locked-pill" : "",
            ]
              .filter(Boolean)
              .join(" ");
            const subText = isActive
              ? stepper.sub || (isCompact ? `${idx + 1}/${stepper.steps.length}` : "")
              : "";
            const sub = subText ? `<span class="gp-step-sub" data-stepper-sub>${esc(subText)}</span>` : "";
            const doneBadge = isDone
              ? lockedDuringQuiz
                ? `<span class="gp-step-lock" aria-hidden="true">${icons.lock("size-3")}</span>`
                : `<span class="gp-step-check" aria-hidden="true">${icons.check("size-3")}</span>`
              : "";
            const connectorDone = idx < highestIdx;
            const connector =
              idx < stepper.steps.length - 1
                ? `<span class="gp-step-link ${connectorDone ? "is-done" : ""}" aria-hidden="true"></span>`
                : "";
            const inner = isCompactNode
              ? `
                <span class="gp-step-ico" aria-hidden="true">
                  ${isDone ? (lockedDuringQuiz ? icons.lock("size-3") : icons.check("size-3")) : stepperIcon(step, false)}
                </span>
              `
              : `
                <span class="gp-step-ico" aria-hidden="true">${stepperIcon(step, isActive)}</span>
                <span class="gp-step-lbl">${esc(label)}</span>
                ${sub}
                ${doneBadge}
              `;
            const pillHtml = canJump
              ? `<button type="button" data-step-jump="${idx}" class="gp-step-pill ${cls}" title="${esc(stepTitle)}" aria-label="${esc(stepTitle)}">${inner}</button>`
              : `<span class="gp-step-pill ${cls}" title="${esc(stepTitle)}" ${isActive ? 'aria-current="step"' : `aria-label="${esc(stepTitle)}"`}>${inner}</span>`;
            return `${pillHtml}${connector}`;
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

export function bindGameFrame(root, rerender, { onClose = null, onStepJump = null } = {}) {
  bindHeartPill(root, rerender);
  if (typeof onClose === "function") {
    root.querySelector(".game-close-btn")?.addEventListener("click", (e) => {
      e.preventDefault();
      onClose();
    });
  }
  if (typeof onStepJump === "function") {
    root.querySelectorAll("[data-step-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-step-jump"));
        if (Number.isInteger(idx)) onStepJump(idx);
      });
    });
  }
}

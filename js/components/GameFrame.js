import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { bindHeartPill, renderHeartPill } from "./HeartPill.js";
import { icons } from "./icons.js";

export function renderGameFrame({
  bodyHtml,
  progress = undefined,
  progressLabel = "",
  showHearts = true,
  closeTo = "/map",
}) {
  return `
    <div class="game-shell">
      <div class="game-panel paw-pattern">
        <div class="game-topbar">
          <a href="${hrefFor(closeTo)}" class="game-close-btn" aria-label="Close">
            ${icons.x("size-6")}
          </a>
          ${progress !== undefined ? `
            <div class="game-progress-wrap">
              <div class="game-progress-track" aria-hidden="true">
                <div class="game-progress-fill" style="width:${Math.max(4, progress * 100)}%"></div>
              </div>
              ${progressLabel ? `<span class="game-progress-label">${esc(progressLabel)}</span>` : ""}
            </div>
          ` : `<div style="flex:1"></div>`}
          ${showHearts ? renderHeartPill("sm") : ""}
        </div>
        <div data-frame-body>${bodyHtml}</div>
      </div>
    </div>
  `;
}

export function bindGameFrame(root, rerender) {
  bindHeartPill(root, rerender);
}

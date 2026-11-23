import { hrefFor } from "../core/router.js";
import { MAX_HEARTS, formatCountdown } from "../core/rules.js";
import { t } from "../data/i18n.js";
import { getHeartStatus, renderHeartMeter } from "./HeartPill.js";
import { icons } from "./icons.js";

export function renderOutOfHearts(hasRetry = true) {
  const { hearts, out, msLeft, cooldownProgress } = getHeartStatus();
  const formatted = formatCountdown(msLeft);
  const pct = Math.max(4, Math.round(cooldownProgress * 100));

  return `
    <section role="${out ? "alert" : "status"}" class="status-card">
      <div class="status-icon-box" style="background:var(--heart-soft);color:var(--heart)">
        ${out ? icons.heartCrack("size-8") : `<span style="color:var(--teal-deep)">${icons.checkCircle("size-8")}</span>`}
      </div>

      <div style="margin-top:1rem;display:flex;justify-content:center">
        <span class="status-badge ${out ? "tone-5xx" : "tone-2xx"}">
          ${icons.timer("size-3")}
          ${out ? t("cooldownBadge") : `${MAX_HEARTS} / ${MAX_HEARTS} ${t("hearts")}`}
        </span>
      </div>

      <h2 class="font-display" style="margin-top:0.75rem;font-size:1.75rem;font-weight:800;line-height:1.15;color:var(--ink)">
        ${out ? t("outTitle") : t("heartsReadyTitle")}
      </h2>
      <p style="margin-top:0.5rem;font-size:0.95rem;color:var(--ink-soft)">
        ${out ? t("outBody") : t("heartsReadyBody")}
      </p>

      <div style="margin-top:1.25rem;border-radius:1rem;border:1px solid var(--border);background:var(--panel);padding:1.25rem">
        ${renderHeartMeter(hearts)}
        ${out ? `
          <p class="font-display tabular-nums" data-heart-countdown style="margin-top:0.75rem;font-size:3.25rem;font-weight:800;line-height:1;color:var(--heart-ink)" aria-live="polite">
            ${formatted}
          </p>
          <div class="cooldown-track" style="margin:0.75rem auto 0;max-width:20rem">
            <div class="cooldown-fill" data-heart-bar style="width:${pct}%"></div>
          </div>
          <p style="margin-top:0.5rem;font-size:0.75rem;font-weight:600;color:var(--ink-soft)">${t("heartsRefillToMax")}</p>
        ` : hasRetry ? `
          <button type="button" data-out-retry class="btn btn-teal btn-xl w-full" style="margin-top:1rem" autofocus>
            ${icons.rotateCcw("size-5")} ${t("restartQuiz")}
          </button>
        ` : ""}
      </div>

      ${out ? `
        <div style="margin-top:1.25rem;border-radius:1rem;border:1px solid var(--mint-bar);background:color-mix(in oklab,var(--mint) 75%,transparent);padding:1rem">
          <p style="font-size:0.75rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:var(--forest)">${t("outTip")}</p>
          <a href="${hrefFor("/practice")}" class="btn btn-teal btn-lg w-full" style="margin-top:0.65rem">
            ${icons.sparkles("size-4")} ${t("practiceFreeBtn")}
          </a>
        </div>
      ` : ""}

      <div style="margin-top:1.25rem;display:flex;flex-wrap:wrap;gap:0.65rem">
        <a href="${hrefFor("/map")}" class="btn btn-soft btn-lg flex-1">${icons.map("size-4")} ${t("backToMap")}</a>
        <a href="${hrefFor("/home")}" class="btn ${out ? "btn-outline" : "btn-brand"} btn-lg flex-1">${icons.home("size-4")} ${t("goHome")}</a>
      </div>
    </section>
  `;
}

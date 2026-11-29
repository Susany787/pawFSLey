import { esc } from "../core/html.js";
import { hrefFor } from "../core/router.js";
import { MAX_HEARTS, formatCountdown } from "../core/rules.js";
import { t } from "../data/i18n.js";
import { getHeartStatus, renderHeartMeter } from "./HeartPill.js";
import { icons } from "./icons.js";

function renderRechargingEmblem(out) {
  if (!out) {
    return `
      <div class="ooh-emblem is-ready" aria-hidden="true">
        <svg viewBox="0 0 88 88" fill="none">
          <circle cx="44" cy="44" r="40" fill="#E3FAF0" stroke="#4AC5B0" stroke-width="3.5" />
          <path d="M44 63s-17-10.6-17-22.4c0-6.2 4.8-11 10.7-11 3.7 0 6.3 2 6.3 2s2.6-2 6.3-2C56.2 29.6 61 34.4 61 40.6 61 52.4 44 63 44 63Z" fill="#FF6B8B" stroke="#2D1C63" stroke-width="3" stroke-linejoin="round" />
          <circle cx="62" cy="60" r="13" fill="#2EB67D" stroke="#FFFFFF" stroke-width="3" />
          <path d="M56.5 60.2 60.2 63.8 67.8 56.2" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
    `;
  }
  return `
    <div class="ooh-emblem" aria-hidden="true">
      <svg viewBox="0 0 88 88" fill="none">
        <circle cx="44" cy="44" r="40" fill="#EFE8FF" stroke="#C8B9EE" stroke-width="3.5" />
        <path d="M44 63s-17-10.6-17-22.4c0-6.2 4.8-11 10.7-11 3.7 0 6.3 2 6.3 2s2.6-2 6.3-2C56.2 29.6 61 34.4 61 40.6 61 52.4 44 63 44 63Z" fill="#FF6B8B" stroke="#2D1C63" stroke-width="3" stroke-linejoin="round" />
        <path d="M35 37.5c1.5-2.3 3.7-3.3 5.8-3.2" stroke="#FFB8C8" stroke-width="3" stroke-linecap="round" />
        <circle cx="62" cy="60" r="13" fill="#FFE37A" stroke="#2D1C63" stroke-width="3" />
        <path d="M62 53.5v6.8l4.4 2.6" stroke="#2D1C63" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </div>
  `;
}

export function renderOutOfHearts(hasRetry = true) {
  const { hearts, out, msLeft, cooldownProgress } = getHeartStatus();
  const formatted = formatCountdown(msLeft);
  const pct = Math.max(4, Math.round(cooldownProgress * 100));

  return `
    <div class="ooh-wrap">
      <section role="${out ? "alert" : "status"}" class="ooh-card ${out ? "is-out" : "is-ready"} animate-pop">
        ${renderRechargingEmblem(out)}

        <h2 class="ooh-title">${esc(out ? t("outTitle") : t("heartsReadyTitle"))}</h2>
        <p class="ooh-sub">${esc(out ? t("outBody") : t("heartsReadyBody"))}</p>

        <div class="ooh-meter-box">
          ${out ? `
            <div class="ooh-timer-row">
              <p class="ooh-countdown tabular-nums" data-heart-countdown aria-live="polite">${esc(formatted)}</p>
              <span class="ooh-divider" aria-hidden="true"></span>
              <div class="ooh-hearts-inline">${renderHeartMeter(hearts)}</div>
            </div>
            <div class="ooh-track" aria-hidden="true">
              <div class="ooh-fill" data-heart-bar style="width:${pct}%"></div>
            </div>
            <p class="ooh-hint">${esc(t("heartsRefillToMax"))}</p>
          ` : `
            <div class="ooh-hearts-inline">${renderHeartMeter(hearts)}</div>
          `}
        </div>

        ${out ? `
          <a href="${hrefFor("/practice")}" class="cel-btn cel-btn--mint ooh-primary-btn">
            ${icons.sparkles("size-5")} <span>${esc(t("practiceFreeBtn"))}</span>
          </a>
        ` : hasRetry ? `
          <button type="button" data-out-retry class="cel-btn cel-btn--mint ooh-primary-btn" autofocus>
            ${icons.rotateCcw("size-5")} <span>${esc(t("restartQuiz"))}</span>
          </button>
        ` : ""}

        <div class="ooh-secondary-row">
          <a href="${hrefFor("/map")}" class="qv-btn-secondary ooh-sec-btn">${icons.map("size-4")} <span>${esc(t("backToMap"))}</span></a>
          <a href="${hrefFor("/home")}" class="qv-btn-secondary ooh-sec-btn">${icons.home("size-4")} <span>${esc(t("goHome"))}</span></a>
        </div>
      </section>
    </div>
  `;
}

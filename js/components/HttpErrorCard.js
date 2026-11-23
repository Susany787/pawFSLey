import { esc } from "../core/html.js";
import { getHttpStatusMeta } from "../core/http-status.js";
import { hrefFor } from "../core/router.js";
import { currentLang } from "../data/i18n.js";
import { icons } from "./icons.js";

export function renderHttpErrorCard({
  code,
  detail,
  path,
  hasRetry = false,
  retryAttr = "data-http-retry",
  homeHref = "/home",
  homeLabel,
  extraActionHtml = "",
  fullWidth = false,
}) {
  const tl = currentLang() === "tl";
  const meta = getHttpStatusMeta(code);

  const toneClass = meta.category === "2xx" ? "tone-2xx" : meta.category === "4xx" ? "tone-4xx" : "tone-5xx";
  const iconHtml =
    meta.category === "2xx"
      ? icons.checkCircle("size-8")
      : meta.code === 403
        ? icons.lock("size-8")
        : meta.code === 404
          ? icons.searchX("size-8")
          : meta.category === "5xx"
            ? icons.serverCrash("size-8")
            : icons.alertTriangle("size-8");

  return `
    <section
      role="${meta.category === "2xx" ? "status" : "alert"}"
      class="status-card"
      style="${fullWidth ? "max-width:none" : ""}"
    >
      <div class="status-icon-box">${iconHtml}</div>

      <div style="margin-top:1rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0.5rem">
        <span class="status-badge ${toneClass}">
          HTTP ${meta.code} · ${esc(meta.statusText)}
        </span>
        <span style="border-radius:9999px;border:1px solid var(--border);background:var(--panel);padding:0.15rem 0.65rem;font-size:0.7rem;font-weight:700;text-transform:uppercase;color:var(--ink-soft)">
          ${esc(meta.category)} ${esc(meta.categoryLabel)}
        </span>
      </div>

      <h1 class="font-display" style="margin-top:0.75rem;font-size:1.7rem;font-weight:800;line-height:1.15;color:var(--ink)">
        ${esc(tl ? meta.titleTl : meta.titleEn)}
      </h1>
      <p style="margin-top:0.5rem;font-size:0.95rem;line-height:1.55;color:var(--ink-soft)">
        ${esc(tl ? meta.messageTl : meta.messageEn)}
      </p>

      <div style="margin-top:1.5rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0.75rem">
        ${hasRetry ? `
          <button type="button" ${retryAttr} class="btn btn-brand btn-lg">
            ${icons.rotateCcw("size-4")} ${tl ? "Subukan Ulit" : "Try Again"}
          </button>
        ` : ""}
        ${extraActionHtml || `
          <a href="${hrefFor(homeHref)}" class="btn ${hasRetry ? "btn-soft" : "btn-brand"} btn-lg">
            ${icons.home("size-4")} ${esc(homeLabel || (tl ? "Pumunta sa Home" : "Go Home"))}
          </a>
        `}
      </div>

      <details class="debug-strip">
        <summary>
          <span style="color:var(--brand);display:flex">${icons.terminal("size-3")}</span>
          ${tl ? "Detalye para sa Developer" : "Developer Debug Details"}
        </summary>
        <div style="margin-top:0.65rem;font-family:ui-monospace,SFMono-Regular,monospace;font-size:0.75rem;color:var(--ink-soft);display:flex;flex-direction:column;gap:0.25rem">
          <p><strong style="color:var(--ink)">Status:</strong> ${meta.code} ${esc(meta.statusText)} (${esc(meta.category)} ${esc(meta.categoryLabel)})</p>
          ${path ? `<p style="word-break:break-all"><strong style="color:var(--ink)">Path:</strong> ${esc(path)}</p>` : ""}
          ${detail ? `<p style="word-break:break-word"><strong style="color:var(--ink)">Detail:</strong> ${esc(detail)}</p>` : ""}
          <p><strong style="color:var(--ink)">Guide:</strong> ${esc(meta.developerTip)}</p>
        </div>
      </details>
    </section>
  `;
}

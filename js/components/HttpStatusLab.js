import { esc } from "../core/html.js";
import { HTTP_STATUS_CATALOG, SUPPORTED_STATUS_CODES, probeStatusApi } from "../core/http-status.js";
import { sfx } from "../core/sound.js";
import { currentLang } from "../data/i18n.js";
import { renderHttpErrorCard } from "./HttpErrorCard.js";
import { icons } from "./icons.js";

export function renderHttpStatusLab(state) {
  const tl = currentLang() === "tl";
  const { loadingCode, result, fetchError } = state;

  const groups = [
    {
      cat: "2xx",
      title: "2xx · Success",
      desc: tl ? "Tagumpay ang request (hal. 200 OK, 201 Created)." : "Request succeeded cleanly (e.g., 200 OK, 201 Created).",
      codes: [200, 201],
      bg: "color-mix(in oklab, var(--mint) 55%, transparent)",
      icon: icons.checkCircle("size-4"),
    },
    {
      cat: "4xx",
      title: "4xx · Client Errors",
      desc: tl ? "May mali sa request o pahina (403 Forbidden, 404 Not Found)." : "Client error or missing page (403 Forbidden, 404 Not Found).",
      codes: [403, 404],
      bg: "color-mix(in oklab, var(--butter) 45%, transparent)",
      icon: icons.alertCircle("size-4"),
    },
    {
      cat: "5xx",
      title: "5xx · Server Errors",
      desc: tl ? "Nagka-error sa panig ng server (500 Internal Server Error)." : "Server failed to complete a valid request (500 Internal Server Error).",
      codes: [500],
      bg: "color-mix(in oklab, var(--heart-soft) 60%, transparent)",
      icon: icons.serverCrash("size-4"),
    },
  ];

  return `
    <section class="card-surface help-col-span-2" aria-labelledby="http-lab-title">
      <div style="border-bottom:1px solid var(--border);padding-bottom:1rem">
        <span style="display:inline-flex;align-items:center;gap:0.375rem;border-radius:9999px;border:1px solid var(--border);background:var(--lavender-soft);padding:0.15rem 0.75rem;font-size:0.7rem;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:var(--ink)">
          <span style="color:var(--brand);display:flex">${icons.activity("size-3")}</span>
          ${tl ? "HTTP Status Code Tester" : "Live HTTP Status Code Inspector"}
        </span>
        <h2 id="http-lab-title" class="font-display" style="margin-top:0.5rem;font-size:1.45rem;font-weight:700;color:var(--ink)">
          ${tl ? "Mga HTTP Status Code (2xx · 4xx · 5xx)" : "HTTP Status Codes (2xx · 4xx · 5xx)"}
        </h2>
        <p style="margin-top:0.25rem;font-size:0.875rem;color:var(--ink-soft)">
          ${tl
            ? "Pindutin ang bawat button upang magpadala ng request sa /api/status at makita ang UI ng tugon at error."
            : "Click any status code below to send an HTTP request to /api/status and inspect how the app handles success, client errors, and server errors."}
        </p>
      </div>

      <div class="http-lab-cats">
        ${groups
          .map(
            (g) => `
          <div style="display:flex;flex-direction:column;justify-content:space-between;border-radius:1rem;border:1px solid var(--border);background:${g.bg};padding:1rem">
            <div>
              <h3 class="font-display" style="display:flex;align-items:center;gap:0.375rem;font-size:1rem;font-weight:800;color:var(--ink)">
                <span style="color:var(--brand);display:flex">${g.icon}</span> ${g.title}
              </h3>
              <p style="margin-top:0.25rem;font-size:0.75rem;color:var(--ink-soft)">${g.desc}</p>
            </div>
            <div style="margin-top:0.75rem;display:flex;flex-wrap:wrap;gap:0.5rem">
              ${g.codes
                .map((code) => {
                  const info = HTTP_STATUS_CATALOG[code];
                  const active = result?.payload?.status === code;
                  return `
                    <button
                      type="button"
                      data-test-code="${code}"
                      class="btn btn-sm ${active ? "btn-brand" : "btn-outline"}"
                      ${loadingCode !== null ? "disabled" : ""}
                    >
                      ${icons.play("size-3", true)}
                      ${loadingCode === code ? "..." : `${code} ${info.statusText}`}
                    </button>
                  `;
                })
                .join("")}
            </div>
          </div>
        `,
          )
          .join("")}
      </div>

      ${fetchError ? `
        <div style="margin-top:1rem">
          ${renderHttpErrorCard({ code: 500, detail: fetchError, path: "/api/status", hasRetry: true, retryAttr: 'data-test-code="500"' })}
        </div>
      ` : ""}

      ${result && !fetchError ? `
        <div class="http-lab-preview">
          ${renderHttpErrorCard({
            code: result.payload.status,
            detail: result.payload.message,
            path: `${result.payload.method} ${result.payload.path}`,
            hasRetry: true,
            retryAttr: `data-test-code="${result.payload.status}"`,
            fullWidth: true,
          })}
          <div style="display:flex;flex-direction:column;justify-content:space-between;border-radius:1rem;border:1px solid var(--border);background:var(--panel);padding:1rem;text-align:left">
            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;border-bottom:1px solid var(--border);padding-bottom:0.65rem">
                <span style="display:inline-flex;align-items:center;gap:0.375rem;font-family:ui-monospace,monospace;font-size:0.75rem;font-weight:700;color:var(--ink)">
                  <span style="color:var(--brand);display:flex">${icons.terminal("size-3")}</span> Server Response JSON
                </span>
                <span style="border-radius:9999px;background:var(--surface);padding:0.15rem 0.65rem;font-family:ui-monospace,monospace;font-size:0.7rem;font-weight:700;color:var(--ink-soft)">
                  ${result.payload.status} · ${result.elapsedMs}ms (${esc(result.source)})
                </span>
              </div>
              <pre class="code-pre">${esc(JSON.stringify(result.payload, null, 2))}</pre>
            </div>
            <div style="margin-top:0.75rem;display:flex;flex-wrap:wrap;justify-content:space-between;gap:0.5rem;font-size:0.7rem;font-weight:600;color:var(--ink-soft)">
              <span>Codes tested: ${SUPPORTED_STATUS_CODES.join(", ")}</span>
              <span>Inspect DevTools Network tab under server mode.</span>
            </div>
          </div>
        </div>
      ` : ""}
    </section>
  `;
}

export function bindHttpStatusLab(container, state, rerender) {
  container.querySelectorAll("[data-test-code]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const code = Number(btn.getAttribute("data-test-code"));
      state.loadingCode = code;
      state.fetchError = null;
      rerender();
      try {
        state.result = await probeStatusApi(code);
        if (state.result.ok) sfx.correct();
        else sfx.wrong();
      } catch (err) {
        sfx.wrong();
        state.fetchError = err instanceof Error ? err.message : "Network request failed.";
      } finally {
        state.loadingCode = null;
        rerender();
      }
    });
  });
}

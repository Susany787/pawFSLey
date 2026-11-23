import { esc } from "../../core/html.js";
import { getGame } from "../../core/store.js";
import { fill, neighborName } from "../../data/content.js";
import { currentLang, t, tx } from "../../data/i18n.js";
import { mountSignVideo } from "../SignVideo.js";
import { icons } from "../icons.js";

export function mountLessonViewer(container, { signs, finishHtml = "", onFinish }, signal) {
  let i = 0;
  let videoAc = null;

  const paint = () => {
    videoAc?.abort();
    videoAc = new AbortController();
    const mergedSignal = signal ? AbortSignal.any([signal, videoAc.signal]) : videoAc.signal;

    const sign = signs[i];
    const last = i === signs.length - 1;
    const lang = currentLang();
    const other = lang === "en" ? sign.word.tl : sign.word.en;
    const { profile } = getGame();
    const vars = { name: profile?.nickname ?? "", neighbor: neighborName(profile?.gender ?? "girl") };

    container.innerHTML = `
      <div style="margin:0 auto;display:grid;max-width:72rem;gap:1.5rem;align-items:center" class="lesson-grid">
        <div data-lv-video></div>
        <div>
          <p style="font-size:0.875rem;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--heart-ink)">
            ${esc(t("signOf", { i: i + 1, n: signs.length }))}
          </p>
          <h2 class="font-display animate-pop" style="margin-top:0.25rem;font-size:3rem;font-weight:800;line-height:1.05;color:var(--ink)">
            ${esc(tx(sign.word))}
          </h2>
          <p style="margin-top:0.25rem;font-size:1.25rem;font-weight:600;color:var(--brand)">${esc(other)}</p>
          <p style="margin-top:1rem;border-radius:1rem;background:var(--surface);padding:1rem;font-size:1.125rem;color:var(--ink)">
            <span aria-hidden="true">${esc(sign.emoji)} </span>${esc(fill(tx(sign.example), vars))}
          </p>
          <div style="margin-top:1.25rem;display:flex;flex-wrap:wrap;gap:0.375rem" aria-hidden="true">
            ${signs
              .map(
                (_, k) =>
                  `<button type="button" data-lv-dot="${k}" tabindex="-1" style="height:0.625rem;border:0;border-radius:9999px;cursor:pointer;width:${k === i ? "2rem" : "0.625rem"};background:${k === i ? "var(--brand)" : k < i ? "var(--teal)" : "var(--lavender)"}"></button>`,
              )
              .join("")}
          </div>
          <div style="margin-top:1.25rem;display:flex;gap:0.75rem">
            <button type="button" data-lv-prev class="btn btn-soft btn-xl" ${i === 0 ? "disabled" : ""} aria-label="${esc(t("back"))}">
              ${icons.chevronLeft("size-6")}
            </button>
            ${last && finishHtml ? finishHtml : `
              <button type="button" data-lv-next class="btn btn-brand btn-xl flex-1" ${last ? "disabled" : ""}>
                ${esc(t("next"))} ${icons.chevronRight("size-6")}
              </button>
            `}
          </div>
          <p style="margin-top:1rem;font-size:0.75rem;color:var(--muted-foreground)">
            ⌨ R = ${esc(t("replayBtn"))} · S = ${esc(t("slowMo"))} · ← → = ${esc(t("back"))}/${esc(t("next"))}
          </p>
        </div>
      </div>
      <style>@media(min-width:1024px){.lesson-grid{grid-template-columns:1.4fr 1fr}}</style>
    `;

    mountSignVideo(container.querySelector("[data-lv-video]"), { sign, hotkeys: true }, mergedSignal);

    container.querySelectorAll("[data-lv-dot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        i = Number(btn.getAttribute("data-lv-dot"));
        paint();
      });
    });
    container.querySelector("[data-lv-prev]")?.addEventListener("click", () => {
      if (i > 0) {
        i -= 1;
        paint();
      }
    });
    container.querySelector("[data-lv-next]")?.addEventListener("click", () => {
      if (i < signs.length - 1) {
        i += 1;
        paint();
      }
    });
    container.querySelector("[data-lv-finish]")?.addEventListener("click", () => {
      videoAc?.abort();
      onFinish?.();
    });
  };

  paint();

  if (typeof window !== "undefined") {
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.target instanceof HTMLInputElement) return;
        if (e.key === "ArrowRight" && i < signs.length - 1) {
          i += 1;
          paint();
        }
        if (e.key === "ArrowLeft" && i > 0) {
          i -= 1;
          paint();
        }
      },
      { signal },
    );
  }

  signal?.addEventListener("abort", () => videoAc?.abort());
}

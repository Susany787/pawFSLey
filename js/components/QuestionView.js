import { esc } from "../core/html.js";
import { shuffle } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { t, tx } from "../data/i18n.js";
import { renderSignTile, mountSignVideo } from "./SignVideo.js";
import { renderOptionButton } from "./UiWidgets.js";
import { icons } from "./icons.js";

function renderFeedback(status, practice, answer) {
  if (status === "idle") return "";
  const msg = status === "correct" ? `${t("correct")} 🎉` : practice ? t("wrongPractice") : t("wrong");
  return `
    <p role="status" aria-live="polite" style="text-align:center;font-size:1rem;font-weight:700;color:${status === "correct" ? "var(--success)" : "var(--danger)"}">
      ${esc(msg)}
      ${status === "wrong" && answer ? `<span class="sr-only"> ${esc(answer)}</span>` : ""}
    </p>
  `;
}

function renderActionBtn({ status, canCheck, locked }) {
  if (status === "correct") {
    return `<button type="button" data-qv-next class="btn btn-teal btn-xl" style="min-width:12rem" autofocus>${esc(t("next"))} →</button>`;
  }
  if (status === "wrong") {
    return `<button type="button" data-qv-retry class="btn btn-teal btn-xl" style="min-width:12rem" ${locked ? "disabled" : ""}>${icons.rotateCcw("size-5")} ${esc(t("tryAgain"))}</button>`;
  }
  return `<button type="button" data-qv-check class="btn btn-teal btn-xl" style="min-width:12rem" ${!canCheck ? "disabled" : ""}>${esc(t("check"))}</button>`;
}

export function mountQuestionView(container, { q, practice, onWrong, onCorrect, onNext, isLocked }, signal) {
  let innerAc = null;
  const cleanupInner = () => {
    innerAc?.abort();
    innerAc = new AbortController();
    return signal ? AbortSignal.any([signal, innerAc.signal]) : innerAc.signal;
  };

  if (q.kind === "name-the-sign" || q.kind === "sign-selection") {
    let selected = null;
    let status = "idle";
    const isName = q.kind === "name-the-sign";
    let videoMounted = false;
    let videoContainerEl = null;

    const pick = (i) => {
      const opt = q.options[i];
      if (opt && status === "idle") {
        sfx.tap();
        selected = opt.id;
        paint();
      }
    };
    const check = () => {
      if (!selected || status !== "idle") return;
      if (selected === q.sign.id) {
        status = "correct";
        sfx.correct();
        onCorrect();
      } else {
        status = "wrong";
        sfx.wrong();
        onWrong();
      }
      paint();
    };
    const retry = () => {
      selected = null;
      status = "idle";
      paint();
    };

    const stateOf = (s) => {
      if (s.id !== selected) return "idle";
      if (status === "correct") return "correct";
      if (status === "wrong") return "wrong";
      return "selected";
    };

    const paint = () => {
      const locked = isLocked?.() ?? false;

      // Preserve live SignVideo DOM element on selection updates so the sign animation does not restart!
      if (isName && videoMounted && container.querySelector("[data-qv-opts]")) {
        const optsWrap = container.querySelector("[data-qv-opts]");
        const ctrlWrap = container.querySelector("[data-qv-ctrl]");
        if (optsWrap && ctrlWrap) {
          optsWrap.innerHTML = q.options
            .map((o, i) =>
              renderOptionButton({
                index: i,
                state: stateOf(o),
                label: tx(o.word),
                disabled: status !== "idle",
                attr: `data-qv-opt="${i}"`,
              }),
            )
            .join("");
          ctrlWrap.innerHTML = `${renderActionBtn({ status, canCheck: !!selected, locked })}${renderFeedback(status, practice)}`;
          bindHandlers();
          return;
        }
      }

      const localSig = cleanupInner();
      container.innerHTML = `
        <div style="margin:0 auto;max-width:64rem">
          <h2 class="font-display" style="margin-bottom:1rem;font-size:1.75rem;font-weight:700;color:var(--ink)">
            ${esc(isName ? t("qNameTheSign") : t("qSignSelection", { word: tx(q.sign.word) }))}
          </h2>
          ${isName ? `
            <div data-qv-video></div>
            <div style="margin-top:1.25rem;display:grid;gap:1.25rem;align-items:center" class="mc-bottom-grid">
              <div data-qv-opts style="display:grid;gap:0.75rem" class="mc-opts-grid">
                ${q.options
                  .map((o, i) =>
                    renderOptionButton({
                      index: i,
                      state: stateOf(o),
                      label: tx(o.word),
                      disabled: status !== "idle",
                      attr: `data-qv-opt="${i}"`,
                    }),
                  )
                  .join("")}
              </div>
              <div data-qv-ctrl style="display:flex;flex-direction:column;gap:0.5rem;align-items:stretch">
                ${renderActionBtn({ status, canCheck: !!selected, locked })}
                ${renderFeedback(status, practice)}
              </div>
            </div>
            <style>
              @media(min-width:640px){.mc-opts-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
              @media(min-width:768px){.mc-bottom-grid{grid-template-columns:1fr auto}}
            </style>
          ` : `
            <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0.75rem" class="ss-grid">
              ${q.options
                .map((o, i) => {
                  const st = stateOf(o);
                  const border =
                    st === "selected"
                      ? "var(--brand)"
                      : st === "correct"
                        ? "var(--success)"
                        : st === "wrong"
                          ? "var(--danger)"
                          : "var(--lavender)";
                  return `
                    <button
                      type="button"
                      data-qv-opt="${i}"
                      ${status !== "idle" ? "disabled" : ""}
                      aria-pressed="${st === "selected"}"
                      aria-label="Option ${i + 1}"
                      class="${st === "correct" ? "animate-pop" : st === "wrong" ? "animate-shake" : ""}"
                      style="border-radius:1rem;border:4px solid ${border};background:var(--surface);padding:0.5rem;box-shadow:var(--shadow-chunky-sm);cursor:pointer;transition:transform 0.14s ease"
                    >
                      ${renderSignTile(o)}
                      <span class="font-display" style="margin-top:0.5rem;display:flex;align-items:center;justify-content:center;gap:0.5rem;font-size:1.125rem;font-weight:700;color:var(--ink)">
                        <span style="display:flex;width:1.75rem;height:1.75rem;align-items:center;justify-content:center;border-radius:0.375rem;background:var(--ink);font-size:0.875rem;color:var(--surface)">
                          ${st === "correct" ? icons.check("size-4") : i + 1}
                        </span>
                        <span style="font-size:0.75rem;font-weight:500;color:var(--muted-foreground)">${esc(t("videoSoon"))}</span>
                      </span>
                    </button>
                  `;
                })
                .join("")}
            </div>
            <div style="margin-top:1.25rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:0.75rem">
              ${renderFeedback(status, practice)}
              ${renderActionBtn({ status, canCheck: !!selected, locked })}
            </div>
            <style>@media(min-width:768px){.ss-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}</style>
          `}
        </div>
      `;

      if (isName) {
        videoContainerEl = container.querySelector("[data-qv-video]");
        if (videoContainerEl) {
          mountSignVideo(videoContainerEl, { sign: q.sign, hotkeys: true }, localSig);
          videoMounted = true;
        }
      }
      bindHandlers();
    };

    const bindHandlers = () => {
      container.querySelectorAll("[data-qv-opt]").forEach((btn) => {
        btn.addEventListener("click", () => pick(Number(btn.getAttribute("data-qv-opt"))));
      });
      container.querySelector("[data-qv-check]")?.addEventListener("click", check);
      container.querySelector("[data-qv-retry]")?.addEventListener("click", retry);
      container.querySelector("[data-qv-next]")?.addEventListener("click", onNext);
    };

    paint();
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) {
          if (e.key === "Enter") return;
        }
        const n = Number(e.key);
        if (n >= 1 && n <= 4) pick(n - 1);
        if (e.key === "Enter") {
          if (status === "idle") check();
          else if (status === "correct") onNext();
          else if (!(isLocked?.() ?? false)) retry();
        }
      },
      { signal },
    );
    signal?.addEventListener("abort", () => innerAc?.abort());
    return;
  }

  if (q.kind === "match-pairs") {
    const signs = shuffle(q.pairs);
    const words = shuffle(q.pairs);
    let pickedSign = null;
    let matched = [];
    let miss = null;

    const tryWord = (id) => {
      const locked = isLocked?.() ?? false;
      if (!pickedSign || matched.includes(id) || locked) return;
      if (id === pickedSign) {
        sfx.correct();
        matched = [...matched, id];
        pickedSign = null;
        if (matched.length === q.pairs.length) onCorrect();
        paint();
      } else {
        sfx.wrong();
        miss = id;
        pickedSign = null;
        onWrong();
        paint();
        window.setTimeout(() => {
          miss = null;
          if (!signal?.aborted) paint();
        }, 450);
      }
    };

    const paint = () => {
      const locked = isLocked?.() ?? false;
      const done = matched.length === q.pairs.length;

      container.innerHTML = `
        <div style="margin:0 auto;max-width:64rem">
          <h2 class="font-display" style="margin-bottom:0.25rem;font-size:1.75rem;font-weight:700;color:var(--ink)">${esc(t("qMatchPairs"))}</h2>
          <p style="margin-bottom:1rem;font-size:0.875rem;color:var(--ink-soft)">${esc(t("matchHow"))}</p>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.5rem">
            <div style="display:flex;flex-direction:column;gap:0.75rem">
              ${signs
                .map((s, i) => {
                  const isMatched = matched.includes(s.id);
                  const border = isMatched ? "var(--success)" : pickedSign === s.id ? "var(--brand)" : "var(--lavender)";
                  return `
                    <button type="button" data-mp-sign="${esc(s.id)}" ${isMatched || locked ? "disabled" : ""} aria-pressed="${pickedSign === s.id}" aria-label="Sign ${i + 1}${isMatched ? `: ${esc(tx(s.word))}` : ""}" style="display:flex;align-items:center;gap:0.75rem;border-radius:1rem;border:4px solid ${border};background:var(--surface);padding:0.5rem;box-shadow:var(--shadow-chunky-sm);opacity:${isMatched ? 0.7 : 1};cursor:pointer">
                      <span style="display:flex;width:2rem;height:2rem;flex-shrink:0;align-items:center;justify-content:center;border-radius:0.375rem;background:var(--ink);font-weight:700;color:var(--surface)">
                        ${isMatched ? icons.check("size-4") : i + 1}
                      </span>
                      ${renderSignTile(s, "aspect-ratio:5/3;max-height:6rem")}
                    </button>
                  `;
                })
                .join("")}
            </div>
            <div style="display:flex;flex-direction:column;gap:0.75rem">
              ${words
                .map((w) => {
                  const isMatched = matched.includes(w.id);
                  const isMiss = !isMatched && miss === w.id;
                  const border = isMatched ? "var(--success)" : isMiss ? "var(--danger)" : "var(--lavender)";
                  return `
                    <button type="button" data-mp-word="${esc(w.id)}" ${isMatched || !pickedSign || locked ? "disabled" : ""} class="font-display ${isMiss ? "animate-shake" : ""}" style="display:flex;min-height:6.25rem;align-items:center;justify-content:center;border-radius:1rem;border:4px solid ${border};background:${isMatched ? "var(--success)" : "var(--surface)"};padding:0 0.75rem;text-align:center;font-size:1.35rem;font-weight:700;color:${isMatched ? "var(--success-foreground)" : "var(--ink)"};box-shadow:var(--shadow-chunky-sm);cursor:pointer">
                      ${isMatched ? `<span style="margin-right:0.5rem;display:flex">${icons.check("size-5")}</span>` : ""}
                      ${esc(tx(w.word))}
                    </button>
                  `;
                })
                .join("")}
            </div>
          </div>
          <div style="margin-top:1.25rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:0.75rem">
            ${miss ? renderFeedback("wrong", practice) : ""}
            ${done ? renderFeedback("correct", practice) : ""}
            ${done ? `<button type="button" data-mp-next class="btn btn-teal btn-xl" style="min-width:12rem" autofocus>${esc(t("next"))} →</button>` : ""}
          </div>
        </div>
      `;

      container.querySelectorAll("[data-mp-sign]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sfx.tap();
          pickedSign = btn.getAttribute("data-mp-sign");
          paint();
        });
      });
      container.querySelectorAll("[data-mp-word]").forEach((btn) => {
        btn.addEventListener("click", () => tryWord(btn.getAttribute("data-mp-word")));
      });
      container.querySelector("[data-mp-next]")?.addEventListener("click", onNext);
    };

    paint();
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) {
          if (e.key === "Enter") return;
        }
        const n = Number(e.key);
        if (n >= 1 && n <= 4) {
          const s = signs[n - 1];
          if (s && !matched.includes(s.id)) {
            sfx.tap();
            pickedSign = s.id;
            paint();
          }
        }
        if (e.key === "Enter" && matched.length === q.pairs.length) onNext();
      },
      { signal },
    );
    return;
  }

  // BuildConversation
  let bank = shuffle(q.sequence);
  if (bank.length > 1 && bank.every((s, idx) => s.id === q.sequence[idx]?.id)) {
    bank = [...bank.slice(1), bank[0]];
  }
  let order = [];
  let status = "idle";

  const add = (id) => {
    if (status !== "idle" || order.includes(id)) return;
    sfx.tap();
    order = [...order, id];
    paint();
  };
  const check = () => {
    if (order.length !== q.sequence.length || status !== "idle") return;
    if (order.every((id, i) => id === q.sequence[i]?.id)) {
      status = "correct";
      sfx.correct();
      onCorrect();
    } else {
      status = "wrong";
      sfx.wrong();
      onWrong();
    }
    paint();
  };
  const retry = () => {
    order = [];
    status = "idle";
    paint();
  };

  const paint = () => {
    const locked = isLocked?.() ?? false;
    container.innerHTML = `
      <div style="margin:0 auto;max-width:64rem">
        <h2 class="font-display" style="font-size:1.75rem;font-weight:700;color:var(--ink)">${esc(t("qBuildConversation"))}</h2>
        <p class="font-display" style="margin-top:0.5rem;display:inline-block;border-radius:1rem;background:var(--butter);padding:0.5rem 1rem;font-size:1.35rem;font-weight:700;color:var(--ink)">
          “${esc(tx(q.meaning))}”
        </p>

        <div style="margin-top:1.25rem;display:flex;min-height:9rem;flex-wrap:wrap;align-items:center;gap:0.75rem;border-radius:1rem;border:2px dashed var(--lavender);background:var(--lavender-soft);padding:0.75rem" aria-label="Your answer">
          ${q.sequence
            .map((_, i) => {
              const s = order[i] ? q.sequence.find((x) => x.id === order[i]) : undefined;
              const border = s ? (status === "correct" ? "var(--success)" : status === "wrong" ? "var(--danger)" : "var(--brand)") : "var(--cloud)";
              return `
                <div class="${s && status === "wrong" ? "animate-shake" : ""}" style="display:flex;width:8rem;flex-direction:column;align-items:center;border-radius:0.75rem;border:2px ${s ? "solid" : "dashed"} ${border};background:var(--surface);padding:0.375rem">
                  ${s ? `
                    ${renderSignTile(s)}
                    <span style="margin-top:0.25rem;font-size:0.875rem;font-weight:600;color:var(--ink)">${esc(tx(s.word))}</span>
                  ` : `<span class="font-display" style="display:flex;aspect-ratio:4/3;width:100%;align-items:center;justify-content:center;font-size:1.875rem;color:var(--cloud)">${i + 1}</span>`}
                </div>
              `;
            })
            .join("")}
        </div>

        <p style="margin-top:1rem;font-size:0.875rem;font-weight:500;color:var(--ink-soft)">${esc(t("tapSignsInOrder"))}</p>
        <div style="margin-top:0.5rem;display:flex;flex-wrap:wrap;gap:0.75rem">
          ${bank
            .map((s, i) => {
              const used = order.includes(s.id);
              return `
                <button type="button" data-bc-id="${esc(s.id)}" ${used || status !== "idle" ? "disabled" : ""} style="display:flex;width:8rem;flex-direction:column;align-items:center;border-radius:0.75rem;border:2px solid var(--lavender);background:var(--surface);padding:0.375rem;box-shadow:var(--shadow-chunky-sm);opacity:${used ? 0.3 : 1};cursor:pointer">
                  ${renderSignTile(s)}
                  <span style="margin-top:0.25rem;display:flex;align-items:center;gap:0.375rem;font-size:0.875rem;font-weight:600;color:var(--ink)">
                    <span style="display:flex;width:1.25rem;height:1.25rem;align-items:center;justify-content:center;border-radius:0.25rem;background:var(--ink);font-size:0.75rem;color:var(--surface)">${i + 1}</span>
                    ${esc(tx(s.word))}
                  </span>
                </button>
              `;
            })
            .join("")}
        </div>

        <div style="margin-top:1.25rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:0.75rem">
          ${renderFeedback(status, practice)}
          ${status === "idle" && order.length > 0 ? `<button type="button" data-bc-clear class="btn btn-soft btn-lg">${esc(t("clear"))}</button>` : ""}
          ${renderActionBtn({ status, canCheck: order.length === q.sequence.length, locked })}
        </div>
      </div>
    `;

    container.querySelectorAll("[data-bc-id]").forEach((btn) => {
      btn.addEventListener("click", () => add(btn.getAttribute("data-bc-id")));
    });
    container.querySelector("[data-bc-clear]")?.addEventListener("click", () => {
      order = [];
      paint();
    });
    container.querySelector("[data-qv-check]")?.addEventListener("click", check);
    container.querySelector("[data-qv-retry]")?.addEventListener("click", retry);
    container.querySelector("[data-qv-next]")?.addEventListener("click", onNext);
  };

  paint();
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) {
        if (e.key === "Enter") return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= 4 && bank[n - 1]) add(bank[n - 1].id);
      if (e.key === "Enter") {
        if (status === "idle") check();
        else if (status === "correct") onNext();
        else if (!(isLocked?.() ?? false)) retry();
      }
    },
    { signal },
  );
}

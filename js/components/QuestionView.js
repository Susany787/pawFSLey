import { esc } from "../core/html.js";
import { shuffle } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { currentLang, t, tx } from "../data/i18n.js";
import { mountSignVideo, observeSignTileVideos, renderSignTile, replaceQuestionMarkup } from "./SignVideo.js";
import { icons } from "./icons.js";

function renderDockBar({ status, practice, leftIdleHtml, canCheck, locked, isMatch = false }) {
  const toneCls = status === "correct" ? "is-correct" : status === "wrong" ? "is-wrong" : "is-idle";

  let leftHtml = leftIdleHtml;
  if (status === "correct") {
    leftHtml = `
      <div class="qv-dock-feedback is-correct" role="status" aria-live="polite">
        <span class="qv-dock-badge is-correct" aria-hidden="true">${icons.check("size-5")}</span>
        <div class="qv-dock-copy">
          <strong class="qv-dock-heading">${esc(t("correct"))}</strong>
          <span class="qv-dock-sub">${esc(isMatch ? t("dockMatchDoneSub") : t("dockCorrectSub"))}</span>
        </div>
      </div>
    `;
  } else if (status === "wrong") {
    leftHtml = `
      <div class="qv-dock-feedback is-wrong" role="status" aria-live="polite">
        <span class="qv-dock-badge is-wrong" aria-hidden="true">${icons.x("size-5")}</span>
        <div class="qv-dock-copy">
          <strong class="qv-dock-heading">${esc(t("notQuite"))}</strong>
          <span class="qv-dock-sub">${esc(practice ? t("dockWrongPracticeSub") : t("dockWrongSub"))}</span>
        </div>
      </div>
    `;
  }

  let rightHtml = "";
  if (isMatch && status !== "wrong") {
    rightHtml = `
      <button type="button" data-mp-next class="cel-btn cel-btn--teal qv-dock-cta" ${status === "correct" ? "" : "disabled"}>
        <span>${esc(status === "correct" ? t("continueBtn") : t("next"))}</span>
        ${icons.arrowRight("size-5")}
      </button>
    `;
  } else if (status === "correct") {
    rightHtml = `
      <button type="button" data-qv-next class="cel-btn cel-btn--teal qv-dock-cta">
        <span>${esc(t("continueBtn"))}</span>
        ${icons.arrowRight("size-5")}
      </button>
    `;
  } else if (status === "wrong") {
    rightHtml = `
      <button type="button" data-qv-retry class="cel-btn cel-btn--coral qv-dock-cta" ${locked ? "disabled" : ""}>
        ${icons.rotateCcw("size-5")}
        <span>${esc(t("tryAgain"))}</span>
      </button>
    `;
  } else {
    rightHtml = `
      <button type="button" data-qv-check class="cel-btn cel-btn--teal qv-dock-cta" ${!canCheck || locked ? "disabled" : ""}>
        <span>${esc(t("check"))}</span>
      </button>
    `;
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

function renderMcOptionCard({ index, state, label, disabled }) {
  const i = index % 4;
  const stateCls =
    state === "selected"
      ? "is-selected"
      : state === "correct"
        ? "is-correct animate-pop"
        : state === "wrong"
          ? "is-wrong animate-shake"
          : "";
  const rightMark =
    state === "selected" || state === "correct"
      ? `<span class="qv-selected-mark ${state === "correct" ? "is-correct" : ""}" aria-hidden="true">${icons.check("size-4")}</span>`
      : state === "wrong"
        ? `<span class="qv-selected-mark is-wrong" aria-hidden="true">${icons.x("size-4")}</span>`
        : "";
  return `
    <button type="button" data-qv-opt="${index}" ${disabled ? "disabled" : ""} aria-pressed="${state === "selected"}" class="qv-choice-card qv-tone--${i} ${stateCls}">
      <span class="qv-num-badge qv-num-badge--${i}" aria-hidden="true">${index + 1}</span>
      <span class="qv-choice-label">${esc(label)}</span>
      ${rightMark}
    </button>
  `;
}

export function mountQuestionView(container, { q, practice, onWrong, onCorrect, onNext, onMatchPair, onAnswer, isLocked }, signal) {
  let refreshAfterAnswer=()=>{};
  const notifyAnswer=(callback,answer)=>{
    const result=callback?.(answer);
    if (result && typeof result.then==="function") result.then(()=>refreshAfterAnswer(),()=>refreshAfterAnswer());
  };
  function showChecking() {
    for (const button of container.querySelectorAll("[data-qv-check],[data-qv-opt],[data-mp-sign],[data-mp-word],[data-bc-slot],[data-bc-id],[data-bc-clear]")) button.disabled=true;
    const hint=container.querySelector(".qv-dock-left");
    if (hint) {
      hint.setAttribute("role","status");
      hint.textContent=t("cloudCheckingAnswer");
    }
  }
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
      const answer={type:"choice",value:selected};
      const applyResult=correct=>{
        status=correct ? "correct" : "wrong";
        sfx[correct ? "correct" : "wrong"]();
        paint();
      };
      if (onAnswer) {
        status="pending"; showChecking();
        Promise.resolve(onAnswer(answer)).then(result=>{
          if (signal?.aborted) return;
          if (result && typeof result.correct==="boolean") applyResult(result.correct);
          else { status="idle"; selected=null; paint(); }
        },()=>{ status="idle"; selected=null; paint(); });
        return;
      } else if (selected === q.sign.id) {
        status = "correct";
        sfx.correct();
        notifyAnswer(onCorrect,answer);
      } else {
        status = "wrong";
        sfx.wrong();
        notifyAnswer(onWrong,answer);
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

    const keysHintHtml = `<span class="qv-dock-hint">${esc(t("dockKeysHint"))}</span>`;

    const paint = () => {
      const locked = isLocked?.() ?? false;

      if (isName && videoMounted && container.querySelector("[data-qv-opts]")) {
        const optsWrap = container.querySelector("[data-qv-opts]");
        const ctrlWrap = container.querySelector("[data-qv-ctrl]");
        if (optsWrap && ctrlWrap) {
          optsWrap.innerHTML = q.options
            .map((o, i) =>
              renderMcOptionCard({
                index: i,
                state: stateOf(o),
                label: tx(o.word),
                disabled: status !== "idle",
              }),
            )
            .join("");
          ctrlWrap.innerHTML = renderDockBar({
            status,
            practice,
            leftIdleHtml: keysHintHtml,
            canCheck: !!selected,
            locked,
          });
          bindHandlers();
          return;
        }
      }

      const localSig = cleanupInner();
      const targetWord = tx(q.sign.word);
      const tl = currentLang() === "tl";

      replaceQuestionMarkup(container, isName
        ? `
          <div class="qv-shell qv-shell--docked qv-shell--name">
            <div class="qv-stage-main">
              <header class="qv-head">
                <h2 class="qv-title">${esc(t("qNameTheSign"))}</h2>
              </header>

              <div class="qv-name-layout">
                <div class="qv-video-wrap" data-qv-video></div>

                <div class="qv-choice-grid" data-qv-opts>
                  ${q.options
                    .map((o, i) =>
                      renderMcOptionCard({
                        index: i,
                        state: stateOf(o),
                        label: tx(o.word),
                        disabled: status !== "idle",
                      }),
                    )
                    .join("")}
                </div>
              </div>
            </div>

            <div class="qv-dock-host" data-qv-ctrl>
              ${renderDockBar({
                status,
                practice,
                leftIdleHtml: keysHintHtml,
                canCheck: !!selected,
                locked,
              })}
            </div>
          </div>
        `
        : `
          <div class="qv-shell qv-shell--docked qv-shell--select">
            <div class="qv-stage-main">
              <header class="qv-head">
                <h2 class="qv-title">
                  <span>${esc(tl ? "Aling senyas ang" : "Which sign means")}</span>
                  <span class="qv-word-pill">“${esc(targetWord)}”</span><span>?</span>
                </h2>
              </header>

              <div class="qv-sign-grid">
                ${q.options
                  .map((o, i) => {
                    const st = stateOf(o);
                    const stateCls =
                      st === "selected"
                        ? "is-selected"
                        : st === "correct"
                          ? "is-correct animate-pop"
                          : st === "wrong"
                            ? "is-wrong animate-shake"
                            : "";
                    const markHtml =
                      st === "selected" || st === "correct"
                        ? `<span class="qv-sign-check" aria-hidden="true">${icons.check("size-4")}</span>`
                        : st === "wrong"
                          ? `<span class="qv-sign-check is-wrong" aria-hidden="true">${icons.x("size-4")}</span>`
                          : "";
                    return `
                      <button
                        type="button"
                        data-qv-opt="${i}"
                        ${status !== "idle" ? "disabled" : ""}
                        aria-pressed="${st === "selected"}"
                        aria-label="Option ${i + 1}"
                        class="qv-sign-card qv-tone--${i % 4} ${stateCls}"
                      >
                        <span class="qv-sign-num qv-num-badge qv-num-badge--${i % 4}" aria-hidden="true">${i + 1}</span>
                        ${markHtml}
                        ${renderSignTile(o)}
                      </button>
                    `;
                  })
                  .join("")}
              </div>
            </div>

            <div class="qv-dock-host" data-qv-ctrl>
              ${renderDockBar({
                status,
                practice,
                leftIdleHtml: keysHintHtml,
                canCheck: !!selected,
                locked,
              })}
            </div>
          </div>
        `);

      if (isName) {
        const videoContainerEl = container.querySelector("[data-qv-video]");
        if (videoContainerEl) {
          mountSignVideo(videoContainerEl, { sign: q.sign, hotkeys: true }, localSig);
          videoMounted = true;
        }
      }
      observeSignTileVideos(container,localSig);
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

    refreshAfterAnswer=paint;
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
          else if (status === "wrong" && !(isLocked?.() ?? false)) retry();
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
    let matched = Array.isArray(q.matchedIds) ? [...q.matchedIds] : [];
    let miss = null;

    const tryWord = (id) => {
      const locked = isLocked?.() ?? false;
      if (!pickedSign || matched.includes(id) || locked || miss !== null) return;

      const signId=pickedSign;
      if (onAnswer) {
        Promise.resolve(onAnswer({type:"match",signId,wordId:id})).then(result=>{
          if (signal?.aborted) return;
          if (result && typeof result.correct==="boolean") {
            pickedSign=null;
            sfx[result.correct ? "correct" : "wrong"]();
            if (result.correct) matched=[...matched,signId];
            else miss=id;
          } else pickedSign=signId;
          paint();
        },()=>{ pickedSign=signId; paint(); });
        showChecking();
        return;
      }
      if (id === signId) {
        sfx.correct();
        matched = [...matched, signId];
        pickedSign = null;
        if (onMatchPair) notifyAnswer(onMatchPair,{type:"match",signId,wordId:id});
        else if (matched.length === q.pairs.length) notifyAnswer(onCorrect,{type:"matches",value:[...matched]});
        paint();
      } else {
        const signId = pickedSign;
        sfx.wrong();
        miss = id;
        pickedSign = null;
        notifyAnswer(onWrong,{type:"match",signId,wordId:id});
        paint();
      }
    };

    const retry = () => {
      if ((isLocked?.() ?? false) || miss === null) return;

      miss = null;
      pickedSign = null;
      paint();
    };

    const paint = () => {
      const localSig=cleanupInner();
      const locked = isLocked?.() ?? false;
      const done = matched.length === q.pairs.length;
      const tl = currentLang() === "tl";
      const dockStatus = done ? "correct" : miss ? "wrong" : "idle";

      replaceQuestionMarkup(container, `
        <div class="qv-shell qv-shell--docked qv-shell--match">
          <div class="qv-stage-main">
            <header class="qv-head">
              <div class="qv-head-row">
                <h2 class="qv-title">${esc(t("qMatchPairs"))}</h2>
              </div>
            </header>

            <div class="qv-match-grid">
              <div class="qv-match-col">
                <span class="qv-col-label">${esc(tl ? "1. Pumili ng Senyas" : "1. Pick a Sign")}</span>
                <div class="qv-match-stack">
                  ${signs
                    .map((s, i) => {
                      const isMatched = matched.includes(s.id);
                      const isPicked = pickedSign === s.id;
                      const cls = isMatched ? "is-matched" : isPicked ? "is-selected" : "";
                      return `
                        <button
                          type="button"
                          data-mp-sign="${esc(s.id)}"
                          ${isMatched || locked || miss !== null ? "disabled" : ""}
                          aria-pressed="${isPicked}"
                          aria-label="Sign ${i + 1}${isMatched ? `: ${esc(tx(s.word))}` : ""}"
                          class="qv-match-sign ${cls}"
                        >
                          <span class="qv-num-badge qv-num-badge--match-${i % 4}" aria-hidden="true">${i + 1}</span>
                          <div class="qv-match-thumb">${renderSignTile(s)}</div>
                          ${isMatched || isPicked ? `<span class="qv-match-check" aria-hidden="true">${icons.check("size-4")}</span>` : ""}
                        </button>
                      `;
                    })
                    .join("")}
                </div>
              </div>

              <div class="qv-match-col">
                <span class="qv-col-label">${esc(tl ? "2. Piliin ang Salita" : "2. Pick its Word")}</span>
                <div class="qv-match-stack">
                  ${words
                    .map((w) => {
                      const isMatched = matched.includes(w.id);
                      const isMiss = !isMatched && miss === w.id;
                      const isReady = !!pickedSign && !isMatched && !locked;
                      const cls = isMatched
                        ? "is-matched animate-pop"
                        : isMiss
                          ? "is-wrong animate-shake"
                          : isReady
                            ? "is-ready"
                            : "";
                      return `
                        <button
                          type="button"
                          data-mp-word="${esc(w.id)}"
                          ${isMatched || !pickedSign || locked || miss !== null ? "disabled" : ""}
                          class="qv-match-word ${cls}"
                        >
                          <span class="qv-match-word-text">${esc(tx(w.word))}</span>
                          ${isMatched ? `<span class="qv-match-check" aria-hidden="true">${icons.check("size-4")}</span>` : ""}
                        </button>
                      `;
                    })
                    .join("")}
                </div>
              </div>
            </div>
          </div>

          <div class="qv-dock-host">
            ${renderDockBar({
              status: dockStatus,
              practice,
              leftIdleHtml: `<span class="qv-dock-hint">${esc(t("matchHow"))}</span>`,
              canCheck: done,
              locked,
              isMatch: true,
            })}
          </div>
        </div>
      `);
      observeSignTileVideos(container,localSig);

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
      container.querySelector("[data-qv-retry]")?.addEventListener("click", retry);
    };

    refreshAfterAnswer=paint;
    paint();
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) {
          if (e.key === "Enter") return;
        }
        const n = Number(e.key);
        if (
          n >= 1 &&
          n <= 4 &&
          miss === null &&
          !(isLocked?.() ?? false)
        ) {
          const s = signs[n - 1];
          if (s && !matched.includes(s.id)) {
            sfx.tap();
            pickedSign = s.id;
            paint();
          }
        }

        if (e.key === "Enter") {
          if (miss !== null) retry();
          else if (matched.length === q.pairs.length) onNext();
        }
      },
      { signal },
    );
    return;
  }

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
  const removeAt = (idx) => {
    if (status !== "idle" || idx < 0 || idx >= order.length) return;
    sfx.tap();
    order = order.filter((_, i) => i !== idx);
    paint();
  };
  const check = () => {
    if (order.length !== q.sequence.length || status !== "idle") return;
    const answer={type:"sequence",value:[...order]};
    const applyResult=correct=>{
      status=correct ? "correct" : "wrong";
      sfx[correct ? "correct" : "wrong"]();
      paint();
    };
    if (onAnswer) {
      status="pending"; showChecking();
      Promise.resolve(onAnswer(answer)).then(result=>{
        if (signal?.aborted) return;
        if (result && typeof result.correct==="boolean") applyResult(result.correct);
        else { status="idle"; order=[]; paint(); }
      },()=>{ status="idle"; order=[]; paint(); });
      return;
    } else if (order.every((id, i) => id === q.sequence[i]?.id)) {
      status = "correct";
      sfx.correct();
      notifyAnswer(onCorrect,answer);
    } else {
      status = "wrong";
      sfx.wrong();
      notifyAnswer(onWrong,answer);
    }
    paint();
  };
  const retry = () => {
    order = [];
    status = "idle";
    paint();
  };

  const paint = () => {
    const localSig=cleanupInner();
    const locked = isLocked?.() ?? false;
    const tl = currentLang() === "tl";

    const clearBtnHtml = `
      <button type="button" data-bc-clear class="qv-btn-secondary qv-dock-clear" ${order.length === 0 ? "disabled" : ""}>
        ${icons.rotateCcw("size-4")} <span>${esc(t("clear"))}</span>
      </button>
    `;

    replaceQuestionMarkup(container, `
      <div class="qv-shell qv-shell--docked qv-shell--build">
        <div class="qv-stage-main">
          <header class="qv-head qv-head--build">
            <span class="qv-eyebrow">${esc(t("qBuildConversation"))}</span>
            <h2 class="qv-phrase-pill">“${esc(tx(q.meaning))}”</h2>
          </header>

          <div class="qv-slots-tray" aria-label="Your answer">
            ${q.sequence
              .map((_, i) => {
                const s = order[i] ? q.sequence.find((x) => x.id === order[i]) : undefined;
                const toneCls = s
                  ? status === "correct"
                    ? "is-correct animate-pop"
                    : status === "wrong"
                      ? "is-wrong animate-shake"
                      : "is-filled"
                  : "is-empty";
                if (s) {
                  return `
                    <button
                      type="button"
                      data-bc-slot="${i}"
                      ${status !== "idle" ? "disabled" : ""}
                      class="qv-slot-card ${toneCls}"
                      title="${esc(tl ? "I-tap para ibalik" : "Tap to return")}"
                      aria-label="${esc(status === "correct" ? tx(s.word) : `${tl ? "Puwesto" : "Slot"} ${i + 1} (${tl ? "I-tap para ibalik" : "Tap to remove"})`)}"
                    >
                      ${status === "idle" ? `<span class="qv-slot-remove" aria-hidden="true">${icons.x("size-3")}</span>` : ""}
                      ${renderSignTile(s)}
                      ${status === "correct" ? `<span class="qv-slot-word">${esc(tx(s.word))}</span>` : ""}
                    </button>
                  `;
                }
                return `
                  <div class="qv-slot-card ${toneCls}" aria-hidden="true">
                    <span class="qv-slot-num">${i + 1}</span>
                  </div>
                `;
              })
              .join("")}
          </div>

          <div class="qv-bank-section">
            <div class="qv-bank-row">
              ${bank
                .map((s, i) => {
                  const used = order.includes(s.id);
                  return `
                    <button
                      type="button"
                      data-bc-id="${esc(s.id)}"
                      ${used || status !== "idle" ? "disabled" : ""}
                      class="qv-bank-card qv-bank-tone--${i % 4} ${used ? "is-used" : ""}"
                      aria-label="${esc(`${tl ? "Senyas" : "Sign"} ${i + 1}`)}"
                    >
                      <span class="qv-bank-corner qv-num-badge qv-num-badge--bank-${i % 4}" aria-hidden="true">${i + 1}</span>
                      ${renderSignTile(s)}
                    </button>
                  `;
                })
                .join("")}
            </div>
          </div>
        </div>

        <div class="qv-dock-host">
          ${renderDockBar({
            status,
            practice,
            leftIdleHtml: clearBtnHtml,
            canCheck: order.length === q.sequence.length,
            locked,
          })}
        </div>
      </div>
    `);
    observeSignTileVideos(container,localSig);

    container.querySelectorAll("[data-bc-id]").forEach((btn) => {
      btn.addEventListener("click", () => add(btn.getAttribute("data-bc-id")));
    });
    container.querySelectorAll("[data-bc-slot]").forEach((btn) => {
      btn.addEventListener("click", () => removeAt(Number(btn.getAttribute("data-bc-slot"))));
    });
    container.querySelector("[data-bc-clear]")?.addEventListener("click", () => {
      sfx.tap();
      order = [];
      paint();
    });
    container.querySelector("[data-qv-check]")?.addEventListener("click", check);
    container.querySelector("[data-qv-retry]")?.addEventListener("click", retry);
    container.querySelector("[data-qv-next]")?.addEventListener("click", onNext);
  };

  refreshAfterAnswer=paint;
  paint();
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) {
        if (e.key === "Enter") return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= 4 && bank[n - 1]) add(bank[n - 1].id);
      if (e.key === "Backspace" && status === "idle" && order.length > 0) {
        e.preventDefault();
        removeAt(order.length - 1);
      }
      if (e.key === "Enter") {
        if (status === "idle") check();
        else if (status === "correct") onNext();
        else if (status === "wrong" && !(isLocked?.() ?? false)) retry();
      }
    },
    { signal },
  );
}

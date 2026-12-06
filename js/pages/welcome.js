import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import {
  SECRET_STICKERS,
  STICKER_REQUIRED_COUNT,
  checkUsernameAvailability,
  validateUsernameFormat,
  createPawPassAccount,
  downloadPawPassPng,
  formatPawPassRecoveryCode,
  getStickerById,
  loginPawPass,
  resetPawPassPin,
  verifyRecovery,
} from "../core/pawpass.js";
import { navigate } from "../core/router.js";
import { sfx } from "../core/sound.js";
import { authenticate, api, cloudMode, checkCloudUsername, enrollCloudAccount, startRecovery, startReauthentication, verifyRecoveryProof, verifyReauthentication, resetRecoveredAccount } from "../core/cloud-client.js";
import { actions, getGame, hydrateCloudAccount, switchAccount } from "../core/store.js";
import { img } from "../data/assets.js";
import { cloudMessage, currentLang, t } from "../data/i18n.js";

export function handoffToPawPassRecovery(username) {
  if (typeof window !== "undefined") window.__pawfsleyRecoveryHandoff = String(username ?? "").trim();
}

function renderPawCtaButton({ kind, actionAttr, sfxCat, label }) {
  const isStart = kind === "start";
  const lines = isStart
    ? label === "MAGSIMULA"
      ? ["MAGSIMULA"]
      : ["GET", "STARTED"]
    : label === "MAY ACCOUNT NA AKO"
      ? ["MAY ACCOUNT", "NA AKO"]
      : ["I ALREADY", "HAVE AN", "ACCOUNT"];

  const mainPadPath =
    "M 62 284 C 60 218, 128 140, 210 140 C 292 140, 360 218, 358 284 C 356 334, 316 364, 272 364 C 246 364, 229 351, 210 351 C 191 351, 174 364, 148 364 C 104 364, 64 334, 62 284 Z";
  const innerCreamPath =
    "M 76 283 C 74 226, 136 155, 210 155 C 284 155, 346 226, 344 283 C 342 324, 308 350, 270 350 C 247 350, 230 338, 210 338 C 190 338, 173 350, 150 350 C 112 350, 78 324, 76 283 Z";
  const stitchPath =
    "M 90 282 C 88 232, 144 169, 210 169 C 276 169, 332 232, 330 282 C 328 315, 299 337, 267 337 C 247 337, 230 326, 210 326 C 190 326, 173 337, 153 337 C 121 337, 92 315, 90 282 Z";

  const iconSvg = isStart
    ? `<path class="paw-svg-icon" d="M 193 189 C 193 185 197.5 182.5 201 184.7 L 231 203.5 C 234.4 205.6 234.4 210.4 231 212.5 L 201 231.3 C 197.5 233.5 193 231 193 227 Z" />`
    : `<g class="paw-svg-icon">
         <circle cx="210" cy="197" r="15.5" />
         <path d="M 183 230 C 183 215 195 211 210 211 C 225 211 237 215 237 230 C 237 233 234.5 235 231 235 L 189 235 C 185.5 235 183 233 183 230 Z" />
       </g>`;

  const labelSvg = isStart
    ? lines.length === 1
      ? `<text x="210" y="285" class="paw-svg-text is-lg">${esc(lines[0])}</text>`
      : `<text x="210" y="270" class="paw-svg-text is-lg">${esc(lines[0])}</text>
         <text x="210" y="309" class="paw-svg-text is-lg">${esc(lines[1])}</text>`
    : lines.length === 2
      ? `<text x="210" y="271" class="paw-svg-text is-md">${esc(lines[0])}</text>
         <text x="210" y="302" class="paw-svg-text is-md">${esc(lines[1])}</text>`
      : `<text x="210" y="260" class="paw-svg-text is-sm">${esc(lines[0])}</text>
         <text x="210" y="288" class="paw-svg-text is-sm">${esc(lines[1])}</text>
         <text x="210" y="316" class="paw-svg-text is-sm">${esc(lines[2])}</text>`;

  return `
    <button
      type="button"
      ${actionAttr}
      data-sfx="${sfxCat}"
      class="paw-cta paw-cta--${kind}"
      aria-label="${esc(label)}"
    >
      <svg class="paw-cta-svg" viewBox="0 0 420 406" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse class="paw-ground-shadow" cx="210" cy="376" rx="146" ry="18" />
        <g class="paw-base-group" transform="translate(0 21)">
          <ellipse class="paw-lip" cx="62" cy="144" rx="43" ry="45" transform="rotate(-18 62 144)" />
          <ellipse class="paw-lip" cx="152" cy="68" rx="46" ry="51" transform="rotate(-8 152 68)" />
          <ellipse class="paw-lip" cx="268" cy="68" rx="46" ry="51" transform="rotate(8 268 68)" />
          <ellipse class="paw-lip" cx="358" cy="144" rx="43" ry="45" transform="rotate(18 358 144)" />
          <path class="paw-lip" d="${mainPadPath}" />
        </g>
        <g class="paw-top-group">
          <ellipse class="paw-top-fill" cx="62" cy="144" rx="43" ry="45" transform="rotate(-18 62 144)" />
          <ellipse class="paw-top-fill" cx="152" cy="68" rx="46" ry="51" transform="rotate(-8 152 68)" />
          <ellipse class="paw-top-fill" cx="268" cy="68" rx="46" ry="51" transform="rotate(8 268 68)" />
          <ellipse class="paw-top-fill" cx="358" cy="144" rx="43" ry="45" transform="rotate(18 358 144)" />
          <path class="paw-top-fill" d="${mainPadPath}" />
          ${isStart ? "" : `<path class="paw-cream-pad" d="${innerCreamPath}" />`}
          <path class="paw-stitch" d="${stitchPath}" />
          ${iconSvg}
          ${labelSvg}
        </g>
      </svg>
    </button>
  `;
}

const EyeIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EyeOffIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`;
const KeyIcon = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#E0A11B" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="5.5" fill="#FFE27A"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`;
const DownloadIcon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`;
const ClearUndoIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`;
const YellowPawBadge = `<svg width="40" height="36" viewBox="0 0 64 58" fill="none" aria-hidden="true"><ellipse cx="32" cy="39" rx="15" ry="12" fill="#FFE15A" stroke="#7A4B12" stroke-width="3.4"/><circle cx="15" cy="25" r="6" fill="#FFE15A" stroke="#7A4B12" stroke-width="3.2"/><circle cx="26" cy="16" r="6.5" fill="#FFE15A" stroke="#7A4B12" stroke-width="3.2"/><circle cx="38" cy="16" r="6.5" fill="#FFE15A" stroke="#7A4B12" stroke-width="3.2"/><circle cx="49" cy="25" r="6" fill="#FFE15A" stroke="#7A4B12" stroke-width="3.2"/></svg>`;

function renderLangPill(lang) {
  return `
    <div class="pp-lang-pill" role="group" aria-label="Language">
      <button type="button" data-lang="en" class="pp-lang-seg is-left ${lang === "en" ? "is-active" : ""}" aria-pressed="${lang === "en"}">ENG</button>
      <span class="pp-lang-sep" aria-hidden="true"></span>
      <button type="button" data-lang="tl" class="pp-lang-seg is-right ${lang === "tl" ? "is-active" : ""}" aria-pressed="${lang === "tl"}">TAG</button>
    </div>
  `;
}

function renderPeekingParsley() {
  return `
    <div class="ob-parsley-wrap" aria-hidden="true">
      <img src="${img.parsleyPeeking}" alt="" class="ob-parsley-img" draggable="false" />
    </div>
  `;
}

function renderPinBoxes(digits, showPin, idPrefix) {
  return `
    <div class="pp-pin-row" data-pin-group>
      ${[0, 1, 2, 3]
        .map(
          (i) => `
          <input
            type="${showPin ? "text" : "password"}"
            inputmode="numeric"
            pattern="[0-9]*"
            maxlength="1"
            autocomplete="off"
            id="${idPrefix}-${i}"
            data-pin-box="${i}"
            value="${esc(digits[i] || "")}"
            aria-label="Digit ${i + 1}"
            class="pp-pin-box ${digits[i] ? "is-filled" : ""}"
          />
        `,
        )
        .join("")}
    </div>
  `;
}

function renderStickerTray(selectedStickers, lang) {
  const slots = [];
  for (let i = 0; i < STICKER_REQUIRED_COUNT; i++) {
    const id = selectedStickers[i];
    const sticker = id ? getStickerById(id) : null;
    const toneCls = i === 0 ? "is-slot-1" : i === 1 ? "is-slot-2" : "is-slot-3";
    slots.push(`
      <button
        type="button"
        data-remove-slot="${i}"
        class="pp-slot-tile ${sticker ? `is-filled ${toneCls}` : "is-empty"}"
        title="${sticker ? (lang === "tl" ? "I-tap para alisin" : "Tap to remove") : ""}"
        aria-label="${sticker ? `Remove ${lang === "tl" ? sticker.labelTl : sticker.labelEn}` : `Slot ${i + 1}`}"
        ${!sticker ? "disabled" : ""}
      >
        <span class="pp-slot-num ${toneCls}">
          <span class="pp-slot-idx">${i + 1}</span>
          ${sticker ? `<span class="pp-slot-x" aria-hidden="true">×</span>` : ""}
        </span>
        ${sticker ? `<span class="pp-sticker-svg">${sticker.svg}</span>` : `<span class="pp-slot-q">?</span>`}
      </button>
    `);
    if (i < STICKER_REQUIRED_COUNT - 1) {
      slots.push(`<span class="pp-slot-plus" aria-hidden="true">+</span>`);
    }
  }
  const hasAny = selectedStickers.length > 0;
  const isFull = selectedStickers.length === STICKER_REQUIRED_COUNT;
  const clearLabel = lang === "tl" ? "Burahin" : "Clear";
  return `
    <div class="pp-sticker-tray" data-sticker-tray>
      <div class="pp-tray-left">
        <span class="pp-tray-count ${isFull ? "is-full" : ""}">${selectedStickers.length} / ${STICKER_REQUIRED_COUNT}</span>
      </div>
      <div class="pp-slot-group">${slots.join("")}</div>
      <div class="pp-tray-right">
        <button
          type="button"
          data-clear-stickers
          class="pp-clear-btn"
          aria-label="${esc(clearLabel)}"
          ${!hasAny ? "disabled" : ""}
        >
          ${ClearUndoIcon}
          <span>${esc(clearLabel)}</span>
        </button>
      </div>
    </div>
  `;
}

function renderStickerGrid(selectedStickers, lang) {
  return `
    <div class="pp-sticker-grid" data-sticker-grid>
      ${SECRET_STICKERS.map((st) => {
        const orderIndices = [];
        selectedStickers.forEach((id, idx) => {
          if (id === st.id) orderIndices.push(idx + 1);
        });
        const firstIdx = orderIndices[0] || 0;
        const toneCls = firstIdx === 1 ? "is-picked-1" : firstIdx === 2 ? "is-picked-2" : firstIdx === 3 ? "is-picked-3" : "";
        const label = lang === "tl" ? st.labelTl : st.labelEn;
        return `
          <button
            type="button"
            data-pick-sticker="${st.id}"
            class="pp-sticker-btn ${toneCls}"
            aria-label="${esc(label)}"
            aria-pressed="${orderIndices.length > 0}"
          >
            ${orderIndices.length > 0 ? `<span class="pp-sticker-badge ${toneCls}">${orderIndices.join("·")}</span>` : ""}
            <span class="pp-sticker-svg">${st.svg}</span>
          </button>
        `;
      }).join("")}
    </div>
  `;
}

function savePendingAuth(username) {
  try {
    window.sessionStorage.setItem("pawfsley:draftAuth", JSON.stringify({ username, authMethod: "pawpass" }));
  } catch {
  }
}

function signupName(username) {
  if (!cloudMode) return checkUsernameAvailability(username);
  const format = validateUsernameFormat(username);
  return {...format, available: format.valid};
}

export function mountWelcomePage(root, signal) {
  const recoveryHandoffUsername=typeof window !== "undefined" ? String(window.__pawfsleyRecoveryHandoff ?? "") : "";
  let submitting = false;
  async function submitCloud(name, pin, enroll, chosenStickers = []) {
    if (submitting) return;
    submitting = true;
    const form = enroll
      ? (view === "signup-step2" ? root.querySelector(".pp-stickers-card") : root.querySelector("[data-step1-form]"))
      : root.querySelector("[data-login-form]");
    const feedback = form.querySelector(enroll ? (view === "signup-step2" ? "[data-cloud-feedback]" : "[data-user-feedback]") : "[data-login-feedback]");
    const button = form.querySelector(enroll && view === "signup-step2" ? "[data-create-pass]" : '[type="submit"]');
    button.disabled = true;
    form.inert = true;
    feedback.classList.add("is-visible");
    feedback.textContent = t(enroll ? "cloudCreating" : "cloudSigningIn");
    try {
      const enrolled= enroll ? await enrollCloudAccount(name,pin,chosenStickers) : await authenticate(name,pin,false);
      const account = await api("/me", "GET", undefined, name);
      if (signal.aborted) return;
      hydrateCloudAccount(account);
      sfx.correct();
      if (enroll) {
        createdPass={username:name,pin,stickers:[...chosenStickers],backupCode:enrolled.recoveryCode};
        ticketPinVisible=false;
        pinDigits=["","","",""];
        passCardSaved=false;
        recoveryReset=false;
        recoverySetup=false;
        recoveryNextRoute="/setup";
        view="pass-ready";
        paint();
        return;
      }
      if (!account.recoveryReady) {
        recoveryPin=pin;
        loginDigits=["","","",""];
        recoverySetup=true;
        recoveryReset=false;
        recoveryNextRoute=account.profile ? "/home" : "/setup";
        resetTargetUsername=name;
        stickers=[];
        view="signup-step2";
        paint();
        return;
      }
      loginDigits=["","","",""];
      navigate(account.profile ? "/home" : "/setup");
    } catch (error) {
      if (enroll && error.status === 409 && error.message === "username_taken") {
        try {
          await authenticate(name,pin,false);
          const account=await api("/me","GET",undefined,name);
          if (signal.aborted) return;
          hydrateCloudAccount(account);
          if (!account.recoveryReady) {
            recoveryPin=pin;
            recoverySetup=true;
            recoveryReset=false;
            recoveryNextRoute=account.profile ? "/home" : "/setup";
            resetTargetUsername=name;
            stickers=[];
            view="signup-step2";
            paint();
          } else {
            navigate(account.profile ? "/home" : "/setup");
          }
          return;
        } catch {}
      }
      feedback.textContent = cloudMessage(error);
      sfx.wrong();
    } finally {
      submitting = false;
      form.inert = false;
      button.disabled = false;
    }
  }
  let view = recoveryHandoffUsername ? "recover" : "welcome";
  let username = "";
  let availabilityState = {username:"",status:"idle"};
  let availabilityTimer = null;
  let availabilityRequest = 0;
  let pinDigits = ["", "", "", ""];
  let showPin = true;
  let stickers = [];
  let createdPass = null;
  let ticketPinVisible = false;
  let recoveryReset = false;
  let recoverySetup = false;
  let recoveryPin = "";
  let recoveryChallenge = null;
  let recoveryNextRoute = "/setup";

  let loginUsername = "";
  let loginDigits = ["", "", "", ""];
  let showLoginPin = false;
  let authFeedback = "";

  let recoverUsername = recoveryHandoffUsername;
  let recoverMode = "stickers";
  let recoverStickers = [];
  let recoverBackupCode = "";
  let recoverFeedback = "";

  let resetDigits = ["", "", "", ""];
  let showResetPin = true;
  let resetTargetUsername = "";
  let passCardSaved = false;
  const clearTicketMemory=()=>{
    if(createdPass) createdPass.pin="";
    createdPass=null;
    ticketPinVisible=false;
    pinDigits=["","","",""];
    loginDigits=["","","",""];
    resetDigits=["","","",""];
    recoveryPin="";
  };

  const paint = () => {
    const g = getGame();
    const lang = currentLang();
    const isWelcome = view === "welcome";

    if (isWelcome) {
      root.innerHTML = `
        <main class="landing-main is-welcome-stage">
          <section class="welcome-stage">
            <picture class="welcome-bg-picture" aria-hidden="true">
              <source media="(max-width: 639px)" srcset="${img.welcomeBgMobile}" />
              <source media="(max-width: 1024px) and (orientation: portrait)" srcset="${img.welcomeBgTablet}" />
              <img
                src="${img.welcomeBg}"
                alt=""
                class="welcome-bg-img"
                aria-hidden="true"
                draggable="false"
              />
            </picture>

            <div class="welcome-topbar">
              ${renderLangPill(lang)}
            </div>

            <div class="welcome-hero-overlay">
              <img
                src="${img.logo}"
                alt="PawFSLey"
                class="welcome-hero-logo"
                draggable="false"
              />

              <div class="welcome-paw-layer">
                ${renderPawCtaButton({
                  kind: "start",
                  actionAttr: "data-open-signup",
                  sfxCat: "play",
                  label: t("getStarted"),
                })}
                ${renderPawCtaButton({
                  kind: "account",
                  actionAttr: "data-open-login",
                  sfxCat: "nav",
                  label: t("haveAccount"),
                })}
              </div>
            </div>
          </section>
        </main>
      `;
    } else if (view === "signup-step1") {
      const format = username.trim() ? signupName(username) : null;
      const avail = cloudMode && format
        ? {...format,available:availabilityState.username===format.clean && availabilityState.status==="available"}
        : format;
      const pinComplete = pinDigits.every((d) => /^\d$/.test(d));
      const canNext = Boolean(avail?.valid && avail?.available && pinComplete);

      root.innerHTML = `
        <main class="ob-shell">
          <div class="ob-panel paw-pattern">
            <header class="ob-topbar">
              <button type="button" data-go-welcome class="pp-back-pill">
                ${icons.arrowLeft("size-5")} <span>${esc(t("back"))}</span>
              </button>
              ${renderLangPill(lang)}
            </header>

            <div class="ob-auth-stage">
              <section class="ob-auth-card pp-auth-card animate-pop">
                ${renderPeekingParsley()}

                <span class="pp-step-pill is-lavender">${esc(t("step1Of2"))}</span>
                <h1 class="ob-auth-title">${esc(t("signUpTitle"))}</h1>
                <p class="ob-auth-sub">${esc(t("signUpSub"))}</p>

                <form data-step1-form class="pp-form" novalidate>
                  <div class="pp-field">
                    <label for="pp-signup-user" class="ob-field-label">${esc(t("usernameLabel"))}</label>
                    <div class="pp-user-wrap">
                      <input
                        id="pp-signup-user"
                        type="text"
                        maxlength="16"
                        autocomplete="off"
                        autocapitalize="off"
                        spellcheck="false"
                        value="${esc(username)}"
                        placeholder="${esc(t("usernamePlaceholder"))}"
                        class="ob-input pp-user-input"
                      />
                      <span data-avail-pill class="pp-avail-pill ${avail?.available ? "is-ok" : "is-hidden"}">
                        ✓ ${esc(t("usernameAvailable"))}
                      </span>
                    </div>
                    <div data-user-feedback class="pp-user-feedback"></div>
                  </div>

                  <div class="pp-field">
                    <div class="pp-label-row">
                      <label for="pp-pin-0" class="ob-field-label">${esc(t("pinLabelCreate"))}</label>
                      <button type="button" data-toggle-pin class="pp-eye-pill" aria-pressed="${showPin}">
                        ${showPin ? EyeIcon : EyeOffIcon}
                        <span>${esc(showPin ? t("showPin") : t("hidePin"))}</span>
                      </button>
                    </div>
                    ${renderPinBoxes(pinDigits, showPin, "pp-pin")}
                  </div>

                  <button type="submit" data-step1-next class="cel-btn cel-btn--purple ob-submit-btn" ${!canNext ? "disabled" : ""}>
                    <span>${esc(t("nextSecretStickers"))}</span> ${icons.arrowRight("size-5")}
                  </button>
                </form>

                <p class="ob-auth-switch">
                  ${esc(t("alreadyHavePawPass"))}
                  <button type="button" data-open-login class="ob-inline-link">${esc(t("logInLink"))}</button>
                </p>
              </section>
            </div>
          </div>
        </main>
      `;
    } else if (view === "signup-step2") {
      const canFinish = stickers.length === STICKER_REQUIRED_COUNT;
      root.innerHTML = `
        <main class="ob-shell">
          <div class="ob-panel paw-pattern">
            <header class="ob-topbar">
              <button type="button" data-back-step1 class="pp-back-pill">
                ${icons.arrowLeft("size-5")} <span>${esc(t("back"))}</span>
              </button>
              ${renderLangPill(lang)}
            </header>

            <div class="ob-auth-stage">
              <section class="ob-auth-card pp-auth-card pp-stickers-card animate-pop">
                ${renderPeekingParsley()}

                <span class="pp-step-pill is-mint">${esc(recoveryReset ? t("recoveryStickerStep") : recoverySetup ? t("recoverySetupStep") : t("step2Of2"))}</span>
                <h1 class="ob-auth-title">${esc(t(recoveryReset ? "recoveryStickerTitle" : recoverySetup ? "recoverySetupTitle" : "pickStickersTitle"))}</h1>
                <p class="ob-auth-sub">${esc(t(recoveryReset ? "recoveryStickerSub" : recoverySetup ? "recoverySetupSub" : cloudMode ? "cloudPickStickersSub" : "pickStickersSub"))}</p>

                <div data-sticker-zone>
                  ${renderStickerTray(stickers, lang)}
                  ${renderStickerGrid(stickers, lang)}
                </div>

                <div data-cloud-feedback class="pp-alert" role="status" aria-live="polite"></div>

                <button type="button" data-create-pass class="cel-btn cel-btn--teal ob-submit-btn" ${!canFinish ? "disabled" : ""}>
                  <span>${esc(t(recoveryReset ? "recoveryFinishBtn" : recoverySetup ? "recoverySetupFinishBtn" : "createPawPassBtn"))}</span> ${icons.arrowRight("size-5")}
                </button>
              </section>
            </div>
          </div>
        </main>
      `;
    } else if (view === "pass-ready" && createdPass) {
      const checkSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;
      const scissorSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>`;
      const headerCoinSvg = `<svg class="pp-ticket-logo" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="22" cy="22" r="20" fill="#FDE672" stroke="#E0AD2B" stroke-width="2.6"/>
        <circle cx="22" cy="22" r="16.5" fill="#FFF19E" opacity="0.55"/>
        <ellipse cx="12.6" cy="18.2" rx="3.1" ry="3.8" transform="rotate(-18 12.6 18.2)" fill="#C692F7" stroke="#5B28A8" stroke-width="2.2"/>
        <ellipse cx="18.6" cy="13.4" rx="3.2" ry="4" transform="rotate(-7 18.6 13.4)" fill="#C692F7" stroke="#5B28A8" stroke-width="2.2"/>
        <ellipse cx="25.8" cy="13.4" rx="3.2" ry="4" transform="rotate(7 25.8 13.4)" fill="#C692F7" stroke="#5B28A8" stroke-width="2.2"/>
        <ellipse cx="31.5" cy="18.4" rx="3.1" ry="3.8" transform="rotate(18 31.5 18.4)" fill="#C692F7" stroke="#5B28A8" stroke-width="2.2"/>
        <path d="M13.5 27.2C13.5 22.8 17.5 19.6 22 19.6C26.5 19.6 30.5 22.8 30.5 27.2C30.5 30.2 28 31.8 25.4 31.8C23.8 31.8 22.9 31 22 31C21.1 31 20.2 31.8 18.6 31.8C16 31.8 13.5 30.2 13.5 27.2Z" fill="#C692F7" stroke="#5B28A8" stroke-width="2.2" stroke-linejoin="round"/>
      </svg>`;

      root.innerHTML = `
        <main class="ob-shell">
          <div class="ob-panel paw-pattern">
            <header class="ob-topbar">
              <button type="button" data-go-welcome class="pp-back-pill">
                ${icons.arrowLeft("size-5")} <span>${esc(t("back"))}</span>
              </button>
              ${renderLangPill(lang)}
            </header>

            <div class="ob-auth-stage pp-ready-stage">
              <section class="pp-ready-wrap animate-pop">
                <header class="pp-ready-head">
                  <h1 class="pp-ready-title">${esc(t("passReadyTitle"))}</h1>
                  <p class="ob-auth-sub">${esc(t("passReadySub"))}</p>
                </header>

                <article class="pp-ticket" aria-label="${esc(t("passCardHeader"))}">
                  <span class="pp-ticket-notch is-top" aria-hidden="true"></span>
                  <span class="pp-ticket-notch is-bottom" aria-hidden="true"></span>

                  <div class="pp-ticket-main">
                    <div class="pp-ticket-header">
                      <div class="pp-ticket-brand-group">
                        <img src="${esc(img.logo)}" alt="" class="pp-ticket-logo" aria-hidden="true" draggable="false" />
                        <span class="pp-ticket-brand">${esc(t("passCardHeader"))}</span>
                      </div>
                      <span class="pp-ticket-pass-no">PASS #001</span>
                    </div>

                    <div class="pp-ticket-body">
                      <div class="pp-pass-identity-banner">
                        <img
                          src="${img.pawpassNameBannerBg}"
                          alt=""
                          class="pp-banner-bg-img"
                          aria-hidden="true"
                          draggable="false"
                        />
                        <div class="pp-pass-identity-copy">
                          <span class="pp-pass-label">${lang === "tl" ? "PANGALAN NG EXPLORER" : "EXPLORER NAME"}</span>
                          <span class="pp-pass-username">${esc(createdPass.username)}</span>
                        </div>
                      </div>

                      <div class="pp-pass-trays">
                        <div class="pp-cred-tray">
                          <span class="pp-pass-label">${lang === "tl" ? "4-DIGIT NA CODE" : "4-DIGIT SECRET CODE"}</span>
                          <div class="pp-ticket-digits">
                            ${[0,1,2,3].map((index) => `<span class="pp-mini-digit" data-ticket-pin-digit aria-label="${ticketPinVisible ? (lang === "tl" ? `Digit ${index+1} ng PIN` : `PIN digit ${index+1}`) : (lang === "tl" ? "Nakatagong digit ng PIN" : "Hidden PIN digit")}">${ticketPinVisible ? esc(createdPass.pin[index]) : "&#8226;"}</span>`).join("")}
                          </div>
                          <button type="button" data-toggle-ticket-pin class="pp-eye-pill pp-ticket-pin-toggle" aria-pressed="${ticketPinVisible}">${esc(t(ticketPinVisible ? "hidePin" : "showPin"))}</button>
                        </div>

                        <div class="pp-cred-tray">
                          <span class="pp-pass-label">${lang === "tl" ? "3 SIKRETONG STICKERS" : "3 SECRET STICKERS"}</span>
                          <div class="pp-ticket-stickers">
                            ${createdPass.stickers
                              .map((id, idx) => {
                                const st = getStickerById(id);
                                const pickNum = idx + 1;
                                return `${
                                  st
                                    ? `<span class="pp-mini-sticker-badge is-pick-${pickNum}"><span class="pp-mini-sticker-num">${pickNum}</span><span class="pp-mini-sticker">${st.svg}</span></span>`
                                    : ""
                                }`;
                              })
                              .join("")}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <aside class="pp-ticket-stub">
                    <div class="pp-stub-header">
                      <span class="pp-stub-scissor" aria-hidden="true">${scissorSvg}</span>
                      <span class="pp-stub-title">${lang === "tl" ? "BACKUP STUB" : "BACKUP STUB"}</span>
                    </div>

                    <div class="pp-stub-body">
                      <img src="${img.pawpassStamp}" alt="Official Paw Pass Explorer Club Stamp" class="pp-ticket-stamp-img" draggable="false" />

                      <div class="pp-stub-code-group">
                        <span class="pp-stub-label">${esc(t("backupCodeLabel"))}</span>
                        <div class="pp-ticket-backup">${esc(formatPawPassRecoveryCode(createdPass.backupCode))}</div>
                      </div>

                      <p class="pp-stub-note">${esc(t(cloudMode ? "recoveryCodeKeepSafe" : "recoveryCardKeepSafe"))}</p>
                    </div>
                  </aside>
                </article>

                <div class="pp-ready-actions">
                  <button type="button" data-download-pass class="pp-save-btn ${passCardSaved ? "is-saved" : ""}">
                    <span class="pp-save-icon" data-download-icon>${passCardSaved ? checkSvg : DownloadIcon}</span>
                    <span data-download-label>${esc(passCardSaved ? t("savedPassCardBtn") : t("savePassCardBtn"))}</span>
                  </button>
                  <button type="button" data-start-adventure class="cel-btn cel-btn--purple pp-start-btn">
                    <span>${esc(t(recoveryReset ? "recoveryReturnLogin" : "startAdventureBtn"))}</span> ${icons.arrowRight("size-5")}
                  </button>
                </div>
              </section>
            </div>
          </div>
        </main>
      `;
    } else if (view === "login") {
      const canLogin = loginUsername.trim().length >= 2 && loginDigits.every((d) => /^\d$/.test(d));
      root.innerHTML = `
        <main class="ob-shell">
          <div class="ob-panel paw-pattern">
            <header class="ob-topbar">
              <button type="button" data-go-welcome class="pp-back-pill">
                ${icons.arrowLeft("size-5")} <span>${esc(t("back"))}</span>
              </button>
              ${renderLangPill(lang)}
            </header>

            <div class="ob-auth-stage">
              <section class="ob-auth-card pp-auth-card pp-login-card animate-pop">
                ${renderPeekingParsley()}

                <h1 class="ob-auth-title">${esc(t("logInTitle"))}</h1>
                <p class="ob-auth-sub">${esc(t(cloudMode ? "cloudLogin" : "logInSub"))}</p>

                <form data-login-form class="pp-form" novalidate>
                  <div class="pp-field">
                    <label for="pp-login-user" class="ob-field-label">${esc(t("usernameLabel"))}</label>
                    <input
                      id="pp-login-user"
                      type="text"
                      maxlength="16"
                      autocomplete="off"
                      autocapitalize="off"
                      spellcheck="false"
                      value="${esc(loginUsername)}"
                      placeholder="${esc(t("usernamePlaceholder"))}"
                      class="ob-input"
                    />
                  </div>

                  <div class="pp-field">
                    <div class="pp-label-row">
                      <label for="pp-lpin-0" class="ob-field-label">${esc(t("pinLabelLogin"))}</label>
                      <button type="button" data-toggle-login-pin class="pp-eye-pill" aria-pressed="${showLoginPin}">
                        ${showLoginPin ? EyeIcon : EyeOffIcon}
                        <span>${esc(showLoginPin ? t("hidePin") : t("showPin"))}</span>
                      </button>
                    </div>
                    ${renderPinBoxes(loginDigits, showLoginPin, "pp-lpin")}
                  </div>

                  <div data-login-feedback class="pp-alert ${authFeedback ? "is-visible" : ""}" role="alert">${esc(authFeedback)}</div>

                  <button type="submit" data-login-submit class="cel-btn cel-btn--purple ob-submit-btn" ${!canLogin ? "disabled" : ""}>
                    <span>${esc(t("unlockAndPlayBtn"))}</span> ${icons.arrowRight("size-5")}
                  </button>
                </form>

                <button type="button" data-open-recover class="pp-forgot-btn">
                  ${KeyIcon} <span>${esc(t("forgotCodeLink"))}</span>
                </button>

                <div class="pp-footer-sep"></div>
                <p class="ob-auth-switch">
                  ${esc(t("newHerePawPass"))}
                  <button type="button" data-open-signup class="ob-inline-link">${esc(t("createPawPassLink"))}</button>
                </p>
              </section>
            </div>
          </div>
        </main>
      `;
    } else if (view === "recover") {
      const canRecover =
        recoverUsername.trim().length >= 2 &&
        (recoverMode === "backup" ? recoverBackupCode.trim().length >= 6 : recoverStickers.length === STICKER_REQUIRED_COUNT);

      root.innerHTML = `
        <main class="ob-shell">
          <div class="ob-panel paw-pattern">
            <header class="ob-topbar">
              <button type="button" data-open-login class="pp-back-pill">
                ${icons.arrowLeft("size-5")} <span>${esc(t("back"))}</span>
              </button>
              ${renderLangPill(lang)}
            </header>

            <div class="ob-auth-stage">
              <section class="ob-auth-card pp-auth-card pp-stickers-card animate-pop">
                ${renderPeekingParsley()}

                <h1 class="ob-auth-title">${esc(t("recoverTitle"))}</h1>
                <p class="ob-auth-sub">${esc(t(cloudMode ? "cloudRecoverSub" : "recoverSub"))}</p>

                <form data-recover-form class="pp-form" novalidate>
                  <div class="pp-field">
                    <label for="pp-rec-user" class="ob-field-label">${esc(t("usernameLabel"))}</label>
                    <input
                      id="pp-rec-user"
                      type="text"
                      maxlength="16"
                      autocomplete="off"
                      autocapitalize="off"
                      spellcheck="false"
                      value="${esc(recoverUsername)}"
                      placeholder="${esc(t("usernamePlaceholder"))}"
                      class="ob-input"
                    />
                  </div>

                  ${recoverMode === "stickers" ? `
                    <div data-recover-sticker-zone>
                      ${renderStickerTray(recoverStickers, lang)}
                      ${renderStickerGrid(recoverStickers, lang)}
                    </div>
                  ` : `
                    <div class="pp-field">
                      <label for="pp-rec-backup" class="ob-field-label">${esc(t("backupCodeLabel"))}</label>
                      <input
                        id="pp-rec-backup"
                        type="text"
                        maxlength="64"
                        autocomplete="off"
                        spellcheck="false"
                        value="${esc(recoverBackupCode)}"
                        placeholder="PAW-7K9"
                        class="ob-input pp-backup-input"
                      />
                    </div>
                  `}

                  <div data-recover-feedback class="pp-alert ${recoverFeedback ? "is-visible" : ""}" role="alert">${esc(recoverFeedback)}</div>

                  <button type="submit" data-recover-submit class="cel-btn cel-btn--teal ob-submit-btn" ${!canRecover ? "disabled" : ""}>
                    <span>${esc(t("verifyUnlockBtn"))}</span> ${icons.arrowRight("size-5")}
                  </button>
                </form>

                <button type="button" data-toggle-recover-mode class="ob-inline-link pp-mode-toggle">
                  ${esc(recoverMode === "stickers" ? t("recoverUseBackup") : t("recoverUseStickers"))}
                </button>
              </section>
            </div>
          </div>
        </main>
      `;
    } else if (view === "reset-pin") {
      const canSave = resetDigits.every((d) => /^\d$/.test(d));
      root.innerHTML = `
        <main class="ob-shell">
          <div class="ob-panel paw-pattern">
            <header class="ob-topbar">
              <button type="button" data-open-login class="pp-back-pill">
                ${icons.arrowLeft("size-5")} <span>${esc(t("back"))}</span>
              </button>
              ${renderLangPill(lang)}
            </header>

            <div class="ob-auth-stage">
              <section class="ob-auth-card pp-auth-card pp-login-card animate-pop">
                ${renderPeekingParsley()}

                <h1 class="ob-auth-title">${esc(t("resetPinTitle"))}</h1>
                <p class="ob-auth-sub">${esc(t("resetPinSub", { name: resetTargetUsername }))}</p>

                <form data-reset-form class="pp-form" novalidate>
                  <div class="pp-field">
                    <div class="pp-label-row">
                      <label for="pp-rpin-0" class="ob-field-label">${esc(t("pinLabelNew"))}</label>
                      <button type="button" data-toggle-reset-pin class="pp-eye-pill" aria-pressed="${showResetPin}">
                        ${showResetPin ? EyeIcon : EyeOffIcon}
                        <span>${esc(showResetPin ? t("showPin") : t("hidePin"))}</span>
                      </button>
                    </div>
                    ${renderPinBoxes(resetDigits, showResetPin, "pp-rpin")}
                  </div>

                  <button type="submit" data-reset-submit class="cel-btn cel-btn--purple ob-submit-btn" ${!canSave ? "disabled" : ""}>
                    <span>${esc(t("saveNewPinBtn"))}</span> ${icons.arrowRight("size-5")}
                  </button>
                </form>
              </section>
            </div>
          </div>
        </main>
      `;
    }

    wireEvents();
  };

  const wirePinBoxes = (digitsArr, onUpdate) => {
    const boxes = Array.from(root.querySelectorAll("[data-pin-box]"));
    boxes.forEach((box, idx) => {
      box.addEventListener("input", () => {
        const clean = box.value.replace(/\D/g, "").slice(-1);
        box.value = clean;
        digitsArr[idx] = clean;
        box.classList.toggle("is-filled", Boolean(clean));
        if (clean && idx < 3) boxes[idx + 1]?.focus();
        onUpdate();
      });
      box.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !box.value && idx > 0) {
          digitsArr[idx - 1] = "";
          boxes[idx - 1].value = "";
          boxes[idx - 1].classList.remove("is-filled");
          boxes[idx - 1].focus();
          onUpdate();
        }
      });
      box.addEventListener("paste", (e) => {
        const text = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 4);
        if (!text) return;
        e.preventDefault();
        for (let i = 0; i < 4; i++) {
          digitsArr[i] = text[i] || "";
          if (boxes[i]) {
            boxes[i].value = digitsArr[i];
            boxes[i].classList.toggle("is-filled", Boolean(digitsArr[i]));
          }
        }
        boxes[Math.min(text.length, 3)]?.focus();
        onUpdate();
      });
    });
  };

  const wireStickerPicker = (zoneSelector, targetArr, submitSelector) => {
    const lang = currentLang();
    const bindZone = () => {
      const zone = root.querySelector(zoneSelector);
      if (!zone) return;
      zone.querySelectorAll("[data-pick-sticker]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (targetArr.length >= STICKER_REQUIRED_COUNT) return;
          sfx.tap();
          targetArr.push(btn.getAttribute("data-pick-sticker"));
          zone.innerHTML = `${renderStickerTray(targetArr, lang)}${renderStickerGrid(targetArr, lang)}`;
          const submitBtn = root.querySelector(submitSelector);
          if (submitBtn) {
            const needUser = submitSelector === "[data-recover-submit]" ? recoverUsername.trim().length >= 2 : true;
            submitBtn.disabled = !(needUser && targetArr.length === STICKER_REQUIRED_COUNT);
          }
          bindZone();
        });
      });
      zone.querySelectorAll("[data-remove-slot]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-remove-slot"));
          if (idx >= 0 && idx < targetArr.length) {
            sfx.tap();
            targetArr.splice(idx, 1);
            zone.innerHTML = `${renderStickerTray(targetArr, lang)}${renderStickerGrid(targetArr, lang)}`;
            const submitBtn = root.querySelector(submitSelector);
            if (submitBtn) submitBtn.disabled = true;
            bindZone();
          }
        });
      });
      zone.querySelector("[data-clear-stickers]")?.addEventListener("click", () => {
        if (targetArr.length === 0) return;
        sfx.tap();
        targetArr.length = 0;
        zone.innerHTML = `${renderStickerTray(targetArr, lang)}${renderStickerGrid(targetArr, lang)}`;
        const submitBtn = root.querySelector(submitSelector);
        if (submitBtn) submitBtn.disabled = true;
        bindZone();
      });
    };
    bindZone();
  };

  const updateSignupStep1Validity = () => {
    const pill = root.querySelector("[data-avail-pill]");
    const fb = root.querySelector("[data-user-feedback]");
    const nextBtn = root.querySelector("[data-step1-next]");
    const format = username.trim() ? signupName(username) : null;
    const avail = cloudMode && format
      ? {...format,available:availabilityState.username===format.clean && availabilityState.status==="available"}
      : format;

    if (pill) {
      pill.classList.toggle("is-ok", Boolean(avail?.valid && avail?.available));
      pill.classList.toggle("is-hidden", !(avail?.valid && avail?.available));
    }

    if (fb) {
      const tl = currentLang() === "tl";
      if (!avail) {
        const idleHint = tl
          ? "Pumili ng masayang palayaw (hindi kailangan ang tunay na pangalan)."
          : "Pick a fun explorer name (no real name needed).";
        fb.innerHTML = `<p class="pp-hint-idle">${esc(idleHint)}</p>`;
      } else if (!avail.valid) {
        const msg = avail.reason === "short" ? t("usernameShort") : t("usernameChars");
        fb.innerHTML = `<p class="pp-hint-warn">${esc(msg)}</p>`;
      } else if (cloudMode && availabilityState.username === avail.clean && availabilityState.status === "checking") {
        fb.innerHTML = `<p class="pp-hint-idle">${esc(currentLang()==="tl" ? "Sinusuri ang pangalan…" : "Checking name…")}</p>`;
      } else if (cloudMode && availabilityState.username === avail.clean && availabilityState.status === "error") {
        fb.innerHTML = `<p class="pp-hint-warn">${esc(currentLang()==="tl" ? "Hindi masuri ngayon." : "Could not check right now.")}</p><button type="button" data-retry-availability class="pp-sugg-chip">${esc(currentLang()==="tl" ? "Subukan muli" : "Try again")}</button>`;
        fb.querySelector("[data-retry-availability]")?.addEventListener("click",scheduleCloudUsernameCheck);
      } else if (!avail.available) {
        if (cloudMode) {
          fb.innerHTML = `<p class="pp-hint-warn">${esc(currentLang()==="tl" ? "May gumagamit na ng pangalang ito. Pumili ng iba." : "That name is already taken. Choose another.")}</p>`;
        } else {
        const hasSuggestions = avail.suggestions.length > 0;
        const takenShort = hasSuggestions
          ? tl
            ? "May gumagamit na. Subukan:"
            : "Already taken. Try:"
          : tl
            ? "May gumagamit na. Mag-type ng ibang pangalan!"
            : "Already taken. Try another name!";
        fb.innerHTML = `
          <div class="pp-taken-bar">
            <span class="pp-hint-warn">${esc(takenShort)}</span>
            ${
              hasSuggestions
                ? `<div class="pp-sugg-row">
                    ${avail.suggestions
                      .map((s) => `<button type="button" data-pick-sugg="${esc(s)}" class="pp-sugg-chip">${esc(s)}</button>`)
                      .join("")}
                  </div>`
                : ""
            }
          </div>
        `;
        fb.querySelectorAll("[data-pick-sugg]").forEach((chip) => {
          chip.addEventListener("click", () => {
            sfx.tap();
            username = chip.getAttribute("data-pick-sugg") || "";
            const input = root.querySelector("#pp-signup-user");
            if (input) input.value = username;
            if (cloudMode) scheduleCloudUsernameCheck(); else updateSignupStep1Validity();
          });
        });
        }
      } else {
        const okHint = tl
          ? "Galing! Ngayon, pumili ng 4-digit na secret code."
          : "Awesome name! Now pick your 4-digit secret code.";
        fb.innerHTML = `<p class="pp-hint-ok">${esc(okHint)}</p>`;
      }
    }

    const pinComplete = pinDigits.every((d) => /^\d$/.test(d));
    if (nextBtn) nextBtn.disabled = !(avail?.valid && avail?.available && pinComplete);
  };

  const scheduleCloudUsernameCheck = () => {
    if (!cloudMode) return;
    clearTimeout(availabilityTimer);
    const request=++availabilityRequest, candidate=signupName(username);
    if (!candidate.valid) {
      availabilityState={username:candidate.clean,status:"invalid"};
      updateSignupStep1Validity();
      return;
    }
    availabilityState={username:candidate.clean,status:"checking"};
    updateSignupStep1Validity();
    availabilityTimer=setTimeout(async()=>{
      try {
        const result=await checkCloudUsername(candidate.clean);
        if (request!==availabilityRequest || signupName(username).clean!==candidate.clean) return;
        availabilityState={username:candidate.clean,status:result.available ? "available" : "taken"};
      } catch {
        if (request!==availabilityRequest || signupName(username).clean!==candidate.clean) return;
        availabilityState={username:candidate.clean,status:"error"};
      }
      updateSignupStep1Validity();
    },350);
  };

  const wireEvents = () => {
    root.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx.tap();
        actions.setSettings({ lang: btn.getAttribute("data-lang") });
        paint();
      });
    });

    root.querySelector("[data-quick-continue]")?.addEventListener("click", () => navigate("/home"));

    root.querySelectorAll("[data-open-signup]").forEach((btn) =>
      btn.addEventListener("click", () => {
        sfx.tap();
        authFeedback = "";
        view = "signup-step1";
        paint();
      }),
    );

    root.querySelectorAll("[data-open-login]").forEach((btn) =>
      btn.addEventListener("click", () => {
        sfx.tap();
        if (view === "recover" && typeof window !== "undefined") delete window.__pawfsleyRecoveryHandoff;
        authFeedback = "";
        recoverFeedback = "";
        view = "login";
        paint();
      }),
    );

    root.querySelector("[data-go-welcome]")?.addEventListener("click", () => {
      sfx.tap();
      if(view==="pass-ready") clearTicketMemory();
      view = "welcome";
      paint();
    });

    root.querySelector("[data-back-step1]")?.addEventListener("click", () => {
      sfx.tap();
      view = "signup-step1";
      paint();
    });

    if (view === "signup-step1") {
      const userInput = root.querySelector("#pp-signup-user");
      userInput?.addEventListener("input", (e) => {
        username = e.target.value;
        if (cloudMode) scheduleCloudUsernameCheck(); else updateSignupStep1Validity();
      });
      if (cloudMode) scheduleCloudUsernameCheck(); else updateSignupStep1Validity();

      wirePinBoxes(pinDigits, updateSignupStep1Validity);

      root.querySelector("[data-toggle-pin]")?.addEventListener("click", () => {
        sfx.tap();
        showPin = !showPin;
        root.querySelectorAll("[data-pin-box]").forEach((box) => {
          box.type = showPin ? "text" : "password";
        });
        const btn = root.querySelector("[data-toggle-pin]");
        if (btn) {
          btn.setAttribute("aria-pressed", String(showPin));
          btn.innerHTML = `${showPin ? EyeIcon : EyeOffIcon}<span>${esc(showPin ? t("showPin") : t("hidePin"))}</span>`;
        }
      });

      root.querySelector("[data-step1-form]")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const avail = signupName(username);
        const serverConfirmed=!cloudMode || (availabilityState.username===avail.clean && availabilityState.status==="available");
        if (!avail.valid || !avail.available || !serverConfirmed || !pinDigits.every((d) => /^\d$/.test(d))) return;
        sfx.tap();
        username = avail.clean;
        view = "signup-step2";
        paint();
      });
    }

    if (view === "signup-step2") {
      wireStickerPicker("[data-sticker-zone]", stickers, "[data-create-pass]");
      root.querySelector("[data-create-pass]")?.addEventListener("click", async () => {
        const pin = pinDigits.join("");
        if (cloudMode) {
          if (recoveryReset) {
            if (submitting) return;
            submitting=true;
            const submitButton=root.querySelector("[data-create-pass]");
            if (submitButton) submitButton.disabled=true;
            try {
              const result=await resetRecoveredAccount(resetTargetUsername,recoveryPin,stickers);
              createdPass={username:result.username,pin:recoveryPin,stickers:[...stickers],backupCode:result.recoveryCode};
              ticketPinVisible=false;
              recoveryPin="";
              hydrateCloudAccount(null);
              passCardSaved=false;
              recoveryReset=true;
              view="pass-ready";
              sfx.correct();
              paint();
            } catch (error) {
              const step=root.querySelector("[data-cloud-feedback]");
              if (step) step.textContent=cloudMessage(error);
              sfx.wrong();
            } finally {
              submitting=false;
              const button=root.querySelector("[data-create-pass]");
              if (button) button.disabled=stickers.length!==STICKER_REQUIRED_COUNT;
            }
            return;
          }
          if (recoverySetup) {
            if (submitting) return;
            submitting=true;
            const submitButton=root.querySelector("[data-create-pass]");
            if (submitButton) submitButton.disabled=true;
            try {
              const challenge=await startReauthentication(resetTargetUsername);
              const result=await verifyReauthentication(resetTargetUsername,recoveryPin,challenge,stickers);
              createdPass={username:resetTargetUsername,pin:recoveryPin,stickers:[...stickers],backupCode:result.recoveryCode};
              ticketPinVisible=false;
              recoveryPin="";
              recoverySetup=false;
              passCardSaved=false;
              view="pass-ready";
              sfx.correct();
              paint();
            } catch (error) {
              const feedback=root.querySelector("[data-cloud-feedback]");
              if (feedback) { feedback.textContent=cloudMessage(error); feedback.classList.add("is-visible"); }
              sfx.wrong();
            } finally {
              submitting=false;
              const button=root.querySelector("[data-create-pass]");
              if (button) button.disabled=stickers.length!==STICKER_REQUIRED_COUNT;
            }
            return;
          }
          try { await submitCloud(username,pin,true,stickers); }
          finally { const button=root.querySelector("[data-create-pass]"); if (button) button.disabled=stickers.length!==STICKER_REQUIRED_COUNT; }
          return;
        }
        const res = await createPawPassAccount({ username, pin, stickers });
        if (!res.ok) {
          if (res.error === "taken") {
            view = "signup-step1";
            paint();
          }
          return;
        }
        sfx.correct();
        createdPass = {
          username: res.username,
          pin,
          stickers: [...stickers],
          backupCode: res.backupCode,
        };
        ticketPinVisible=false;
        pinDigits=["","","",""];
        passCardSaved = false;
        switchAccount(res.username, { reset: true });
        savePendingAuth(res.username);
        view = "pass-ready";
        paint();
      });
    }

    if (view === "pass-ready" && createdPass) {
      root.querySelector("[data-toggle-ticket-pin]")?.addEventListener("click",()=>{
        sfx.tap();
        ticketPinVisible=!ticketPinVisible;
        const ticketLang=currentLang();
        root.querySelectorAll("[data-ticket-pin-digit]").forEach((digit,index)=>{
          digit.textContent=ticketPinVisible ? createdPass.pin[index] : "•";
          digit.setAttribute("aria-label",ticketPinVisible ? (ticketLang==="tl" ? `Digit ${index+1} ng PIN` : `PIN digit ${index+1}`) : (ticketLang==="tl" ? "Nakatagong digit ng PIN" : "Hidden PIN digit"));
        });
        const toggle=root.querySelector("[data-toggle-ticket-pin]");
        toggle?.setAttribute("aria-pressed",String(ticketPinVisible));
        if(toggle) toggle.textContent=t(ticketPinVisible ? "hidePin" : "showPin");
      });
      root.querySelector("[data-download-pass]")?.addEventListener("click", async () => {
        sfx.tap();
        await downloadPawPassPng({
          username: createdPass.username,
          pin: createdPass.pin,
          stickers: createdPass.stickers,
          backupCode: createdPass.backupCode,
          bannerBgSrc: img.pawpassNameBannerBg,
          stampSrc: img.pawpassStamp,
          recoveryLabel:t("backupCodeLabel"),
          privacyReminder:t(cloudMode ? "recoveryCodeKeepSafe" : "recoveryCardKeepSafe"),
          pinPrivacyLine:t("pawPassPngPinPrivacy"),
          pinRecoveryHint:t("pawPassPngForgotPin"),
        });
        passCardSaved = true;
        const btn = root.querySelector("[data-download-pass]");
        const lbl = root.querySelector("[data-download-label]");
        const ic = root.querySelector("[data-download-icon]");
        if (btn) btn.classList.add("is-saved");
        if (lbl) lbl.textContent = t("savedPassCardBtn");
        if (ic) {
          ic.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;
        }
      });

      root.querySelector("[data-start-adventure]")?.addEventListener("click", () => {
        sfx.tap();
        if (cloudMode && recoveryReset) {
          loginUsername=createdPass.username;
          loginDigits=["","","",""];
          recoveryReset=false;
          recoveryChallenge=null;
          clearTicketMemory();
          view="login";
          paint();
          return;
        }
        const createdUsername=createdPass.username;
        if (cloudMode) { clearTicketMemory(); navigate(recoveryNextRoute || "/setup"); return; }
        switchAccount(createdUsername, { reset: true });
        savePendingAuth(createdUsername);
        clearTicketMemory();
        navigate("/setup");
      });
    }

    if (view === "login") {
      const updateLoginBtn = () => {
        const btn = root.querySelector("[data-login-submit]");
        if (btn) btn.disabled = !(loginUsername.trim().length >= 2 && loginDigits.every((d) => /^\d$/.test(d)));
      };
      root.querySelector("#pp-login-user")?.addEventListener("input", (e) => {
        loginUsername = e.target.value;
        authFeedback = "";
        const fb = root.querySelector("[data-login-feedback]");
        if (fb) fb.classList.remove("is-visible");
        updateLoginBtn();
      });
      wirePinBoxes(loginDigits, () => {
        authFeedback = "";
        const fb = root.querySelector("[data-login-feedback]");
        if (fb) fb.classList.remove("is-visible");
        updateLoginBtn();
      });

      root.querySelector("[data-toggle-login-pin]")?.addEventListener("click", () => {
        sfx.tap();
        showLoginPin = !showLoginPin;
        root.querySelectorAll("[data-pin-box]").forEach((box) => {
          box.type = showLoginPin ? "text" : "password";
        });
        const btn = root.querySelector("[data-toggle-login-pin]");
        if (btn) {
          btn.setAttribute("aria-pressed", String(showLoginPin));
          btn.innerHTML = `${showLoginPin ? EyeIcon : EyeOffIcon}<span>${esc(showLoginPin ? t("hidePin") : t("showPin"))}</span>`;
        }
      });

      root.querySelector("[data-login-form]")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (cloudMode) { await submitCloud(loginUsername.trim(), loginDigits.join(""), false); return; }
        const res = await loginPawPass({ username: loginUsername, pin: loginDigits.join("") });
        if (!res.ok) {
          sfx.wrong();
          authFeedback = res.error === "locked" ? t("authLocked", { min: res.remainingMin || 15 }) : t("authMismatch");
          const fb = root.querySelector("[data-login-feedback]");
          if (fb) {
            fb.textContent = authFeedback;
            fb.classList.add("is-visible");
          }
          return;
        }
        sfx.correct();
        const loaded = switchAccount(res.username);
        savePendingAuth(res.username);
        if (loaded.profile) navigate("/home");
        else navigate("/setup");
      });

      root.querySelector("[data-open-recover]")?.addEventListener("click", () => {
        sfx.tap();
        recoverUsername = loginUsername;
        recoverStickers = [];
        recoverBackupCode = "";
        stickers=[];
        recoverFeedback = "";
        recoverMode = "stickers";
        recoveryChallenge=null;
        recoveryReset=false;
        view = "recover";
        paint();
      });
    }

    if (view === "recover") {
      const updateRecBtn = () => {
        const btn = root.querySelector("[data-recover-submit]");
        if (!btn) return;
        const okUser = recoverUsername.trim().length >= 2;
        const okProof = recoverMode === "backup" ? recoverBackupCode.trim().length >= 6 : recoverStickers.length === STICKER_REQUIRED_COUNT;
        btn.disabled = !(okUser && okProof);
      };

      root.querySelector("#pp-rec-user")?.addEventListener("input", (e) => {
        recoverUsername = e.target.value;
        updateRecBtn();
      });

      if (recoverMode === "stickers") {
        wireStickerPicker("[data-recover-sticker-zone]", recoverStickers, "[data-recover-submit]");
      } else {
        root.querySelector("#pp-rec-backup")?.addEventListener("input", (e) => {
          recoverBackupCode = e.target.value.toUpperCase();
          e.target.value = recoverBackupCode;
          updateRecBtn();
        });
      }

      root.querySelector("[data-toggle-recover-mode]")?.addEventListener("click", () => {
        sfx.tap();
        recoverMode = recoverMode === "stickers" ? "backup" : "stickers";
        recoverFeedback = "";
        paint();
      });

      root.querySelector("[data-recover-form]")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (typeof window !== "undefined") delete window.__pawfsleyRecoveryHandoff;
        if (cloudMode) {
          try {
            recoveryChallenge=await startRecovery(recoverUsername.trim());
            const result=await verifyRecoveryProof(recoverUsername.trim(),recoveryChallenge,recoverMode=== "backup" ? "code" : "stickers",
              recoverMode=== "backup" ? recoverBackupCode : recoverStickers);
            resetTargetUsername=result.username;
            resetDigits=["","","",""];
            recoveryPin="";
            recoveryReset=true;
            view="reset-pin";
            sfx.correct();
            paint();
          } catch (error) {
            sfx.wrong();
            recoverFeedback=error.status===429 ? t("authLocked",{min:15}) : t("authMismatch");
            paint();
          }
          return;
        }
        const res = await verifyRecovery({
          username: recoverUsername,
          stickers: recoverMode === "stickers" ? recoverStickers : undefined,
          backupCode: recoverMode === "backup" ? recoverBackupCode : undefined,
        });
        if (!res.ok) {
          sfx.wrong();
          recoverFeedback = res.error === "locked" ? t("authLocked", { min: res.remainingMin || 15 }) : t("authMismatch");
          const fb = root.querySelector("[data-recover-feedback]");
          if (fb) {
            fb.textContent = recoverFeedback;
            fb.classList.add("is-visible");
          }
          return;
        }
        sfx.correct();
        resetTargetUsername = res.username;
        resetDigits = ["", "", "", ""];
        view = "reset-pin";
        paint();
      });
    }

    if (view === "reset-pin") {
      const updateResetBtn = () => {
        const btn = root.querySelector("[data-reset-submit]");
        if (btn) btn.disabled = !resetDigits.every((d) => /^\d$/.test(d));
      };
      wirePinBoxes(resetDigits, updateResetBtn);

      root.querySelector("[data-toggle-reset-pin]")?.addEventListener("click", () => {
        sfx.tap();
        showResetPin = !showResetPin;
        root.querySelectorAll("[data-pin-box]").forEach((box) => {
          box.type = showResetPin ? "text" : "password";
        });
        const btn = root.querySelector("[data-toggle-reset-pin]");
        if (btn) {
          btn.setAttribute("aria-pressed", String(showResetPin));
          btn.innerHTML = `${showResetPin ? EyeIcon : EyeOffIcon}<span>${esc(showResetPin ? t("showPin") : t("hidePin"))}</span>`;
        }
      });

      root.querySelector("[data-reset-form]")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (cloudMode) {
          recoveryPin=resetDigits.join("");
          if (!/^\d{4}$/.test(recoveryPin) || !recoveryChallenge) return;
          stickers=[];
          view="signup-step2";
          paint();
          return;
        }
        const res = await resetPawPassPin({ username: resetTargetUsername, newPin: resetDigits.join("") });
        if (!res.ok) return;
        sfx.correct();
        const loaded = switchAccount(res.username);
        savePendingAuth(res.username);
        if (loaded.profile) navigate("/home");
        else navigate("/setup");
      });
    }
  };

  signal?.addEventListener("abort",clearTicketMemory,{once:true});
  paint();
}

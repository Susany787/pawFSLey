import { bindAppShell, renderAppShell } from "../components/AppShell.js";
import { renderPlayerAvatar } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import {
  SECRET_STICKERS,
  downloadPawPassPng,
  formatPawPassRecoveryCode,
  getStickerById,
  unlockPawPassVault,
  upgradePawPassVault,
} from "../core/pawpass.js";
import { hrefFor, navigate } from "../core/router.js";
import { canResetProgress } from "../core/rules.js";
import { sfx } from "../core/sound.js";
import { api, cloudMode, getCardVault, startReauthentication, verifyReauthentication } from "../core/cloud-client.js";
import { savePreference, adventureEvent, hydrateCloudAccount, actions, getActiveAccount, getGame, logOutAccount } from "../core/store.js";
import { img } from "../data/assets.js";
import { BADGES, LEVELS } from "../data/content.js";
import { cloudMessage, currentLang, t } from "../data/i18n.js";
import { handoffToPawPassRecovery } from "./welcome.js";

const PAWPASS_MODAL_ID = "settings-pawpass-modal-portal";

const LOGOUT_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';

const CARD_ID_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="3"/><circle cx="8.5" cy="11.5" r="2"/><path d="M5.5 16c.6-1.5 1.8-2.2 3-2.2s2.4.7 3 2.2"/><line x1="14.5" y1="10" x2="18.5" y2="10"/><line x1="14.5" y1="14" x2="17.5" y2="14"/></svg>';

const DOWNLOAD_SVG =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>';

const HEADER_LOGO_IMG = `<img src="${esc(img.logo)}" alt="" class="pp-ticket-coin" aria-hidden="true" draggable="false" />`;

function renderSegmented({ label, value, options, attr }) {
  return `
    <div role="radiogroup" aria-label="${esc(label)}" class="settings-seg-group">
      ${options
        .map((o) => {
          const on = value === o.v;
          return `
            <button
              type="button"
              role="radio"
              aria-checked="${on}"
              ${attr}="${o.v}"
              class="settings-seg-btn ${on ? "is-active" : ""}"
            >
              ${o.icon || ""} <span>${esc(o.label)}</span>
            </button>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderPrefRow({ icon, title, note, controlHtml }) {
  return `
    <div class="settings-pref-row">
      <span class="settings-row-ico" aria-hidden="true">${icon}</span>
      <div class="settings-row-copy">
        <p class="settings-row-title">${esc(title)}</p>
        ${note ? `<p class="settings-row-note">${esc(note)}</p>` : ""}
      </div>
      ${controlHtml}
    </div>
  `;
}

function renderProfileCard(g) {
  if (!g.profile) return "";
  const isTl = currentLang() === "tl";
  const username = g.profile.username || getActiveAccount() || "";
  const levelsDone = g.completedLevels.length;
  const pct = Math.min(100, Math.round((levelsDone / LEVELS.length) * 100));
  const rankLabel =
    levelsDone >= LEVELS.length
      ? isTl
        ? "Parsley Rescuer"
        : "Parsley Rescuer"
      : levelsDone >= 5
        ? isTl
          ? "Trail Pathfinder"
          : "Trail Pathfinder"
        : isTl
          ? "Paw Trail Scout"
          : "Paw Trail Scout";

  return `
    <section class="settings-profile-card" aria-label="${esc(t("explorerAccount"))}">
      <div class="settings-pass-head">
        <div class="settings-pass-brand">
          ${HEADER_LOGO_IMG}
          <span>${esc(t("explorerAccount"))}</span>
        </div>
        ${username ? `<span class="settings-pass-handle-chip">@${esc(username)}</span>` : ""}
      </div>

      <div class="settings-pass-hero">
        <img src="${esc(img.pawpassNameBannerBg)}" alt="" class="settings-pass-hero-bg" aria-hidden="true" draggable="false" />

        <div class="settings-pass-id-row">
          <div class="settings-avatar-wrap">${renderPlayerAvatar(undefined, "width:100%;height:100%")}</div>
          <div class="settings-profile-info">
            <h2 class="settings-profile-name">${esc(g.profile.nickname)}</h2>
            <p class="settings-profile-role">${esc(t(g.profile.gender))} · ${esc(rankLabel)}</p>
          </div>
          <img src="${esc(img.pawpassStamp)}" alt="" class="settings-pass-stamp" aria-hidden="true" draggable="false" />
        </div>

        <div class="settings-pass-progress-box" aria-label="${esc(isTl ? "Progreso" : "Progress")}">
          <div class="settings-pass-progress-head">
            <span class="settings-pass-progress-label">${esc(isTl ? "Progreso sa Paw Trail" : "Paw Trail Progress")}</span>
            <div class="settings-pass-chips">
              <span class="settings-pass-chip is-levels">
                ${icons.map("size-3.5")}
                <strong class="tabular-nums">${levelsDone}/${LEVELS.length}</strong>
                <span>${esc(isTl ? "Antas" : "Levels")}</span>
              </span>
              <span class="settings-pass-chip is-badges">
                ${icons.award("size-3.5")}
                <strong class="tabular-nums">${g.badges.length}/${BADGES.length}</strong>
                <span>${esc(isTl ? "Badges" : "Badges")}</span>
              </span>
            </div>
          </div>
          <div class="settings-pass-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
            <span class="settings-pass-bar-fill" style="width:${Math.max(pct, levelsDone > 0 ? 10 : 4)}%"></span>
          </div>
        </div>
      </div>

      <div class="settings-pass-foot">
        <button type="button" data-open-pawpass class="cel-btn cel-btn--purple settings-view-pass-btn">
          ${CARD_ID_SVG}
          <span>${esc(t("viewPawPass"))}</span>
        </button>
      </div>
    </section>
  `;
}

function renderLogOutCard(g) {
  if (!g.profile) return "";
  return `
    <section class="settings-logout-card" aria-label="${esc(t("logOut"))}">
      <div class="settings-logout-copy-wrap">
        <span class="settings-logout-ico" aria-hidden="true">${LOGOUT_SVG}</span>
        <div class="settings-logout-copy">
          <p class="settings-logout-title">${esc(t("logOut"))}</p>
          <p class="settings-logout-note">${esc(t(cloudMode ? "cloudScope" : "logOutNote"))}</p>
        </div>
      </div>

      <button type="button" data-logout-btn class="settings-logout-btn">
        ${LOGOUT_SVG}
        <span>${esc(t("logOut"))}</span>
      </button>
    </section>
  `;
}

function renderVaultBanner({ title, closeLabel = "Close" }) {
  return `
    <div class="settings-vault-banner">
      <div class="settings-vault-brand">
        ${HEADER_LOGO_IMG}
        <span class="settings-vault-banner-title">${esc(title)}</span>
      </div>
      <button type="button" data-close-pass class="settings-vault-close" aria-label="${esc(closeLabel)}">
        ${icons.x("size-5")}
      </button>
    </div>
  `;
}

function renderVaultVerifyView({ g, username, digits, errorMsg, shake, isTl }) {
  const ready = digits.every((d) => /^\d$/.test(d));
  return `
    <div class="settings-vault-dialog settings-vault-dialog--verify animate-pop">
      ${renderVaultBanner({ title: isTl ? "PAW PASS VAULT" : "PAW PASS VAULT" })}
      <div class="settings-vault-body">
        <div class="settings-vault-identity">
          <div class="settings-vault-avatar-badge">
            <div class="settings-vault-avatar">${renderPlayerAvatar(undefined, "width:100%;height:100%")}</div>
            <span class="settings-vault-lock-pip" aria-hidden="true">${icons.lock("size-3.5")}</span>
          </div>
          <span class="settings-vault-handle">@${esc(username || g.profile.nickname)}</span>
        </div>

        <h2 class="settings-vault-title">${esc(isTl ? "Buksan ang Iyong Paw Pass" : "Unlock Your Paw Pass")}</h2>
        <p class="settings-vault-sub">
          ${esc(isTl ? "Ilagay ang iyong 4-digit secret code." : "Enter your 4-digit secret code to view and save.")}
        </p>

        <form data-verify-pass-form class="settings-verify-form">
          <div class="settings-pin-well ${shake ? "is-shaking" : ""}">
            <div class="settings-verify-pins" role="group" aria-label="4-digit secret code">
              ${digits
                .map(
                  (d, idx) => `
                    <input
                      type="password"
                      inputmode="numeric"
                      pattern="[0-9]*"
                      maxlength="1"
                      autocomplete="off"
                      data-verify-digit="${idx}"
                      value="${esc(d)}"
                      class="settings-verify-box ${d ? "is-filled" : ""}"
                      aria-label="Digit ${idx + 1}"
                    />
                  `,
                )
                .join("")}
            </div>
          </div>

          ${errorMsg ? `<p class="settings-verify-err" role="alert">${esc(errorMsg)}</p>` : ""}

          <div class="settings-vault-stack-actions">
            <button type="submit" data-verify-submit class="cel-btn cel-btn--purple settings-vault-primary" ${ready ? "" : "disabled"}>
              ${icons.lock("size-4")}
              <span>${esc(isTl ? "Buksan ang Paw Pass" : "Unlock Paw Pass")}</span>
            </button>
            <button type="button" data-forgot-vault-pin class="settings-vault-cancel-link">
              ${esc(isTl ? "Nakalimutan ang 4-digit code?" : "Forgot your 4-digit code?")}
            </button>
            <button type="button" data-close-pass class="settings-vault-cancel-link">
              ${esc(t("cancel"))}
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderVaultUpgradeView({ pickedStickers, errorMsg, isTl }) {
  const ready = pickedStickers.length === 3;
  return `
    <div class="settings-vault-dialog settings-vault-dialog--upgrade animate-pop">
      ${renderVaultBanner({ title: isTl ? "I-SAVE ANG PAW PASS" : "SAVE YOUR PAW PASS" })}
      <div class="settings-vault-body">
        <span class="settings-vault-verified-pill">
          ${icons.check("size-3.5")}
          <span>${esc(isTl ? "Tama ang 4-Digit Code!" : "4-Digit Code Verified")}</span>
        </span>

        <h2 class="settings-vault-title">${esc(isTl ? "Pumili ng 3 Sikretong Stickers" : "Pick 3 Secret Stickers")}</h2>
        <p class="settings-vault-sub">
          ${esc(
            isTl
              ? "Isang beses lang ito! Pumili ng 3 stickers para mabuo at ma-save ang iyong Paw Pass card."
              : "One-time setup! Pick 3 stickers to create and save your encrypted Paw Pass card.",
          )}
        </p>

        <div class="settings-upgrade-slots" aria-label="Selected stickers">
          ${[0, 1, 2]
            .map((slotIdx) => {
              const id = pickedStickers[slotIdx];
              const st = id ? getStickerById(id) : null;
              return `
                <button
                  type="button"
                  data-remove-sticker="${slotIdx}"
                  class="settings-upgrade-slot is-pick-${slotIdx + 1} ${st ? "is-filled" : ""}"
                  ${st ? "" : "disabled"}
                  aria-label="${st ? `Remove ${st.labelEn}` : `Slot ${slotIdx + 1}`}"
                >
                  <span class="settings-upgrade-slot-num">${slotIdx + 1}</span>
                  ${st ? `<span class="settings-upgrade-slot-svg">${st.svg}</span>` : `<span class="settings-upgrade-slot-empty">?</span>`}
                </button>
              `;
            })
            .join("")}
        </div>

        <div class="settings-upgrade-grid" role="group" aria-label="Sticker choices">
          ${SECRET_STICKERS.map(
            (st) => `
              <button type="button" data-pick-sticker="${esc(st.id)}" class="settings-upgrade-sticker" ${pickedStickers.length >= 3 ? "disabled" : ""}>
                <span class="settings-upgrade-sticker-svg">${st.svg}</span>
                <span class="settings-upgrade-sticker-lbl">${esc(isTl ? st.labelTl : st.labelEn)}</span>
              </button>
            `,
          ).join("")}
        </div>

        ${errorMsg ? `<p class="settings-verify-err" role="alert">${esc(errorMsg)}</p>` : ""}

        <div class="settings-vault-stack-actions">
          <button type="button" data-finish-upgrade class="cel-btn cel-btn--purple settings-vault-primary" ${ready ? "" : "disabled"}>
            ${icons.check("size-4")}
            <span>${esc(isTl ? "I-save at Tingnan ang Paw Pass" : "Save & View Paw Pass")}</span>
          </button>
          <button type="button" data-close-pass class="settings-vault-cancel-link">
            ${esc(t("cancel"))}
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderVaultTicketView({ unlockedPass, savedPng, isTl, pinVisible }) {
  return `
    <div class="settings-vault-dialog settings-vault-dialog--ticket animate-pop">
      ${renderVaultBanner({ title: isTl ? "ANG IYONG PAW PASS" : "YOUR PAW PASS CARD" })}
      <div class="settings-vault-body settings-vault-body--ticket">
        <article class="pp-ticket settings-pass-ticket" aria-label="${esc(t("passCardHeader"))}">
          <span class="pp-ticket-notch is-top" aria-hidden="true"></span>
          <span class="pp-ticket-notch is-bottom" aria-hidden="true"></span>

          <div class="pp-ticket-main">
            <div class="pp-ticket-header">
              <div class="pp-ticket-brand-group">
                ${HEADER_LOGO_IMG}
                <span class="pp-ticket-brand">${esc(t("passCardHeader"))}</span>
              </div>
              <span class="pp-ticket-pass-no">PASS #001</span>
            </div>

            <div class="pp-ticket-body">
              <div class="pp-pass-identity-banner">
                <img src="${esc(img.pawpassNameBannerBg)}" alt="" class="pp-banner-bg-img" aria-hidden="true" draggable="false" />
                <div class="pp-pass-identity-copy">
                  <span class="pp-pass-label">${isTl ? "PANGALAN NG EXPLORER" : "EXPLORER NAME"}</span>
                  <span class="pp-pass-username">${esc(unlockedPass.username)}</span>
                </div>
              </div>

              <div class="pp-pass-trays">
                <div class="pp-cred-tray">
                  <span class="pp-pass-label">${isTl ? "4-DIGIT NA CODE" : "4-DIGIT SECRET CODE"}</span>
                  <div class="pp-ticket-digits" aria-label="${isTl ? "Nakatago ang PIN" : "PIN hidden"}">${[0,1,2,3].map((index) => `<span class="pp-mini-digit" data-ticket-pin-digit aria-label="${pinVisible ? (isTl ? `Digit ${index+1} ng PIN` : `PIN digit ${index+1}`) : (isTl ? "Nakatagong digit ng PIN" : "Hidden PIN digit")}">${pinVisible ? esc(unlockedPass.pin[index]) : "&#8226;"}</span>`).join("")}</div>
                  <button type="button" data-toggle-ticket-pin class="pp-eye-pill pp-ticket-pin-toggle" aria-pressed="${pinVisible}">${esc(t(pinVisible ? "hidePin" : "showPin"))}</button>
                </div>

                <div class="pp-cred-tray">
                  <span class="pp-pass-label">${isTl ? "3 SIKRETONG STICKERS" : "3 SECRET STICKERS"}</span>
                  <div class="pp-ticket-stickers">
                    ${unlockedPass.stickers
                      .map((id, idx) => {
                        const st = getStickerById(id);
                        const pickNum = idx + 1;
                        return st
                          ? `<span class="pp-mini-sticker-badge is-pick-${pickNum}"><span class="pp-mini-sticker-num">${pickNum}</span><span class="pp-mini-sticker">${st.svg}</span></span>`
                          : "";
                      })
                      .join("")}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <aside class="pp-ticket-stub">
            <div class="pp-stub-header">
              <span class="pp-stub-title">BACKUP STUB</span>
            </div>
            <div class="pp-stub-body">
              <img src="${esc(img.pawpassStamp)}" alt="Official Paw Pass Explorer Club Stamp" class="pp-ticket-stamp-img" draggable="false" />
              <div class="pp-stub-code-group">
                <span class="pp-stub-label">${esc(t("backupCodeLabel"))}</span>
                <div class="pp-ticket-backup">${esc(formatPawPassRecoveryCode(unlockedPass.backupCode))}</div>
              </div>
              <p class="pp-stub-note">${esc(t(cloudMode ? "recoveryCodeKeepSafe" : "recoveryCardKeepSafe"))}</p>
            </div>
          </aside>
        </article>

        <div class="settings-pass-actions">
          <button type="button" data-close-pass class="qv-btn-secondary settings-pass-btn">
            <span>${esc(isTl ? "Isara" : "Close")}</span>
          </button>
          <button type="button" data-save-explorer-png class="pp-save-btn settings-pass-btn ${savedPng ? "is-saved" : ""}">
            <span class="pp-save-icon" data-save-ico>${savedPng ? icons.check("size-4") : DOWNLOAD_SVG}</span>
            <span data-save-lbl>${esc(savedPng ? t("savedPawPassPng") : t("savePawPassPng"))}</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function mountSettingsPage(root, signal) {
  let confirm = false;
  let activePawPassCleanup = null;

  const closePawPassModal = () => {
    document.getElementById(PAWPASS_MODAL_ID)?.remove();
    activePawPassCleanup?.();
    activePawPassCleanup=null;
  };

  const openPawPassModal = (g) => {
    if (!g.profile) return;
    closePawPassModal();
    const isTl = currentLang() === "tl";
    const username = g.profile.username || getActiveAccount() || "";
    let step = "verify";
    let digits = ["", "", "", ""];
    let verifiedPin = "";
    let pickedStickers = [];
    let errorMsg = "";
    let shake = false;
    let unlockedPass = null;
    let pinVisible = false;
    let savedPng = false;

    const portal = document.createElement("div");
    portal.id = PAWPASS_MODAL_ID;
    portal.className = "ooh-backdrop settings-pass-backdrop";
    portal.setAttribute("role", "dialog");
    portal.setAttribute("aria-modal", "true");
    portal.setAttribute("aria-label", t("explorerAccount"));
    document.body.appendChild(portal);

    const teardown = () => {
      unlockedPass = null;
      verifiedPin = "";
      digits = ["", "", "", ""];
      pickedStickers = [];
      pinVisible = false;
      document.getElementById(PAWPASS_MODAL_ID)?.remove();
      activePawPassCleanup=null;
    };
    activePawPassCleanup=teardown;

    const renderModalContent = () => {
      if (step === "verify") {
        portal.innerHTML = renderVaultVerifyView({ g, username, digits, errorMsg, shake, isTl });
        shake = false;

        const inputs = Array.from(portal.querySelectorAll("[data-verify-digit]"));
        const submitBtn = portal.querySelector("[data-verify-submit]");
        const syncSubmit = () => {
          if (submitBtn) submitBtn.disabled = !digits.every((d) => /^\d$/.test(d));
        };

        inputs.forEach((inp, idx) => {
          inp.addEventListener("input", () => {
            const cleaned = inp.value.replace(/\D/g, "").slice(-1);
            inp.value = cleaned;
            digits[idx] = cleaned;
            inp.classList.toggle("is-filled", Boolean(cleaned));
            errorMsg = "";
            syncSubmit();
            if (cleaned && idx < 3) inputs[idx + 1]?.focus();
          });
          inp.addEventListener("keydown", (e) => {
            if (e.key === "Backspace" && !inp.value && idx > 0) {
              digits[idx - 1] = "";
              inputs[idx - 1].value = "";
              inputs[idx - 1].classList.remove("is-filled");
              inputs[idx - 1].focus();
              syncSubmit();
            }
          });
          inp.addEventListener("paste", (e) => {
            const pasted = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 4);
            if (!pasted) return;
            e.preventDefault();
            for (let k = 0; k < 4; k += 1) {
              digits[k] = pasted[k] || "";
              if (inputs[k]) {
                inputs[k].value = digits[k];
                inputs[k].classList.toggle("is-filled", Boolean(digits[k]));
              }
            }
            inputs[Math.min(3, pasted.length)]?.focus();
            syncSubmit();
          });
        });

        inputs[0]?.focus();

        portal.querySelector("[data-verify-pass-form]")?.addEventListener("submit", async (e) => {
          e.preventDefault();
          const pin = digits.join("");
          if (!/^\d{4}$/.test(pin)) return;
          let res;
          try {
            res = cloudMode
              ? await (async()=>{
                  const challenge=await startReauthentication(username);
                  await verifyReauthentication(username,pin,challenge);
                  const vault=await getCardVault(username);
                  return vault ? {ok:true,username,pin,...vault,backupCode:vault.recoveryCode} : {ok:false,error:"no_vault"};
                })()
              : await unlockPawPassVault({ username, pin });
          } catch (error) {
            sfx.wrong();
            errorMsg=cloudMode ? cloudMessage(error) : (isTl ? "Subukan muli." : "Please try again.");
            digits=["","","",""];
            shake=true;
            renderModalContent();
            return;
          }
          if (res.ok) {
            sfx.correct();
            unlockedPass = res;
            step = "ticket";
            errorMsg = "";
            renderModalContent();
          } else if (res.error === "no_vault") {
            sfx.correct();
            verifiedPin = pin;
            pickedStickers = [];
            step = "upgrade";
            errorMsg = "";
            renderModalContent();
          } else {
            sfx.wrong();
            if (res.error === "locked") {
              errorMsg = t("authLocked", { min: res.remainingMin || 15 });
            } else {
              errorMsg = isTl
                ? `Subukan muli!${res.attemptsLeft ? ` May ${res.attemptsLeft} subok pa.` : ""}`
                : `Hmm, try again!${res.attemptsLeft ? ` ${res.attemptsLeft} ${res.attemptsLeft === 1 ? "try" : "tries"} left.` : ""}`;
            }
            digits = ["", "", "", ""];
            shake = true;
            renderModalContent();
          }
        });

        portal.querySelector("[data-forgot-vault-pin]")?.addEventListener("click", async (e) => {
          sfx.tap();
          e.currentTarget.disabled=true;
          digits=["","","",""];
          verifiedPin="";
          if (cloudMode) {
            try {
              await api("/sessions/current","DELETE",undefined,username);
            } catch (error) {
              if (error.status!==401) {
                errorMsg=cloudMessage(error);
                renderModalContent();
                return;
              }
            }
            hydrateCloudAccount(null);
          }
          handoffToPawPassRecovery(username);
          teardown();
          navigate("/");
        });
      } else if (step === "upgrade") {
        portal.innerHTML = renderVaultUpgradeView({ pickedStickers, errorMsg, isTl });

        portal.querySelectorAll("[data-pick-sticker]").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (pickedStickers.length >= 3) return;
            sfx.select();
            pickedStickers.push(btn.getAttribute("data-pick-sticker"));
            errorMsg = "";
            renderModalContent();
          });
        });

        portal.querySelectorAll("[data-remove-sticker]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.getAttribute("data-remove-sticker"));
            if (Number.isInteger(idx) && idx >= 0 && idx < pickedStickers.length) {
              sfx.tap();
              pickedStickers.splice(idx, 1);
              errorMsg = "";
              renderModalContent();
            }
          });
        });

        portal.querySelector("[data-finish-upgrade]")?.addEventListener("click", async () => {
          if (pickedStickers.length !== 3) return;
          let upgraded;
          try {
            upgraded = cloudMode
              ? await (async()=>{
                  const challenge=await startReauthentication(username);
                  const result=await verifyReauthentication(username,verifiedPin,challenge,pickedStickers);
                  return {ok:true,username, pin:verifiedPin, stickers:[...pickedStickers], backupCode:result.recoveryCode};
                })()
              : await upgradePawPassVault({username,pin:verifiedPin,stickers:pickedStickers});
          } catch (error) {
            sfx.wrong();
            errorMsg=cloudMode ? cloudMessage(error) : (isTl ? "Hindi ma-save ang Paw Pass. Subukan muli." : "Could not save your Paw Pass. Please try again.");
            renderModalContent();
            return;
          }
          if (upgraded.ok) {
            sfx.correct();
            unlockedPass = upgraded;
            verifiedPin = "";
            step = "ticket";
            errorMsg = "";
            renderModalContent();
          } else {
            sfx.wrong();
            errorMsg = isTl ? "Hindi ma-save ang Paw Pass. Subukan muli." : "Could not save your Paw Pass. Please try again.";
            renderModalContent();
          }
        });
      } else {
        portal.innerHTML = renderVaultTicketView({ unlockedPass, savedPng, isTl, pinVisible });

        portal.querySelector("[data-toggle-ticket-pin]")?.addEventListener("click", () => {
          sfx.tap();
          pinVisible=!pinVisible;
          portal.querySelectorAll("[data-ticket-pin-digit]").forEach((digit,index)=>{
            digit.textContent=pinVisible ? unlockedPass.pin[index] : "•";
            digit.setAttribute("aria-label",pinVisible ? (isTl ? `Digit ${index+1} ng PIN` : `PIN digit ${index+1}`) : (isTl ? "Nakatagong digit ng PIN" : "Hidden PIN digit"));
          });
          const tray=portal.querySelector(".pp-ticket-digits");
          tray?.setAttribute("aria-label",pinVisible ? (isTl ? "Nakikita ang PIN" : "PIN visible") : (isTl ? "Nakatago ang PIN" : "PIN hidden"));
          const toggle=portal.querySelector("[data-toggle-ticket-pin]");
          toggle?.setAttribute("aria-pressed",String(pinVisible));
          if(toggle) toggle.textContent=t(pinVisible ? "hidePin" : "showPin");
        });

        portal.querySelector("[data-save-explorer-png]")?.addEventListener("click", async () => {
          sfx.tap();
          await downloadPawPassPng({
            username: unlockedPass.username,
            pin: unlockedPass.pin,
            stickers: unlockedPass.stickers,
            backupCode: unlockedPass.backupCode,
            bannerBgSrc: img.pawpassNameBannerBg,
            stampSrc: img.pawpassStamp,
            recoveryLabel:t("backupCodeLabel"),
            privacyReminder:t(cloudMode ? "recoveryCodeKeepSafe" : "recoveryCardKeepSafe"),
            pinPrivacyLine:t("pawPassPngPinPrivacy"),
            pinRecoveryHint:t("pawPassPngForgotPin"),
          });
          savedPng = true;
          const saveBtn = portal.querySelector("[data-save-explorer-png]");
          const lbl = portal.querySelector("[data-save-lbl]");
          const ico = portal.querySelector("[data-save-ico]");
          if (saveBtn) saveBtn.classList.add("is-saved");
          if (lbl) lbl.textContent = t("savedPawPassPng");
          if (ico) ico.innerHTML = icons.check("size-4");
        });
      }

      portal.querySelectorAll("[data-close-pass]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sfx.tap();
          teardown();
        });
      });
    };

    portal.addEventListener("click", (e) => {
      if (e.target === portal) {
        sfx.tap();
        teardown();
      }
    });

    renderModalContent();
  };

  const paint = () => {
    const g = getGame();
    const lang = currentLang();
    const isTl = lang === "tl";
    const canReset = canResetProgress(g.completedLevels, LEVELS.length);

    const bodyHtml = `
      <div class="settings-stage">
        <div class="settings-dashboard">
          ${renderProfileCard(g)}

          <section class="settings-prefs-card" aria-label="${esc(t("preferencesGroup"))}">
            <p class="settings-group-label">${esc(t("preferencesGroup"))}</p>
            <div class="settings-prefs-list">
              ${renderPrefRow({
                icon: g.settings.sound ? icons.volume2("size-5") : icons.volumeX("size-5"),
                title: t("sound"),
                controlHtml: renderSegmented({
                  label: t("sound"),
                  value: g.settings.sound ? "on" : "off",
                  attr: "data-set-sound",
                  options: [
                    { v: "on", label: t("soundOn") },
                    { v: "off", label: t("soundOff") },
                  ],
                }),
              })}
              ${renderPrefRow({
                icon: icons.languages("size-5"),
                title: t("language"),
                note: t("languageNote"),
                controlHtml: renderSegmented({
                  label: t("language"),
                  value: lang,
                  attr: "data-set-lang",
                  options: [
                    { v: "en", label: "ENG" },
                    { v: "tl", label: "TAG" },
                  ],
                }),
              })}
            </div>
          </section>

          ${renderLogOutCard(g)}

          <section class="settings-reset-card" aria-label="${esc(t("resetProgress"))}">
            ${renderPrefRow({
              icon: icons.rotateCcw("size-5"),
              title: t("resetProgress"),
              note: canReset ? undefined : t("resetLocked"),
              controlHtml: `<button type="button" data-open-reset class="btn btn-flame settings-reset-btn" ${!canReset ? "disabled" : ""}>${esc(t("resetProgress"))}</button>`,
            })}
          </section>
        </div>

        <a href="${hrefFor("/help")}" class="settings-help-pill">
          ${icons.help("size-4")}
          <span>${esc(isTl ? "Kailangan ng tulong? Buksan ang Paano Maglaro" : "Need a quick refresher? Open How to Play")}</span>
        </a>
      </div>

      ${confirm ? `
        <div class="dialog-backdrop" data-reset-backdrop>
          <div class="dialog-card" style="border-color:var(--flame);max-width:30rem" role="dialog" aria-modal="true">
            <h2 class="font-display" style="font-size:1.5rem;font-weight:800;color:var(--ink)">${esc(t("resetProgress"))}</h2>
            <p style="margin-top:0.5rem;font-size:1rem;color:var(--ink-soft)">${esc(t("resetConfirm"))}</p>
            <div style="margin-top:1.25rem;display:flex;justify-content:flex-end;gap:0.5rem">
              <button type="button" data-cancel-reset class="btn btn-soft btn-lg">${esc(t("cancel"))}</button>
              <button type="button" data-confirm-reset class="btn btn-flame btn-lg">${esc(t("yesReset"))}</button>
            </div>
          </div>
        </div>
      ` : ""}
    `;

    root.innerHTML = renderAppShell({
      activeRoute: "/settings",
      title: esc(t("settingsTitle")),
      subtitle: isTl
        ? "Ayusin ang iyong Paw Pass, tunog, at wika."
        : "Manage your Paw Pass, sound, and language.",
      bodyHtml,
    });
    bindAppShell(root, paint);

    root.querySelector("[data-open-pawpass]")?.addEventListener("click", () => {
      sfx.tap();
      openPawPassModal(g);
    });
    root.querySelector("[data-logout-btn]")?.addEventListener("click", async (event) => {
      sfx.select();
      closePawPassModal();
      if (cloudMode) {
        const button = event.currentTarget;
        button.disabled = true;
        try { await api("/sessions/current", "DELETE", undefined, getActiveAccount()); }
        catch (error) {
          if (error.status !== 401) {
            root.querySelector(".settings-logout-note").textContent = cloudMessage(error);
            button.disabled = false;
            return;
          }
        }
        hydrateCloudAccount(null);
      } else logOutAccount();
      navigate("/");
    });
    root.querySelectorAll("[data-set-sound], [data-set-lang]").forEach(btn=>{
      btn.addEventListener("click",async()=>{
        const sound=btn.hasAttribute("data-set-sound");
        const value=sound ? btn.dataset.setSound==="on" : btn.dataset.setLang;
        const controls=root.querySelectorAll("[data-set-sound], [data-set-lang]");
        controls.forEach(control=>control.disabled=true);
        try {
          await savePreference(sound?"sound":"lang",value);
          if(signal.aborted) return;
          if(sound && value) sfx.toggle();
          paint();
        } catch(error){
          if(signal.aborted) return;
          controls.forEach(control=>control.disabled=false);
          let note=root.querySelector("[data-pref-error]");
          if(!note){note=document.createElement("p");note.dataset.prefError="";note.setAttribute("role","status");btn.parentElement.after(note);}
          note.textContent=cloudMessage(error);
        }
      });
    });
    root.querySelector("[data-open-reset]")?.addEventListener("click", () => {
      confirm = true;
      paint();
    });
    root.querySelector("[data-cancel-reset]")?.addEventListener("click", () => {
      confirm = false;
      paint();
    });
    let resetEvent;
    root.querySelector("[data-confirm-reset]")?.addEventListener("click", async event => {
      if(cloudMode){
        const button=event.currentTarget;
        button.disabled=true;
        try { await adventureEvent(LEVELS.length,"reset",resetEvent ??= crypto.randomUUID()); }
        catch(error){
          let note=button.parentElement.querySelector("[data-reset-error]");
          if(!note){note=document.createElement("p");note.dataset.resetError="";button.parentElement.append(note);}
          note.textContent=cloudMessage(error);button.disabled=false;return;
        }
      } else actions.resetProgress();
      confirm = false;
      paint();
    });
    root.querySelector("[data-reset-backdrop]")?.addEventListener("click", (e) => {
      if (e.target.hasAttribute("data-reset-backdrop")) {
        confirm = false;
        paint();
      }
    });
  };

  paint();
  signal?.addEventListener("abort", closePawPassModal);
}

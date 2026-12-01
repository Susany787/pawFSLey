import { renderPlayerAvatar } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { navigate } from "../core/router.js";
import { actions, getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { currentLang, t } from "../data/i18n.js";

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
    "M 46 276 C 46 196, 128 138, 210 138 C 292 138, 374 196, 374 276 C 374 329, 333 360, 282 360 C 252 360, 232 347, 210 347 C 188 347, 168 360, 138 360 C 87 360, 46 329, 46 276 Z";
  const innerCreamPath =
    "M 62 276 C 62 206, 136 153, 210 153 C 284 153, 358 206, 358 276 C 358 320, 323 345, 280 345 C 253 345, 233 333, 210 333 C 187 333, 167 345, 140 345 C 97 345, 62 320, 62 276 Z";
  const stitchPath =
    "M 76 275 C 76 214, 142 167, 210 167 C 278 167, 344 214, 344 275 C 344 310, 314 332, 278 332 C 254 332, 234 321, 210 321 C 186 321, 166 332, 142 332 C 106 332, 76 310, 76 275 Z";

  const iconSvg = isStart
    ? `<path class="paw-svg-icon" d="M 193 185 C 193 181 197.5 178.5 201 180.7 L 231 199.5 C 234.4 201.6 234.4 206.4 231 208.5 L 201 227.3 C 197.5 229.5 193 227 193 223 Z" />`
    : `<g class="paw-svg-icon">
         <circle cx="210" cy="193" r="15.5" />
         <path d="M 183 226 C 183 211 195 207 210 207 C 225 207 237 211 237 226 C 237 229 234.5 231 231 231 L 189 231 C 185.5 231 183 229 183 226 Z" />
       </g>`;

  const labelSvg = isStart
    ? lines.length === 1
      ? `<text x="210" y="281" class="paw-svg-text is-lg">${esc(lines[0])}</text>`
      : `<text x="210" y="266" class="paw-svg-text is-lg">${esc(lines[0])}</text>
         <text x="210" y="305" class="paw-svg-text is-lg">${esc(lines[1])}</text>`
    : lines.length === 2
      ? `<text x="210" y="267" class="paw-svg-text is-md">${esc(lines[0])}</text>
         <text x="210" y="298" class="paw-svg-text is-md">${esc(lines[1])}</text>`
      : `<text x="210" y="256" class="paw-svg-text is-sm">${esc(lines[0])}</text>
         <text x="210" y="284" class="paw-svg-text is-sm">${esc(lines[1])}</text>
         <text x="210" y="312" class="paw-svg-text is-sm">${esc(lines[2])}</text>`;

  return `
    <button
      type="button"
      ${actionAttr}
      data-sfx="${sfxCat}"
      class="paw-cta paw-cta--${kind}"
      aria-label="${esc(label)}"
    >
      <svg class="paw-cta-svg" viewBox="0 0 420 398" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Grounded contact shadow on the sandy trail -->
        <ellipse class="paw-ground-shadow" cx="210" cy="368" rx="158" ry="20" />

        <!-- Fixed 3D Extruded Base Lip (Stays planted on the sandy pad!) -->
        <g class="paw-base-group" transform="translate(0 18)">
          <ellipse class="paw-lip" cx="72" cy="148" rx="45" ry="47" transform="rotate(-14 72 148)" />
          <ellipse class="paw-lip" cx="154" cy="76" rx="49" ry="52" transform="rotate(-6 154 76)" />
          <ellipse class="paw-lip" cx="266" cy="76" rx="49" ry="52" transform="rotate(6 266 76)" />
          <ellipse class="paw-lip" cx="348" cy="148" rx="45" ry="47" transform="rotate(14 348 148)" />
          <path class="paw-lip" d="${mainPadPath}" />
        </g>

        <!-- Moving Tactile Top Cap (Lifts on Hover, Squashes down on Press!) -->
        <g class="paw-top-group">
          <ellipse class="paw-top-fill" cx="72" cy="148" rx="45" ry="47" transform="rotate(-14 72 148)" />
          <ellipse class="paw-top-fill" cx="154" cy="76" rx="49" ry="52" transform="rotate(-6 154 76)" />
          <ellipse class="paw-top-fill" cx="266" cy="76" rx="49" ry="52" transform="rotate(6 266 76)" />
          <ellipse class="paw-top-fill" cx="348" cy="148" rx="45" ry="47" transform="rotate(14 348 148)" />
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

const GoogleLogo = `
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
    <path fill="#4285F4" d="M21.4 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.5-2.2 3.2l3.4 2.6c2-1.8 2.7-4.6 2.7-8.1z" />
    <path fill="#FBBC05" d="M6 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3L2.6 7.1C1.9 8.6 1.5 10.2 1.5 12s.4 3.4 1.1 4.9L6 14.3z" />
    <path fill="#34A853" d="M12 21.8c2.6 0 4.9-.9 6.5-2.4l-3.4-2.6c-.9.6-2 1-3.1 1-2.4 0-4.4-1.6-5.1-3.8L3.5 16.6c1.6 3.1 4.8 5.2 8.5 5.2z" />
  </svg>
`;

function savePendingAuth(email, authMethod) {
  try {
    window.sessionStorage.setItem("pawfsley:draftAuth", JSON.stringify({ email, authMethod }));
  } catch {
    /* ignore storage limits */
  }
}

export function mountWelcomePage(root, signal) {
  let view = "welcome";
  let email = "";
  let password = "";

  const startSignup = (chosenEmail, method) => {
    savePendingAuth(chosenEmail, method);
    navigate("/setup");
  };

  const finishLogin = (chosenEmail, method) => {
    const g = getGame();
    if (!g.profile) {
      const fallback = chosenEmail.split("@")[0]?.slice(0, 14) || "Explorer";
      actions.setProfile({ mode: "together", gender: "girl", nickname: fallback, email: chosenEmail, authMethod: method });
    } else {
      actions.setProfile({ ...g.profile, email: chosenEmail || g.profile.email, authMethod: method });
    }
    navigate("/home");
  };

  const paint = () => {
    const g = getGame();
    const lang = currentLang();
    const returning = g.hydrated && !!g.profile;

    root.innerHTML = `
      <main class="landing-main paw-pattern ${view === "welcome" ? "is-welcome-stage" : ""}">
        ${view === "welcome" ? `
          <div class="welcome-hero-shell">
            <div class="welcome-topbar">
              <div class="welcome-topbar-actions">
                ${returning && g.profile ? `
                  <button type="button" data-go-returning class="welcome-returning-pill">
                    <span class="welcome-returning-ico" aria-hidden="true">${icons.sparkles("size-4")}</span>
                    <span>${esc(t("welcomeBack", { name: g.profile.nickname }))}</span>
                    <span class="welcome-returning-cta">${esc(t("continue"))}</span>
                  </button>
                ` : ""}
                <button type="button" data-lang-toggle class="lang-toggle" aria-label="Language">
                  <span class="${lang === "en" ? "is-on" : ""}">ENG</span>
                  <span class="${lang === "tl" ? "is-on" : ""}">TAG</span>
                </button>
              </div>
            </div>

            <section class="welcome-stage-wrap" aria-label="PawFSLey Welcome">
              <div class="welcome-stage">
                <img
                  class="welcome-bg-img"
                  src="${img.welcomeBg}"
                  alt="PawFSLey sunny meadow trail"
                  draggable="false"
                />

                <div class="welcome-hero-overlay">
                  <div class="welcome-logo-slot">
                    <img
                      class="welcome-hero-logo"
                      src="${img.logo}"
                      alt="PawFSLey"
                      draggable="false"
                    />
                  </div>

                  <div class="welcome-paw-layer">
                    ${renderPawCtaButton({
                      kind: "start",
                      actionAttr: "data-go-signup",
                      sfxCat: "primary",
                      label: t("getStarted"),
                    })}
                    ${renderPawCtaButton({
                      kind: "account",
                      actionAttr: "data-go-login",
                      sfxCat: "select",
                      label: t("haveAccount"),
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>
        ` : `
          <button type="button" data-lang-toggle class="lang-toggle" aria-label="Language">
            <span class="${lang === "en" ? "is-on" : ""}">ENG</span>
            <span class="${lang === "tl" ? "is-on" : ""}">TAG</span>
          </button>
        `}

        ${view === "signup" ? `
          <section class="auth-card animate-pop">
            <div style="margin-bottom:1rem;display:flex;align-items:center;justify-content:space-between">
              <button type="button" data-go-welcome style="display:inline-flex;align-items:center;gap:0.35rem;border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);padding:0.25rem 0.75rem;font-size:0.875rem;font-weight:700;color:var(--ink);cursor:pointer">
                ${icons.arrowLeft("size-4")} ${esc(t("back"))}
              </button>
              <span style="display:inline-flex;align-items:center;gap:0.25rem;border-radius:9999px;background:var(--butter);padding:0.25rem 0.75rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">
                ${icons.userPlus("size-3")} ${esc(t("getStarted"))}
              </span>
            </div>
            <h1 class="font-display" style="font-size:1.75rem;font-weight:800;color:var(--ink)">${esc(t("signUpTitle"))}</h1>
            <p style="margin-top:0.25rem;font-size:0.875rem;color:var(--ink-soft)">${esc(t("signUpSub"))}</p>

            <button type="button" data-google-signup class="btn btn-outline btn-lg w-full" style="margin-top:1.25rem">
              ${GoogleLogo} ${esc(t("continueGoogle"))}
            </button>
            <div style="margin:1rem 0;display:flex;align-items:center;gap:0.75rem;font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--ink-soft)">
              <span style="height:1px;flex:1;background:var(--border)"></span>${esc(t("orWithEmail"))}<span style="height:1px;flex:1;background:var(--border)"></span>
            </div>

            <form data-signup-form style="display:flex;flex-direction:column;gap:0.75rem">
              <div>
                <label for="su-email" style="display:block;margin-bottom:0.25rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">${esc(t("emailLabel"))}</label>
                <input id="su-email" type="email" required value="${esc(email)}" placeholder="name@example.com" class="auth-input" />
              </div>
              <div>
                <label for="su-pass" style="display:block;margin-bottom:0.25rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">${esc(t("passwordLabel"))}</label>
                <input id="su-pass" type="password" required minlength="4" value="${esc(password)}" placeholder="••••••" class="auth-input" />
              </div>
              <button type="submit" class="btn btn-brand btn-xl w-full" style="margin-top:0.5rem">
                ${icons.mail("size-5")} ${esc(t("createPassBtn"))}
              </button>
            </form>
          </section>
        ` : ""}

        ${view === "login" ? `
          <section class="auth-card animate-pop">
            <div style="margin-bottom:1rem;display:flex;align-items:center;justify-content:space-between">
              <button type="button" data-go-welcome style="display:inline-flex;align-items:center;gap:0.35rem;border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);padding:0.25rem 0.75rem;font-size:0.875rem;font-weight:700;color:var(--ink);cursor:pointer">
                ${icons.arrowLeft("size-4")} ${esc(t("back"))}
              </button>
              <span style="border-radius:9999px;background:var(--mint);padding:0.25rem 0.75rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--forest)">
                ${esc(t("haveAccount"))}
              </span>
            </div>
            <h1 class="font-display" style="font-size:1.75rem;font-weight:800;color:var(--ink)">${esc(t("logInTitle"))}</h1>
            <p style="margin-top:0.25rem;font-size:0.875rem;color:var(--ink-soft)">${esc(t("logInSub"))}</p>

            ${returning && g.profile ? `
              <button type="button" data-quick-login style="margin-top:1rem;display:flex;width:100%;align-items:center;gap:0.75rem;border-radius:1rem;border:2px solid color-mix(in oklab,var(--orange) 45%,transparent);background:var(--butter);padding:0.75rem;text-align:left;box-shadow:var(--shadow-chunky-sm);cursor:pointer">
                <div style="width:3rem;height:3rem;flex-shrink:0;border-radius:9999px;border:2px solid var(--snow);background:var(--surface);overflow:hidden">
                  ${renderPlayerAvatar(undefined, "width:100%;height:100%")}
                </div>
                <div style="min-width:0;flex:1">
                  <p class="font-display" style="font-size:1.125rem;font-weight:800;color:var(--ink)">${esc(g.profile.nickname)}</p>
                  <p style="font-size:0.75rem;font-weight:600;color:var(--brown)">${esc(g.profile.email || t("welcomeBack", { name: g.profile.nickname }))}</p>
                </div>
                <span style="border-radius:0.75rem;background:var(--brand);padding:0.375rem 0.75rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--brand-foreground)">${esc(t("continue"))}</span>
              </button>
            ` : ""}

            <button type="button" data-google-login class="btn btn-outline btn-lg w-full" style="margin-top:1rem">
              ${GoogleLogo} ${esc(t("continueGoogle"))}
            </button>
            <div style="margin:1rem 0;display:flex;align-items:center;gap:0.75rem;font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--ink-soft)">
              <span style="height:1px;flex:1;background:var(--border)"></span>${esc(t("orWithEmail"))}<span style="height:1px;flex:1;background:var(--border)"></span>
            </div>

            <form data-login-form style="display:flex;flex-direction:column;gap:0.75rem">
              <div>
                <label for="li-email" style="display:block;margin-bottom:0.25rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">${esc(t("emailLabel"))}</label>
                <input id="li-email" type="email" required value="${esc(email)}" placeholder="name@example.com" class="auth-input" />
              </div>
              <div>
                <label for="li-pass" style="display:block;margin-bottom:0.25rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink)">${esc(t("passwordLabel"))}</label>
                <input id="li-pass" type="password" required minlength="4" value="${esc(password)}" placeholder="••••••" class="auth-input" />
              </div>
              <button type="submit" class="btn btn-brand btn-xl w-full" style="margin-top:0.5rem">
                ${icons.play("size-5", true)} ${esc(t("logInBtn"))}
              </button>
            </form>
          </section>
        ` : ""}
      </main>
    `;

    root.querySelector("[data-lang-toggle]")?.addEventListener("click", () => {
      actions.setSettings({ lang: lang === "en" ? "tl" : "en" });
      paint();
    });
    root.querySelector("[data-go-signup]")?.addEventListener("click", () => {
      view = "signup";
      paint();
    });
    root.querySelector("[data-go-login]")?.addEventListener("click", () => {
      if (g.profile?.email) email = g.profile.email;
      view = "login";
      paint();
    });
    root.querySelector("[data-go-welcome]")?.addEventListener("click", () => {
      view = "welcome";
      paint();
    });
    root.querySelector("[data-go-returning]")?.addEventListener("click", () => navigate("/home"));
    root.querySelector("[data-quick-login]")?.addEventListener("click", () => navigate("/home"));

    root.querySelector("[data-google-signup]")?.addEventListener("click", () => startSignup("explorer@gmail.com", "google"));
    root.querySelector("[data-google-login]")?.addEventListener("click", () => finishLogin("explorer@gmail.com", "google"));

    root.querySelector("#su-email")?.addEventListener("input", (e) => {
      email = e.target.value;
    });
    root.querySelector("#su-pass")?.addEventListener("input", (e) => {
      password = e.target.value;
    });
    root.querySelector("#li-email")?.addEventListener("input", (e) => {
      email = e.target.value;
    });
    root.querySelector("#li-pass")?.addEventListener("input", (e) => {
      password = e.target.value;
    });

    root.querySelector("[data-signup-form]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      startSignup(email.trim(), "email");
    });
    root.querySelector("[data-login-form]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      finishLogin(email.trim(), "email");
    });

    if (view === "welcome") {
      const pawBtns = root.querySelectorAll(".paw-cta");
      pawBtns.forEach((b) => {
        b.addEventListener("pointerdown", () => b.classList.add("is-pressed"));
        const release = () => b.classList.remove("is-pressed");
        b.addEventListener("pointerup", release);
        b.addEventListener("pointerleave", release);
        b.addEventListener("pointercancel", release);
      });
    }
  };

  paint();
  signal?.addEventListener("abort", () => {});
}

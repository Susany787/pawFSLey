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

const PeekingParsleySvg = `
  <svg class="ob-parsley-peek" viewBox="0 0 260 128" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <!-- Left floppy fluffy ear -->
    <path d="M52 54 C26 58 18 82 28 97 C36 109 56 106 66 94" fill="#FFFDF7" stroke="#A68263" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
    <!-- Right floppy fluffy ear -->
    <path d="M208 54 C234 58 242 82 232 97 C224 109 204 106 194 94" fill="#FFFDF7" stroke="#A68263" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
    <!-- Fluffy cloud-like head -->
    <path d="M54 102 C46 86 48 64 62 50 C66 36 82 28 96 31 C106 16 122 12 130 12 C138 12 154 16 164 31 C178 28 194 36 198 50 C212 64 214 86 206 102 Z" fill="#FFFDF7" stroke="#A68263" stroke-width="4" stroke-linejoin="round" />
    <!-- Soft warm-cream cel shading along cheeks -->
    <path d="M58 96 C66 104 94 108 130 108 C166 108 194 104 202 96 C192 98 168 100 130 100 C92 100 68 98 58 96 Z" fill="#F3E7D4" />
    <!-- Rosy cheeks -->
    <ellipse cx="90" cy="79" rx="9" ry="5.5" fill="#FFBFD0" opacity="0.72" />
    <ellipse cx="170" cy="79" rx="9" ry="5.5" fill="#FFBFD0" opacity="0.72" />
    <!-- Happy curved squinting eyes (^ ^) -->
    <path d="M96 67 C99 59 109 59 112 67" stroke="#2D1C42" stroke-width="4.5" stroke-linecap="round" />
    <path d="M148 67 C151 59 161 59 164 67" stroke="#2D1C42" stroke-width="4.5" stroke-linecap="round" />
    <!-- Cute dark nose -->
    <ellipse cx="130" cy="74" rx="7.5" ry="5.2" fill="#2D1C42" />
    <!-- Smiling mouth & pink tongue -->
    <path d="M117 82 C121 88 127 87 130 82 C133 87 139 88 143 82" stroke="#2D1C42" stroke-width="3.6" stroke-linecap="round" fill="none" />
    <path d="M121 85 C121 98 139 98 139 85 Z" fill="#F25C78" stroke="#2D1C42" stroke-width="3.2" stroke-linejoin="round" />
    <!-- Left front paw gripping card rim -->
    <g>
      <path d="M56 102 C56 88 70 81 84 83 C98 85 106 94 105 106 C104 116 94 121 80 121 C64 121 56 114 56 102 Z" fill="#FFFDF7" stroke="#A68263" stroke-width="3.8" />
      <path d="M72 119 V109 M87 119 V109" stroke="#C5A383" stroke-width="3" stroke-linecap="round" />
    </g>
    <!-- Right front paw gripping card rim -->
    <g>
      <path d="M204 102 C204 88 190 81 176 83 C162 85 154 94 155 106 C156 116 166 121 180 121 C196 121 204 114 204 102 Z" fill="#FFFDF7" stroke="#A68263" stroke-width="3.8" />
      <path d="M188 119 V109 M173 119 V109" stroke="#C5A383" stroke-width="3" stroke-linecap="round" />
    </g>
  </svg>
`;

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
          <div class="ob-shell">
            <div class="ob-panel paw-pattern">
              <div class="ob-topbar">
                <button type="button" data-go-welcome class="qv-btn-secondary ob-back-pill">
                  ${icons.arrowLeft("size-5")} <span>${esc(t("back"))}</span>
                </button>
                <button type="button" data-lang-toggle class="lang-toggle ob-lang-toggle" aria-label="Language">
                  <span class="${lang === "en" ? "is-on" : ""}">ENG</span>
                  <span class="${lang === "tl" ? "is-on" : ""}">TAG</span>
                </button>
              </div>

              <div class="ob-auth-stage">
                ${view === "signup" ? `
                  <section class="ob-auth-card animate-pop">
                    <div class="ob-parsley-wrap">${PeekingParsleySvg}</div>
                    <h1 class="ob-auth-title">${esc(t("signUpTitle"))}</h1>
                    <p class="ob-auth-sub">${esc(t("signUpSub"))}</p>

                    <button type="button" data-google-signup class="ob-google-btn">
                      ${GoogleLogo} <span>${esc(t("continueGoogle"))}</span>
                    </button>

                    <div class="ob-auth-divider"><span>${esc(t("orWithEmail"))}</span></div>

                    <form data-signup-form class="ob-auth-form">
                      <div class="ob-field">
                        <label for="su-email" class="ob-field-label">${esc(t("emailLabel"))}</label>
                        <input id="su-email" type="email" required value="${esc(email)}" placeholder="name@example.com" class="ob-input" />
                      </div>
                      <div class="ob-field">
                        <label for="su-pass" class="ob-field-label">${esc(t("passwordLabel"))}</label>
                        <input id="su-pass" type="password" required minlength="4" value="${esc(password)}" placeholder="••••••" class="ob-input" />
                      </div>
                      <button type="submit" class="cel-btn cel-btn--purple ob-submit-btn">
                        <span>${esc(t("createPassBtn"))}</span> ${icons.arrowRight("size-5")}
                      </button>
                    </form>

                    <p class="ob-auth-switch">
                      ${esc(t("alreadyHaveAccountPrompt"))}
                      <button type="button" data-switch-login class="ob-inline-link">${esc(t("logInLink"))}</button>
                    </p>
                  </section>
                ` : `
                  <section class="ob-auth-card animate-pop">
                    <div class="ob-parsley-wrap">${PeekingParsleySvg}</div>
                    <h1 class="ob-auth-title">${esc(t("logInTitle"))}</h1>
                    <p class="ob-auth-sub">${esc(t("logInSub"))}</p>

                    ${returning && g.profile ? `
                      <button type="button" data-quick-login class="ob-quick-ticket">
                        <div class="ob-quick-avatar">
                          ${renderPlayerAvatar(undefined, "width:100%;height:100%")}
                        </div>
                        <div class="ob-quick-copy">
                          <strong class="ob-quick-name">${esc(g.profile.nickname)}</strong>
                          <span class="ob-quick-email">${esc(g.profile.email || t("welcomeBack", { name: g.profile.nickname }))}</span>
                        </div>
                        <span class="ob-quick-go">${esc(t("continue"))} ${icons.arrowRight("size-4")}</span>
                      </button>
                    ` : ""}

                    <button type="button" data-google-login class="ob-google-btn">
                      ${GoogleLogo} <span>${esc(t("continueGoogle"))}</span>
                    </button>

                    <div class="ob-auth-divider"><span>${esc(t("orWithEmail"))}</span></div>

                    <form data-login-form class="ob-auth-form">
                      <div class="ob-field">
                        <label for="li-email" class="ob-field-label">${esc(t("emailLabel"))}</label>
                        <input id="li-email" type="email" required value="${esc(email)}" placeholder="name@example.com" class="ob-input" />
                      </div>
                      <div class="ob-field">
                        <label for="li-pass" class="ob-field-label">${esc(t("passwordLabel"))}</label>
                        <input id="li-pass" type="password" required minlength="4" value="${esc(password)}" placeholder="••••••" class="ob-input" />
                      </div>
                      <button type="submit" class="cel-btn cel-btn--purple ob-submit-btn">
                        <span>${esc(t("logInBtn"))}</span> ${icons.arrowRight("size-5")}
                      </button>
                    </form>

                    <p class="ob-auth-switch">
                      ${esc(t("newHerePrompt"))}
                      <button type="button" data-switch-signup class="ob-inline-link">${esc(t("signUpLink"))}</button>
                    </p>
                  </section>
                `}
              </div>
            </div>
          </div>
        `}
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
    root.querySelector("[data-switch-login]")?.addEventListener("click", () => {
      if (g.profile?.email) email = g.profile.email;
      view = "login";
      paint();
    });
    root.querySelector("[data-switch-signup]")?.addEventListener("click", () => {
      view = "signup";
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

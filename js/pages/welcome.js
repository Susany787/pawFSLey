import { renderWavingParsley } from "../components/WavingParsley.js";
import { renderPlayerAvatar } from "../components/UiWidgets.js";
import { icons } from "../components/icons.js";
import { esc } from "../core/html.js";
import { navigate } from "../core/router.js";
import { actions, getGame } from "../core/store.js";
import { img } from "../data/assets.js";
import { currentLang, t } from "../data/i18n.js";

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
  let dogPeek = { key: 0, side: "right", bottomPct: 16, visible: false };
  let dogTimer = 0;

  const scheduleDog = () => {
    window.clearTimeout(dogTimer);
    if (signal.aborted || view !== "welcome") return;
    if (!dogPeek.visible) {
      const delay = dogPeek.key === 0 ? 250 : 2600;
      dogTimer = window.setTimeout(() => {
        if (signal.aborted || view !== "welcome") return;
        dogPeek = {
          key: dogPeek.key + 1,
          side: Math.random() < 0.5 ? "left" : "right",
          bottomPct: Math.round(12 + Math.random() * 24),
          visible: true,
        };
        paintDog();
        scheduleDog();
      }, delay);
    } else {
      dogTimer = window.setTimeout(() => {
        if (signal.aborted) return;
        dogPeek = { ...dogPeek, visible: false };
        paintDog();
        scheduleDog();
      }, 4550);
    }
  };

  const paintDog = () => {
    const slot = root.querySelector("[data-dog-slot]");
    if (!slot) return;
    if (view !== "welcome") {
      slot.innerHTML = "";
      return;
    }
    if (dogPeek.visible) {
      slot.innerHTML = `
        <div class="parsley-peek-wrap ${dogPeek.side === "right" ? "is-right" : "is-left"}" style="bottom:${dogPeek.bottomPct}%" aria-live="polite">
          <div class="parsley-speech animate-speech-pop ${dogPeek.side === "right" ? "is-right" : "is-left"}">
            <p class="font-display" style="font-size:0.875rem;font-weight:800;color:var(--ink)">🐾 ${esc(t("dogHello"))}</p>
          </div>
          <div class="parsley-mascot-box ${dogPeek.side === "right" ? "animate-parsley-right" : "animate-parsley-left"}" style="transform-origin:${dogPeek.side === "right" ? "bottom right" : "bottom left"}">
            ${renderWavingParsley(dogPeek.side === "left" ? "flip-x" : "")}
          </div>
        </div>
      `;
    } else {
      slot.innerHTML = `
        <button type="button" data-peek-now style="position:fixed;bottom:1rem;right:1rem;z-index:20;display:inline-flex;align-items:center;gap:0.375rem;border-radius:9999px;border:2px solid color-mix(in oklab,var(--orange) 45%,transparent);background:var(--butter);padding:0.5rem 0.875rem;font-size:0.75rem;font-weight:800;color:var(--ink);box-shadow:var(--shadow-chunky-sm);cursor:pointer" title="Peek Parsley">
          <span style="color:var(--heart-ink);display:flex">${icons.paw("size-4")}</span> Say Hi to Parsley!
        </button>
      `;
      slot.querySelector("[data-peek-now]")?.addEventListener("click", () => {
        window.clearTimeout(dogTimer);
        dogPeek = {
          key: dogPeek.key + 1,
          side: dogPeek.side === "right" ? "left" : "right",
          bottomPct: Math.round(14 + Math.random() * 22),
          visible: true,
        };
        paintDog();
        scheduleDog();
      });
    }
  };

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
      <main class="landing-main paw-pattern">
        <button type="button" data-lang-toggle class="lang-toggle" aria-label="Language">
          <span class="${lang === "en" ? "is-on" : ""}">ENG</span>
          <span class="${lang === "tl" ? "is-on" : ""}">TAG</span>
        </button>

        ${view === "welcome" ? `
          <div class="animate-pop" style="display:flex;width:100%;max-width:32rem;flex-direction:column;align-items:center">
            <div class="landing-logo-wrap">
              <img src="${img.logo}" alt="PawFSLey" class="animate-bob" />
            </div>
            <span style="margin-top:1.25rem;border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);padding:0.25rem 0.875rem;font-size:0.75rem;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:var(--ink)">
              Ages 7–11 · Filipino Sign Language
            </span>
            <h1 class="font-display" style="margin-top:0.75rem;font-size:2.75rem;font-weight:800;letter-spacing:-0.02em;color:var(--ink)">
              An FSL Adventure
            </h1>
            <p style="margin-top:0.65rem;max-width:26rem;font-size:1.05rem;font-weight:500;color:var(--ink-soft)">${esc(t("tagline"))}</p>

            <div style="margin-top:1.75rem;display:flex;width:100%;max-width:24rem;flex-direction:column;gap:0.75rem">
              <button type="button" data-go-signup class="btn btn-brand btn-jumbo w-full" autofocus>
                ${icons.play("size-6", true)} ${esc(t("getStarted"))}
              </button>
              <button type="button" data-go-login class="btn btn-soft btn-xl w-full" style="font-size:1rem">
                ${esc(t("haveAccount"))}
              </button>
            </div>

            ${returning && g.profile ? `
              <button type="button" data-go-returning style="margin-top:1rem;display:inline-flex;align-items:center;gap:0.5rem;border-radius:9999px;border:1px solid var(--lavender);background:var(--lavender-soft);padding:0.4rem 1rem;font-size:0.875rem;font-weight:600;color:var(--ink);cursor:pointer">
                <span style="color:var(--brand);display:flex">${icons.sparkles("size-4")}</span>
                ${esc(t("welcomeBack", { name: g.profile.nickname }))} · <span style="font-weight:800;color:var(--brand);text-decoration:underline">${esc(t("continue"))}</span>
              </button>
            ` : ""}
          </div>
        ` : ""}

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

        <div data-dog-slot></div>
      </main>
    `;

    root.querySelector("[data-lang-toggle]")?.addEventListener("click", () => {
      actions.setSettings({ lang: lang === "en" ? "tl" : "en" });
      paint();
    });
    root.querySelector("[data-go-signup]")?.addEventListener("click", () => {
      view = "signup";
      dogPeek.visible = false;
      paint();
    });
    root.querySelector("[data-go-login]")?.addEventListener("click", () => {
      if (g.profile?.email) email = g.profile.email;
      view = "login";
      dogPeek.visible = false;
      paint();
    });
    root.querySelector("[data-go-welcome]")?.addEventListener("click", () => {
      view = "welcome";
      paint();
      scheduleDog();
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

    paintDog();
  };

  paint();
  scheduleDog();
  signal.addEventListener("abort", () => window.clearTimeout(dogTimer));
}

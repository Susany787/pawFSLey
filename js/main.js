import { closeHeartPopoverOnOutsideClick, updateHeartCountdownInDom } from "./components/HeartPill.js";
import { renderHttpErrorCard } from "./components/HttpErrorCard.js";
import { resolveHttpError } from "./core/error-status.js";
import { currentRoute, matchRoute, navigate, subscribeRoute } from "./core/router.js";
import { installButtonSounds } from "./core/sound.js";
import { cloudTest, api } from "./core/cloud-client.js";
import { load, hydrateCloudAccount, getActiveAccount, subscribe, waitForCloudSync, retryCloudCheckpoint } from "./core/store.js";
import { cloudMessage } from "./data/i18n.js";
import { mountBadgesPage } from "./pages/badges.js";
import { mountHelpPage } from "./pages/help.js";
import { mountHomePage } from "./pages/home.js";
import { mountLevelPage } from "./pages/level.js";
import { mountLibraryBookPage } from "./pages/libraryBook.js";
import { mountLibraryIndexPage } from "./pages/libraryIndex.js";
import { mountMapPage } from "./pages/map.js";
import { mountPracticeIndexPage } from "./pages/practiceIndex.js";
import { mountPracticeModePage } from "./pages/practiceMode.js";
import { mountSettingsPage } from "./pages/settings.js";
import { mountSetupPage } from "./pages/setup.js";
import { mountWelcomePage } from "./pages/welcome.js";

const appEl = document.getElementById("app");
let routeAc = null;
let currentPageController = null;

function requireProfile(g) {
  if (!g.profile) {
    navigate("/");
    return false;
  }
  return true;
}

function renderNotFound(path) {
  appEl.innerHTML = `
    <div class="paw-bg" style="display:flex;min-height:100vh;align-items:center;justify-content:center;padding:2.5rem 1rem">
      ${renderHttpErrorCard({
        code: 404,
        path,
        detail: "No matching route was found for this URL.",
        homeHref: "/",
        homeLabel: "Go Home",
      })}
    </div>
  `;
}

function renderCrash(error, retry = renderCurrentRoute) {
  const { code, detail } = resolveHttpError(error);
  appEl.innerHTML = `
    <div class="paw-bg" style="display:flex;min-height:100vh;align-items:center;justify-content:center;padding:2.5rem 1rem">
      ${renderHttpErrorCard({
        code,
        path: currentRoute(),
        detail,
        hasRetry: true,
        retryAttr: "data-global-retry",
        homeHref: "/",
        homeLabel: "Go Home",
      })}
    </div>
  `;
  appEl.querySelector("[data-global-retry]")?.addEventListener("click", retry);
}

async function renderCurrentRoute() {
  routeAc?.abort();
  routeAc = new AbortController();
  currentPageController = null;

  const g = load();
  const path = currentRoute();
  const { name, params } = matchRoute(path);

  try {
    if (name === "welcome") {
      if (cloudTest && getActiveAccount()) navigate(g.profile ? "/home" : "/setup");
      else mountWelcomePage(appEl, routeAc.signal);
    } else if (name === "setup") {
      if (cloudTest && !getActiveAccount()) navigate("/");
      else if (cloudTest && g.profile) navigate("/home");
      else mountSetupPage(appEl, routeAc.signal);
    } else if (name === "home") {
      if (requireProfile(g)) mountHomePage(appEl, routeAc.signal);
    } else if (name === "map") {
      if (requireProfile(g)) mountMapPage(appEl);
    } else if (name === "level") {
      if (requireProfile(g)) {
        const signal = routeAc.signal;
        if (cloudTest) {
          const showSaveError = error => {
            if (signal.aborted) return;
            routeAc.abort();
            currentPageController=null;
            appEl.innerHTML=renderHttpErrorCard({code:error.status || 503,message:cloudMessage(error),
              hasRetry:true,retryAttr:"data-checkpoint-retry"});
            const retry=appEl.querySelector("[data-checkpoint-retry]");
            retry.onclick=async () => {
              retry.disabled=true;
              try { await retryCloudCheckpoint(); }
              catch {}
              if (retry.isConnected) renderCurrentRoute();
            };
          };
          const unsub=subscribe(state=>{ if (state.checkpointError) showSaveError(state.checkpointError); });
          signal.addEventListener("abort",unsub,{once:true});
          try { await waitForCloudSync(); }
          catch (error) { showSaveError(error); return; }
          if (signal.aborted) return;
        }
        let run;
        if (cloudTest && Number(params.levelId) === 1) {
          try { run = await api("/me/runs", "POST", {kind: "level", levelId: 1}, g.profile.username); }
          catch (error) { if (!signal.aborted) throw error; }
        }
        if (!signal.aborted) currentPageController = mountLevelPage(appEl, params.levelId, signal, run);
      }
    } else if (name === "practiceIndex") {
      if (requireProfile(g)) mountPracticeIndexPage(appEl);
    } else if (name === "practiceMode") {
      if (requireProfile(g)) mountPracticeModePage(appEl, params.mode, routeAc.signal);
    } else if (name === "libraryIndex") {
      if (requireProfile(g)) mountLibraryIndexPage(appEl);
    } else if (name === "libraryBook") {
      if (requireProfile(g)) mountLibraryBookPage(appEl, params.levelId, routeAc.signal);
    } else if (name === "badges") {
      if (requireProfile(g)) mountBadgesPage(appEl);
    } else if (name === "settings") {
      if (requireProfile(g)) mountSettingsPage(appEl, routeAc.signal);
    } else if (name === "help") {
      if (requireProfile(g)) mountHelpPage(appEl);
    } else {
      renderNotFound(path);
    }
  } catch (err) {
    console.error(err);
    renderCrash(err);
  }
}

document.addEventListener("pointerdown", (e) => {
  closeHeartPopoverOnOutsideClick(e.target, renderCurrentRoute);
});

window.setInterval(() => {
  const refilled = updateHeartCountdownInDom();
  if (refilled) {
    if (currentPageController?.onHeartRefill) currentPageController.onHeartRefill();
    else renderCurrentRoute();
  }
}, 1000);

async function start() {
  if (cloudTest) {
    try { hydrateCloudAccount(await api("/me")); }
    catch (error) {
      if (error.status === 401) hydrateCloudAccount(null);
      else {
        renderCrash(new Error("Cloud session unavailable. Retry to reconnect."), start);
        return;
      }
    }
  } else load();
  subscribeRoute(renderCurrentRoute);
  installButtonSounds();
  renderCurrentRoute();
}
await start();

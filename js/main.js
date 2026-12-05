import { closeHeartPopoverOnOutsideClick, updateHeartCountdownInDom } from "./components/HeartPill.js";
import { renderHttpErrorCard } from "./components/HttpErrorCard.js";
import { resolveHttpError } from "./core/error-status.js";
import { currentRoute, matchRoute, navigate, subscribeRoute } from "./core/router.js";
import { installButtonSounds } from "./core/sound.js";
import { load } from "./core/store.js";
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

function renderCrash(error) {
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
  appEl.querySelector("[data-global-retry]")?.addEventListener("click", renderCurrentRoute);
}

function renderCurrentRoute() {
  routeAc?.abort();
  routeAc = new AbortController();
  currentPageController = null;

  const g = load();
  const path = currentRoute();
  const { name, params } = matchRoute(path);

  try {
    if (name === "welcome") {
      mountWelcomePage(appEl, routeAc.signal);
    } else if (name === "setup") {
      mountSetupPage(appEl, routeAc.signal);
    } else if (name === "home") {
      if (requireProfile(g)) mountHomePage(appEl, routeAc.signal);
    } else if (name === "map") {
      if (requireProfile(g)) mountMapPage(appEl);
    } else if (name === "level") {
      if (requireProfile(g)) currentPageController = mountLevelPage(appEl, params.levelId, routeAc.signal);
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
      if (requireProfile(g)) mountSettingsPage(appEl);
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

subscribeRoute(renderCurrentRoute);
installButtonSounds();
load();
renderCurrentRoute();

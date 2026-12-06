import { api, authenticate } from "../core/cloud-client.js";
import { esc } from "../core/html.js";
import { LEVELS } from "../data/content.js";
import { COMIC_PANELS } from "../data/comicPanels.js";

const root = document.getElementById("app");
root.innerHTML = `<main class="paw-bg"><section class="gp-docked-phase">
  <h1>Cloud Paw Pass demo</h1>
  <p>Disposable accounts work in this browser only. Clearing site data removes your sign-in key. Use a made-up name.</p>
  <div data-view></div><p role="status" aria-live="polite"></p>
  <a href="./">Return to PawFSLey</a></section></main>`;
const view = root.querySelector("[data-view]");
const status = root.querySelector("[role=status]");
let pendingEvent;
let busy = false;
const messages = {
  credentials_rejected: "Check your username and PIN on the browser used to enroll.",
  device_missing: "Use the browser that enrolled this account.",
  username_taken: "Choose another demo username.",
  try_later: "Too many attempts. Try again in 15 minutes.",
  stale_checkpoint: "This checkpoint changed in another tab. Refresh to resume.",
};
function action(task) {
  return async event => {
    event?.preventDefault();
    if (busy) return;
    busy = true;
    view.inert = true;
    status.textContent = "";
    try { await task(event); }
    catch (err) {
      if (err.status === 401 && err.message === "sign_in_required") signedOut();
      status.textContent = messages[err.message] || "Request unsuccessful. Retry or refresh to check the saved state.";
    } finally { busy = false; view.inert = false; }
  };
}
function signedOut() {
  pendingEvent = null;
  view.innerHTML = `<form><label>Demo username <input name="username" required pattern="[a-zA-Z0-9_\\-]{2,16}" maxlength="16" autocomplete="off"></label>
    <label>Four-digit PIN <input name="pin" required type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off"></label>
    <button class="cel-btn cel-btn--purple">Sign in</button>
    <button value="enroll" class="cel-btn cel-btn--green">Create disposable account</button></form>`;
  view.querySelector("form").onsubmit = action(async e => {
    const form = e.target;
    const {username,pin} = form.elements;
    const digits = pin.value;
    pin.value = "";
    await authenticate(username.value,digits,e.submitter?.value === "enroll");
    await showAccount();
  });
}
async function showAccount() {
  const {username,profile,run} = await api("/me");
  view.innerHTML = `<p>Signed in as <strong>${esc(username)}</strong></p><div data-stage></div>
    <button data-logout class="qv-btn-secondary">Sign out</button>`;
  view.querySelector("[data-logout]").onclick = action(async () => {
    await api("/sessions/current","DELETE");
    signedOut();
    status.textContent = "Signed out.";
  });
  const stage = view.querySelector("[data-stage]");
  if (!profile) {
    stage.innerHTML = `<form><label>Player nickname <input name="nickname" maxlength="16" required></label>
      <label>Story avatar <select name="gender"><option value="girl">Girl</option><option value="boy">Boy</option></select></label>
      <button class="cel-btn cel-btn--purple">Save profile</button></form>`;
    stage.querySelector("form").onsubmit = action(async e => {
      const {nickname,gender} = e.target.elements;
      await api("/me/profile","PATCH",{nickname:nickname.value,gender:gender.value});
      await showAccount();
    });
    return;
  }
  if (!run) {
    stage.innerHTML = '<button class="cel-btn cel-btn--green">Start Level 1 story</button>';
    stage.querySelector("button").onclick = action(async () => {
      await api("/me/runs","POST",{kind:"level",levelId:1});
      await showAccount();
    });
    return;
  }
  const src = LEVELS[0].flow[0].slides[0].images[profile.gender];
  const panel = COMIC_PANELS["level-01/"+profile.gender+"/p1-1"][run.page];
  const limit = (panel.zoom-1)*50;
  const dy = Math.max(-limit,Math.min(limit,(50-panel.cy)*panel.zoom));
  stage.innerHTML = `<h2>Level 1 · ${esc(profile.nickname)}</h2><div class="ob-prologue-frame">
    <div class="comic-viewport ob-prologue-viewport"><img data-comic-media src="${esc(src)}" alt="Level 1 story panel ${run.page+1}"
    style="transform:translate(${(50-panel.cx)*panel.zoom}%, ${dy}%) scale(${panel.zoom})"></div></div>
    <p>Story panel ${run.page+1} · Saved revision ${run.revision}</p>`;
  if (run.page === 0) {
    stage.insertAdjacentHTML("beforeend",'<button class="cel-btn cel-btn--purple">Next story panel</button>');
    stage.querySelector("button").onclick = action(async () => {
      pendingEvent ??= crypto.randomUUID();
      await api("/me/runs/"+run.id+"/events","POST",{eventId:pendingEvent,revision:run.revision,type:"advanceStory"});
      await showAccount();
      pendingEvent = null;
    });
  }
}
await action(async () => {
  try { await showAccount(); }
  catch (error) { if (error.status === 401) signedOut(); else throw error; }
})();

import { LEVELS } from "../js/data/content.js";
import { makeQuestion } from "../js/core/questions.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createReadStream, existsSync, statSync } from "node:fs";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { Readable } from "node:stream";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes, randomInt } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { createDemoServer } from "../scripts/phase2a-demo.mjs";
import { openDemoDatabase } from "../scripts/phase2a-sqlite.mjs";
import productionWorker from "../worker/media.js";
import { SECURITY_HEADERS } from "../js/core/security.js";

const browser = [process.env.PAW_TEST_BROWSER,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/chromium", "/usr/bin/google-chrome",
].find(file => file && existsSync(file));

function redact(value) {
  return String(value ?? "")
    .replace(/PAW(?:[-\s]*[A-Z0-9]{4}){4}/gi,"[redacted-recovery-code]")
    .replace(/\b\d{4}\b/g,"[redacted-number]")
    .replace(/\b(?:Bearer\s+)?[A-Za-z0-9_-]{32,}\b/g,"[redacted-secret]")
    .replace(/\b[0-9a-f]{40,}\b/gi,"[redacted-key]");
}

function redactDiagnostic(value) {
  if (typeof value === "string") return redact(value);
  if (Array.isArray(value)) return value.map(redactDiagnostic);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,redactDiagnostic(item)]));
  return value;
}

async function until(check, description) {
  const deadline = Date.now() + 15000;
  do {
    if (await check()) return;
    await delay(70);
  } while (Date.now() < deadline);
  throw new Error("Timed out waiting for "+description);
}

function createProductionPreviewServer(env) {
  const assetRoot = resolve(fileURLToPath(new URL("../dist/cloudflare-production/", import.meta.url)));
  globalThis.FixedLengthStream ??= class extends TransformStream {
    constructor(length) {
      let written = 0;
      super({
        transform(chunk, controller) {
          written += chunk.byteLength;
          if (written > length) throw new Error("Asset stream exceeded its declared range length");
          controller.enqueue(chunk);
        },
        flush() {
          if (written !== length) throw new Error("Asset stream ended before its declared range length");
        },
      });
    }
  };
  const mime = new Map([[".html","text/html; charset=utf-8"],[".css","text/css; charset=utf-8"],
    [".js","application/javascript; charset=utf-8"],[".json","application/json; charset=utf-8"],
    [".svg","image/svg+xml"],[".png","image/png"],[".jpg","image/jpeg"],[".jpeg","image/jpeg"],
    [".webp","image/webp"],[".gif","image/gif"],[".mp4","video/mp4"],[".webm","video/webm"],[".ico","image/x-icon"]]);
  const ASSETS = {
    async fetch(request) {
      const url = new URL(request.url);
      let file = resolve(assetRoot, decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html");
      if (file !== assetRoot && !file.startsWith(assetRoot + sep)) return new Response(null, {status:403});
      if (!existsSync(file) || !statSync(file).isFile()) {
        if (url.pathname.includes(".")) return new Response("Not Found", {status:404});
        file = join(assetRoot, "index.html");
      }
      const headers = new Headers(SECURITY_HEADERS);
      headers.set("Content-Type", mime.get(extname(file).toLowerCase()) || "application/octet-stream");
      headers.set("Content-Length", String(statSync(file).size));
      headers.set("Cache-Control", /\.(?:html|css|js)$/i.test(file) ? "no-store" : "public, max-age=86400");
      return new Response(request.method === "HEAD" ? null : Readable.toWeb(createReadStream(file)), {headers});
    },
  };

  let failNextMe = false, failureTriggered = false, injectedFailureStatus = null;
  const apiResponses=[];
  const server = http.createServer(async (req,res) => {
    const host = "localhost:" + req.socket.localPort;
    if (req.headers.host !== host || !req.url.startsWith("/") || req.url.startsWith("//")) {
      res.writeHead(403).end();
      return;
    }
    try {
      const headers = new Headers(req.headers);
      headers.delete("CF-Connecting-IP");
      const hasBody = !["GET","HEAD"].includes(req.method);
      const request = new Request("http://" + host + req.url, {method:req.method,headers,
        ...(hasBody ? {body:Readable.toWeb(req),duplex:"half"} : {})});
      const pathname = new URL(request.url).pathname;
      const requestEnv = {...env,ASSETS};
      if (failNextMe && pathname === "/api/v1/me") {
        failNextMe = false;
        failureTriggered = true;
        requestEnv.DB = null;
      }
      const response = await productionWorker.fetch(request, requestEnv);
      if (pathname.startsWith("/api/")) {
        apiResponses.push({method:req.method,path:pathname,status:response.status,simulatedFailure:failureTriggered && !requestEnv.DB});
        if (apiResponses.length>250) apiResponses.shift();
      }
      if (pathname === "/api/v1/me" && !requestEnv.DB) injectedFailureStatus = response.status;
      res.writeHead(response.status,Object.fromEntries(response.headers));
      if (!response.body) res.end();
      else Readable.fromWeb(response.body).pipe(res);
    } catch {
      res.writeHead(500,{"Cache-Control":"no-store"}).end();
    }
  });
  server.failNextMe = () => { failNextMe = true; };
  server.getInjectedFailureStatus = () => injectedFailureStatus;
  server.getDiagnostics = () => ({failureScheduled:failNextMe,failureTriggered,injectedFailureStatus,apiResponses:[...apiResponses]});
  return server;
}

async function launch(t, production = false) {
  const profile = await mkdtemp(join(tmpdir(),"paw-ui-test-"));
  const db = openDemoDatabase(production ? join(profile,"production.sqlite") : ":memory:");
  if (production) {
    assert.equal(db.sqlite.prepare("PRAGMA user_version").get().user_version, 9);
    assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM accounts").get().n, 0);
  }
  const env = {DB:db,AUTH_PEPPER:randomBytes(32).toString("hex")};
  const server = production ? createProductionPreviewServer(env) : createDemoServer(env);
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  const origin = "http://localhost:"+server.address().port;
  const chrome = spawn(browser,["--headless","--no-first-run","--disable-background-networking",
    "--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
  let ws;
  t.after(async () => {
    ws?.close();
    if (chrome.exitCode === null && chrome.signalCode === null) {
      const exited = once(chrome,"exit");
      chrome.kill();
      await exited;
    }
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    db.sqlite.close();
    await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  });

  let port;
  await until(async () => {
    try { port=(await readFile(join(profile,"DevToolsActivePort"),"utf8")).split("\n")[0]; }
    catch { return false; }
    return port;
  },"Chrome startup");
  const pages = await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
  let page=pages.find(p=>p.type==="page");
  let id=0;
  let lastNavigation=null;
  const requests=new Map();
  const browserEvents=[];
  const requestPaths=new Map();
  const pushEvent=event=>{browserEvents.push(event);if(browserEvents.length>300)browserEvents.shift();};
  async function connectPage(target) {
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await once(ws,'open');
    ws.onmessage=({data}) => {
      const msg=JSON.parse(data);
      if (msg.method === "Network.requestWillBeSent") {
        const request=msg.params.request;
        let path="[unavailable]";
        try { path=new URL(request.url).pathname; } catch {}
        requestPaths.set(msg.params.requestId,{path,method:request.method});
      } else if (msg.method === "Network.responseReceived") {
        const item=requestPaths.get(msg.params.requestId);
        if (item?.path.startsWith("/api/")) pushEvent({type:"api-response",...item,status:msg.params.response.status});
      } else if (msg.method === "Network.loadingFailed") {
        const item=requestPaths.get(msg.params.requestId);
        pushEvent({type:"network-failure",...(item||{}),error:redact(msg.params.errorText)});
      } else if (msg.method === "Runtime.exceptionThrown") {
        pushEvent({type:"javascript-exception",text:redact(msg.params.exceptionDetails?.text || msg.params.exceptionDetails?.exception?.description)});
      } else if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
        pushEvent({type:"console-error",text:redact(msg.params.entry.text)});
      } else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
        pushEvent({type:"console-error",text:redact(msg.params.args?.map(arg=>arg.value ?? arg.description ?? "").join(" "))});
      }
      if (!requests.has(msg.id)) return;
      requests.get(msg.id)(msg);
      requests.delete(msg.id);
    };
  }
  await connectPage(page);
  const command=(method,params={})=>new Promise(resolve=>{
    requests.set(++id,resolve);
    ws.send(JSON.stringify({id,method,params}));
  });
  await command("Network.enable");
  await command("Runtime.enable");
  await command("Log.enable");
  async function evaluate(expression) {
    const {result,error}=await command("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if (error || result.exceptionDetails) throw new Error("Browser evaluation failed: "+(error?.message || result?.exceptionDetails?.exception?.description));
    return result.result.value;
  }
  async function open(path) {
    const targetUrl=new URL(path,origin).href;
    lastNavigation={requested:path,targetUrl,actual:null,readyState:null};
    const navigation=await command("Page.navigate",{url:targetUrl});
    if(navigation.error||navigation.result?.errorText)throw new Error("Browser navigation failed: "+(navigation.error?.message||navigation.result.errorText));
    try {
      await until(()=>evaluate("location.href === "+JSON.stringify(targetUrl)+" && document.readyState !== 'loading'"),"navigation to "+targetUrl);
      lastNavigation.completed=true;
    } catch(error) {
      lastNavigation.actual=await evaluate("location.href").catch(()=>"[unavailable]");
      lastNavigation.readyState=await evaluate("document.readyState").catch(()=>"[unavailable]");
      throw new Error("Navigation did not reach "+targetUrl+"; browser is at "+lastNavigation.actual+" ("+lastNavigation.readyState+")",{cause:error});
    }
  }
  async function reopen(path) {
    const {result,error}=await command("Target.createTarget",{url:"about:blank"});
    if(error||!result?.targetId)throw new Error("Could not create browser tab: "+(error?.message||"missing target id"));
    let target;
    await until(async()=>{
      const targets=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
      target=targets.find(item=>item.id===result.targetId&&item.type==="page"&&item.webSocketDebuggerUrl);
      return Boolean(target);
    },"new browser tab target");
    const previous=page.id;
    page=target;
    ws.close();
    await connectPage(page);
    await command("Target.closeTarget",{targetId:previous});
    await open(path);
  }
  async function visible(selector) {
    await until(()=>evaluate(`(() => {
      const el=document.querySelector(${JSON.stringify(selector)});
      if(!el?.isConnected)return false;
      const rect=el.getBoundingClientRect(),style=getComputedStyle(el);
      return rect.width>0&&rect.height>0&&style.display!=="none"&&style.visibility!=="hidden";
    })()`),"visible "+selector);
  }
  async function click(selector) {
    await visible(selector);
    await evaluate("document.querySelector("+JSON.stringify(selector)+").click()");
  }
  async function captureDiagnostics(error) {
    let diagnostics={error:redact(error?.stack || error?.message || error),browser:null,server:server.getDiagnostics?.()||null,navigation:lastNavigation};
    try {
      diagnostics.browser=await evaluate(`(() => {
        const visible=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=="hidden"&&s.display!=="none"};
        const text=(document.body?.innerText||"").slice(0,12000);
        const nodes=[...document.querySelectorAll("body *")].filter(visible).slice(0,250).map(el=>({tag:el.tagName.toLowerCase(),id:el.id||"",className:typeof el.className==="string"?el.className:"",role:el.getAttribute("role"),attrs:[...el.attributes].filter(a=>a.name.startsWith("data-")||a.name.startsWith("aria-")).map(a=>[a.name,a.name.includes("secret")||a.name.includes("token")?"[redacted]":a.value]).slice(0,12)}));
        const url=new URL(location.href);for(const key of url.searchParams.keys())url.searchParams.set(key,"[redacted]");
        return {url:url.origin+url.pathname+url.search+url.hash,readyState:document.readyState,title:document.title,text,nodes,
          states:{errorCard:!!document.querySelector(".status-card"),globalRetry:!!document.querySelector("[data-global-retry]"),welcome:!!document.querySelector("[data-open-signup],.welcome-screen,.pp-auth-card"),loading:!!document.querySelector('[aria-busy="true"],.loading,.spinner')},
          apiFailureState:document.querySelector(".status-card")?.innerText||null};
      })()`);
    } catch (captureError) { diagnostics.browserCaptureError=redact(captureError.message); }
    diagnostics=redactDiagnostic({...diagnostics,browserEvents});
    const artifactDir=join(process.cwd(),"test-results");
    await mkdir(artifactDir,{recursive:true});
    const prefix="production-browser-"+Date.now();
    try {
      await evaluate(`(() => {
        for(const el of document.querySelectorAll("input,textarea,[data-pin-box],[class*='recovery'],[class*='pp-ready-wrap'],[data-recovery-code]")){
          if("value" in el)el.value="";
          if(el.matches("[data-pin-box]"))el.textContent="";
          if(el.matches("[class*='recovery'],[data-recovery-code]"))el.textContent="[redacted]";
          el.style.filter="blur(12px)";
        }
      })()`);
      const shot=await command("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
      if(shot.result?.data) await writeFile(join(artifactDir,prefix+".png"),Buffer.from(shot.result.data,"base64"));
    } catch (captureError) { diagnostics.screenshotError=redact(captureError.message); }
    await writeFile(join(artifactDir,prefix+".json"),JSON.stringify(diagnostics,null,2),{mode:0o600});
    return artifactDir;
  }
  const download=await command("Browser.setDownloadBehavior",{behavior:"allow",downloadPath:profile});
  if (download.error) await command("Page.setDownloadBehavior",{behavior:"allow",downloadPath:profile});
  return {command,evaluate,open,reopen,visible,click,db,profile,captureDiagnostics,
    failNextApi:server.failNextMe || (()=>{}), getInjectedFailureStatus:server.getInjectedFailureStatus || (()=>null)};
}

async function runCloudUiIntegration(t, production = false) {
  const {command,evaluate,open,reopen,visible,click,db,profile,captureDiagnostics,failNextApi,getInjectedFailureStatus}=await launch(t,production);
  try {
  const cloud=production ? "" : "/?cloud-test=1";
  const pin=String(randomInt(10000)).padStart(4,"0");
  await open("/");
  if (production) {
    assert.equal(await evaluate("location.search"), "");
    assert.equal(await evaluate("import('./js/core/cloud-client.js').then(m=>m.cloudMode)"), true);
    assert.equal(await evaluate("fetch('/api/v1/me').then(r=>r.status)"), 401);
  }
  await evaluate(`(async()=>{
    const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
    const vaultKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const publicKey=await crypto.subtle.exportKey('jwk',pair.publicKey);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},vaultKey,new TextEncoder().encode('legacy-v2-vault'));
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('pawfsley-cloud-demo-device',2);
      request.onupgradeneeded=()=>{request.result.createObjectStore('keys');request.result.createObjectStore('vaults')};
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(['keys','vaults'],'readwrite');
      tx.objectStore('keys').put({deviceId:'legacy-device',privateKey:pair.privateKey,publicKey},'ecdsa:upgrade-check');
      tx.objectStore('keys').put(vaultKey,'aes:upgrade-check');tx.objectStore('vaults').put({iv,ciphertext},'upgrade-check');
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    });
    db.close();
  })()`);
  async function credentials(userSelector,pinValue=pin) {
    const login=userSelector.includes("login");
    const inputReady=()=>evaluate(`(() => {
      const el=document.querySelector(${JSON.stringify(userSelector)});
      if(!el?.isConnected)return false;
      const rect=el.getBoundingClientRect(),style=getComputedStyle(el);
      const shown=node=>{const box=node.getBoundingClientRect(),css=getComputedStyle(node);return box.width>0&&box.height>0&&css.display!=="none"&&css.visibility!=="hidden"};
      const pins=[...document.querySelectorAll("[data-pin-box]")];
      return shown(el)&&pins.length===4&&pins.every(shown);
    })()`);
    if(!await inputReady()) {
      const opener=login?"[data-open-login]":"[data-open-signup]";
      await visible(opener);
      await click(opener);
    }
    await until(inputReady,"visible "+(login?"login":"registration")+" credentials");
    await evaluate(`{
      const user=document.querySelector(${JSON.stringify(userSelector)});
      const boxes=[...document.querySelectorAll("[data-pin-box]")];
      if(!user||boxes.length!==4)throw new Error("Credential form closed before entry");
      user.value="DemoBird"; user.dispatchEvent(new Event("input"));
      boxes.forEach((box,i)=>{
        box.value=${JSON.stringify(pinValue)}[i]; box.dispatchEvent(new Event("input"));
      });
    }`);
  }
  async function waitForPassDownload(expectedCount) {
    await until(async()=> (await readdir(profile)).filter(name=>name.startsWith("pawfsley-pass-demobird")&&name.endsWith(".png")).length>=expectedCount,
      "downloaded Paw Pass PNG");
  }
  const layout=()=>evaluate(`(() => {
    const form=document.querySelector(".pp-auth-card");
    const button=form.querySelector('[type=submit]');
    const style=getComputedStyle(button);
    return [form.clientWidth,button.clientWidth,style.fontFamily,style.backgroundColor,
      document.querySelector("#pp-signup-user").clientWidth,document.documentElement.scrollWidth<=innerWidth];
  })()`);
  for (const [width,height] of [[1366,768],[390,844]]) {
    await command("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<500});
    await open("/"); await click("[data-open-signup]");
    const baseline=await layout();
    await open(production ? "/?cloud-test=1&cloud-demo=1&mode=local" : cloud); await click("[data-open-signup]");
    assert.deepEqual(await layout(),baseline);
    assert.equal(baseline.at(-1),true);
    if (production) {
      assert.equal(await evaluate("import('./js/core/cloud-client.js').then(m=>m.cloudMode)"),true);
      assert.doesNotMatch(await evaluate("document.body.innerText"),/Cloud Paw Pass demo/);
      assert.equal(await evaluate("import('./js/core/router.js').then(m=>m.hrefFor('/home'))"),"#/home");
    }
  }
  db.sqlite.prepare("INSERT INTO accounts(id,username,verifier) VALUES (?,?,?)").run("test-available-demo","DemoBird","0".repeat(64));
  db.sqlite.prepare("INSERT INTO accounts(id,username,verifier) VALUES (?,?,?)").run("test-available-old","OlderName","1".repeat(64));
  await evaluate(`{
    const input=document.querySelector('#pp-signup-user');input.value='DemoBird';input.dispatchEvent(new Event('input'));
    document.querySelectorAll('[data-pin-box]').forEach((box,i)=>{box.value=${JSON.stringify(pin)}[i];box.dispatchEvent(new Event('input'))});
  }`);
  await until(()=>evaluate("document.querySelector('[data-user-feedback]')?.textContent.includes('already taken')"),"server-backed duplicate username message");
  assert.equal(await evaluate("document.querySelector('[data-step1-next]').disabled"),true);
  await evaluate(`{
    const real=window.fetch.bind(window);
    window.fetch=async(url,opts)=>{
      if(String(url).endsWith('/accounts/availability') && JSON.parse(opts.body).username==='OlderName')
        await new Promise(resolve=>setTimeout(resolve,900));
      return real(url,opts);
    };
    const input=document.querySelector('#pp-signup-user');input.value='OlderName';input.dispatchEvent(new Event('input'));
    setTimeout(()=>{input.value='NewerName';input.dispatchEvent(new Event('input'))},400);
  }`);
  await until(()=>evaluate("document.querySelector('[data-user-feedback]')?.textContent.includes('Awesome name!')"),"newest username availability response");
  await delay(700);
  assert.match(await evaluate("document.querySelector('[data-user-feedback]').textContent"),/Awesome name/);
  assert.equal(await evaluate("document.querySelector('[data-step1-next]').disabled"),false);
  db.sqlite.prepare("DELETE FROM accounts WHERE id IN (?,?)").run("test-available-demo","test-available-old");
  await evaluate(`(async()=>{
    const {createPawPassAccount}=await import("./js/core/pawpass.js");
    const result=await createPawPassAccount({username:"DemoBird",pin:"1234",stickers:["mango","sun","star"]});
    if (!result.ok) throw Error("fixture");
    localStorage.setItem("pawfsley:active-user-v1","demobird");
    localStorage.setItem("pawfsley:v1:demobird",JSON.stringify({profile:{nickname:"Local",gender:"girl",username:"DemoBird",mode:"together"},hearts:3,learnedSigns:["dog"],levelProgress:{1:{storyPage:1,storyFurthest:1}},settings:{sound:false,lang:"en"}}));
    sessionStorage.setItem("pawfsley:draftAuth","local-draft");
    sessionStorage.setItem("pawfsley:mapReplayStart","1");
    localStorage.setItem("pawfsley:seenStages","[1,2,3]");
  })()`);
  const storageDigest=(expectFreshTab=false)=>evaluate(`(async()=>{
    const data=[Object.entries(localStorage).sort(),${expectFreshTab ? "[]" : "Object.entries(sessionStorage).sort()"}];
    return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(data))))).join(".");
  })()`);
  const before=await storageDigest();
  const afterReopen=await storageDigest(true);
  if (production) {
    failNextApi();
    await command("Page.reload");
    await until(()=>getInjectedFailureStatus()===503,"production API failure response");
    await visible("[data-global-retry]");
    assert.equal(await evaluate("document.querySelector('.status-card')?.textContent.includes('Cloud session unavailable')"),true);
    assert.equal(await storageDigest(),before);
    await click("[data-global-retry]");
    await visible("[data-open-signup]");
    assert.equal(await storageDigest(),before);
    await click("[data-open-signup]");
    await visible("#pp-signup-user");
  }
  await credentials("#pp-signup-user");
  await until(()=>evaluate("!document.querySelector('[data-step1-next]').disabled"),"server-confirmed available username");
  await click("[data-step1-next]");
  for (const sticker of ["mango","mango","star"]) await click(`[data-pick-sticker="${sticker}"]`);
  await evaluate(`{
    window.registrationAttempts=0; const real=window.fetch.bind(window);
    window.fetch=async(url,opts)=>{
      if(String(url).endsWith('/accounts')) {
        window.registrationAttempts++;
        const response=await real(url,opts);
        if(window.registrationAttempts===1) throw new TypeError('response lost after server commit');
        return response;
      }
      return real(url,opts);
    };
  }`);
  await click("[data-create-pass]");
  await until(()=>evaluate("document.querySelector('[data-cloud-feedback]')?.textContent.includes('could not be confirmed')"),"ambiguous registration response");
  await until(()=>evaluate("!document.querySelector('[data-create-pass]').disabled"),"safe registration retry ready");
  assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM accounts WHERE username='DemoBird'").get().n,1);
  const firstVerifier=db.sqlite.prepare("SELECT recovery_verifier FROM accounts WHERE username='DemoBird'").get().recovery_verifier;
  await click("[data-create-pass]");
  await visible(".pp-ready-wrap");
  const upgradeCheck=JSON.parse(await evaluate(`(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('pawfsley-cloud-demo-device');
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const [device,vaultKey,vault]=await Promise.all([
      new Promise((resolve,reject)=>{const r=db.transaction('keys').objectStore('keys').get('ecdsa:upgrade-check');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)}),
      new Promise((resolve,reject)=>{const r=db.transaction('keys').objectStore('keys').get('aes:upgrade-check');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)}),
      new Promise((resolve,reject)=>{const r=db.transaction('vaults').objectStore('vaults').get('upgrade-check');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
    ]);
    const plaintext=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:vault.iv},vaultKey,vault.ciphertext));
    const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},device.privateKey,new TextEncoder().encode('preserved'));
    const result={version:db.version,stores:[...db.objectStoreNames].sort(),deviceId:device.deviceId,signatureBytes:signature.byteLength,plaintext};
    db.close();return JSON.stringify(result);
  })()`));
  assert.deepEqual(upgradeCheck,{version:3,stores:["keys","progress-events","vaults"],deviceId:"legacy-device",signatureBytes:64,plaintext:"legacy-v2-vault"});
  assert.equal(await evaluate("window.registrationAttempts"),2);
  assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM accounts WHERE username='DemoBird'").get().n,1);
  assert.equal(db.sqlite.prepare("SELECT recovery_verifier FROM accounts WHERE username='DemoBird'").get().recovery_verifier,firstVerifier);
  assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth"),true);
  let currentRecoveryCode=await evaluate("document.querySelector('.pp-ticket-backup').textContent.trim()");
  const originalRecoveryCode=currentRecoveryCode;
  const originalCodeChars=originalRecoveryCode.replace(/[^A-Z0-9]/gi,"").slice(3);
  const originalCompactCode=`PAW-${originalCodeChars.slice(0,4)}-${originalCodeChars.slice(4,8)}-${originalCodeChars.slice(8,12)}-${originalCodeChars.slice(12,16)}`;
  assert.match(originalCompactCode,/^PAW-[0-9A-HJKMNP-TV-Z]{4}(?:-[0-9A-HJKMNP-TV-Z]{4}){3}$/);
  const cardCodeLines=await evaluate("document.querySelector('.pp-ticket-backup').innerText.trim().split(/\\r?\\n/).map(x=>x.trim())");
  assert.equal(cardCodeLines.length,2);
  assert.equal(cardCodeLines.join("").replace(/-/g,""),originalCompactCode.replace(/-/g,""));
  assert.equal(await evaluate("document.querySelector('.pp-stub-label').textContent"),"CARD RECOVERY CODE");
  assert.equal(await evaluate("document.querySelector('.pp-stub-note').textContent"),"One-time code. Keep this card private with a grown-up.");
  assert.equal(await evaluate("[...document.querySelectorAll('[data-ticket-pin-digit]')].map(x=>x.textContent).join('').includes('"+pin+"')"),false);
  await click("[data-toggle-ticket-pin]");
  const revealState=await evaluate("JSON.stringify({pressed:document.querySelector('[data-toggle-ticket-pin]').getAttribute('aria-pressed'),digits:[...document.querySelectorAll('[data-ticket-pin-digit]')].map(x=>x.textContent)})");
  assert.deepEqual(JSON.parse(revealState),{pressed:"true",digits:[...pin]});
  assert.equal(await evaluate("document.querySelector('[data-toggle-ticket-pin]').getAttribute('aria-pressed')"),"true");
  const localVault=await evaluate(`(async()=>{
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('pawfsley-cloud-demo-device');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
    const [key,record]=await Promise.all([
      new Promise((resolve,reject)=>{const r=db.transaction('keys').objectStore('keys').get('aes:demobird');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)}),
      new Promise((resolve,reject)=>{const r=db.transaction('vaults').objectStore('vaults').get('demobird');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
    ]);
    db.close();return {keyExtractable:key.extractable,cipherBytes:record.ciphertext.byteLength,
      containsCode:new TextDecoder().decode(record.ciphertext).includes(${JSON.stringify(originalRecoveryCode)})};
  })()`);
  assert.equal(localVault.keyExtractable,false);
  assert.ok(localVault.cipherBytes>0);
  assert.equal(localVault.containsCode,false);
  assert.equal(db.sqlite.prepare("SELECT recovery_verifier FROM accounts").get().recovery_verifier.includes(originalCompactCode),false);
  await evaluate(`{
    window.pawPassDrawnText=[];
    const proto=CanvasRenderingContext2D.prototype,real=proto.fillText;
    proto.fillText=function(text,...args){window.pawPassDrawnText.push(String(text));return real.call(this,text,...args)};
  }`);
  await click("[data-download-pass]");
  await waitForPassDownload(1);
  const pngText=await evaluate("window.pawPassDrawnText");
  for(const line of cardCodeLines) assert.ok(pngText.includes(line));
  assert.ok(pngText.includes("CARD RECOVERY CODE"));
  assert.ok(pngText.some(line=>line.startsWith("One-time code.")));
  assert.ok(pngText.includes("Your PIN is kept private."));
  assert.ok(pngText.includes("Forgot it? Use your recovery code."));
  assert.equal(pngText.includes(pin),false);
  await click("[data-toggle-ticket-pin]");
  assert.equal(await evaluate("[...document.querySelectorAll('[data-ticket-pin-digit]')].map(x=>x.textContent).join('').includes('"+pin+"')"),false);
  await click("[data-start-adventure]");
  await click("[data-step0-next]");
  await click('[data-pick-gender="girl"]');
  await click("[data-start-story]");
  await visible("[data-next-shot]");
  await until(async()=>{
    const done=await evaluate("!!document.querySelector('#nickname')");
    if (!done) await evaluate("document.querySelector('[data-next-shot]')?.click()");
    return done;
  },"prologue and nickname");
  await click("[data-nick-chip]");
  await click("[data-nick-submit]");
  await click("[data-go-level1]");
  await visible("[data-story-next]");
  const pageIndex=()=>evaluate("Array.from(document.querySelectorAll('[data-story-dot]')).findIndex(b=>b.classList.contains('is-active'))");
  const enter=async (held=false)=>{
    const key={key:"Enter",code:"Enter",windowsVirtualKeyCode:13};
    await command("Input.dispatchKeyEvent",{...key,type:"keyDown",text:"\r"});
    if (held) await command("Input.dispatchKeyEvent",{...key,type:"keyDown",text:"\r",autoRepeat:true});
    await command("Input.dispatchKeyEvent",{...key,type:"keyUp"});
  };
  assert.equal(await pageIndex(),0);
  await evaluate("document.querySelector('[data-story-wide]').focus()");
  await enter();
  assert.equal(await evaluate("document.querySelector('[data-story-wide]').classList.contains('is-active')"),true);
  assert.equal(await pageIndex(),0);
  await evaluate("document.activeElement.blur()");
  await click(".game-close-btn");
  await visible("[data-exit-stay]");
  await enter();
  await click("[data-exit-stay]");
  assert.equal(await pageIndex(),0);
  await evaluate(`{
    window.eventCalls=[]; window.progressEventCalls=[];
    const real=window.fetch.bind(window);
    window.fetch=async (url,opts)=>{
      const path=new URL(url,location.href).pathname;
      if(path==="/api/v1/me/progress/events") {
        progressEventCalls.push(JSON.parse(opts.body).eventId);
        return real(url,opts);
      }
      const runPrefix="/api/v1/me/runs/";
      const runPath=path.startsWith(runPrefix) ? path.slice(runPrefix.length) : "";
      const separator=runPath.indexOf("/");
      if(separator<1 || runPath.slice(separator)!=="/events" || runPath.indexOf("/",separator+1)!==-1) return real(url,opts);
      eventCalls.push(JSON.parse(opts.body).eventId);
      if(eventCalls.length===1) {
        await new Promise(resolve=>setTimeout(resolve,150));
        throw new TypeError("offline");
      }
      const r=await real(url,opts);
      if(eventCalls.length===2) throw new TypeError("acknowledgement lost");
      return r;
    };
    const next=document.querySelector("[data-story-next]"); next.click();next.click();
  }`);
  const feedback=()=>evaluate("document.querySelector('.gp-dock-page-lbl')?.textContent.includes('retry')");
  await until(feedback,"retry after failed request");
  assert.equal(await pageIndex(),0);
  assert.equal(await evaluate("eventCalls.length"),1);
  const key=()=>evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))");
  await key();
  await until(feedback,"retry after committed request lost its response");
  assert.equal(await pageIndex(),0);
  await enter(true);
  await until(async()=>await pageIndex()===1,"acknowledged panel");
  assert.deepEqual(await evaluate("[eventCalls.length,new Set(eventCalls).size]"),[3,1]);
  await until(()=>db.sqlite.prepare("SELECT story_page FROM level_checkpoints WHERE level_id=1").get()?.story_page===1,
    "authoritative story checkpoint");
  assert.deepEqual(await evaluate("[progressEventCalls.length,new Set(progressEventCalls).size]"),[1,1]);
  assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM gameplay_events").get().n,1);
  assert.equal(db.sqlite.prepare("SELECT revision FROM story_runs").get().revision,1);
  await until(()=>evaluate("(async()=>{const {listPendingProgressEvents}=await import('./js/core/cloud-client.js');return (await listPendingProgressEvents('DemoBird')).length===0})()"),
    "checkpoint acknowledgment and outbox cleanup");
  await command("Page.reload"); await visible("[data-story-next]");
  assert.equal(await pageIndex(),1);

  await evaluate(`{
    const real=window.fetch.bind(window);
    window.fetch=(url,opts)=>{
      if(new URL(url,location.href).pathname==='/api/v1/me/progress/events'){
        const body=JSON.parse(opts.body);
        body.checkpoint.highestStepIndex=5;
        return real(url,{...opts,body:JSON.stringify(body)});
      }
      return real(url,opts);
    };
  }`);
  await click("[data-story-next]");
  await visible("[data-checkpoint-retry]");
  await click("[data-checkpoint-retry]");
  await visible("[data-story-next]");
  assert.equal(await pageIndex(),1);
  await evaluate(`{
    const real=window.fetch.bind(window);
    window.fetch=(url,opts)=>new URL(url,location.href).pathname==='/api/v1/me/progress/events'
      ? Promise.reject(new TypeError("offline")) : real(url,opts);
  }`);
  await click("[data-story-next]");
  await visible("[data-checkpoint-retry]");
  const pendingIds=await evaluate("import('./js/core/cloud-client.js').then(m=>m.listPendingProgressEvents('DemoBird')).then(rows=>rows.map(row=>row.event.eventId))");
  assert.equal(pendingIds.length,1);
  assert.equal(await storageDigest(),before);
  await reopen(cloud+"#/level/1");
  await visible("[data-story-next]");
  assert.equal(await storageDigest(),afterReopen);
  assert.equal(await pageIndex(),2);
  assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM gameplay_events WHERE event_id=?").get(pendingIds[0]).n,1);

  const accountId=db.sqlite.prepare("SELECT id FROM accounts WHERE username='DemoBird'").get().id;
  db.sqlite.prepare("UPDATE story_runs SET revision=0,page=0,event_id=NULL WHERE account_id=?").run(accountId);
  db.sqlite.prepare(`UPDATE gameplay_state SET revision=0,updated_at=0 WHERE account_id=?`).run(accountId);
  db.sqlite.prepare(`UPDATE level_checkpoints SET phase_index=0,highest_step_index=0,story_page=0,story_furthest=0,
    lesson_index=0,lesson_furthest=0,revision=0,updated_at=0 WHERE account_id=? AND level_id=1`).run(accountId);
  db.sqlite.prepare("DELETE FROM gameplay_events WHERE account_id=?").run(accountId);
  await command("Page.reload"); await visible("[data-story-next]");
  assert.equal(await pageIndex(),0);
  await evaluate(`(async()=>{
    const {api}=await import("./js/core/cloud-client.js");
    const {run}=await api("/me");
    await api("/me/runs/"+run.id+"/events","POST",{eventId:crypto.randomUUID(),revision:0,type:"advanceStory"});
  })()`);
  await click("[data-story-next]");
  await until(async()=>await pageIndex()===1,"reconciled stale revision");
  await until(()=>db.sqlite.prepare("SELECT story_page FROM level_checkpoints WHERE account_id=? AND level_id=1").get(accountId)?.story_page===1,
    "reconciled authoritative checkpoint");
  await until(()=>evaluate("(async()=>{const {listPendingProgressEvents}=await import('./js/core/cloud-client.js');return (await listPendingProgressEvents('DemoBird')).length===0})()"),
    "reconciled checkpoint acknowledgment");
  await evaluate("location.hash='#/map'"); await visible("[data-map-start-btn]");
  const existingNickname=(await evaluate("fetch('/api/v1/me').then(r=>r.json())")).data.profile.nickname;
  db.sqlite.prepare("UPDATE accounts SET sticker_verifier=NULL,recovery_verifier=NULL WHERE username='DemoBird'").run();
  await evaluate("location.hash='#/settings'"); await click("[data-logout-btn]");
  await visible("[data-open-login]");
  assert.equal(await evaluate("fetch('/api/v1/me').then(r=>r.status)"),401);
  await click("[data-open-login]"); await credentials("#pp-login-user");
  await click("[data-login-submit]"); await visible("[data-sticker-zone]");
  assert.match(await evaluate("document.querySelector('.ob-auth-title').textContent"),/Add Secret Stickers/);
  for (const sticker of ["mango","mango","star"]) await click(`[data-pick-sticker="${sticker}"]`);
  await evaluate(`{
    window.recoverySetupAttempts=0; window.recoveryStatuses=[]; window.recoveryCalls=[]; const real=window.fetch.bind(window);
    window.fetch=async(url,opts)=>{
      if(String(url).includes('/api/v1/')) {
        const response=await real(url,opts); window.recoveryCalls.push([String(url).split('/api/v1')[1],response.status]);
        if(String(url).endsWith('/me/recovery-code')) {
          window.recoverySetupAttempts++; window.recoveryStatuses.push(response.status);
          if(window.recoverySetupAttempts===1) throw new TypeError('response lost after recovery enrollment commit');
        }
        return response;
      }
      return real(url,opts);
    };
  }`);
  await click("[data-create-pass]");
  await until(()=>evaluate("document.querySelector('[data-cloud-feedback]')?.textContent.includes('could not be confirmed')"),"ambiguous recovery enrollment response");
  await until(()=>evaluate("!document.querySelector('[data-create-pass]').disabled"),"recovery enrollment retry ready");
  await click("[data-create-pass]");
  await visible(".pp-ready-wrap");
  assert.equal(await evaluate("window.recoverySetupAttempts"),2);
  assert.deepEqual(await evaluate("window.recoveryStatuses"),[200,200]);
  currentRecoveryCode=await evaluate("document.querySelector('.pp-ticket-backup').textContent.trim()");
  const upgraded=(await evaluate("fetch('/api/v1/me').then(r=>r.json())")).data;
  assert.equal(upgraded.recoveryReady,true);
  assert.equal(upgraded.profile.nickname,existingNickname);
  assert.equal(upgraded.run.page,1);
  await click("[data-start-adventure]"); await visible("[data-home-start-btn]");
  await click("[data-home-start-btn]"); await visible("[data-story-next]");
  assert.deepEqual(await evaluate("[!document.querySelector('[data-stepper-sub]'),!/\\b\\d+\\s*\\/\\s*\\d+\\b/.test(document.querySelector('.gp-stepper').textContent)]"),[true,true]);
  assert.equal(await pageIndex(),1);
  await evaluate("location.hash='#/settings'");
  await click("[data-open-pawpass]"); await visible("[data-verify-pass-form]");
  assert.equal(await evaluate("document.querySelector('[data-forgot-vault-pin]').textContent.trim()"),"Forgot your 4-digit code?");
  await evaluate(`document.querySelectorAll('[data-verify-digit]').forEach((box,i)=>{box.value=${JSON.stringify(pin)}[i];box.dispatchEvent(new Event('input'))})`);
  await click("[data-verify-submit]"); await visible(".settings-vault-dialog--ticket");
  assert.equal(await evaluate("[...document.querySelectorAll('.settings-vault-dialog--ticket [data-ticket-pin-digit]')].map(x=>x.textContent).join('').includes('"+pin+"')"),false);
  assert.equal(await evaluate("document.querySelector('.settings-vault-dialog--ticket .pp-stub-label').textContent"),"CARD RECOVERY CODE");
  assert.equal(await evaluate("document.querySelector('.settings-vault-dialog--ticket .pp-stub-note').textContent"),"One-time code. Keep this card private with a grown-up.");
  const settingsCodeShape=await evaluate("(async()=>{const e=document.querySelector('.settings-vault-dialog--ticket .pp-ticket-backup'),v=e.textContent.trim(),vault=await (await import('./js/core/cloud-client.js')).getCardVault('DemoBird');return JSON.stringify({length:v.length,lines:v.split(/\\r?\\n/).length,hyphens:[...v].filter(c=>c==='-').length,formatted:/^PAW-[A-Z0-9]{4}-[A-Z0-9]{4}\\n[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(v),vaultKeys:Object.keys(vault||{}).sort(),vaultCodeLength:String(vault?.recoveryCode||'').length})})()")
  assert.deepEqual(JSON.parse(settingsCodeShape),{length:23,lines:2,hyphens:3,formatted:true,vaultKeys:["recoveryCode","stickers"],vaultCodeLength:23});
  await click(".settings-vault-dialog--ticket [data-toggle-ticket-pin]");
  assert.equal(await evaluate("[...document.querySelectorAll('.settings-vault-dialog--ticket [data-ticket-pin-digit]')].map(x=>x.textContent).join('').includes('"+pin+"')"),true);
  await click(".settings-vault-dialog--ticket [data-toggle-ticket-pin]");
  assert.equal(await evaluate("[...document.querySelectorAll('.settings-vault-dialog--ticket [data-ticket-pin-digit]')].map(x=>x.textContent).join('').includes('"+pin+"')"),false);
  await click("[data-save-explorer-png]");
  await until(()=>evaluate("document.querySelector('[data-save-lbl]')?.textContent.includes('Saved')"),"settings card download action");
  await click("[data-close-pass]");
  assert.equal(await storageDigest(),afterReopen);

  await click("[data-logout-btn]"); await visible("[data-open-login]");
  await evaluate(`(async()=>await new Promise((resolve,reject)=>{const request=indexedDB.deleteDatabase('pawfsley-cloud-demo-device');request.onsuccess=resolve;request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error('device database still open'))}))()`);
  await click("[data-open-login]"); await credentials("#pp-login-user");
  await click("[data-open-recover]"); await click("[data-toggle-recover-mode]");
  await evaluate(`{
    const user=document.querySelector('#pp-rec-user');user.value='DemoBird';user.dispatchEvent(new Event('input'));
    const code=document.querySelector('#pp-rec-backup');code.value=${JSON.stringify(currentRecoveryCode)};code.dispatchEvent(new Event('input'));
  }`);
  await click("[data-recover-submit]"); await visible("[data-reset-form]");
  const resetPin=String((Number(pin)+1)%10000).padStart(4,"0");
  await evaluate(`document.querySelectorAll('[data-pin-box]').forEach((box,i)=>{box.value=${JSON.stringify(resetPin)}[i];box.dispatchEvent(new Event('input'))})`);
  await click("[data-reset-submit]"); await visible('[data-sticker-zone]');
  for (const sticker of ["rainbow","star","flower"]) await click(`[data-pick-sticker="${sticker}"]`);
  await click("[data-create-pass]"); await visible(".pp-ready-wrap");
  const replacementRecoveryCode=await evaluate("document.querySelector('.pp-ticket-backup').textContent.trim()");
  assert.notEqual(replacementRecoveryCode,originalRecoveryCode);
  await click("[data-download-pass]");
  await until(()=>evaluate("document.querySelector('[data-download-label]')?.textContent.includes('Saved')"),"replacement Paw Pass download action");
  await click("[data-start-adventure]"); await visible("[data-login-submit]");
  await credentials("#pp-login-user",resetPin); await click("[data-login-submit]");
  await visible("[data-home-start-btn]"); await click("[data-home-start-btn]"); await visible("[data-story-next]");
  assert.equal(await pageIndex(),1);
  assert.equal(await storageDigest(),afterReopen);
  const storyLayout = () => evaluate(`(() => {
    const stage=document.querySelector(".gp-story-open"), img=stage.querySelector("[data-comic-media]");
    const next=stage.querySelector("[data-story-next]"), style=getComputedStyle(next);
    return [stage.clientWidth, stage.querySelector(".comic-viewport").clientWidth,
      img.getAttribute("src"), next.clientWidth, style.fontFamily, style.backgroundColor,
      document.documentElement.scrollWidth<=innerWidth];
  })()`);
  for (const [width,height] of [[1366,768],[390,844]]) {
    await command("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<500});
    await open(cloud+"#/level/1"); await visible("[data-story-next]");
    assert.equal(await evaluate("!document.querySelector('[data-stepper-sub]') && !/\\b\\d+\\s*\\/\\s*\\d+\\b/.test(document.querySelector('.gp-stepper').textContent)"),true);
    const connected = await storyLayout();
    await open("/#/level/1"); await visible("[data-story-next]");
    assert.deepEqual(await storyLayout(),connected);
    assert.equal(connected.at(-1),true);
  }

  await open(cloud+"#/settings"); await visible('[data-set-lang="tl"]');
  await click('[data-set-lang="tl"]');
  await visible('[data-set-lang="tl"][aria-checked="true"]');
  await click("[data-open-pawpass]"); await visible("[data-verify-pass-form]");
  await evaluate(`document.querySelectorAll('[data-verify-digit]').forEach((box,i)=>{box.value=${JSON.stringify(resetPin)}[i];box.dispatchEvent(new Event('input'))})`);
  assert.equal(await evaluate("document.querySelector('[data-forgot-vault-pin]').textContent.trim()"),"Nakalimutan ang 4-digit code?");
  const recoveryLinkOrder=await evaluate("{const a=document.querySelector('[data-verify-submit]'),b=document.querySelector('[data-forgot-vault-pin]'),c=[...document.querySelectorAll('[data-close-pass]')].at(-1);Boolean(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING) && Boolean(b.compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING)}");
  assert.equal(recoveryLinkOrder,true);
  await evaluate("window.forgotLogoutStatus=null;const realFetch=window.fetch.bind(window);window.fetch=async(url,opts)=>{const response=await realFetch(url,opts);if(String(url).endsWith('/sessions/current')&&opts?.method==='DELETE')window.forgotLogoutStatus=response.status;return response}");
  await click("[data-forgot-vault-pin]"); await visible("[data-recover-form]");
  assert.equal(await evaluate("window.forgotLogoutStatus"),204);
  assert.equal(await evaluate("document.querySelector('#pp-rec-user').value"),"DemoBird");
  assert.equal(await evaluate("fetch('/api/v1/me').then(r=>r.status)"),401);
  assert.equal(await evaluate("document.querySelector('[data-recover-submit]').disabled"),true);
  for (const sticker of ["rainbow","star","flower"]) await click(`[data-pick-sticker="${sticker}"]`);
  await click("[data-recover-submit]"); await visible("[data-reset-form]");
  const forgotFlowPin=String((Number(resetPin)+1)%10000).padStart(4,"0");
  await evaluate(`document.querySelectorAll('[data-pin-box]').forEach((box,i)=>{box.value=${JSON.stringify(forgotFlowPin)}[i];box.dispatchEvent(new Event('input'))})`);
  await click("[data-reset-submit]"); await visible('[data-sticker-zone]');
  for (const sticker of ["mango","mango","star"]) await click(`[data-pick-sticker="${sticker}"]`);
  await click("[data-create-pass]"); await visible(".pp-ready-wrap");
  await click("[data-start-adventure]"); await visible("[data-login-submit]");
  assert.equal(await evaluate("document.querySelector('#pp-login-user').value"),"DemoBird");
  await credentials("#pp-login-user",forgotFlowPin); await click("[data-login-submit]");
  await visible("[data-home-start-btn]");
  const restoredAfterForgot=await evaluate("fetch('/api/v1/me').then(r=>r.json()).then(r=>r.data)");
  assert.deepEqual(restoredAfterForgot.profile,{nickname:existingNickname,gender:"girl"});
  assert.equal(restoredAfterForgot.run.page,1);

  const quizAccountId=db.sqlite.prepare("SELECT id FROM accounts WHERE username='DemoBird'").get().id;
  db.sqlite.prepare(`UPDATE gameplay_state SET hearts=5,heart_restore_at=NULL,heart_revision=0 WHERE account_id=?`).run(quizAccountId);
  db.sqlite.prepare(`UPDATE level_checkpoints SET phase_index=3,highest_step_index=3,story_page=0,story_furthest=0,
    lesson_index=27,lesson_furthest=27,revision=(SELECT revision FROM gameplay_state WHERE account_id=?),updated_at=?
    WHERE account_id=? AND level_id=1`).run(quizAccountId,Date.now(),quizAccountId);
  await open(cloud+"#/level/1"); await command("Page.reload"); await visible("[data-lv-finish]");
  await click("[data-lv-prev]");
  await until(()=>db.sqlite.prepare("SELECT lesson_index FROM level_checkpoints WHERE account_id=? AND level_id=1").get(quizAccountId)?.lesson_index===26,"saved alphabet sign");
  await reopen(cloud+"#/level/1");
  await visible(".gp-sign-title");
  assert.equal(await evaluate("!document.querySelector('[data-stepper-sub]')"),true);
  const alphabetLesson=LEVELS[0].flow.filter(step=>step.type==="lesson")[1];
  const expectedRestoredWord=LEVELS[0].signs.find(sign=>sign.id===alphabetLesson.signIds[26]).word.tl;
  await until(()=>evaluate(`document.querySelector(".gp-sign-title")?.textContent.trim()===${JSON.stringify(expectedRestoredWord)}`),"restored alphabet lesson checkpoint in mobile layout");
  assert.equal(db.sqlite.prepare("SELECT lesson_index FROM level_checkpoints WHERE account_id=? AND level_id=1").get(quizAccountId).lesson_index,26);
  await enter(true);
  await visible("[data-lv-finish]");
  await until(()=>db.sqlite.prepare("SELECT lesson_index FROM level_checkpoints WHERE account_id=? AND level_id=1").get(quizAccountId)?.lesson_index===27,"Enter saved the final alphabet sign");
  await evaluate(`{
    window.quizApiLog=[]; const real=window.fetch.bind(window);
    window.fetch=async(url,opts)=>{
      const response=await real(url,opts), path=new URL(url,location.href).pathname;
      if(path.startsWith('/api/v1/me/levels/1/quiz') && (path.endsWith('/quiz') || path.endsWith('/quiz/answers'))) {
        const json=await response.clone().json();
        window.quizApiLog.push({path,status:response.status,error:json.error?.code,attemptId:json.data?.attemptId,
          correct:json.data?.correct,hearts:json.data?.hearts?.hearts});
        await new Promise(resolve=>{window.releaseQuizResponse=resolve;});
      }
      return response;
    };
  }`);
  await enter(true);
  await visible("[data-story-next]");
  assert.equal(await pageIndex(),0);
  for(let step=0;step<12 && !(await evaluate("!!document.querySelector('[data-gate-start]')"));step++) {
    await enter();
  }
  await visible("[data-gate-start]");
  assert.equal(await evaluate("document.querySelector('.gp-quiz-gate-stamp')?.textContent.trim()"),"5 QUESTIONS");
  assert.equal(await evaluate("!document.querySelector('[data-stepper-sub]')"),true);
  await click("[data-gate-start]");
  await until(()=>evaluate("typeof window.releaseQuizResponse==='function'"),"pending quiz start");
  assert.equal(await evaluate("document.querySelector('[data-gate-start]').disabled && !document.querySelector('[data-gate-loading]').hidden"),true);
  assert.equal(await evaluate("!document.querySelector('[data-stepper-sub]')"),true);
  await evaluate("window.releaseQuizResponse();delete window.releaseQuizResponse");
  await visible(".qv-shell");
  assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),"1/5");
  await evaluate(`{
    window.__heartOutsideRemountRuns=0;
    window.__quizShellBeforeHeartDismissal=document.querySelector('.qv-shell');
    const real=window.fetch.bind(window);
    window.fetch=(url,opts)=>{
      if(new URL(url,location.href).pathname==='/api/v1/me/runs') window.__heartOutsideRemountRuns++;
      return real(url,opts);
    };
  }`);
  await click("[data-heart-toggle]"); await visible(".heart-popover");
  await evaluate("document.querySelector('.qv-head').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,composed:true}))");
  await until(()=>evaluate("window.__heartOutsideRemountRuns>0 || !document.querySelector('.heart-popover')"),"heart popover outside dismissal");
  assert.equal(await evaluate("window.__heartOutsideRemountRuns"),0,"outside heart dismissal must not remount the level route");
  assert.equal(await evaluate("window.__quizShellBeforeHeartDismissal===document.querySelector('.qv-shell')"),true);
  assert.equal(await evaluate("document.querySelector('[data-heart-toggle]')?.getAttribute('aria-expanded')"),"false");
  assert.equal(await evaluate("!!document.querySelector('.heart-popover')"),false);
  for(const target of [".game-panel",".qv-head","video[data-sign-src], .sv-video",".gp-stepper"]) {
    await click("[data-heart-toggle]"); await visible(".heart-popover");
    await evaluate(`document.querySelector(${JSON.stringify(target)}).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,composed:true}))`);
    await until(()=>evaluate("!document.querySelector('.heart-popover')"),"popover dismissal on "+target);
    assert.equal(await evaluate("window.__heartOutsideRemountRuns"),0);
    assert.equal(await evaluate("window.__quizShellBeforeHeartDismissal===document.querySelector('.qv-shell')"),true);
    assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),"1/5");
    assert.equal(await evaluate("document.querySelector('[data-heart-toggle]')?.getAttribute('aria-expanded')"),"false");
  }
  assert.deepEqual(await evaluate("window.quizApiLog.filter(x=>x.path.endsWith('/quiz')).map(x=>x.status)"),[201]);
  const activeQuiz=()=>db.sqlite.prepare("SELECT id,current_index,questions_json FROM quiz_attempts WHERE account_id=? AND status='active'").get(quizAccountId);
  const active=activeQuiz(), currentQuestion=JSON.parse(active.questions_json)[active.current_index];
  const answerTarget=currentQuestion.options?`[data-qv-opt="0"]`:currentQuestion.pairs
    ?`[data-mp-sign="${currentQuestion.pairs[0].id}"]`:`[data-bc-id="${currentQuestion.sequence[0].id}"]`;
  const selectedSelector=currentQuestion.options?`${answerTarget}[aria-pressed="true"]`:currentQuestion.pairs
    ?`${answerTarget}[aria-pressed="true"]`:`${answerTarget}.is-used`;
  await click("[data-heart-toggle]"); await visible(".heart-popover");
  await evaluate(`(() => { const el=document.querySelector(${JSON.stringify(answerTarget)}); el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,composed:true})); el.click(); })()`);
  await until(()=>evaluate(`!!document.querySelector(${JSON.stringify(selectedSelector)})`),"answer selection while dismissing the heart popover");
  assert.equal(await evaluate("window.__heartOutsideRemountRuns"),0,"answer selection after popover dismissal must not remount the route");
  assert.equal(await evaluate("!!document.querySelector('.qv-shell') && !document.querySelector('[data-gate-start]')"),true);
  assert.equal(activeQuiz().id,active.id);
  assert.equal(activeQuiz().current_index,0);
  assert.equal(db.sqlite.prepare("SELECT hearts FROM gameplay_state WHERE account_id=?").get(quizAccountId).hearts,5);
  if(currentQuestion.sequence) await click("[data-bc-clear]");
  if(currentQuestion.kind==="name-the-sign"||currentQuestion.kind==="sign-selection") {
    const wrongIndex=currentQuestion.options.findIndex(option=>option.id!==currentQuestion.sign.id);
    await evaluate(`{document.querySelectorAll('[data-qv-opt]')[${wrongIndex}].click();document.querySelector('[data-qv-check]').click()}`);
  } else if(currentQuestion.kind==="match-pairs") {
    const [sign,word]=currentQuestion.pairs;
    await evaluate(`{document.querySelector('[data-mp-sign="${sign.id}"]').click();document.querySelector('[data-mp-word="${word.id}"]').click()}`);
  } else {
    const reversed=currentQuestion.sequence.map(sign=>sign.id).reverse();
    for(const id of reversed) await click(`[data-bc-id="${id}"]`);
    await click("[data-qv-check]");
  }
  await until(()=>evaluate("typeof window.releaseQuizResponse==='function'"),"pending answer");
  assert.equal(await evaluate("import('./js/data/i18n.js').then(m=>document.querySelector('.qv-dock-left').textContent===m.t('cloudCheckingAnswer'))"),true);
  assert.equal(await evaluate("!!document.querySelector('.qv-dock-feedback')"),false);
  await evaluate("window.releaseQuizResponse();delete window.releaseQuizResponse");
  await until(()=>db.sqlite.prepare("SELECT hearts FROM gameplay_state WHERE account_id=?").get(quizAccountId)?.hearts===4,
    "server-confirmed quiz heart deduction");
  await until(()=>evaluate("document.querySelector('.heart-pill-count')?.textContent.replace(/\\s/g,'')==='4/5'"),
    "heart pill synchronized from the quiz response");
  await visible(".qv-dock-feedback.is-wrong");
  assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),"1/5");
  const incorrectCall=await evaluate("window.quizApiLog.find(x=>x.path.endsWith('/quiz/answers'))");
  assert.equal(incorrectCall.status,200); assert.equal(incorrectCall.correct,false); assert.equal(incorrectCall.hearts,4);
  assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM quiz_submissions WHERE account_id=?").get(quizAccountId).n,1);

  await command("Page.reload"); await visible("[data-gate-start]");
  assert.equal(await evaluate("!document.querySelector('[data-stepper-sub]')"),true);
  assert.equal(await evaluate("document.querySelector('.heart-pill-count')?.textContent.replace(/\\s/g,'')"),"4/5");
  const attemptId=active.id;
  await evaluate(`{
    window.gateStartIds=[]; window.failQuizStartOnce=true; window.rejectQuizStartOnce=true; const real=window.fetch.bind(window);
    window.fetch=async(url,opts)=>{
      const path=new URL(url,location.href).pathname;
      if(path==='/api/v1/me/levels/1/quiz') window.gateStartIds.push(JSON.parse(opts.body).eventId);
      if(window.rejectQuizStartOnce && path==='/api/v1/me/levels/1/quiz') {
        window.rejectQuizStartOnce=false; return Response.json({error:{code:'lesson_required'}},{status:409});
      }
      if(window.failQuizStartOnce && path==='/api/v1/me/levels/1/quiz') {
        window.failQuizStartOnce=false; await real(url,opts); throw new TypeError('simulated lost start acknowledgment');
      }
      return real(url,opts);
    };
  }`);
  await click("[data-gate-start]");
  await visible("[data-gate-error]:not([hidden])");
  assert.equal(await evaluate("!document.querySelector('[data-stepper-sub]')"),true);
  await click("[data-gate-start]");
  await visible(".qv-shell");
  assert.deepEqual(await evaluate("[gateStartIds.length,new Set(gateStartIds).size]"),[3,1]);
  for(const [width,height] of [[1366,768],[768,1024],[390,844]]) {
    await command("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<500});
    assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth"),true);
  }
  assert.equal(activeQuiz().id,attemptId);
  assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM quiz_attempts WHERE account_id=?").get(quizAccountId).n,1);
  assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM quiz_submissions WHERE account_id=?").get(quizAccountId).n,1);

  await command("Page.reload"); await visible("[data-gate-review]");
  await click("[data-gate-review]"); await visible("[data-lv-finish]");
  await click("[data-lv-finish]");
  for(let step=0;step<12 && !(await evaluate("!!document.querySelector('[data-gate-start]')"));step++) {
    await click("[data-story-next]");
  }
  await visible("[data-gate-start]");
  await click("[data-gate-start]"); await visible(".qv-shell");
  assert.equal(activeQuiz().id,attemptId);
  assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM quiz_attempts WHERE account_id=?").get(quizAccountId).n,1);
  assert.equal(await evaluate("document.querySelector('.heart-pill-count')?.textContent.replace(/\\s/g,'')"),"4/5");

  const answer=async(q,correct)=>{
    if(q.options) {
      const index=q.options.findIndex(o=>(o.id===q.sign.id)===correct);
      await click('[data-qv-opt="'+index+'"]'); await click("[data-qv-check]");
    } else if(q.pairs) {
      for(const pair of correct?q.pairs:[q.pairs[0]]) {
        await click('[data-mp-sign="'+pair.id+'"]:enabled');
        await click('[data-mp-word="'+(correct?pair.id:q.pairs[1].id)+'"]:enabled');
      }
    } else {
      for(const sign of correct?q.sequence:[...q.sequence].reverse()) await click('[data-bc-id="'+sign.id+'"]');
      await click("[data-qv-check]");
    }
  };
  for(const [index,question] of JSON.parse(active.questions_json).entries()){
    assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),`${index+1}/5`);
    await answer(question,true);
    await visible(".qv-dock-feedback.is-correct");
    assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),`${index+1}/5`);
    await click(question.pairs?"[data-mp-next]":"[data-qv-next]");
  }
  await visible(".gp-done-open");
  assert.equal(await evaluate("!document.querySelector('[data-stepper-sub]')"),true);
  const rewards=await evaluate("fetch('/api/v1/me/progress').then(r=>r.json()).then(r=>r.data)");
  assert.deepEqual(rewards.completedLevels,[1]);
  assert.deepEqual(rewards.badges,["level-1"]);
  assert.equal(rewards.learnedSigns.length,LEVELS[0].signs.length);
  assert.equal(rewards.levelProgress[1],undefined);

  const level=LEVELS[1], quizStep=level.flow.findIndex(step=>step.type==="quiz");
  const make=(kind,id)=>makeQuestion(kind,level.signs.find(sign=>sign.id===id),level.signs,Math.random,level);
  const questions=[
    make("name-the-sign",level.signs[4].id), make("sign-selection",level.signs[5].id),
    make("match-pairs",level.signs[6].id), make("build-conversation","hello"),
    make("name-the-sign",level.signs[7].id),
  ];
  const chooseAfterHeartOutside=async(q,index)=>{
    const heartsBefore=db.sqlite.prepare("SELECT hearts FROM gameplay_state WHERE account_id=?").get(quizAccountId).hearts;
    const answerTarget=q.options?`[data-qv-opt="0"]`:q.pairs
      ?`[data-mp-sign="${q.pairs[0].id}"]`:`[data-bc-id="${q.sequence[0].id}"]`;
    const selectedTarget=q.options||q.pairs?`${answerTarget}[aria-pressed="true"]`:`${answerTarget}.is-used`;
    await click("[data-heart-toggle]"); await visible(".heart-popover");
    await evaluate(`(() => { const el=document.querySelector(${JSON.stringify(answerTarget)}); el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,composed:true})); el.click(); })()`);
    await until(()=>evaluate(`!!document.querySelector(${JSON.stringify(selectedTarget)})`),"quiz answer selection after outside heart click");
    assert.equal(await evaluate("!!document.querySelector('.qv-shell') && !document.querySelector('[data-gate-start]')"),true);
    assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),`${index+1}/5`);
    assert.equal(activeQuiz().id,fixtureId);
    assert.equal(activeQuiz().current_index,index);
    assert.equal(db.sqlite.prepare("SELECT hearts FROM gameplay_state WHERE account_id=?").get(quizAccountId).hearts,heartsBefore);
    if(q.sequence) await click("[data-bc-clear]");
  };
  const now=Date.now(), fixtureId=crypto.randomUUID();
  db.sqlite.prepare("INSERT INTO level_checkpoints(account_id,level_id,phase_index,highest_step_index,story_page,story_furthest,lesson_index,lesson_furthest,revision,updated_at) VALUES (?,2,?,?,0,0,3,15,0,?)").run(quizAccountId,quizStep,quizStep,now);
  db.sqlite.prepare("UPDATE gameplay_state SET hearts=5,heart_restore_at=NULL,heart_revision=heart_revision+1 WHERE account_id=?").run(quizAccountId);
  db.sqlite.prepare("INSERT INTO quiz_attempts(id,account_id,level_id,start_event_id,questions_json,current_index,revision,created_at,updated_at) VALUES (?,?,2,?,?,0,2,?,?)").run(fixtureId,quizAccountId,crypto.randomUUID(),JSON.stringify(questions),now,now);
  await open(cloud+"#/level/2"); await command("Page.reload");
  assert.equal(await evaluate("!document.querySelector('[data-stepper-sub]')"),true);
  await click("[data-gate-start]"); await visible(".qv-shell");
  assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),"1/5");
  await chooseAfterHeartOutside(questions[0],0);
  await command("Page.reload"); await visible("[data-gate-start]");
  db.sqlite.prepare("UPDATE quiz_attempts SET current_index=1 WHERE id=?").run(fixtureId);
  await click("[data-gate-start]"); await visible(".qv-shell");
  assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),"2/5");
  await chooseAfterHeartOutside(questions[1],1);
  await command("Page.reload"); await visible("[data-gate-start]");
  db.sqlite.prepare("UPDATE quiz_attempts SET current_index=2 WHERE id=?").run(fixtureId);
  await click("[data-gate-start]"); await visible(".qv-shell");
  assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),"3/5");
  await evaluate(`{
    const real=window.fetch.bind(window);
    window.answerIds=[];
    window.fetch=async(url,opts)=>{
      if(!String(url).endsWith('/quiz/answers')) return real(url,opts);
      answerIds.push(JSON.parse(opts.body).eventId);
      const response=await real(url,opts);
      if(answerIds.length===1 && response.ok) return Response.json({error:{code:'unavailable'}},{status:503});
      return response;
    };
  }`);
  for(const [index,q] of questions.entries()) {
    if(index<2) continue;
    const questionCounter=`${index+1}/5`;
    assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),questionCounter);
    await chooseAfterHeartOutside(q,index);
    if(index<4) {
      await answer(q,false);
      if(index===2) {
        await visible("[data-quiz-answer-retry]");
        assert.equal(await evaluate("!!document.querySelector('.qv-dock-feedback')"),false);
        await click("[data-quiz-answer-retry]");
      }
      await visible(".qv-dock-feedback.is-wrong");
      assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),questionCounter);
      if(index===2) assert.deepEqual(await evaluate("[answerIds.length,new Set(answerIds).size]"),[2,1]);
      assert.equal(await evaluate("document.querySelector('.heart-pill-count').innerText.replaceAll(' ','').trim()"),(6-index)+"/5");
      await click("[data-qv-retry]");
    }
    await answer(q,true);
    await visible(".qv-dock-feedback.is-correct");
    assert.equal(await evaluate("document.querySelector('[data-stepper-sub]')?.textContent"),questionCounter);
    assert.equal(db.sqlite.prepare("SELECT current_index FROM quiz_attempts WHERE id=?").get(fixtureId).current_index,Math.min(index+1,4));
    await click(q.pairs?"[data-mp-next]":"[data-qv-next]");
    if(index<4) await until(async()=>await evaluate("document.querySelector('[data-stepper-sub]')?.textContent")===`${index+2}/5`,`question ${index+2} counter`);
  }
  await visible("[data-clue-video]");
  assert.equal(await evaluate("!document.querySelector('[data-stepper-sub]')"),true);
  await until(()=>db.sqlite.prepare("SELECT phase_index FROM level_checkpoints WHERE account_id=? AND level_id=2").get(quizAccountId).phase_index===quizStep+1,"confirmed clue checkpoint");
  await click("[data-clue-answer]");
  await click('[data-clue-opt="'+level.clue.answer+'"]');
  await click("[data-clue-check]");
  await visible("[data-clue-solved]");
  await command("Page.reload");
  await click("[data-clue-solved]");
  await visible(".gp-done-open");
  const finished=await evaluate("fetch('/api/v1/me/progress').then(r=>r.json()).then(r=>r.data)");
  assert.deepEqual(finished.completedLevels,[1,2]);
  assert.deepEqual(finished.badges,["level-1","level-2"]);
  assert.equal(finished.levelProgress[2],undefined);
  await open(cloud+"#/level/3");
  await visible("[data-story-next]");

  const heartLedger=()=>db.sqlite.prepare("SELECT hearts,heart_restore_at,heart_revision FROM gameplay_state WHERE account_id=?").get(quizAccountId);
  const beforePractice=heartLedger();
  await open(cloud+"#/practice");
  await visible('a.practice-arcade-btn[href$="/practice/name-the-sign"]');
  if (production) assert.equal(await evaluate("document.querySelector('a.practice-arcade-btn').getAttribute('href').includes('cloud-test')"),false);
  await evaluate(`{
    const real=window.fetch.bind(window);
    window.practiceStartIds=[];
    window.fetch=async(url,opts)=>{
      const response=await real(url,opts);
      if(new URL(url,location.href).pathname==='/api/v1/me/practice' && response.ok){
        practiceStartIds.push((await response.clone().json()).data.id);
      }
      return response;
    };
  }`);
  await click('a.practice-arcade-btn[href$="/practice/name-the-sign"]');
  await visible("[data-qv-opt]");
  const starts=await evaluate("window.practiceStartIds");
  assert.equal(starts.length,1,"one Practice start per navigation");
  const practice=db.sqlite.prepare("SELECT questions FROM practice_sessions WHERE account_id=? AND id=? AND mode='name-the-sign' AND completed_day IS NULL").get(quizAccountId,starts[0]);
  assert.ok(practice,"the acknowledged Practice session is open");
  const rounds=JSON.parse(practice.questions);
  await evaluate(`{
    const real=window.fetch.bind(window);
    window.practiceFinishIds=[];
    window.fetch=async(url,opts)=>{
      const response=await real(url,opts);
      if(String(url).endsWith('/me/practice/complete')){
        practiceFinishIds.push(JSON.parse(opts.body).id);
        if(practiceFinishIds.length===1 && response.ok) throw new TypeError('lost completion acknowledgment');
      }
      return response;
    };
  }`);
  await answer(rounds[0],false);
  await visible(".qv-dock-feedback.is-wrong");
  await click("[data-qv-retry]");
  for(const question of rounds){
    await answer(question,true);
    await visible(".qv-dock-feedback.is-correct");
    await click("[data-qv-next]");
  }
  await click("[data-practice-error] button");
  await visible(".pm-done-title");
  assert.deepEqual(await evaluate("[practiceFinishIds.length,new Set(practiceFinishIds).size]"),[2,1]);
  await open(cloud+"#/library/1");
  await visible("[data-lib-viewer]");
  await click("[data-lv-next]");
  assert.deepEqual(heartLedger(),beforePractice);
  await open(cloud+"#/home");
  await visible(".home-quest-ratio");
  assert.equal(await evaluate("document.querySelector('.home-quest-ratio').textContent.trim()"),"1/3");
  await open(cloud+"#/settings");
  await click('[data-set-sound="off"]');
  await visible('[data-set-sound="off"][aria-checked="true"]');
  const settingsDocument=await evaluate("performance.timeOrigin");
  await command("Page.reload");
  await until(async()=>await evaluate("performance.timeOrigin")!==settingsDocument,"new settings document");
  await visible('[data-set-sound="off"][aria-checked="true"]');
  await visible('[data-set-lang="tl"][aria-checked="true"]');
  await click("[data-logout-btn]");
  await click("[data-open-login]");
  await credentials("#pp-login-user",forgotFlowPin);
  await click("[data-login-submit]");
  await visible(".home-quest-ratio");
  assert.equal(await evaluate("document.querySelector('.home-quest-ratio').textContent.trim()"),"1/3");
  await reopen(cloud+"#/level/3");
  await visible("[data-story-next]");
  assert.deepEqual(await evaluate("import('./js/core/store.js').then(m=>m.getGame().completedLevels)"),[1,2]);
  await open(cloud+"#/settings");
  await visible('[data-set-sound="off"][aria-checked="true"]');
  await visible('[data-set-lang="tl"][aria-checked="true"]');
  } catch (error) {
    if (production) {
      try { error.message += "\nProduction browser diagnostics: "+await captureDiagnostics(error); }
      catch (captureError) { error.message += "\nDiagnostics capture failed: "+redact(captureError.message); }
    }
    throw error;
  }
}

test("normal Paw Pass screens isolate cloud saves and resume the acknowledged Level 1 panel", {
  skip:browser ? false : "Set PAW_TEST_BROWSER to an installed Chromium executable", timeout:180000,
}, t => runCloudUiIntegration(t,false));

test("production package completes the authenticated gameplay and persistence flow without local mode", {
  skip:browser ? false : "Set PAW_TEST_BROWSER to an installed Chromium executable", timeout:180000,
}, t => runCloudUiIntegration(t,true));

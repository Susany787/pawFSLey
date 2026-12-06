import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { readFileSync } from "node:fs";
import { backup, DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import worker from "../worker/media.js";
import { openDemoDatabase } from "../scripts/phase2a-sqlite.mjs";

const origin = "https://demo.example";
const randomSecret = () => randomBytes(32).toString("hex");

function fixture(t, file = ":memory:") {
  const env = {DB:openDemoDatabase(file),AUTH_PEPPER:randomSecret()};
  t.after(() => env.DB.sqlite.close());
  function send(path,method = "GET",body,session,headers = {}) {
    return worker.fetch(new Request(origin+"/api/v1"+path,{method,headers:{
      Origin:origin,"Content-Type":"application/json",...(session && {Cookie:session}),...headers,
    },body:body === undefined ? undefined : JSON.stringify(body)}),env);
  }
  async function enroll(username, stickers = ["mango","sun","star"]) {
    const pair = await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
    const input = {username,pinProof:randomSecret()};
    const enrollment = {...input,stickers,deviceId:randomUUID(),
      enrollmentKey:randomSecret(),recoveryCode:"PAW-"+randomBytes(10).toString("hex").slice(0,16).toUpperCase().replace(/(.{4})/g,"$1-").slice(0,-1),
      devicePublicKey:await crypto.subtle.exportKey("jwk",pair.publicKey)};
    const res = await send("/accounts","POST",enrollment);
    assert.equal(res.status,201);
    const {data} = await res.json();
    assert.equal(data.username,username);
    assert.match(data.recoveryCode,/^PAW-[0-9A-HJKMNP-TV-Z]{4}(?:-[0-9A-HJKMNP-TV-Z]{4}){3}$/);
    return {input,enrollment,session:res.headers.get("set-cookie").split(";")[0],recoveryCode:data.recoveryCode,device:pair};
  }
  return {env,send,enroll};
}

async function recoveryChallenge(send,username,deviceId) {
  const response=await send("/recovery/challenges","POST",{username,deviceId});
  assert.equal(response.status,200);
  return (await response.json()).data;
}
async function signChallenge(device,action,challenge) {
  const bytes=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},device.privateKey,
    new TextEncoder().encode(`pawfsley-v1:${action}:${challenge.challengeId}:${challenge.nonce}`));
  return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
function cookieFrom(response,name="__Host-paw_demo") {
  return response.headers.get("set-cookie").split(";")[0];
}

test("enrollment, device proof verification, cookie rotation, logout and expiry", async t => {
  const {env,send,enroll} = fixture(t);
  const {input,enrollment,session} = await enroll("Paws");
  assert.equal((await send("/accounts","POST",{...enrollment,username:"PAWS"})).status,200);
  assert.equal((await send("/sessions","POST",{...input,pinProof:randomSecret()})).status,401);
  const login = await send("/sessions","POST",input,session);
  assert.equal(login.status,200);
  const setCookie = login.headers.get("set-cookie");
  assert.match(setCookie,/Secure; HttpOnly; SameSite=Strict/);
  const fresh = setCookie.split(";")[0];
  assert.notEqual(fresh,session);
  assert.equal((await send("/me","GET",undefined,session)).status,401);
  assert.equal((await send("/me","GET",undefined,fresh)).status,200);
  assert.equal((await send("/sessions/current","DELETE",undefined,fresh)).status,204);
  assert.equal((await send("/me","GET",undefined,fresh)).status,401);
  const again = await send("/sessions","POST",input);
  env.DB.sqlite.exec("UPDATE sessions SET expires=0");
  assert.equal((await send("/me","GET",undefined,again.headers.get("set-cookie").split(";")[0])).status,401);
  const account = env.DB.sqlite.prepare("SELECT verifier FROM accounts").get();
  assert.notEqual(account.verifier,input.pinProof);
});

test("username availability is case insensitive and enrollment retries are idempotent",async t=>{
  const {env,send,enroll}=fixture(t);
  const child=await enroll("RetryKid");
  const available=await send("/accounts/availability","POST",{username:"NewKid"});
  assert.equal((await available.json()).data.available,true);
  const taken=await send("/accounts/availability","POST",{username:"retrykid"});
  assert.equal((await taken.json()).data.available,false);
  const before=env.DB.sqlite.prepare("SELECT recovery_verifier FROM accounts WHERE username=?").get("RetryKid").recovery_verifier;
  const replay=await send("/accounts","POST",child.enrollment);
  assert.equal(replay.status,200);
  assert.equal((await replay.json()).data.replayed,true);
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM accounts WHERE username=?").get("RetryKid").n,1);
  assert.equal(env.DB.sqlite.prepare("SELECT recovery_verifier FROM accounts WHERE username=?").get("RetryKid").recovery_verifier,before);
  assert.equal((await send("/accounts","POST",{...child.enrollment,enrollmentKey:randomSecret()})).status,409);
  assert.equal((await send("/accounts/availability","POST",{username:"x"})).status,422);
  const limited=await Promise.all(Array.from({length:61},(_,i)=>send("/accounts/availability","POST",
    {username:`Rate${String(i).padStart(3,"0")}`},null,{"CF-Connecting-IP":"availability-limit"})));
  assert.equal(limited.filter(response=>response.status===429).length,1);
});

test("registration and legacy recovery enrollment preserve the picker's repeated sticker choices",async t=>{
  const {env,send,enroll}=fixture(t);
  const stickers=["mango","mango","star"];
  const child=await enroll("RepeatStickerKid",stickers);
  assert.equal((await send("/me/profile","PATCH",{nickname:"Mia",gender:"girl"},child.session)).status,200);
  const challenge=await send("/me/reauth/challenges","POST",{deviceId:child.enrollment.deviceId},child.session,{"X-Paw-User":"RepeatStickerKid"});
  const data=(await challenge.json()).data;
  const signature=await signChallenge(child.device,"reauth",data);
  const saved=await send("/me/recovery-code","POST",{challengeId:data.challengeId,nonce:data.nonce,signature,
    pinProof:child.input.pinProof,stickers},child.session,{"X-Paw-User":"RepeatStickerKid"});
  assert.equal(saved.status,200);
  assert.equal((await send("/me","GET",undefined,child.session)).status,200);
  assert.equal((await (await send("/me","GET",undefined,child.session)).json()).data.recoveryReady,true);
  const recovery=await recoveryChallenge(send,"RepeatStickerKid",child.enrollment.deviceId);
  const recoverySignature=await signChallenge(child.device,"recovery",recovery);
  const verified=await send("/recovery/verify","POST",{challengeId:recovery.challengeId,nonce:recovery.nonce,method:"stickers",
    proof:{stickers,signature:recoverySignature}});
  assert.equal(verified.status,200);
  const me=(await (await send("/me","GET",undefined,child.session)).json()).data;
  assert.deepEqual(me.profile,{nickname:"Mia",gender:"girl"});
});

test("login limits include unknown names and concurrent attempts across sources", async t => {
  const {env,send} = fixture(t);
  const wrong = {username:"nobody",pinProof:randomSecret()};
  const replies = await Promise.all(Array.from({length:5},(_,i) =>
    send("/sessions","POST",wrong,null,{"CF-Connecting-IP":"source-"+i})));
  assert.deepEqual(replies.map(r=>r.status).sort(),[401,401,401,429,429]);
  assert.ok(replies.find(r=>r.status===429).headers.get("retry-after"));
  env.DB.sqlite.exec("UPDATE auth_limits SET expires=0");
  assert.equal((await send("/sessions","POST",wrong)).status,401);
});

test("API rejects invalid origins, methods, bodies and ownership fields",async t => {
  const {send,enroll} = fixture(t);
  const {session,input} = await enroll("Cat");
  assert.equal((await send("/accounts","POST",input,null,{Origin:"https://elsewhere.example"})).status,403);
  assert.equal((await send("/accounts","POST",input,null,{"Content-Type":"text/plain"})).status,415);
  assert.equal((await send("/accounts","POST",{...input,extra:"z".repeat(2500)})).status,413);
  assert.equal((await send("/me","PATCH",{},session)).status,405);
  assert.equal((await send("/me/profile","PATCH",{nickname:"abc",gender:"girl",accountId:"foo"},session)).status,422);
  assert.equal((await send("/me/profile","PATCH",{nickname:"<tag>",gender:"girl"},session)).status,422);
  const missing = await send("/unknown");
  assert.equal(missing.status,404);
  assert.equal(missing.headers.get("cache-control"),"no-store");
});

test("SQLite persists owned profiles and idempotent first story checkpoint across reopening",async t => {
  const directory = mkdtempSync(join(tmpdir(),"paw-phase2a-"));
  const file = join(directory,"demo.sqlite");
  const {send,env,enroll} = fixture(t,file);
  const a = await enroll("One"), b = await enroll("Two");
  const start = {kind:"level",levelId:1};
  assert.equal((await send("/me/runs","POST",start,a.session)).status,409);
  assert.equal((await send("/me/profile","PATCH",{nickname:"Mia",gender:"girl"},a.session)).status,200);
  assert.equal((await send("/me/runs","POST",{...start,levelId:2},a.session)).status,422);
  const created = await send("/me/runs","POST",start,a.session);
  assert.equal(created.status,201);
  const {data:run} = await created.json();
  assert.equal((await send("/me/runs","POST",start,a.session)).status,200);
  const path = "/me/runs/"+run.id+"/events";
  const event = {eventId:randomUUID(),type:"advanceStory",revision:0};
  assert.equal((await send(path,"POST",event,b.session)).status,404);
  assert.equal((await send(path,"POST",{...event,revision:1},a.session)).status,409);
  const writes = await Promise.all([send(path,"POST",event,a.session),send(path,"POST",event,a.session)]);
  assert.deepEqual(writes.map(r=>r.status),[200,200]);
  assert.equal((await send(path,"POST",{...event,eventId:randomUUID()},a.session)).status,409);
  env.DB.sqlite.close();
  env.DB = openDemoDatabase(file);
  const {data} = await (await send("/me","GET",undefined,a.session)).json();
  assert.deepEqual(data.run,{id:run.id,page:1,revision:1});
  assert.deepEqual(data.profile,{nickname:"Mia",gender:"girl"});
  assert.equal((await (await send("/me","GET",undefined,b.session)).json()).data.run,null);
  t.after(() => rmSync(directory,{recursive:true,force:true}));
});

test("migration enforces ownership and legal checkpoint values; batches roll back on failure",async t => {
  const {env,enroll} = fixture(t);
  const {sqlite} = env.DB;
  assert.throws(()=>sqlite.prepare("INSERT INTO profiles VALUES (?,?,?)").run("missing","Mia","girl"),/FOREIGN KEY/);
  await enroll("Test");
  const {id} = sqlite.prepare("SELECT id FROM accounts").get();
  assert.throws(()=>env.DB.batch([
    env.DB.prepare("INSERT INTO profiles VALUES (?,?,?)").bind(id,"Mia","girl"),
    env.DB.prepare("INSERT INTO story_runs(id,account_id,page) VALUES (?,?,?)").bind("test",id,8),
  ]),/CHECK/);
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM profiles").get().n,0);
});

test("backup-code recovery resets PIN on a replacement device, rotates the code, revokes sessions, and preserves progress",async t=>{
  const {env,send,enroll}=fixture(t);
  const child=await enroll("RecoverKid");
  await send("/me/profile","PATCH",{nickname:"Mia",gender:"girl"},child.session);
  const runRes=await send("/me/runs","POST",{kind:"level",levelId:1},child.session);
  const run=(await runRes.json()).data;
  await send(`/me/runs/${run.id}/events`,"POST",{eventId:randomUUID(),revision:0,type:"advanceStory"},child.session);
  const secondLogin=await send("/sessions","POST",child.input);
  const secondSession=cookieFrom(secondLogin);

  const rawAccount=env.DB.sqlite.prepare("SELECT id,recovery_verifier,sticker_verifier FROM accounts WHERE username=?").get("RecoverKid");
  assert.notEqual(rawAccount.recovery_verifier,child.recoveryCode);
  assert.notEqual(rawAccount.sticker_verifier,child.input.pinProof);
  const me=await (await send("/me","GET",undefined,child.session)).json();
  assert.deepEqual(Object.keys(me.data).sort(),["activity","hearts","profile","progress","recoveryReady","run","settings","username"]);

  const replacement=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
  const deviceId=randomUUID();
  const challenge=await recoveryChallenge(send,"RecoverKid",deviceId);
  const codeChars=child.recoveryCode.replace(/[^A-Z0-9]/gi,"").slice(3);
  const copiedCode=` PAW-${codeChars.slice(0,4)}-${codeChars.slice(4,8)} \n ${codeChars.slice(8,12)}-${codeChars.slice(12,16)} `;
  const verify=await send("/recovery/verify","POST",{challengeId:challenge.challengeId,nonce:challenge.nonce,method:"code",proof:copiedCode});
  assert.equal(verify.status,200);
  const grant=cookieFrom(verify,"__Host-paw_recovery");
  const newPinProof=randomSecret();
  const reset=await send("/recovery/reset","POST",{pinProof:newPinProof,stickers:["rainbow","star","flower"],deviceId,
    devicePublicKey:await crypto.subtle.exportKey("jwk",replacement.publicKey)},grant);
  assert.equal(reset.status,200);
  const resetData=(await reset.json()).data;
  assert.notEqual(resetData.recoveryCode,child.recoveryCode);
  assert.match(resetData.recoveryCode,/^PAW-[0-9A-HJKMNP-TV-Z]{4}(?:-[0-9A-HJKMNP-TV-Z]{4}){3}$/);
  assert.equal((await send("/me","GET",undefined,child.session)).status,401);
  assert.equal((await send("/me","GET",undefined,secondSession)).status,401);

  const replayChallenge=await recoveryChallenge(send,"RecoverKid",deviceId);
  assert.equal((await send("/recovery/verify","POST",{challengeId:replayChallenge.challengeId,nonce:replayChallenge.nonce,
    method:"code",proof:child.recoveryCode})).status,401);
  const login=await send("/sessions","POST",{username:"RecoverKid",pinProof:newPinProof});
  assert.equal(login.status,200);
  const newSession=cookieFrom(login);
  const persisted=await (await send("/me","GET",undefined,newSession)).json();
  assert.deepEqual(persisted.data.profile,{nickname:"Mia",gender:"girl"});
  assert.deepEqual(persisted.data.run,{id:run.id,page:1,revision:1});
  const reauthChallenge=await send("/me/reauth/challenges","POST",{deviceId},newSession);
  const authData=(await reauthChallenge.json()).data;
  const reauthSignature=await signChallenge(replacement,"reauth",authData);
  const rotated=await send("/me/recovery-code","POST",{challengeId:authData.challengeId,nonce:authData.nonce,
    signature:reauthSignature,pinProof:newPinProof,stickers:["paw","star","sun"]},newSession);
  assert.equal(rotated.status,200);
  const rotatedCode=(await rotated.json()).data.recoveryCode;
  assert.notEqual(rotatedCode,resetData.recoveryCode);
  assert.equal((await send("/me/recovery-code","POST",{challengeId:authData.challengeId,nonce:authData.nonce,
    signature:reauthSignature,pinProof:newPinProof,stickers:["paw","star","sun"]},newSession)).status,401);
});

test("sticker recovery requires the enrolled device signature and recovery challenges expire",async t=>{
  const {env,send,enroll}=fixture(t);
  const child=await enroll("StickerKid");
  const expired=await recoveryChallenge(send,"StickerKid",child.enrollment.deviceId);
  env.DB.sqlite.prepare("UPDATE auth_challenges SET expires=0 WHERE id=?").run(expired.challengeId);
  assert.equal((await send("/recovery/verify","POST",{challengeId:expired.challengeId,nonce:expired.nonce,
    method:"code",proof:child.recoveryCode})).status,401);

  const badStickers=await recoveryChallenge(send,"StickerKid",child.enrollment.deviceId);
  const badSig=await signChallenge(child.device,"recovery",badStickers);
  assert.equal((await send("/recovery/verify","POST",{challengeId:badStickers.challengeId,nonce:badStickers.nonce,
    method:"stickers",proof:{stickers:["paw","heart","star"],signature:badSig}})).status,401);
  const wrongDevice=await recoveryChallenge(send,"StickerKid",randomUUID());
  const wrongSignature=await signChallenge(child.device,"recovery",wrongDevice);
  assert.equal((await send("/recovery/verify","POST",{challengeId:wrongDevice.challengeId,nonce:wrongDevice.nonce,
    method:"stickers",proof:{stickers:child.enrollment.stickers,signature:wrongSignature}})).status,401);
  const trusted=await recoveryChallenge(send,"StickerKid",child.enrollment.deviceId);
  const signature=await signChallenge(child.device,"recovery",trusted);
  const accepted=await send("/recovery/verify","POST",{challengeId:trusted.challengeId,nonce:trusted.nonce,
    method:"stickers",proof:{stickers:child.enrollment.stickers,signature}});
  assert.equal(accepted.status,200);
  assert.match(accepted.headers.get("set-cookie"),/__Host-paw_recovery=.*HttpOnly; SameSite=Strict/);
  env.DB.sqlite.exec("UPDATE recovery_grants SET expires=0");
  const resetDevice=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
  const expiredReset=await send("/recovery/reset","POST",{pinProof:randomSecret(),stickers:["paw","heart","flower"],
    deviceId:randomUUID(),devicePublicKey:await crypto.subtle.exportKey("jwk",resetDevice.publicKey)},cookieFrom(accepted,"__Host-paw_recovery"));
  assert.equal(expiredReset.status,401);
});

test("recovery grants are single-use under concurrent resets and recovery attempts are durably limited",async t=>{
  const {env,send,enroll}=fixture(t);
  const child=await enroll("RaceKid");
  const newDevice=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
  const deviceId=randomUUID();
  const challenge=await recoveryChallenge(send,"RaceKid",deviceId);
  const verified=await send("/recovery/verify","POST",{challengeId:challenge.challengeId,nonce:challenge.nonce,
    method:"code",proof:child.recoveryCode});
  const grant=cookieFrom(verified,"__Host-paw_recovery");
  const parallelChallenge=await recoveryChallenge(send,"RaceKid",randomUUID());
  const parallelVerified=await send("/recovery/verify","POST",{challengeId:parallelChallenge.challengeId,nonce:parallelChallenge.nonce,
    method:"code",proof:child.recoveryCode});
  const parallelGrant=cookieFrom(parallelVerified,"__Host-paw_recovery");
  const body={pinProof:randomSecret(),stickers:["paw","star","sun"],deviceId,
    devicePublicKey:await crypto.subtle.exportKey("jwk",newDevice.publicKey)};
  const attempts=await Promise.all([send("/recovery/reset","POST",body,grant),send("/recovery/reset","POST",{...body,pinProof:randomSecret()},grant)]);
  assert.deepEqual(attempts.map(r=>r.status).sort(),[200,401]);
  assert.equal((await send("/recovery/reset","POST",{...body,pinProof:randomSecret()},parallelGrant)).status,401,
    "a reset must invalidate all grants from the prior credential revision");
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM sessions WHERE account_id=(SELECT id FROM accounts WHERE username='RaceKid')").get().n,0);

  const other=await enroll("LimitKid");
  for (let i=0;i<5;i++) {
    const next=await recoveryChallenge(send,"LimitKid",other.enrollment.deviceId);
    const rejected=await send("/recovery/verify","POST",{challengeId:next.challengeId,nonce:next.nonce,method:"code",proof:"PAW-0000-0000-0000-0000"});
    assert.equal(rejected.status,401);
  }
  const blockedChallenge=await recoveryChallenge(send,"LimitKid",other.enrollment.deviceId);
  const blocked=await send("/recovery/verify","POST",{challengeId:blockedChallenge.challengeId,nonce:blockedChallenge.nonce,
    method:"code",proof:other.recoveryCode});
  assert.equal(blocked.status,429);
  assert.ok(env.DB.sqlite.prepare("SELECT count(*) AS n FROM auth_limits WHERE subject NOT LIKE '%LimitKid%'").get().n>0);
});

test("recovery proofs cannot cross account boundaries",async t=>{
  const {env,send,enroll}=fixture(t);
  const one=await enroll("BoundaryOne"),two=await enroll("BoundaryTwo");
  const challenge=await recoveryChallenge(send,"BoundaryOne",randomUUID());
  const before=env.DB.sqlite.prepare("SELECT recovery_verifier FROM accounts WHERE username=?").get("BoundaryOne").recovery_verifier;
  assert.equal((await send("/recovery/verify","POST",{challengeId:challenge.challengeId,nonce:challenge.nonce,
    method:"code",proof:two.recoveryCode})).status,401);
  assert.equal(before,env.DB.sqlite.prepare("SELECT recovery_verifier FROM accounts WHERE username=?").get("BoundaryOne").recovery_verifier);
});

test("versioned SQLite migration upgrades Phase 2A data without deleting accounts or checkpoints",t=>{
  const directory=mkdtempSync(join(tmpdir(),"paw-phase2b-upgrade-"));
  const file=join(directory,"legacy.sqlite");
  const old=new DatabaseSync(file);
  old.exec("PRAGMA foreign_keys=ON;"+readFileSync(new URL("../migrations/0001_phase2a.sql",import.meta.url),"utf8"));
  old.prepare("INSERT INTO accounts(id,username,verifier) VALUES (?,?,?)").run("legacy-id","LegacyKid","a".repeat(64));
  old.prepare("INSERT INTO profiles VALUES (?,?,?)").run("legacy-id","Mia","girl");
  old.prepare("INSERT INTO story_runs(id,account_id,page,revision,event_id) VALUES (?,?,?,?,?)").run("legacy-run","legacy-id",1,1,"legacy-event");
  old.exec("PRAGMA user_version=1;");
  old.close();
  const upgraded=openDemoDatabase(file);
  assert.equal(upgraded.sqlite.prepare("PRAGMA user_version").get().user_version,8);
  const profile=upgraded.sqlite.prepare("SELECT nickname,gender FROM profiles WHERE account_id='legacy-id'").get();
  const run=upgraded.sqlite.prepare("SELECT page,revision FROM story_runs WHERE account_id='legacy-id'").get();
  assert.equal(profile.nickname,"Mia"); assert.equal(profile.gender,"girl");
  assert.equal(run.page,1); assert.equal(run.revision,1);
  assert.equal(upgraded.sqlite.prepare("SELECT sticker_verifier,recovery_verifier FROM accounts WHERE id='legacy-id'").get().recovery_verifier,null);
  upgraded.sqlite.close();
  rmSync(directory,{recursive:true,force:true});
});

test("a copy of the persistent demo upgrades a pre-recovery account without losing its profile or progress",async t=>{
  const persistent=join(process.cwd(),".wrangler","paw-demo","game.sqlite");
  if(!existsSync(persistent)){t.skip("Persistent local demo database is not present");return;}
  const directory=mkdtempSync(join(tmpdir(),"paw-persistent-lifecycle-")),file=join(directory,"game.sqlite");
  const source=new DatabaseSync(persistent,{readOnly:true});
  try { await backup(source,file); } finally { source.close(); }
  const env={DB:openDemoDatabase(file),AUTH_PEPPER:randomSecret()};
  t.after(()=>{env.DB.sqlite.close();rmSync(directory,{recursive:true,force:true,maxRetries:5,retryDelay:100});});
  const old=env.DB.sqlite.prepare(`SELECT a.id,a.username FROM accounts a JOIN profiles p ON p.account_id=a.id
    WHERE a.sticker_verifier IS NULL AND a.recovery_verifier IS NULL LIMIT 1`).get();
  if(!old){t.skip("Persistent demo has no pre-recovery account to upgrade");return;}
  const before=env.DB.sqlite.prepare("SELECT count(*) AS n FROM accounts").get().n;
  const profileBefore=env.DB.sqlite.prepare("SELECT nickname,gender FROM profiles WHERE account_id=?").get(old.id);
  const pinProof=randomSecret();
  const pinVerifier=createHmac("sha256",env.AUTH_PEPPER).update(`pin:${old.username.toLowerCase()}:${pinProof}`).digest("hex");
  env.DB.sqlite.prepare("UPDATE accounts SET verifier=? WHERE id=?").run(pinVerifier,old.id);
  async function send(path,method="GET",body,session,headers={}) {
    return worker.fetch(new Request(origin+"/api/v1"+path,{method,headers:{Origin:origin,"Content-Type":"application/json",
      ...(session&&{Cookie:session}),...headers},body:body===undefined?undefined:JSON.stringify(body)}),env);
  }
  const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
  const deviceId=randomUUID(),devicePublicKey=await crypto.subtle.exportKey("jwk",pair.publicKey);
  const login=await send("/sessions","POST",{username:old.username,pinProof,deviceId,devicePublicKey});
  assert.equal(login.status,200);
  const session=cookieFrom(login),current=await send("/me","GET",undefined,session,{"X-Paw-User":old.username});
  const beforeMe=(await current.json()).data;
  assert.equal(beforeMe.recoveryReady,false);
  assert.deepEqual({...beforeMe.profile},{...profileBefore});
  const runReply=await send("/me/runs","POST",{kind:"level",levelId:1},session,{"X-Paw-User":old.username});
  assert.ok(runReply.status===200||runReply.status===201);
  const runBefore=(await (await send("/me","GET",undefined,session,{"X-Paw-User":old.username})).json()).data.run;
  const challengeReply=await send("/me/reauth/challenges","POST",{deviceId},session,{"X-Paw-User":old.username});
  const challenge=(await challengeReply.json()).data;
  const signature=await signChallenge(pair,"reauth",challenge);
  const stickers=["mango","mango","star"];
  const enrolled=await send("/me/recovery-code","POST",{challengeId:challenge.challengeId,nonce:challenge.nonce,signature,pinProof,stickers},session,{"X-Paw-User":old.username});
  assert.equal(enrolled.status,200);
  const after=(await (await send("/me","GET",undefined,session,{"X-Paw-User":old.username})).json()).data;
  assert.equal(after.recoveryReady,true);
  assert.deepEqual({...after.profile},{...profileBefore});
  assert.deepEqual(after.run,runBefore);
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM accounts").get().n,before);
});

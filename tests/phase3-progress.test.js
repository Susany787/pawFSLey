import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import worker from "../worker/media.js";
import { openDemoDatabase } from "../scripts/phase2a-sqlite.mjs";

import { createCheckpointQueue } from "../js/core/checkpoint-queue.js";
import { LEVELS } from "../js/data/content.js";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const origin="https://phase3.example";
const secret=()=>randomBytes(32).toString("hex");
function fixture(t,file=":memory:") {
  const env={DB:openDemoDatabase(file),AUTH_PEPPER:secret()};
  t.after(()=>env.DB.sqlite.close());
  const send=(path,method="GET",body,session,headers={})=>worker.fetch(new Request(origin+"/api/v1"+path,{
    method,headers:{Origin:origin,"Content-Type":"application/json",...(session?{Cookie:session}:{}),...headers},
    body:body===undefined?undefined:JSON.stringify(body),
  }),env);
  async function enroll(username) {
    const key=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
    const body={username,pinProof:secret(),stickers:["mango","sun","star"],deviceId:randomUUID(),enrollmentKey:secret(),
      recoveryCode:"PAW-ABCD-EFGH-JKMN-PQRS",devicePublicKey:await crypto.subtle.exportKey("jwk",key.publicKey)};
    const response=await send("/accounts","POST",body);
    assert.equal(response.status,201);
    return {pinProof:body.pinProof,session:response.headers.get("set-cookie").split(";")[0],id:env.DB.sqlite.prepare("SELECT id FROM accounts WHERE username=?").get(username).id};
  }
  return {env,send,enroll};
}
const cp=(patch={})=>({phaseIndex:0,highestStepIndex:0,storyPage:0,storyFurthest:0,lessonIndex:0,lessonFurthest:0,...patch});
const event=(revision,levelId=1,checkpoint=cp())=>({eventId:randomUUID(),revision,type:"checkpoint",levelId,checkpoint});

test("authenticated progress snapshot is scoped to account and preserves Phase 2 run records",async t=>{
  const {env,send,enroll}=fixture(t), a=await enroll("ProgressA"), b=await enroll("ProgressB");
  await send("/me/profile","PATCH",{nickname:"Mia",gender:"girl"},a.session);
  const run=await send("/me/runs","POST",{kind:"level",levelId:1},a.session);
  assert.equal(run.status,201);
  const before=(await (await send("/me/progress","GET",undefined,a.session)).json()).data;
  assert.deepEqual(before,{revision:0,levelProgress:{},completedLevels:[],learnedSigns:[],badges:[],clues:{}});
  const insertSign=env.DB.sqlite.prepare("INSERT OR IGNORE INTO learned_signs(account_id,sign_id) VALUES (?,?)");
  for(const sign of LEVELS.flatMap(level=>level.signs)) insertSign.run(a.id,sign.id);
  const saved=await send("/me/progress/events","POST",event(0,1,cp({storyPage:1,storyFurthest:1})),a.session);
  assert.equal(saved.status,200);
  const acknowledgement=(await saved.json()).data;
  assert.deepEqual(acknowledgement,{revision:1,levelId:1,checkpoint:{...cp({storyPage:1,storyFurthest:1}),updatedAt:acknowledgement.checkpoint.updatedAt}});
  assert.equal(Number.isFinite(acknowledgement.checkpoint.updatedAt),true);
  const response=(await (await send("/me","GET",undefined,a.session)).json()).data;
  assert.equal(response.run.page,0);
  assert.equal(response.progress.revision,1);
  assert.equal(response.progress.levelProgress["1"].storyPage,1);
  assert.ok(Buffer.byteLength(JSON.stringify(acknowledgement))<Buffer.byteLength(JSON.stringify(response.progress)),
    "normal checkpoint acknowledgement should be smaller than the account progress snapshot");
  assert.deepEqual((await (await send("/me/progress","GET",undefined,b.session)).json()).data,
    {revision:0,levelProgress:{},completedLevels:[],learnedSigns:[],badges:[],clues:{}});
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM story_runs").get().n,1);
});

test("a migrated first story panel counts toward the next checkpoint but never unlocks the quiz",async t=>{
  const {send,enroll}=fixture(t), child=await enroll("LegacyPanel");
  const postPage=page=>send("/me/progress/events","POST",event(0,1,cp({storyPage:page,storyFurthest:page})),child.session);
  await send("/me/profile","PATCH",{nickname:"Mia",gender:"girl"},child.session);
  const run=(await (await send("/me/runs","POST",{kind:"level",levelId:1},child.session)).json()).data;
  assert.equal((await postPage(2)).status,422);
  assert.equal((await send(`/me/runs/${run.id}/events`,"POST",{eventId:randomUUID(),revision:0,type:"advanceStory"},child.session)).status,200);
  const early=await send("/me/levels/1/quiz","POST",{eventId:randomUUID()},child.session);
  assert.equal(early.status,409);
  assert.equal((await early.json()).error.code,"lesson_required");
  assert.equal((await postPage(3)).status,422);
  const next=await postPage(2);
  assert.equal(next.status,200);
  const ack=(await next.json()).data;
  assert.equal(ack.checkpoint.storyFurthest,2);
  assert.equal(ack.revision,1);
  assert.equal((await (await send("/me/progress","GET",undefined,child.session)).json()).data.levelProgress[1].storyFurthest,2);
});

test("checkpoint events are idempotent, revision guarded, sequential and retry safe",async t=>{
  const {env,send,enroll}=fixture(t), child=await enroll("CheckpointKid");
  const first=event(0,1,cp({storyPage:1,storyFurthest:1}));
  assert.equal((await send("/me/progress/events","POST",first,child.session)).status,200);
  const replay=await send("/me/progress/events","POST",first,child.session);
  assert.equal(replay.status,200);
  assert.equal((await replay.json()).data.replayed,true);
  assert.equal(env.DB.sqlite.prepare("SELECT revision FROM gameplay_state").get().revision,1);
  assert.equal((await send("/me/progress/events","POST",event(0,1,cp({storyPage:2,storyFurthest:2})),child.session)).status,409);
  const second=event(1,1,cp({phaseIndex:1,highestStepIndex:1,storyPage:1,storyFurthest:1}));
  assert.equal((await send("/me/progress/events","POST",second,child.session)).status,200);
  assert.equal((await send("/me/progress/events","POST",event(2,1,cp({phaseIndex:4,highestStepIndex:4})),child.session)).status,422);
  assert.equal((await send("/me/progress/events","POST",event(2,1,cp({phaseIndex:2,highestStepIndex:2,storyPage:1,storyFurthest:1})),child.session)).status,200);
  for(let phaseIndex=3;phaseIndex<=5;phaseIndex+=1) {
    assert.equal((await send("/me/progress/events","POST",event(phaseIndex,1,cp({phaseIndex,highestStepIndex:phaseIndex,storyPage:1,storyFurthest:1})),child.session)).status,200);
  }
  assert.equal((await send("/me/progress/events","POST",event(6,1,cp({phaseIndex:6,highestStepIndex:6,storyPage:1,storyFurthest:1})),child.session)).status,422);
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM gameplay_events").get().n,6);
});

test("15 rapid checkpoints at 1.08s each finish without a quiz-gate total timeout",async()=>{
  const latencyMs=1080, count=15, ids=Array.from({length:count},()=>randomUUID());
  let revision=0, failure, started=Date.now();
  const submitted=[];
  const storage={list:async()=>[],save:async()=>{},remove:async()=>{}};
  const queue=createCheckpointQueue("LatencyKid",{
    current:()=>true,revision:()=>revision,
    apply:snapshot=>{revision=snapshot.revision;},failed:error=>{failure=error;},
  },storage,async(_path,_method,body)=>{
    submitted.push(body.eventId);
    assert.equal(body.revision,revision);
    await delay(latencyMs);
    return {revision:revision+1,levelProgress:{}};
  });
  for(const eventId of ids) queue.add({eventId,type:"checkpoint",levelId:1,checkpoint:cp({storyPage:1,storyFurthest:1})});
  await queue.wait();
  assert.ok(Date.now()-started>15000,"the realistic serialized backlog exceeds the former 15-second gate deadline");
  assert.deepEqual(submitted,ids);
  assert.equal(new Set(submitted).size,count);
  assert.equal(revision,count);
  assert.equal(failure,undefined);
});

test("checkpoint timeout after server commit retries the same idempotency event",async t=>{
  const {env,send,enroll}=fixture(t), child=await enroll("TimeoutAckKid");
  const rows=new Map(), submitted=[];
  const storage={list:async()=>[],save:async(_account,item,createdAt)=>rows.set(item.eventId,{event:item,createdAt}),remove:async(_account,ids)=>ids.forEach(id=>rows.delete(id))};
  let lost=true,snapshot;
  const queue=createCheckpointQueue("TimeoutAckKid",{
    current:()=>true,revision:()=>snapshot?.revision??0,apply:value=>{snapshot=value;},failed:()=>{},
  },storage,async(path,method,body)=>{
    submitted.push(body.eventId);
    const response=await send(path,method,body,child.session),json=await response.json();
    if(!response.ok)throw Object.assign(new Error(json.error.code),{status:response.status});
    if(lost){lost=false;throw Object.assign(new Error("response deadline elapsed after commit"),{name:"TimeoutError"});}
    return json.data;
  });
  const pending=event(0,1,cp({storyPage:1,storyFurthest:1}));
  queue.add(pending);
  await queue.wait();
  assert.deepEqual(submitted,[pending.eventId,pending.eventId]);
  assert.equal(rows.size,0);
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM gameplay_events WHERE event_id=?").get(pending.eventId).n,1);
  assert.equal(snapshot.revision,1);
});

test("checkpoint level access requires server completion and cross-account requests cannot write another player's state",async t=>{
  const {env,send,enroll}=fixture(t), a=await enroll("LevelA"), b=await enroll("LevelB");
  assert.equal((await send("/me/progress/events","POST",event(0,2),a.session)).status,403);
  env.DB.sqlite.prepare("INSERT INTO level_completions(account_id,level_id,completed_at) VALUES (?,1,?)").run(a.id,Date.now());
  let revision=0;
  for(let levelId=2;levelId<=10;levelId+=1) {
    const response=await send("/me/progress/events","POST",event(revision,levelId),a.session);
    assert.equal(response.status,200,`level ${levelId} should accept its unlocked checkpoint`);
    revision+=1;
    if(levelId<10) env.DB.sqlite.prepare("INSERT INTO level_completions(account_id,level_id,completed_at) VALUES (?,?,?)").run(a.id,levelId,Date.now());
  }
  assert.equal((await send("/me/progress/events","POST",event(0,2),b.session,{"X-Paw-User":"LevelA"})).status,409);
  assert.equal((await (await send("/me/progress","GET",undefined,b.session)).json()).data.revision,0);
  assert.equal((await send("/me/progress/events","POST",{...event(0),accountId:a.id},b.session)).status,422);
});

test("concurrent different checkpoint events allow one revision and return a reconciliable conflict",async t=>{
  const {env,send,enroll}=fixture(t), child=await enroll("ConcurrentKid");
  const a=event(0,1,cp({storyPage:1,storyFurthest:1})), b=event(0,1,cp({storyPage:1,storyFurthest:1}));
  const responses=await Promise.all([send("/me/progress/events","POST",a,child.session),send("/me/progress/events","POST",b,child.session)]);
  assert.equal(responses.filter(r=>r.status===200).length,1);
  assert.equal(responses.filter(r=>r.status===409).length,1);
  assert.equal(env.DB.sqlite.prepare("SELECT revision FROM gameplay_state").get().revision,1);
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM gameplay_events").get().n,1);
});

function queueFixture(child,send) {
  const rows=new Map(), posted=[];
  let snapshot={revision:0,levelProgress:{}}, offline=false, loseAck=false;
  const storage={
    list:async()=>structuredClone([...rows.values()]),
    save:async(account,event,createdAt)=>rows.set(event.eventId,structuredClone({event,createdAt})),
    remove:async(account,ids)=>ids.forEach(id=>rows.delete(id)),
  };
  async function request(path,method,body) {
    if (body) posted.push(body.eventId);
    if (offline) throw new TypeError("offline");
    const res=await send(path,method,body,child.session);
    const json=await res.json();
    if (!res.ok) throw Object.assign(new Error(json.error.code),{status:res.status});
    if (loseAck && body) { loseAck=false; offline=true; throw new TypeError("lost acknowledgment"); }
    return json.data;
  }
  return {rows,posted,get snapshot(){return snapshot;},connect:()=>{offline=false;},
    loseNextAck:()=>{loseAck=true;},
    open:()=>createCheckpointQueue("child",{current:()=>true,revision:()=>snapshot.revision,
      apply:value=>{
        if(Number.isInteger(value.levelId)&&value.checkpoint) snapshot={...snapshot,revision:value.revision,
          levelProgress:{...snapshot.levelProgress,[value.levelId]:value.checkpoint},
          ...(value.learnedSign&&{learnedSigns:[...new Set([...(snapshot.learnedSigns??[]),value.learnedSign])]})};
        else snapshot=value;
      },failed:()=>{}},storage,request)};
}

test("rejected legacy review at revision zero reconciles without submitting dependent checkpoints",async t=>{
  const {send,enroll}=fixture(t), child=await enroll("ReviewKid");
  await send("/me/profile","PATCH",{nickname:"Mia",gender:"girl"},child.session);
  const run=(await (await send("/me/runs","POST",{kind:"level",levelId:1},child.session)).json()).data;
  await send("/me/runs/"+run.id+"/events","POST",{eventId:randomUUID(),revision:0,type:"advanceStory"},child.session);
  const client=queueFixture(child,send), queue=client.open();
  const invalid=event(0,1,cp({phaseIndex:3,highestStepIndex:5,storyPage:3,storyFurthest:6,lessonIndex:27,lessonFurthest:27}));
  queue.add(invalid);
  queue.add(event(0,1,{...invalid.checkpoint,phaseIndex:5}));
  await assert.rejects(queue.wait(),/invalid_checkpoint/);
  assert.deepEqual(client.posted,[invalid.eventId]);
  assert.equal(client.rows.size,0);
  assert.deepEqual(client.snapshot.levelProgress,{});
  assert.equal(client.snapshot.revision,0);
  await assert.rejects(queue.wait(),/invalid_checkpoint/);
  await queue.retry();
  queue.add(event(0,1,cp({storyPage:2,storyFurthest:2})));
  await queue.wait();
  assert.equal(client.snapshot.levelProgress[1].storyPage,2);
});

test("pending story and lesson events survive a lost acknowledgment and reopen in order",async t=>{
  const {send,enroll,env}=fixture(t), child=await enroll("OfflineKid");
  const client=queueFixture(child,send), queue=client.open();
  const first=event(0,1,cp({storyPage:1,storyFurthest:1}));
  const next=event(1,1,{...first.checkpoint,phaseIndex:1,highestStepIndex:1});
  client.loseNextAck();
  queue.add(first);
  queue.add(next);
  await assert.rejects(queue.wait(),/offline/);
  assert.deepEqual([...client.rows.keys()],[first.eventId,next.eventId]);
  assert.deepEqual([...new Set(client.posted)],[first.eventId]);
  client.connect();
  await client.open().wait();
  assert.equal(client.rows.size,0);
  assert.equal(client.snapshot.revision,2);
  assert.equal(client.snapshot.levelProgress[1].phaseIndex,1);
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM gameplay_events").get().n,2);
});

test("two confirmed completions and an unfinished Level 3 survive database reopen and a new login",async t=>{
  const dir=mkdtempSync(join(tmpdir(),"paw-progress-"));

  const file=join(dir,"progress.sqlite"), {env,send,enroll}=fixture(t,file);
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const child=await enroll("ReturnKid");
  await send("/me/profile","PATCH",{nickname:"Mia",gender:"girl"},child.session);
  let revision=0;
  for(const levelId of [1,2]){
    const phase=LEVELS[levelId-1].flow.length-2;
    env.DB.sqlite.prepare("INSERT INTO level_checkpoints VALUES (?,?,?,?,0,0,0,0,?,?)").run(child.id,levelId,phase,phase,revision,Date.now());
    env.DB.sqlite.prepare("INSERT INTO quiz_attempts(id,account_id,level_id,start_event_id,questions_json,status,clue_solved,created_at,updated_at) VALUES (?,?,?,?,'[]','passed',1,0,0)").run(randomUUID(),child.id,levelId,randomUUID());
    const res=await send("/me/levels/"+levelId+"/complete","POST",{eventId:randomUUID(),revision},child.session);
    assert.equal(res.status,200);
    revision=(await res.json()).data.progress.revision;
  }
  const third=await send("/me/progress/events","POST",event(revision,3,cp({storyPage:1,storyFurthest:1})),child.session);
  assert.equal(third.status,200);
  assert.equal((await send("/sessions/current","DELETE",undefined,child.session)).status,204);
  env.DB.sqlite.close();
  env.DB=openDemoDatabase(file);
  const login=await send("/sessions","POST",{username:"ReturnKid",pinProof:child.pinProof});
  assert.equal(login.status,200);
  const me=await send("/me","GET",undefined,login.headers.get("set-cookie").split(";")[0]);
  const {progress}= (await me.json()).data;
  assert.deepEqual(progress.completedLevels,[1,2]);
  assert.deepEqual(progress.badges,["level-1","level-2"]);
  assert.deepEqual(Object.keys(progress.levelProgress),["3"]);
  assert.equal(progress.levelProgress[3].storyPage,1);
});

test("a durable checkpoint can be acknowledged while the next IndexedDB write is pending",async ()=>{
  const laterWrite=Promise.withResolvers(), firstAck=Promise.withResolvers();
  const durable=[], submitted=[];
  const queue=createCheckpointQueue("child",{
    current:()=>true, revision:()=>submitted.length,
    apply:()=>{ if(submitted.length===1) firstAck.resolve(); }, failed:reason=>firstAck.reject(reason),
  },{
    list:async()=>[], remove:async()=>{},
    save:async(_account,e)=>{ if(e.eventId==="second") await laterWrite.promise; durable.push(e.eventId); },
  },async(_path,_method,e)=>{
    assert.ok(durable.includes(e.eventId));
    submitted.push(e.eventId);
    return {};
  });
  queue.add({eventId:"first"});
  queue.add({eventId:"second"});
  await firstAck.promise;
  assert.deepEqual(submitted,["first"]);
  laterWrite.resolve();
  await queue.wait();
  assert.deepEqual(submitted,["first","second"]);
});

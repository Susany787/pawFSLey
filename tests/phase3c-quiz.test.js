import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import worker from "../worker/media.js";
import { openDemoDatabase } from "../scripts/phase2a-sqlite.mjs";
import { LEVELS } from "../js/data/content.js";

const origin="https://quiz.example", secret=()=>randomBytes(32).toString("hex");
function fixture(t) {
  const env={DB:openDemoDatabase(":memory:"),AUTH_PEPPER:secret()};
  t.after(()=>env.DB.sqlite.close());
  let now=Date.now(); const originalNow=Date.now; Date.now=()=>now; t.after(()=>{Date.now=originalNow;});
  const send=(path,method="GET",body,session)=>worker.fetch(new Request(origin+"/api/v1"+path,{method,headers:{Origin:origin,"Content-Type":"application/json",...(session?{Cookie:session}:{})},body:body===undefined?undefined:JSON.stringify(body)}),env);
  async function enroll(username) {
    const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
    const pinProof=secret();
    const res=await send("/accounts","POST",{username,pinProof,stickers:["mango","sun","star"],deviceId:randomUUID(),
      enrollmentKey:secret(),recoveryCode:"PAW-ABCD-EFGH-JKMN-PQRS",devicePublicKey:await crypto.subtle.exportKey("jwk",pair.publicKey)});
    assert.equal(res.status,201); return {pinProof,id:env.DB.sqlite.prepare("SELECT id FROM accounts WHERE username=?").get(username).id,
      session:res.headers.get("set-cookie").split(";")[0]};
  }
  function seedQuiz(account,levelId) {
    const level=LEVELS[levelId-1], quizIndex=level.flow.findIndex(step=>step.type==="quiz");
    env.DB.sqlite.prepare("INSERT INTO profiles(account_id,nickname,gender) VALUES (?,?,?)").run(account.id,"Mia","girl");
    if(levelId>1) env.DB.sqlite.prepare("INSERT INTO level_completions(account_id,level_id,completed_at) VALUES (?,?,?)").run(account.id,levelId-1,now);
    env.DB.sqlite.prepare("INSERT INTO gameplay_state(account_id,revision,updated_at,hearts,heart_restore_at,heart_revision) VALUES (?,0,?,5,NULL,0)").run(account.id,now);
    env.DB.sqlite.prepare(`INSERT INTO level_checkpoints(account_id,level_id,phase_index,highest_step_index,story_page,story_furthest,lesson_index,lesson_furthest,revision,updated_at)
      VALUES (?,?,?, ?,0,0,?,?,0,?)`).run(account.id,levelId,quizIndex,quizIndex,level.signs.length-1,level.signs.length-1,now);
    return {quizIndex,level};
  }
  return {env,send,enroll,seedQuiz,get now(){return now;},set now(value){now=value;}};
}
const path=(levelId,suffix="")=>`/me/levels/${levelId}/quiz${suffix}`;
const start=(send,levelId,session,eventId=randomUUID())=>send(path(levelId),"POST",{eventId},session);
const privateQuestions=(env,attemptId)=>JSON.parse(env.DB.sqlite.prepare("SELECT questions_json FROM quiz_attempts WHERE id=?").get(attemptId).questions_json);
function answerFor(question,correct=true) {
  if(question.kind==="name-the-sign"||question.kind==="sign-selection") {
    const value=correct?question.sign.id:question.options.find(option=>option.id!==question.sign.id).id;
    return {type:"choice",value};
  }
  if(question.kind==="match-pairs") return correct
    ? {type:"match",signId:question.pairs[0].id,wordId:question.pairs[0].id}
    : {type:"match",signId:question.pairs[0].id,wordId:question.pairs[1].id};
  const value=question.sequence.map(sign=>sign.id);
  if(!correct) value.reverse();
  return {type:"sequence",value};
}
function answerBody(attempt,hearts,answer,eventId=randomUUID()) {return {eventId,attemptId:attempt.attemptId,revision:attempt.revision,
  heartRevision:hearts.revision,questionIndex:attempt.questionIndex,answer};}
function seedCompletedReplay(f,account,levelIds=[1,2,3,4,5,6,7,8,9]) {
  const db=f.env.DB.sqlite, now=f.now;
  db.prepare("INSERT INTO profiles(account_id,nickname,gender) VALUES (?,'Mia','girl')").run(account.id);
  db.prepare("INSERT INTO gameplay_state(account_id,revision,updated_at,hearts,heart_restore_at,heart_revision) VALUES (?,0,?,5,NULL,0)").run(account.id,now);
  for(let levelId=1;levelId<=10;levelId++) db.prepare("INSERT INTO level_completions(account_id,level_id,completed_at) VALUES (?,?,?)").run(account.id,levelId,now);
  for(const levelId of levelIds){
    const level=LEVELS[levelId-1], flow=level.flow ?? [], quizIndex=flow.findIndex(step=>step.type==="quiz");
    const maxLesson=Math.max(0,...flow.slice(0,quizIndex).filter(step=>step.type==="lesson").map(step=>(step.signIds ?? level.signs).length-1));
    db.prepare(`INSERT INTO level_checkpoints(account_id,level_id,phase_index,highest_step_index,story_page,story_furthest,lesson_index,lesson_furthest,revision,updated_at)
      VALUES (?,?,?,?,0,0,?,?,0,?)`).run(account.id,levelId,quizIndex,quizIndex,maxLesson,maxLesson,now);
  }
}

test("quiz access requires profile, sequential unlock, quiz checkpoint, and completed lessons",async t=>{
  const {env,send,enroll,seedQuiz}=fixture(t), child=await enroll("QuizAccess");
  assert.equal((await start(send,1,child.session)).status,409);
  seedQuiz(child,1);
  assert.equal((await start(send,2,child.session)).status,403);
  const setLesson=env.DB.sqlite.prepare("UPDATE level_checkpoints SET lesson_furthest=?,lesson_index=? WHERE account_id=?");
  setLesson.run(26,26,child.id);
  const early=await start(send,1,child.session);
  assert.equal(early.status,409);
  assert.equal((await early.json()).error.code,"lesson_required");
  setLesson.run(27,27,child.id);
  assert.equal((await start(send,1,child.session)).status,201);
  env.DB.sqlite.prepare("DELETE FROM level_checkpoints WHERE account_id=?").run(child.id);
  assert.equal((await start(send,1,child.session)).status,409);
});

test("zero hearts block a new attempt and quiz attempts remain account scoped",async t=>{
  const f=fixture(t), first=await f.enroll("QuizOwner"), second=await f.enroll("QuizGuest");
  f.seedQuiz(first,1);
  const attempt=(await (await start(f.send,1,first.session)).json()).data;
  assert.equal((await f.send(path(1),"POST",{eventId:randomUUID()},second.session)).status,409);
  f.env.DB.sqlite.prepare("UPDATE gameplay_state SET hearts=0,heart_restore_at=? WHERE account_id=?").run(f.now+180000,first.id);
  f.env.DB.sqlite.prepare("UPDATE quiz_attempts SET status='failed' WHERE id=?").run(attempt.attemptId);
  const response=await f.send(path(1),"POST",{eventId:randomUUID()},first.session);
  assert.equal(response.status,409);
  assert.equal((await response.json()).error.code,"out_of_hearts");
  assert.equal(f.env.DB.sqlite.prepare("SELECT count(*) AS n FROM quiz_attempts WHERE account_id=?").get(first.id).n,1);
  assert.equal((await f.send(path(1,"/answers"),"POST",answerBody(attempt,attempt.hearts,{type:"choice",value:"dog"}),second.session)).status,409);
});

test("server selects five unique questions, hides explicit targets, and resumes an idempotent attempt",async t=>{
  const {env,send,enroll,seedQuiz}=fixture(t), child=await enroll("QuizStart"); seedQuiz(child,1);
  const eventId=randomUUID(), response=await start(send,1,child.session,eventId);
  assert.equal(response.status,201);
  const attempt=(await response.json()).data, stored=privateQuestions(env,attempt.attemptId);
  assert.equal(stored.length,5); assert.equal(new Set(stored.map(q=>q.target)).size,5);
  assert.equal(attempt.questions.length,5); assert.ok(attempt.questions.every(q=>!Object.hasOwn(q,"target")));
  const replay=await start(send,1,child.session,eventId);
  assert.equal(replay.status,200); assert.equal((await replay.json()).data.attemptId,attempt.attemptId);
  assert.equal((await (await send("/me/hearts","GET",undefined,child.session)).json()).data.hearts,5);
});

test("wrong answers cost one heart once, correct answers advance once, and server time governs refill",async t=>{
  const f=fixture(t), child=await f.enroll("QuizHearts"); f.seedQuiz(child,1);
  const attempt=(await (await start(f.send,1,child.session)).json()).data, question=privateQuestions(f.env,attempt.attemptId)[0];
  const wrong=answerBody(attempt,attempt.hearts,answerFor(question,false));
  const first=await f.send(path(1,"/answers"),"POST",wrong,child.session), result=(await first.json()).data;
  assert.equal(first.status,200); assert.equal(result.correct,false); assert.equal(result.hearts.hearts,4);
  assert.equal(result.hearts.restoreAt,f.now+180000);
  const replay=await f.send(path(1,"/answers"),"POST",wrong,child.session);
  assert.equal((await replay.json()).data.replayed,true);
  assert.equal(f.env.DB.sqlite.prepare("SELECT count(*) AS n FROM quiz_submissions").get().n,1);
  f.now=result.hearts.restoreAt-1;
  assert.equal((await (await f.send("/me/hearts","GET",undefined,child.session)).json()).data.hearts,4);
  f.now=result.hearts.restoreAt;
  const restored=(await (await f.send("/me/hearts","GET",undefined,child.session)).json()).data;
  assert.equal(restored.hearts,5); assert.equal(restored.restoreAt,null);
  const resumed=(await (await start(f.send,1,child.session)).json()).data;
  assert.equal(resumed.attemptId,attempt.attemptId); assert.equal(resumed.questionIndex,0); assert.equal(resumed.revision,1);
  if(question.kind==="match-pairs") {
    let current=resumed;
    for(const pair of question.pairs) {
      const correct=await f.send(path(1,"/answers"),"POST",answerBody(current,current.hearts,{type:"match",signId:pair.id,wordId:pair.id}),child.session);
      const result=(await correct.json()).data;
      current={...current,revision:result.revision,questionIndex:result.questionIndexNext,hearts:result.hearts};
    }
    assert.equal(current.questionIndex,1);
  } else {
    const correct=await f.send(path(1,"/answers"),"POST",answerBody(resumed,restored,answerFor(question)),child.session);
    assert.equal((await correct.json()).data.questionIndexNext,1);
  }
  assert.equal((await f.send(path(1,"/answers"),"POST",answerBody(resumed,restored,answerFor(question)),child.session)).status,409);
  assert.equal((await f.send(path(1,"/answers"),"POST",{...wrong,hearts:5},child.session)).status,422);
});

test("different simultaneous answers at one revision cannot deduct twice",async t=>{
  const f=fixture(t), child=await f.enroll("QuizRace"); f.seedQuiz(child,1);
  const attempt=(await (await start(f.send,1,child.session)).json()).data, q=privateQuestions(f.env,attempt.attemptId)[0];
  const a=answerBody(attempt,attempt.hearts,answerFor(q,false)), b=answerBody(attempt,attempt.hearts,answerFor(q,false));
  const responses=await Promise.all([f.send(path(1,"/answers"),"POST",a,child.session),f.send(path(1,"/answers"),"POST",b,child.session)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  const hearts=(await (await f.send("/me/hearts","GET",undefined,child.session)).json()).data;
  assert.equal(hearts.hearts,4); assert.equal(f.env.DB.sqlite.prepare("SELECT count(*) AS n FROM quiz_submissions").get().n,1);
});

test("completed levels replay independently and interrupted attempts resume after a new login",async t=>{
  const f=fixture(t), child=await f.enroll("ReplayKid"); seedCompletedReplay(f,child);
  const fifth=await start(f.send,5,child.session,randomUUID());
  assert.equal(fifth.status,201);
  const firstAttempt=(await fifth.json()).data;
  const question=privateQuestions(f.env,firstAttempt.attemptId)[0];
  const wrong=await f.send(path(5,"/answers"),"POST",answerBody(firstAttempt,firstAttempt.hearts,answerFor(question,false)),child.session);
  assert.equal(wrong.status,200);
  assert.equal((await wrong.json()).data.hearts.hearts,4);
  const sixth=await start(f.send,6,child.session,randomUUID());
  assert.equal(sixth.status,201);
  const secondAttempt=(await sixth.json()).data;
  assert.equal(secondAttempt.hearts.hearts,4);
  const replayIds=new Map([[5,firstAttempt.attemptId],[6,secondAttempt.attemptId]]);
  for(const levelId of [1,2,3,4,7,8,9]){
    const response=await start(f.send,levelId,child.session,randomUUID());
    assert.equal(response.status,201);
    replayIds.set(levelId,(await response.json()).data.attemptId);
  }
  assert.equal(f.env.DB.sqlite.prepare("SELECT count(*) AS n FROM level_completions WHERE account_id=?").get(child.id).n,10);
  assert.equal(f.env.DB.sqlite.prepare("SELECT count(*) AS n FROM quiz_attempts WHERE account_id=? AND status='active'").get(child.id).n,9);
  await f.send("/sessions/current","DELETE",undefined,child.session);
  const login=await f.send("/sessions","POST",{username:"ReplayKid",pinProof:child.pinProof});
  assert.equal(login.status,200);
  const session=login.headers.get("set-cookie").split(";")[0];
  for(const [levelId,attemptId] of replayIds){
    const resumed=await start(f.send,levelId,session,randomUUID());
    assert.equal(resumed.status,200);
    const data=(await resumed.json()).data;
    assert.equal(data.attemptId,attemptId);
    assert.equal(data.status,"active");
    assert.equal(data.hearts.hearts,4);
  }
});

test("quiz starts are idempotent per level and allow concurrent starts on separate completed levels",async t=>{
  const f=fixture(t), child=await f.enroll("ReplayRace"); seedCompletedReplay(f,child);
  const [sameA,sameB]=await Promise.all([start(f.send,5,child.session),start(f.send,5,child.session)]);
  assert.deepEqual([sameA.status,sameB.status].sort(),[200,201]);
  const [a,b]=await Promise.all([sameA.json(),sameB.json()]);
  assert.equal(a.data.attemptId,b.data.attemptId);
  const eventId=randomUUID(), repeated=await start(f.send,5,child.session,eventId), replay=await start(f.send,5,child.session,eventId);
  assert.equal(repeated.status,200);
  assert.equal(replay.status,200);
  assert.equal((await replay.json()).data.attemptId,a.data.attemptId);
  const [sixth,ninth]=await Promise.all([start(f.send,6,child.session),start(f.send,9,child.session)]);
  assert.deepEqual([sixth.status,ninth.status],[201,201]);
  assert.equal(f.env.DB.sqlite.prepare("SELECT count(*) AS n FROM quiz_attempts WHERE account_id=? AND status='active'").get(child.id).n,3);
});

test("replay attempts share heart revisions and zero hearts still block answers and new attempts",async t=>{
  const f=fixture(t), child=await f.enroll("ReplayHearts"); seedCompletedReplay(f,child,[5,6]);
  const fifth=(await (await start(f.send,5,child.session)).json()).data;
  const sixth=(await (await start(f.send,6,child.session)).json()).data;
  const q5=privateQuestions(f.env,fifth.attemptId)[0], staleAnswer=answerBody(sixth,sixth.hearts,answerFor(privateQuestions(f.env,sixth.attemptId)[0],false));
  const first=await f.send(path(5,"/answers"),"POST",answerBody(fifth,fifth.hearts,answerFor(q5,false)),child.session);
  assert.equal(first.status,200);
  assert.equal((await first.json()).data.hearts.hearts,4);
  const stale=await f.send(path(6,"/answers"),"POST",staleAnswer,child.session);
  assert.equal(stale.status,409);
  assert.equal((await stale.json()).error.code,"stale_quiz");
  assert.equal((await (await f.send("/me/hearts","GET",undefined,child.session)).json()).data.hearts,4);
  f.env.DB.sqlite.prepare("UPDATE gameplay_state SET hearts=0,heart_restore_at=?,heart_revision=heart_revision+1 WHERE account_id=?").run(f.now+180000,child.id);
  const resumed=await start(f.send,6,child.session,randomUUID());
  assert.equal(resumed.status,200);
  const active=(await resumed.json()).data;
  const rejected=await f.send(path(6,"/answers"),"POST",answerBody(active,active.hearts,answerFor(privateQuestions(f.env,active.attemptId)[0])),child.session);
  assert.equal(rejected.status,409);
  assert.equal((await rejected.json()).error.code,"out_of_hearts");
  assert.equal((await start(f.send,9,child.session)).status,409);
  assert.equal(f.env.DB.sqlite.prepare("SELECT count(*) AS n FROM quiz_attempts WHERE account_id=?").get(child.id).n,2);
});

test("migration 0009 preserves gameplay records and enforces one active attempt per level",async t=>{
  const db=new DatabaseSync(":memory:"); t.after(()=>db.close()); db.exec("PRAGMA foreign_keys=ON");
  const files=readdirSync(new URL("../migrations/",import.meta.url)).filter(name=>Number(name.slice(0,4))<=8).sort();
  for(const file of files) db.exec(readFileSync(new URL("../migrations/"+file,import.meta.url),"utf8"));
  const now=Date.now(), account=randomUUID(), activeId=randomUUID(), eventId=randomUUID();
  db.prepare("INSERT INTO accounts(id,username,verifier) VALUES (?,?,?)").run(account,"Migrated","a".repeat(64));
  db.prepare("INSERT INTO profiles(account_id,nickname,gender) VALUES (?,'Mia','girl')").run(account);
  db.prepare("INSERT INTO gameplay_state(account_id,revision,updated_at,hearts,heart_revision) VALUES (?,7,?,4,3)").run(account,now);
  db.prepare("INSERT INTO level_checkpoints(account_id,level_id,phase_index,highest_step_index,revision,updated_at) VALUES (?,1,2,2,7,?)").run(account,now);
  db.prepare("INSERT INTO level_completions(account_id,level_id,completed_at) VALUES (?,1,?)").run(account,now);
  db.prepare("INSERT INTO learned_signs(account_id,sign_id) VALUES (?,'dog')").run(account);
  db.prepare("INSERT INTO quiz_attempts(id,account_id,level_id,start_event_id,questions_json,status,created_at,updated_at) VALUES (?,?,1,?,'[]','active',?,?)").run(activeId,account,eventId,now,now);
  db.prepare("INSERT INTO quiz_submissions(account_id,event_id,submission_id,attempt_id,question_index,attempt_revision,heart_revision,answer_json,result_json,created_at) VALUES (?,?,?,?,0,0,3,'{}','{}',?)").run(account,randomUUID(),randomUUID(),activeId,now);
  const migration=readFileSync(new URL("../migrations/0009_quiz_attempts_per_level.sql",import.meta.url),"utf8");
  db.exec("BEGIN;"+migration+";COMMIT");
  assert.equal(db.prepare("SELECT count(*) AS n FROM level_completions WHERE account_id=?").get(account).n,1);
  assert.equal(db.prepare("SELECT count(*) AS n FROM level_checkpoints WHERE account_id=?").get(account).n,1);
  assert.equal(db.prepare("SELECT count(*) AS n FROM learned_signs WHERE account_id=?").get(account).n,1);
  assert.equal(db.prepare("SELECT count(*) AS n FROM quiz_attempts WHERE account_id=?").get(account).n,1);
  assert.equal(db.prepare("SELECT count(*) AS n FROM quiz_submissions WHERE account_id=?").get(account).n,1);
  db.prepare("INSERT INTO quiz_attempts(id,account_id,level_id,start_event_id,questions_json,status,created_at,updated_at) VALUES (?,?,2,?,'[]','active',?,?)").run(randomUUID(),account,randomUUID(),now,now);
  assert.throws(()=>db.prepare("INSERT INTO quiz_attempts(id,account_id,level_id,start_event_id,questions_json,status,created_at,updated_at) VALUES (?,?,2,?,'[]','active',?,?)").run(randomUUID(),account,randomUUID(),now,now));
  assert.equal(db.prepare("SELECT count(*) AS n FROM quiz_attempts WHERE account_id=? AND status='active'").get(account).n,2);
});

test("completed-level replay can finish without duplicating completions, badges, or learned signs",async t=>{
  const f=fixture(t), child=await f.enroll("ReplayFinish"), {env,send}=f;
  seedCompletedReplay(f,child,[1]);
  const level=LEVELS[0], quizIndex=level.flow.findIndex(step=>step.type==="quiz");
  let attempt=(await (await start(send,1,child.session)).json()).data;
  const questions=privateQuestions(env,attempt.attemptId);
  while(attempt.status==="active"){
    const question=questions[attempt.questionIndex];
    const answers=question.kind==="match-pairs"
      ? question.pairs.map(pair=>({type:"match",signId:pair.id,wordId:pair.id}))
      : [answerFor(question)];
    for(const answer of answers){
      const response=await send(path(1,"/answers"),"POST",answerBody(attempt,attempt.hearts,answer),child.session);
      assert.equal(response.status,200);
      const result=(await response.json()).data;
      attempt={...attempt,revision:result.revision,questionIndex:result.questionIndexNext,status:result.status,hearts:result.hearts};
      if(attempt.status!=="active") break;
    }
  }
  assert.equal(attempt.status,"passed");
  const current=(await (await send("/me/progress","GET",undefined,child.session)).json()).data;
  const completionEvent=randomUUID();
  const complete=()=>send("/me/levels/1/complete","POST",{eventId:completionEvent,revision:current.revision},child.session);
  const first=await complete();
  assert.equal(first.status,200);
  const progress=(await first.json()).data.progress;
  const learnedRowsBefore=env.DB.sqlite.prepare("SELECT count(*) AS n FROM learned_signs WHERE account_id=?").get(child.id).n;
  const replay=await complete();
  assert.deepEqual((await replay.json()).data.progress,progress);
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM level_completions WHERE account_id=?").get(child.id).n,10);
  assert.equal(new Set(progress.completedLevels).size,10);
  assert.equal(new Set(progress.badges).size,13);
  assert.equal(new Set(progress.learnedSigns).size,159);
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM learned_signs WHERE account_id=?").get(child.id).n,learnedRowsBefore);
});

test("a passed quiz permits the clue checkpoint and applies the two-heart carry rule",async t=>{
  const f=fixture(t), child=await f.enroll("QuizClue"), {level,quizIndex}=f.seedQuiz(child,2);
  const blocked=await f.send("/me/progress/events","POST",{eventId:randomUUID(),revision:0,type:"checkpoint",levelId:2,
    checkpoint:{phaseIndex:quizIndex+1,highestStepIndex:quizIndex+1,storyPage:0,storyFurthest:0,lessonIndex:level.signs.length-1,lessonFurthest:level.signs.length-1}},child.session);
  assert.equal(blocked.status,409);
  let attempt=(await (await start(f.send,2,child.session)).json()).data;
  const questions=privateQuestions(f.env,attempt.attemptId);
  while(attempt.status==="active") {
    const q=questions[attempt.questionIndex];
    if(q.kind==="match-pairs") {
      for(const pair of q.pairs) {
        const result=(await (await f.send(path(2,"/answers"),"POST",answerBody(attempt,attempt.hearts,{type:"match",signId:pair.id,wordId:pair.id}),child.session)).json()).data;
        attempt={...attempt,revision:result.revision,questionIndex:result.questionIndexNext,status:result.status,matchedIds:result.matchedIds,hearts:result.hearts};
      }
    } else {
      const result=(await (await f.send(path(2,"/answers"),"POST",answerBody(attempt,attempt.hearts,answerFor(q)),child.session)).json()).data;
      attempt={...attempt,revision:result.revision,questionIndex:result.questionIndexNext,status:result.status,hearts:result.hearts};
    }
  }
  assert.equal(attempt.status,"passed");
  f.env.DB.sqlite.prepare("UPDATE gameplay_state SET hearts=1,heart_restore_at=? WHERE account_id=?").run(f.now+60000,child.id);
  const transition=await f.send("/me/progress/events","POST",{eventId:randomUUID(),revision:0,type:"checkpoint",levelId:2,
    checkpoint:{phaseIndex:quizIndex+1,highestStepIndex:quizIndex+1,storyPage:0,storyFurthest:0,lessonIndex:level.signs.length-1,lessonFurthest:level.signs.length-1}},child.session);
  assert.equal(transition.status,200);
  const hearts=(await (await f.send("/me/hearts","GET",undefined,child.session)).json()).data;
  assert.equal(hearts.hearts,2); assert.equal(hearts.restoreAt,f.now+60000);
  const post=(action,body)=>f.send("/me/levels/2/"+action,"POST",body,child.session);
  const body=(revision,choice)=>({revision,eventId:randomUUID(),...(choice!==undefined && {choice})});
  assert.equal((await post("complete",body(1))).status,409);
  assert.equal((await post("clue",body(1,-1))).status,422);
  const wrong=body(1,level.clue.options.find(id=>id!==level.clue.answer));
  const contenders=[wrong,{...wrong,eventId:randomUUID()}];
  const raced=await Promise.all(contenders.map(item=>post("clue",item)));
  assert.deepEqual(raced.map(r=>r.status).sort(),[200,409]);
  const winner=contenders[raced.findIndex(r=>r.status===200)];
  assert.equal((await (await post("clue",winner)).json()).data.hearts.hearts,1);
  assert.equal((await post("clue",body(2,"hint"))).status,409);
  f.now+=60000;
  const hinted=await post("clue",body(2,"hint"));
  assert.equal(hinted.status,200);
  assert.equal((await hinted.json()).data.hearts.hearts,1);
  const solved=await post("clue",body(3,level.clue.answer));
  assert.equal((await solved.json()).data.progress.clues[2].solved,true);
  const foreign=await f.enroll("DifferentClue");
  assert.equal((await f.send("/me/levels/2/clue","POST",body(0,level.clue.answer),foreign.session)).status,403);
  const completion=body(4);
  for(let n=0;n<2;n++){
    const res=await post("complete",completion);
    assert.equal(res.status,200);
    const {progress}= (await res.json()).data;
    assert.deepEqual(progress.completedLevels,[1,2]);
    assert.deepEqual(progress.badges,["level-1","level-2"]);
    assert.equal(progress.levelProgress[2],undefined);
    assert.equal(new Set(progress.learnedSigns).size,progress.learnedSigns.length);
  }
  assert.equal((await start(f.send,3,child.session)).status,409);
  assert.equal((await post("complete",body(5))).status,409);
});

test("passed Level 1 attempts survive review navigation and quiz re-entry without a new attempt",async t=>{
  const f=fixture(t), child=await f.enroll("QuizReturn"), {level,quizIndex}=f.seedQuiz(child,1);
  let attempt=(await (await start(f.send,1,child.session)).json()).data;
  while(attempt.status==="active") {
    const question=privateQuestions(f.env,attempt.attemptId)[attempt.questionIndex];
    const answers=question.kind==="match-pairs"
      ? question.pairs.map(pair=>({type:"match",signId:pair.id,wordId:pair.id}))
      : [answerFor(question)];
    for(const answer of answers) {
      const response=await f.send(path(1,"/answers"),"POST",answerBody(attempt,attempt.hearts,answer),child.session);
      assert.equal(response.status,200);
      const result=(await response.json()).data;
      attempt={...attempt,revision:result.revision,questionIndex:result.questionIndexNext,status:result.status,hearts:result.hearts};
      if(attempt.status!=="active") break;
    }
  }
  assert.equal(attempt.status,"passed");
  const saved=(await (await f.send("/me/progress","GET",undefined,child.session)).json()).data;
  const checkpoint=saved.levelProgress["1"];
  const shape=cp=>({phaseIndex:cp.phaseIndex,highestStepIndex:cp.highestStepIndex,storyPage:cp.storyPage,
    storyFurthest:cp.storyFurthest,lessonIndex:cp.lessonIndex,lessonFurthest:cp.lessonFurthest});
  const review=await f.send("/me/progress/events","POST",{eventId:randomUUID(),revision:saved.revision,type:"checkpoint",levelId:1,
    checkpoint:shape({...checkpoint,phaseIndex:3})},child.session);
  assert.equal(review.status,200);
  const returned=(await review.json()).data;
  const gate=await f.send("/me/progress/events","POST",{eventId:randomUUID(),revision:returned.revision,type:"checkpoint",levelId:1,
    checkpoint:shape({...returned.checkpoint,phaseIndex:quizIndex})},child.session);
  assert.equal(gate.status,200);
  const resumed=await start(f.send,1,child.session);
  assert.equal(resumed.status,200);
  const passed=(await resumed.json()).data;
  assert.equal(passed.attemptId,attempt.attemptId);
  assert.equal(passed.status,"passed");
  const complete=(session,eventId,revision)=>f.send("/me/levels/1/complete","POST",{eventId,revision},session);
  const eventId=randomUUID(), revision=(await gate.clone().json()).data.revision;
  const other=await f.enroll("OtherPlayer");
  assert.equal((await complete(other.session,eventId,revision)).status,409);
  const success=await complete(child.session,eventId,revision);
  assert.equal(success.status,200);
  const {progress}= (await success.json()).data;
  assert.deepEqual(progress.completedLevels,[1]);
  assert.deepEqual(progress.badges,["level-1"]);
  assert.equal(progress.learnedSigns.length,level.signs.length);
  assert.equal(progress.levelProgress[1],undefined);
  await f.send("/sessions/current","DELETE",undefined,child.session);
  const login=await f.send("/sessions","POST",{username:"QuizReturn",pinProof:child.pinProof});
  assert.equal(login.status,200);
  const session=login.headers.get("set-cookie").split(";")[0];
  assert.deepEqual((await (await complete(session,eventId,revision)).json()).data.progress,progress);
  assert.equal((await start(f.send,1,session)).status,409);
  assert.equal((await start(f.send,2,session)).status,409);
  assert.equal(f.env.DB.sqlite.prepare("SELECT count(*) AS n FROM quiz_attempts WHERE account_id=?").get(child.id).n,1);
});

test("finale requires the final panel and unlocks a credential-preserving reset",async t=>{
  const f=fixture(t), child=await f.enroll("Fiesta"), db=f.env.DB.sqlite;
  const call=(action,revision,eventId=randomUUID())=>f.send("/me/levels/10/"+action,"POST",{revision,eventId},child.session);
  assert.equal((await call("complete",0)).status,403);
  db.prepare("INSERT INTO profiles(account_id,nickname,gender) VALUES (?,'Mia','girl')").run(child.id);
  for(let i=1;i<10;i++) db.prepare("INSERT INTO level_completions VALUES (?,?,?)").run(child.id,i,f.now);
  assert.equal((await call("reset",0)).status,409);
  const cp={phaseIndex:0,highestStepIndex:0,storyPage:0,storyFurthest:0,lessonIndex:0,lessonFurthest:0};
  const {COMIC_PANELS}=await import("../js/data/comicPanels.js");
  const count=LEVELS[9].flow[0].slides.reduce((n,slide)=>{
    const src=slide.images?.girl ?? slide.image;
    const key=src.split("assets/comics/")[1]?.split(".")[0];
    return n+(COMIC_PANELS[key]?.length || 1);
  },0);
  for(let i=0;i<count;i++){
    const res=await f.send("/me/progress/events","POST",{eventId:randomUUID(),type:"checkpoint",levelId:10,revision:i,
      checkpoint:{...cp,storyPage:i,storyFurthest:i}},child.session);
    assert.equal(res.status,200);
    if(i===count-2) assert.equal((await call("complete",i+1)).status,409);
  }
  const finale=await call("complete",count);
  assert.equal(finale.status,200);
  const {progress}=(await finale.json()).data;
  assert.equal(progress.badges.length,13);
  assert.equal(progress.learnedSigns.length,159);
  const resetId=randomUUID();
  for(let i=0;i<2;i++) assert.equal((await call("reset",count+1,resetId)).status,200);
  const me=(await (await f.send("/me","GET",undefined,child.session)).json()).data;
  assert.equal(me.profile.nickname,"Mia");
  assert.equal(me.recoveryReady,true);
  assert.equal(me.hearts.hearts,5);
  assert.deepEqual(me.progress.completedLevels,[]);
  assert.deepEqual(me.progress.badges,[]);
  assert.deepEqual(me.progress.learnedSigns,[]);
});

test("a learned lesson sign survives refresh and duplicate checkpoint delivery",async t=>{
  const f=fixture(t), child=await f.enroll("Learner");
  const checkpoint={phaseIndex:1,highestStepIndex:1,lessonIndex:0,lessonFurthest:0,storyPage:0,storyFurthest:0};
  const body={eventId:randomUUID(),revision:0,type:"checkpoint",levelId:1,checkpoint};
  for(let i=0;i<2;i++){
    const r=await f.send("/me/progress/events","POST",body,child.session);
    assert.equal(r.status,200);
    const ack=(await r.json()).data;
    if(i===0) assert.equal(ack.learnedSign,"dog");
    else assert.deepEqual(ack.learnedSigns,["dog"]);
  }
  const me=(await (await f.send("/me","GET",undefined,child.session)).json()).data;
  assert.deepEqual(me.progress.learnedSigns,["dog"]);
  assert.deepEqual(me.progress.badges,[]);
});

test("Manila practice days, concurrent completions, retries and independent streaks",async t=>{
  const f=fixture(t);
  f.now=Date.parse("2026-12-06T15:59:59Z");
  const a=await f.enroll("QuestKid"), b=await f.enroll("QuestOther");
  const begin=(mode,id=randomUUID())=>f.send("/me/practice","POST",{id,mode},a.session);
  const finish=(body,session=a.session)=>f.send("/me/practice/complete","POST",body,session);
  assert.equal((await begin("name-the-sign")).status,403);
  f.env.DB.sqlite.prepare("INSERT INTO level_completions VALUES (?,1,?)").run(a.id,f.now);
  const heart=async()=>(await (await f.send("/me/hearts","GET",undefined,a.session)).json()).data;
  const initial=await heart();
  async function round(mode){
    const id=randomUUID(), res=await begin(mode,id);
    assert.equal(res.status,200);
    const {questions}=(await res.json()).data;
    assert.deepEqual((await (await begin(mode,id)).json()).data.questions,questions);
    return {id,answers:questions.map(q=>q.pairs?{type:"matches",value:q.pairs.map(p=>p.id)}:answerFor(q))};
  }
  const first=await round("name-the-sign");
  assert.equal((await finish({...first,answers:[]})).status,422);
  assert.equal((await finish({...first,date:"2020-01-01"})).status,422);
  assert.equal((await finish(first,b.session)).status,404);
  const both=await Promise.all([finish(first),finish(first)]);
  for(const res of both){
    const data=(await res.json()).data;
    assert.deepEqual(data.quest,{date:"2026-12-06",done:["name-the-sign"]});
    assert.equal(data.visibleStreak,1);
  }
  for(const mode of ["match-pairs","sign-selection"]) await finish(await round(mode));
  assert.equal((await (await finish(first)).json()).data.quest.done.length,3);
  assert.deepEqual(await heart(),initial);
  f.now+=1000;
  const rollover=(await (await finish(first)).json()).data;
  assert.deepEqual(rollover.quest,{date:"2026-12-07",done:[]});
  assert.equal(rollover.visibleStreak,1);
  assert.equal((await (await finish(await round("name-the-sign"))).json()).data.visibleStreak,2);
  f.now+=2*86400000;
  const login=await f.send("/sessions","POST",{username:"QuestKid",pinProof:a.pinProof});
  a.session=login.headers.get("set-cookie").split(";")[0];
  const me=(await (await f.send("/me","GET",undefined,a.session)).json()).data;
  assert.equal(me.activity.visibleStreak,0);
  assert.equal((await (await finish(await round("name-the-sign"))).json()).data.visibleStreak,1);
});

test("preferences validate values, reconcile revisions, survive login and stay account scoped",async t=>{
  const f=fixture(t), a=await f.enroll("PrefKid"), b=await f.enroll("PrefOther");
  const patch=(key,value,revision)=>f.send("/me/settings","PATCH",{key,value,revision},a.session);
  const me=async session=>(await (await f.send("/me","GET",undefined,session)).json()).data;
  assert.equal((await patch("sound","false",0)).status,422);
  assert.equal((await patch("lang","fr",0)).status,422);
  const competing=await Promise.all([patch("lang","tl",0),patch("sound",false,0)]);
  assert.deepEqual(competing.map(r=>r.status).sort(),[200,409]);
  for(const [key,value] of [["lang","tl"],["sound",false]]){
    const revision=(await me(a.session)).settings.revision;
    assert.equal((await patch(key,value,revision)).status,200);
    assert.equal((await patch(key,value,revision)).status,200);
  }
  const profile={nickname:"Mia",gender:"girl"};
  await f.send("/me/profile","PATCH",profile,a.session);
  await f.send("/sessions/current","DELETE",undefined,a.session);
  assert.equal((await f.send("/me","GET",undefined,a.session)).status,401);
  const login=await f.send("/sessions","POST",{username:"PrefKid",pinProof:a.pinProof});
  const restored=await me(login.headers.get("set-cookie").split(";")[0]);
  assert.deepEqual(restored.settings,{lang:"tl",sound:false,revision:2});
  assert.deepEqual(restored.profile,profile);
  assert.deepEqual((await me(b.session)).settings,{lang:"en",sound:true,revision:0});
});

test("fresh Level 1 checkpoint, quiz start and grading stay within their D1 call budgets",async t=>{
  const {env,send,enroll,seedQuiz}=fixture(t), child=await enroll("QueryBudget");
  const {quizIndex}=seedQuiz(child,1);
  const db=env.DB;
  db.sqlite.prepare("UPDATE level_checkpoints SET phase_index=?,highest_step_index=?,lesson_index=27,lesson_furthest=27 WHERE account_id=?").run(quizIndex-1,quizIndex-1,child.id);
  let calls=0, statements=0;
  env.DB={
    sqlite:db.sqlite,
    prepare(sql){
      return {bind(...args){
        const bound=db.prepare(sql).bind(...args);
        return {...bound,...Object.fromEntries(["first","run","execute"].map(method=>[method,(...params)=>{
          calls++; statements++; return bound[method](...params);
        }]))};
      }};
    },
    batch(batch){
      calls+=1-batch.length;
      return db.batch(batch);
    },
  };
  function measure(label) {
    t.diagnostic(label+" "+calls+" binding calls, "+statements+" statements");
    const result=[calls,statements];
    calls=statements=0;
    return result;
  }
  const checkpoint={phaseIndex:quizIndex,highestStepIndex:quizIndex,storyPage:0,storyFurthest:0,lessonIndex:27,lessonFurthest:27};
  const save=await send("/me/progress/events","POST",{eventId:randomUUID(),revision:0,type:"checkpoint",levelId:1,checkpoint},child.session);
  assert.equal(save.status,200);
  const saveCost=measure("checkpoint");
  const started=await start(send,1,child.session);
  assert.equal(started.status,201);
  const attempt=(await started.json()).data;
  const startCost=measure("start");
  const question=privateQuestions(env,attempt.attemptId)[0];
  const graded=await send(path(1,"/answers"),"POST",answerBody(attempt,attempt.hearts,answerFor(question,false)),child.session);
  assert.equal(graded.status,200);
  const wrong=(await graded.json()).data;
  assert.equal(wrong.hearts.hearts,4);
  const answerCost=measure("incorrect answer");
  const retry=await send(path(1,"/answers"),"POST",answerBody({...attempt,revision:wrong.revision},wrong.hearts,answerFor(question)),child.session);
  assert.equal(retry.status,200);
  const right=(await retry.json()).data;
  assert.equal(right.correct,true);
  assert.equal(right.hearts.hearts,4);
  assert.deepEqual(measure("correct answer"),answerCost);
  for (const [cost,maxCalls,maxStatements] of [[saveCost,4,11],[startCost,3,6],[answerCost,3,7]]) {
    assert.ok(cost[0]<=maxCalls);
    assert.ok(cost[1]<=maxStatements);
  }
});

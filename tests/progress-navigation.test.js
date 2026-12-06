import test from "node:test";
import assert from "node:assert/strict";
import { renderGameFrame } from "../js/components/GameFrame.js";
import { LEVELS } from "../js/data/content.js";

const labels={story:"Story",lesson:"Lesson",quiz:"Quiz",clue:"Clue"};
function navFor(level,active,sub=""){
  const steps=level.flow.filter(step=>step.type!=="done").map(step=>step.type);
  const activeIndex=steps.indexOf(active);
  return renderGameFrame({bodyHtml:"",showHearts:false,stepper:{steps,active,activeIndex,highestIndex:activeIndex,labels,sub}})
    .match(/<nav class="gp-stepper[\s\S]*?<\/nav>/)?.[0] ?? "";
}

test("all ten level steppers omit phase-position counters in story, lesson, clue, and quiz preparation",()=>{
  for(const level of LEVELS){
    const phases=level.flow.filter(step=>step.type!=="done").map(step=>step.type);
    for(const phase of phases){
      const nav=navFor(level,phase);
      assert.ok(nav.includes(`aria-current="step"`),`Level ${level.id} ${phase} remains active`);
      assert.equal(nav.includes("data-stepper-sub"),false,`Level ${level.id} ${phase} has no counter`);
      assert.equal(/\b\d+\s*\/\s*\d+\b/.test(nav),false,`Level ${level.id} ${phase} has no phase fraction`);
    }
  }
  assert.equal(LEVELS[9].flow.some(step=>step.type==="quiz"),false);
});

test("the stepper renders only an explicitly supplied quiz-attempt counter",()=>{
  const level=LEVELS[1];
  for(let question=1;question<=5;question++){
    const nav=navFor(level,"quiz",`${question}/5`);
    assert.match(nav,new RegExp(`data-stepper-sub[^>]*>${question}/5<`));
    assert.equal(/\(\s*\d+\s*\/\s*\d+\s*\)/.test(nav),false);
  }
  assert.equal(navFor(level,"quiz").includes("data-stepper-sub"),false);
});

import test from "node:test";
import assert from "node:assert/strict";
import {analyze} from "../src/analyze.mjs";
import {scopeRegressions} from "./scope-regressions.mjs";
for(const c of scopeRegressions){
 test(c.id,async()=>{
  const out=await analyze({...c.payload,mode:"rules"});
  assert.equal(out.reason,c.reason);
  assert.deepEqual(out.cards.map(x=>x.id),c.expected);
  assert.equal(out.status,c.expected.length?"answered":"abstained");
  if(!c.expected.length)assert.equal(out.draft,"");
  if(c.reason&&c.reason!=="sem_evidencia"){
   let called=false;
   const provider={structured(){called=true;throw Error("não deveria executar");}};
   for(const mode of ["fixed","hybrid"]){
    const ai=await analyze({...c.payload,mode},{provider});
    assert.equal(ai.status,"abstained");
    assert.deepEqual(ai.cards,[]);
    assert.equal(ai.draft,"");
   }
   assert.equal(called,false,"recusa de escopo não deve depender do LLM");
  }
 });
}

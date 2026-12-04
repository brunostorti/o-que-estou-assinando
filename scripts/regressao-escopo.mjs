import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {analyze} from "../src/analyze.mjs";
import {scopeRegressions} from "../tests/scope-regressions.mjs";
import {holdout} from "../tests/holdout.mjs";
const run=async cases=>Promise.all(cases.map(async c=>{
 const r=await analyze({...c.payload,mode:"rules"});
 return {id:c.id,expected:c.expected??c.ids,observed:r.cards.map(x=>x.id),status:r.status};
}));
function counts(rows,hasStatuses=true){
 let tp=0,fp=0,fn=0,expected=0,exposed=0,negatives=0,correctRefusals=0,unavailableCases=0;
 const mismatches=[];
 for(const r of rows){
  const e=new Set(r.expected),g=new Set(r.observed),extra=[...g].filter(x=>!e.has(x)),missed=[...e].filter(x=>!g.has(x));
  expected+=e.size;exposed+=g.size;tp+=g.size-extra.length;fp+=extra.length;fn+=missed.length;
  if(!e.size){
   negatives++;
   if(!g.size&&(r.status==="abstained"||!hasStatuses&&r.status===undefined))correctRefusals++;
  }
  if(r.status==="unavailable")unavailableCases++;
  if(extra.length||missed.length)mismatches.push({id:r.id,extra,missed});
 }
 return {cases:rows.length,expected_labels:expected,exposed_labels:exposed,true_positives:tp,
         false_positives:fp,false_negatives:fn,negative_cases:negatives,correct_refusals:correctRefusals,unavailable_cases:hasStatuses?unavailableCases:null,mismatches};
}
const golden=createHash("sha256").update(JSON.stringify(holdout)).digest("hex");
const locked=(await readFile(new URL("../docs/evidence/holdout.sha256",import.meta.url),"utf8")).trim();
assert.equal(golden,locked);
const first=JSON.parse(await readFile(new URL("../docs/evidence/v2-holdout-primeira-rodada.json",import.meta.url),"utf8"));
assert.equal(first.gold,golden);
const byId=new Map(first.mismatches.map(r=>[r.id,r]));
const original=holdout.map(x=>({id:x.id,expected:x.ids,observed:byId.get(x.id)?.ids??x.ids}));
const result={
 methodology:"FP/FN em pares caso-rótulo; recusas corretas em casos com conjunto de rótulos vazio.",
 first_heldout_rules:counts(original,false),original_correct_refusals:first.overall.correct_refusal,
 current_same_set_rules_regression:counts(await run(holdout)),
 targeted_scope_rules:counts(await run(scopeRegressions))
};
assert.equal(result.targeted_scope_rules.false_positives,0);
assert.equal(result.targeted_scope_rules.false_negatives,0);
assert.equal(result.targeted_scope_rules.correct_refusals,6);
console.log(JSON.stringify(result,null,2));

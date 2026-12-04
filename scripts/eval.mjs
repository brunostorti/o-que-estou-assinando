import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir,writeFile,readFile,appendFile,readdir} from "node:fs/promises";
import {performance} from "node:perf_hooks";
import {join} from "node:path";
import {cases as dev} from "../tests/cases.mjs";
import {holdout} from "../tests/holdout.mjs";
import {captureProvider,replayProvider} from "./replay-provider.mjs";
const get=flag=>process.argv.find(x=>x.startsWith(flag+"="))?.slice(flag.length+1);
const replay=get("--replay")??(process.argv.includes("--replay")?"docs/evidence":null);
import {analyze} from "../src/analyze.mjs";
import {seeds} from "../src/catalog.mjs";
import {openOllama} from "../src/ollama.mjs";
const live=process.argv.includes("--live");
const only=process.argv.find(x=>x.startsWith("--mode="))?.split("=")[1];
const suite=get("--set")??(live?"holdout":"dev");
if(!["dev","holdout"].includes(suite))throw Error("Suíte inválida.");
const cases=suite==="dev"?dev:holdout;
const digest=xs=>createHash("sha256").update(JSON.stringify(xs)).digest("hex");
const locked=(await readFile(new URL("../docs/evidence/holdout.sha256",import.meta.url),"utf8")).trim();
assert.equal(digest(holdout),locked,"Gabarito holdout divergiu do original lacrado");
const reportPath=process.env.LEASE_REPORTS||"reports";
const codeHash=createHash("sha256");
for(const f of ["../src/catalog.mjs","../src/evidence.mjs","../src/analyze.mjs","../src/ollama.mjs","../tests/cases.mjs","../tests/holdout.mjs","./replay-provider.mjs","./eval.mjs"])
 codeHash.update(await readFile(new URL(f,import.meta.url)));
const fixtureId=codeHash.digest("hex").slice(0,16);
const canonical=new Map(seeds.map(s=>[s.id,s]));
const same=(a,b)=>a.length===b.length&&[...a].sort().every((x,i)=>x===[...b].sort()[i]);
export function row(c,x,ms){
 const ids=x.cards.map(k=>k.id),good=x.cards.filter(item=>{
  const official=canonical.get(item.id);
  return official&&official.url===item.url&&official.article===item.article&&official.legal===item.legal&&
   item.contract.length&&item.contract.every(k=>c.payload.text.split(/\n/)[Number(k.id.slice(1))-1]?.trim()===k.quote);
 }).length;
 return {id:c.id,group:c.group,expected:c.ids,ids,status:x.status,reason:x.reason,faithful:good,exposed:ids.length,
         recall:x.retrieval.length?c.ids.filter(id=>x.retrieval.includes("norma:"+id)).length:null,ms:+ms.toFixed(3),attempts:x.ai.operations,posture:x.ai.status};
}
const tally=(n,d)=>({n,d,pct:d?+(n/d*100).toFixed(2):null});
const sum=(rows,p)=>rows.reduce((v,r)=>v+p(r),0);
const quantile=(xs,p)=>xs.length?xs[Math.ceil(xs.length*p)-1]:null;
export function stats(rows){
 const negatives=rows.filter(r=>!r.expected.length),positives=rows.filter(r=>r.expected.length);
 const exposure=sum(rows,r=>r.exposed),faithful=sum(rows,r=>r.faithful);
 const retrieval=positives.filter(r=>r.recall!==null);
 const exposedWrong=sum(rows,r=>r.ids.filter(id=>!r.expected.includes(id)).length);
 const ms=rows.map(r=>r.ms).sort((a,b)=>a-b);
 const calls=rows.filter(r=>r.attempts.includes("extrair"));
 const inferenceMs=calls.map(r=>r.ms).sort((a,b)=>a-b);
 return {cases:rows.length,positive:positives.length,negative:negatives.length,
  accuracy:tally(rows.filter(r=>same(r.ids,r.expected)&&(r.expected.length?r.status==="answered":r.status==="abstained")).length,rows.length),
  exact_positive:tally(positives.filter(r=>r.status==="answered"&&same(r.ids,r.expected)).length,positives.length),
  correct_refusal:tally(negatives.filter(r=>r.status==="abstained"&&!r.ids.length).length,negatives.length),
  source_faithfulness:tally(faithful,exposure),unsupported_exposure:tally(exposure-faithful,exposure),
  wrong_label_exposure:tally(exposedWrong,exposure),
  law_recall_at_10:tally(sum(retrieval,r=>r.recall),sum(retrieval,r=>r.expected.length)),
  model_unavailable:rows.filter(r=>r.status==="unavailable").length,blocked_model_proposals:rows.filter(r=>/nao_confirmada/.test(r.reason??"")).length,
  latency_ms:{p50:quantile(ms,.5),p95:quantile(ms,.95),inference_path_p95:quantile(inferenceMs,.95)},
  model_path_cases:calls.length,paid_api_cost_brl:0,energy_cost:"não medido"};
}
async function lane(mode,provider){
 const rows=[], tapes=[];
 const key=provider?provider.describe.digest.slice(0,10)+"-"+provider.describe.embeddingDigest.slice(0,10):"off";
 const journal=join(reportPath,fixtureId+"-"+suite+"-"+mode+"-"+key+".jsonl");
 await mkdir(reportPath,{recursive:true});
 const seen=new Map();
 if(provider)try{
  for(const line of (await readFile(journal,"utf8")).split("\n"))try{const r=JSON.parse(line);seen.set(r.record.id,r);}catch{}
 }catch(e){if(e.code!=="ENOENT")throw e;}
 for(const c of cases){
  if(seen.has(c.id)){const saved=seen.get(c.id);rows.push(saved.record);tapes.push(saved.tape);continue;}
  const tape=[];
  const start=performance.now(),x=await analyze({...c.payload,mode},{provider:provider?captureProvider(provider,tape):null});
  const r=row(c,x,performance.now()-start);rows.push(r);
  if(provider){
   tapes.push(tape);
   await appendFile(journal,JSON.stringify({record:r,tape})+"\n");
  }
 }
 return {overall:stats(rows),...(provider?{tapes}:{}),groups:Object.fromEntries([...new Set(rows.map(r=>r.group))].map(group=>[group,stats(rows.filter(r=>r.group===group))])),rows};
}
const auditDigest=x=>JSON.stringify({...x,ms:0});
async function replayAll(dir){
 const files=dir.endsWith(".json")?[dir]:(await readdir(dir)).filter(p=>p.endsWith(".replay.json")).sort().map(p=>join(dir,p));
 for(const file of files){
  const saved=JSON.parse(await readFile(file,"utf8"));
  assert.equal(saved.version,1);assert(["fixed","hybrid"].includes(saved.arm));
  const fixtures=saved.suite==="holdout"?holdout:dev;
  assert.equal(saved.gold,digest(fixtures));
  assert.equal(saved.rows.length,fixtures.length);assert.equal(saved.tapes.length,fixtures.length);
  const fresh=[];
  for(const [i,c] of fixtures.entries()){
   const provider=replayProvider(saved.model,saved.tapes[i]);
   const got=await analyze({...c.payload,mode:saved.arm},{provider});
   provider.done();
   const computed=row(c,got,saved.rows[i].ms);
   assert.equal(auditDigest(computed),auditDigest(saved.rows[i]),file+" "+c.id);
   fresh.push(computed);
  }
  assert.deepEqual(stats(fresh),saved.overall);
  console.log("Reprodução offline:",file,JSON.stringify(stats(fresh)));
 }
 if(!files.length)console.log("Ainda não há dossiê de modelo real arquivado; nenhum número de IA foi simulado.");
}
(async()=>{
 if(replay){await replayAll(replay);return;}
 const rules=await lane("rules");
 assert(cases.length>=80);
 if(suite==="dev"){assert.equal(rules.overall.accuracy.pct,100);assert.equal(rules.overall.correct_refusal.pct,100);}
 assert.equal(rules.overall.unsupported_exposure.n,0);
 if(suite==="holdout"){const min=JSON.parse(await readFile(new URL("../docs/evidence/holdout-rules-floor.json",import.meta.url),"utf8"));assert(rules.overall.accuracy.n>=min.accuracy);assert(rules.overall.correct_refusal.n>=min.correct_refusal);}
 const report={date:new Date().toISOString(),suite,gold:digest(cases),fixtureId,method:"Regras determinísticas. Contexto fixo ou RAG+LLM somente com --live.",rules,live:{status:"not_run",reason:"Sem execução de Ollama nesta rodada."}};
 let gate=true;
 if(live){
  try{
   const provider=await openOllama();
   const result={runtime:provider.describe, status:"completed", arms:{}};
   for(const m of only?[only]:["fixed","hybrid"]){
    if(!["fixed","hybrid"].includes(m))throw Error("modo inválido");
    result.arms[m]=await lane(m,provider);
    const {tapes,rows,overall}=result.arms[m];
    const dossier={version:1,date:report.date,suite,gold:report.gold,fixtureId,arm:m,model:provider.describe,tapes,rows,overall};
    const archive=join(reportPath,suite+"-"+m+"-"+provider.describe.model.replace(":","-")+".replay.json");
    await writeFile(archive,JSON.stringify(dossier,null,2)+"\n");
   }
   const h=result.arms.hybrid?.overall;
   gate=h?h.exact_positive.pct>=80&&h.correct_refusal.pct===100&&h.unsupported_exposure.n===0&&h.wrong_label_exposure.n===0&&!h.model_unavailable:true;
   result.hybridReleaseGate=h?gate:null;
   report.live=result;
  }catch(error){report.live={status:"unavailable",reason:error.message};gate=false;}
 }
 const output=join(reportPath,"lease-"+suite+"-"+(live?(only??"live"):"rules")+"-"+(report.live.runtime?.model??"offline").replace(":","-")+".json");
 await writeFile(output,JSON.stringify(report,null,2)+"\n");
 console.log(JSON.stringify({fixtureId,suite,rules:rules.overall,live:{...report.live,arms:Object.fromEntries(Object.entries(report.live.arms??{}).map(([m,x])=>[m,x.overall]))}},null,2));
 if(!gate)process.exitCode=2;
})().catch(e=>{console.error(e.message);process.exitCode=1;});

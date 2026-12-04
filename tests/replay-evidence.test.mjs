import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile,readdir} from "node:fs/promises";
import {holdout} from "./holdout.mjs";
import {redactPacket} from "../scripts/replay-provider.mjs";

const evidence=new URL("../docs/evidence/",import.meta.url);
const models=["qwen2.5:1.5b","qwen2.5:3b"];
const arms=["fixed","hybrid"];
const expected=models.flatMap(m=>arms.map(a=>"holdout-"+a+"-"+m.replace(":","-")+".replay.json")).sort();
const reasons=new Set([null,"extracao_nao_confirmada","versao_contratual","promessa_indevida","fora_do_escopo","fonte_fora_da_janela","entrada_protegida","redacao_nao_confirmada","sem_evidencia","modelo_indisponivel","falha_modelo","formato"]);
const labels=new Set(["caucao_acima","garantias_juntas"]);
const phases=new Set(["extract","embed","compose"]);
const humanStages=new Set(["extrair","embeddings","redigir"]);
const hex=/^[a-f0-9]{64}$/;
const hash=createHash("sha256").update(JSON.stringify(holdout)).digest("hex");
function keys(obj,expectedKeys){
 assert.deepEqual(Object.keys(obj).sort(),[...expectedKeys].sort());
}

test("quatro capturas reais sanitizadas e completas, sem payloads arbitrários",async()=>{
 assert.equal(holdout.length,88);
 assert.deepEqual((await readdir(evidence)).filter(x=>x.endsWith(".replay.json")).sort(),expected);
 for(const f of expected){
  const a=JSON.parse(await readFile(new URL(f,evidence),"utf8"));
  keys(a,["version","date","suite","gold","fixtureId","arm","model","tapes","rows","overall"]);
  assert.equal(a.version,1);
  assert.match(a.date,/^2026-12-04T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.equal(a.suite,"holdout");
  assert.equal(a.gold,hash);
  assert.equal(a.fixtureId,"236395c2cd81c29f");
  assert(arms.includes(a.arm));
  keys(a.model,["engine","version","model","digest","embedding","embeddingDigest","seed","temperature"]);
  assert.equal(a.model.engine,"Ollama local");
  assert.equal(a.model.version,"0.40.18");
  assert(models.includes(a.model.model));
  assert.equal(f,"holdout-"+a.arm+"-"+a.model.model.replace(":","-")+".replay.json");
  assert.match(a.model.digest,hex);
  assert.match(a.model.embeddingDigest,hex);
  assert.equal(a.model.embedding,"bge-m3:latest");
  assert.equal(a.model.seed,42);
  assert.equal(a.model.temperature,0);
  assert.equal(a.rows.length,holdout.length);
  assert.equal(a.tapes.length,holdout.length);
  assert(a.tapes.some(steps=>steps.some(step=>step.phase==="extract")));
  for(const [i,c] of holdout.entries()){
   const r=a.rows[i];
   keys(r,["id","group","expected","ids","status","reason","faithful","exposed","recall","ms","attempts","posture"]);
   assert.equal(r.id,c.id);assert.equal(r.group,c.group);assert.deepEqual(r.expected,c.ids);
   assert(r.ids.every(x=>labels.has(x)));
   assert(["answered","abstained","unavailable"].includes(r.status));
   assert(reasons.has(r.reason));
   assert(["not_run","rejected","verified","unavailable"].includes(r.posture));
   assert(r.attempts.every(x=>humanStages.has(x)));
   for(const q of [r.faithful,r.exposed,r.recall])assert(q===null||Number.isInteger(q)&&q>=0&&q<=2);
   assert(Number.isFinite(r.ms)&&r.ms>=0);
   for(const step of a.tapes[i]){
    assert(phases.has(step.phase));
    if(step.error===true){keys(step,["phase","error"]);continue;}
    if(step.phase==="embed"){
     keys(step,["phase","grades"]);
     assert(step.grades===null||step.grades.every(x=>Number.isInteger(x)&&x>=0&&x<step.grades.length));
    }else{
     keys(step,["phase","output"]);
     assert.deepEqual(step.output,redactPacket(step.output,step.phase));
    }
   }
  }
 }
});

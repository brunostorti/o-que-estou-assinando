// Used ONLY on the versioned synthetic benchmark. The web app does not journal.
import {seeds} from "../src/catalog.mjs";
const safeIds=new Set(["todos", ...seeds.map(s=>s.id)]);
const safeDraft=new Set(seeds.map(s=>s.draft));
const safeString=(value,set)=>typeof value==="string"?set.has(value)?value:"[fora da lista]":null;
export function redactPacket(raw,phase){
 if(raw===null||typeof raw!=="object"||Array.isArray(raw))return null;
 const expected=phase==="extract"?["tipo","foco"]:["decision","ids","facts","draft"];
 if(Object.keys(raw).length!==expected.length||expected.some(k=>!Object.hasOwn(raw,k)))return {malformed:true};
 if(phase==="extract")return {tipo:safeString(raw.tipo,new Set(["residencial","incerto"])),foco:safeString(raw.foco,safeIds)};
 return {decision:safeString(raw.decision,new Set(["answer","abstain"])),
   ids:Array.isArray(raw.ids)?raw.ids.slice(0,3).map(v=>safeString(v,safeIds)):null,
   facts:Array.isArray(raw.facts)?raw.facts.slice(0,3).map(f=>f&&Object.keys(f).length===3&&["id","unit","line_ids"].every(k=>Object.hasOwn(f,k))?{
    id:safeString(f.id,safeIds),unit:safeString(f.unit,new Set(["alugueis","dinheiro","garantias"])),
    line_ids:Array.isArray(f.line_ids)?f.line_ids.slice(0,3).map(id=>typeof id==="string"&&/^L[1-9]\d{0,2}$/.test(id)?id:null):null
   }:null):null,
   draft:Array.isArray(raw.draft)?raw.draft.slice(0,6).map(v=>safeString(v,safeDraft)):null};
}
function grades(vectors,count){
 if(!Array.isArray(vectors)||vectors.length!==count||!vectors[0]?.length||vectors.some(x=>!Array.isArray(x)||x.length!==vectors[0].length||x.some(y=>!Number.isFinite(y))))return null;
 const q=vectors[0],sum=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const qq=sum(q,q);
 const scores=vectors.slice(1).map(x=>sum(q,x)/Math.sqrt(sum(x,x)*qq));
 if(!scores.every(Number.isFinite))return null;
 const order=[...new Set(scores)].sort((a,b)=>b-a);
 return scores.map(s=>order.indexOf(s));
}
export function captureProvider(provider,tape){
 return {
  describe:provider.describe,
  async structured(system,payload,schema){
   const phase=Object.hasOwn(payload,"opcoes")?"extract":"compose";
   try{
    const out=await provider.structured(system,payload,schema);
    tape.push({phase,output:redactPacket(out,phase)});
    return out;
   }catch(e){tape.push({phase,error:true});throw e;}
  },
  async embed(texts){
   try{
    const out=await provider.embed(texts);
    tape.push({phase:"embed",grades:grades(out,texts.length)});
    return out;
   }catch(e){tape.push({phase:"embed",error:true});throw e;}
  }
 };
}
export function replayProvider(model,tape){
 let at=0,invalid=null;
 const next=(phase)=>{
  const step=tape[at++];
  if(!step||step.phase!==phase){invalid="Etapa gravada não combina com código atual: "+phase;throw Error(invalid);}
  if(step.error)throw Error("Erro capturado durante o teste real");
  return step;
 };
 return {
  describe:model,
  structured(s,p){return next(Object.hasOwn(p,"opcoes")?"extract":"compose").output;},
  embed(texts){
   const {grades}=next("embed");
   if(grades===null)return null;
   if(!Array.isArray(grades)||grades.length!==texts.length-1||grades.some(n=>!Number.isInteger(n)||n<0||n>=grades.length)){
    invalid="Ranking vetorial incompatível";throw Error(invalid);
   }
   return [[1,0],...grades.map(n=>{const y=1-(n+1)/(grades.length+1);return [y,Math.sqrt(1-y*y)];})];
  },
  done(){if(invalid||at!==tape.length)throw Error(invalid||"Etapas de reprodução sobraram.");}
 };
}

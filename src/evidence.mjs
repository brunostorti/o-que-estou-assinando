// Adaptado de ABC em Serviço (Resolve Aqui, src/resolve.mjs): domínio, idade, cobertura e verificação literal.
import {seeds} from "./catalog.mjs";
export const norm=s=>s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"");
export const terms=s=>new Set(norm(s).match(/\p{L}{3,}|\d+/gu)??[]);
export function day(s){
 if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;
 const d=new Date(s+"T00:00:00Z");
 return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===s?+d:null;
}
export function official(x,date){
 try{
  const u=new URL(x.url),checked=day(x.checkedAt),today=day(date);
  return seeds.some(q=>["id","url","article","legal","checkedAt","label","draft"].every(k=>q[k]===x[k]))
    &&u.protocol==="https:"&&u.hostname==="www.planalto.gov.br"&&!u.username&&!u.password&&!u.port
    &&checked!==null&&today!==null&&today>=checked&&today-checked<=30*86400000;
 }catch{return false;}
}
export function split(text){return text.split(/\n/).flatMap((part,i)=>{const quote=part.trim();return quote&&quote.length<=400?[{id:"L"+(i+1),quote}]:[];});}
const hasCaucao=/\b(?:caucao|deposito caucionario|deposito de garantia em dinheiro)\b/;
const cash=/\b(?:dinheiro|especie|pecuniari[ao]|monetari[ao])\b/;
const inactive=/\b(?:nao|jamais|hipotetic[ao]|propost[ao] anterior|mera simulacao|cancelad\w*|revogad\w*|suprimid\w*|sem efeito|devolv\w*|restitu\w*|salvo|exceto|facultativ[ao]|dispensad\w*|a escolher|alternativ[ao]s?|caso)\b/;
export const superseded=text=>/\b(?:aditivo|termo aditivo|redacao anterior|proposta anterior|minuta anterior|substitu\w* (?:clausula|redacao)|em contraproposta|sem efeito|revogad\w*)\b/.test(norm(text));
const choose=/\b(?:ou|escolh[ae]\w*|alternativamente|substitu\w*|facultativ[ao]|opcional)\b/;
const explicit=/\b(?:obrigator\w*|cumulativ\w*|simultane\w*|exig\w*|devera\w*|sera\w* exigid\w*|prestara\w*|pagara\w*|condicao|requisitos?)\b/;
const alongside=/\b(?:alem da|em conjunto|junto com|cumulativamente|ao mesmo tempo|em cumulacao|tambem|adicionalmente|mais uma garantia|acrescida)\b/;
const synonyms=new Map(Object.entries({dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,catorze:14,quatorze:14,quinze:15}));
const multiplier=/\b(\d{1,2}(?:,\d{1,2})?|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|ca?torze|quatorze|quinze)(?: (e mei[oa]))?\s+(?:(?:meses de|vezes (?:o |a )?|mensalidades? de)\s*)?(?:alugue(?:l|is)|mensalidades? locaticias|rendas? mensais)\b/;
function scale(match){
 if(!match)return null;
 let n;
 if(synonyms.has(match[1]))n=synonyms.get(match[1])*100;
 else if(/^\d{1,2}(?:,\d{1,2})?$/.test(match[1])){const [a,b=""]=match[1].split(",");n=Number(a)*100+Number((b+"0").slice(0,2));}
 else return null;
 return match[2]?n+50:n;
}
const money=/R\$\s*(\d{1,3}(?:\.\d{3})+(?:,\d{2})?|\d{1,9}(?:,\d{2})?)(?!\d|[.,]\d)/ig;
function amounts(t){
 return [...t.matchAll(money)].map(m=>{
  const [reais,cent="00"]=m[1].replace(/\./g,"").split(",");
  return {kind:"centavos",value:BigInt(reais)*100n+BigInt(cent)};
 });
}
function values(text){
 const m=[...text.matchAll(new RegExp(multiplier.source,"g"))];
 const c=amounts(text);
 if(m.length+c.length!==1)return null;
 return m.length?{kind:"centesimos de aluguel",value:BigInt(scale(m[0])??0)}:c[0];
}
function modes(t){
 const m=new Set();
 // Descrições que distinguem uma modalidade não constituem exigência daquela modalidade.
 const mention=/\b(?:diferent\w*|distint\w*|independente) de\s+(?:um[ao]?\s+)?(?:seguro[- ]+(?:de )?fianca(?: locaticia)?|fiador|fianca|caucao|cessao fiduciaria de quotas)\b/g;
 const countable=t.replace(mention," ");
 if(countable!==t&&/\b(?:incendio|seguro residencial)\b/.test(countable))t=countable;
 if(/\bseguro[- ]+(?:de )?fianca(?: locaticia)?\b/.test(t)){m.add("seguro-fianca");t=t.replace(/\bseguro[- ]+(?:de )?fianca(?: locaticia)?\b/g," ");}
 if(/\b(?:fiador(?:a|es)?|fianca)\b/.test(t))m.add("fianca");
 if(hasCaucao.test(t))m.add("caucao");
 if(/\bcessao fiduciaria de quotas\b/.test(t))m.add("cessao");
 return [...m];
}
const knownRent=/\b(?:aluguel mensal|valor mensal do aluguel|aluguel por mes|renda mensal)\b/;
export function ruleProof(id,pair,{strict=false,claimedUnit}={}){
 if(!Array.isArray(pair)||pair.length<1||pair.length>2||new Set(pair.map(c=>c.id)).size!==pair.length)return null;
 const t=pair.map(v=>norm(v.quote));
 if(t.some(s=>inactive.test(s)))return null;
 if(id==="caucao_acima"){
  const index=t.findIndex(s=>hasCaucao.test(s)&&cash.test(s)&&!choose.test(s));
  if(index<0)return null;
  const v=values(t[index]);
  if(!v)return null;
  if(strict&&(!/\bcaucao em (?:dinheiro|especie)\b/.test(t[index])||v.kind!=="centesimos de aluguel"))return null;
  if(v.kind==="centesimos de aluguel"){
   if(pair.length!==1||v.value<=300n||claimedUnit&&claimedUnit!=="alugueis")return null;
   return {kind:"alugueis",exact:v.value.toString(),threshold:"300"};
  }
  if(pair.length!==2||claimedUnit&&claimedUnit!=="dinheiro")return null;
  const rent=t[1-index];
  if(!knownRent.test(rent)||hasCaucao.test(rent))return null;
  const r=amounts(rent);
  if(r.length!==1||r[0].value<=0n||v.value<=3n*r[0].value)return null;
  return {kind:"dinheiro",caucaoCentavos:v.value.toString(),aluguelCentavos:r[0].value.toString()};
 }
 if(id!=="garantias_juntas"||claimedUnit&&claimedUnit!=="garantias"||t.some(s=>choose.test(s)))return null;
 const mm=[...new Set(t.flatMap(modes))];
 const visiblyCumulative=t.some(s=>alongside.test(s));
 const mandated=t.some(s=>explicit.test(s));
 if(mm.length<2||!mandated)return null;
 if(t.length===2&&(!visiblyCumulative||!t.every(s=>modes(s).length>=1)))return null;
 if(t.length===1&&!visiblyCumulative&&!/\b(?:caucao|fian[cç]a|fiador|seguro[- ]?fianca)\b.{0,20}\be\b/.test(t[0]))return null;
 if(strict&&mm.some(x=>!["caucao","fianca","seguro-fianca"].includes(x)))return null;
 return {kind:"garantias",modes:mm.sort()};
}
export function cardWith(source,lines,opts){
 const fact=ruleProof(source.id,lines,opts);
 return fact?{...source,contract:lines,fact}:null;
}
export function legalCards(sources,chunks,{strict=true}={}){
 const out=[];
 for(const source of sources){
  const single=chunks.map(c=>cardWith(source,[c],{strict})).find(Boolean);
  if(single){out.push(single);continue;}
  let found;
  for(let i=0;i<chunks.length&&!found;i++)for(let j=i+1;j<chunks.length&&!found;j++)
   found=cardWith(source,[chunks[i],chunks[j]],{strict});
  if(found)out.push(found);
 }
 return out;
}
export function validateFacts(raw,allowed,contextIds){
 const {ids,facts,draft,decision}=raw??{};
 if(!raw||Object.keys(raw).length!==4||decision!=="answer"||!Array.isArray(ids)||!Array.isArray(facts)||!Array.isArray(draft)||
    ids.length!==allowed.length||ids.length!==facts.length||ids.length!==draft.length||!ids.length||new Set(ids).size!==ids.length)return null;
 const ordered=[];
 for(const [i,id] of ids.entries()){
   const chosen=allowed.find(c=>c.id===id),f=facts[i];
   if(!chosen||!f||Object.keys(f).length!==3||f.id!==id||!Array.isArray(f.line_ids)||f.line_ids.length!==chosen.contract.length||new Set(f.line_ids).size!==f.line_ids.length||
      !f.line_ids.every(x=>contextIds.has("contrato:"+x)&&chosen.contract.some(c=>c.id===x))||
      !ruleProof(id,chosen.contract,{claimedUnit:f.unit})||f.unit!==chosen.fact.kind||draft[i]!==chosen.draft)return null;
   ordered.push(chosen);
 }
 return ordered;
}

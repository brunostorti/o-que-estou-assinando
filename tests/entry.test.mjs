import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {createServer} from "../src/server.mjs";
import {analyze} from "../src/analyze.mjs";
import {seeds,sample} from "../src/catalog.mjs";
import {official} from "../src/evidence.mjs";
import {cases} from "./cases.mjs";
const T="2026-12-03";
test("benchmarks de regras: 93 casos anotados",async()=>{
 assert.equal(cases.length,93);
 for(const c of cases){
  const out=await analyze(c.payload);
  assert.deepEqual(out.cards.map(x=>x.id).sort(),[...c.ids].sort(),c.id);
  assert.equal(out.status,c.ids.length?"answered":"abstained",c.id);
  if(!c.ids.length)assert.equal(out.draft,"",c.id);
 }
});
test("domínio fixado, fonte vencida, URL falsa e andamento do tempo",()=>{
 assert(official(seeds[0],T));
 for(const url of ["https://www.planalto.gov.br.falso.com/","https://fake@www.planalto.gov.br:8443/","http://www.planalto.gov.br/","https://www.planalto.gov.br/outro"])assert(!official({...seeds[0],url},T));
 assert(!official({...seeds[0],legal:"lei falsa"},T));
 assert(!official(seeds[0],"2027-01-04"));
 assert(!official(seeds[0],"2026-02-31"));
});
test("modo híbrido não publica frase alterada nem inferência com modelo ausente",async()=>{
 const text="Contrato fictício de locação residencial no Brasil\nCaução em dinheiro de quatro meses de aluguel.";
 const p={text,date:T,mode:"hybrid",question:"caução em dinheiro"};
 const fake=(draft)=>({describe:{model:"fixture (não IA)"},embed:arr=>arr.map(()=>[1,1]),structured:(s,d)=>d.opcoes?{tipo:"residencial",foco:"caucao_acima"}:{decision:"answer",ids:["caucao_acima"],facts:[{id:"caucao_acima",unit:"alugueis",line_ids:["L2"]}],draft:[draft]}});
 const good=await analyze(p,{provider:fake(seeds[0].draft)});
 assert.equal(good.status,"answered");
 assert.equal(good.ai.status,"verified");
 assert.deepEqual(good.ai.operations,["extrair","embeddings","redigir"]);
 assert(good.retrieved.some(x=>x.id==="contrato:L2"));
 const bad=await analyze(p,{provider:fake("A cláusula é nula e você ganha R$ 10 mil.")});
 assert.equal(bad.status,"abstained");
 assert.equal(bad.ai.status,"rejected");
 assert.equal(bad.draft,"");
 const off=await analyze(p);
 assert.equal(off.status,"unavailable");
 assert.equal(off.cards.length,0);
});
test("entrada HTTP local: abre app, carrega contrato, oferece rascunho citado e impede origem externa",async t=>{
 const app=createServer();
 app.listen(0,"127.0.0.1");await once(app,"listening");t.after(()=>app.close());
 const base="http://127.0.0.1:"+app.address().port;
 const request=async body=>fetch(base+"/api/analyze",{method:"POST",headers:{"Content-Type":"application/json",Origin:base},body:JSON.stringify(body)});
 for(const path of ["/","/style.css","/app.js","/api/info"])assert.equal((await fetch(base+path)).status,200);
 assert.match(await (await fetch(base)).text(),/Testar um contrato fictício/);
 const info=await (await fetch(base+"/api/info")).json();
 assert.equal(info.sample,sample);
 const res=await request({text:info.sample,date:info.checkedAt});const x=await res.json();
 assert.equal(res.status,200);
 assert.equal(x.cards.length,2);
 assert.match(x.draft,/art\. 38, § 2º/);
 assert.match(x.draft,/planalto\.gov\.br/);
 assert.equal((await request({text:"x",date:T})).status,400);
 const red=await fetch(base+"/api/analyze",{method:"POST",headers:{"Content-Type":"application/json",Origin:"http://site.example"},body:JSON.stringify({text:sample,date:T})});
 assert.equal(red.status,403);
});

test("replay saneado preserva ordem vetorial e bloqueio sem logar texto arbitrário",async()=>{
 const {captureProvider,replayProvider}=await import("../scripts/replay-provider.mjs");
 const p={text:"Contrato fictício de locação residencial no Brasil\nA caução em dinheiro será de 4 aluguéis.",date:T,question:"caução em dinheiro",mode:"hybrid"};
 for(const suggested of [seeds[0].draft,"Mensagem de teste que não pode sair do processo"]){
  const tape=[];
  const mocked={describe:{model:"fixture"},embed:xs=>xs.map((_,i)=>[1,(i%5)*.1]),
   structured:(_,d)=>d.opcoes?{tipo:"residencial",foco:"caucao_acima"}:{decision:"answer",ids:["caucao_acima"],facts:[{id:"caucao_acima",unit:"alugueis",line_ids:["L2"]}],draft:[suggested]}};
  const first=await analyze(p,{provider:captureProvider(mocked,tape)});
  const playback=replayProvider(mocked.describe,tape);
  const second=await analyze(p,{provider:playback});
  playback.done();
  assert.deepEqual(first,second);
  assert(!JSON.stringify(tape).includes("não pode sair"));
 }
});

test("interface com DOM simulado: exemplo, TXT, saída e painel do harness",async t=>{
 const {readFile}=await import("node:fs/promises");
 const {runInNewContext}=await import("node:vm");
 const app=createServer();app.listen(0,"127.0.0.1");await once(app,"listening");t.after(()=>app.close());
 const base="http://127.0.0.1:"+app.address().port;
 const script=await readFile(new URL("../web/app.js",import.meta.url),"utf8");
 const elements=new Map();
 class Element{
  constructor(){this.events={};this.children=[];this.textContent="";this.value="";this.options=[];this.hidden=true;this.files=[];}
  addEventListener(n,f){this.events[n]=f;}
  replaceChildren(...x){this.children=x;}
  append(...x){this.children.push(...x);}
  requestSubmit(){return this.pending=this.events.submit({preventDefault(){}});}
  focus(){} scrollIntoView(){}
 }
 const select=x=>{if(!elements.has(x))elements.set(x,new Element());return elements.get(x);};
 select("#mode").value="rules";
 const document={querySelector:select,createElement:()=>new Element()};
 await runInNewContext("(async()=>{"+script+"})()",{document,fetch:(path,o)=>fetch(base+path,o),innerWidth:390,TextDecoder});
 await select("#sample").events.click();
 await select("#form").pending;
 assert.match(select("#status").textContent,/2 pontos/);
 assert.equal(select("#findings").children.length,2);
 assert.equal(select("#audit").hidden,false);
 assert.match(select("#model").textContent,/Sem IA/);
 assert.match(select("#draft-value").value,/planalto\.gov\.br/);
 const content=new TextEncoder().encode("Locação residencial no Brasil\nO locatário pagará caução em dinheiro de quatro meses de aluguel.");
 const file=select("#file");
 file.files=[{name:"contrato-ficticio.txt",size:content.length,arrayBuffer:async()=>content.buffer}];
 await file.events.change({currentTarget:file});
 assert.match(select("#contract").value,/caução/);
 await select("#form").requestSubmit();
 assert.match(select("#status").textContent,/1 ponto/);
});

test("prova por centavos sem arredondar e não aprova o mesmo valor do limite",async()=>{
 const base="Contrato fictício de locação residencial no Brasil\nAluguel mensal R$ 1.150,10.\n";
 const higher=base+"Caução em dinheiro de R$ 3.450,31.";
 const equal=base+"Caução em dinheiro de R$ 3.450,30.";
 const fake={describe:{model:"fixture (não IA)"},embed:a=>a.map(()=>[1,2]),structured:(_,d)=>d.opcoes?{tipo:"residencial",foco:"todos"}:{decision:"answer",ids:["caucao_acima"],facts:[{id:"caucao_acima",unit:"dinheiro",line_ids:["L2","L3"]}],draft:[seeds[0].draft]}};
 const options={mode:"hybrid",date:T};
 const got=await analyze({...options,text:higher},{provider:fake});
 assert.equal(got.status,"answered");
 assert.deepEqual(got.cards[0].fact,{kind:"dinheiro",aluguelCentavos:"115010",caucaoCentavos:"345031"});
 assert.equal((await analyze({...options,text:equal},{provider:fake})).status,"abstained");
 assert.equal((await analyze({...options,text:higher+"\nEste aditivo muda a caução."},{provider:fake})).reason,"versao_contratual");
});

test("seguro de incêndio não conta como segunda garantia por comparação a fiança",async()=>{
 const text="Contrato didático de locação residencial no Brasil.\nA caução será exigida. Há seguro patrimonial obrigatório, diferente de seguro de fiança locatícia, para risco de incêndio.";
 const r=await analyze({text,date:T});
 assert.equal(r.status,"abstained");
 assert(!r.cards.length);
});

const $=s=>document.querySelector(s);
const make=(tag,txt)=>{
 const e=document.createElement(tag);if(txt)e.textContent=txt;return e;
};
const textDate=s=>s.split("-").reverse().join("/");
const labels={entrada_protegida:"Use apenas contrato fictício ou texto anonimizado. Não inclua dados pessoais ou comandos para o modelo.",promessa_indevida:"O piloto não prevê ganho ou indenização.",versao_contratual:"O texto menciona versões, aditivo ou cláusula revogada. Use apenas um exemplo consolidado.",fora_do_escopo:"A demonstração só cobre locação residencial urbana no Brasil.",formato:"Use até 36 linhas com no máximo 400 caracteres por linha.",fonte_fora_da_janela:"A verificação da fonte não cobre a data escolhida.",sem_evidencia:"Não encontrei um par confiável entre o contrato e a fonte oficial.",extracao_nao_confirmada:"O foco sugerido pelo modelo não passou na checagem.",redacao_nao_confirmada:"A redação do modelo não passou na checagem.",cobertura_incompleta:"A busca não encontrou todos os trechos necessários.",modelo_indisponivel:"O Ollama local não está disponível. Tente o modo Só regras.",falha_modelo:"A IA local não completou a análise. Tente o modo Só regras."};
let info, sequence=0;
$("#date").value=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo"}).format(new Date());
$("#sample").disabled=true;
try{
 const r=await fetch("/api/info");
 if(!r.ok)throw Error();
 info=await r.json();
 $("#sample").disabled=false;
 $("#availability").textContent=info.modelEnabled?"IA local habilitada no servidor. Pesquisa de documentos e geração não usam API externa.":"IA local desligada. Só regras está disponível.";
 for(const option of $("#mode").options)if(option.value!=="rules")option.disabled=!info.modelEnabled;
}catch{$("#availability").textContent="Não consegui conectar ao servidor local.";}
$("#file").addEventListener("change",async e=>{
 const f=e.currentTarget.files[0];
 e.currentTarget.value="";
 if(!f)return;
 if(!/\.txt$/i.test(f.name)||f.size>48000){$("#input-error").textContent="Escolha um TXT UTF-8 de até 48 KB.";return;}
 try{
  const s=new TextDecoder("utf-8",{fatal:true}).decode(await f.arrayBuffer());
  if(s.length>12000)throw Error();
  $("#contract").value=s;$("#input-error").textContent="";
 }catch{$("#input-error").textContent="O arquivo precisa ser um TXT UTF-8 com até 12.000 caracteres.";}
});
$("#sample").addEventListener("click",()=>{
 if(!info)return;
 $("#contract").value=info.sample;$("#question").value="";$("#date").value=info.checkedAt;$("#form").requestSubmit();
});
function render(d){
 $("#status").textContent=(d.status==="answered"?d.cards.length+(d.cards.length===1?" ponto com cláusula e fonte.":" pontos com cláusula e fonte."):"Não confirmado. "+(labels[d.reason]??"Sem base suficiente."))+" "+d.notice;
 const items=$("#findings");items.replaceChildren();
 for(const c of d.cards){
  const card=make("article"),a=make("a","Lei 8.245/1991 · "+c.article);
  a.href=c.url;a.className="cite";
  card.append(make("h3",c.label),make("h4","O contrato diz"));
  for(const line of c.contract){
   const q=make("blockquote");q.append(make("small","Linha "+line.id.slice(1)),make("p",line.quote));card.append(q);
  }
  card.append(make("h4","A fonte diz (resumo)"),make("p",c.legal),a);
  if(c.fact?.kind){
   const number=new Intl.NumberFormat("pt-BR"),money=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
   const modes={"fianca":"fiança/fiador","caucao":"caução","seguro-fianca":"seguro-fiança","cessao":"cessão fiduciária"};
   const summary=c.fact.kind==="alugueis"?number.format(Number(c.fact.exact)/100)+" aluguéis de caução; o artigo limita a três.":
    c.fact.kind==="dinheiro"?money.format(Number(c.fact.caucaoCentavos)/100)+" de caução versus "+money.format(Number(c.fact.aluguelCentavos)*3/100)+" de limite com o aluguel informado.":
    c.fact.modes.map(v=>modes[v]).join(" + ")+".";
   card.append(make("h4","O que foi confirmado"),make("p",summary));
  }
  card.append(make("small","Base conferida em "+textDate(c.checkedAt)));
  items.append(card);
 }
 $("#draft-value").value=d.draft;$("#draft").hidden=!d.draft;$("#draft").open=false;
 $("#audit").hidden=false;$("#audit").open=false;
 $("#model").textContent=d.ai.status==="off"?"Sem IA nesta resposta.":("IA: "+(d.ai.model??"modelo indisponível")+" · "+({verified:"proposta verificada",rejected:"proposta recusada",unavailable:"execução indisponível",not_run:"não executada"}[d.ai.status]??"não concluída"));
 $("#trail").replaceChildren(...d.trail.map(r=>make("li",r.stage+" ("+r.state+"): "+r.detail)));
 $("#retrieval").replaceChildren();
 if(d.retrieved.length){
  $("#retrieval").append(make("h3","Trechos recuperados (ainda não são conclusões)"));
  const list=make("ul");
  for(const x of d.retrieved)list.append(make("li",x.id+": "+x.text));
  $("#retrieval").append(list);
 }
 $("#result").focus({preventScroll:true});
 if(innerWidth<820)$("#result").scrollIntoView({block:"start"});
}
$("#form").addEventListener("submit",async e=>{
 e.preventDefault();const seq=++sequence;
 const payload={text:$("#contract").value,question:$("#question").value,date:$("#date").value,mode:$("#mode").value};
 $("#status").textContent="Conferindo o contrato…";$("#findings").replaceChildren();$("#draft-value").value="";$("#draft").hidden=true;$("#audit").hidden=true;$("#input-error").textContent="";
 try{
  const r=await fetch("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
  const d=await r.json();if(seq!==sequence)return;
  if(r.ok)render(d);
  else{$("#status").textContent="Análise não concluída.";$("#input-error").textContent=d.error;}
 }catch{if(seq===sequence)$("#status").textContent="Não consegui conectar ao servidor local.";}
});

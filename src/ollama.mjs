const supported=/^qwen2\.5:(1\.5b|3b)$/;
const embeddings=new Set(["nomic-embed-text:latest","bge-m3:latest"]);
const ports=new Set(["11434","11437"]);
async function decode(res){
 if(!res.ok||!res.body)throw Error("HTTP "+res.status);
 let bytes=0,out="";
 const reader=res.body.getReader(),d=new TextDecoder();
 try{for(;;){const r=await reader.read();if(r.done)break;bytes+=r.value.byteLength;if(bytes>1048576)throw Error("resposta excedeu limite");out+=d.decode(r.value,{stream:true});}}
 finally{await reader.cancel().catch(()=>{});}
 return JSON.parse(out+d.decode());
}
const request=(origin,path,data)=>fetch(origin+path,{method:data?"POST":"GET",headers:{"Content-Type":"application/json"},body:data?JSON.stringify(data):undefined,redirect:"error",signal:AbortSignal.timeout(90000)}).then(decode);
export async function openOllama({tag=process.env.LEASE_MODEL||"qwen2.5:1.5b",embeds=process.env.LEASE_EMBED||"bge-m3:latest",port=process.env.LEASE_OLLAMA_PORT||"11434"}={}){
 if(!ports.has(String(port))||!embeddings.has(embeds))throw Error("serviço/modelo de embeddings local não permitido");
 const seed=42;
 const json=(path,data)=>request("http://127.0.0.1:"+port,path,data);
 if(process.env.LEASE_LOCAL_OLLAMA!=="1"||!supported.test(tag))throw Error("inferencia não ativada");
 const [tags,version]=await Promise.all([json("/api/tags"),json("/api/version")]);
 const found=name=>tags.models?.find(m=>m.name===name&&m.size>=10_000_000&&/^[a-f0-9]{64}$/i.test(m.digest)&&!m.remote_host&&!m.remote_model);
 const model=found(tag),embed=found(embeds);
 if(!model||!embed)throw Error("modelos locais não instalados");
 return {describe:{engine:"Ollama local",version:version.version,model:tag,digest:model.digest,embedding:embeds,embeddingDigest:embed.digest,seed,temperature:0},
  async embed(texts){
   const out=[];
   for(let off=0;off<texts.length;off+=8){
    const input=texts.slice(off,off+8);
    const res=await json("/api/embed",{model:embeds,input,truncate:false});
    if(res.model!==embeds||!Array.isArray(res.embeddings)||res.embeddings.length!==input.length)throw Error("vetores ausentes");
    out.push(...res.embeddings);
   } return out;
  },
  async structured(system,payload,format){
   const data=await json("/api/chat",{model:tag,stream:false,think:false,format,options:{temperature:0,seed,num_ctx:4096,num_predict:215},messages:[{role:"system",content:system},{role:"user",content:JSON.stringify(payload)}]});
   if(data.model!==tag||data.done!==true||data.done_reason==="length")throw Error("geração incompleta");
   try{return JSON.parse(data.message.content);}catch{return null;}
  }
 };
}

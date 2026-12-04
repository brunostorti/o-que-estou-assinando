import http from "node:http";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {analyze} from "./analyze.mjs";
import {openOllama} from "./ollama.mjs";
import {sample,checkedAt,stj} from "./catalog.mjs";
const types={"/":["index.html","text/html"],"/app.js":["app.js","text/javascript"],"/style.css":["style.css","text/css"]};
export function createServer({open=openOllama}={}){
 let modelBusy=false;
 return http.createServer(async (req,res)=>{
  const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer",
   "Content-Security-Policy":"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'"};
  const json=(code,obj)=>res.writeHead(code,{...headers,"Content-Type":"application/json; charset=utf-8"}).end(JSON.stringify(obj));
  const port=res.socket.localPort;
  if(!["localhost:"+port,"127.0.0.1:"+port].includes(req.headers.host)||req.headers["sec-fetch-site"]==="cross-site")
   return json(403,{error:"Uso local apenas."});
  const path=req.url;
  if(req.method==="GET"&&path==="/api/info")return json(200,{sample,checkedAt,stj,modelEnabled:process.env.LEASE_LOCAL_OLLAMA==="1"});
  if(req.method==="GET"&&types[path]){
   try{
    const [name,mime]=types[path];
    const body=await readFile(new URL("../web/"+name,import.meta.url));
    return res.writeHead(200,{...headers,"Content-Type":mime+"; charset=utf-8"}).end(body);
   }catch{return json(500,{error:"Arquivo do aplicativo indisponível."});}
  }
  if(req.method!=="POST"||path!=="/api/analyze")return json(404,{error:"Não encontrado."});
  if(req.headers.origin&&req.headers.origin!=="http://"+req.headers.host)return json(403,{error:"Origem não autorizada."});
  if(!/^application\/json(?:;|$)/i.test(req.headers["content-type"]??""))return json(415,{error:"Use JSON."});
  let raw="",size=0;
  try{
   const decoder=new TextDecoder("utf-8",{fatal:true});
   for await(const chunk of req){
    size+=chunk.length;
    if(size>65536)return json(413,{error:"Reduza o tamanho do contrato."});
    raw+=decoder.decode(chunk,{stream:true});
   }
   raw+=decoder.decode();
   const payload=JSON.parse(raw);
   let provider;
   if(payload?.mode==="fixed"||payload?.mode==="hybrid"){
    if(modelBusy)return json(429,{error:"O modelo local está terminando outra análise."});
    modelBusy=true;
    try{try{provider=await open();}catch{}return json(200,await analyze(payload,{provider}));}
    finally{modelBusy=false;}
   }
   return json(200,await analyze(payload,{provider}));
  }catch{return json(400,{error:"Formato não reconhecido. Confira a data e os limites indicados."});}
 });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const port=Number(process.env.PORT??8090);
 createServer().listen(port,"127.0.0.1",()=>console.log("O que estou assinando? | http://127.0.0.1:"+port));
}

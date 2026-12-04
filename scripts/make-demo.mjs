import {readFile,writeFile,mkdir} from "node:fs/promises";
const read=f=>readFile(new URL("../"+f,import.meta.url),"utf8");
const css=await read("web/style.css");
const inline=(await Promise.all(["src/catalog.mjs","src/evidence.mjs","src/analyze.mjs"].map(read))).map(s=>s.replace(/^import.*\n/gm,"").replace(/^export (?=(?:const|function|async))/gm,"")).join("\n");
const ui=(await read("web/app.js")).replaceAll("fetch(","demoFetch(");
const adapter=`
const makeResponse=(obj,status=200)=>({ok:status===200,status,json:()=>Promise.resolve(obj)});
const demoFetch=async(path,opts)=>{
 if(path==="/api/info")return makeResponse({sample,checkedAt,stj,modelEnabled:false});
 if(path==="/api/analyze"){
  try{
   const input=JSON.parse(opts.body);
   return makeResponse(await analyze({...input,mode:"rules"}));
  }catch{return makeResponse({error:"Confira o formato e a data. Este arquivo não usa servidor nem IA."},400);}
 }
 return makeResponse({error:"Operação indisponível"},404);
};
`;
const html=(await read("web/index.html"))
 .replace('<link rel="stylesheet" href="/style.css"><script type="module" src="/app.js"></script>','<style>'+css+'</style>')
 .replace('DEMONSTRAÇÃO LOCAL','DEMO OFFLINE · SEM IA')
 .replace('</body>','<script type="module">'+inline+"\n"+adapter+"\n"+ui+'</script></body>');
const path=new URL("../demo/",import.meta.url);await mkdir(path,{recursive:true});
await writeFile(new URL("index.html",path),html);
console.log("Abra demo/index.html com um navegador. Não há servidor, rede ou IA neste arquivo.");

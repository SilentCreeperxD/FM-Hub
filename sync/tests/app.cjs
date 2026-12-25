// O ficheiro do Sync importado na app verdadeira, num navegador. Correr: node sync/tests/app.cjs
// Com dois ficheiros como argumentos (cópia da app e importação), faz a mesma verificação com eles.
const {chromium}=require('playwright'),{execFileSync}=require('child_process'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert');
const sync=path.join(__dirname,'..'),raiz=path.join(sync,'..'),tipos={html:'text/html',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png'};
let[,,copia,importar]=process.argv;

function inventar(){
  const pasta=fs.mkdtempSync(path.join(os.tmpdir(),'fmhub-sync-app-')),correr=(...a)=>execFileSync('cargo',['run','-q','--manifest-path',path.join(sync,'Cargo.toml'),...a],{stdio:['ignore','ignore','inherit']});
  correr('--example','save_inventado','--',pasta);copia=path.join(pasta,'fmhub-inventada.json');importar=path.join(pasta,'importar.json');
  correr('--','extrair',path.join(pasta,'Carreira.fm'),'--copia',copia,'--app',importar);
  // o que o Sync não pode estragar
  const c=JSON.parse(fs.readFileSync(copia)),id=c.registos[0].id,png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  c.registos.push({id,data:'2030-02-12',campos:{IDU:id,Jogador:c.registos[0].campos.Jogador,Jogos:'10','Salário':'5.000 € p/s'}});
  c.fotos=[{id,dados:png,quando:1}];c.notas=[{id,texto:'nota minha',quando:1}];c.historia=[{id:'e1',tipo:'epoca',epoca:'2029/30',nome:'Liga',quando:1}];
  fs.writeFileSync(copia,JSON.stringify(c));
}
(async()=>{
  if(!importar)inventar();
  const s=http.createServer((q,r)=>{const n=q.url.split('?')[0].slice(1)||'index.html';try{const b=fs.readFileSync(path.join(raiz,n));r.setHeader('content-type',tipos[n.split('.').pop()]);r.end(b)}catch{r.statusCode=404;r.end()}});
  await new Promise(r=>s.listen(0,r));const b=await chromium.launch();
  try{
    const p=await b.newPage(),erros=[];p.on('pageerror',e=>erros.push(e.message));p.setDefaultTimeout(20000);
    await p.goto(`http://localhost:${s.address().port}/#dados`);await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…');
    const repor=async f=>{await p.evaluate(()=>{document.getElementById('msgCopia').textContent=''});await p.setInputFiles('#copia',f);await p.click('.pergunta button:not(.sec)');
      await p.waitForFunction(()=>/reposta/.test(document.getElementById('msgCopia').textContent))};
    const tudo=()=>p.evaluate(async()=>Object.fromEntries(await Promise.all(['registos','fotos','notas','historia','prints'].map(async l=>[l,await todos(l)]))));
    const semAtributos=l=>l.map(r=>[r.id,r.data]).sort().join();
    await repor(copia);const antes=await tudo();
    await repor(importar);const depois=await tudo();
    for(const l of['fotos','notas','historia','prints'])assert.deepEqual(depois[l],antes[l],l+' mudou');
    const novos=JSON.parse(fs.readFileSync(importar)).registos,chave=r=>r.id+'|'+r.data,em=new Map(depois.registos.map(r=>[chave(r),r]));
    // nada do que havia desaparece, e só mudam os campos que o Sync traz
    const trouxe=new Map(novos.map(r=>[chave(r),r.campos]));
    for(const r of antes.registos)for(const[k,v]of Object.entries(r.campos))if(trouxe.get(chave(r))?.[k]===undefined)assert.equal(em.get(chave(r))?.campos[k],v,chave(r)+' '+k);
    for(const r of novos)assert.equal(em.get(chave(r)).campos.Pas,r.campos.Pas);
    assert.equal(depois.registos.length,new Set([...antes.registos,...novos].map(chave)).size,'registos a mais');
    await repor(importar);const outra=await tudo();assert.deepEqual(outra,depois,'importar outra vez mudou alguma coisa');
    assert.equal(semAtributos(outra.registos),semAtributos(depois.registos));
    await p.evaluate(()=>{location.hash='#plantel'});await p.waitForSelector('.cartao');assert.deepEqual(erros,[]);
    console.log(`Certo: ${novos.length} registos importados, ${antes.registos.length} antes, ${depois.registos.length} depois; ${antes.fotos.length} fotografias, ${antes.notas.length} notas, ${antes.historia.length} registos do clube e ${antes.prints.length} prints iguais; repetir não muda nada.`);
  }finally{await b.close();s.close()}
})().catch(e=>{console.error('FALHA',e.message);process.exitCode=1});

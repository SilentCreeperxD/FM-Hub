// O ficheiro do Sync importado na app verdadeira, num navegador. Correr: node sync/tests/app.cjs
// Com dois ficheiros como argumentos (cópia da app e importação), faz a mesma verificação com eles.
const {chromium}=require('playwright'),{execFileSync}=require('child_process'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert');
const sync=path.join(__dirname,'..'),raiz=path.join(sync,'..'),tipos={html:'text/html',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png'};
let[,,copia,importar]=process.argv;

function inventar(){
  const pasta=fs.mkdtempSync(path.join(os.tmpdir(),'fmhub-sync-app-')),correr=(...a)=>execFileSync('cargo',['run','-q','--manifest-path',path.join(sync,'Cargo.toml'),...a],{stdio:['ignore','ignore','inherit']});
  correr('--example','save_inventado','--',pasta);copia=path.join(pasta,'fmhub-inventada.json');importar=path.join(pasta,'importar.json');
  correr('--','extrair',path.join(pasta,'Carreira.fm'),'--app',importar);
  // o que o Sync não pode estragar
  const c=JSON.parse(fs.readFileSync(copia)),id=c.registos[0].id,png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  c.registos.push({id,data:'2030-02-12',campos:{IDU:id,Jogador:c.registos[0].campos.Jogador,Jogos:'10','Salário':'5.000 € p/s'}});
  c.fotos=[{id,dados:png,quando:1}];c.notas=[{id,texto:'nota minha',quando:1}];c.prints=[{id,data:'2030-02-12',quando:5,capAtual:4.5,posicoes:{},funcoes:[],dados:{Altura:'1 m'},stats:[{comp:'Minha liga',jogos:3,golos:1}],total:{jogos:3},dataStats:'2030-02-12'}];c.historia=[{id:'e1',tipo:'epoca',epoca:'2029/30',nome:'Liga',quando:1}];
  fs.writeFileSync(copia,JSON.stringify(c));
}
(async()=>{
  if(!importar)inventar();
  const s=http.createServer((q,r)=>{const n=q.url.split('?')[0].slice(1)||'index.html';try{const b=fs.readFileSync(path.join(raiz,n));r.setHeader('content-type',tipos[n.split('.').pop()]);r.end(b)}catch{r.statusCode=404;r.end()}});
  await new Promise(r=>s.listen(0,r));const b=await chromium.launch();
  try{
    const p=await b.newPage({locale:'pt-PT'}),erros=[];p.on('pageerror',e=>erros.push(e.message));p.setDefaultTimeout(20000);
    const abrir=async q=>{await q.goto(`http://localhost:${s.address().port}/#dados`);await q.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…')};
    await abrir(p);
    const repor=async(f,q=p)=>{const p=q;await p.evaluate(()=>{document.getElementById('msgCopia').textContent=''});await p.setInputFiles('#copia',f);await p.waitForSelector('.pergunta');
      // da primeira vez a app pergunta em que carreira fica; a resposta que propõe é a que está aberta
      if(/Onde fica/.test(await p.innerText('.pergunta'))){await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>/Junta-se/.test(document.querySelector('.pergunta')?.innerText))}
      await p.click('.pergunta button:not(.sec)');
      await p.waitForFunction(()=>/reposta/.test(document.getElementById('msgCopia').textContent))};
    const tudo=()=>p.evaluate(async()=>Object.fromEntries(await Promise.all(['registos','fotos','notas','historia','prints'].map(async l=>[l,await todos(l)]))));
    // a identificação da carreira, que a primeira importação acrescenta às definições, confere-se à parte
    const semLigacao=l=>l.map(x=>{if(x.id!=='definicoes')return x;const{carreira,...y}=x;return y}).filter(x=>x.id!=='definicoes'||Object.keys(x).length>3);
    const semAtributos=l=>l.map(r=>[r.id,r.data]).sort().join();
    await repor(copia);const antes=await tudo();
    await repor(importar);const depois=await tudo();
    assert.deepEqual(depois.historia.find(x=>x.id==='definicoes').carreira.ids,[JSON.parse(fs.readFileSync(importar)).carreira.id]);
    for(const l of['fotos','notas'])assert.deepEqual(depois[l],antes[l],l+' mudou');
    // um print do utilizador fica como está: o Sync só enche o que lhe falta
    const cheio=v=>v!=null&&(typeof v!=='object'||Object.keys(v).length>0),oPrint=new Map(depois.prints.map(x=>[x.id+'|'+x.data,x]));
    for(const x of antes.prints)for(const[k,v]of[...Object.entries(x).filter(([k])=>k!=='dados'),...Object.entries(x.dados)])if(cheio(v))assert.deepEqual((k in x.dados?oPrint.get(x.id+'|'+x.data)?.dados:oPrint.get(x.id+'|'+x.data))?.[k],v,'print '+x.id+' '+k);
    const trazPrints=JSON.parse(fs.readFileSync(importar)).prints;assert.ok(trazPrints.some(x=>x.carreira.length));
    assert.equal(depois.prints.length,new Set([...antes.prints,...trazPrints].map(x=>x.id+'|'+x.data)).size,'prints a mais');
    for(const x of trazPrints)assert.ok(oPrint.get(x.id+'|'+x.data).carreira.length>=x.carreira.length,'sem historial');
    const trazHistoria=JSON.parse(fs.readFileSync(importar)).historia,naHistoria=new Map(semLigacao(depois.historia).map(x=>[x.id,x]));
    for(const x of antes.historia)assert.deepEqual(naHistoria.get(x.id),x,x.id+' mudou');
    assert.equal(semLigacao(depois.historia).length,new Set([...antes.historia,...trazHistoria].map(x=>x.id)).size,'história a mais');assert.ok(trazHistoria.length);
    const novos=JSON.parse(fs.readFileSync(importar)).registos,chave=r=>r.id+'|'+r.data,em=new Map(depois.registos.map(r=>[chave(r),r]));
    // nada do que havia desaparece, e só mudam os campos que o Sync traz
    const trouxe=new Map(novos.map(r=>[chave(r),r.campos]));
    for(const r of antes.registos)for(const[k,v]of Object.entries(r.campos))if(trouxe.get(chave(r))?.[k]===undefined)assert.equal(em.get(chave(r))?.campos[k],v,chave(r)+' '+k);
    for(const r of novos)assert.equal(em.get(chave(r)).campos.Pas,r.campos.Pas);
    assert.equal(depois.registos.length,new Set([...antes.registos,...novos].map(chave)).size,'registos a mais');
    // compara-se o que iria numa cópia: um campo sem valor é o mesmo que não o haver
    const emCopia=x=>JSON.parse(JSON.stringify(x));
    await repor(importar);const outra=await tudo();assert.deepEqual(emCopia(outra),emCopia(depois),'importar outra vez mudou alguma coisa');
    assert.equal(semAtributos(outra.registos),semAtributos(depois.registos));
    await p.evaluate(()=>{location.hash='#plantel'});await p.waitForSelector('.cartao');assert.deepEqual(erros,[]);
    // app vazia: só o ficheiro do Sync, feito sem nenhuma cópia, chega para ter o plantel
    const vazia=await(await b.newContext({locale:'pt-PT'})).newPage();vazia.on('pageerror',e=>erros.push(e.message));await abrir(vazia);await repor(importar,vazia);
    await vazia.evaluate(()=>{location.hash='#plantel'});await vazia.waitForSelector('.cartao');assert.equal(await vazia.evaluate(()=>jogadores.size),novos.length);
    const comHistorial=trazPrints.find(x=>x.stats.length&&x.carreira.length);await vazia.evaluate(id=>{location.hash='#j/'+id},comHistorial.id);
    assert.equal(await vazia.evaluate(id=>prints.get(id).carreira.length,comHistorial.id),comHistorial.carreira.length);
    // save de outra carreira numa app com dados: a app nem propõe juntar
    const outro=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'fmhub-outro-')),'outro.json'),o=JSON.parse(fs.readFileSync(importar));
    o.carreira.id='outra';for(const r of o.registos)r.campos['Data Nasc.']='1/1/1999 (31 anos)';fs.writeFileSync(outro,JSON.stringify(o));
    await p.evaluate(()=>{location.hash='#dados'});await p.setInputFiles('#copia',outro);await p.waitForSelector('.pergunta button:not(.sec)');
    assert.match(await p.locator('.pergunta').innerText(),/save é de outra carreira[^]*outra data de nascimento/);assert.equal(await p.locator('.pergunta input[type=radio]').count(),1);await p.click('.pergunta button.sec');
    assert.deepEqual(emCopia(await tudo()),emCopia(depois),'cancelar mudou alguma coisa');assert.deepEqual(erros,[]);
    console.log(`Certo: ${novos.length} registos importados, ${antes.registos.length} antes, ${depois.registos.length} depois; ${antes.fotos.length} fotografias, ${antes.notas.length} notas, ${antes.prints.length} prints (agora ${depois.prints.length}) e ${antes.historia.length} registos do clube iguais, com mais ${semLigacao(depois.historia).length-antes.historia.length}; repetir não muda nada; numa app vazia ficam os ${novos.length}; outra carreira não se junta.`);
  }finally{await b.close();s.close()}
})().catch(e=>{console.error('FALHA',e.message);process.exitCode=1});

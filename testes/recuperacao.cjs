// Recuperação dos dados: restauro, passagem de versões, ficheiros incompletos e interrupções. Só dados inventados.
// Correr: node testes/recuperacao.cjs (precisa do Playwright e do histórico do Git, para as versões antigas)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert'),{execFileSync}=require('child_process');
const raiz=path.join(__dirname,'..'),zlib=require('zlib');
// Versões publicadas antes, de onde um utilizador pode vir: 11.1, 0.124 (antes das carreiras separadas) e 0.179
const antigas={'11.1':'53baf97','0.124':'dddd52a','0.179':'621354a'};
const trocas={};
const tipos={html:'text/html',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png'};
const servidor=http.createServer((q,r)=>{
  const[,t,...resto]=q.url.split('?')[0].split('/'),n=resto.join('/')||'index.html';
  try{const b=trocas[t]?.[n]??fs.readFileSync(path.join(raiz,n));r.setHeader('content-type',tipos[n.split('.').pop()]);r.end(b)}
  catch{r.statusCode=404;r.end()}
});
const testes=[];const teste=(n,f,o)=>testes.push([n,f,o]);
const ficheiro=(name,buffer,mimeType='application/json')=>({name,mimeType,buffer});
const foto='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
// uma carreira com um pouco de tudo o que a app guarda
const semear=p=>p.evaluate(async foto=>{
  await gravar([1,2,3].flatMap(i=>['2035-02-12','2035-03-12'].map(data=>({id:'p'+i,data,campos:{IDU:'p'+i,Jogador:'Teste '+i,Clube:'Meu',Pas:String(9+i)}}))),
    [{id:'p1',dados:foto,quando:1}],[{id:'p1',texto:'nota minha',grupo:'U-23',quando:1}],
    [{id:'t',tipo:'trofeu',epoca:'2033/34',nome:'Taça',notas:'',quando:1},{id:'m',tipo:'transferencia',data:'2034-08-01',sentido:'entrada',nome:'Teste 1',clube:'Y',valor:'5M €',quando:1},{id:'f',tipo:'financas',data:'2035-02-12',saldo:5,quando:1},
     {id:'definicoes',tipo:'definicoes',quando:1,carreira:{ids:['save-1'],nome:'A minha'}}],
    [{id:'p1',data:'2035-02-12',quando:1,capAtual:4,posicoes:{'D-C':5},funcoes:[],dados:{},stats:[]}]);
  await mostrar()},foto);
const tudo=p=>p.evaluate(async()=>Object.fromEntries(await Promise.all(['registos','fotos','notas','historia','prints'].map(async l=>[l,await todos(l)]))));
const dados=p=>p.evaluate(()=>{location.hash='#copias'});
async function exportar(p){
  await dados(p);
  const[d]=await Promise.all([p.waitForEvent('download'),p.click('#exportar')]);
  const b=fs.readFileSync(await d.path());await p.click('.pergunta button:not(.sec)');return b;
}
const acabou=(p,onde,re)=>p.waitForFunction(([o,r])=>new RegExp(r).test(document.getElementById(o).textContent),[onde,re]);
async function repor(p,b){
  await dados(p);await p.setInputFiles('#copia',ficheiro('c.json',b));
  await p.click('.pergunta button:not(.sec)');await acabou(p,'msgCopia','reposta');
}

teste('restauro num aparelho vazio: dados, fotografia, notas, históricos e ligação à carreira',async(p,novo)=>{
  await semear(p);const antes=await tudo(p),b=await exportar(p),q=await novo();
  await repor(q,b);assert.deepEqual(await tudo(q),antes);
  assert.deepEqual(await q.evaluate(()=>[idsDaqui(),defs.carreira.nome,jogadores.get('p1')&&equipaDe(jogadores.get('p1')).g]),[['save-1'],'A minha','U-23']);
  // uma nova leitura do mesmo save junta-se sem perguntar onde fica
  await dados(q);await q.setInputFiles('#copia',ficheiro('sync.json',Buffer.from(JSON.stringify({app:'fmclubhub',versao:1,carreira:{id:'save-1',clube:'Meu'},registos:[{id:'p1',data:'2035-04-12',campos:{Pas:'15'}}],fotos:[]}))));
  await q.waitForSelector('.pergunta');assert.doesNotMatch(await q.innerText('.pergunta'),/outra carreira/);
});

teste('importação errada: apaga-se a carreira e repõe-se a cópia, e fica como antes',async(p,novo)=>{
  await semear(p);const antes=await tudo(p),b=await exportar(p);
  await p.evaluate(async()=>{await gravar([{id:'p1',data:'2035-03-12',campos:{Pas:'1'}},{id:'x9',data:'2035-03-12',campos:{Jogador:'Intruso'}}]);await mostrar()});
  await p.evaluate(()=>apagarBase(carreiras.aberta));await p.reload();await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…');
  await repor(p,b);assert.deepEqual(await tudo(p),antes);
});

for(const[v,commit]of Object.entries(antigas))teste(`passagem da ${v} para a versão actual no mesmo aparelho`,async(p,novo,trocar,abrirEm)=>{
  trocar({'index.html':execFileSync('git',['show',commit+':index.html'],{cwd:raiz,maxBuffer:1<<26})});
  await abrirEm(p);assert.match(await p.textContent('#vDados'),new RegExp('versão '+v.replace('.','\\.')+'(?!\\d)'));
  await semear(p);const antes=await tudo(p);
  trocar({});await abrirEm(p);
  assert.deepEqual(await tudo(p),antes);
  assert.deepEqual(await p.evaluate(()=>[jogadores.size,idsDaqui(),notas.get('p1').texto]),[3,['save-1'],'nota minha']);
});

teste('cópia incompleta ou estragada: recusa-se com aviso e nada muda',async p=>{
  await semear(p);const antes=await tudo(p),b=await exportar(p);
  for(const mau of[b.subarray(0,b.length>>1),b.subarray(0,b.length-1),Buffer.from('{}'),Buffer.from([0,1,2,3])]){
    await p.evaluate(()=>{document.getElementById('msgCopia').textContent=''});
    await p.setInputFiles('#copia',ficheiro('m.json',mau));await acabou(p,'msgCopia','não é uma cópia válida');
  }
  assert.deepEqual(await tudo(p),antes);
});

teste('exportação HTML cortada a meio: recusa-se e nada se grava',async p=>{
  await semear(p);const antes=await tudo(p);await p.evaluate(()=>{location.hash='#dados'});await p.evaluate(()=>{$('exportacaoFM').open=true});await p.fill('#data','2035-04-12');
  const inteiro='<table><tr><td>IDU</td><td>Jogador</td><td>Pas</td></tr><tr><td>p1</td><td>Teste 1</td><td>14</td></tr></table>';
  await p.setInputFiles('#ficheiro',ficheiro('a.html',Buffer.from(inteiro.slice(0,inteiro.indexOf('14')+1)),'text/html'));await p.click('#importar');
  await acabou(p,'msg','incompleto');assert.deepEqual(await tudo(p),antes);
});

teste('dados do PC cortados a meio: avisa e nada muda',async(p,_,__,abrirEm)=>{
  await semear(p);const antes=await tudo(p);
  const z=zlib.deflateRawSync(JSON.stringify({app:'fmclubhub',versao:1,registos:[{id:'p1',data:'2035-04-12',campos:{Pas:'1'}}],fotos:[]})).toString('base64url');
  await p.evaluate(h=>{location.hash=h},'#receber=192.168.1.2:47124/abcdefgh12345678.'+z.slice(0,z.length>>1));await p.reload();
  await acabou(p,'msgCopia','não chegaram inteiros');assert.deepEqual(await tudo(p),antes);
});

// falha à terceira loja: registos e fotografias já tinham sido pedidos
const falhar=(p,como)=>p.evaluate(como=>{const put=IDBObjectStore.prototype.put;window.repararPut=()=>{IDBObjectStore.prototype.put=put};
  IDBObjectStore.prototype.put=function(...a){if(this.name!=='notas')return put.apply(this,a);
    if(como==='excepcao')throw Error('falha');const q=put.apply(this,a);this.transaction.abort();return q}},como);
const nova=Buffer.from(JSON.stringify({app:'fmclubhub',versao:1,carreira:{id:'save-1'},registos:[{id:'p1',data:'2035-04-12',campos:{Pas:'1'}}],fotos:[{id:'p2',dados:foto,quando:9}],notas:[{id:'p2',texto:'x',quando:9}]}));
for(const[como,nome]of[['excepcao','um erro'],['abortar','uma interrupção']])teste(`${nome} a meio de uma importação: não fica nada a meias e há uma mensagem`,async p=>{
  await semear(p);const antes=await tudo(p);await falhar(p,como);
  await dados(p);await p.setInputFiles('#copia',ficheiro('c.json',nova));await p.click('.pergunta button:not(.sec)');
  await p.waitForFunction(()=>document.getElementById('msgCopia').className.includes('mau')&&!/A ler/.test(document.getElementById('msgCopia').textContent));
  assert.ok((await p.textContent('#msgCopia')).trim());
  await p.evaluate(()=>repararPut());assert.deepEqual(await tudo(p),antes);
});

teste('fechar a app a meio de uma gravação: ao voltar, ou está tudo ou nada',async(p,_,__,abrirEm)=>{
  await semear(p);
  await p.evaluate(()=>{gravar(Array.from({length:20000},(_,i)=>({id:'g'+i,data:'2035-04-12',campos:{Pas:'1'}})))});
  await abrirEm(p);
  const n=await p.evaluate(async()=>(await todos('registos')).length);assert.ok(n===6||n===20006,'ficaram '+n);
});

(async()=>{
  await new Promise(r=>servidor.listen(0,r));const base=`http://localhost:${servidor.address().port}/`;
  const b=await chromium.launch();let maus=0;
  for(const[i,[n,f]]of testes.entries()){
    const abertos=[],erros=[],trocar=x=>{trocas['t'+i]=x};
    const abrirEm=async p=>{await p.goto('about:blank');await p.goto(`${base}t${i}/#plantel`);await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…')};
    // sem service worker: aqui interessa a base de dados, e o index.html servido tem de ser o pedido
    const novo=async()=>{const c=await b.newContext({locale:'pt-PT',viewport:{width:390,height:840},acceptDownloads:true,serviceWorkers:'block'}),p=await c.newPage();abertos.push(c);
      p.setDefaultTimeout(8000);p.on('pageerror',e=>erros.push(e.message));await abrirEm(p);return p};
    try{const p=await novo();await f(p,novo,trocar,abrirEm);assert.deepEqual(erros.filter(e=>!/falha/.test(e)),[]);console.log('ok   ',n)}
    catch(e){maus++;console.log('FALHA',n,'\n     ',e.message)}
    for(const c of abertos)await c.close();
  }
  await b.close();servidor.close();console.log(maus?`${maus} falharam`:`${testes.length} testes certos`);process.exitCode=maus?1:0;
})();

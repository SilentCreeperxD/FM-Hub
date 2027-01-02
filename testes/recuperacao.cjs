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

// mete à força, na base de dados, o que nenhuma importação aceita
const estragar=(p,loja,x)=>p.evaluate(async([loja,x])=>{const t=db.transaction(loja,'readwrite');t.objectStore(loja).put(x);await feito(t)},[loja,x]);
const ecras=['hoje','plantel','planeamento','estatisticas','classificacao','jogos','estante','cartas','stamps','molduras','edicoes','conquistas','financas','salarios','transferencias','epocas','museu','gloria','goat','lendas','dados','copias','alertas','comparar','formacao','mudancas','antigos'];
const percorrer=async p=>{for(const v of ecras){await p.evaluate(v=>{location.hash='#'+v},v);await p.waitForTimeout(60);assert.equal(await p.getByText('Não consegui abrir este ecrã').count(),0,v)}};

for(const[loja,x]of[['registos',{id:'zz',data:'2035-03-12',campos:null}],['historia',{id:'h9',tipo:'trofeu'}],['prints',{id:'p1',data:'2035-03-12'}]])
teste('registo estragado em '+loja+': a app abre, o resto continua à vista e a cópia repõe-se noutro aparelho',async(p,novo,_,abrirEm)=>{
  await semear(p);await estragar(p,loja,x);await abrirEm(p);await percorrer(p);
  // o que não deixa nenhum ecrã falhar não incomoda ninguém; o que deixa, avisa-se
  assert.deepEqual(await p.evaluate(()=>[jogadores.size,notas.get('p1').texto,historia.some(x=>x.nome==='Taça')]),[3,'nota minha',true]);
  if(loja==='registos')assert.match(await p.textContent('#estragados'),/1 registo está estragado/);
  const b=await exportar(p),c=JSON.parse(b);assert.deepEqual(c.estragados,{[loja]:[x]});
  const q=await novo();await q.evaluate(()=>{location.hash='#copias'});await q.setInputFiles('#copia',ficheiro('c.json',b));await q.click('.pergunta button:not(.sec)');
  await acabou(q,'msgCopia','Cópia reposta');assert.equal(await q.evaluate(()=>jogadores.size),3);
});

teste('registo estragado entre outros de formato estranho mas legíveis: só o que faz falhar fica de lado',async(p,_,__,abrirEm)=>{
  await semear(p);for(let i=0;i<9;i++)await estragar(p,'notas',{id:'n'+i}); // sem texto: uma cópia não o aceita, os ecrãs sim
  const antes=await tudo(p);await estragar(p,'registos',{id:'zz',data:'2035-03-12',campos:null});await abrirEm(p);
  assert.match(await p.textContent('#estragados'),/^1 registo/);
  await p.locator('#estragados button').click();await p.getByRole('button',{name:'Retirar os estragados'}).click();await p.getByRole('button',{name:'Retirar',exact:true}).click();
  await p.locator('#estragados').waitFor({state:'hidden'});assert.deepEqual(await tudo(p),antes);
});
teste('registo estragado: retira-se a pedido, e só esse',async(p,_,__,abrirEm)=>{
  await semear(p);const antes=await tudo(p);await estragar(p,'registos',{id:'zz',data:'2035-03-12',campos:null});await abrirEm(p);
  await p.locator('#estragados button').click();await p.getByRole('button',{name:'Retirar os estragados'}).click();await p.getByRole('button',{name:'Retirar',exact:true}).click();
  await p.locator('#estragados').waitFor({state:'hidden'});assert.deepEqual(await tudo(p),antes);
});

teste('um ecrã com um erro não leva os outros: diz-se e continua-se',async p=>{
  await semear(p);await p.evaluate(()=>{pintores.museu=()=>{throw Error('falha de teste')};location.hash='#museu'});
  await p.getByText('Não consegui abrir este ecrã').waitFor();await p.getByRole('button',{name:'Ir para o Clube'}).click();
  await p.waitForFunction(()=>document.body.dataset.vista==='hoje');await p.getByText('Não consegui abrir este ecrã').waitFor({state:'hidden'});
});

teste('navegador que não deixa guardar: o ecrã inicial explica e deixa tentar outra vez',async p=>{
  await p.context().addInitScript(()=>{Object.defineProperty(window,'indexedDB',{value:{open(){throw new DOMException('negado','SecurityError')}}})});
  await p.reload();await p.getByText('Este navegador não deixa guardar dados',{exact:true}).waitFor();
  assert.ok(await p.getByRole('button',{name:'Tentar outra vez'}).isVisible());assert.ok(await p.locator('#save').isHidden());
  assert.equal(await p.getByRole('button',{name:'Guardar uma cópia'}).count(),0);
});

teste('um troféu antes do plantel: o Museu mostra-o e o Clube leva aos dados',async p=>{
  await p.evaluate(async()=>{await gravar([],[],[],[{id:'t',tipo:'trofeu',epoca:'2033/34',nome:'Taça',notas:'',quando:1}]);await mostrar()});
  await percorrer(p);await p.evaluate(()=>{location.hash='#museu'});await p.locator('#vLegado').getByText('Taça').first().waitFor();
  await p.evaluate(()=>{location.hash='#hoje'});await p.locator('#vHoje').getByRole('button',{name:/Receber do PC/}).click();await p.waitForFunction(()=>location.hash==='#dados');
  await p.evaluate(()=>{location.hash='#estante'});await p.getByRole('button',{name:'Trazer os dados do jogo'}).click();await p.waitForFunction(()=>location.hash==='#dados');
});

teste('ficheiros trocados: a app diz o que são e onde vão',async p=>{
  await semear(p);const antes=await tudo(p),json=x=>Buffer.from(JSON.stringify(x));await dados(p);
  for(const[n,b,diz]of[['a.fm',Buffer.from('x'),'save do FM'],['a.html',Buffer.from('<table>'),'exportação do FM'],['a.json',json({app:'fmclubhub',versao:2}),'versão mais recente'],
    ['b.json',json({app:'fmclubhub',versao:1,registos:[],fotos:[]}),'não traz dados'],['c.json',json({app:'fmclubhub',versao:1,registos:[{id:'p1'}],fotos:[]}),'não é uma cópia válida']]){
    await p.evaluate(()=>{document.getElementById('msgCopia').textContent=''});await p.setInputFiles('#copia',ficheiro(n,b));await acabou(p,'msgCopia',diz);
  }
  await p.evaluate(()=>{location.hash='#dados';$('exportacaoFM').open=true});await p.fill('#data','2035-04-12');
  for(const[n,diz]of[['a.fm','save do FM'],['a.json','cópia do FM HUB']]){await p.evaluate(()=>{$('msg').textContent=''});await p.setInputFiles('#ficheiro',ficheiro(n,Buffer.from('x')));await p.click('#importar');await acabou(p,'msg',diz)}
  assert.deepEqual(await tudo(p),antes);
});

teste('PC que não responde: avisa antes de sair da app, e no regresso diz o que fazer',async(p,_,__,abrirEm)=>{
  await p.evaluate(()=>localStorage.setItem('fmhub.pc','127.0.0.1:47199/abcdefgh12345678'));
  await p.context().addInitScript(()=>{const q=navigator.permissions.query.bind(navigator.permissions);navigator.permissions.query=x=>/^local-network/.test(x.name)?Promise.reject(TypeError('não há')):q(x)});
  await abrirEm(p);await p.evaluate(()=>{location.hash='#dados'});const endereco=p.url();
  await p.click('#buscarPC');await p.getByText('o PC não respondeu').waitFor();await p.locator('.pergunta button.sec').click();assert.equal(p.url(),endereco);
  await p.click('#buscarPC');await Promise.all([p.waitForEvent('requestfailed'),p.locator('.pergunta button:not(.sec)').click()]);
  await p.waitForURL(u=>!u.href.startsWith(endereco.split('#')[0])).catch(()=>{});await p.goto(endereco);
  await acabou(p,'msgCopia','Não chegaram dados do PC');assert.ok(await p.locator('#buscarPC').isEnabled());
  // uma vez dita, não se repete
  await p.reload();await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…');assert.equal(await p.textContent('#msgCopia'),'');
});

teste('"Só uma parte": salários, valores, contas, notas e planos só saem se forem escolhidos',async p=>{
  await p.evaluate(async foto=>{const d=dadosDeExemplo(),id=d.registos[0].id;
    await gravar(d.registos,[{id,dados:foto,quando:1}],[{id,texto:'SEGREDO nota',quando:1,plano:{estado:'SEGREDO plano'}},{id:'definicoes',texto:'SEGREDO defs',quando:1}],
      [...d.historia,{id:'pq',tipo:'pesquisa',nome:'SEGREDO pesquisa',criterios:[],quando:1},{id:'al',tipo:'alvo',nome:'SEGREDO alvo',pos:'D-C',quando:1},{id:'tr',tipo:'trofeu',epoca:'2029/30',nome:'Taça',notas:'SEGREDO troféu',quando:1}],d.prints);await mostrar()},foto);
  const parte=async nomes=>{await dados(p);await p.click('#partilharParte');await p.locator('.pergunta input').first().waitFor();
    for(const c of await p.locator('.pergunta input[type=checkbox]').all())await c.setChecked(nomes.includes((await c.evaluate(e=>e.parentElement.textContent)).trim()));
    const[d]=await Promise.all([p.waitForEvent('download'),p.click('.pergunta button:not(.sec)')]);return fs.readFileSync(await d.path(),'utf8')};
  const t=await parte([]);assert.ok(JSON.parse(t).registos.length);
  assert.doesNotMatch(t,/SEGREDO/);assert.doesNotMatch(t,/[€£$]/);assert.deepEqual(t.match(/.{0,40}(sal[áa]rio|expira|valor estimado|data:image|"saldo"|"tipo":"(transferencia|financas|decisao|alvo|cenario|pesquisa)").{0,30}/gi)||[],[]);
  const com=await parte(['Notas, planos, decisões, alvos e pesquisas']);assert.match(com,/SEGREDO nota/);assert.doesNotMatch(com,/[€£$]/);
});

for(const[w,h]of[[390,844],[360,640],[844,390]])teste(`visita a ${w}x${h}: o que se pede para tocar nunca fica debaixo do cartão`,async p=>{
  await p.emulateMedia({reducedMotion:'reduce'});await p.setViewportSize({width:w,height:h});await p.evaluate(()=>localStorage.setItem('fmhub.tutoriais','["gloria","goat","estante","planeamento","simulador"]'));
  await p.evaluate(async()=>{const d=dadosDeExemplo();await gravar(d.registos,d.fotos,d.notas,d.historia,d.prints);await mostrar();location.hash='#hoje'});await p.waitForFunction(()=>document.body.dataset.vista==='hoje');
  await p.evaluate(()=>visitar());const d=p.locator('aside.visita'),seguinte=d.locator('.accoes button:not(.sec)');let n=0;
  for(;n<50&&await d.count();n++){
    await p.waitForTimeout(450);
    if(await seguinte.isDisabled()){
      const a=p.locator('.visita-aqui').first(),onde=await d.locator('h2').textContent()+': '+await d.locator('.fazer li.atual').textContent(),tipo=await a.evaluate(e=>e.tagName);
      // um toque a sério: falha se outra coisa estiver por cima
      await(tipo==='SELECT'?a.selectOption({index:1}):tipo==='INPUT'?a.fill('5'):a.click({timeout:3000})).catch(()=>{throw Error('não se consegue tocar em '+onde)});
      await p.waitForTimeout(250);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(x=>x.close()));
    }
    await seguinte.click();
  }
  assert.equal(await d.count(),0);assert.ok(n>25);
});

(async()=>{
  await new Promise(r=>servidor.listen(0,r));const base=`http://localhost:${servidor.address().port}/`;
  const b=await chromium.launch();let maus=0,seguinte=0;
  // para repetir só alguns: node testes/recuperacao.cjs "parte do nome"
  const escolhidos=testes.filter(([n])=>n.includes(process.argv[2]||''));
  const correr=async([n,f],i)=>{
    const abertos=[],erros=[],trocar=x=>{trocas['t'+i]=x};
    const abrirEm=async p=>{await p.goto('about:blank');await p.goto(`${base}t${i}/#plantel`);await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…')};
    // sem service worker: aqui interessa a base de dados, e o index.html servido tem de ser o pedido
    const novo=async()=>{const c=await b.newContext({locale:'pt-PT',viewport:{width:390,height:840},acceptDownloads:true,serviceWorkers:'block'}),p=await c.newPage();abertos.push(c);
      p.setDefaultTimeout(8000);p.on('pageerror',e=>erros.push(e.message));await abrirEm(p);return p};
    try{const p=await novo();await f(p,novo,trocar,abrirEm);assert.deepEqual(erros.filter(e=>!/falha/.test(e)),[]);console.log('ok   ',n)}
    catch(e){maus++;console.log('FALHA',n,'\n     ',e.message)}
    for(const c of abertos)await c.close();
  };
  await Promise.all(Array.from({length:4},async()=>{while(seguinte<escolhidos.length){const i=seguinte++;await correr(escolhidos[i],i)}}));
  await b.close();servidor.close();console.log(maus?`${maus} falharam`:`${escolhidos.length} testes certos`);process.exitCode=maus?1:0;
})();

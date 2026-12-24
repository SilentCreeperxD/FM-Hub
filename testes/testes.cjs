// Testes da app num navegador real, com jogadores inventados. Correr: node testes/testes.cjs [index antigo]
// Com um index.html antigo como argumento, testa também a passagem da cópia dessa versão para a actual.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const raiz=path.join(__dirname,'..'),antigo=process.argv[2];
let troca={}; // ficheiros servidos em vez dos verdadeiros
const tipos={html:'text/html',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png'};
const servidor=http.createServer((q,r)=>{
  let n=q.url.split('?')[0].replace(/^\/hub\//,'')||'index.html';
  try{const b=troca[n]??fs.readFileSync(path.join(raiz,n));r.setHeader('content-type',tipos[n.split('.').pop()]);r.end(b)}
  catch{r.statusCode=404;r.end()}
});
const html=(cab,...linhas)=>Buffer.from('<table>'+[cab,...linhas].map(l=>'<tr>'+l.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('')+'</table>');
const ficheiro=(name,buffer,mimeType='text/html')=>({name,mimeType,buffer});
const testes=[];const teste=(n,f)=>testes.push([n,f]);

const gravar=(p,l)=>p.evaluate(async l=>{await gravar(l.map(([id,data,campos])=>({id,data,campos:{IDU:id,Jogador:'Teste '+id,...campos}})));await mostrar()},l);
const atributos=v=>({Pas:v,'Téc':'10',Des:'10',Mar:'10',Vel:'10',Cab:'10'});
async function importar(p,fs_,datas){
  await p.goto(p.url().split('#')[0]+'#dados');
  await p.fill('#data',datas[0]);await p.setInputFiles('#ficheiro',fs_);
  const i=p.locator('#porFicheiro input');for(let k=0;k<await i.count();k++)await i.nth(k).fill(datas[k]);
  await p.click('#importar');await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>document.getElementById('msg').textContent);
  return p.textContent('#msg');
}
async function copia(p){
  await p.evaluate(()=>{location.hash='#dados'});
  const[d]=await Promise.all([p.waitForEvent('download'),p.click('#exportar')]);
  return fs.readFileSync(await d.path());
}
async function repor(p,b){
  await p.evaluate(()=>{location.hash='#dados'});
  await p.setInputFiles('#copia',ficheiro('copia.json',b,'application/json'));
  const t=await p.textContent('.pergunta p');await p.click('.pergunta button:not(.sec)');
  await p.waitForFunction(()=>/reposta/.test(document.getElementById('msgCopia').textContent));return t;
}

teste('a versão é a mesma no index.html e no sw.js',async()=>{
  const v=/versão ([\d.]+)</.exec(fs.readFileSync(path.join(raiz,'index.html'),'utf8'))[1];
  assert.equal(/VERSAO='([\d.]+)'/.exec(fs.readFileSync(path.join(raiz,'sw.js'),'utf8'))[1],v);
});
teste('importar duas vezes não duplica; scripts não correm; campos vazios não apagam',async p=>{
  const cab=['IDU','Jogador','Pas','Imp','Imp'],f=html(cab,['1','Ana<script>window.mau=1</script>','10','5','6'],['2','Rui','11','7','8']);
  await importar(p,ficheiro('a.html',f),['2035-02-12']);await importar(p,ficheiro('a.html',f),['2035-02-12']);
  await importar(p,ficheiro('b.html',html(cab,['1','Ana','','5','6'])),['2035-03-12']);
  const r=await p.evaluate(()=>[jogadores.size,jogadores.get('1').campos,window.mau]);
  assert.equal(r[0],2);assert.equal(r[1].Pas,'10');assert.equal(r[1]['Imp#2'],'6');assert.equal(r[2],undefined);
});
teste('ficheiros da mesma data juntam-se e "-" não apaga',async p=>{
  await importar(p,[ficheiro('a.html',html(['IDU','Jogador','Pas'],['1','Ana','10'])),ficheiro('b.html',html(['IDU','Jogador','Pas','Mins'],['1','Ana','-','900']))],['2035-02-12','2035-02-12']);
  const c=await p.evaluate(()=>jogadores.get('1').campos);assert.equal(c.Pas,'10');assert.equal(c.Mins,'900');
});
teste('falha a meio não grava nada',async p=>{
  const r=await p.evaluate(async()=>{
    const out=[];
    for(const mau of [{id:undefined,data:'2035-02-12',campos:{}},{id:'9',data:'2035-02-12',campos:{x:()=>1}}]){
      let falhou=false;
      try{await gravar([{id:'8',data:'2035-02-12',campos:{}},mau])}catch{falhou=true}
      out.push(falhou,(await todos('registos')).length);
    }
    return out});
  assert.deepEqual(r,[true,0,true,0]);
});
teste('época antiga não recebe dados posteriores',async p=>{
  await gravar(p,[['1','2035-02-12',{Clube:'X','Posição':'M (C)',Idade:'18',Jogos:'10',Mins:'900',Gls:'5'}],
    ['1','2035-04-12',{Jogos:'20',Mins:'1800'}],['1','2035-08-12',{Clube:'VIZ','Posição':'D (C)',Idade:'19',Jogos:'2',Mins:'90',Gls:'0',Ast:'1'}],
    ['2','2035-04-12',{Jogos:'3',Mins:'200'}],['2','2035-05-12',{'Posição':'PL (C)'}],['2','2035-08-12',{'Posição':'GR'}]]);
  const l=await p.evaluate(()=>linhasEpoca('2034/35').map(x=>x.campos));
  assert.equal(l[0]['Posição'],'M (C)');assert.equal(l[0].Idade,'18');assert.equal(l[0].Clube,'X');
  assert.equal(l[0].Gls,undefined);assert.equal(l[0].Ast,undefined);assert.equal(l[1]['Posição'],'PL (C)');
});
teste('print posterior não muda a posição numa época antiga',async p=>{
  const r=await p.evaluate(async()=>{
    const pr=(data,destaque)=>({id:'1',data,destaque,quando:1,posicoes:{},dados:{},funcoes:[],stats:[]});
    await gravar([{id:'1',data:'2035-02-12',campos:{Jogos:'1','Posição':'D/M (C)'}}],[],[],[],[pr('2035-02-12','D-C'),pr('2035-09-12','M-C')]);await mostrar();
    return[areaDe(linhasEpoca('2034/35')[0]),areaDe(jogadores.get('1'))]});
  assert.deepEqual(r,['Defesas','Médios']);
});
teste('ficheiro só com estatísticas não esconde a evolução',async p=>{
  await gravar(p,[['1','2035-02-12',atributos('10')],['1','2035-03-12',atributos('12')],['1','2035-04-12',{Jogos:'20',Mins:'1800'}]]);
  const r=await p.evaluate(()=>{location.hash='#plantel';destaques();return[evolucao('1').sobe,document.getElementById('destaques').textContent]});
  assert.equal(r[0],2);assert.match(r[1],/Teste 1/);assert.match(r[1],/12\/03\/2035/);
  await p.evaluate(()=>{location.hash='#j/1'});await p.waitForSelector('#vPerfil h2:text("Mapa de calor")');
  assert.match(await p.textContent('#vPerfil'),/10 → 12/);
});
teste('promoção não muda a equipa das épocas passadas; correcção na mesma data substitui',async p=>{
  await gravar(p,[['1','2035-02-12',{Jogos:'5',Mins:'300',Idade:'18'}]]);
  const escolher=async g=>{await p.evaluate(()=>{location.hash='#j/1'});const s=p.locator('#vPerfil select').filter({hasText:'Automático'});
    await s.selectOption(g);await p.waitForFunction(g=>notas.get('1')?.grupo===g,g)};
  await escolher('U-23');await escolher('U-19');
  await gravar(p,[['1','2035-08-12',{Jogos:'1',Mins:'90',Idade:'19'}]]);await escolher('Equipa A');
  const r=await p.evaluate(()=>[equipaDe(linhasEpoca('2034/35')[0]).g,equipaDe(linhasEpoca('2035/36')[0]).g,equipaDe(jogadores.get('1')).g]);
  assert.deepEqual(r,['U-19','Equipa A','Equipa A']);
});
teste('emprestado que regressa deixa Loans',async p=>{
  const cab=['IDU','Jogador','Clube','Inf'];
  await importar(p,ficheiro('a.html',html(cab,['1','Ana','X','Emp'])),['2035-02-12']);
  assert.equal(await p.evaluate(()=>equipaDe(jogadores.get('1')).g),'Loans');
  await importar(p,ficheiro('b.html',html(cab,['1','Ana','X',''])),['2035-07-12']);
  assert.notEqual(await p.evaluate(()=>equipaDe(jogadores.get('1')).g),'Loans');
});
teste('transferências: ID primeiro, nome só se for único',async p=>{
  const r=await p.evaluate(async()=>{
    await gravar([['1','Ana'],['2','Ana'],['3','Rui']].map(([id,Jogador])=>({id,data:'2035-02-12',campos:{Jogador}})));await mostrar();
    return[donoDe({nome:'Ana'})?.id,donoDe({nome:'Ana',idJogador:'2'})?.id,donoDe({nome:'rui'})?.id]});
  assert.deepEqual(r,[undefined,'2','3']);
});
teste('lembrete de cópia: aparece, só sai depois de confirmar, cópia vai e volta',async(p,novo)=>{
  assert.ok(await p.isHidden('#lembrete'));
  await gravar(p,[['1','2035-02-12',atributos('10')]]);assert.ok(await p.isVisible('#lembrete'));
  await copia(p);await p.click('.pergunta .sec');assert.ok(await p.isVisible('#lembrete'));
  const b=await copia(p);await p.click('.pergunta button:not(.sec)');await p.waitForSelector('#lembrete',{state:'hidden'});
  const q=await novo(),t=await repor(q,b);assert.match(t,/1 jogador \(1 ainda/);assert.ok(await q.isHidden('#lembrete'));
  assert.deepEqual(JSON.parse(await copia(q)),JSON.parse(b));
  await gravar(q,[['2','2035-02-12',{}]]);assert.match(await q.textContent('#lembrete'),/1 alteração desde/);
});
if(antigo)teste('cópia da versão antiga passa sem perdas',async(p,novo)=>{
  troca={'index.html':fs.readFileSync(antigo)};const v=await novo();
  await v.evaluate(async()=>{
    const foto='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    await gravar(Array.from({length:71},(_,i)=>({id:'p'+i,data:'2035-02-12',campos:{IDU:'p'+i,Jogador:'Teste '+i,Pas:'10',Jogos:'3',Mins:'270'}})),
      [{id:'p1',dados:foto,quando:1}],[{id:'p1',texto:'nota',grupo:'U-23',quando:1}],
      [{id:'t',tipo:'trofeu',epoca:'2033/34',nome:'Taça',lugar:null,notas:'',quando:1},{id:'m',tipo:'transferencia',data:'2034-08-01',sentido:'entrada',nome:'Teste 1',clube:'Y',valor:'5M €',quando:1},{id:'f',tipo:'financas',data:'2035-02-12',saldo:5,quando:1}],
      [{id:'p1',data:'2035-02-12',quando:1,capAtual:4,posicoes:{'D-C':5},funcoes:[],dados:{},stats:[]}]);await mostrar()});
  const b=await copia(v);troca={};
  await repor(p,b);assert.deepEqual(JSON.parse(await copia(p)),JSON.parse(b));
  assert.equal(await p.evaluate(()=>equipaDe(jogadores.get('p1')).g),'U-23');
});
teste('abre sem internet e actualiza sem perder dados',async(p,_,ctx)=>{
  await gravar(p,[['1','2035-02-12',atributos('10')]]);
  await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller);
  await ctx.setOffline(true);await p.reload();await p.waitForSelector('.cartao');await ctx.setOffline(false);
  troca={'sw.js':fs.readFileSync(path.join(raiz,'sw.js'),'utf8').replace(/VERSAO='[\d.]+'/,"VERSAO='99.0'"),
    'index.html':fs.readFileSync(path.join(raiz,'index.html'),'utf8').replace(/versão [\d.]+</,'versão 99.0<')};
  await p.reload();await p.waitForSelector('#versaoNova:not([hidden])');
  await Promise.all([p.waitForEvent('load'),p.click('#versaoNova button')]);await p.waitForSelector('.cartao');
  assert.match(await p.textContent('#vDados'),/versão 99.0/);
  assert.deepEqual(await p.evaluate(()=>caches.keys()),['fmhub-99.0']);
});
teste('todos os ecrãs abrem sem erros, com e sem dados',async p=>{
  const ver=async()=>{for(const h of ['#plantel','#comparar','#clube','#financas','#estatisticas','#dados','#j/1'])await p.evaluate(async h=>{location.hash=h;await new Promise(r=>setTimeout(r,60))},h)};
  await ver();await gravar(p,[['1','2035-02-12',{...atributos('10'),Jogos:'9',Mins:'800','Posição':'D (C)','Salário':'10m €',Expira:'30/06/2036'}],['1','2035-03-12',atributos('11')]]);await ver();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

(async()=>{
  await new Promise(r=>servidor.listen(0,r));const url=`http://localhost:${servidor.address().port}/hub/`;
  const b=await chromium.launch();let maus=0;
  for(const[n,f]of testes){
    troca={};const abertos=[],erros=[];
    const novo=async()=>{const c=await b.newContext({viewport:{width:390,height:840},acceptDownloads:true}),p=await c.newPage();abertos.push(c);
      p.setDefaultTimeout(8000);p.on('pageerror',e=>erros.push(e.message));await p.goto(url);await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…');return p};
    try{const p=await novo();await f(p,novo,p.context());assert.deepEqual(erros.filter(e=>!/could not be cloned|valid key/.test(e)),[]);console.log('ok   ',n)}
    catch(e){maus++;console.log('FALHA',n,'\n     ',e.message)}
    for(const c of abertos)await c.close();
  }
  await b.close();servidor.close();console.log(maus?`${maus} falharam`:`${testes.length} testes certos`);process.exitCode=maus?1:0;
})();

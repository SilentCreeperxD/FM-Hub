// Testes da app num navegador real, com jogadores inventados. Correr: node testes/testes.cjs [index antigo]
// Com um index.html antigo como argumento, testa também a passagem da cópia dessa versão para a actual.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const raiz=path.join(__dirname,'..'),antigo=process.argv[2];
const trocas={}; // por teste: ficheiros servidos em vez dos verdadeiros
const tipos={html:'text/html',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png'};
const servidor=http.createServer((q,r)=>{
  const[,t,...resto]=q.url.split('?')[0].split('/'),n=resto.join('/')||'index.html';
  try{const b=trocas[t]?.[n]??fs.readFileSync(path.join(raiz,n));r.setHeader('content-type',tipos[n.split('.').pop()]);r.end(b)}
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
async function repor(p,b,escolhas={}){
  await p.evaluate(()=>{location.hash='#dados'});
  await p.setInputFiles('#copia',ficheiro('copia.json',b,'application/json'));
  let t=await p.textContent('.pergunta p');
  if(/Não encontrei/.test(t)){for(const[n,v]of Object.entries(escolhas))await p.getByLabel(n).selectOption({index:v});await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>/Junta-se/.test(document.querySelector('.pergunta p')?.textContent));t=await p.textContent('.pergunta p')}
  await p.click('.pergunta button:not(.sec)');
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
if(antigo)teste('cópia da versão antiga passa sem perdas',async(p,novo,_,trocar)=>{
  trocar({'index.html':fs.readFileSync(antigo)});const v=await novo();
  await v.evaluate(async()=>{
    const foto='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    await gravar(Array.from({length:71},(_,i)=>({id:'p'+i,data:'2035-02-12',campos:{IDU:'p'+i,Jogador:'Teste '+i,Pas:'10',Jogos:'3',Mins:'270'}})),
      [{id:'p1',dados:foto,quando:1}],[{id:'p1',texto:'nota',grupo:'U-23',quando:1}],
      [{id:'t',tipo:'trofeu',epoca:'2033/34',nome:'Taça',lugar:null,notas:'',quando:1},{id:'m',tipo:'transferencia',data:'2034-08-01',sentido:'entrada',nome:'Teste 1',clube:'Y',valor:'5M €',quando:1},{id:'f',tipo:'financas',data:'2035-02-12',saldo:5,quando:1}],
      [{id:'p1',data:'2035-02-12',quando:1,capAtual:4,posicoes:{'D-C':5},funcoes:[],dados:{},stats:[]}]);await mostrar()});
  const b=await copia(v);trocar({});
  await repor(p,b);assert.deepEqual(JSON.parse(await copia(p)),JSON.parse(b));
  assert.equal(await p.evaluate(()=>equipaDe(jogadores.get('p1')).g),'U-23');
});
teste('abre sem internet e actualiza sem perder dados',async(p,_,ctx,trocar)=>{
  await gravar(p,[['1','2035-02-12',atributos('10')]]);
  await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller);
  await ctx.setOffline(true);await p.reload();await p.waitForSelector('.cartao');await ctx.setOffline(false);
  trocar({'sw.js':fs.readFileSync(path.join(raiz,'sw.js'),'utf8').replace(/VERSAO='[\d.]+'/,"VERSAO='99.0'"),
    'index.html':fs.readFileSync(path.join(raiz,'index.html'),'utf8').replace(/versão [\d.]+</,'versão 99.0<')});
  await p.reload();await p.waitForSelector('#versaoNova:not([hidden])');
  await Promise.all([p.waitForEvent('load'),p.click('#versaoNova button')]);await p.waitForSelector('.cartao');
  assert.match(await p.textContent('#vDados'),/versão 99.0/);
  assert.deepEqual(await p.evaluate(()=>caches.keys()),['fmhub-99.0']);
});
teste('todos os ecrãs abrem sem erros, com e sem dados',async p=>{
  const ver=async()=>{for(const h of ['#plantel','#comparar','#clube','#financas','#estatisticas','#onze','#alertas','#procurar','#dados','#j/1'])await p.evaluate(async h=>{location.hash=h;await new Promise(r=>setTimeout(r,60))},h)};
  await ver();await gravar(p,[['1','2035-02-12',{...atributos('10'),Jogos:'9',Mins:'800','Posição':'D (C)','Salário':'10m €',Expira:'30/06/2036'}],['1','2035-03-12',atributos('11')]]);await ver();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

// ---- Onze: guarda-redes 1, defesas 2-5, médios 6-9, avançados 10-11, reservas 12-13 e jovem 14
const pos4231=['GR-C','D-E','D-C','D-C','D-D','MD-C','M-C','MO-E','MO-C','MO-D','PL-C'];
const listadas=['GR','D (E)','D (C)','D (C)','D (D)','MD','M (C)','MO (E)','MO (C)','MO (D)','PL (C)'];
const plantel=[...listadas.map((x,i)=>[String(i+1),'2035-02-12',{Jogador:`J${i+1}. Nome${i+1}-${i+1}`,'Posição':x,Idade:'28',Mins:'2000','Cl Med':'7.00',Jogos:'20'}]),
  ['12','2035-02-12',{'Posição':'D (EC)',Idade:'27'}],['13','2035-02-12',{'Posição':'GR',Idade:'30'}],['14','2035-02-12',{'Posição':'PL (C)',Idade:'18'}],
  ['16','2035-02-12',{'Posição':'PL (C)',Idade:'27',Mins:'100'}],
  ['15','2035-02-12',{'Posição':'PL (C)',Idade:'26',Inf:'Emp',Mins:'2500'}]];
const comTactica=(p,extra={})=>p.evaluate(async([pos,extra])=>{await gravar([],[],[],[{id:'t',tipo:'tactica',nome:'T',principal:true,quando:1,onze:pos.map((pos,i)=>({pos,...extra[i]}))}]);location.hash='#onze';await mostrar()},[pos4231,extra]);
const onze=p=>p.evaluate(()=>{const o=onzeDe(tacticas[0]);return Object.fromEntries(Object.entries(o).map(([k,l])=>[k,l.map(a=>a&&a.j.id)]))});
teste('onze: ninguém repetido, cada lugar com motivo, emprestados de fora',async p=>{
  await gravar(p,plantel);await comTactica(p);const o=await onze(p);
  assert.equal(new Set(o.titular).size,11);assert.ok(!o.titular.includes(null));assert.ok(!o.titular.includes('15')&&!o.suplente.includes('15'));
  assert.equal(o.suplente[0],'13');assert.equal(o.jovem[10],'14');
  assert.ok(await p.evaluate(()=>onzeDe(tacticas[0]).titular.every(a=>a.por.length&&/desconhecido/.test(a.por[0]))));
});
teste('onze: escolhe para o conjunto, não lugar a lugar',async p=>{
  // A é melhor nos dois lugares, mas B só joga a ponta de lança
  await p.evaluate(async()=>{
    const pr=(id,posicoes,capAtual)=>({id,data:'2035-02-12',quando:1,capAtual,posicoes,dados:{},funcoes:[],stats:[]});
    await gravar(['a','b'].map(id=>({id,data:'2035-02-12',campos:{Jogador:id,Idade:'28'}})),[],[],[],[pr('a',{'PL-C':5,'MO-C':5},5),pr('b',{'PL-C':5},3)])});
  await comTactica(p);const o=await onze(p);assert.equal(o.titular[8],'a');assert.equal(o.titular[10],'b');
});
teste('onze: trocar no ecrã fica guardado, não duplica e sobrevive a reabrir e à cópia',async(p,novo)=>{
  await gravar(p,plantel);await comTactica(p,{1:{titular:'2'},2:{titular:'3'}});
  await p.locator('.peca').nth(1).click();
  await p.locator('.cand',{hasText:'Teste 12'}).getByRole('button',{name:'Escolher'}).click();await p.waitForSelector('dialog',{state:'detached'});
  let o=await onze(p);assert.equal(o.titular[1],'12');assert.equal(new Set(o.titular).size,11);
  await p.reload();await p.waitForSelector('.peca.tua');o=await onze(p);assert.equal(o.titular[1],'12');
  const b=await copia(p);await p.click('.pergunta .sec');const q=await novo();await repor(q,b);assert.deepEqual(await onze(q),o);
});
teste('onze: trocar dois titulares troca-os entre si; escolha manual sai das outras camadas',async p=>{
  await gravar(p,plantel);await comTactica(p,{2:{titular:'3'},3:{titular:'4'},4:{suplente:'12'}});
  await p.locator('.peca').nth(2).click();await p.locator('.cand',{hasText:'Nome4-4'}).getByRole('button',{name:'Escolher'}).click();await p.waitForSelector('dialog',{state:'detached'});
  let o=await onze(p);assert.deepEqual(o.titular.slice(2,4),['4','3']);assert.equal(o.suplente[4],'12');assert.ok(!o.titular.includes('12'));
});
teste('onze: não propõe trocar um titular sem print por outro só por ter print',async p=>{
  await gravar(p,plantel);await p.evaluate(()=>gravar([],[],[],[],[{id:'13',data:'2035-02-12',quando:1,capAtual:3,posicoes:{'GR-C':5},dados:{},funcoes:[],stats:[]}]));
  await comTactica(p,{0:{titular:'1'}});const t=await p.locator('section',{hasText:'A app mudaria'}).textContent();
  assert.doesNotMatch(t,/Teste 13/);assert.match(t,/falta de print: .*Nome1/);
});
teste('táctica criada e editada no ecrã; principal é só uma',async p=>{
  await gravar(p,plantel);await p.evaluate(()=>{location.hash='#onze'});
  for(const n of ['Um','Dois']){await p.getByRole('button',{name:'Nova táctica'}).click();await p.getByRole('textbox',{name:'Nome',exact:true}).fill(n);await p.getByLabel('Táctica principal').check();
    await p.getByLabel('Papel 11').fill('Avançado Centro');await p.getByRole('button',{name:'Guardar',exact:true}).last().click();await p.waitForSelector('.peca')}
  const r=await p.evaluate(()=>tacticas.map(t=>[t.nome,t.principal,t.onze[10].papel]));
  assert.deepEqual(r,[['Dois',true,'Avançado Centro'],['Um',false,'Avançado Centro']]);
});
teste('ficheiro com nomes: liga só quando há um único jogador; o resto é avisado',async p=>{
  await gravar(p,[['1','2035-02-12',{Jogador:'R. Silva-SUB-7'}],['2','2035-02-12',{Jogador:'A. Costa'}],['3','2035-02-12',{Jogador:'B. Costa'}]]);
  const pr=nome=>({nome,data:'2035-02-12',quando:1,posicoes:{},dados:{},funcoes:[],stats:[]});
  const t=await repor(p,Buffer.from(JSON.stringify({app:'fmclubhub',versao:1,registos:[],fotos:[],prints:['Silva-SUB-7','Costa','Outro'].map(pr),
    historia:[{id:'t',tipo:'tactica',nome:'T',onze:pos4231.map((pos,i)=>({pos,...i?{}:{nomeTitular:'Silva-SUB-7'}}))}]})));
  assert.match(t,/ficam de fora: Costa, Outro/);assert.match(await p.textContent('#msgCopia'),/não encontrei no plantel: Costa, Outro/);
  assert.deepEqual(await p.evaluate(()=>[[...prints.keys()],tacticas[0].onze[0].titular]),[['1'],'1']);
});
teste('nome diferente no plantel: escolhe-se o jogador, o mais parecido vem primeiro',async p=>{
  await gravar(p,[['1','2035-02-12',{Jogador:'Zeca Lima'}],['2','2035-02-12',{Jogador:'Rui Montes-4'}],['3','2035-02-12',{Jogador:'Ana Reis'}]]);
  const f={app:'fmclubhub',versao:1,registos:[],fotos:[],prints:[{nome:'Rui Mont-SUB-4',data:'2035-02-12',quando:1,posicoes:{},dados:{},funcoes:[],stats:[]}]};
  await repor(p,Buffer.from(JSON.stringify(f)),{'Rui Mont-SUB-4':1});
  assert.deepEqual(await p.evaluate(()=>[...prints.keys()]),['2']);assert.doesNotMatch(await p.textContent('#msgCopia'),/Atenção/);
});

// ---- Alertas e pesquisa
const est=(id,x)=>[id,'2035-02-12',{Clube:'Meu',Idade:'25','Posição':'M (C)',Jogos:'20',Mins:'2.000','Cl Med':'6.90','Salário':'10.000 € p/s',Expira:'30/6/2039',...x}];
const gente=[...['1','2','3','4','5','6'].map(i=>est(i,{Jogador:`Base ${i}-${i}`})),est('7',{Jogador:'Pouco Usado-7',Mins:'300','Salário':'90.000 € p/s'}),est('8',{Jogador:'Fim Perto-8',Expira:'30/6/2035'}),
  est('9',{Jogador:'Fim Médio-9',Expira:'31/12/2035'}),est('10',{Jogador:'Fora Bem',Clube:'Outro','Cl Med':'7.20','Divisão':'Liga X'}),est('11',{Jogador:'Fora Mal',Clube:'Outro'}),est('12',{Jogador:'Magoado-12',Inf:'Les'})];
const dosTipos=p=>p.evaluate(()=>{const r={};for(const a of alertas())if(!adiado(a))(r[a.k]??=[]).push(a.j.id);return r});
teste('alertas: contratos, minutos, salário, destaque, lesão e promessa',async p=>{
  await gravar(p,gente);await comTactica(p,{6:{titular:'12'}});
  await p.evaluate(async()=>{await gravar([],[],[],[],[{id:'1',data:'2035-02-12',quando:1,posicoes:{},dados:{'Tempo de jogo actual':'Titular Regular','Tempo de jogo acordado':'Estrela'},funcoes:[],stats:[]}]);await mostrar()});
  assert.deepEqual(await dosTipos(p),{lesao:['12'],contrato:['8','9'],promessa:['1'],salario:['7'],destaque:['10'],minutos:['7']});
  assert.deepEqual(await p.evaluate(()=>alertas().filter(a=>a.k==='contrato').map(a=>a.urg)),[2,1]);
  assert.match(await p.evaluate(()=>alertas().find(a=>a.k==='destaque').texto),/Liga X.*Titular em M \(C\)/);
});
teste('alertas: limites mudam a lista, adiar esconde 30 dias e tudo vai na cópia',async(p,novo)=>{
  await gravar(p,gente);await p.evaluate(()=>{location.hash='#alertas'});
  await p.getByText('Limites dos alertas').click();await p.getByLabel(/avisar a/).fill('6');await p.getByRole('button',{name:'Guardar limites'}).click();
  await p.waitForFunction(()=>defs.limites);assert.deepEqual((await dosTipos(p)).contrato,['8']);
  await p.locator('.alerta',{hasText:'Fim Perto'}).getByRole('button',{name:'Adiar'}).click();await p.waitForFunction(()=>defs.adiados);
  assert.equal((await dosTipos(p)).contrato,undefined);
  const b=await copia(p);await p.click('.pergunta .sec');const q=await novo();await repor(q,b);assert.equal((await dosTipos(q)).contrato,undefined);
  await gravar(q,[['8','2035-03-20',{Expira:'30/6/2035'}]]);assert.deepEqual((await dosTipos(q)).contrato,['8']);
});
teste('finanças: contratos por ano e gráfico que diz quem é ao tocar',async p=>{
  await gravar(p,gente);await p.evaluate(()=>{location.hash='#financas'});
  assert.match(await p.textContent('#vFin'),/2035: 2 jogadores/);
  await p.locator('.disp .alvo[aria-label*="mais"]').last().click();const t=await p.textContent('#balao');assert.match(t,/por semana, nota .*minutos\n.*minutos/);assert.match(t,/e mais \d/);assert.ok(await p.isVisible('#balao'));
});
teste('sem estatísticas não há alertas de minutos nem de salário',async p=>{
  await gravar(p,['1','2','3'].map(i=>[i,'2035-02-12',{Jogador:'B-'+i,'Salário':'10.000 € p/s',Pas:'10'}]));assert.deepEqual(await dosTipos(p),{});
});
teste('procurar: DEF até 21 com Velocidade 14; guarda, reabre e apaga',async p=>{
  const j=(id,P,Idade,Vel)=>[id,'2035-02-12',{'Posição':P,Idade,...(Vel?{Vel}:{})}];
  await gravar(p,[j('1','D (C)','20','15'),j('2','D (C)','22','16'),j('3','D (E)','21','14'),j('4','M (C)','19','18'),j('5','D (D)','18')]);
  await p.evaluate(()=>{location.hash='#procurar'});await p.locator('#vProcurar').getByLabel('Posição').selectOption('Defesas');await p.getByRole('button',{name:'Juntar critério'}).click();
  const nomes=()=>p.locator('#vProcurar .cand a').allTextContents();
  assert.deepEqual(await nomes(),['Teste 1','Teste 3']);assert.match(await p.textContent('#vProcurar'),/1 de fora por faltar/);
  await p.getByRole('button',{name:'Guardar pesquisa'}).click();await p.locator('.pergunta input').fill('Rápidos');await p.click('.pergunta button:not(.sec)');
  await p.waitForFunction(()=>pesquisas.length);await p.reload();await p.getByRole('button',{name:'Rápidos',exact:true}).click();assert.deepEqual(await nomes(),['Teste 1','Teste 3']);
  await p.getByRole('button',{name:'Apagar Rápidos'}).click();await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>!pesquisas.length);
});
teste('nomes com letras estrangeiras ligam-se aos do ficheiro',async p=>{
  await gravar(p,[['1','2035-02-12',{Jogador:'Işıl Kaya'}],['2','2035-02-12',{Jogador:'Łukasz Bąk'}]]);
  assert.deepEqual(await p.evaluate(()=>[porNome('Isil Kaya'),porNome('Lukasz Bak')]),['1','2']);
});

(async()=>{
  await new Promise(r=>servidor.listen(0,r));const base=`http://localhost:${servidor.address().port}/`;
  const b=await chromium.launch();let maus=0,seguinte=0;
  const correr=async([n,f],i)=>{
    const abertos=[],erros=[],trocar=x=>{trocas['t'+i]=x};
    const novo=async()=>{const c=await b.newContext({viewport:{width:390,height:840},acceptDownloads:true}),p=await c.newPage();abertos.push(c);
      p.setDefaultTimeout(8000);p.on('pageerror',e=>erros.push(e.message));await p.goto(`${base}t${i}/`);await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…');return p};
    try{const p=await novo();await f(p,novo,p.context(),trocar);assert.deepEqual(erros.filter(e=>!/could not be cloned|valid key/.test(e)),[]);console.log('ok   ',n)}
    catch(e){maus++;console.log('FALHA',n,'\n     ',e.message)}
    for(const c of abertos)await c.close();
  };
  await Promise.all(Array.from({length:4},async()=>{while(seguinte<testes.length){const i=seguinte++;await correr(testes[i],i)}}));
  await b.close();servidor.close();console.log(maus?`${maus} falharam`:`${testes.length} testes certos`);process.exitCode=maus?1:0;
})();

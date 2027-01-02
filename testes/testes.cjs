// Testes da app num navegador real, com jogadores inventados. Correr: node testes/testes.cjs [index antigo]
// Com um index.html antigo como argumento, testa também a passagem da cópia dessa versão para a actual.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const raiz=path.join(__dirname,'..'),antigo=process.argv[2];
const trocas={}; // por teste: ficheiros servidos em vez dos verdadeiros
const tipos={webp:'image/webp',html:'text/html',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png'};
const servidor=http.createServer((q,r)=>{
  const[,t,...resto]=q.url.split('?')[0].split('/'),n=resto.join('/')||'index.html';
  try{const b=trocas[t]?.[n]??fs.readFileSync(path.join(raiz,n));r.setHeader('content-type',tipos[n.split('.').pop()]);r.end(b)}
  catch{r.statusCode=404;r.end()}
});
const html=(cab,...linhas)=>Buffer.from('<table>'+[cab,...linhas].map(l=>'<tr>'+l.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('')+'</table>');
const ficheiro=(name,buffer,mimeType='text/html')=>({name,mimeType,buffer});
const testes=[];const teste=(n,f)=>testes.push([n,f]);

const gravar=(p,l)=>p.evaluate(async l=>{await gravar(l.map(([id,data,campos])=>({id,data,campos:{IDU:id,Jogador:'Teste '+id,...campos}})));await mostrar()},l);
// nas Finanças, o que só se vê quando se pede
const gavetas=p=>p.locator('#vFinancas .gaveta-fin').evaluateAll(l=>l.forEach(d=>d.open=true));
const aba=(p,nome)=>p.getByRole('tab',{name:nome}).click();
// o endereço muda logo, mas o ecrã só se pinta a seguir
const museu=async p=>{await aba(p,'Museu');await p.waitForFunction(()=>document.body.dataset.vista==='museu')};
const sub=async(p,nome)=>{const b=p.locator('#submenu').getByRole('button',{name:nome,exact:true});await b.click();await p.locator('#submenu [aria-pressed=true]').filter({hasText:nome}).waitFor()};
// O que não cabe nos ecrãs do perfil abre-se pelo menu +
const noMenu=async(p,nome)=>{if(await p.locator('dialog.folha-perfil').count())await p.locator('dialog.folha-perfil>.x-topo>button').click();if(['Atributos em detalhe','Percurso completo','Mais dados','Características','Funções'].includes(nome)&&await p.locator(`#vPerfil button.abre[title="${nome}"]`).count())return p.locator(`#vPerfil button.abre[title="${nome}"]`).evaluate(b=>b.click());await p.click('#vPerfil [aria-label="Mais opções"]');await p.locator('#vPerfil .menu').getByRole('button',{name:nome,exact:true}).click()};
const noTempo=async p=>{await noMenu(p,'Atributos em detalhe');await p.getByRole('button',{name:'No tempo'}).click()};
// o número vermelho só conta quem pede ação
const abrirDados=async p=>{await p.click('#abrirMenu');await p.click('#navDados')};
const pedem=p=>p.evaluate(()=>new Set(alertas().filter(a=>a.urg>0&&!adiado(a)).map(a=>a.j.id)).size);
const atributos=v=>({Pas:v,'Téc':'10',Des:'10',Mar:'10',Vel:'10',Cab:'10'});
async function importar(p,fs_,datas){
  await p.goto(p.url().split('#')[0]+'#dados');
  await p.evaluate(()=>{$('exportacaoFM').open=true});await p.fill('#data',datas[0]);await p.setInputFiles('#ficheiro',fs_);
  const i=p.locator('#porFicheiro input');for(let k=0;k<await i.count();k++)await i.nth(k).fill(datas[k]);
  await p.click('#importar');await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>document.getElementById('msg').textContent);
  return p.textContent('#msg');
}
async function copia(p){
  await p.evaluate(()=>{location.hash='#copias'});
  const[d]=await Promise.all([p.waitForEvent('download'),p.click('#exportar')]);
  return fs.readFileSync(await d.path());
}
async function repor(p,b,escolhas={}){
  await p.evaluate(()=>{location.hash='#copias'});
  await p.setInputFiles('#copia',ficheiro('copia.json',b,'application/json'));
  let t=await p.textContent('.pergunta p');
  if(/Não encontrei/.test(t)){for(const[n,v]of Object.entries(escolhas))await p.getByLabel(n).selectOption({index:v});await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>/Junta-se/.test(document.querySelector('.pergunta p')?.textContent));t=await p.textContent('.pergunta p')}
  await p.click('.pergunta button:not(.sec)');
  await p.waitForFunction(()=>/reposta/.test(document.getElementById('msgCopia').textContent));return t;
}

teste('tutoriais: o pop-up salta uma vez em cada funcionalidade e o ? repete-o',async p=>{
  await p.setViewportSize({width:390,height:844});await p.evaluate(()=>{localStorage.setItem('teste.tutoriais','1');localStorage.removeItem('fmhub.tutoriais')});
  await gravar(p,[['1','2035-03-12',{Idade:'18',Clube:'Teste'}]]);
  const d=p.locator('dialog.tutorial');
  for(const[h,t]of[['gloria','A Caminhada'],['goat','GOAT'],['estante','Coleção'],['planeamento','Planear as épocas'],['simulador','Simulador']]){
    await p.evaluate(h=>{location.hash='#'+h},h);await d.waitFor();assert.equal(await d.locator('h2').last().textContent(),t);assert.equal(await d.locator('.tut-txt li').count(),3);
    await d.locator('.tut-txt>button').click();await d.waitFor({state:'detached'});
    await p.evaluate(()=>{location.hash='#plantel'});await p.evaluate(h=>{location.hash='#'+h},h);await p.waitForTimeout(700);assert.equal(await d.count(),0);
    await p.getByRole('button',{name:'Como funciona: '+t}).click();await d.waitFor();await d.locator('.tut-txt>button').click();await d.waitFor({state:'detached'});
  }
});
// marca como experimentada a linha atual da visita, tocando no que está a piscar
const feito=async(p,d)=>{
  const b=d.locator('.accoes button:not(.sec)');
  for(let i=0;i<40&&await b.isDisabled();i++){
    await p.evaluate(()=>{const x=document.querySelector('.visita-aqui');if(x&&!x.closest('aside.visita .accoes')){x.click();x.dispatchEvent(new Event('change',{bubbles:true}))}});
    await p.waitForTimeout(150);
    // o que se abriu por cima fecha-se, como faria quem está a ver
    await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(x=>x.close()));
  }
  assert.ok(await b.isEnabled(),'a visita deixa avançar depois de experimentar: '+await d.innerText());
};
teste('visita à app: sem experimentar não avança, e quem demora recebe ajuda',async p=>{
  await p.setViewportSize({width:390,height:844});await gravar(p,[['1','2035-03-12',{'Posição':'PL (C)'}]]);await p.evaluate(()=>abrirNoHoje());
  await p.getByRole('button',{name:'Ver a app',exact:true}).click();
  const d=p.locator('aside.visita'),b=d.locator('.accoes button:not(.sec)'),ajuda=d.locator('.ajuda-v');
  // até ao Plantel, onde há sempre em que tocar
  while(await d.locator('h2').textContent()!=='Plantel'){await feito(p,d);await b.click()}
  await p.waitForTimeout(1800);assert.ok(await b.isDisabled());assert.ok(await ajuda.isHidden());
  await ajuda.waitFor({timeout:14000});await d.getByRole('button',{name:'Mostra-me'}).click();
  assert.equal(await p.locator('.visita-ajuda').count(),1);
});

teste('visita à app: não tapa o ecrã, marca o que se experimenta e só avança a pedido',async p=>{
  await p.setViewportSize({width:390,height:844});await gravar(p,[['1','2035-03-12',{'Posição':'PL (C)'}]]);await p.evaluate(()=>abrirNoHoje());
  const d=p.locator('aside.visita'),seguinte=d.locator('.accoes button:not(.sec)'),feitos=d.locator('.fazer li.visto');
  await p.evaluate(()=>visitar());
  const passos=['Clube','Por tratar','Plantel','Planeamento','Época','Coleção','Finanças','Simulador','Legado','A Caminhada','GOAT','Temas','Atualizar'];
  for(const[i,t]of passos.entries()){
    await p.waitForFunction(t=>document.querySelector('aside.visita h2')?.textContent===t,t);
    // o cartão fica por cima da barra de menus e nenhuma janela abre sozinha
    assert.equal(await p.locator('dialog[open]').count(),0);
    assert.ok((await d.boundingBox()).y+(await d.boundingBox()).height<=(await p.locator('nav').boundingBox()).y);
    if(t==='Plantel'){
      await p.locator('#vPlantel a.cartao').click();await p.waitForFunction(()=>document.body.dataset.vista==='perfil');
      await feitos.first().waitFor({state:'attached'});await d.locator('.menor').click().catch(()=>{});assert.ok(await d.locator('.voltar').isHidden());
      await p.evaluate(()=>{location.hash='#financas'});await d.locator('.voltar').click();await p.waitForFunction(()=>location.hash==='#plantel');
    }
    if(t==='Temas'){const l=d.getByRole('switch',{name:'Ligar o sazonal'});assert.equal(await l.getAttribute('aria-checked'),'false');await l.click();assert.equal(await p.evaluate(()=>escondidos.has('temas')),false);await l.click()}
    if(t==='Atualizar')assert.match(await d.innerText(),/Megapack/);
    // "Seguinte" percorre as linhas por experimentar, cada uma no seu ecrã, antes de passar ao passo a seguir
    const linhas=await d.locator('.fazer li').count();
    for(let volta=0;volta<=linhas&&await d.count()&&await d.locator('h2').textContent()===t;volta++){
      const l=await d.locator('.fazer li').evaluateAll(x=>x.findIndex(y=>y.classList.contains('atual')));
      if(t==='Coleção'&&l){const v=['cartas','stamps','molduras','edicoes'][l-1];await p.waitForFunction(v=>location.hash==='#'+v,v)}
      if(t==='Temas'&&l===1){await p.waitForFunction(()=>document.querySelector('#lateral:popover-open aside.visita'));}
      if(t==='Temas'&&l===2){const b=d.locator('.epocas-v button').first();await b.click();assert.equal(await p.evaluate(()=>document.documentElement.dataset.epoca),'natal');assert.equal(await p.evaluate(()=>escondidos.has('temas')),true)}
      // sem experimentar não se avança (a não ser que não haja ali nada em que tocar)
      await feito(p,d);await seguinte.click();
    }
    if(t==='Temas')assert.equal(await p.evaluate(()=>document.documentElement.dataset.epoca),undefined);
  }
  await d.waitFor({state:'detached'});await p.waitForFunction(()=>location.hash==='#hoje');assert.equal(await p.locator('.chegada').count(),0);
  await p.evaluate(()=>{location.hash='#definicoes'});await p.getByRole('button',{name:'Ver a visita completa à app'}).click();
  await p.keyboard.press('Escape');await d.waitFor({state:'detached'});
  // em inglês, a visita sai toda traduzida
  await p.evaluate(()=>{location.hash='#inicio'});await p.click('#idioma');await p.waitForFunction(()=>document.documentElement.lang==='en-GB');
  await p.waitForFunction(()=>jogadores.size>0);await p.evaluate(()=>visitar());
  while(await d.count()){
    await p.waitForTimeout(150);assert.doesNotMatch(await d.innerText(),/ã|ç|õ|Seguinte|Anterior|Concluir/);await feito(p,d,0,true);await seguinte.click();
  }
});

teste('idioma: o globo passa a app para inglês britânico sem mexer nos dados, e volta',async p=>{
  await gravar(p,[['1','2035-03-12',{'Posição':'PL (C)','Salário':'1 000 € p/s'}]]);
  await p.evaluate(()=>{location.hash='#inicio'});await p.click('#idioma');
  await p.waitForFunction(()=>document.documentElement.lang==='en-GB');
  await p.waitForFunction(()=>document.querySelector('#lateral').textContent.includes('Settings'));
  await p.evaluate(()=>{location.hash='#plantel'});await p.waitForFunction(()=>document.body.textContent.includes('Teste 1'));
  assert.deepEqual(await p.evaluate(()=>['Plantel','1 contrato a acabar','Faltam 3 imagens','1,5 M €','12 jogos'].map(traduzir)),['Squad','1 contract ending','3 images missing','€1.5M','12 appearances']);
  // termos do FM em inglês: papéis, à-vontade, lugares, características, prémios e listas
  assert.deepEqual(await p.evaluate(()=>['Valor estimado','Ponta de Lança (At): Ana','DBI-De 3,5★','muito à vontade','À vontade','DA-E','MOC','Jogador do Plantel','Extrovertida, Volátil','Tenta Chutar de Primeira; Gere o Ritmo de Jogo','Gere o Ritmo de Jogo','Cláusula de rescisão','3.º na Liga 3','10× Prémio de liga','Jul. 2030','Académico de Viseu','Vitória de Guimarães','Nacional'].map(traduzir)),
    ['Transfer value','Advanced Forward (At): Ana','BPD-De 3.5★','accomplished','Familiarity','WB (L)','AMC','Squad Player','Outspoken, Volatile','Tries First Time Shots; Dictates Tempo','Dictates Tempo','Minimum fee release clause','3rd in Liga 3','10× League award','Jul 2030','Académico de Viseu','Vitória de Guimarães','Nacional']);
  await p.evaluate(()=>{location.hash='#inicio'});await p.click('#idioma');
  await p.waitForFunction(()=>document.documentElement.lang!=='en-GB'&&document.querySelector('#lateral').textContent.includes('Definições'));
});

teste('computador: a seta deixa um menu aberto ao mudar de menu; no telemóvel não há setas',async p=>{
  await gravar(p,[['1','2035-03-12',{}]]);
  const seta=p.locator('.seta-menu[data-menu=financas]'),outro=p.locator('.sub-aberto');
  await p.setViewportSize({width:1280,height:800});await p.evaluate(()=>{location.hash='#plantel'});
  await seta.click();assert.equal(await seta.getAttribute('aria-expanded'),'true');assert.equal(await outro.count(),1);
  await outro.getByRole('button',{name:'Plantel e contratos'}).click();await p.waitForFunction(()=>location.hash==='#salarios');
  await p.evaluate(()=>{location.hash='#hoje'});await outro.getByRole('button',{name:'Plantel e contratos'}).waitFor();
  await p.setViewportSize({width:390,height:844});await p.waitForFunction(()=>!document.querySelector('.sub-aberto'));
  assert.equal(await seta.isVisible(),false);
  // na capa do clube não há submenu no telemóvel; nos outros ecrãs há
  await p.locator('#submenu').waitFor({state:'hidden'});await p.evaluate(()=>{location.hash='#alertas'});await p.locator('#submenu').waitFor({state:'visible'});
});

teste('computador: o menu fica encostado à esquerda em qualquer largura, com o conteúdo ao meio do resto',async p=>{
  await gravar(p,[['1','2035-03-12',{}]]);await p.evaluate(()=>{location.hash='#plantel'});
  for(const w of [1024,1366,1536,1920,2560]){
    await p.setViewportSize({width:w,height:800});
    const m=await p.evaluate(()=>{const n=document.querySelector('nav').getBoundingClientRect(),c=document.getElementById('vPlantel').getBoundingClientRect();return{menu:n.left,antes:c.left-n.right,depois:document.documentElement.clientWidth-c.right,sobra:document.documentElement.scrollWidth-document.documentElement.clientWidth}});
    assert.equal(m.menu,0,'menu a '+w);assert.ok(Math.abs(m.antes-m.depois)<=1,w+': '+m.antes+' e '+m.depois);assert.equal(m.sobra,0,'não anda para o lado a '+w);
  }
});

teste('o círculo com a foto abre a ficha do jogador; no modo dinâmico as molduras e o logótipo não mudam',async p=>{
  await gravar(p,[['1','2035-03-12',{}]]);await p.evaluate(()=>{location.hash='#plantel'});
  await p.evaluate(()=>{const j=jogadores.get('1');document.getElementById('vPlantel').prepend(el('div',{id:'so'},retrato(j)))});
  await p.click('#so .retrato');await p.waitForFunction(()=>location.hash.startsWith('#j/1'));
  const cores=()=>p.evaluate(()=>{const x=el('div',{className:'cartao'},el('span',{className:'retrato aro-ouro'}));document.body.append(x);const s=getComputedStyle(document.querySelector('.simbolo')),r=[getComputedStyle(x.firstChild).borderTopColor,s.stroke,s.borderTopColor,s.backgroundImage];x.remove();return r});
  const antes=await cores();
  await p.evaluate(()=>{const r=document.documentElement,v=temaDe(papeisDe([{l:.5,c:.2,h:25}])).vars;r.dataset.clube='1';for(const[k,x]of Object.entries(v))r.style.setProperty(k,x)});
  assert.deepEqual(await cores(),antes);
});

teste('segredo: o símbolo abre a janela da versão, sete toques abrem o jogo e sair limpa tudo',async p=>{
  await p.click('.simbolo');await p.waitForSelector('dialog.sobre[open]');
  assert.match(await p.textContent('.sobre-versao'),/^Versão [\d.]+$/);
  for(let i=0;i<6;i++)await p.click('.sobre-versao');assert.equal(await p.locator('dialog.jogo').count(),0);
  assert.match(await p.textContent('.sobre small'),/Falta 1 toque/);
  await p.click('.sobre-versao');await p.waitForSelector('dialog.jogo[open] canvas');await p.waitForSelector('dialog.sobre',{state:'detached'});
  await p.click('[aria-label="Sair do jogo"]');await p.waitForSelector('dialog.jogo',{state:'detached'});
});

teste('o index.html é o que sai de fonte/',async()=>{
  assert.ok(require('./montar.cjs')()===fs.readFileSync(path.join(raiz,'index.html'),'utf8'),'correr node testes/montar.cjs (e nunca mexer no index.html à mão)');
});
teste('a barra de menus chega ao fundo do ecrã, com a margem do sistema, em vários tamanhos',async p=>{
  await gravar(p,[['1','2035-03-12',{}]]);await p.evaluate(()=>{location.hash='#plantel'});
  assert.match(await p.getAttribute('meta[name=viewport]','content'),/viewport-fit=cover/);
  const cdp=await p.context().newCDPSession(p);
  for(const[w,h,i]of [[320,568,{bottom:34}],[360,800,{bottom:24}],[390,844,{bottom:34}],[412,915,{bottom:48}],[768,1024,{bottom:20}],[844,390,{left:44,right:44,bottom:21}],[1280,800,{bottom:20}],[1920,1080,{}]]){
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:i});await p.setViewportSize({width:w,height:h});
    const m=await p.evaluate(()=>{const n=document.querySelector('nav'),r=n.getBoundingClientRect(),a=[...n.querySelectorAll(':scope>a')].map(x=>x.getBoundingClientRect()).filter(x=>x.width);return{fundo:r.bottom,baixo:parseFloat(getComputedStyle(n).paddingBottom),esq:Math.min(...a.map(x=>x.left)),dir:Math.max(...a.map(x=>x.right)),ult:Math.max(...a.map(x=>x.bottom)),larg:document.documentElement.scrollWidth}});
    const onde=`${w}x${h} ${JSON.stringify(m)}`;
    assert.equal(Math.round(m.fundo),h,onde);assert.ok(m.baixo>=(i.bottom||0),onde);assert.ok(m.larg<=w,onde);
    if(w<1000){assert.ok(m.esq>=(i.left||0)&&m.dir<=w-(i.right||0),onde);assert.ok(m.ult<=h-(i.bottom||0),onde)}
  }
});
teste('a versão é a mesma no index.html e no sw.js',async()=>{
  const v=/versão ([\d.]+)</.exec(fs.readFileSync(path.join(raiz,'index.html'),'utf8'))[1];
  const sw=fs.readFileSync(path.join(raiz,'sw.js'),'utf8');
  assert.equal(/VERSAO='([\d.]+)'/.exec(sw)[1],v);
  assert.equal(/NOVIDADES=\{versao:'([\d.]+)'/.exec(sw)[1],v,'reescrever NOVIDADES no sw.js');
});
teste('importar duas vezes não duplica; scripts não correm; campos vazios não apagam',async p=>{
  const cab=['IDU','Jogador','Pas','Imp','Imp'],f=html(cab,['1','Ana<script>window.mau=1</script>','10','5','6'],['2','Rui','11','7','8']);
  await importar(p,ficheiro('a.html',f),['2035-02-12']);await importar(p,ficheiro('a.html',f),['2035-02-12']);
  await importar(p,ficheiro('b.html',html(cab,['1','Ana','','5','6'])),['2035-03-12']);
  const r=await p.evaluate(()=>[jogadores.size,jogadores.get('1').campos,window.mau]);
  assert.equal(r[0],2);assert.equal(r[1].Pas,'10');assert.equal(r[1]['Imp#2'],'6');assert.equal(r[2],undefined);
});
teste('exportação do FM em inglês: dá os mesmos dados que a portuguesa',async p=>{
  const nb='€82,000 p/w',pares=[['UID','IDU','1','1'],['Inf','Inf','Inj','Les'],['Name','Jogador','Ana Teste - Pick Player','Ana Teste'],['Position','Posição','D/WB (RL), AM (C), ST (C)','D/DA (DE), MO (C), PL (C)'],
    ['Nat','Nac','POR','POR'],['DoB','Data Nasc.','14/2/2010 (24 years old)','14/2/2010 (24 anos)'],['Club','Clube','Meu','Meu'],['Transfer Value','Valor Estimado','€900K - €3.1M','900m € - 3,1M €'],['Wage','Salário',nb,'82.000 € p/s'],['Expires','Expira','30/6/2037','30/6/2037'],
    ['Left Foot','Pé Esquerdo','Fairly Strong','Bastante Forte'],['Personality','Personalidade','Model Professional','Profissional Modelo'],['Apps','Jogos','20 (3)','20 (3)'],['Mins','Mins','1,954','1.954'],['Av Rat','Cl Med','6.99','6.99'],['Pas %','% Passe','91%','91%'],['Tck W','Des G','12','12'],
    ['Cor','Cnt','4','4'],['Cnt','Cnc','15','15'],['Com','Com','3','3'],['Nat','AF','17','17'],['Fla','Imp','9','9'],['Jum','Imp#2','11','11'],['Pos','Pos','8','8'],['1v1','1x1','2','2']];
  const ler=(k,l=pares)=>p.evaluate(t=>{const r=lerExportacao(t);return[...r.jogadores.values()]},String(html(l.map(x=>x[k]),l.map(x=>x[k+2]))));
  const[en]=await ler(0),[pt]=await ler(1);assert.deepEqual(en,{...pt,Jogador:'Ana Teste'});
  assert.equal(await p.evaluate(([a,b])=>valorNum(a)+'|'+valorNum(b),[en['Valor Estimado'],en['Salário']]),'2000000|82000');
  const datas=await p.evaluate(t=>[...lerExportacao(t).jogadores.values()].map(c=>c.Expira),String(html(['UID','Name','Expires'],['1','Ana','6/30/2037'],['2','Rui','1/5/2036'])));assert.deepEqual(datas,['30/6/2037','5/1/2036']);
  assert.deepEqual(await p.evaluate(t=>{const c=lerExportacao(t).jogadores.get('1');return[c.Inf,equipaDe({id:'1',campos:c}).g]},String(html(['UID','Name','Inf'],['1','Ana','Loa']))),['Emp','Loans']);
  // "Nat" vazia nas duas colunas: a segunda é a aptidão física; sem UID nem IDU, a mensagem de sempre
  assert.deepEqual(await p.evaluate(t=>[...lerExportacao(t).colunas],String(html(['Unique ID','Player','Nat','Nat'],['1','Ana','-','-']))),['IDU','Jogador','Nac','AF']);
  await importar(p,ficheiro('a.html',html(pares.map(x=>x[0]),pares.map(x=>x[2]))),['2035-02-12']);
  const c=await p.evaluate(()=>jogadores.get('1').campos);assert.equal(c['Posição'],'D/DA (DE), MO (C), PL (C)');assert.equal(c['Cnt'],'4');
});
teste('ficheiros da mesma data juntam-se e "-" não apaga',async p=>{
  await importar(p,[ficheiro('a.html',html(['IDU','Jogador','Pas'],['1','Ana','10'])),ficheiro('b.html',html(['IDU','Jogador','Pas','Mins'],['1','Ana','-','900']))],['2035-02-12','2035-02-12']);
  const c=await p.evaluate(()=>jogadores.get('1').campos);assert.equal(c.Pas,'10');assert.equal(c.Mins,'900');
});
teste('um tipo de dados que a app não conhece fica de fora, com aviso, e o resto entra',async p=>{
  const c={app:'fmclubhub',versao:1,registos:[{id:'1',data:'2035-02-12',campos:{IDU:'1',Jogador:'Ana'}}],fotos:[],historia:[{id:'e1',tipo:'epoca',epoca:'2034/35',nome:'Liga'},{id:'x1',tipo:'tipoDoFuturo'}]};
  const t=await repor(p,Buffer.from(JSON.stringify(c)));
  assert.match(t,/não conhece, ficam de fora: 1/);
  assert.match(await p.textContent('#msgCopia'),/não conhece, ficam de fora: 1/);
  assert.deepEqual(await p.evaluate(async()=>[jogadores.size,(await todos('historia')).map(x=>x.id).filter(x=>x!=='definicoes')]),[1,['e1']]);
});
teste('registos e prints só se voltam a ler depois de se escrever neles, aqui ou noutro separador',async p=>{
  await gravar(p,[['1','2035-02-12',{Pas:'10'}]]);
  const r=await p.evaluate(async()=>{
    const a=await guardados('registos');
    await gravar([],[],[{id:'1',texto:'nota',quando:1}]);
    const semMexer=a===await guardados('registos');
    await gravar([{id:'1',data:'2035-03-12',campos:{}}]);
    const b=await guardados('registos');
    await new Promise(ok=>{const t=db.transaction('notas','readwrite');t.oncomplete=ok;t.objectStore('notas').delete('1')});
    return[semMexer,a!==b,b===await guardados('registos')];
  });
  assert.deepEqual(r,[true,true,true]);
  const q=await p.context().newPage();await q.goto(p.url());await q.waitForFunction(()=>typeof jogadores!=='undefined'&&jogadores.size===1);
  await gravar(q,[['2','2035-02-12',{Pas:'11'}]]);await q.close();
  await p.waitForFunction(async()=>(await guardados('registos')).length===3);
  await p.evaluate(()=>mostrar());assert.equal(await p.evaluate(()=>jogadores.size),2);
});
teste('totais com cobertura: o que falta não é zero e o herdado fica assinalado',async p=>{
  const c={'Valor Estimado':'2M €','Salário':'1.000 € p/s',Expira:'30/6/2036',Idade:'24'};
  await gravar(p,[['1','2035-01-12',c],['2','2035-01-12',c]]);
  await gravar(p,[['1','2035-02-12',c],['2','2035-02-12',{Idade:'24'}],['3','2035-02-12',{Idade:'20',Expira:'30/6/2037'}]]);
  const r=await p.evaluate(()=>{const l=plantelAtual();return['valor','salario','contrato'].map(k=>{const x=coberturaDados(l,k);return[x.n,x.de,x.antigos,x.faltam.map(j=>j.id)]})});
  assert.deepEqual(r,[[2,3,1,['3']],[2,3,1,['3']],[3,3,1,[]]]);
  await p.evaluate(()=>{location.hash='#dados'});
  assert.match(await p.textContent('#estadoDados'),/2 de 3 · 1 de importação anterior/);
  await gravar(p,[['3','2035-02-12',{Idade:'20','Falta no contrato':'Contrato sem data de fim'}]]);
  assert.match(await p.textContent('#estadoDados'),/Contrato sem data de fim: Teste 3/);
  await p.evaluate(()=>{location.hash='#hoje'});
  await p.waitForFunction(()=>/valor do plantel · 2 de 3 avaliados/.test(document.getElementById('vHoje').textContent));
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
  assert.equal(r[0],2);assert.match(r[1],/Teste 1/);assert.match(r[1],/12 mar\. 2035/);
  await p.evaluate(()=>{location.hash='#j/1'});await noTempo(p);await p.waitForSelector('#vPerfil h2:text("Mapa de calor")');
  assert.match(await p.textContent('#vPerfil'),/10 → 12/);
});
teste('promoção não muda a equipa das épocas passadas; correcção na mesma data substitui',async p=>{
  await gravar(p,[['1','2035-02-12',{Jogos:'5',Mins:'300',Idade:'18'}]]);
  const escolher=async g=>{await p.evaluate(()=>{location.hash='#j/1'});await noMenu(p,'Mais dados');if(!await p.locator('.origem-dados[open]').count())await p.getByText('Dados e origem').click();const s=p.locator('#vPerfil select').filter({hasText:'Automático'});
    await s.selectOption(g);await p.waitForFunction(g=>notas.get('1')?.grupo===g,g)};
  await escolher('U-23');await escolher('U-19');
  await gravar(p,[['1','2035-08-12',{Jogos:'1',Mins:'90',Idade:'19'}]]);await escolher('Equipa A');
  const r=await p.evaluate(()=>[equipaDe(linhasEpoca('2034/35')[0]).g,equipaDe(linhasEpoca('2035/36')[0]).g,equipaDe(jogadores.get('1')).g]);
  assert.deepEqual(r,['U-19','Equipa A','Equipa A']);
});
teste('equipa lida do save: vale mais do que o nome e a idade, e menos do que a escolha manual e o clube',async p=>{
  const x=(id,g,c)=>est(id,{Jogador:'J'+id,...g&&{'Equipa do Clube':g},...c});
  await gravar(p,[x('1','Equipa A',{Jogador:'Um 23',Idade:'17'}),x('2','U-23',{Idade:'30'}),x('3','U-19'),x('4','U-23'),x('5','U-23',{Clube:'Outro'}),x('6','',{Idade:'18'}),x('7','Reservas',{Idade:'18'}),x('8','Equipa A')]);
  await p.evaluate(async()=>{await gravar([],[],[{id:'4',texto:'',grupo:'U-19',quando:1}]);await mostrar()});
  assert.deepEqual(await p.evaluate(()=>[...'1234567'].map(i=>{const e=equipaDe(jogadores.get(i));return e.g+(e.duvida?'?':'')})),['Equipa A','U-23','U-19','U-19','Loans','U-19?','U-19?']);
  await p.evaluate(()=>{location.hash='#j/2'});await noMenu(p,'Mais dados');await p.getByText('Dados e origem').click();
  assert.match(await p.textContent('#vPerfil .origem-dados'),/U-23, lida do save/);
  const s=p.locator('#vPerfil select').filter({hasText:'Automático'});assert.match(await s.textContent(),/Automático \(U-23\)/);
  await s.selectOption('Equipa A');await p.waitForFunction(()=>notas.get('2')?.grupo==='Equipa A');
  assert.equal(await p.evaluate(()=>equipaDe(jogadores.get('2')).g),'Equipa A');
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
  assert.ok(await p.isHidden('#pontoDados'));
  await gravar(p,[['1','2035-02-12',atributos('10')]]);
  // o aviso está em Dados; fora de lá fica só o ponto no símbolo
  assert.ok(await p.isHidden('#lembrete'));assert.ok(await p.isVisible('#pontoDados'));assert.equal(await p.textContent('#pontoDados'),'');
  await abrirDados(p);await p.waitForSelector('#lembrete');
  await copia(p);await p.click('.pergunta .sec');assert.ok(await p.isVisible('#pontoDados'));
  const b=await copia(p);await p.click('.pergunta button:not(.sec)');await p.waitForSelector('#pontoDados',{state:'hidden'});
  const q=await novo(),t=await repor(q,b);assert.match(t,/1 jogador: novo/);assert.ok(await q.isHidden('#lembrete'));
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
  trocar({'sw.js':fs.readFileSync(path.join(raiz,'sw.js'),'utf8').replace(/VERSAO='[\d.]+'/,"VERSAO='99.0'").replace(/adicionado:\[[^\]]*\]/,"adicionado:['a']").replace(/alterado:\[[^\]]*\]/,"alterado:['b']").replace(/removido:\[[^\]]*\]/,"removido:[]").replace('obrigatoria:false','obrigatoria:true').replace(/versao:'[\d.]+'/,"versao:'99.0'"),
    'index.html':fs.readFileSync(path.join(raiz,'index.html'),'utf8').replace(/versão [\d.]+</,'versão 99.0<')});
  await p.reload();await p.waitForSelector('#versaoNova:not([hidden])',{state:'attached'});
  // a janela aparece sozinha, com a versão e o que muda, e não se consegue fechar sem atualizar
  await p.waitForSelector('dialog.pergunta');const t=await p.textContent('dialog.pergunta');
  assert.match(t,/versão 99\.0/);assert.match(t,/Adicionado/);assert.match(t,/Alterado/);assert.doesNotMatch(t,/Removido/);
  assert.equal(await p.textContent('#pontoDados'),'!');assert.equal(await p.getByRole('button',{name:'Cancelar'}).count(),0);
  await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForSelector('dialog.pergunta[open]');
  await Promise.all([p.waitForEvent('load'),p.getByRole('button',{name:'Atualizar agora'}).click()]);await p.evaluate(()=>{location.hash='#dados'});await p.waitForSelector('#vDados:not([hidden])');
  assert.match(await p.textContent('#vDados'),/versão 99.0/);
  assert.deepEqual(await p.evaluate(()=>caches.keys()),['fmhub-99.0']);
});
teste('Definições: procurar atualização diz que está em dia, e com versão nova abre a janela',async(p,_,ctx,trocar)=>{
  await p.waitForFunction(()=>navigator.serviceWorker.controller);
  await p.click('#abrirMenu');await p.click('#navDefinicoes');await p.click('#procurarVersao');await p.waitForFunction(()=>/mais recente/.test(document.getElementById('msgVersao').textContent));
  trocar({'sw.js':fs.readFileSync(path.join(raiz,'sw.js'),'utf8').replace(/VERSAO='[\d.]+'/,"VERSAO='99.0'").replace('obrigatoria:false','obrigatoria:true').replace(/versao:'[\d.]+'/,"versao:'99.0'")});
  await p.click('#procurarVersao');await p.waitForSelector('dialog.pergunta');assert.match(await p.textContent('dialog.pergunta'),/versão 99\.0/);
});
teste('versão opcional: não abre a janela sozinha e pode cancelar-se',async(p,_,ctx,trocar)=>{
  await p.waitForFunction(()=>navigator.serviceWorker.controller);
  trocar({'sw.js':fs.readFileSync(path.join(raiz,'sw.js'),'utf8').replace(/VERSAO='[\d.]+'/,"VERSAO='99.0'").replace('obrigatoria:true','obrigatoria:false')});
  await p.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r.update()));await p.waitForSelector('#versaoNova:not([hidden])',{state:'attached'});
  await p.waitForTimeout(500);assert.equal(await p.locator('dialog.pergunta').count(),0);
  await abrirDados(p);await p.click('#versaoNova button');await p.getByRole('button',{name:'Cancelar'}).click();await p.waitForSelector('#versaoNova button:enabled');
});
teste('duas janelas abertas: o botão Actualizar funciona nas duas',async(p,_,ctx,trocar)=>{
  await p.waitForFunction(()=>navigator.serviceWorker.controller);const q=await ctx.newPage();await q.goto(p.url());await q.waitForFunction(()=>navigator.serviceWorker.controller);
  trocar({'sw.js':fs.readFileSync(path.join(raiz,'sw.js'),'utf8').replace(/VERSAO='[\d.]+'/,"VERSAO='99.0'").replace('obrigatoria:false','obrigatoria:true'),'index.html':fs.readFileSync(path.join(raiz,'index.html'),'utf8').replace(/versão [\d.]+</,'versão 99.0<')});
  await p.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r.update()));
  for(const x of [p,q]){await x.bringToFront();await x.waitForSelector('#versaoNova:not([hidden])',{state:'attached'});await x.waitForSelector('dialog.pergunta');await Promise.all([x.waitForEvent('load'),x.getByRole('button',{name:'Atualizar agora'}).click()]);await x.evaluate(()=>{location.hash='#dados'});assert.match(await x.textContent('#vDados'),/versão 99.0/);assert.ok(await x.isHidden('#versaoNova'))}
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
  await p.locator('.peca').nth(1).click();await p.getByRole('button',{name:'Ver carta'}).click();await p.waitForSelector('dialog.carta-grande');await p.getByRole('button',{name:'Fechar'}).click();
  await p.locator('.peca').nth(1).click();await p.getByRole('button',{name:'Trocar'}).click();
  await p.locator('.cand',{hasText:'Teste 12'}).click();await p.waitForSelector('dialog',{state:'detached'});
  let o=await onze(p);assert.equal(o.titular[1],'12');assert.equal(new Set(o.titular).size,11);
  await p.reload();await p.waitForSelector('.peca.tua');o=await onze(p);assert.equal(o.titular[1],'12');
  const b=await copia(p);await p.click('.pergunta .sec');const q=await novo();await repor(q,b);assert.deepEqual(await onze(q),o);
});
teste('onze: trocar dois titulares troca-os entre si; escolha manual sai das outras camadas',async p=>{
  await gravar(p,plantel);await comTactica(p,{2:{titular:'3'},3:{titular:'4'},4:{suplente:'12'}});
  await p.locator('.peca').nth(2).click();await p.getByRole('button',{name:'Trocar'}).click();await p.locator('.cand',{hasText:'Nome4'}).click();await p.waitForSelector('dialog',{state:'detached'});
  let o=await onze(p);assert.deepEqual(o.titular.slice(2,4),['4','3']);assert.equal(o.suplente[4],'12');assert.ok(!o.titular.includes('12'));
});
teste('onze: não propõe trocar um titular sem print por outro só por ter print',async p=>{
  await gravar(p,plantel);await p.evaluate(()=>gravar([],[],[],[],[{id:'13',data:'2035-02-12',quando:1,capAtual:3,posicoes:{'GR-C':5},dados:{},funcoes:[],stats:[]}]));
  await comTactica(p,{0:{titular:'1'}});const t=await p.locator('section',{hasText:'A app mudaria'}).textContent();
  assert.doesNotMatch(t,/Teste 13/);assert.match(t,/faltam as estrelas de: .*Nome1/);
});
teste('táctica criada e editada no ecrã; principal é só uma',async p=>{
  await gravar(p,plantel);await p.evaluate(()=>{location.hash='#onze'});
  for(const n of ['Um','Dois']){await p.getByRole('button',{name:'Nova tática'}).click();await p.getByRole('textbox',{name:'Nome',exact:true}).fill(n);await p.getByLabel('Tática principal').check();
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
teste('ficheiro completo numa app vazia: os prints por nome ligam-se aos jogadores do próprio ficheiro',async p=>{
  await repor(p,Buffer.from(JSON.stringify({app:'fmclubhub',versao:1,registos:[{id:'1',data:'2035-02-12',campos:{Jogador:'R. Silva-SUB-7'}}],fotos:[],historia:[],prints:[{nome:'R.Silva-SUB-7',data:'2035-02-12',quando:1,posicoes:{},dados:{},funcoes:[],stats:[]}]})));
  assert.deepEqual(await p.evaluate(()=>[...prints.keys()]),['1']);assert.doesNotMatch(await p.textContent('#msgCopia'),/Atenção/);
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
  // o mesmo contrato fora da equipa A só fica a acompanhar e não conta na barra
  await p.evaluate(async()=>{await gravar([],[],[{id:'8',grupos:[{de:'',em:'',g:'U-23'}]}]);await mostrar()});
  assert.equal(await p.evaluate(()=>alertas().find(a=>a.k==='contrato'&&a.j.id==='8').urg),0);
  assert.equal(await p.evaluate(()=>aExpirar()),1);
  assert.match(await p.evaluate(()=>alertas().find(a=>a.k==='destaque').texto),/Liga X.*Titular em M \(C\)/);
});
teste('alertas: limites mudam a lista, o que se marca como lido não volta até mudar e tudo vai na cópia',async(p,novo)=>{
  await gravar(p,gente);await p.evaluate(()=>{location.hash='#definicoes'});
  await p.locator('#defLimites summary').click();await p.getByLabel(/avisar a/).fill('6');await p.getByRole('button',{name:'Guardar limites'}).click();
  await p.waitForFunction(()=>defs.limites);assert.deepEqual((await dosTipos(p)).contrato,['8']);await p.evaluate(()=>{location.hash='#alertas'});
  await p.locator('.alerta',{hasText:'Fim Perto'}).getByRole('button',{name:/Marcar como lidos/}).click();await p.waitForFunction(()=>defs.lidos);
  assert.equal((await dosTipos(p)).contrato,undefined);
  const b=await copia(p);await p.click('.pergunta .sec');const q=await novo();await repor(q,b);assert.equal((await dosTipos(q)).contrato,undefined);
  // o mesmo contrato continua lido mais tarde; com outra data de fim, volta
  await gravar(q,[['8','2035-03-20',{Expira:'30/6/2035'}]]);assert.equal((await dosTipos(q)).contrato,undefined);
  await gravar(q,[['8','2035-03-21',{Expira:'31/7/2035'}]]);assert.deepEqual((await dosTipos(q)).contrato,['8']);
});
teste('finanças: contratos por ano e gráfico que diz quem é ao tocar',async p=>{
  await gravar(p,gente);await p.evaluate(()=>{location.hash='#contratos'});
  assert.match(await p.locator('.assinados-fin').innerText(),/Salários já assinados[^]*2034\/35[^]*jogador/);await p.evaluate(()=>{location.hash='#salarios'});await gavetas(p);
  // o balão fecha ao rolar: chega-se ao gráfico antes de tocar
  await p.locator('.disp .alvo[aria-label*="mais"]').last().evaluate(async e=>{e.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,200))});
  await p.locator('.disp .alvo[aria-label*="mais"]').last().click();const t=await p.textContent('#balao');assert.match(t,/por semana, nota .*minutos, MED.*\n.*minutos/);assert.match(t,/e mais \d/);assert.ok(await p.isVisible('#balao'));
});
teste('finanças: rótulos escritos, orçamento sem percentagem falsa, linha só com duas datas; ponto decimal nos milhões',async p=>{
  assert.deepEqual(await p.evaluate(()=>['8.5M €','8,5M €','6.5m € p/s','10.000 € p/s','1.4M € - 1.6M €','1.250.000 €','1.500m €'].map(valorNum)),[8.5e6,8.5e6,6500,10000,1.5e6,1250000,1.5e6]);
  const conta=async x=>{await p.evaluate(async x=>{await gravar([],[],[],x);await mostrar()},x);await p.evaluate(async()=>{location.hash='#financas';await new Promise(r=>setTimeout(r,60))})},c=(id,data,x)=>({id,tipo:'financas',data,quando:1,...x}),v=()=>p.locator('#vFinancas').innerText();
  await gravar(p,[['1','2035-02-12',{'Salário':'10.000 € p/s'}]]);
  await conta([c('f1','2035-02-07',{saldo:-186790000,lucroMes:-3370000,orcSalarial:0,gastoSalarial:5000})]);
  assert.match(await v(),/Saldo global\s*−186,79 M€/);assert.match(await v(),/Resultado do mês\s*−3,37 M€/);assert.doesNotMatch(await v(),/Resultado da época|Este mês|%|NaN|Infinity/);
  await p.click('#vFinancas [data-k=saldo]');assert.equal(await p.textContent('#balao'),'Saldo global: −186\u00a0790\u00a0000 €');
  await sub(p,'Resumo');assert.equal(await p.locator('.tempo').count(),0);assert.match(await v(),/Só há uma data/);await sub(p,'Plantel e contratos');await gavetas(p);assert.match(await v(),/2034\/35\s*10\s000 €/);await sub(p,'Resumo');
  await conta([c('f2','2035-03-07',{saldo:-180000000,orcSalarial:100,gastoSalarial:110,aviso:'Risco',receitaMes:200,receitas:[['Prémios',50]],despesaMes:100})]);
  await sub(p,'Resumo');assert.equal(await p.locator('.tempo .no').count(),2);await sub(p,'Resumo');assert.match(await v(),/110,0%[^]*Acima do orçamento em 10 €/);
  await sub(p,'Resumo');assert.match(await v(),/Mais 6,79 M€ do que em 7 fev/);await p.locator('#vFinancas').getByText('Ver o mês por tipo').click();assert.match(await v(),/Prémios\s*50 €\s*25,0% do total/);
  await conta([{id:'m1',tipo:'transferencia',data:'2034-08-01',sentido:'entrada',nome:'A',clube:'X',valor:'8.5M €',quando:1},{id:'m2',tipo:'transferencia',data:'2034-08-02',sentido:'saida',nome:'B',clube:'Y',valor:'2M €',quando:1}]);
  await sub(p,'Mercado');assert.match(await v(),/Entradas\s*8,5 M€\s*Saídas\s*2 M€\s*Diferença\s*−6,5 M€/);
});
teste('sem estatísticas não há alertas de minutos nem de salário',async p=>{
  await gravar(p,['1','2','3'].map(i=>[i,'2035-02-12',{Jogador:'B-'+i,'Salário':'10.000 € p/s',Pas:'10'}]));assert.deepEqual(await dosTipos(p),{});
});
teste('procurar: DEF até 21 com Velocidade 14; guarda, reabre e apaga',async p=>{
  const j=(id,P,Idade,Vel)=>[id,'2035-02-12',{'Posição':P,Idade,...(Vel?{Vel}:{})}];
  await gravar(p,[j('1','D (C)','20','15'),j('2','D (C)','22','16'),j('3','D (E)','21','14'),j('4','M (C)','19','18'),j('5','D (D)','18')]);
  await p.evaluate(()=>{location.hash='#criterios'});await p.locator('#vCriterios').getByLabel('Posição').selectOption('Defesas');await p.getByRole('button',{name:'Juntar critério'}).click();await p.getByRole('button',{name:'Juntar critério'}).click();
  await p.getByLabel('Critério 2',{exact:true}).selectOption('idade');await p.getByLabel('Mínimo ou máximo 2').selectOption('max');await p.getByLabel('Valor 2').fill('21');
  const nomes=()=>p.locator('#vCriterios .cand a').allTextContents();
  assert.deepEqual(await nomes(),['Teste 1','Teste 3']);assert.match(await p.textContent('#vCriterios'),/1 de fora por faltar/);
  await p.getByRole('button',{name:'Guardar pesquisa'}).click();await p.locator('.pergunta input').fill('Rápidos');await p.click('.pergunta button:not(.sec)');
  await p.waitForFunction(()=>pesquisas.length);await p.reload();await p.evaluate(()=>{location.hash='#criterios'});await p.getByRole('button',{name:'Rápidos',exact:true}).click();assert.deepEqual(await nomes(),['Teste 1','Teste 3']);
  await p.getByRole('button',{name:'Apagar Rápidos'}).click();await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>!pesquisas.length);
});
// ---- 10.4: índice, várias equipas, menu inicial, atributos por tipo de jogador
const print=(id,x)=>({id,data:'2035-02-12',quando:1,posicoes:{},dados:{},funcoes:[],stats:[],...x});
const comPrints=(p,l)=>p.evaluate(async l=>{await gravar([],[],[],[],l);await mostrar()},l);
teste('índice: entre 0 e 10, mais capacidade dá mais, sem base não há índice, falta não inventa',async p=>{
  const g={'Posição':'D (C)','Valor Estimado':'10M €'};
  await gravar(p,[est('1',g),est('2',g),est('3',{...g,Jogos:'-',Mins:'-','Cl Med':'-'}),est('4',g),est('5',{Jogador:'Só nome','Posição':undefined}) ]);
  await comPrints(p,[print('1',{capAtual:4,capPotencial:4,posicoes:{'D-C':5}}),print('2',{capAtual:3,capPotencial:4,posicoes:{'D-C':5}})]);
  const r=await p.evaluate(()=>['1','2','3','4','5'].map(i=>{const x=indice(jogadores.get(i));return x&&[x.v,x.parcial,x.l.filter(y=>y.v===null).map(y=>y.n)]}));
  assert.ok(r[0][0]>r[1][0]&&r[0][0]<=10&&r[1][0]>=0);assert.equal(r[0][1],false);assert.equal(r[2],null);assert.deepEqual(r[3].slice(1),[true,['Capacidade','Potencial']]);assert.equal(r[4],null);
  assert.equal(await p.evaluate(()=>indice(jogadores.get('1'),'PL-C')),null);
  assert.equal(await p.evaluate(()=>Object.values(pesosIndice).reduce((a,b)=>a+b)),100);
  await p.evaluate(()=>{location.hash='#j/1'});await p.click('.ind-botao');assert.match(await p.innerText('dialog.folha-perfil'),/1\.º de 3 em D \(C\)/);
});
teste('índice: papel da táctica com menos estrelas desconta na adequação',async p=>{
  await gravar(p,[est('1',{'Posição':'D (C)'})]);await comPrints(p,[print('1',{capAtual:4,capPotencial:4,posicoes:{'D-C':5},funcoes:[['Defesa Com Bola (De)',3]]})]);
  const v=()=>p.evaluate(()=>indice(jogadores.get('1')).l[2].v);assert.equal(await v(),10);
  await comTactica(p,{2:{papel:'Defesa Com Bola'}});assert.equal(await v(),8);
});
teste('várias equipas ao mesmo tempo em Plantel, Estatísticas, Procurar e gráfico',async p=>{
  const x=(id,Idade,Jogador)=>est(id,{Idade,Jogador});
  await gravar(p,[x('1','28','Um-1'),x('2','27','Dois-2'),x('3','27','Tres-3'),x('4','21','Quatro 23'),x('5','18','Cinco u19')]);
  const f=p.getByRole('button',{name:'Equipas e ordem'});assert.equal(await p.locator('#ordem').isVisible(),false);assert.match(await p.innerText('#contagem'),/^3 de 5 · Equipa A$/);
  await f.click();assert.equal(await f.getAttribute('aria-expanded'),'true');
  await p.locator('#quem').getByRole('button',{name:/^U-23/}).click();assert.equal(await p.locator('.cartao').count(),4);
  await p.locator('#quem').getByRole('button',{name:/^Todas/}).click();assert.equal(await p.locator('.cartao').count(),5);
  for(const[h,sel,q]of [['#estatisticas','#vEstatisticas','tbody th[scope=row]'],['#financas','#vFinancas','.disp .alvo']]){
    await p.evaluate(h=>{location.hash=h},h);if(h==='#financas'){await sub(p,'Plantel e contratos');await gavetas(p)}assert.equal(await p.locator(`${sel} ${q}`).count()>=3,true);
    const antes=await p.locator(`${sel} ${q}`).count();if(h==='#estatisticas')await p.click('[data-cx=equipa]');await p.locator(h==='#financas'?sel+' .gaveta-fin section':sel).getByRole('button',{name:/^U-19/}).click();assert.equal(await p.locator(`${sel} ${q}`).count(),antes+1);
  }
  await p.evaluate(()=>{location.hash='#criterios';proc={pos:'',equipas:['U-23','U-19'],criterios:[]};paginaCriterios()});assert.equal(await p.locator('#vCriterios .cand').count(),2);
  assert.deepEqual(await p.evaluate(()=>[equipasDe({equipa:'U-23'}),equipasDe({equipa:''}),equipasDe({equipas:['U-19','Loans']})]),[['U-23'],[],['U-19','Loans']]);
});
teste('atributos: campo sem os de baliza, guarda-redes sem os de campo',async p=>{
  const a={Pas:'10','Téc':'10',Des:'10',Fnl:'9',Ref:'12',Aer:'12',Vel:'10',Cnc:'11'};
  await gravar(p,[['1','2035-02-12',{...a,'Posição':'M (C)'}],['2','2035-02-12',{...a,'Posição':'GR'}],['1','2035-03-12',{...a,Ref:'15',Pas:'11'}],['2','2035-03-12',{...a,Ref:'15',Des:'12'}]]);
  const nomes=id=>p.evaluate(async id=>{location.hash='#j/'+id;await new Promise(r=>setTimeout(r,120));document.querySelector('#vPerfil button.abre[title="Atributos em detalhe"]').click();return[...document.querySelectorAll('.atributos li>span:first-child')].map(x=>x.textContent)},id);
  const m=await nomes('1'),g=await nomes('2');
  assert.ok(m.includes('Desarme')&&!m.includes('Reflexos'));assert.ok(g.includes('Reflexos')&&g.includes('Passe')&&!g.includes('Desarme')&&!g.includes('Finalização'));
  assert.deepEqual(await p.evaluate(()=>['1','2'].map(i=>evolucao(i).sobe)),[1,3]);
});
teste('tabelas: a seta da ordenação fica ao lado da letra, não por cima',async p=>{
  await Promise.all([p.waitForEvent('load'),p.evaluate(()=>{abrirExemplo()})]);await p.waitForFunction(()=>typeof jogadores!=='undefined'&&jogadores.size>20);
  await p.evaluate(()=>{location.hash='#estatisticas'});await p.waitForSelector('th[aria-sort] .ord',{state:'attached'});
  assert.deepEqual(await p.evaluate(()=>{const c=getComputedStyle(document.querySelector('th[aria-sort] .ord'),'::after');return[c.position,/[↓↑]/.test(c.content)]}),['static',true]);
});

teste('funções do perfil não se ordenam por nome',async p=>{
  await gravar(p,[est('1',{})]);await comPrints(p,[print('1',{capAtual:3,funcoes:[['Ala',3],['Zé',2]]})]);await p.evaluate(()=>{location.hash='#j/1'});await noMenu(p,'Funções');
  assert.deepEqual(await p.locator('#vPerfil section',{has:p.getByRole('heading',{name:'Funções',exact:true})}).locator('.ordenar button').allTextContents(),['Padrão','Estrelas']);
});
teste('perfil: separadores guardam tudo, um aberto de cada vez, e a nota grava ao mudar',async p=>{
  await gravar(p,[['1','2035-02-12',{...atributos('10'),'Posição':'M (C)','Valor Estimado':'37M € - 41M €','Salário':'105m € p/s',Expira:'30/06/2038'}],['2','2035-02-12',{'Posição':'GR'}]]);
  await p.evaluate(()=>{location.hash='#j/1'});await p.waitForSelector('.cabeca');
  const t=await p.textContent('.cabeca');for(const x of ['37–41 M€','105 mil €','30 jun. 2038','Salário semanal'])assert.ok(t.includes(x),x);
  await p.click('.kpi:has-text("Valor estimado")');assert.match(await p.textContent('#balao'),/37M € - 41M €/);
  await noMenu(p,'Notas');await p.fill('#nota','olá');await p.locator('dialog.folha-perfil>.x-topo>button').click();
  for(const n of ['Posições','Atributos','Carreira','Ficha','Geral']){await aba(p,n);await p.waitForFunction(n=>abaPerfil.nome===n&&document.querySelector('#vPerfil [role=tab][aria-selected=true]').ariaLabel===n,n)}
  await p.waitForFunction(()=>notas.get('1')?.texto==='olá');
  // redesenhar volta ao mesmo ecrã; outro jogador começa no cartão
  await aba(p,'Atributos');await p.waitForFunction(()=>abaPerfil.nome==='Atributos');await p.evaluate(()=>mostrar());await p.waitForFunction(()=>document.querySelector('#vPerfil [role=tab][aria-selected=true]')?.ariaLabel==='Atributos');
  await p.evaluate(()=>{location.hash='#j/2'});await p.waitForFunction(()=>/Teste 2/.test(document.querySelector('.cabeca').textContent)&&document.querySelector('#vPerfil [role=tab][aria-selected=true]')?.ariaLabel==='Geral');
  assert.deepEqual(await p.evaluate(()=>['900m € - 1.4M €','6.5m € p/s','37M € - 41M €','1.2mM €','-','',undefined].map(valorCurto)),['0,9–1,4 M€','6,5 mil €','37–41 M€','1,2 mil M€','-','','']);
});
teste('perfil: voltar regressa ao ecrã de origem, mesmo passando por outros jogadores',async p=>{
  await gravar(p,[['1','2035-02-12',{}],['2','2035-02-12',{}]]);
  await p.evaluate(()=>{location.hash='#estatisticas'});await p.waitForSelector('#vEstatisticas section');
  for(const i of ['1','2']){await p.evaluate(i=>{location.hash='#j/'+i},i);await p.waitForFunction(i=>document.querySelector('.cabeca h2')?.textContent==='Teste '+i,i)}
  assert.equal(await p.textContent('.voltar'),'Estatísticas');await p.click('.voltar');await p.waitForFunction(()=>location.hash==='#estatisticas');
  const raizP=p.url().split('#')[0];await p.goto('about:blank');await p.goto(raizP+'#j/1');await p.waitForSelector('.voltar');await p.click('.voltar');await p.waitForSelector('.cartao');
});
teste('atributos: comportamentos do guarda-redes ficam neutros; importância e cor não se confundem',async p=>{
  const g=(a)=>({'Posição':'GR',Aer:'12',Cmd:'12',Com:'12',Lan:'12',Pont:'12',Ref:'12',Soc:'12','1x1':'12','Jg Mãos':'12',...a});
  await gravar(p,[['1','2035-02-12',g({Exc:'18',Ref:'18'})],['2','2035-02-12',g({Exc:'5'})]]);
  await p.evaluate(()=>{location.hash='#j/1'});await noMenu(p,'Atributos em detalhe');
  const l=n=>p.locator('.atributos li',{hasText:n}).evaluate(e=>[e.className,e.querySelector('b').className,!!e.querySelector('.selo')]);
  assert.deepEqual(await l('Excentricidade'),['','',false]);assert.deepEqual(await l('Reflexos'),['chave','e6',true]);
});
teste('atributos: seta à esquerda do valor, lugar à direita; 3 pontos ou mais aponta a direito; cartões sem índice',async p=>{
  const l0=await p.evaluate(()=>grupos.flatMap(x=>x[1]).map(x=>x[0]));
  const [a,b,c,d,e]=l0,v=(...n)=>({'Posição':'M (C)',...Object.fromEntries(l0.map(k=>[k,'10'])),[a]:n[0],[b]:n[1],[c]:n[2],[d]:n[3],[e]:'10'});
  await gravar(p,[['1','2034-02-12',v('10','10','10','10')],['1','2035-02-12',v('13','12','8','7')],['2','2035-02-12',v('5','5','5','5')]]);
  assert.equal(await p.locator('.cartao .indice').count(),0);
  await p.evaluate(()=>{location.hash='#j/1'});await noMenu(p,'Atributos em detalhe');
  const r=await p.evaluate(ks=>ks.map(k=>{const li=[...document.querySelectorAll('.atributos li')].find(x=>x.firstChild.textContent===nomes[k]),s=li.children[1];return[s.ariaLabel,s.querySelector('path')?.getAttribute('transform').match(/\d+/)[0],s.style.getPropertyValue('--seta'),li.children[2].tagName]}),[a,b,c,d,e]);
  assert.deepEqual(r,[['+3','0','var(--sobe)','B'],['+2','40','var(--sobe)','B'],['−2','125','var(--desce)','B'],['−3','180','var(--cai)','B'],[null,undefined,'','B']]);
  assert.equal(await p.locator('.atributos li>.selo:last-child').count()>0,true);
  // setas e lugares são opcionais, um de cada vez, e a escolha fica lembrada fora da cópia
  const ve=()=>p.evaluate(()=>['.mudanca','.selo'].map(s=>document.querySelector('.atributos '+s).offsetWidth>0));assert.deepEqual(await ve(),[true,true]);
  await p.getByRole('switch',{name:'Evolução'}).click();assert.deepEqual(await ve(),[false,true]);
  await p.getByRole('switch',{name:'Lugar na equipa'}).click();assert.deepEqual(await ve(),[false,false]);
  await p.reload();await noMenu(p,'Atributos em detalhe');assert.deepEqual(await ve(),[false,false]);
  await p.getByRole('switch',{name:'Evolução'}).click();assert.deepEqual(await ve(),[true,false]);assert.doesNotMatch(String(await copia(p)),/fmhub/);
});
teste('comparar: idade, valor, minutos e comportamentos não têm vencedor; a diferença é para o primeiro',async p=>{
  const g=(a)=>({'Posição':'GR',Idade:'20',Mins:'900',Jogos:'10','Cl Med':'7.00',Exc:'5',Ref:'16',Cmd:'13','Valor Estimado':'1M €',...a});
  await gravar(p,[['1','2035-02-12',g({})],['2','2035-02-12',g({Idade:'30',Mins:'1800','Cl Med':'7.50',Exc:'9',Ref:'12',Cmd:'15','Valor Estimado':'9M €'})],['3','2035-02-12',g({Ref:'16'})],['4','2035-02-12',g({Ref:''})]]);
  await p.evaluate(()=>{escolhidos=['1','2'];location.hash='#comparar'});await p.waitForSelector('.comparar');
  const l=n=>p.locator('.comparar tr',{has:p.getByRole('rowheader',{name:n,exact:true})}).locator('td').evaluateAll(x=>x.map(c=>c.firstChild.textContent+(c.classList.contains('melhor')?'*':'')));
  assert.deepEqual([await l('Idade'),await l('Minutos jogados'),await l('Valor estimado'),await l('Excentricidade')],[['20','30'],['900','1\u00a0800'],['1 M€','9 M€'],['5','9']]);
  assert.deepEqual([await l('Nota média'),await l('Reflexos')],[['7,00','7,50*'],['16*','12']]);
  await p.getByRole('button',{name:/^Diferença/}).click();assert.deepEqual([await l('Reflexos'),await l('Comando de área'),await l('Excentricidade')],[['16','−4'],['13','+2'],['5','+4']]);
  await p.getByText('Juntar jogador',{exact:true}).click();await p.click('.mini');await p.getByText('Juntar jogador',{exact:true}).click();await p.click('.mini');
  assert.equal(await p.locator('.escolhido').count(),4);assert.ok(await p.isHidden('#juntarMais'));assert.ok((await l('Reflexos')).includes('–'));
  await p.evaluate(()=>scrollTo(0,document.querySelector('.comparar').getBoundingClientRect().top+scrollY+200));assert.ok((await p.locator('.comparar thead th').nth(1).boundingBox()).y<=1);
  await p.click('.escolhido .x');assert.equal(await p.locator('.escolhido').count(),3);assert.ok(await p.isVisible('#juntarMais'));
});
teste('plantel: a lista mostra os mesmos jogadores, fica lembrada e não entra na cópia',async p=>{
  await gravar(p,[['1','2035-02-12',{Idade:'30'}],['2','2035-02-12',{Idade:'30'}]]);assert.equal(await p.locator('.cartoes.lista').count(),0);
  await p.getByRole('button',{name:'Ver em lista'}).click();assert.equal(await p.locator('.cartoes.lista .cartao').count(),2);
  await p.reload();await p.waitForSelector('.cartoes.lista .cartao');assert.doesNotMatch(String(await copia(p)),/lista/);
});
teste('menu inicial: só nome, versão e entrada; Hoje com o número de alertas',async p=>{
  const raizP=p.url().split('#')[0];await p.goto(raizP+'#inicio');assert.ok(await p.isVisible('#vInicio'));assert.ok(await p.isHidden('nav'));assert.ok(await p.isHidden('#save'));assert.equal(await p.locator('#comecar .caminho').count(),4);
  assert.match(await p.textContent('#versaoInicio'),/^Versão [\d.]+$/);
  await gravar(p,gente);await p.reload();await p.waitForFunction(()=>/Continuar.*Meu/.test(document.getElementById('save').textContent));await p.click('#save');await p.waitForSelector('nav');assert.ok(await p.isHidden('#vInicio'));
  assert.equal(await p.textContent('#navHoje b'),String(await pedem(p)));await p.click('#navHoje');await p.waitForSelector('#vHoje:not([hidden])');await p.click('#vHoje .b-alerta .bloco-lado');await p.waitForSelector('#vAlertas .alerta');
  await p.click('h1 a');await p.waitForSelector('#vInicio');
});
teste('resumo do clube: classificação da liga mais recente, valor e emblema na cópia',async(p,novo)=>{
  await gravar(p,[est('1',{Jogador:'Goleador-1',Gls:'9','Valor Estimado':'10M €','Divisão':'Liga X'}),est('2',{Jogador:'Outro-2','Valor Estimado':'5M €','Divisão':'Liga X'})]);
  await p.evaluate(async()=>{const e=(id,epoca,nome,lugar)=>({id,tipo:'epoca',epoca,nome,lugar,notas:'',quando:1});
    await gravar([],[],[],[e('a','2033/34','Liga X',4),e('b','2034/35','Taça',1),e('c','2034/35','Liga X',2)]);await mostrar()});
  await p.evaluate(()=>{location.hash='#hoje'});await p.waitForSelector('.topo-hoje');const t=await p.textContent('.topo-hoje');assert.match(t,/Meu/);assert.match(t,/2\.º na Liga X/);assert.match(await p.textContent('#vHoje .factos'),/15 M€/);assert.match(await p.textContent('#vHoje .carta-p'),/Goleador9golos/);
  await p.setInputFiles('.topo-hoje input',{name:'e.png',mimeType:'image/png',buffer:fs.readFileSync(path.join(raiz,'icone-192.png'))});await p.waitForSelector('.topo-hoje img.emblema');
  const b=await copia(p);await p.click('.pergunta .sec');const q=await novo();await repor(q,b);await q.evaluate(()=>{location.hash='#hoje'});await q.waitForSelector('.topo-hoje img.emblema');
});
teste('clube: registar, editar, cancelar e apagar; troféus agrupados e melhor classificação',async p=>{
  await gravar(p,[est('1',{Jogador:'Goleador-1',Gls:'9'}),est('2',{Jogador:'Outro-2',Gls:'3'})]);await p.evaluate(()=>{location.hash='#clube'});await p.waitForSelector('#vLegado .cabeca');
  const por=async(tipo,ep,nome,lug)=>{await p.selectOption('#hTipo',tipo);await p.fill('#hEpoca',ep);await p.fill('#hNome',nome);if(lug)await p.fill('#hLugar',lug);await p.click('#formHistoria button:not(.sec)');await p.waitForFunction(n=>document.getElementById('msgHistoria').textContent.includes(n)&&!document.querySelector('#formHistoria button').disabled,nome+(lug?`: ${lug}`:'')+(lug?'.º lugar':'')+` (${ep})`)};
  await museu(p);await p.getByRole('button',{name:'Registar troféu'}).click();assert.equal(await p.inputValue('#hTipo'),'trofeu');
  await por('trofeu','2032/33','Taça');await por('trofeu','2033/34','taça');await por('epoca','2032/33','Liga',"5");await por('epoca','2033/34','Liga',"2");
  await p.click('dialog[open] .x-fechar');await sub(p,'Histórico');await p.locator('.registos-epocas>summary').click();assert.match(await p.locator('.cronologia').innerText(),/2033\/34[^]*2\.º[^]*Melhor registo[^]*2032\/33[^]*5\.º/);
  assert.equal(await p.getByRole('button',{name:'Editar Liga, 2032/33'}).count(),0);await p.getByRole('button',{name:'Editar ou apagar registos'}).click();
  await p.getByRole('button',{name:'Editar Liga, 2032/33'}).click();assert.equal(await p.inputValue('#hLugar'),'5');
  await p.click('dialog[open] .x-fechar');assert.ok(await p.isVisible('.cronologia'));
  await p.getByRole('button',{name:'Editar Liga, 2032/33'}).click();await p.fill('#hLugar','4');await p.click('#formHistoria button:not(.sec)');await p.waitForFunction(()=>historia.some(x=>x.lugar===4));assert.equal(await p.evaluate(()=>historia.length),4);
  if(await p.isVisible('#registo'))await p.click('dialog[open] .x-fechar');await p.getByRole('button',{name:'Apagar taça, 2033/34'}).click();await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>historia.length===3);
  assert.equal(await p.evaluate(async()=>(await todos('historia')).filter(x=>x.apagado).length),1);
  await sub(p,'Recordes');await p.getByRole('button',{name:'Numa época'}).click();assert.match(await p.getByRole('button',{name:/^Mais golos: Goleador/}).innerText(),/2034\/35\s+9\s[^]*Goleador/);
});
teste('clube: a moldura muda aos 10, 25, 50 e 100 troféus, e volta atrás se deixarem de ser tantos',async p=>{
  await gravar(p,[est('1',{Jogador:'Um-1'})]);
  const com=async(de,ate,extra={})=>{await p.evaluate(async([de,ate,extra])=>{const l=[];for(let i=de;i<=ate;i++)l.push({id:'tr'+i,tipo:'trofeu',nome:i%2?'Liga':'Taça',epoca:String(2000+i),notas:'',quando:Date.now(),...extra});await window.gravar([],[],[],l);await mostrar();location.hash='#clube'},[de,ate,extra]);await p.waitForSelector('#vLegado .cabeca');return(await p.locator('#vLegado .cabeca').getAttribute('class')).replace(/^cabeca ?(moldura-cartao )?/,'')};
  assert.equal(await com(1,9),'');
  for(const[de,ate,classe]of[[10,10,'bronze'],[11,24,'bronze'],[25,25,'prata'],[26,49,'prata'],[50,50,'ouro'],[51,99,'ouro'],[100,100,'lenda']])assert.equal(await com(de,ate),classe,ate+' troféus');
  assert.deepEqual(await p.locator('#kpiTrofeus>*').evaluateAll(l=>l.map(x=>getComputedStyle(x).color)),Array(2).fill('rgb(180, 131, 242)'));
  assert.match(await p.textContent('#vLegado .kpis'),/Troféus100/);assert.equal(await com(100,100,{apagado:true}),'ouro');
});
teste('clube: melhores de sempre só com o que está nos prints, clube e carreira separados',async p=>{
  await gravar(p,[est('1',{Jogador:'Um-1'}),est('2',{Jogador:'Dois-2'}),est('3',{Jogador:'Tres-3'})]);
  const c=(ano,equipa,jogos,golos)=>({ano,equipa,jogos,golos});
  await comPrints(p,[print('1',{carreira:[c('34/35','Meu',20,5),c('33/34','Outro',30,40)],carreiraTotal:{jogos:50,golos:45}}),print('2',{carreira:[c('34/35','Meu',25,8)],carreiraTotal:{jogos:200,golos:60}})]);
  await p.evaluate(()=>{location.hash='#recordes'});const golos=p.getByRole('button',{name:/^Mais golos/});
  await golos.click();let l=await p.locator('.top5 ol li').allInnerTexts();
  assert.equal(l.length,2);assert.match(l[0],/1\.º[^]*Dois[^]*faltam linhas[^]*\+8/);assert.match(l[1],/2\.º[^]*Um[^]*só liga[^]*5$/);
  await p.getByRole('button',{name:'Fechar'}).click();await p.getByRole('button',{name:'Carreira toda'}).click();await golos.click();
  l=await p.locator('.top5 ol li').allInnerTexts();assert.match(l[0],/Dois[^]*60/);assert.match(l[1],/Um[^]*45/);
});
teste('perfil: cabe no telemóvel sem scroll vertical, em vários tamanhos',async p=>{
  await gravar(p,[est('1',atributos('12'))]);
  for(const[w,h]of[[320,568],[360,640],[360,740],[393,818],[430,932]]){
    await p.setViewportSize({width:w,height:h});await p.evaluate(()=>{location.hash='#plantel'});
    await p.evaluate(()=>{location.hash='#j/1'});await p.waitForSelector('#vPerfil .carrossel.pronto');await p.waitForTimeout(100);
    const m=await p.evaluate(()=>({sobra:document.documentElement.scrollHeight-innerHeight,cortados:[...document.querySelector('.carrossel').children].filter(e=>e.scrollHeight>e.clientHeight+3).length}));
    assert.ok(m.sobra<=0,w+'x'+h+': sobram '+m.sobra);assert.equal(m.cortados,0,w+'x'+h);
    // voltar a ajustar (rodar o telemóvel, barra do navegador) não muda o resultado, e a vitrine nunca é o último ecrã
    const d=await p.evaluate(()=>{const v=()=>[...document.querySelector('.carrossel').children].map(e=>e.scrollHeight+':'+e.clientHeight).join();ajustarPerfil();const a=v();ajustarPerfil();return[a,v(),[...document.querySelectorAll('.pontos-c button')].map(b=>b.ariaLabel).indexOf('Vitrine')]});
    assert.equal(d[0],d[1],w+'x'+h);assert.ok(d[2]===-1||d[2]===1,w+'x'+h);
  }
});
teste('perfil: ao voltar, o carrossel fica no ecrã em que estava',async p=>{
  await gravar(p,[est('1',{})]);await p.setViewportSize({width:320,height:700});await p.evaluate(()=>{location.hash='#j/1'});await p.waitForSelector('.carrossel.pronto');
  await p.locator('.pontos-c [role=tab]').last().click();await p.waitForFunction(()=>abaPerfil.nome==='Ficha');await p.evaluate(()=>{location.hash='#clube'});await p.waitForTimeout(100);await p.evaluate(()=>{location.hash='#j/1'});
  await p.waitForFunction(()=>document.querySelector('#vPerfil [role=tab][aria-selected=true]')?.ariaLabel==='Ficha'&&document.querySelector('.carrossel').scrollLeft>100);
});
teste('estatísticas: só o separador aberto tem conteúdo e os filtros mantêm-se; dados: estado da cópia',async p=>{
  await gravar(p,[est('1',{Jogador:'Um-1',Gls:'9'}),est('2',{Jogador:'Dois 23',Gls:'12'})]);await p.evaluate(()=>{location.hash='#estatisticas'});await p.waitForSelector('#vEstatisticas table');
  assert.match(await p.textContent('.lideres'),/Um.*9/);await p.click('[data-cx=equipa]');await p.locator('#vEstatisticas').getByRole('button',{name:/^U-23/}).click();assert.match(await p.textContent('.lideres'),/Dois12/);
  for(const n of ['Equipa','Posições','Individuais']){const b=p.locator('.tipo-est').getByRole('button',{name:n});await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true');assert.equal(await p.locator('#vEstatisticas .cx-folha .filtros:not([aria-label="Posição"]) [aria-pressed=true]').count(),2)}
  await p.evaluate(()=>{location.hash='#copias'});assert.match(await p.textContent('#estadoCopia'),/Sem cópia guardada/);
  await copia(p);await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>/Cópia em dia/.test(document.getElementById('estadoCopia').textContent));
  await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'x',quando:Date.now()}]);await mostrar()});assert.match(await p.textContent('#estadoCopia'),/por atualizar.*1 alteração/);
});
teste('cartões: os jogos de todos os prints juntam-se, o número do cartão decide a moldura, e nada se inventa',async p=>{
  await gravar(p,['1','2','3','4','5','6','7'].map(i=>est(i,{Jogador:'J'+i+'-'+i})));
  const c=(n,fim=34,x={})=>Array.from({length:n},(_,i)=>({ano:`${fim-i}/${fim-i+1}`,equipa:'Meu',jogos:10,golos:1,assist:2,nota:7,...x}));
  await comPrints(p,[print('1',{carreira:[...c(4),{ano:'30/31',equipa:'Meu B',jogos:90}]}),print('2',{carreira:c(5,34,{jogos:20})}),print('3',{carreira:c(5,34,{jogos:50})}),print('4',{carreira:[...c(10,34,{jogos:40}),{ano:'22/23',equipa:'Outro',jogos:500}]}),print('5',{carreira:c(14,34,{jogos:50})}),
    print('6',{data:'2034-02-12',carreira:c(11,33).map(x=>({...x,ano:'20'+x.ano})),carreiraTotal:{jogos:80,golos:310}}),print('6',{carreira:[...c(3),{ano:'20/21',equipa:'Meu',jogos:0}],carreiraTotal:{jogos:400,golos:305}})]);
  const ver=()=>p.evaluate(()=>['1','2','3','4','5','6','7'].map(i=>{const q=conquistas(jogadores.get(i));return[q.nivel[1],q.jogos,q.falta,q.golos.map(g=>g.n+' '+g.data).join()]}));
  const q=await ver();
  assert.deepEqual(q,[['Normal',40,false,''],['Bronze',100,false,''],['Prata',250,false,''],['Ouro',400,false,''],['Lenda do Clube',700,false,''],['Bronze',120,true,'200 2034-02-12,300 2034-02-12'],['Normal',null,false,'']]);
  await p.evaluate(()=>{location.hash='#cartas'});assert.equal(await p.locator('.album .colecao').count(),7);assert.match(await p.textContent('.album button'),/Lenda do Clube/);
  await p.getByRole('button',{name:'Filtros'}).click();await p.getByRole('button',{name:'Com conquistas'}).click();await p.getByRole('button',{name:'Ver 5 cartas'}).click();assert.equal(await p.locator('.album .colecao').count(),5);
  await p.locator('#colecao').getByRole('button',{name:/^Carta de J6\b/}).click();assert.match(await p.innerText('.mostra'),/\d+\+\s*Golos\s*\d+\+\s*Ast\s*7,00\s*Class\. Ger\./);assert.doesNotMatch(await p.innerText('.mostra'),/no clube|Registar/);
  await p.evaluate(()=>abrirRegistos('6'));const t=await p.innerText('.registos-j');assert.match(t,/Pelo menos 120 jogos no clube\s*Há épocas em que só contam os jogos de liga\. O ficheiro do FM HUB Sync traz os outros\. Próxima moldura aos 250 jogos/);assert.match(t,/300 golos na carreira/);assert.doesNotMatch(t,/false|undefined|null|NaN/);
  await p.locator('.registos-j').getByRole('button',{name:'Fechar'}).click();await p.getByRole('button',{name:'Ver perfil'}).click();await p.waitForSelector('.mini-carta .colecao.bronze');assert.equal(await p.locator('dialog').count(),0);
});
teste('cartões: Bola de Ouro só com ano registado, guarda a nota e vai na cópia',async(p,novo)=>{
  await gravar(p,[est('1',{Jogador:'Um-1'})]);await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'olá',grupos:[{de:'',em:'',g:'Equipa A'}],quando:1}]);await mostrar();location.hash='#j/1'});
  await p.evaluate(()=>abrirRegistos('1'));await p.getByText('Registar Bola de Ouro').click();
  const por=async a=>{await p.fill('.nova-bola input',a);await p.click('.nova-bola button')};
  await por('2099');assert.match(await p.textContent('.mostra [role=alert]'),/até 2035/);await por('2034');await p.waitForFunction(()=>cartaoColecao(pessoa('1')).className.includes('bola'));await por('2034');assert.match(await p.textContent('.mostra [role=alert]'),/já está/);
  await p.getByRole('button',{name:'Fechar'}).click();await noMenu(p,'Notas');await p.fill('#nota','olá 2');await p.locator('#nota').blur();await p.waitForFunction(()=>notas.get('1').texto==='olá 2');
  assert.deepEqual(await p.evaluate(()=>[notas.get('1').bolas,notas.get('1').grupos.length]),[['2034'],1]);
  const b=await copia(p);await p.click('.pergunta .sec');const q=await novo();await repor(q,b);assert.deepEqual(await q.evaluate(()=>notas.get('1').bolas),['2034']);
  await p.evaluate(()=>{location.hash='#j/1'});await p.evaluate(()=>abrirRegistos('1'));await p.getByRole('button',{name:'Apagar Bola de Ouro 2034'}).click();await p.click('.pergunta:not(.mostra) button:not(.sec)');await p.waitForFunction(()=>!notas.get('1').bolas.length&&!cartaoColecao(pessoa('1')).className.includes('bola'));
});
teste('perfil: o cabeçalho leva a moldura do cartão, e a bola só com Bola de Ouro registada',async p=>{
  await gravar(p,[est('1',{}),est('2',{})]);const cls=()=>p.evaluate(()=>document.querySelector('#vPerfil .cabeca').className);
  await p.evaluate(()=>{location.hash='#j/1'});await p.waitForSelector('#vPerfil .cabeca');assert.equal(await cls(),'cabeca');
  await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'',bolas:['2034'],quando:1}]);await mostrar()});await p.waitForSelector('#vPerfil .com-bola');assert.match(await cls(),/moldura-cartao normal com-bola/);
  await p.evaluate(()=>{location.hash='#j/2'});await p.waitForFunction(()=>document.querySelector('#vPerfil .cabeca')?.className==='cabeca');
});
teste('cartões: a imagem é só a carta, cortada pela moldura, sai sem rede e vai para a partilha ou para as transferências',async p=>{
  await gravar(p,[est('1',{Jogador:'Işıl Kaya-1'})]);await p.evaluate(()=>{location.hash='#j/1'});await p.click('.mini-carta');await p.context().setOffline(true);
  const botao=p.getByRole('button',{name:'Partilhar imagem'}),pronto=()=>p.waitForFunction(()=>!document.querySelector('.partilhar').disabled);
  await p.evaluate(()=>{navigator.canShare=()=>false});
  const[d]=await Promise.all([p.waitForEvent('download'),botao.click()]);const b=fs.readFileSync(await d.path());
  assert.equal(d.suggestedFilename(),'fmhub-cartao-isil-kaya.png');assert.deepEqual([b.toString('latin1',1,4),b.readUInt32BE(16),b.readUInt32BE(20)],['PNG',1500,b.readUInt32BE(20)]);assert.ok(b.readUInt32BE(20)>1800&&b.readUInt32BE(20)<2400);
  await pronto();assert.match(await p.textContent('.partilha small'),/Imagem criada/);
  // o PDF: uma página do tamanho de um cromo, com o índice a apontar para os objectos certos
  const[dp]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Exportar em PDF'}).click()]);const f=fs.readFileSync(await dp.path()).toString('latin1');
  assert.equal(dp.suggestedFilename(),'fmhub-cartao-isil-kaya.pdf');assert.match(f,/^%PDF-1\.4[\s\S]*\/MediaBox\[0 0 180 2\d\d(\.\d+)?\][\s\S]*\/Width 1500[\s\S]*DCTDecode[\s\S]*%%EOF\n$/);
  const xref=+f.match(/startxref\n(\d+)/)[1];assert.equal(f.slice(xref,xref+4),'xref');
  [...f.slice(xref).matchAll(/(\d{10}) 00000 n/g)].forEach((m,i)=>assert.ok(f.startsWith(i+1+' 0 obj',+m[1])));await pronto();
  // com partilha: recebe o ficheiro; desistir não é erro nem descarrega nada
  await p.evaluate(()=>{window.idas=[];navigator.canShare=()=>true;navigator.share=async x=>{idas.push(x.files[0].type+' '+x.files[0].name);throw new DOMException('','AbortError')}});
  let extra=0;p.on('download',()=>extra++);await botao.click();await pronto();await p.waitForTimeout(200);
  assert.deepEqual(await p.evaluate(()=>[idas,document.querySelector('.partilha small').textContent,document.querySelectorAll('.fora-ecra').length]),[['image/png fmhub-cartao-isil-kaya.png'],'',0]);assert.equal(extra,0);
  // se a imagem falhar, diz e o botão volta
  await p.evaluate(()=>{HTMLCanvasElement.prototype.toBlob=f=>f(null)});await botao.click();await pronto();assert.match(await p.textContent('.partilha .mau'),/Não consegui/);
  await p.context().setOffline(false);
});
teste('nomes com letras estrangeiras ligam-se aos do ficheiro',async p=>{
  await gravar(p,[['1','2035-02-12',{Jogador:'Işıl Kaya'}],['2','2035-02-12',{Jogador:'Łukasz Bąk'}]]);
  assert.deepEqual(await p.evaluate(()=>[porNome('Isil Kaya'),porNome('Lukasz Bak')]),['1','2']);
});

/* ---------- 11.1: datas das importações ---------- */
const idadeEm=n=>{const[d,m,a]=n.split('/').map(Number);return 2035-a-(m*100+d>212?1:0)};
const pessoas=(mais={})=>[['IDU','Jogador','Idade','Data Nasc.','Pas'],...['10/2/2010','14/2/2010','1/6/2010','30/12/2009','5/5/2009','29/2/2008'].map((n,i)=>[String(i+1),'Teste '+(i+1),String(idadeEm(n)),n+' (x anos)',mais.pas||'10'])];
const anosCertos=mais=>html(...pessoas(mais)); // feitos a 12/02/2035: entre 10 e 13 de Fevereiro
const corrigir=async(p,data)=>{await p.evaluate(()=>{location.hash='#dados'});await p.getByRole('button',{name:'Corrigir a importação de '+data}).click()};
teste('datas: as idades denunciam a data errada antes de gravar, e a data certa não avisa',async p=>{
  await p.evaluate(()=>{location.hash='#dados'});
  const tentar=async d=>{await p.evaluate(()=>{$('exportacaoFM').open=true});await p.fill('#data',d);await p.setInputFiles('#ficheiro',ficheiro('a.html',anosCertos()));await p.click('#importar');const t=await p.textContent('.pergunta');await p.click('.pergunta .sec');await p.waitForFunction(()=>/cancelada/.test(document.getElementById('msg').textContent));return t};
  assert.match(await tentar('2053-02-12'),/entre 10\/02\/2035 e 13\/02\/2035.*mesmo assim/);assert.match(await tentar('2035-02-14'),/entre 10/);
  assert.doesNotMatch(await tentar('2035-02-12'),/Confirma|mesmo assim/);assert.equal(await p.evaluate(async()=>(await todos('registos')).length),0);
});
teste('datas: sem idades, avisa se ficar a mais de um ano das outras',async p=>{
  await gravar(p,[['1','2035-02-12',{Pas:'10'}],['1','2035-08-12',{Pas:'11'}]]);
  assert.deepEqual(await p.evaluate(()=>['2053-02-12','2036-02-12','2030-02-12'].map(d=>!!estranheza(d,[],['2035-02-12','2035-08-12']))),[true,false,true]);
  assert.equal(await p.evaluate(()=>estranheza('2035-02-12',[],[])),'');
});
teste('datas: mudar a data devolve o plantel e leva a equipa escolhida e os alertas adiados',async p=>{
  await gravar(p,[['1','2035-02-01',{Pas:'10'}],['2','2035-02-01',{Pas:'10'}],['1','2053-02-12',{Pas:'12'}]]);
  await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'olá',grupo:'U-23',grupos:[{de:'2053-02-12',em:'2053-02-12',g:'U-23'}],quando:1}],[{id:'definicoes',tipo:'definicoes',adiados:{'x:1':'2053-03-14','y:1':'2035-02-20'},quando:1}]);await mostrar()});
  assert.equal(await p.evaluate(()=>plantelAtual().length),1);
  await corrigir(p,'12 fev. 2053');assert.match(await p.textContent('.pergunta'),/mais de um ano/);
  await p.click('.pergunta button:not(.sec)');assert.match(await p.textContent('.pergunta [role=alert]'),/diferente/);
  await p.fill('.pergunta input','2035-02-12');await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>/passou para 12\/02\/2035/.test(document.getElementById('msgHistorico').textContent));
  assert.deepEqual(await p.evaluate(()=>[ultimaData,plantelAtual().length,jogadores.get('1').campos.Pas,equipaDe(jogadores.get('1')).g,notas.get('1').texto,defs.adiados]),['2035-02-12',2,'12','U-23','olá',{'x:1':'2035-03-14','y:1':'2035-02-20'}]);
});
teste('datas: mudar para uma data com dados junta, e ganha o que foi importado por último',async p=>{
  await p.evaluate(async()=>{const r=(data,quando,campos)=>({id:'1',data,quando,campos:{Jogador:'T',...campos}});
    await gravar([r('2035-02-10',200,{Pas:'14',Mins:'900'}),r('2035-02-12',100,{Pas:'10',Vel:'11'})],[],[],[],[],'recente');await mostrar()});
  await corrigir(p,'10 fev. 2035');await p.fill('.pergunta input','2035-02-12');await p.click('.pergunta button:not(.sec)');
  await p.waitForFunction(()=>document.querySelectorAll('.pergunta').length===2);assert.match(await p.locator('.pergunta').last().textContent(),/Já há dados de 1 jogador/);
  await p.locator('.pergunta').last().locator('button:not(.sec)').click();await p.waitForFunction(()=>/passou/.test(document.getElementById('msgHistorico').textContent));
  assert.deepEqual(await p.evaluate(async()=>{const l=await todos('registos');return[l.length,l[0].campos.Pas,l[0].campos.Mins,l[0].campos.Vel]}),[1,'14','900','11']);
});
teste('datas: apagar tira só essa data, e uma cópia antiga só a traz se se pedir',async p=>{
  await gravar(p,[['1','2035-02-12',{Pas:'10'}],['1','2053-02-12',{Pas:'12'}],['2','2053-02-12',{Pas:'9'}]]);
  const b=await copia(p);await p.click('.pergunta button:not(.sec)');
  const apagar=async()=>{await corrigir(p,'12 fev. 2053');await p.getByRole('button',{name:'Apagar importação'}).click();const t=await p.locator('.pergunta').last().textContent();await p.locator('.pergunta').last().getByRole('button',{name:'Apagar',exact:true}).click();await p.waitForFunction(()=>/apagada/.test(document.getElementById('msgHistorico').textContent));return t};
  assert.match(await apagar(),/2 jogadores.*1 deles só existe/s);
  assert.deepEqual(await p.evaluate(async()=>[(await todos('registos')).length,ultimaData,jogadores.has('2')]),[1,'2035-02-12',false]);
  await repor(p,b);assert.equal(await p.evaluate(async()=>(await todos('registos')).length),1);
  await p.setInputFiles('#copia',ficheiro('c.json',b,'application/json'));assert.match(await p.textContent('.pergunta'),/apagaste ou corrigiste.*Trazer também 12\/02\/2053/s);
  await p.check('.pergunta input');await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>jogadores.has('2')&&!defs.apagadas['2053-02-12']);
});
teste('datas: uma falha a meio da correcção não altera nada',async p=>{
  await gravar(p,[['1','2035-02-12',{Pas:'10'}],['2','2035-02-12',{Pas:'9'}]]);
  const r=await p.evaluate(async()=>{const antes=JSON.stringify(await todos('registos')),x=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(v){if(v.id==='2')throw Error('falha');return x.call(this,v)};
    let falhou=false;try{await mudarImportacao('2035-02-12','2035-02-13')}catch{falhou=true}IDBObjectStore.prototype.put=x;return[falhou,JSON.stringify(await todos('registos'))===antes]});
  assert.deepEqual(r,[true,true]);
});
teste('cópia antiga não recua valores; os mais recentes entram; os da cópia só se se pedir',async(p,novo)=>{
  await gravar(p,[['1','2035-02-12',{Pas:'10'}]]);const velha=await copia(p);await p.click('.pergunta button:not(.sec)');
  await p.waitForTimeout(5);await gravar(p,[['1','2035-02-12',{Pas:'14',Vel:'8'}]]);const nova=await copia(p);await p.click('.pergunta button:not(.sec)');
  const pas=q=>q.evaluate(()=>jogadores.get('1').campos.Pas+'/'+jogadores.get('1').campos.Vel);
  await repor(p,velha);assert.equal(await pas(p),'14/8');
  const q=await novo();await repor(q,velha);await repor(q,nova);assert.equal(await pas(q),'14/8');
  await p.setInputFiles('#copia',ficheiro('c.json',velha,'application/json'));assert.match(await p.textContent('.pergunta'),/1 jogador tem aqui valores diferentes/);
  await p.check('.pergunta input');await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>jogadores.get('1').campos.Pas==='10');assert.equal(await pas(p),'10/8');
  // cópias feitas antes da 11.1 não dizem quando: não recuam nada, mas trazem o que falta
  const semData=Buffer.from(JSON.stringify({app:'fmclubhub',versao:1,registos:[{id:'1',data:'2035-02-12',campos:{Pas:'7',Des:'6'}}],fotos:[]}));
  await repor(q,semData);assert.deepEqual(await q.evaluate(()=>[jogadores.get('1').campos.Pas,jogadores.get('1').campos.Des]),['14','6']);
});

/* ---------- 0.112: números coerentes ---------- */
teste('médias: a do grupo é igual na visão geral e nos atributos, também num guarda-redes',async p=>{
  const tudo=(pos,sb)=>p.evaluate(([pos,sb])=>({'Posição':pos,...Object.fromEntries(Object.keys(nomes).map((k,i)=>[k,k==='SB'?sb:String(8+i%9)]))}),[pos,sb]);
  await gravar(p,[['1','2035-02-12',await tudo('GR','1')],['2','2035-02-12',await tudo('M (C)','1')]]);
  for(const id of ['1','2']){
    await p.evaluate(i=>{location.hash='#j/'+i},id);await p.waitForFunction(()=>document.querySelector('.aneis, .atr-col'));await noMenu(p,'Atributos em detalhe');
    const[a,b]=await p.evaluate(()=>[[...document.querySelectorAll('.atr-col h3')].map(x=>[x.firstChild.textContent,x.querySelector('small').textContent]),Object.fromEntries([...document.querySelectorAll('.grupo summary')].map(x=>[x.querySelector('h3').textContent,x.querySelector('small').textContent.replace('média ','')]))]);
    assert.ok(a.length>=3);for(const[n,v]of a)assert.equal(v,b[n],id+' '+n);
  }
});
teste('evolução: sem segunda observação de atributos di-lo; com duas iguais diz quantos comparou',async p=>{
  const texto=async id=>{await p.evaluate(i=>{location.hash='#j/'+i},id);await p.waitForFunction(i=>idPerfil===i,id);await noTempo(p);return p.innerText('dialog.folha-perfil')};
  await gravar(p,[['1','2035-02-01',atributos('10')],['1','2035-02-12',{Jogos:'10',Mins:'900','Valor Estimado':'1M €'}],['2','2035-02-01',atributos('10')],['2','2035-02-12',atributos('10')],
    ['3','2035-02-01',{Jogos:'1'}],['3','2035-02-12',{Jogos:'2'}],['4','2035-02-01',atributos('10')],['4','2035-02-12',atributos('12')]]);
  const t=await texto('1');assert.match(t,/não há em 12\/02\/2035\. Só há atributos de 01\/02\/2035/);assert.doesNotMatch(t,/Sem alterações/);
  assert.match(await texto('2'),/Sem alterações nos 6 atributos/);assert.match(await texto('3'),/01\/02\/2035 nem em 12\/02\/2035.*duas importações/);assert.match(await texto('4'),/▲2/);
});
teste('datas à vista: atributos e estrelas dizem de quando são, no perfil e em Dados',async p=>{
  await gravar(p,[['1','2035-02-01',{...atributos('10'),'Valor Estimado':'1M €'}],['1','2035-02-12',{Jogos:'10',Mins:'900'}],['2','2035-02-12',atributos('9')]]);
  await p.evaluate(async()=>{await gravar([],[],[],[],[{id:'1',data:'2035-02-02',quando:1,capAtual:3,posicoes:{},dados:{},funcoes:[],stats:[]},{id:'1',data:'2035-02-07',quando:2,posicoes:{},dados:{},funcoes:[],stats:[]}]);await mostrar();location.hash='#j/1'});
  await p.waitForSelector('.datas');assert.equal(await p.textContent('.datas'),'Dados de 12 fev. 2035 · atributos de 1 fev. 2035 · estrelas de 2 fev. 2035');
  await noMenu(p,'Mais dados');const t=await p.textContent('.origem-dados');assert.match(t,/Atributos01\/02\/2035/);assert.match(t,/Estatísticas12\/02\/2035/);assert.match(t,/Valor estimado01\/02\/2035/);assert.match(t,/\(perfil\)02\/02\/2035/);
  await p.evaluate(()=>{location.hash='#j/2'});await p.waitForFunction(()=>idPerfil==='2'&&document.querySelector('#vPerfil .cabeca')&&!document.querySelector('.datas')); // tudo da mesma altura: sem data no cartão
  await p.evaluate(()=>{location.hash='#dados'});const d=await p.textContent('#estadoDados');assert.match(d,/Atributos12 fev. 2035 · 1 jogador/);assert.match(d,/Estatísticas12 fev. 2035 · 1 jogador/);assert.match(d,/Perfis7 fev. 2035/);assert.doesNotMatch(d,/undefined|null|false|NaN/);
});

/* ---------- 0.113: importar com resumo ---------- */
const abrirImportacao=async(p,data,...fs_)=>{await p.evaluate(()=>{location.hash='#dados'});await p.evaluate(()=>{$('exportacaoFM').open=true});await p.fill('#data',data);await p.setInputFiles('#ficheiro',fs_);await p.click('#importar');await p.waitForSelector('.pergunta');return p.textContent('.pergunta')};
const cancelar=async p=>{await p.click('.pergunta .sec');await p.waitForFunction(()=>/cancelada/.test(document.getElementById('msg').textContent))};
teste('resumo: diz o que muda antes de gravar, e cancelar não grava nada',async p=>{
  const cab=['IDU','Jogador','Clube','Valor Estimado','Expira','Pas','Téc','Des','Mar','Vel'],l=(id,clube,v,ex,pas,des)=>[id,'Teste '+id,clube,v,ex,pas,'10',des,'10','10'];
  await gravar(p,['1','2','3'].map(id=>[id,'2035-02-01',Object.fromEntries(cab.slice(2).map((k,i)=>[k,l(id,'Meu','1M €','30/6/2036','10','10')[i+2]]))]));
  const f=ficheiro('a.html',html(cab,l('1','Meu','2M €','30/6/2039','13','9'),l('2','Outro','1M €','30/6/2036','10','10'),l('3','Meu','1M €','30/6/2036','10','10'),l('4','Meu','1M €','30/6/2036','10','10')));
  const t=await abrirImportacao(p,'2035-03-01',f);
  assert.match(t,/1 jogador novoTeste 4/);assert.match(t,/1 jogador com atributos a subirTeste 1▲3/);assert.match(t,/1 jogador com atributos a descerTeste 1▼1/);assert.match(t,/outro fim de contratoTeste 1.*2036 → .*2039/);assert.match(t,/outro clubeTeste 2Meu → Outro/);assert.match(t,/1 jogador com outro valor/);
  assert.doesNotMatch(t,/mesmo assim|Faltam|false|undefined/);await cancelar(p);assert.equal(await p.evaluate(async()=>(await todos('registos')).length),3);
  await abrirImportacao(p,'2035-03-01',f);await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>/1 novos/.test(document.getElementById('msg').textContent));
  assert.match(await abrirImportacao(p,'2035-03-01',f),/Nada muda/);await cancelar(p);
  const velha=await abrirImportacao(p,'2035-01-10',f);assert.match(velha,/anterior à última importação \(01\/03\/2035\)/);assert.doesNotMatch(velha,/a subir|outro clube/);await cancelar(p);
});
teste('resumo: colunas em falta só no grupo que veio em parte',async p=>{
  await gravar(p,[['1','2035-02-01',{...atributos('10'),Jogos:'1',Mins:'90',Gls:'0'}]]);
  let t=await abrirImportacao(p,'2035-02-12',ficheiro('a.html',html(['IDU','Jogador','Pas','Téc','Des','Mar','Cab'],['1','Teste 1','10','10','10','10','10'])));
  assert.match(t,/Faltam colunas de atributos: Velocidade\./);assert.doesNotMatch(t,/estatísticas/);await cancelar(p);
  t=await abrirImportacao(p,'2035-02-12',ficheiro('a.html',html(['IDU','Jogador','Jogos','Mins'],['1','Teste 1','-','-'])));assert.match(t,/Faltam colunas de estatísticas: Gls\./);assert.doesNotMatch(t,/atributos:/);await cancelar(p);
  assert.doesNotMatch(await abrirImportacao(p,'2035-02-12',ficheiro('a.html',html(['IDU','Jogador','Clube'],['1','Teste 1','Meu']))),/Faltam/);await cancelar(p);
});
teste('outro save: avisa pelo clube, pelo nascimento ou por ninguém em comum; emprestados não disparam o aviso',async p=>{
  await gravar(p,['1','2','3','4'].map(id=>[id,'2035-02-01',{Clube:'Meu','Data Nasc.':'1/1/2010 (25 anos)'}]));
  const f=(...l)=>ficheiro('a.html',html(['IDU','Jogador','Clube','Data Nasc.'],...l)),av=(...l)=>abrirImportacao(p,'2035-02-12',f(...l)).then(async t=>{await cancelar(p);return t});
  assert.match(await av(['1','A','Deles',''],['2','B','Deles',''],['9','C','Meu','']),/maioria destes jogadores é do Deles.*carreira nova/s);
  assert.match(await av(['1','A','Meu','2/3/2001 (33 anos)'],['2','B','Meu','']),/1 jogador tem o mesmo ID/);
  assert.match(await av(...['11','12','13','14','15'].map(i=>[i,'N'+i,'',''])),/Nenhum destes jogadores/);
  for(const l of[[['1','A','X',''],['2','B','Y',''],['3','C','Meu','']],[['1','A','Meu','1/1/2010 (25 anos)'],['9','Novo','Meu','']],[['1','A','VIZ','']]])assert.doesNotMatch(await av(...l),/outra carreira|carreira nova/);
  const c=Buffer.from(JSON.stringify({app:'fmclubhub',versao:1,fotos:[],registos:['1','2'].map(id=>({id,data:'2030-01-01',campos:{Jogador:'Z',Clube:'Deles'}}))}));
  await p.setInputFiles('#copia',ficheiro('c.json',c,'application/json'));assert.match(await p.textContent('.pergunta'),/é do Deles/);await p.click('.pergunta .sec');
});

/* ---------- 0.114: índice só em Desempenho ---------- */
teste('índice: não aparece fora de Desempenho; pesquisas antigas com ele continuam a abrir',async p=>{
  await gravar(p,gente);await p.evaluate(async()=>{await gravar([],[],[],[{id:'pesquisa-1',tipo:'pesquisa',nome:'Velha',pos:'',equipas:[],criterios:[{c:'indice',op:'min',v:5},{c:'idade',op:'max',v:30}],quando:1}]);await mostrar()});
  for(const h of['#plantel','#financas','#comparar','#j/1','#onze','#alertas'])assert.doesNotMatch(await p.evaluate(async h=>{escolhidos=['1','2'];location.hash=h;await new Promise(r=>setTimeout(r,60));return[...document.querySelectorAll('body>div:not([hidden]) :is(h2,strong,option,small,th,span):not([hidden])')].filter(e=>!e.closest('.ind-botao')).filter(e=>!e.closest('[role=tabpanel][hidden],#vDados')).map(e=>e.textContent).join('|').replaceAll('Índice de trabalho','')},h),/[ÍíIi]ndice/,h);
  await p.evaluate(()=>{location.hash='#criterios'});await p.getByRole('button',{name:'Velha',exact:true}).click();assert.match(await p.textContent('#vCriterios'),/usava o índice/);assert.equal(await p.locator('.criterio').count(),1);
  assert.equal(await p.evaluate(()=>pesquisas[0].criterios.length),2);
  await p.evaluate(()=>{location.hash='#j/1'});await p.click('.ind-botao');assert.ok(await p.locator('.nota-indice .indice').isVisible());
});
teste('comparar: função, desempenho e custo separados, sem recomendado, com faltas à vista',async p=>{
  const at=v=>Object.fromEntries('Cab|Des|Mar|Pos|For|Imp#2|Ant|Bra|Cmp|Cnc|Decis'.split('|').map(k=>[k,v]));
  await gravar(p,[est('1',{'Posição':'D (C)',...at('14'),'Divisão':'Um','Valor Estimado':'10M €'}),est('2',{'Posição':'D (C)',...at('12'),Cab:'-','Divisão':'Um','Valor Estimado':'2M €','Cl Med':'7.50',Mins:'90'})]);
  await comPrints(p,[print('1',{capAtual:4,capPotencial:4,posicoes:{'D-C':5}})]);
  await p.evaluate(()=>{escolhidos=['1','2'];location.hash='#comparar'});await p.waitForSelector('.comparar');const t=await p.textContent('#tabela');
  assert.doesNotMatch(t,/Recomendado|Quase iguais|undefined|NaN|null|false/);for(const x of['Função: D (C)','Desempenho','Custo'])assert.ok(t.includes(x),x);
  const l=n=>p.locator('.comparar tr',{has:p.getByRole('rowheader',{name:n,exact:true})}).locator('td').evaluateAll(x=>x.map(c=>c.firstChild.textContent+(c.classList.contains('melhor')?'*':'')));
  assert.deepEqual(await l('À vontade'),['natural','sem perfil']);assert.deepEqual(await l('Média dos essenciais'),['14,0','12,0 (5 de 6)']);assert.deepEqual(await l('Média dos desejáveis'),['14,0*','12,0']);
  assert.deepEqual(await l('Capacidade'),['4★','–']);assert.deepEqual(await l('Nota média'),['6,90','7,50']);assert.match((await l('Salário por semana'))[0],/^10.000 €$/);assert.match(t,/Faltam as estrelas de: Teste 2/);
  await gravar(p,[est('2',{'Divisão':'Dois',Mins:'2.000','Cl Med':'7.50'})]);assert.deepEqual(await l('Nota média'),['6,90','7,50']);assert.match(await p.textContent('#tabela'),/divisões diferentes/);
});

/* ---------- 0.115: segurança e Android ---------- */
teste('segurança: só corre o script da página e nada sai para fora',async p=>{
  const t=fs.readFileSync(path.join(raiz,'index.html'),'utf8');assert.ok(t.includes(`'${require('./assinar.cjs')(t)}'`),'correr node testes/montar.cjs');
  assert.equal(t.match(/<script/g).length,1);assert.doesNotMatch(t.replace(/<script>[\s\S]*<\/script>/,''),/<[^>]+\son\w+=/);
  const falhas=[];p.on('requestfailed',r=>falhas.push(r.failure().errorText));let saiu=false;await p.route('https://exemplo.invalid/**',r=>{saiu=true;r.abort()});
  const r=await p.evaluate(async()=>{
    const bloqueios=[];document.addEventListener('securitypolicyviolation',e=>bloqueios.push(e.effectiveDirective));
    const s=document.createElement('script');s.textContent='window.mau=1';document.body.append(s);
    const d=document.createElement('div');d.innerHTML='<img src="https://exemplo.invalid/a.png" onerror="window.mau=2">';document.body.append(d);
    const pedido=await fetch('https://exemplo.invalid/').then(()=>'saiu',()=>'parado');await new Promise(r=>setTimeout(r,100));s.remove();d.remove();return{mau:window.mau,pedido,bloqueios}});
  assert.equal(r.mau,undefined);assert.equal(r.pedido,'parado');for(const x of['script-src-elem','img-src','connect-src'])assert.ok(r.bloqueios.includes(x),x);assert.equal(saiu,false);for(const e of falhas)assert.match(e,/csp/i); // travado pela política, não por falta de rede
});
teste('segurança: nenhum ecrã é travado pela política',async p=>{
  await gravar(p,[['1','2035-02-12',{...atributos('10'),'Posição':'D (C)',Clube:'Um'}],['2','2035-02-12',{...atributos('12'),'Posição':'PL (C)',Clube:'Um'}]]);
  const l=await p.evaluate(async()=>{const l=[];document.addEventListener('securitypolicyviolation',e=>l.push(e.effectiveDirective+' '+e.blockedURI));
    for(const h of['#inicio','#plantel','#comparar','#clube','#financas','#estatisticas','#onze','#formacao','#procurar','#alertas','#j/1','#dados']){location.hash=h;await new Promise(r=>setTimeout(r,60))}return l});
  assert.deepEqual(l,[]);
});
teste('limites: ficheiro vazio, grande demais ou com tabela enorme é recusado e nada se grava',async p=>{
  await p.evaluate(()=>{location.hash='#dados'});await p.evaluate(()=>{$('exportacaoFM').open=true});await p.fill('#data','2035-02-12');
  const tenta=async(f,r)=>{await p.setInputFiles('#ficheiro',f);await p.click('#importar');await p.waitForFunction(r=>new RegExp(r).test(document.getElementById('msg').textContent),r)};
  await tenta(ficheiro('v.html',Buffer.alloc(0)),'está vazio');
  await tenta(ficheiro('g.html',Buffer.alloc(20*1048576+1,32)),'tem 21 MB e o limite é 20 MB');
  await tenta(ficheiro('l.html',html(['IDU','Jogador',...Array(400).fill('x')],['1','Ana'])),'grande demais');
  await p.evaluate(()=>{limites_.copia=1e-5});await p.setInputFiles('#copia',ficheiro('c.json',Buffer.from('{"app":"fmclubhub"}'),'application/json'));
  await p.waitForFunction(()=>/o limite é/.test(document.getElementById('msgCopia').textContent));
  assert.equal(await p.evaluate(async()=>(await todos('registos')).length),0);
});
teste('cópia: fotografia em SVG fica de fora e diz-se; as outras entram',async p=>{
  const x={app:'fmclubhub',versao:1,registos:[{id:'1',data:'2035-02-12',campos:{IDU:'1',Jogador:'Ana'}}],fotos:[{id:'1',dados:'data:image/svg+xml;base64,PHN2Zy8+'},{id:'2',dados:'data:image/png;base64,iVBORw0KGgo='}]};
  assert.match(await repor(p,Buffer.from(JSON.stringify(x))),/ficam de fora: 1/);assert.deepEqual(await p.evaluate(async()=>(await todos('fotos')).map(f=>f.id)),['2']);
});
teste('sem espaço: diz porquê, em português, e não grava nada',async p=>{
  const r=await p.evaluate(async()=>{const put=IDBObjectStore.prototype.put;let n=0;
    // o navegador cancela a transacção com este erro quando o disco enche
    const erro=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'error');Object.defineProperty(IDBTransaction.prototype,'error',{configurable:true,get(){return new DOMException('x','QuotaExceededError')}});
    IDBObjectStore.prototype.put=function(v){const q=put.call(this,v);if(++n===2)this.transaction.abort();return q};
    let t='';try{await gravar([{id:'1',data:'2035-02-12',campos:{}},{id:'2',data:'2035-02-12',campos:{}}])}catch(e){t=dizer(e,'outro')}
    IDBObjectStore.prototype.put=put;Object.defineProperty(IDBTransaction.prototype,'error',erro);return[t,(await todos('registos')).length]});
  assert.match(r[0],/Não há espaço livre/);assert.equal(r[1],0);
});
teste('aparelho: diz se abre sem internet; sem rede, um endereço de jogador abre e grava',async(p,_,ctx)=>{
  await gravar(p,[['1','2035-02-12',atributos('10')]]);await p.waitForFunction(()=>navigator.serviceWorker.controller);
  await p.evaluate(()=>{location.hash='#dados'});await p.waitForFunction(()=>/Abrir sem internetPronta/.test(document.getElementById('aparelho').textContent));
  await ctx.setOffline(true);await p.goto(p.url().split('#')[0]+'?x=1#j/1');await p.waitForSelector('#vJogador:not([hidden]),[role=tab]');
  await p.evaluate(()=>gravar([],[],[{id:'1',texto:'sem rede',quando:Date.now()}]));await p.reload();await p.waitForFunction(()=>notas.get('1')?.texto==='sem rede');await ctx.setOffline(false);
});
teste('comparar três: a divisão vai para a nota por baixo, sem partir palavras',async p=>{
  await gravar(p,[est('1',{'Divisão':'Primeira'}),est('2',{'Divisão':'Primeira'}),est('3',{'Divisão':'Segunda'})]);
  await p.evaluate(()=>{escolhidos=['1','2','3'];location.hash='#comparar'});await p.waitForSelector('.comparar');
  assert.equal(await p.getByRole('rowheader',{name:'Divisão',exact:true}).count(),0);assert.match(await p.textContent('#tabela'),/Divisão: Primeira \([^)]*, [^)]*\); Segunda \([^)]*\)\./);
});

/* ---------- 0.116: painéis que se recolhem ---------- */
const painel=(p,nome)=>p.locator('section.recolhe',{has:p.getByRole('heading',{name:nome})});
teste('painéis: abertos de início; a seta ou o título recolhem, e fica lembrado sem ir na cópia',async p=>{
  await gravar(p,gente);await p.evaluate(()=>{location.hash='#salarios'});const s=painel(p,'Plantel'),seta=s.locator('.seta-painel');
  assert.equal(await p.locator('.recolhido').count(),0);assert.equal(await seta.getAttribute('aria-expanded'),'true');
  const alto=(await s.boundingBox()).height;await seta.click();assert.equal(await seta.getAttribute('aria-expanded'),'false');assert.ok((await s.boundingBox()).height<60&&alto>120);assert.ok(await s.getByRole('heading').isVisible());
  await p.evaluate(()=>mostrar());assert.ok(await s.evaluate(e=>e.classList.contains('recolhido')));
  await p.reload();await sub(p,'Plantel e contratos');assert.ok(await s.evaluate(e=>e.classList.contains('recolhido')));assert.doesNotMatch(String(await copia(p)),/paineis/);await p.click('.pergunta .sec');
  await p.evaluate(()=>{location.hash='#salarios'});await s.getByRole('heading').click();assert.equal((await s.boundingBox()).height,alto);
});
teste('painéis: o perfil não tem painéis recolhidos, e o título noutro ecrã não conta',async p=>{
  await gravar(p,gente);await p.evaluate(()=>{location.hash='#j/1'});await p.waitForSelector('#vPerfil .cabeca');assert.equal(await p.locator('#vPerfil .seta-painel').count(),0);
  assert.deepEqual(await p.evaluate(()=>['Poucos minutos (15)','Poucos minutos (3)'].map(t=>{const s=el('section',{},el('h2',{textContent:t}),el('p'));$('vAlertas').append(s);const k=chavePainel(s);s.remove();return k})),['vAlertas Poucos minutos','vAlertas Poucos minutos']);
});
teste('painéis: botões no título não recolhem; o lembrete abre o painel da cópia; formulários não se recolhem',async p=>{
  await gravar(p,gente);await p.evaluate(()=>{location.hash='#copias'});await painel(p,'Cópia de segurança').locator('.seta-painel').click();assert.ok(await p.isHidden('#exportar'));
  await p.evaluate(()=>{location.hash='#dados'});await Promise.all([p.waitForEvent('download'),p.locator('#lembrete button').click()]);await p.click('.pergunta .sec');assert.ok(await p.isVisible('#msgCopia'));
  await p.evaluate(async()=>{await gravar([],[],[],[{id:'t1',tipo:'trofeu',epoca:'2034/35',nome:'Taça',quando:1}]);await mostrar();location.hash='#museu'});await p.getByRole('button',{name:'Registar troféu'}).click();assert.equal(await p.locator('#vLegado .recolhido').count(),0);assert.ok(await p.isVisible('#registo'));
  assert.equal(await p.locator('#registo .seta-painel,.filtros-est .seta-painel').count(),0);
});

/* ---------- 0.117: partilhar a ficha ---------- */
teste('ficha: salário e nota desligados de início; a imagem vista é a partilhada; sem rede',async p=>{
  await gravar(p,[est('1',{Jogador:'Işıl Kaya-1','Valor Estimado':'10M €',...atributos('12')})]);await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'segredo meu',quando:1}]);await mostrar();
    window.idas=[];navigator.canShare=()=>true;navigator.share=async x=>{idas.push([x.files[0].name,x.files[0].type,x.files[0].size])};location.hash='#j/1'});
  await p.context().setOffline(true);await noMenu(p,'Partilhar ficha');
  const campo=n=>p.locator('.campos-ficha').getByRole('button',{name:n,exact:true}),pronta=()=>p.waitForFunction(()=>document.querySelector('.ver-ficha')?.naturalWidth===1080&&!document.querySelector('.mostra .accoes button:last-child').disabled);
  await pronta();for(const[n,v]of[['Valor','true'],['Época','true'],['Atributos','true'],['Salário','false'],['Nota pessoal','false']])assert.equal(await campo(n).getAttribute('aria-pressed'),v,n);
  assert.equal(await campo('Estrelas').count(),0);assert.equal(await campo('Fotografia').count(),0);
  const antes=await p.evaluate(()=>document.querySelector('.ver-ficha').naturalHeight);
  await campo('Atributos').click();await pronta();assert.ok(await p.evaluate(()=>document.querySelector('.ver-ficha').naturalHeight)<antes);
  await p.locator('.mostra').getByRole('button',{name:'Partilhar',exact:true}).click();const[ida,tam]=await p.evaluate(async()=>[idas[0],await new Promise(async r=>{const i=document.querySelector('.ver-ficha');r(i.naturalWidth)})]);
  assert.deepEqual(ida.slice(0,2),['fmhub-ficha-isil-kaya.png','image/png']);assert.ok(ida[2]>5000);assert.equal(tam,1080);
  const[d]=await Promise.all([p.waitForEvent('download'),p.locator('.mostra').getByRole('button',{name:'Guardar',exact:true}).click()]);assert.equal(fs.readFileSync(await d.path()).readUInt32BE(16),1080);
  // lembra os campos, mas nunca a nota pessoal
  await campo('Nota pessoal').click();await campo('Salário').click();await pronta();await p.locator('.mostra').getByRole('button',{name:'Fechar'}).click();
  await noMenu(p,'Partilhar ficha');await pronta();assert.deepEqual([await campo('Atributos').getAttribute('aria-pressed'),await campo('Salário').getAttribute('aria-pressed'),await campo('Nota pessoal').getAttribute('aria-pressed')],['false','true','false']);
  await p.context().setOffline(false);
});
teste('ficha: só mostra o que está ligado e o que existe; sem dados também sai',async p=>{
  await gravar(p,[est('1',{'Valor Estimado':'10M €',...atributos('12')}),['2','2035-02-12',{Jogador:'Sem Nada'}],est('3',{'Posição':'GR'})]);
  await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'segredo meu',quando:1}]);await mostrar()});
  const t=(id,l)=>p.evaluate(([id,l])=>{const j=jogadores.get(id),c=camposFicha(j);return desenharFicha(j,c,new Set(l||c.filter(x=>x.ligado).map(x=>x.k))).textContent},[id,l]);
  const um=await t('1');assert.match(um,/Teste.*Valor estimado.*Época 2034\/35.*Atributos para M \(C\)/s);assert.doesNotMatch(um,/segredo|Salário|undefined|null|false|NaN/);
  assert.match(await t('1',['salario','nota']),/Salário semanal.*segredo meu/s);assert.doesNotMatch(await t('1',['salario']),/Valor estimado|Atributos para/);
  assert.match(await t('2'),/^SNSem NadaMeu · Equipa ADados de 12 fev\. 2035FM HUB$/);assert.doesNotMatch(await t('3'),/Golos/);
  assert.ok(await p.evaluate(async()=>(await imagemFicha(jogadores.get('2'),[],new Set())).size>1000&&!document.querySelector('.fora-ecra')));
});

/* ---------- 0.118: alertas por jogador ---------- */
teste('alertas: cada jogador aparece uma vez, com todos os motivos; marcar como lido e repor levam todos',async p=>{
  await gravar(p,gente);await comTactica(p,{6:{titular:'12'}});await p.evaluate(()=>{location.hash='#alertas'});
  const v=p.locator('#vAlertas'),todos=await p.evaluate(()=>alertas().length),n=await p.evaluate(()=>new Set(alertas().map(a=>a.j.id)).size);
  assert.ok(n<todos);assert.equal(await v.locator('.alerta').count(),n);assert.equal(await p.textContent('#navHoje b'),String(await pedem(p)));
  const s=v.locator('.alerta',{hasText:'Pouco Usado'});assert.deepEqual(await s.locator('.motivo strong').allTextContents(),['Salário alto para o que joga','Poucos minutos']);
  const urg=v.locator('section',{has:p.getByRole('heading',{name:/^Urgente \(2\)/})});assert.match(await urg.textContent(),/Fim Perto/);assert.match(await urg.textContent(),/Titular lesionado/);
  await s.getByRole('button',{name:/Marcar como lidos/}).click();await p.waitForFunction(()=>/Lidos \(1\)/.test(document.getElementById('vAlertas').textContent));
  assert.equal(await p.evaluate(()=>Object.keys(defs.lidos).length),2);assert.equal(await p.textContent('#navHoje b'),String(await pedem(p)));
  await v.getByText('Lidos (1)').click();await v.getByRole('button',{name:'Repor'}).click();await p.waitForFunction(()=>!Object.keys(defs.lidos).length);assert.equal(await v.locator('.alerta').count(),n);
  // lido sai do número vermelho e volta se ficar mais urgente
  const antes=await pedem(p);await v.locator('.alerta',{hasText:'Fim Perto'}).getByRole('button',{name:/Marcar como lidos/}).click();await p.waitForFunction(()=>Object.keys(defs.lidos).length);assert.equal(await pedem(p),antes-1);
  await p.evaluate(()=>{for(const k in defs.lidos)defs.lidos[k]=defs.lidos[k].replace(/^\d/,'0')});assert.equal(await pedem(p),antes);
});
teste('alertas: quem só tem poucos minutos fica em linhas curtas, cinco à vista',async p=>{
  await gravar(p,[...[1,2,3].map(i=>est('t'+i,{Mins:'3.000'})),...[1,2,3,4,5,6,7].map(i=>est('p'+i,{Mins:'100','Salário':'100 € p/s'}))]);await p.evaluate(()=>{location.hash='#alertas'});
  const s=p.locator('#vAlertas section',{has:p.getByRole('heading',{name:/^Só poucos minutos \(7\)/})});assert.equal(await s.locator('.alerta.curta').count(),7);assert.equal(await s.locator('.alerta.curta:visible').count(),5);
  assert.equal(await s.locator('.motivo').count(),0);assert.match(await p.textContent('#vAlertas'),/Como ler estes alertas/);assert.doesNotMatch(await p.textContent('#vAlertas'),/undefined|null|NaN/);
});

/* ---------- 0.119 e 0.122: épocas no clube, dos prints e das datas ---------- */
teste('épocas no clube: prints e datas juntam-se sem repetir, somam regressos e um empréstimo não interrompe',async p=>{
  assert.deepEqual(await p.evaluate(()=>[['2030-07-01',''],['2031-06-30',''],['2030-07-05','2034-08-20'],['2030-07-05','2034-09-01'],['2034-07-02','2034-08-20']].map(([de,ate])=>epocasDe({de,ate,fim:ate||'2035-02-12'}).length)),[5,5,4,5,1]);
  await gravar(p,['1','2','3','4','5','6'].map(i=>est(i,{Jogador:'Pessoa '+'ABCDEF'[i-1]})));const tr=(data,sentido,nome,valor='1M €')=>({id:data+nome+sentido,tipo:'transferencia',data,sentido,nome,clube:'X',valor,quando:1});
  await comPrints(p,[print('6',{carreira:[34,33,32,31,30].map(a=>({ano:`${a}/${a+1}`,equipa:'Meu',jogos:20})).concat({ano:'30/31',equipa:'Outro',jogos:4})}),print('1',{carreira:[{ano:'29/30',equipa:'Meu',jogos:3},{ano:'34/35',equipa:'Meu',jogos:9}]})]);
  await p.evaluate(async l=>{await gravar([],[],[{id:'4',texto:'',estadias:[{de:'2024-02-12',ate:'2027-08-12'},{de:'2033-08-12',ate:''}],quando:1}],l);await mostrar()},
    [tr('2031-02-12','entrada','Pessoa A'),tr('2032-07-01','saida','Pessoa A','Empréstimo - 1M €'),tr('2025-02-12','entrada','Pessoa B'),tr('2031-02-12','saida','Pessoa B'),tr('2034-02-12','entrada','Pessoa C','Empréstimo'),tr('2020-01-01','entrada','Pessoa D')]);
  assert.deepEqual(await p.evaluate(()=>['1','2','3','4','5','6'].map(i=>{const q=conquistas(jogadores.get(i));return[q.epocas,q.jogos,q.nivel[1]]})),[[6,12,'Normal'],[7,null,'Normal'],[null,null,'Normal'],[6,null,'Normal'],[null,null,'Normal'],[5,100,'Bronze']]);
});
teste('cartões: o número mostrado e a moldura nunca se contradizem',async p=>{
  const n=[0,1,99,100,249,250,399,400,599,600,812];await gravar(p,n.map((_,i)=>est('j'+i,{Jogador:'J'+i})));
  await comPrints(p,n.map((n,i)=>print('j'+i,{carreira:[{ano:'05/06',equipa:'Outro',jogos:1},{ano:'34/35',equipa:'Meu',jogos:n}]})));await p.evaluate(()=>{location.hash='#cartas'});
  // 9 bolsas por página: a segunda leva as duas que sobram e sete vazias numeradas
  const cartas=()=>p.locator('.album .colecao').evaluateAll((l,n)=>l.map(c=>[+n[c.querySelector('.quem-c strong').textContent.slice(1)],c.classList[1]]),n);
  const v=await cartas();assert.equal(v.length,9);await p.getByRole('button',{name:'Página seguinte'}).click();v.push(...await cartas());assert.equal(await p.locator('.bolsa:not(:has(button))').count(),7);assert.equal(v.length,n.length);for(const[a,m]of v)assert.equal(m,a>=600?'lenda':a>=400?'ouro':a>=250?'prata':a>=100?'bronze':'normal',a+' '+m);
});
teste('épocas no clube: registar, recusar datas erradas, apagar; vai na cópia',async(p,novo)=>{
  await gravar(p,[est('1',{Jogador:'Um-1','Data Nasc.':'1/1/2010 (25)'})]);await comPrints(p,[print('1',{carreira:Array.from({length:6},(_,i)=>({ano:`${34-i}/${35-i}`,equipa:'Meu',jogos:20}))})]);
  await p.evaluate(()=>{location.hash='#j/1'});await p.waitForSelector('.mini-carta .colecao.bronze');assert.match(await p.textContent('.mini-carta'),/Golos.*Ast.*Class\. Ger\./);
  await p.evaluate(()=>abrirRegistos('1'));assert.match(await p.innerText('.mostra'),/120 jogos no clube[^]*Próxima moldura aos 250 jogos[^]*6 épocas no clube\s*De 2029\/30 a 2034\/35/);await p.locator('.mostra').getByText('Registar datas no clube').click();
  const por=async(a,b='')=>{await p.getByLabel('Entrou').fill(a);await p.getByLabel('Saiu (se saiu)').fill(b);await p.locator('.novas-datas button').click()},erro=async r=>assert.match(await p.textContent('.mostra [role=alert]'),r);
  await por('');await erro(/Escolhe a data/);await por('2009-01-01');await erro(/nascimento/);await por('2030-01-01','2029-01-01');await erro(/depois da entrada/);assert.equal(await p.getByLabel('Entrou').inputValue(),'2030-01-01');await por('2036-01-01');await erro(/até 12\/02\/2035/);
  await por('2027-02-12');await p.locator('.mostra').getByText('9 épocas no clube').waitFor();await por('2028-01-01');await erro(/cruzam-se/);
  await p.getByRole('button',{name:'Fechar'}).click();assert.ok(await p.isVisible('.mini-carta .colecao.bronze'));
  const b=await copia(p);await p.click('.pergunta .sec');const q=await novo();await repor(q,b);assert.deepEqual(await q.evaluate(()=>notas.get('1').estadias),[{de:'2027-02-12',ate:''}]);
  await p.evaluate(()=>{location.hash='#j/1'});await p.evaluate(()=>abrirRegistos('1'));await p.getByRole('button',{name:/^Apagar a estadia/}).click();await p.click('.pergunta:not(.mostra) button:not(.sec)');await p.locator('.mostra').getByText('6 épocas no clube').waitFor();
});

/* ---------- 0.120: passaporte ---------- */
teste('passaporte: épocas, acontecimentos e anos sem dados, cada fonte na sua linha',async p=>{
  await gravar(p,[['1','2034-02-12',{Jogador:'Um-1','Posição':'D (C)',Clube:'Meu',Idade:'24','Valor Estimado':'10M €',Expira:'30/6/2036',Jogos:'20',Gls:'2','Cl Med':'7.00'}],['1','2035-02-12',{Jogador:'Um-1','Posição':'D (C)',Clube:'Meu',Idade:'25','Valor Estimado':'20M €',Expira:'30/6/2039',Jogos:'15',Gls:'9','Cl Med':'7.20'}]]);
  await comPrints(p,[print('1',{carreira:[{ano:'34/35',equipa:'Meu',jogos:10,golos:5},{ano:'29/30',equipa:'Outro',jogos:1,golos:1}],carreiraTotal:{jogos:99,golos:210}})]);
  await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'',bolas:['2034'],quando:1}],[{id:'t',tipo:'transferencia',data:'2033-08-01',sentido:'entrada',nome:'Um-1',clube:'Outro',valor:'3M €',quando:1}]);await mostrar();location.hash='#j/1'});await noMenu(p,'Percurso completo');
  assert.deepEqual(await p.locator('dialog.folha-perfil .epocas-p>span').evaluateAll(l=>[l.length,l[0].textContent,l[1].textContent,l.at(-1).textContent]),[6,'129/30','–30/31','1034/35']);assert.match(await p.locator('dialog.folha-perfil .clubes-p').innerText(),/Meu\s*2034\/35\s*10 jogos · 5 golos\s*Outro\s*2029\/30\s*1 jogo · 1 golo/);
  // faltam linhas no print: os números são mínimos e não se diz em que época chegou a cada patamar
  assert.match(await p.locator('dialog.folha-perfil .numeros-p').innerText(),/^10\+\s*Jogos/);assert.equal(await p.locator('dialog.folha-perfil .marcos-p').getByText('jogos pelo clube').count(),0);
  await p.evaluate(()=>document.querySelectorAll('dialog.folha-perfil .passaporte details').forEach(d=>{d.open=true}));
  const t=await p.locator('dialog.folha-perfil .passaporte').innerText();assert.doesNotMatch(t,/undefined|null|NaN|false/);
  assert.match(t,/Época 2034\/35\s*Na exportação\s*15 jogos, 9 golos, nota 7,20 · até 12 fev\. 2035\s*Meu\s*10 jogos, 5 golos/);assert.match(t,/Contrato: de 30 jun\. 2036 para 30 jun\. 2039/);assert.match(t,/200 golos na carreira/);assert.match(t,/Bola de Ouro 2034/);
  assert.match(t,/Época 2033\/34[^]*Primeira vez nos dados[^]*Chegou de Outro\s*1 ago\. 2033 · 3 M€/);assert.match(t,/2030\/31 a 2032\/33\s*Sem dados/);assert.match(t,/Valor estimado\s*10 M€\s*12 fev\. 2034\s*20 M€\s*12 fev\. 2035/);
  assert.match(t,/No clube desde 1 ago\. 2033 · 2 épocas no clube/);assert.match(t,/O que falta saber[^]*Linhas da carreira[^]*Épocas 2030\/31 a 2032\/33/);assert.doesNotMatch(t,/A data em que entrou/);
  // com todos os jogos oficiais, a época de cada patamar sai da soma
  await p.evaluate(async()=>{await gravar([],[],[],[],[{id:'2',data:'2035-02-12',quando:1,dados:{},oficiais:[['32/33',60],['33/34',60],['34/35',131]].map(([ano,jogos])=>({ano,equipa:'Meu',jogos,golos:1,assist:0,nota:7}))}]);await gravar([{id:'2',data:'2035-02-12',quando:1,campos:{Jogador:'Dois-2',Clube:'Meu',Idade:'25'}}]);await mostrar();location.hash='#j/2'});await p.waitForFunction(()=>/Dois/.test(document.querySelector('.cabeca h2')?.textContent));await aba(p,'Carreira');
  await noMenu(p,'Percurso completo');assert.match(await p.locator('dialog.folha-perfil .marcos-p').innerText(),/^\s*250 jogos pelo clube\s*Na época 2034\/35\s*100 jogos pelo clube\s*Na época 2033\/34\s*$/);
});
teste('passaporte: com quase nada diz o que falta; quem saiu mantém-no; o botão abre o registo de datas',async p=>{
  await gravar(p,[['1','2034-02-12',{Clube:'Meu'}],['2','2035-02-12',{Clube:'Meu'}]]);await p.evaluate(()=>{location.hash='#j/1'});await noMenu(p,'Percurso completo');const s=p.locator('dialog.folha-perfil .passaporte');assert.ok(await s.locator('.faltas').isVisible());const t=await s.innerText();
  assert.match(t,/Sem historial de carreira nem data de entrada/);assert.match(t,/Última vez nos dados/);assert.match(t,/A data em que entrou no clube\s*O historial de carreira, com as épocas anteriores\s*Atributos/);assert.doesNotMatch(t,/Primeira e última|undefined|null|NaN|false/);
  await s.getByRole('button',{name:'Registar datas no clube'}).click();assert.ok(await p.getByLabel('Entrou').isVisible());
});

/* ---------- 0.121: épocas na cor da moldura ---------- */
teste('cartões: nenhum texto diz Bronze, Prata ou Ouro; os jogos têm a cor da moldura; só Lenda do Clube se escreve',async p=>{
  await gravar(p,['1','2','3','4','5'].map(i=>est(i,{Jogador:'J'+i})));
  await comPrints(p,[['1',9],['2',100],['3',250],['4',400],['5',700]].map(([id,jogos])=>print(id,{carreira:[{ano:'34/35',equipa:'Meu',jogos}]})));await p.evaluate(()=>{location.hash='#cartas'});
  const v=await p.evaluate(()=>[...document.querySelectorAll('.album button')].map(b=>[b.querySelector('.nivel').textContent,b.querySelector('.quem-c strong').textContent,getComputedStyle(b.querySelector('.anos-c b')).color]));
  assert.deepEqual(v.map(x=>x.slice(0,2)),[['Lenda do Clube','J5'],['Meu','J4'],['Meu','J3'],['Meu','J2'],['Meu','J1']]);assert.equal(new Set(v.map(x=>x[2])).size,5);
  await p.getByRole('button',{name:'Filtros'}).click();assert.equal(await p.getByRole('button',{name:'100 a 249 jogos'}).count(),1);const janela=await p.innerText('.folha-album');await p.getByRole('button',{name:/^Ver \d+ cartas$/}).click();const sem=t=>assert.doesNotMatch(t.replaceAll('Bola de Ouro',''),/Bronze|Prata|Ouro/);
  sem(janela);sem(await p.innerText('#vCartas'));sem((await p.locator('.album button').evaluateAll(l=>l.map(b=>b.ariaLabel))).join());
  for(const i of[1,2,3,4,5]){await p.evaluate(i=>{location.hash='#j/'+i},i);await p.waitForFunction(i=>document.querySelector('#vPerfil .cabeca h2')?.textContent==='J'+i,i);sem(await p.innerText('#vPerfil'));await p.click('.mini-carta');sem(await p.innerText('.mostra'));await p.getByRole('button',{name:'Fechar'}).click()}
});

/* ---------- 0.122: perfis sobrepostos ---------- */
teste('comparar: perfis sobrepostos, dois de cada vez, com os mesmos números do perfil',async p=>{
  const at=v=>Object.fromEntries('Fnl|Rem Lo|SB|Cmp|Téc|Pri|Fnt|Cruz|Pas|Vis|Decis|Tr Eq|Cab|Des|Mar|Pos|Ant|Bra|Cnc|Det|Agr|In Tr|Vel|Acl|Res|For|Agi|Eql|AF|Imp#2|Aer|Cmd|Ref|1x1|Jg Mãos|Pont|Lan|Com|TSB|Lid|Imp'.split('|').map(k=>[k,String(v)]));
  await gravar(p,[est('1',{Jogador:'Um',...at(10)}),est('2',{Jogador:'Dois',...at(14)}),est('3',{Jogador:'Três',...at(18)}),est('4',{Jogador:'Guarda','Posição':'GR',...at(12)}),est('5',{Jogador:'Vazio'})]);
  const ir=async l=>{await p.evaluate(async l=>{location.hash='#plantel';await new Promise(r=>setTimeout(r,50));radarDe=[];escolhidos=l;location.hash='#comparar'},l);await p.waitForSelector('#radarComp:not([hidden]) h2')};const s=p.locator('#radarComp');
  await ir(['1','2']);assert.equal(await s.locator('.filtros').count(),0);assert.equal(await s.locator('polygon.linha').count(),2);assert.match(await s.locator('.hexa').getAttribute('aria-label'),/^Um: Ataque 10,0.*Dois: Ataque 14,0/);
  assert.deepEqual(await p.evaluate(()=>eixosCampo.map(e=>e[0])),await s.locator('.hexa g>text:first-child').allTextContents());
  await ir(['1','2','3']);await s.getByRole('button',{name:'Três',exact:true}).click();assert.deepEqual(await s.locator('.legenda-r strong').allTextContents(),['Dois','Três']);assert.equal(await s.locator('.filtros [aria-pressed=true]').count(),2);
  await ir(['1','4']);assert.equal(await s.locator('.hexa').count(),0);assert.match(await s.innerText(),/eixos diferentes/);
  await ir(['1','5']);assert.equal(await s.locator('polygon.linha').count(),1);assert.match(await s.innerText(),/Faltam atributos de Vazio/);assert.doesNotMatch(await s.innerText(),/NaN|undefined|null|false/);
  await p.evaluate(()=>{escolhidos=['1'];comparacao()});assert.ok(await s.isHidden());
});

/* ---------- 0.123: etiquetas e primeiro acesso ---------- */
teste('nomes: o sufixo sai do ecrã, com opção de o manter; o nome importado, a pesquisa e a cópia ficam iguais',async p=>{
  assert.deepEqual(await p.evaluate(()=>['Rui Sá-7','A.Bê-SUB-6','Cê-sub8','Dê 23','E. Efe-u19','Gê Loan','Agá - loan','I. Jota Loan-u19','Cá ( Loan 12 M )','Éle ( B-3 )','Ana-Maria','23','Loan','Ó 7'].map(n=>{const x=separarNome(n);return[x.nome,...x.tags].join('|')})),
    ['Rui Sá|#7','A.Bê|SUB 6','Cê|SUB 8','Dê|U-23','E. Efe|U-19','Gê|Loan','Agá|Loan','I. Jota|Loan|U-19','Cá|Loan 12 M','Éle|B-3','Ana-Maria','23','Loan','Ó 7']);
  await gravar(p,[est('1',{Jogador:'Rui Sá-7'}),est('2',{Jogador:'Dê 23',Idade:'22'}),est('3',{Jogador:'Igual-3'}),est('4',{Jogador:'Igual-SUB-4'}),est('5',{Jogador:'Gê Loan',Clube:'Outro'})]);
  await p.evaluate(()=>{equipasSel=[];location.hash='#plantel';plantel()});const nomes=()=>p.locator('.cartao strong').allTextContents();
  assert.deepEqual((await nomes()).map(x=>x.trim()).sort(),['Dê','Gê','Igual-3','Igual-SUB-4','Rui Sá']);
  assert.equal(await p.locator('.cartao strong[title="Rui Sá-7"]').count(),1);await p.click('#abrirFiltros');await p.getByPlaceholder('Pesquisar por nome').fill('sub-4');assert.deepEqual(await nomes(),['Igual-SUB-4']);
  await p.evaluate(()=>{location.hash='#j/1'});await p.waitForSelector('#vPerfil .cabeca');assert.equal(await p.textContent('#vPerfil .cabeca h2'),'Rui Sá');
  // em Definições pode-se voltar aos nomes tal como estão no FM
  await p.evaluate(()=>{location.hash='#definicoes'});await p.getByLabel('Tirar as alcunhas dos nomes',{exact:true}).uncheck();await p.waitForFunction(()=>defs.nomesFM===true);
  await p.evaluate(()=>{location.hash='#j/1'});await p.waitForFunction(()=>document.querySelector('#vPerfil .cabeca h2')?.textContent==='Rui Sá-7');
  assert.match(String(await copia(p)),/"Rui Sá-7"/);
});
teste('primeiro acesso: quatro caminhos em cada ecrã vazio, que desaparecem com dados',async(p,novo)=>{
  await gravar(p,[est('1',{Jogador:'Um-1'})]);const b=await copia(p);await p.click('.pergunta .sec').catch(()=>{});const q=await novo();
  for(const h of['#plantel','#comparar','#financas','#estatisticas','#onze','#alvos','#alertas']){await q.evaluate(h=>{location.hash=h},h);await q.waitForTimeout(40);assert.equal(await q.locator('.caminho:visible').count(),4,h);assert.equal(await q.locator('main section:visible, body>div:visible>section:visible').count(),0,h)}
  assert.equal((await q.textContent('#estado')).trim(),'Ainda não há dados guardados.');
  await q.locator('.caminho:visible').nth(2).click();await q.waitForSelector('#vDados:not([hidden])');await q.waitForFunction(()=>document.activeElement.id==='ficheiro');assert.ok(await q.isHidden('#exportar'));
  await q.evaluate(()=>{location.hash='#plantel'});const[fc]=await Promise.all([q.waitForEvent('filechooser'),q.locator('.caminho:visible').nth(3).click()]);await fc.setFiles({name:'c.json',mimeType:'application/json',buffer:Buffer.from(b)});
  await q.click('.pergunta button:not(.sec)');await q.waitForFunction(()=>/reposta/.test(document.getElementById('msgCopia').textContent));await q.waitForSelector('#vHoje .chegada');
  await q.evaluate(()=>{location.hash='#plantel'});await q.waitForSelector('.cartao');assert.equal(await q.locator('.caminho:visible').count(),0);await q.evaluate(()=>{location.hash='#inicio'});assert.ok(await q.isVisible('#save'));
});

/* ---------- 0.124: Hoje ---------- */
teste('hoje: o que mudou, só com duas datas do mesmo tipo, e sem inventar mudanças',async p=>{
  const at=(v,x={})=>({...Object.fromEntries('Fnl|Rem Lo|SB|Cmp|Téc|Pri'.split('|').map(k=>[k,String(v)])),...x}),ver=async()=>{await p.evaluate(()=>{location.hash='#plantel';location.hash='#mudancas'});await p.waitForSelector('#corpoMudancas section');return p.locator('#vMudancas').innerText()};
  await gravar(p,[['1','2035-02-01',{Jogador:'Um-1',Clube:'Meu','Posição':'PL (C)',Idade:'25','Valor Estimado':'10M €',...at(10)}]]);let t=await ver();
  assert.match(t,/Só há uma importação/);assert.doesNotMatch(t,/undefined|null|NaN|false/);
  await gravar(p,[['1','2035-02-10',{Jogador:'Um-1','Valor Estimado':'12M €',Jogos:'10',Mins:'900',Gls:'3',Expira:'30/6/2036',Inf:'-'}],['2','2035-02-10',{Jogador:'Dois-2',Clube:'Meu',Idade:'25',Jogos:'5',Mins:'400',Expira:'30/6/2037'}]]);t=await ver();
  assert.match(t,/Valor estimado \(1\)\s*1 fev\. 2035 → 10 fev\. 2035\s*U\s*Um\s*10 M€ → 12 M€\s*\+2 M€/);assert.match(t,/Novos nos dados \(1\)\s*desde 1 fev\. 2035\s*D\s*Dois/);
  assert.match(await p.locator('#vMudancas').textContent(),/Atributos: só há uma data, 1 fev\. 2035\.[^]*Minutos jogados: só há uma data/);
  await gravar(p,[['1','2035-03-01',{Jogador:'Um-1',Jogos:'12',Mins:'1.080',Gls:'5',Expira:'30/6/2039',Inf:'Les',...at(10,{Fnl:'12',SB:'9'})}],['2','2035-03-01',{Jogador:'Dois-2',Jogos:'5',Mins:'400',Expira:'30/6/2037',Inf:'-'}]]);t=await ver();
  assert.match(t,/Atributos \(1\)\s*1 fev\. 2035 → 1 mar\. 2035[^]*▲2 ▼1/);assert.match(t,/Minutos jogados \(1\)\s*10 fev\. 2035 → 1 mar\. 2035\s*U\s*Um\s*mais 2 golos\s*\+180 min/);assert.match(t,/Contratos \(1\)[^]*30 jun\. 2036 → 30 jun\. 2039/);assert.match(t,/Lesões \(1\)[^]*lesionou-se/);assert.doesNotMatch(t,/Novos nos dados|undefined|null|NaN|false/);
  // a mesma exportação com outra data não apaga o que mudou antes
  await p.evaluate(async()=>{const l=(await todos('registos')).filter(r=>r.data==='2035-03-01').map(r=>({...r,data:'2035-03-03'}));await gravar(l);await mostrar()});assert.match(await ver(),/Minutos jogados \(1\)\s*10 fev\. 2035 → 1 mar\. 2035/);
  // época nova: os minutos recomeçam e não se comparam
  await gravar(p,[['1','2035-08-20',{Jogador:'Um-1',Jogos:'2',Mins:'2.000'}],['2','2035-08-20',{Jogador:'Dois-2',Jogos:'1',Mins:'90'}]]);assert.doesNotMatch(await ver(),/Minutos jogados \(/);
});
teste('hoje: cabe num ecrã, sem descer, com a Caminhada e o GOAT à mão e a barra que anda dentro do cartão do clube (no computador, debaixo da pesquisa)',async p=>{
  await gravar(p,Array.from({length:6},(_,i)=>[String(i+1),'2035-05-12',{Jogador:'Jogador '+i,Expira:'30/6/2035',Gls:String(10-i),Ast:String(i),'C Méd':'7,0'}]));
  for(const[width,height]of[[320,568],[360,640],[393,800],[844,390],[768,1024],[1280,720],[1920,1080]]){
    await p.setViewportSize({width,height});await p.evaluate(()=>{location.hash='#plantel'});await p.evaluate(()=>{location.hash='#hoje'});await p.waitForSelector('#vHoje .factos',{state:width<1000?'visible':'attached'});
    await p.waitForFunction(()=>{const v=document.getElementById('vHoje'),r=e=>e.getBoundingClientRect(),n=r(document.querySelector('nav'));
      if(document.documentElement.scrollHeight>innerHeight+1)return false;
      if([...v.querySelectorAll('.atalhos-h a')].map(a=>a.getAttribute('href')).join()!=='#gloria,#goat')return false;
      if(innerWidth<1000){const f=v.querySelector('.factos'),q=v.querySelector('.atalhos-h');if(q.previousElementSibling!==v.querySelector('.topo-hoje'))return false;return !!f.closest('.topo-hoje')&&r(f).height>0&&r(v.lastElementChild).bottom<=n.top+1}
      const l=r(v.querySelector('.b-lesao')),a=r(v.querySelector('.b-alerta')),f=r(document.getElementById('faixaClube'));
      return f.height>0&&f.top>=r(document.getElementById('busca')).bottom-1&&f.bottom<=r(v).top+1&&a.left<l.left&&Math.abs(a.top-l.top)<1&&Math.abs(a.height-l.height)<1&&l.bottom<=innerHeight+1},null,{timeout:5000}).catch(()=>assert.fail(`não cabe em ${width}×${height}`));
  }
});
teste('hoje: decisões e favoritos guardam-se, editam-se, vão na cópia; Continuar abre aqui',async(p,novo)=>{
  await gravar(p,[est('1',{Jogador:'Um-1',Expira:'30/6/2035'}),est('2',{Jogador:'Dois-2'})]);await p.evaluate(()=>{location.hash='#j/1'});await p.waitForSelector('.favorito[aria-pressed=false]');await p.click('.favorito');await p.waitForSelector('.favorito[aria-pressed=true]');
  await p.click('[title="Mais opções"]');await p.getByRole('button',{name:'Nova tarefa'}).click();const d=p.locator('.pergunta');assert.equal(await d.getByLabel('Jogador').inputValue(),'1');
  await d.getByLabel('O que tens').fill('Renovar <b>já</b>');await d.getByLabel('Prazo').fill('2035-02-20');await d.getByRole('button',{name:'Guardar'}).click();await d.waitFor({state:'detached'});
  await p.evaluate(()=>{location.hash='#inicio'});await p.click('#save');await p.waitForSelector('#vHoje:not([hidden]) .topo-hoje');const s=p.locator('#vAlertas .decisoes');
  assert.doesNotMatch(await p.locator('#vHoje').innerText(),/Favoritos|atenção|Alertas urgentes/);assert.match(await p.locator('#vHoje .b-alerta .bloco-fila').textContent(),/Um[^]*Tarefas1 em aberto/);
  await p.evaluate(()=>{location.hash='#plantel'});await p.click('#soFavoritos');assert.match(await p.locator('#cartoes').textContent(),/Um/);assert.match(await p.locator('#contagem').textContent(),/Favoritos/);await p.click('#soFavoritos');await p.evaluate(()=>{location.hash='#hoje'});await p.click('#vHoje .b-alerta .bloco-lado');assert.match(await s.innerText(),/Tarefas \(1\)\s*Renovar <b>já<\/b>\s*Um · Até 20 fev\. 2035 · faltam 8 dias/);
  await s.getByRole('button',{name:'Nova tarefa'}).click();await d.getByRole('button',{name:'Guardar'}).click();await d.waitFor({state:'detached'});assert.equal(await s.locator('li').count(),1);
  await s.getByRole('button',{name:/^Editar/}).click();await d.getByLabel('Prazo').fill('2035-02-01');await d.getByRole('button',{name:'Guardar'}).click();await p.waitForFunction(()=>/Prazo passou a 1 fev/.test(document.querySelector('.decisoes').innerText));
  const b=await copia(p);await p.locator('.pergunta .sec').click();const q=await novo();await repor(q,b);assert.deepEqual(await q.evaluate(()=>[decisoes.length,decisoes[0].texto,ehFavorito('1'),ehFavorito('2')]),[1,'Renovar <b>já</b>',true,false]);
  await p.evaluate(()=>{location.hash='#alertas'});/* click e não check: a lista refaz-se logo, e a caixa marcada já não é a mesma */await s.getByRole('checkbox').click();await p.waitForFunction(()=>/Tarefas \(0\)[^]*Feitas \(1\)/.test(document.querySelector('.decisoes').textContent));
  await s.locator('summary').click();await s.getByRole('button',{name:/^Apagar/}).click();await d.getByRole('button',{name:'Apagar'}).click();await p.waitForFunction(()=>!/Feitas/.test(document.querySelector('.decisoes').textContent));
  await p.evaluate(()=>{location.hash='#j/1'});await p.click('.favorito[aria-pressed=true]');await p.waitForSelector('.favorito[aria-pressed=false]');
});

/* ---------- 0.125: carreiras separadas ---------- */
const doSync=(id,clube,registos,mais={})=>Buffer.from(JSON.stringify({app:'fmclubhub',versao:1,carreira:{id,clube},registos:registos.map(([i,data,campos])=>({id:i,data,campos:{IDU:i,Jogador:'Teste '+i,Clube:clube,...campos}})),fotos:[],notas:[],historia:[],prints:[],...mais}));
const largar=async(p,b)=>{await p.evaluate(()=>{location.hash='#dados'});await p.setInputFiles('#copia',ficheiro('sync.json',b,'application/json'));await p.waitForSelector('.pergunta');return p.innerText('.pergunta')};
const sim=p=>p.click('.pergunta .accoes button:not(.sec)'),nao=p=>p.click('.pergunta .accoes .sec');
// ao mudar de carreira a página recarrega: espera-se pela nova antes de olhar para ela
const marcar=p=>p.evaluate(()=>{window.velha=1}),recarregou=p=>p.waitForFunction(()=>!window.velha&&typeof jogadores!=='undefined'&&jogadores.size);
const esperarMsg=(p,t)=>p.waitForFunction(t=>document.getElementById('msgCopia').textContent.includes(t),t);
const estadoDe=p=>p.evaluate(async()=>JSON.stringify(Object.fromEntries(await Promise.all(['registos','fotos','notas','historia','prints'].map(async l=>[l,await todos(l)])))));
// as bases das carreiras; a do "anular última importação" não é uma carreira
const bases=p=>p.evaluate(async()=>(await indexedDB.databases()).map(x=>x.name).filter(x=>x!=='fmhub-anular').sort());
const cinco=(clube,nasc,x={})=>['1','2','3','4','5'].map(i=>[i,'2035-02-12',{Clube:clube,'Data Nasc.':nasc,Idade:'25',...x}]);
teste('carreiras: um save de outra vai para uma carreira nova e a que estava fica igual, byte a byte',async p=>{
  await gravar(p,cinco('Meu','1/1/2010 (25 anos)'));
  await p.evaluate(async()=>{await gravar([],[{id:'1',dados:'data:image/png;base64,AA==',quando:5}],[{id:'1',texto:'minha nota',quando:5}],[{id:'t1',tipo:'trofeu',epoca:'2033/34',nome:'Taça',quando:5}],[{id:'1',data:'2035-02-12',quando:5,posicoes:{},funcoes:[],dados:{},stats:[]}]);await mostrar()});
  const antes=await estadoDe(p),f=doSync('A-1','Deles',cinco('Deles','2/2/2001 (33 anos)',{Pas:'15'}));
  assert.match(await largar(p,f),/parece ser de outra carreira[^]*é do Deles/);assert.ok(await p.getByLabel('Guardar numa carreira nova').isChecked());
  // cancelar em qualquer dos passos não deixa rasto
  await nao(p);assert.equal(await estadoDe(p),antes);await largar(p,f);await sim(p);await p.waitForFunction(()=>/5 jogadores/.test(document.querySelector('.pergunta')?.innerText));await nao(p);await esperarMsg(p,'Nada foi alterado');
  assert.equal(await estadoDe(p),antes);assert.deepEqual(await bases(p),['fmclubhub']);await p.reload();await p.waitForFunction(()=>jogadores.size===5);assert.equal(await estadoDe(p),antes);
  await largar(p,f);await sim(p);await p.waitForFunction(()=>/5 jogadores/.test(document.querySelector('.pergunta')?.innerText));await marcar(p);await sim(p);await recarregou(p);await esperarMsg(p,'Cópia reposta: 5');
  assert.deepEqual(await p.evaluate(()=>[clubeBase,jogadores.get('1').campos.Pas,notas.size,fotos.size,historia.length,idsDaqui()]),['Deles','15',0,0,0,['A-1']]);assert.equal((await bases(p)).length,2);
  // o mesmo save outra vez: já não pergunta e não muda nada
  const la=await estadoDe(p);assert.match(await largar(p,f),/Nada muda/);await sim(p);await esperarMsg(p,'reposta');assert.equal(await estadoDe(p),la);
  await p.getByRole('button',{name:'Abrir a carreira Meu'}).click();await p.waitForFunction(()=>typeof clubeBase!=='undefined'&&clubeBase==='Meu');assert.equal(await estadoDe(p),antes);
  // com a outra aberta, o ficheiro vai para a dona
  assert.match(await largar(p,doSync('A-1','Deles',cinco('Deles','2/2/2001 (33 anos)').map(([i,,c])=>[i,'2035-03-12',c]))),/é da carreira Deles, 12\/02\/2035/);await sim(p);await p.waitForFunction(()=>/12\/03\/2035/.test(document.querySelector('.pergunta')?.innerText));await marcar(p);await sim(p);await recarregou(p);await esperarMsg(p,'reposta');
  assert.deepEqual(await p.evaluate(()=>[clubeBase,ultimaData,historias.get('1').length]),['Deles','2035-03-12',2]);
  await p.evaluate(()=>{location.hash='#inicio'});await p.locator('#outras button').click();await p.waitForFunction(()=>typeof clubeBase!=='undefined'&&clubeBase==='Meu');assert.equal(await estadoDe(p),antes);
});
teste('carreiras: ligar ao save, não perder a ligação com uma cópia antiga e distinguir dois saves do mesmo clube',async(p,novo)=>{
  await gravar(p,cinco('Meu','1/1/2010 (25 anos)'));await p.evaluate(()=>guardarDefs({limites:{x:3}}));const velha=await copia(p);await nao(p);
  assert.match(await largar(p,doSync('A-1','Meu',cinco('Meu','1/1/2010 (25 anos)',{Pas:'12'}))),/ainda não sabe a que carreira/);assert.ok(await p.getByLabel(/Juntar à carreira aberta/).isChecked());await sim(p);await p.waitForFunction(()=>/Junta-se/.test(document.querySelector('.pergunta')?.innerText));await sim(p);await esperarMsg(p,'reposta');
  assert.deepEqual(await p.evaluate(()=>[idsDaqui(),defs.limites.x,jogadores.get('1').campos.Pas]),[['A-1'],3,'12']);
  await repor(p,velha);assert.deepEqual(await p.evaluate(()=>[idsDaqui(),defs.limites.x]),[['A-1'],3]);
  // mesmos jogadores, outro save: propõe carreira nova
  assert.match(await largar(p,doSync('B-2','Meu',cinco('Meu','1/1/2010 (25 anos)',{Pas:'9'}))),/O FM diz que este save é de outra carreira/);assert.ok(await p.getByLabel('Guardar numa carreira nova').isChecked());await sim(p);await p.waitForFunction(()=>/carreira à parte/.test(document.querySelector('.pergunta')?.innerText));await marcar(p);await sim(p);await recarregou(p);await esperarMsg(p,'reposta');
  assert.deepEqual(await p.evaluate(()=>[idsDaqui(),jogadores.get('1').campos.Pas,Object.keys(carreiras.lista).length]),[['B-2'],'9',2]);
  // save diferente e nascimentos diferentes: juntar nem aparece
  await largar(p,doSync('C-3','Meu',cinco('Meu','3/3/2003 (31 anos)')));assert.equal(await p.locator('.pergunta').getByLabel(/Juntar/).count(),0);await nao(p);
  // a cópia leva a identificação e uma app vazia reconhece-a
  const b=await copia(p);await nao(p);assert.equal(JSON.parse(b).carreira.id,'B-2');const q=await novo();await repor(q,b);assert.deepEqual(await q.evaluate(()=>[idsDaqui(),lerPorGuardar().mudou]),[['B-2'],[]]);
});
teste('carreiras: nome, carreira nova, apagar só a aberta, e a lista refaz-se se se perder',async p=>{
  await gravar(p,cinco('Meu','1/1/2010 (25 anos)'));const antes=await p.evaluate(()=>jogadores.size);await p.evaluate(()=>{location.hash='#dados'});
  await p.getByRole('button',{name:'Editar a carreira Meu'}).click();await p.getByLabel('Nome da carreira').fill('Primeira <b>');await p.locator('.pergunta').getByRole('button',{name:'Guardar'}).click();await p.waitForFunction(()=>/Primeira <b>/.test(document.getElementById('listaCarreiras').innerText));
  await p.click('#carreiraNova');await sim(p);await p.waitForFunction(()=>typeof jogadores!=='undefined'&&!jogadores.size&&document.getElementById('outras').children.length===1);assert.ok(await p.isVisible('#carreiras'));
  await gravar(p,[['9','2030-01-01',{Clube:'Outro'}]]);await p.evaluate(()=>localStorage.removeItem('fmhub.carreiras'));await p.reload();await p.waitForFunction(()=>typeof clubeBase!=='undefined'&&clubeBase==='Meu');
  assert.deepEqual(await p.evaluate(()=>Object.keys(carreiras.lista).map(nomeCarreira).sort()),['Outro','Primeira <b>']);
  await p.evaluate(()=>{location.hash='#dados'});await p.getByRole('button',{name:'Abrir a carreira Outro'}).click();await p.waitForFunction(()=>typeof clubeBase!=='undefined'&&clubeBase==='Outro');await p.evaluate(()=>{location.hash='#dados'});
  await p.getByRole('button',{name:'Editar a carreira Outro'}).click();await p.getByRole('button',{name:'Apagar carreira'}).click();await sim(p);await p.waitForFunction(()=>typeof clubeBase!=='undefined'&&clubeBase==='Meu');
  assert.deepEqual(await bases(p),['fmclubhub']);assert.equal(await p.evaluate(()=>jogadores.size),antes);
});
teste('carreiras: exportação HTML de outro clube vai para uma carreira nova e a mensagem aparece lá',async p=>{
  await gravar(p,cinco('Meu','1/1/2010 (25 anos)'));
  await abrirImportacao(p,'2023-07-10',ficheiro('a.html',html(['IDU','Jogador','Clube'],...['11','12','13','14','15'].map(i=>[i,'N'+i,'Deles']))));await sim(p);await p.waitForFunction(()=>/Importar/.test(document.querySelector('.pergunta')?.innerText));await marcar(p);await sim(p);await recarregou(p);
  await p.waitForFunction(()=>/Lidos 5 jogadores: 5 novos/.test(document.getElementById('msg').textContent)&&typeof clubeBase!=='undefined'&&clubeBase==='Deles');assert.equal(await p.evaluate(()=>jogadores.size),5);
});
teste('historial: o mais recente não esconde as épocas anteriores de outro print',async p=>{
  const l=(ano,equipa,jogos)=>({ano,equipa,jogos}),pr=(data,carreira,x={})=>({id:'1',data,quando:1,posicoes:{},funcoes:[],dados:{},stats:[],carreira,...x});
  await gravar(p,[['1','2035-02-12',{Clube:'Meu'}]]);
  const r=await p.evaluate(async l=>{await gravar([],[],[],[],l);await mostrar();const p=prints.get('1');return[p.carreira.map(x=>x.ano+x.equipa+x.jogos),'carreiraTotal'in p,(await todos('prints')).map(x=>x.carreira.length)]},
    [pr('2034-02-01',[l('2033/34','Meu',9),l('2032/33','Meu',30),l('2021/22','Velho',12)],{carreiraTotal:{jogos:51}}),pr('2035-02-12',[l('2034/35','Meu',20),l('2033/34','Meu',31),l('2032/33','Meu',30)])]);
  assert.deepEqual(r,[['2034/35Meu20','2033/34Meu31','2032/33Meu30','2021/22Velho12'],false,[3,3]]);
});

/* ---------- 0.126: contratos completos e meses das finanças ---------- */
teste('contrato: prémios e cláusulas no perfil, vão na cópia e um print posterior não os apaga; formato errado é recusado',async(p,novo)=>{
  const pr=(data,x={})=>({id:'1',data,quando:1,posicoes:{},funcoes:[],dados:{},stats:[],...x}),contrato={data:'2035-02-12',inicio:'2032-09-01',premios:[['Bónus por presença','47.500 €']],clausulas:[['Aumento <b>anual','10%']]};
  await gravar(p,[['1','2035-02-12',{Clube:'Meu','Posição':'M (C)',Idade:'25',Expira:'30/6/2037'}]]);
  await p.evaluate(async l=>{await gravar([],[],[],[],l);await mostrar();location.hash='#j/1'},[pr('2035-02-12',{contrato}),pr('2035-03-12',{dados:{Personalidade:'Decidido'}})]);
  await noMenu(p,'Mais dados');assert.match(await p.locator('dialog.folha-perfil').evaluate(e=>e.textContent),/Prémios e cláusulas12\/02\/2035/);
  assert.match(await p.locator('#vPerfil .ecra').filter({hasText:'Pessoal e contrato'}).evaluate(e=>e.textContent),/Contrato desde01\/09\/2032[^]*Bónus por presença47\.500 €[^]*Aumento <b>anual10%/);
  const b=await copia(p);await p.locator('.pergunta .sec').click();const q=await novo();await repor(q,b);assert.deepEqual(await q.evaluate(()=>prints.get('1').contrato),contrato);
  const mau=JSON.parse(b);mau.prints[0].contrato.premios=[['só um']];await p.setInputFiles('#copia',ficheiro('m.json',Buffer.from(JSON.stringify(mau)),'application/json'));await p.waitForFunction(()=>/não é uma cópia válida/.test(document.getElementById('msgCopia').textContent));
});
teste('finanças: com muitos meses o gráfico não se enche de pontos e a lista recolhe',async p=>{
  const l=Array.from({length:30},(_,i)=>{const d=new Date(Date.UTC(2032,i+1,0)).toISOString().slice(0,10);return{id:'f|'+d,tipo:'financas',data:d,quando:1,saldo:1e6*(i-5),lucroMes:1e6}});
  await gravar(p,gente);await p.evaluate(async l=>{await gravar([],[],[],l);await mostrar();location.hash='#evolucao'},l);
  const s=p.locator('#vFinancas');assert.equal(await s.locator('svg.tempo .no').evaluateAll(l=>l.filter(c=>+c.getAttribute('r')>0).length),1);assert.equal(await s.locator('svg.tempo .alvo').count(),30);
  await s.getByText('Ver os 30 valores').click();assert.equal(await s.locator('details[open] li').count(),30);
});

teste('finanças: receitas e despesas por época, mês a mês, com o resultado do jogo ao lado quando difere',async p=>{
  const m=(data,r,d,x)=>({id:'f|'+data,tipo:'financas',data,quando:1,receitaMes:r,despesaMes:d,...x});
  await gravar(p,gente);await p.evaluate(async l=>{await gravar([],[],[],l);await mostrar();location.hash='#financas'},[m('2034-05-31',9e6,1e6),m('2034-07-31',5e6,2e6),m('2034-12-31',0,0),m('2035-02-07',1e6,1e6),m('2035-02-12',3e6,4e6,{lucroEpoca:5e6,receitas:[['Prémios',3e6]]})]);
  const s=p.locator('.meses-fin');await s.waitFor();
  assert.match(await s.innerText(),/Receita\s*8 M€\s*Despesa\s*6 M€\s*Resultado\s*2 M€[^]*Fev\. 2035[^]*O jogo dá 5 M€ à época/); // dois registos em fevereiro contam uma vez
  assert.equal(await s.locator('.alvo-mes').count(),3);
  await s.locator('.alvo-mes').first().click();assert.match(await s.locator('.mes-fin').innerText(),/Jul\. 2034\s*Receita 5 M€ · Despesa 2 M€/);
  await s.locator('select').selectOption('2033/34');assert.match(await s.innerText(),/Receita\s*9 M€[^]*Mai\.? ?o? ?2034/i);assert.doesNotMatch(await s.innerText(),/NaN|Infinity|O jogo dá/);
});
teste('finanças: salários já assinados por época, quem acaba, e a opção do clube na carta',async p=>{
  const j=(i,x)=>est(i,{Jogador:'J'+i,...x});
  await gravar(p,[j('1',{Expira:'30/6/2035','Salário':'10.000 € p/s'}),j('2',{Expira:'30/6/2036','Salário':'30.000 € p/s'}),j('3',{Expira:'30/6/2036','Salário':'-'}),j('4',{Expira:'-','Salário':'5.000 € p/s'})]);
  await comPrints(p,[print('1',{contrato:{data:'2035-02-12',inicio:'2032-07-01',premios:[],clausulas:[['Opção de prolongar pelo clube','1 ano']]}})]);
  await p.evaluate(()=>{location.hash='#salarios'});const s=p.locator('.assinados-fin');await s.waitFor();
  assert.match(await s.innerText(),/2034\/35\s*40 mil € \/s\s*3 jogadores\s*2035\/36\s*30 mil € \/s\s*2 jogadores · 10 mil € livres/);assert.match(await s.innerText(),/Sem data de contrato: 1\.[^]*Sem salário: 1/);
  assert.equal(await s.locator('details').count(),2);await s.locator('summary').first().click();assert.match(await s.locator('details[open]').innerText(),/Acabam no fim de 2034\/35:[^]*J1/);
  assert.match(await p.locator('.contratos-fin .fita-fin').innerText(),/Opção: \+1 ano/);
});
teste('finanças: vendas e compras por época, e tocar numa mostra-a',async p=>{
  const t=(data,sentido,valor)=>({id:data+sentido,tipo:'transferencia',data,sentido,nome:'N'+data,clube:'X',valor,quando:1});
  await gravar(p,gente);await p.evaluate(async l=>{await gravar([],[],[],l);await mostrar();location.hash='#transferencias'},[t('2034-08-01','entrada','8M €'),t('2034-08-02','saida','2M €'),t('2033-08-01','saida','5M € (9M €)'),t('2034-01-20','entrada','Empréstimo')]);
  const s=p.locator('.balanco-fin');await s.waitFor();assert.match(await s.innerText(),/2034\/35\s*−6 M€\s*Vendas 2 M€ · Compras 8 M€\s*2033\/34\s*\+5 M€\s*Vendas 5 M€ · Compras 0 €/);
  await s.getByRole('button',{name:/2033\/34/}).click();assert.equal(await p.locator('.mercado-fin select').inputValue(),'2033/34');assert.match(await p.locator('.mercado-fin').innerText(),/Saídas\s*5 M€/);
});

/* ---------- 0.127: a foto no Plantel com a cor da moldura ---------- */
teste('plantel: o círculo da foto tem a cor da moldura do cartão e é mais espesso; sem moldura fica como era',async p=>{
  await gravar(p,['1','2','3','4','5','6'].map(i=>est(i,{Jogador:'J'+i})));
  await comPrints(p,[['1',9],['2',100],['3',250],['4',400],['5',700]].map(([id,jogos])=>print(id,{carreira:[{ano:'34/35',equipa:'Meu',jogos}]})));await p.evaluate(()=>{location.hash='#plantel'});
  for(const lista of[false,true]){
    const v=await p.evaluate(lista=>{const c=document.getElementById('cartoes');c.classList.toggle('lista',lista);return Object.fromEntries([...c.querySelectorAll('.cartao')].map(a=>{const s=getComputedStyle(a.querySelector('.retrato'));return[a.hash.slice(3),[s.borderTopWidth,s.borderTopColor+s.backgroundImage,s.width]]}))},lista);
    assert.deepEqual(['1','2','3','4','5','6'].map(i=>v[i][0]),['2px','3px','3px','3px','3px','2px']);assert.equal(new Set(Object.values(v).map(x=>x[1])).size,5);assert.equal(new Set(Object.values(v).map(x=>x[2])).size,1);assert.equal(v[1][1],v[6][1]);
  }
});

/* ---------- 0.128: molduras por jogos no clube ---------- */
teste('cartões: G+A e classificação só do clube, com o peso dos jogos; guarda-redes mostra jogos sem sofrer; o que falta não se inventa',async p=>{
  await gravar(p,[est('1',{Jogador:'A','Posição':'PL (C)'}),est('2',{Jogador:'B','Posição':'GR'}),est('3',{Jogador:'C','Posição':'D (C)'}),est('4',{Jogador:'D'})]);
  await comPrints(p,[print('1',{carreira:[{ano:'2034/35',equipa:'Meu',jogos:30,golos:10,assist:5,nota:7.5},{ano:'2033/34',equipa:'Meu',jogos:10,golos:1,assist:0,nota:6.5},{ano:'2032/33',equipa:'Outro',jogos:90,golos:80,assist:9,nota:9}]}),
    print('2',{carreira:[{ano:'2034/35',equipa:'Meu',jogos:20,golos:0,assist:0,semSofrer:8,nota:7}]}),print('3',{carreira:[{ano:'2034/35',equipa:'Meu',jogos:20,golos:3}]})]);
  await p.evaluate(()=>{location.hash='#cartas'});
  const v=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.album .colecao')].map(c=>[c.querySelector('.quem-c strong').textContent,[...c.querySelectorAll('.dados-c>span')].map(x=>x.textContent).join(' ')])));
  assert.deepEqual(v,{A:'11Golos 5Ast 7,25Class. Ger.',B:'8Sem sofrer 0Ast 7,00Class. Ger.',C:'3Golos —Ast —Class. Ger.',D:'—Golos —Ast —Class. Ger.'});
});

/* ---------- 0.129: todos os jogos oficiais ---------- */
teste('cartões: contam todos os oficiais; as épocas sem esse dado ficam com os da liga; entra no que já cá estava e vai na cópia',async(p,novo)=>{
  const liga=[{ano:'2034/35',equipa:'Meu',jogos:20,golos:4,assist:1,nota:7},{ano:'2033/34',equipa:'Meu',jogos:30,golos:5,assist:0,nota:7}],velha={ano:'22/23',equipa:'Meu',jogos:10,golos:1,assist:0,nota:7};
  const of=[{ano:'2034/35',equipa:'Meu',jogos:32,golos:8,assist:2,nota:7.5},{ano:'2033/34',equipa:'Meu',jogos:52,golos:9,assist:1,nota:7.5},{ano:'2033/34',equipa:'Meu B',jogos:9,golos:9,assist:9}];
  await gravar(p,[est('1',{Jogador:'A','Posição':'D (C)'})]);await comPrints(p,[print('1',{carreira:liga})]);
  const ver=()=>p.evaluate(()=>{const q=conquistas(jogadores.get('1'));return[q.jogos,q.participa,q.nota.toFixed(2),q.nivel[1],q.soLiga]});
  assert.deepEqual(await ver(),[50,10,'7.00','Normal',true]);
  await p.evaluate(async l=>{await gravar([],[],[],[],l.map(x=>juntarPrint(prints.get('1'),x)));await mostrar()},[print('1',{carreira:liga,oficiais:of})]);
  assert.deepEqual(await ver(),[84,20,'7.50','Normal',false]);
  await p.evaluate(()=>{location.hash='#recordes'});assert.match(await p.getByRole('button',{name:/^Mais jogos/}).innerText(),/84\s[^]*A/);
  await p.evaluate(()=>{location.hash='#j/1'});await p.evaluate(()=>abrirRegistos('1'));assert.match(await p.innerText('.mostra'),/84 jogos no clube\s*Liga, taças e provas continentais\. Próxima moldura aos 100 jogos/);await p.getByRole('button',{name:'Fechar'}).click();
  const b=await copia(p);await p.locator('.pergunta .sec').click();const q=await novo();await repor(q,b);assert.deepEqual(await q.evaluate(()=>prints.get('1').oficiais),of);
  const mau=JSON.parse(b);mau.prints[0].oficiais=[{jogos:1}];await p.evaluate(()=>{location.hash='#dados'});await p.setInputFiles('#copia',ficheiro('m.json',Buffer.from(JSON.stringify(mau)),'application/json'));await p.waitForFunction(()=>/não é uma cópia válida/.test(document.getElementById('msgCopia').textContent));
  await comPrints(p,[print('1',{data:'2034-02-12',carreira:[velha]})]);assert.deepEqual((await ver()).slice(0,1).concat((await ver())[4]),[94,true]);
});

teste('a equipa B lida do save tem grupo próprio e não conta como equipa A nem como escalão',async p=>{
  await gravar(p,[est('1',{'Equipa do Clube':'Equipa A',Idade:'25'}),est('2',{'Equipa do Clube':'Equipa B',Idade:'19'}),est('3',{'Equipa do Clube':'U-18',Idade:'17'})]);
  assert.deepEqual(await p.evaluate(()=>['1','2','3'].map(i=>{const x=equipaDe(jogadores.get(i));return[x.g,!!x.duvida]})),[['Equipa A',false],['Equipa B',false],['U-18',false]]);
  await p.evaluate(()=>{location.hash='#plantel'});await p.click('#abrirFiltros');await p.locator('#quem').getByText(/Equipa B/).first().waitFor();
});

/* ---------- Estrelas estimadas pelo Sync ---------- */
teste('estrelas estimadas: enchem só o que falta, dizem que são estimativa, não tapam as postas à mão e não se gravam como tal',async p=>{
  const e={capAtual:2.5,capPotencial:4,reputacao:2};
  await gravar(p,[est('1',{Jogador:'Um-1','Posição':'D (C)'}),est('2',{Jogador:'Dois-2','Posição':'D (C)'})]);
  await p.evaluate(()=>guardarDefs({estrelasEstimadas:true}));
  // à mão numa data anterior; a estimativa mais recente não a tapa
  await comPrints(p,[print('1',{data:'2035-02-02',quando:9,capAtual:4.5}),print('1',{estimativa:e}),print('2',{estimativa:e})]);
  assert.deepEqual(await p.evaluate(()=>['1','2'].map(i=>{const x=prints.get(i);return[x.capAtual,x.capPotencial,x.reputacao,x.estimadas]})),[[4.5,4,2,['capPotencial','reputacao']],[2.5,4,2,['capAtual','capPotencial','reputacao']]]);
  assert.equal(await p.evaluate(async()=>(await todos('prints')).some(x=>'estimadas'in x||x.id==='2'&&x.capAtual!=null)),false);
  await p.evaluate(()=>{location.hash='#j/1'});await p.waitForSelector('.avaliacao');
  assert.deepEqual(await p.locator('.avaliacao .estrelas').evaluateAll(l=>l.map(x=>x.getAttribute('aria-label'))),['4.5 estrelas','4 estrelas, estimativa','2 estrelas, estimativa']);
  assert.match(await p.innerText('.avaliacao'),/^Capacidade[^]*≈ Potencial[^]*≈ Reputação/);assert.match(await p.innerText('.datas'),/estimadas pelo Sync/);
  // vai na cópia e volta; uma estimativa impossível recusa o ficheiro
  const c=JSON.parse(await copia(p));assert.deepEqual(c.prints.find(x=>x.id==='2').estimativa,e);
  c.prints[0].estimativa={capAtual:7};await p.setInputFiles('#copia',ficheiro('x.json',Buffer.from(JSON.stringify(c)),'application/json'));await p.waitForFunction(()=>document.getElementById('msgCopia').className.includes('mau'));
});

teste('estrelas estimadas: à vista de início, podem esconder-se, a escolha fica na carreira e as postas à mão vêem-se sempre',async p=>{
  await gravar(p,[est('1',{Jogador:'Um-1','Posição':'D (C)'}),est('2',{Jogador:'Dois-2','Posição':'D (C)'})]);
  await comPrints(p,[print('1',{capAtual:4.5,estimativa:{capAtual:2,capPotencial:4,reputacao:2}}),print('2',{estimativa:{capAtual:2.5,capPotencial:4,reputacao:2}})]);
  const ver=()=>p.evaluate(()=>['1','2'].map(i=>[prints.get(i).capAtual??null,prints.get(i).capPotencial??null]));
  assert.deepEqual(await ver(),[[4.5,4],[2.5,4]]);
  await p.evaluate(()=>{location.hash='#definicoes'});const s=p.locator('#defEstrelas'),sw=s.getByRole('switch',{name:'Estrelas estimadas'}),ajuda=s.getByRole('button',{name:'Ajuda: Estrelas estimadas'});
  await ajuda.click();assert.match(await s.innerText(),/pode revelar[^]*aproximada/);
  await sw.click();await p.waitForFunction(()=>prints.get('1').capPotencial==null);assert.equal(await ajuda.getAttribute('aria-expanded'),'true','a explicação fica aberta');assert.deepEqual(await ver(),[[4.5,null],[null,null]]);
  await p.reload();await p.waitForFunction(()=>prints.size===2);assert.deepEqual(await ver(),[[4.5,null],[null,null]]);
  await p.evaluate(()=>{location.hash='#definicoes'});await sw.click();await p.waitForFunction(()=>prints.get('2').capAtual===2.5);assert.deepEqual(await ver(),[[4.5,4],[2.5,4]]);
});

teste('estrelas estimadas: o potencial de um jovem é um intervalo, com as certas a dourado e a outra a branco',async p=>{
  const e=(a,b)=>({capAtual:1.5,capPotencial:a,...b&&{capPotencialMax:b},reputacao:1});
  await gravar(p,['1','2','3','4'].map(i=>est(i,{Jogador:'J-'+i,'Posição':'D (C)'})));
  await p.evaluate(()=>guardarDefs({estrelasEstimadas:true}));
  // o 3 tem um valor só; no 4 o potencial foi posto à mão e o intervalo já não conta
  await comPrints(p,[print('1',{estimativa:e(4,5)}),print('2',{estimativa:e(2.5,3.5)}),print('3',{estimativa:e(3)}),print('4',{capPotencial:3,estimativa:e(4,5)})]);
  const ver=async i=>{await p.evaluate(i=>{location.hash='#j/'+i},i);await p.waitForFunction(i=>document.querySelector('.cabeca h2')?.title==='J-'+i,i);
    return p.locator('.avaliacao .estrelas').nth(1).evaluate(x=>[x.getAttribute('aria-label'),[...x.children].map(i=>i.className)])};
  assert.deepEqual(await ver('1'),['4 a 5 estrelas, estimativa',['c','c','c','c','b']]);
  assert.deepEqual(await ver('2'),['2.5 a 3.5 estrelas, estimativa',['c','c','m b','mb','']]);
  assert.deepEqual(await ver('3'),['3 estrelas, estimativa',['c','c','c','','']]);
  assert.deepEqual(await ver('4'),['3 estrelas',['c','c','c','','']]);
  assert.deepEqual(await p.evaluate(()=>['1','3','4'].map(i=>textoEstrelas(prints.get(i),'capPotencial'))),['≈ 4 a 5★','≈ 3★','3★']);
  const c=JSON.parse(await copia(p));assert.equal(c.prints.find(x=>x.id==='1').estimativa.capPotencialMax,5);
  c.prints[0].estimativa.capPotencialMax=9;await p.setInputFiles('#copia',ficheiro('x.json',Buffer.from(JSON.stringify(c)),'application/json'));await p.waitForFunction(()=>document.getElementById('msgCopia').className.includes('mau'));
});

/* ---------- 0.131: receber do PC ---------- */
teste('receber do PC: vai lá, volta com os dados e só grava depois de confirmar; endereços de fora e dados estragados não passam',async(p,novo)=>{
  const {deflateRawSync}=require('zlib'),dados={app:'fmclubhub',versao:1,registos:[{id:'1',data:'2035-02-12',quando:1,campos:{IDU:'1',Jogador:'Ana Ção',Clube:'Meu'}}],fotos:[],notas:[],historia:[],prints:[]};
  const z=o=>deflateRawSync(Buffer.from(typeof o==='string'?o:JSON.stringify(o))).toString('base64url'),pc='192.168.1.9:47124/abcdefghijkmnpqr',base=p.url().split('#')[0];
  const ir=async(q,h)=>{await q.goto('about:blank');await q.goto(base+'#receber='+h);await q.waitForFunction(()=>document.querySelector('.pergunta')||document.getElementById('msgCopia').textContent.includes('não chegaram'))};
  const estado=q=>q.evaluate(()=>[jogadores.size,localStorage.getItem('fmhub.pc'),location.hash]);
  assert.match(await p.evaluate(()=>document.getElementById('doPC').textContent),/aponta a câmara/);
  for(const mau of[pc+'.'+z(dados).slice(0,-20),'8.8.8.8:47124/abcdefghijkmnpqr.'+z(dados),'192.168.1.9:47124/../x.'+z(dados),z(dados),'']){if(!mau)continue;await ir(p,mau);assert.deepEqual(await estado(p),[0,null,'#dados'],mau)}
  await ir(p,pc+'.'+z(dados));assert.match(await p.innerText('.pergunta'),/Dados do PC[^]*1 jogador/);await p.click('.pergunta .sec');assert.deepEqual(await estado(p),[0,null,'#dados']);
  await ir(p,pc+'.'+z(dados));await p.click('.pergunta .accoes button:not(.sec)');await p.waitForFunction(()=>/reposta/.test(document.getElementById('msgCopia').textContent));assert.deepEqual(await estado(p),[1,pc,'#hoje']);await p.waitForSelector('#vHoje .chegada');assert.equal(await p.evaluate(()=>jogadores.get('1').campos.Jogador),'Ana Ção');await p.evaluate(()=>{location.hash='#dados'});
  // o botão vai ao PC, que responde com a volta; recarregar não repete
  await p.reload();await p.waitForFunction(()=>jogadores.size===1);assert.equal(await p.locator('.pergunta').count(),0);
  dados.registos[0].campos.Jogador='Ana Nova';let pedidos=0;
  await p.route('http://192.168.1.9:47124/**',r=>{if(r.request().isNavigationRequest())pedidos++;r.fulfill({contentType:'text/html',body:`<a href="${base}#receber=${pc}.${z({...dados,registos:[{...dados.registos[0],quando:2}]})}">x</a><script>location.replace(document.querySelector('a').href)</script>`})});
  await p.getByRole('button',{name:'Ir buscar ao PC'}).click();await p.waitForSelector('.pergunta');await p.click('.pergunta .accoes button:not(.sec)');await p.waitForFunction(()=>jogadores.get('1').campos.Jogador==='Ana Nova');assert.equal(pedidos,1);
  await p.getByRole('button',{name:'Esquecer este PC'}).click();assert.equal((await estado(p))[1],null);
});

/* ---------- 0.132: cartões novos ---------- */
teste('cartões: o fundo liso do retrato sai, os outros ficam inteiros, a foto guardada não muda e a barra mede até à moldura seguinte',async p=>{
  const v=await p.evaluate(async()=>{
    const foto=(fundo,f=()=>{})=>{const t=document.createElement('canvas');t.width=t.height=200;const c=t.getContext('2d');c.fillStyle=fundo;c.fillRect(0,0,200,200);f(c);c.fillStyle='#c08060';c.fillRect(60,40,80,160);return t.toDataURL('image/png')};
    const alfa=async(d,x,y)=>{const i=await carregar(d),t=document.createElement('canvas');t.width=t.height=200;const c=t.getContext('2d');c.drawImage(i,0,0);return c.getImageData(x,y,1,1).data[3]};
    const fm=foto('#1b2838'),preta=foto('#09090b'),rua=foto('#1b2838',c=>{c.fillStyle='#aa3322';c.fillRect(0,0,100,200)}),lixo='data:image/png;base64,AAAA';
    const r=await recortar(fm),c=[await alfa(r,5,5),await alfa(r,195,190),await alfa(r,100,100),await recortar(preta)===preta,await recortar(rua)===rua,await recortar(lixo)===lixo];
    const j={id:'1',campos:{Jogador:'Ana Teste'}};fotos.set('1',{id:'1',dados:fm});
    const cartao=(jogos,i)=>{const k=cartaoColecao(j,{nivel:molduras[i],seguinte:molduras[i-1],jogos,golos:[],bolas:[]});return[k.querySelector('.meta-c')?.textContent,k.querySelector('.meta-c i i')?.style.width,k.querySelector('.figura').className]};
    return{c,b:[cartao(50,4),cartao(249,3),cartao(700,0),cartao(null,4)],igual:fotos.get('1').dados===fm};
  });
  assert.deepEqual(v.c,[0,0,255,true,true,true]);assert.equal(v.igual,true);
  assert.deepEqual(v.b,[['100','50%','figura solta'],['250','99%','figura solta'],['','100%','figura solta'],[undefined,undefined,'figura solta']]);
});

/* ---------- 0.134: Hoje com destaques ---------- */
teste('hoje: destaques da época, e o que está pendente, só com o que os dados provam',async p=>{
  const ver=async()=>{await p.evaluate(()=>{location.hash='#plantel';location.hash='#hoje'});await p.waitForSelector('#vHoje .topo-hoje');return p.locator('#vHoje').innerText()};
  await gravar(p,[est('1',{Jogador:'Um-1',Clube:'Meu',Idade:'25'})]);let t=await ver();assert.doesNotMatch(t,/A caminho da história|undefined|null|NaN|false/);
  await gravar(p,[est('1',{Jogador:'Um-1',Clube:'Meu',Idade:'25',Jogos:'20',Mins:'1.800',Gls:'9',Ast:'2','Cl Med':'7.10'}),est('2',{Jogador:'Dois-2',Clube:'Meu',Idade:'27',Jogos:'20',Mins:'1.800',Gls:'9',Ast:'5','Cl Med':'7.40'}),est('3',{Jogador:'Tres-3',Clube:'Meu',Idade:'26',Jogos:'1',Mins:'10',Gls:'0','Cl Med':'9.90'})]);
  await p.evaluate(async()=>{const o=(id,jogos)=>({id,data:ultimaData,quando:1,dados:{},oficiais:[{ano:'2033/34',equipa:'Meu',jogos,golos:1,assist:1,nota:7}]});await gravar([],[],[],[],[o('1',99),o('2',240),o('3',120)]);await mostrar()});
  t=await ver();const f=await p.locator('.carta-p').allTextContents();
  // a terceira é de quem tem mais jogos entre os que sobram; quem jogou 10 minutos não tem nota que conte
  assert.match(f[0],/^DDois9golos$/);assert.match(f[1],/^DDois5assistências$/);assert.match(f[2],/^UUm7,10cl\. média$/);assert.equal(f.length,3);
  assert.match(t,/Idade média \(A\)\s*26,0/i);assert.doesNotMatch(t,/undefined|null|NaN|false/);
  // a barra dos jogos que faltam saiu do Clube
  assert.equal(await p.locator('#vHoje .marcos-h').count(),0);
});

/* ---------- 0.138: Hall of Fame e época a época ---------- */
teste('clube: Hall of Fame por jogos e melhores de cada época, com empates à vista; sem dados não aparecem',async p=>{
  await gravar(p,['1','2','3','4'].map(i=>est(i,{Jogador:'J'+i,Clube:'Meu'})));await p.evaluate(()=>{location.hash='#lendas'});await p.waitForSelector('#vLegado:not([hidden]) section');
  assert.equal(await p.locator('.hof,.roda-e').count(),0);
  const e=(ano,jogos,golos,assist,equipa='Meu')=>({ano,equipa,jogos,golos,assist,nota:7});
  await comPrints(p,[print('1',{carreira:[e('34/35',60,10,0),e('33/34',50,3,1)]}),print('2',{carreira:[e('34/35',60,2,0),e('33/34',190,3,9)]}),print('3',{carreira:[e('34/35',9,99,0,'Outro'),e('34/35',5,1,0),e('33/34',4,0,0)]}),print('4',{carreira:[e('32/33',99,50,50)]})]);
  await p.evaluate(()=>{location.hash='#plantel';location.hash='#lendas'});await p.waitForSelector('.hof');
  // 200 jogos sem títulos não chega; com 15 passa a candidato, e só entra no Hall of Fame depois de se retirar
  assert.equal(await p.locator('.cabide:not(.vaga-h)').count(),0);
  await p.evaluate(async()=>{await gravar([],[],[],Array.from({length:15},(_,i)=>({id:'hof'+i,tipo:'trofeu',nome:'Taça '+i,epoca:'2033/34',notas:'',quando:1})));await mostrar()});
  assert.equal(await p.locator('.balneario:not(.candidatos) .cabide:not(.vaga-h)').count(),0);
  assert.deepEqual(await p.locator('.candidatos .c-nome').allTextContents(),['J2']);
  await sub(p,'Histórico');assert.deepEqual(await p.locator('.roda-e button').allTextContents(),['34/35','33/34']);
  const numeros=()=>p.locator('.q-destaques li').allTextContents();
  assert.deepEqual(await numeros(),['10golosJ1','60jogosJ1']);
  await p.getByRole('option',{name:'Época 2033/34'}).click();assert.deepEqual(await numeros(),['3golosJ1','9astJ2','190jogosJ2']);
  assert.match(await p.locator('.q-recordes').innerText(),/Nenhum nesta época/);
  await p.getByRole('option',{name:'Época 2034/35'}).click();assert.match(await p.locator('.q-recordes').innerText(),/10\s*golos\s*J1/);
  await p.getByRole('button',{name:'Ver a época 2034/35'}).click();assert.match(await p.locator('dialog').innerText(),/Época 2034\/35/);await p.getByRole('button',{name:'Fechar'}).click();
  await sub(p,'Lendas');await p.getByRole('button',{name:'Camisola de J2'}).click();assert.match(await p.innerText('.camisola-d'),/250 jogos e 15 títulos/);
  // quem está no plantel não se pode dar como retirado
  assert.equal(await p.getByRole('button',{name:'Retirou-se'}).count(),0);await p.getByRole('button',{name:'Ver carta'}).click();await p.waitForSelector('.carta-grande[open]');await p.getByRole('button',{name:'Fechar'}).last().click();await p.getByRole('button',{name:'Fechar'}).click();
});

teste('Hall of Fame: a retirada lida do save só conta quando a data chega, e a marca à mão manda',async p=>{
  await gravar(p,[est('1',{Jogador:'Um',Clube:'Meu'})]);
  const r=await p.evaluate(async()=>{const c={app:'fmclubhub',versao:1,registos:[],fotos:[],notas:[],prints:[],historia:[{id:'r|90',tipo:'retirada',idJogador:'90',data:'2035-01-01',quando:1},{id:'r|91',tipo:'retirada',idJogador:'91',anunciada:'2035-01-01',data:'2035-06-30',quando:1}]},l=lerCopia(JSON.stringify(c));
    await gravar([],[],[],l.historia);await mostrar();const a=['90','91'].map(id=>estaRetirado({id}));notas.set('90',{id:'90',texto:'',retirado:false});return[l.historiaFora,a,estaRetirado({id:'90'})]});
  assert.deepEqual(r,[0,[true,false],false]);
});

/* ---------- 0.139: resumo da época ---------- */
teste('resumo da época: imagem com os melhores, os marcos e as transferências dessa época; empates e épocas sem dados não enganam',async p=>{
  await gravar(p,['1','2','3','4','5'].map(i=>est(i,{Jogador:'J'+i,Clube:'Meu',Jogos:'9',Mins:'800',Gls:'1'})));
  const e=(ano,jogos,golos,assist,nota=7)=>({ano,equipa:'Meu',jogos,golos,assist,nota}),o=(id,...l)=>({id,data:'2035-02-12',quando:1,dados:{},oficiais:l});
  await p.evaluate(async l=>{await gravar([],[],[],[{id:'t1',tipo:'transferencia',data:'2034-08-01',sentido:'entrada',nome:'X',clube:'Y',valor:'3M €',quando:1},{id:'t2',tipo:'transferencia',data:'2033-08-01',sentido:'saida',nome:'Z',clube:'Y',valor:'9M €',quando:1},{id:'c',tipo:'trofeu',nome:'Taça A',epoca:'2034/35',notas:'',quando:1}],l);await mostrar()},
    [o('1',e('33/34',60,3,1),e('34/35',45,20,2)),o('2',e('34/35',30,8,9)),o('3',e('34/35',9,5,0,9.9)),o('4',e('34/35',12,5,0,7.5)),o('5',e('34/35',1,5,0))]);
  const t=await p.evaluate(()=>{const l=epocasDoClube(),ler=foco=>{const f=document.createElement('div');f.className='fora-ecra';f.append(desenharResumo(...l[0],foco));document.body.append(f);const t=f.innerText;f.remove();return t};return[l.length,ler(''),ler('assist')]});
  assert.equal(t[0],1); // 2033/34 só tem um jogador
  assert.match(t[1],/Época 2034\/35 · até 12 fev\. 2035\s*J\s*Golos\s*J1\s*20\s*J\s*Assistências\s*J2\s*9\s*J\s*Cl\. média\s*J4\s*7,50\s*J\s*Jogos\s*J1\s*45/);
  assert.match(t[1],/Troféu\s*Taça A\s*100 jogos no clube\s*J1\s*Entradas\s*1 · 3 M€/);assert.doesNotMatch(t[1],/Saídas|J5|undefined|null|NaN|false/);
  // só um destaque: esse jogador e os três seguintes, sem os marcos da época
  assert.match(t[2],/9\s*assistências\s*J2\s*J1\s*2 assistências/);assert.doesNotMatch(t[2],/Troféu|golos|undefined|NaN/);
  await p.evaluate(()=>{location.hash='#plantel';location.hash='#hoje'});await p.getByRole('button',{name:'Resumo da época'}).click();
  const guardar=async()=>{await p.waitForFunction(()=>[...document.querySelectorAll('dialog .accoes button')].every(b=>!b.disabled));const[f]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Guardar'}).last().click()]);return f.suggestedFilename()};
  assert.equal(await guardar(),'fmhub-epoca-2034-35.png');assert.equal(await p.evaluate(()=>document.querySelector('.ver-ficha').naturalWidth),1080);
  const escolhas=p.getByRole('group',{name:'O que partilhar'});assert.deepEqual(await escolhas.getByRole('button').allInnerTexts(),['Todos','Golos','Assistências','Cl. média','Jogos']);
  await escolhas.getByRole('button',{name:'Assistências'}).click();assert.equal(await guardar(),'fmhub-epoca-2034-35-assist.png');
});

/* ---------- 0.141: onze histórico ---------- */
teste('onze histórico: melhor época e, em empate, mais jogos, cada um na sua posição; sem onze completo não aparece',async p=>{
  const pos=['GR','D (E)','D (C)','D (C)','D (D)','MD','MD','MO (E)','MO (C)','MO (D)','PL (C)','PL (C)','D (EC)'];
  await gravar(p,pos.map((x,i)=>est(String(i+1),{Jogador:'J'+(i+1),Clube:'Meu','Posição':x})));
  const jogos=[50,20,60,40,70,80,90,30,120,10,45,260,200],por=l=>p.evaluate(async l=>{await gravar([],[],[],[],l);location.hash='#onzeh';await mostrar()},l),o=(id,n)=>({id,data:'2035-02-12',quando:1,dados:{},oficiais:[{ano:'34/35',equipa:'Meu',jogos:n,golos:0,assist:0,nota:7}]});
  await por(jogos.slice(0,9).map((n,i)=>o(String(i+1),n)));assert.equal(await p.locator('#vLegado .relvado').count(),0);
  await por(jogos.map((n,i)=>o(String(i+1),n)));
  // o 13 faz lateral ou central: fica a lateral, porque sai quem tem 20 jogos e não quem tem 40
  assert.deepEqual(await p.evaluate(()=>onzeHistorico().l.map((x,i)=>i===5||i===6?'MD':x.j.id)),['1','13','3','4','5','MD','MD','8','9','10','12']);
  const b=p.getByRole('button',{name:/^PL: J12, melhor média 7,00/});assert.equal(await b.locator('.colecao').count(),1,'a mesma cartinha do onze atual');await b.click();assert.match(await p.innerText('dialog'),/J12/);await p.evaluate(()=>document.querySelector('dialog[open]').close());
  // uma época melhor passa à frente de mais jogos; com menos de 10 jogos não conta
  await por([{...o('11',45),oficiais:[{ano:'34/35',equipa:'Meu',jogos:45,golos:0,assist:0,nota:8},{ano:'33/34',equipa:'Meu',jogos:3,golos:0,assist:0,nota:9.5}]}]);
  await p.getByRole('button',{name:'PL: J11, melhor média 8,00 em 2034/35'}).waitFor();
});

/* ---------- 0.142: antigos jogadores ---------- */
teste('antigos jogadores: contam no Clube sem entrar no plantel, abrem o cartão, e quem está nos dados não se repete',async p=>{
  await gravar(p,['1','2','3','4'].map(i=>est(i,{Jogador:'J'+i,Clube:'Meu','Posição':'M (C)'})));
  const ano=(ano,jogos,golos)=>({ano,equipa:'Meu',jogos,golos,assist:1,nota:7}),ant=(id,nome,...oficiais)=>({id:'a|'+id,tipo:'antigo',idJogador:id,nome,nascimento:'2001-02-03',nac:'POR',posicao:'PL (C)',clube:'Longe',data:'2035-02-12',oficiais,quando:5});
  const copia={app:'fmclubhub',versao:1,registos:[],fotos:[],notas:[],prints:[{id:'1',data:'2035-02-12',quando:1,posicoes:{},funcoes:[],dados:{},stats:[],carreira:[],oficiais:[ano('30/31',120,4)]},{id:'2',data:'2035-02-12',quando:1,posicoes:{},funcoes:[],dados:{},stats:[],oficiais:[ano('30/31',9,1)]}],
    historia:[ant('90','Velho Goleador',ano('30/31',50,40),ano('29/30',60,30)),ant('91','Velho Suplente',ano('30/31',3,0)),ant('1','J1',ano('30/31',120,4)),{id:'t9',tipo:'transferencia',data:'2031-08-01',sentido:'saida',nome:'Velho Goleador',idJogador:'90',clube:'Longe',valor:'9M €',quando:1}]};
  assert.equal(await p.evaluate(c=>{try{lerCopia(JSON.stringify({...c,historia:[{...c.historia[0],oficiais:[{ano:1}]}]}));return'passou'}catch{return'recusada'}},copia),'recusada');
  await p.evaluate(async c=>{const l=lerCopia(JSON.stringify(c));await gravar([],[],[],l.historia,l.prints);location.hash='#antigos';await mostrar()},copia);
  assert.deepEqual(await p.evaluate(()=>[jogadores.size,antigos.size,plantelAtual().length,donoDe(mercado[0]).id]),[4,2,4,'90']);
  const s=p.locator('section',{has:p.getByRole('heading',{name:'Antigos jogadores'})}).last(),t=await s.innerText();
  assert.match(t,/2 jogadores[\s\S]*V\. Goleador[\s\S]*2029 – 2031\s*110 jogos[\s\S]*V\. Suplente[\s\S]*2030 – 2031\s*3 jogos/);assert.doesNotMatch(t,/J1/);
  // quem saiu e não chega aos critérios entra por escolha do utilizador
  assert.equal(await p.locator('.cabide:not(.vaga-h)').count(),0);
  await p.evaluate(()=>{location.hash='#lendas'});await p.locator('.hof').waitFor();
  for(const id of['90','1']){await p.getByRole('button',{name:'+ Candidato'}).click();await p.getByRole('combobox',{name:'Jogador'}).selectOption(id);await p.getByRole('button',{name:'Juntar'}).click();await p.locator('.cabide:not(.vaga-h)').nth(id==='90'?0:1).waitFor()}
  // quem saiu marca-se como retirado, com o número, e a camisola sobe; vai na cópia
  await p.getByRole('button',{name:'Camisola de Velho Goleador'}).click();await p.getByRole('button',{name:'Retirou-se'}).click();
  // a janela volta a pintar-se depois de gravar: só então se escreve o número
  await p.getByRole('button',{name:'Ainda joga'}).waitFor();await p.getByRole('spinbutton',{name:'Número da camisola'}).fill('9');await p.getByRole('spinbutton',{name:'Número da camisola'}).press('Tab');await p.waitForFunction(()=>notas.get('90').camisola===9);
  await p.getByRole('button',{name:'Fechar'}).click();assert.deepEqual(await p.locator('.balneario:not(.candidatos) .c-num').allTextContents(),['9']);
  assert.deepEqual(await p.evaluate(async()=>{const l=lerCopia(JSON.stringify({app:'fmclubhub',versao:1,registos:[],fotos:[],prints:[],notas:await todos('notas')})).notas.find(n=>n.id==='90');return[l.retirado,l.camisola,estaRetirado(pessoa('90'))]}),[true,9,true]);await sub(p,'Histórico');await p.getByRole('option',{name:'Época 2030/31'}).click();assert.match(await p.locator('.q-destaques').innerText(),/40\s*golos\s*Velho Goleador/);await sub(p,'Lendas');
  await p.evaluate(()=>{location.hash='#antigos'});await s.getByRole('link',{name:'Velho Goleador'}).click();assert.match(await p.innerText('dialog'),/110[\s\S]*jogos/i);assert.equal(await p.locator('dialog').getByText(/Registar|Ver perfil/).count(),0);
});

/* ---------- 0.143: troféus e classificações do save ---------- */
teste('troféus e classificações do save: aparecem no Clube, o que se registou à mão não se repete, e editar não perde a tabela',async p=>{
  await gravar(p,['1','2'].map(i=>est(i,{Jogador:'J'+i,Clube:'Meu','Posição':'M (C)'})));
  const tab={equipas:18,jogos:34,v:29,e:1,d:4,gm:84,gs:17,pontos:88},ep=(id,epoca,nome,lugar,x)=>({id,tipo:'epoca',epoca,nome,lugar,notas:'',quando:1,...x}),tr=(id,epoca,nome)=>({id,tipo:'trofeu',epoca,nome,lugar:null,notas:'',quando:1});
  const copia={app:'fmclubhub',versao:1,registos:[],fotos:[],notas:[],historia:[ep('e|2033|Liga','2033/34','Liga',1,{tabela:tab}),ep('e|2032|Liga','2032/33','Liga',4,{tabela:{...tab,pontos:60}}),
    tr('p|2033|Liga','2033/34','Liga'),tr('p|2033|Taça','2033/34','Taça'),tr('p|2032|Taça','2032/33','Taça'),{...tr('amao','2033/34','taca'),notas:'Que final!',quando:9}]};
  assert.equal(await p.evaluate(c=>{try{lerCopia(JSON.stringify({...c,historia:[{...c.historia[0],tabela:{pontos:'88'}}]}));return'passou'}catch{return'recusada'}},copia),'recusada');
  const importar=()=>p.evaluate(async c=>{const l=lerCopia(JSON.stringify(c));await gravar([],[],[],l.historia);location.hash='#clube';await mostrar()},copia);
  await importar();
  assert.deepEqual(await p.evaluate(()=>historia.filter(x=>x.tipo==='trofeu').map(x=>x.id).sort()),['amao','p|2032|Taça','p|2033|Liga']);
  assert.match(await p.locator('.cabeca').innerText(),/3[\s\S]*Troféus|Troféus[\s\S]*3/i);
  await p.locator('.registos-epocas>summary').click();assert.match(await p.locator('.registos-epocas').innerText(),/2033\/34[^]*Liga\s*Campeão · 1\.º lugar\s*88 pontos · 29V 1E 4D · 84-17/);
  const mudar=(id,campo,v)=>p.evaluate(async([id,campo,v])=>{editarHistoria(historia.find(x=>x.id===id));document.getElementById(campo).value=v;document.getElementById('formHistoria').requestSubmit();await new Promise(r=>setTimeout(r,300));return historia.find(x=>x.id===id)},[id,campo,v]);
  let x=await mudar('e|2033|Liga','hNotas','Festa');assert.equal(x.notas,'Festa');assert.equal(x.tabela.pontos,88);
  x=await mudar('e|2032|Liga','hLugar','5');assert.equal(x.lugar,5);assert.equal(x.tabela,undefined);
  // voltar a importar não desfaz o que se emendou
  await importar();assert.deepEqual(await p.evaluate(()=>['e|2033|Liga','e|2032|Liga'].map(id=>historia.find(x=>x.id===id)).map(x=>[x.notas,x.lugar])),[['Festa',1],['',5]]);
});

/* ---------- Primeira entrada ---------- */
teste('primeira entrada: diz onde arranjar o Sync, abre o Hoje uma vez com o que importa, e a sugestão de sucessor aceita-se num toque',async p=>{
  const raizP=p.url().split('#')[0];await p.goto(raizP+'#inicio');
  const sync=p.locator('#comecar .passos-sync');assert.equal(await sync.locator('a').getAttribute('href'),'FM-HUB-Sync-Windows.zip');assert.equal(await sync.locator('li').count(),3);
  await p.goto(raizP+'#dados');assert.equal(await p.locator('#doPC .passos-sync a').count(),1);
  const cab=['IDU','Jogador','Clube','Posição','Idade','Expira','Inf'],linha=(i,idade,expira,inf='-')=>[i,'J'+i,'Meu','PL (C)',idade,expira,inf];
  await importar(p,ficheiro('a.html',html(cab,linha('1','30','30/6/2035','Les'),linha('2','20','30/6/2039'),linha('3','19','30/6/2039'))),['2035-02-12']);
  await p.waitForSelector('#vHoje .chegada');assert.ok(await p.evaluate(()=>$('faixaClube').hidden),'a faixa espera pelas boas-vindas');
  const agora=await p.locator('.b-alerta .bloco-fila').textContent();assert.match(agora,/Contratos1 a acabar/);assert.equal(await p.locator('.b-lesao .bloco-lado').getAttribute('aria-label'),'Lesionados: 1');assert.match(await p.locator('.b-lesao .bloco-j').innerText(),/J1\s*lesionado/);
  await p.click('#navPlantel');await p.click('#navHoje');await p.waitForSelector('#vHoje:not([hidden]) .topo-hoje');assert.equal(await p.locator('.chegada').count(),0);assert.ok(await p.evaluate(()=>!$('faixaClube').hidden));
  // o Sync, aberto neste PC, chega por 127.0.0.1: a app aceita o endereço e recusa os de fora
  assert.ok(await p.evaluate(()=>!!enderecoPC('127.0.0.1:47124/abcdefghijkmnpqs')&&!enderecoPC('8.8.8.8:47124/abcdefghijkmnpqs')));
  // segunda importação: fica em Dados
  await importar(p,ficheiro('b.html',html(cab,linha('1','30','30/6/2035'))),['2035-03-12']);assert.equal(await p.evaluate(()=>location.hash),'#dados');
  await gravar(p,[['1','2035-03-12',{Clube:'Meu','Posição':'PL (C)',Idade:'30'}],['2','2035-03-12',{Clube:'Meu','Posição':'PL (C)',Idade:'20'}]]);
  await p.evaluate(async()=>{await gravar([],[],[],[{id:'t',tipo:'tactica',nome:'T',onze:[{pos:'PL-C',titular:'1'},...Array.from({length:10},()=>({pos:'GR-C'}))],quando:1}]);location.hash='#planeamento';await mostrar()});
  await p.locator('#vPlaneamento .relvado .peca').nth(0).click();await p.getByRole('button',{name:/^Aceitar sugestão/}).click();await p.waitForFunction(()=>notas.get('1')?.plano?.sucessor==='2');
});

/* ---------- 0.144: gráficos das finanças ---------- */
teste('finanças: resultado por época com o valor do jogo, cerca nas antigas, barras por mês e salários contra o orçamento',async p=>{
  // de Março de 2032 a Janeiro de 2035: 1 M€ por mês, e -3 M€ em Janeiro
  const l=Array.from({length:35},(_,i)=>{const d=new Date(Date.UTC(2032,i+3,0)).toISOString().slice(0,10),jan=d.slice(5,7)==='01';return{id:'f|'+d,tipo:'financas',data:d,quando:1,saldo:1e6*i,lucroMes:jan?-3e6:1e6,receitaMes:5e6,despesaMes:jan?8e6:4e6,gastoSalarial:1e6+i*1e4,orcSalarial:i<3?0:2e6}});
  const f=(data,x)=>({id:'f|'+data,tipo:'financas',data,quando:1,lucroMes:2e6,...x});
  l.push(f('2035-02-07',{lucroEpoca:9e6}),f('2035-02-12',{lucroMes:2.5e6,lucroEpoca:4.2e6,lucroUltima:-6.4e6}));
  await gravar(p,gente);await p.evaluate(async l=>{await gravar([],[],[],l);await mostrar();location.hash='#evolucao'},l);
  assert.deepEqual(await p.evaluate(()=>resultadoPorEpoca().map(x=>[x.ep,x.lucro,!!x.cerca])),[['2034/35',4.2e6,false],['2033/34',-6.4e6,false],['2032/33',8e6,true]]); // a de 2031/32 não tem os meses todos
  const s=p.locator('#vFinancas');await s.getByRole('button',{name:/Resultado da época/}).click();assert.match(await s.innerText(),/2034\/35\s*até 12 fev\. 2035\s*4,2 M€\s*2033\/34\s*−6,4 M€\s*2032\/33\s*≈ 8 M€/);
  await s.getByRole('button',{name:/Resultado do mês/}).click();const g=s.locator('svg.tempo').first();
  assert.deepEqual([await g.locator('rect.no').count(),await g.locator('rect.no.mau').count()],[36,3]); // dois registos em Fevereiro contam uma vez
  assert.equal(await g.locator('.alvo').last().getAttribute('aria-label'),'12 fev. 2035: 2\u00a0500\u00a0000 €');
  assert.deepEqual((await g.locator('text').allTextContents()).filter(x=>x.includes('/')),['34/35','33/34','32/33']);
  await sub(p,'Plantel e contratos');await gavetas(p);const sal=s.locator('section',{has:p.getByRole('heading',{name:'Salários no tempo'})});assert.match(await sal.innerText(),/Gasto 1,34 M€\s*Orçamento 2 M€/);
  await sal.locator('.alvo').last().click();assert.equal(await p.textContent('#balao'),'31 jan. 2035: Gasto 1\u00a0340\u00a0000 €\nOrçamento 2\u00a0000\u00a0000 €');
});

/* ---------- 0.145: lesões, prémios, características, camisola e tácticas do save; deslizar ---------- */
const printVazio=(id,x)=>({id,data:'2035-02-12',quando:1,posicoes:{},funcoes:[],dados:{},stats:[],carreira:[],...x});
teste('dados novos do save: lesão com datas, camisola, características e prémios; uma exportação mais recente manda na lesão',async p=>{
  await gravar(p,[est('1',{Jogador:'Um',Clube:'Meu','Posição':'M (C)'}),est('2',{Jogador:'Dois',Clube:'Meu','Posição':'M (C)',Inf:'Les'})]);
  const copia={app:'fmclubhub',versao:1,registos:[],fotos:[],notas:[],historia:[],prints:[
    printVazio('1',{camisola:9,posicoes:{'M-C':5,'MO-C':3},dados:{'Características':'Remata de Longe; mais 1 por identificar'},lesao:{nome:'entorse do tornozelo',desde:'2035-02-01',treino:'2035-02-20',volta:'2035-03-05'},
      premios:[[2033,'Jogador do Ano da Primeira Liga',1],[2034,'Jogador do Ano da Primeira Liga',1],[2034,'Bola de Ouro',1],[2032,'Troféu Kopa',3]]}),printVazio('2',{lesao:null})]};
  for(const mau of [{premios:[[2033,'X']]},{premios:[['2033','X',1]]},{lesao:{treino:'amanhã'}},{camisola:'9'}])
    assert.equal(await p.evaluate(c=>{try{lerCopia(JSON.stringify(c));return'passou'}catch{return'recusada'}},{...copia,prints:[printVazio('1',mau)]}),'recusada');
  await p.evaluate(async c=>{const l=lerCopia(JSON.stringify(c));await gravar([],[],[],l.historia,l.prints);location.hash='#j/1';await mostrar()},copia);
  assert.deepEqual(await p.evaluate(()=>['1','2'].map(i=>lesionado(jogadores.get(i)))),[true,false]);
  const cab=await p.locator('#vPerfil .cabeca').innerText();
  assert.match(cab,/Entorse do tornozelo · volta aos treinos a 20 fev\. 2035 · recuperado a 5 mar\. 2035/);assert.match(cab,/N\.º 9/);
  await noMenu(p,'Características');assert.match(await p.locator('dialog.folha-perfil .caracteristicas').innerText(),/Remata de Longe\s*E mais 1 que a app ainda não sabe nomear/);
  await p.locator('dialog.folha-perfil>.x-topo>button').click();await p.getByRole('button',{name:'Prémios individuais'}).evaluate(b=>b.click());const pr=await p.locator('.premios').innerText();
  assert.match(pr,/Bola de Ouro\s*2034[\s\S]*Jogador do Ano da Primeira Liga\s*2032\/33, 2033\/34\s*×2/);
  await noMenu(p,'Percurso completo');assert.match(await p.locator('dialog.folha-perfil .passaporte').innerText(),/Bola de Ouro 2034\s*Lida do save/);
  assert.deepEqual(await p.evaluate(()=>conquistas(jogadores.get('1')).bolas),['2034']);
  // uma exportação posterior sem "Les" vale mais do que o save antigo
  await gravar(p,[['1','2035-03-20',{Jogador:'Um',Clube:'Meu','Posição':'M (C)',Inf:''}]]);await p.evaluate(()=>mostrar());
  assert.equal(await p.evaluate(()=>lesionado(jogadores.get('1'))),false);
});
teste('características: a lista completa de um print não é trocada pela incompleta do save, mas a diferente é',async p=>{
  const f=(a,b)=>p.evaluate(([a,b])=>juntarPrint({data:'2035-02-01',dados:{'Características':a}},{data:'2035-02-12',dados:{'Características':b}}).dados['Características'],[a,b]);
  assert.equal(await f('Faz isto; Faz Aquilo','Faz aquilo; mais 1 por identificar'),'Faz isto; Faz Aquilo');
  assert.equal(await f('Faz isto','Faz isto; mais 1 por identificar'),'Faz isto; mais 1 por identificar');
  assert.equal(await f('Faz isto','Nenhuma'),'Nenhuma');
});
teste('tácticas do save: a feita na app com o mesmo nome vale mais, mexer faz uma cópia e as que saíram do save deixam de aparecer',async p=>{
  const t=(id,nome,quando,principal)=>({id,tipo:'tactica',nome,principal,quando,onze:pos4231.map(pos=>({pos}))});
  await gravar(p,gente);
  const por=l=>p.evaluate(async l=>{await gravar([],[],[],l);location.hash='#onze';await mostrar();return tacticas.map(x=>[x.id,x.principal])},l);
  assert.deepEqual(await por([t('s|Uma','Uma',10,true),t('s|Velha','Velha',5,false)]),[['s|Uma',true]]);
  assert.deepEqual(await por([t('m','uma',1,true),t('s|Uma','Uma',20,true),t('s|Outra','Outra',20,false)]),[['m',true],['s|Outra',false]]);
  await p.evaluate(()=>{oz.tactica='m';paginaOnze()});await p.getByRole('button',{name:'Usar a do save'}).click();await p.locator('dialog button',{hasText:'Usar a do save'}).click();
  await p.waitForFunction(()=>tacticas[0].id==='s|Uma');assert.match(await p.textContent('#vOnze'),/Lida do save/);
  await p.evaluate(()=>guardarTactica({...tacticas[0],mentalidade:'Minha'}));
  assert.deepEqual(await p.evaluate(()=>[tacticas.length,tacticas.find(x=>x.nome==='Uma').id.startsWith('tactica-'),oz.tactica===tacticas.find(x=>x.nome==='Uma').id]),[2,true,true]);
});
teste('deslizar para o lado muda de separador; na vertical, nas margens e no que já anda para o lado não',async p=>{
  await gravar(p,gente);await p.evaluate(()=>{location.hash='#hoje'});await p.waitForSelector('#vHoje:not([hidden])');
  const c=await p.context().newCDPSession(p),dedo=async(x1,y1,x2,y2)=>{
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x1,y:y1}]});
    for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x1+(x2-x1)*i/6,y:y1+(y2-y1)*i/6}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(180)};
  const onde=()=>p.evaluate(()=>location.hash);
  // nos quadrados: a faixa de factos e os blocos já andam para o lado, e o gesto é deles
  const q=await p.locator('#vHoje .atalhos-h').boundingBox(),y=q.y+q.height/2;await dedo(300,y,120,y+10);assert.equal(await onde(),'#alertas');
  await dedo(300,400,120,410);assert.equal(await onde(),'#mudancas');
  await dedo(100,400,280,410);assert.equal(await onde(),'#alertas');
  await dedo(300,600,200,300);await dedo(8,400,250,400);assert.equal(await onde(),'#alertas');
  // no perfil o gesto é do carrossel: muda de ecrã e não sai do jogador
  const id=gente[0][0];await p.evaluate(id=>{location.hash='#j/'+id},id);await p.waitForSelector('#vPerfil .carrossel.pronto');await p.waitForTimeout(100);
  // numa máquina lenta o carrossel ainda pode estar a mexer e o gesto perde-se: espera que pare, mede outra vez e, se nada mudou, repete
  const parado=()=>p.evaluate(async()=>{const c=document.querySelector('.carrossel'),ver=()=>c.scrollLeft+'|'+c.getBoundingClientRect().top;let a;do{a=ver();await new Promise(r=>setTimeout(r,200))}while(a!==ver())}),
    sep=()=>p.evaluate(()=>abaPerfil.nome),no_carrossel=async(x1,x2,chegou)=>{
      for(let n=0;n<3;n++){
        await parado();const y=await p.evaluate(()=>document.querySelector('.carrossel').getBoundingClientRect().top+40);
        await dedo(x1,y,x2,y+8);
        try{return await p.waitForFunction(chegou,null,{timeout:2500})}catch(e){if(n===2)throw e}
      }
    };
  await no_carrossel(320,60,()=>abaPerfil.nome!=='Geral');assert.match(await onde(),/^#j\//);
  await no_carrossel(60,320,()=>abaPerfil.nome==='Geral');assert.equal(await sep(),'Geral');assert.match(await onde(),/^#j\//);
});

teste('primeira utilização: ecrãs sem dados dizem o que falta e levam à atualização',async p=>{
  await gravar(p,[['1','2035-03-12',{}]]);await p.evaluate(()=>{location.hash='#hoje'});
  await p.locator('#vHoje .capa-vazia').getByRole('button',{name:'Atualizar dados'}).click();await p.waitForFunction(()=>location.hash==='#dados');
  await p.evaluate(()=>{location.hash='#financas'});await p.locator('#vFinancas').getByRole('button',{name:'Atualizar dados'}).click();await p.waitForFunction(()=>location.hash==='#dados');
});

teste('janelas: fecham por um X preso ao topo, mesmo depois de rolar',async p=>{
  await p.setViewportSize({width:390,height:500});await gravar(p,[['1','2035-03-12',{}]]);
  await p.evaluate(()=>{const d=el('dialog',{className:'pergunta'},el('h2',{textContent:'Teste'}),el('div',{style:'height:1500px'}),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()})));document.body.append(d);d.showModal();d.scrollTop=9999});
  const d=p.locator('dialog.pergunta[open]'),x=d.getByRole('button',{name:'Fechar'});
  assert.equal(await x.count(),1);const a=await x.boundingBox(),b=await d.boundingBox();
  assert(a.y-b.y<30&&b.x+b.width-a.x-a.width<30);
  await p.evaluate(()=>{window.ouvidos=[];tocarSom=q=>ouvidos.push(q)});await x.click();await p.waitForFunction(()=>ouvidos.length);
  assert.deepEqual(await p.evaluate(()=>ouvidos),['fechar']);assert.equal(await p.locator('dialog.pergunta[open]').count(),0);
  // o "Sair" da visita também passou a X e soa a fechar
  await p.evaluate(()=>{ouvidos.length=0;visitar()});await p.locator('aside.visita .x-fechar').click();await p.waitForFunction(()=>ouvidos.length);
  assert.deepEqual(await p.evaluate(()=>ouvidos),['fechar']);
});

teste('temas fora de época: escolhem-se nas Definições, ficam no aparelho e desligam-se de volta à data',async p=>{
  await gravar(p,[['1','2035-03-12',{}]]);await p.clock.setFixedTime(new Date('2028-09-15T12:00:00'));await p.evaluate(()=>{location.hash='#definicoes'});
  const caixa=p.locator('#dinamico .fora-epoca'),lista=caixa.locator('.escolha-fora'),chave=caixa.getByRole('switch');
  assert.equal(await lista.count(),0);await chave.click();await lista.waitFor();
  await caixa.locator('.nome-fora').click();assert.equal(await lista.count(),0);await caixa.locator('.nome-fora').click();
  await lista.getByRole('button',{name:'Halloween'}).click();await p.waitForFunction(()=>document.documentElement.dataset.epoca==='halloween');
  await p.reload();await p.waitForFunction(()=>document.documentElement.dataset.epoca==='halloween');
  await p.evaluate(()=>{location.hash='#definicoes'});await p.locator('#dinamico .fora-epoca').getByRole('switch').click();
  await p.waitForFunction(()=>!document.documentElement.dataset.epoca);
});
teste('em junho a app arranca (os Santos perguntam pelo país antes de tudo estar carregado)',async p=>{
  const erros=[];p.on('pageerror',e=>erros.push(e.message));await p.clock.setFixedTime(new Date('2028-06-10T12:00:00'));await p.reload();
  await p.waitForFunction(()=>typeof jogadores!=='undefined');await p.waitForTimeout(300);assert.deepEqual(erros,[]);
});

/* ---------- 0.146 ---------- */
teste('preço de uma compra: fica o mais alto entre o print e o save, sem mexer em empréstimos nem noutras épocas',async p=>{
  const f=(a,b)=>p.evaluate(([a,b])=>{const c=(data,l)=>({data,dados:{},carreira:l.map(([ano,equipa,info])=>({ano,equipa,info,jogos:1}))});return juntarPrint(c('2035-02-07',a),c('2035-02-12',b)).carreira.map(x=>x.info??null)},[a,b]);
  assert.deepEqual(await f([['2030/31','Meu','21,5M €'],['2029/30','Meu','5M €']],[['2030/31','Meu','19M €'],['2029/30','Meu',null]]),['21,5M €',null]);
  assert.deepEqual(await f([['2030/31','Meu','900m €'],['2028/29','Outro','9M €']],[['2030/31','Meu','1,5M €'],['2028/29','Outro','Empréstimo - 1M €']]),['1,5M €','Empréstimo - 1M €']);
});

/* ---------- 0.147: museu do clube ---------- */
teste('museu: um troféu por época em cada sala, finais perdidas à parte e a equipa da época ao tocar',async p=>{
  await gravar(p,['1','2','3'].map(i=>est(i,{Jogador:'J'+i})));
  const reg=(id,tipo,epoca,nome,x)=>({id,tipo,epoca,nome,lugar:null,notas:'',quando:1,...x}),tab={v:29,e:1,d:4,gm:84,gs:17,pontos:88};
  await p.evaluate(async([h,l])=>{await gravar([],[],[],h,l);location.hash='#clube';await mostrar()},[[reg('a','trofeu','2033/34','Liga Nacional'),reg('b','trofeu','2032/33','Liga Nacional'),reg('c','trofeu','2033/34','Taça do País'),
    reg('d','epoca','2033/34','Liga Nacional',{lugar:1,tabela:tab}),reg('e','epoca','2032/33','Liga Nacional',{lugar:2}),reg('f','epoca','2031/32','Taça do País',{lugar:2,notas:'Final perdida'})],
    ['1','2','3'].map(i=>printVazio(i,{carreira:[{ano:'2033/34',equipa:'Meu',jogos:10*i,golos:+i}],oficiais:[{ano:'2033/34',equipa:'Meu',jogos:10*i,golos:+i,assist:0}]}))]);
  await museu(p);const m=p.locator('#vLegado');
  assert.deepEqual(await m.locator('.sala h2').allTextContents(),['Competições nacionais','Finais perdidas']);
  // um 2.º lugar no campeonato não é uma final; sem saber o país e a divisão, nada fica a tracejado
  assert.deepEqual(await m.locator('button.peca-m').evaluateAll(l=>l.map(x=>x.ariaLabel)),['Liga Nacional, ganho 2 vezes, 2 seguidas','Taça do País, ganho 1 vez','Taça do País, 2031/32']);
  assert.equal(await m.locator('.por-ganhar').count(),0);
  assert.match(await m.innerText(),/A melhor época\s*2033\/34\s*Liga Nacional, Taça do País\s*2 troféus/);assert.match(await m.innerText(),/J1\s*1 época com troféus\s*2 troféus/);
  await m.getByRole('button',{name:'Sequência atual: 2'}).click();assert.equal(await p.locator('dialog h2').last().innerText(),'Sequência atual: 2');
  assert.deepEqual(await p.locator('.anos-t button').allTextContents(),['2033/34','2032/33']);await p.locator('dialog').last().getByRole('button',{name:'Fechar'}).click();
  // a chama apaga-se quando a sequência já se partiu
  assert.deepEqual(await p.evaluate(()=>{const g=[{tipo:'trofeu',epoca:'2032/33',nome:'Taça X'},{tipo:'trofeu',epoca:'2033/34',nome:'Taça X'}],antes=historia,data=ultimaData,
    ver=(d,extra=[])=>{ultimaData=d;historia=[...g,...extra];return sequencia(g).length},final={tipo:'epoca',epoca:'2034/35',nome:'Taça X',lugar:2};
    const r=[ver('2035-03-01'),ver('2035-03-01',[final]),ver('2035-09-01')];historia=antes;ultimaData=data;return r}),[2,0,0]);
  await m.locator('button.peca-m').first().click();assert.deepEqual(await p.locator('.anos-t button').allTextContents(),['2033/34','2032/33']);
  await p.locator('.anos-t button').first().click();const t=await p.locator('dialog').last().innerText();
  assert.match(t,/Conquistada em 2033\/34\s*88 pontos · 29V 1E 4D · 84-17\s*Na mesma época: Taça do País\s*3\s*golos\s*J3/);assert.match(t,/J3\s*30 jogos[\s\S]*J2\s*20 jogos[\s\S]*J1\s*10 jogos/);
  await p.locator('dialog').last().getByRole('button',{name:'Fechar'}).click();await p.locator('dialog').getByRole('button',{name:'Fechar'}).click();await p.waitForFunction(()=>!document.querySelector('dialog'));
  // o troféu na linha do tempo leva ao museu; com a divisão conhecida, aparece o que falta ganhar nela
  await sub(p,'Histórico');await p.getByRole('button',{name:/^Ver os troféus de 2033\/34/}).click();assert.equal(await p.locator('.todas-tacas button').count(),2);
  await p.getByRole('button',{name:'Taça do País: ver no museu'}).click();await p.waitForSelector('.peca-m.destaque[aria-label^="Taça do País"]');
  await p.evaluate(async()=>{await gravar([],[],[],[{id:'g',tipo:'epoca',epoca:'2034/35',nome:'Liga 3',lugar:4,notas:'',quando:1}]);await mostrar()});
  assert.deepEqual(await m.locator('.por-ganhar strong').allTextContents(),['Liga 3','Taça de Portugal']);
  await p.evaluate(async()=>{await gravar([],[],[],[{id:'h',tipo:'epoca',epoca:'2035/36',nome:'Primeira Liga Portuguesa',lugar:4,notas:'',quando:1}]);await mostrar()});
  assert.deepEqual(await m.locator('.por-ganhar strong').allTextContents(),['Primeira Liga','Taça de Portugal','Taça da Liga','Supertaça','Liga dos Campeões','Liga Europa','Liga Conferência','Supertaça Europeia']);
  await sub(p,'Lendas');assert.ok(await p.locator('#vLegado').evaluate(x=>x.childElementCount>0));
});

/* ---------- 0.148: simulador de transferências ---------- */
teste('simulador: vendas, compras e renovações mudam orçamento, salários e posições; o que falta fica fora e os dados não mudam',async p=>{
  await gravar(p,['1','2','3'].map(i=>est(i,{Jogador:'J'+i,'Valor Estimado':'10M €','Salário':'20.000 € p/s','Posição':'PL (C)'})));
  await p.evaluate(async pos=>{await gravar([],[],[],[{id:'f',tipo:'financas',data:'2035-02-12',quando:1,saldo:-5e6,orcTransf:2e6,orcSalarial:100000,gastoSalarial:90000},
    {id:'t',tipo:'tactica',nome:'T',principal:true,quando:1,onze:pos.map((pos,i)=>({pos,...i===10?{titular:'1'}:{}}))}]);location.hash='#simulador';await mostrar()},pos4231);
  const antes=await p.evaluate(async()=>JSON.stringify([await todos('registos'),contas]));
  await p.getByRole('button',{name:'Criar um plano'}).click();const c=n=>p.locator(`[data-campo="${n}"]`),plano=()=>p.evaluate(()=>{const r=contasDoPlano(cenarios[0]);return[r.orc,r.gasto,r.folga,r.saldo,r.falta.length]});
  await c('+saida').selectOption('1');await c('saidas0valor').waitFor();assert.deepEqual(await plano(),[12e6,70000,30000,5e6,0]);
  // a direcção fica com metade das vendas
  await c('volta').fill('50');await c('volta').press('Tab');await p.waitForFunction(()=>contasDoPlano(cenarios[0]).orc===7e6);
  await c('+entrada').fill('Reforço');await p.getByLabel('Posição de quem entra').selectOption('PL-C');await p.getByRole('button',{name:'Juntar entrada'}).click();await c('entradas0valor').waitFor();
  assert.equal((await plano())[4],2);assert.match(await p.innerText('.resultado-plano'),/fora das contas: o preço de Reforço; o salário de Reforço/);
  await c('entradas0valor').fill('4,5M');await c('entradas0valor').press('Tab');await p.waitForFunction(()=>cenarios[0].entradas[0].valor===4.5e6);
  await c('entradas0salario').fill('35k');await c('entradas0salario').press('Tab');await p.waitForFunction(()=>cenarios[0].entradas[0].salario===35000);
  await c('+renovacao').selectOption('2');await c('renovacoes0salario').fill('30.000');await c('renovacoes0salario').press('Tab');await p.waitForFunction(()=>cenarios[0].renovacoes[0].salario===30000);
  assert.deepEqual(await plano(),[2.5e6,115000,-15000,5e5,0]);
  const t=await p.innerText('#vSimulador');assert.match(t,/Acima do orçamento em 15.000 € por semana/);assert.match(t,/Ficas sem titular em T: J1 \(PL\)/);assert.equal(await p.evaluate(()=>cobertura(tacticas[0],'PL-C',new Set(['1'])).q),2);
  await p.getByRole('button',{name:'Duplicar'}).click();await p.waitForFunction(()=>cenarios.length===2);assert.match(await p.innerText('#vSimulador'),/Planos lado a lado[\s\S]*Plano 1\s*Plano 2/);
  assert.equal(await p.evaluate(async()=>JSON.stringify([await todos('registos'),contas])),antes);
  await p.getByRole('button',{name:'Apagar'}).click();await p.locator('dialog').getByRole('button',{name:'Apagar'}).click();await p.waitForFunction(()=>cenarios.length===1);
  // vai na cópia, e uma mal feita é recusada
  const copia=x=>p.evaluate(x=>{try{lerCopia(JSON.stringify({app:'fmclubhub',versao:1,registos:[],fotos:[],historia:[{...cenarios[0],...x}]}));return'passou'}catch{return'recusada'}},x);
  assert.deepEqual([await copia({}),await copia({volta:200}),await copia({saidas:[{id:1}]}),await copia({entradas:[{nome:'A',pos:'X'}]})],['passou','recusada','recusada','recusada']);
  // quem já saiu do plantel deixa de contar
  await gravar(p,[['2','2035-07-01',{Jogador:'J2',Clube:'Meu'}]]);assert.equal(await p.evaluate(()=>contasDoPlano(cenarios[0]).vendas),0);
});

/* ---------- 0.149: plano do plantel ---------- */
teste('planeamento: campo por época, sucessor do perfil, contratos nas Finanças com aviso, decisões e Simulador',async p=>{
  const j=(i,x)=>est(i,{Jogador:'J'+i,'Posição':'PL (C)','Valor Estimado':'10M €',...x});
  await gravar(p,[j('1',{Idade:'30',Expira:'30/6/2035'}),j('2',{Idade:'20',Expira:'30/6/2040'}),j('3',{Idade:'19',Expira:'30/6/2035'}),j('4',{Idade:'33',Expira:'30/6/2040'})]);
  await p.evaluate(async pos=>{await gravar([],[],[{id:'1',texto:'nota',quando:1,plano:{sucessor:'3'}}],[{id:'t',tipo:'tactica',nome:'T',principal:true,quando:1,onze:pos.map((pos,i)=>({pos,...i===10?{titular:'1'}:{}}))}]);location.hash='#planeamento';await mostrar()},pos4231);
  const nomes=n=>p.evaluate(n=>planoDaEpoca(n).lugares[10].lista.map(a=>a.alvo?a.alvo.nome:a.j.id),n);
  assert.deepEqual((await nomes(0)).slice(0,2),['1','3']);
  assert.deepEqual((await nomes(1)).sort(),['2','4']);
  const v=p.locator('#vPlaneamento');assert.equal(await v.locator('.relvado .peca').count(),11);
  assert.match(await v.innerText(),/Acabam contrato esta época \(2\)/);
  assert.match(await p.getAttribute('#navFinancas','aria-label'),/1 contrato a expirar/); // o do júnior não conta na barra
  await v.getByRole('button',{name:'2035/36'}).click();assert.match(await v.innerText(),/Saem \(2\)[^]*fim de contrato/);
  await v.getByRole('button',{name:'2034/35'}).click();await v.locator('.relvado .peca').nth(10).click();
  const d=p.locator('dialog.pl-folha');await d.getByRole('button',{name:'Subir J3'}).click();await p.waitForFunction(()=>defs.planeamento);
  assert.equal((await nomes(0))[0],'3');await d.getByRole('button',{name:'Voltar à sugestão'}).click();await p.waitForFunction(()=>!defs.planeamento['10|PL-C']);assert.equal((await nomes(0))[0],'1');
  assert.equal(await d.getByLabel('O que fazer com J1').count(),0);await d.getByRole('button',{name:'Fechar'}).click();
  await p.evaluate(()=>{location.hash='#contratos'});const k=p.locator('#vFinancas');await k.locator('section').first().waitFor();
  assert.match(await k.innerText(),/Contratos a acabar[^]*A acabar\s*2[^]*J1/);assert.equal(await k.locator('select').count(),0);
  await p.evaluate(()=>{location.hash='#j/3'});await noMenu(p,'Planeamento');assert.match(await p.locator('.planeamento').innerText(),/Ver no Planeamento/);
  assert.deepEqual(await p.evaluate(()=>[{estado:1},{estado:'sair'}].map(plano=>{try{lerCopia(JSON.stringify({app:'fmclubhub',versao:1,registos:[],fotos:[],notas:[{id:'1',texto:'',plano}]}));return'passou'}catch{return'recusada'}})),['recusada','passou']);
  assert.deepEqual(await p.evaluate(()=>[{a:'x'},{a:['1']}].map(planeamento=>{try{lerCopia(JSON.stringify({app:'fmclubhub',versao:1,registos:[],fotos:[],historia:[{id:'definicoes',tipo:'definicoes',planeamento,quando:1}]}));return'passou'}catch{return'recusada'}})),['recusada','passou']);
});
teste('planeamento: a barra e o ecrã cabem num telemóvel estreito',async p=>{
  await gravar(p,[['1','2035-03-12',{'Posição':'PL (C)',Idade:'22'}]]);
  for(const w of [360,390]){
    await p.setViewportSize({width:w,height:800});
    for(const h of ['plantel','planeamento','reforcos','salarios','transferencias','financas','hoje']){await p.evaluate(h=>{location.hash='#'+h},h);await p.waitForFunction(h=>document.body.dataset.vista===h,h);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0,h+' a '+w);}
  }
});
teste('planeamento: empréstimos regressam ou acabam, e um alvo junta-se ao plano da época seguinte',async p=>{
  const j=(i,x)=>est(i,{Jogador:'J'+i,'Posição':'PL (C)',Idade:'22',Expira:'30/6/2040',...x});
  await gravar(p,[j('1',{}),j('2',{}),j('3',{}),j('4',{Clube:'Outro','Fim do empréstimo':'30/6/2035','Emprestado a':'Outro'})]);
  await p.evaluate(async()=>{clubeBase='Nós';await gravar([],[],[],[{id:'alvo-x',tipo:'alvo',nome:'Reforço',pos:'PL-C',idade:25,clube:'Rival',valor:null,salario:null,estado:'acompanhar',lista:'',nota:'',criado:''}]);location.hash='#planeamento';await mostrar();clubeBase='Nós'});
  const fora=await p.evaluate(()=>{clubeBase='Nós';return[0,1].map(n=>[foraEm(jogadores.get('4'),n),foraEm({id:'9',campos:{Clube:'Nós','Emprestado a':'Nós','Fim do empréstimo':'30/6/2035',Expira:'30/6/2040'}},n)])});
  assert.deepEqual(fora,[['emprestado',''],['','acaba o empréstimo']]);
  const v=p.locator('#vPlaneamento');await v.locator('.relvado .peca').nth(10).click();
  await p.locator('dialog.pl-folha').getByRole('button',{name:'Juntar ao plano: Reforço'}).click();await p.waitForFunction(()=>alvos[0].estado==='proposta');
  await p.locator('dialog.pl-folha').getByRole('button',{name:'Tirar do plano: Reforço'}).waitFor();
  assert.equal(await p.evaluate(()=>planoDaEpoca(1).lugares.flatMap(l=>l.lista).filter(a=>a.alvo).length),1);
});

teste('onze: nas épocas seguintes o titular que sai deixa o lugar vago, até haver sucessor, e o onze partilha-se',async p=>{
  await gravar(p,plantel.map(([id,d,c])=>[id,d,{...c,Expira:id==='11'?'30/6/2035':'30/6/2040'}]));await comTactica(p,{10:{titular:'11'}});
  await p.click('#vOnze [data-cx=epoca]');await p.getByRole('button',{name:'2035/36'}).click();const v=p.locator('#vPlaneamento');await v.locator('.relvado').waitFor();
  assert.match(await v.innerText(),/Vais perder 1 titular: .*fim de contrato/);assert.equal(await v.locator('.peca.vaga').count(),1);
  assert.ok(await p.evaluate(()=>{const l=planoDaEpoca(1).lugares[10];return l.perdido.j.id==='11'&&l.lista.length>0}));
  await v.locator('.peca.vaga').click();await p.locator('dialog.pl-folha').getByRole('button',{name:/^Pôr .* como primeira escolha$/}).first().click();
  await p.waitForFunction(()=>!planoDaEpoca(1).lugares[10].perdido);assert.equal(await p.evaluate(()=>planoDaEpoca(0).lugares[10].lista[0].j.id),'11');
  await p.locator('dialog.pl-folha').getByRole('button',{name:'Deixar vago'}).click();await p.waitForFunction(()=>planoDaEpoca(1).lugares[10].perdido);
  await p.locator('dialog.pl-folha').getByRole('button',{name:'Fechar'}).click();
  await v.getByRole('button',{name:'Partilhar o onze'}).click();await p.waitForSelector('dialog.mostra img[src^=blob]');
});

/* ---------- 0.150: alvos ---------- */
teste('alvos: escrever, corrigir, filtrar, mudar o estado e levar para o Simulador, sem entrar no plantel',async p=>{
  await gravar(p,[est('1',{Jogador:'Titular','Posição':'PL (C)'}),est('2',{Jogador:'Ja Chegou','Posição':'M (C)'})]);await p.evaluate(()=>{location.hash='#alvos'});
  const v=p.locator('#vAlvos'),d=p.locator('dialog');await v.getByRole('button',{name:'Novo alvo'}).click();
  await d.getByLabel('Preço que esperas pagar').fill('muito');await d.getByRole('button',{name:'Guardar'}).click();await d.getByText('Falta o nome').waitFor();
  await d.getByLabel('Nome').fill('Craque');await d.getByRole('button',{name:'Guardar'}).click();await d.getByText('Não percebi o preço').waitFor();
  await d.getByLabel('Preço que esperas pagar').fill('12,5M');await d.getByLabel('Salário por semana').fill('50.000');await d.getByLabel('Posição').selectOption('PL-C');await d.getByLabel('Idade').fill('19');await d.getByLabel('Lista (opcional)').fill('Verão');await d.getByRole('button',{name:'Guardar',exact:true}).click();
  await p.waitForFunction(()=>alvos.length===1);assert.deepEqual(await p.evaluate(()=>[alvos[0].valor,alvos[0].salario,alvos[0].idade,alvos[0].estado,jogadores.size]),[12.5e6,50000,19,'acompanhar',2]);
  assert.match(await v.innerText(),/Craque\s*PL · 19 anos\s*12,5 M€/);
  const ficha=p.locator('dialog.pl-folha');await v.getByRole('button',{name:'Ficha de Craque'}).click();assert.match(await ficha.innerText(),/PL · 19 anos · Verão[\s\S]*12,5 M€ · 50.000 € por semana[\s\S]*Tens em PL: Titular/);await ficha.getByRole('button',{name:'Fechar'}).click();
  await p.evaluate(()=>guardarAlvo({id:'a2',tipo:'alvo',nome:'Ja Chegou',pos:'M-C',estado:'prioritario'}));assert.match(await v.innerText(),/Ja Chegou[^]*Já está no plantel/);
  await v.getByRole('button',{name:'Filtrar'}).click();await v.getByLabel('Lista').selectOption('Verão');assert.equal(await v.locator('.obs-linha').count(),1);
  await v.getByRole('button',{name:'Ficha de Craque'}).click();await ficha.getByLabel('Estado de Craque').selectOption('proposta');await p.waitForFunction(()=>alvos.find(x=>x.nome==='Craque').estado==='proposta');
  await ficha.getByRole('button',{name:'Simulador →'}).click();await p.waitForFunction(()=>cenarios[0]?.entradas.length===1);assert.deepEqual(await p.evaluate(()=>cenarios[0].entradas),[{nome:'Craque',pos:'PL-C',valor:12.5e6,salario:50000,idade:19}]);
  assert.deepEqual(await p.evaluate(()=>[{},{pos:'X'},{valor:'1'}].map(x=>{try{lerCopia(JSON.stringify({app:'fmclubhub',versao:1,registos:[],fotos:[],historia:[{...alvos[0],...x}]}));return'passou'}catch{return'recusada'}})),['passou','recusada','recusada']);
});

/* ---------- 0.151: relatório entre datas, caderno e fecho da época ---------- */
teste('o que mudou: compara desde a data escolhida e por equipa',async p=>{
  const r=(i,data,v,x={})=>[i,data,{Jogador:'J'+i,Clube:'Meu',Equipa:'A','Posição':'PL (C)',Idade:'25','Valor Estimado':v+'M €',...x}];
  await gravar(p,[r('1','2034-09-01',5),r('1','2034-12-01',8),r('1','2035-02-01',9),r('2','2034-12-01',4),r('2','2035-02-01',3)]);await p.evaluate(()=>{location.hash='#mudancas'});
  const v=p.locator('#vMudancas'),s=v.locator('section',{has:p.getByRole('heading',{name:'O que mudou'})});assert.match(await s.innerText(),/8 M€ → 9 M€[^]*4 M€ → 3 M€/);
  await s.getByLabel('Desde').selectOption('2034-09-01');const t=await s.innerText();assert.match(t,/Valor estimado \(1\)[^]*1 set\. 2034 → 1 fev\. 2035[^]*5 M€ → 9 M€/);assert.doesNotMatch(t,/4 M€ → 3/);assert.match(t,/Novos nos dados \(1\)[^]*J2/);
  await p.evaluate(()=>{mudouDesde='2034-12-01';paginaMudancas()});assert.match(await s.innerText(),/8 M€ → 9 M€[^]*4 M€ → 3 M€/);
});
teste('caderno: prioridade, estado, alvo, filtro e pesquisa nas decisões',async p=>{
  await gravar(p,[est('1',{Jogador:'Um'})]);
  await p.evaluate(async()=>{const d=(i,x)=>({id:'d'+i,tipo:'decisao',texto:'Tarefa '+i,criada:'2035-02-01',feita:'',jogador:'',prazo:'',quando:1,...x});await gravar([],[],[],[{id:'a1',tipo:'alvo',nome:'Craque',pos:'PL-C',estado:'acompanhar',quando:1},d(1),d(2),d(3),d(4,{estado:'analisar'}),d(5,{jogador:'a1'})]);location.hash='#alertas';await mostrar()});
  const s=p.locator('.decisoes'),d=p.locator('dialog');assert.match(await s.innerText(),/Tarefa 5\s*Alvo: Craque/);
  await s.getByRole('button',{name:'Editar: Tarefa 3'}).click();await d.getByLabel('Estado').selectOption('decidido');await d.getByLabel('Prioritária').check();await d.getByRole('button',{name:'Guardar',exact:true}).click();
  await p.waitForFunction(()=>decisoes.find(x=>x.id==='d3').prioridade);assert.match(await s.locator('li').first().innerText(),/Tarefa 3\s*Prioritária · Decidido, falta fazer no FM/);
  await s.getByLabel('Mostrar tarefas',{exact:true}).selectOption('analisar');assert.equal(await s.locator('li').count(),1);await s.getByLabel('Mostrar tarefas',{exact:true}).selectOption('');
  await s.getByLabel('Pesquisar tarefas').fill('craque');assert.equal(await s.locator('li').count(),1);assert.match(await s.innerText(),/Tarefas \(5\)/);
});
teste('fecho da época: junta o que há, diz o que falta e avisa em Maio',async p=>{
  const at=v=>Object.fromEntries('Fnl|Rem Lo|SB|Cmp|Téc|Pri'.split('|').map(k=>[k,String(v)])),r=(i,data,x)=>[i,data,{Jogador:'J'+i,Clube:'Meu',Equipa:'A','Posição':'PL (C)',Idade:'25',...x}];
  await gravar(p,[r('1','2034-09-01',{...at(10),'Valor Estimado':'5M €'}),r('1','2035-05-20',{...at(11),'Valor Estimado':'9M €'}),r('2','2035-05-20',{'Data Nasc.':'1/3/2015 (20 anos)'}),r('3','2035-05-20',{'Data Nasc.':'1/3/2015 (20 anos)'}),r('4','2035-05-20',{})]);
  const e=(ano,jogos,golos)=>({ano,equipa:'Meu',jogos,golos,assist:0,nota:7}),o=(id,...l)=>({id,data:'2035-05-20',quando:1,dados:{},oficiais:l});
  await p.evaluate(async l=>{await gravar([],[],[],[{id:'t1',tipo:'transferencia',data:'2034-08-01',sentido:'entrada',nome:'J4',clube:'Y',valor:'3M €',quando:1},{id:'c',tipo:'trofeu',nome:'Taça A',epoca:'2034/35',notas:'',quando:1}],l);location.hash='#hoje';await mostrar()},[o('1',e('34/35',30,20)),o('2',e('33/34',20,1),e('34/35',35,2)),o('3',e('34/35',25,1)),o('4',e('34/35',12,0))]);
  await p.getByRole('link',{name:/Fim de época/}).click();await p.getByRole('button',{name:'Ver o fecho'}).click();const d=p.locator('dialog'),t=await d.innerText();
  assert.match(t,/Época 2034\/35\s*Provisório, com dados até 20 maio 2035/);assert.match(t,/Taça A\s*Troféu/);assert.match(t,/J1\s*20 golos/);assert.match(t,/Revelação\s*J\s*J3\s*Média de 7,00 na primeira época no clube\s*25 jogos/);
  assert.match(t,/Quem mais evoluiu\s*J\s*J1\s*▲6/);assert.match(t,/5 M€ → 9 M€\s*\+4 M€/);assert.match(t,/J4\s*Y · 3 M€\s*12 jogos/);assert.match(t,/Ainda falta nos dados: a classificação; as contas\./);assert.doesNotMatch(t,/undefined|null|NaN|false/);
  await d.getByRole('button',{name:'Fechar'}).click();await gravar(p,[r('1','2035-08-20',{})]);await p.evaluate(()=>{location.hash='#plantel';location.hash='#hoje'});assert.equal(await p.getByRole('link',{name:/Fim de época/}).count(),0);
  assert.equal(await p.evaluate(()=>dadosFecho(2034).decorre),false);
  // a meio da época não há Wrapped em Épocas
  await p.evaluate(()=>{location.hash='#epocas'});await p.locator('#vLegado .linha-epocas').waitFor();assert.ok(await p.locator('.botao-wrapped').isHidden());
});
teste('Wrapped: o último ecrã compara com a época anterior',async p=>{
  const linha=(ano,golos)=>({ano,equipa:'Meu',jogos:20,golos,assist:1,nota:7}),tab=(v,gs)=>({equipas:18,jogos:34,v,e:4,d:30-v,gm:60,gs,pontos:v*3+4});
  await p.evaluate(async([l,h])=>{await gravar(['1','2','3'].map(id=>({id,data:'2035-07-01',campos:{IDU:id,Jogador:'J'+id,Idade:'24',Clube:'Meu',Equipa:'A','Posição':'M (C)'}})),[],[],h,l);await mostrar()},
    [['1','2','3'].map(id=>({id,data:'2035-07-01',quando:1,carreira:[linha('33/34',9),linha('34/35',5)],posicoes:{},dados:{}})),
     [['2033/34',2,20,30],['2034/35',1,25,35]].map(([epoca,lugar,v,gs])=>({id:'e|'+epoca,tipo:'epoca',epoca,nome:'Primeira Liga',lugar,quando:1,tabela:tab(v,gs)}))]);
  const t=await p.evaluate(()=>{abrirWrapped(2034);const n=ecrasWrapped(2034).map(e=>e.nome);for(let i=1;i<n.length;i++)document.querySelector('dialog.wrapped').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
    const d=document.querySelector('dialog.wrapped');return{n:n.at(-1),ecra:d.dataset.ecra,texto:d.querySelector('.wr-meio').innerText,ok:[...d.querySelectorAll('b.ok')].map(x=>x.textContent),mau:[...d.querySelectorAll('b.mau')].map(x=>x.textContent)}});
  assert.equal(t.n,'comparacao');assert.equal(t.ecra,'comparacao');assert.match(t.texto,/2033\/34\s+2034\/35[^]*Lugar na liga\s+2\.º\s+1\.º/);
  assert.deepEqual(t.ok,['1.º','79','25']);assert.deepEqual(t.mau,['35','5']);
});
teste('Wrapped: só depois de a época acabar, primeiro o aviso ao entrar na save e depois em Épocas',async p=>{
  const at={Idade:'24',Clube:'Meu',Equipa:'A','Posição':'M (C)'},linha=ano=>({ano,equipa:'Meu',jogos:20,golos:3,assist:1,nota:7});
  await p.evaluate(()=>localStorage.setItem('teste.wrapped','1'));
  const chega=data=>p.evaluate(async([data,at,l])=>{await gravar(['1','2','3'].map(id=>({id,data,campos:{IDU:id,Jogador:'J'+id,...at}})),[],[],[],l.map(x=>({...x,data})));await mostrar()},
    [data,at,['1','2','3'].map(id=>({id,quando:Date.now(),carreira:[linha('34/35')],posicoes:{},dados:{}}))]);
  const ir=h=>p.evaluate(h=>{location.hash=h},h),a=p.locator('dialog.aviso-wrapped'),botao=p.locator('.botao-wrapped'),w=p.locator('dialog.wrapped');
  const nada=async()=>{await ir('#epocas');await p.locator('#vLegado .linha-epocas').waitFor();await p.waitForTimeout(200);assert.equal(await a.count(),0);assert.ok(await botao.isHidden())};
  await chega('2035-06-30');await nada();
  // no menu inicial não há aviso: só depois de entrar na save
  await ir('#inicio');await chega('2035-07-01');await p.waitForTimeout(200);assert.equal(await a.count(),0);
  await ir('#hoje');await a.waitFor();assert.match(await a.innerText(),/Wrapped de 2034\/35[^]*1 de agosto de 2035/);
  await a.getByRole('button',{name:'Agora não'}).click();await ir('#epocas');
  await p.getByRole('button',{name:'Ver o Wrapped de 2034/35'}).click();assert.match(await w.innerText(),/A tua época[^]*2034\/35/);
  const nomes=await p.evaluate(()=>ecrasWrapped(2034).map(e=>e.nome));assert.equal(nomes.at(-1),'resumo');assert.ok(nomes.includes('figura'),nomes.join()); // sem época anterior não há comparação
  for(const n of nomes.slice(1)){await p.keyboard.press('ArrowRight');assert.equal(await w.getAttribute('data-ecra'),n)}
  await w.locator('.wr-imagem[src^="blob:"]').waitFor();await p.keyboard.press('ArrowLeft');assert.equal(await w.getAttribute('data-ecra'),nomes.at(-2));
  await w.getByRole('button',{name:'Fechar'}).click();await w.waitFor({state:'detached'});
  await ir('#inicio');await ir('#hoje');await p.waitForTimeout(200);assert.equal(await a.count(),0);
  // a 1 de agosto ainda está; no dia seguinte já não
  await chega('2035-08-01');await ir('#epocas');await botao.waitFor();
  await chega('2035-08-02');await nada();
});

teste('valor estimado: um número dentro do intervalo da exportação não é uma mudança',async p=>{
  assert.deepEqual(await p.evaluate(()=>[['41M\u00a0€ - 49M\u00a0€','47M €'],['41M € - 49M €','60M €'],['41M € - 49M €','44M € - 54M €'],['31M €','30,5M €'],['120M €','94M €'],['47M €','41M € - 49M €'],['300m € - 475m €','1M €']].map(([a,b])=>valorMudou(a,b))),[false,true,true,false,true,false,true]);
});

teste('simulador: planos lado a lado também mostram quantos ficam, a idade média e as posições com falhas',async p=>{
  await gravar(p,[est('1',{Jogador:'Um',Idade:'30','Posição':'PL (C)'}),est('2',{Jogador:'Dois',Idade:'26','Posição':'PL (C)'})]);
  await p.evaluate(async pos=>{const c=(id,nome,x)=>({id,tipo:'cenario',nome,volta:100,saidas:[],entradas:[],renovacoes:[],quando:1,...x});await gravar([],[],[],[{id:'t',tipo:'tactica',nome:'T',principal:true,quando:1,onze:pos.map(pos=>({pos}))},c('a','A',{saidas:[{id:'1',valor:1,poupa:100},{id:'2',valor:1,poupa:100}]}),c('b','B',{saidas:[{id:'1',valor:1,poupa:100}],entradas:[{nome:'X',pos:'PL-C',valor:1,salario:1,idade:18},{nome:'Y',pos:'PL-C',valor:1,salario:1}]})]);location.hash='#simulador';await mostrar()},pos4231);
  const s=p.locator('#vSimulador section',{has:p.getByRole('heading',{name:'Planos lado a lado'})}),l=async n=>(await s.locator('tr',{hasText:n}).locator('td').allInnerTexts()).map(x=>x.trim());
  assert.deepEqual(await l('Equipa A'),['2','0','3']);assert.deepEqual(await l('Idade média'),['28,0','-','22,0']);const v=await l('sem ninguém');assert.equal(+v[1],+v[0]+1);assert.equal(v[2],v[0]);assert.match(await s.innerText(),/Quem entra sem idade/);
});

/* ---------- 0.154: listas preferenciais do FM ---------- */
teste('alvos: as listas do FM filtram-se, passam a alvo, seguem o save e saem quando saem do jogo',async p=>{
  await gravar(p,[est('1',{Jogador:'Meu','Posição':'PL (C)'})]);
  const o=(i,nome,x={})=>({id:'o|'+i,tipo:'observado',idJogador:i,nome,nascimento:'2015-03-01',nac:'POR',posicao:'M/MO (C)',clube:'Rival',expira:'2037-06-30',valor:'10M €',listas:[['Jovens','2034-01-01']],data:'2035-02-12',quando:5,...x});
  const por=l=>p.evaluate(async l=>{await gravar([],[],[],l);await mostrar()},l);
  await por([o('7','Craque'),o('8','Veterano',{nascimento:'2005-03-01',posicao:'PL (C)',valor:null,expira:null,listas:[['','2034-01-01']]}),o('1','Meu',{valor:'50M €'}),o('9','Saiu',{quando:4})]);
  await p.evaluate(()=>{location.hash='#alvos'});const v=p.locator('#vAlvos'),t=()=>v.innerText();
  assert.match(await t(),/Das tuas listas do FM \(3\)[^]*Craque\s*M\/MO \(C\) · 19 anos · Rival · Portugal\s*Valor de base 10 M€ · contrato até 30 jun\. 2037[^]*Veterano[^]*Meu[^]*Já está no plantel/);assert.doesNotMatch(await t(),/Saiu|undefined|null|NaN|false/);
  await v.getByRole('button',{name:'Filtrar'}).click();await v.getByLabel('Idade até').fill('20');assert.match(await t(),/FM \(2\)/);await v.getByLabel('Idade até').fill('');
  await v.getByRole('combobox',{name:'Lista'}).selectOption('Lista sem nome');assert.match(await t(),/FM \(1\)[^]*Veterano/);await v.getByRole('combobox',{name:'Lista'}).selectOption('');
  await v.getByLabel('Posição').selectOption('MO-C');assert.match(await t(),/FM \(2\)/);await v.getByRole('button',{name:'Acompanhar Craque'}).click();
  await p.waitForFunction(()=>alvos.length===1);await v.getByRole('button',{name:'Os meus (1)'}).click();assert.deepEqual(await p.evaluate(()=>[alvos[0].pos,alvos[0].valor,alvos[0].idJogador,alvos[0].idade]),['MO-C',null,'7',19]);assert.match(await t(),/A acompanhar \(1\)[^]*Craque\s*MO \(C\) · 19 anos · Rival/);
  const ficha=p.locator('dialog.pl-folha');await v.getByRole('button',{name:'Ficha de Craque'}).click();assert.match(await ficha.innerText(),/No save de 12 fev\. 2035: Valor de base 10 M€/);await ficha.getByLabel('Estado de Craque').selectOption('prioritario');await p.waitForFunction(()=>alvos[0].estado==='prioritario');
  // um save mais novo: mudou de clube, e o outro saiu da lista
  await por([o('7','Craque',{clube:'Novo Clube',valor:'20M €',data:'2035-03-12',quando:9})]);await v.getByLabel('Posição').selectOption('');
  assert.match(await t(),/Prioritário \(1\)[^]*Novo Clube/);await v.getByRole('button',{name:'Ficha de Craque'}).click();assert.match(await ficha.innerText(),/No save de 12 mar\. 2035: Valor de base 20 M€/);await ficha.getByRole('button',{name:'Fechar'}).click();assert.doesNotMatch(await t(),/Veterano|Das tuas listas/);assert.equal(await p.evaluate(()=>alvos[0].valor),null);
  await por([o('8','Veterano',{quando:10})]);await p.waitForFunction(()=>/Já não está nas tuas listas do FM/.test(document.getElementById('vAlvos').innerText));
  assert.deepEqual(await p.evaluate(x=>[{},{listas:[['a']]},{idJogador:''}].map(y=>{try{lerCopia(JSON.stringify({app:'fmclubhub',versao:1,registos:[],fotos:[],historia:[{...x,...y}]}));return'passou'}catch{return'recusada'}}),o('7','C')),['passou','recusada','recusada']);
});

teste('Análise: campeonato, golos, idades e nota da época anterior',async p=>{
  const x=(id,c)=>est(id,{Posição:'PL (C)',Idade:'24',Mins:'1.000',...c}),of=(id,agora,antes)=>print(id,{oficiais:[{ano:'2034/35',equipa:'Meu',jogos:20,golos:0,assist:0,nota:agora},{ano:'2033/34',equipa:'Meu',jogos:20,golos:0,assist:0,nota:antes}]});
  const tab=(epoca,gm,gs,o)=>({id:'e|'+epoca,tipo:'epoca',epoca,nome:'Liga',lugar:1,quando:1,tabela:{equipas:18,jogos:10,v:8,e:1,d:1,gm,gs,pontos:25,...o}});
  await p.evaluate(async([l,h,pr])=>{await gravar(l.map(([id,data,campos])=>({id,data,campos:{IDU:id,...campos}})),[],[],h,pr);await mostrar()},[[x('1',{Jogador:'Um',Gls:'6'}),x('2',{Jogador:'Dois',Gls:'2'}),x('3',{Jogador:'Tres',Gls:'1',Idade:'19'}),x('4',{Jogador:'Quatro',Gls:'1'})],[tab('2033/34',25,5),tab('2032/33',20,8)],[of('1',7.5,7),of('2',6.8,7.1)]]);
  await p.evaluate(()=>{location.hash='#estatisticas'});await p.waitForSelector('#vEstatisticas section');await p.locator('.tipo-est').getByRole('button',{name:'Análise'}).click();await p.click('[data-cx=equipa]');await p.locator('#vEstatisticas').getByRole('button',{name:/^Todas/}).first().click();
  const t=await p.innerText('#vEstatisticas .conclusoes');
  assert.match(t,/Ataque em 2033\/34: 2,50 golos por jogo, mais 0,50 do que em 2032\/33/);assert.match(t,/Defesa em 2033\/34: 0,50 golos sofridos por jogo, menos 0,30/);
  assert.match(t,/três melhores marcadores fizeram 90% dos 10 golos/);assert.match(t,/até 21 anos fizeram 25% dos minutos/);assert.match(t,/1 subiu e 1 desceu em relação a 2033\/34/);
  const tudo=await p.innerText('#vEstatisticas');assert.match(tudo,/\+0,50/);assert.match(tudo,/−0,30/);
  await p.locator('.conclusao').last().click();
});
teste('Formação: grupos, quem joga pouco, decisão guardada e jovens lançados',async p=>{
  const x=(id,nome,idade,min,c)=>est(id,{Jogador:nome,Idade:String(idade),Mins:min,'Data Nasc.':`1/1/${2035-idade} (${idade} anos)`,...c}),of=(id,...anos)=>print(id,{oficiais:anos.map(([ano,jogos])=>({ano,equipa:'Meu',jogos,golos:0,assist:0}))});
  await p.evaluate(async([l,pr])=>{await gravar(l.map(([id,data,campos])=>({id,data,campos:{IDU:id,...campos}})),[],[],[],pr);await mostrar()},[[x('1','Velho',30,'2.500'),x('2','Novo Um',19,'100'),x('3','Novo Dois',20,'1.800',{Clube:'Outro'}),x('4','Novo Tres',18,'-'),x('5','Resto',28,'2.000')],[of('1',['2030/31',30]),of('2',['2034/35',3],['2033/34',4]),of('4',['2030/31',2])]]);
  await p.evaluate(()=>{location.hash='#formacao'});const v=p.locator('#vFormacao');await v.locator('section').first().waitFor();
  let t=await v.innerText();assert.match(t,/Jovens \(3\)/);assert.match(t,/2\s+Jogam pouco/);assert.match(t,/Emprestados \(1\)/);assert.match(t,/Lançados por ti \(1\)/);assert.match(t,/17 anos no início de 2033\/34/);assert.match(t,/7 jogos/);assert.doesNotMatch(t,/Velho|Resto/);
  assert.equal(await v.locator('select').count(),0);
  await v.locator('.bloco-f').click();assert.doesNotMatch(await v.locator('section:not(:has(.bloco-f)) h2').first().innerText(),/Lançados/);await v.locator('.bloco-f').click();
  await v.getByRole('button',{name:'Até 18'}).click();assert.match(await v.innerText(),/Jovens \(1\)/);
});
teste('alvos: comparar com os meus da mesma posição e com os outros alvos do lugar',async p=>{
  await gravar(p,[est('1',{Jogador:'Meu Ponta','Posição':'PL (C)',Idade:'31','Valor Estimado':'5M €','Salário':'20.000 € p/s'}),est('2',{Jogador:'Meu Central','Posição':'D (C)'})]);
  const a=(id,nome,x)=>({id,tipo:'alvo',nome,pos:'PL-C',idade:22,clube:'Rival',valor:3e7,salario:50000,estado:'acompanhar',lista:'',nota:'',criado:'2035-02-12',quando:1,...x});
  await p.evaluate(async l=>{await gravar([],[],[],l);await mostrar()},[a('a1','Alvo Um'),a('a2','Alvo Dois',{salario:null}),a('a3','Alvo Longe',{pos:'D-C'}),a('a4','Alvo Largado',{estado:'desisti'})]);
  await p.evaluate(()=>{location.hash='#alvos'});await p.locator('#vAlvos').getByRole('button',{name:'Ficha de Alvo Um'}).click();const c=p.locator('.item-plano',{has:p.getByRole('button',{name:'Editar Alvo Um'})});await c.locator('summary').click();
  const l=(await c.locator('tbody tr').allInnerTexts()).map(x=>x.replace(/\s+/g,' ').trim());assert.equal(l.length,3);
  assert.match(l[0],/Alvo Um Este alvo 22 30 M€ 50 000 € - -/);assert.match(l[1],/Meu Ponta Equipa A 31 5 M€ 20 000 € 30 jun\. 2039 6,90/);assert.match(l[2],/Alvo Dois Outro alvo 22 30 M€ - - -/);
  await c.getByLabel('Estado de Alvo Um').selectOption('prioritario');await p.waitForFunction(()=>alvos.find(x=>x.id==='a1').estado==='prioritario');assert.equal(await c.locator('details').evaluate(d=>d.open),true);
});
teste('onze histórico: escolhe-se a época e contam só os jogos dela',async p=>{
  const pos=['GR','D (E)','D (C)','D (C)','D (D)','MD','MD','MO (E)','MO (C)','MO (D)','PL (C)','PL (C)'];
  await gravar(p,pos.map((x,i)=>est(String(i+1),{Jogador:'J'+(i+1),'Posição':x})));
  const l=pos.map((x,i)=>print(String(i+1),{oficiais:[{ano:'34/35',equipa:'Meu',jogos:i===10?30:20,golos:0,assist:0},{ano:'33/34',equipa:'Meu',jogos:i===11?50:10,golos:0,assist:0},...i<4?[{ano:'32/33',equipa:'Meu',jogos:9,golos:0,assist:0}]:[]]}));
  await p.evaluate(async l=>{await gravar([],[],[],[],l);location.hash='#onzeh';await mostrar()},l);
  const s=p.locator('section',{has:p.getByRole('heading',{name:'Onze histórico'})}).last(),e=s.getByLabel('Época do onze');assert.match(await s.innerText(),/J12\s*70 jogos/);
  await e.selectOption({label:'2034/35'});let t=await s.innerText();assert.match(t,/J11\s*30 jogos/);assert.doesNotMatch(t,/J12/);assert.match(t,/melhor média em 2034\/35/);
  await e.selectOption({label:'2032/33'});assert.match(await s.innerText(),/Não há jogadores suficientes para um onze em 2032\/33/);
  await e.selectOption({label:'De sempre'});assert.match(await s.innerText(),/70 jogos/);
});
teste('partilhar só uma parte: sem dinheiro nem notas por defeito, o ficheiro abre e não tapa os dados completos',async p=>{
  const fs=require('fs');
  await p.evaluate(async()=>{await gravar([{id:'1',data:'2035-02-12',campos:{IDU:'1',Jogador:'Um $9$','Posição':'PL (C)',Fnl:'15',Gls:'7',Jogos:'9','Salário':'10.000 € p/s','Valor Estimado':'5M €',Expira:'30/6/2039'}}],[{id:'1',dados:'data:image/png;base64,AAAA',quando:1}],
    [{id:'1',texto:'segredo',grupo:'Equipa A',plano:{estado:'sair'},favorito:true,quando:5}],
    [{id:'t',tipo:'trofeu',epoca:'2033/34',nome:'Taça',notas:'segredo',quando:5},{id:'f',tipo:'financas',data:'2035-02-12',saldo:5,quando:5},{id:'a',tipo:'alvo',nome:'Alvo',pos:'PL-C',estado:'acompanhar',valor:7654321,quando:5}],
    [{id:'1',data:'2035-02-12',quando:5,posicoes:{},funcoes:[['Avançado',4]],dataFuncoes:'2035-02-12',dataCarreira:'2035-02-12',stats:[],capAtual:4,dados:{'Salário':'10.000 €','Contrato até':'30/6/2039',Altura:'180 cm'},contrato:{data:'2035-02-12',inicio:'2034-07-01',premios:[['Prémio','1 €']],clausulas:[]},carreira:[{ano:'2033/34',equipa:'Meu',jogos:9,golos:1,info:'9M €'}]}]);location.hash='#copias';await mostrar()});
  const criar=async(...marcar)=>{await p.click('#partilharParte');for(const m of marcar)await p.locator('.pergunta').getByLabel(m).click();const[d]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Criar ficheiro'}).click()]);return fs.readFileSync(await d.path(),'utf8')};
  const t=await criar(),c=JSON.parse(t);assert.doesNotMatch(t,/€|segredo|Alvo|financas|30\/6\/2039|2039|plano|favorito/);
  assert.equal(c.registos[0].campos.Jogador,'Um $9$');assert.deepEqual([c.registos[0].campos.Fnl,c.registos[0].campos.Gls,c.fotos.length,c.notas[0].grupo,c.historia.map(x=>x.tipo),c.prints[0].capAtual,c.prints[0].dados],['15','7',1,'Equipa A',['trofeu'],4,{Altura:'180 cm'}]);
  const u=JSON.parse(await criar(/Fotografias/,/Atributos/,/Notas/));assert.deepEqual([u.fotos.length,u.registos[0].campos.Fnl,u.prints[0].capAtual,u.prints[0].funcoes,u.notas[0].texto,u.historia.find(x=>x.tipo==='alvo').valor],[0,undefined,undefined,[],'segredo',undefined]);
  const ord=x=>Array.isArray(x)?x.map(ord):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,ord(x[k])])):x;
  // abrir a própria partilha não apaga nada
  const antes=await p.evaluate(()=>Promise.all(['registos','notas','historia','prints'].map(todos)).then(JSON.stringify));
  const depois=await p.evaluate(async t=>{const l=lerCopia(t);await gravar(l.registos,l.fotos,l.notas,l.historia,l.prints,'recente');return JSON.stringify(await Promise.all(['registos','notas','historia','prints'].map(todos)))},t);
  const[a,b]=[antes,depois].map(JSON.parse);for(const i of[3,2,1,0])assert.equal(JSON.stringify(ord(b[i])),JSON.stringify(ord(a[i])));
});
teste('sub-18 e sub-21 lidas do save; quem não vem identificado estima-se pelos escalões do clube',async p=>{
  const x=(id,eq,idade)=>[id,'2035-02-12',{'Equipa do Clube':eq,Idade:idade}];
  await gravar(p,[x('1','Equipa A','30'),x('2','U-18','17'),x('3','U-21','20'),x('4','','18'),x('5','','21'),x('6','','22')]);
  const ver=()=>p.evaluate(()=>[...jogadores.values()].sort((a,b)=>a.id-b.id).map(j=>{const e=equipaDe(j);return e.g+(e.duvida?'?':'')}));
  assert.deepEqual(await ver(),['Equipa A','U-18','U-21','U-18?','U-21?','Equipa A?']);
  await p.evaluate(()=>{location.hash='#plantel'});await p.getByRole('button',{name:'Equipas e ordem'}).click();
  await p.locator('#quem').getByRole('button',{name:/^U-18/}).click();assert.equal(await p.locator('.cartao').count(),4); // junta-se à equipa A
  await p.goto(p.url().split('#')[0]+'#j/4');await noMenu(p,'Mais dados');await p.locator('#vPerfil select').filter({hasText:'Automático'}).selectOption('U-21');
  await p.waitForFunction(()=>equipaDe(jogadores.get('4')).manual);assert.equal((await ver())[3],'U-21');
});
teste('sem troféus: distingue o que o Sync leu do que não conseguiu ler',async p=>{
  const c=x=>Buffer.from(JSON.stringify({app:'fmclubhub',versao:1,registos:[{id:'1',data:'2035-02-12',campos:{IDU:'1',Jogador:'Ana'}}],fotos:[],historia:[{id:'palmares',tipo:'palmares',lido:true,semNome:[],tacasPorLer:[],...x}]}));
  const ver=async()=>{await p.evaluate(async()=>{location.hash='#epocas';await mostrar()});return p.evaluate(()=>document.getElementById('vLegado').textContent)};
  await repor(p,c({quando:1}));assert.match(await ver(),/Sem troféus nem classificações nas competições que o Sync reconhece/);
  await repor(p,c({quando:2,semNome:['2033/34']}));let t=await ver();assert.match(t,/ainda não reconhece a liga de 2033\/34/);assert.match(t,/Ainda não há épocas nem troféus registados/);
  await repor(p,c({quando:3,lido:false}));t=await ver();assert.match(t,/não conseguiu confirmar/);assert.doesNotMatch(t,/Sem troféus nem/);
});
teste('palmarés de antes desta carreira: mostra-se à parte e não conta como troféu',async p=>{
  const historial={id:'historial',tipo:'historial',quando:1,provas:[{nome:'Liga Inventada',epocas:['1990/91','2001/02']},{nome:'Taça Inventada',epocas:['1975']}]};
  await repor(p,Buffer.from(JSON.stringify({app:'fmclubhub',versao:1,registos:[{id:'1',data:'2035-02-12',campos:{IDU:'1',Jogador:'Ana'}}],fotos:[],historia:[historial]})));
  await p.evaluate(async()=>{location.hash='#epocas';await mostrar()});
  const s=p.locator('#vLegado .historial-clube');assert.match(await s.locator('summary').textContent(),/Palmarés antes desta carreira \(3\)/);
  await p.evaluate(async()=>{location.hash='#hoje';await mostrar()});
  const l=p.locator('#vHoje .capa-historia');assert.equal(await l.textContent(),'3 títulos na história do clube');await l.click();
  await p.waitForFunction(()=>document.querySelector('#vLegado .historial-clube')?.open);await s.locator('summary').click();
  await s.locator('summary').click();assert.match(await s.textContent(),/Liga Inventada1990\/91 · 2001\/022×/);
  assert.equal(await p.evaluate(()=>historia.filter(x=>x.tipo==='trofeu').length),0);
});
teste('Época: tabela completa e calendário lidos do save',async p=>{
  const eq=(nome,nossa,v,e,d,gm,gs)=>({nome,nossa,jogos:v+e+d,v,e,d,gm,gs,pontos:3*v+e});
  const liga={id:'liga',tipo:'liga',epoca:'2026/27',nome:'Liga Inventada',lugar:2,data:'2026-09-26',quando:5,tabela:{equipas:4,jogos:3,v:2,e:0,d:1,gm:5,gs:3,pontos:6},
    classificacao:[eq('Rival',false,3,0,0,7,1),eq('Nosso',true,2,0,1,5,3),eq('Outro',false,1,0,2,2,4),eq('Quarto',false,0,0,3,0,6)]};
  const j=(data,adversario,prova,golos,ligaJ,casa=true)=>({data,casa,adversario,prova,liga:!!ligaJ,golos,lugar:ligaJ?3:null,forma:'vedvv'});
  const cal={id:'calendario',tipo:'calendario',epoca:'2026/27',data:'2026-09-26',quando:5,jogos:[j('2026-09-01','Rival','',[0,2],1),j('2026-09-08','Outro','Taça Inventada',[3,1]),j('2026-10-03','Quarto','',null,1,false),j('2026-10-10','Quinto','Taça Inventada',null)],
    outros:[{data:'2026-09-02',casa:'Quarto',fora:'Outro',golos:[0,2],prova:'Liga Inventada'},{data:'2026-09-09',casa:'Rival',fora:'Quarto',golos:[1,3],prova:''}]};
  await repor(p,Buffer.from(JSON.stringify({app:'fmclubhub',versao:1,registos:[{id:'1',data:'2026-09-26',campos:{IDU:'1',Jogador:'Ana'}}],fotos:[],historia:[liga,cal]})));
  const ver=async id=>{await p.evaluate(async h=>{location.hash=h;await mostrar()},'#'+id.slice(1).toLowerCase());return p.evaluate(i=>document.getElementById(i).textContent,id)};
  await ver('vClassificacao');assert.equal(await p.locator('#vClassificacao .liga-tab tbody tr').count(),4);assert.match(await p.locator('#vClassificacao tr.nossa').textContent(),/2Nosso32015-36/);
  // tocar numa equipa abre os jogos dela, do lado dela e do mais recente para o mais antigo
  const quarto=p.locator('#vClassificacao .ver-equipa',{hasText:'Quarto'});await quarto.click();
  assert.match(await p.locator('#vClassificacao .jogos-equipa').textContent(),/Rival9 set\. 2026 · Fora3-1Outro2 set\. 2026 · Casa · Liga Inventada0-2/);
  await quarto.click();assert.equal(await p.locator('#vClassificacao .jogos-equipa').count(),0);
  let x=await ver('vCalendario');assert.equal(await p.evaluate(()=>document.body.dataset.vista),'jogos');assert.match(x,/Próximo jogo.*Quarto/);assert.equal(await p.locator('#vCalendario .linhas-j').count(),0);assert.match(x,/Últimos jogos delesRival9 set\. 2026 · Fora3-1/);assert.match(await ver('vResultados'),/Outro.*3-1.*Rival.*0-2/);x=await ver('vCalendario');assert.match(x,/A seguir.*Quinto/);assert.match(x,/Quarto3\.º na liga/);
  // fora de casa, o adversário fica à esquerda; a nossa forma vem dos resultados
  const lado=p.locator('#vCalendario .lado-g');assert.match(await lado.first().textContent(),/Quarto/);assert.equal(await lado.first().locator('.forma-j i').count(),5);assert.equal(await lado.first().locator('.forma-j i.d').count(),1);assert.equal(await lado.last().locator('.forma-j i').count(),2);
  assert.equal(await p.locator('#vCalendario .seguintes-j li.casa').count(),1);
  // o bilhete abre com a ficha do jogo
  const bilhete=p.locator('#vCalendario .seguintes-j li').first();assert.equal(await bilhete.locator('.ficha-j').isVisible(),false);await bilhete.locator('summary').click();assert.match(await bilhete.locator('.ficha-j').textContent(),/Taça Inventada · Em casa.*Esta época contra eles.*Ainda não jogaram/);
  await p.locator('#vCalendario select').selectOption('Taça Inventada');x=await p.locator('#vCalendario').textContent();assert.doesNotMatch(x,/Rival|Quarto/);assert.match(x,/Próximo jogoTaça Inventada.*Quinto/);
});

teste('Hoje: mostra a classificação da época em curso lida do save, até a época fechar',async p=>{
  const t={equipas:24,jogos:10,v:8,e:2,d:0,gm:22,gs:9,pontos:26},epoca={id:'e|2025|National League South',tipo:'epoca',epoca:'2025/26',nome:'National League South',lugar:4,notas:'',quando:1};
  const agora=x=>({id:'liga',tipo:'liga',epoca:'2026/27',nome:'National League',lugar:1,data:'2026-09-26',quando:5,tabela:t,...x});
  const c=h=>Buffer.from(JSON.stringify({app:'fmclubhub',versao:1,registos:[{id:'1',data:'2026-09-26',campos:{IDU:'1',Jogador:'Ana'}}],fotos:[],historia:h}));
  const ver=async()=>{await p.evaluate(async()=>{location.hash='#hoje';await mostrar()});return p.evaluate(()=>document.getElementById('vHoje').textContent)};
  await repor(p,c([epoca,agora()]));let x=await ver();assert.match(x,/1\.º na National League/);assert.doesNotMatch(x,/pts ·/);assert.equal(await p.evaluate(()=>historia.length),1);
  await repor(p,c([agora({quando:6,tabela:{...t,jogos:0,pontos:0}})]));x=await ver();assert.doesNotMatch(x,/4\.º na|pts ·/); // o lugar da época passada não se mostra
  await repor(p,c([agora({quando:7,epoca:'2025/26'})]));x=await ver();assert.doesNotMatch(x,/pts ·/);
});
teste('alvos: atributos de fora só depois de dizer que o jogo os mostra; ordenar pelos essenciais e comparar',async p=>{
  const at=n=>Object.fromEntries(['Aer','Cmd','Jg Mãos','Ref','1x1','Pos','Cnc','Cab','Des','Mar','For','Imp#2','Ant','Fnl','Vis'].map(k=>[k,n]));
  await gravar(p,[est('1',{Jogador:'Meu Central','Posição':'D (C)',...Object.fromEntries(Object.entries(at(12)).map(([k,v])=>[k,String(v)]))})]);
  const o=(i,nome,n,valor)=>({id:'o|'+i,tipo:'observado',idJogador:i,nome,nascimento:'2015-03-01',nac:'POR',posicao:'D (C)',clube:'Rival',expira:'2037-06-30',valor,salario:'9.000 € p/s',atributos:at(n),listas:[['Jovens','2034-01-01']],data:'2035-02-12',quando:5});
  await p.evaluate(async l=>{await gravar([],[],[],l);location.hash='#alvos';await mostrar()},[o('7','Caro',10,'50M €'),o('8','Bom',15,'5M €')]);
  const v=p.locator('#vAlvos'),l=v.locator('.listas-fm li');assert.match(await l.first().innerText(),/Caro[^]*9\s000 € por semana/);assert.doesNotMatch(await v.innerText(),/Essenciais em|Ver atributos/);
  await p.evaluate(()=>{location.hash='#definicoes'});await p.getByRole('switch',{name:'Atributos dos jogadores de fora'}).click();await p.waitForFunction(()=>defs.tudoVisivel);await p.evaluate(()=>{location.hash='#alvos'});await v.getByRole('button',{name:'Filtrar'}).click();await v.getByLabel('Ordenar por').selectOption('atributos');assert.match(await l.first().innerText(),/Bom[^]*Essenciais em D \(C\): 15,0/);
  const ficha=p.locator('dialog.pl-folha');await v.getByRole('button',{name:'Ficha de Bom'}).click();assert.match(await ficha.locator('table').innerText(),/Média dos essenciais\s*15,0[^]*Desarme\s*15/);await ficha.getByRole('button',{name:'Fechar'}).click();
  await v.getByRole('button',{name:'Acompanhar Bom'}).click();await p.waitForFunction(()=>alvos.length===1);await v.getByRole('button',{name:'Os meus (1)'}).click();await v.getByRole('button',{name:'Ficha de Bom'}).click();const c=p.locator('.item-plano');await c.locator('summary').click();assert.match(await c.innerText(),/base 5 M€[^]*9\s000 €[^]*Média dos essenciais\s*15,0\s*12,0/);
  await p.evaluate(()=>{location.hash='#definicoes'});await p.getByRole('switch',{name:'Atributos dos jogadores de fora'}).click();await p.waitForFunction(()=>!defs.tudoVisivel);await p.evaluate(()=>{location.hash='#alvos'});await v.getByRole('button',{name:'Ficha de Bom'}).click();await p.locator('.item-plano').waitFor();assert.doesNotMatch(await p.locator('.item-plano').innerText(),/Média dos essenciais/);
  assert.deepEqual(await p.evaluate(x=>[{},{atributos:{Fnl:'x'}},{atributos:{Fnl:25}}].map(y=>{try{lerCopia(JSON.stringify({app:'fmclubhub',versao:1,registos:[],fotos:[],historia:[{...x,...y}]}));return'passou'}catch{return'recusada'}}),o('7','C',9,null)),['passou','recusada','recusada']);
  assert.equal(await p.evaluate(()=>parteDe({registos:[],fotos:[],notas:[],historia:observados,prints:[]},{pessoal:true}).historia.some(x=>x.atributos||x.salario||x.valor)),false);
});

teste('capa do clube: um nome que não cabe passa a inicial, e volta inteiro quando há espaço',async p=>{
  await gravar(p,[est('1',{Jogador:'Um-1'})]);await p.evaluate(()=>{location.hash='#hoje'});await p.waitForSelector('#vHoje .topo-hoje');
  await p.evaluate(async()=>{await gravar([{id:'1',data:ultimaData,campos:{IDU:'1',Jogador:'Cristiano Ronaldo'}},{id:'2',data:ultimaData,campos:{IDU:'2',Jogador:'Maximiliano Bartolomeu Vasconcelos'}}],[],[],[]);await mostrar();
    const caixa=(id,n)=>el('div',{id,style:'width:110px;font:14px sans-serif;white-space:nowrap;overflow:hidden'},n);
    document.getElementById('vHoje').prepend(caixa('a','Cristiano Ronaldo'),caixa('b','Maximiliano Bartolomeu Vasconcelos'))});
  await p.waitForFunction(()=>document.getElementById('a').textContent==='C. Ronaldo');
  assert.equal(await p.textContent('#b'),'M. Vasconcelos'); // com a inicial ainda não cabe: fica só o último apelido
  await p.evaluate(()=>{document.getElementById('b').style.width='40px';dispatchEvent(new Event('resize'))});
  await p.waitForFunction(()=>document.getElementById('b').textContent==='Maximiliano Bartolomeu Vasconcelos'); // nem assim cabe: fica como estava
  await p.evaluate(()=>{document.getElementById('a').style.width='300px';dispatchEvent(new Event('resize'))});
  await p.waitForFunction(()=>document.getElementById('a').textContent==='Cristiano Ronaldo');
});

teste('campo: em nenhuma tática uma carta tapa o nome de outra, do telemóvel pequeno ao computador',async p=>{
  await Promise.all([p.waitForEvent('load'),p.evaluate(()=>{abrirExemplo()})]); // recarrega a página: não esperar pelo fim lá dentro
  await p.waitForFunction(()=>jogadores.size>20&&tacticas.length);
  const taticas={'4-2-3-1':['GR','D-E','D-C','D-C','D-D','M-C','M-C','MO-E','MO-C','MO-D','PL-C'],'4-4-2':['GR','D-E','D-C','D-C','D-D','M-E','M-C','M-C','M-D','PL-C','PL-C'],
    '4-1-2-1-2':['GR','D-E','D-C','D-C','D-D','MD-C','M-C','M-C','MO-C','PL-C','PL-C'],'3-4-3':['GR','D-C','D-C','D-C','DA-E','MD-C','MD-C','DA-D','MO-E','PL-C','MO-D']};
  for(const[width,height]of[[360,640],[390,844],[1280,720]]){
    await p.setViewportSize({width,height});
    for(const[nome,pos]of Object.entries(taticas)){
      const mau=await p.evaluate(async pos=>{
        const t=tacticas[0];t.onze=pos.map(pos=>({pos:pos==='GR'?'GR-C':pos}));oz.tactica=t.id;location.hash='#onze';paginaOnze();await new Promise(r=>setTimeout(r,60));
        const l=[...document.querySelectorAll('#vOnze .peca')].map(e=>[e.querySelector('b').getBoundingClientRect(),e.getBoundingClientRect()]),campo=document.querySelector('#vOnze .relvado').getBoundingClientRect();
        const toca=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
        return l.length!==11||l.some(([b,c],i)=>c.top<campo.top||c.bottom>campo.bottom||l.some(([,d],k)=>k!==i&&toca(b,d)));
      },pos);
      assert.equal(mau,false,`${nome} a ${width}x${height}`);
    }
  }
});

/* ---------- 0.182: menus novos ---------- */
teste('conquistas: só contam feitos desta carreira, o aviso salta uma vez e o perfil soma',async p=>{
  await p.evaluate(async()=>{
    const linha=(ano,jogos)=>({ano,equipa:'Meu',jogos,golos:0,assist:0,nota:7});
    await gravar([['1','Ana Sousa'],['2','Rui Sousa']].map(([id,n])=>({id,data:'2035-02-12',campos:{IDU:id,Jogador:n,Idade:'24',Clube:'Meu','Posição':'M (C)'}})),[],[],
      [{id:'e|2030|Primeira Liga Portuguesa',tipo:'epoca',epoca:'2030/31',nome:'Primeira Liga Portuguesa',lugar:1,quando:1},{id:'p|2030|Primeira Liga Portuguesa',tipo:'trofeu',epoca:'2030/31',nome:'Primeira Liga Portuguesa',quando:1},{id:'p|2030|Taça de Portugal',tipo:'trofeu',epoca:'2030/31',nome:'Taça de Portugal',quando:1}],
      // o 1 já vinha com 100 jogos de antes da carreira; o 2 chega lá já nela
      [['1',[linha('28/29',120),linha('30/31',10)]],['2',[linha('28/29',60),linha('31/32',60)]]].map(([id,carreira])=>({id,data:'2035-02-12',quando:1,carreira,posicoes:{},dados:{}})));
    await mostrar();location.hash='#conquistas';
  });
  const v=p.locator('#vConquistas'),feita=id=>v.locator(`#q-${id} .quando-q`);
  await v.locator('.linha-q').first().waitFor();
  for(const id of['trofeu','campeao','dobradinha','degrau','familia'])assert.equal(await feita(id).count(),1,id);
  assert.match(await feita('cem').textContent(),/2031\/32/);assert.equal(await feita('j250').count(),0);assert.equal(await feita('champions').count(),0);
  assert.match(await p.textContent('#avisoConq'),/conquistas desbloqueadas/);
  assert.ok(await p.evaluate(async()=>(await guardados('historia')).some(x=>x.id==='conquistas'&&x.ganhas.trofeu===2030)));
  await v.getByRole('button',{name:'Árvore'}).click();assert.ok(await v.locator('.no-q.on').count()>0);await v.locator('#n-trofeu').click();assert.match(await v.locator('.ficha-q').textContent(),/Desbloqueada em/);
  assert.ok(await v.locator('.ico-q path').count()>30);await v.getByRole('button',{name:'Lista'}).click();assert.match(await v.locator('#q-cem').textContent(),/2031/);assert.match(await v.locator('#q-mao').textContent(),/1 jogador já tinha 100 jogos antes desta carreira/);assert.match(await v.locator('#q-j250').textContent(),/0?\d+ de 250/);
  // o perfil abre-se do ecrã inicial e do fundo do menu lateral; as conquistas do save têm a sua entrada
  const t=p.locator('#vTreinador');
  await p.evaluate(()=>{location.hash='#inicio'});await p.locator('#perfilInicio').click();await t.getByText('As tuas carreiras').waitFor();
  // o currículo junta as carreiras: a licença vira-se e o passaporte abre e folheia-se
  const lic=t.locator('.licenca');assert.match(await lic.textContent(),/Nacional/);await lic.click();assert.equal(await lic.getAttribute('aria-pressed'),'true');assert.match(await lic.textContent(),/Para chegar a UEFA B/);
  await t.getByRole('button',{name:'Abrir o passaporte'}).click();await t.locator('.pp-folha.id').waitFor();assert.match(await t.locator('.pp-folha').textContent(),/Primeiro clubeMeu/);
  await t.getByRole('button',{name:'Página seguinte'}).click();await t.locator('.pp-folha:not(.virando) header',{hasText:'Portugal'}).waitFor();assert.ok(await t.locator('.pp-folha:not(.virando) .carimbo').count()>=3);
  await p.evaluate(()=>{location.hash='#hoje'});await p.locator('#abrirMenu').click();await p.locator('#lateral a[href="#treinador"]').click();await t.waitFor();
  // o Perfil está fora do save: sem menus nem pesquisa, só a marca
  for(const s of['body>nav','#busca','#abrirMenu'])assert.equal(await p.locator(s).isVisible(),false,s);assert.ok(await p.locator('.marca-app h1').isVisible());
  await t.getByRole('link',{name:'‹ Menu inicial'}).click();await p.locator('#vInicio').waitFor();await p.evaluate(()=>{location.hash='#hoje'});
  assert.equal(await p.locator('#lateral a').count(),5);
  await p.evaluate(()=>{location.hash='#treinador'});await t.getByRole('link',{name:'Ver as conquistas desta carreira'}).click();await v.waitFor();await v.getByRole('link',{name:'‹ Perfil'}).click();await t.waitFor();
});
teste('caminhada e GOAT: números do empréstimo, como cresceu, pontos por época e o que falta',async p=>{
  const at=v=>Object.fromEntries(['Pas','Téc','Des','Mar','Vel','Cab','Dri','Fnl'].map(k=>[k,String(v)]));
  await gravar(p,[['1','2034-02-12',{Jogador:'Um-1',Idade:'18',Clube:'Meu','Posição':'M (C)','Valor Estimado':'1M €',...at(8)}],['1','2035-02-12',{Jogador:'Um-1',Idade:'19',Clube:'Meu','Posição':'M (C)','Valor Estimado':'5M €',...at(8),Pas:'12'}]]);
  await comPrints(p,[print('1',{carreira:[{ano:'33/34',equipa:'Meu',jogos:20,golos:2,assist:1,nota:7},{ano:'34/35',equipa:'Emprestador',jogos:17,golos:1,assist:3,nota:6.92,info:'Empréstimo'}],premios:[[2034,'Bola de Ouro',1]]})]);
  await p.evaluate(async()=>{await gravar([],[],[],[{id:'g|1',tipo:'gloria',idJogador:'1',estado:'segue',quando:1}]);await mostrar();location.hash='#gloria/1'});
  const v=p.locator('#vLegado');await v.locator('.fora-c').waitFor();
  assert.equal((await v.locator('.fora-c').innerText()).replace(/\n+/g,'\n'),'Emprestador\nEmpréstimo · só liga\n17 jogos · 1 golo · 3 assistências · nota 6,92');
  assert.match(await v.locator('.cresceu-c').innerText(),/Valor estimado[^]*1[^]*5[^]*O que mais subiu[^]*\+4/);
  // as épocas somam o total: 20 jogos a 2 e 2 golos a 6 mais a Bola de Ouro na de 2033/34; 17 jogos e 1 golo na seguinte
  assert.deepEqual(await p.evaluate(()=>[goatPorEpoca(pessoa('1')),goatDe(pessoa('1')).pontos]),[{epocas:[[2034,40],[2033,2052]],resto:0},2092]);
  const s=await p.evaluate(()=>{const s=goatSubir(pessoa('1')),l=goatLista();return[s.lugar,s.falta===l[99].pontos-2092+1,s.exemplos.length>0&&s.exemplos.every(x=>x[1]>=s.falta)]});
  assert.deepEqual(s,[100,true,true]);
  await p.evaluate(()=>abrirGoat(goatLista().find(x=>x.j?.id==='1')));const d=p.locator('.goat-ficha');
  assert.match(await d.locator('.goat-subir').innerText(),/para o #100/);await d.locator('.goat-epocas summary').click();assert.match(await d.locator('.goat-epocas').innerText(),/2034\/35[^]*40 pts[^]*2033\/34[^]*2 052 pts/);
});
teste('app sem dados: todos os ecrãs abrem sem erros',async p=>{
  for(const v of await p.evaluate(()=>menus.flatMap(m=>m[2].flatMap(s=>abasDe(s[0])?.map(a=>a[0])||s[0])))){await p.evaluate(v=>{location.hash='#'+v},v);await p.waitForFunction(v=>document.body.dataset.vista===v,v)}
});
teste('menus: cada endereço abre o seu ecrã, com a barra e o submenu certos; os endereços antigos continuam a abrir',async p=>{
  await gravar(p,gente);
  const l=await p.evaluate(()=>menus.flatMap(m=>m[2].map(([v,nome])=>[m[1],v,nome]))),ir=async v=>{await p.evaluate(v=>{location.hash='#'+v},v);await p.waitForFunction(v=>document.body.dataset.vista===v,v)};
  assert.equal(l.length,20);assert.equal(await p.locator('nav a:visible').count(),5);
  for(const[menu,v,nome]of l){await ir(v);
    // no telemóvel o Plantel tem uma linha própria
    assert.equal(await p.locator('#submenu [aria-pressed=true]').innerText(),menu==='Plantel'?{plantel:'Jogadores',onze:'Onze',estatisticas:'Estatísticas'}[v]:nome,v);if(!['Dados','Definições'].includes(menu))assert.match(await p.locator('nav [aria-current]').innerText(),new RegExp('^'+menu),v);
    assert.equal(await p.evaluate(()=>[...document.querySelectorAll('body>div[id^=v]')].filter(e=>e.offsetParent&&e.id!=='vInicio').length),1,v)}
  for(const[v,novo]of[['clube','epocas'],['procurar','reforcos'],['alvos','reforcos'],['calendario','jogos'],['resultados','jogos']]){await p.evaluate(v=>{location.hash='#'+v},v);await p.waitForFunction(v=>document.body.dataset.vista===v,novo)}
  // a Coleção só tem um ecrã: a barra do submenu não aparece
  await ir('cartas');assert.ok(await p.locator('#submenu').isHidden());
  for(const[v,nome]of[['onzeh','Onze'],['antigos','Antigos']]){await ir(v);assert.equal(await p.locator('#abasPlano [aria-selected=true]').innerText(),nome)}
  // A Caminhada entra pelo Clube
  await ir('hoje');await p.click('#vHoje .atalhos-h .a-gloria');await p.waitForFunction(()=>document.body.dataset.vista==='gloria');
  // o Onze (com o Plano) e os Reforços (com os Alvos) abrem-se no Campo, sem separador; o Museu é do Histórico e a GOAT das Lendas; o Simulador está nas Finanças
  for(const[v,nome]of[['reforcos','Onze'],['planeamento','Onze']]){await ir(v);assert.equal(await p.locator('#submenu [aria-pressed=true]').innerText(),nome);
    assert.ok(await p.locator('#abasPlano').isHidden());assert.equal(await p.locator('#v'+v[0].toUpperCase()+v.slice(1)).isVisible(),true,v)}
  await ir('onze');assert.equal(await p.locator('#submenu .vistas-p button').count(),5);
  for(const[v,s,nome]of[['museu','Histórico','Museu'],['goat','Lendas','GOAT']]){await ir(v);assert.equal(await p.locator('#submenu [aria-pressed=true]').innerText(),s);assert.equal(await p.locator('#abasPlano [aria-selected=true]').innerText(),nome)}
  await ir('gloria');assert.ok(await p.locator('#submenu').isHidden());assert.equal(await p.locator('nav [aria-current]').count(),0);assert.ok(await p.locator('#vLegado').isVisible());
  await ir('onze');await ir('simulador');assert.ok(await p.locator('#vSimulador').isVisible());assert.ok(await p.locator('#abasPlano').isHidden());assert.match(await p.locator('nav [aria-current]').innerText(),/^Finanças/);
  for(const[v,nome]of[['museu','Museu'],['goat','GOAT']]){await ir(v);assert.equal(await p.locator('#abasPlano [aria-selected=true]').innerText(),nome);
    assert.equal(await p.evaluate(()=>[$('abasPlano'),$('abasPlano').parentElement].some(e=>getComputedStyle(e).position==='sticky')),false,'as abas não acompanham o scroll')}
  await ir('formacao');assert.equal(await p.locator('#submenu [aria-pressed=true]').innerText(),'Jogadores')
  // comparar e critérios abrem-se nos Jogadores e não acrescentam submenus
  for(const v of['comparar','criterios']){await ir(v);assert.equal(await p.locator('#submenu [aria-pressed=true]').innerText(),'Jogadores')}
});
teste('menus: cada um reabre onde ficou, tocar outra vez volta ao primeiro, e recarregar o perfil mantém o separador',async p=>{
  await gravar(p,gente);await p.evaluate(()=>{location.hash='#salarios'});await p.waitForSelector('#vFinancas:not([hidden])');
  await p.click('#navHoje');await p.waitForSelector('#vHoje:not([hidden])');await p.click('#navFinancas');await p.waitForFunction(()=>document.body.dataset.vista==='salarios');
  await p.click('#navFinancas');await p.waitForFunction(()=>document.body.dataset.vista==='financas');
  await p.evaluate(()=>{location.hash='#formacao'});await p.waitForSelector('#vFormacao:not([hidden])');await p.evaluate(()=>{location.hash='#j/1'});await p.waitForSelector('#vPerfil .cabeca');
  await aba(p,'Carreira');await p.waitForFunction(()=>location.hash==='#j/1/carreira');await p.reload();await p.waitForSelector('#vPerfil .cabeca');
  await p.waitForFunction(()=>document.querySelector('#vPerfil [role=tab][aria-selected=true]')?.ariaLabel==='Carreira');
  await p.goBack();await p.waitForSelector('#vFormacao:not([hidden])');
});
teste('primeiro acesso: receber do computador vem primeiro; registar abre por cima e fecha sem deixar nada',async p=>{
  await p.evaluate(()=>{location.hash='#plantel'});assert.match(await p.locator('.caminho:visible').first().innerText(),/computador|Sync|PC/i);
  await gravar(p,gente);await p.evaluate(()=>{location.hash='#epocas'});await p.locator('#vLegado').getByRole('button',{name:'Registar',exact:true}).first().click();
  assert.ok(await p.isVisible('dialog #formHistoria'));await p.fill('#hNome','Por guardar');await p.click('dialog[open] .x-fechar');assert.ok(await p.isHidden('#registo'));
  await p.locator('#vLegado').getByRole('button',{name:'Registar',exact:true}).first().click();assert.equal(await p.inputValue('#hNome'),'');await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('dialog'));
  assert.equal(await p.evaluate(()=>historia.length),0);
});
// as cores da app, do clube e à mão veem-se fora da época: aqui desliga-se o tema sazonal, para o dia em que correm não contar
// os temas sazonais vêm desligados: os testes deles ligam-nos primeiro
const comEpoca=async p=>{await p.evaluate(()=>localStorage.setItem('fmhub.temas','1'));await p.reload();await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…')};
const semEpoca=async p=>{await p.evaluate(()=>localStorage.setItem('fmhub.temas','0'));await p.reload();await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…')};
teste('correções visíveis: sem "null épocas", empate no homem do jogo igual, Dados com 44 px e iniciais legíveis em modo claro',async p=>{
  await semEpoca(p);
  const pos=['GR-C','D-E','D-C','D-C','D-D','MD-C','MD-C','MO-E','MO-C','MO-D','PL-C'];
  // o primeiro a entrar não é o primeiro pelo nome: o empate resolve-se pelo nome em todo o lado
  await gravar(p,pos.map((x,i)=>est(String(i+1),{Jogador:i?i===1?'Abel':'Meio '+i:'Zeca',HdJ:i<2?'7':'1'})));
  await comPrints(p,pos.map((x,i)=>print(String(i+1),{posicoes:{[x]:5},carreira:[{ano:'33/34',equipa:'Meu',jogos:110,golos:1,assist:1,nota:7}]})));
  await p.evaluate(async()=>{await gravar([],[],[],[{id:'a|90',tipo:'antigo',idJogador:'90',nome:'Antigo Sem Ano',nascimento:'2001-02-03',nac:'POR',posicao:'PL (C)',clube:'Longe',data:'2035-02-12',oficiais:[{ano:'',equipa:'Meu',jogos:900,golos:500,assist:1,nota:7}],quando:5}]);await mostrar();location.hash='#recordes'});
  const r=await p.innerText('#vLegado');assert.match(r,/A\. Ano/);assert.doesNotMatch(r,/null|undefined|NaN/);
  await p.evaluate(()=>{location.hash='#estatisticas'});await p.getByRole('button',{name:'Equipa',exact:true}).click();
  assert.match(await p.locator('#vEstatisticas').innerText(),/Abel\s+Vezes homem do jogo/);
  const b=await p.locator('#abrirMenu').boundingBox();assert.deepEqual([b.width,b.height],[44,44]);
  await p.evaluate(()=>{pintarTema('claro');location.hash='#onzeh'});
  // o onze histórico usa as cartinhas: as iniciais ficam claras sobre a carta, que é escura mesmo em modo claro
  const cores=await p.evaluate(()=>[...document.querySelectorAll('#vLegado .relvado .iniciais')].map(e=>getComputedStyle(e).color));
  assert.ok(cores.length);for(const c of cores)assert.ok(c.match(/\d+/g).slice(0,3).reduce((n,x)=>n+Number(x),0)>540,c);
});
teste('hoje: a barra de factos anda sozinha e dá a volta, para os dois lados',async p=>{
  await p.emulateMedia({reducedMotion:'no-preference'});
  await gravar(p,[est('1',{Jogador:'Um',Gls:'3'}),est('2',{Jogador:'Dois',Ast:'2'})]);await p.evaluate(()=>{location.hash='#hoje'});await p.waitForSelector('#vHoje .factos');
  const volta=await p.evaluate(()=>{const f=document.querySelector('#vHoje .factos'),n=f.children.length/5;return f.children[n].offsetLeft-f.children[0].offsetLeft});
  const onde=()=>p.evaluate(()=>document.querySelector('#vHoje .factos').scrollLeft);
  await p.waitForFunction(w=>document.querySelector('#vHoje .factos').scrollLeft>=2*w-1,volta);
  const a=await onde();await p.waitForFunction(a=>document.querySelector('#vHoje .factos').scrollLeft>a+5,a);
  for(const destino of[0,99999]){
    await p.evaluate(d=>{const f=document.querySelector('#vHoje .factos');f.dispatchEvent(new Event('pointerdown'));f.scrollLeft=d},destino);
    await p.waitForTimeout(400);const s=await onde();assert.ok(s>=volta*1.5-1&&s<volta*3.5,`${s} fora do meio (volta ${volta})`);
  }
  assert.equal(await p.locator('#vHoje .factos>[aria-hidden]').count(),await p.locator('#vHoje .factos>:not([aria-hidden])').count()*4);
});
teste('reforços: o campo diz o que falta em cada época e um toque mostra quem tens e quem contratar',async p=>{
  const j=(i,x)=>est(i,{Jogador:'J'+i,'Posição':'PL (C)',Idade:'24',Expira:'30/6/2040',...x});
  await gravar(p,[j('1',{Expira:'30/6/2035'})]);
  await p.evaluate(async pos=>{await gravar([],[],[],[{id:'t',tipo:'tactica',nome:'T',principal:true,quando:1,onze:pos.map((pos,i)=>({pos,...i===10?{titular:'1'}:{}}))},
    {id:'f',tipo:'financas',data:'2035-02-12',quando:1,orcTransf:5e6,orcSalarial:100000,gastoSalarial:50000},
    {id:'a1',tipo:'alvo',nome:'Barato',pos:'PL-C',idade:19,clube:'Rival',valor:1e6,salario:10000,estado:'acompanhar',quando:1},
    {id:'o|9',tipo:'observado',idJogador:'9',nome:'Da Lista',nascimento:'2015-03-01',nac:'POR',posicao:'PL (C)',clube:'Longe',expira:'2035-06-30',valor:'3M €',listas:[['Jovens','2034-01-01']],data:'2035-02-12',quando:5}]);location.hash='#reforcos';await mostrar()},pos4231);
  const v=p.locator('#vReforcos'),ponta=()=>v.locator('.relvado .peca').nth(10);assert.equal(await v.locator('.relvado .peca').count(),11);
  await v.getByRole('button',{name:'2034/35'}).click();assert.match(await ponta().innerText(),/J1[^]*PL[^]*último ano/);
  await v.getByRole('button',{name:'2035/36'}).click();assert.match(await ponta().innerText(),/!\s*vago[^]*titular a sair/);
  await ponta().click();const d=p.locator('dialog.pl-folha');
  assert.match(await d.innerText(),/Ninguém do clube[^]*Barato[^]*Cabe no orçamento e nos salários[^]*Da Lista[^]*Na tua lista Jovens[^\n]*Acaba contrato/);
  await d.getByRole('button',{name:'Seguir Da Lista'}).click();await p.waitForFunction(()=>alvos.some(x=>x.idJogador==='9'&&x.pos==='PL-C'));
  await d.getByRole('button',{name:'Simular Barato'}).click();await p.waitForSelector('#vSimulador:not([hidden]) [data-campo="entradas0valor"]');
  await p.locator('#vSimulador').getByLabel('Juntar um alvo').selectOption({label:'Da Lista · PL'});await p.waitForFunction(()=>cenarios[0].entradas.length===2);
});

teste('modo dinâmico: qualquer combinação de cores de emblema dá um tema legível',async p=>{
  const maus=await p.evaluate(()=>{
    const base=['#ffffff','#111214','#8a8f98','#c8102e','#0a3fa8','#067a46','#ffd400','#e8690b','#7a1f45','#6cabdd','#e8b21e','#4b2a85','#f4a6c0'];
    const tom=h=>{const[L,A,B]=oklabDe(...rgbDe(h));return{l:L,c:Math.hypot(A,B),h:Math.round((Math.atan2(B,A)*180/Math.PI+360)%360)}};
    const maus=[];
    for(const a of base)for(const b of base)for(const c of[null,'#e8b21e','#0a3fa8']){
      if(a===b)continue;
      const{vars:v,topo}=temaDe(papeisDe([a,b,c].filter(Boolean).map(tom)));
      for(const[t,f]of[['--texto','--fundo'],['--texto','--painel'],['--texto','--claro'],['--suave','--fundo'],['--suave','--painel'],['--teal','--fundo'],['--teal','--painel'],['--teal','--claro'],['--sobre','--botao']])
        if(contraste(v[t],v[f])<4.5)maus.push([a,b,c,t,f,contraste(v[t],v[f]).toFixed(2)].join(' '));
      if(contraste(v['--texto'],topo)<4.5)maus.push([a,b,c,'--texto no topo'].join(' '));
    }
    return maus;
  });
  assert.deepEqual(maus,[]);
});

teste('modo dinâmico: usa as cores do emblema, fica guardado e desliga sem deixar nada',async p=>{
  await semEpoca(p);
  await gravar(p,[['1','2035-03-12',{}]]);
  const vars=()=>p.evaluate(()=>[document.documentElement.dataset.clube||'',document.documentElement.dataset.tema,document.documentElement.getAttribute('style')||'',getComputedStyle(document.body).getPropertyValue('--teal').trim()]);
  const antes=await vars();
  await p.evaluate(()=>{location.hash='#definicoes'});
  await p.getByRole('button',{name:'Modo dinâmico'}).click();
  await p.getByText('Falta o emblema do clube').waitFor();assert.deepEqual(await vars(),antes,'sem emblema nada muda');
  // fundo branco, aro dourado e faixa azul
  const png=await p.evaluate(()=>{const t=document.createElement('canvas');t.width=t.height=96;const c=t.getContext('2d');
    c.fillStyle='#e8b21e';c.beginPath();c.arc(48,48,46,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(48,48,36,0,7);c.fill();c.fillStyle='#00408f';c.fillRect(16,40,64,12);return t.toDataURL().split(',')[1]});
  await p.setInputFiles('#dinamico input[type=file]',ficheiro('emblema.png',Buffer.from(png,'base64'),'image/png'));
  await p.waitForFunction(()=>document.documentElement.dataset.clube);
  const[,tema,,teal]=await vars();assert.equal(tema,'claro','principal branca dá fundo claro');
  const[r,g,b]=[1,3,5].map(i=>parseInt(teal.slice(i,i+2),16));assert.ok(r>b&&g>b,'a secundária é o dourado: '+teal);
  assert.equal(await p.locator('.topo .tema-alt').isVisible(),false);
  // nenhum azul da folha de estilo fica por trocar
  assert.deepEqual(await p.evaluate(()=>[...new Set([...document.querySelector('style').textContent.matchAll(/var\(--([ad]-[0-9a-f]+),/g)].map(m=>'--'+m[1]))].filter(n=>!document.documentElement.style.getPropertyValue(n))),[]);
  await p.reload();await p.waitForFunction(()=>document.documentElement.dataset.clube);
  await p.evaluate(()=>{location.hash='#definicoes'});
  await p.getByRole('button',{name:'Cores da app'}).click();
  await p.waitForFunction(()=>!document.documentElement.dataset.clube);
  assert.deepEqual(await vars(),antes);
});

teste('modo dinâmico: o equipamento do clube manda nas cores e o emblema só completa',async p=>{
  await semEpoca(p);
  await gravar(p,[['1','2035-03-12',{Clube:'Clube Um'}]]);
  const r=await p.evaluate(async()=>{
    const pintar=(l,a,f)=>{const t=document.createElement('canvas');t.width=l;t.height=a;f(t.getContext('2d'));return t.toDataURL()};
    // camisola verde às riscas brancas, com sombra nas duas cores; emblema preto e dourado
    const kit=pintar(120,140,c=>{for(let i=0;i<6;i++){c.fillStyle=i%2?'#ffffff':'#0a8a4a';c.fillRect(20,10+i*20,80,20);c.fillStyle=i%2?'#b9b9b9':'#076a30';c.fillRect(20,10+i*20,16,20)}c.fillStyle='#0a8a4a';c.fillRect(5,10,15,50)});
    const emblema=pintar(96,96,c=>{c.fillStyle='#101010';c.fillRect(0,0,96,96);c.fillStyle='#e8b21e';c.fillRect(20,20,40,40)});
    const tons=l=>l.map(k=>k.c<.05?(k.l>.8?'branco':'preto'):k.h>130&&k.h<170?'verde':k.h>60&&k.h<110?'dourado':'?').join();
    fotos.set('#clube',{id:'#clube',dados:emblema});dinamico=true;await modoDinamico();const so=tons(emblemaLido.cores);
    fotos.set('#k|Outro',{id:'#k|Outro',dados:kit});await modoDinamico();const outro=tons(emblemaLido.cores);
    fotos.set('#k|Clube Um',{id:'#k|Clube Um',dados:kit});await modoDinamico();const com=tons(emblemaLido.cores),texto=document.getElementById('dinamico').textContent;
    fotos.set('#k|Clube Um',{id:'#k|Clube Um',dados:'data:image/png;base64,AAAA'});await modoDinamico();
    return{so,outro,com,texto,estragado:tons(emblemaLido.cores),clube:clubeBase};
  });
  assert.equal(r.clube,'Clube Um');assert.equal(r.so,'preto,dourado');assert.equal(r.outro,r.so,'o equipamento de outro clube não conta');
  assert.equal(r.com,'verde,branco,preto');assert.match(r.texto,/equipamento principal/);assert.equal(r.estragado,r.so);
});

// ---- O que mudou desde a importação anterior
const emData=(data,l)=>l.map(([id,,c])=>[id,data,c]);
teste('índice incompleto conta menos na ordem do que um completo',async p=>{
  await gravar(p,gente);
  assert.ok(await p.evaluate(()=>{const i=indice(jogadores.get('1'),'M-C');return i.parcial&&i.ordem<i.v&&i.sabe<100}));
});

teste('tema personalizado: nunca principal e secundária iguais, mantém o claro/escuro e guarda-se por carreira',async p=>{
  await semEpoca(p);
  await gravar(p,[['1','2035-03-12',{}]]);
  await p.evaluate(()=>{location.hash='#definicoes'});
  await p.getByRole('button',{name:'Personalizado'}).click();
  await p.waitForFunction(()=>document.documentElement.hasAttribute('data-pessoal'));
  const cor=(grupo,nome)=>p.getByRole('group',{name:grupo}).getByRole('button',{name:nome,exact:true});
  await cor('Secundária','Vermelho').click();
  await cor('Principal','Vermelho').click();
  await p.waitForFunction(()=>defs.cores?.p==='vermelho');
  await p.locator('[aria-label="Secundária"] button[aria-label="Vermelho"]:disabled').waitFor();
  assert.notEqual(await p.evaluate(()=>defs.cores.s),'vermelho');
  // o interruptor claro/escuro continua à vista e muda o fundo sem largar as cores
  const fundo=()=>p.evaluate(()=>document.documentElement.style.getPropertyValue('--fundo'));
  const escuro=await fundo();await p.locator('#vDefinicoes .tema-alt, [data-sub=definicoes] .tema-alt').first().click();
  await p.waitForFunction(()=>document.documentElement.dataset.tema==='claro');assert.notEqual(await fundo(),escuro);
  await p.reload();await p.waitForFunction(()=>document.documentElement.hasAttribute('data-pessoal')&&defs.cores?.p==='vermelho');
  await p.evaluate(()=>{location.hash='#definicoes'});
  await p.getByRole('button',{name:'Cores da app'}).click();
  await p.waitForFunction(()=>!document.documentElement.dataset.clube&&!document.documentElement.hasAttribute('data-pessoal'));
  // o interruptor da barra lateral liga e desliga o mesmo tema, e o dinâmico toma-lhe o lugar
  const estado=()=>p.evaluate(()=>[$('dinamicoMenu'),$('pessoalMenu')].map(b=>b.getAttribute('aria-checked')).join());
  await p.evaluate(()=>$('pessoalMenu').click());await p.waitForFunction(()=>document.documentElement.hasAttribute('data-pessoal'));
  assert.equal(await estado(),'false,true');
  await p.evaluate(()=>$('dinamicoMenu').click());assert.equal(await estado(),'true,false');
});

teste('GOAT: os reais descem de pontos, os meus entram no lugar que têm no mundo, e o título de seleção soma e vai na cópia',async(p,novo)=>{
  await gravar(p,[est('1',{Jogador:'Um-1','Posição':'PL (C)',Nac:'POR'}),est('2',{Jogador:'Dois-2','Posição':'GR'}),est('3',{Jogador:'Tres-3'})]);
  const c=(ano,equipa,jogos,golos)=>({ano,equipa,jogos,golos});
  await comPrints(p,[print('1',{carreira:[c('34/35','Meu',100,50)],carreiraTotal:{jogos:100,golos:50},premios:[[2034,'Bola de Ouro',1],[2033,'Bola de Ouro',3],[2035,'Jogador do Ano da UEFA',1]]})]);
  assert.ok(await p.evaluate(()=>goatReais.every(r=>goatCamisolas[r[0]]&&goatKits[goatCamisolas[r[0]][1]])&&Object.keys(goatCamisolas).length===100),'cada lenda tem camisola');
  assert.ok(await p.evaluate(()=>goatReais.length===100&&goatReais.every((r,i)=>!i||r[1]<=goatReais[i-1][1])));
  assert.equal(await p.evaluate(()=>goatDe(jogadores.get('1')).pontos),2000+500+700+100*2+50*4);
  assert.deepEqual(await p.evaluate(()=>['Liga dos Campeões','Taça da Liga','Supertaça Europeia','Liga Europa','Premier League','Primeira Liga Portuguesa','League Two'].map(goatTitulo)),['cl','taca','super','le','lf','lp','lm']);
  await p.evaluate(()=>{location.hash='#goat'});await p.waitForSelector('#vLegado .goat-podio');const v=p.locator('#vLegado');
  assert.deepEqual(await v.locator('.goat-col strong').allInnerTexts(),['C. Ronaldo','Messi','Pelé']);
  assert.match(await v.locator('.goat-col.p1 img[alt^="Lugar"]').getAttribute('alt'),/^Lugar 1 da lista GOAT/);
  assert.equal(await v.locator('.goat-faixa').count(),4);assert.equal(await v.locator('.goat-lista li,.goat-grelha li').count(),0,'os patamares chegam fechados');
  // fechada, a página cabe no ecrã
  // também com uma letra mais larga, como a de outros aparelhos
  const cabe=()=>p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight||`rola ${document.documentElement.scrollHeight-innerHeight}px`);
  assert.equal(await cabe(),true,'a GOAT fechada não devia rolar');
  const larga=await p.addStyleTag({content:'body,button{font-family:"DejaVu Sans",Verdana,sans-serif!important}'});
  assert.equal(await cabe(),true,'a GOAT fechada não devia rolar com letra larga');await larga.evaluate(e=>e.remove());
  // abre um patamar de cada vez, e juntos vão do 4.º ao 100.º
  let n=0;for(const k of['10','25','50','100']){await v.locator(`.goat-faixa.t${k}`).click();n+=await v.locator('.goat-lista li,.goat-grelha li').count();assert.equal(await v.locator('.goat-faixa[aria-expanded=true]').count(),1)}
  assert.equal(n,97);await v.locator('.goat-faixa.t10').click();assert.match(await v.locator('.goat-lista li').first().innerText(),/#4\s+Maradona/);
  await v.locator('.goat-faixa.t10').click();assert.equal(await v.locator('.goat-lista li').count(),0);
  await v.getByRole('button',{name:'Só o meu clube'}).click();
  const lugar=await p.evaluate(()=>goatLista().find(x=>x.j?.id==='1').lugar);assert.match(await v.locator('.goat-lista li').first().innerText(),new RegExp(lugar>100?'—':'#'+lugar));
  await v.locator('.goat-lista button').first().click();const d=p.locator('.goat-ficha');assert.match(await d.innerText(),/1× Bola de Ouro[^]*2 000 pts/);
  await d.locator('.goat-selecoes summary').click();await d.getByLabel('Título de seleção').selectOption('mundial');await d.getByLabel('Ano do título').fill('2030');await d.getByRole('button',{name:'Juntar'}).click();
  await p.waitForFunction(()=>goatDe(jogadores.get('1')).pontos===4100);assert.match(await d.innerText(),/Mundial de seleções[^]*500 pts/);
  await d.getByRole('button',{name:'Fechar'}).click();
  await p.evaluate(()=>{location.hash='#j/1'});await noMenu(p,'GOAT');await p.locator('.goat-ficha').getByRole('button',{name:'Fechar'}).click();
  assert.match(await p.evaluate(()=>atalhoGoat(jogadores.get('1')).textContent),/4 100 pts/);
  // quem já não está no plantel sai do filtro do clube
  assert.deepEqual(await p.evaluate(()=>{const j=jogadores.get('1'),u=j.ultima,ha=()=>[...paginaGoat().querySelectorAll('.goat-lista li span:not(.retrato)')].some(e=>e.textContent===curtoNome(j));goatSoClube=true;const antes=ha();j.ultima='2000-01-01';esquecerContas();const depois=ha();j.ultima=u;esquecerContas();goatSoClube=false;return[antes,depois]}),[true,false]);
  const b=await copia(p);await p.click('.pergunta .sec');const q=await novo();await repor(q,b);
  assert.equal(await q.evaluate(()=>goatDe(jogadores.get('1')).pontos),4100);
});

teste('desempenho: procurar o tamanho aos saltos dá o mesmo que experimentar todos, com poucas medições',async p=>{
  const r=await p.evaluate(()=>{const maus=[];let mais=0;
    for(const n of[1,2,17,30])for(let certo=0;certo<=n;certo++)for(let palpite=0;palpite<n;palpite++){
      let c=0;const i=primeiroQueCabe(n,k=>{c++;return k>=certo},palpite);mais=Math.max(mais,c);
      if(i!==Math.min(certo,n-1))maus.push([n,certo,palpite,i]);
    }
    return[maus,mais]});
  assert.deepEqual(r[0],[]);assert.ok(r[1]<=10,'fez '+r[1]+' medições');
});
teste('desempenho: o que fica guardado refaz-se quando os dados, um limite ou a equipa mudam',async p=>{
  const d={'Posição':'PL (C)',Clube:'Teste',Idade:'25','Salário':'€1.000'};
  await gravar(p,[['1','2035-03-12',{...d,Expira:'30/6/2035'}],['2','2035-03-12',{...d,Expira:'30/6/2040'}]]);
  const contratos=()=>p.evaluate(()=>alertas().filter(a=>a.k==='contrato').map(a=>a.j.id+':'+a.urg).sort());
  assert.deepEqual(await contratos(),['1:2']);
  // cada um recebe a sua lista: estragá-la não estraga a seguinte
  assert.deepEqual(await p.evaluate(()=>{alertas().length=0;plantelAtual().length=0;return[alertas().length>0,plantelAtual().length,noPlantelComo({nome:'Teste 2'})?.id]}),[true,2,'2']);
  await p.evaluate(()=>guardarDefs({limites:{contrato:100,contratoUrgente:1}}));await p.waitForFunction(()=>defs.limites?.contrato===100);
  assert.deepEqual(await contratos(),['1:1','2:1']);
  // uma importação nova muda os alertas, e os da anterior continuam a ser os dela
  await gravar(p,[['1','2035-03-20',{...d,Expira:'30/6/2050'}],['2','2035-03-20',{...d,Expira:'30/6/2040'}]]);
  assert.deepEqual(await contratos(),['2:1']);
  assert.deepEqual(await p.evaluate(()=>[alertasEm('2035-03-12'),alertasEm('2035-03-12')].map(l=>l.filter(a=>a.k==='contrato').length)),[2,2]);
});
teste('GOAT: no clube contam taças e provas continentais, e o jogo de um defesa vale 3 pontos',async p=>{
  await gravar(p,[est('1',{Jogador:'Um-1','Posição':'D (C)'})]);
  await comPrints(p,[print('1',{carreira:[{ano:'33/34',equipa:'Outro',jogos:10,golos:1},{ano:'34/35',equipa:'Meu',jogos:30,golos:2}],carreiraTotal:{jogos:40,golos:3},oficiais:[{ano:'34/35',equipa:'Meu',jogos:45,golos:5}]})]);
  assert.equal(await p.evaluate(()=>{clubeBase='Meu';esquecerContas();return goatDe(jogadores.get('1')).pontos}),55*3+6*10);
});

teste('médias: o essencial da posição pesa 3, o desejável 2 e os outros 1',async p=>{
  assert.equal(await p.evaluate(()=>media({a:'20',b:'10',c:'5'},['a','b','c'],pesoAtributo('a','b'))),(60+20+5)/6);
});

teste('temas sazonais da interface: cenário e cores na época, e o interruptor e o modo claro tiram-nos',async p=>{
  assert.equal(await p.evaluate(()=>temaDoDia()&&document.documentElement.dataset.epoca||''),'','de origem estão desligados');await comEpoca(p);
  const estado=()=>p.evaluate(()=>({epoca:document.documentElement.dataset.epoca||'',cenario:!!document.getElementById('cenarioEpoca'),pecas:document.querySelectorAll('.epoca-peca').length,botao:getComputedStyle(document.documentElement).getPropertyValue('--botao').trim()}));
  const em=async d=>{await p.clock.setFixedTime(new Date(d+'T12:00:00'));await p.reload();await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…');return estado()};
  const fora=await em('2028-09-15');assert.deepEqual([fora.epoca,fora.pecas],['',0]);
  for(const[d,k]of[['2028-12-15','natal'],['2028-10-28','halloween'],['2028-04-10','pascoa'],['2028-07-15','verao'],['2028-12-31','anonovo'],['2029-02-13','carnaval']]){
    const e=await em(d);assert.equal(e.epoca,k);assert.ok(e.cenario);assert.notEqual(e.botao,fora.botao,k);
  }
  await p.click('#abrirMenu');await p.click('#temasMenu');
  await p.waitForFunction(()=>!document.documentElement.dataset.epoca);assert.deepEqual(await estado(),fora);
  await p.click('#temasMenu');await p.waitForFunction(()=>document.documentElement.dataset.epoca==='carnaval');
  await p.evaluate(()=>localStorage.setItem('fmhub.tema','claro'));assert.equal((await em('2028-12-15')).epoca,'');
});
teste('temas animados: param sem uso, um toque só não os acorda, e a poupança de bateria tira-os',async p=>{
  await comEpoca(p);
  await p.emulateMedia({reducedMotion:'no-preference'});await p.clock.install({time:new Date('2028-12-15T12:00:00')});await p.reload();
  await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…');
  const parado=()=>p.evaluate(()=>document.documentElement.hasAttribute('data-parado'));
  const tocar=()=>p.evaluate(()=>dispatchEvent(new PointerEvent('pointerdown')));
  assert.ok(await p.locator('.an').count()>0);
  await p.clock.runFor(299000);assert.equal(await parado(),false);await p.clock.runFor(2000);assert.equal(await parado(),true);
  await tocar();await p.clock.runFor(6000);assert.equal(await parado(),true,'um toque só');
  await tocar();await p.clock.runFor(1000);await tocar();await p.clock.runFor(3000);assert.equal(await parado(),true,'ainda na folga');
  await p.clock.runFor(1500);assert.equal(await parado(),false);
  await p.evaluate(()=>document.getElementById('pausaAnim').click());await p.clock.runFor(600000);assert.equal(await parado(),false,'opção desligada');
  await p.evaluate(()=>document.getElementById('poupanca').click());assert.equal(await p.locator('.an').count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.dataset.epoca),'natal');
});
teste('temas sazonais: aparecem na época certa e a Páscoa acompanha o calendário',async p=>{
  const t=await p.evaluate(()=>['2028-11-30','2028-12-01','2028-12-29','2029-01-07','2028-10-31','2028-04-02','2028-04-23','2028-04-24','2027-03-28','2028-07-15','2028-09-01'].map(d=>temaDoDia(new Date(d+'T12:00:00'))));
  assert.deepEqual(t,['','natal','natal','','halloween','pascoa','pascoa','','pascoa','verao','']);
  // Passagem de Ano passa à frente do Natal; o Carnaval vai do sábado gordo à terça (em 2029 é a 13 de fevereiro)
  const novos=await p.evaluate(()=>['2028-12-29','2028-12-30','2029-01-02','2029-01-03','2029-02-09','2029-02-10','2029-02-13','2029-02-14'].map(d=>temaDoDia(new Date(d+'T12:00:00'))));
  assert.deepEqual(novos,['natal','anonovo','anonovo','','','carnaval','carnaval','']);
  assert.deepEqual(await p.evaluate(()=>['2026-12-30','2026-12-31','2027-01-01','2027-01-02'].map(d=>temasNovos.anoQueVem(new Date(d+'T12:00:00')))),[2027,2027,2027,2027]);
  assert.deepEqual(await p.evaluate(()=>['2027-12-31','2028-12-30','2030-01-01'].map(d=>temasNovos.anoQueVem(new Date(d+'T12:00:00')))),[2028,2029,2030]);
  // os Santos só em Portugal; fora, o fim de junho continua a ser Verão
  const santos=pt=>p.evaluate(pt=>{const antes=emPortugal;emPortugal=()=>pt;const r=['2029-05-31','2029-06-01','2029-06-25','2029-06-30'].map(d=>temaDoDia(new Date(d+'T12:00:00')));emPortugal=antes;return r},pt);
  assert.deepEqual(await santos(true),['','santos','santos','verao']);
  assert.deepEqual(await santos(false),['','','verao','verao']);
});
teste('road to glory: sugere da formação, segue, pinta o metal alcançado e a cópia guarda a escolha',async(p,novo)=>{
  await p.evaluate(async()=>{
    const linha=(ano,equipa,jogos)=>({ano,equipa,jogos,golos:2,assist:1,nota:7});
    await gravar([['1',{Idade:'20',Clube:'Meu'}],['2',{Idade:'18',Clube:'Meu'}],['3',{Idade:'29',Clube:'Meu'}],['4',{Idade:'19',Clube:'Meu'}]].map(([id,c])=>({id,data:'2035-02-12',campos:{IDU:id,Jogador:'Teste '+id,'Posição':'M (C)',...c}})),[],[],[],
      [['1',[linha('34/35','Meu',60),linha('33/34','Meu',60)]],['2',[linha('34/35','Meu',3)]],['3',[linha('34/35','Meu',300)]],['4',[linha('34/35','Meu',9),linha('33/34','Outro',9)]]].map(([id,carreira])=>({id,data:'2035-02-12',quando:1,carreira,oficiais:carreira,posicoes:{},dados:{},funcoes:[],stats:[]})));
    await mostrar();location.hash='#gloria';
  });
  const v=p.locator('#vLegado');await v.locator('.estrada-c .bola-c').nth(1).waitFor();
  assert.deepEqual(await p.evaluate(()=>[...seguidos].sort()),[['1','segue'],['2','segue']],'começa só com os jovens cujo primeiro clube é o nosso');
  await v.locator('.bola-c').first().click();await p.locator('dialog.ficha-c .topo-g').waitFor();await p.locator('dialog.ficha-c').getByRole('button',{name:'Fechar'}).click();
  await p.evaluate(()=>{location.hash='#gloria/2'});await v.getByRole('button',{name:'Deixar de seguir'}).click();await v.getByText('Deixados de fora (1)').waitFor();
  await v.getByRole('combobox',{name:'Juntar outro jovem'}).selectOption('4');await v.locator('.estrada-c .bola-c').nth(1).waitFor();
  assert.equal(await v.locator('.estrada-c .bola-c').count(),2);await v.locator('.estrada-c .bola-c.m-bronze, .estrada-c .bola-c').first().waitFor();
  assert.equal(await v.getByRole('button',{name:'Pistas'}).count(),0);
  assert.equal(await v.locator('.lado-c').getAttribute('href'),'#goat');
  assert.match(await v.locator('.ultimo').innerText(),/chegou aos 100 jogos/);
  // tocar num jogador abre o mapa dele, com o momento dos 100 jogos
  await v.locator('.ultimo').click();await v.locator('.mapa-c').waitFor();
  assert.equal(await v.locator('.momento-c.m-bronze').count(),1);
  const nome=v.locator('.troca-g strong'),primeiro=await nome.textContent();
  await v.getByRole('button',{name:'Jogador seguinte'}).click();await v.getByText('2 de 2').waitFor();
  assert.notEqual(await nome.textContent(),primeiro);
  await p.evaluate(()=>deslizar(-1));await v.getByText('1 de 2').waitFor();
  await v.getByRole('button',{name:'Deixar de seguir'}).click();await v.locator('.estrada-c').waitFor();
  assert.equal(await v.locator('.estrada-c .bola-c').count(),1);
  const b=await copia(p);await p.click('.pergunta .sec');const q=await novo();await repor(q,b);
  assert.deepEqual(await q.evaluate(()=>[...seguidos].sort()),[['1','nao'],['2','nao'],['4','segue']]);
});

teste('GOAT: diz quanto falta ao melhor do plantel para entrar no top 100',async p=>{
  await gravar(p,[['1','2035-02-12',{Clube:'Meu',Jogador:'Um Novo','Posição':'PL (C)',Idade:'20'}]]);
  await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'',carta:'',selecao:[{t:'mundial',a:'2034'}],quando:1}]);await mostrar();location.hash='#goat'});
  const f=p.locator('#vLegado .goat-meu');await f.waitFor();
  const{porta,meu}=await p.evaluate(()=>({porta:goatLista()[99].pontos,meu:goatDe(jogadores.get('1')).pontos}));
  assert.ok(meu>0);assert.equal((await f.locator('small').innerText()).replace(/\D/g,''),String(porta-meu+1)+'100');
  await f.click();
  // a ficha tem a moldura do patamar, o lugar, os pontos e as conquistas
  await p.locator('.goat-ficha .goat-cab h2').waitFor();assert.equal(await p.locator('.goat-ficha .goat-placas>span').count(),2);await p.locator('.goat-ficha .goat-conq').waitFor();
});

teste('coleção: os quatro livros na estante; as Molduras cabem numa página, as Edições têm separadores, e nada rola',async p=>{
  await gravar(p,[['1','2035-02-12',{Clube:'Meu',Jogador:'Um','Posição':'PL (C)'}],['2','2035-02-12',{Clube:'Meu',Jogador:'Dois','Posição':'GR'}]]);
  const semRolar=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&document.documentElement.scrollWidth<=innerWidth),true,await p.evaluate(()=>location.hash+' '+innerHeight+' '+document.documentElement.scrollHeight));
  for(const altura of[844,667]){
    await p.setViewportSize({width:390,height:altura});await p.evaluate(()=>{location.hash='#plantel'});await p.evaluate(()=>{location.hash='#estante'});
    assert.equal(await p.locator('#vEstante button.na-estante').count(),4);await semRolar();
    // o mesmo espaço em cima e em baixo
    const[a,b]=await p.evaluate(()=>{const r=document.querySelector('#vEstante .estante').getBoundingClientRect();return[r.top-document.querySelector('.topo').getBoundingClientRect().bottom,document.querySelector('nav').getBoundingClientRect().top-r.bottom]});
    assert.ok(Math.abs(a-b)<3,a+' / '+b);
    await p.getByRole('button',{name:/^Molduras/}).click();await p.locator('#vMolduras .prova').waitFor();await semRolar();
    // o provador: as cinco molduras no guarda-roupa; é só para ver, escolher é no álbum
    assert.deepEqual(await p.locator('#vMolduras .prova-peca span').allTextContents(),['Bronze','Prata','Ouro','Lenda','Ultimate']);
    assert.equal(await p.locator('#vMolduras .prova-confirmar').count(),0);
    await p.locator('#vMolduras .prova-peca.m-iris').click();await p.locator('#vMolduras .prova-nome strong',{hasText:'Ultimate'}).waitFor();
    assert.equal(await p.locator('#vMolduras .prova-falta').innerText(),'Precisa de um selo Ultimate');
    await p.locator('#vMolduras .prova-nome').click();await p.locator('dialog[open]').getByText('Um selo Ultimate.').waitFor();await p.keyboard.press('Escape');
    await p.evaluate(()=>{location.hash='#edicoes'});await p.locator('#vEdicoes .f-edicoes').waitFor();await semRolar();
    // um separador por categoria, todos dentro da capa; só os temas têm páginas
    assert.equal(await p.locator('#vEdicoes [role=tab]').count(),3);assert.equal(await p.locator('#vEdicoes .bolsa-ed').count(),3);assert.equal(await p.locator('#vEdicoes .virar').count(),0);
    assert.equal(await p.evaluate(()=>{const c=document.querySelector('#vEdicoes .capa').getBoundingClientRect(),f=document.querySelector('#vEdicoes .seps-ed').getBoundingClientRect();return f.left>=c.left&&f.right<=c.right&&f.top>=c.top}),true);
    await p.locator('#vEdicoes').getByRole('tab',{name:'Individual'}).click();await p.locator('#vEdicoes .nome-ed').first().click();await p.locator('dialog[open]').getByText('Ainda ninguém o ganhou.').waitFor();await p.keyboard.press('Escape');
    await p.locator('#vEdicoes').getByRole('tab',{name:'Época',exact:true}).click();assert.equal(await p.locator('#vEdicoes .bolsa-ed').count(),6);await semRolar();
    await p.locator('#vEdicoes').getByRole('tab',{name:'Temas'}).click();assert.equal(await p.locator('#vEdicoes .tema-ed').count(),4);await semRolar();
    await p.locator('#vEdicoes').getByRole('button',{name:'Página seguinte'}).click();assert.ok(await p.locator('#vEdicoes .tema-ed').count()>=2);assert.ok(await p.locator('#vEdicoes').getByRole('button',{name:'Página seguinte'}).isDisabled());
  }
});
teste('álbum: filtros, ordem, capa que abre, canto dobrado e temas no menu lateral',async p=>{
  await comEpoca(p);
  await gravar(p,Array.from({length:12},(_,i)=>[String(i+1),'2035-02-12',{Clube:'Meu',Jogador:'J'+String(i+1).padStart(2,'0'),'Posição':i<2?'GR':'PL (C)'}]));
  await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{location.hash='#cartas'});
  await p.getByRole('button',{name:'Abrir'}).click();await p.waitForSelector('.capa-album',{state:'detached'});
  const nomes=()=>p.locator('#colecao .album:not(.virando) .quem-c strong').allTextContents();
  const canto=p.getByRole('button',{name:'Virar a página'});await canto.click();await p.waitForSelector('.virando',{state:'detached'});
  assert.equal((await nomes()).length,3);
  // depois da última folha do álbum vem a contracapa, e dela volta-se
  await canto.click();await p.locator('#colecao .contra-capa').waitFor();await p.getByRole('button',{name:'Voltar a abrir'}).click();await p.waitForSelector('.contra-capa',{state:'detached'});assert.equal((await nomes()).length,3);
  await p.getByRole('button',{name:'Página anterior'}).click();await p.waitForSelector('.virando',{state:'detached'});assert.equal((await nomes()).length,9);
  await p.getByRole('button',{name:'Filtros'}).click();await p.getByRole('button',{name:'GR',exact:true}).click();await p.getByRole('button',{name:'Ver 2 cartas'}).click();
  assert.equal((await nomes()).length,2);assert.equal(await p.locator('.menu-album b').textContent(),'1');
  await p.getByRole('button',{name:'Filtros'}).click();await p.getByRole('button',{name:'Limpar'}).click();await p.getByRole('button',{name:'Ver 12 cartas'}).click();
  await p.getByRole('button',{name:'Moldura'}).click();await p.getByRole('button',{name:'Nome'}).click();assert.equal((await nomes())[0],'J01');
  await p.getByRole('button',{name:'Nome'}).click();await p.locator('.ordens').getByRole('button',{name:'Nome'}).click();await p.getByRole('button',{name:'Fechar'}).click();assert.equal((await nomes())[0],'J12');
  // voltar a entrar mostra a capa outra vez, e um toque em qualquer sítio abre-a
  await p.evaluate(()=>{location.hash='#estante'});await p.getByRole('button',{name:/^Álbum de cartas/}).click();await p.locator('.capa-album').click({position:{x:60,y:60}});await p.waitForSelector('.capa-album',{state:'detached'});
  // o livro dos selos: capa, canto, filtros e ordem
  await p.evaluate(()=>{location.hash='#stamps'});await p.locator('.livro .capa-album').getByRole('button',{name:'Abrir'}).click();await p.waitForSelector('.capa-album',{state:'detached'});
  const titulo=()=>p.locator('#vStamps .folhas:not(.virando) h2').first().innerText();assert.equal(await titulo(),'Comum');
  await canto.click();await p.waitForSelector('.virando',{state:'detached'});assert.equal(await titulo(),'Incomum');
  await p.getByRole('button',{name:'Filtros'}).click();await p.getByRole('button',{name:'Ultimate'}).click();await p.getByRole('button',{name:/^Ver \d+ selos$/}).click();assert.equal(await titulo(),'Ultimate');
  // depois da última folha vem a contracapa, e dela volta-se ao livro
  await canto.click();await p.locator('.contra-capa').waitFor();assert.equal(await canto.count(),0);
  await p.getByRole('button',{name:'Voltar a abrir'}).click();await p.waitForSelector('.contra-capa',{state:'detached'});assert.equal(await titulo(),'Ultimate');
  await p.getByRole('button',{name:'Filtros'}).click();await p.getByRole('button',{name:'Limpar'}).click();await p.getByRole('button',{name:'Ver 31 selos'}).click();
  await p.locator('.menus-album').getByRole('button',{name:'Raridade'}).click();await p.locator('.ordens').getByRole('button',{name:'Nome'}).click();assert.equal(await titulo(),'Nome');
  assert.equal(await p.locator('#vStamps .casas button').count(),9);assert.doesNotMatch(await p.innerText('#vStamps'),/Three-Peat|Capitão Eterno/);
  await p.click('#abrirMenu');const t=p.getByRole('switch',{name:'Temas sazonais'});assert.equal(await t.getAttribute('aria-checked'),'true');await t.click();
  assert.ok(await p.evaluate(()=>document.body.classList.contains('sem-temas')));await p.reload();await p.waitForFunction(()=>document.body.classList.contains('sem-temas'));
});

teste('selos De ferro e Cadeado, troféus sem desenhos repetidos e recordes contra marcas reais',async p=>{
  await gravar(p,[['1','2035-03-12',{Idade:'25',Clube:'Teste'}]]);
  const r=await p.evaluate(()=>{
    const imp=(data,lesao)=>({id:'1',data,lesao,dataLesao:data});
    printsTodos.length=0;printsTodos.push(imp('2033-09-01',null),imp('2033-12-01',null),imp('2034-03-01',null));
    const limpa=semParagens('1',2033);
    printsTodos.push(imp('2034-04-01',{desde:'2034-03-20',volta:'2034-05-01'}));
    const lesionado=semParagens('1',2033),poucas=semParagens('1',2032);
    printsTodos.push({id:'1',data:'2034-05-01',seguidos:{n:6,ano:2033}},{id:'1',data:'2035-01-01',seguidos:{n:2,ano:2034}});
    const nomes=['Primeira Liga Portuguesa','Segunda Liga Portuguesa','Liga 3','Taça de Portugal','Mundial de Clubes','Taça Intercontinental','Serie A','Coppa Italia'];
    historia.push(...nomes.map((n,i)=>({id:'t'+i,tipo:'trofeu',nome:n,epoca:'2030/31'})));
    return{limpa,lesionado,poucas,serie:seguidosDe('1').n,formas:new Set(nomes.map(silhuetaDe)).size,total:nomes.length,
      reais:comparacaoReal('e','golos',{j:jogadores.get('1'),q:{anos:[]},c:{ano:'2033/34'},n:70}).textContent};
  });
  assert.deepEqual([r.limpa,r.lesionado,r.poucas,r.serie,r.formas],[true,false,false,6,r.total]);
  assert.match(r.reais,/Messi.*73.*70.*Gerd Müller.*67/);
});

teste('épocas contra a história: só na liga certa, pela média por jogo, e a carreira toda diz que é só liga',async p=>{
  await gravar(p,[['1','2035-03-12',{Idade:'25',Clube:'Teste'}]]);
  const r=await p.evaluate(()=>{
    const tab={equipas:18,jogos:34,v:32,e:2,d:0,gm:90,gs:20,pontos:98},ep=(nome,epoca)=>({id:'e|'+epoca+'|'+nome,tipo:'epoca',epoca,nome,lugar:1,quando:1,tabela:tab});
    const sem=(historia.length=0,historia.push(ep('Liga Inventada','2030/31')),historia[0].tabela={...tab,d:2},epocasContraHistoria());
    const outras=['Serie A Betano','Austrian Bundesliga','Liga Portugal 2','Scottish Premiership'].map(ligaReal);
    historia.length=0;historia.push(ep('Primeira Liga Portuguesa','2034/35'),{id:'t',tipo:'trofeu',epoca:'2034/35',nome:'Taça de Portugal'},{id:'c',tipo:'trofeu',epoca:'2034/35',nome:'Liga dos Campeões'});
    const linhas=[...epocasContraHistoria().querySelectorAll('.reais')].map(x=>x.textContent);
    return{sem,outras,linhas,carreira:comparacaoReal('t','golos',{j:jogadores.get('1'),q:{anos:[]},n:995}).textContent};
  });
  assert.equal(r.sem,null);assert.deepEqual(r.outras,[undefined,undefined,undefined,undefined]);
  assert.match(r.linhas[0],/^Pontos.*2034\/35 · 2,88 por jogo98.*Porto.*91.*Sporting.*90/);
  assert.match(r.linhas[2],/^Golos · Primeira Liga.*Sporting.*123.*2034\/35.*90/);
  assert.match(r.linhas[3],/^Sem derrotas.*2034\/35.*Arsenal.*Porto.*Leverkusen/);
  assert.match(r.linhas[4],/^Triplete.*2034\/35.*Celtic.*PSG/);
  assert.match(r.carreira,/só liga.*995.*Cristiano Ronaldo.*992/);
});

teste('lista GOAT: a lenda com total mostra a carreira toda; sem ele, o campeonato',async p=>{
  await gravar(p,[['1','2035-03-12',{Idade:'25',Clube:'Teste'}]]);
  const ver=nome=>p.evaluate(nome=>{abrirGoat({real:goatReais.find(r=>r[0]===nome),pontos:1});const d=[...document.querySelectorAll('dialog.goat-ficha')].at(-1),t=d.textContent;d.close();return t},nome);
  assert.match(await ver('Messi'),/1[\s.]?224 jogos e 937 golos na carreira/);
  assert.match(await ver('Netzer'),/pelo menos 445 jogos e 126 golos na carreira/);
  assert.deepEqual(await p.evaluate(()=>goatReais.filter(r=>!goatTotais[r[0]]&&!goatMinimos[r[0]]).map(r=>r[0])),[]);
});

/* ---------- Coleção: stamps ---------- */
teste('stamps: só o que os dados confirmam, no livro e na carta, com escolha até 4, aviso dos novos e cópia',async(p,novo)=>{
  await gravar(p,['1','2','3','4'].map(i=>est(i,{Jogador:'J'+i,Clube:'Meu','Posição':i==='4'?'GR':'PL (C)'})));
  const e=(ano,jogos,golos,extra,equipa='Meu')=>({ano,equipa,jogos,golos,assist:10,nota:7,...extra});
  await comPrints(p,[print('1',{carreira:[e('32/33',40,40),e('33/34',40,40),e('34/35',40,40,{nota:7.6,mec:15})]}),print('2',{carreira:[e('31/32',9,0,{},'Outro'),e('34/35',20,0)]}),print('3',{carreira:[e('34/35',5,0)]}),print('4',{carreira:[e('33/34',130,0,{semSofrer:110})]})]);
  const t=(id,epoca,nome)=>({id,tipo:'trofeu',epoca,nome,lugar:null,notas:'',quando:1});
  await p.evaluate(async l=>{await gravar([],[],[],l);await mostrar()},[t('a','2032/33','Liga dos Campeões'),t('b','2033/34','Liga dos Campeões'),t('c','2033/34','Liga Nacional'),t('d','2033/34','Taça do País'),t('e','2033/34','Supertaça')]);
  const ganhos=id=>p.evaluate(id=>[...stampsDe(id)].map(x=>x[0]).sort(),id);
  const um=await ganhos('1');for(const x of['jogos','golos','golos100','assist','hdj','champions','campeao','taca','triplete','casa'])assert.ok(um.includes(x),x);
  for(const x of['threepeat','golos200','lenda','capitao','limpo25','dez'])assert.ok(!um.includes(x),x);
  // quem não jogou a época não ganha o troféu dela, e quem veio de fora não é da academia
  assert.deepEqual(await ganhos('2'),[]);assert.deepEqual((await ganhos('4')).filter(x=>x.startsWith('limpo')),['limpo100','limpo25']);
  await p.evaluate(()=>{location.hash='#cartas'});await p.waitForSelector('.album .colecao');
  // sem aviso no topo e sem janela à primeira; a bolinha está na carta até a abrires
  assert.equal(await p.locator('dialog').count(),0);assert.equal(await p.locator('.aviso-stamps').count(),0);
  await p.evaluate(()=>{location.hash='#j/1'});await p.locator('.mini-carta .ponto-novo').waitFor();await p.locator('.mini-carta').click();await p.waitForSelector('.mini-carta .ponto-novo',{state:'detached'});
  assert.deepEqual(await p.evaluate(()=>[cartaPorVer('1'),cartaPorVer('4'),stampsNovos().length]),[false,true,0]);
  await p.getByRole('button',{name:'Fechar'}).click();await p.evaluate(()=>{location.hash='#cartas'});await p.waitForSelector('.album .colecao');
  assert.equal(await p.locator('.album button').first().locator('.stamps-c img').count(),4);
  assert.equal(await p.getByRole('switch',{name:'Mostrar selos'}).count(),0);assert.equal(await p.locator('#vCartas [role=switch]').count(),0);
  // a Coleção abre nos dois álbuns fechados, mesmo depois de se ter estado dentro de um
  await p.evaluate(()=>{location.hash='#hoje'});await p.click('#navColecao');await p.waitForSelector('#vEstante .estante');assert.equal(await p.locator('#vEstante .folha,#vEstante .album').count(),0);
  await p.getByRole('button',{name:/^Álbum de cartas/}).click();await p.getByRole('button',{name:'Voltar à Coleção'}).click();
  await p.getByRole('button',{name:/^Livro de Selos/}).click();await p.waitForSelector('#vStamps .folha');
  assert.equal(await p.locator('#vStamps .folha h2').innerText(),'Comum');await p.getByRole('button',{name:'Página seguinte'}).click();assert.equal(await p.locator('#vStamps .folha h2').innerText(),'Incomum');
  await p.evaluate(()=>deslizar(1));await p.evaluate(()=>deslizar(1));await p.evaluate(()=>deslizar(1));assert.equal(await p.locator('#vStamps .folha h2').innerText(),'Ultimate');
  await p.getByRole('button',{name:'Selo secreto'}).first().click();assert.match(await p.innerText('.folha-stamp'),/\? \? \?[\s\S]*«/);assert.doesNotMatch(await p.innerText('.folha-stamp'),/Three-Peat|Capitão/);await p.getByRole('button',{name:'Fechar'}).click();
  await p.getByRole('button',{name:'Triplete'}).click();assert.match(await p.innerText('.folha-stamp'),/Triplete[\s\S]*Ganho por: J1/);
  // o nome leva à carta, aberta sobre o álbum e sem capa
  await p.locator('.folha-stamp .nome-s').filter({hasText:/^J1$/}).click();await p.locator('dialog.mostra').waitFor();assert.equal(await p.locator('.capa-album').count(),0);assert.match(await p.getAttribute('dialog.mostra','aria-label'),/J1/);
  await p.locator('dialog.mostra').getByRole('button',{name:'Fechar'}).click();await p.evaluate(()=>{location.hash='#stamps'});await p.waitForSelector('#vStamps .folha');
  // o capitão na final marca-se à mão na carta
  await p.locator('#vStamps').getByRole('button',{name:'Voltar à Coleção'}).click();await p.getByRole('button',{name:/^Álbum de cartas/}).click();await p.locator('.album').getByRole('button',{name:/^Carta de J1\b/}).click();
  const grande=p.locator('dialog.mostra');
  await p.evaluate(()=>abrirRegistos('1'));await p.getByRole('button',{name:'Foi capitão e jogou a final de 2033/34'}).click();await p.getByRole('button',{name:'✓ Foi capitão e jogou a final de 2033/34'}).waitFor();assert.ok((await ganhos('1')).includes('capitao'));
  // um novo com a carta cheia pergunta se troca; a escolha nunca passa de 4
  const jan=p.getByRole('dialog',{name:'Selos desbloqueados'});assert.match(await jan.innerText(),/Capitão Eterno[\s\S]*carta cheia/);
  assert.equal(await p.evaluate(()=>postosDe('1').includes('capitao')),false);await jan.getByRole('button',{name:'Mais tarde'}).click();await p.locator('.registos-j').getByRole('button',{name:'Fechar'}).click();
  await p.getByRole('button',{name:'Escolher selos'}).click();const c=p.locator('.escolher-s');
  assert.equal(await c.locator('[aria-pressed=true]').count(),4);await c.locator('[aria-pressed=false]').first().click();assert.equal(await c.locator('[aria-pressed=true]').count(),4);
  await c.locator('[aria-pressed=true]').first().click();await c.getByRole('button',{name:'Capitão Eterno'}).click();await p.getByRole('button',{name:'Guardar',exact:true}).click();
  await p.waitForFunction(()=>postosDe('1').includes('capitao'));
  const b=await copia(p);const q=await novo();await repor(q,b);
  assert.deepEqual(await q.evaluate(()=>[postosDe('1').length,postosDe('1').includes('capitao'),stampsNovos().filter(x=>x.j.id==='1').length]),[4,true,0]);
});

teste('anular a última importação repõe o que havia e não mexe no que se mudou depois',async p=>{
  const ver=()=>p.evaluate(async()=>(await todos('registos')).map(r=>r.data+' '+r.id+' '+r.campos.Idade).sort());
  await importar(p,ficheiro('a.html',html(['IDU','Jogador','Idade'],['1','Um','20'])),['2035-02-01']);
  await importar(p,ficheiro('b.html',html(['IDU','Jogador','Idade'],['1','Um','21'],['2','Dois','30'])),['2035-03-01']);
  await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'nota minha',quando:Date.now()}]);await mostrar()});
  await abrirDados(p);await p.getByRole('button',{name:'Anular última importação'}).click();await p.click('.pergunta button:not(.sec)');
  await p.waitForFunction(()=>/Importação anulada/.test(document.getElementById('msgCopia').textContent));
  assert.deepEqual(await ver(),['2035-02-01 1 20']);
  assert.equal(await p.evaluate(async()=>(await todos('notas'))[0].texto),'nota minha');
  assert.equal(await p.isVisible('#anular'),false);
});

teste('cartas especiais: só com o feito, escolhidas na carta, aniversário pela data real, torneio à mão e cópia',async(p,novo)=>{
  const hoje=await p.evaluate(()=>{const d=new Date();return d.getDate()+'/'+(d.getMonth()+1)}),outroDia=hoje==='3/1'?'4/1':'3/1';
  await gravar(p,['1','2','3','4'].map(i=>est(i,{Jogador:'J'+i,Clube:'Meu','Posição':'PL (C)',Nac:'POR','Data Nasc.':(i==='4'?hoje:outroDia)+'/2008 (27 anos)','Internacionalizações':i==='1'?'30':'0',Golos:'9'})));
  const e=(ano,jogos,nota)=>({ano,equipa:'Meu',jogos,golos:10,assist:5,nota});
  await comPrints(p,[print('1',{carreira:[e('32/33',30,7.8),e('33/34',30,7.8),e('34/35',30,7.8)]}),print('2',{carreira:[e('33/34',30,7)]}),print('3',{carreira:[e('33/34',2,9)]}),print('4',{carreira:[e('33/34',20,6)]})]);
  const t=(id,epoca,nome)=>({id,tipo:'trofeu',epoca,nome,lugar:null,notas:'',quando:1});
  await p.evaluate(async l=>{await gravar([],[],[],l);await mostrar()},[t('a','2032/33','Liga dos Campeões'),t('b','2033/34','Liga dos Campeões'),t('c','2033/34','Liga Nacional'),t('d','2033/34','Taça do País')]);
  const de=id=>p.evaluate(id=>especiaisDe(pessoa(id)),id);
  // a TOTY não sai dos números: só da equipa do ano da liga lida do save, e dura uma época
  assert.deepEqual(await de('1'),['marcador','garcom']);
  // os selos Ultimate não dão edição: abrem a moldura Arco-íris
  assert.deepEqual(await p.evaluate(()=>extrasDe(pessoa('1')).map(x=>x[0])),['iris']);
  const onze=(id,ano)=>p.evaluate(async([id,ano])=>{await gravar([],[],[],[],[{...prints.get(id),premios:[[ano,'Equipa do Ano da Primeira Liga',1]]}]);await mostrar()},[id,ano]);
  await onze('1',2034);assert.deepEqual(await de('1'),['toty','marcador','garcom']);
  await onze('2',2033);assert.ok(!(await de('2')).includes('toty'));
  const classe=id=>p.evaluate(id=>cartaoColecao(pessoa(id)).className,id);
  assert.ok(!(await classe('1')).includes('especial'));assert.ok((await classe('4')).includes('esp-aniversario'));
  await p.evaluate(()=>abrirCartao('1'));const d=p.locator('dialog.mostra');
  await d.locator('.escolha-carta').getByRole('button',{name:'Equipa do Ano',exact:true}).click();await d.locator('.colecao.esp-toty').waitFor();
  assert.equal(await d.locator('.colecao .nivel').textContent(),'Equipa do Ano');
  await p.evaluate(()=>abrirRegistos('1'));const r=p.locator('dialog.registos-j');await r.locator('.torneios-c summary').click();await r.getByLabel('Ano do torneio').fill('2034');await r.locator('.torneios-c').getByRole('button',{name:'Juntar'}).click();await p.waitForFunction(()=>torneiosDe('1').length===1);await r.getByRole('button',{name:'Fechar',exact:true}).click();await d.getByRole('button',{name:'Fechar',exact:true}).click();await p.evaluate(()=>abrirCartao('1'));
  await d.getByRole('button',{name:'Internacional',exact:true}).click();await d.locator('.colecao.esp-internacional .esp-bandeira').waitFor();
  await p.waitForFunction(()=>document.querySelector('dialog .esp-bandeira')?.naturalWidth>0);
  assert.match(await d.locator('.colecao .dados-c').textContent(),/Golos.*Ast.*Class\. Ger\./);
  // a imagem para partilhar também se faz com a bandeira
  assert.ok(await p.evaluate(async()=>(await imagemCartao(pessoa('1'))).size>1000));
  const b=await copia(p),q=await novo();await repor(q,b);
  assert.deepEqual(await q.evaluate(()=>[cartaoColecao(pessoa('1')).className.includes('esp-internacional'),torneiosDe('1').map(x=>x.n+x.a)]),[true,['Mundial2034']]);
});

teste('cartas GOAT: só no top 100, escolhidas na carta, com o patamar, o lugar e os pontos, também na imagem',async p=>{
  await gravar(p,['1','2'].map(i=>est(i,{Jogador:'J'+i,Clube:'Meu','Posição':'PL (C)',Nac:'POR'})));
  const de=()=>p.evaluate(()=>especiaisDe(pessoa('1')));
  assert.ok(!(await de()).includes('goat'));
  const dar=n=>p.evaluate(async n=>{await gravar([],[],[{id:'1',texto:'',carta:'goat',selecao:Array.from({length:n},(_,i)=>({t:'bdo',a:String(1960+i)})),quando:Date.now()}]);await mostrar()},n);
  await dar(40);
  assert.ok((await de()).includes('goat'));
  await p.evaluate(()=>abrirCartao('1'));const c=p.locator('dialog.mostra .colecao');
  await p.locator('dialog.mostra .colecao.esp-goat.goat-1 .goat-frente').waitFor();
  assert.match(await c.locator('.goat-frente').getAttribute('alt'),/^Lugar 1 da lista GOAT/);
  await p.waitForFunction(()=>[...document.querySelectorAll('dialog .goat-fundo,dialog .goat-frente')].every(i=>i.naturalWidth>0));
  assert.ok(await p.evaluate(async()=>(await imagemCartao(pessoa('1'))).size>1000));
  // fora do top 100 a carta escolhida volta à normal
  await dar(1);
  assert.ok(!(await p.evaluate(()=>cartaoColecao(pessoa('1')).className)).includes('esp-goat'));
  assert.deepEqual(await p.evaluate(()=>[1,2,3,10,11,25,26,50,51,100].map(l=>patamaresGoat.find(x=>l<=x[0])[1])),['1','2','3','10','25','25','50','50','100','100']);
});

teste('carta grande: moldura e tema em quadrados, só as ganhas, e vão na cópia',async(p,novo)=>{
  await comEpoca(p);
  await gravar(p,[est('1',{Jogador:'Um-1'})]);await comPrints(p,[print('1',{carreira:[{ano:'34/35',equipa:'Meu',jogos:260}]})]);
  await p.evaluate(()=>abrirCartao('1'));const d=p.locator('dialog.mostra'),carta=d.locator('.colecao'),q=n=>d.getByRole('button',{name:n,exact:true});
  assert.match(await carta.getAttribute('class'),/prata/);
  // as bloqueadas vêm escondidas e mostram-se a pedido
  assert.equal(await q('Moldura dos 400 jogos').count(),0);assert.equal(await q('Equipa do Ano').count(),0);
  await d.getByRole('button',{name:/^Ver bloqueadas/}).click();assert.ok(await q('Moldura dos 400 jogos').isDisabled());assert.ok(await q('Partilhar imagem').isVisible());assert.ok(await q('Escolher selos').isVisible());
  await q('Moldura dos 100 jogos').click();await d.locator('.colecao.bronze').waitFor();assert.equal(await q('Moldura dos 100 jogos').getAttribute('aria-pressed'),'true');
  // o sazonal só se escolhe na sua época (o relógio do teste fica no Halloween); edições por ganhar ficam apagadas
  await p.evaluate(()=>{temaDoDia=()=>'halloween';document.querySelector('dialog.mostra').remove();abrirCartao('1')});await d.locator('.colecao.tema-halloween').waitFor();
  assert.ok(await q('Natal').isDisabled());assert.ok(await q('Equipa do Ano').isDisabled());assert.ok(await q('Bola de Ouro').isDisabled());
  // a carta segue o tema do ecrã: com o sazonal desligado não leva nenhum, mesmo escolhido
  await q('Halloween').click();await p.waitForFunction(()=>notas.get('1').tema==='');
  await p.evaluate(()=>{porSazonal(false);document.querySelector('dialog.mostra').remove();abrirCartao('1')});await d.locator('.colecao:not(.tema)').waitFor();
  assert.ok(await q('Halloween').isDisabled());
  // fora de época, o tema que o ecrã mostra é o que a carta oferece
  await p.evaluate(()=>{porTemaFora('natal');porSazonal(true);document.querySelector('dialog.mostra').remove();abrirCartao('1')});await d.locator('.colecao.tema-natal').waitFor();
  assert.ok(await q('Halloween').isDisabled());await p.evaluate(()=>porTemaFora(null));
  assert.ok(await p.evaluate(async()=>(await imagemCartao(pessoa('1'))).size>1000));
  const b=await copia(p),r=await novo();await repor(r,b);assert.deepEqual(await r.evaluate(()=>[notas.get('1').moldura,notas.get('1').tema]),['bronze','']);
  await p.evaluate(()=>{document.querySelectorAll('dialog').forEach(x=>x.remove());abrirCartao('1')});await q('Moldura dos 250 jogos').click();await d.locator('.colecao.prata').waitFor();await q('Sem sazonal').click();await d.locator('.colecao:not(.tema)').waitFor();
  assert.equal(await p.evaluate(()=>notas.get('1').moldura),'');
});

teste('carta grande: setas entre jogadores; a ficha veste a edição e a Arco-íris',async p=>{
  await p.setViewportSize({width:390,height:844});
  await gravar(p,[est('1',{Jogador:'Um-1','Posição':'PL (C)',Nac:'POR'}),est('2',{Jogador:'Dois-2','Posição':'PL (C)'})]);
  await comPrints(p,[print('1',{carreira:Array.from({length:10},(_,i)=>({ano:`${34-i}/${35-i}`,equipa:'Meu',jogos:62,golos:12}))}),print('2',{carreira:[{ano:'34/35',equipa:'Meu',jogos:20,golos:1}]})]);
  await p.evaluate(()=>abrirCartao('1'));const d=p.locator('dialog.carta-grande');
  // as setas ficam fora do retângulo da janela e dentro do ecrã
  const janela=await d.boundingBox();await p.waitForTimeout(400);
  const[a,b]=[await d.getByRole('button',{name:'Jogador anterior'}).boundingBox(),await d.getByRole('button',{name:'Jogador seguinte'}).boundingBox()];
  const j=await d.boundingBox();assert.ok(a.x>=0&&a.x+a.width<=j.x&&b.x>=j.x+j.width&&b.x+b.width<=390,JSON.stringify([janela,j,a,b]));
  await d.getByRole('button',{name:'Jogador seguinte'}).click();assert.match(await d.getAttribute('aria-label'),/Dois/);
  await d.getByRole('button',{name:'Jogador seguinte'}).click();assert.match(await d.getAttribute('aria-label'),/Um/);
  await p.keyboard.press('ArrowLeft');assert.match(await d.getAttribute('aria-label'),/Dois/);await p.keyboard.press('ArrowRight');
  await d.getByRole('button',{name:/^Ultimate/}).click();await d.locator('.colecao.mx-iris>.coroa-linha').waitFor();
  assert.ok(await p.evaluate(async()=>(await imagemCartao(pessoa('1'))).size>1000));
  await p.evaluate(()=>{document.querySelectorAll('dialog').forEach(x=>x.remove());location.hash='#j/1'});
  await p.locator('#vPerfil .cabeca.mx-iris').waitFor();
  await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'',carta:'internacional',torneios:[{n:'Mundial',a:'2034'}],quando:Date.now()}]);await mostrar()});
  await p.locator('#vPerfil .cabeca.ed-internacional .ed-arte').waitFor({state:'attached'});
});

teste('edições de uma época: valem só na época seguinte e o cronómetro explica-o',async p=>{
  await gravar(p,['1','2','3'].map(i=>est(i,{Jogador:'J'+i,'Posição':'PL (C)'})));
  const e=(ano,golos)=>({ano,equipa:'Meu',jogos:30,golos,assist:1,nota:6.5});
  await comPrints(p,[print('1',{carreira:[e('33/34',20),e('32/33',1)]}),print('2',{carreira:[e('33/34',2),e('32/33',30)]}),print('3',{carreira:[e('33/34',1),e('32/33',1)]})]);
  // o melhor marcador é só o da última época terminada
  assert.deepEqual(await p.evaluate(()=>['1','2'].map(i=>especiaisDe(pessoa(i)).includes('marcador'))),[true,false]);
  await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'',carta:'marcador',quando:Date.now()}]);await mostrar();abrirCartao('1')});
  await p.locator('dialog.carta-grande').getByRole('button',{name:'Dura só esta época: Melhor Marcador'}).click();
  assert.match(await p.locator('dialog.folha-stamp').innerText(),/renovada/);
});

teste('carta grande: vira e o verso diz porque tem a moldura e a edição',async p=>{
  await gravar(p,[est('1',{Jogador:'J1',Nac:'POR','Internacionalizações':'12'})]);
  await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'',carta:'internacional',torneios:[{n:'Mundial',a:'2034'}],quando:1}]);await mostrar();abrirCartao('1')});
  const d=p.locator('dialog.carta-grande'),gira=d.locator('.gira');
  await d.locator('.carta-3d').click();await d.locator('.gira.virada').waitFor();
  const verso=await d.locator('.verso-carta').textContent();
  for(const x of['Internacional','12 internacionalizações','Mundial 2034','Mundial ’34','Internacionalizações','Sem moldura'])assert.ok(verso.includes(x),x);
  // cada símbolo explica-se sem virar a carta; o toque fora só fecha a caixa
  await d.locator('.v-dado').nth(1).click();assert.equal(await d.locator('.v-dica').textContent(),'Jogos no clube');assert.match(await gira.getAttribute('class'),/virada/);
  await d.getByRole('button',{name:'Virar a carta'}).click();assert.equal(await gira.getAttribute('class'),'gira');
});

teste('carta grande: a quem tem Bola de Ouro a edição é dela, mas pode tirar-se',async p=>{
  await gravar(p,[est('1',{Jogador:'Um-1'})]);await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'',bolas:['2034'],quando:1}]);await mostrar();abrirCartao('1')});
  const d=p.locator('dialog.mostra'),q=n=>d.getByRole('button',{name:n,exact:true});
  await d.locator('.colecao.bola').waitFor();await q('Sem edição').click();await d.locator('.colecao:not(.bola)').waitFor();
  await q('Bola de Ouro').click();await d.locator('.colecao.bola').waitFor();await q('Sem moldura').click();assert.equal(await q('Sem moldura').getAttribute('aria-pressed'),'true');assert.equal(await d.locator('.colecao.bola').count(),1,'a moldura não tira a edição');
});

teste('aviso de selos: cada selo aparece uma vez e abre os jogadores que o ganharam',async p=>{
  await p.setViewportSize({width:390,height:844});
  const ids=['1','2','3','4','5','6'],nomes=['Rui Teste','Tom Exemplo','Ivo Modelo','Leo Ensaio','Gil Prova','Max Amostra'];
  await gravar(p,ids.map((id,i)=>[id,'2035-03-12',{Jogador:nomes[i],'Posição':'PL (C)',Clube:'Meu'}]));
  const e=(ano,golos)=>({ano,equipa:'Meu',jogos:40,golos,assist:9,nota:7.6});
  await comPrints(p,ids.map((id,i)=>print(id,{carreira:[e('33/34',i?20:60),e('32/33',i?20:50),e('31/32',20)]})));
  await p.evaluate(async()=>{await gravar([],[],[],[{...defs,id:'definicoes',tipo:'definicoes',stamps:{},quando:Date.now()}]);await mostrar();document.querySelectorAll('dialog').forEach(x=>x.remove());abrirNovos()});
  const d=p.locator('dialog.folha-stamp'),nomesDosSelos=await d.locator('.novos-s strong').allInnerTexts();
  assert.equal(new Set(nomesDosSelos).size,nomesDosSelos.length);
  assert.equal(await d.locator('h2').innerText(),nomesDosSelos.length+' selos desbloqueados');
  if(process.env.FOTO)await p.screenshot({path:process.env.FOTO+'-fechado.png'});
  const g=d.locator('.varios').filter({has:p.locator('small',{hasText:'6 jogadores'})}).first();
  assert.equal(await g.locator('li').first().isVisible(),false);
  await g.locator('summary').click();assert.equal(await g.locator('li').count(),6);assert.ok(await g.locator('li').last().isVisible());
  if(process.env.FOTO){await g.locator('summary').click();await d.locator('.varios summary').last().click();await d.evaluate(x=>x.scrollTop=x.scrollHeight);await p.screenshot({path:process.env.FOTO+'-aberto.png'})}
  // depois de trocar, o aviso volta com o mesmo selo aberto
  const trocar=d.locator('details[open] li button');
  if(await trocar.count()){await trocar.first().click();await p.getByRole('button',{name:'Guardar',exact:true}).click();await d.locator('.novos-s').waitFor();assert.equal(await d.locator('details[open]').count(),1)}
  await d.getByRole('button',{name:'Visto'}).click();await p.waitForFunction(()=>stampsNovos().length===0);
});

teste('selos na carta grande: tocar ou passar o rato mostra a descrição, sem dizer quem mais o tem',async p=>{
  await gravar(p,[est('1',{Jogador:'Um-1'})]);await comPrints(p,[print('1',{carreira:[{ano:'34/35',equipa:'Meu',jogos:120}]})]);
  await p.evaluate(()=>abrirCartao('1'));await p.evaluate(()=>document.querySelectorAll('dialog.folha-stamp').forEach(x=>x.remove()));
  const selo=p.locator('dialog.carta-grande .stamps-c img').first();
  await selo.hover();assert.match(await p.locator('.dica-selo').innerText(),/\S/);await p.mouse.move(2,2);await p.locator('.dica-selo').waitFor({state:'detached'});
  await selo.click();const j=p.locator('dialog.selo-um');await j.waitFor();assert.doesNotMatch(await j.innerText(),/Ganho por|ninguém/);
  await j.getByRole('button',{name:'Fechar'}).click();assert.ok(await p.locator('dialog.carta-grande').isVisible());
});

teste('carta Internacional: os torneios jogados vêm do Sync, juntam-se aos anteriores e vão na cópia',async(p,novo)=>{
  await gravar(p,[est('1',{Jogador:'Um-1',Nac:'POR','Internacionalizações':'30'})]);
  const trazer=torneios=>p.evaluate(async torneios=>{const a=prints.get('1'),b={id:'1',data:'2035-02-12',quando:2,posicoes:{},dados:{},funcoes:[],stats:[],torneios};await gravar([],[],[],[],[a?juntarPrint(a,b):b]);await mostrar()},torneios);
  // convocado sem jogar não chega
  await trazer([{ano:2032,nome:'Europeu',jogos:0}]);assert.ok(!(await p.evaluate(()=>especiaisDe(pessoa('1')))).includes('internacional'));
  await trazer([{ano:2034,nome:'Mundial',jogos:6}]);await trazer([{ano:2033,nome:'Gold Cup',jogos:2}]);
  assert.deepEqual(await p.evaluate(()=>[especiaisDe(pessoa('1')).includes('internacional'),torneiosDe('1').map(t=>t.n+' '+t.a),prints.get('1').torneios.length]),[true,['Gold Cup 2033','Mundial 2034'],3]);
  const b=await copia(p),q=await novo();await repor(q,b);assert.equal(await q.evaluate(()=>torneiosDe('1').length),2);
});

teste('Histórico em telemóvel pequeno continua legível',async p=>{
  await gravar(p,[est('1',{Jogador:'Um-1',Nac:'POR'})]);
  await p.evaluate(()=>gravar([],[],[],[{id:'c',tipo:'trofeu',nome:'Taça A',epoca:'2034/35',notas:'',quando:1},{id:'l',tipo:'epoca',nome:'Liga A',epoca:'2033/34',lugar:1,notas:'',quando:1}]).then(mostrar));
  await p.setViewportSize({width:360,height:640});await p.evaluate(()=>{location.hash='#epocas'});await p.locator('#vLegado .linha-epocas').waitFor();await p.waitForTimeout(300);
  const z=await p.evaluate(()=>+document.getElementById('vLegado').style.zoom||1);assert.ok(z>.55,'encolheu para '+z);
});

// o código QR de "http://192.168.1.9:47124/abcdefghijkmnpqr", uma linha por número
const qrDoPC='hpmk5b,det83l,fch9wd,fci8nx,fc9opp,dehlc1,hpm2yn,8wii9s,f8kvuz,apixgx,hr2e2u,cysao9,9i4ino,fg6qlz,aoibcb,cdy9na,gs99ea,alt1p2,f7p90s,auq72w,cajegs,8wb5zv,hq047u,df7b4l,fcgpoc,fcqll0,fckk31,dej4n6,hpv612';
const qrOutro='13synz,u5kqp,yjo0t,ykacd,yk21p,u6ukh,13umpr,k162o,yu1do,wviqq,zutd7,mkz8h,o082f,u0ch6,vpddn,w6ne9,u5xbo,k1nvc,13tqaf,u728o,ykdmd,yjaov,yjwnh,u4ji1,13umm7';
teste('leitor do código do PC: lê pela câmara, recusa outros códigos e desliga a câmara',async p=>{
  const mostrar=codigo=>p.evaluate(codigo=>{
    const linhas=codigo.split(',').map(x=>[...x].reduce((n,d)=>n*36n+BigInt(parseInt(d,36)),0n).toString(2).slice(1));
    const tela=document.createElement('canvas'),c=tela.getContext('2d');tela.width=tela.height=(linhas.length+8)*8;
    const pintar=()=>{c.fillStyle='#fff';c.fillRect(0,0,tela.width,tela.height);c.fillStyle='#000';linhas.forEach((l,y)=>[...l].forEach((v,x)=>+v&&c.fillRect((x+4)*8,(y+4)*8,8,8)))};
    pintar();setInterval(pintar,50);
    navigator.mediaDevices.getUserMedia=async()=>window.camara=tela.captureStream(20);
    window.buscarAoPC=pc=>{window.qrLido=pc};lerCodigoPC();
  },codigo);
  await mostrar(qrOutro);const d=p.locator('dialog.leitor-qr');
  await p.waitForFunction(()=>/código QR não é o do FM HUB Sync/.test(document.querySelector('dialog.leitor-qr p')?.textContent));
  await d.getByRole('button',{name:'Fechar'}).click();
  await p.waitForFunction(()=>camara.getTracks()[0].readyState==='ended');
  assert.equal(await p.evaluate(()=>camara.getTracks()[0].readyState),'ended');
  await mostrar(qrDoPC);await p.waitForFunction(()=>window.qrLido);
  assert.equal(await p.evaluate(()=>qrLido),'192.168.1.9:47124/abcdefghijkmnpqr');assert.equal(await d.count(),0);
  assert.equal(await p.evaluate(()=>camara.getTracks()[0].readyState),'ended');
});
teste('Wrapped: quem mais melhorou e quem mais piorou nos atributos',async p=>{
  const at=(x,y)=>({'Cab':x,'Fnl':y,'Pas':'10','Téc':'10','Mar':'10','Des':'10'});
  await p.evaluate(async l=>{await gravar(l,[],[],[],['1','2','3'].map(id=>({id,data:'2035-05-20',quando:1,carreira:[{ano:'34/35',equipa:'Meu',jogos:10,golos:1,assist:0,nota:7}],posicoes:{},dados:{}})));await mostrar()},[['2034-08-01','10','10','10','10'],['2035-05-20','13','14','8','7']].flatMap(([data,a,b,c,d])=>
    [['1','Sobe Muito',a,b],['2','Desce Muito',c,d],['3','Igual','10','10']].map(([id,n,x,y])=>({id,data,campos:{IDU:id,Jogador:n,Idade:'24',Clube:'Meu',Equipa:'A','Posição':'M (C)',Jogos:'10',...at(x,y)}}))));
  const t=await p.evaluate(()=>ecrasWrapped(2034).find(e=>e.nome==='atributos').c.map(x=>x.textContent).join('|'));
  assert.match(t,/Quem mais melhorouSMSobe Muito\+7Finalização\+4Cabeceamento\+3/);assert.match(t,/Quem mais piorouDMDesce Muito−5Finalização−3Cabeceamento−2/);
});
teste('conquistas: Forreta pede 10 a custo zero na mesma época, sem empréstimos',async p=>{
  const r=await p.evaluate(async()=>{
    await gravar([{id:'1',data:'2035-02-12',campos:{IDU:'1',Jogador:'Ana',Idade:'24',Clube:'Meu','Posição':'M (C)'}}]);
    const t=(n,data,valor)=>({id:`t|${data}|J${n}|entrada`,tipo:'transferencia',sentido:'entrada',data,nome:'J'+n,clube:'Outro',valor,quando:1});
    // 9 a zero em 2034/35 (verão e janeiro), mais um empréstimo e um pago
    const nove=[1,2,3,4,5,6,7,8,9].map(n=>t(n,n<5?'2034-07-05':'2035-01-10',n===9?'0 €':'Livre'));
    await gravar([],[],[],[...nove,t(10,'2035-01-12','Empréstimo'),t(11,'2035-01-13','500.000 €'),t(12,'2035-07-02','Livre')]);await mostrar();
    const antes=calcularConquistas().get('forreta');
    await gravar([],[],[],[t(13,'2035-01-20','Livre')]);await mostrar();
    return[antes,calcularConquistas().get('forreta'),obrigatoriasConq.some(c=>c[0]==='forreta')];
  });
  assert.deepEqual(r,[{n:9},{ano:2034},false]);
});

teste('programador: escondido, edita só a carreira de teste e não toca na verdadeira',async p=>{
  await gravar(p,[['1','2035-03-12',{'Posição':'D (C)',Idade:'20',Clube:'Meu',...atributos('10')}]]);
  await comPrints(p,[print('1',{carreira:[{ano:'34/35',equipa:'Meu',jogos:12,golos:1}],carreiraTotal:{jogos:12,golos:1}})]);
  assert.equal(await p.locator('#navProgramador,#chipTeste').count(),0);
  const tudo=()=>p.evaluate(async()=>JSON.stringify(await Promise.all(['registos','notas','historia','prints'].map(todos))));
  const antes=await tudo();
  // a palavra verdadeira não vem para o repositório: o teste põe a sua
  await p.evaluate(async()=>{resumoDev=await resumir('experiencia')});
  // manter o dedo na versão e escrever a palavra
  await p.evaluate(()=>{location.hash='#inicio'});await p.click('.simbolo >> visible=true').catch(()=>p.click('#vInicio .logo'));
  await p.locator('.sobre-versao').click({delay:1700});
  await p.getByLabel('Palavra-passe').fill('errada');await p.getByRole('button',{name:'Entrar'}).click();
  assert.equal(await p.locator('dialog.prog').count(),0);
  await p.click('.simbolo >> visible=true').catch(()=>p.click('#vInicio .logo'));await p.locator('.sobre-versao').click({delay:1700});
  await p.getByLabel('Palavra-passe').fill('experiencia');await p.getByRole('button',{name:'Entrar'}).click();
  await p.getByRole('button',{name:'Criar cópia da carreira aberta'}).click();
  await p.waitForSelector('#chipTeste');await p.waitForFunction(()=>jogadores.size===1);
  await p.click('#chipTeste');const d=p.locator('dialog.prog');
  await d.getByText('Atributos',{exact:true}).click();await d.getByRole('button',{name:'Tudo a 20'}).click();await d.getByRole('button',{name:'Guardar atributos'}).click();
  await p.waitForFunction(()=>jogadores.get('1').campos.Pas==='20');
  await d.getByText('Épocas (jogos, golos, Caminhada)').click();await d.getByLabel('Jogos').fill('5');await d.getByRole('button',{name:'Juntar época'}).click();
  await d.getByRole('button',{name:'Guardar épocas'}).click();await p.waitForFunction(()=>conquistas(jogadores.get('1')).jogos===35);
  await d.getByText('GOAT: prémios, troféus e pontos').click();await d.getByLabel(/Pontos a somar/).fill('5000');await d.getByRole('button',{name:'Guardar pontos'}).click();
  await p.waitForFunction(()=>goatDe(jogadores.get('1')).pontos>5000);
  await d.getByRole('button',{name:'Dar prémio'}).click();await p.waitForFunction(()=>premiosDe(jogadores.get('1')).length===1);
  await d.getByRole('button',{name:'Dar troféu'}).click();await p.waitForFunction(()=>historia.some(x=>x.tipo==='trofeu'));
  await d.getByRole('button',{name:'Dar título'}).click();await p.waitForFunction(()=>notas.get('1')?.selecao?.length===1);
  await d.getByText('A Caminhada',{exact:true}).click();await d.getByRole('button',{name:'Seguir',exact:true}).click();await p.waitForFunction(()=>seguidos.get('1')==='segue');
  // não se exporta, não conta para o perfil e não é dona de ficheiros
  assert.match(await p.evaluate(()=>copiaTexto().catch(e=>e.message)),/não se exporta/);
  assert.deepEqual(await p.evaluate(()=>{const c=carreiras.lista[carreiras.aberta];return[c.teste,c.conquistas,c.curriculo,c.ids]}),[true,undefined,undefined,[]]);
  await d.getByRole('button',{name:'Voltar à minha carreira'}).click();
  await p.waitForFunction(()=>!document.getElementById('chipTeste')&&jogadores.size===1);
  assert.equal(await tudo(),antes);
  // jogadores inventados
  // a página recarregou: o aparelho guardou o resumo da palavra do teste, e com a verdadeira já não abre
  assert.equal(await p.locator('#navProgramador').count(),0);
  await p.evaluate(async()=>{resumoDev=await resumir('experiencia');pintarDev()});
  await p.locator('#navProgramador').evaluate(a=>a.click());await p.getByRole('button',{name:'Criar carreira com jogadores inventados'}).click();
  await p.waitForFunction(()=>document.getElementById('chipTeste')&&jogadores.size===22);
  await p.click('#chipTeste');await p.locator('dialog.prog').getByRole('button',{name:'Apagar esta carreira de teste'}).click();
  await p.waitForFunction(()=>!document.getElementById('chipTeste')&&jogadores.size===1);
  assert.equal(await tudo(),antes);
});

teste('cópia com conquistas de perfil: repõe-se sem aviso de registos desconhecidos',async p=>{
  await gravar(p,[['1','2035-03-12',{Idade:'18',Clube:'Teste'}]]);
  await p.evaluate(()=>gravar([],[],[],[{id:'conquistas',tipo:'conquistas',ganhas:{a:1,b:null},quando:1}]));
  const b=JSON.parse(await p.evaluate(()=>copiaTexto()));assert.ok(b.historia.some(x=>x.tipo==='conquistas'));
  await repor(p,Buffer.from(JSON.stringify(b)));
  assert.doesNotMatch(await p.textContent('#msgCopia'),/por ler|ficaram de fora|não conhec/i);
  assert.equal(await p.evaluate(()=>document.querySelector('#msgCopia').classList.contains('mau')),false);
});

teste('ecrãs: nada passa da largura, do telemóvel pequeno ao deitado, ao tablet e ao computador',async p=>{
  await gravar(p,[['1','2035-03-12',{Idade:'18',Clube:'Teste',Jogador:'Nome Muito Comprido Inventado','Posição':'D (E), DA (E), M (C)'}],['2','2035-03-12',{Idade:'30',Clube:'Teste','Posição':'GR'}]]);
  for(const[width,height]of[[320,568],[844,390],[820,1180],[1280,720],[1440,900]]){
    await p.setViewportSize({width,height});
    for(const h of['hoje','plantel','j/1','estante','epocas','planeamento','financas']){
      await p.evaluate(h=>{location.hash='#'+h},h);await p.waitForTimeout(120);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),h+' '+width+'x'+height);
    }
  }
});

teste('visita curta: quatro ecrãs à chegada e, no fim, propõe a completa',async p=>{
  await p.setViewportSize({width:390,height:844});await gravar(p,[['1','2035-03-12',{'Posição':'PL (C)'}]]);await p.evaluate(()=>abrirNoHoje());
  const d=p.locator('aside.visita'),seguinte=d.locator('.accoes button:not(.sec)');
  await p.getByRole('button',{name:'Ver a app',exact:true}).click();
  for(const t of['Clube','Plantel','Coleção','A Caminhada']){
    await p.waitForFunction(t=>document.querySelector('aside.visita h2')?.textContent===t,t);
    assert.equal(await d.locator('.fazer li').count(),1);assert.match(await d.innerText(),/ de 4/);
    await feito(p,d);await seguinte.click();
  }
  await p.locator('dialog.fim-visita[open]').waitFor();assert.equal(await p.evaluate(()=>location.hash),'#hoje');
  await p.getByRole('button',{name:'Ver a visita completa',exact:true}).click();await d.waitFor();assert.match(await d.innerText(),/ de 13/);
});

teste('visita: o que se toca no Legado não fica por baixo do cartão',async p=>{
  await p.setViewportSize({width:390,height:844});await gravar(p,[['1','2035-03-12',{}]]);
  await p.evaluate(()=>{const g=passosVisita.splice(0,8);visitar();globalThis.repor_=g});
  await p.waitForFunction(()=>document.querySelector('.visita-aqui'));await p.waitForTimeout(300);
  assert.ok(await p.evaluate(()=>document.querySelector('.visita-aqui').getBoundingClientRect().bottom<=document.querySelector('aside.visita').getBoundingClientRect().top),'tapado');
});

teste('clube de exemplo: abre-se sem dados, sai sem deixar rasto e os dados verdadeiros nunca entram nele',async p=>{
  const bases=()=>p.evaluate(async()=>(await indexedDB.databases()).map(x=>x.name).filter(n=>n.startsWith(basePrincipal)&&!n.includes('anular')));
  const abrirEx=async()=>{await p.evaluate(()=>{location.hash='#inicio'});await p.getByRole('button',{name:/^Ver com um clube de exemplo/}).click();await p.waitForFunction(()=>typeof jogadores!=='undefined'&&jogadores.size>20&&document.querySelector('.chegada'))};
  const pronta=()=>p.waitForFunction(()=>document.getElementById('estado')?.textContent!=='A verificar…'&&!document.getElementById('chipTeste'));
  await abrirEx();assert.equal((await bases()).length,2);assert.equal(await p.evaluate(()=>emExemplo()&&emTeste()),true);
  await assert.rejects(p.evaluate(()=>copiaTexto()),/exemplo não se exporta/);
  assert.equal(await p.evaluate(()=>/undefined|NaN/.test(document.body.innerText)),false);
  // continua a ser o exemplo depois de fechar e abrir
  await p.reload();await p.locator('#chipTeste').click();await p.getByRole('button',{name:'Sair e trazer o meu clube'}).click();
  await pronta();assert.equal((await bases()).length,1);assert.equal(await p.evaluate(()=>jogadores.size),0);
  // importar com o exemplo aberto
  await abrirEx();
  const copia={app:'fmclubhub',versao:1,registos:[{id:'7',data:'2035-03-12',quando:1,campos:{IDU:'7',Jogador:'Nome Inventado',Clube:'Teste'}}],fotos:[],notas:[],historia:[],prints:[]};
  await p.evaluate(()=>{location.hash='#copias'});await p.setInputFiles('#copia',{name:'c.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(copia))});
  await p.locator('dialog[open]').getByRole('button',{name:'Continuar'}).click();
  await p.locator('dialog[open] .accoes button:not(.sec)').click();
  await pronta();await p.waitForSelector('.chegada');
  assert.deepEqual(await p.evaluate(()=>[[...jogadores.keys()],location.hash,Object.keys(carreiras.lista).length]),[['7'],'#hoje',1]);assert.equal((await bases()).length,1);
});

teste('idioma: um aparelho novo começa no idioma dele; quem já usava a app fica como estava',async p=>{
  const abrir=async(locale,antes)=>{
    const c=await p.context().browser().newContext({locale});if(antes)await c.addInitScript(()=>localStorage.setItem('fmhub.temas','x'));
    const q=await c.newPage();await q.goto(p.url().split('#')[0]);const r=await q.evaluate(()=>[EM_INGLES,localStorage.getItem('idioma')]);await c.close();return r;
  };
  assert.deepEqual(await abrir('en-GB'),[true,'en']);assert.deepEqual(await abrir('pt-BR'),[false,'pt']);assert.deepEqual(await abrir('en-GB',true),[false,null]);
});

teste('provador: a primeira de cada moldura no clube tem cerimónia, uma só vez',async p=>{
  const epocas=n=>[print('1',{carreira:Array.from({length:n},(_,i)=>({ano:`${34-i}/${35-i}`,equipa:'Meu',jogos:60,golos:1}))})];
  await gravar(p,[est('1',{Jogador:'Um-1','Posição':'PL (C)'}),est('2',{Jogador:'Dois-2','Posição':'MC'})]);await comPrints(p,epocas(2));
  await p.evaluate(()=>{location.hash='#estante'});await p.waitForFunction(()=>defs.molduras?.includes('bronze'));
  await comPrints(p,epocas(5));
  await p.waitForFunction(()=>moldurasNovas().length===1);
  await p.evaluate(()=>{location.hash='#molduras'});const palco=p.locator('#vMolduras .prova.festa.fechada');await palco.waitFor();
  await p.locator('#vMolduras').getByRole('button',{name:'Abrir a cortina'}).click();await p.locator('#vMolduras .prova.festa.aberta .prova-carta .colecao.prata').waitFor();
  await p.locator('#vMolduras .festa-botoes').getByRole('button',{name:'Continuar'}).click();
  await p.locator('#vMolduras .prova:not(.festa) .prova-peca').first().waitFor();
  assert.equal(await p.evaluate(()=>moldurasNovas().length),0);
  // outro jogador a chegar à mesma moldura já não é novidade
  await comPrints(p,[print('2',{carreira:Array.from({length:5},(_,i)=>({ano:`${34-i}/${35-i}`,equipa:'Meu',jogos:60,golos:1}))})]);
  await p.waitForFunction(()=>conquistas(pessoa('2')).nivel[0]==='prata');
  assert.equal(await p.evaluate(()=>moldurasNovas().length),0);
});

teste('livros: as Edições abrem no primeiro separador com algo ganho; quem chega aos 600 jogos tem a Lenda e a Arco-íris',async p=>{
  await gravar(p,[est('1',{Jogador:'Um-1','Posição':'PL (C)'})]);
  await comPrints(p,[print('1',{carreira:Array.from({length:10},(_,i)=>({ano:`${34-i}/${35-i}`,equipa:'Meu',jogos:61,golos:1}))})]);
  await p.evaluate(()=>{location.hash='#molduras'});const palco=p.locator('#vMolduras .prova-carta');
  // a Lenda do Clube e a Ultimate levam a coroa; as outras não
  await palco.locator('.coroa-linha').waitFor({state:'attached'});
  await p.locator('#vMolduras .prova-peca.m-ouro').click();await palco.locator('.colecao.ouro').waitFor();assert.equal(await palco.locator('.coroa-linha').count(),0);
  await p.locator('#vMolduras .prova-peca.m-iris').click();await palco.locator('.colecao.mx-iris>.coroa-linha').waitFor({state:'attached'});
  // experimentar não muda a carta de ninguém
  assert.equal(await p.evaluate(()=>notas.get('1')?.moldura),undefined);
});

teste('Por tratar mostra os mesmos avisos do clube que o bloco conta',async p=>{
  await gravar(p,[['1','2035-03-12',{Clube:'Teste','Equipa do Clube':'Equipa A',Expira:'30/6/2035'}]]);
  const n=await p.evaluate(()=>{location.hash='#hoje';paginaHoje();return[document.querySelector('.b-alerta .bloco-lado').getAttribute('aria-label'),document.querySelector('#faixaClube>a').textContent]});
  assert.equal(n[0].replace(/\D/g,''),n[1].replace(/\D/g,''));
  await p.evaluate(()=>{location.hash='#alertas'});await p.locator('#vAlertas').getByText('Contratos: 1 a acabar').click();await p.waitForFunction(()=>location.hash==='#salarios');
});

teste('sem jogadores importados, só com troféus escritos à mão ou antigos jogadores, todos os ecrãs abrem',async p=>{
  const abrir=()=>p.evaluate(()=>Object.keys(pintores).flatMap(v=>{history.replaceState(null,'','#'+v);try{navegar();return[]}catch(e){return[v+': '+e.message]}}));
  await p.evaluate(async()=>{await gravar([],[],[],[{id:'t1',tipo:'trofeu',epoca:'2033/34',nome:'Taça Inventada',lugar:null,notas:''},{id:'t2',tipo:'trofeu',epoca:'2034/35',nome:'Taça Inventada',lugar:null,notas:''}]);await mostrar()});
  assert.deepEqual(await abrir(),[]);
  assert.deepEqual(await p.evaluate(()=>[anoEpoca(),anoJogo(),sequencia(historia.filter(x=>x.tipo==='trofeu')).length]),[2034,'2035',2]);
  await p.evaluate(async()=>{await gravar([],[],[],[{id:'a|9',tipo:'antigo',idJogador:'9',nome:'Antigo Inventado',posicao:'PL (C)',data:'2035-03-12',oficiais:[{ano:'2033/34',equipa:'Teste',jogos:10,golos:2}]}]);await mostrar()});
  assert.deepEqual(await abrir(),[]);
  // as janelas que pedem um ano também abrem
  await p.evaluate(()=>abrirGoat({j:pessoa('9'),pontos:0,linhas:[]}));assert.equal(await p.locator('dialog.goat-ficha input[type=number]').getAttribute('placeholder'),'2035');
});

teste('dinheiro: "8 milhões" são milhões, negativos não entram, e 999 600 não se escreve "1000 mil"',async p=>{
  const l=await p.evaluate(()=>['8 milhões','1 milhão','1,5 milhoes','2 mil milhões','8 mil','8M','50k','12,5M','50.000','-5','−5','abc',''].map(lerDinheiro));
  assert.deepEqual(l,[8e6,1e6,1.5e6,2e9,8e3,8e6,5e4,12.5e6,5e4,null,null,null,null]);
  assert.deepEqual(await p.evaluate(()=>['50,000','1,250,000','£50,000','1 250 000','1,235 M€','1,5','5m'].map(lerDinheiro)),[5e4,1.25e6,5e4,1.25e6,1.235e6,1.5,5e3]);
  // o que a app mostra num campo volta a ler-se igual
  const voltas=[800,1000,9310,50000,999600,1234567,12500000];assert.deepEqual(await p.evaluate(l=>l.map(n=>lerDinheiro(mostrarDinheiro(n))),voltas),voltas);
  const v=await p.evaluate(()=>[curto(999499),curto(999500),curto(1e6),valorFin(999600),valorFin(-999600),valorFin(999400)]);
  assert.deepEqual(v.map(x=>x.replace(/\s/g,' ')),['999 mil €','1 M€','1 M€','1 M€','−1 M€','999 mil €']);
});

teste('o que se muda à mão fica, mesmo com dados vindos de um relógio adiantado; uma cópia mais antiga não ganha',async p=>{
  const r=await p.evaluate(async()=>{
    const x={id:'t1',tipo:'trofeu',epoca:'2034/35',nome:'Do PC',lugar:null,notas:''},nome=async()=>(await todos('historia')).find(y=>y.id==='t1').nome,daqui=Date.now(),l=[];
    await gravar([],[],[{id:'1',texto:'do PC',quando:daqui+6e5}],[{...x,quando:daqui+6e5}],[],'recente');
    await gravar([],[],[{id:'1',texto:'à mão',quando:daqui}],[{...x,nome:'À mão',quando:daqui}]);l.push(await nome(),(await todos('notas'))[0].texto);
    await gravar([],[],[],[{...x,quando:daqui+6e5}],[],'recente');l.push(await nome());
    await gravar([],[],[],[{id:'definicoes',tipo:'definicoes',quando:daqui+6e5,limites:{contrato:12}}],[],'recente');await mostrar();await guardarDefs({limites:{contrato:3}});l.push(limite('contrato'));
    return l});
  assert.deepEqual(r,['À mão','à mão','À mão',3]);
});

teste('definições: duas janelas abertas não apagam a escolha uma da outra',async(p,novo,c)=>{
  await gravar(p,[['1','2035-03-12',{Clube:'Teste'}]]);
  const q=await c.newPage();await q.goto(p.url());await q.waitForFunction(()=>{try{return jogadores.size===1}catch{return false}});
  await p.evaluate(()=>guardarDefs({limites:{contrato:7}}));await q.evaluate(()=>guardarDefs({nomesFM:true}));
  const d=await q.evaluate(async()=>(await todos('historia')).find(x=>x.id==='definicoes'));
  assert.equal(d.limites.contrato,7);assert.equal(d.nomesFM,true);
});

teste('alvos: abrir para editar e guardar sem mexer não muda o salário nem o preço',async p=>{
  await gravar(p,[['1','2035-03-12',{Clube:'Teste'}]]);
  await p.evaluate(()=>{guardarAlvo({id:'z',tipo:'alvo',nome:'Alvo Inventado',pos:'D-C',estado:'acompanhar',valor:1234567,salario:50000}).then(()=>editarAlvo(alvos[0]))});
  await p.locator('.pergunta button:not(.sec)').click();await p.waitForFunction(()=>!document.querySelector('.pergunta')&&alvos[0].lista==='');
  assert.deepEqual(await p.evaluate(()=>[alvos[0].valor,alvos[0].salario]),[1234567,50000]);
});

teste('dinheiro em inglês: 5m são cinco milhões e a vírgula separa milhares',async p=>{
  await p.evaluate(()=>localStorage.setItem('idioma','en'));await p.reload();await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…');
  assert.deepEqual(await p.evaluate(()=>[EM_INGLES,...['5m','5M','2.5m','1.235M','50k','50,000','£1,250,000','8 million','1 billion'].map(lerDinheiro)]),[true,5e6,5e6,2.5e6,1.235e6,5e4,5e4,1.25e6,8e6,1e9]);
});

teste('notas: duas janelas abertas no mesmo jogador não apagam o que a outra guardou',async(p,novo,c)=>{
  await gravar(p,[['1','2035-03-12',{Clube:'Teste','Posição':'PL (C)'}]]);const endereco=p.url().split('#')[0]+'#j/1';
  const q=await c.newPage();await q.goto(endereco);await q.waitForFunction(()=>{try{return jogadores.size===1}catch{return false}});
  await p.evaluate(async()=>{await gravar([],[],[{id:'1',texto:'escrita na primeira',bolas:['2034'],quando:Date.now()}]);await mostrar()});
  await q.waitForFunction(()=>notas.get('1')?.texto==='escrita na primeira');
  await q.evaluate(async()=>{await marcarNota('1',{camisola:9})});
  const n=await q.evaluate(async()=>(await todos('notas'))[0]);assert.equal(n.texto,'escrita na primeira');assert.deepEqual(n.bolas,['2034']);assert.equal(n.camisola,9);
});

// só os testes com este texto no nome: node testes/testes.cjs caminhada
if(process.argv[2])testes.splice(0,testes.length,...testes.filter(([n])=>n.toLowerCase().includes(process.argv[2].toLowerCase())));
(async()=>{
  await new Promise(r=>servidor.listen(0,r));const base=`http://localhost:${servidor.address().port}/`;
  const b=await chromium.launch();let maus=0,seguinte=0;
  const correr=async([n,f],i)=>{
    const abertos=[],erros=[],trocar=x=>{trocas['t'+i]=x};
    const novo=async()=>{const c=await b.newContext({locale:'pt-PT',viewport:{width:390,height:840},acceptDownloads:true,reducedMotion:'reduce'}),p=await c.newPage();abertos.push(c);
      // o aviso do Wrapped salta por cima de qualquer ecrã: fora do teste dele, fecha-se sozinho
      // os tutoriais dão-se por vistos, menos no teste deles
      await c.addInitScript(()=>{try{if(!localStorage.getItem('teste.tutoriais'))localStorage.setItem('fmhub.tutoriais','["gloria","goat","estante","planeamento","simulador"]')}catch{}});
      await c.addInitScript(()=>new MutationObserver(()=>{let quer;try{quer=localStorage.getItem('teste.wrapped')}catch{}if(!quer)for(const d of document.querySelectorAll('dialog.aviso-wrapped')){d.close();d.remove()}}).observe(document,{childList:true,subtree:true}));
      p.setDefaultTimeout(8000);p.on('pageerror',e=>erros.push(e.message));await p.goto(`${base}t${i}/#plantel`);await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…');return p};
    try{const p=await novo();await f(p,novo,p.context(),trocar);assert.deepEqual(erros.filter(e=>!/could not be cloned|valid key/.test(e)),[]);console.log('ok   ',n)}
    catch(e){maus++;console.log('FALHA',n,'\n     ',e.message)}
    for(const c of abertos)await c.close();
  };
  await Promise.all(Array.from({length:4},async()=>{while(seguinte<testes.length){const i=seguinte++;await correr(testes[i],i)}}));
  await b.close();servidor.close();console.log(maus?`${maus} falharam`:`${testes.length} testes certos`);process.exitCode=maus?1:0;
})();

/* ---------- Modo de programador ----------
   A palavra não está no código: só o seu resumo. Escondido: mantém-se o dedo na versão, na janela "Sobre a app", e escreve-se a palavra.
   Só se edita numa carreira de teste, numa base de dados à parte: as carreiras verdadeiras nunca são escritas daqui. */
const chaveDev='fmhub.programador';
let resumoDev='f258aa60973de25a8d5beb6073bb94a7332f3a02a3964acb8ce32068d51e2e9b';
const resumir=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('fmhub|'+t)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const devLigado=()=>{try{return localStorage.getItem(chaveDev)===resumoDev}catch{return false}};
const ligarDev=v=>{try{v?localStorage.setItem(chaveDev,resumoDev):localStorage.removeItem(chaveDev)}catch{}pintarDev()};
const lojasDev=['registos','fotos','notas','historia','prints'];
const idDev=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const bt=(texto,onclick,classe='sec')=>el('button',{type:'button',className:classe,textContent:texto,onclick});

function pintarDev(){
  let chip=$('chipTeste');
  if(emTeste()&&!chip)(emExemplo()?$('dataJogo').parentElement:document.body).append(chip=el('button',{type:'button',id:'chipTeste',className:emExemplo()?'no-topo':'',textContent:emExemplo()?'EXEMPLO':'TESTE',ariaLabel:emExemplo()?'Clube de exemplo: saber mais ou sair':'Carreira de teste: abrir o modo de programador',onclick:()=>emExemplo()?sobreExemplo():abrirProgramador()}));
  else if(!emTeste())chip?.remove();
  let nav=$('navProgramador');
  if(devLigado()&&!nav)$('navDefinicoes').after(nav=el('a',{id:'navProgramador',href:'#',onclick:e=>{e.preventDefault();$('lateral').togglePopover(false);abrirProgramador()}},icone('afinar'),'Programador'));
  else if(!devLigado())nav?.remove();
}

// A palavra pede-se uma vez por aparelho
async function pedirProgramador(){
  if(devLigado())return abrirProgramador();
  const campo=el('input',{type:'password',autocomplete:'off',ariaLabel:'Palavra-passe'});
  if(!await perguntar('Modo de programador','Entrar',campo))return;
  if(await resumir(campo.value.trim().toLowerCase())!==resumoDev)return;
  ligarDev(true);abrirProgramador();
}

/* ---- criar carreiras de teste ---- */
// Escreve tudo de uma vez numa base nova e muda para ela. A carreira de onde se veio só é lida
async function criarTeste(dados,{nome='Teste',exemplo=false,onde='#plantel'}={}){
  const base=baseNova(),origem=emTeste()?carreiras.lista[carreiras.aberta]?.origem:carreiras.aberta;
  const antes=dados.historia.find(x=>x.id==='definicoes');
  // sem a identificação do save: um ficheiro verdadeiro nunca vai parar aqui
  const d={...antes,id:'definicoes',tipo:'definicoes',teste:true,...exemplo&&{exemplo:true},carreira:{...antes?.carreira,ids:[],nome},quando:Date.now()};
  dados={...dados,historia:[...dados.historia.filter(x=>x.id!=='definicoes'),d]};
  const nova=await abrir(base),t=nova.transaction(lojasDev,'readwrite'),fim=feito(t);
  for(const loja of lojasDev)for(const x of dados[loja]||[])t.objectStore(loja).put(x);
  await fim;nova.close();
  carreiras.lista[base]={nome,clube:'',data:'',ids:[],teste:true,...exemplo&&{exemplo:true},origem};
  mudarCarreira(base,null,onde);
}
async function copiarParaTeste(){
  const listas=await Promise.all(lojasDev.map(todos));
  await criarTeste(Object.fromEntries(lojasDev.map((l,i)=>[l,listas[i]])));
}
function inventados(){
  const nomesP=['Rui','André','Tiago','Bruno','Nuno','Vasco','Hugo','Diogo','Martim','Lucas','Simão','Duarte'],apelidos=['Ensaio','Amostra','Modelo','Exemplo','Rascunho','Protótipo','Maqueta','Esboço','Treino','Fictício','Simulado'];
  const posicoes=['GR','D (D)','D (C)','D (C)','D (E)','MD','M (C)','M (C)','MO (D)','MO (E)','PL (C)'];
  let s=7;const acaso=(a,b)=>a+(s=(s*16807)%2147483647)%(b-a+1);
  const data='2035-03-12',quando=Date.now(),clube='Clube de Teste',registos=[],prints=[];
  for(let i=0;i<22;i++){
    const id=String(9900001+i),pos=posicoes[i%11],idade=acaso(17,33),epocas=Math.max(1,Math.min(8,idade-16-acaso(0,4)));
    const campos={IDU:id,Jogador:`${nomesP[i%12]} ${apelidos[(i*3)%11]}`,'Posição':pos,Idade:String(idade),Clube:clube,'Equipa do Clube':'Equipa A',Nac:'POR'};
    for(const[,l]of pos==='GR'?gruposGR:grupos.slice(0,3))for(const[k]of l)campos[k]=String(acaso(6,18));
    registos.push({id,data,quando,campos});
    const linhas=[];
    for(let a=2035-epocas;a<2035;a++){
      const jogos=acaso(4,44),golos=pos==='PL (C)'?acaso(0,30):pos==='GR'?0:acaso(0,9);
      linhas.push({ano:epocaDoAno(a),equipa:clube,jogos,golos,assist:pos==='GR'?0:acaso(0,9),nota:acaso(64,78)/10,...pos==='GR'?{semSofrer:acaso(0,jogos>>1)}:{}});
    }
    const soma=k=>linhas.reduce((x,l)=>x+l[k],0);
    prints.push({id,data,quando,posicoes:{},dados:{},funcoes:[],stats:[],carreira:linhas,oficiais:linhas,carreiraTotal:{jogos:soma('jogos'),golos:soma('golos')}});
  }
  return{registos,prints,fotos:[],notas:[],historia:[]};
}

// Uma carreira cheia de craques, para ver os selos Ultimate, a lista GOAT, a Caminhada nos níveis de cima e todas as edições
function craques(){
  const data='2035-03-12',quando=Date.now(),clube='Clube dos Craques',registos=[],prints=[],notas=[],historia=[];
  // [nome, posição, épocas no clube, golos por época, jogos sem sofrer por época, Bolas de Ouro, edição na carta]
  const gente=[['Ayrton Ensaio','PL (C)',16,48,0,[2027,2028,2029,2031],''],['Gaspar Modelo','MO (D)',15,30,0,[2032,2033,2034],'threepeat'],
    ['Baltazar Amostra','GR',16,0,24,[],'capitao'],['Salvador Exemplo','D (C)',15,6,0,[],'lenda'],['Lourenço Maqueta','M (C)',14,12,0,[],'triplete'],
    ['Vicente Esboço','MO (E)',11,22,0,[2030],'internacional'],['Matias Treino','PL (C)',9,34,0,[],'toty'],['Xavier Rascunho','D (D)',13,2,0,[],'goat'],
    ['Afonso Fictício','D (C)',10,4,0,[],''],['Rodrigo Simulado','MD',9,3,0,[],''],['Dinis Protótipo','M (C)',8,9,0,[],''],['Tomé Ensaio','D (E)',7,2,0,[],''],
    ['Caio Modelo','PL (C)',6,21,0,[],''],['Noé Amostra','GR',5,0,16,[],''],['Igor Exemplo','MO (D)',4,14,0,[],''],['Enzo Maqueta','M (C)',3,8,0,[],''],
    ['Leandro Esboço','D (C)',3,1,0,[],''],['Santiago Treino','MO (E)',2,11,0,[],''],['Valentim Rascunho','MD',2,2,0,[],''],['Benjamim Fictício','PL (C)',1,16,0,[],'']];
  gente.forEach(([nome,pos,epocas,golosE,limpos,bolas,carta],i)=>{
    const id=String(9910001+i),nascido=2035-epocas-18;
    const campos={IDU:id,Jogador:nome,'Posição':pos,Idade:String(2035-nascido),'Data Nasc.':`${i%27+2}/${i%12+1}/${nascido}`,Clube:clube,'Equipa do Clube':'Equipa A',Nac:['POR','BRA','ARG','FRA','ESP'][i%5],'Internacionalizações':String(epocas*6)};
    for(const[,l]of pos==='GR'?gruposGR:grupos.slice(0,3))for(const[k]of l)campos[k]=String(14+(i+k.length)%6);
    registos.push({id,data,quando,campos});
    const linhas=[],premios=[];
    for(let a=2035-epocas;a<2035;a++){
      const jogos=44+(i+a)%9,f=.85+((i+a)%4)/10;
      linhas.push({ano:epocaDoAno(a),equipa:clube,jogos,golos:Math.round(golosE*f),assist:pos==='GR'?0:Math.round((6+i%7)*f),nota:(74+(i*3+a)%8)/10,mec:i<8?6:2,...pos==='GR'?{semSofrer:Math.round(limpos*f)}:{}});
    }
    for(const a of bolas){premios.push([a,'Bola de Ouro',1]);premios.push([a,'Bota de Ouro',1])}
    if(i<11)premios.push([2034,'Equipa do Ano da Primeira Liga',1]);
    if(i<6)for(let a=2028;a<2035;a+=2)premios.push([a,'Melhor Jogador da Primeira Liga',1]);
    const soma=k=>linhas.reduce((x,l)=>x+(l[k]||0),0);
    prints.push({id,data,quando,posicoes:{},dados:{},funcoes:[],stats:[],carreira:linhas,oficiais:linhas,carreiraTotal:{jogos:soma('jogos'),golos:soma('golos')},premios});
    if(i<9||carta)notas.push({id,texto:'',quando,...carta&&{carta},...i<9&&{selecao:[{t:'mundial',a:'2030'},{t:'cont',a:'2032'}].slice(0,i<4?2:1)},...i===2&&{capitao:['2033']},...i===6&&{carta:'toty'}});
    if(i<12)historia.push({id:'g|'+id,tipo:'gloria',idJogador:id,estado:'segue',quando});
  });
  historia.push({id:'craque-liga',tipo:'liga',epoca:epocaDoAno(2034),nome:'Primeira Liga',lugar:1,data,quando,tabela:{jogos:26,vitorias:22,empates:3,derrotas:1,golos:71,sofridos:14,pontos:69}});
  let t=0;
  for(let a=2022;a<2034;a++){
    for(const nome of['Primeira Liga','Taça de Portugal',a>=2025&&'Liga dos Campeões',a%2?'Supertaça':'Taça da Liga'].filter(Boolean))historia.push({id:'craque'+t++,tipo:'trofeu',nome,epoca:epocaDoAno(a),notas:'',quando});
  }
  return{registos,prints,fotos:[],notas,historia};
}

/* ---- escrever na carreira de teste ---- */
async function escreverTeste(f){
  if(!emTeste())return; // a última barreira: nada se escreve numa carreira verdadeira
  const t=db.transaction(lojasDev,'readwrite'),fim=feito(t);
  f(Object.fromEntries(lojasDev.map(l=>[l,t.objectStore(l)])));
  await fim;await mostrar();
}
const notaDe=(id,m)=>({...notas.get(id),id,texto:notas.get(id)?.texto||'',...m,quando:Date.now()});
// Um só print com o que está no ecrã: os antigos saem, para se poder baixar um número e não só subir
function guardarEpocas(j,linhas){
  const meus=printsTodos.filter(p=>p.id===j.id).sort((a,b)=>a.data.localeCompare(b.data));
  const outras=conquistas(j).linhas.filter(x=>!clubeBase||simples(x.equipa)!==simples(clubeBase));
  const minhas=linhas.map(x=>({...x,equipa:clubeBase})),soma=k=>[...outras,...minhas].reduce((a,x)=>a+(x[k]||0),0);
  const m={carreira:[...outras,...minhas],oficiais:minhas,carreiraTotal:{jogos:soma('jogos'),golos:soma('golos')}};
  return escreverTeste(l=>{
    for(const p of meus)l.prints.delete([p.id,p.data]);
    l.prints.put({posicoes:{},dados:{},funcoes:[],stats:[],...meus.reduce(juntarPrint,meus[0]||{}),id:j.id,data:meus.at(-1)?.data||ultimaData,quando:Date.now(),...m});
    const s=sairam.get(j.id);if(s)l.historia.put({...s,...m});
  });
}
function guardarPremios(j,premios){
  const meus=printsTodos.filter(p=>p.id===j.id).sort((a,b)=>a.data.localeCompare(b.data));
  return escreverTeste(l=>{
    for(const p of meus)l.prints.put({...p,premios:[]});
    l.prints.put({posicoes:{},dados:{},funcoes:[],stats:[],...meus.at(-1),id:j.id,data:meus.at(-1)?.data||ultimaData,quando:Date.now(),premios});
    const s=sairam.get(j.id);if(s)l.historia.put({...s,premios});
  });
}

/* ---- o ecrã ---- */
let jogadorDev='';
const abertasDev=new Set();
function gavetaDev(titulo,...conteudo){
  const d=el('details',{open:abertasDev.has(titulo)},el('summary',{textContent:titulo}),...conteudo.filter(Boolean));
  d.ontoggle=()=>d.open?abertasDev.add(titulo):abertasDev.delete(titulo);
  return d;
}
const campoDev=(rotulo,valor,props={})=>{const i=el('input',{value:valor??'',...props});return[el('label',{},el('span',{textContent:rotulo}),i),i]};
const numeroDev=(i,min=0,max=100000)=>i.value===''?null:Math.min(max,Math.max(min,+i.value||0));

function abrirProgramador(){
  document.querySelector('dialog.prog')?.close();
  const corpo=el('div',{className:'prog-corpo'}),d=el('dialog',{className:'pergunta prog',ariaLabel:'Modo de programador'},el('strong',{textContent:'Modo de programador'}),corpo);
  const pintar=()=>corpo.replaceChildren(...(emTeste()?editorDev(pintar):entradaDev()).filter(Boolean));
  d.onclose=()=>d.remove();document.body.append(d);pintar();d.showModal();
}
function entradaDev(){
  const testes=outrasCarreiras().filter(b=>carreiras.lista[b].teste);
  return[el('p',{textContent:'Só se edita numa carreira de teste, à parte. A tua carreira não muda.'}),
    !nadaGuardado()&&bt('Criar cópia da carreira aberta',copiarParaTeste,''),
    bt('Criar carreira com craques',()=>criarTeste(craques())),
    bt('Criar carreira com jogadores inventados',()=>criarTeste(inventados())),
    ...testes.map(b=>bt('Abrir '+descreverCarreira(b),()=>mudarCarreira(b,null,'#plantel'))),
    bt('Desligar o modo de programador',()=>{ligarDev(false);document.querySelector('dialog.prog').close()})];
}
function editorDev(pintar){
  const lista=deSempre().sort((a,b)=>nomeDe(a).localeCompare(nomeDe(b),'pt'));
  const j=pessoa(jogadorDev)||lista[0];jogadorDev=j?.id||'';
  const depois=()=>pintar();
  const escolha=el('select',{ariaLabel:'Jogador',onchange:e=>{jogadorDev=e.target.value;pintar()}},...lista.map(x=>new Option(nomeDe(x)+(x.antigo?' (saiu)':''),x.id,false,x.id===jogadorDev)));
  const sair=carreiras.lista[carreiras.aberta]?.origem;
  const rodape=el('div',{className:'prog-rodape'},
    bt('Voltar à minha carreira',()=>mudarCarreira(carreiras.lista[sair]?sair:outrasCarreiras().find(b=>!carreiras.lista[b].teste)||basePrincipal),''),
    bt('Apagar esta carreira de teste',async()=>{
      const volta=carreiras.lista[sair]?sair:outrasCarreiras().find(b=>!carreiras.lista[b].teste)||basePrincipal;
      await apagarBase(carreiras.aberta);mudarCarreira(volta);
    }),
    bt('Criar outra com jogadores inventados',()=>criarTeste(inventados())),
    bt('Criar outra com craques',()=>criarTeste(craques())));
  if(!j)return[el('p',{textContent:'Esta carreira não tem jogadores.'}),rodape];
  const ver=(t,hash)=>bt(t,()=>{document.querySelector('dialog.prog').close();location.hash=hash});
  return[escolha,
    el('div',{className:'prog-ver'},ver('Ficha','#j/'+encodeURIComponent(j.id)),ver('Caminhada',seguidos.get(j.id)==='segue'?'#gloria/'+encodeURIComponent(j.id):'#gloria'),ver('GOAT','#goat')),
    !j.antigo&&gavetaDados(j,depois),!j.antigo&&gavetaAtributos(j,depois),gavetaEpocas(j,depois),gavetaGoat(j,depois),gavetaCaminhada(j,depois),rodape];
}
// Os campos do registo mais recente do jogador
function guardarCampos(j,m){
  return escreverTeste(l=>{
    l.registos.get([j.id,j.ultima]).onsuccess=e=>{
      const r=e.target.result,campos={...r.campos};
      for(const[k,v]of Object.entries(m))if(v==='')delete campos[k];else campos[k]=v;
      l.registos.put({...r,campos,quando:Date.now()});
    };
  });
}
function gavetaDados(j,depois){
  const campos=['Posição','Idade','Internacionalizações','Golos'].map(k=>[k,...campoDev(k==='Golos'?'Golos pela seleção':k,j.campos[k])]);
  return gavetaDev('Dados do jogador',...campos.map(x=>x[1]),
    bt('Guardar dados',async()=>{await guardarCampos(j,Object.fromEntries(campos.map(([k,,i])=>[k,i.value.trim()])));depois()},''));
}
function gavetaAtributos(j,depois){
  const caixas=[],grupo=gruposPara(j.campos['Posição']).map(([t,l])=>el('fieldset',{},el('legend',{textContent:t}),
    ...l.map(([k,nome])=>{const[rotulo,i]=campoDev(nome,j.campos[k],{type:'number',min:1,max:20,inputMode:'numeric'});caixas.push([k,i]);return rotulo})));
  const todosIguais=v=>caixas.forEach(([,i])=>{i.value=v===null?Math.floor(Math.random()*20)+1:v});
  return gavetaDev('Atributos',el('div',{className:'prog-ver'},bt('Tudo a 20',()=>todosIguais(20)),bt('Tudo a 1',()=>todosIguais(1)),bt('Ao acaso',()=>todosIguais(null))),...grupo,
    bt('Guardar atributos',async()=>{await guardarCampos(j,Object.fromEntries(caixas.map(([k,i])=>{const n=numeroDev(i,1,20);return[k,n===null?'':String(n)]})));depois()},''));
}
function gavetaEpocas(j,depois){
  const gr=areaDe(j)==='GR',colunas=[['jogos','Jogos'],['golos','Golos'],['assist','Assist.'],['nota','Nota'],...gr?[['semSofrer','Sem sofrer']]:[]];
  const corpo=el('div',{}),linhas=[];
  const juntar=(ano,x={})=>{
    const inputs=colunas.map(([k,t])=>[k,...campoDev(t,x[k],{type:'number',min:0,step:k==='nota'?'0.01':'1',inputMode:'decimal'})]);
    const linha={ano,x,inputs},caixa=el('fieldset',{},el('legend',{textContent:epocaDoAno(ano)}),...inputs.map(y=>y[1]),bt('Tirar época',()=>{caixa.remove();linhas.splice(linhas.indexOf(linha),1)}));
    linhas.push(linha);corpo.append(caixa);
  };
  for(const x of [...conquistas(j).casa].filter(x=>anoDe(x.ano)).sort((a,b)=>anoDe(a.ano)-anoDe(b.ano)))juntar(anoDe(x.ano),x);
  return gavetaDev('Épocas (jogos, golos, Caminhada)',corpo,
    bt('Juntar época',()=>juntar(linhas.length?Math.max(...linhas.map(l=>l.ano))+1:+epocaDe(ultimaData).slice(0,4),{jogos:30,golos:0,assist:0,nota:7})),
    bt('Guardar épocas',async()=>{
      await guardarEpocas(j,linhas.map(({ano,x,inputs})=>({...x,ano:epocaDoAno(ano),...Object.fromEntries(inputs.map(([k,,i])=>[k,numeroDev(i)??0]))})));depois();
    },''));
}
function gavetaGoat(j,depois){
  const{pontos,linhas}=goatDe(j),nota=notas.get(j.id),premios=premiosDe(j),selecaoA=nota?.selecao||[];
  const lugar=goatLista().find(x=>x.j?.id===j.id)?.lugar;
  const anos=[...new Set([...conquistas(j).casa.map(x=>anoDe(x.ano)).filter(Boolean),+epocaDe(ultimaData).slice(0,4)])].sort((a,b)=>b-a);
  const escolher=(rotulo,opcoes)=>el('select',{ariaLabel:rotulo},...opcoes.map(([v,t])=>new Option(t,v)));
  const doAno=()=>escolher('Época',anos.map(a=>[a,epocaDoAno(a)]));
  const item=(texto,tirar)=>el('li',{},el('span',{textContent:texto}),bt('Tirar',async()=>{await tirar();depois()}));
  const[extraRotulo,extra]=campoDev('Pontos a somar (ou a tirar, com -)',nota?.goatTeste,{type:'number',inputMode:'numeric'});
  const premio=escolher('Prémio',[['Bola de Ouro|1','Bola de Ouro'],['Bola de Ouro|2','Bola de Ouro, 2.º'],['Bola de Ouro|3','Bola de Ouro, 3.º'],['Bota de Ouro|1','Bota de Ouro'],['Melhor Jogador da UEFA|1','Prémio UEFA'],['Melhor Jogador da Liga|1','Prémio de liga']]),premioAno=doAno();
  const trofeu=el('select',{ariaLabel:'Troféu'},...['Liga Portugal','Taça de Portugal','Supertaça','Liga dos Campeões','Liga Europa','Premier League'].map(t=>new Option(t,t))),trofeuAno=doAno();
  const sel=escolher('Título de seleção',selecoes),selAno=doAno();
  const epocas=new Set(anos.map(epocaDoAno)),trofeus=historia.filter(x=>x.tipo==='trofeu'&&epocas.has(x.epoca));
  return gavetaDev('GOAT: prémios, troféus e pontos',
    el('p',{textContent:`${pts(pontos)}${lugar?` · #${lugar}`:''}`}),el('ul',{},...linhas.map(([t,v])=>el('li',{},el('span',{textContent:t}),el('b',{textContent:pts(v)})))),
    extraRotulo,bt('Guardar pontos',async()=>{await escreverTeste(l=>l.notas.put(notaDe(j.id,{goatTeste:numeroDev(extra,-100000)??0})));depois()},''),
    el('h3',{textContent:'Prémios individuais'}),
    el('ul',{},...premios.map((x,i)=>item(`${x[1]}${x[2]>1?`, ${x[2]}.º`:''} (${x[0]})`,()=>guardarPremios(j,premios.filter((_,k)=>k!==i))))),
    premio,premioAno,bt('Dar prémio',async()=>{const[n,l]=premio.value.split('|');await guardarPremios(j,[...premios,[+premioAno.value+1,n,+l]]);depois()}),
    el('h3',{textContent:'Troféus do clube (contam para quem jogou nessa época)'}),
    el('ul',{},...trofeus.map(x=>item(`${x.nome} (${x.epoca})`,()=>escreverTeste(l=>l.historia.delete(x.id))))),
    trofeu,trofeuAno,bt('Dar troféu',async()=>{await escreverTeste(l=>l.historia.put({id:'dev'+idDev(),tipo:'trofeu',nome:trofeu.value,epoca:epocaDoAno(+trofeuAno.value),notas:'',quando:Date.now()}));depois()}),
    el('h3',{textContent:'Títulos de seleção'}),
    el('ul',{},...selecaoA.map((x,i)=>item(`${selecoes.find(s=>s[0]===x.t)?.[1]} (${x.a})`,()=>escreverTeste(l=>l.notas.put(notaDe(j.id,{selecao:selecaoA.filter((_,k)=>k!==i)})))))),
    sel,selAno,bt('Dar título',async()=>{await escreverTeste(l=>l.notas.put(notaDe(j.id,{selecao:[...selecaoA,{t:sel.value,a:String(+selAno.value+1)}]})));depois()}));
}
function gavetaCaminhada(j,depois){
  const segue=seguidos.get(j.id)==='segue';
  return gavetaDev('A Caminhada',el('p',{textContent:segue?'Estás a segui-lo.':'Não o segues.'}),
    bt(segue?'Deixar de seguir':'Seguir',async()=>{await marcarGloria(j.id,segue?'nao':'segue');depois()},''));
}
{
  // manter o dedo na versão, dentro da janela "Sobre a app"
  let espera=0;const parar=()=>clearTimeout(espera);
  addEventListener('pointerdown',e=>{
    if(!e.target.closest?.('.sobre-versao'))return;
    parar();espera=setTimeout(()=>{document.querySelector('dialog.sobre')?.close();pedirProgramador()},1500);
  });
  for(const t of ['pointerup','pointercancel'])addEventListener(t,parar);
  addEventListener('contextmenu',e=>{if(e.target.closest?.('.sobre-versao'))e.preventDefault()});
  pintarDev();
}

/* ---------- Conquistas do treinador: por carreira, com platina ----------
   Refazem-se a partir dos dados. Só contam feitos das épocas desta carreira (o historial de antes do save fica de fora).
   Guarda-se em "historia" o que já foi avisado, e o que só se vê no plantel de hoje (nunca se perde). */
const metaisConq={1:['Comum',15],2:['Rara',30],3:['Épica',90],4:['Platina',300]};
const ramosConq=[['titulos','Títulos'],['formacao','Formação'],['lendas','Lendas'],['contas','Contas'],['tempo','Tempo e museu'],['secretas','Secretas']];
// [id, ramo, nome, o que é preciso, metal, meta da barra, pista das secretas]
const listaConq=[
  ['trofeu','titulos','Já cá canta','Ganhar o primeiro troféu.',1],
  ['degrau','titulos','Degrau acima','Subir de divisão. Quem começa na 1.ª: acabar no pódio.',2],
  ['campeao','titulos','Rei disto tudo','Ser campeão da primeira divisão.',3],
  ['dobradinha','titulos','Fazer a dobradinha','Liga e taça na mesma época.',3],
  ['europa','titulos','Noites europeias','Ganhar uma prova europeia.',3],
  ['champions','titulos','A Orelhuda','Ganhar a Liga dos Campeões.',3],
  ['dinastia','titulos','Dinastia','Cinco títulos de campeão da primeira divisão.',3,5],
  ['estreia','formacao','Saído do forno','Um jogador da formação joga pela primeira vez.',1],
  ['jardim','formacao','Jardim-escola','Cinco da formação com jogos na mesma época.',2,5],
  ['prata','formacao','Prata da casa','Um jogador da formação chega aos 100 jogos.',2,100],
  ['cria','formacao','Cria da casa','Um jogador da formação chega aos 400 jogos.',3,400],
  ['onze','formacao','Feito cá dentro','Onze jogadores da formação no plantel ao mesmo tempo.',3,11],
  ['cem','lendas','Cem vezes tu','Um jogador chega aos 100 jogos pelo clube.',1,100],
  ['mao','lendas','Mão cheia','Cinco jogadores chegam aos 100 jogos.',2,5],
  ['j250','lendas','Já é da casa','Um jogador chega aos 250 jogos pelo clube.',2,250],
  ['j400','lendas','O peso da camisola','Um jogador chega aos 400 jogos pelo clube.',3,400],
  ['golos100','lendas','Pontaria afinada','Um jogador marca 100 golos pelo clube.',2,100],
  ['estatua','lendas','Estátua à porta','O primeiro Lenda do Clube (600 jogos).',3,600],
  ['verde','contas','No verde','Acabar uma época com as contas positivas.',1],
  ['venda','contas','Feito em casa, vendido lá fora','Vender um jogador da formação.',1],
  ['china','contas','Negócio da China','Vender um jogador por dez vezes o que custou.',2],
  ['porquinho','contas','Porquinho gordo','O saldo sobe 50 M€ desde a primeira importação.',3,50],
  ['epocas5','tempo','Já não saio daqui','Cinco épocas na carreira.',1,5],
  ['epocas10','tempo','Mobília do clube','Dez épocas na carreira.',2,10],
  ['epocas15','tempo','Sangue no emblema','Quinze épocas na carreira.',3,15],
  ['museu10','tempo','Sala de troféus','Dez troféus no Museu.',2,10],
  ['museu25','tempo','Falta espaço na vitrina','Vinte e cinco troféus no Museu.',3,25],
  ['avo','secretas','Avô e neto','Um jogador de 17 anos ou menos e um de 35 ou mais jogam na mesma época.',1,0,'O balneário tem duas idades.'],
  ['babel','secretas','Torre de Babel','Dez nacionalidades no plantel.',2,0,'Ninguém se entende lá dentro.'],
  ['prodigo','secretas','Filho pródigo','Um jogador sai e volta mais tarde.',1,0,'Há quem não saiba despedir-se.'],
  ['sotaque','secretas','Sotaque único','Plantel de 20 ou mais, todos do mesmo país.',2,0,'Aqui não é preciso tradutor.'],
  ['dezanos','secretas','Dez anos de casa','Um jogador faz dez épocas no clube.',2,0,'Alguém nunca pediu para sair.'],
  // fora da platina
  ['triplete','extras','Triplete','Liga, taça e Champions na mesma época.',3],
  ['berco','extras','Do berço à estátua','Um jogador da formação chega a Lenda do Clube (600 jogos).',3],
  ['bola','extras','Bola em casa','Um jogador teu ganha a Bola de Ouro.',3],
  ['goat','extras','Entre os deuses','Um jogador teu entra no top 100 da GOAT.',3],
  ['espinhas','extras','Sem Espinhas','Época de liga sem uma derrota.',3],
  ['familia','extras','Negócios de família','Dois jogadores com o mesmo apelido no plantel.',2,0,'Há um nome repetido na folha.'],
  ['reforma','extras','A reforma pode esperar','Um jogador de 40 anos ou mais joga.',2,0,'O bilhete de identidade não joga.']];
const platinaConq=['platina','platina','Isto é o teu clube','Todas as conquistas desta carreira, secretas incluídas.',4];
const obrigatoriasConq=listaConq.filter(c=>c[1]!=='extras');
// estas só se veem no plantel ou na lista de hoje
const conqDoMomento=['onze','babel','sotaque','familia','goat'];
const degrausDiv=[[/segunda liga|liga portugal 2|liga 2\b/,2],[/liga 3/,3],[/championship/,2],[/league one/,3],[/league two/,4],[/national league (north|south)/,6],[/national league/,5]];
const degrauDe=nome=>degrausDiv.find(x=>x[0].test(simples(nome)))?.[1]||1;
let conqGuardadas={},conqCalculadas=null;
// a época em que a carreira começou: a primeira que o save ou as importações conhecem
function inicioCarreira(){
  const anos=[...historia.filter(doSave).map(x=>anoDe(x.epoca)),...[...historias.values()].flat().map(r=>+epocaDe(r.data).slice(0,4))].filter(Boolean);
  return anos.length?Math.min(...anos):anoEpoca();
}
// Map id -> {ano} (ganha) ou {n} (quanto já vai)
function calcularConquistas(){
  const r=new Map(),ini=inicioCarreira(),agora=anoEpoca();
  const ganha=(id,ano)=>{if(ano!=null&&ano>=ini&&!(r.get(id)?.ano<=ano))r.set(id,{ano})};
  const vai=(id,n)=>{const x=r.get(id);if(x?.ano==null&&!(x?.n>=n))r.set(id,{n})};
  const minimo=l=>l.length?Math.min(...l):null;
  const gente=[...todosOsStamps().values()],plantel=plantelAtual(),ids=new Set(plantel.map(j=>j.id));
  const formacao=new Set(gente.filter(({j,q})=>seguidos.get(j.id)!=='nao'&&(seguidos.get(j.id)==='segue'||daAcademia(q))).map(x=>x.j.id));
  const porAno=q=>[...q.casa].filter(x=>anoDe(x.ano)).sort((a,b)=>anoDe(a.ano)-anoDe(b.ano));
  // em que época passou um total; null se não chegou, ou se já vinha passado de antes da carreira
  const passou=(q,campo,n)=>{let t=0;for(const x of porAno(q)){t+=x[campo]||0;if(t>=n)return anoDe(x.ano)>=ini?anoDe(x.ano):null}return null};
  const marco=(id,quem,campo,n)=>{
    for(const{q}of quem){const a=passou(q,campo,n),t=porAno(q).reduce((s,x)=>s+(x[campo]||0),0);ganha(id,a);if(t<n)vai(id,t)}
  };
  const daCasa=gente.filter(x=>formacao.has(x.j.id));
  for(const[id,n]of[['cem',100],['j250',250],['j400',400],['estatua',600]])marco(id,gente,'jogos',n);
  marco('golos100',gente,'golos',100);
  for(const[id,n]of[['prata',100],['cria',400],['berco',600]])marco(id,daCasa,'jogos',n);
  const cem=gente.map(({q})=>passou(q,'jogos',100)).filter(a=>a!=null).sort((a,b)=>a-b);
  ganha('mao',cem[4]);vai('mao',cem.length);
  // formação
  const epocas=new Map();
  for(const{j,q}of gente){
    const jogou=porAno(q).filter(x=>x.jogos>0).map(x=>anoDe(x.ano));
    if(formacao.has(j.id)&&jogou.length)ganha('estreia',jogou[0]);
    for(const a of new Set(jogou))if(a>=ini){
      const e=epocas.get(a)||epocas.set(a,{casa:0,novo:false,velho:false}).get(a),idade=idadeNaEpoca(j,a);
      if(formacao.has(j.id))e.casa++;
      if(idade&&idade<=17)e.novo=true;
      if(idade>=35)e.velho=true;
      if(idade>=40)ganha('reforma',a);
    }
    if(q.anos.length>=10)ganha('dezanos',q.anos[9]);
    for(const x of estadiasDe(j).slice(1))ganha('prodigo',+epocaDe(x.de).slice(0,4));
    for(const b of q.bolas)if(jogou.includes(+b)||jogou.includes(b-1))ganha('bola',+b);
  }
  for(const[a,e]of epocas){if(e.casa>=5)ganha('jardim',a);vai('jardim',e.casa);if(e.novo&&e.velho)ganha('avo',a)}
  const casaHoje=plantel.filter(j=>formacao.has(j.id)).length;
  if(casaHoje>=11)ganha('onze',agora);vai('onze',casaHoje);
  // títulos e museu
  const doAno=x=>anoDe(x.epoca)>=ini,trofeus=historia.filter(x=>x.tipo==='trofeu'&&doAno(x)).map(x=>anoDe(x.epoca)).sort((a,b)=>a-b);
  ganha('trofeu',trofeus[0]);
  for(const[id,n]of[['museu10',10],['museu25',25]]){ganha(id,trofeus[n-1]);vai(id,trofeus.length)}
  const titulos=new Map();
  for(const x of historia){
    if(!doAno(x)||x.tipo!=='trofeu'&&!(x.tipo==='epoca'&&x.lugar===1))continue;
    const f=formaTaca(x.nome),n=simples(x.nome),a=anoDe(x.epoca),t=titulos.get(a)||titulos.set(a,new Set()).get(a);
    if(f==='super')continue;
    if(/liga dos campeoes|champions/.test(n))t.add('cl');
    if(/campeoes|champions|europa|conferencia|libertadores/.test(n))t.add('europa');
    else if(f==='taca'||f==='tacaliga')t.add('taca');
    else if((f==='liga'||f==='divisao')&&degrauDe(x.nome)===1)t.add('liga');
  }
  let ligas=0;
  for(const[a,t]of[...titulos].sort((x,y)=>x[0]-y[0])){
    if(t.has('liga')){ganha('campeao',a);if(++ligas===5)ganha('dinastia',a);if(t.has('taca'))ganha('dobradinha',a);if(t.has('taca')&&t.has('cl'))ganha('triplete',a)}
    if(t.has('europa'))ganha('europa',a);
    if(t.has('cl'))ganha('champions',a);
  }
  vai('dinastia',ligas);
  const classificacoes=historia.filter(x=>x.tipo==='epoca'&&x.lugar&&doAno(x)&&!internacional(x.nome)&&['liga','divisao'].includes(formaTaca(x.nome))).sort((a,b)=>a.epoca.localeCompare(b.epoca));
  const primeiro=classificacoes[0]&&degrauDe(classificacoes[0].nome);
  for(const x of classificacoes){
    const d=degrauDe(x.nome),a=anoDe(x.epoca);
    if(d<primeiro||primeiro===1&&d===1&&x.lugar<=3||d>1&&x.lugar===1)ganha('degrau',a);
    if(x.tabela&&x.tabela.d===0&&x.tabela.v+x.tabela.e>=20)ganha('espinhas',a);
  }
  if(primeiro&&divisaoActual()&&degrauDe(divisaoActual())<primeiro)ganha('degrau',agora);
  // contas
  const epocaConta=f=>+epocaDe(f.data).slice(0,4);
  for(const f of contas){
    if(f.lucroUltima>0)ganha('verde',epocaConta(f)-1);
    if(f.lucroEpoca>0&&/^0[56]/.test(f.data.slice(5,7)))ganha('verde',epocaConta(f));
  }
  const comSaldo=contas.filter(f=>f.saldo!=null);
  for(const f of comSaldo){const n=f.saldo-comSaldo[0].saldo;if(n>=50e6)ganha('porquinho',epocaConta(f))}
  if(comSaldo.length)vai('porquinho',Math.max(0,Math.floor((comSaldo.at(-1).saldo-comSaldo[0].saldo)/1e6)));
  const negocios=mercado.filter(x=>!/empr[ée]st/i.test(x.valor)).map(x=>({x,id:x.idJogador||donoDe(x)?.id,v:valorNum(x.valor)||0}));
  for(const s of negocios.filter(n=>n.x.sentido==='saida'&&n.v>0&&n.id)){
    const a=+epocaDe(s.x.data).slice(0,4);
    if(formacao.has(s.id))ganha('venda',a);
    if(negocios.some(e=>e.x.sentido==='entrada'&&e.id===s.id&&e.v>0&&e.x.data<s.x.data&&s.v>=10*e.v))ganha('china',a);
  }
  // tempo: contam as épocas já acabadas
  for(const n of[5,10,15]){if(agora-ini>=n)ganha('epocas'+n,ini+n-1);vai('epocas'+n,Math.max(0,agora-ini))}
  // o plantel de hoje
  const paises=plantel.map(codigoPais).filter(Boolean),apelidos=new Set();
  if(new Set(paises).size>=10)ganha('babel',agora);
  if(plantel.length>=20&&paises.length===plantel.length&&new Set(paises).size===1)ganha('sotaque',agora);
  for(const j of plantel){const p=simples(separarNome(nomeFM(j)).nome).split(' ');if(p.length<2)continue;const a=p.at(-1);if(apelidos.has(a))ganha('familia',agora);apelidos.add(a)}
  if(gente.some(({j})=>ids.has(j.id)&&lugarGoat(j)))ganha('goat',agora);
  for(const id of conqDoMomento)if(conqGuardadas[id]!=null)r.set(id,{ano:conqGuardadas[id]});
  const feitas=obrigatoriasConq.filter(c=>r.get(c[0])?.ano!=null);
  r.set('platina',feitas.length===obrigatoriasConq.length?{ano:Math.max(...feitas.map(c=>r.get(c[0]).ano))}:{n:feitas.length});
  return r;
}
const estadoConq=()=>conqCalculadas||=jogadores.size?calcularConquistas():new Map();
const ganhasConq=()=>[...listaConq,platinaConq].filter(c=>estadoConq().get(c[0])?.ano!=null);
const pontosConq=l=>l.reduce((s,c)=>s+metaisConq[c[4]][1],0);
// o nível soma todas as carreiras já abertas
function perfilConq(){
  const lista=Object.entries(carreiras.lista).filter(([,c])=>c.conquistas),pts=lista.reduce((s,[,c])=>s+c.conquistas.pts,0);
  return{lista,pts,nivel:1+Math.floor(pts/200),resto:pts%200};
}

/* ---- o aviso ---- */
let esperaConq;
function avisoConq(rotulo,nome,metal){
  let t=$('avisoConq');
  if(!t){t=el('button',{type:'button',id:'avisoConq',role:'status',onclick:()=>{t.classList.remove('ver');abaConq='lista';location.hash='#conquistas'}});document.body.append(t)}
  t.className='m'+metal;t.replaceChildren(iconeConq(metal),el('span',{},el('small',{textContent:rotulo}),el('b',{textContent:nome})));
  requestAnimationFrame(()=>t.classList.add('ver'));
  clearTimeout(esperaConq);esperaConq=setTimeout(()=>t.classList.remove('ver'),4500);
}
// Depois de cada leitura dos dados: resume a carreira para o perfil e avisa do que é novo
async function contarConquistas(guardadas){
  conqGuardadas=guardadas?.ganhas||{};conqCalculadas=null;
  if(carreiras.aExperimentar||!jogadores.size)return;
  const ganhas=ganhasConq(),obr=ganhas.filter(c=>c[1]!=='extras'&&c[0]!=='platina').length;
  Object.assign(carreiras.lista[carreiras.aberta]||{},{conquistas:{n:obr,pts:pontosConq(ganhas),platina:ganhas.includes(platinaConq)}});escreverCarreiras();
  const novas=ganhas.filter(c=>conqGuardadas[c[0]]==null);
  if(!novas.length)return;
  conqGuardadas={...conqGuardadas,...Object.fromEntries(novas.map(c=>[c[0],estadoConq().get(c[0]).ano]))};
  const melhor=[...novas].sort((a,b)=>b[4]-a[4])[0];
  avisoConq(novas.length===1?'Conquista desbloqueada · '+metaisConq[melhor[4]][0]:`${novas.length} conquistas desbloqueadas`,melhor[2],melhor[4]);
  await gravar([],[],[],[{id:'conquistas',tipo:'conquistas',ganhas:conqGuardadas,quando:Date.now()}]);
}

/* ---- o ecrã: lista, árvore e perfil ---- */
const desenhosConq={taca:'M7 3h10v2h4v3c0 3-2 5-4.3 5.3A5 5 0 0 1 13 16v2h3v3H8v-3h3v-2a5 5 0 0 1-3.7-2.7C5 13 3 11 3 8V5h4zm-2 4v1c0 1.5.8 2.6 2 3V7zm12 0v4c1.2-.4 2-1.5 2-3V7z',
  cadeado:'M12 2a5 5 0 0 1 5 5v3h1v12H6V10h1V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v3h6V7a3 3 0 0 0-3-3z'};
const iconeConq=(metal,d='taca')=>el('span',{className:'ico-q m'+metal},svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},svg('path',{d:desenhosConq[d]})));
const barraConq=(n,meta)=>el('div',{className:'barra-q'},el('i',{style:`width:${Math.min(100,n/meta*100)}%`}));
let abaConq='lista';
function linhaConq(c){
  const[id,,nome,texto,metal,meta,pista]=c,e=estadoConq().get(id),feita=e?.ano!=null,secreta=pista&&!feita;
  const alvo=id==='platina'?obrigatoriasConq.length:meta,n=e?.n||0;
  return el('div',{className:'linha-q'+(feita?'':' fechada'),id:'q-'+id},iconeConq(metal,secreta?'cadeado':'taca'),el('span',{},
    el('b',{textContent:secreta?'Conquista secreta':nome}),el('small',{textContent:secreta?'Pista: '+pista:texto}),
    feita&&el('small',{className:'quando-q',textContent:'Desbloqueada em '+epocaDoAno(e.ano)}),
    !feita&&!secreta&&alvo>0&&barraConq(n,alvo),!feita&&!secreta&&alvo>0&&el('small',{textContent:`${n} de ${alvo}${id==='porquinho'?' M€':''}`})),
    el('small',{className:'pts-q',textContent:metaisConq[metal][1]+' pts'}));
}
function resumoConq(){
  const feitas=obrigatoriasConq.filter(c=>estadoConq().get(c[0])?.ano!=null),p=Math.round(feitas.length/obrigatoriasConq.length*100),todas=ganhasConq();
  return el('section',{},el('h2',{textContent:`${feitas.length} de ${obrigatoriasConq.length} (${p}%)`}),barraConq(p,100),
    el('div',{className:'chips-q'},...[1,2,3,4].map(m=>el('span',{},iconeConq(m),el('b',{textContent:`${todas.filter(c=>c[4]===m).length} ${metaisConq[m][0]}`})))));
}
const vistasConq={
  lista:()=>[resumoConq(),el('h3',{textContent:'A platina'}),linhaConq(platinaConq),...ramosConq.flatMap(([k,n])=>[el('h3',{textContent:n}),...listaConq.filter(c=>c[1]===k).map(linhaConq)]),
    el('h3',{textContent:'Extras, fora da platina'}),vazio('Desafios à parte, muito difíceis ou que dependem de sorte. Não contam para a platina.'),...listaConq.filter(c=>c[1]==='extras').map(linhaConq),
    el('h3',{textContent:'Regras'}),el('ul',{className:'regras-q'},...['Só contam feitos das épocas desta carreira, com a época em que aconteceram.','Na formação contam os jogadores cujo primeiro clube é o teu e os que segues no Road to Glory.','Uma comum vale 15 pontos, uma rara 30, uma épica 90 e a platina 300.'].map(t=>el('li',{textContent:t})))],
  arvore:()=>[vazio('Cada ramo sobe das fáceis para as grandes. A cor mostra onde já chegaste.'),...ramosConq.slice(0,5).flatMap(([k,n])=>[el('h3',{textContent:n}),el('div',{},...listaConq.filter(c=>c[1]===k).map(c=>
    el('div',{className:'no-q'+(estadoConq().get(c[0])?.ano!=null?' on':'')},linhaConq(c))))]),el('h3',{textContent:'Todos os ramos acabam aqui'}),linhaConq(platinaConq)]
};
function paginaConquistas(){
  const v=$('vConquistas');
  if(!jogadores.size)return v.replaceChildren(el('section',{},el('h2',{textContent:'Conquistas'}),vazio('Ainda não há jogadores. Traz os dados do jogo em Dados.')));
  v.replaceChildren(el('h2',{textContent:'Conquistas'}),botoes([['lista','Lista'],['arvore','Árvore']],abaConq,x=>{abaConq=x;paginaConquistas()},'Vista das conquistas'),...vistasConq[abaConq]());
}
/* ---- o perfil do treinador: junta todas as carreiras ---- */
// ainda não há foto escolhida: um boneco no lugar dela
const fotoPerfil=()=>svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},svg('path',{d:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.500 3.500-7 8-7s8 2.500 8 7'}));
function paginaTreinador(){
  const{lista,pts,nivel,resto}=perfilConq();
  $('vTreinador').replaceChildren(el('h2',{textContent:'Perfil'}),el('section',{},el('small',{textContent:'O teu nível, somando todas as carreiras'}),el('div',{className:'nivel-q',textContent:String(nivel)}),barraConq(resto,200),
      el('small',{textContent:`${pts} pontos · faltam ${200-resto} para o nível ${nivel+1}`})),
    el('h3',{textContent:'As tuas carreiras'}),...lista.map(([base,c])=>el('div',{className:'linha-q'+(c.conquistas.platina?'':' fechada')},iconeConq(4),el('span',{},el('b',{textContent:nomeCarreira(base)}),
      el('small',{textContent:`${c.conquistas.n} de ${obrigatoriasConq.length} conquistas`+(c.conquistas.platina?' · platina ganha':'')}),barraConq(c.conquistas.n,obrigatoriasConq.length)))),
    vazio(lista.length?'Cada carreira entra aqui, ou atualiza-se, quando a abres.':'Ainda não há carreiras com dados.'),
    el('h3',{textContent:'Conquistas de treinador'}),vazio('Vêm a seguir: feitos que juntam todas as carreiras.'));
}

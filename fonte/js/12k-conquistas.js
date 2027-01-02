/* ---------- Conquistas do treinador: por carreira, com platina ----------
   Refazem-se a partir dos dados. Só contam feitos das épocas desta carreira (o historial de antes do save fica de fora).
   Guarda-se em "historia" o que já foi avisado, e o que só se vê no plantel de hoje (nunca se perde). */
// quantas há de cada: "5 comuns" e "1 rara"
const nomesMetal={1:['Comum','Comuns'],2:['Rara','Raras'],3:['Épica','Épicas'],4:['Platina','Platinas']};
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
  ['reforma','extras','A reforma pode esperar','Um jogador de 40 anos ou mais joga.',2,0,'O bilhete de identidade não joga.'],
  ['forreta','extras','Forreta','Contratar 10 jogadores a custo zero na mesma época (verão e janeiro). Empréstimos não contam.',2,10]];
// o Sync escreve "Livre"; à mão pode vir "0 €"
const custoZero=v=>/^\s*(livre|a custo zero|custo zero|free|[€£]?\s*0\s*([€£(]|$))/i.test(v||'');
const platinaConq=['platina','platina','Isto é o teu clube','Todas as conquistas desta carreira, secretas incluídas.',4];
const obrigatoriasConq=listaConq.filter(c=>c[1]!=='extras');
// estas só se veem no plantel ou na lista de hoje
const conqDoMomento=['onze','babel','sotaque','familia','goat'];
const degrausDiv=[[/segunda liga|liga portugal 2|liga 2\b/,2],[/liga 3/,3],[/championship/,2],[/league one/,3],[/league two/,4],[/national league (north|south)/,6],[/national league/,5]];
const degrauDe=nome=>degrausDiv.find(x=>x[0].test(simples(nome)))?.[1]||1;
let conqGuardadas={},conqCalculadas=null,conqAntes=new Map();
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
  conqAntes=new Map();
  // o que já estava feito quando a carreira começou: não conta, mas diz-se, para o zero não parecer um erro
  const jaEra=(id,texto)=>conqAntes.set(id,texto);
  const gente=[...todosOsStamps().values()],plantel=plantelAtual(),ids=new Set(plantel.map(j=>j.id));
  const formacao=new Set(gente.filter(({j,q})=>seguidos.get(j.id)!=='nao'&&(seguidos.get(j.id)==='segue'||daAcademia(q))).map(x=>x.j.id));
  const porAno=q=>[...q.casa].filter(x=>anoDe(x.ano)).sort((a,b)=>anoDe(a.ano)-anoDe(b.ano));
  // em que época passou um total; null se não chegou, ou se já vinha passado de antes da carreira
  const passou=(q,campo,n)=>{let t=0;for(const x of porAno(q)){t+=x[campo]||0;if(t>=n)return anoDe(x.ano)>=ini?anoDe(x.ano):null}return null};
  const antesDe=(q,campo)=>porAno(q).filter(x=>anoDe(x.ano)<ini).reduce((s,x)=>s+(x[campo]||0),0);
  const plural=(n,um,varios)=>`${n} ${n===1?um:varios}`;
  const jogadoresAntes=(id,quem,campo,n)=>{const k=quem.filter(({q})=>antesDe(q,campo)>=n).length;
    if(k)jaEra(id,`${plural(k,'jogador já tinha','jogadores já tinham')} ${n} ${campo} antes desta carreira e não ${k>1?'contam':'conta'}. Conta o próximo a lá chegar.`)};
  const marco=(id,quem,campo,n)=>{
    for(const{q}of quem){const a=passou(q,campo,n),t=porAno(q).reduce((s,x)=>s+(x[campo]||0),0);ganha(id,a);if(t<n)vai(id,t)}
    jogadoresAntes(id,quem,campo,n);
  };
  const daCasa=gente.filter(x=>formacao.has(x.j.id));
  for(const[id,n]of[['cem',100],['j250',250],['j400',400],['estatua',600]])marco(id,gente,'jogos',n);
  marco('golos100',gente,'golos',100);
  for(const[id,n]of[['prata',100],['cria',400],['berco',600]])marco(id,daCasa,'jogos',n);
  const cem=gente.map(({q})=>passou(q,'jogos',100)).filter(a=>a!=null).sort((a,b)=>a-b);
  ganha('mao',cem[4]);vai('mao',cem.length);jogadoresAntes('mao',gente,'jogos',100);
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
  const velhos=historia.filter(x=>x.tipo==='trofeu'&&anoDe(x.epoca)<ini).length;
  if(velhos)for(const id of['trofeu','museu10','museu25'])jaEra(id,`${plural(velhos,'troféu','troféus')} de antes desta carreira não ${velhos>1?'contam':'conta'}.`);
  const titulos=new Map();
  for(const x of historia){
    if(x.tipo!=='trofeu'&&!(x.tipo==='epoca'&&x.lugar===1))continue;
    if(!doAno(x)){
      const n=simples(x.nome),f=formaTaca(x.nome),diz=id=>jaEra(id,`Já ganho antes desta carreira (${x.epoca}): não conta.`);
      if(f==='super')continue;
      if(/liga dos campeoes|champions/.test(n))diz('champions');
      if(/campeoes|champions|europa|conferencia|libertadores/.test(n))diz('europa');
      else if((f==='liga'||f==='divisao')&&degrauDe(x.nome)===1){diz('campeao');diz('dinastia')}
      continue;
    }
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
  // a época vai de julho a junho: apanha o verão e janeiro. Cada jogador conta uma vez
  const aZero=new Map();
  for(const x of mercado)if(x.sentido==='entrada'&&custoZero(x.valor)){const a=+epocaDe(x.data).slice(0,4);(aZero.get(a)||aZero.set(a,new Set()).get(a)).add(x.idJogador||simples(x.nome))}
  for(const[a,quem]of[...aZero].sort((x,y)=>x[0]-y[0]))if(a>=ini){if(quem.size>=10)ganha('forreta',a);vai('forreta',quem.size)}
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
let esperaConq,avisoPorVer,avisoGuardado;
// à chegada o aviso fica guardado e só aparece depois das boas-vindas
function calarConquista(){const t=$('avisoConq');if(!avisoPorVer)return;clearTimeout(esperaConq);t.classList.remove('ver');avisoGuardado=avisoPorVer;avisoPorVer=null}
function soltarConquista(){if(!avisoGuardado)return;const a=avisoGuardado;avisoGuardado=null;avisoConq(...a)}
function avisoConq(rotulo,nome,metal,id){
  const a=avisoPorVer=[rotulo,nome,metal,id];
  let t=$('avisoConq');
  if(!t){t=el('button',{type:'button',id:'avisoConq',role:'status',onclick:()=>{t.classList.remove('ver');abaConq='lista';location.hash='#conquistas'}});document.body.append(t)}
  t.className='m'+metal;tocarSom('conquista',metal);t.replaceChildren(iconeConq(metal,id),el('span',{},el('small',{textContent:rotulo}),el('b',{textContent:nome})));
  requestAnimationFrame(()=>avisoPorVer===a&&t.classList.add('ver'));
  clearTimeout(esperaConq);esperaConq=setTimeout(()=>{t.classList.remove('ver');avisoPorVer=null},4500);
}
// Depois de cada leitura dos dados: resume a carreira para o perfil e avisa do que é novo
async function contarConquistas(guardadas){
  conqGuardadas=guardadas?.ganhas||{};conqCalculadas=null;
  if(carreiras.aExperimentar||!jogadores.size)return;
  const ganhas=ganhasConq(),obr=ganhas.filter(c=>c[1]!=='extras'&&c[0]!=='platina').length;
  if(!emTeste())Object.assign(carreiras.lista[carreiras.aberta]||{},{curriculo:resumoCurriculo(),conquistas:{n:obr,pts:pontosConq(ganhas),platina:ganhas.includes(platinaConq)}});escreverCarreiras();
  const novas=ganhas.filter(c=>conqGuardadas[c[0]]==null);
  if(!novas.length)return;
  conqGuardadas={...conqGuardadas,...Object.fromEntries(novas.map(c=>[c[0],estadoConq().get(c[0]).ano]))};
  const melhor=[...novas].sort((a,b)=>b[4]-a[4])[0];
  avisoConq(novas.length===1?'Conquista desbloqueada · '+metaisConq[melhor[4]][0]:`${novas.length} conquistas desbloqueadas`,melhor[2],melhor[4],melhor[0]);
  await gravar([],[],[],[{id:'conquistas',tipo:'conquistas',ganhas:conqGuardadas,quando:Date.now()}]);
}

/* ---- o ecrã: lista, árvore e perfil ---- */
// um desenho por conquista, a traço, numa grelha de 24
const desenhosConq={
  forreta:'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 7.5c-1.8 0-2.7 1.8-2.7 4.5s.9 4.5 2.7 4.5 2.7-1.8 2.7-4.5-.9-4.5-2.7-4.5z',
  trofeu:'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5c0 3 1.5 4.5 3.3 4.8M16 6h3c0 3-1.5 4.5-3.3 4.8M12 13v4M8.5 20h7M10 20l.5-3h3l.5 3',
  degrau:'M3 20h5v-5h5v-5h5V5h3M5 10l6-6M11 4v4M11 4H7',
  campeao:'M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5zM5 21h14',
  dobradinha:'M3 6h7v4a3.500 3.500 0 0 1-7 0zM6.500 13.500V18M4 19h5M14 6h7v4a3.500 3.500 0 0 1-7 0zM17.500 13.500V18M15 19h5',
  europa:'M19 14.500A8 8 0 0 1 9.500 5 8 8 0 1 0 19 14.500zM16 3l.9 2.100 2.100.9-2.100.9L16 9l-.9-2.100L13 6l2.100-.9z',
  champions:'M8 3h8c0 3-.5 4-1 6 0 3-1 5-3 5s-3-2-3-5c-.5-2-1-3-1-6zM8 5C3 3 3 11 9.500 12M16 5c5-2 5 6-1.500 7M12 14v4M8 21h8l-1.500-3h-5z',
  dinastia:'M5 20h14M6 17l-1-8 4 3 3-6 3 6 4-3-1 8zM12 3v.01M5 6v.01M19 6v.01',
  estreia:'M12 21v-9M12 13C12 9 9 7 4 7c0 4 3 6 8 6zM12 11c0-4 3-7 8-7 0 4-3 7-8 7z',
  jardim:'M3 11l9-7 9 7M5 10v10h14V10M9 20v-5h6v5M9 11h.01M15 11h.01',
  prata:'M8 3l-5 3 2 5 2-1v11h10V10l2 1 2-5-5-3c-1 3-7 3-8 0zM10 12l2-1v6',
  cria:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 16s-4-2.500-4-5a2 2 0 0 1 4-.8 2 2 0 0 1 4 .8c0 2.500-4 5-4 5z',
  onze:'M3 4h18v16H3zM12 4v16M12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M3 9h3v6H3M21 9h-3v6h3',
  cem:'M4 8l2-1v10M11.500 7a2.800 5 0 1 0 .01 0M19 7a2.800 5 0 1 0 .01 0',
  mao:'M7 13V6a1.500 1.500 0 0 1 3 0v5-7a1.500 1.500 0 0 1 3 0v7-6a1.500 1.500 0 0 1 3 0v7-4a1.500 1.500 0 0 1 3 0v7a6 6 0 0 1-6 6c-3 0-4-1-6-4l-3-4c-.5-2 1.500-2.500 3-1z',
  j250:'M3 12l9-8 9 8M6 10v10h12V10M12 17s-3-2-3-4a1.500 1.500 0 0 1 3-.5 1.500 1.500 0 0 1 3 .5c0 2-3 4-3 4z',
  j400:'M9 3h6l5 3-2 5-2-1v11H8V10l-2 1-2-5zM12 9l1.200 2.500 2.800.3-2 2 .5 2.700-2.500-1.400-2.500 1.400.5-2.700-2-2 2.800-.3z',
  golos100:'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12l7-7M17 3v4h4',
  estatua:'M12 3a2 2 0 1 0 .01 0M8 6l4 3 4-4M12 9v5l-3 3M12 14l3 3M7 17h10M8 17l-1 4h10l-1-4',
  verde:'M4 20h16M5 16l5-5 3 3 6-7M14 7h5v5',
  venda:'M3 7h11v10H3zM8.500 9.500a2.500 2.500 0 1 0 .01 0M13 12h8M18 8.500l3.500 3.500-3.500 3.500',
  china:'M12 3a9 9 0 1 0 .01 0M8.500 8.500l7 7M15.500 8.500l-7 7M12 3v4M12 17v4M3 12h4M17 12h4',
  porquinho:'M5 12c0-3.500 3-6 7-6 1 0 2 .2 3 .5L18 5v4c1 1 1.500 2 1.500 3H21v4h-2.500L17 18v3h-3v-2h-4v2H7v-3c-1.500-1-2-3.500-2-6zM9 9h4M16 11.500h.01M5 11c-2 0-2-2-1-2.500',
  epocas5:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M14.500 13h-4l-.5 3c3-1 5 0 4.500 2-.5 1.500-3 1.500-4.500.5',
  epocas10:'M6 11V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4M4 11a2 2 0 0 1 2 2v2h12v-2a2 2 0 1 1 3 1.700V19H3v-4.300A2 2 0 0 1 4 11zM6 19v2M18 19v2',
  epocas15:'M12 21s-8-4.500-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 10c0 6.500-8 11-8 11zM12 9c1.500 2 2.500 3 2.500 4.500a2.500 2.500 0 0 1-5 0C9.500 12 10.500 11 12 9z',
  museu10:'M3 9l9-6 9 6zM5 12v6M9.700 12v6M14.300 12v6M19 12v6M3 21h18',
  museu25:'M4 3h16v18H4zM4 12h16M7 5h3v2a1.500 1.500 0 0 1-3 0zM14 5h3v2a1.500 1.500 0 0 1-3 0zM7 14h3v2a1.500 1.500 0 0 1-3 0zM14 14h3v2a1.500 1.500 0 0 1-3 0zM8.500 8.500V12M15.500 8.500V12M8.500 17.500V21M15.500 17.500V21',
  avo:'M8 4a3 3 0 1 0 .01 0M3 21v-4c0-3 2-5 5-5s5 2 5 5v4M17 10a2 2 0 1 0 .01 0M14.500 21v-3c0-2 1-3.500 2.500-3.500s3 1.500 3 3.500v3',
  babel:'M12 3a9 9 0 1 0 .01 0M3 12h18M12 3c-3 2.500-4 6-4 9s1 6.500 4 9c3-2.500 4-6 4-9s-1-6.500-4-9z',
  prodigo:'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  sotaque:'M4 4h16v12H11l-5 4v-4H4zM8 10h.01M12 10h.01M16 10h.01',
  dezanos:'M12 3a9 9 0 1 0 .01 0M12 7v5l3.500 2M5 3L3 5M19 3l2 2',
  triplete:'M9 3h6v4a3 3 0 0 1-6 0zM3 12h5v3.500a2.500 2.500 0 0 1-5 0zM16 12h5v3.500a2.500 2.500 0 0 1-5 0zM12 10v3M10 13h4M5.500 18v3M4 21h3M18.500 18v3M17 21h3',
  berco:'M4 9h16v3a8 6 0 0 1-16 0zM12 9V3a7 7 0 0 1 7 6M6 21c3 1 9 1 12 0M8 17.500L7 21M16 17.500l1 3.500',
  bola:'M12 3a7 7 0 1 0 .01 0M12 7l3 2.200-1.100 3.500h-3.800L9 9.200zM12 17v2M8 21h8M10 19h4',
  goat:'M7 8C3 8 3 3 6 3c0 2 2 2.500 3.500 4M17 8c4 0 4-5 1-5 0 2-2 2.500-3.500 4M9 7h6l2 4-3 7a2 2 0 0 1-4 0l-3-7zM10 11.500h.01M14 11.500h.01M11 17h2',
  espinhas:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 12l3 3 5-6',
  familia:'M7 5a2.500 2.500 0 1 0 .01 0M17 5a2.500 2.500 0 1 0 .01 0M3 20v-5c0-2.500 1.500-4 4-4s4 1.500 4 4M13 15c0-2.500 1.500-4 4-4s4 1.500 4 4v5M11 15h2M7 20h10',
  reforma:'M12 5a2 2 0 1 0 .01 0M10 11l4-1 2 4 3 1M13 11l-2 6-3 4M12 15l3 3v3M7 11v10M5 11h3',
  platina:'M12 2l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 15.600l-5.300 2.900 1.100-6L3.400 8.300l6-.8zM8 22h8M12 18v4',
  cadeado:'M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3M12 15v2'};
const iconeConq=(metal,d='trofeu')=>el('span',{className:'ico-q m'+metal},svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},svg('path',{d:desenhosConq[d]||desenhosConq.trofeu})));
const barraConq=(n,meta)=>el('div',{className:'barra-q'},el('i',{style:`width:${Math.min(100,n/meta*100)}%`}));
let abaConq='lista',escolhidaConq=null;
const ganhaConq=id=>estadoConq().get(id)?.ano!=null;
const alvoConq=c=>c[0]==='platina'?obrigatoriasConq.length:c[5];
function linhaConq(c){
  const[id,,nome,texto,metal,,pista]=c,e=estadoConq().get(id),feita=e?.ano!=null,secreta=pista&&!feita;
  const alvo=alvoConq(c),n=e?.n||0,antes=!feita&&!secreta&&conqAntes.get(id);
  return el('div',{className:'linha-q m'+metal+(metal>2?' destaque-q':'')+(feita?'':' fechada'),id:'q-'+id},iconeConq(metal,secreta?'cadeado':id),el('span',{},
    metal>2&&el('small',{className:'raro-q',textContent:metaisConq[metal][0]}),
    el('b',{textContent:secreta?'Conquista secreta':nome}),el('small',{textContent:secreta?'Pista: '+pista:naMoeda(texto)}),
    feita&&el('small',{className:'quando-q',textContent:'Desbloqueada em '+epocaDoAno(e.ano)}),
    !feita&&!secreta&&alvo>0&&barraConq(n,alvo),!feita&&!secreta&&alvo>0&&el('small',{textContent:`${n} de ${alvo}${id==='porquinho'?' M'+simbolo:''}${antes&&c[5]?' nesta carreira':''}`}),
    antes&&el('small',{className:'antes-q',textContent:antes})),
    el('small',{className:'pts-q',textContent:metaisConq[metal][1]+' pts'}));
}
function resumoConq(){
  const feitas=obrigatoriasConq.filter(c=>ganhaConq(c[0])),p=Math.round(feitas.length/obrigatoriasConq.length*100),todas=ganhasConq();
  return el('section',{},el('h2',{textContent:`${feitas.length} de ${obrigatoriasConq.length} (${p}%)`}),barraConq(p,100),
    el('div',{className:'chips-q'},...[1,2,3,4].map(m=>el('span',{},iconeConq(m,m===4?'platina':'trofeu'),el('b',{textContent:(n=>`${n} ${nomesMetal[m][n===1?0:1]}`)(todas.filter(c=>c[4]===m).length)})))),todas.length>feitas.length&&el('small',{className:'extras-q',textContent:`Inclui ${todas.length-feitas.length===1?'1 extra, que não conta':`${todas.length-feitas.length} extras, que não contam`} para a percentagem.`}));
}
// um nó da árvore: toca-se para ver o que é
function noConq(c){
  const[id,,nome,,metal,,pista]=c,feita=ganhaConq(id),secreta=pista&&!feita,n=estadoConq().get(id)?.n||0,alvo=alvoConq(c);
  const b=el('button',{type:'button',className:'no-q m'+metal+(feita?' on':''),id:'n-'+id,ariaLabel:(secreta?'Conquista secreta':nome)+(feita?', ganha':''),ariaPressed:String(escolhidaConq===id),
    onclick:()=>{escolhidaConq=escolhidaConq===id?null:id;paginaConquistas()}},iconeConq(metal,secreta?'cadeado':id),el('small',{textContent:secreta?'???':nome}));
  if(!feita&&!secreta&&alvo>0&&n>0)b.style.setProperty('--p',Math.min(100,n/alvo*100)+'%'),b.classList.add('a-meio');
  return b;
}
// A árvore cabe num ecrã: tronco, um ramo por tema (as fáceis junto ao tronco) e a platina no topo.
// Posições dos nós num desenho de 362 por 480, pela ordem de ramosConq; o ramo começa na altura indicada do tronco.
const ramosDesenho=[
  [430,52,430,[[128,398],[82,378],[34,344],[72,322],[28,278],[70,250],[30,206]]],
  [385,48,66,[[140,330],[112,276],[72,188],[50,138],[98,112]]],
  [360,262,86,[[181,300],[152,238],[204,208],[158,170],[208,128],[162,98]]],
  [385,320,96,[[228,335],[258,272],[300,192],[316,136]]],
  [430,314,430,[[236,398],[290,378],[330,330],[288,310],[334,260]]]];
let grupoConq=null;
function copaConq(){
  const tracos=[svg('path',{class:'tronco-q',d:'M160 480C172 450 172 410 168 360L181 70L194 360C190 410 190 450 204 480Z'})],nos=[],nomes=[];
  for(const[x,y,r]of[[88,300,88],[92,150,82],[181,160,92],[272,150,82],[276,310,88]])tracos.unshift(svg('circle',{class:'folhas-q',cx:x,cy:y,r}));
  const por=(b,x,y)=>{b.style.left=x/3.62+'%';b.style.top=y/4.8+'%';return b};
  ramosDesenho.forEach(([base,nx,ny,pontos],i)=>{
    const[k,nome]=ramosConq[i],l=listaConq.filter(c=>c[1]===k).sort((a,b)=>a[4]-b[4]);
    let de=[181,base],aceso=true;
    l.forEach((c,j)=>{
      const[x,y]=pontos[j],meio=(de[1]+y)/2;aceso&&=ganhaConq(c[0]);
      tracos.push(svg('path',{class:(j?'':'grosso ')+(aceso?'aceso':''),d:`M${de}C${de[0]} ${meio} ${x} ${meio} ${x} ${y}`}));
      de=[x,y];nos.push(por(noConq(c),x,y));
    });
    nomes.push(por(el('span',{className:'nome-q'},(k==='tempo'?'Museu':nome)+' ',el('small',{textContent:`${l.filter(c=>ganhaConq(c[0])).length}/${l.length}`})),nx,ny));
  });
  nos.push(por(noConq(platinaConq),181,42));
  return el('div',{className:'copa-q'},svg('svg',{viewBox:'0 0 362 480','aria-hidden':'true'},...tracos),...nos,...nomes);
}
// as secretas e os extras tomam o lugar da árvore, para nada ficar lá para baixo
function arvoreConq(){
  const escolhida=[...listaConq,platinaConq].find(c=>c[0]===escolhidaConq);
  const grupos=[['secretas','Secretas','Secretas'],['extras','Extras','Extras, fora da platina']].map(([k,curto,longo])=>{
    const l=listaConq.filter(c=>c[1]===k);
    return{k,l,longo,botao:el('button',{type:'button',ariaPressed:String(grupoConq===k),textContent:`${curto} ${l.filter(c=>ganhaConq(c[0])).length}/${l.length}`,
      onclick:()=>{grupoConq=grupoConq===k?null:k;escolhidaConq=null;paginaConquistas()}})};
  });
  return[el('div',{className:'arvore-q'},
      el('div',{hidden:!!grupoConq},copaConq()),
      ...grupos.map(g=>el('div',{className:'soltas-q',hidden:grupoConq!==g.k},el('h3',{textContent:g.longo}),...g.l.map(noConq))),
      el('div',{className:'grupos-q'},...grupos.map(g=>g.botao))),
    escolhida&&el('div',{className:'ficha-q',role:'status'},linhaConq(escolhida),
      el('button',{type:'button',ariaLabel:'Fechar',textContent:'×',onclick:()=>{escolhidaConq=null;paginaConquistas()}}))].filter(Boolean);
}
const vistasConq={
  lista:()=>[resumoConq(),el('h3',{textContent:'A platina'}),linhaConq(platinaConq),...ramosConq.flatMap(([k,n])=>[el('h3',{textContent:n}),...listaConq.filter(c=>c[1]===k).map(linhaConq)]),
    el('h3',{textContent:'Extras, fora da platina'}),vazio('Desafios à parte, muito difíceis ou que dependem de sorte. Não contam para a platina.'),...listaConq.filter(c=>c[1]==='extras').map(linhaConq),
    el('h3',{textContent:'Regras'}),el('ul',{className:'regras-q'},...['Só contam feitos das épocas desta carreira, com a época em que aconteceram.','O que já estava feito quando a carreira começou não conta: os números mostram só quem ainda lá pode chegar.','Na formação contam os jogadores cujo primeiro clube é o teu e os que segues na Caminhada.','Uma comum vale 15 pontos, uma rara 30, uma épica 90 e a platina 300.'].map(t=>el('li',{textContent:t})))],
  arvore:arvoreConq
};
function paginaConquistas(){
  const v=$('vConquistas');
  if(!jogadores.size)return v.replaceChildren(el('section',{},el('h2',{textContent:'Conquistas'}),vazio('Ainda não há jogadores. Traz os dados do jogo em Dados.')));
  v.replaceChildren(el('a',{href:'#treinador',className:'voltar-t',textContent:'‹ Perfil'}),el('h2',{textContent:'Conquistas'}),el('p',{className:'frase-conq',textContent:'O que tu alcançaste como treinador nesta carreira.'}),botoes([['lista','Lista'],['arvore','Árvore']],abaConq,x=>{abaConq=x;paginaConquistas()},'Vista das conquistas'),...vistasConq[abaConq]());
}
/* ---- o perfil do treinador: junta todas as carreiras ---- */
// ainda não há foto escolhida: um boneco no lugar dela
const fotoPerfil=()=>svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},svg('path',{d:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.500 3.500-7 8-7s8 2.500 8 7'}));
function paginaTreinador(){
  const{lista,pts,nivel,resto}=perfilConq(),r=curriculoTotal();
  const grupo=(classe,...f)=>el('div',{className:classe},...f);
  $('vTreinador').replaceChildren(el('a',{href:'#inicio',className:'voltar-t',textContent:'‹ Menu inicial'}),grupo('perfil-t',
    grupo('pt-lic',el('h2',{textContent:'Perfil'}),...r.lista.length?[cartaoLicenca(r),el('small',{className:'lc-dica',textContent:'Toca no cartão para o virar.'})]
      :[el('section',{},vazio('A licença e o passaporte aparecem quando abrires uma carreira com dados.'))]),
    r.lista.length&&grupo('pt-pass',el('h3',{textContent:'Passaporte'}),passaporteTreinador(r)),
    grupo('pt-carr',jogadores.size>0&&el('a',{className:'botao sec ver-conq',href:'#conquistas',textContent:'Ver as conquistas desta carreira'}),el('h3',{textContent:'As tuas carreiras'}),...lista.map(([base,c])=>el('div',{className:'linha-q m4'+(c.conquistas.platina?'':' fechada')},iconeConq(4,'platina'),el('span',{},el('b',{textContent:nomeCarreira(base)}),
        el('small',{textContent:`${c.conquistas.n} de ${obrigatoriasConq.length} conquistas`+(c.conquistas.platina?' · platina ganha':'')}),barraConq(c.conquistas.n,obrigatoriasConq.length)))),
      el('div',{className:'nivel-linha'},el('b',{textContent:`Nível ${nivel}`}),barraConq(resto,200),el('small',{textContent:`${pts} pontos de conquistas · faltam ${200-resto} para o nível ${nivel+1}`})),
      vazio(lista.length?'Cada carreira entra aqui, ou atualiza-se, quando a abres.':'Ainda não há carreiras com dados.'))));
}

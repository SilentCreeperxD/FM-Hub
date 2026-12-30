/* ---------- Currículo de treinador: a licença e o passaporte, juntando todas as carreiras ----------
   Cada carreira deixa um resumo em carreiras.lista[base].curriculo quando é aberta. Conta o mesmo que as conquistas: só esta carreira. */
const paisesComp=[['POR','Portugal',/primeira liga|segunda liga|liga portugal|liga 3|taca de portugal|campeonato de portugal/],
  ['ENG','Inglaterra',/^(english )?premier league$|championship$|league one|league two|national league|fa cup|fa trophy|efl/],
  ['ESP','Espanha',/la ?liga|copa del rey/],['FRA','França',/ligue [12]|coupe de france/],['GER','Alemanha',/^(2\. )?bundesliga$|dfb/],
  ['NED','Países Baixos',/eredivisie|eerste divisie/],['SCO','Escócia',/scottish/],['ITA','Itália',/coppa italia|serie a tim/]];
const paisDaProva=nome=>{const n=simples(nome);return internacional(nome)?null:paisesComp.find(p=>p[2].test(n))?.[0]||null};
const nomeDoPais=k=>paisesComp.find(p=>p[0]===k)?.[1]||'Outro país';
function provaGrande(nome){
  const n=simples(nome);
  if(/mundial/.test(n))return'mundial';
  if(/supertaca europeia|uefa super cup/.test(n))return'supereuropa';
  if(/liga dos campeoes|champions league|libertadores/.test(n))return'champions';
  if(/conferencia|conference league/.test(n))return'conferencia';
  return/liga europa|europa league/.test(n)?'europa':null;
}
function resumoCurriculo(){
  const ini=inicioCarreira(),doAno=x=>anoDe(x.epoca)>=ini;
  const liga=x=>x.tipo==='epoca'&&x.lugar&&doAno(x)&&!internacional(x.nome)&&['liga','divisao'].includes(formaTaca(x.nome));
  const ligas=historia.filter(liga).sort((a,b)=>a.epoca.localeCompare(b.epoca));
  const vistos=new Set(),titulos=[];
  for(const x of historia){
    if(!doAno(x)||x.tipo!=='trofeu'&&!(x.tipo==='epoca'&&x.lugar===1))continue;
    const a=anoDe(x.epoca),chave=a+'|'+simples(x.nome);if(vistos.has(chave))continue;vistos.add(chave);
    const g=provaGrande(x.nome),f=formaTaca(x.nome);
    titulos.push({a,nome:x.nome,t:g||(f==='super'?'super':f==='taca'||f==='tacaliga'?f:degrauDe(x.nome)===1?'liga':'divisao'),p:g?null:paisDaProva(x.nome)});
  }
  const paises=ligas.map(x=>paisDaProva(x.nome)).concat(titulos.map(x=>x.p)).filter(Boolean);
  const pais=paises.at(-1)||paisDaProva(divisaoActual()||'')||null;
  for(const t of titulos)if(!t.p&&['liga','divisao','taca','tacaliga','super'].includes(t.t))t.p=pais;
  const subidas=[];
  ligas.forEach((x,i)=>{const d=degrauDe(x.nome),depois=ligas[i+1],e=depois&&degrauDe(depois.nome);
    if(e&&e<d)subidas.push({a:anoDe(x.epoca),de:d,para:e,p:paisDaProva(x.nome)||pais});
    else if(!depois&&d>1&&x.lugar===1)subidas.push({a:anoDe(x.epoca),de:d,para:d-1,p:paisDaProva(x.nome)||pais})});
  const invicta=ligas.filter(x=>x.tabela&&x.tabela.d===0&&x.tabela.v+x.tabela.e>=20).map(x=>({n:x.tabela.v+x.tabela.e,a:anoDe(x.epoca)})).sort((a,b)=>b.n-a.n)[0]||null;
  const pontos=ligas.filter(x=>x.tabela).map(x=>({n:x.tabela.pts??x.tabela.v*3+x.tabela.e,a:anoDe(x.epoca)})).sort((a,b)=>b.n-a.n)[0]||null;
  return{ini,epocas:Math.max(0,anoEpoca()-ini),pais,titulos,subidas,invicta,pontos,podio:ligas.some(x=>degrauDe(x.nome)===1&&x.lugar<=3)};
}

/* ---- juntar as carreiras ---- */
const maiorSeguido=anos=>{const l=[...new Set(anos)].sort((a,b)=>a-b);let melhor={n:0},n=0;l.forEach((a,i)=>{n=i&&l[i-1]===a-1?n+1:1;if(n>melhor.n)melhor={n,de:a-n+1,ate:a}});return melhor};
function curriculoTotal(){
  const lista=Object.entries(carreiras.lista).filter(([,c])=>c.curriculo).map(([base,c])=>({...c.curriculo,clube:c.clube||nomeCarreira(base)})).sort((a,b)=>a.ini-b.ini);
  const todos=lista.flatMap(c=>c.titulos.map(t=>({...t,clube:c.clube}))),de=t=>todos.filter(x=>x.t===t);
  const unicos=l=>[...new Set(l.filter(Boolean))];
  return{lista,todos,de,epocas:lista.reduce((s,c)=>s+c.epocas,0),clubes:unicos(lista.map(c=>c.clube)),
    paises:unicos(lista.map(c=>c.pais).concat(todos.map(t=>t.p))),paisesComTitulo:unicos(todos.filter(t=>t.p).map(t=>t.p)),paisesCampeao:unicos(de('liga').map(t=>t.p)),
    europa:todos.some(t=>['champions','europa','conferencia','supereuropa'].includes(t.t)),subiu:lista.some(c=>c.subidas.length||c.podio),
    ini:lista[0]?.ini};
}
// cada grau pede o seu, e só se sobe com todos os anteriores cumpridos: [texto, quanto há, quanto é preciso]
const grausTreinador=[
  ['Distrital',['#8a5a34','#3a2416'],r=>[['Começar uma carreira',r.lista.length,1]]],
  ['Nacional',['#2f6d53','#10271f'],r=>[['Uma época completa',r.epocas,1],['Um troféu',r.todos.length,1]]],
  ['UEFA B',['#1f6557','#0d1a2c'],r=>[['5 épocas somadas',r.epocas,5],['Subir de divisão ou acabar no pódio',+r.subiu,1]]],
  ['UEFA A',['#2a4f8f','#0d1530'],r=>[['Campeão de uma 1.ª divisão',r.de('liga').length,1],['10 épocas somadas',r.epocas,10],['Títulos em 2 países',r.paisesComTitulo.length,2],['Uma prova europeia',+r.europa,1]]],
  ['Pro',['#3b3f4c','#0b0c10'],r=>[['Ganhar a Liga dos Campeões',r.de('champions').length,1],['Campeão em 2 países',r.paisesCampeao.length,2],['20 épocas somadas',r.epocas,20]]],
  ['Lenda',['#8d6a14','#241a05'],r=>[['Champions com 2 clubes',new Set(r.de('champions').map(t=>t.clube)).size,2],['Campeão em 4 países',r.paisesCampeao.length,4],['30 épocas somadas',r.epocas,30]]]];
function grauDe(r){let g=-1;while(g+1<grausTreinador.length&&grausTreinador[g+1][2](r).every(([,n,m])=>n>=m))g++;return g}

/* ---- o cartão de licença, que se vira ---- */
function cartaoLicenca(r){
  const g=grauDe(r),[nome,[c1,c2]]=grausTreinador[Math.max(0,g)];
  const plural=(n,um,varios)=>`${n} ${n===1?um:varios}`;
  const frente=el('span',{className:'face frente'},el('span',{className:'lc-topo'},el('small',{textContent:'Licença de treinador'}),el('small',{textContent:'FM HUB'})),
    el('span',{className:'lc-meio'},el('span',{className:'lc-foto'},fotoPerfil()),el('span',{},el('b',{className:'lc-grau',textContent:g<0?'Sem grau':nome}),
      el('small',{textContent:`${plural(r.lista.length,'carreira','carreiras')} · ${plural(r.epocas,'época','épocas')} · ${plural(r.todos.length,'troféu','troféus')}`}),
      r.ini&&el('small',{textContent:'A treinar desde '+epocaDoAno(r.ini)}))),
    el('span',{className:'lc-fundo'},el('span',{className:'lc-estrelas',textContent:'★'.repeat(g+1)+'☆'.repeat(5-g)}),el('i',{className:'lc-chip'})));
  const prox=grausTreinador[g+1];
  const verso=el('span',{className:'face verso'},el('i',{className:'lc-banda'}),el('small',{className:'lc-titulo',textContent:prox?'Para chegar a '+prox[0]:'Chegaste ao topo'}),
    ...(prox?prox[2](r):[]).map(([t,n,m])=>el('span',{className:'lc-req'+(n>=m?' ok':'')},el('i',{textContent:n>=m?'✓':''}),el('span',{textContent:t}),el('small',{textContent:m>1?`${Math.min(n,m)}/${m}`:''}))),
    el('span',{className:'lc-escada'},...grausTreinador.map(([n],i)=>el('span',{className:i<=g?'on':'',textContent:n}))));
  const b=el('button',{type:'button',className:'licenca',ariaLabel:'Licença de treinador. Tocar para virar',ariaPressed:'false',style:`--c1:${c1};--c2:${c2}`},el('span',{className:'dois'},frente,verso));
  b.onclick=()=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));
  return b;
}

/* ---- os carimbos: desenhados em SVG, com a tinta um pouco falhada ---- */
const tintas={azul:'#1f4e86',verde:'#1c6b4a',vermelho:'#9b2c31',ouro:'#8c6210',roxo:'#5d3a86',preto:'#2e2a26'};
const iconesCarimbo={liga:'campeao',divisao:'degrau',taca:'trofeu',tacaliga:'trofeu',super:'dinastia',champions:'champions',europa:'europa',conferencia:'europa',supereuropa:'dinastia',mundial:'babel',pais:'epocas5',recorde:'golos100'};
let serieCarimbo=0;
// forma: 0 redondo, 1 retângulo, 2 oval, 3 hexágono
function carimbo({topo,meio,fundo,icone,tinta='preto',forma=0,falta}){
  const id='cb'+(serieCarimbo++),s=(tag,a,...f)=>svg(tag,a,...f),cor=falta?'#8b7d5e':tintas[tinta];
  const contornos=[[s('circle',{cx:60,cy:60,r:56}),s('circle',{cx:60,cy:60,r:50})],
    [s('rect',{x:5,y:16,width:110,height:88,rx:12}),s('rect',{x:11,y:22,width:98,height:76,rx:7})],
    [s('ellipse',{cx:60,cy:60,rx:57,ry:47}),s('ellipse',{cx:60,cy:60,rx:51,ry:41})],
    [s('path',{d:'M60 3L110 31V89L60 117 10 89V31z'}),s('path',{d:'M60 11L103 35V85L60 109 17 85V35z'})]][forma];
  const texto=(t,y,tam)=>{const e=s('text',{x:60,y,'text-anchor':'middle','font-size':tam});e.textContent=t;if(t.length*tam*.68>90){e.setAttribute('textLength',90);e.setAttribute('lengthAdjust','spacingAndGlyphs')}return e};
  const curvo=(t,qual,d)=>{const tp=s('textPath',{href:'#'+id+qual,startOffset:'50%','text-anchor':'middle'});tp.textContent=t;return[s('path',{id:id+qual,d,fill:'none',stroke:'none'}),s('text',{'font-size':t.length>16?8:10},tp)]};
  const redondo=forma===0;
  return s('svg',{viewBox:'0 0 120 120',class:'carimbo'+(falta?' falta':''),role:'img','aria-label':[topo,meio,fundo].filter(Boolean).join(', '),style:`color:${cor}`},
    s('g',{class:'linhas'},...contornos),
    ...(topo?redondo?curvo(topo.toUpperCase(),'a','M18 60a42 42 0 0 1 84 0'):[texto(topo.toUpperCase(),forma===1?36:38,10)]:[]),
    icone?s('path',{class:'ic',d:desenhosConq[icone],transform:'translate(39 40) scale(1.75)'}):texto(meio||'',70,meio?.length>6?18:27),
    ...(fundo?redondo?curvo(fundo.toUpperCase(),'b','M14 60a46 46 0 0 0 92 0'):[texto(fundo.toUpperCase(),forma===1?93:90,9.5)]:[]));
}
// cada carimbo fica sempre um pouco torto, do mesmo modo de cada vez
const torto=(c,i)=>(c.style.setProperty('--r',[-8,6,-4,9,-6,4][i%6]+'deg'),c.style.setProperty('--y',[0,10,-4,6,12,0][i%6]+'px'),c);
const anosDe=l=>{const a=[...new Set(l.map(x=>x.a))].sort((x,y)=>x-y);const curta=x=>epocaDoAno(x).slice(2);return a.length>3?`${curta(a[0])} a ${curta(a.at(-1))}`:a.map(curta).join(' · ')};

/* ---- as páginas do passaporte ---- */
function paginasPassaporte(r){
  const paginas=[],juntar=(titulo,bandeira,itens,rodape)=>{for(let i=0;i<Math.max(1,itens.length);i+=6)paginas.push({titulo,bandeira,itens:itens.slice(i,i+6),rodape})};
  const g=grauDe(r);
  paginas.push({titulo:'Identificação',id:true,corpo:[el('div',{className:'pp-id'},el('span',{className:'pp-foto'},fotoPerfil()),el('dl',{},
      ...[['Licença',g<0?'Sem grau':grausTreinador[g][0]],['Primeiro clube',r.lista[0]?.clube||'—'],['A treinar desde',r.ini?epocaDoAno(r.ini):'—']].flatMap(([k,v])=>[el('dt',{textContent:k}),el('dd',{textContent:v})]))),
    el('div',{className:'pp-somas'},...[[r.epocas,'épocas'],[r.paises.length,'países'],[r.clubes.length,'clubes'],[r.todos.length,'troféus']].map(([n,t])=>el('span',{},el('b',{textContent:n}),t))),
    el('div',{className:'pp-mrz',ariaHidden:'true'},el('span',{textContent:'P<FMH<TREINADOR<<'+simples(g<0?'':grausTreinador[g][0]).toUpperCase().replace(' ','')+'<<<<<<<<<<<<<<<<'}),el('span',{textContent:`${r.epocas}EP<${r.paises.length}PAIS<${r.clubes.length}CLB<${r.todos.length}TRF<<<<<<<<<<<<<<<<`}))]});
  const chaves=[...r.paises,...r.lista.some(c=>!c.pais)?[null]:[]];
  for(const p of chaves){
    const cs=r.lista.filter(c=>c.pais===p||c.titulos.some(t=>t.p===p&&p)),t=r.todos.filter(x=>x.p===p&&['liga','divisao','taca','tacaliga','super'].includes(x.t));
    const itens=cs.map(c=>carimbo({topo:'Chegada',meio:String(c.ini),fundo:c.clube,tinta:'azul'}));
    for(const c of cs)for(const u of c.subidas.filter(x=>x.p===p))itens.push(carimbo({topo:'Subida',meio:`${u.de}.ª → ${u.para}.ª`,fundo:epocaDoAno(u.a),tinta:'vermelho',forma:1}));
    for(const[k,topo,tinta,forma]of[['liga','Campeão','ouro',0],['divisao','Título','roxo',3],['taca','Taça','verde',2],['tacaliga','Taça da Liga','azul',3],['super','Supertaça','vermelho',0]]){
      const l=t.filter(x=>x.t===k);if(l.length)itens.push(carimbo({topo:l.length>1?`${topo} ×${l.length}`:topo,icone:iconesCarimbo[k],fundo:anosDe(l),tinta,forma}))}
    for(const c of cs)if(c.epocas)itens.push(carimbo({topo:c.clube,meio:String(c.epocas),fundo:c.epocas>1?'épocas':'época',tinta:'preto',forma:1}));
    juntar(nomeDoPais(p),p,itens);
  }
  juntar('Grandes noites',null,[['champions','Champions','azul',0],['europa','Liga Europa','ouro',2],['conferencia','Conferência','verde',3],['supereuropa','Supertaça Europeia','roxo',0],['mundial','Mundial de Clubes','vermelho',1]].map(([k,n,tinta,forma])=>{
    const l=r.de(k);return carimbo({topo:l.length>1?`${n} ×${l.length}`:n,icone:iconesCarimbo[k],fundo:l.length?anosDe(l):'Por carimbar',tinta,forma,falta:!l.length})}),'Os lugares a tracejado esperam por ti.');
  const melhor=(f)=>r.lista.map(c=>({c,v:f(c)})).filter(x=>x.v?.n>0).sort((a,b)=>b.v.n-a.v.n)[0];
  const seguidos_=melhor(c=>maiorSeguido(c.titulos.filter(t=>t.t==='liga').map(t=>t.a)));
  const recordes=[['Numa carreira',melhor(c=>({n:c.titulos.length})),'troféus','ouro',0],['Seguidos',seguidos_,'campeonatos','vermelho',3],['No mesmo clube',melhor(c=>({n:c.epocas})),'épocas','azul',1],
    ['Sem perder',melhor(c=>c.invicta),'jogos de liga','roxo',2],['Numa época',melhor(c=>c.pontos),'pontos','verde',0],['Subidas',melhor(c=>({n:c.subidas.length})),'de divisão','preto',1]];
  juntar('Recordes',null,recordes.map(([topo,x,o,tinta,forma])=>carimbo({topo,meio:x?String(x.v.n):'?',fundo:o,tinta,forma,falta:!x})),'A tua melhor marca entre todas as carreiras.');
  return paginas;
}
let passAberto=false,passPagina=0;
function passaporteTreinador(r){
  const caixa=el('div',{className:'passaporte'});
  const paginas=paginasPassaporte(r);passPagina=Math.min(passPagina,paginas.length-1);
  const folha=()=>{const p=paginas[passPagina];
    return el('div',{className:'pp-folha'+(p.id?' id':'')},el('header',{},el('span',{},p.bandeira&&el('img',{onerror:e=>e.target.remove(),src:`bandeiras/${p.bandeira}.webp`,alt:''}),p.titulo),el('span',{textContent:passPagina+1})),
      ...(p.corpo?p.corpo:[el('div',{className:'pp-carimbos'},...p.itens.map(torto)),p.rodape&&el('small',{textContent:p.rodape})].filter(Boolean)))};
  const virar=s=>{
    const nova=passPagina+s;if(nova<0){passAberto=false;return pintar()}if(nova>=paginas.length)return;
    const livro=caixa.querySelector('.pp-livro'),velha=livro.firstChild;passPagina=nova;const f=folha(),conta=caixa.querySelector('.pp-conta');
    conta.textContent=`${passPagina+1} de ${paginas.length}`;
    if(semMovimento.matches||!velha.animate)return velha.replaceWith(f);
    livro.querySelectorAll('.virando').forEach(x=>x.remove());
    const rodar=g=>({transform:`perspective(1400px) rotateY(${g}deg)`,filter:`brightness(${1+g/300})`}),o={duration:520,easing:'cubic-bezier(.45,.05,.35,1)'};
    if(s>0){livro.querySelector('.pp-folha').replaceWith(f);velha.classList.add('virando');livro.append(velha);velha.animate([rodar(0),rodar(-100)],o).onfinish=()=>velha.remove()}
    else{f.classList.add('virando');livro.append(f);f.animate([rodar(-100),rodar(0)],o).onfinish=()=>{velha.remove();f.classList.remove('virando')}}
  };
  const pintar=()=>{
    if(!passAberto){
      const capa=el('button',{type:'button',className:'pp-capa',ariaLabel:'Abrir o passaporte'},el('span',{className:'pp-ouro'},
        svg('svg',{viewBox:'0 0 100 100','aria-hidden':'true'},svg('path',{d:'M50 12a38 38 0 1 0 .1 0M12 50h76M50 12c-13 10-18 24-18 38s5 28 18 38c13-10 18-24 18-38s-5-28-18-38M18 29h64M18 71h64'})),
        el('strong',{textContent:'Passaporte'}),el('small',{textContent:'de treinador'}),el('em',{textContent:'Toca para abrir'})));
      capa.onclick=()=>{
        const abrir=()=>{passAberto=true;pintar()};
        if(semMovimento.matches||!capa.animate)return abrir();
        capa.animate([{transform:'perspective(1400px) rotateY(0deg)'},{transform:'perspective(1400px) rotateY(-95deg)',filter:'brightness(.55)'}],{duration:600,easing:'cubic-bezier(.5,0,.4,1)',fill:'forwards'}).onfinish=abrir;
      };
      return caixa.replaceChildren(capa);
    }
    const livro=el('div',{className:'pp-livro'},folha());
    let de=null;
    livro.addEventListener('touchstart',e=>{de=e.touches.length===1?e.touches[0]:null},{passive:true});
    livro.addEventListener('touchend',e=>{if(!de)return;const t=e.changedTouches[0],dx=t.clientX-de.clientX,dy=t.clientY-de.clientY;de=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))virar(dx<0?1:-1)},{passive:true});
    // o gesto aqui é para folhear, não para mudar de ecrã
    livro.dataset.semGesto='';
    caixa.replaceChildren(livro,el('div',{className:'pp-nav'},el('button',{type:'button',className:'sec',textContent:'‹',ariaLabel:'Página anterior',onclick:()=>virar(-1)}),
      el('span',{className:'pp-conta',textContent:`${passPagina+1} de ${paginas.length}`}),el('button',{type:'button',className:'sec',textContent:'›',ariaLabel:'Página seguinte',onclick:()=>virar(1)})));
  };
  pintar();return caixa;
}

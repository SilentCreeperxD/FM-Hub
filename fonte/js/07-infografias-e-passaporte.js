/* ---------- Infografias (fórmulas nossas, não do FM) ---------- */
function svg(tag,attrs={},...filhos){
  const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const k in attrs)e.setAttribute(k,attrs[k]);
  e.append(...filhos.filter(Boolean));return e;
}
// Média (1 a 20) dos atributos com valor; null se houver menos de metade. Sem pesos, todos contam igual.
function media(c,abrs,peso=()=>1){
  const v=abrs.map(k=>[Number(c[k]||NaN),peso(k)]).filter(x=>Number.isFinite(x[0]));
  return v.length&&v.length>=abrs.length/2?v.reduce((a,[n,p])=>a+n*p,0)/v.reduce((a,[,p])=>a+p,0):null;
}
// Nas categorias de um jogador, o atributo essencial da posição conta 3 vezes, o desejável 2 e os outros 1
const pesoAtributo=(ch,de)=>k=>lista(ch).includes(k)?3:lista(de).includes(k)?2:1;
const virgula=v=>v===null?'-':v.toFixed(1).replace('.',',');
const lista=l=>l.split('|');
// Escala de cores (1 a 20), pelo valor arredondado que se vê no ecrã.
const escalaCores=[[18,'e6','18-20'],[15,'e5','15-17,9'],[13,'e4','13-14,9'],[10,'e3','10-12,9'],[6,'e2','6-9,9'],[0,'e1','abaixo de 6']];
const cor=v=>v===null||Number.isNaN(v)?'':escalaCores.find(([min])=>Math.round(v*10)/10>=min)[1];
// Classificação média: vermelho, laranja, amarelo e três verdes, pelos limites pedidos (7,5 fica no 2.º verde)
const coresNota=['#ff5f5f','#ff9a3d','#ffd93d','#b5dc4a','#6fd156','#33bd5c'],limitesNota=[63,66,69,72,76];
const corNota=v=>coresNota[limitesNota.filter(l=>Math.round(v*10)>=l).length];
function pintaNota(e,v){if(v!=null&&v>0){e.classList.add('cm');e.style.setProperty('--cm',corNota(v))}return e}
const escala=()=>el('div',{className:'escala',role:'img',ariaLabel:'Escala de cores de 1 a 20'},...escalaCores.map(([,classe,t])=>el('span',{className:classe,textContent:t.replace('-','–').replace('abaixo de ','< ')})));
const eixosCampo=[['Ataque','Fnl|Rem Lo|SB|Cmp'],['Técnica','Téc|Pri|Fnt|Cruz'],['Criação','Pas|Vis|Decis|Tr Eq'],
  ['Defesa','Des|Mar|Pos|Cab'],['Físico','Acl|Vel|Agi|For|Res|Imp#2|Eql'],['Mental','Det|Cnc|Ant|Bra|In Tr']];
const eixosGR=[['Defesas','Ref|1x1|Jg Mãos'],['Jogo aéreo','Aer|Cmd|Imp#2'],['Distribuição','Pont|Lan|Pas|Pri'],
  ['Comando','Com|Cmd|Pos'],['Físico','Agi|Acl|Eql|For'],['Mental','Cmp|Cnc|Decis|Ant']];

// "D/DA (DE), M (D)" -> D-D, D-E, DA-D, DA-E, M-D
function posicoesDe(p){
  const s=new Set();
  for(const parte of (p||'').split(',')){
    const m=parte.trim().match(/^([A-Z\/]+)(?:\s*\(([DCE]+)\))?$/);
    if(!m)continue;
    for(const r of m[1].split('/')){
      if(r==='GR'||r==='MD')s.add(r+'-C');
      else for(const lado of m[2]||'C')s.add(r+'-'+lado);
    }
  }
  return s;
}
const estrelas=(n,est,max)=>n==null?null:el('span',{className:'estrelas'+(est?' estimadas':''),role:'img',ariaLabel:n+(max?' a '+max:'')+' estrelas'+(est?', estimativa':''),title:est?'Estimativa do Sync':''},
  ...[0,1,2,3,4].map(i=>el('i',{textContent:Math.max(n,max||0)>=i+1?'★':'☆',className:n>=i+1?'c':n>i?max>n?'m b':'m':max>=i+1?'b':max>i?'mb':''})));
// Posições num campo na horizontal, ataque para a direita (a esquerda do jogador em cima).
// Abaixo dos 1000px o campo desenha-se ao alto, rodando estes pontos.
const aoAlto=matchMedia('screen and (max-width:999px)');
const lugares={'GR-C':[12,50],'D-E':[35,17],'D-C':[35,50],'D-D':[35,83],'DA-E':[55,17],'DA-D':[55,83],
  'MD-C':[55,50],'M-E':[78,17],'M-C':[78,50],'M-D':[78,83],'MO-E':[103,17],'MO-C':[103,50],'MO-D':[103,83],'PL-C':[130,50]};
// à-vontade, como nos prints: [cor, raio, nome]
const niveis={5:['var(--v18)',5.5,'natural'],4:['var(--v15)',5,'muito à vontade'],3:['var(--v13)',4.5,'à vontade'],
  2:['var(--v10)',4,'pouco à vontade'],1:['var(--v0)',3.5,'desajeitado']};

function campo(j,pr){
  const c=j.campos,joga=posicoesDe(c['Posição']),melhor=melhorPos(j);
  if(pr&&!Object.keys(pr.posicoes||{}).length)pr=null; // print sem campo: usa a exportação
  if(!joga.size&&!pr)return null;
  const risco=(tag,a)=>svg(tag,{...a,class:'risco'});
  const bola=(k,[x,y])=>{
    const n=pr?.posicoes[k]>=4?niveis[pr.posicoes[k]]:undefined,aro=(pr?.destaque||melhor)===k,faz=!pr&&joga.has(k),r=n?.[1]||(faz||aro?5:2);
    const g=svg('g',n||faz||aro?{'data-dica':`${chaves[k][0]}: ${n?.[2]||(faz?'joga aqui':'sem nível conhecido')}${aro?' · posição preferida':''}`}:{},
      svg('circle',{class:n?'':faz?'joga':'vazio',cx:x,cy:y,r,...n&&{style:'fill:'+n[0]}}),
      aro&&svg('circle',{class:'aro',cx:x,cy:y,r:r+2.2}));
    if(n||faz||aro)g.append(svg('circle',{class:'toque',cx:x,cy:y,r:11}),svg('text',{x,y:y+(aro?13:11.5),'text-anchor':'middle'},chaves[k][0].replace(/ \((.)\)/,(_,l)=>l==='C'?'C':l)));
    return[g];
  };
  const alto=aoAlto.matches,pontos=Object.entries(lugares).map(([k,[x,y]])=>[k,alto?[y,148-x]:[x,y]]);
  const riscos=alto?[['rect',{x:2,y:2,width:96,height:146}],['line',{x1:2,y1:75,x2:98,y2:75}],['circle',{cx:50,cy:75,r:12}],['rect',{x:25,y:2,width:50,height:22}],['rect',{x:25,y:126,width:50,height:22}]]
    :[['rect',{x:2,y:2,width:146,height:96}],['line',{x1:75,y1:2,x2:75,y2:98}],['circle',{cx:75,cy:50,r:12}],['rect',{x:2,y:25,width:22,height:50}],['rect',{x:126,y:25,width:22,height:50}]];
  return el('section',{},el('h2',{textContent:'Posições'}),
    svg('svg',{class:'campo',viewBox:alto?'0 0 100 150':'0 0 150 100',role:'img','aria-label':'Posições no campo: '+(c['Posição']||'')},
      svg('rect',{class:'relva',width:alto?100:150,height:alto?150:100,rx:5}),
      ...riscos.map(x=>risco(...x)),
      ...pontos.flatMap(([k,xy])=>bola(k,xy)).filter(Boolean)),
    pr&&el('small',{className:'legenda posicoes-n'},...[[5,'Natural'],[4,'Muito à vontade']].map(([v,palavra])=>{
      const l=Object.keys(lugares).filter(k=>pr.posicoes[k]===v).map(k=>chaves[k][0]);
      return l.length>0&&el('span',{style:'--cor:'+niveis[v][0]},el('b',{textContent:palavra}),' '+l.join(', '));
    }).filter(Boolean)),
    el('small',{className:'pe-grupo',textContent:(alto?'Ataque para cima.':'Ataque para a direita.')+' O aro marca a posição preferida.'+(pr?' Só aparecem as posições naturais e as muito à vontade.':' O nível em cada posição vem no ficheiro de perfis e no ficheiro do FM HUB Sync.')}));
}

function funcoesPrint(pr){
  if(!pr?.funcoes.length)return null;
  return el('section',{},el('h2',{textContent:'Funções'}),
    listaValores(pr.funcoes.map(([nome,n])=>[nome,estrelas(n)||'-',n]),['','Estrelas']),
    el('small',{textContent:'Dados de '+dataPt(pr.dataFuncoes)+' (só as funções visíveis).'}));
}

function estatisticas(pr){
  if(!pr?.stats.length)return null;
  const gr=pr.stats.some(x=>x.sofridos!=null);
  const cols=[['J','jogos'],...(gr?[['GS','sofridos'],['SG','semSofrer']]:[['G','golos'],['A','assist']]),['MJ','mec'],['AM','am'],['V','verm'],['Nota','nota']];
  const fila=(nome,x)=>el('tr',{},el('th',{scope:'row',textContent:nome}),...cols.map(([,k])=>el('td',{
    textContent:k==='jogos'?`${x.jogos??'-'}${x.suplente?` (${x.suplente})`:''}`:k==='nota'?x.nota?.toFixed(2).replace('.',',')??'-':x[k]??'-'})));
  return el('section',{},el('h2',{textContent:'Por competição'}),el('div',{className:'rolar'},ordenavel(tabela('stats',
    el('tr',{},el('th',{textContent:'Competição'}),...cols.map(([t])=>el('th',{textContent:t}))),
    [...pr.stats.map(x=>fila(x.comp.replace('(selecção)','(seleção)'),x)),pr.total&&fixa(fila('Total no clube',pr.total),'fim')].filter(Boolean)))),
    el('small',{textContent:`Época até ${dataPt(pr.dataStats)}. Jogos (como suplente), ${gr?'golos sofridos, jogos sem sofrer':'golos, assistências'}, melhor em campo, amarelos, vermelhos. O total é só do clube (jogos oficiais).`}));
}

const dec=n=>n==null?'-':n.toFixed(2).replace('.',',');
// Jogador de uma transferência: pelo ID, se vier; pelo nome só quando há um único com esse nome
function donoDe(x){
  if(x.idJogador)return pessoa(x.idJogador);
  const l=[...jogadores.values()].filter(j=>simples(nomeFM(j))===simples(x.nome));
  return l.length===1?l[0]:undefined;
}
/* ---------- Passaporte: o percurso do jogador, só com o que os dados provam ---------- */
const epocaDoAno=a=>`${a}/${String(a+1).slice(2)}`;
function passaporte(j){
  const q=conquistas(j),h=historias.get(j.id),gr=areaDe(j)==='GR',epocas=new Map(),em=a=>epocas.get(a)||epocas.set(a,{linhas:[],marcos:[]}).get(a);
  const marco=(data,t,de)=>em(+epocaDe(data).slice(0,4)).marcos.push({data,t,de:de||diaCurto(data)}),plural=(n,um,varios)=>n==null?'':`${n} ${n===1?um:varios}`;
  // épocas: cada fonte na sua linha, porque os âmbitos podem ser diferentes e não se somam
  for(const x of q.linhas)if(anoDe(x.ano))em(anoDe(x.ano)).linhas.push([x.equipa,[plural(x.jogos,'jogo','jogos'),!gr&&plural(x.golos,'golo','golos'),!gr&&plural(x.assist,'assistência','assistências'),x.nota&&'nota '+dec(x.nota)].filter(Boolean).join(', ')||'Sem números no perfil']);
  for(const ep of epocasComDados()){
    const x=linhasEpoca(ep).find(x=>x.id===j.id);if(!x||jogosDe(x.campos)===null)continue;
    const c=x.campos,n=jogosDe(c),g=metrica.golos.f(c),a=metrica.assist.f(c),nota=metrica.nota.f(c),ate=h.filter(r=>epocaDe(r.data)===ep&&r.campos.Jogos!==undefined).at(-1).data;
    em(+ep.slice(0,4)).linhas.unshift(['Na exportação',[plural(n,'jogo','jogos'),!gr&&plural(g,'golo','golos'),!gr&&plural(a,'assistência','assistências'),nota&&'nota '+dec(nota)].filter(Boolean).join(', ')+' · até '+diaCurto(ate)]);
  }
  // acontecimentos com data
  for(const x of mercado)if(donoDe(x)===j)marco(x.data,`${x.sentido==='entrada'?'Chegou de':'Saiu para'} ${x.clube}`,[diaCurto(x.data),comUnidade(x.valor)].filter(Boolean).join(' · '));
  for(const x of q.estadias)if(x.minha){marco(x.de,'Entrou no clube',diaCurto(x.de)+' · registada por ti');if(x.ate)marco(x.ate,'Saiu do clube',diaCurto(x.ate)+' · registada por ti')}
  for(const g of q.golos)marco(g.data,g.n+' golos na carreira','Já no perfil de '+diaCurto(g.data));
  for(const a of q.bolas)marco(a+'-10-31','Bola de Ouro '+a,bolasDoSave(j).includes(a)?'Lida do save':'Registada por ti');
  let fim='';for(const r of h){const f=r.campos.Expira;if(!f||f==='-')continue;if(fim&&f!==fim)marco(r.data,`Contrato: de ${dataCurta(fim)} para ${dataCurta(f)}`,'Visto em '+diaCurto(r.data));fim=f}
  marco(h[0].data,'Primeira vez nos dados');if(j.ultima!==ultimaData)marco(j.ultima,'Última vez nos dados');
  // primeira e última observação de cada valor, com a data de cada uma
  const atr=gruposPara(j.campos['Posição']).flatMap(g=>g[1]).map(x=>x[0]),mediaAtr=c=>{const v=atr.map(k=>Number(c[k])).filter(Boolean);return v.length===atr.length?virgula(v.reduce((a,b)=>a+b)/v.length):''};
  const meusPrints=printsTodos.filter(p=>p.id===j.id).sort((a,b)=>a.data.localeCompare(b.data)),pontas=(l,f)=>{const v=l.map(r=>[f(r),r.data]).filter(x=>x[0]&&x[0]!=='-');return v.length>1&&v[0][1]!==v.at(-1)[1]&&[v[0],v.at(-1)]};
  const compara=[['Idade',pontas(h,r=>r.campos.Idade)],['Valor estimado',pontas(h,r=>valorCurto(r.campos['Valor Estimado']))],['Salário',pontas(h,r=>valorCurto(r.campos['Salário']))],['Média dos atributos',pontas(h,r=>mediaAtr(r.campos))],
    ['Capacidade',pontas(meusPrints,p=>p.capAtual!=null&&dec1(p.capAtual)+'★')],['Potencial',pontas(meusPrints,p=>p.capPotencial!=null&&dec1(p.capPotencial)+'★')]].filter(x=>x[1]);
  // da mais recente para a mais antiga; os anos sem nada ficam à vista
  const anos=[...epocas.keys()].sort((a,b)=>b-a),blocos=[],buracos=[];
  anos.forEach((a,i)=>{
    const e=epocas.get(a),li=(t,de)=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:t}),el('small',{textContent:de})));
    blocos.push(el('li',{className:'marco epoca'},el('h3',{textContent:'Época '+epocaDoAno(a)}),el('ul',{className:'mov'},...e.linhas.map(x=>li(...x)),...e.marcos.sort((x,y)=>y.data.localeCompare(x.data)).map(x=>li(x.t,x.de)))));
    const b=anos[i+1];if(b!==undefined&&a-b>1){const t=a-b===2?epocaDoAno(b+1):`${epocaDoAno(b+1)} a ${epocaDoAno(a-1)}`;buracos.push(t);blocos.push(el('li',{className:'marco falta'},el('h3',{textContent:t}),el('small',{textContent:'Sem dados'})))}
  });
  const comAtr=h.filter(temAtrib).length,faltas=[!q.estadias.length&&'A data em que entrou no clube',!q.linhas.length&&'O historial de carreira, com as épocas anteriores',q.falta&&'Linhas da carreira: o total do perfil tem mais jogos do que as épocas',
    buracos.length&&'Épocas '+buracos.join(', '),comAtr<2&&(comAtr?'Uma segunda importação com atributos, para ver a evolução':'Atributos')].filter(Boolean);
  const registar=el('button',{type:'button',className:'sec',textContent:'Registar datas no clube',onclick:()=>{abrirRegistos(j.id);const d=[...document.querySelectorAll('.registos-j details')][0];d.open=true;d.scrollIntoView({block:'center'})}});
  // jogos por época: no nosso clube, os oficiais; nos outros, o que o historial do jogo traz (só liga)
  const nosso=x=>clubeBase&&simples(x.equipa)===simples(clubeBase),deCasa=new Set(q.casa.map(x=>anoDe(x.ano))),jogadas=[...q.casa,...q.linhas.filter(x=>!(nosso(x)&&deCasa.has(anoDe(x.ano))))].filter(x=>anoDe(x.ano)&&x.jogos>0);
  const primeiro=Math.min(...jogadas.map(x=>anoDe(x.ano))),ultimo=Math.max(...jogadas.map(x=>anoDe(x.ano))),barras=[],maior=Math.max(1,...jogadas.map(x=>jogadas.filter(y=>anoDe(y.ano)===anoDe(x.ano)).reduce((t,y)=>t+y.jogos,0)));
  // cada clube fica com a sua cor: o nosso na do tema, os outros em tons dele
  const cores=new Map();for(const x of [...jogadas].sort((x,y)=>anoDe(y.ano)-anoDe(x.ano)))if(!nosso(x)&&!cores.has(simples(x.equipa)))cores.set(simples(x.equipa),'k'+(cores.size%5+1));
  const cor=x=>nosso(x)?'nosso':cores.get(simples(x.equipa));
  for(let a=primeiro;jogadas.length&&a<=ultimo;a++){
    const l=jogadas.filter(x=>anoDe(x.ano)===a),n=l.reduce((t,x)=>t+x.jogos,0),alt=x=>`height:${Math.max(3,Math.round(x.jogos/maior*82))}px`;
    barras.push(el('span',{className:a<ultimo-9?'antiga':'',title:l.map(x=>`${x.equipa}: ${plural(x.jogos,'jogo','jogos')}`).join(', ')||'Sem jogos nos dados'},el('b',{className:l.length?'':'nada',textContent:l.length?n:'–'}),...l.sort((x,y)=>nosso(y)-nosso(x)).map(x=>el('i',{className:cor(x),style:alt(x)})),el('small',{textContent:epocaDoAno(a).slice(2)})));
  }
  const clubes=new Map();for(const x of [...jogadas].sort((x,y)=>anoDe(y.ano)-anoDe(x.ano))){const k=simples(x.equipa),c=clubes.get(k)||clubes.set(k,{nome:x.equipa,nosso:nosso(x),anos:[],jogos:0,golos:0,semGolos:false}).get(k);c.anos.push(anoDe(x.ano));c.jogos+=x.jogos;if(x.golos==null)c.semGolos=true;else c.golos+=x.golos}
  const temFora=[...clubes.values()].some(c=>!c.nosso);
  // a época em que chegou a cada patamar só se diz quando nenhum jogo falta
  const patamares=patamaresDe(q).map(({ano,n,classe})=>({data:ano+1+'-06-30',t:`${n} jogos pelo clube`,de:'Na época '+epocaDoAno(ano),ic:'camisola',classe}));
  const marcos=[...patamares,...[...epocas.values()].flatMap(e=>e.marcos).filter(x=>!/vez nos dados/.test(x.t)).map(x=>({...x,ic:/^Bola/.test(x.t)?'taca':/golos/.test(x.t)?'bola':/^Contrato/.test(x.t)?'epoca':'transf'}))].sort((x,y)=>y.data.localeCompare(x.data));
  const numeros=[[q.jogos,'Jogos'],gr?[q.semSofrer,'Sem sofrer']:[q.golosClube,'Golos'],!gr&&[q.assistClube,'Ast.'],[q.nota&&dec(q.nota),'Cl. média']].filter(x=>x&&x[0]!=null&&x[0]!==false);
  return el('section',{className:'passaporte'},el('h2',{textContent:'Passaporte'}),
    el('p',{className:'resumo-p',textContent:[q.estadias.length?(x=>x.ate?`Saiu do clube em ${diaCurto(x.ate)}`:`No clube desde ${diaCurto(x.de)}`)(q.estadias.at(-1)):'',tempoCartao(q)].filter(Boolean).join(' · ')}),
    q.jogos>0&&el('div',{className:'numeros-p'},...numeros.map(([v,t])=>el('div',{},el('b',{textContent:typeof v==='number'?milhar(v)+(q.falta?'+':''):v}),el('small',{textContent:t})))),
    barras.length>0&&el('div',{},el('div',{className:'sub',textContent:'Jogos por época'}),el('div',{className:'epocas-p'},...barras),
      el('ul',{className:'mov clubes-p'},...[...clubes.values()].map(c=>{const de=Math.min(...c.anos),ate=Math.max(...c.anos);return el('li',{},el('i',{className:c.nosso?'nosso':cores.get(simples(c.nome))}),el('span',{className:'quem'},el('strong',{textContent:c.nome}),el('small',{textContent:de===ate?epocaDoAno(de):`${epocaDoAno(de)} a ${epocaDoAno(ate)}`})),el('b',{textContent:[plural(c.jogos,'jogo','jogos'),!gr&&!c.semGolos&&plural(c.golos,'golo','golos')].filter(Boolean).join(' · ')}))})),
      (temFora||q.soLiga)&&el('small',{textContent:q.soLiga?'Há épocas em que só contam os jogos de liga.':'Nos outros clubes contam só os jogos de liga.'})),
    marcos.length>0&&el('div',{},el('div',{className:'sub',textContent:'Marcos'}),el('ul',{className:'mov marcos-p'},...marcos.map(x=>el('li',{className:x.classe?'aro-'+x.classe:''},el('span',{className:'insignia',style:x.classe?'color:var(--m)':''},icone(x.ic)),el('span',{className:'quem'},el('strong',{textContent:x.t}),el('small',{textContent:x.de})))))),
    el('details',{},el('summary',{textContent:'Época a época'}),el('ol',{className:'cronologia'},...blocos),el('small',{className:'pe-grupo',textContent:'As linhas com nome de clube vêm do historial de carreira. As da exportação podem contar outras provas, por isso não se somam.'})),
    compara.length>0&&el('details',{},el('summary',{textContent:'Primeira e última observação'}),el('ul',{className:'antes-depois'},...compara.map(([t,[a,b]])=>el('li',{},el('span',{textContent:t}),...[a,b].map(x=>el('span',{},el('b',{textContent:x[0]}),el('small',{textContent:diaCurto(x[1])}))))))),
    faltas.length>0&&el('details',{className:'faltas',open:!q.estadias.length&&!q.linhas.length},el('summary',{textContent:'O que falta saber'}),el('ul',{},...faltas.map(t=>el('li',{textContent:t}))),!q.estadias.length&&registar),
    el('button',{type:'button',className:'sec registos-p',textContent:'Registos do jogador',onclick:()=>abrirRegistos(j.id)}));
}
function carreira(j,pr){
  const t=pr?.carreira||[],suas=mercado.filter(x=>donoDe(x)===j);
  if(!t.length&&!suas.length)return null;
  const fila=(ano,equipa,info,x,classe='')=>el('tr',{className:classe},el('td',{textContent:ano}),
    el('th',{scope:'row'},equipa,info&&el('small',{textContent:' '+info})),
    ...['jogos','golos','assist','mec'].map(k=>el('td',{textContent:x[k]??'-'})),pintaNota(el('td',{textContent:dec(x.nota)}),x.nota));
  return el('section',{},el('h2',{textContent:'Carreira e transferências'}),
    suas.length&&listaValores(suas.map(x=>[`${dataPt(x.data)} · ${x.sentido==='entrada'?'Chegou de':'Saiu para'} ${x.clube}`,comUnidade(x.valor),pago(x)]),['Data','Valor']),
    t.length&&pr.oficiais?.length&&el('small',{className:'pe-grupo so-liga',textContent:'Esta tabela conta só os jogos de liga. Com taças e provas continentais, vê "Época a época".'}),
    t.length&&el('div',{className:'rolar'},ordenavel(tabela('carreira',
      el('tr',{},...['Ano','Equipa','J','G','A','MC','Nota'].map(x=>el('th',{textContent:x}))),
      [...t.map((x,i)=>fila(x.ano,x.equipa,x.info,x,i?'':'actual')),
      pr.carreiraTotal&&fixa(fila('Total','',pr.carreiraTotal.info,pr.carreiraTotal),'fim')].filter(Boolean)))),
    t.length&&el('small',{textContent:'Dados de '+dataPt(pr.dataCarreira)+'. O valor junto à equipa é o da transferência.'}));
}

const euros=n=>n==null?'-':Math.round(n).toLocaleString('pt-PT',{useGrouping:'always'})+' '+simbolo;
const curto=n=>(n>=1e6?(n/1e6).toLocaleString('pt-PT',{maximumFractionDigits:1})+' M'+simbolo:Math.round(n/1e3)+' mil '+simbolo);
// "19M € (34M €)" conta 19M: o que está entre parênteses são cláusulas
const pago=x=>valorNum(x.valor.split('(')[0])||0;
const epocaDe=d=>{const a=+d.slice(0,4)-(+d.slice(5,7)<7?1:0);return `${a}/${String(a+1).slice(2)}`};

// Anel com as transferências de um sentido, da maior (cor viva) para a menor (cor escura); da quarta em diante, o mesmo tom.
// Cada arco vai até ao fim do anel e o seguinte tapa-o: assim não ficam riscos entre eles
const tonsRosca=[0,35,50,60];
function rosca(itens,cor,total){
  let feito=0;
  const maiores=itens.filter(x=>pago(x)>0).sort((a,b)=>pago(b)-pago(a)),cores=i=>`color-mix(in srgb,${cor},#000 ${tonsRosca[Math.min(i,3)]}%)`;
  const chave=(t,v,i)=>el('li',{},el('i',{style:'background:'+cores(i)}),el('span',{textContent:t}),el('b',{textContent:milhoes(v)}));
  const legenda=el('ul',{className:'legenda-rosca'},...maiores.slice(0,3).map((x,i)=>chave(separarNome(x.nome).nome,pago(x),i)),maiores.length>3?chave(`Outros ${maiores.length-3}`,maiores.slice(3).reduce((a,x)=>a+pago(x),0),3):'');
  return el('div',{},svg('svg',{class:'rosca',viewBox:'0 0 100 100',role:'img','aria-label':milhoes(total)},
    ...itens.map(pago).filter(v=>v>0).sort((a,b)=>b-a).map((v,i)=>{
      const parte=v/total*100,c=svg('circle',{cx:50,cy:50,r:40,fill:'none',style:`stroke:${cores(i)}`,'stroke-width':13,
        pathLength:100,'stroke-dasharray':i?`${100-feito} 100`:'none','stroke-dashoffset':-feito,transform:'rotate(-90 50 50)'});
      feito+=parte;return c;
    }),svg('text',{x:50,y:53.5},milhoes(total))),legenda);
}
const comBarra=(ul,modos)=>ul.children.length>1?[barraOrdem([ul],modos),ul]:[ul];
// Só os primeiros cinco à vista, seja qual for a ordem escolhida
const primeiros=5,abertas_=new Set();
function verTodos(ul,chave){
  const n=ul.children.length;if(n<=primeiros+1||abertas_.has(chave))return'';
  ul.classList.add('curta');
  return el('button',{type:'button',className:'sec ver-todos',textContent:`Ver os ${n}`,onclick:e=>{abertas_.add(chave);ul.classList.remove('curta');e.target.remove()}});
}
function movimentosDe(sentido,titulo,cor,itens){
  const l=itens.filter(x=>x.sentido===sentido);
  if(!l.length)return null;
  const total=l.reduce((a,x)=>a+pago(x),0),comValor=l.filter(x=>pago(x)>0).length;
  const sec=el('section',{},el('h2',{className:'entre'},el('span',{textContent:titulo,style:'color:'+cor}),el('small',{textContent:l.length===1?'1 jogador':l.length+' jogadores'})),
    comValor>1&&rosca(l,cor,total),
    ...comBarra(el('ul',{className:'mov'},...l.map(x=>{
      const j=donoDe(x);
      return comChaves(el('li',{},comEmblemaDe(retrato(j||{campos:{Jogador:x.nome},id:x.nome},fotos.get(j?j.id:x.idJogador)),x.clube),
        el('span',{className:'quem'},j?ligacao(j):el('span',{textContent:defs.nomesFM?x.nome:separarNome(x.nome).nome}),
          el('small',{textContent:`${sentido==='entrada'?'De':'Para'} ${x.clube} · ${dataCurta(dataPt(x.data))}`})),
        el('b',{},etiqueta(comUnidade(x.valor)))),simples(x.nome),x.data,pago(x));
    })),[['Valor',2,true],['Data',1,true],['Nome',0]]));
  sec.append(verTodos(sec.querySelector('ul.mov'),sentido+epocaDe(l[0].data)));
  return sec;
}
// Montante curto para títulos; o completo aparece ao tocar
// Acima de mil milhões, em milhões inteiros: "2 151 M€" lê-se melhor do que "2,15 mil M€"
const valorTotal=t=>t>=1e9?Math.round(t/1e6).toLocaleString('pt-PT',{useGrouping:'always'})+' M'+simbolo:curto(t);
const milhoes=n=>n==null?'':Math.abs(n)>=1e6?(n/1e6).toLocaleString('pt-PT',{maximumFractionDigits:2}).replace('-','−')+' M'+simbolo:euros(n).replace('-','−');
const inteiro=n=>euros(n).replace('-','−');
const kpiConta=(rotulo,n,extra)=>{const k=n!=null&&kpi(rotulo,milhoes(n),inteiro(n),extra);if(k&&n)k.querySelector('b').classList.add(n<0?'mau':'ok');return k};
const diaCurto=d=>dataCurta(dataPt(d));
let epocaMercado,metricaConta='saldo';
const metricasConta=[['saldo','Saldo global'],['lucroMes','Resultado do mês'],['lucroEpoca','Resultado da época'],['receitaMes','Receita do mês'],['despesaMes','Despesa do mês'],['orcTransf','Orçamento de transferências']];
// O que se conta por mês desenha-se em barras: verde e vermelho pelo sinal, ou sempre da mesma cor
const barrasConta={lucroMes:true,receitaMes:'ok',despesaMes:'mau'};

// Orçamento salarial: verde com folga, âmbar a partir de 90%, coral e escrito quando passa
function usoSalarial(f){
  if(f.orcSalarial==null&&f.gastoSalarial==null)return null;
  const ha=f.orcSalarial>0&&f.gastoSalarial!=null;
  if(!ha)return{texto:f.gastoSalarial!=null?`A gastar ${inteiro(f.gastoSalarial)} por semana`:`${inteiro(f.orcSalarial)} por semana`,nota:'Falta o '+(f.gastoSalarial==null?'gasto':'orçamento')+' para comparar.'};
  const p=f.gastoSalarial/f.orcSalarial*100,folga=f.orcSalarial-f.gastoSalarial;
  return{p,cor:p>100?'negativo':p>=90?'atencao':'positivo',pct:p.toFixed(1).replace('.',',')+'%',texto:`${inteiro(f.gastoSalarial)} de ${inteiro(f.orcSalarial)} por semana`,
    nota:folga<0?`Acima do orçamento em ${inteiro(-folga)} por semana.`:`${p>=90?'Perto do limite: sobram':'Sobram'} ${inteiro(folga)} por semana.`};
}
const barraUso=u=>u.p!=null&&el('div',{className:'trilho',role:'img',ariaLabel:u.pct+' do orçamento salarial'},el('div',{style:`--cor:var(--${u.cor});width:${Math.min(100,u.p)}%`}));

// Receitas ou despesas do mês, por tipo. A barra é a parte do total.
function composicao(titulo,total,cor,det,maior){
  if(total==null&&!det?.length)return null;
  const base=total||(det||[]).reduce((s,x)=>s+x[1],0);
  return el('div',{className:'composicao'},el('div',{className:'entre'},el('strong',{textContent:titulo}),el('b',{textContent:total==null?'—':inteiro(total)})),
    total!=null&&maior>0&&el('div',{className:'trilho',ariaHidden:'true'},el('div',{style:`--cor:var(--${cor});width:${total/maior*100}%`})),
    det?.length&&el('details',{},el('summary',{textContent:'Ver por tipo'}),...comBarra(el('ul',{className:'partes'},...det.map(([n,v])=>comChaves(el('li',{},el('div',{className:'entre'},el('span',{textContent:n}),el('b',{textContent:inteiro(v)})),
      base>0&&v>=0&&el('div',{className:'trilho',ariaHidden:'true'},el('div',{style:`--cor:var(--${cor});width:${Math.min(100,v/base*100)}%`})),
      base>0&&v>=0&&el('small',{textContent:(v/base*100).toFixed(1).replace('.',',')+'% do total'})),simples(n),v))),[['Valor',1,true],['Nome',0]])));
}

// Uma medida no tempo, em linha ou em barras: a distância entre pontos é a do calendário.
// Com "nomes", cada ponto traz também o limite "w", a tracejado, na mesma escala
let nGradiente=0;
function linhaTempo(pontos,rotulo,{barras,nomes,sinal}={}){
  const W=350,H=200,e=46,d=14,a=24,b=36,ts=pontos.map(p=>Date.parse(p.d)),vs=pontos.map(p=>p.v),todos=nomes?[...vs,...pontos.map(p=>p.w)]:vs;
  let lo=Math.min(...todos,...barras?[0]:[]),hi=Math.max(...todos,...barras?[0]:[]);if(lo===hi){lo-=Math.abs(lo)*.1||1;hi+=Math.abs(hi)*.1||1}
  if(lo>0&&lo<(hi-lo)*.6)lo=0;if(hi<0&&-hi<(hi-lo)*.6)hi=0;
  const m=(hi-lo)*.14;if(lo!==0)lo-=m;if(hi!==0)hi+=m;
  // as barras precisam de meia largura de cada lado
  const n=pontos.length,fim=n-1,larg=barras?Math.min(26,(W-e-d)/n*.72):0,x0=e+larg/2,x1=W-d-larg/2;
  const naData=t=>x0+(t-ts[0])/(ts[fim]-ts[0])*(x1-x0),X=i=>naData(ts[i]),Y=v=>a+(hi-v)/(hi-lo)*(H-a-b);
  const p10=10**Math.floor(Math.log10((hi-lo)/3)),passo=[1,2,5,10].map(k=>k*p10).find(k=>(hi-lo)/k<=4.500),marcas=[],muitos=fim>24,desce=vs[fim]<vs[fim-1];
  for(let v=Math.ceil(lo/passo)*passo;v<=hi;v+=passo)marcas.push(Math.round(v/passo)*passo);
  const eixo=v=>!v?'0':(Math.abs(v)>=1e6||passo>=1e6?(v/1e6).toLocaleString('pt-PT',{maximumFractionDigits:2})+' M':Math.abs(v)>=1e3?(v/1e3).toLocaleString('pt-PT',{maximumFractionDigits:1})+' mil':String(+v.toFixed(2))).replace('-','−');
  // nas contas a cor diz o sinal (verde acima de zero, vermelho abaixo) e não muda com as cores do clube
  const cor=v=>v<0?' mau':' ok',zero=Math.min(H,Math.max(0,Y(0))),grad='sinal'+(++nGradiente);
  const degrade=()=>svg('linearGradient',{id:grad,gradientUnits:'userSpaceOnUse',x1:0,y1:0,x2:0,y2:H},...[[0,'positivo'],[zero/H,'positivo'],[zero/H,'negativo'],[1,'negativo']].map(([o,c])=>svg('stop',{offset:o,style:`stop-color:var(--${c})`})));
  const caminho=k=>pontos.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p[k]).toFixed(1)).join('');
  // mais de um ano: a época por baixo, ao meio, e uma linha em cada viragem. Senão, a primeira e a última data
  const porEpoca=ts[fim]-ts[0]>400*864e5,epocas=porEpoca?[...new Set(pontos.map(p=>epocaDe(p.d)))].map(x=>{const de=Math.max(e,naData(Date.UTC(+x.slice(0,4),6,1))),ate=Math.min(W-d,naData(Date.UTC(+x.slice(0,4)+1,6,1)));return{x,de,meio:(de+ate)/2,cabe:ate-de>=32}}):[];
  const larguraEpoca=porEpoca?naData(ts[0]+365*864e5)-x0:0,saltar=Math.max(1,Math.ceil(34/larguraEpoca));
  const datas=porEpoca?epocas.slice().reverse().filter((x,i)=>i%saltar===0&&(x.cabe||saltar>1)).map(x=>svg('text',{x:Math.min(x.meio,W-d-14),y:H-6,'text-anchor':'middle'},x.x.slice(2))):
    [svg('text',{x:e,y:H-6},diaCurto(pontos[0].d)),svg('text',{x:W-d,y:H-6,'text-anchor':'end'},diaCurto(pontos[fim].d))];
  const barra=(p,i)=>{const y=Y(Math.max(p.v,0)),h=Math.max(1,Math.abs(Y(p.v)-Y(0)));return svg('rect',{class:'no '+(typeof barras==='string'?barras:p.v<0?'mau':'ok'),x:X(i)-larg/2,y:p.v<0?Y(0):y,width:larg,height:h,rx:Math.min(2,larg/3)})};
  return svg('svg',{class:'disp tempo',viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':rotulo+' por data'},
    ...epocas.slice(1).map(x=>svg('line',{x1:x.de,x2:x.de,y1:a,y2:H-b})),
    ...marcas.map(v=>svg('line',{class:v?'':'eixo',x1:e,x2:W-d,y1:Y(v),y2:Y(v)})),...marcas.map(v=>svg('text',{x:e-6,y:Y(v)+4,'text-anchor':'end'},eixo(v))),...datas,
    ...barras?pontos.map(barra):[nomes&&svg('path',{class:'traco limite',d:caminho('w')}),sinal&&degrade(),svg('path',{class:'traco',d:caminho('v'),...sinal&&{style:`stroke:url(#${grad})`}}),...pontos.map((p,i)=>svg('circle',{class:'no'+(sinal?cor(p.v):''),cx:X(i),cy:Y(p.v),r:i===fim?5:muitos?0:4}))],
    !barras&&!nomes&&svg('text',{class:'ultimo',x:W-d,y:Y(vs[fim])+(desce?18:-11),'text-anchor':'end'},milhoes(vs[fim])),
    // toca-se em qualquer altura do gráfico: cada data apanha até meio caminho das vizinhas
    ...pontos.map((p,i)=>{const t=diaCurto(p.d)+': '+(nomes?`${nomes[0]} ${inteiro(p.v)}\n${nomes[1]} ${inteiro(p.w)}`:inteiro(p.v)),de=i?(X(i-1)+X(i))/2:e-6,ate=i<fim?(X(i)+X(i+1))/2:W;
      const g=svg('g',{class:'alvo',tabindex:0,role:'button','aria-label':t},svg('rect',{x:de,y:a-8,width:ate-de,height:H-a-b+16}),svg('line',{x1:X(i),x2:X(i),y1:a-8,y2:H-b+8}),!barras&&svg('circle',{cx:X(i),cy:Y(p.v),r:4.5}));g.dataset.dica=t;return g}));
}

// Uma conta por mês: num mês a decorrer com vários registos, vale o último
const mesAMes=k=>[...new Map(contas.filter(x=>x[k]!=null).map(x=>[x.data.slice(0,7),x])).values()];
// Resultado de cada época, da mais recente para a mais antiga. O jogo só diz o desta e o da anterior, e fecha as contas
// a meio de Junho: nas outras soma-se de Junho a Maio, que é o mais perto que os meses inteiros deixam, e marca-se "cerca"
function resultadoPorEpoca(){
  const m=new Map(),somas=new Map(),anterior=ep=>epocaDoAno(+ep.slice(0,4)-1);
  // em Junho não se sabe se o jogo já mudou de época
  for(const x of contas)if(x.data.slice(5,7)!=='06'){
    const ep=epocaDe(x.data);
    if(x.lucroUltima!=null)m.set(anterior(ep),{lucro:x.lucroUltima});
    if(x.lucroEpoca!=null)m.set(ep,{lucro:x.lucroEpoca,ate:x.data});
  }
  // o acumulado de uma época que já acabou não é o resultado dela
  const agora=contas.length&&epocaDe(contas.at(-1).data);
  for(const[ep,x]of m)if(x.ate&&ep!==agora)m.delete(ep);
  for(const x of mesAMes('lucroMes')){const a=+x.data.slice(0,4)-(+x.data.slice(5,7)<6?1:0);somas.set(a,[...somas.get(a)||[],x.lucroMes])}
  for(const[a,l]of somas){const ep=epocaDoAno(a);if(l.length===12&&!m.has(ep))m.set(ep,{lucro:l.reduce((s,v)=>s+v,0),cerca:true})}
  return[...m].map(([ep,x])=>({ep,...x})).sort((a,b)=>b.ep.localeCompare(a.ep));
}

// Salários por semana no fim de cada época: o último registo de cada jogador nos 31 dias até à última exportação dessa época
function massaSalarial(){
  const ultimas=new Map(),todos=[...historias.values()].flat();
  for(const x of todos){const ep=epocaDe(x.data);if(!(ultimas.get(ep)>x.data))ultimas.set(ep,x.data)}
  return[...ultimas].sort((a,b)=>b[0].localeCompare(a[0])).map(([ep,data])=>{
    const s=[...historias.values()].map(h=>h.filter(x=>x.data<=data&&(Date.parse(data)-Date.parse(x.data))/864e5<=31).at(-1)).filter(Boolean).map(x=>valorNum(x.campos['Salário'])).filter(v=>v!==null);
    return{ep,data,n:s.length,v:s.reduce((a,b)=>a+b,0)};
  }).filter(x=>x.n);
}


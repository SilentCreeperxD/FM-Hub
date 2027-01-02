/* ---------- Estatísticas ---------- */
const nEst=v=>{ // "1.954", "0,66", "91%", "6.99", "-"
  if(!v||v==='-')return null;
  const t=v.replace('%','').trim();
  const n=parseFloat(/^\d{1,3}(\.\d{3})+$/.test(t)?t.replace(/\./g,''):t.replace(',','.'));
  return Number.isFinite(n)?n:null;
};
const jogosDe=c=>{const m=(c.Jogos||'').match(/^(\d+)(?:\s*\((\d+)\))?/);return m?+m[1]+ +(m[2]||0):null};
const minimoMin=270; // minutos para entrar nos rankings de nota, percentagens e por 90
const golosAss=c=>{const g=nEst(c.Gls),a=nEst(c.Ast);return g===null&&a===null?null:(g||0)+(a||0)};
const por90=(n,c)=>{const m=nEst(c.Mins);return n===null||!m?null:n/m*90};
// [chave, sigla, explicação, ícone, valor, tipo] — tipo: 'taxa' exige minutos; 'neutro' não tem "melhor"
const metricas=[
  ['jogos',emIngles('J','Apps'),'Jogos (entre parênteses, como suplente)','camisola',jogosDe],
  ['min','Min','Minutos jogados','relogio',c=>nEst(c.Mins)],
  ['golos',emIngles('G','Gls'),'Golos no clube','bola',c=>nEst(c.Gls)],
  ['assist',emIngles('A','Ast'),'Assistências','passe',c=>nEst(c.Ast)],
  ['ga','G+A','Golos e assistências somados','epoca',golosAss],
  ['nota','Nota','Nota média','estrela',c=>nEst(c['Cl Med']),'taxa'],
  ['ga90','GA/90','Golos e assistências por 90 minutos','epoca',c=>por90(golosAss(c),c),'taxa'],
  ['mec',emIngles('MJ','PoM'),'Vezes homem do jogo','taca',c=>nEst(c.HdJ)],
  ['remates','%Rem','Percentagem de remates (coluna "% Remates")','alvo',c=>nEst(c['% Remates']),'taxa'],
  ['passe','%Pas','Percentagem de passe (coluna "% Passe")','passe',c=>nEst(c['% Passe']),'taxa'],
  ['fnt','Fnt','Fintas por 90 minutos','transf',c=>nEst(c['Fnt/90']),'taxa'],
  ['des','Des','Desarmes ganhos','camisola',c=>nEst(c['Des G'])],
  ['pens','Pen','Penáltis (coluna "Pens")','alvo',c=>nEst(c.Pens),'neutro'],
  ['am','Am','Cartões amarelos','amarelo',c=>nEst(c.Amr),'neutro'],
  ['verm',emIngles('V','Red'),'Cartões vermelhos','amarelo',c=>nEst(c.Vermelhos),'neutro']
].map(([k,t,n,i,f,tipo])=>({k,t,n,i,f,taxa:tipo==='taxa',neutro:tipo==='neutro'}));
const metrica=Object.fromEntries(metricas.map(m=>[m.k,m]));
const mostrarMetrica=(m,c)=>{
  const v=m.f(c);
  if(v===null)return '-';
  return m.k==='jogos'?c.Jogos:m.k==='nota'||m.k==='fnt'||m.k==='ga90'?dec(v):m.k==='remates'||m.k==='passe'?v+'%':v.toLocaleString('pt-PT',{useGrouping:'always'});
};
// valor que conta para rankings: null se tiver poucos minutos
const valorRank=(m,c)=>m.taxa&&(nEst(c.Mins)||0)<minimoMin?null:m.f(c);

// Números de cada época: a última importação com estatísticas dentro dela
// O resto (posição, clube, idade…) é o que se sabia nessa data; se não se sabia, o primeiro registo seguinte da mesma época.
function linhasEpoca(epoca){
  const l=[];
  for(const[id,h]of historias){
    const r=h.filter(x=>epocaDe(x.data)===epoca&&x.campos.Jogos!==undefined).at(-1);
    if(!r)continue;
    const campos={};
    for(const x of h.filter(x=>x.data>r.data&&epocaDe(x.data)===epoca).reverse())Object.assign(campos,x.campos);
    for(const x of h.filter(x=>x.data<r.data))Object.assign(campos,x.campos);
    l.push({id,data:r.data,campos:{...semEstat(campos),...r.campos}});
  }
  return l;
}
const epocasComDados=()=>[...new Set([...historias.values()].flat().filter(r=>r.campos.Jogos!==undefined).map(r=>epocaDe(r.data)))].sort().reverse();

// Lugar do jogador dentro da sua equipa: [lugar, quantos]
function lugar(j,lista,valor){
  const v=valor(j.campos),g=equipaDe(j).g;
  if(v===null||Number.isNaN(v))return null;
  const outros=lista.filter(x=>equipaDe(x).g===g).map(x=>valor(x.campos)).filter(x=>x!==null&&!Number.isNaN(x));
  return outros.length>1?[1+outros.filter(x=>x>v).length,outros.length]:null;
}
// Lugar só para os três primeiros: número a dourado, prateado ou bronze
const selo=(l,equipa)=>{
  if(!l||l[0]>3)return null;
  const s=el('span',{className:'selo m'+l[0],textContent:l[0]+'.º',role:'img',ariaLabel:`${l[0]}.º em ${equipa}`});
  s.dataset.dica=`${l[0]}.º em ${l[1]} (${equipa})`;return s;
};

function estatisticasPerfil(j){
  const ep=epocasComDados()[0];if(!ep)return null;
  const todas=linhasEpoca(ep),eu=todas.find(x=>x.id===j.id);
  if(!eu)return null;
  const g=equipaDe(eu).g,gr=areaDe(eu)==='GR'; // num guarda-redes, zero golos não é notícia
  if(jogosDe(eu.campos)===null)return el('section',{},el('h2',{textContent:'Estatísticas '+ep}),vazio('Sem jogos oficiais registados na exportação.'));
  const c=eu.campos,jg=jogosDe(c),sup=+((c.Jogos||'').match(/\((\d+)\)/)?.[1]||0),min=nEst(c.Mins),gls=nEst(c.Gls)||0,ga=golosAss(c)||0;
  const nomesCurtos={jogos:'Jogos',min:'Minutos',golos:'Golos',assist:'Assistências',ga:'Golos + assist.',nota:'Nota média',ga90:'G+A por 90',mec:'Homem do jogo',remates:'% Remates',passe:'% Passe',fnt:'Fintas por 90',des:'Desarmes ganhos',pens:'Pens',am:'Amarelos',verm:'Vermelhos'};
  const bloco=m=>{
    const v=m.f(c),l=m.neutro||!(v>0)?null:lugar(eu,todas,x=>valorRank(m,x));
    return el('div',{},pintaNota(el('b',{textContent:mostrarMetrica(m,c)}),m.k==='nota'?v:null),el('small',{textContent:nomesCurtos[m.k]}),selo(l,g));
  };
  const contas_=[['Titular',`${jg-sup} de ${jg} jogos`],['Minutos por jogo',min&&jg?Math.round(min/jg):''],
    ['Um golo a cada',gls&&min?Math.round(min/gls)+' minutos':''],['Um golo ou assistência a cada',ga&&min?Math.round(min/ga)+' minutos':'']].filter(x=>x[1]);
  return el('section',{},el('h2',{textContent:'Estatísticas '+ep}),
    el('div',{className:'blocos'},...metricas.filter(m=>m.f(c)!==null&&!(gr&&['golos','assist','ga','ga90','fnt','remates'].includes(m.k)&&!m.f(c))).map(bloco)),
    el('ul',{className:'ficha'},...contas_.map(x=>linha(...x))),
    vazio(`Até ${dataPt(eu.data)}, no ${c.Clube||'clube'}. A cores, o lugar dos três primeiros em ${g} (nota, percentagens e valores por 90 só a partir de ${minimoMin} minutos).`));
}

// Tudo o que a exportação diz do jogador, por temas
function fichaJogador(j,pr,eq,escolhaEq){
  const c=j.campos,d=pr?.dados||{},v=k=>c[k]&&c[k]!=='-'?c[k]:'';
  const pais=k=>k&&(paises[k]?.[0]||k);
  const falta=faltaContrato(j),nasc=v('Data Nasc.').split(' ')[0]||d.Nascimento;
  const sal=salarioDe(j),porEquipa=plantelAtual().filter(x=>equipaDe(x).g===eq.g&&salarioDe(x)!==null);
  const caps=nEst(c['Internacionalizações']),golosSel=nEst(c.Golos)||0,papeis=[...new Set([v('Melhor Papel'),v('Melhor Papel#2')])].filter(Boolean);
  const usados=[...noCabecalho,'Pé preferido','Personalidade','Relação com a imprensa'],[peE,peD]=textosPes(j);
  const temas=[
    ['Futebol',[['Melhor posição',melhorPos(j)&&chaves[melhorPos(j)]?.[0]],['Posições mais indicadas',v('Melhor Pos')],
      ['Melhor papel',papeis.join(' ou ')],['Papel na tática',v('Posição/Papel/Tarefa')],['Posição escolhida',v('Posição Escolhida')],['Pé preferido',v('Pé Preferido')||d['Pé preferido']],['Pé esquerdo',peE],['Pé direito',peD],
      ['Capacidade',v('Capacidade')],['Potencial',v('Potencial')],['Desempenho',v('Desempenho')]]],
    ['Pessoa',[['Nacionalidade',pais(codigoPais(j))||d.Nacionalidade],['Nascimento',dataCurta(nasc)],['Altura',v('Altura')||d.Altura],['Peso',v('Peso')||d.Peso],['Personalidade',v('Personalidade')||d.Personalidade],['Relação com a imprensa',v('Relação com Imprensa')||d['Relação com a imprensa']],
      ['Descrição da imprensa',v('Descrição da Imprensa')||d['Descrição da imprensa']],['País de nascimento',pais(v('PdN'))],['Satisfação',v('Satisfação Global')]]],
    ['Clube e contrato',[['Clube atual',v('Clube')],['Divisão',v('Divisão')],['Joga em',pais(v('Baseado Em'))],['Situação',eq.g==='Loans'?'Emprestado':''],
      ['Valor estimado',comUnidade(v('Valor Estimado'))],['Salário',sal?euros(sal)+' por semana':comUnidade(v('Salário')||d['Salário'])],['Início do contrato',pr?.contrato&&dataPt(pr.contrato.inicio)],['Fim do contrato',dataCurta(expiraDe(j))],['Falta para acabar',falta],['Salário por ano',sal?euros(sal*52):''],
      ['Lugar nos salários de '+nomeGrupo(eq.g),sal?`${1+porEquipa.filter(x=>salarioDe(x)>sal).length}.º de ${porEquipa.length}`:'']]],
    ['Seleção',[['Seleção A',selecao(c['Internacionalizações'],c.Golos)||d['Selecção']],['Seleção jovem',selecao(c['Presenças For'],c['Gol For'])||d['Selecção sub-21']],['Escalão atual',v('Equipa')==='A'?'Seleção A':v('Equipa').replace('S-','Sub-')],['Golos por jogo na A',caps&&golosSel?dec(golosSel/caps):'']]],
    ['Prémios do contrato',pr?.contrato?.premios||[]],['Cláusulas do contrato',pr?.contrato?.clausulas||[]],
    ['Outros dados do perfil',Object.entries(d).filter(([k])=>!usados.includes(k))]
  ].map(([t,l])=>[t,l.filter(x=>x[1])]).filter(x=>x[1].length);
  const ficha=l=>el('ul',{className:'ficha'},...l.map(x=>Object.assign(linha(...x),{className:String(x[1]).length>24?'larga':''})));
  const q=datasDe(j),quando=x=>x&&dataPt(x);
  const origem=[['Exportação mais recente',dataPt(j.ultima)],['Atributos',q.atributos.length>1?dataPt(q.atributos[0])+' a '+dataPt(q.atributos.at(-1)):quando(q.atributos[0])],['Estatísticas',quando(q.estatisticas)],
    ['Valor estimado',quando(q.valor)],['Salário',quando(q.salario)],['Contrato',quando(q.contrato)],['Prémios e cláusulas',quando(pr?.contrato?.data)],['Capacidade e potencial (perfil)',quando(q.estrelas)],['Visto pela primeira vez',dataPt(historias.get(j.id)[0].data)],['Perfil mais recente',pr?.data&&dataPt(pr.data)],['ID',j.id],
    ['Equipa',nomeGrupo(eq.g)+(eq.fixo?', pelo clube':eq.manual?', escolhida por ti':eq.save?', lida do save':', automática')]].filter(x=>x[1]);
  return[...temas.map(([t,l])=>el('section',{},el('h2',{textContent:t}),ficha(l))),
    el('section',{},el('details',{className:'origem-dados',open:!!eq.duvida},el('summary',{},el('h2',{textContent:'Dados e origem'})),ficha(origem),
      !eq.fixo&&el('label',{},eq.duvida?el('span',{className:'duvida',textContent:'Equipa (por confirmar)'}):'Equipa',escolhaEq)))];
}

const est={epoca:'',equipas:['Equipa A'],setor:'',juntar:false,ordem:['golos',true]};
const botoes=(itens,actual,aoEscolher,rotulo)=>el('div',{className:'filtros',role:'group',ariaLabel:rotulo},...itens.map(([v,t])=>{
  const b=el('button',{type:'button',textContent:t,ariaPressed:String(v===actual)});
  if(areas.includes(v))b.dataset.area=areas.indexOf(v);
  b.onclick=()=>aoEscolher(v);return b;
}));
// Caixinha: o que quase não se muda fica num botão, e a escolha abre por baixo. fica: continua aberta depois de um toque
let caixaAberta='';
function caixinha(chave,rotulo,fica,...dentro){
  const folha=el('div',{className:'cx-folha',hidden:caixaAberta!==chave},...dentro),
    b=el('button',{type:'button',className:'cx-botao',textContent:rotulo,ariaExpanded:String(caixaAberta===chave)});
  b.dataset.cx=chave;
  b.onclick=()=>{const abre=folha.hidden;fecharCaixas();if(abre){caixaAberta=chave;folha.hidden=false;b.ariaExpanded='true'}};
  // antes de o botão de dentro repintar o ecrã, decide-se se a caixa volta aberta
  folha.addEventListener('click',e=>{if(!fica&&e.target.closest('button'))caixaAberta=''},true);
  return el('div',{className:'cx'},b,folha);
}
// a da pesquisa por nome só tem a lupa
function caixaDoNome(procura){
  const c=caixinha('nome','',true,procura),b=c.firstChild;b.ariaLabel='Procurar por nome';
  b.append(svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},svg('path',{d:'M10.5 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20 20'})));return c;
}
function fecharCaixas(){caixaAberta='';for(const f of document.querySelectorAll('.cx-folha'))f.hidden=true;for(const b of document.querySelectorAll('.cx-botao'))b.ariaExpanded='false'}
document.addEventListener('pointerdown',e=>{if(caixaAberta&&!e.target.closest('.cx'))fecharCaixas()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&caixaAberta)fecharCaixas()});
const siglas={GR:'GR',Defesas:'DEF',Médios:'MED',Avançados:'ATQ'};
const media90=(l,m)=>{ // média pesada pelos minutos
  let s=0,p=0;for(const x of l){const v=m.f(x.campos),t=nEst(x.campos.Mins);if(v!==null&&t){s+=v*t;p+=t}}
  return p?s/p:null;
};
const soma=(l,m)=>l.reduce((a,x)=>a+(m.f(x.campos)||0),0);
const cabMetrica=m=>{const h=el('th',{textContent:m.t,title:m.n});h.dataset.nome=m.n;return h};

let vistaEst='Individuais';
function paginaEstatisticas(){
  const v=$('vEstatisticas'),eps=epocasComDados();
  if(!eps.length)return v.replaceChildren(el('section',{},el('h2',{textContent:'Estatísticas'}),
    vazio('Ainda não há estatísticas. Importa uma exportação do FM com as colunas Jogos, Mins, Gls, Ast e Cl Med, em Dados.')));
  if(!eps.includes(est.epoca))est.epoca=eps[0];
  const vistas={Individuais:'ind','Posições':'pos',Equipa:'eq','Análise':'an'};
  const pintar=(nome,painel)=>{
    const vista=vistas[nome],muda=k=>x=>{est[k]=x;pintar(nome,painel)};
    const rolagens=[...painel.querySelectorAll('.fila')].map(x=>x.scrollLeft);
    const sel=el('select',{ariaLabel:'Época'},...eps.map(e=>new Option(e,e,e===est.epoca,e===est.epoca)));
    sel.onchange=()=>muda('epoca')(sel.value);
    const todas=linhasEpoca(est.epoca),ate=todas.map(x=>x.data).sort().at(-1);
    const fim=ate>=est.epoca.slice(0,4)*1+1+'-05-15';
    const daEquipa=todas.filter(x=>naEquipa(est.equipas,x));
    const l=daEquipa.filter(x=>!est.setor||vista!=='ind'||areaDe(x)===est.setor);
    const conta=g=>todas.filter(x=>!g||equipaDe(x).g===g).length;
    const juntar=el('input',{type:'checkbox',checked:est.juntar});
    juntar.onchange=()=>muda('juntar')(juntar.checked);
    const equipasF=Object.assign(escolheEquipas(est.equipas,conta,muda('equipas')),{className:'filtros'});
    const procura=el('input',{type:'search',value:est.nome||'',placeholder:'Pesquisar por nome',ariaLabel:'Pesquisar no ranking',oninput:e=>{est.nome=e.target.value;filtrarRanking(painel)}});
    const nomeEq=!est.equipas.length?'Todas':est.equipas.length>1?est.equipas.length+' equipas':nomeGrupo(est.equipas[0]);
    const topo=el('div',{className:'filtros-est linha-cx'},sel,
      caixinha('equipa',nomeEq,true,equipasF,vista==='ind'&&est.equipas.length!==1&&el('label',{className:'visto'},juntar,'Juntar as equipas num só ranking'),el('small',{textContent:'Dados até '+diaCurto(ate)})),
      vista==='ind'&&caixinha('posicao',est.setor?siglas[est.setor]:'Posição',false,chipsArea(est.setor,muda('setor'),'Posição')),
      vista==='ind'&&caixaDoNome(procura));
    const f=vista==='an'?vistaAnalise(l):vista==='eq'?vistaEquipa(l):vista==='pos'?vistaPosicoes(l):vistaIndividual(l);
    painel.replaceChildren(topo,...[f].flat().filter(Boolean));
    const lid=painel.querySelector('.lideres')?.closest('section');if(lid)painel.append(lid);
    filtrarRanking(painel);
    painel.querySelectorAll('.fila').forEach((x,i)=>{x.scrollLeft=rolagens[i]||0});
  };
  const escolha=el('div',{className:'tipo-est seg'}),painel=el('div'),abrir=nome=>{vistaEst=nome;escolha.replaceChildren(botoes(Object.keys(vistas).map(n=>[n,n]),nome,abrir,'Tipo de estatísticas'));painel.replaceChildren();pintar(nome,painel)};
  abrir(vistaEst);v.replaceChildren(escolha,painel);
}

// Esconde do ranking quem não tem o nome escrito; a posição no ranking mantém-se
function filtrarRanking(painel){
  const q=simples(est.nome||'');
  for(const th of painel.querySelectorAll('.stats th[scope=row]'))th.parentElement.hidden=!simples(th.dataset.v||'').includes(q);
}
// Os primeiros da época no filtro escolhido
function lideres(l){
  const m=['golos','assist','nota','mec'].map(k=>metrica[k]).map(m=>{
    const v=x=>valorRank(m,x.campos)||0,x=l.filter(x=>v(x)>0).sort((a,b)=>v(b)-v(a)||nomeDe(a).localeCompare(nomeDe(b),'pt'))[0];
    if(!x)return null;
    const j=jogadores.get(x.id);
    return el('a',{className:'mini',href:'#j/'+encodeURIComponent(j.id)},retrato(j,fotos.get(j.id)),el('span',{},el('small',{textContent:m.n}),el('strong',{textContent:curtoNome(j)})),pintaNota(el('b',{textContent:mostrarMetrica(m,x.campos)}),m.k==='nota'?m.f(x.campos):null));
  }).filter(Boolean);
  return m.length>0&&el('section',{},el('h2',{textContent:'Líderes'}),el('div',{className:'mini-lista lideres'},...m));
}
function vistaIndividual(l){
  if(!l.length)return el('section',{},vazio('Sem jogadores neste filtro. Escolhe outra equipa ou posição.'));
  const explica=el('small',{role:'status'});
  const porBloco=est.equipas.length!==1&&!est.juntar;
  const blocos=porBloco?equipas.map(g=>[g,l.filter(x=>equipaDe(x).g===g)]).filter(b=>b[1].length):[['',l]];
  // verde: o melhor da própria equipa, mesmo com filtro de posição
  const todas=linhasEpoca(est.epoca),maximos={};
  for(const g of equipas)maximos[g]=Object.fromEntries(metricas.map(m=>[m.k,m.neutro?0:Math.max(0,...todas.filter(x=>equipaDe(x).g===g).map(x=>valorRank(m,x.campos)||0))]));
  const cab=el('tr',{},Object.assign(el('th',{textContent:'#'})),el('th',{textContent:'Jogador'}),...metricas.map(cabMetrica));
  cab.cells[0].dataset.semOrdem=1;
  const t=tabela('stats grande-tab',cab,...blocos.map(([g,js])=>[
    ...g?[fixa(el('tr',{},el('th',{colSpan:metricas.length+2},el('span',{textContent:nomeGrupo(g)}))),'topo')]:[],
    ...js.map(x=>{
      const j=jogadores.get(x.id),eq=equipaDe(x).g,nome=el('th',{scope:'row'},ligacao(j),
        el('small',{textContent:[siglas[areaDe(x)],eq==='Loans'&&x.campos.Clube,est.juntar&&est.equipas.length!==1&&eq].filter(Boolean).join(' · ')}));
      nome.dataset.v=nomeDe(j);
      return el('tr',{},(()=>{const p=el('td',{className:'pos'});p.dataset.medalha=1;return p})(),nome,...metricas.map(m=>{
        const r=valorRank(m,x.campos),bruto=m.f(x.campos);
        return pintaNota(cel(mostrarMetrica(m,x.campos),r,r>0&&r===maximos[eq][m.k]?'verde':r===null&&bruto!==null?'fraco':''),m.k==='nota'?r:null);
      }));
    })]));
  const diz=k=>explica.textContent='Ordenado por: '+(k==='nome'?'nome':metrica[k].n);
  const i0=est.ordem[0]==='nome'?1:metricas.findIndex(m=>m.k===est.ordem[0])+2;
  ordenavel(t,{ini:[i0,est.ordem[1]],aoMudar:(i,d)=>{est.ordem=[i===1?'nome':metricas[i-2].k,d];diz(est.ordem[0])}});
  diz(est.ordem[0]);
  return[lideres(l),el('section',{className:'ranking'},explica,acertarLinhas(el('div',{className:'rolar alta'},t)),
    vazio(`Toca num cabeçalho para ordenar. Verde: o melhor da sua equipa. A cinzento: menos de ${minimoMin} minutos, fora do ranking.`))];
}

const agregadas=[['jogos',soma],['min',soma],['golos',soma],['assist',soma],['ga',soma],['nota',media90],['passe',media90],['mec',soma],['des',soma],['am',soma],['verm',soma]];
const textoAgregado=(k,v)=>v===null?'-':k==='nota'?dec(v):k==='passe'?virgula(v)+'%':v.toLocaleString('pt-PT',{useGrouping:'always'});
function vistaPosicoes(l){
  const jogou=l.filter(x=>nEst(x.campos.Mins));
  const linhas=areas.map(a=>[a,jogou.filter(x=>areaDe(x)===a)]).filter(x=>x[1].length);
  if(!linhas.length)return el('section',{},vazio('Ninguém com minutos neste filtro.'));
  const valores=linhas.map(([,g])=>agregadas.map(([k,f])=>f(g,metrica[k])));
  const t=ordenavel(tabela('stats grande-tab',el('tr',{},el('th',{textContent:'Posição'}),Object.assign(el('th',{textContent:'N.º',title:'Jogadores com minutos'})),...agregadas.map(([k])=>cabMetrica(metrica[k]))),
    linhas.map(([a,g],i)=>{const h=el('th',{scope:'row',textContent:siglas[a]});h.dataset.v=siglas[a];return el('tr',{},h,cel(g.length,g.length),...agregadas.map(([k],n)=>{
      const v=valores[i][n];return pintaNota(cel(textoAgregado(k,v),v,!metrica[k].neutro&&v>0&&v===Math.max(...valores.map(x=>x[n]??0))?'verde':''),k==='nota'?v:null)}))})));
  const lideres=linhas.map(([a,g])=>{
    const r=[['golos',1],['assist',1],['nota',1]].map(([k])=>[k,g.filter(x=>valorRank(metrica[k],x.campos)>0).sort((x,y)=>valorRank(metrica[k],y.campos)-valorRank(metrica[k],x.campos))[0]]).filter(x=>x[1]);
    return r.length&&el('section',{},el('h2',{textContent:'Melhores: '+siglas[a]}),el('ul',{className:'mov'},...r.map(([k,x])=>lider(metrica[k],x))));
  });
  return[el('section',{},el('h2',{textContent:'Por grupo de posições'}),el('div',{className:'rolar'},t),
    vazio('Nota e percentagem de passe são médias pesadas pelos minutos. Verde: o grupo com o valor mais alto.')),...lideres];
}
const lider=(m,x)=>{const j=jogadores.get(x.id);
  return el('li',{},retrato(j,fotos.get(j.id)),el('span',{className:'quem'},ligacao(j),el('small',{textContent:m.n})),pintaNota(el('b',{className:'verde',textContent:mostrarMetrica(m,x.campos)}),m.k==='nota'?m.f(x.campos):null))};
function vistaEquipa(l){
  const jogou=l.filter(x=>nEst(x.campos.Mins));
  if(!jogou.length)return el('section',{},vazio('Ninguém com minutos neste filtro.'));
  const caixa=(t,v,nota)=>el('div',{},pintaNota(el('b',{textContent:v}),nota),el('small',{textContent:t}));
  const nums=el('div',{className:'blocos'},caixa('Jogadores',jogou.length),
    ...agregadas.filter(([k])=>!['jogos','min'].includes(k)).map(([k,f])=>caixa({golos:'Golos',assist:'Assistências',ga:'Golos + assist.',nota:'Nota média',passe:'% Passe',mec:'Homem do jogo',des:'Desarmes ganhos',am:'Amarelos',verm:'Vermelhos'}[k],textoAgregado(k,f(jogou,metrica[k])))));
  const top=['golos','assist','ga','nota','mec','min','passe','des'].map(k=>metrica[k]).map(m=>{
    const x=jogou.filter(y=>valorRank(m,y.campos)>0).sort((a,b)=>valorRank(m,b.campos)-valorRank(m,a.campos)||nomeDe(a).localeCompare(nomeDe(b),'pt'))[0];
    return x&&lider(m,x)}).filter(Boolean);
  const reg=historia.filter(x=>x.epoca===est.epoca);
  return[el('section',{},el('h2',{painel:'Equipa',textContent:est.equipas.map(nomeGrupo).join(' + ')||'Todas as equipas'}),nums,vazio('Calculado a partir dos números dos jogadores. O FM não exporta aqui pontos nem classificação.')),
    el('section',{},el('h2',{textContent:'Os melhores'}),el('ul',{className:'mov'},...top)),
    el('section',{},el('h2',{textContent:'Resultados da época'}),reg.length?el('ul',{className:'mov'},...reg.map(x=>linhaRegisto(x))):vazio('Regista classificações e troféus no separador Clube para aparecerem aqui.'))];
}

/* ---------- Central de Dados: só contas sobre o que está guardado ---------- */
const jogosEvolucao=10; // jogos em cada época para comparar a nota
const faixasIdade=[['Até 21',0,21],['22 a 25',22,25],['26 a 29',26,29],['30 ou mais',30,99]];
const partesDe=(l,v)=>{const t=l.reduce((a,x)=>a+v(x),0);return x=>t?v(x)/t*100:0};
const pctInt=v=>Math.round(v)+'%';
const barraParte=(nome,nota,p)=>el('div',{},el('div',{className:'entre'},el('span',{textContent:nome}),el('small',{textContent:nota})),el('div',{className:'trilho',ariaHidden:'true'},el('div',{style:`--cor:var(--teal);width:${p}%`})));
// Uma linha por campeonato com tabela, do mais recente para o mais antigo
const campeonatos=()=>historia.filter(x=>x.tipo==='epoca'&&x.tabela?.jogos>0).sort((a,b)=>b.epoca.localeCompare(a.epoca)).map(x=>{
  const t=x.tabela;return{epoca:x.epoca,nome:x.nome,lugar:x.lugar,jogos:t.jogos,gm:t.gm/t.jogos,gs:t.gs/t.jogos,pts:t.pontos/t.jogos,vit:t.v/t.jogos*100}});
// Nota média pelo clube nesta época e na anterior, em jogos oficiais
function evolucaoNotas(l){
  const ano=anoDe(est.epoca);
  return l.map(x=>{const casa=conquistas(jogadores.get(x.id)).casa,de=a=>casa.find(y=>anoDe(y.ano)===a&&y.jogos>=jogosEvolucao&&y.nota>0),agora=de(ano),antes=de(ano-1);
    return agora&&antes&&{id:x.id,agora,antes,d:agora.nota-antes.nota}}).filter(Boolean).sort((a,b)=>b.d-a.d);
}
function vistaAnalise(l){
  const jogou=l.filter(x=>nEst(x.campos.Mins)>0),liga=campeonatos(),nome=est.equipas.map(nomeGrupo).join(' + ')||'Todas as equipas',seccoes=[],diz=[];
  const conclui=(frase,alvo)=>diz.push(el('li',{},el('button',{type:'button',className:'sec conclusao',textContent:frase,onclick:()=>seccoes.find(s=>s[0]===alvo)[1].scrollIntoView({block:'start'})})));
  const junta=(id,...x)=>seccoes.push([id,el('section',{},...x)]);
  const sinal=v=>(v>0?'mais ':'menos ')+dec(Math.abs(v));
  if(liga.length){
    const [a,b]=liga,mesma=b&&a.nome===b.nome,vs=(x,y)=>!mesma?'':Math.abs(x-y)<.005?`, igual a ${b.epoca}`:`, ${sinal(x-y)} do que em ${b.epoca}`;
    conclui(`Ataque em ${a.epoca}: ${dec(a.gm)} golos por jogo${vs(a.gm,b?.gm)}.`,'liga');
    conclui(`Defesa em ${a.epoca}: ${dec(a.gs)} golos sofridos por jogo${vs(a.gs,b?.gs)}.`,'liga');
    const mais={gm:Math.max(...liga.map(x=>x.gm)),gs:Math.min(...liga.map(x=>x.gs)),pts:Math.max(...liga.map(x=>x.pts)),vit:Math.max(...liga.map(x=>x.vit))},verde=(x,k)=>liga.length>1&&x[k]===mais[k]?'verde':'';
    const t=ordenavel(tabela('stats grande-tab',el('tr',{},...['Época','Lugar','Marcados','Sofridos','Pontos','Vitórias'].map(x=>el('th',{textContent:x}))),liga.map(x=>{
      const e=el('th',{scope:'row'},x.epoca,el('small',{textContent:x.nome}));e.dataset.v=x.epoca;
      return el('tr',{},e,cel(x.lugar+'.º',x.lugar),cel(dec(x.gm),x.gm,verde(x,'gm')),cel(dec(x.gs),x.gs,verde(x,'gs')),cel(dec(x.pts),x.pts,verde(x,'pts')),cel(pctInt(x.vit),x.vit,verde(x,'vit')))})),{ini:[0,true]});
    junta('liga',el('h2',{textContent:'Ataque e defesa no campeonato'}),el('div',{className:'rolar'},t),
      vazio('Golos e pontos por jogo, só do campeonato e só das épocas acabadas. Verde: a melhor época. Divisões diferentes não têm a mesma dificuldade.'));
  }
  const golos=x=>nEst(x.campos.Gls)||0,marcadores=jogou.filter(x=>golos(x)>0).sort((a,b)=>golos(b)-golos(a)),total=marcadores.reduce((a,x)=>a+golos(x),0);
  if(total){
    const p=partesDe(marcadores,golos),tres=marcadores.slice(0,3),peso=tres.reduce((a,x)=>a+p(x),0);
    const porArea=areas.map(a=>[a,marcadores.filter(x=>areaDe(x)===a).reduce((s,x)=>s+golos(x),0)]).filter(x=>x[1]);
    if(marcadores.length>3)conclui(`Os três melhores marcadores fizeram ${pctInt(peso)} dos ${total} golos.`,'golos');
    junta('golos',el('h2',{textContent:'De onde vêm os golos'}),el('small',{textContent:`${nome}, ${est.epoca}: ${total===1?'1 golo':total+' golos'} dos jogadores`}),
      el('div',{style:'margin:14px 0'},...porArea.map(([a,n])=>barraParte(a,`${n} · ${pctInt(n/total*100)}`,n/total*100))),
      el('ul',{className:'mov'},...marcadores.slice(0,5).map(x=>{const j=jogadores.get(x.id);return el('li',{},retrato(j,fotos.get(j.id)),el('span',{className:'quem'},ligacao(j),el('small',{textContent:pctInt(p(x))+' dos golos'})),el('b',{textContent:golos(x)}))})),
      vazio('Soma dos golos de cada jogador na época, ao serviço da equipa em que está. Os autogolos dos adversários não entram.'));
  }
  const comIdade=jogou.filter(x=>nEst(x.campos.Idade));
  if(comIdade.length){
    const min=x=>nEst(x.campos.Mins),t=comIdade.reduce((a,x)=>a+min(x),0),f=faixasIdade.map(([n,a,b])=>{const g=comIdade.filter(x=>nEst(x.campos.Idade)>=a&&nEst(x.campos.Idade)<=b);return[n,g.length,g.reduce((s,x)=>s+min(x),0)/t*100]}).filter(x=>x[1]);
    const media=comIdade.reduce((a,x)=>a+nEst(x.campos.Idade)*min(x),0)/t,novos=f.find(x=>x[0]===faixasIdade[0][0]);
    conclui(novos?`Os jogadores até 21 anos fizeram ${pctInt(novos[2])} dos minutos.`:'Nenhum jogador até 21 anos tem minutos.','idade');
    junta('idade',el('h2',{textContent:'Minutos por idade'}),el('small',{textContent:`${nome}, ${est.epoca}: idade média de quem joga, ${media.toFixed(1).replace('.',',')} anos`}),
      el('div',{style:'margin:14px 0'},...f.map(([n,q,p])=>barraParte(n+' anos',`${q===1?'1 jogador':q+' jogadores'} · ${pctInt(p)}`,p))),
      vazio('Percentagem dos minutos jogados. A idade média conta mais quem joga mais.'));
  }
  const ev=evolucaoNotas(jogou);
  if(ev.length){
    const linha=x=>{const j=jogadores.get(x.id);return el('li',{},retrato(j,fotos.get(j.id)),el('span',{className:'quem'},ligacao(j),el('small',{textContent:`${dec(x.antes.nota)} em ${x.antes.jogos} jogos, ${dec(x.agora.nota)} em ${x.agora.jogos}`})),el('b',{className:x.d>0?'verde':'mau',textContent:(x.d>0?'+':'−')+dec(Math.abs(x.d))}))};
    const mexe=ev.filter(x=>Math.abs(x.d)>=.05),sobe=mexe.filter(x=>x.d>0),desce=mexe.filter(x=>x.d<0).reverse(),anterior=ev[0].antes.ano;
    conclui(`Nota média: ${sobe.length} ${sobe.length===1?'subiu':'subiram'} e ${desce.length} ${desce.length===1?'desceu':'desceram'} em relação a ${anterior}.`,'evolucao');
    junta('evolucao',el('h2',{textContent:'Quem subiu e quem desceu'}),el('small',{textContent:`Nota média de ${anterior} para ${est.epoca}, pelo clube`}),
      ...[['A subir',sobe],['A descer',desce]].flatMap(([t,g])=>g.length?[el('h3',{textContent:t}),el('ul',{className:'mov'},...g.slice(0,5).map(linha))]:[]),
      !mexe.length&&vazio('Ninguém mudou 0,05 ou mais.'),
      vazio(`Jogos oficiais, com ${jogosEvolucao} ou mais em cada época. A nota depende também da posição e dos adversários: serve para olhar com atenção, não para decidir sozinha.`));
  }
  if(!seccoes.length)return el('section',{},vazio('Ainda não há dados para analisar com este filtro.'));
  return[el('section',{},el('h2',{textContent:'O que os números mostram'}),el('ul',{className:'conclusoes'},...diz),vazio('Toca numa frase para ver as contas. Só usa dados do teu clube: o save não dá aqui médias da liga.')),...seccoes.map(x=>x[1])];
}

// A caixa que rola acaba sempre no fim de uma linha: uma linha a meio parece um erro
function acertarLinhas(caixa){
  new ResizeObserver(()=>{
    caixa.style.maxHeight='';if(caixa.scrollHeight<=caixa.clientHeight+1)return;
    const limite=caixa.clientHeight,topo=caixa.getBoundingClientRect().top-caixa.scrollTop;
    const fim=[...caixa.querySelectorAll('tr')].map(l=>l.getBoundingClientRect().bottom-topo).filter(y=>y<=limite).sort((a,b)=>a-b).at(-1);
    if(fim)caixa.style.maxHeight=fim+caixa.offsetHeight-limite+'px';
  }).observe(caixa.firstElementChild);
  return caixa;
}

/* ---------- Plantel de agora, salários e contratos ---------- */
// guarda-se até os jogadores ou a data mudarem; cada um recebe uma lista sua, que pode ordenar à vontade
let plantelFeito={};
function plantelGuardado(){
  if(plantelFeito.de!==jogadores||plantelFeito.data!==ultimaData||plantelFeito.n!==jogadores.size)
    plantelFeito={de:jogadores,data:ultimaData,n:jogadores.size,l:[...jogadores.values()].filter(j=>(Date.parse(ultimaData)-Date.parse(j.ultima))/864e5<=31)};
  return plantelFeito.l;
}
const plantelAtual=()=>[...plantelGuardado()];
const salarioDe=j=>valorNum(j.campos['Salário']);
const expiraDe=j=>j.campos.Expira||prints.get(j.id)?.dados['Contrato até']||'';


/* ---------- Classificação: a liga de agora e onde o clube acabou antes ---------- */
// a tabela toda, com o clube assinalado. Só vem em importações do FM HUB Sync 0.22 ou mais recente
const tabelaDaLiga=l=>el('div',{className:'rolar'},tabela('stats grande-tab liga-tab',
  el('tr',{},...[['','Lugar'],['Equipa'],[emIngles('J','P'),emIngles('Jogos','Played')],[emIngles('V','W'),'Vitórias'],[emIngles('E','D'),'Empates'],[emIngles('D','L'),'Derrotas'],['Golos','Marcados e sofridos'],['Pts','Pontos']].map(([x,t])=>el('th',{textContent:x,title:t||x}))),
  l.map((x,i)=>{
    const tr=el('tr',{className:x.nossa?'nossa':''}),jogos=jogosDaEquipa(x.nome);
    // tocar numa equipa abre os jogos dela por baixo; fechar tira a linha
    const nome=jogos.length?el('button',{type:'button',className:'ver-equipa',textContent:x.nome,ariaExpanded:'false',onclick:()=>{
      const aberta=tr.nextElementSibling;
      if(aberta?.className==='jogos-equipa'){aberta.remove();nome.ariaExpanded='false';return}
      tr.after(el('tr',{className:'jogos-equipa'},el('td',{colSpan:8},...comMais(jogos,6,listaDosJogos))));nome.ariaExpanded='true';
    }}):x.nome;
    const url=x.nossa?fotos.get(idEmblema)?.dados:emblemaAdversario(x.nome),logo=url?el('img',{className:'emb-l',src:url,alt:''}):el('span',{className:'emb-l',ariaHidden:'true'});
    if(!url)logo.dataset.i=x.nome.trim().charAt(0);
    tr.append(el('td',{className:'pos',textContent:i+1}),el('th',{scope:'row'},el('span',{className:'equipa-c'},logo,nome)),...[x.jogos,x.v,x.e,x.d,x.gm+'-'+x.gs,x.pontos].map(v=>el('td',{textContent:v})));
    return tr;
  })));
let parteLiga='atual';
function paginaClassificacao(){
  const v=$('vClassificacao'),l=ligaAtual,t=l?.tabela,toda=l?.classificacao;
  const antes=historia.filter(x=>x.tipo==='epoca'&&x.lugar&&!x.apagado).sort((a,b)=>b.epoca.localeCompare(a.epoca)||a.nome.localeCompare(b.nome,'pt'));
  const agora=el('section',{className:'liga-agora'},t?el('div',{},
    el('p',{className:'resumo-liga'},...[[l.lugar+'.º',''],[t.pontos,' pts'],[t.jogos,' jogos'],[`${t.v}-${t.e}-${t.d}`,''],[`${t.gm}-${t.gs}`,'']].map(([n,r],i)=>el('span',{title:['Lugar','Pontos','Jogos','V-E-D','Golos'][i]},el('b',{textContent:n}),r))),
    toda?.length?el('div',{},tabelaDaLiga(toda)):vazio('A tabela com todas as equipas vem numa importação nova do FM HUB Sync.'),
    el('small',{textContent:[liga(l.nome),l.epoca,l.data&&'no dia '+diaCurto(l.data)].filter(Boolean).join(' · ')}),
    toda?.length&&calendarioAtual?.outros?.length&&el('small',{textContent:'Toca numa equipa para veres os jogos dela.'}))
    :vazio('Vem do FM HUB Sync, em Dados.'));
  const velhas=el('section',{},antes.length?el('ul',{className:'mov'},...ateN(antes.map(x=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:liga(x.nome)}),el('small',{textContent:[x.epoca,textoTabela(x.tabela)].filter(Boolean).join(' · ')})),el('b',{textContent:x.lugar+'.º'}))),8)):vazio('Ainda não há classificações.'));
  const mostrar_=()=>{agora.hidden=parteLiga!=='atual';velhas.hidden=!agora.hidden;
    escolha.replaceChildren(botoes([['atual','Liga atual'],['antes','Épocas anteriores']],parteLiga,x=>{parteLiga=x;mostrar_()},'Classificação'))};
  const escolha=el('div',{className:'seg'});mostrar_();v.replaceChildren(escolha,agora,velhas);
}

/* ---------- Calendário: os jogos da época, lidos do save ---------- */
let provaDoCalendario='';
// A pasta de um jogo: em casa à esquerda, fora à direita, com as cores do emblema do adversário
const nomesForma={v:'vitória',e:'empate',d:'derrota'},coresDeEmblema=new Map();
async function coresDaPasta(url){
  if(!coresDeEmblema.has(url))coresDeEmblema.set(url,pixeisDe(url).then(p=>{
    const cores=coresDosPixeis(p,96),viva=cores.filter(x=>x.c>=.05),um=viva[0]||cores[0];
    if(!um)return null;
    // a moldura e a data: a cor do emblema bem viva, e o texto que se lê em cima dela
    // o amarelo só é amarelo bem claro: mais escuro fica cor de azeitona
    const amarelo=x=>x.c>=.05&&x.h>=75&&x.h<=115,viver=x=>{return corDe(entre(x.l,amarelo(x)?.84:.6,amarelo(x)?.9:.78),x.c<.05?0:entre(x.c*1.25,.12,.2),x.h)},cor=um.c<.05?'#e9edf2':viver(um),outra=viva[1]?viver(viva[1]):cor;
    // o fundo leva a segunda cor, para dois clubes amarelos não saírem iguais. O branco e o amarelo, escurecidos, ficam sujos
    const dois=cores.find(x=>x!==um&&!amarelo(x)&&(x.c<.05?x.l<.35:Math.abs((x.h-um.h+540)%360-180)>40));
    const segunda=dois?dois.c<.05?'var(--preto-j,#000000)':corDe(entre(dois.l,.45,.6),entre(dois.c,.1,.19),dois.h):amarelo(um)||!viva.length?'var(--preto-j,#000000)':cor;
    // um clube sem cor (preto e branco) fica com o fundo preto, e não desbotado a cinzento
    return[cor,outra,contraste(cor,'#14161c')>contraste(cor,'#ffffff')?'#14161c':'#ffffff',viva.length?`color-mix(in srgb,${segunda} 46%,transparent)`:'var(--sem-cor-j,#0b0b0dd9)',viva.length?'transparent':'var(--sem-cor-j,#0b0b0dd9)',segunda];
  }).catch(()=>null));
  return coresDeEmblema.get(url);
}
const nomesDaForma=f=>'Últimos jogos: '+[...f].map(x=>nomesForma[x]).join(', ');
const bolasDaForma=f=>f&&el('span',{className:'forma-j',role:'img',ariaLabel:nomesDaForma(f)},...[...f].map(x=>el('i',{className:x,title:nomesForma[x]})));
const resultadoDe=j=>j.golos[0]>j.golos[1]?'v':j.golos[0]<j.golos[1]?'d':'e';
// o emblema, ou a inicial do clube quando não há imagem; as cores dele vão para onde se pedir
function emblemaDoJogo(url,nome,alvo,vars){
  if(url)coresDaPasta(url).then(c=>{if(c)vars.forEach(([k,i])=>alvo.style.setProperty(k,c[i]))});
  return el('span',{className:'logo-j'},url?el('img',{src:url,alt:''}):el('b',{textContent:nome[0]||'?',ariaHidden:'true'}));
}
const emblemaAdversario=nome=>fotos.get('#e|'+nome)?.dados;
// os jogos oficiais já feitos por uma equipa, do mais recente para o mais antigo, vistos do lado dela
const jogosDaEquipa=nome=>(calendarioAtual?.outros||[]).filter(x=>x.casa===nome||x.fora===nome).reverse()
  .map(x=>{const casa=x.casa===nome;return{data:x.data,casa,contra:casa?x.fora:x.casa,prova:x.prova,golos:casa?x.golos:[x.golos[1],x.golos[0]]}});
const listaDosJogos=lista=>el('ul',{className:'jogos-de'},...lista.map(x=>el('li',{},el('span',{},el('strong',{textContent:x.contra}),el('small',{textContent:[diaCurto(x.data),x.casa?'Casa':'Fora',x.prova].filter(Boolean).join(' · ')})),el('b',{className:'golos-j '+resultadoDe(x),textContent:x.golos.join('-'),title:nomesForma[resultadoDe(x)]}))));
// o que o bilhete mostra ao abrir: a prova, o adversário na liga, a forma e os jogos já feitos contra ele
function fichaDoJogo(j,provaDe){
  const t=ligaAtual?.classificacao?.find(x=>x.nome===j.adversario),antes=(calendarioAtual?.jogos||[]).filter(x=>x.golos&&x.adversario===j.adversario).reverse();
  return el('div',{className:'ficha-j'},el('p',{textContent:`${provaDe(j)} · ${j.casa?'Em casa':'Fora'}`}),
    t&&el('div',{className:'blocos'},...[['Lugar',j.lugar?j.lugar+'.º':'—'],['Pontos',t.pontos],['V-E-D',`${t.v}-${t.e}-${t.d}`],['Golos',`${t.gm}-${t.gs}`]].map(([r,n])=>el('div',{},el('b',{textContent:n}),el('small',{textContent:r})))),
    // com os jogos dele vão os marcadores; uma importação antiga só traz a forma
    ...jogosDaEquipa(j.adversario).length?[el('h3',{textContent:'Últimos jogos deles'}),listaDosJogos(jogosDaEquipa(j.adversario).slice(0,5))]:[j.forma&&el('div',{className:'ultimos-j'},el('small',{textContent:'Forma'}),bolasDaForma(j.forma))],
    el('h3',{textContent:'Esta época contra eles'}),
    antes.length?el('ul',{},...antes.map(x=>el('li',{},el('span',{textContent:[diaCurto(x.data),x.casa?'Casa':'Fora',provaDe(x)].join(' · ')}),el('b',{className:'golos-j '+resultadoDe(x),textContent:x.golos.join('-'),title:nomesForma[resultadoDe(x)]})))):el('small',{textContent:'Ainda não jogaram.'}));
}
// o próximo jogo em grande: os dois emblemas frente a frente, a casa à esquerda
function jogoGrande(j,provaDe,nossaForma){
  const cartao=el('div',{className:'jogo-grande'});
  const lado=(nosso,i)=>{
    const nome=nosso?clubeBase||'O teu clube':j.adversario,url=nosso?fotos.get(idEmblema)?.dados:emblemaAdversario(j.adversario),lugar=nosso?ligaAtual?.lugar:j.lugar;
    return el('div',{className:'lado-g'},emblemaDoJogo(url,nome,cartao,[[i?'--cor-b':'--cor',0],[i?'--fundo-b':'--fundo',3]]),el('strong',{textContent:nome}),lugar&&el('small',{textContent:lugar+'.º na liga'}),bolasDaForma(nosso?nossaForma:j.forma));
  };
  cartao.append(el('small',{className:'prova-g',textContent:provaDe(j)}),el('div',{className:'frente'},lado(j.casa,0),
    el('div',{className:'meio-g'},el('b',{textContent:diaCurto(j.data)}),el('span',{textContent:'VS'}),el('small',{textContent:j.casa?'Em casa':'Fora'})),lado(!j.casa,1)),
    el('details',{className:'abre-g'},el('summary',{textContent:'Sobre o jogo'}),fichaDoJogo(j,provaDe)));
  return cartao;
}
// os seguintes: um bilhete por jogo
function bilheteDoJogo(j,provaDe){
  const li=el('li',{className:j.casa?'casa':'fora'});
  li.append(el('details',{},el('summary',{},el('span',{className:'data-j',textContent:diaCurto(j.data)}),el('span',{className:'corpo-j'},
    emblemaDoJogo(emblemaAdversario(j.adversario),j.adversario,li,[['--cor',0],['--sobre-cor',2],['--escuro',4],['--corpo',5]]),el('strong',{textContent:j.adversario}),el('small',{className:'onde-j',textContent:j.casa?'Casa':'Fora'}))),fichaDoJogo(j,provaDe)));
  return li;
}
function linhaDoResultado(j,prova){
  const r=resultadoDe(j),li=el('li',{});
  li.append(emblemaDoJogo(emblemaAdversario(j.adversario),j.adversario,li,[['--cor',0],['--escuro',4],['--corpo',5]]),
    el('span',{className:'quem'},el('strong',{textContent:j.adversario}),el('small',{textContent:[diaCurto(j.data),j.casa?'Casa':'Fora',prova].join(' · ')})),
    el('b',{className:'golos-j '+r,textContent:j.golos.join('-'),title:nomesForma[r]}));
  return li;
}
// uma só caixa: fechada diz para escolher, ou a competição escolhida
function escolhaDaProva(provas,pintar){
  const s=el('select',{ariaLabel:'Competição',className:'escolha-prova'},new Option(provaDoCalendario?'Todas as competições':'Escolher competição',''),...provas.map(p=>new Option(p,p,p===provaDoCalendario,p===provaDoCalendario)));
  s.onchange=()=>{provaDoCalendario=s.value;pintar()};
  return s;
}
// os que faltam e os resultados são duas partes dos Jogos, com a mesma caixa de competições
function jogosDaEpoca(v,titulo,pintar){
  const c=calendarioAtual,jogos=c?.jogos||[];
  if(!jogos.length)return v.replaceChildren(el('section',{},el('h2',{textContent:titulo}),vazio('Vem do FM HUB Sync, em Dados. No FM27 o Sync ainda não lê os jogos.')));
  const provaDe=j=>liga(j.prova||(j.liga&&ligaAtual?.nome)||(j.liga?'Liga':'Outros jogos'));
  const provas=[...new Set(jogos.map(provaDe))].sort((a,b)=>(a==='Outros jogos')-(b==='Outros jogos'));if(!provas.includes(provaDoCalendario))provaDoCalendario='';
  // sem painel à volta: uma linha com a época e a caixa, para os jogos começarem mais acima
  const cima=el('div',{className:'cima-j'},el('small',{textContent:`Época ${c.epoca}`,title:'No dia '+dataPt(c.data)}),provas.length>1&&escolhaDaProva(provas,pintar));
  return{c,jogos,provaDe,cima,l:jogos.filter(j=>!provaDoCalendario||provaDe(j)===provaDoCalendario)};
}
const comMais=(lista,n,desenha)=>lista.length>n?[desenha(lista.slice(0,n)),el('details',{className:'mais-h'},el('summary',{textContent:`Mais ${lista.length-n}`}),desenha(lista.slice(n)))]:[desenha(lista)];
function paginaCalendario(){
  const v=$('vCalendario'),d=jogosDaEpoca(v,'Calendário',paginaJogos);if(!d)return;
  const{c,jogos,provaDe,cima,l}=d,[primeiro,...seguintes]=l.filter(j=>!j.golos&&j.data>=c.data);
  // a nossa forma conta todas as provas, como a do adversário
  const nossaForma=jogos.filter(j=>j.golos).slice(-5).map(resultadoDe).join('');
  v.replaceChildren(cima,el('section',{},el('h2',{textContent:'Próximo jogo'}),primeiro?jogoGrande(primeiro,provaDe,nossaForma):vazio('Não há jogos marcados.')),
    ...seguintes.length?[el('section',{},el('h2',{textContent:'A seguir'}),...comMais(seguintes,5,x=>el('ol',{className:'seguintes-j'},...x.map(j=>bilheteDoJogo(j,provaDe)))))]:[]);
}
// os que faltam e os já jogados, no mesmo ecrã; a caixa das competições vale para os dois
function paginaJogos(){paginaCalendario();paginaResultados()}
function paginaResultados(){
  const v=$('vResultados');v.replaceChildren();if(!calendarioAtual?.jogos?.length)return;
  const{c,provaDe,l}=jogosDaEpoca(v,'Resultados',paginaJogos),feitos=l.filter(j=>j.golos).reverse();
  // um jogo sem resultado e já para trás é um que não se conseguiu ler
  const semNada=l.filter(j=>!j.golos&&j.data<c.data).length;
  v.replaceChildren(el('section',{},el('h2',{textContent:'Resultados'}),...feitos.length?comMais(feitos,8,x=>el('ul',{className:'linhas-j'},...x.map(j=>linhaDoResultado(j,provaDe(j))))):[vazio('Ainda não há resultados.')]),
    ...semNada?[vazio(semNada===1?'Há 1 jogo já passado de que não consegui ler o resultado.':`Há ${semNada} jogos já passados de que não consegui ler o resultado.`)]:[]);
}

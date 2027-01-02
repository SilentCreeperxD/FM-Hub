/* ---------- Menu inicial e resumo do clube ---------- */
// O emblema fica na loja das fotografias com este id, e por isso vai na cópia
const idEmblema='#clube';
const emblema=()=>retrato({id:'',campos:{Jogador:clubeBase}},fotos.get(idEmblema),fotos.has(idEmblema)?'emblema':'');
const nadaGuardado=()=>!jogadores.size&&!decisoes.length&&!historia.length&&!tacticas.length&&!mercado.length&&!contas.length&&!prints.size;
// O Sync vem publicado ao lado da app (.github/workflows/publicar.yml). No telemóvel é preciso dizer onde o ir buscar no PC
const pacoteSync='FM-HUB-Sync-Windows.zip';
function passosSync(){
  const morada=(location.host+location.pathname).replace(/(index\.html)?\/?$/,'');
  return el('div',{className:'passos-sync'},el('strong',{textContent:'Ainda não tens o FM HUB Sync?'}),el('ol',{className:'passos'},
    el('li',{},'No PC, ',el('a',{href:pacoteSync,download:pacoteSync,textContent:'descarrega o FM HUB Sync (Windows)'}),'.',el('small',{className:'so-telemovel',textContent:`Estás no telemóvel? Abre ${morada} no PC.`})),
    el('li',{textContent:'Extrai o .zip e abre o fmhub-sync. O programa ainda não é assinado: o Windows pode avisar que não o conhece.'}),
    el('li',{textContent:'No PC, carrega em «Abrir o FM HUB neste PC». No telemóvel, no mesmo Wi-Fi, aponta a câmara ao código QR que aparece no PC.'})));
}
// Um ecrã que ainda não tem jogadores: o que falta e o botão para os ir buscar
const faltaPlantel=()=>el('div',{className:'falta-plantel'},vazio('Ainda não há jogadores.'),el('button',{type:'button',textContent:'Trazer os dados do jogo',onclick:()=>{location.hash='#dados'}}));
// Sem dados há três caminhos: o FM HUB Sync no PC, a exportação do FM ou uma cópia já feita
function comecar(){
  const ir=(id,abrir)=>()=>{location.hash=abrir?'#copias':'#dados';if(abrir)$(id).click();setTimeout(()=>{if(id==='ficheiro')$('exportacaoFM').open=true;const s=$(id).closest('section');mudarPainel(s,false);s.scrollIntoView();$(id).focus({preventScroll:true})},80)};
  const opcao=(classe,t,de,f)=>el('button',{type:'button',className:'caminho '+classe,onclick:f},el('strong',{textContent:t}),el('small',{textContent:de}));
  return el('div',{className:'comecar'},opcao('','Receber do PC','Com o FM HUB Sync aberto no PC: lê o teu save',ir('doPC')),passosSync(),!emTeste()&&opcao('sec','Ver com um clube de exemplo','Clube e jogadores inventados, para conheceres a app antes de trazeres o teu',e=>abrirExemplo(e.currentTarget)),opcao('sec','Importar exportação do FM','Sem o Sync, com um ficheiro HTML do jogo',ir('ficheiro')),opcao('sec','Repor uma cópia','Já usaste a app e guardaste o ficheiro JSON',ir('copia',true)),el('small',{className:'nao-oficial',textContent:'App não oficial, sem ligação à Sports Interactive nem à SEGA. Football Manager é uma marca da Sports Interactive.'}),
    el('details',{className:'ajuda-importar'},el('summary',{textContent:'Como tiro a exportação do FM?'}),el('ol',{className:'passos'},
      ...['No FM, abre o plantel numa vista com as colunas IDU e Jogador.','Carrega em Ctrl+P, escolhe "Página Web" e guarda o ficheiro.','Passa o ficheiro para este aparelho e importa-o aqui, com a data do jogo.'].map(t=>el('li',{textContent:t})))));
}
function inicio(){
  const vazia=nadaGuardado(),s=$('save');document.body.classList.toggle('vazia',vazia);
  $('semNada').hidden=!vazia;$('semNada').replaceChildren(...vazia?[el('h2',{painel:'Começar',textContent:'Ainda não há dados'}),vazio('Traz o teu clube para a app. Fica tudo neste aparelho.'),comecar()]:[]);
  $('outras').replaceChildren(...outrasCarreiras().map(b=>el('button',{type:'button',className:'save',onclick:()=>mudarCarreira(b)},retrato({id:'',campos:{Jogador:nomeCarreira(b)}}),el('div',{},el('strong',{textContent:nomeCarreira(b)}),el('small',{textContent:carreiras.lista[b].data?dataPt(carreiras.lista[b].data):'Sem dados'})))));
  $('comecar').replaceChildren(...jogadores.size?[]:[comecar()]);s.hidden=!jogadores.size;
  const pc=$('perfilInicio');pc.hidden=!jogadores.size;
  if(jogadores.size)pc.replaceChildren(fotoPerfil());
  if(jogadores.size)s.replaceChildren(emblema(),el('div',{},el('strong',{textContent:'Continuar'}),el('small',{textContent:[defs.carreira?.nome||clubeBase,dataPt(ultimaData)].filter(Boolean).join(' · ')})));
}
// Tocar no emblema escolhe a imagem
function trocaEmblema(){
  const escolher=el('input',{type:'file',accept:'image/*',hidden:true}),erro=el('small',{className:'mau',role:'status'});
  escolher.onchange=async()=>{
    const f=escolher.files[0];if(!f)return;
    try{await gravar([],[{id:idEmblema,dados:await reduzir(f,192,'image/png'),quando:Date.now()}]);await mostrar()}catch(e){erro.textContent=dizer(e,'Não consegui ler ou guardar essa imagem.')}
  };
  const troca=el('label',{className:'troca-emblema',title:'Escolher o emblema',tabIndex:0},emblema(),escolher);
  // sem emblema, o ícone de galeria mostra que é ali que se põe a imagem
  if(!fotos.has(idEmblema)){
    const g=el('span',{className:'por-foto',ariaHidden:'true'});
    g.innerHTML='<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/></svg>';troca.append(g);
  }troca.setAttribute('aria-label','Escolher o emblema');troca.onkeydown=e=>{if(e.key==='Enter')escolher.click()};
  return[troca,erro];
}
// Os factos do clube que a capa não mostra já, numa barra que anda sozinha
function resumo(primeiros=[]){
  const l=plantelAtual(),a=l.filter(j=>equipaDe(j).g==='Equipa A'),valor=j=>valorNum(j.campos['Valor Estimado'])||0;
  const contar=x=>{const m={};for(const k of x)if(k)m[k]=(m[k]||0)+1;return Object.entries(m).sort((p,q)=>q[1]-p[1])};
  const ep=epocasComDados()[0],le=ep?linhasEpoca(ep).filter(x=>equipaDe(x).g==='Equipa A'):[];
  const n=le.filter(x=>valorRank(metrica.nota,x.campos)>0).sort((x,y)=>valorRank(metrica.nota,y.campos)-valorRank(metrica.nota,x.campos))[0];
  const facto=(t,v,href,nota)=>el(href?'a':'div',href?{href}:{},el('small',{textContent:t}),el('b',{},v),nota&&el('small',{textContent:nota}));
  const de=(t,j,v)=>facto(t,`${curtoNome(j)} · ${v}`,'#j/'+encodeURIComponent(j.id));
  const total=l.reduce((x,j)=>x+valor(j),0),idades=a.map(j=>nEst(j.campos.Idade)).filter(Boolean),caro=[...l].sort((x,y)=>valor(y)-valor(x))[0],pais=contar(l.map(codigoPais));
  const salarios=l.reduce((x,j)=>x+(salarioDe(j)||0),0),acabam=a.filter(j=>{const m=mesesContrato(j);return m!==null&&m>=0&&m<=limite('contrato')}).length,fora=l.filter(j=>equipaDe(j).g==='Loans').length;
  const todos_=[...primeiros.map(([t,v,href,nota])=>facto(t,v,href,nota)),
      caro&&valor(caro)>0&&de('Mais valioso',caro,curto(valor(caro))),
      total>0&&facto(['valor do plantel',notaCobertura(coberturaDados(l,'valor'),'avaliados')].filter(Boolean).join(' · '),valorTotal(total)),
      idades.length>0&&facto('Idade média (A)',virgula(idades.reduce((x,y)=>x+y,0)/idades.length)),
      l.length>0&&facto(l.length===1?'Jogador':'Jogadores',String(l.length),'#plantel'),
      n&&de('Melhor nota',jogadores.get(n.id),mostrarMetrica(metrica.nota,n.campos)),
      pais.length&&facto('Nacionalidades',el('span',{},bandeira(pais[0][0])||'',`${pais.length}`)),
      salarios>0&&facto('Soma dos salários por semana',milhoes(salarios),'#salarios',notaCobertura(coberturaDados(l,'salario'),'com salário')),fora>0&&facto('Emprestados',String(fora)),acabam>0&&facto('Contratos a acabar (A)',String(acabam),'#contratos')].filter(Boolean);
  return barraSemFim(todos_);
}
// A barra anda sozinha, devagar, e não acaba: os factos repetem-se em volta, para os dois lados.
// Um toque pára-a por uns segundos; quem pede menos movimento não a vê andar, mas pode puxá-la
const voltas=5,meio=2;
function barraSemFim(factos){
  const copias=Array.from({length:voltas-1},()=>factos.map(e=>{const c=e.cloneNode(true);c.setAttribute('aria-hidden','true');c.tabIndex=-1;return c})).flat();
  const fila=el('div',{className:'factos'},...factos,...copias);
  const volta=()=>fila.children[factos.length].offsetLeft-fila.children[0].offsetLeft;
  const parada=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let x=0,antes=0,espera=performance.now()+2000,posta=false,assente;
  const parar=()=>{espera=performance.now()+5000};
  for(const e of['pointerdown','wheel','focusin','touchmove'])fila.addEventListener(e,parar,{passive:true});
  // quando o deslize à mão assenta, volta à volta do meio, onde o que se vê é igual
  fila.addEventListener('scroll',()=>{clearTimeout(assente);assente=setTimeout(()=>{
    const w=volta(),s=fila.scrollLeft;if(w>0&&(s<w*(meio-.5)||s>=w*(meio+1.5)))x=fila.scrollLeft=w*meio+(s%w);
  },150)},{passive:true});
  let vista=false;
  const passo=t=>{
    if(fila.isConnected)vista=true;else if(vista)return;
    const dt=Math.min(t-antes,100),w=fila.isConnected&&fila.offsetParent?volta():0;antes=t;
    if(!w)posta=false; // escondida: ao voltar, recomeça do meio
    else if(!posta){x=fila.scrollLeft=w*meio;posta=true}
    else if(t<espera)x=fila.scrollLeft;
    else if(!parada){x+=dt*.025;if(x>=w*(meio+1))x-=w;fila.scrollLeft=x}
    requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
  return fila;
}

/* ---------- Procurar por critérios ---------- */
const camposProc=[['idade','Idade',j=>nEst(j.campos.Idade)],['meses','Meses de contrato',mesesContrato],['salario','Salário por semana (milhares €)',j=>{const s=salarioDe(j);return s===null?null:s/1e3}],
  ['valor','Valor estimado (milhões €)',j=>{const v=valorNum(j.campos['Valor Estimado']);return v===null?null:v/1e6}],['cap','Capacidade (estrelas)',j=>prints.get(j.id)?.capAtual??null],['pot','Potencial (estrelas)',j=>prints.get(j.id)?.capPotencial??null]];
const campoProc=k=>k.startsWith('s:')?[k,metrica[k.slice(2)]?.n,j=>valorRank(metrica[k.slice(2)],j.campos)]:k.startsWith('a:')?[k,nomes[k.slice(2)],j=>Number(j.campos[k.slice(2)])||null]:camposProc.find(x=>x[0]===k);
const criterioOk=k=>k.c.startsWith('s:')?!!metrica[k.c.slice(2)]:k.c.startsWith('a:')?!!nomes[k.c.slice(2)]:camposProc.some(x=>x[0]===k.c);
const equipasDe=x=>x.equipas||(x.equipa?[x.equipa]:[]); // até à 10.3 guardava-se só uma
const procNova=()=>({pos:'',equipas:[],criterios:[]});
let proc=procNova();
function procurar(q){
  let semDado=0;const ks=q.criterios.filter(k=>criterioOk(k)&&Number.isFinite(k.v)).map(k=>({...k,f:campoProc(k.c)[2]}));
  const l=plantelAtual().filter(j=>naEquipa(q.equipas,j)&&(!q.pos||(lugares[q.pos]?!!avaliar(j,{pos:q.pos}):setoresDe(j.campos['Posição']).has(q.pos)))).filter(j=>{
    let falta=false;
    for(const k of ks){const v=k.f(j);if(v===null)falta=true;else if(k.op==='min'?v<k.v:v>k.v)return false}
    if(falta)semDado++;
    return!falta;
  });
  const p=ks.find(k=>k.c!=='idade')||ks[0];
  if(p)l.sort((a,b)=>(p.op==='min'?p.f(b)-p.f(a):p.f(a)-p.f(b))||nomeDe(a).localeCompare(nomeDe(b),'pt'));
  return{l,semDado,ks};
}
function paginaCriterios(nota=''){
  const v=$('vCriterios'),res=el('section'),caixa=el('div'),erro=el('p',{className:'mau',role:'status'});
  const opc=(pares,actual)=>pares.map(([k,t])=>new Option(naMoeda(t||''),k,k===actual,k===actual));
  const num=n=>dec1(Number.isInteger(n)?n:+n.toFixed(2));
  const pintar=()=>{
    const{l:todos_,semDado,ks}=procurar(proc),l=todos_.filter(j=>simples(nomeDe(j)).includes(simples(proc.texto||'')));
    res.replaceChildren(el('h2',{painel:'Resultados',textContent:`${l.length} ${l.length===1?'jogador':'jogadores'}`}),
      ...l.map(j=>el('div',{className:'cand'},retrato(j,fotos.get(j.id)),el('div',{},ligacao(j),el('small',{textContent:[nomeGrupo(equipaDe(j).g),j.campos['Posição'],j.campos.Idade&&j.campos.Idade+' anos'].filter(Boolean).join(' · ')}),
        el('small',{textContent:ks.filter(k=>k.c!=='idade').map(k=>`${campoProc(k.c)[1].replace(/ \(.*/,'')} ${num(k.f(j))}`).join(' · ')})))),
      ...(l.length?[]:[vazio('Ninguém cumpre todos os critérios.')]),
      ...(semDado?[el('small',{style:'display:block;margin-top:8px',textContent:`${semDado} de fora por faltar algum dos dados pedidos.`})]:[]));
  };
  const linhas=()=>caixa.replaceChildren(...proc.criterios.map((k,i)=>{
    const c=el('select',{ariaLabel:`Critério ${i+1}`},el('optgroup',{label:'Geral'},...opc(camposProc,k.c)),el('optgroup',{label:'Estatísticas'},...opc(metricas.map(m=>['s:'+m.k,m.n]),k.c)),
      ...grupos.map(([t,l])=>el('optgroup',{label:t},...opc(l.map(([a,n])=>['a:'+a,n]),k.c))));
    const op=el('select',{ariaLabel:`Mínimo ou máximo ${i+1}`},...opc([['min','mín.'],['max','máx.']],k.op)),val=el('input',{type:'number',step:'any',inputMode:'decimal',value:Number.isFinite(k.v)?k.v:'',ariaLabel:`Valor ${i+1}`});
    const x=el('button',{type:'button',className:'sec',textContent:'✕',ariaLabel:`Tirar critério ${i+1}`});
    c.onchange=()=>{k.c=c.value;pintar()};op.onchange=()=>{k.op=op.value;pintar()};val.oninput=()=>{k.v=val.value===''?NaN:Number(val.value);pintar()};
    x.onclick=()=>{proc.criterios.splice(i,1);linhas();pintar()};
    return el('div',{className:'criterio'},c,op,val,x);
  }));
  const nomeP=el('input',{type:'search',value:proc.texto||'',placeholder:'Pesquisar por nome',ariaLabel:'Pesquisar no plantel'}),chipsP=el('div');
  const verChips=()=>chipsP.replaceChildren(chipsArea(areas.includes(proc.pos)?proc.pos:proc.pos?null:'',a=>{proc.pos=pos.value=a;verChips();pintar()}));
  nomeP.oninput=()=>{proc.texto=nomeP.value;pintar()};
  const pos=el('select',{},...opc([['','Todas'],...areas.map(a=>[a,siglas[a]]),...Object.keys(lugares).filter(k=>k!=='GR-C').map(k=>[k,chaves[k][0]])],proc.pos)),eq=el('div'),gente=plantelAtual();
  const pintarEq=()=>eq.replaceChildren(escolheEquipas(proc.equipas,g=>gente.filter(j=>!g||equipaDe(j).g===g).length,x=>{proc.equipas=x;pintarEq();pintar()}));
  pos.onchange=()=>{proc.pos=pos.value;verChips();pintar()};pintarEq();verChips();
  const mais=el('button',{type:'button',className:'sec',textContent:'Juntar critério'}),guardar=el('button',{type:'button',className:'sec',textContent:'Guardar pesquisa'}),limpar=el('button',{type:'button',className:'sec',textContent:'Limpar'});
  mais.onclick=()=>{proc.criterios.push({c:'a:Vel',op:'min',v:14});linhas();pintar()};
  limpar.onclick=()=>{proc=procNova();paginaCriterios()};
  guardar.onclick=async()=>{
    const nome=el('input',{value:proc.nome||'',maxLength:30});
    if(!await perguntar('Nome da pesquisa. Com um nome já usado, substitui a antiga.','Guardar',el('label',{},'Nome',nome))||!nome.value.trim())return;
    const n=nome.value.trim(),velha=pesquisas.find(x=>simples(x.nome)===simples(n));
    const x={id:velha?.id||'pesquisa-'+Date.now().toString(36)+Math.random().toString(36).slice(2),tipo:'pesquisa',nome:n,pos:proc.pos,equipas:proc.equipas,criterios:proc.criterios.filter(k=>Number.isFinite(k.v)).map(k=>({...k})),quando:Date.now()};
    try{await gravar([],[],[],[x]);proc=structuredClone(x);await mostrar()}catch{erro.textContent='Não consegui guardar.'}
  };
  const guardadas=pesquisas.map(x=>{
    const abrir=el('button',{type:'button',className:'sec',textContent:x.nome}),tirar=el('button',{type:'button',className:'sec',textContent:'✕',ariaLabel:'Apagar '+x.nome});
    abrir.onclick=()=>{proc={pos:'',...structuredClone(x),equipas:equipasDe(x)};proc.criterios=proc.criterios.filter(criterioOk);paginaCriterios(proc.criterios.length<x.criterios.length?'Esta pesquisa usava o índice, que deixou de ser um critério. Os outros critérios mantêm-se.':'')};
    tirar.onclick=async()=>{if(await perguntar(`Apagar a pesquisa "${x.nome}"?`,'Apagar'))try{await gravar([],[],[],[{...x,apagado:true,quando:Date.now()}]);await mostrar()}catch{erro.textContent='Não consegui apagar.'}};
    return el('li',{},abrir,tirar);
  });
  v.replaceChildren(...[guardadas.length&&el('section',{},el('h2',{textContent:'Pesquisas guardadas'}),el('ul',{},...guardadas)),
    el('section',{},el('h2',{textContent:'Procurar no plantel'}),el('div',{className:'barra-p'},nomeP,chipsP),el('label',{},'Posição',pos),eq,caixa,
      el('div',{className:'accoes',style:'flex-wrap:wrap'},mais,guardar,limpar),nota&&el('small',{className:'aviso-data',textContent:nota}),erro),res].filter(Boolean));
  linhas();pintar();
}

/* ---------- Hoje: o que mudou e o que há para decidir ----------
   Só compara o que existe em duas datas, e diz sempre quais. Cada tipo de dados tem as suas, porque nem todas as exportações trazem tudo */
const ehFavorito=id=>!!notas.get(id)?.favorito;
// A última data com este tipo de dados contra a anterior de cada jogador. Se nada mudou (a mesma exportação com outra data,
// por exemplo), recua para a comparação anterior, até um mês de jogo
let mudouDesde='',mudouEquipa='';
function mudancas(tem,compara,limite=ultimaData){
  const pares=plantelAtual().filter(j=>!mudouEquipa||equipaDe(j).g===mudouEquipa).map(j=>[j,(historias.get(j.id)||[]).filter(r=>r.data<=limite&&tem(r))]),ate=pares.map(([,h])=>h.at(-1)?.data||'').sort().at(-1),l=[],antes=new Set();
  let comPar=0;
  for(const[j,h]of pares){
    if(h.length<2||h.at(-1).data!==ate)continue;
    // com uma data escolhida, compara com o que se sabia nesse dia
    const a=mudouDesde?h.filter(r=>r.data<=mudouDesde).at(-1):h.at(-2),b=h.at(-1);if(!a||a===b)continue;comPar++;antes.add(a.data);const x=compara(a,b);if(x)l.push({j,...x});
  }
  const de=[...antes].sort();
  if(!mudouDesde&&comPar&&!l.length&&(Date.parse(ultimaData)-Date.parse(de.at(-1)))/864e5<=31){const m=mudancas(tem,compara,de.at(-1));if(m.l.length)return m}
  return{l:l.sort((x,y)=>y.peso-x.peso),de,ate,comPar};
}
// A exportação dá um intervalo ("41M € - 49M €") e o save um só número: dentro do intervalo, o valor não mudou.
// Entre dois números, até 2 % pode ser só o arredondamento
function valorMudou(a,b){
  const pontas=v=>{const l=v.split(' - ').map(valorNum);return[l[0],l.at(-1)]},[a1,a2]=pontas(a),[b1,b2]=pontas(b);
  return(a1!==a2)!==(b1!==b2)||a1===a2?b1>a2*1.02||b2<a1*.98:a!==b;
}
const tiposMudanca=[
  ['Atributos',temAtrib,(a,b)=>{const e=diferencas(a.campos,b.campos);return(e.sobe||e.desce)&&{peso:Math.abs(e.sobe-e.desce)+(e.sobe+e.desce)/100,v:el('b',{},...setas(e))}}],
  ['Valor estimado',r=>valorNum(r.campos['Valor Estimado'])>0,(a,b)=>{
    const x=valorNum(a.campos['Valor Estimado']),y=valorNum(b.campos['Valor Estimado']);
    return x!==y&&valorMudou(a.campos['Valor Estimado'],b.campos['Valor Estimado'])&&{peso:Math.abs(y-x),de:`${valorCurto(a.campos['Valor Estimado'])} → ${valorCurto(b.campos['Valor Estimado'])}`,v:el('b',{className:y>x?'ok':'mau',textContent:(y>x?'+':'−')+curto(Math.abs(y-x))})}}],
  ['Minutos jogados',r=>r.campos.Jogos!==undefined&&metrica.min.f(r.campos)!==null,(a,b)=>{
    const n=metrica.min.f(b.campos)-metrica.min.f(a.campos),g=(metrica.golos.f(b.campos)||0)-(metrica.golos.f(a.campos)||0);
    return epocaDe(a.data)===epocaDe(b.data)&&n>0&&{peso:n,de:g>0?`mais ${g} ${g===1?'golo':'golos'}`:'',v:el('b',{textContent:`+${milhar(n)} min`})}}],
  ['Contratos',r=>/\d{4}/.test(r.campos.Expira||''),(a,b)=>a.campos.Expira!==b.campos.Expira&&{peso:1,de:`${dataCurta(a.campos.Expira)} → ${dataCurta(b.campos.Expira)}`}],
  ['Lesões',r=>r.campos.Inf!==undefined,(a,b)=>(a.campos.Inf==='Les')!==(b.campos.Inf==='Les')&&{peso:b.campos.Inf==='Les'?2:1,v:el('b',b.campos.Inf==='Les'?{className:'mau',textContent:'lesionou-se'}:{className:'ok',textContent:'recuperou'})}]
];
const cadaUm=(j,de,...mais)=>el('li',{},retrato(j,fotos.get(j.id)),el('span',{className:'quem'},ligacao(j),de&&el('small',{textContent:de})),...mais);
const ateN=(l,n)=>[el('ul',{className:'mov'},...l.slice(0,n)),l.length>n&&el('details',{className:'mais-h'},el('summary',{textContent:`Mais ${l.length-n}`}),el('ul',{className:'mov'},...l.slice(n)))].filter(Boolean);
function oQueMudou(){
  const todas=[...new Set([...historias.values()].flat().map(r=>r.data))].sort(),grupos=[...new Set(plantelAtual().map(j=>equipaDe(j).g))].sort();
  if(!todas.slice(0,-1).includes(mudouDesde))mudouDesde='';if(!grupos.includes(mudouEquipa))mudouEquipa='';
  const escolha=(rotulo,itens,v,f)=>{const x=el('select',{},...itens.map(([k,t])=>new Option(t,k,k===v,k===v)));x.onchange=()=>{f(x.value);const novo=oQueMudou();x.closest('section').replaceWith(novo);novo.querySelector(`select[data-k="${rotulo}"]`)?.focus()};x.dataset.k=rotulo;return el('label',{},rotulo,x)};
  const filtros=(todas.length>2||grupos.length>1)&&el('div',{className:'campos-plano'},todas.length>2&&escolha('Desde',[['','A vez anterior'],...todas.slice(0,-1).reverse().map(d=>[d,diaCurto(d)])],mudouDesde,v=>{mudouDesde=v}),grupos.length>1&&escolha('Equipa',[['','Todas'],...grupos.map(g=>[g,nomeGrupo(g)])],mudouEquipa,v=>{mudouEquipa=v}));
  const blocos=[],sem=[],bloco=(t,quando,l)=>blocos.push(el('div',{className:'mudou'},el('div',{className:'entre'},el('div',{className:'sub',textContent:`${t} (${l.length})`}),el('small',{textContent:quando})),...ateN(l,3)));
  for(const[t,tem,compara]of tiposMudanca){
    const m=mudancas(tem,compara),quando=m.ate?`${intervalo(m.de.length>1?[m.de[0],m.de.at(-1)]:m.de)} → ${diaCurto(m.ate)}`:'';
    if(!m.comPar)sem.push(m.ate?mudouDesde?`${t}: não há com que comparar desde ${diaCurto(mudouDesde)}.`:`${t}: só há uma data, ${diaCurto(m.ate)}.`:`${t}: ainda sem dados.`);
    else if(m.l.length)bloco(t,quando,m.l.map(x=>cadaUm(x.j,x.de,x.v)));
    else sem.push(`${t}: nada mudou, ${quando}.`);
  }
  const datas=todas,antes=mudouDesde||datas.at(-2);
  if(antes){
    const novos=plantelAtual().filter(j=>historias.get(j.id)[0].data>antes&&(!mudouEquipa||equipaDe(j).g===mudouEquipa));
    if(novos.length)bloco('Novos nos dados','desde '+diaCurto(antes),novos.map(j=>cadaUm(j,[nomeGrupo(equipaDe(j).g),j.campos['Posição']].filter(Boolean).join(' · '))));
    const tr=mercado.filter(x=>x.data>antes&&x.data<=ultimaData);
    if(tr.length)bloco('Transferências','desde '+diaCurto(antes),tr.map(x=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:x.nome}),el('small',{textContent:`${x.sentido==='entrada'?'De':'Para'} ${x.clube} · ${diaCurto(x.data)}`})),el('b',{textContent:comUnidade(x.valor)}))));
  }
  return el('section',{className:'o-que-mudou'},el('h2',{textContent:'O que mudou'}),filtros||'',...blocos.length?blocos:[vazio(datas.length<2?'Só há uma importação. As mudanças aparecem quando trouxeres outra data.':mudouDesde||mudouEquipa?'Nada mudou com esta escolha.':'Nada mudou entre as duas últimas datas.')],
    datas.length<2&&exemplo([['J. Silva','Valor estimado · 4 M€ → 6 M€','+2 M€','ok'],['R. Costa','Lesões','lesionou-se','mau'],['M. Santos','Minutos jogados · mais 2 golos','+270 min']]),
    datas.length>1&&sem.length>0&&el('details',{className:'mais-h'},el('summary',{textContent:'O que ficou igual ou não dá para comparar'}),el('ul',{},...sem.map(t=>el('li',{},el('small',{textContent:t}))))));
}
const estadosDecisao=[['ideia','Ideia'],['analisar','A analisar'],['decidido','Decidido, falta fazer no FM']];
let filtroDecisao='',procuraDecisao='';
// Decisões: escritas por ele, com prazo opcional na data do jogo. A app não escreve nada no FM
async function novaDecisao(id='',velha){
  const texto=el('input',{maxLength:200,value:velha?.texto||'',placeholder:'Ex.: renovar até ao fim da época'}),prazo=el('input',{type:'date',value:velha?.prazo||''}),
    quem=el('select',{},new Option('Nenhum em especial',''),...[...jogadores.values()].sort((a,b)=>nomeDe(a).localeCompare(nomeDe(b),'pt')).map(j=>new Option(curtoNome(j),j.id)));
  if(alvos.length)quem.append(el('optgroup',{label:'Alvos'},...alvos.map(x=>new Option(x.nome,x.id))));
  const estado=el('select',{},new Option('Sem estado',''),...estadosDecisao.map(([k,t])=>new Option(t,k,k===velha?.estado,k===velha?.estado))),prioridade=el('input',{type:'checkbox',checked:!!velha?.prioridade});
  quem.value=velha?velha.jogador||'':id;
  if(!await perguntar(velha?'Editar tarefa':'Nova tarefa','Guardar',el('div',{},el('label',{},'O que tens de decidir ou fazer',texto),el('label',{},'Jogador',quem),el('label',{},'Estado',estado),el('label',{},'Prazo, na data do jogo (opcional)',prazo),el('label',{className:'linha-marca'},prioridade,'Prioritária')))||!texto.value.trim())return;
  await guardarDecisao({...velha||{id:'decisao-'+Date.now().toString(36)+Math.random().toString(36).slice(2),tipo:'decisao',criada:ultimaData||new Date().toISOString().slice(0,10),feita:''},texto:texto.value.trim(),jogador:quem.value,prazo:prazo.value,estado:estado.value,prioridade:prioridade.checked});
}
async function guardarDecisao(x){
  try{await gravar([],[],[],[{...x,quando:Date.now()}]);await mostrar()}catch{await perguntar('Não consegui guardar a tarefa.','Está bem')}
}
function seccaoDecisoes(){
  const linhaD=x=>{
    const j=jogadores.get(x.jogador),alvo=alvos.find(y=>y.id===x.jogador),est_=!x.feita&&estadosDecisao.find(y=>y[0]===x.estado)?.[1],passou=!x.feita&&x.prazo&&x.prazo<ultimaData,dias=x.prazo?(Date.parse(x.prazo)-Date.parse(ultimaData))/864e5:null;
    const quando=x.feita?'Feita a '+diaCurto(x.feita):passou?'Prazo passou a '+diaCurto(x.prazo):x.prazo?`Até ${diaCurto(x.prazo)}${dias<=31?dias?` · ${dias===1?'falta 1 dia':`faltam ${dias} dias`}`:' · é hoje':''}`:'Desde '+diaCurto(x.criada);
    const marca=el('input',{type:'checkbox',checked:!!x.feita,ariaLabel:(x.feita?'Voltar a abrir: ':'Marcar como feita: ')+x.texto});
    marca.onchange=()=>guardarDecisao({...x,feita:x.feita?'':ultimaData||x.criada});
    const editar=el('button',{type:'button',className:'icone',title:'Editar',ariaLabel:'Editar: '+x.texto},icone('mais')),tirar=el('button',{type:'button',className:'icone',title:'Apagar',ariaLabel:'Apagar: '+x.texto},icone('lixo'));
    editar.onclick=()=>novaDecisao('',x);tirar.onclick=async()=>{if(await perguntar(`Apagar "${x.texto}"?`,'Apagar'))guardarDecisao({...x,apagado:true})};
    return el('li',{className:x.feita?'feita':''},el('label',{className:'marca'},marca),el('span',{className:'quem'},el('strong',{textContent:x.texto}),el('small',{},x.prioridade&&!x.feita&&'Prioritária · ',est_&&est_+' · ',j&&ligacao(j),alvo&&'Alvo: '+alvo.nome,(j||alvo)&&' · ',passou?el('span',{className:'mau',textContent:quando}):quando)),x.feita?tirar:editar,!x.feita&&tirar);
  };
  const abertas=decisoes.filter(x=>!x.feita).sort((a,b)=>!!b.prioridade-!!a.prioridade),feitas=decisoes.filter(x=>x.feita).sort((a,b)=>b.feita.localeCompare(a.feita));
  const listaD=el('div'),pintar=()=>{const l=abertas.filter(x=>(!filtroDecisao||(filtroDecisao==='prioridade'?x.prioridade:x.estado===filtroDecisao))&&simples([x.texto,jogadores.has(x.jogador)?nomeDe(jogadores.get(x.jogador)):alvos.find(y=>y.id===x.jogador)?.nome].join(' ')).includes(simples(procuraDecisao)));listaD.replaceChildren(l.length?el('ul',{className:'mov'},...l.map(linhaD)):vazio('Nada com esta escolha.'))};
  if(abertas.length<5)filtroDecisao=procuraDecisao='';
  const mostra=el('select',{ariaLabel:'Mostrar tarefas'},...[['','Todas'],['prioridade','Prioritárias'],...estadosDecisao].map(([k,t])=>new Option(t,k,k===filtroDecisao,k===filtroDecisao))),procura=el('input',{type:'search',placeholder:'Pesquisar',ariaLabel:'Pesquisar tarefas',value:procuraDecisao}),filtrosD=el('div',{className:'campos-plano'},procura,mostra);
  mostra.onchange=()=>{filtroDecisao=mostra.value;pintar()};procura.oninput=()=>{procuraDecisao=procura.value;pintar()};pintar();
  return el('section',{className:'decisoes'},el('h2',{textContent:`Tarefas (${abertas.length})`}),
    abertas.length>4&&filtrosD,abertas.length?listaD:vazio('Nenhuma tarefa. Escreve aqui o que queres fazer no FM quando voltares ao computador.'),
    el('button',{type:'button',className:'sec',textContent:'Nova tarefa',onclick:()=>novaDecisao()}),
    feitas.length>0&&el('details',{className:'mais-h'},el('summary',{textContent:`Feitas (${feitas.length})`}),el('ul',{className:'mov'},...feitas.map(linhaD))));
}
const classeMoldura=j=>{const n=conquistas(j).nivel[0];return n?' m-'+n:''};
// Primeira vez que os dados entram: o Hoje abre a dizer que o clube chegou
let chegada=false;
// à chegada, primeiro só as boas-vindas: a faixa e o aviso das conquistas esperam
function abrirNoHoje(){chegada=true;calarConquista();location.hash='#hoje'}
function fimChegada(){if(!chegada)return false;chegada=false;soltarConquista();return true}
const noEcraInicial=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const boasVindas=()=>chegada&&el('section',{className:'chegada'},el('h2',{painel:'Chegada',textContent:emExemplo()?`${clubeExemplo}, um clube de exemplo`:clubeBase?`${clubeBase}: o teu clube está cá dentro`:'O teu clube está cá dentro'}),
  vazio(emExemplo()?'Clube, jogadores e números são inventados. Para saíres e trazeres o teu, toca em EXEMPLO.':`${nJogadores(jogadores.size)}, com dados de ${dataPt(ultimaData)}. Fica tudo neste aparelho.`),!emExemplo()&&!noEcraInicial()&&matchMedia('(pointer: coarse)').matches&&vazio('Para a abrires como as outras apps: no menu do navegador, escolhe «Adicionar ao ecrã principal».'),el('div',{className:'accoes'},el('button',{type:'button',textContent:'Ver a app',onclick:()=>visitar(true)}),
    el('button',{type:'button',className:'sec',textContent:'Agora não',onclick:e=>{fimChegada();e.target.closest('section').remove();faixaClube(porJogador(alertas().filter(a=>!adiado(a))));caberCapa()}})));
// O que pede atenção e não é de um jogador: entra no bloco dos alertas
function agora(){
  const a=plantelAtual().filter(j=>equipaDe(j).g==='Equipa A'),saldo=contas.at(-1)?.saldo,abertas=decisoes.filter(x=>!x.feita).length;
  const acabam=a.filter(j=>{const m=mesesContrato(j);return m!==null&&m>=0&&m<=limite('contrato')});
  const c=continuidade(),desde=c&&resumoContinuidade(c),fecho=['05','06'].includes(ultimaData.slice(5,7));
  return[saldo<0&&{href:'#financas',t:'Saldo negativo',d:milhoes(saldo)},
    fecho&&{t:'Fim de época',d:'Ver o fecho'},
    acabam.length>0&&{href:'#salarios',t:'Contratos',d:acabam.length+' a acabar'},
    abertas>0&&{href:'#alertas',t:'Tarefas',d:abertas+' em aberto'},
    desde&&{href:'#mudancas',t:'Desde a importação',d:desde}].filter(Boolean);
}
/* ----- A capa do clube ----- */
// O lugar de agora, lido do save; sem ele, só o que for da época em curso (nunca o da época passada)
function lugarAgora(){
  const pos=ultimaClassificacao(divisaoActual()),viva=ligaAtual?.tabela.jogos>0&&(!pos||ligaAtual.epoca>pos.epoca)?ligaAtual:null;
  return viva||(pos&&pos.epoca===epocaDe(ultimaData)?pos:null);
}
// O estatuto do clube, no canto do cartão dele. O save não traz a reputação: sai das divisões e do que se ganhou.
// É uma conquista: fica no nível mais alto alcançado, mesmo que o clube desça
const estatutosClube=['Local','Regional',EM_INGLES?'National':'Nacional','Continental','Mundial'];
const comoChegar=['','Chegar ao segundo ou ao terceiro escalão','Chegar à primeira divisão ou ganhar a taça','Chegar a uma final continental','Ganhar a Champions ou o Mundial de Clubes'];
// um símbolo por nível: alfinete, mapa, bandeira, globo e globo com coroa
const desenhosEstatuto=['<path d="M50 90C30 66 22 54 22 40a28 28 0 0 1 56 0c0 14-8 26-28 50z"/><circle cx="50" cy="40" r="10"/>',
  '<path d="M10 24l27-10 26 10 27-10v62l-27 10-26-10-27 10zM37 14v62M63 24v62"/>',
  '<path d="M20 94V8M20 14c22-10 38 12 62 2v42c-24 10-40-12-62-2"/>',
  globoMundo,
  `<g transform="translate(12 24) scale(.76)">${globoMundo}</g><path d="M26 24 20 4l17 9L50 3l13 10 17-9-6 20z"/>`];
const equipaJovem=n=>/sub-?\d|u-?\d\d|junior|juvenil|youth/.test(n);
function nivelDivisao(nome){
  const d=simples(nome);
  const degrau=/campeonato de portugal|distrital/.test(d)?4:/^2\.|serie b|ligue 2|la ?liga 2|segunda|eerste/.test(d)?2:degrauDe(nome);
  return degrau===1?2:degrau<=3?1:0;
}
// Cada registo que dá estatuto: a época, o nível e o que aconteceu
function feitosDoEstatuto(){
  const l=[],daDivisao=nome=>['liga','divisao'].includes(formaTaca(nome))&&!internacional(nome);
  for(const x of historia){
    if(x.apagado||!['trofeu','epoca'].includes(x.tipo)||equipaJovem(simples(x.nome)))continue;
    const n=simples(x.nome),ganho=x.tipo==='trofeu';
    if(daDivisao(x.nome))l.push({epoca:x.epoca,n:nivelDivisao(x.nome),texto:liga(x.nome)});
    // chegar à final já vale o nível continental, mesmo perdida
    if(finalPerdida(x)&&internacional(x.nome))l.push({epoca:x.epoca,n:3,texto:'Final: '+x.nome});
    if(!ganho)continue;
    const nivel=/campeoes|champions(?!hip)|mundial|intercontinental|libertadores/.test(n)?4:internacional(x.nome)?3
      :['taca','liga'].includes(formaTaca(x.nome))&&degrauDe(x.nome)===1&&!/campeonato de portugal/.test(n)?2:0;
    if(nivel)l.push({epoca:x.epoca,n:nivel,texto:'Ganhaste: '+x.nome});
  }
  const agora_=divisaoActual()||lugarAgora()?.nome;
  if(agora_)l.push({epoca:epocaDe(ultimaData),n:nivelDivisao(agora_),texto:liga(agora_)});
  return l.sort((a,b)=>a.epoca.localeCompare(b.epoca));
}
function nivelDoClube(feitos=feitosDoEstatuto()){return feitos.length?Math.max(...feitos.map(x=>x.n)):null}
function simboloEstatuto(n,classe){
  const s=svg('svg',{viewBox:'-2 -2 104 104','aria-hidden':'true'});s.innerHTML=desenhosEstatuto[n];
  return el('span',{className:classe+' e'+n},s);
}
// o trajeto: cada nível com a época e o feito que lá levou o clube
function abrirEstatuto(){
  const feitos=feitosDoEstatuto(),atual=nivelDoClube(feitos),d=janela('Estatuto do clube','folha-estatuto');
  d.append(el('h2',{textContent:'Estatuto do clube'}),el('ol',{className:'trajeto-e'},...estatutosClube.map((nome,i)=>{
    const feito=i<=atual&&feitos.find(x=>x.n>=i);
    // "Mundial" sozinho traduz-se por "World Cup": aqui é o nível
    return el('li',{className:feito?'alcancado':''},simboloEstatuto(i,'marco-e'),el('div',{},el('strong',{textContent:i===4&&EM_INGLES?'Worldwide':nome}),
      i===atual&&el('em',{textContent:'Nível atual'}),
      el('small',{textContent:feito?feito.epoca:'Por alcançar'}),el('small',{textContent:feito?feito.texto:comoChegar[i]})));
  })),el('div',{className:'accoes'},fechar(d)));
  abrirJanela(d);
}
function estatutoClube(){
  const n=nivelDoClube();if(n===null)return'';
  const b=el('button',{type:'button',className:'estatuto-c',ariaLabel:'Estatuto do clube: '+estatutosClube[n],onclick:abrirEstatuto});
  b.append(simboloEstatuto(n,'marco-e'));return b;
}
function capaTopo(destaques){
  const[troca,erro]=trocaEmblema(),trofeus=historia.filter(x=>x.tipo==='trofeu'),por=new Map(),pos=lugarAgora();
  for(const x of trofeus)por.set(x.nome,(por.get(x.nome)||0)+1);
  const tacas=[...por].sort((a,b)=>ordemTaca(a[0])-ordemTaca(b[0])||b[1]-a[1]).slice(0,4);
  // sem lugar, troféus nem destaques, o cartão diz o que falta em vez de ficar em branco
  const semFeitos=!pos&&!trofeus.length&&!destaques;
  // no telemóvel a classificação e o total de troféus andam na faixa; no computador, que não a tem, ficam no rodapé
  const factos=resumo([pos&&['Classificação',`${pos.lugar}.º na ${liga(pos.nome||'Liga')}`,'#epocas'],trofeus.length>0&&['Troféus',String(trofeus.length),'#museu']].filter(Boolean));
  return el('section',{className:'topo-hoje capa-clube'},el('div',{className:'clube-h'},troca,el('div',{},el('strong',{textContent:clubeBase||'O teu clube'}),el('small',{textContent:`Época ${epocaDe(ultimaData)} · ${diaCurto(ultimaData)}`}))),estatutoClube(),erro,
    tacas.length>0&&el('a',{className:'capa-tacas',href:'#museu'},...tacas.map(([n,k])=>el('span',{},desenhoTaca(n),el('b',{textContent:'×'+k}),el('small',{textContent:n.replace(' Portuguesa','').replace(' de Portugal','')})))),
    (pos||trofeus.length>0)&&el('div',{className:'capa-feitos'},
      pos?el('a',{href:'#epocas'},el('b',{textContent:pos.lugar+'.º'}),` na ${liga(pos.nome||'Liga')}`):el('span'),
      trofeus.length>0&&el('a',{href:'#museu'},el('b',{textContent:String(trofeus.length)}),trofeus.length===1?' troféu':' troféus')),
    linhaHistoria(),
    factos,
    semFeitos&&el('div',{className:'capa-vazia'},vazio('A classificação, os troféus e os jogadores em destaque aparecem aqui quando houver dados da época.'),irAtualizar()));
}
// Os títulos de antes da carreira: só uma linha, que abre a lista no Legado
function linhaHistoria(){
  const n=(historialClube?.provas||[]).reduce((s,p)=>s+p.epocas.length,0);
  return n>0&&el('a',{className:'capa-historia',href:'#epocas',textContent:n===1?'1 título na história do clube':`${n} títulos na história do clube`,onclick:()=>{historialAberto=true}});
}
// Os dois modos com lugar próprio no ecrã inicial
const desenhoAtalho={gloria:'<path d="M8 21c0-5 9-5 9-9S7 10 7 6.5 11 3 13 3M17 3v5M17 3h4l-1.3 1.7L21 6.5h-4"/>',goat:'<path d="M3 18h18M4 15 3 6l5 4 4-6 4 6 5-4-1 9z"/>'};
// O logo da Caminhada, só em duas cores: o trajeto a pontilhado, as paragens e a estrela no fim
const miniEstrada=(()=>{
  const via='M30 72C30 56 90 62 88 46S34 40 38 26s26-7 38-12';
  return `<path d="${via}" fill="none" stroke="#c7a6f0" stroke-width="3.500" stroke-linecap="round" stroke-dasharray="1 7"/>`+[[30,72],[72,52],[39,31]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#f4eefc"/>`).join('')+'<path transform="translate(84 10)" fill="#f4eefc" d="M0-11l3 7.500 8 .500-6 5 2 8-7-4.500-7 4.500 2-8-6-5 8-.500z"/>';
})();
function atalhosCapa(){
  const desenho=(classe,caixa,d)=>`<svg class="${classe}" viewBox="${caixa}" aria-hidden="true">${d}</svg>`;
  return el('div',{className:'atalhos-h'},...[['gloria','A Caminhada'],['goat','G.O.A.T']].map(([v,t])=>{
    const a=el('a',{className:'a-'+v,href:'#'+v,ariaLabel:t});
    a.innerHTML=desenho('icone-a','0 0 24 24',desenhoAtalho[v])+(v==='gloria'?desenho('estrada-a','16 -4 92 84',miniEstrada):'');
    a.append(el('span',{textContent:t}),el('b',{textContent:'›',ariaHidden:'true'}));return a;
  }));
}
// A carta da coleção em pequeno: moldura, foto, nome e um só número
function cartaPequena(j,valor,rotulo,nota){
  const c=cartaoColecao(j);for(const x of c.querySelectorAll('.topo-c,.fila-c,.meta-c,.quem-c small,.quem-c .bandeira'))x.remove();
  c.querySelector('.dados-c').replaceWith(el('span',{className:'um-numero'},pintaNota(el('b',{textContent:valor}),nota),el('small',{title:rotulo},icone({golos:'bola','assistências':'chuteira'}[rotulo]||'estrela'),el('span',{textContent:rotulo}))));
  return el('a',{className:'carta-p',href:'#j/'+encodeURIComponent(j.id)},c);
}
function emDestaque(){
  const ep=epocasComDados()[0];if(!ep)return false;
  const l=linhasEpoca(ep).filter(x=>equipaDe(x).g==='Equipa A'),vistos=new Set();
  const cartas=[['golos','golos'],['assist','assistências']].map(([k,rot])=>{
    const m=metrica[k],v=x=>valorRank(m,x.campos)||0,x=l.filter(x=>v(x)>0).sort((a,b)=>v(b)-v(a)||nomeDe(a).localeCompare(nomeDe(b),'pt'))[0];
    if(!x)return null;vistos.add(x.id);return cartaPequena(jogadores.get(x.id),mostrarMetrica(m,x.campos),rot);
  });
  // a terceira é de quem tem mais jogos pelo clube, com a classificação média desta época
  const v=l.filter(x=>!vistos.has(x.id)&&valorRank(metrica.nota,x.campos)>0).map(x=>({x,j:jogadores.get(x.id)})).sort((a,b)=>conquistas(b.j).jogos-conquistas(a.j).jogos)[0];
  if(v)cartas.push(cartaPequena(v.j,mostrarMetrica(metrica.nota,v.x.campos),'cl. média',metrica.nota.f(v.x.campos)));
  const feitas=cartas.filter(Boolean);
  return feitas.length>0&&el('section',{className:'destaques-h'},el('div',{className:'capa-titulo'},el('h2',{textContent:'Em destaque'}),
    epocasDoClube().some(x=>epocaDoAno(x[0])===ep)?el('button',{type:'button',className:'icone partilhar',title:'Resumo da época',ariaLabel:'Resumo da época',onclick:()=>abrirResumo(+ep.slice(0,4))},icone('partilhar')):el('small',{textContent:`Época ${ep}`})),
    el('div',{className:'cartas-p'},...feitas));
}
const desenhoBloco={lesao:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',alerta:'<path d="M12 2.5 23 21.5H1z"/><path class="ponto" d="M12 9v6M12 18.400v.200"/>'};
// Um bloco: cada jogador ou aviso é uma página que se puxa para o lado; tocar em qualquer sítio leva sempre à lista do bloco
function bloco(tipo,href,nome,vazio_,itens){
  const i=el('a',{className:'bloco-lado',href});i.setAttribute('aria-label',`${nome}: ${itens.length}`);if(href==='#alertas')i.dataset.destino='alertas';
  i.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${desenhoBloco[tipo]}</svg>`;i.append(el('b',{textContent:String(itens.length)}));
  const pagina=x=>x.j?el('a',{className:'bloco-j',href},retrato({...x.j,id:''},fotos.get(x.j.id)),el('span',{},el('strong',{textContent:curtoNome(x.j)}),el('small',{textContent:x.d})))
    :el('a',{className:'bloco-j aviso',href:x.href||href},el('span',{},el('strong',{textContent:x.t}),el('small',{textContent:x.d})));
  return el('div',{className:'capa-bloco b-'+tipo},el('div',{className:'bloco-fila'},...itens.length?itens.map(pagina):[el('a',{className:'bloco-vazio',href,textContent:vazio_})]),i);
}
function quantoFalta(j){
  const v=lesaoDe(j)?.volta;if(!v)return'lesionado';
  const d=Math.round((Date.parse(v)-Date.parse(ultimaData))/864e5),s=Math.round(d/7);
  return d<=0?'a voltar':d<7?d===1?'1 dia':d+' dias':s===1?'1 semana':s+' semanas';
}
// o menu das lesões: todos os lesionados do plantel, primeiro a Equipa A, e cada um abre a sua carta
function abrirLesoes(){
  const d=janela('Lesionados','folha-lesoes'),l=plantelAtual().filter(lesionado).sort((a,b)=>(lesaoDe(a)?.volta||'9').localeCompare(lesaoDe(b)?.volta||'9'));
  const grupo=(t,js)=>js.length>0&&[el('h3',{textContent:t}),el('ul',{},...js.map(j=>el('li',{},el('a',{className:'lesao-l',href:'#j/'+j.id,onclick:()=>d.close()},retrato({...j,id:''},fotos.get(j.id)),
    el('span',{},el('strong',{textContent:curtoNome(j)}),el('small',{textContent:textoLesao(j)||'Lesionado'}))))))];
  const a=l.filter(j=>equipaDe(j).g==='Equipa A'),resto=l.filter(j=>equipaDe(j).g!=='Equipa A');
  d.append(el('h2',{textContent:'Lesionados'}),...[l.length===0&&vazio('Sem lesionados'),grupo('Equipa A',a),grupo('Outras equipas',resto)].flat().filter(Boolean),el('div',{className:'accoes'},fechar(d)));
  abrirJanela(d);
}
const motivoCurto={lesao:'Lesionado',contrato:'Contrato',promessa:'Prometido',salario:'Salário',minutos:'Minutos'};
function blocos(gente){
  const volta=j=>lesaoDe(j)?.volta||'';
  const feridos=plantelAtual().filter(j=>equipaDe(j).g==='Equipa A'&&lesionado(j)).sort((a,b)=>volta(b).localeCompare(volta(a)));
  const peso=g=>Math.max(...g.map(a=>a.urg));
  const ordem=[...gente].sort((a,b)=>peso(b)-peso(a)||soMinutos(a)-soMinutos(b));
  const de=g=>({j:g[0].j,d:motivoCurto[g[0].k]||tiposAlerta[g[0].k][2]});
  // primeiro os urgentes, depois os avisos do clube, depois o resto
  const lesoes=bloco('lesao','#hoje','Lesionados','Sem lesionados',feridos.map(j=>({j,d:quantoFalta(j)})));
  lesoes.onclick=e=>{if(e.target.closest('a')){e.preventDefault();abrirLesoes()}};
  return el('div',{className:'capa-blocos'},lesoes,
    bloco('alerta','#alertas','Alertas','Sem alertas',[...ordem.filter(g=>peso(g)>1).map(de),...agora(),...ordem.filter(g=>peso(g)<=1).map(de)]));
}
function paginaHoje(){
  const v=$('vHoje');if(!jogadores.size){$('faixaClube').hidden=true;v.replaceChildren(el('section',{},el('h2',{textContent:'Falta o plantel'}),vazio('Os registos que já tens ficam guardados. Traz o teu clube para veres o resto.'),comecar()));return caberCapa()}
  const gente=porJogador(alertas().filter(a=>!adiado(a)));
  const destaques=emDestaque();
  v.replaceChildren(...[boasVindas(),capaTopo(destaques),atalhosCapa(),destaques,blocos(gente)].filter(Boolean));
  if(chegada)$('faixaClube').hidden=true;else faixaClube(gente);
  caberCapa();capaDepois();
}
// No computador o Clube não tem submenu: a faixa conta o que há e leva a Por tratar e a O que mudou
function faixaClube(gente){
  const f=$('faixaClube'),n=[],item=(href,quem,que)=>n.push([href,quem,que]),ficha=j=>'#j/'+encodeURIComponent(j.id);
  const vistos=new Set();
  for(const j of plantelAtual().filter(j=>equipaDe(j).g==='Equipa A'&&lesionado(j)))vistos.add(j.id),item(ficha(j),curtoNome(j),lesaoDe(j)?.volta?'lesionado, '+quantoFalta(j):'lesionado');
  for(const g of gente.filter(g=>Math.max(...g.map(a=>a.urg))>1&&!vistos.has(g[0].j.id)).slice(0,8))item('#alertas',curtoNome(g[0].j),(motivoCurto[g[0].k]||tiposAlerta[g[0].k][2]).toLowerCase());
  for(const j of plantelAtual()){const q=conquistas(j),falta=q.seguinte?q.seguinte[2]-q.jogos:0;if(q.jogos>0&&falta>0&&falta<=10)item(ficha(j),curtoNome(j),`a ${falta===1?'1 jogo':falta+' jogos'} dos ${q.seguinte[2]}`)}
  for(const[t,tem,compara]of tiposMudanca){const m=mudancas(tem,compara);if(m.comPar&&m.l.length)item('#mudancas',t,m.l.length===1?'1 mudança':m.l.length+' mudanças')}
  if(!n.length)item('#mudancas','Sem novidades','aparecem com a próxima importação');
  // duas cópias seguidas para a volta não ter emendas; poucas notícias repetem-se até encherem a faixa
  const cheia=Array.from({length:Math.ceil(10/n.length)},()=>n).flat();
  const fila=copia=>el('ul',{ariaHidden:copia?'true':null},...cheia.map(([href,quem,que],i)=>el('li',{},el('a',{href,tabIndex:copia||i>=n.length?-1:0},el('b',{textContent:quem}),el('small',{textContent:que})))));
  const pista=el('div',{},fila(),fila(true));pista.style.setProperty('--dura',cheia.length*5+'s');
  f.replaceChildren(el('a',{href:'#alertas',textContent:`Por tratar (${gente.length+agora().length})`}),pista,el('a',{href:'#mudancas',textContent:'O que mudou ›'}));
  f.hidden=false;
}
// A capa cabe sempre num ecrã e acaba nos blocos (no computador, na margem): aperta-se primeiro e só depois encolhe (ou cresce)
let zoomCapa=null,capaVista='';
const medidasDaCapa=()=>{const r=$('vHoje').getBoundingClientRect();return[r.top+scrollY,r.width,r.height,innerWidth,innerHeight,document.querySelector('nav').offsetHeight].join()};
function caberCapa(){
  const v=$('vHoje');v.style.zoom='';v.style.height='';v.classList.remove('justa','dupla');
  if(v.hidden||!v.offsetParent)return;
  const grande=matchMedia('(min-width:1000px)').matches,baixo=grande?14:document.querySelector('nav').offsetHeight+6;
  const livre=innerHeight-(v.getBoundingClientRect().top+scrollY)-baixo,alto=()=>v.getBoundingClientRect().height;
  // no computador enche a altura; só encolhe quando não cabe
  if(grande){
    const cabe=z=>{v.style.zoom=z;v.style.height=livre/z+'px';return v.scrollHeight<=v.clientHeight+1&&[...v.querySelectorAll(':scope>.topo-hoje,:scope>.destaques-h')].every(x=>x.scrollHeight<=x.clientHeight+1)};
    if(cabe(1))return;
    let de=.5,ate=1;for(let i=0;i<7;i++){const z=(de+ate)/2;if(cabe(z))de=z;else ate=z}
    cabe(de);return;
  }
  if(innerWidth>innerHeight&&innerHeight<600)v.classList.add('dupla');
  if(alto()*.92>livre)v.classList.add('justa');
  // fica o maior de 256 tamanhos, entre 0,3 e 1,15. Cada medição obriga a redesenhar a capa: a altura medida
  // diz logo onde procurar a seguir, e chegam três ou quatro em vez de oito
  const zoom=i=>.3+i*.85/256,perto=z=>Math.floor((z-.3)*256/.85);
  let cabe=0,passa=256,z=zoomCapa??perto(livre/alto());
  for(let n=0;passa-cabe>1;n++){
    z=n>6?(cabe+passa)>>1:Math.max(cabe+1,Math.min(passa-1,z));
    v.style.zoom=zoom(z);const a=alto(),q=perto(zoom(z)*livre/a);
    if(a<=livre){cabe=z;z=Math.max(z+1,q)}else{passa=z;z=Math.min(z-1,q)}
  }
  v.style.zoom=zoom(zoomCapa=cabe);
  capaVista=medidasDaCapa();
}
addEventListener('resize',caberCapa);
// depois de pintada só se volta a ajustar se alguma medida tiver mudado (um nome encurtado, uma seta que apareceu)
const capaDepois=porFrame(()=>{if(capaVista!==medidasDaCapa())caberCapa()});
$('vHoje').addEventListener('load',capaDepois,true);
function paginaMudancas(){destaques();$('corpoMudancas').replaceChildren(...[seccaoContinuidade(),oQueMudou(),historicoImportacoes()].filter(Boolean))}


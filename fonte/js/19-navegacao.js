/* ---------- Navegação (o botão "voltar" do telemóvel funciona) ---------- */
// O esqueleto da app: [menu, nome, [[endereço, nome], ...]]. Um ecrã novo entra aqui, e a barra, o submenu e o "voltar" seguem-no
const menus=[
  ['hoje','Clube',[['hoje','Resumo'],['alertas','Por tratar'],['mudancas','O que mudou']]],
  ['plantel','Plantel',[['plantel','Jogadores'],['onze','Campo'],['estatisticas','Época']]],
  ['colecao','Coleção',[['estante','Álbuns'],['cartas','Cartas'],['stamps','Livro de Selos'],['molduras','Molduras'],['edicoes','Edições']]],
  ['financas','Finanças',[['financas','Resumo'],['salarios','Plantel e contratos'],['transferencias','Mercado']]],
  ['legado','Legado',[['epocas','Histórico'],['lendas','Lendas'],['recordes','Recordes']]],
  ['dados','Dados',[['dados','Atualizar'],['copias','Cópias']]],
  ['definicoes','Definições',[['definicoes','Definições']]]
];
// Um aviso leva até onde se resolve: cada sítio que lá conduz diz o destino (data-destino) e mostra o mesmo número, "!" ou ponto
const avisosMenu={};
function pintarAvisos(){for(const e of document.querySelectorAll('[data-destino]')){const t=avisosMenu[e.dataset.destino];if(t===undefined)delete e.dataset.aviso;else e.dataset.aviso=t}}
function porAviso(destino,t){if(t===undefined)delete avisosMenu[destino];else avisosMenu[destino]=String(t);pintarAvisos()}
const filaDe=(m,aberto)=>{const f=botoes(m[2],aberto,x=>{location.hash='#'+x},'Submenu de '+m[1]);f.className='filtros camadas vistas-p';[...f.children].forEach((b,i)=>b.dataset.destino=m[2][i][0]);return f};
// no telemóvel o Plantel não tem dois níveis: uma linha só com os cinco ecrãs (os Reforços abrem-se no Onze)
const ecrasPlantel=[['plantel','Jogadores'],['onze','Onze'],['estatisticas',EM_INGLES?'Stats':'Estatísticas'],['classificacao','Liga'],['jogos',EM_INGLES?'Matches':'Jogos']];
function filaPlantel(vista){
  const aqui=abaDe(vista),actual=ecrasPlantel.some(s=>s[0]===aqui)?aqui:'plantel';
  const f=botoes(ecrasPlantel,actual,x=>{location.hash='#'+x},'Submenu de Plantel');
  f.className='filtros camadas vistas-p seis';[...f.children].forEach((b,i)=>b.dataset.destino=ecrasPlantel[i][0]);return f;
}
function pintarAbas(vista){
  const fila=!(menuDe(vista)?.[0]==='plantel'&&!deLado.matches)&&abasDe(vista);$('abasPlano').hidden=!fila;$('abasPlano').className=fila?'separadores':'';
  if(fila)$('abasPlano').replaceChildren(...fila.map(([v,nome])=>el('button',{type:'button',role:'tab',textContent:nome,ariaSelected:String(v===abaDe(vista)),onclick:()=>{location.hash='#'+v}})));
}
// ecrãs que se abrem a partir de um submenu, e endereços de versões anteriores
// Um submenu pode juntar vários ecrãs: a fila por baixo escolhe entre eles
// ("Jogos" sozinho já quer dizer jogos feitos por um jogador, e em inglês é outra palavra)
const abas=[[['estatisticas','Estatísticas'],['classificacao','Classificação'],['jogos',EM_INGLES?'Matches':'Jogos']],[['epocas','Épocas'],['museu','Museu']],[['lendas','Hall of Fame'],['onzeh','Onze'],['antigos','Antigos'],['goat','GOAT']]];
// o Plano das próximas épocas e os Reforços abrem-se dentro do Onze
const abaDe=v=>v==='planeamento'||v==='reforcos'?'onze':v;
const abasDe=v=>abas.find(g=>g.some(a=>a[0]===abaDe(v)));
const filhos={comparar:['plantel','Comparar'],criterios:['plantel','Critérios'],formacao:['plantel','Formação'],onze:['onze','Onze'],planeamento:['onze','Planeamento'],reforcos:['onze','Reforços'],estatisticas:['estatisticas','Estatísticas'],classificacao:['estatisticas','Classificação'],jogos:['estatisticas','Jogos'],museu:['epocas','Museu'],goat:['lendas','GOAT'],onzeh:['lendas','Onze histórico'],antigos:['lendas','Antigos jogadores'],gloria:['gloria','A Caminhada'],simulador:['transferencias','Simulador']},antigosEnderecos={clube:'epocas',contratos:'salarios',evolucao:'financas',procurar:'reforcos',alvos:'reforcos',plano:'planeamento',calendario:'jogos',resultados:'jogos'};
// um endereço antigo que hoje é uma parte de outro ecrã leva até essa parte
const ancoras={alvos:'vAlvos',procurar:'vAlvos',resultados:'vResultados'};
const maiusculaId=t=>'v'+t[0].toUpperCase()+t.slice(1);
const menuDe=v=>menus.find(m=>m[2].some(s=>s[0]===(filhos[v]?.[0]||v)));
const nomeVista=v=>filhos[v]?.[1]||(m=>{const s=m?.[2].find(s=>s[0]===v);return!s?'Jogadores':s[1]==='Resumo'?m[1]:s[1]})(menuDe(v));
// vários submenus partilham a mesma caixa, que é a do menu
const caixaDe=v=>v==='gloria'?'vLegado':v==='definicoes'?'vDados':v!=='simulador'&&['financas','legado','dados'].includes(menuDe(v)?.[0])?maiusculaId(menuDe(v)[0]):maiusculaId(v);
const pintores={estante:paginaEstante,cartas:paginaCartas,stamps:paginaStamps,molduras:paginaMolduras,edicoes:paginaEdicoes,conquistas:paginaConquistas,treinador:paginaTreinador,hoje:paginaHoje,alertas:paginaAlertas,mudancas:paginaMudancas,plantel,onze:paginaOnze,estatisticas:paginaEstatisticas,formacao:paginaFormacao,classificacao:paginaClassificacao,jogos:paginaJogos,planeamento:paginaPlaneamento,reforcos(){paginaReforcos();paginaAlvos()},simulador:paginaSimulador,
  financas,salarios:financas,transferencias:financas,epocas:legado,lendas:legado,museu:legado,recordes:legado,goat:legado,onzeh:legado,antigos:legado,gloria:paginaGloria,comparar:comparacao,criterios:()=>paginaCriterios(),dados:foraDaUltima,copias(){},definicoes(){definirNomes();definirLimites();definirAtributos();definirEstrelas()}};
let rolagem=0,atual='plantel',navegou=false,dePerfil,idPerfil;
// no computador os menus estão de pé: o submenu abre por baixo do que está escolhido
const deLado=matchMedia('(min-width:1000px)');
// Cada menu tem uma seta: aberto à mão fica aberto, mesmo depois de se ir a outro. Sem escolha, abre só o do ecrã
const chaveAbertos='fmhub.menusAbertos';
let abertos={},menuAtual,menuPintado;try{abertos=JSON.parse(localStorage.getItem(chaveAbertos))||{}}catch{}
const estaAberto=id=>abertos[id]??id===menuAtual;
const ligacaoDe=m=>$(maiusculaId(m[0]).replace('v','nav'));
for(const m of menus){
  const a=ligacaoDe(m);if(a.parentElement.tagName!=='NAV'||m[2].length<2)continue;
  const seta=el('button',{type:'button',className:'seta-menu',ariaLabel:'Submenu de '+m[1]});
  seta.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  seta.dataset.menu=m[0];
  seta.onclick=()=>{abertos[m[0]]=!estaAberto(m[0]);try{localStorage.setItem(chaveAbertos,JSON.stringify(abertos))}catch{}arrumarSubmenu()};
  a.after(seta);
}
function arrumarSubmenu(){
  const s=$('submenu'),barra=document.querySelector('nav'),a=barra.querySelector('a[aria-current]');
  for(const x of barra.querySelectorAll('.sub-aberto'))x.remove();
  for(const m of menus){
    const seta=barra.querySelector(`.seta-menu[data-menu="${m[0]}"]`);if(!seta)continue;
    const aberto=estaAberto(m[0]);seta.ariaExpanded=String(aberto);
    if(deLado.matches&&aberto&&m[0]!==menuAtual&&m[0]!=='hoje')seta.after(el('div',{className:'sub-aberto'},filaDe(m,'')));
  }
  if(deLado.matches&&a){const depois=a.nextElementSibling?.classList.contains('seta-menu')?a.nextElementSibling:a;if(s.previousElementSibling!==depois)depois.after(s)}else if(s.parentElement===barra)barra.after(s);
  s.hidden=!menuPintado||(deLado.matches&&menuAtual==='hoje')||menus.find(m=>m[0]===menuAtual)?.[2].length<2||!!(deLado.matches&&a&&!estaAberto(menuAtual));
  pintarAvisos();
}
deLado.addEventListener('change',()=>{if(atual!=='perfil'){pintarMenus(atual);pintarAbas(atual)}else arrumarSubmenu()});
function pintarMenus(vista){
  const menu=vista==='perfil'?menus[1]:menuDe(vista),aberto=filhos[vista]?.[0]||vista;
  if(menu)document.body.dataset.menu=menu[0];else delete document.body.dataset.menu;
  for(const m of menus){
    const a=$(maiusculaId(m[0]).replace('v','nav')),aqui=m===menu;a.toggleAttribute('aria-current',aqui);
    // cada menu reabre no submenu onde ficou; tocar no que já está aberto volta ao primeiro
    if(aqui&&vista!=='perfil')m.ultimo=aberto;a.href='#'+(aqui&&vista!=='perfil'?m[2][0][0]:m[0]!=='colecao'&&m.ultimo||m[2][0][0]);
  }
  // entrar num menu volta a mostrar o submenu, mesmo que se tivesse fechado
  if(menu&&menu[0]!==menuAtual&&abertos[menu[0]]===false)delete abertos[menu[0]];
  menuAtual=menu?.[0];menuPintado=!!menu&&vista!=='perfil';
  if(menu)$('submenu').replaceChildren(menu[0]==='plantel'&&!deLado.matches?filaPlantel(vista):filaDe(menu,aberto));
  arrumarSubmenu();
  // no telemóvel o separador escolhido pode ficar fora do ecrã: vai para o meio da fila
  if(menu)requestAnimationFrame(()=>{const b=$('submenu').querySelector('[aria-pressed=true]'),f=b?.parentElement;if(f){const r=b.getBoundingClientRect(),c=f.getBoundingClientRect();f.scrollLeft+=r.left+r.width/2-c.left-c.width/2}});
}
// Um ecrã que não abre não leva os outros atrás: primeiro tira-se o que estiver estragado; se não for disso, diz-se
function ecraFalhou(e,caixa){
  if(!aMostrar)return mostrar(); // procura o que esteja estragado e volta a pintar este ecrã
  caixa.replaceChildren(el('section',{className:'arranque',role:'alert'},el('h2',{textContent:'Não consegui abrir este ecrã'}),el('p',{textContent:'Os teus dados continuam guardados e os outros ecrãs funcionam.'}),
    el('div',{className:'accoes'},el('button',{type:'button',textContent:'Ir para o Clube',onclick:()=>{location.hash='#hoje'}}),el('button',{type:'button',className:'sec',textContent:'Guardar uma cópia',onclick:()=>$('exportar').click()}))));
  reportError(e); // fica na consola do navegador, e os testes dão por ele
}
function navegar(){
  document.body.classList.toggle('inicio',noInicio());
  const m=location.hash.match(/^#j\/([^/]+)(?:\/(.+))?$/),j=m&&jogadores.get(decodeURIComponent(m[1])),pedido=location.hash.slice(1).replace(/^gloria\/.*/,'gloria'),h=antigosEnderecos[pedido]||pedido;
  const vista=noInicio()?'inicio':j?'perfil':Object.hasOwn(pintores,h)?h:'plantel';
  if(atual==='plantel'&&vista!=='plantel')rolagem=scrollY;
  if(vista==='perfil'){
    const de=history.state?.de||(!navegou||atual==='inicio'?{vista:'plantel',passos:0}:atual==='perfil'?{vista:dePerfil.vista,passos:dePerfil.passos&&dePerfil.passos+1}:{vista:atual,passos:1});
    if(!history.state?.de)history.replaceState({...history.state,de},'');
    dePerfil=de;
    const aba=m[2]&&['Geral','Posições','Atributos','Desempenho','Carreira','Ficha'].find(n=>simples(n)===m[2]);if(aba)Object.assign(abaPerfil,{id:j.id,nome:aba});
  }
  if(atual==='hoje'&&vista!=='hoje')fimChegada();
  if(vista!==atual&&['dados','copias','definicoes'].includes(vista)&&$('msgCopia').classList.contains('ok'))$('msgCopia').textContent='';
  // o "voltar" do telemóvel muda de ecrã com o tutorial aberto: não fica por cima do outro
  if(vista!==atual)document.querySelector('dialog.tutorial')?.close();
  // a Caminhada e o GOAT anunciam-se ao abrir
  if(vista!==atual&&(vista==='gloria'||vista==='goat'))tocarSom(vista);
  navegou=true;document.body.dataset.vista=vista;pintarMenus(vista);
  pintarAbas(vista);fecharCaixas();
  $('vPerfil').hidden=vista!=='perfil';
  const caixa=vista in pintores&&caixaDe(vista);
  for(const v of Object.keys(pintores))$(caixaDe(v)).hidden=caixaDe(v)!==caixa;
  for(const s of document.querySelectorAll('#vDados>[data-sub]'))s.classList.toggle('fora',s.dataset.sub!==vista);
  document.querySelector('dialog.escolha')?.close();if(vista!==atual||j&&j.id!==idPerfil)document.querySelector('dialog.mostra')?.close();
  try{if(j)perfil(j);else $('vPerfil').replaceChildren();pintores[vista]?.(vista)}
  catch(e){if(aExperimentar)throw e;ecraFalhou(e,caixa?$(caixa):$('vPerfil'))}
  pintarAvisos();
  esconderBalao();
  if(vista!==atual||j&&j.id!==idPerfil)$('lateral').togglePopover(false); // voltar a pintar o mesmo ecrã não fecha o menu
  if(vista!==atual||j&&j.id!==idPerfil)scrollTo(0,vista==='plantel'?rolagem:0);
  atual=vista;idPerfil=j?.id;
  setTimeout(avisarWrapped);
}
addEventListener('hashchange',()=>{navegar();const p=ancoras[location.hash.slice(1)];if(p==='vAlvos')$('vReforcos').classList.add('com-alvos');if(p)requestAnimationFrame(()=>$(p).scrollIntoView())});
// abre os Alvos já com os filtros escolhidos, mesmo que o endereço seja o mesmo
const verAlvos=()=>{if(location.hash==='#alvos')dispatchEvent(new HashChangeEvent('hashchange'));else location.hash='#alvos'};
/* ---------- Menu lateral: perfil, dados, definições e modo claro ---------- */
const lateral=$('lateral');
$('abrirMenu').addEventListener('click',()=>{for(const a of lateral.querySelectorAll('a'))a.toggleAttribute('aria-current',a.getAttribute('href')===location.hash||menuAtual===menuDe(a.hash.slice(1))?.[0]&&!!menuAtual)});
// abre e fecha sozinho (toque fora e Esc); fecha também no botão e ao escolher um destino
lateral.addEventListener('click',e=>{if(e.target.closest('#fecharMenu,a'))lateral.togglePopover(false)});

/* ---------- Deslizar para o lado: o separador seguinte ou o anterior ---------- */
const entrar=(e,passo)=>{e.classList.remove('entra-d','entra-e');void e.offsetWidth;e.classList.add(passo>0?'entra-d':'entra-e')};
// Todas as filas que andam para o lado ganham setas; a barra de informações não, porque já anda sozinha
// a altura do topo muda com o tema sazonal; os separadores do computador prendem-se por baixo dele
new ResizeObserver(([e])=>document.documentElement.style.setProperty('--alto-topo',e.target.offsetHeight+'px')).observe(document.querySelector('body>.topo'));
addEventListener('scroll',()=>document.body.classList.toggle('rolado',scrollY>8),{passive:true});
const filas='.feitos,.fama,.mini-lista,.separadores,.filtros.fila,#quem .filtros,#submenu .vistas-p,.rolar';
// o esbatido das setas tem a cor do fundo da fila, que muda com o tema
const fundoDe=fila=>{const e=getComputedStyle(fila);return{cor:e.backgroundColor,position:e.position,top:e.top,zIndex:e.zIndex}};
const esbater=(caixa,cor)=>caixa.style.setProperty('--fade',cor==='rgba(0, 0, 0, 0)'?'var(--painel)':cor);
function corDoEsbatido(caixa,fila){esbater(caixa,fundoDe(fila).cor)}
function comSetas(fila,fundo){
  fila.comSetas=true;
  const caixa=el('div',{className:'fila-caixa'});
  esbater(caixa,fundo.cor);
  // a barra de separadores fica presa no topo: passa a ser a caixa a prender-se
  if(fundo.position==='sticky'){Object.assign(caixa.style,{position:'sticky',top:fundo.top,zIndex:fundo.zIndex});fila.style.position='static'}
  const seta=(lado,sinal,t,nome)=>el('button',{type:'button',className:'seta-fila '+lado,textContent:t,ariaLabel:nome,tabIndex:-1,hidden:true,onclick:()=>fila.scrollBy({left:sinal*fila.clientWidth*.7,behavior:'smooth'})});
  const e=seta('e',-1,'‹','Ver os anteriores'),d=seta('d',1,'›','Ver os seguintes');
  fila.replaceWith(caixa);caixa.append(fila,e,d);
  const ver=()=>{e.hidden=fila.scrollLeft<=8;d.hidden=fila.scrollLeft+fila.clientWidth>=fila.scrollWidth-8;caixa.classList.toggle('ha-antes',!e.hidden);caixa.classList.toggle('ha-mais',!d.hidden)};
  fila.addEventListener('scroll',ver,{passive:true});new ResizeObserver(ver).observe(fila);
}
// primeiro lêem-se todas as filas e só depois se mexe nelas: alternar obrigava a recalcular o ecrã por cada uma
new MutationObserver(()=>{const novas=[...document.querySelectorAll(filas)].filter(f=>!f.comSetas).map(f=>[f,fundoDe(f)]);for(const[f,fundo]of novas)comSetas(f,fundo)}).observe(document.body,{childList:true,subtree:true});
function deslizar(passo){
  // na Glória o dedo percorre os jogadores que segues
  if(atual==='gloria'){
    if(location.hash.startsWith('#gloria/'))return trocarGloria(passo);
    // na estrada, o GOAT está ao lado
    if(passo<0)return;
    addEventListener('hashchange',()=>entrar($('vLegado'),passo),{once:true});location.hash='#goat';return;
  }
  // as abas de um submenu contam como ecrãs seguidos
  const subs=menuDe(atual)?.[2].flatMap(s=>abasDe(s[0])?.map(a=>a[0])||s[0])||[],i=subs.indexOf(abaDe(atual));
  if(i<0)return[...document.querySelectorAll('.separadores')].find(b=>b.offsetParent)?.deslizar?.(passo);
  if(atual==='molduras'&&trocarProva(passo))return;
  if(atual==='stamps'&&virarPagina(passo))return;
  if(atual==='edicoes'&&trocarEdicao(passo))return;
  if(atual==='cartas'&&virarAlbum(passo))return;
  const v=subs[i+passo];if(!v)return;
  addEventListener('hashchange',()=>entrar($(caixaDe(v)),passo),{once:true});location.hash='#'+v;
}
{
  let de=null;
  // o que já anda para o lado, ou se arrasta, fica com o gesto; as margens são do "voltar" do telemóvel
  const ocupado=e=>{for(;e&&e!==document.body;e=e.parentElement){if(e.matches('input,select,textarea,dialog,.menu,.capa-album,.pp-livro'))return true;if(e.scrollWidth>e.clientWidth+2&&/auto|scroll/.test(getComputedStyle(e).overflowX))return true}return false};
  addEventListener('touchstart',e=>{const t=e.touches[0];de=e.touches.length===1&&t.clientX>24&&t.clientX<innerWidth-24&&!ocupado(e.target)?{x:t.clientX,y:t.clientY,h:e.timeStamp}:null},{passive:true});
  addEventListener('touchcancel',()=>{de=null});
  addEventListener('touchend',e=>{
    if(!de||e.touches.length)return;
    const t=e.changedTouches[0],dx=t.clientX-de.x,dy=t.clientY-de.y,rapido=e.timeStamp-de.h<800;de=null;
    if(rapido&&Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy)&&!String(getSelection()))deslizar(dx<0?1:-1);
  },{passive:true});
}

// Botões de posição iguais em todos os menus de jogadores
const chipsArea=(actual,escolher,rotulo='Área do campo')=>botoes([['','Todas'],...areas.map(a=>[a,siglas[a]])],actual,escolher,rotulo);
// A última escolha de cada menu fica neste aparelho, fora dos dados e da cópia. O texto escrito não se guarda
const chaveEscolhas='fmhub.escolhas';
try{
  const g=JSON.parse(localStorage.getItem(chaveEscolhas))||{};
  if(g.setor!==undefined)setor=g.setor;if(g.equipas)equipasSel=g.equipas;if(g.inverter)inverter=true;
  Object.assign(est,g.est);Object.assign(ordemAntigos,g.antigos);Object.assign(proc,g.proc);
  if(g.alvos)[,alvosArea,alvosPos,alvosLista,alvosOrdem]=g.alvos;
  if(g.disp)[areaDisp,equipasDisp]=g.disp;
  if(g.comparar!==undefined)compArea=g.comparar;
  setTimeout(()=>{if(g.ordem&&[...$('ordem').options].some(o=>o.value===g.ordem))$('ordem').value=g.ordem});
}catch{}
function guardarEscolhas(){
  try{localStorage.setItem(chaveEscolhas,JSON.stringify({setor,equipas:equipasSel,ordem:$('ordem').value,inverter,est:{equipas:est.equipas,setor:est.setor,juntar:est.juntar,ordem:est.ordem},antigos:{k:ordemAntigos.k,area:ordemAntigos.area},proc:{pos:proc.pos,equipas:proc.equipas},alvos:['',alvosArea,alvosPos,alvosLista,alvosOrdem],disp:[areaDisp,equipasDisp],comparar:compArea}))}catch{}
}
for(const e of['click','change'])addEventListener(e,guardarEscolhas);
// Escuro ou claro: preferência deste aparelho, fora dos dados e da cópia
function pintarTema(t){
  document.documentElement.dataset.tema=t;document.querySelector('meta[name=theme-color]').content=t==='claro'?'#c5e9e3':'#22324a';
  for(const b of document.querySelectorAll('.tema-alt'))b.setAttribute('aria-checked',String(t==='claro'));
  $('rotuloTema').textContent=t==='claro'?'Tema escuro':'Tema claro'; // diz o tema que não está posto
  for(const c of document.querySelectorAll('.fila-caixa'))corDoEsbatido(c,c.firstElementChild);
}
// Poupança de bateria: fica no modo escuro (sem esquecer o claro escolhido) e os temas sazonais param
let poupanca=false;try{poupanca=localStorage.getItem('fmhub.poupanca')==='1'}catch{}
function temaClaro(){try{return !poupanca&&localStorage.getItem('fmhub.tema')==='claro'}catch{return false}}
function porPoupanca(v){
  poupanca=v;try{localStorage.setItem('fmhub.poupanca',v?'1':'0')}catch{}
  $('poupanca').setAttribute('aria-checked',String(v));
}
$('poupanca').setAttribute('aria-checked',String(poupanca));
$('poupanca').onclick=()=>{porPoupanca(!poupanca);pintarTema(temaClaro()?'claro':'escuro');modoDinamico()};
pintarTema(temaClaro()?'claro':'escuro');
for(const b of document.querySelectorAll('.tema-alt'))b.onclick=()=>{const t=b.getAttribute('aria-checked')==='true'?'escuro':'claro';if(poupanca)porPoupanca(false);pintarTema(t);try{localStorage.setItem('fmhub.tema',t)}catch{}};
let soFavoritos=false;
const chipJovens=el('button',{type:'button',textContent:'Jovens',ariaPressed:'false'});
chipJovens.onclick=()=>{soJovens=!soJovens;chipJovens.ariaPressed=String(soJovens);plantel()};
$('filtros').append(...['','GR','Defesas','Médios','Avançados'].map(s=>{
  const b=el('button',{type:'button',textContent:siglas[s]||'Todas',ariaPressed:String(s===setor)});
  if(s)b.dataset.area=areas.indexOf(s);
  b.onclick=()=>{
    setor=s;
    for(const x of $('filtros').children)if(x!==chipJovens)x.ariaPressed=String(x===b);
    plantel();
  };
  return b;
}),chipJovens);
$('ordem').append(
  new Option('Área do campo','area'),new Option('Nome','nome'),new Option('Idade','idade'),new Option('Valor estimado','valor'),new Option('Capacidade (perfis)','cap'),new Option('Evolução','evo'),new Option('Salário','salario'),new Option('Fim de contrato','expira'),
  el('optgroup',{label:'Estatísticas'},...metricas.map(m=>new Option(m.n,'s:'+m.k))),
  ...grupos.map(([titulo,l])=>el('optgroup',{label:titulo},...l.map(([abr,nome])=>new Option(nome,'a:'+abr)))));
$('pesquisa').oninput=plantel;
$('soFavoritos').append(icone('estrela'));
$('soFavoritos').onclick=()=>{soFavoritos=!soFavoritos;plantel()};
function procurarTopo(){
  const q=simples($('buscaTopo').value.trim()),caixa=$('achados');caixa.hidden=!q;if(!q)return;
  // quem começa pelo que se escreveu aparece primeiro
  const l=[...jogadores.values()].map(j=>({j,n:simples(nomeDe(j))})).filter(x=>x.n.includes(q)).sort((a,b)=>(b.n.startsWith(q))-(a.n.startsWith(q))||a.n.localeCompare(b.n)).slice(0,6);
  caixa.replaceChildren(...l.length?l.map(({j})=>el('a',{href:'#j/'+encodeURIComponent(j.id),onclick:fecharBusca},retrato(j,fotos.get(j.id)),el('span',{},curtoNome(j),el('small',{textContent:[j.campos['Posição'],nomeGrupo(equipaDe(j).g)].filter(Boolean).join(' · ')})))):[el('p',{textContent:'Ninguém com esse nome.'})]);
}
function fecharBusca(){$('buscaTopo').value='';$('achados').hidden=true;$('buscaTopo').blur()}
$('buscaTopo').oninput=procurarTopo;
$('buscaTopo').onkeydown=e=>{if(e.key==='Escape')fecharBusca();if(e.key==='Enter')$('achados').querySelector('a')?.click()};
addEventListener('hashchange',fecharBusca);
document.addEventListener('pointerdown',e=>{if(!$('busca').contains(e.target))$('achados').hidden=true});
$('ordem').onchange=()=>{inverter=false;plantel()};
// Cartões ou lista: preferência deste telemóvel, fora da base de dados e da cópia
let emLista=false;try{emLista=localStorage.getItem('fmhub.lista')==='1'}catch{}
const pintarDisposicao=()=>{const b=$('disposicao');b.replaceChildren(icone(emLista?'grelha':'linhas'));b.title=b.ariaLabel=emLista?'Ver em cartas':'Ver em lista'};
pintarDisposicao();
$('abrirFiltros').append(icone('afinar'));
$('abrirFiltros').onclick=()=>{const f=$('maisFiltros');f.hidden=!f.hidden;$('abrirFiltros').ariaExpanded=String(!f.hidden);
  // fechar o painel apaga a pesquisa, para não ficar um filtro escondido
  if(f.hidden&&$('pesquisa').value){$('pesquisa').value='';plantel()}};
$('disposicao').onclick=()=>{emLista=!emLista;try{localStorage.setItem('fmhub.lista',emLista?'1':'0')}catch{}pintarDisposicao();plantel()};
$('sentido').onclick=()=>{inverter=!inverter;plantel()};

// Vários ficheiros: cada um pode ter a sua data (por omissão, a de cima)
$('ficheiro').onchange=()=>{
  const fs=[...$('ficheiro').files];
  $('msg').textContent='';
  $('porFicheiro').replaceChildren(...fs.length>1?fs.map(f=>el('label',{},f.name,el('input',{type:'date',value:$('data').value}))):[]);
};
$('data').onchange=()=>{for(const i of $('porFicheiro').querySelectorAll('input'))i.value=$('data').value};
$('carreiraNova').onclick=carreiraNova;
$('importar').onclick=async()=>{
  const fs=[...$('ficheiro').files],msg=$('msg'),botao=$('importar');
  const datas=[...$('porFicheiro').querySelectorAll('input')].map(i=>i.value);
  const dataDe=i=>fs.length>1?datas[i]:$('data').value;
  msg.className='resultado mau';
  if(!db)return msg.textContent='Este navegador não deixa guardar dados.';
  if(!fs.length)return msg.textContent='Escolhe pelo menos um ficheiro HTML.';
  if(fs.some((f,i)=>!dataDe(i)))return msg.textContent='Indica a data no jogo'+(fs.length>1?' de cada ficheiro.':'.');
  botao.disabled=true;let onde;
  try{
    // lê tudo antes de gravar: se um ficheiro falhar, não se grava nenhum
    const lidos=[];
    for(const[i,f]of fs.entries()){
      try{
        conhecerFicheiro(f);verTamanho(f,'html');const l=lerExportacao(await f.text());
        if(!l.jogadores.size)throw new Error('Não encontrei jogadores com ID.');
        lidos.push({...l,data:dataDe(i),nome:f.name});
      }catch(e){throw new Error((fs.length>1?f.name+': ':'')+e.message+(fs.length>1?' Não importei nenhum ficheiro.':''))}
    }
    const registos=lidos.flatMap(l=>[...l.jogadores].map(([id,campos])=>({id,data:l.data,campos})));
    onde=await escolherCarreira([],registos);if(!onde){msg.textContent='Importação cancelada.';return}
    const antigos=await todos('registos'),conhecidos=new Set(antigos.map(r=>r.id));
    const ids=new Set(lidos.flatMap(l=>[...l.jogadores.keys()])),novos=[...ids].filter(id=>!conhecidos.has(id)).length;
    const datasNovas=[...new Set(lidos.map(l=>l.data))].sort(),jaHa=datasNovas.filter(d=>antigos.some(r=>r.data===d));
    const outrasDatas=[...new Set(antigos.map(r=>r.data))],estranhas=lidos.map(l=>[l,estranheza(l.data,[...l.jogadores].map(([id,campos])=>({id,campos})),outrasDatas.filter(d=>d!==l.data))]).filter(x=>x[1])
      .map(([l,t])=>`Confirma a data${fs.length>1?' de '+l.nome:''}. ${t}`).join('\n');
    const ultimaAntes=outrasDatas.sort().at(-1);
    const avisos=[estranhas,...colunasEmFalta(new Set(lidos.flatMap(l=>[...l.colunas])),antigos)].filter(Boolean);
    if(!await perguntar(lidos.map(l=>`${fs.length>1?l.nome+': ':'Importar '}${nJogadores(l.jogadores.size)}, ${dataPt(l.data)}`).join('\n')
      +(jaHa.length?`\nJá há dados em ${jaHa.map(dataPt).join(', ')}: os valores serão atualizados.`:'')
      +(ultimaAntes&&datasNovas.at(-1)<ultimaAntes?`\nÉ anterior à última importação (${dataPt(ultimaAntes)}): entra no histórico e só completa o que falta no plantel.`:''),estranhas?'Importar mesmo assim':'Importar',vistaPrevia(previaImportacao(registos,antigos),avisos))){
      await onde.desistir();msg.textContent='Importação cancelada.';return;
    }
    const vazia=nadaGuardado();
    const antesDe=await fotografar();
    await gravar(registos);
    await mostrar();
    await guardarAnulavel(lidos.map(l=>l.nome).join(', '),antesDe);
    tocarSom('importado');
    // exportação incompleta: quem estava na data anterior e falta nesta
    const d=datasNovas.at(-1),tudo=await todos('registos'),antes=tudo.map(r=>r.data).filter(x=>x<d).sort().at(-1);
    const nesta=new Set(tudo.filter(r=>r.data===d).map(r=>r.id));
    const faltam=antes?tudo.filter(r=>r.data===antes&&!nesta.has(r.id)).map(r=>nomeDe(jogadores.get(r.id))):[];
    const semId=lidos.flatMap(l=>l.semId),repetidos=lidos.reduce((a,l)=>a+l.repetidos,0);
    msg.className='resultado '+(semId.length||faltam.length?'mau':'ok');
    msg.textContent=`${fs.length>1?`Lidos ${fs.length} ficheiros, `:'Lidos '}${nJogadores(ids.size)}: ${novos} novos, ${ids.size-novos} já existentes.`
      +(repetidos?` ${repetidos} linhas repetidas foram juntas.`:'')
      +(semId.length?` Atenção: sem ID ficaram de fora ${semId.length}: ${semId.join(', ')}.`:'')
      +(faltam.length?` Atenção: ${faltam.length} jogadores de ${dataPt(antes)} não estão em ${dataPt(d)}: ${faltam.slice(0,6).join(', ')}${faltam.length>6?'…':''}. Se vierem noutro ficheiro, importa-o com a mesma data. Ninguém foi apagado.`:'');
    await onde.acabar({onde:'msg',classe:msg.className,texto:textoPt(msg)});
    if(vazia&&!onde.mudou&&msg.className==='resultado ok')abrirNoHoje();
  }catch(e){await onde?.desistir().catch(()=>{});msg.className='resultado mau';msg.textContent=e.message}
  finally{botao.disabled=false}
};

/* ---- o interruptor dos sons, nas Definições ---- */
$('sons').setAttribute('aria-checked',String(sons));
$('sons').onclick=()=>{
  sons=!sons;try{localStorage.setItem('fmhub.sons',sons?'1':'0')}catch{}
  $('sons').setAttribute('aria-checked',String(sons));tocarSom('aceitar');
};

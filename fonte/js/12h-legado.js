/* ---------- Épocas: a linha do tempo, com quatro quadros da época escolhida ---------- */
let epocaEscolhida=0,registosAbertos=false,historialAberto=false,wrappedDaEpoca=null;
// todas as épocas de que se sabe alguma coisa: registos e carreiras dos jogadores
function epocasConhecidas(){
  const l=new Map();for(const x of historia)if((x.tipo==='epoca'||x.tipo==='trofeu')&&anoDe(x.epoca))l.set(anoDe(x.epoca),x.epoca);
  for(const[a]of epocasDoClube())if(!l.has(a))l.set(a,epocaDoAno(a));
  return[...l].sort((a,b)=>b[0]-a[0]);
}
const registosDe=a=>historia.filter(x=>anoDe(x.epoca)===a);
// a classificação que conta é a da liga (as finais perdidas também vêm como 2.º lugar)
const ligaDaEpoca=a=>{const l=registosDe(a).filter(x=>x.tipo==='epoca'&&x.lugar&&(x.tabela||['liga','divisao'].includes(formaTaca(x.nome))));
  return l.find(x=>x.tabela)||l[0]};
// o que essa época bateu face às anteriores; sem nada antes, não há recorde a bater
function recordesBatidos(a){
  const epocas=epocasDoClube(),l=epocas.find(x=>x[0]===a)?.[1]||[],antes=epocas.filter(x=>x[0]<a).flatMap(x=>x[1]),r=[];
  for(const[k,titulo,ver]of[['golos','golos'],['assist','ast'],['jogos','jogos'],['nota','nota',dec]]){
    const serve=y=>k!=='nota'||y.x.jogos>=minimoNota,m=melhorDa(l.filter(serve),k),p=melhorDa(antes.filter(serve),k);
    if(m&&p&&m.v>p.v)r.push({titulo,valor:ver?ver(m.v):m.v,quem:curtoNome(m.j)});
  }
  const x=ligaDaEpoca(a);
  if(x?.tabela){
    const ant=historia.filter(y=>y.tipo==='epoca'&&y.tabela&&anoDe(y.epoca)<a&&simples(y.nome)===simples(x.nome));
    for(const[k,titulo]of[['pontos','pontos'],['v','vitórias'],['gm','golos']])
      if(ant.length&&x.tabela[k]>Math.max(...ant.map(y=>y.tabela[k])))r.push({titulo,valor:x.tabela[k],quem:x.nome});
  }
  return r;
}
function tocavel(q,rotulo,abrir){
  Object.assign(q,{tabIndex:0,role:'button',ariaLabel:rotulo,onclick:abrir});
  q.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();abrir()}};
}
function abrirTacas(a,tacas){
  const d=el('dialog',{className:'pergunta mostra conquista',ariaLabel:'Troféus de '+epocaDoAno(a)});
  d.append(el('h2',{textContent:'Troféus de '+epocaDoAno(a)}),
    el('div',{className:'todas-tacas'},...tacas.map(t=>el('button',{type:'button',className:'peca-m',ariaLabel:`${liga(t.nome)}: ver no museu`,onclick:()=>{d.close();irAoMuseu(t.nome)}},desenhoTaca(t.nome),el('strong',{textContent:liga(t.nome)})))),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()})));
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();d.scrollTop=0;
}
function quadrosDaEpoca(a){
  const quadro=(classe,titulo,...c)=>el('div',{className:'quadro-e '+classe},el('h3',{textContent:titulo}),...c);
  // sem lugar final, a época em curso mostra o lugar de agora (não conta como título em lado nenhum)
  const agora=!ligaDaEpoca(a)&&ligaAtual&&anoDe(ligaAtual.epoca)===a;
  const x=agora?ligaAtual:ligaDaEpoca(a),tacas=registosDe(a).filter(y=>y.tipo==='trofeu').sort((a,b)=>ordemTaca(a.nome)-ordemTaca(b.nome));
  const l=epocasDoClube().find(y=>y[0]===a)?.[1]||[],re=recordesBatidos(a);
  // uma linha por número: valor, o quê e quem
  const marca=(valor,que,quem)=>el('li',{},el('b',{textContent:valor}),el('small',{textContent:que}),el('strong',{textContent:quem}));
  // nos destaques o nome abre a carta do jogador, também a de quem já saiu; o resto do quadro abre a época
  const comCarta=(li,j)=>{const b=li.lastChild;tocavel(b,'Carta de '+curtoNome(j),()=>abrirCartao(j.id,true));b.onclick=e=>{e.stopPropagation();abrirCartao(j.id,true)};
    b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();abrirCartao(j.id,true)}};b.className='abre-carta';return li};
  const destaques=[['golos','golo','golos'],['assist','ast','ast'],['jogos','jogo','jogos']].map(([k,um,varios])=>{const m=melhorDa(l,k);return m&&comCarta(marca(m.v,m.v===1?um:varios,curtoNome(m.j)),m.j)}).filter(Boolean);
  const dest=quadro('q-destaques','Destaques',destaques.length?el('ul',{},...destaques):vazio('Sem dados dos jogadores.'));
  // tocar nos destaques abre a época completa
  if(l.length)tocavel(dest,'Ver a época '+epocaDoAno(a),()=>abrirFecho(a));
  // até quatro à vista, grandes; tocar no quadro mostra todos
  const trof=quadro('q-trofeus',tacas.length>4?`Troféus (${tacas.length})`:'Troféus',tacas.length?el('div',{className:'mini-tacas n'+Math.min(tacas.length,4)},...tacas.slice(0,4).map(t=>desenhoTaca(t.nome,false,true))):vazio('Sem troféus nesta época.'));
  if(tacas.length)tocavel(trof,`Ver os troféus de ${epocaDoAno(a)}: ${tacas.map(t=>t.nome).join(', ')}`,()=>abrirTacas(a,tacas));
  return[
    quadro('q-liga','Lugar na liga',...x?[el('b',{className:'lugar-e'+(x.lugar<=3?' m'+x.lugar:''),textContent:x.lugar+'.º'}),el('small',{textContent:liga(x.nome)}),x.tabela&&el('small',{textContent:`${x.tabela.pontos} pontos`+(agora?' · em curso':'')})].filter(Boolean):[vazio('Sem classificação registada.')]),
    trof,
    dest,
    quadro('q-recordes','Recordes batidos',re.length?el('ul',{},...re.slice(0,3).map(r=>marca(r.valor,r.titulo,r.quem))):vazio('Nenhum nesta época.'),re.length>3&&el('small',{textContent:`e mais ${re.length-3}`}))];
}
// As Épocas cabem num ecrã: no computador o palco enche a altura; no telemóvel encolhe quando ela não chega
const epocasLargas=matchMedia('screen and (min-width:1000px)');
const epocasDepois=porFrame(()=>caberEpocas());
function caberEpocas(){
  const v=$('vLegado'),palco=v.querySelector('.palco-e');v.style.zoom='';
  // com os registos abertos a página volta a rolar
  if(document.body.dataset.vista!=='epocas'||!v.offsetParent||v.querySelector('.registos-epocas[open]'))return;
  const alto=()=>v.getBoundingClientRect().height;
  if(palco){
    const depois=v.getBoundingClientRect().bottom-palco.getBoundingClientRect().bottom;
    palco.style.height=Math.max(440,innerHeight-(palco.getBoundingClientRect().top+scrollY)-depois-12)+'px';
  }
  const baixo=epocasLargas.matches?12:document.querySelector('nav').offsetHeight+6;
  const livre=innerHeight-(v.getBoundingClientRect().top+scrollY)-baixo;
  if(alto()<=livre)return;
  // no telemóvel a letra não encolhe abaixo do que se lê: nos ecrãs muito pequenos a página rola um pouco
  let de=epocasLargas.matches?.3:.8,ate=1;
  for(let i=0;i<8;i++){const z=(de+ate)/2;v.style.zoom=z;if(alto()<=livre)de=z;else ate=z}
  v.style.zoom=de;
}
addEventListener('resize',caberEpocas);addEventListener('hashchange',epocasDepois);
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('registos-epocas'))caberEpocas()},true);
epocasLargas.addEventListener('change',()=>{if(document.body.dataset.vista==='epocas')legado('epocas')});
// seta num círculo, nas pontas do que anda: vê-se que há mais para os lados
function setaRoda(sentido,rotulo,andar){
  return el('button',{type:'button',className:'seta-roda '+(sentido<0?'antes':'depois'),ariaLabel:rotulo,onclick:()=>andar(sentido)},
    svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},svg('path',{d:sentido<0?'M14.5 5.5 8 12l6.5 6.5':'M9.5 5.5 16 12l-6.5 6.5'})));
}
/* ---- no computador: a linha do tempo deitada, a vitrine, o lugar na liga e os destaques em cartas ---- */
let mudarEpoca=null,rodouEm=0;
function palcoEpocas(){
  const l=epocasConhecidas();if(!l.length)return null;
  if(!l.some(x=>x[0]===epocaEscolhida))epocaEscolhida=l[0][0];
  const tacasDe=a=>registosDe(a).filter(y=>y.tipo==='trofeu').sort((a,b)=>ordemTaca(a.nome)-ordemTaca(b.nome));
  const corpo=el('div',{className:'corpo-e'}),linha=el('div',{className:'tempo-e',role:'listbox',ariaLabel:'Épocas'});
  // da mais antiga para a mais recente, como se lê
  const ordem=[...l].reverse(),anos=ordem.map(([a,nome])=>{const n=tacasDe(a).length;return el('button',{type:'button',role:'option',ariaLabel:'Época '+nome,onclick:()=>escolher(a)},
    el('small',{textContent:n?(n===1?'1 troféu':n+' troféus'):'–'}),el('b',{textContent:nome.slice(2)}))});
  linha.append(...anos);
  const anterior=setaRoda(-1,'Época anterior',d=>mudarEpoca(d)),seguinte=setaRoda(1,'Época seguinte',d=>mudarEpoca(d));
  const escolher=a=>{
    epocaEscolhida=a;
    anos.forEach((b,i)=>{const aqui=ordem[i][0]===a;b.ariaSelected=String(aqui);b.tabIndex=aqui?0:-1;if(aqui&&linha.offsetParent)linha.scrollLeft=b.offsetLeft-(linha.clientWidth-b.offsetWidth)/2});
    anterior.disabled=a===ordem[0][0];seguinte.disabled=a===ordem.at(-1)[0];
    const agora=!ligaDaEpoca(a)&&ligaAtual&&anoDe(ligaAtual.epoca)===a,x=agora?ligaAtual:ligaDaEpoca(a),tacas=tacasDe(a),gente=epocasDoClube().find(y=>y[0]===a)?.[1]||[],re=recordesBatidos(a);
    const vitrine=el('section',{className:'vitrine-e'},el('h2',{textContent:'Troféus de '+epocaDoAno(a)}),
      tacas.length?el('div',{className:'prateleira-e'},...tacas.map(t=>el('button',{type:'button',ariaLabel:liga(t.nome)+': ver no museu',onclick:()=>irAoMuseu(t.nome)},desenhoTaca(t.nome),el('strong',{textContent:liga(t.nome)})))):vazio('Sem troféus nesta época.'));
    const lugar=el('section',{className:'lugar-g'},el('h2',{textContent:'Na liga'}),...x?[el('b',{className:'lugar-e'+(x.lugar<=3?' m'+x.lugar:''),textContent:x.lugar+'.º'}),el('strong',{textContent:liga(x.nome)}),
      x.tabela&&el('small',{textContent:`${x.tabela.pontos} pontos · ${x.tabela.v}V ${x.tabela.e}E ${x.tabela.d}D · ${x.tabela.gm}-${x.tabela.gs}`+(agora?' · em curso':'')})].filter(Boolean):[vazio('Sem classificação registada.')]);
    const cartas=[['golos',['golo','golos']],['assist',['assistência','assistências']],['jogos',['jogo','jogos']]].map(([k,[um,varios]])=>{const m=melhorDa(gente,k);if(!m)return null;
      const c=cartaPequena(m.j,String(m.v),m.v===1?um:varios);
      // quem já saiu não tem perfil: a carta abre-se ali mesmo
      if(!jogadores.has(m.j.id)){c.removeAttribute('href');tocavel(c,'Carta de '+curtoNome(m.j),()=>abrirCartao(m.j.id))}return c}).filter(Boolean);
    const ver=gente.length>0&&el('button',{type:'button',className:'sec',textContent:'Ver a época',onclick:()=>abrirFecho(a)}),
      wr=wrappedAberto(a)&&el('button',{type:'button',className:'botao-wrapped',textContent:'Ver o Wrapped de '+epocaDoAno(a),onclick:()=>abrirWrapped(a)});
    const destaques=el('section',{className:'destaques-e'},el('div',{className:'entre'},el('h2',{textContent:'Destaques'}),el('span',{},wr||'',ver||'')),
      cartas.length?el('div',{className:'cartas-e'},...cartas):vazio('Sem dados dos jogadores.'));
    const recordes=el('section',{className:'recordes-e'},el('h2',{textContent:'Recordes batidos'}),re.length?el('ul',{},...re.slice(0,4).map(r=>el('li',{},el('b',{textContent:r.valor}),el('small',{textContent:r.titulo}),el('strong',{textContent:r.quem})))):vazio('Nenhum nesta época.'));
    corpo.replaceChildren(vitrine,lugar,destaques,recordes);
  };
  mudarEpoca=d=>{const i=ordem.findIndex(x=>x[0]===epocaEscolhida),n=ordem[i+d];if(n)escolher(n[0])};
  escolher(epocaEscolhida);
  requestAnimationFrame(()=>{caberEpocas();escolher(epocaEscolhida)});
  return el('div',{className:'palco-e'},el('div',{className:'faixa-e'},anterior,linha,seguinte),corpo);
}
// no computador a roda do rato e as setas mudam de época em qualquer ponto do ecrã
const noPalco=()=>epocasLargas.matches&&document.body.dataset.vista==='epocas'&&$('vLegado').querySelector('.palco-e')&&!document.querySelector('dialog[open],.registos-epocas[open]');
addEventListener('wheel',e=>{
  if(!noPalco()||e.ctrlKey||!e.target.closest?.('#vLegado'))return;
  e.preventDefault();const d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;
  if(Math.abs(d)<4||Date.now()-rodouEm<250)return;rodouEm=Date.now();mudarEpoca(Math.sign(d));
},{passive:false});
addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d&&noPalco()&&!e.target.closest('input,select,textarea')){e.preventDefault();mudarEpoca(d)}});
function linhaDoTempo(){
  const l=epocasConhecidas();if(!l.length)return null;
  if(!l.some(x=>x[0]===epocaEscolhida))epocaEscolhida=l[0][0];
  const quadros=el('div',{className:'quadros-e'}),roda=el('div',{className:'roda-e',role:'listbox',ariaLabel:'Épocas'});
  const anos=l.map(([a,nome],i)=>el('button',{type:'button',role:'option',textContent:nome.slice(2),ariaLabel:'Época '+nome,onclick:()=>{escolher(i);centrar(i,'smooth')}}));
  let actual=-1,destino=-1;
  const escolher=i=>{
    if(i===actual||!l[i])return;actual=i;epocaEscolhida=l[i][0];
    anos.forEach((b,n)=>{b.ariaSelected=String(n===i);b.tabIndex=n===i?0:-1});
    quadros.replaceChildren(...quadrosDaEpoca(epocaEscolhida));wrappedDaEpoca?.();
  };
  const passo=()=>anos[0].offsetHeight,centrar=(i,behavior)=>{destino=behavior?i:-1;roda.scrollTo({top:i*passo(),behavior:behavior||'instant'})};
  roda.append(...anos);
  roda.onscroll=()=>{const p=passo();if(!p)return;const i=Math.max(0,Math.min(l.length-1,Math.round(roda.scrollTop/p)));
    if(destino>=0){if(i===destino)destino=-1;return}escolher(i)};
  roda.onwheel=roda.ontouchstart=()=>destino=-1;
  roda.onkeydown=e=>{const d={ArrowDown:1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();const i=Math.max(0,Math.min(l.length-1,actual+d));escolher(i);centrar(i,'smooth');anos[i].focus({preventScroll:true})};
  const inicio=l.findIndex(x=>x[0]===epocaEscolhida);escolher(inicio);
  // só há altura depois de o ecrã aparecer
  const visto=new ResizeObserver(()=>{if(passo()){centrar(actual);visto.disconnect()}});visto.observe(roda);
  const wrapped=el('button',{type:'button',className:'botao-wrapped',onclick:()=>abrirWrapped(epocaEscolhida)});
  wrappedDaEpoca=()=>{wrapped.hidden=!wrappedAberto(epocaEscolhida);wrapped.textContent='Ver o Wrapped de '+epocaDoAno(epocaEscolhida)};
  wrappedDaEpoca();
  // a roda do rato por cima dos quadros muda de época
  quadros.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;e.preventDefault();
    if(Math.abs(e.deltaY)<4||Date.now()-rodouEm<250)return;rodouEm=Date.now();
    const i=Math.max(0,Math.min(l.length-1,actual+Math.sign(e.deltaY)));escolher(i);centrar(i,'smooth');
  },{passive:false});
  epocasDepois();
  return el('section',{className:'linha-epocas'},el('div',{className:'linha-g'},roda,quadros),wrapped);
}

/* ---------- Museu: os troféus em almofadas, por âmbito; os por ganhar ficam a tracejado ---------- */
// Formas nossas, que só lembram a de cada prova e não copiam o troféu verdadeiro; todas douradas. viewBox 80x86: c corpo, a asas, l gravação
const silhuetas={
  champions:{a:'M25 19C9 17 9 40 27 46M55 19c16-2 16 21-2 27',c:'M24 10h32c0 24-5 38-12 46v10h-8V56c-7-8-12-22-12-46z M29 66h22v7H29z M25 73h30v11H25z',l:'M27 20h26'},
  europa:{c:'M24 10h32l-9 52v4h-14v-4z M28 66h24v7H28z M24 73h32v11H24z',l:'M32 18l5 38M48 18l-5 38'},
  conferencia:{c:'M20 14c10 6 30 6 40 0-2 24-8 36-16 42v10h-8V56c-8-6-14-18-16-42z M29 66h22v7H29z M25 73h30v11H25z',l:'M30 22c2 14 5 22 8 28M50 22c-2 14-5 22-8 28'},
  supereuropa:{a:'M28 28c-12-2-11 13 1 16M52 28c12-2 11 13-1 16',c:'M29 14h22c8 14 9 28 1 38l-8 6v8h-8v-8l-8-6c-8-10-7-24 1-38z M30 66h20v7H30z M25 73h30v11H25z',l:'M27 30h26'},
  premier:{a:'M24 28C10 26 11 48 28 53M56 28c14-2 13 20-4 25',c:'M32 8h16v8H32z M23 18h34c0 24-5 36-13 40v8h-8v-8c-8-4-13-16-13-40z M30 66h20v7H30z M22 73h36v11H22z',l:'M25 27h30'},
  ligapt:{c:'M40 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14z M27 23h26c-1 17-5 26-9 30v13h-8V53c-4-4-8-13-9-30z M31 66h18v7H31z M24 73h32v11H24z',l:'M30 33c7 4 13 4 20 0'},
  taca:{a:'M24 24C9 18 8 42 27 47M56 24c15-6 16 18-3 23',c:'M40 6l4 7h-8z M27 17c2-4 8-5 13-5s11 1 13 5z M22 19h36v4H22z M24 23h32c0 17-5 27-12 31v12h-8V54c-7-4-12-14-12-31z M28 66h24v7H28z M23 73h34v11H23z',l:'M26 31h28'},
  tacaliga:{c:'M18 14h44c-1 22-10 33-18 36v16h-8V50c-8-3-17-14-18-36z M29 66h22v7H29z M24 73h32v11H24z',l:'M23 20c8 14 26 14 34 0'},
  super:{a:'M28 22c-12-2-12 14 2 17M52 22c12-2 12 14-2 17',c:'M28 13h24l3 7H25z M27 20h26c0 14-4 22-10 26v20h-6V46c-6-4-10-12-10-26z M31 66h18v7H31z M24 73h32v11H24z',l:'M30 28h20'},
  facup:{a:'M25 30C11 24 9 46 29 49M55 30c14-6 16 16-4 19',c:'M33 11h14l5 11H28z M26 22h28v5H26z M27 27h26c0 16-4 25-10 28v11h-6V55c-6-3-10-12-10-28z M29 66h22v7H29z M25 73h30v11H25z',l:'M31 37h18'},
  leaguecup:{a:'M27 12C10 12 12 44 32 54M53 12c17 0 15 32-5 42',c:'M27 8h26c0 24-3 39-9 46v12h-8V54c-6-7-9-22-9-46z M30 66h20v7H30z M25 73h30v11H25z',l:'M28 16h24'},
  escudo:{c:'M40 6c10 6 20 7 28 7 0 30-10 49-28 58C22 62 12 43 12 13c8 0 18-1 28-7z M24 73h32v11H24z',l:'M40 16c6 4 12 5 19 5 0 22-7 36-19 44-12-8-19-22-19-44 7 0 13-1 19-5z'},
  geral:{a:'M23 17H10c0 14 6 20 15 22M57 17h13c0 14-6 20-15 22',c:'M21 11h38v13c0 16-7 25-15 28v14h-8V52c-8-3-15-12-15-28z M28 66h24v7H28z M24 73h32v11H24z',l:'M26 19h28'}};
// Formas para as provas sem desenho próprio: cada uma fica com a sua, para nunca haver duas iguais na mesma carreira
const formasLivres={
  globo:{c:'M40 8a18 18 0 1 1 0 36 18 18 0 0 1 0-36z M37 44h6v8l9 14H28l9-14z M27 66h26v7H27z M22 73h36v11H22z',l:'M22 26h36M40 8c-13 10-13 26 0 36M40 8c13 10 13 26 0 36'},
  prato:{c:'M40 8a28 28 0 1 1 0 56 28 28 0 0 1 0-56z M34 66h12l8 7H26z M22 73h36v11H22z',l:'M40 17a19 19 0 1 1 0 38 19 19 0 0 1 0-38zM40 27a9 9 0 1 1 0 18 9 9 0 0 1 0-18z'},
  jarro:{a:'M50 22c18-2 18 28-1 34',c:'M27 9l26 4-5 12c10 9 14 21 7 31-3 5-8 8-11 10h-8c-3-2-8-5-11-10-7-10-3-22 7-31z M29 66h22v7H29z M24 73h32v11H24z',l:'M25 42h30'},
  taça_rasa:{a:'M16 26C4 26 8 44 24 44M64 26c12 0 8 18-8 18',c:'M14 22h52c-2 16-12 24-22 26v12l8 6v0H28l8-6V48c-10-2-20-10-22-26z M28 66h24v7H28z M22 73h36v11H22z',l:'M22 30h36'},
  ânfora:{a:'M32 18C18 18 18 36 26 40M48 18c14 0 14 18 6 22',c:'M32 8h16v6l-3 4c12 6 15 20 8 32-3 6-7 10-8 16H35c-1-6-5-10-8-16-7-12-4-26 8-32l-3-4z M29 66h22v7H29z M24 73h32v11H24z',l:'M27 34l6 5 7-5 7 5 6-5'},
  asas:{a:'M26 20C10 8 2 20 6 34c6-4 12-2 14 4 2-8 6-10 10-8M54 20c16-12 24 0 20 14-6-4-12-2-14 4-2-8-6-10-10-8',c:'M28 18h24c0 22-4 32-9 36v12h-6V54c-5-4-9-14-9-36z M29 66h22v7H29z M24 73h32v11H24z',l:'M31 28h18'},
  cúpula:{a:'M18 38C6 38 8 52 24 52M62 38c12 0 10 14-6 14',c:'M37 6h6v6h-6z M40 12c12 0 20 10 22 22H18c2-12 10-22 22-22z M16 36h48c-2 14-11 20-20 22v8h-8v-8c-9-2-18-8-20-22z M28 66h24v7H28z M22 73h36v11H22z',l:'M24 44h32'}};
Object.assign(silhuetas,formasLivres);
// As ligas principais de outros países: taças clássicas, cada uma a sua (só lembram a verdadeira)
Object.assign(silhuetas,{
  laliga:{a:'M27 16C12 18 12 40 31 50M53 16c15 2 15 24-4 34',c:'M25 10h30v5H25z M28 17h24c0 20-4 30-9 36l3 13H34l3-13c-5-6-9-16-9-36z M28 66h24v7H28z M23 73h34v11H23z',l:'M30 26h20M32 34h16'},
  seriea:{c:'M40 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14z M29 18h22v5H29z M30 24h20l-3 34 5 8H28l5-8z M27 66h26v7H27z M22 73h36v11H22z',l:'M36 29l2 24M44 29l-2 24'},
  bundesliga:{a:'M21 24C9 24 10 42 27 43M59 24c12 0 11 18-6 19',c:'M19 14h42c0 22-8 34-17 37v9l8 6H28l8-6v-9c-9-3-17-15-17-37z M28 66h24v7H28z M23 73h34v11H23z',l:'M21 22h38M25 32h30'},
  ligue1:{c:'M23 8h34l-3 8c-3 18-6 30-10 38v12h-8V54c-4-8-7-20-10-38z M28 66h24v7H28z M23 73h34v11H23z',l:'M29 16c2 14 8 24 18 30M51 16c-2 8-5 14-9 18'},
  eredivisie:{a:'M24 20c-10-2-12 16 4 22M56 20c10-2 12 16-4 22',c:'M22 12h36l-4 8c0 20-5 29-11 33v13h-6V53c-6-4-11-13-11-33z M29 66h22v7H29z M24 73h32v11H24z',l:'M27 20h26M30 38c6 5 14 5 20 0'}});
const nomesSilhueta=[[/mundial|intercontinental/,'globo'],[/^la ?liga(?! ?2)|primera division/,'laliga'],[/^serie a\b|calcio a\b/,'seriea'],[/^bundesliga(?! ?2)|^1\. bundesliga/,'bundesliga'],[/^ligue 1\b/,'ligue1'],[/eredivisie/,'eredivisie'],[/segunda liga|liga portugal 2|liga 2\b|championship/,'prato'],[/liga 3\b|league one/,'jarro'],[/supertaca (europeia|uefa)/,'supereuropa'],[/conferencia/,'conferencia'],[/liga europa/,'europa'],[/campeoes/,'champions'],[/premier league/,'premier'],[/fa cup/,'facup'],[/league cup/,'leaguecup'],[/community shield/,'escudo'],[/taca da liga/,'tacaliga'],[/supertaca/,'super'],[/taca de portugal/,'taca'],[/primeira liga|liga portugal/,'ligapt']];
const silhuetaPropria=n=>nomesSilhueta.find(x=>x[0].test(n))?.[1];
// Os nomes sem desenho próprio (ou que o dividiriam com outra prova) recebem, por ordem, uma forma ainda livre
let formasDadas=new Map(),formasDe='';
function silhuetaDe(nome){
  const meus=[...new Set([...historia.filter(x=>x.tipo==='trofeu'||finalPerdida(x)).map(x=>simples(x.nome))])].sort();
  const todos=[...new Set([...meus,...[...divisoes.flatMap(x=>x[1]),...provasInt].map(simples),simples(nome)])],chave=todos.join('|');
  if(chave!==formasDe){
    formasDe=chave;formasDadas=new Map();const usadas=new Set(),livres=['geral',...Object.keys(formasLivres)];
    // primeiro as provas desta carreira e, nelas, o nome mais curto (a prova principal) fica com o desenho próprio
    const ordem=[...todos].sort((a,b)=>meus.includes(b)-meus.includes(a)||a.length-b.length||a.localeCompare(b)),sem=[];
    for(const n of ordem){const f=silhuetaPropria(n);if(f&&!usadas.has(f)){formasDadas.set(n,f);usadas.add(f)}else sem.push(n)}
    for(const n of sem){const h=[...n].reduce((s,c)=>(s*31+c.charCodeAt(0))>>>0,7),r=livres.filter(f=>!usadas.has(f)),f=r.length?r[h%r.length]:livres[h%livres.length];formasDadas.set(n,f);usadas.add(f)}
  }
  return formasDadas.get(simples(nome));
}
// sem: sem almofada, para os quadros da linha do tempo
function desenhoTaca(nome,perdida,sem){
  const f=silhuetas[silhuetaDe(nome)];
  if(!$('douro'))document.body.append(svg('svg',{width:0,height:0,style:'position:absolute','aria-hidden':'true'},svg('linearGradient',{id:'douro'},...[['0','#ffdf83'],['.45','#f0b93a'],['1','#a86c15']].map(([o,c])=>svg('stop',{offset:o,'stop-color':c})))));
  return svg('svg',{viewBox:sem?'0 0 80 86':'0 0 80 100',class:'taca-m'+(perdida?' perdida':''),'aria-hidden':'true'},...[
    // a almofada de veludo vermelho, por baixo do troféu
    !sem&&svg('path',{class:'almofada',d:'M9 84c10-5 52-5 62 0 6 3 6 11 1 14-12 3-52 3-64 0-5-3-5-11 1-14z'}),!sem&&svg('path',{class:'debrum',d:'M7 91c14 4 52 4 66 0'}),
    f.a&&svg('path',{class:'asa',d:f.a}),svg('path',{class:'copa',d:f.c,fill:'url(#douro)'}),f.l&&svg('path',{class:'gravacao',d:f.l})].filter(Boolean));
}
// a forma geral, que também diz por onde ordenar e que final conta como perdida
const formaTaca=nome=>{const n=simples(nome);return/supertaca|community/.test(n)?'super':/campeoes|europa|conferencia|mundial|libertadores/.test(n)?'europa':/taca da liga|league cup/.test(n)?'tacaliga':/taca|cup|trophy/.test(n)?'taca':/segunda|liga 3|championship|league one|league two|national/.test(n)?'divisao':'liga'};
const internacional=nome=>/campeoes|europa|europeia|conferencia|mundial|libertadores/.test(simples(nome));
const ordemTaca=nome=>{const i=['champions','europa','conferencia','supereuropa','ligapt','premier','laliga','seriea','bundesliga','ligue1','eredivisie','taca','facup','tacaliga','leaguecup','super','escudo','geral'].indexOf(silhuetaDe(nome));return i<0?99:i};
// Só o que se disputa no país e na divisão do clube; se os dados não a disserem, não se adivinha.
// [como a divisão aparece, provas dessa divisão, joga também na Europa]
const tacasPt=['Taça de Portugal','Taça da Liga'],tacasEn=['FA Cup','League Cup'];
const divisoes=[
  [/segunda liga|liga portugal 2|liga 2\b/,['Segunda Liga Portuguesa',...tacasPt]],
  [/liga 3/,['Liga 3','Taça de Portugal']],
  [/primeira liga|liga portugal/,['Primeira Liga Portuguesa',...tacasPt,'Supertaça'],true],
  [/national league north/,['National League North','FA Cup','FA Trophy']],
  [/national league south/,['National League South','FA Cup','FA Trophy']],
  [/national league/,['National League','FA Cup','FA Trophy']],
  [/championship/,['Championship',...tacasEn]],
  [/league one/,['League One',...tacasEn,'EFL Trophy']],
  [/league two/,['League Two',...tacasEn,'EFL Trophy']],
  [/^(english )?premier league$/,['Premier League',...tacasEn,'Community Shield'],true]];
const provasInt=['Liga dos Campeões','Liga Europa','Liga Conferência','Supertaça Europeia'];
// vale a divisão do plantel atual; sem ela, a da última classificação na liga
function divisaoClube(){
  const ultima=historia.filter(x=>x.tipo==='epoca'&&x.lugar&&!internacional(x.nome)&&['liga','divisao'].includes(formaTaca(x.nome))).sort((a,b)=>b.epoca.localeCompare(a.epoca))[0];
  for(const n of[divisaoActual(),ultima?.nome]){const d=n&&divisoes.find(x=>x[0].test(simples(n)));if(d)return d}
}
// Os anos da sequência que ainda está viva, do mais recente para o mais antigo. Só é sequência se nada a tiver já partido:
// uma época inteira sem ganhar, uma final perdida depois da última vitória, ou a liga desta época fechada noutro lugar.
function sequencia(l){
  const anos=[...new Set(l.map(x=>anoDe(x.epoca)))].sort((a,b)=>b-a),agora=anoEpoca();
  if(!anos.length||anos[0]<agora-1)return[];
  const nome=simples(l[0].nome),depois=historia.filter(x=>x.tipo==='epoca'&&anoDe(x.epoca)>anos[0]&&simples(x.nome)===nome);
  // a meio da época o lugar na liga ainda pode mudar: só conta a partir de junho
  if(depois.some(x=>finalPerdida(x)||x.lugar>1&&['liga','divisao'].includes(formaTaca(x.nome))&&(anoDe(x.epoca)<agora||ultimaData>=fimEpoca(x.epoca).slice(0,8)+'01')))return[];
  let n=1;while(anos[n]===anos[0]-n)n++;
  return n>1?anos.slice(0,n):[];
}
// o foguinho: nasce às 2 épocas seguidas e cresce por patamares [a partir de, classe]
const patamaresFogo=[[7,'f4'],[5,'f3'],[3,'f2'],[2,'f1']];
function foguinho(n,abrir){
  const p=patamaresFogo.find(x=>n>=x[0]);if(!p)return null;
  const chama=(classe,d)=>svg('path',{class:classe,d});
  return el('button',{type:'button',className:'fogo '+p[1],ariaLabel:`Sequência atual: ${n}`,onclick:abrir},svg('svg',{viewBox:'0 0 24 30'},
    chama('fora','M13 1c1 6 9 9 9 18a10 10 0 0 1-20 0c0-4 2-7 4-9 0 3 1 4 3 5-1-6 1-11 4-14z'),
    chama('dentro','M12 13c1 4 6 6 6 10.5a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3-.5-3 0-5.500 1-7.500z')),el('b',{textContent:n}));
}
function abrirSequencia(l){
  const anos=sequencia(l),nome=l[0].nome,d=el('dialog',{className:'pergunta mostra conquista',ariaLabel:`Sequência atual: ${anos.length}`});
  d.append(el('div',{className:'nicho'},foguinho(anos.length),el('h2',{textContent:`Sequência atual: ${anos.length}`}),el('small',{textContent:nome})),
    el('div',{className:'anos-t'},...anos.map(a=>{const x=l.find(y=>anoDe(y.epoca)===a);return el('button',{type:'button',className:'sec',textContent:x.epoca,ariaLabel:`${liga(x.nome)}, ${x.epoca}`,onclick:()=>abrirConquista(x)})})),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()})));
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();d.scrollTop=0;
}
function abrirTrofeu(l){
  const nome=l[0].nome,d=el('dialog',{className:'pergunta mostra conquista',ariaLabel:nome});
  d.append(el('div',{className:'nicho'},desenhoTaca(nome),el('h2',{textContent:nome}),el('small',{textContent:l.length===1?'Ganho 1 vez':`Ganho ${l.length} vezes`}),...sequencia(l).length?[foguinho(sequencia(l).length,()=>abrirSequencia(l))]:[]),
    el('div',{className:'anos-t'},...[...l].sort((a,b)=>b.epoca.localeCompare(a.epoca)).map(x=>el('button',{type:'button',className:'sec',textContent:x.epoca,ariaLabel:`${liga(x.nome)}, ${x.epoca}`,onclick:()=>abrirConquista(x)}))),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()})));
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();d.scrollTop=0;
}
let destacarTaca='',limparDestaque=0;
function irAoMuseu(nome){destacarTaca=simples(nome);location.hash='#museu'}
function museu(){
  const tr=historia.filter(x=>x.tipo==='trofeu'),perdidas=historia.filter(finalPerdida),porNome=new Map(),porEpoca=new Map();
  for(const x of tr){const k=simples(x.nome);(porNome.get(k)||porNome.set(k,[]).get(k)).push(x);(porEpoca.get(x.epoca)||porEpoca.set(x.epoca,[]).get(x.epoca)).push(x)}
  const peca=l=>{const n=l.length,s=sequencia(l).length;
    const p=el('button',{type:'button',className:'peca-m'+(destacarTaca===simples(l[0].nome)?' destaque':''),ariaLabel:`${l[0].nome}, ${n===1?'ganho 1 vez':`ganho ${n} vezes`}${s?`, ${s} seguidas`:''}`,onclick:()=>abrirTrofeu(l)},
      el('span',{className:'escudo-n',textContent:n}),desenhoTaca(l[0].nome),el('strong',{textContent:liga(l[0].nome)}));
    // a chama é um botão ao lado da peça (um botão não pode ter outro dentro)
    return s?el('div',{className:'peca-f'},p,foguinho(s,()=>abrirSequencia(l))):p};
  const porGanhar=nome=>el('div',{className:'peca-m por-ganhar',ariaLabel:liga(nome)+', por ganhar',role:'img'},desenhoTaca(nome,true),el('strong',{textContent:liga(nome)}));
  const sala=(titulo,dentro,catalogo)=>{
    const ganhas=[...porNome.values()].filter(l=>internacional(l[0].nome)===dentro).sort((a,b)=>ordemTaca(a[0].nome)-ordemTaca(b[0].nome)||b.length-a.length);
    const falta=catalogo.filter(n=>!porNome.has(simples(n)));
    return(ganhas.length||falta.length)>0&&el('section',{className:'sala'},el('h2',{textContent:titulo}),el('div',{className:'prateleira'},...ganhas.map(peca),...falta.map(porGanhar)));
  };
  const recente=(a,b)=>b.epoca.localeCompare(a.epoca)||a.nome.localeCompare(b.nome,'pt');
  const maior=Math.max(0,...[...porEpoca.values()].map(l=>l.length)),douradas=maior>1?[...porEpoca].filter(([,l])=>l.length===maior).sort((a,b)=>b[0].localeCompare(a[0])):[];
  // quem jogou pelo clube nas épocas com mais troféus
  const pessoas=new Map();for(const[a,l]of epocasDoClube()){const n=(porEpoca.get(epocaDoAno(a))||[]).length;if(n)for(const{j}of l){const p=pessoas.get(j.id)||pessoas.set(j.id,{j,n:0,epocas:0}).get(j.id);p.n+=n;p.epocas++}}
  const top=[...pessoas.values()].sort((a,b)=>b.n-a.n||a.epocas-b.epocas||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt')).slice(0,8);
  // vindo da linha do tempo: a peça fica marcada (também se o ecrã se repintar logo a seguir) e vai à vista
  if(destacarTaca){clearTimeout(limparDestaque);setTimeout(()=>$('vLegado').querySelector('.peca-m.destaque')?.scrollIntoView({block:'center',inline:'center'}),80);limparDestaque=setTimeout(()=>destacarTaca='',1500)}
  return[!tr.length&&el('section',{},el('h2',{textContent:'Museu'}),vazio('Ainda está vazio. Os troféus vêm do ficheiro do FM HUB Sync ou registam-se à mão.')),
    sala('Competições nacionais',false,divisaoClube()?.[1]||[]),sala('Competições internacionais',true,divisaoClube()?.[2]?provasInt:[]),
    douradas.length>0&&el('section',{},el('h2',{textContent:douradas.length>1?'As melhores épocas':'A melhor época'}),el('ul',{className:'mov'},...douradas.map(([ep,l])=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:ep}),el('small',{textContent:l.map(x=>liga(x.nome)).sort((a,b)=>a.localeCompare(b,'pt')).join(', ')})),el('b',{textContent:l.length+' troféus'}))))),
    top.length>0&&el('section',{},el('h2',{textContent:'Quem viveu mais conquistas'}),el('ul',{className:'mov'},...top.map(p=>el('li',{},retrato(p.j,fotos.get(p.j.id)),el('span',{className:'quem'},ligacao(p.j),el('small',{textContent:p.epocas===1?'1 época com troféus':p.epocas+' épocas com troféus'})),el('b',{textContent:p.n===1?'1 troféu':p.n+' troféus'})))),
      vazio('Troféus do clube nas épocas em que cada um jogou por ele, mesmo que não tenha entrado nessa prova.')),
    perdidas.length>0&&el('section',{className:'sala'},el('h2',{textContent:'Finais perdidas'}),el('div',{className:'prateleira'},...perdidas.sort(recente).map(x=>el('button',{type:'button',className:'peca-m',ariaLabel:`${liga(x.nome)}, ${x.epoca}`,onclick:()=>abrirConquista(x)},desenhoTaca(x.nome,true),el('strong',{textContent:x.nome}),el('small',{textContent:x.epoca})))))].filter(Boolean);
}

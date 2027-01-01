/* ---------- Álbum de cartas e livro dos selos: filtros, ordem, capa e folhear ---------- */
const semMovimento=matchMedia('(prefers-reduced-motion:reduce)');
// Vira a(s) folha(s): s>0 a da frente sai para a esquerda, s<0 a anterior volta a assentar por cima
function folhear(seletor,s,mudar){
  const antes=document.querySelector(seletor);
  if(semMovimento.matches||!antes?.animate||!antes.offsetParent)return mudar();
  const velha=antes.cloneNode(true);mudar();
  const nova=document.querySelector(seletor);if(!nova)return;
  nova.parentElement.querySelectorAll('.virando').forEach(x=>x.remove());
  const copia=x=>{x.classList.add('virando');x.setAttribute('aria-hidden','true');x.inert=true;x.style.cssText=(x===velha?antes:nova).style.cssText;return x};
  const anima=(x,quadros,o)=>x.animate(quadros,{duration:520,easing:'cubic-bezier(.45,.05,.35,1)',fill:'both',...o});
  const rodar=(g,sombra=0)=>({transform:`perspective(1600px) rotateY(${g}deg)`,filter:`brightness(${1-sombra})`});
  if(nova.children.length<2||velha.children.length<2){
    const por=s>0?copia(velha):copia(nova.cloneNode(true)),base=s<0&&copia(velha);
    nova.parentElement.append(...[base,por].filter(Boolean));por.style.transformOrigin='left center';
    anima(por,s>0?[rodar(0),rodar(-90,.35)]:[rodar(-90,.35),rodar(0)]).onfinish=()=>{por.remove();if(base)base.remove()};
    return;
  }
  // duas páginas abertas: a folha roda em torno das argolas, meia volta de cada lado
  const sai=s>0?1:0,entra=1-sai,base=copia(velha),cima=copia(nova.cloneNode(true));
  nova.parentElement.append(base,cima);
  base.children[entra].style.visibility='';base.children[sai].style.visibility='hidden';
  cima.children[sai].style.visibility='hidden';
  const de=velha.children[sai].cloneNode(true),solta=copia(velha.cloneNode(true));
  solta.replaceChildren(de,el('div',{className:'vazia'}));if(sai)solta.prepend(solta.lastChild);
  nova.parentElement.append(solta);
  de.style.visibility='';de.style.transformOrigin=s>0?'left center':'right center';
  const folha=cima.children[entra];folha.style.transformOrigin=s>0?'right center':'left center';folha.style.visibility='hidden';
  anima(de,[rodar(0),rodar(-90*s,.35)],{duration:280,easing:'ease-in'}).onfinish=()=>{
    solta.remove();folha.style.visibility='';
    anima(folha,[rodar(90*s,.35),rodar(0)],{duration:280,easing:'ease-out'}).onfinish=()=>{base.remove();cima.remove()};
  };
}
const cantoDobrado=virar=>el('button',{type:'button',className:'canto',ariaLabel:'Virar a página',onclick:virar});

/* ---- que cartas e por que ordem (fica até se fechar a app) ---- */
const semFiltros={feito:'',moldura:'',edicao:'',selos:0,raridade:'',area:'',equipa:''};
let filtrosAlbum={...semFiltros},ordemAlbum='moldura',inverterAlbum=false;
// quadrados dos filtros: a cor da moldura, "mais de N" selos e a forma do selo de cada raridade (sem nada dentro)
const quadrado=(classe,...dentro)=>el('span',{className:'quadrado '+classe},...dentro);
const chipsRaridade=passa=>[['','Todas'],...niveisStamp.map(([k,nome])=>[k,nome,x=>passa(x,k),{cont:()=>quadrado('',imagemForma(k))}])];
const nomeEquipa={'Equipa A':'Equipa A','Equipa B':'Equipa B','U-23':'Sub-23','U-21':'Sub-21','U-19':'Sub-19','U-18':'Sub-18','VIZ (B)':'Viz (B)',Loans:'Loan'};
// as quatro equipas pedidas aparecem sempre; as outras só quando há lá alguém
const equipasDoFiltro=todas=>equipas.filter(g=>['Equipa A','U-23','U-19','Loans'].includes(g)||todas.some(x=>x.equipa===g));
const opcoesFiltro=todas=>[
  ['feito','Conquistas',[['','Todos'],['marcos','Com conquistas',x=>temConquista(x.q)]]],
  ['moldura','Moldura',[['','Todas'],...molduras.slice(0,4).map((n,i,l)=>[n[0],i?`${n[2]} a ${l[i-1][2]-1} jogos`:n[1],x=>x.q.nivel===n,{cont:()=>quadrado('cor-m m-'+n[0])}]).reverse()]],
  ['edicao','Edição',[['','Todas'],['qualquer','Com edição',x=>x.edicoes.length>0],...[...edicoes,'bola'].map(k=>[k,k==='bola'?'Bola de Ouro':nomesEspeciais[k],x=>x.edicoes.includes(k),{cont:()=>k==='bola'?quadrado('amostra de-ouro','★'):k==='internacional'?quadrado('amostra','INT'):amostraEspecial(null,k)}])]],
  ['selos','Selos',[[0,'Todos'],...[1,2,3,4].map(n=>[n,`Mais de ${n}`,x=>x.selos.size>n,{cont:()=>quadrado('',`>${n}`)}])]],
  ['raridade','Raridade',chipsRaridade((x,k)=>[...x.selos.keys()].some(id=>stampDe(id)[1]===k))],
  ['area','Posição',[['','Todas'],...areas.map((a,i)=>[a,siglas[a],x=>x.area===a,{area:i}])]],
  ['equipa','Equipa',[['','Todas'],...equipasDoFiltro(todas).map(g=>[g,nomeEquipa[g],x=>x.equipa===g])]]
];
const raridade=x=>[...x.selos.keys()].reduce((s,id)=>s+10**niveisStamp.findIndex(n=>n[0]===stampDe(id)[1]),0);
// [chave, nome, valor, o menor primeiro]. Sem valor vai sempre para o fim
const ordens=[
  ['moldura','Moldura',null,false],
  ['posicao','Posição',x=>areas.indexOf(x.area),true],
  ['jogos','Jogos no clube',x=>x.q.jogos],
  ['selos','Selos desbloqueados',x=>x.selos.size],
  ['raridade','Selos mais raros',raridade],
  ['golos','Golos no clube',x=>x.q.golosClube],
  ['ga','Golos + assistências',x=>x.q.participa],
  ['nota','Classificação média',x=>x.q.nota||null],
  ['nome','Nome',x=>nomeDe(x.j),true]
];
function ordenarCartas(l){
  const[,,valor,subir]=ordens.find(o=>o[0]===ordemAlbum),base=(a,b)=>molduras.indexOf(a.q.nivel)-molduras.indexOf(b.q.nivel)||b.q.bolas.length-a.q.bolas.length||(b.q.jogos||0)-(a.q.jogos||0)||(b.q.epocas||0)-(a.q.epocas||0)||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt');
  const s=(subir?1:-1)*(inverterAlbum?-1:1),sem=v=>v==null||v===-1;
  if(!valor)return l.sort((a,b)=>(inverterAlbum?-1:1)*base(a,b));
  return l.sort((a,b)=>{const x=valor(a),y=valor(b);return sem(x)||sem(y)?sem(x)-sem(y)||base(a,b):s*(typeof x==='string'?x.localeCompare(y,'pt'):x-y)||base(a,b)});
}
/* ---- a contracapa ---- */
// O desenho dentro do círculo diz que livro é
const desenhosLivro={
  album:'<g transform="rotate(-18 50 74)"><rect x="35" y="28" width="30" height="42" rx="4"/></g><g transform="rotate(18 50 74)"><rect x="35" y="28" width="30" height="42" rx="4"/></g><rect x="34" y="26" width="32" height="46" rx="4" fill="#1a2946"/><path d="M50 39l3 7 7 .6-5.400 4.600 1.700 7-6.300-3.800-6.300 3.800 1.700-7-5.400-4.600 7-.6z" fill="#d9b362"/>',
  selos:'<path d="M50 16l7 7 10-2 3 10 10 3-2 10 7 6-7 7 2 10-10 3-3 10-10-2-7 7-7-7-10 2-3-10-10-3 2-10-7-7 7-6-2-10 10-3 3-10 10 2z"/><circle cx="50" cy="50" r="22"/><path d="M50 37l3.500 8.500 9 .7-7 5.800 2.200 9-7.700-4.900-7.700 4.900 2.200-9-7-5.800 9-.7z" fill="#d9b362"/>',
  temas:'<path d="M50 20c-18 0-32 13-32 30s14 30 30 30c7 0 8-5 6-9s0-9 6-9h10c8 0 12-6 12-13 0-17-14-29-32-29z"/><g fill="#d9b362"><circle cx="34" cy="44" r="5"/><circle cx="48" cy="33" r="5"/><circle cx="65" cy="39" r="5"/><circle cx="34" cy="62" r="5"/></g>',
  molduras:'<rect x="26" y="20" width="48" height="60" rx="3"/><rect x="34" y="28" width="32" height="44" rx="2"/><g fill="#d9b362"><path d="M26 14l5 6-5 6-5-6zM74 14l5 6-5 6-5-6zM26 74l5 6-5 6-5-6zM74 74l5 6-5 6-5-6zM50 40l8 10-8 10-8-10z"/></g>'
};
const desenhoLivro=tipo=>el('img',{className:'desenho-livro',alt:'',draggable:false,src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#d9b362" stroke-width="2.500" stroke-linejoin="round">${desenhosLivro[tipo]}</svg>`)});
// Fecha-se sobre a última folha, como um livro a sério; tocar nela volta a abri-lo
const contracapa=(tipo,voltar)=>{const c=el('div',{className:'contra-capa fancy de-'+tipo,onclick:voltar},el('span',{className:'selo-fecho',ariaHidden:'true'},desenhoLivro(tipo)),el('button',{type:'button',className:'abrir-capa',textContent:'Voltar a abrir'}));
  c.addEventListener('wheel',x=>{x.preventDefault();if(x.deltaY<0||x.deltaX<0)voltar()},{passive:false});return c};
const giroCapa=[{transform:'perspective(1600px) rotateY(-92deg)',filter:'brightness(.6)'},{transform:'perspective(1600px) rotateY(0deg)',filter:'brightness(1)'}];
// Vira para a folha seguinte ou anterior; a posição "total", depois da última, é a contracapa
function virarFolha({s,pagina,total,passo,folhas,onde,mudar}){
  const fim=pagina>=total;
  if(!total||(s>0?fim:pagina<=0))return false;
  const ultima=total-1-(total-1)%passo;
  const rodar=(sentido,depois)=>{const c=document.querySelector(onde+' .contra-capa');if(semMovimento.matches||!c?.animate)return depois?.();c.animate(sentido>0?giroCapa:[...giroCapa].reverse(),{duration:650,easing:'cubic-bezier(.5,0,.4,1)',fill:'both'}).onfinish=depois};
  if(fim)rodar(-1,()=>mudar(ultima));
  else if(s>0&&pagina+passo>=total){mudar(total);rodar(1)}
  else folhear(folhas,s,()=>mudar(pagina+s*passo));
  tocarSom('pagina');return true;
}
/* ---- o álbum ---- */
let paginaDoAlbum=0,paginasDoAlbum=1,repintarAlbum=()=>{};
const duasFolhas=matchMedia('(min-width:1100px)');
// cada carta desenha-se sempre com 170 px de largo e encolhe inteira para caber na bolsa
const medirBolsas=new ResizeObserver(l=>{for(const{target:t}of l){const b=t.querySelector('.bolsa');if(b?.clientWidth)t.style.setProperty('--z',(b.clientWidth-4)/170)}});
const virarAlbum=s=>virarFolha({s,pagina:paginaDoAlbum,total:paginasDoAlbum,passo:duasFolhas.matches?2:1,folhas:'#colecao .album',onde:'#colecao',mudar:p=>{paginaDoAlbum=p;repintarAlbum()}});
duasFolhas.addEventListener('change',()=>repintarAlbum());
/* ---- comum ao álbum e ao livro ---- */
// A capa abre-se também a rolar: roda do rato ou dedo para a esquerda ou para cima (sentido -1, ao contrário)
function aoRolar(e,sentido,fazer){
  e.addEventListener('wheel',x=>{x.preventDefault();if((Math.abs(x.deltaX)>Math.abs(x.deltaY)?x.deltaX:x.deltaY)*sentido>0)fazer()},{passive:false});
  let de=null;
  e.addEventListener('touchstart',x=>{de=x.touches.length===1?x.touches[0]:null},{passive:true});
  e.addEventListener('touchend',x=>{
    if(!de)return;const t=x.changedTouches[0],dx=t.clientX-de.clientX,dy=t.clientY-de.clientY;de=null;
    if((Math.abs(dx)>Math.abs(dy)?dx:dy)*sentido<-40)fazer();
  },{passive:true});
}
const tipoDaCapa=onde=>/album/i.test(onde)?'album':/molduras/i.test(onde)?'molduras':/edicoes/i.test(onde)?'temas':'selos';
// Ao entrar aparece a capa fechada; abre ao tocar, sobre a primeira página
let capaViva=null;
const capaDe=onde=>capaViva?.dataset.de===onde?[capaViva]:[];
function abrirCapa(onde,titulo,repintar){
  capaViva?.remove();capaViva=null;
  const alvo=document.querySelector(onde);if(!alvo||semMovimento.matches||!alvo.animate)return repintar();
  const tipo=tipoDaCapa(onde);
  const capa=capaViva=el('div',{className:'capa-album fancy de-'+tipo},argolas(),el('span',{className:'capa-meio'},el('span',{className:'selo-fecho',ariaHidden:'true'},desenhoLivro(tipo)),el('strong',{textContent:titulo}),el('small',{textContent:clubeBase||''}),tipo==='selos'&&el('small',{className:'capa-frase',textContent:'O que os teus jogadores alcançaram'})),el('button',{type:'button',className:'abrir-capa',textContent:'Abrir'}));
  capa.dataset.de=onde;
  const tirar=()=>{capa.remove();if(capaViva===capa)capaViva=null};
  let aAbrir=false;
  const abrir=capa.onclick=()=>{
    if(aAbrir)return;aAbrir=true;tocarSom('pagina');
    capa.animate([{transform:'perspective(1600px) rotateY(0deg)',filter:'brightness(1)'},{transform:'perspective(1600px) rotateY(-92deg)',filter:'brightness(.6)'}],{duration:750,easing:'cubic-bezier(.5,0,.4,1)',fill:'forwards'}).onfinish=tirar;
  };
  aoRolar(capa,1,abrir);
  repintar();
}
const umaLinha=corpo=>{for(const f of corpo.querySelectorAll('fieldset>.filtros')){f.classList.remove('duas');if(f.lastElementChild?.offsetTop>f.firstElementChild?.offsetTop)f.classList.add('duas')}};
function janelaDeEscolha(titulo,pintarCorpo){
  const d=janela(titulo,'folha-album'),corpo=el('div');
  const linhas=()=>{pintarTudo();umaLinha(corpo)},pintarTudo=()=>corpo.replaceChildren(...pintarCorpo(linhas,d));
  linhas();d.append(el('h2',{textContent:titulo}),corpo);abrirJanela(d);umaLinha(corpo);
}
// opcoes: [chave, nome, [[valor, texto, teste], ...]]; a primeira de cada grupo não filtra
const passaFiltros=(x,opcoes,escolha,menos)=>opcoes.every(([k,,l])=>{if(k===menos)return true;const o=l.find(o=>o[0]===escolha[k]);return!o?.[2]||o[2](x)});
const filtrosAtivos=(opcoes,escolha)=>opcoes.filter(([k,,l])=>escolha[k]!==l[0][0]).length;
function janelaDeFiltros({opcoes,escolha,lista,mudar,um,varios}){
  janelaDeEscolha('Filtros',(repor,d)=>[
    ...opcoes.map(([k,nome,l])=>{
      const base=lista.filter(x=>passaFiltros(x,opcoes,escolha,k));
      return el('fieldset',{},el('legend',{textContent:nome}),el('div',{className:'filtros'},...l.map(([v,t,passa])=>{
        const n=passa?base.filter(passa).length:base.length,x=l.find(o=>o[0]===v)[3];
        const b=el('button',{type:'button',ariaPressed:String(escolha[k]===v),disabled:!n&&escolha[k]!==v,onclick:()=>{escolha[k]=v;mudar();repor()}},x?.cont?x.cont():t);
        if(x?.cont){b.className='chip-q';b.ariaLabel=b.title=t}
        if(x?.area!=null)b.dataset.area=x.area;
        return b;
      })));
    }),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Limpar',onclick:()=>{for(const[k,,l]of opcoes)escolha[k]=l[0][0];mudar();repor()}}),
      el('button',{type:'button',textContent:(n=>n===1?'Ver 1 '+um:`Ver ${n} ${varios}`)(lista.filter(x=>passaFiltros(x,opcoes,escolha)).length),onclick:()=>d.close()}))]);
}
// ordens: [chave, nome, valor, o menor primeiro]. Tocar na escolhida inverte
function janelaDeOrdem(ordens,chave,inverter,mudar){
  janelaDeEscolha('Ordenar por',(repor,d)=>[
    el('div',{className:'ordens'},...ordens.map(([k,nome,,subir])=>{
      const esta=k===chave(),sobe=!!subir!==inverter();
      return el('button',{type:'button',ariaPressed:String(esta),onclick:()=>{mudar(k,esta&&!inverter());if(esta)repor();else d.close()}},el('span',{textContent:nome}),el('i',{textContent:esta?sobe?'↑':'↓':'',ariaHidden:'true'}));
    })),
    vazio('Toca outra vez na ordem escolhida para a inverter.'),
    el('div',{className:'accoes'},fechar(d))]);
}
const botaoMenu=(nome,texto,abrir,n)=>el('button',{type:'button',className:'menu-album',onclick:abrir},icone(nome),el('span',{textContent:texto}),n?el('b',{textContent:String(n)}):'');
const menusDoAlbum=(filtrar,ativos,ordenar,ordem)=>el('div',{className:'menus-album'},botaoMenu('afinar','Filtros',filtrar,ativos),botaoMenu('ordenar',ordem,ordenar));

function coleccao(painel){
  const meus=new Set(plantelAtual().map(j=>j.id));
  const todas=[...jogadores.values()].map(j=>({j,q:conquistas(j),selos:stampsDe(j.id),area:areaDe(j),ca:meus.has(j.id)}));
  for(const x of todas)x.edicoes=[...especiaisDe(x.j),...x.q.bolas.length?['bola']:[]];
  for(const x of todas)x.equipa=x.ca?equipaDe(x.j).g:'';
  const opcoes=opcoesFiltro(todas);
  const escolhidas=()=>ordenarCartas(todas.filter(x=>passaFiltros(x,opcoes,filtrosAlbum)));
  const mudou=()=>{paginaDoAlbum=0;pintar()};
  const filtrar=()=>janelaDeFiltros({opcoes,escolha:filtrosAlbum,lista:todas,mudar:mudou,um:'carta',varios:'cartas'});
  const ordenar=()=>janelaDeOrdem(ordens,()=>ordemAlbum,()=>inverterAlbum,(k,inv)=>{ordemAlbum=k;inverterAlbum=inv;mudou()});
  const pintar=repintarAlbum=()=>{
    const com=todas.filter(x=>x.q.jogos!=null).length,liga=todas.filter(x=>x.q.soLiga).length,m=molduras.slice(0,4).map(x=>x[2]).reverse();
    const cartas=escolhidas(),duas=duasFolhas.matches,passo=duas?2:1,ativos=filtrosAtivos(opcoes,filtrosAlbum);
    paginasDoAlbum=Math.max(1,Math.ceil(cartas.length/9));
    const fim=paginaDoAlbum>=paginasDoAlbum,ultima=paginasDoAlbum-1-(paginasDoAlbum-1)%passo;
    paginaDoAlbum=fim?paginasDoAlbum:Math.max(0,Math.min(ultima,paginaDoAlbum-paginaDoAlbum%passo));
    const primeira=fim?ultima:paginaDoAlbum;
    const folha=n=>el('div',{className:'folha-a'},...Array.from({length:9},(_,i)=>{
      const x=cartas[n*9+i];if(!x)return el('div',{className:'bolsa',textContent:String(n*9+i+1),ariaHidden:'true'});
      const b=el('button',{type:'button',ariaLabel:`Carta de ${nomeDe(x.j)}: ${nomeNivel(x.q)&&nomeNivel(x.q)+', '}${resumoCartao(x.q)}`},cartaoColecao(x.j,x.q));b.onclick=()=>abrirCartao(x.j.id,true);
      return el('div',{className:'bolsa'},b);
    }));
    const seta=(s,t,nome)=>el('button',{type:'button',textContent:t,ariaLabel:nome,disabled:s<0?paginaDoAlbum===0:fim,onclick:()=>virarAlbum(s)});
    const album=el('div',{className:'album'},folha(primeira),...duas?[folha(primeira+1)]:[]);
    painel.replaceChildren(...todas.length?[voltarColecao('Álbum de cartas'),
      menusDoAlbum(filtrar,ativos,ordenar,ordens.find(o=>o[0]===ordemAlbum)[1]),
      ...cartas.length?[]:[vazio('Nenhuma carta com estes filtros.')],
      el('div',{className:'album-pasta'+(duas?' aberta':'')},argolas(),el('div',{className:'paginas'},album,!fim?cantoDobrado(()=>virarAlbum(1)):''),
        el('div',{className:'virar'},seta(-1,'‹','Página anterior'),el('span',{textContent:duas&&primeira+1<paginasDoAlbum?`${primeira+1}–${primeira+2} de ${paginasDoAlbum}`:`${primeira+1} de ${paginasDoAlbum}`}),seta(1,'›','Página seguinte')),
        ...fim?[contracapa('album',()=>virarAlbum(-1))]:[],
        ...capaDe('#colecao .album-pasta')),
      vazio(`A moldura muda aos ${m[0]}, ${m[1]}, ${m[2]} e ${m[3]} jogos pelo clube. Aos ${m[3]} é Lenda do Clube. Contam a liga, as taças e as provas continentais. ${com} de ${todas.length} jogadores têm historial.${liga?` Em ${liga} há épocas só com os jogos de liga: o ficheiro do FM HUB Sync traz os outros.`:''}`)]
      :[voltarColecao('Álbum de cartas'),vazio('Ainda não há jogadores. Traz os dados do jogo em Dados.')]);
    medirBolsas.disconnect();medirBolsas.observe(album);
    caberNoEcra();
  };
  pintar();
}

/* ---- no computador: a Coleção cabe no ecrã e a roda do rato passa as páginas ---- */
const noComputador=matchMedia('screen and (min-width:1000px)');
// o que encolhe ou cresce em cada ecrã e a largura com que é desenhado
const porCaber={cartas:['#colecao .album-pasta',()=>duasFolhas.matches?760:460],stamps:['#vStamps .livro',()=>920]};
function ajustarAoEcra(){
  for(const[sel,largura]of Object.values(porCaber)){
    const e=document.querySelector(sel);if(!e)continue;
    e.style.zoom=e.style.width=e.style.marginInline='';
    if(!noComputador.matches||!e.offsetParent)continue;
    const base=largura(),disponivel=e.parentElement.clientWidth;
    e.style.width=base+'px';e.style.marginInline='auto';
    // o que vem por baixo (a nota do álbum) também tem de caber
    let depois=16;for(let x=e.nextElementSibling;x;x=x.nextElementSibling)depois+=x.offsetHeight+18;
    const alto=innerHeight-(e.getBoundingClientRect().top+scrollY)-depois;
    e.style.zoom=String(Math.max(.5,Math.min(1.7,alto/e.offsetHeight,disponivel/base)));
  }
}
// outra vez no quadro seguinte, para quando o ecrã ainda está a aparecer
function caberNoEcra(){const f=()=>{ajustarAoEcra();caberSemRolar()};f();requestAnimationFrame(f)}
addEventListener('resize',()=>{ajustarAoEcra();caberSemRolar()});
/* A estante e os livros das Molduras e Edições cabem sempre no ecrã, sem rolar */
function caberSemRolar(){
  const barra=document.querySelector('nav'),baixo=noComputador.matches?innerHeight:barra.getBoundingClientRect().top;
  const prova=document.querySelector('#vMolduras .prova');
  if(prova?.offsetParent)prova.style.height=Math.max(430,baixo-prova.getBoundingClientRect().top-scrollY-8)+'px';
  const estante=document.querySelector('#vEstante .estante');
  if(estante?.offsetParent){
    // o mesmo espaço entre a pesquisa e os livros de cima e entre as legendas de baixo e a barra
    Object.assign(estante.style,{zoom:'1',marginTop:'0px',width:'',marginInline:''});
    // a largura fica presa: senão, ao encolher, os livros alargavam e voltavam a crescer
    estante.style.width=estante.clientWidth+'px';estante.style.marginInline='auto';
    // num telemóvel ao alto a folga chega para o "?", que fica por cima dos livros
    const cima=document.querySelector('.topo').getBoundingClientRect().bottom,linha=innerWidth<600?31:12,r=estante.getBoundingClientRect();
    const z=Math.min(noComputador.matches?1.2:1,(baixo-cima-2*linha)/r.height),folga=(baixo-cima-r.height*z)/2;
    estante.style.zoom=String(z);if(z>1)estante.style.width=estante.parentElement.clientWidth/z+'px';estante.style.marginTop=(folga-(r.top-cima))/z+'px';
  }
  for(const capa of document.querySelectorAll(':is(#vMolduras,#vEdicoes) .livro>.capa'))if(capa.offsetParent)
    capa.style.height=Math.max(300,Math.min(760,baixo-capa.getBoundingClientRect().top-scrollY-10))+'px';
}
let ultimaRoda=0,ultimaViragem=0;
addEventListener('wheel',x=>{
  if(!noComputador.matches||(atual!=='cartas'&&atual!=='stamps')||x.ctrlKey||document.querySelector('dialog[open]')||x.target.closest?.('nav,#achados'))return;
  const agora=performance.now(),seguido=agora-ultimaRoda<120;ultimaRoda=agora;
  // a capa fechada e a contracapa já trataram deste gesto
  if(x.defaultPrevented){ultimaViragem=agora;return}
  x.preventDefault();
  const d=Math.abs(x.deltaX)>Math.abs(x.deltaY)?x.deltaX:x.deltaY;
  // um gesto, uma página: o deslizar do painel tátil manda dezenas de sinais seguidos
  if(Math.abs(d)<4||seguido||agora-ultimaViragem<600)return;
  ultimaViragem=agora;
  if(capaViva?.isConnected){if(d>0)capaViva.click();return}
  const s=d>0?1:-1;(atual==='cartas'?virarAlbum:virarPagina)(s);
},{passive:false});

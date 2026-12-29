/* ---------- Carta grande: o verso e o brilho ----------
   O verso diz porque é que a carta tem aquela moldura e aquela edição, só com o que os dados provam. */
function porqueDaMoldura(j,q){
  const atual=molduraDaCarta(j,q)||q.nivel[0],m=molduras.find(x=>x[0]===atual),n=m[2],nome=n?`Moldura dos ${n} jogos`:'Moldura normal';
  if(q.jogos==null)return[nome,'Ainda não se sabem os jogos pelo clube.'];
  const jogos=(q.falta?'pelo menos ':'')+(q.jogos===1?'1 jogo':milhar(q.jogos)+' jogos'),quando=patamaresDe(q).find(x=>x.n===n);
  if(!n){const s=molduras.at(-2)[2];return[nome,q.seguinte?.[2]===s?`Leva ${jogos} pelo clube. A primeira moldura chega aos ${s}.`:`Escolheste a normal. Já leva ${jogos} pelo clube.`]}
  return[nome,[quando?`Chegou aos ${n} jogos em ${epocaDoAno(quando.ano)}.`:`Passou os ${n} jogos pelo clube.`,`Leva ${jogos}.`,
    atual!==q.nivel[0]?`Já tem a dos ${q.nivel[2]}, mas escolheste esta.`:q.seguinte?`Faltam ${milhar(q.seguinte[2]-q.jogos)} para a dos ${q.seguinte[2]}.`:''].filter(Boolean).join(' ')];
}
function porqueDaEdicao(j,q){
  const k=especialDaCarta(j),id=j.id,ano=stampsDe(id).get(k);
  if(!k)return q.bolas.length&&notas.get(id)?.carta!=='nenhuma'?['Bola de Ouro',`Foi o melhor do mundo em ${q.bolas.join(', ')}.`]:null;
  const texto={
    toty:()=>{const a=Math.max(...totys().get(id).keys()),p=premiosDe(j).find(x=>x[2]===1&&x[0]===a+1&&x[1].startsWith('Equipa do Ano'));return`Entrou na ${p?.[1]||'Equipa do Ano'} em ${epocaDoAno(a)}.`},
    aniversario:()=>{const m=nascimentoDe(j)[0];return`Faz anos hoje: nasceu a ${m}.`},
    triplete:()=>`Ganhou campeonato, taça e Liga dos Campeões em ${epocaDoAno(ano-1)}.`,
    threepeat:()=>`Três Ligas dos Campeões seguidas, de ${epocaDoAno(ano-3)} a ${epocaDoAno(ano-1)}.`,
    capitao:()=>`Saiu da academia, foi capitão na época ${epocaDoAno(ano-1)}, ganhou a Liga dos Campeões e jogou a final.`,
    lenda:()=>`Passou os ${molduras[0][2]} jogos pelo clube.`,
    internacional:()=>{const n=internacionalizacoes(j);return(n?`${n} internacionalizações. `:'')+`Jogou pela seleção: ${torneiosDe(id).map(t=>t.n+' '+t.a).join(', ')}.`},
    goat:()=>{const x=lugarGoat(j);return`É o n.º ${x.lugar} da lista GOAT, com ${pts(x.pontos)}.`}
  }[k];
  return[nomesEspeciais[k],texto()];
}
function versoDaCarta(j){
  const q=conquistas(j),gr=areaDe(j)==='GR',num=v=>v==null?'—':milhar(v)+(q.falta?'+':'');
  const porque=(x)=>x&&el('span',{className:'v-porque'},el('b',{textContent:x[0]}),el('span',{textContent:x[1]}));
  const linha=(r,v)=>el('span',{},el('span',{textContent:r}),el('b',{textContent:v}));
  const jogou=new Set(q.casa.filter(x=>x.jogos>0).map(x=>anoDe(x.ano))),titulos=titulosDasEpocas();
  const ganhos=[['liga','Campeonato'],['taca','Taça'],['cl','Liga dos Campeões']].map(([t,nome])=>[[...jogou].filter(a=>titulos.get(a)?.has(t)).length,nome]).filter(x=>x[0]);
  return el('div',{className:'verso-carta'},
    el('strong',{textContent:curtoNome(j)}),porque(porqueDaEdicao(j,q)),porque(porqueDaMoldura(j,q)),
    el('span',{className:'v-historia'},el('small',{textContent:'No clube'}),
      linha('Épocas',q.epocas==null?'—':String(q.epocas)),linha('Jogos',num(q.jogos)),
      gr?linha('Sem sofrer',num(q.semSofrer)):linha('Golos',num(q.golosClube)),!gr&&linha('Assistências',num(q.assistClube)),
      linha('Cl. média',q.nota?dec(q.nota):'—'),
      ganhos.length>0&&el('em',{textContent:ganhos.map(([n,nome])=>nome+' ×'+n).join(' · ')})));
}
// A frente e o verso, com a inclinação e o brilho que seguem o dedo ou o rato
function virarCarta(carta,j,d){
  const verso=versoDaCarta(j),frente=el('div',{className:'face frente'},carta),costas=el('div',{className:'face costas'},verso);
  const brilha=carta.matches('.especial,.bola,:not(.normal)');
  if(brilha)for(const f of[frente,costas])f.append(el('i',{className:'brilho-c',ariaHidden:'true'}));
  const gira=el('div',{className:'gira'},frente,costas),caixa=el('div',{className:'carta-3d',title:'Tocar para virar'},el('div',{className:'inclina'},gira));
  const virar=sim=>{
    // o verso leva as cores que a carta tem neste momento
    for(const v of['--m','--liga','--base'])verso.style.setProperty(v,getComputedStyle(carta).getPropertyValue(v));
    d.dataset.virada=sim?'sim':'';gira.classList.toggle('virada',sim);frente.inert=sim;costas.inert=!sim;
  };
  costas.inert=true;if(d.dataset.virada)requestAnimationFrame(()=>virar(true));
  let inicio=null,arrastou=false;
  const seguir=e=>{
    const r=caixa.getBoundingClientRect(),x=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y=Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));
    if(inicio&&Math.hypot(e.clientX-inicio[0],e.clientY-inicio[1])>10)arrastou=true;
    caixa.classList.add('a-seguir');
    for(const[n,v]of[['--px',x*100+'%'],['--py',y*100+'%'],['--ry',(x-.5)*14+'deg'],['--rx',(.5-y)*10+'deg']])caixa.style.setProperty(n,v);
  };
  const largar=()=>{inicio=null;caixa.classList.remove('a-seguir');for(const n of['--rx','--ry','--px','--py'])caixa.style.removeProperty(n)};
  caixa.onpointerdown=e=>{inicio=[e.clientX,e.clientY];arrastou=false;seguir(e)};
  caixa.onpointermove=e=>{if(e.pointerType==='mouse'||inicio)seguir(e)};
  caixa.onpointerup=e=>{inicio=null;if(e.pointerType!=='mouse')largar()};
  caixa.onpointerleave=caixa.onpointercancel=largar;
  caixa.onclick=e=>{if(!arrastou&&!e.target.closest('.stamps-c img'))virar(!d.dataset.virada)};
  return{caixa,virar:()=>virar(!d.dataset.virada)};
}

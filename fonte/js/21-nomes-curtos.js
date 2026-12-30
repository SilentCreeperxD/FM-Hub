
/* ---------- Nomes que não cabem ----------
   Quando um nome é cortado numa caixa, tenta a inicial ("C. Ronaldo"); se nem assim couber, fica como estava.
   Não abrevia se dois jogadores ficassem iguais */
const abreviar=n=>{const p=n.trim().split(/\s+/);return p.length<2||p[0].endsWith('.')?n:p[0][0]+'. '+p.slice(1).join(' ')};
const cortado=e=>{
  const x=e.clientWidth?e:e.parentElement;if(!x?.clientWidth)return false;
  if(x.scrollWidth>x.clientWidth)return true;
  const s=getComputedStyle(x);
  if(s.webkitLineClamp>0&&x.scrollHeight>x.clientHeight+4)return true;
  // um nome partido a meio da palavra também não coube
  if(s.overflowWrap!=='anywhere')return false;
  x.style.overflowWrap='normal';const partido=x.scrollWidth>x.clientWidth;x.style.overflowWrap='';
  return partido;
};
function nomesQueCabem(){
  const curtos=new Map(),vezes=new Map();
  for(const j of jogadores.values()){const n=nomeDe(j),c=abreviar(n);if(c!==n)curtos.set(n,c)}
  for(const c of curtos.values())vezes.set(c,(vezes.get(c)||0)+1);
  if(!curtos.size)return;
  // primeiro lê-se tudo e só depois se escreve: alternar obrigava o ecrã a refazer-se a cada nome
  const ver=[];
  for(const e of document.querySelectorAll('strong,b,a,span,small,h2,h3,td,th,div')){
    if(e.childElementCount)continue;
    // volta a tentar com o nome inteiro: a caixa pode ter alargado
    if(e.dataset.inteiro){if(e.textContent===abreviar(e.dataset.inteiro))e.textContent=e.dataset.inteiro;delete e.dataset.inteiro}
    const n=e.textContent,c=curtos.get(n);
    if(c&&vezes.get(c)<2)ver.push([e,n,c]);
  }
  const apertados=ver.filter(([e])=>cortado(e));
  for(const[e,,c]of apertados)e.textContent=c;
  const semRemedio=new Set(apertados.filter(([e])=>cortado(e)));
  for(const x of apertados){const[e,n]=x;if(semRemedio.has(x))e.textContent=n;else{e.dataset.inteiro=n;e.title=n}}
}
let nomesPorVer=0;
const verNomes=()=>{if(!nomesPorVer)nomesPorVer=requestAnimationFrame(()=>{nomesPorVer=0;olhoNomes.disconnect();nomesQueCabem();vigiarNomes()})};
const olhoNomes=new MutationObserver(verNomes),vigiarNomes=()=>olhoNomes.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open']});
vigiarNomes();addEventListener('resize',verNomes);


/* ---------- Nomes que não cabem ----------
   Quando um nome é cortado numa caixa, tenta a inicial ("C. Ronaldo"), depois a inicial com o último apelido;
   nas peças do campo, que são pequenas, tenta ainda só o apelido. Se nem assim couber, fica como estava.
   Não abrevia se dois jogadores ficassem iguais */
const abreviar=n=>{const p=n.trim().split(/\s+/);return p.length<2||p[0].endsWith('.')?n:p[0][0]+'. '+p.slice(1).join(' ')};
const maisCurtos=n=>{const p=n.trim().split(/\s+/);return p.length<2||p[0].endsWith('.')?[]:[...new Set([abreviar(n),p[0][0]+'. '+p.at(-1),p.at(-1)])]};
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
  for(const j of jogadores.values()){const n=nomeDe(j),c=maisCurtos(n);if(!c.includes(n))vezes.set(n,(vezes.get(n)||0)+1);if(c.length)curtos.set(n,c)}
  for(const l of curtos.values())for(const c of l)vezes.set(c,(vezes.get(c)||0)+1);
  if(!curtos.size)return;
  for(const e of document.querySelectorAll('strong,b,a,span,small,h2,h3,td,th,div')){
    if(e.childElementCount)continue;
    // volta a tentar com o nome inteiro: a caixa pode ter alargado
    if(e.dataset.inteiro){if(maisCurtos(e.dataset.inteiro).includes(e.textContent))e.textContent=e.dataset.inteiro;delete e.dataset.inteiro}
    const n=e.textContent,l=curtos.get(n);
    if(!l||!cortado(e))continue;
    const serve=l.some(c=>{
      if(vezes.get(c)>1||!c.includes('.')&&!e.closest('.peca'))return false;
      e.textContent=c;return !cortado(e);
    });
    if(serve){e.dataset.inteiro=n;e.title=n}else e.textContent=n;
  }
}
let nomesPorVer=0;
const verNomes=()=>{if(!nomesPorVer)nomesPorVer=requestAnimationFrame(()=>{nomesPorVer=0;olhoNomes.disconnect();nomesQueCabem();vigiarNomes()})};
const olhoNomes=new MutationObserver(verNomes),vigiarNomes=()=>olhoNomes.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open']});
vigiarNomes();addEventListener('resize',verNomes);

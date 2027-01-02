
/* ---------- Nomes que não cabem ----------
   Quando um nome é cortado numa caixa, tenta a inicial ("C. Ronaldo"), depois a inicial com o último apelido;
   nas peças do campo, que são pequenas, tenta ainda só o apelido. Se nem assim couber, fica como estava.
   Não abrevia se dois jogadores ficassem iguais */
const abreviar=n=>{const p=n.trim().split(/\s+/);return p.length<2||p[0].endsWith('.')?n:p[0][0]+'. '+p.slice(1).join(' ')};
const maisCurtos=n=>{const p=n.trim().split(/\s+/);return p.length<2||p[0].endsWith('.')?[]:[...new Set([abreviar(n),p[0][0]+'. '+p.at(-1),p.at(-1)])]};
// Recebe todos os nomes de uma vez: mexer no ecrã entre duas medições obrigava a recalculá-lo por cada nome
function cortados(l){
  const sim=new Set(),porPartir=[];
  for(const e of l){
    const x=e.clientWidth?e:e.parentElement;if(!x?.clientWidth)continue;
    if(x.scrollWidth>x.clientWidth){sim.add(e);continue}
    const s=getComputedStyle(x);
    if(s.webkitLineClamp>0&&x.scrollHeight>x.clientHeight+4)sim.add(e);
    // um nome partido a meio da palavra também não coube
    else if(s.overflowWrap==='anywhere')porPartir.push([e,x]);
  }
  for(const[,x]of porPartir)x.style.overflowWrap='normal';
  for(const[e,x]of porPartir)if(x.scrollWidth>x.clientWidth)sim.add(e);
  for(const[,x]of porPartir)x.style.overflowWrap='';
  return sim;
}
function nomesQueCabem(){
  const curtos=new Map(),vezes=new Map();
  for(const j of jogadores.values()){const n=nomeDe(j),c=maisCurtos(n);if(!c.includes(n))vezes.set(n,(vezes.get(n)||0)+1);if(c.length)curtos.set(n,c)}
  for(const l of curtos.values())for(const c of l)vezes.set(c,(vezes.get(c)||0)+1);
  if(!curtos.size)return;
  const nomes=[];
  for(const e of document.querySelectorAll('strong,b,a,span,small,h2,h3,td,th,div')){
    if(e.childElementCount)continue;
    // volta a tentar com o nome inteiro: a caixa pode ter alargado
    if(e.dataset.inteiro){if(maisCurtos(e.dataset.inteiro).includes(e.textContent))e.textContent=e.dataset.inteiro;delete e.dataset.inteiro}
    if(curtos.has(e.textContent))nomes.push(e);
  }
  const mau=cortados(nomes);
  let faltam=nomes.filter(e=>mau.has(e)).map(e=>{const n=e.textContent,peca=e.closest('.peca');return{e,n,l:curtos.get(n).filter(c=>vezes.get(c)<=1&&(c.includes('.')||peca))}});
  // cada volta experimenta a forma seguinte em todos os que ainda não cabem
  while(faltam.length){
    for(const x of faltam)x.e.textContent=x.c=x.l.shift()??x.n;
    faltam=faltam.filter(x=>x.c!==x.n);
    const ainda=cortados(faltam.map(x=>x.e));
    faltam=faltam.filter(x=>{if(ainda.has(x.e))return true;x.e.dataset.inteiro=x.n;x.e.title=x.n});
  }
}
let nomesPorVer=0;
const verNomes=()=>{if(!nomesPorVer)nomesPorVer=requestAnimationFrame(()=>{nomesPorVer=0;olhoNomes.disconnect();nomesQueCabem();vigiarNomes()})};
const olhoNomes=new MutationObserver(verNomes),vigiarNomes=()=>olhoNomes.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open']});
vigiarNomes();addEventListener('resize',verNomes);

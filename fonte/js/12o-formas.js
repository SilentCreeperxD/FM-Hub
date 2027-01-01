/* ---------- A forma da carta diz o nível ----------
   Retângulo (base), escudo (Lenda do Clube e edições de clube), brasão (Internacional) e coroa (GOAT).
   Os pontos estão numa caixa de 100×140; o aro é um anel recortado com as cores da moldura. */
const curva=(a,c,b,n=8)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return[0,1].map(k=>u*u*a[k]+2*u*t*c[k]+t*t*b[k])});
const formasCarta={
  escudo:[[11,0],[89,0],[100,11],[100,126],[50,140],[0,126],[0,11]],
  brasao:[...curva([0,6],[25,14],[50,0]),...curva([50,0],[75,14],[100,6]),...curva([100,114],[100,134],[50,140]),...curva([50,140],[0,134],[0,114])],
  coroa:[[0,10],[14,5],[30,8],[50,0],[70,8],[86,5],[100,10],[100,126],[50,140],[0,126]]
};
function recorteForma(pontos,aro){
  const pc=([x,y])=>`${+x.toFixed(2)}% ${+(y/1.4).toFixed(2)}%`,fora=[...pontos,pontos[0]];
  if(!aro)return`polygon(${fora.map(pc).join(',')})`;
  return`polygon(evenodd,${[...fora,...fora.map(([x,y])=>[50+(x-50)*(1-aro/50),70+(y-70)*(1-aro/70)])].map(pc).join(',')})`;
}
/* A Lenda do Clube e a Arco-íris levam uma segunda linha à volta e uma coroa em cima, fora da carta.
   É uma imagem para sair também na carta partilhada. A caixa é maior do que a da carta: -20 -20 140 180 */
const coroaLinha={};
function desenhoCoroaLinha(iris){
  const tons=['#e0525c','#f08a3c','#f2cf4a','#62c46a','#47c6d2','#5a86e6','#9a63e6','#e264b0'];
  const[linha,coroa,aro,pontas,escuro]=iris?['url(#g)','#f2cf4a','#e0525c','#fff7e0','#1d1b26']:['#d3b6ff','#d3b6ff','#b384f0','#e6d5ff','#3a2068'];
  const svg=`<svg xmlns='http://www.w3.org/2000/svg' width='1400' height='1800' viewBox='-20 -20 140 180'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>${tons.map((c,i)=>`<stop offset='${i/7}' stop-color='${c}'/>`).join('')}</linearGradient></defs>`+
    `<path d='M9 -4.500H91L104.500 9V129L50 145 -4.500 129V9Z' fill='none' stroke='${linha}' stroke-width='1.300'/>`+
    `<g transform='translate(50 -1) scale(.55)'><path d='M-17 6L-19 -11 -9 -3 0 -15 9 -3 19 -11 17 6Z' fill='${coroa}' stroke='${escuro}' stroke-width='1.200' stroke-linejoin='round'/><rect x='-17' y='7' width='34' height='4' rx='1' fill='${aro}' stroke='${escuro}' stroke-width='.800'/><g fill='${pontas}'><circle cy='-2' r='3'/><circle cx='-19' cy='-11' r='2.200'/><circle cx='19' cy='-11' r='2.200'/><circle cy='-15' r='2.400'/></g></g></svg>`;
  return'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
function coroarCarta(carta){
  const iris=carta.classList.contains('mx-iris'),lenda=carta.classList.contains('lenda')&&(!carta.classList.contains('especial')||carta.classList.contains('com-moldura'));
  if(!iris&&!lenda)return false;
  const k=iris?'iris':'lenda';
  carta.append(el('img',{className:'coroa-linha',alt:'',src:coroaLinha[k]??=desenhoCoroaLinha(iris)}));
  return true;
}
function darForma(carta,k){
  const forma=k==='goat'?'coroa':k==='internacional'?'brasao':k&&k!=='aniversario'||carta.classList.contains('lenda')?'escudo':'';
  if(!forma)return carta;
  const dentro=carta.querySelector('.dentro'),aro=el('i',{className:'aro'});
  carta.classList.add('forma','forma-'+forma);
  dentro.style.clipPath=recorteForma(formasCarta[forma]);
  const coroada=forma==='escudo'&&coroarCarta(carta);
  aro.style.clipPath=recorteForma(formasCarta[forma],coroada?3.6:carta.classList.contains('com-moldura')?3.4:2);
  dentro.append(aro);
  return carta;
}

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
function darForma(carta,k){
  const forma=k==='goat'?'coroa':k==='internacional'?'brasao':k&&k!=='aniversario'||carta.classList.contains('lenda')?'escudo':'';
  if(!forma)return carta;
  const dentro=carta.querySelector('.dentro'),aro=el('i',{className:'aro'});
  carta.classList.add('forma','forma-'+forma);
  dentro.style.clipPath=recorteForma(formasCarta[forma]);
  aro.style.clipPath=recorteForma(formasCarta[forma],carta.classList.contains('com-moldura')?3.4:2);
  dentro.append(aro);
  return carta;
}

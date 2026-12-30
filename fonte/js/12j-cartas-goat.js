/* ---------- Cartas GOAT ----------
   Uma por patamar da lista: top 100, 50, 25, 10, 3.º, 2.º e 1.º. O fundo vai atrás da foto; o logótipo, o patamar,
   o lugar e os pontos vão à frente, para nenhuma foto os tapar. O lugar lê-se sempre da lista, nada se grava. */
const patamaresGoat=[ // [até que lugar, chave, cor dos detalhes, fundo, sombra, centro]
  [1,'1','#f2c14e','#100c07','#1c150b','#2a1f0c'],[2,'2','#ffffff','#56647a','#465368'],[3,'3','#ffd0a6','#8a4a1f','#743c17'],
  [10,'10','#ffd34d','#a3152a','#870f21'],[25,'25','#d9b3ff','#4f237c','#411c68'],[50,'50','#8fd3ff','#14477d','#0f3a68'],[100,'100','#7ef0b0','#0e6a48','#0a573b']];
const goatOuro='#f2c14e',goatAmarelo='#ffd34d',goatPreto='#17120a';
const sForma=(d,f,x='')=>`<path d='${d}' fill='${f}' ${x}/>`;
const sTraco=(d,c,w,x='')=>`<path d='${d}' fill='none' stroke='${c}' stroke-width='${w}' stroke-linecap='round' ${x}/>`;
const sAro=(y,r,cor,w,dentro='none')=>`<circle cx='50' cy='${y}' r='${r}' fill='${dentro}' stroke='${cor}' stroke-width='${w}'/>`;
const sBola=(x,y,r,f,extra='')=>`<circle cx='${x}' cy='${y}' r='${r}' fill='${f}' ${extra}/>`;
const sTexto=(x,y,s,t,f)=>`<text x='${x}' y='${y}' font-family='Arial Black,Arial,sans-serif' font-weight='900' font-size='${s}' fill='${f}' text-anchor='middle'>${t}</text>`;
const sEstrelas=(l,cor)=>l.map(([x,y,s])=>`<path transform='translate(${x} ${y}) scale(${s})' d='M0-5L1.5-1.6 5-1.5 2.3 1 3.2 4.6 0 2.6-3.2 4.6-2.3 1-5-1.5-1.5-1.6Z' fill='${cor}'/>`).join('');
const sLosango=(x,y,cor)=>sForma(`M${x} ${y-6}L${x+4.5} ${y}L${x} ${y+6}L${x-4.5} ${y}Z`,cor);
function sLouros(cor,q,de){
  let s='';
  for(const e of[1,-1])for(let i=0;i<q;i++){
    const a=(de+i*(70-de)/(q-1))*Math.PI/180,x=(50-e*43*Math.cos(a)).toFixed(1),y=(40+43*Math.sin(a)).toFixed(1);
    s+=`<ellipse cx='${x}' cy='${y}' rx='4.6' ry='1.9' fill='${cor}' transform='rotate(${(e*(60-i*66/(q-1))).toFixed(1)} ${x} ${y})'/>`;
  }
  return s;
}
const sRaios=cor=>[...Array(28)].map((_,i)=>{
  const a=i*Math.PI/14,p=(t,r)=>(50+r*Math.cos(t)).toFixed(1)+' '+(48+r*Math.sin(t)).toFixed(1),b=a+Math.PI/14*.8;
  return sForma(`M${p(a,20)}L${p(a,100)}L${p(b,100)}L${p(b,20)}Z`,cor,"opacity='.13'");
}).join('');
// o bode de pé, pousado no aro
const sBode=()=>"<g transform='translate(50 38.6) scale(1.15) translate(-54 -36)'><g transform='translate(0 4)'>"
  +sForma('M41 19C45 17 52 18 56 18L59 10C60 8 62 7 64 8L68 12C68 14 66 15 64 14.5L62 14L61 22C60 25 58 26 57 27L58 32H55.5L54 27L47 27L45 32H42.5L43.5 26C41 25 40 23 40 21L37 18L40 18Z',goatOuro)
  +sTraco('M46 27L47.5 31.5M55 26.5L53 31.5','#a87412',1.6)+sForma('M60 9C58 3 52 1 47 4C52 4 56 6 58 11Z','#fff1c9')+sForma('M60 10L55 11L58.5 12.5Z','#a87412')
  +sBola(63.2,10.3,.7,goatPreto)+sForma('M64.5 14.5L65 19L62 14.5Z','#fff1c9')+'</g></g>';
function fundoGoat([,k,m,b,sombra,centro]){
  const chao=`<rect width='100' height='142' fill='${b}'/>`+sForma('M0 86L100 34V86Z',sombra),anel=sAro(45,33,m,1.6);
  if(k==='100')return chao+anel;
  if(k==='50')return chao+anel+sAro(45,38,m,.9)+sLosango(13,71,m)+sLosango(87,71,m);
  if(k==='25')return chao+sTraco('M-4 40L50 0L104 40',m,1)+sEstrelas([[14,70,.9],[86,70,.9]],m);
  if(k==='10')return chao+sLouros(m,7,35)+sTraco('M4 70V24M96 70V24',m,1)+sEstrelas([[50,7,.9],[41,8,.6],[59,8,.6]],m);
  if(k==='1')return chao+sAro(62,22,goatOuro,1.6,centro)+sLouros(goatOuro,7,35)+sEstrelas([[8,72,.8],[92,72,.8]],goatOuro)+sBode();
  return chao+sRaios(m)+sAro(50,27,m,1.4,sombra)+sAro(50,30,goatOuro,.6)+sLouros(m,8,30)+sEstrelas([[10.5,75,.9],[89.5,75,.9]],m);
}
const sPlaca=(x,y,w,h,cor,fundo=goatPreto)=>sForma(`M${x} ${y}H${x+w}V${y+h-4}L${x+w/2} ${y+h}L${x} ${y+h-4}Z`,fundo)
  +sForma(`M${x+1.2} ${y+1.2}H${x+w-1.2}V${y+h-4.7}L${x+w/2} ${y+h-1.3}L${x+1.2} ${y+h-4.7}Z`,'none',`stroke='${cor}' stroke-width='.7'`);
const sMarca=()=>sPlaca(4,4,27,18,goatOuro)+sTexto(17.5,13.2,6.2,'G.O.A.T',goatOuro)+sEstrelas([[17.5,17.5,.42]],goatOuro);
// o canto direito: coroa no 1.º, medalha no 2.º e 3.º, placa do patamar nos outros
function sDistintivo(k,m){
  if(k==='1')return`<g transform='translate(84 11)'>${sForma('M-7 4L-8-5L-3.5-1L0-7L3.5-1L8-5L7 4Z',goatOuro)}<rect x='-7' y='5' width='14' height='2' fill='${goatOuro}'/></g>`;
  if(k==='2'||k==='3'){
    const escuro=k==='2'?'#252e3d':'#3f1f0a';
    return sForma('M76 3H82L87 15H81Z','#fff')+sForma('M94 3H88L81 15H87Z',escuro)+sBola(84,19,8.6,goatPreto)+sBola(84,19,7.6,m)+sBola(84,19,5.8,'none',`stroke='${escuro}' stroke-width='.7'`)
      +[...Array(16)].map((_,i)=>sBola((84+6.7*Math.cos(i*Math.PI/8)).toFixed(2),(19+6.7*Math.sin(i*Math.PI/8)).toFixed(2),.45,escuro)).join('')+sTexto(84,21.9,8,k,escuro);
  }
  return sPlaca(69,4,27,20,goatOuro)+sTexto(82.5,10.5,4.6,'TOP','#fff')+sTexto(82.5,19.2,k==='100'?9.2:10.5,k,m);
}
// A moldura do nome na ficha: os enfeites da carta do patamar, deitados. Fora do top 100 fica só a marca
function molduraGoat(lugar){
  const[,k,m,b,sombra]=patamaresGoat.find(x=>lugar<=x[0])||[0,'','#f2c14e','#2b2619','#221e13'];
  const g=(t,c)=>`<g transform='${t}'>${c}</g>`,louros=cor=>g('translate(50 8) scale(1 .7) translate(-50 -23)',sLouros(cor,7,8)),lados=(x,cor)=>sEstrelas([[x,44,.9],[100-x,44,.9]],cor);
  let v=`<rect width='100' height='58' fill='${b}'/>`+(sombra?sForma('M0 58L100 14V58Z',sombra):'');
  if(k==='50')v+=sLosango(9,43,m)+sLosango(91,43,m);
  if(k==='25')v+=sTraco('M-4 34L50 2L104 34',m,1)+lados(9,m);
  if(k==='10')v+=louros(m)+sEstrelas([[50,7,1],[40,9,.65],[60,9,.65]],m);
  if(k==='3')v+=g('translate(0 -19)',sRaios(m))+louros(m)+sAro(29,27,m,1.1)+sAro(29,30,goatOuro,.5)+lados(8,m);
  if(k==='2')v+=g('translate(0 -19)',sRaios(m))+louros(m)+lados(8,m);
  if(k==='1')v+=louros(goatOuro)+lados(8,goatOuro)+g('translate(50 18) scale(.5) translate(-50 -26)',sBode());
  v+="<rect x='.8' y='.8' width='98.4' height='56.4' rx='5' fill='none' stroke='#0d0a05' stroke-width='1.6'/>";
  if(k==='1')v+=`<rect x='1.9' y='1.9' width='96.2' height='54.2' rx='4' fill='none' stroke='${goatOuro}' stroke-width='.6'/>`;
  v+=g('translate(3.5 3.5) scale(.78) translate(-4 -4)',sMarca());
  if(k)v+=g(k.length>1?'translate(75.5 3.5) scale(.78) translate(-69 -4)':'translate(86 11) scale(.85) translate(-84 -14)',k==='1'?g('translate(0 3)',sDistintivo(k,m)):sDistintivo(k,m));
  return{chave:k,cor:b,img:`data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='1000' height='580' viewBox='0 0 100 58'>${v}</svg>`)}`};
}
function frenteGoat([,k,m,b],lugar,pontos,semPlacas){ // no pódio da lista vão sem placas: o lugar já se vê e os pontos vão por baixo do nome
  // moldura preta por dentro da borda dourada; só o 1.º leva a segunda linha de ouro
  let s="<rect x='.9' y='.9' width='98.2' height='139.7' rx='4.4' fill='none' stroke='#0d0a05' stroke-width='1.8'/>";
  if(k==='1')s+=`<rect x='2.1' y='2.1' width='95.8' height='137.3' rx='3.4' fill='none' stroke='${goatOuro}' stroke-width='.7'/>`;
  s+=sMarca()+sDistintivo(k,m);
  if(semPlacas)return s;
  const cor=k==='1'?goatOuro:goatAmarelo,fundo=k==='1'?goatPreto:b,n=milhar(Math.round(pontos)).replace(/\D/g,' ');
  s+=sPlaca(3,34,28,23,cor,fundo)+sTexto(17,47,lugar>9?11.5:13,'#'+lugar,cor)+sTexto(17,52.5,4,'LUGAR','#fff');
  return s+sPlaca(69,34,28,23,cor,fundo)+sTexto(83,45.8,n.length>5?6.9:8,n,cor)+sTexto(83,52.5,4,'PONTOS','#fff');
}
const svgGoat=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='1000' height='1415' viewBox='0 0 100 141.5'>${s}</svg>`);
// o lugar do jogador na lista, só se estiver no top 100
const lugarGoat=j=>{const x=goatLista().find(y=>y.j?.id===j.id);return x&&x.lugar<=100?x:null};
function vestirGoat(carta,j,eu){
  const p=patamaresGoat.find(x=>eu.lugar<=x[0]),[,k,m,b]=p,dentro=carta.querySelector('.dentro');
  carta.classList.add('especial','esp-goat','goat-'+k);carta.title=`GOAT #${eu.lugar}`;
  for(const[n,v]of[['--m',m],['--base',b],['--liga',`linear-gradient(${goatOuro},${goatOuro})`]])carta.style.setProperty(n,v);
  dentro.prepend(el('img',{src:svgGoat(fundoGoat(p)),alt:'',className:'goat-fundo'}));
  dentro.querySelector('.veu').after(el('img',{src:svgGoat(frenteGoat(p,eu.lugar,eu.pontos)),alt:`Lugar ${eu.lugar} da lista GOAT, ${pts(eu.pontos)}`,className:'goat-frente'}));
  carta.querySelector('.topo-c').replaceChildren();
  carta.querySelector('.meta-c')?.remove();
  return carta;
}

/* ---------- Temas novos: Passagem de Ano, Carnaval e Santos Populares ----------
   Cada um traz a carta, o cenário da app, o que se mexe, o topo, os enfeites do ícone e do logótipo e o menu inicial.
   Juntam-se aos temas de 12e, 24 e 25; este ficheiro tem de vir antes de 24-temas-ui.js. Os Santos só aparecem a quem está em Portugal. */
let emPortugal=()=>navigator.language==='pt-PT'||['Europe/Lisbon','Atlantic/Azores','Atlantic/Madeira'].includes(Intl.DateTimeFormat().resolvedOptions().timeZone);
const temasNovos=(()=>{
const R=n=>Math.round(n*10)/10;
let s=1;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
const svg=(w,h,c,x='')=>`<svg xmlns="http://www.w3.org/2000/svg" width="${R(w)}" height="${R(h)}" viewBox="0 0 ${R(w)} ${R(h)}" ${x}>${c}</svg>`;
const g=(x,y,e,c,r=0)=>`<g transform="translate(${R(x)} ${R(y)}) rotate(${r}) scale(${e})">${c}</g>`;
const de=(l,i)=>l[i%l.length];
const faixas=(W,H,cores)=>cores.map(([p,c])=>`<rect y="${R(H*p)}" width="${W}" height="${R(H-H*p)}" fill="${c}"/>`).join('');
const fio=(x,y,c='#e8c15a')=>`<path d="M${R(x)} 0V${R(y)}" stroke="${c}" stroke-width="1" opacity=".75"/>`;
const chao=(W,H,y,a,c)=>{let d=`M0 ${H}V${y}`;for(let x=0;x<=W+40;x+=40)d+=`L${x} ${R(y+Math.sin(x/70+1)*a)}`;return `<path d="${d}V${H}z" fill="${c}"/>`};
const grinalda=(W,y,fundo,n,peca,fio2='#f4f7fb')=>{let o='';const p=W/n;let c=0;for(let j=0;j<n;j++){o+=`<path d="M${R(j*p)} ${y}Q${R(j*p+p/2)} ${y+2*fundo} ${R((j+1)*p)} ${y}" fill="none" stroke="${fio2}" stroke-width="1" opacity=".8"/>`;for(let k=1;k<8;k++){const t=k/8;o+=peca(j*p+t*p,y+4*fundo*t*(1-t),c++)}}return o};
// confetes e serpentinas
const confete=(x,y,c,r,e=1)=>`<rect x="-3" y="-1.5" width="6" height="3" rx=".8" fill="${c}" transform="translate(${R(x)} ${R(y)}) rotate(${R(r)}) scale(${e})"/>`;
const chuva=(W,H,y0,n,cores,o=.9)=>{let t='';for(let i=0;i<n;i++)t+=confete(rnd()*W,y0+rnd()*(H-y0),de(cores,i),rnd()*180,.8+rnd()*.6);return `<g opacity="${o}">${t}</g>`};
const serpentina=(x,y,len,c,w=3)=>{let d=`M${R(x)} ${R(y)}`;for(let i=0;i<len;i+=24)d+=`q14 6 0 12t0 12`;return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`};
const fogo=(x,y,r,c,o=1)=>{let d='',p='';for(let i=0;i<16;i++){const a=i*Math.PI/8,k=i%2?.68:1;d+=`M${R(x+Math.cos(a)*r*.3*k)} ${R(y+Math.sin(a)*r*.3*k)}L${R(x+Math.cos(a)*r*.8*k)} ${R(y+Math.sin(a)*r*.8*k)}`;p+=`<circle cx="${R(x+Math.cos(a)*r*k)}" cy="${R(y+Math.sin(a)*r*k)}" r="${R(Math.max(.6,r/26))}" fill="${c}"/>`}
  return `<g opacity="${o}"><path d="${d}" stroke="${c}" stroke-width="${R(Math.max(.6,r/30))}" stroke-linecap="round"/>${p}<circle cx="${R(x)}" cy="${R(y)}" r="${R(r*.08)}" fill="#fff"/></g>`};
const balao=(c,d)=>`<path d="M0 20q-4 8 2 16t-2 16" fill="none" stroke="#e9eef7" stroke-width=".9" opacity=".8"/><ellipse rx="14" ry="18" fill="${c}"/><path d="M-3 17h6l-3 4z" fill="${c}"/><ellipse cx="-5" cy="-7" rx="3.500" ry="6" fill="${d}" opacity=".7" transform="rotate(25 -5 -7)"/>`;
// Passagem de Ano: o ano que aí vem, pelo relógio do aparelho (em dezembro é o seguinte; em janeiro já é o atual)
const anoQueVem=(d=new Date())=>d.getFullYear()+(d.getMonth()>5?1:0);
// algarismos desenhados (6×10 cada), para saírem iguais em todo o lado, também na imagem partilhada
const tracos=['M1 0H5Q6 0 6 1V9Q6 10 5 10H1Q0 10 0 9V1Q0 0 1 0Z','M1 2L3 0V10','M0 2.500Q0 0 3 0T6 2.500Q6 4 4 5.800L0 10H6','M0 0H6L2.500 4Q6 4 6 7T3 10Q1 10 0 8.500','M4.500 10V0L0 7H6','M6 0H.5L0 4.500Q1 3.800 3 3.800Q6 3.800 6 6.900T3 10Q1 10 0 8.800','M5 0Q0 2 0 6.500Q0 10 3 10T6 7Q6 4 3 4T0 6.500','M0 0H6L2 10','M3 0C-.5 0-.5 4.800 3 4.800C7 4.800 7 10 3 10C-1 10-1 4.800 3 4.800C6.500 4.800 6.500 0 3 0Z','M1 10Q6 8 6 3.500Q6 0 3 0T0 3Q0 6 3 6T6 3.500'];
// (x,y) é o meio do topo; a é a altura
const ano=(x,y,a)=>{const n=[...String(anoQueVem())],d=n.map((c,i)=>`<path transform="translate(${i*9} 0)" d="${tracos[c]}"/>`).join('');
  return `<g transform="translate(${R(x-(n.length*9-3)*a/20)} ${R(y)}) scale(${R(a/10*100)/100})" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#e8c15a" stroke-width="3.400" opacity=".3">${d}</g><g stroke="#f2cf6b" stroke-width="1.900">${d}</g><g stroke="#fff6d8" stroke-width=".5">${d}</g></g>`};
const taca=`<path d="M-7-22h14l-1.500 14q-1 5-5.500 5.500T-5.500-8z" fill="#f4f7fb" opacity=".35"/><path d="M-6.500-15h13l-1 7q-1 4-5.500 4.500T-5.500-8z" fill="#f2cf6b"/><path d="M0-3v14M-6 12h12" stroke="#f4f7fb" stroke-width="1.800" stroke-linecap="round"/><g fill="#fff"><circle cx="-2" cy="-13" r="1"/><circle cx="2" cy="-18" r="1.200"/><circle cy="-25" r="1.400"/></g>`;
const garrafa=`<path d="M-10 10V-16q0-6 6-11v-13h8v13q6 5 6 11v26q0 4-4 4h-12q-4 0-4-4z" fill="#1f5a45"/><rect x="-4.500" y="-42" width="9" height="9" rx="1.500" fill="#e8c15a"/><rect x="-10" y="-12" width="20" height="15" fill="#f5e6b8"/><path d="M-6-7h12M-4-2h8" stroke="#a8842c" stroke-width="1.500"/>`;
const relogio=`<circle r="22" fill="#e8c15a"/><circle r="18" fill="#fdf6e3"/><path d="M0-15v3M15 0h-3M0 15v-3M-15 0h3" stroke="#3a2c10" stroke-width="2"/><path d="M0 0V-12M0 0L-2-10" stroke="#3a2c10" stroke-width="2.400" stroke-linecap="round"/><circle r="2" fill="#3a2c10"/>`;
// Carnaval
const mascara=(c,d)=>`<path d="M-24-6Q-12-16 0-6Q12-16 24-6Q24 8 13 11Q5 12 0 4Q-5 12-13 11Q-24 8-24-6Z" fill="${c}"/><ellipse cx="-11" cy="0" rx="6" ry="3.500" fill="#1c0f2a" transform="rotate(10 -11 0)"/><ellipse cx="11" cy="0" rx="6" ry="3.500" fill="#1c0f2a" transform="rotate(-10 11 0)"/><path d="M-22-7q-4-14 6-20q0 10 8 15zM22-7q4-14-6-20q0 10-8 15zM0-7q-7-12 0-22q7 10 0 22z" fill="${d}"/>`;
const bobo=`<path d="M-20 6C-30-2-30-14-24-18C-20-10-10-10-7-4C-8-16-4-26 0-28C4-26 8-16 7-4C10-10 20-10 24-18C30-14 30-2 20 6Z" fill="#5a2a8a"/><path d="M-7-4C-8-16-4-26 0-28C4-26 8-16 7-4Z" fill="#2fbf71"/><path d="M7-4C10-10 20-10 24-18C30-14 30-2 20 6Z" fill="#e8463c"/><rect x="-21" y="2" width="42" height="8" rx="4" fill="#ffcf2e"/><g fill="#ffcf2e"><circle cx="-24" cy="-19" r="4"/><circle cy="-29" r="4"/><circle cx="24" cy="-19" r="4"/></g>`;
// Santos Populares
const manjerico=`<path d="M-13 0h26l-4 18h-18z" fill="#b8552e"/><rect x="-15" y="-4" width="30" height="7" rx="2" fill="#d4693c"/><g fill="#3f8f46"><circle cx="-10" cy="-10" r="8"/><circle cx="10" cy="-10" r="8"/><circle cy="-15" r="11"/></g><g fill="#58ab55"><circle cx="-6" cy="-15" r="4"/><circle cx="7" cy="-12" r="3.500"/><circle cx="1" cy="-21" r="4"/></g><path d="M2-18L9-38" stroke="#7a5a30" stroke-width="1.500"/><circle cx="10" cy="-40" r="6" fill="#e8463c"/><circle cx="10" cy="-40" r="2.500" fill="#ff8a7a"/><path d="M10-33h16v9H10z" fill="#fff7e0"/><path d="M13-30h10M13-27h7" stroke="#8a6446" stroke-width="1"/>`;
const sardinha=`<path d="M-20 0Q-8-10 10-4L22-10L18 0L22 10L10 4Q-8 10-20 0Z" fill="#9fc6dc"/><path d="M-20 0Q-8-10 10-4L14-2Q-4-4-20 0Z" fill="#4f7fa3"/><circle cx="-13" cy="-1.500" r="1.800" fill="#12202c"/><path d="M-8-5q3 5 0 10" fill="none" stroke="#4f7fa3" stroke-width="1"/>`;
const lanterna=(c,d)=>`<path d="M0-16v-4" stroke="#f4f7fb" stroke-width="1"/><rect x="-6" y="-16" width="12" height="3" fill="${d}"/><ellipse rx="12" ry="13" fill="${c}"/><path d="M-12 0h24M-10-7h20M-10 7h20M0-13v26" stroke="${d}" stroke-width="1" fill="none"/><rect x="-6" y="12" width="12" height="3" fill="${d}"/>`;
const bandeirinha=cs=>(x,y,i)=>`<path d="M${R(x-7)} ${R(y-.5)}h14v13l-7-5-7 5z" fill="${de(cs,i)}"/>`;
const casas=(W,y)=>{let o='';const cs=['#e9d8a6','#e79a7a','#a9c7e8','#f2efe6','#d9b3d0'];for(let x=-6,i=0;x<W;i++){const w=44+rnd()*26,h=50+rnd()*56;o+=`<rect x="${R(x)}" y="${R(y-h)}" width="${R(w)}" height="${R(h+60)}" fill="${de(cs,i)}" opacity=".55"/><path d="M${R(x-3)} ${R(y-h)}l${R(w/2+3)}-14 ${R(w/2+3)} 14z" fill="#7a3428"/>`;
  for(let ly=y-h+10;ly<y-14;ly+=22)for(let lx=x+8;lx<x+w-12;lx+=18)o+=`<rect x="${R(lx)}" y="${R(ly)}" width="8" height="11" rx="1" fill="${rnd()<.55?'#ffd97a':'#3a2a52'}"/>`;x+=w}return o};

const coresAno=['#ffd97a','#f4f7fb','#8fd4ff','#ff9ec4'],coresCar=['#ffcf2e','#2fbf71','#e8463c','#35c2e8','#ff7ac8'],coresSan=['#e8463c','#ffd23f','#2fbf71','#35a8e8','#f4f7fb'];

/* ---- cartas (100×140) ---- */
const carta=c=>`<svg xmlns='http://www.w3.org/2000/svg' width='1000' height='1400' viewBox='0 0 100 140' preserveAspectRatio='xMidYMid slice'>${c}</svg>`;
s=5;
const cartas={
anonovo:[carta(`<path d="M0 0h100v140H0z" fill="#0e1738"/><path d="M50 0h50v62z" fill="#16235a"/><path d="M0 44L62 140H0z" fill="#111c48"/>${fogo(17,24,15,'#ffd97a')}${fogo(83,34,13,'#f4f7fb',.9)}${fogo(76,11,8,'#ff9ec4',.9)}${fogo(12,58,8,'#8fd4ff',.85)}${fogo(91,66,7,'#ffd97a',.8)}${chuva(100,88,4,60,coresAno,.8)}${ano(50,4.500,11)}${g(10,75,.42,taca,-14)}${g(90,77,.42,taca,14)}`)],
carnaval:[carta(`<path d="M0 0h100v140H0z" fill="#4b1f78"/><path d="M50 40L0 0h34z M50 40L66 0h34z M50 40L100 50v34z M50 40L0 84V50z" fill="#5f2b96"/>${serpentina(8,-4,72,'#ffcf2e',2)}${serpentina(20,-4,30,'#2fbf71',1.6)}${serpentina(92,-4,66,'#35c2e8',2)}${serpentina(80,-4,28,'#ff7ac8',1.6)}${chuva(100,88,2,80,coresCar)}${g(16,22,.5,mascara('#ffcf2e','#2fbf71'),-18)}${g(85,30,.42,mascara('#35c2e8','#ff7ac8'),16)}`)],
santos:[carta(`<path d="M0 0h100v140H0z" fill="#123a6e"/><path d="M0 34h100v106H0z" fill="#1a4f8c"/><path d="M0 60h100v80H0z" fill="#2a66a3"/>${grinalda(100,5,6,2,(x,y,i)=>`<path d="M${R(x-3)} ${R(y)}h6v6l-3-2.200-3 2.200z" fill="${de(coresSan,i)}"/>`)}${grinalda(100,17,8,1,(x,y,i)=>`<path d="M${R(x-3)} ${R(y)}h6v6l-3-2.200-3 2.200z" fill="${de(coresSan,i+2)}"/>`)}${g(12,42,.55,lanterna('#e8463c','#ffd23f'))}${g(89,48,.55,lanterna('#ffd23f','#e8463c'))}${g(13,74,.42,manjerico)}${g(87,70,.45,sardinha,-12)}`)]};

/* ---- cenário atrás da app: fundo (parado), vivos (o que se mexe) e topo ---- */
const h_=H=>H*.583;
const fogosDe=(W,h)=>[[.18,.34,54,'#ffd97a'],[.78,.5,46,'#8fd4ff'],[.52,.24,34,'#ff9ec4'],[.88,.22,26,'#f4f7fb'],[.36,.62,30,'#f4f7fb']].map(([x,y,r,c])=>[W*x,h*y,r,c]);
const fundo={
anonovo(W,H,v){s=17;const h=h_(H);let o=faixas(W,h,[[0,'#070b22'],[.3,'#0d1440'],[.55,'#17205a'],[.78,'#2a2c6e']]);
  for(let i=0;i<90;i++)o+=`<circle cx="${R(rnd()*W)}" cy="${R(rnd()*h*.85)}" r="${R(.4+rnd())}" fill="#fff" opacity="${R(.25+rnd()*.5)}"/>`;
  if(!v)for(const[x,y,r,c]of fogosDe(W,h))o+=fogo(x,y,r,c);
  o+=ano(W/2,h*.75,Math.min(64,W*.16));
  // a cidade ao longe, com o rio à frente
  o+=`<rect y="${R(h)}" width="${W}" height="${R(H-h)}" fill="#0c1234"/>`;
  for(let x=0;x<W;){const w=18+rnd()*30,a=26+rnd()*74;o+=`<rect x="${R(x)}" y="${R(h+30-a)}" width="${R(w)}" height="${R(a)}" fill="#090d26"/>`;for(let ly=h+38-a;ly<h+22;ly+=11)for(let lx=x+4;lx<x+w-4;lx+=8)if(rnd()<.3)o+=`<rect x="${R(lx)}" y="${R(ly)}" width="3" height="5" fill="#ffd97a" opacity=".8"/>`;x+=w+1}
  o+=`<rect y="${R(h+30)}" width="${W}" height="${R(H-h)}" fill="#111a48"/>`;
  for(let i=0;i<150;i++){const y=h+38+rnd()*(H-h-40),l=8+rnd()*26;o+=`<rect x="${R(rnd()*W)}" y="${R(y)}" width="${R(l)}" height="2" rx="1" fill="${de(['#ffd97a','#8fd4ff','#ff9ec4'],i)}" opacity="${R(.12+rnd()*.3)}"/>`}
  return svg(W,H,o)},
carnaval(W,H,v){s=23;const h=h_(H),cx=W*.5;let o=faixas(W,H,[[0,'#2a0f4e'],[.2,'#3d1668'],[.4,'#56207f'],[.58,'#7a2a86'],[.72,'#4a1a68'],[.88,'#2c0f48']]);
  for(let i=0;i<9;i++){const a=(i-4)*.34;o+=`<path d="M${R(cx)} ${R(h+60)}L${R(cx+Math.sin(a-.07)*H)} ${R(h+60-Math.cos(a-.07)*H)}L${R(cx+Math.sin(a+.07)*H)} ${R(h+60-Math.cos(a+.07)*H)}z" fill="#fff" opacity=".045"/>`}
  o+=serpentina(W*.07,-6,h*.8,'#ffcf2e',5)+serpentina(W*.17,-6,h*.4,'#2fbf71',4)+serpentina(W*.84,-6,h*.55,'#35c2e8',5)+serpentina(W*.94,-6,h*.85,'#ff7ac8',4);
  o+=g(W*.24,h*.5,1.4,mascara('#ffcf2e','#2fbf71'),-14)+g(W*.76,h*.66,1.15,mascara('#35c2e8','#ff7ac8'),12);
  if(!v)o+=chuva(W,H,0,170,coresCar,.85);
  o+=chao(W,H,R(h+150),10,'#230b3a')+chuva(W,H,h+170,220,coresCar,.55);
  return svg(W,H,o)},
santos(W,H,v){s=29;const h=h_(H);let o=faixas(W,H,[[0,'#0a1f45'],[.2,'#12346a'],[.38,'#24538a'],[.5,'#6a6a94'],[.57,'#c4787a']]);
  o+=`<circle cx="${R(W*.8)}" cy="${R(h*.3)}" r="30" fill="#f6ecd0"/>`;
  for(let i=0;i<50;i++)o+=`<circle cx="${R(rnd()*W)}" cy="${R(rnd()*h*.6)}" r="${R(.4+rnd())}" fill="#fff" opacity="${R(.25+rnd()*.5)}"/>`;
  o+=casas(W,h+40);
  for(const[y,f,n,k]of[[h-70,26,1,0],[h-18,18,2,2]])o+=grinalda(W,R(y),f,n*Math.max(1,Math.round(W/400)),(x,yy,i)=>bandeirinha(coresSan)(x,yy,i+k));
  // calçada, com o manjerico e a sardinha no pão
  o+=`<rect y="${R(h+96)}" width="${W}" height="${R(H-h)}" fill="#3b3550"/>`;
  for(let y=h+102,l=0;y<H;y+=15,l++)for(let x=(l%2)*11-8;x<W;x+=22)o+=`<rect x="${R(x)}" y="${R(y)}" width="19" height="12" rx="4" fill="${rnd()<.5?'#514a6a':'#474060'}"/>`;
  o+=g(W*.13,h+170,1.5,manjerico)+g(W*.86,h+200,1.2,manjerico)+g(W*.68,h+164,1.3,`<ellipse cy="6" rx="30" ry="9" fill="#d9a05b"/><ellipse cy="3" rx="27" ry="6" fill="#f0c583"/>${sardinha}`,-6);
  return svg(W,H,o)}};
const tira=(W,H,n,o,d,c)=>({c:'an-neve',x:0,y:-o,w:W,h:H+o,s:svg(o,o,c),st:`--t:${o}px;animation-duration:${d}s`});
const tiras=(W,H,cores,lista)=>lista.map(([n,t,d,op])=>{let f='';for(let i=0;i<n;i++)f+=confete(5+rnd()*(t-10),5+rnd()*(t-10),de(cores,i),rnd()*180).replace('<rect ',`<rect opacity="${op}" `);return tira(W,H,n,t,d,f)});
const vivos={
anonovo(W,H){const h=h_(H);s=37;return[...fogosDe(W,h).map(([x,y,r,c],i)=>({c:'an-fogo',x:x-r-3,y:y-r-3,w:2*r+6,h:2*r+6,s:svg(2*r+6,2*r+6,fogo(r+3,r+3,r,c)),st:`animation-delay:-${R(i*1.3)}s;animation-duration:${R(3.4+i*.6)}s`})),...tiras(W,H,coresAno,[[10,260,22,.6],[7,330,15,.85]])]},
carnaval(W,H){s=41;return tiras(W,H,coresCar,[[18,230,17,.65],[11,310,11,.95]])},
santos(W,H){const h=h_(H),o=[];
  // os balões sobem devagar e as lanternas balançam
  [[.12,.36,'#e8463c',0],[.63,.2,'#ffd23f',1],[.9,.55,'#2fbf71',2]].forEach(([x,y,c,i])=>o.push({c:'an-vai',x:W*x,y:h*y,w:30,h:58,s:svg(30,58,g(15,19,1,balao(c,'#fff'))),st:`--dx:${[16,-20,-12][i]}px;--dy:${[-44,-30,-56][i]}px;animation-duration:${[11,13,15][i]}s`}));
  [.08,.3,.52,.74,.93].forEach((x,i)=>o.push({c:'an-balanco',x:W*x-14,y:h+22,w:28,h:38,s:svg(28,38,g(14,22,1,lanterna(de(['#e8463c','#ffd23f','#35a8e8'],i),'#fff3c4'))),st:`transform-origin:50% 0;animation-delay:-${R(i*.7)}s`}));
  return o}};
const topos={
anonovo:W=>{s=43;let o=grinalda(W,2,11,Math.max(2,Math.round(W/170)),(x,y,i)=>`<circle cx="${R(x)}" cy="${R(y+3)}" r="${i%2?2.600:3.600}" fill="${i%2?'#f4f7fb':'#e8c15a'}"/>`,'#e8c15a');for(const[x,l,c]of[[.04,24,'#e8c15a'],[.33,14,'#f4f7fb'],[.66,16,'#e8c15a'],[.96,26,'#f4f7fb']])o+=serpentina(W*x,0,l,c,1.6);return svg(W,36,o)},
carnaval:W=>{s=47;let o=grinalda(W,2,12,Math.max(2,Math.round(W/190)),(x,y,i)=>`<path d="M${R(x-7)} ${R(y-.5)}h14l-7 13z" fill="${de(coresCar,i)}"/>`);o+=serpentina(W*.02,0,48,'#ffcf2e',2)+serpentina(W*.98,0,48,'#2fbf71',2)+chuva(W,40,0,26,coresCar);return svg(W,40,o)},
santos:W=>{let o=grinalda(W,2,11,Math.max(2,Math.round(W/180)),bandeirinha(coresSan));return svg(W,40,o)}};
const luzes={anonovo(W){const n=Math.max(2,Math.round(W/170)),p=W/n,o=[];for(let i=0;i<n;i++)o.push({c:'an-pisca',x:i*p+p/2-11,y:16,w:22,h:22,s:svg(22,22,fogo(11,11,10,'#ffd97a')),st:`animation-delay:-${R(i*.6)}s`});return o}};

/* ---- o ícone do Plantel (na grelha de 24) e o logótipo (26×24) ---- */
const cabecas={
anonovo:'<g stroke="none"><path d="M5.200 4.600L10.400-3.400l3.800 8z" fill="#e8c15a"/><path d="M7.200 1.500l5.500.6-.8-1.900-3.400-.4zM9-1.300l1.900.2-.5-1.400z" fill="#1b2a5e"/><circle cx="10.400" cy="-3.600" r="1.500" fill="#f4f7fb"/><circle cx="3.200" cy="0" r=".7" fill="#ff9ec4"/><circle cx="16.400" cy="-.8" r=".7" fill="#8fd4ff"/><circle cx="15.200" cy="2.600" r=".6" fill="#ffd97a"/></g>',
carnaval:'<g stroke="none"><path d="M4.200 4.800C1.600 3.400 1.600.6 2.800-.6c1 1.800 3 1.600 4 2.800C6.600-.8 7.800-2.800 9.200-3.400c1.400.6 2.600 2.600 2.200 5.600 1-1.200 3-1 4-2.800 1.200 1.200 1.200 4-1.200 5.400z" fill="#8a3fd1"/><path d="M6.800 2.200c-.2-3 1-5 2.400-5.600 1.400.6 2.600 2.600 2.200 5.600z" fill="#2fbf71"/><rect x="4" y="3.900" width="10.400" height="2.100" rx="1" fill="#ffcf2e"/><g fill="#ffcf2e"><circle cx="2.600" cy="-.9" r="1.200"/><circle cx="9.200" cy="-3.800" r="1.200"/><circle cx="15.600" cy="-.9" r="1.200"/></g></g>',
santos:'<g stroke="none"><ellipse cx="9" cy="4.200" rx="8.200" ry="2" fill="#d9a945"/><path d="M5 4.200C5 .4 6.800-1 9-1s4 1.400 4 5.200z" fill="#f0c964"/><path d="M5.100 2.200h7.800l.1 1.800H5z" fill="#e8463c"/><circle cx="12.800" cy="2.400" r="1.500" fill="#e8463c"/><circle cx="12.800" cy="2.400" r=".6" fill="#ffd23f"/></g>'};
const marcas={
anonovo:fogo(12,12,11,'#ffd97a')+fogo(21,5,5,'#f4f7fb'),
carnaval:g(13,14,.5,mascara('#ffcf2e','#2fbf71')),
santos:g(10,16,.4,manjerico)};
const cores={anonovo:['#1b2a5e','#e8c15a','#f4f7fb'],carnaval:['#56207f','#ffcf2e','#2fbf71'],santos:['#1c5590','#ffd23f','#f4f7fb']};

/* ---- menu inicial: topo (190 de alto), chão (130), chapéu no logótipo (64×52) e o que se mexe ---- */
const inicio={
anonovo:{
  topo(W){s=53;let o=grinalda(W,3,12,Math.max(2,Math.round(W/170)),(x,y,i)=>`<circle cx="${R(x)}" cy="${R(y+3)}" r="${i%2?2.800:4}" fill="${i%2?'#f4f7fb':'#e8c15a'}"/>`,'#e8c15a');
    for(const[x,y,r,c]of[[.1,76,30,'#ffd97a'],[.24,128,18,'#ff9ec4'],[.88,70,28,'#8fd4ff'],[.76,132,20,'#ffd97a'],[.93,150,13,'#f4f7fb']])o+=fogo(W*x,y,r,c);
    return svg(W,190,o+chuva(W,185,30,40,coresAno,.7)+ano(W/2,32,30))},
  chao(W){s=59;let o=chao(W,130,110,4,'#111a48')+chao(W,130,120,3,'#0b1030')+chuva(W,128,108,90,coresAno,.8);
    o+=g(30,116,1.1,garrafa,-8)+g(62,108,1,taca,8)+g(W-64,108,1,taca,-10)+g(W-34,104,1,taca,10)+g(W-112,104,1,relogio);
    if(W>700)o+=g(W*.22,116,1.2,garrafa,6)+g(W*.78,104,1.2,relogio);
    return svg(W,130,o)},
  chapeu:svg(64,52,`<path d="M12 46L36 6l18 40z" fill="#e8c15a"/><path d="M18 36l32 4-3-7-23-3zM27 21l15 2-3-7-7-1z" fill="#1b2a5e"/><rect x="9" y="42" width="48" height="8" rx="4" fill="#f4f7fb"/><circle cx="36" cy="6" r="6" fill="#f4f7fb"/>`)},
carnaval:{
  topo(W){s=61;let o=grinalda(W,3,13,Math.max(2,Math.round(W/190)),(x,y,i)=>`<path d="M${R(x-8)} ${R(y-1)}h16l-8 16z" fill="${de(coresCar,i)}"/>`);
    o+=serpentina(W*.06,0,96,'#ffcf2e',3)+serpentina(W*.17,0,48,'#2fbf71',3)+serpentina(W*.83,0,72,'#35c2e8',3)+serpentina(W*.94,0,120,'#ff7ac8',3);
    o+=fio(W*.26,82)+g(W*.26,96,.8,mascara('#35c2e8','#ff7ac8'),-10)+fio(W*.74,102)+g(W*.74,116,.8,mascara('#ffcf2e','#2fbf71'),10);
    return svg(W,190,o+chuva(W,180,30,50,coresCar))},
  chao(W){s=67;let o=chao(W,130,110,4,'#3d1668')+chao(W,130,121,3,'#2a0f4e')+chuva(W,128,104,150,coresCar);
    o+=g(40,104,.9,bobo,-12)+g(98,116,.8,mascara('#e8463c','#ffcf2e'),8)+g(W-44,106,.9,mascara('#2fbf71','#35c2e8'),-10)+g(W-106,114,.7,bobo,10);
    if(W>700)o+=g(W*.22,108,1.1,mascara('#ff7ac8','#ffcf2e'),-6)+g(W*.78,104,1,bobo,-6);
    return svg(W,130,o)},
  chapeu:svg(64,52,g(32,38,1.05,bobo))},
santos:{
  topo(W){let o=grinalda(W,3,13,Math.max(2,Math.round(W/190)),bandeirinha(coresSan))+grinalda(W,34,18,Math.max(1,Math.round(W/380)),(x,y,i)=>Math.abs(x-W/2)>110?bandeirinha(coresSan)(x,y,i+2):'');
    for(const[x,y,c]of[[.09,92,'#e8463c'],[.2,128,'#ffd23f'],[.82,112,'#35a8e8'],[.92,86,'#2fbf71']])o+=fio(W*x,y-18,'#f4f7fb')+g(W*x,y,1,lanterna(c,'#fff3c4'));
    return svg(W,190,o)},
  chao(W){let o=chao(W,130,110,3,'#514a6a')+chao(W,130,121,2,'#3b3550');
    for(let x=6,i=0;x<W;x+=21,i++)o+=`<rect x="${x}" y="${114+i%2*7}" width="17" height="6" rx="3" fill="#6a6288" opacity=".7"/>`;
    o+=g(36,104,1.15,manjerico)+g(88,116,1,sardinha,-8)+g(W-42,108,1,manjerico)+g(W-104,116,1.1,sardinha,170);
    if(W>700)o+=g(W*.22,106,1.3,manjerico)+g(W*.78,104,1.4,manjerico);
    return svg(W,130,o)},
  chapeu:svg(64,52,`<ellipse cx="32" cy="40" rx="31" ry="9" fill="#d9a945"/><path d="M14 40C13 16 22 9 32 9s19 7 18 31q-18 7-36 0z" fill="#f0c964"/><path d="M14 31q18 7 36 0v7q-18 8-36 0z" fill="#e8463c"/><circle cx="48" cy="31" r="7" fill="#e8463c"/><circle cx="48" cy="31" r="3" fill="#ffd23f"/>`)}};
function vivosInicio(k,W,H){
  s=71;
  if(k==='anonovo')return[...tiras(W,H,coresAno,[[9,250,22,.7],[6,330,15,.9]]),...[[.1,76,30,'#ffd97a'],[.88,70,28,'#8fd4ff']].map(([x,y,r,c],i)=>({c:'an-fogo',x:W*x-r-3,y:y-r-3,w:2*r+6,h:2*r+6,s:svg(2*r+6,2*r+6,fogo(r+3,r+3,r,c)),st:`animation-delay:-${i*2}s;animation-duration:4s`}))];
  if(k==='carnaval')return tiras(W,H,coresCar,[[14,230,17,.7],[9,310,11,.95]]);
  if(k==='santos')return[[.06,.4,'#e8463c'],[.9,.3,'#ffd23f']].map(([x,y,c],i)=>({c:'an-vai',x:W*x-10,y:H*y,w:30,h:58,s:svg(30,58,g(15,19,1,balao(c,'#fff'))),st:`--dx:${i?-14:14}px;--dy:-46px;animation-duration:${11+i*3}s`}));
  return[];
}
return{anoQueVem,cartas,fundo,vivos,topos,luzes,cabecas,marcas,cores,inicio,vivosInicio};
})();
Object.assign(desenhosTema,temasNovos.cartas);

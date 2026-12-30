/* ---------- Tema da época no menu inicial ----------
   Sem cenário atrás: só enfeites no topo, no emblema, nos cartões (estilo.css) e no chão. */
var enfeitesInicio=(()=>{
const R=n=>Math.round(n*10)/10;
let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
const svg=(w,h,c)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${R(w)}" height="${R(h)}" viewBox="0 0 ${R(w)} ${R(h)}">${c}</svg>`;
const g=(x,y,e,c,r=0)=>`<g transform="translate(${R(x)} ${R(y)}) rotate(${r}) scale(${e})">${c}</g>`;
const fio=(x,y,c='#e8b84a')=>`<path d="M${R(x)} 0V${R(y)}" stroke="${c}" stroke-width="1" opacity=".8"/>`;
// Natal
const bola=c=>`<rect x="-3" y="-13" width="6" height="5" rx="1" fill="#e8b84a"/><circle r="10" fill="${c}"/><path d="M-9.500 2Q0 7 9.500 2" stroke="#fff" stroke-width="1.500" fill="none" opacity=".7"/><circle cx="-3.500" cy="-4" r="2.500" fill="#fff" opacity=".85"/>`;
const estrela=c=>`<path d="M0-10L2.900-3.100 10-2.600 4.600 2.100 6.200 9 0 5.200-6.200 9-4.600 2.100-10-2.600-2.900-3.100Z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
const bengala=`<path d="M0 22V-6a7 7 0 0 1 14 0" fill="none" stroke="#f4f7fb" stroke-width="5" stroke-linecap="round"/><path d="M0 22V-6a7 7 0 0 1 14 0" fill="none" stroke="#d5404c" stroke-width="5" stroke-dasharray="4 5"/>`;
const agulhas=(x,y,a,len)=>{let o='';for(let i=0;i<len;i+=3.500)o+=`<path d="M${i} 0l8 -7M${i} 0l8 7" stroke="${['#1f6b43','#2c8555','#15503a'][Math.round(i/3.500)%3]}" stroke-width="1.700" stroke-linecap="round"/>`;return g(x,y,1,o,a)};
const pinheiro=h=>{let o=`<rect x="-4" y="-10" width="8" height="12" fill="#5a3a28"/>`;for(let i=0;i<3;i++){const t=-h+i*h*.23,b=t+h*.43,w=h*(.17+i*.08);o+=`<path d="M0 ${R(t)}L${R(w)} ${R(b)}H${R(-w)}Z" fill="${i%2?'#1f6b43':'#2a7d50'}"/><path d="M${R(-w*.8)} ${R(b-3)}Q0 ${R(b+2)} ${R(w*.7)} ${R(b-9)}" stroke="#e8b84a" stroke-width="1.300" fill="none"/>`;for(const k of[-.5,.1,.6])o+=`<circle cx="${R(w*k)}" cy="${R(b-5-k*4)}" r="2.600" fill="${['#ff6b76','#ffd97a','#7fd0ff'][(i+Math.round(k*2)+3)%3]}"/>`}return o+g(0,-h-2,.7,estrela('#ffd97a'))};
const prenda=(w,h,c,f)=>`<rect x="${-w/2}" y="${-h}" width="${w}" height="${h}" rx="2" fill="${c}"/><rect x="${-w/2-2}" y="${-h-5}" width="${w+4}" height="7" rx="2" fill="${c}"/><path d="M-3 ${-h-5}h6V0h-6z" fill="${f}"/><path d="M0 ${-h-5}c-12-2-10-14 0-3c10-11 12 1 0 3z" fill="${f}"/>`;
const boneco=`<ellipse cy="0" rx="24" ry="4" fill="#000" opacity=".2"/><circle cy="-17" r="18" fill="#f4f7fb"/><circle cy="-44" r="12.500" fill="#f4f7fb"/><path d="M-12-36q12 7 24 0l1 6q-13 7-26 0z" fill="#d5404c"/><path d="M7-31l5 16-7 1-3-15z" fill="#d5404c"/><circle cx="-4" cy="-47" r="1.800" fill="#1c1418"/><circle cx="5" cy="-47" r="1.800" fill="#1c1418"/><path d="M0-43l13 2-13 3z" fill="#f68a28"/><circle cy="-22" r="2" fill="#1c1418"/><circle cy="-13" r="2" fill="#1c1418"/><path d="M-16-24l-13-9m4 3l-6 1M16-24l13-9m-4 3l1-7" stroke="#8a5a34" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-12-54h24M-8-55v-13h16v13" stroke="#1c1418" stroke-width="4" fill="#1c1418"/><path d="M-8-58h16" stroke="#d5404c" stroke-width="3"/>`;
// Halloween
const teia=`<path d="M0 0L96 0M0 0L86 38M0 0L60 70M0 0L28 92M0 0L0 100M62 0Q50 13 55 25Q38 28 39 45Q20 45 18 60Q6 54 0 64M36 0Q29 8 32 15Q22 16 23 27Q11 27 11 35Q4 32 0 37" fill="none" stroke="#cbb8ee" stroke-width="1" opacity=".7"/>`;
const aranha=`<path d="M-4-3l-8-5-3 4M-5 0l-10-1-2 5M-4 3l-8 5-1 5M4-3l8-5 3 4M5 0l10-1 2 5M4 3l8 5 1 5" fill="none" stroke="#0d0716" stroke-width="1.600" stroke-linecap="round"/><ellipse cy="1" rx="6" ry="7.500" fill="#0d0716"/><circle cx="-2.200" cy="5" r="1.300" fill="#ff8a2a"/><circle cx="2.200" cy="5" r="1.300" fill="#ff8a2a"/>`;
const morcego=c=>`<path d="M0 0L1-2 1.600-.6 2.600-2 3 0C5-3 8-3 11-1C9-1 8.600 1 8.600 2C7 .6 6 1.200 5.600 2.800C4.500 1.500 3 2 1.800 4C.8 2-.8 2-1.800 4C-3 2-4.500 1.500-5.600 2.800C-6 1.200-7 .6-8.600 2C-8.600 1-9-1-11-1C-8-3-5-3-3 0L-2.600-2-1.600-.6-1-2Z" fill="${c}"/>`;
const abobora=`<path d="M-2-17q0-8 7-10l3 4q-5 2-4 6z" fill="#5f9433"/><ellipse cx="-11" cy="0" rx="11" ry="17" fill="#c95f12"/><ellipse cx="11" rx="11" ry="17" fill="#c95f12"/><ellipse cx="-5" rx="11" ry="18" fill="#e8761a"/><ellipse cx="5" rx="11" ry="18" fill="#e8761a"/><ellipse rx="9" ry="18" fill="#f68a28"/><path d="M-12-4l5-6 4 7zM12-4l-5-6-4 7zM-14 5l6 3 3-3 5 4 5-4 3 3 6-3q-4 11-14 11T-14 5z" fill="#ffd36a"/>`;
const gato=`<ellipse rx="26" ry="3.500" fill="#000" opacity=".25"/><path d="M14-4q22 0 16-22q-3-9 4-12q-14-2-12 12q4 16-12 14z" fill="#0d0716"/><path d="M-16 0q-4-30 12-32q18 2 18 32z" fill="#0d0716"/><circle cx="-6" cy="-38" r="12" fill="#0d0716"/><path d="M-17-42l1-15 10 9zM5-42L4-57-6-48z" fill="#0d0716"/><ellipse cx="-11" cy="-39" rx="2.600" ry="3.400" fill="#ffd23f"/><ellipse cx="-1" cy="-39" rx="2.600" ry="3.400" fill="#ffd23f"/><path d="M-11-42v6M-1-42v6" stroke="#0d0716" stroke-width="1.200"/>`;
// Páscoa
const flor=(x,y,r,c)=>{let o='';for(let i=0;i<5;i++){const a=i*2*Math.PI/5-Math.PI/2;o+=`<circle cx="${R(x+Math.cos(a)*r)}" cy="${R(y+Math.sin(a)*r)}" r="${R(r*.85)}" fill="${c}"/>`}return o+`<circle cx="${R(x)}" cy="${R(y)}" r="${R(r*.65)}" fill="#f6d877"/>`};
const ovo=(c,k)=>`<path d="M0-10C5-10 8-2 8 3C8 8.500 4.500 11 0 11C-4.500 11-8 8.500-8 3C-8-2-5-10 0-10Z" fill="${c}"/>${k?'<path d="M-7.500 0L-4.500-2.500-1.500 0 1.500-2.500 4.500 0 7.500-2" fill="none" stroke="#fff" stroke-width="1.400"/>':'<path d="M-7.300-1Q0 2 7.300-1M-8 4Q0 7 8 4" fill="none" stroke="#fff" stroke-width="1.400"/>'}`;
const ramo=(()=>{let o=`<path d="M-6 6Q50 24 118 8M26 14Q36 40 24 66M66 16Q76 30 88 38M2 30Q14 62 4 96" fill="none" stroke="#8a6446" stroke-width="3" stroke-linecap="round"/>`;
  [[20,12,7],[44,22,5],[60,10,6],[84,14,4.500],[104,8,5],[118,8,3.500],[28,42,5],[24,66,6],[14,48,4],[6,78,5],[4,96,4],[88,38,5],[72,26,3.500]].forEach(([x,y,r],i)=>o+=flor(x,y,r,['#f3b6cb','#f7cbd9','#e99ab8'][i%3]));return o})();

// Verão
const estrelaMar=c=>`<path d="M0-11L3-3.500 11-3 5 2.500 7 10 0 6-7 10-5 2.500-11-3-3-3.500Z" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><circle cy="0" r="1.200" fill="#fff"/><circle cx="0" cy="-5" r=".9" fill="#fff"/>`;
const folha=(a,l,c)=>{let d='';for(let t=.12;t<1;t+=.075){const x=l*t,y=l*.34*t*t-l*.1*t,c2=16*(1-t)+6;d+=`M${R(x)} ${R(y)}l${R(c2*.9)} ${R(-c2*.45)}M${R(x)} ${R(y)}l${R(c2*.7)} ${R(c2*.95)}`}return `<g transform="rotate(${a})${Math.abs(a)>90?' scale(1 -1)':''}"><path d="M0 0Q${R(l*.5)} ${R(-l*.12)} ${l} ${R(l*.24)}" fill="none" stroke="${c}" stroke-width="3.500" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="3.200" stroke-linecap="round"/></g>`};
const guardaSol=`<path d="M0-48L8 30" stroke="#8a4b2a" stroke-width="4" stroke-linecap="round"/><g transform="translate(0 -44) rotate(-6)"><path d="M-46 8Q-40-30 0-32Q40-30 46 8Q35 0 23 8Q12 0 0 8Q-12 0-23 8Q-35 0-46 8Z" fill="#ff5d73"/><path d="M-23 8Q-20-24 0-32Q20-24 23 8Q12 0 0 8Q-12 0-23 8Z" fill="#fff"/><path d="M0 8Q-6-18 0-32Q6-18 0 8Z" fill="#ffd23f"/><circle cy="-33" r="3" fill="#ffd23f"/></g>`;
const bolaPraia=`<circle r="17" fill="#fff"/><path d="M0 0L0-17A17 17 0 0 1 14.700-8.500ZM0 0L14.700 8.500A17 17 0 0 1 0 17ZM0 0L-14.700 8.500A17 17 0 0 1-14.700-8.500Z" fill="#ff5d73"/><path d="M0 0L14.700-8.500A17 17 0 0 1 14.700 8.500ZM0 0L-14.700-8.500A17 17 0 0 1 0-17Z" fill="#14998a"/><circle r="4" fill="#ffd23f"/>`;
const castelo=`<path d="M-26 0v-18h6v-5h5v5h4v-18h5v-6h4v6h4v-6h4v6h5v18h4v-5h5v5h6V0z" fill="#ffd98a"/><path d="M-5 0v-10a5 5 0 0 1 10 0V0z" fill="#b9793a"/><path d="M0-47v-14l12 4-12 4" fill="#ff5d73" stroke="#8a4b2a" stroke-width="1.500"/>`;

const chao=(W,H,y,a,c)=>{let d=`M0 ${H}V${y}`;for(let x=0;x<=W+40;x+=40)d+=`L${x} ${R(y+Math.sin(x/70+1)*a)}`;return `<path d="${d}V${H}z" fill="${c}"/>`};
const TOPO=190,CHAO=130;
const temas={
natal:{
  topo(W){let o='';const n=Math.max(2,Math.round(W/150)),p=W/n;
    for(let i=0;i<n;i++){for(let k=0;k<=14;k++){const t=k/14;o+=agulhas(i*p+t*p-8,3+Math.sin(t*Math.PI)*16,Math.cos(t*Math.PI)*24,16)}}
    for(let i=0;i<=n;i++)o+=g(i*p,12,.8,`<path d="M0 0c-16-10-22 2-12 8M0 0c16-10 22 2 12 8" fill="#d5404c"/><path d="M-2 2l-6 18M2 2l8 16" stroke="#d5404c" stroke-width="4"/><circle r="4.500" fill="#b8303c"/>`);
    for(let i=0;i<n;i++)o+=g(i*p+p/2,30,.65,bola(i%2?'#e8b84a':'#d5404c'));
    // enfeites pendurados dos lados
    for(const[x,y,e,f]of[[.07,74,1.1,()=>bola('#d5404c')],[.17,108,.85,()=>estrela('#ffd97a')],[.27,62,.7,()=>bola('#e8b84a')],[.73,128,.95,()=>bola('#2f9a62')],[.8,84,.7,()=>estrela('#ffd97a')]])o+=fio(W*x,y-10*e)+g(W*x,y,e,f());
    return svg(W,TOPO,o)},
  chao(W){let o=chao(W,CHAO,102,5,'#f1f4fb')+chao(W,CHAO,116,4,'#d9e0f0');
    o+=g(34,108,1,pinheiro(86))+g(78,112,1,pinheiro(52))+g(108,118,.8,prenda(26,20,'#d5404c','#ffd97a'))+g(132,120,.7,prenda(24,28,'#2f9a62','#f4f7fb'))+g(W-112,116,.95,boneco)+g(W-146,119,.8,prenda(28,18,'#e8b84a','#d5404c'))+g(W*.5-48,104,.8,bengala,-18);
    if(W>700)o+=g(W*.2,110,1,pinheiro(74))+g(W*.8,108,1,pinheiro(92))+g(W*.7,118,1,prenda(30,24,'#7a4fb5','#ffd97a'));
    return svg(W,CHAO,o)},
  chapeu:svg(64,52,`<path d="M10 40C8 20 22 2 40 6C52 9 58 20 59 30L48 24 50 40Z" fill="#d5404c"/><path d="M10 40C12 24 22 12 36 9C28 18 24 30 24 40Z" fill="#b8303c"/><rect x="4" y="36" width="52" height="13" rx="6.500" fill="#f4f7fb"/><circle cx="58" cy="33" r="6" fill="#f4f7fb"/>`)},
halloween:{
  topo(W){let o=teia+`<g transform="translate(${W} 0) scale(-1 1)">${teia}</g>`;
    o+=fio(W*.17,92,'#cbb8ee')+g(W*.17,100,1,aranha)+fio(W*.76,112,'#cbb8ee')+g(W*.76,118,.75,aranha);
    o+=`<path d="M${W*.3} 6a15 15 0 1 0 14 21a12 12 0 0 1-14-21z" fill="#f5e6b8"/>`;
    for(const[x,y,e]of[[.45,20,1.2],[.57,44,.8],[.7,24,1],[.25,66,.7]])o+=g(W*x,y,e,morcego('#14091f'));
    return svg(W,TOPO,o)},
  chao(W){let o=chao(W,CHAO,112,5,'#1c0f2a');
    o+=g(32,102,1.25,abobora)+g(70,112,.8,abobora)+g(108,114,1,`<path d="M-13 6v-26q0-13 13-13t13 13V6z" fill="#6b5a86"/><path d="M-6-19h12M0-26v16" stroke="#2a1b3e" stroke-width="2.500"/>`)+g(W-110,116,1,gato)+g(W-24,116,.8,abobora)+g(W*.5+22,121,.45,abobora)+g(W*.5-58,121,.45,abobora);
    if(W>700)o+=g(W*.22,104,1.3,abobora)+g(W*.78,100,1.5,abobora);
    return svg(W,CHAO,o)},
  chapeu:svg(64,52,`<path d="M16 40L34 2c4 4 2 10 8 8l8 30z" fill="#4a2d7a"/><path d="M19 33h29l2 7H16z" fill="#ff8a2a"/><rect x="28" y="33" width="9" height="7" fill="none" stroke="#f5e6b8" stroke-width="2"/><ellipse cx="33" cy="43" rx="31" ry="7" fill="#4a2d7a"/>`)},
pascoa:{
  topo(W){let o=ramo+`<g transform="translate(${W} 0) scale(-1 1)"><g transform="scale(.85)">${ramo}</g></g>`;
    for(const[x,y,c,k]of[[.25,74,'#e79ab6',0],[.33,48,'#eecb78',1],[.68,56,'#8ecbb3',0],[.8,100,'#a795dc',1]])o+=fio(W*x,y-12,'#f4f1f8')+g(W*x,y,1.2,ovo(c,k));
    return svg(W,TOPO,o)},
  chao(W){s=19;let o=chao(W,CHAO,108,5,'#5f9a5f')+chao(W,CHAO,120,4,'#416650');
    for(let x=4;x<W;x+=13){const y=110+Math.sin(x/70+1)*5+rnd()*12;o+=`<path d="M${x} ${R(y)}l-4-9M${x} ${R(y)}v-12M${x} ${R(y)}l4-9" stroke="#8fc57f" stroke-width="1.600" fill="none" stroke-linecap="round"/>`;if(rnd()<.3&&x>130)o+=flor(x+5,y-8,2.8,['#f3b6cb','#f4f1f8','#eecb78'][Math.floor(rnd()*3)])}
    o+=desenhosUI.coelha(48,116,.38)+g(100,112,1.2,ovo('#e79ab6',0),-12)+g(120,117,.9,ovo('#eecb78',1),14)+g(W-34,108,1.6,ovo('#a795dc',1),10)+g(W-62,116,1.1,ovo('#8ecbb3',0),-10)+g(W*.5+60,120,.8,ovo('#e79ab6',1),16)+g(W*.5-60,120,.7,ovo('#8ecbb3',0),-14);
    if(W>700)o+=g(W*.22,106,1.8,ovo('#8ecbb3',1),8)+desenhosUI.coelha(W*.76,116,.34);
    return svg(W,CHAO,o)},
  chapeu:svg(64,52,`<ellipse cx="22" cy="27" rx="8" ry="25" fill="#f6f3ef" transform="rotate(-14 22 27)"/><ellipse cx="44" cy="27" rx="8" ry="25" fill="#f6f3ef" transform="rotate(18 44 27)"/><ellipse cx="22" cy="28" rx="3.500" ry="17" fill="#f2a0c0" transform="rotate(-14 22 28)"/><ellipse cx="44" cy="28" rx="3.500" ry="17" fill="#f2a0c0" transform="rotate(18 44 28)"/>`)},
verao:{
  topo(W){const cs=['#ffd23f','#24d0c0','#f4f7fb','#ff8a5c'];let o=`<circle r="46" fill="#ffd23f"/>`;
    for(let a=6;a<90;a+=19)o+=`<path d="M56 0H76" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" transform="rotate(${a})"/>`;
    let c=0;const n=Math.max(2,Math.round(W/200)),p=W/n;for(let j=0;j<n;j++){o+=`<path d="M${j*p} 2Q${j*p+p/2} 46 ${(j+1)*p} 2" fill="none" stroke="#f4f7fb" stroke-width="1.200"/>`;for(let k=1;k<9;k++){const t=k/9,x=j*p+t*p,y=2+88*t*(1-t);if(j||k>2)o+=`<path d="M${R(x-8)} ${R(y-1)}h16l-8 16z" fill="${cs[c++%4]}"/>`}}
    o+=`<g transform="translate(${W+6} 140)">${folha(-178,84,'#14998a')}${folha(148,70,'#24d0c0')}${folha(-140,62,'#0f7c72')}</g>`;
    return svg(W,TOPO,o)},
  chao(W){let o=chao(W,CHAO,106,4,'#ffd98a')+chao(W,CHAO,119,3,'#ffcb6b');
    o+=g(52,92,1,guardaSol)+g(112,112,.95,bolaPraia)+g(W-116,116,1,castelo)+g(W-30,118,.9,estrelaMar('#ff5d73'),14)+g(W*.5+60,122,.7,estrelaMar('#ff8a4c'),-20)+g(W*.5-62,123,.55,estrelaMar('#e8447a'),30);
    if(W>700)o+=g(W*.22,100,1,guardaSol)+g(W*.8,110,1,bolaPraia);
    return svg(W,CHAO,o)},
  chapeu:svg(64,52,`<ellipse cx="32" cy="38" rx="31" ry="9" fill="#e8b84a"/><path d="M15 38C14 14 24 10 32 10S50 14 49 38Q32 44 15 38Z" fill="#f4cf6a"/><path d="M15.500 31Q32 37 48.500 31L49 37Q32 44 15 37Z" fill="#e8447a"/>`)},
};
// o que se mexe: poucas peças, com as animações que o resto da época já usa
function vivos(k,W,H){
  const o=[];s=33;
  if(k==='natal'){
    for(const [n,r,op,t,d] of [[14,1.2,.6,230,24],[8,2.2,.85,310,16]]){let f='';for(let i=0;i<n;i++)f+=`<circle cx="${R(4+rnd()*(t-8))}" cy="${R(4+rnd()*(t-8))}" r="${R(r*(.8+rnd()*.6))}" fill="#fff" opacity="${op}"/>`;
      o.push({c:'an-neve',x:0,y:-t,w:W,h:H+t,s:svg(t,t,f),st:`--t:${t}px;animation-duration:${d}s`})}
    const n=Math.max(2,Math.round(W/150))*5;for(let i=0;i<n;i++){const t=(i+.5)/n*(n/5),x=(i+.5)*W/n,y=8+Math.sin((t%1)*Math.PI)*17;
      o.push({c:'an-pisca',x:x-9,y:y-9,w:18,h:18,s:svg(18,18,`<circle cx="9" cy="9" r="8" fill="${['#ffd97a','#ff8a8a','#8fd4ff'][i%3]}" opacity=".45"/><circle cx="9" cy="9" r="2.600" fill="#fff"/>`),st:`animation-delay:-${R(i*.7%2.4)}s`})}
  }
  if(k==='halloween')[[.6,96,1.1],[.34,130,.75]].forEach(([x,y,e],i)=>o.push({c:'an-vai',x:W*x-12*e,y,w:24*e,h:9*e,st:`--dx:${i?-60:70}px;--dy:${i?24:-20}px;animation-duration:${i?11:9}s`,
    f:[{c:'an-asa',x:0,y:0,w:24*e,h:9*e,s:svg(24*e,9*e,g(12*e,4*e,e,morcego('#14091f')))}]}));
  if(k==='pascoa')for(let i=0;i<14;i++){const r=R(3+rnd()*2),x=i%2?W-rnd()*90:rnd()*90;
    o.push({c:'an-petala',x,y:20+rnd()*60,w:r*2,h:r*2,s:svg(r*2,r*2,`<ellipse cx="${r}" cy="${r}" rx="${r}" ry="${R(r*.6)}" fill="${['#f3b6cb','#f7cbd9','#e99ab8'][i%3]}"/>`),st:`--dx:${R((i%2?-1:1)*(20+rnd()*60))}px;--dy:${R(200+rnd()*H*.6)}px;--r:${R(200+rnd()*500)}deg;animation-duration:${R(9+rnd()*8)}s;animation-delay:-${R(rnd()*16)}s`})}
  return o}
Object.assign(temas,temasNovos.inicio);
return{topo:(k,W)=>temas[k].topo(W),chao:(k,W)=>temas[k].chao(W),chapeu:k=>temas[k].chapeu,vivos:(k,W,H)=>temas[k]===temasNovos.inicio[k]?temasNovos.vivosInicio(k,W,H):vivos(k,W,H)};
})();
var medidaInicio;
function enfeitarInicio(k,vivo){
  const v=$('vInicio');let c=$('enfeiteInicio'),chapeu=$('chapeuInicio');
  if(!c){c=el('div',{id:'enfeiteInicio',className:'epoca-peca',ariaHidden:'true'});v.prepend(c);chapeu=el('span',{id:'chapeuInicio',className:'epoca-peca',ariaHidden:'true'});v.querySelector('.logo-i').append(chapeu);medidaInicio=''}
  const W=document.documentElement.clientWidth,H=innerHeight,medida=k+W+'x'+H+vivo;
  if(medida===medidaInicio)return;medidaInicio=medida;
  chapeu.style.backgroundImage=comoImagem(enfeitesInicio.chapeu(k));
  const faixa=(classe,s)=>{const e=el('div',{className:classe});e.style.backgroundImage=comoImagem(s);return e};
  // com o tema leve, no menu inicial também só se enfeita o topo
  if(!temaCompleto)return c.replaceChildren(faixa('enf-topo',enfeitesInicio.topo(k,W)));
  c.replaceChildren(faixa('enf-topo',enfeitesInicio.topo(k,W)),faixa('enf-chao',enfeitesInicio.chao(k,W)),...(vivo?enfeitesInicio.vivos(k,W,H):[]).map(peca));
}
if(epocaPosta)enfeitarInicio(epocaPosta,!temaParado.matches&&!poupanca);

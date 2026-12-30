/* ---------- Temas sazonais da interface ----------
   Na época (a mesma das cartas, em 12e-temas.js) a app veste cores, um cenário atrás de tudo, enfeites no topo, nas caixas
   e no ícone do Plantel. Desligam-se no mesmo interruptor do menu lateral. No modo claro não aparecem. */
const desenhosUI=(()=>{
const branco='#f6f3ef',sombra='#e3ddd6',castanho='#6f5a48',escuro='#4a3a30',cinza=castanho;
const orelha=`<!-- orelha da frente -->
<path d="M68 48C70 24 84 2 100 2C110 8 106 34 88 52Z" fill="${branco}" stroke="${sombra}" stroke-width="1.500"/>
<path d="M78 42C82 24 90 10 99 9C102 18 98 32 86 44Z" fill="#f0c0bc"/>`;
const corpoCoelha=`<ellipse cx="104" cy="176" rx="84" ry="6" fill="#000" opacity=".2"/>
<defs><clipPath id="corpo"><path d="M52 84C62 70 94 66 122 72C160 78 186 108 186 138C186 162 168 174 140 174L70 174C50 174 36 158 33 134C30 112 38 96 52 84Z"/></clipPath></defs>
<path d="M183 146q12 2 11 12q-6 8-16 4z" fill="${cinza}"/>
<path d="M52 84C62 70 94 66 122 72C160 78 186 108 186 138C186 162 168 174 140 174L70 174C50 174 36 158 33 134C30 112 38 96 52 84Z" fill="${branco}"/>
<g clip-path="url(#corpo)">
 <path d="M112 64C140 68 160 84 165 101C158 112 148 118 145 132C142 148 134 160 122 168C108 172 98 168 96 160C106 148 116 136 117 120C118 104 108 92 108 80Z" fill="${cinza}"/>
 <path d="M178 104C192 118 194 148 180 164C166 176 146 178 132 176C140 166 154 160 160 148C166 134 166 114 178 104Z" fill="${cinza}"/>
 <path d="M118 76q18 6 30 18l-8 4q-10-12-24-16z" fill="${castanho}"/>
</g>
<path d="M97 110q8 4 4 14q-3 8-8 10q-1-10 4-24z" fill="${cinza}"/>
<path d="M112 172q-4-22 18-30" fill="none" stroke="${sombra}" stroke-width="2.500" stroke-linecap="round"/>
<path d="M92 176q-4-9 8-10l34 1q8 4 2 9z" fill="${branco}" stroke="${sombra}" stroke-width="1.500"/>
<path d="M56 134q2 20-4 34q-12 2-10 8h20q8-2 8-10l6-30z" fill="${branco}" stroke="${sombra}" stroke-width="1.500"/>
`;
const cabecaCoelha=`<!-- orelha de trás -->
<path d="M62 46C56 28 56 10 66 6C76 6 78 26 76 46Z" fill="${branco}" stroke="${sombra}" stroke-width="1.500"/>
<!-- cabeça -->
<path d="M14 82C14 60 30 40 56 38C82 38 96 56 94 78C92 98 76 112 54 112C32 112 14 102 14 82Z" fill="${branco}"/>
<!-- juba -->
<path d="M72 98l-4 14l9-5l0 14l9-10l5 9l3-15l8 1l-6-12z" fill="${branco}"/>
<!-- mancha da cabeça -->
<path d="M32 62C40 50 56 44 70 38C86 40 92 54 90 68C86 82 68 84 58 92C52 98 48 104 40 104C38 92 44 86 36 82C28 78 26 70 32 62Z" fill="${castanho}"/>
`,caraCoelha=`<path d="M66 40C74 32 78 34 82 27C86 34 94 34 97 30C96 40 90 48 84 56L68 52Z" fill="${escuro}"/>
<!-- olho, nariz, bigodes -->
<ellipse cx="42" cy="68" rx="9" ry="8.500" fill="#2f4256"/><ellipse cx="42" cy="68" rx="7.500" ry="7" fill="#6e93bd"/><circle cx="42" cy="68" r="3.600" fill="#141c2a"/><circle cx="39" cy="65" r="2.200" fill="#fff"/>
<path d="M32 66q10-10 20 0" fill="none" stroke="${escuro}" stroke-width="1.500"/>
<path d="M14 80q5-1 6 3l-4 4q-3-3-2-7z" fill="#e7a9a6"/>
<path d="M17 87q1 6 8 7M20 88L0 86M20 91L2 97M22 93L8 105" fill="none" stroke="#b8aea5" stroke-width="1" stroke-linecap="round"/>
`;
const coelha=(x,y,e)=>`<g transform="translate(${x} ${y}) scale(${e})"><g transform="translate(-95 -176)">${corpoCoelha}${cabecaCoelha}${orelha}
${caraCoelha}</g></g>`;

const R=n=>Math.round(n*10)/10;let s=5;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
const svg=(w,h,c,extra='')=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${extra}>${c}</svg>`;
const grad=(id,y0,y1,st)=>`<linearGradient id="${id}" x1="0" y1="${y0}" x2="0" y2="${y1}" gradientUnits="userSpaceOnUse">${st.map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const halo=(id,x,y,r,c,o=.45)=>`<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const monte=(W,H,y,a,c,f=0)=>{let d=`M0 ${H}V${R(y+Math.sin(f)*a)}`;for(let x=0;x<=W+20;x+=10)d+=`L${x} ${R(y+Math.sin(x/W*5+f)*a)}`;return `<path d="${d}V${H}z" fill="${c}"/>`};
const noMonte=(W,y,a,f,x)=>y+Math.sin(x/W*5+f)*a;
const pinheiro=(x,y,h,c,neve)=>{let o=`<rect x="${R(x-h*.04)}" y="${R(y-h*.1)}" width="${R(h*.08)}" height="${R(h*.14)}" fill="#1c1418"/>`;for(let i=0;i<3;i++){const t=y-h+i*h*.24,b=t+h*.42,w=h*(.17+i*.08);o+=`<path d="M${x} ${R(t)}L${R(x+w)} ${R(b)}H${R(x-w)}z" fill="${c}"/>`;if(neve)o+=`<path d="M${x} ${R(t)}L${R(x+w*.42)} ${R(t+h*.17)}q${R(-w*.2)} 4 ${R(-w*.42)} 0q${R(-w*.2)} 4 ${R(-w*.42)} 0z" fill="#dfe6f2"/>`}return o};
const casa=(x,y,w,c,teto)=>`<rect x="${x}" y="${y-w*.7}" width="${w}" height="${w*.7}" fill="${c}"/><path d="M${x-4} ${y-w*.7}L${x+w/2} ${y-w*1.2}L${x+w+4} ${y-w*.7}z" fill="${teto}"/><rect x="${x+w*.18}" y="${y-w*.48}" width="${w*.22}" height="${w*.22}" fill="#f3c869"/><rect x="${x+w*.6}" y="${y-w*.48}" width="${w*.22}" height="${w*.22}" fill="#f3c869"/>`;
const morcego=(x,y,e,c)=>`<g transform="translate(${R(x)} ${R(y)}) scale(${e})"><path d="M0 0L1-2 1.6-.6 2.6-2 3 0C5-3 8-3 11-1C9-1 8.600 1 8.600 2C7 .6 6 1.200 5.600 2.800C4.500 1.500 3 2 1.800 4C.8 2-.8 2-1.800 4C-3 2-4.500 1.500-5.600 2.800C-6 1.200-7 .6-8.600 2C-8.600 1-9-1-11-1C-8-3-5-3-3 0L-2.600-2-1.600-.6-1-2Z" fill="${c}"/></g>`;
const abobora=(x,y,e)=>`<g transform="translate(${R(x)} ${R(y)}) scale(${e})"><path d="M-1-8q0-4 3.500-5l1.500 2q-2.500 1-2 3z" fill="#4f7a2a"/><ellipse cx="-5" rx="6" ry="8.500" fill="#c95f12"/><ellipse cx="5" rx="6" ry="8.500" fill="#c95f12"/><ellipse rx="6.500" ry="9" fill="#ee7d1e"/><path d="M-6-2l2.500-3 2 3zM6-2l-2.500-3-2 3zM-7 2.500l3 1.500 1.500-1.500 2.500 2 2.500-2 1.500 1.500 3-1.500q-2 5-7 5t-7-5z" fill="#ffd36a"/></g>`;
const flor=(x,y,r,c)=>{let o='';for(let i=0;i<5;i++){const a=i*2*Math.PI/5-Math.PI/2;o+=`<circle cx="${R(x+Math.cos(a)*r)}" cy="${R(y+Math.sin(a)*r)}" r="${R(r*.85)}" fill="${c}"/>`}return o+`<circle cx="${R(x)}" cy="${R(y)}" r="${R(r*.65)}" fill="#f6d877"/>`};
const ovo=(x,y,e,rot,c,k)=>`<g transform="translate(${R(x)} ${R(y)}) rotate(${rot}) scale(${e})"><path d="M0-10C5-10 8-2 8 3C8 8.500 4.500 11 0 11C-4.500 11-8 8.500-8 3C-8-2-5-10 0-10Z" fill="${c}"/>${k?'<path d="M-7.500 0L-4.500-2.500-1.500 0 1.500-2.500 4.500 0 7.500-2" fill="none" stroke="#fff" stroke-width="1.400"/>':'<path d="M-7.300-1Q0 2 7.300-1M-8 4Q0 7 8 4" fill="none" stroke="#fff" stroke-width="1.400"/>'}</g>`;

const fundos={
natal(W,H,v){s=5;const h=H*.583;let o='<defs>'+grad('c',0,h,[[0,'#160c1c'],[.45,'#33162b'],[.75,'#55213a'],[1,'#8a4a58']])+halo('l',W*.72,h*.55,170,'#f6e8c4',.35)+`</defs><rect width="${W}" height="${H}" fill="url(#c)"/><rect width="${W}" height="${h+60}" fill="url(#l)"/>`;
 o+=`<circle cx="${W*.72}" cy="${h*.55}" r="34" fill="#f6ecd0"/><circle cx="${W*.72-10}" cy="${h*.55-8}" r="6" fill="#e6d8b4"/><circle cx="${W*.72+11}" cy="${h*.55+10}" r="4" fill="#e6d8b4"/>`;
 // trenó e renas a passar junto à lua
 const tx=W*.3,ty=h*.42;if(!v)o+=`<g transform="translate(${tx} ${ty})" fill="#0f0912"><path d="M0 2h20q4 0 3-6h4q2 12-8 12H4q-6 0-4-6z"/><path d="M-2 10h26q5 0 6-4" fill="none" stroke="#0f0912" stroke-width="1.500"/><circle cx="12" cy="-4" r="4"/><path d="M8 -6l6-6 3 5z"/>${[38,62].map(x=>`<g transform="translate(${x} ${-x*.1})"><ellipse cx="0" cy="2" rx="8" ry="3.500"/><path d="M6 1l5-7 4 2-3 3zM11-6l-1-6m1 3l4-3M-6 4l-5 7M-2 5l-2 7M3 5l4 6M7 4l6 5" fill="none" stroke="#0f0912" stroke-width="1.600"/></g>`).join('')}<path d="M24 2L70 -6" stroke="#0f0912" stroke-width=".8"/></g>`;
 for(let i=0;i<90;i++){const y=rnd()*h*.8;o+=`<circle cx="${R(rnd()*W)}" cy="${R(y+20)}" r="${R(.5+rnd()*.9)}" fill="#fff" opacity="${R(.3+rnd()*.5)}"/>`}
 o+=monte(W,H,h-18,14,'#5d566f',1)+monte(W,H,h+22,12,'#9a9fba',3.4);
 for(const [x,a] of [[.04,54],[.12,38],[.86,46],[.95,66],[.3,28],[.62,32]])o+=pinheiro(W*x,noMonte(W,h+22,12,3.4,W*x)+6,a,'#1f4536',true);
 o+=casa(W*.4,noMonte(W,h+22,12,3.4,W*.42)+14,26,'#4a2630','#e9eef7')+casa(W*.5,noMonte(W,h+22,12,3.4,W*.52)+10,19,'#38202c','#e9eef7');
 o+=monte(W,H,h+84,16,'#c7cfe2',5)+monte(W,H,h+170,18,'#8f98b6',2)+monte(W,H,h+250,14,'#4f5272',4);
 for(const [x,y,a] of [[.08,h+150,70],[.9,h+138,84],[.8,h+232,60]])o+=pinheiro(W*x,y,a,'#163528',true);
 for(let i=0;i<70;i++){const f=`<circle cx="${R(rnd()*W)}" cy="${R(rnd()*H)}" r="${R(1+rnd()*1.5)}" fill="#fff" opacity=".55"/>`;if(!v)o+=f}
 return svg(W,H,o)},
halloween(W,H,v){s=9;const h=H*.583;let o='<defs>'+grad('c',0,h+80,[[0,'#120a24'],[.45,'#2c1750'],[.75,'#532460'],[1,'#a14a3c']])+halo('l',W*.62,h-50,190,'#ffb04a',.4)+`</defs><rect width="${W}" height="${H}" fill="url(#c)"/><rect width="${W}" height="${h+90}" fill="url(#l)"/><circle cx="${W*.62}" cy="${h-50}" r="58" fill="#f6b155"/><circle cx="${W*.62-18}" cy="${h-66}" r="11" fill="#e79a43"/><circle cx="${W*.62+20}" cy="${h-32}" r="7" fill="#e79a43"/>`;
 for(const [x,y,e] of [[.3,.55,1.5],[.45,.47,.9],[.82,.62,1.2],[.2,.68,.7],[.72,.42,.6]])if(!v)o+=morcego(W*x,h*y,e,'#140b22');
 o+=monte(W,H,h+12,16,'#2a1638',2.2);
 // casa assombrada no cimo
 const cx=W*.66,cy=noMonte(W,h+12,16,2.2,W*.66)+4;o+=`<g fill="#130a1e"><path d="M${cx-34} ${cy}v-46l-6 2 14-20 14 18v-8h10v-26l-5 2 14-24 14 24-5-1v34h14v-14l-4 1 11-18 11 19-5-1v62z"/></g>`;
 for(const [dx,dy] of [[-22,-30],[4,-54],[4,-28],[30,-28],[18,-12]])o+=`<rect x="${cx+dx}" y="${cy+dy}" width="6" height="9" rx="3" fill="#ffc45c"/>`;
 // árvore seca
 o+=`<g fill="none" stroke="#130a1e" stroke-linecap="round"><path d="M${W*.1} ${h+40}Q${W*.13} ${h-10} ${W*.09} ${h-52}" stroke-width="9"/><path d="M${W*.11} ${h-10}q22-10 30-34M${W*.1} ${h-30}q-24-6-28-30M${W*.095} ${h-50}q8-18 4-34M${W*.19} ${h-34}q12 0 18-8M${W*.04} ${h-52}q-10 0-14 8" stroke-width="3.500"/></g>`;
 o+=monte(W,H,h+80,14,'#1c0f2a',4.4);
 for(const [x,k] of [[.16,1],[.3,0],[.47,1],[.82,0],[.93,1]]){const gx=W*x,gy=noMonte(W,h+80,14,4.4,gx)+16;o+=k?`<path d="M${gx-10} ${gy}v-20q0-10 10-10t10 10v20z" fill="#5a4a72"/><path d="M${gx-4} ${gy-18}h8M${gx} ${gy-22}v10" stroke="#2a1b3e" stroke-width="2"/>`:`<path d="M${gx-2.500} ${gy}v-30h5v30zM${gx-10} ${gy-24}h20v5h-20z" fill="#4c3e63"/>`}
 o+=monte(W,H,h+190,14,'#140b20',1.4);
 for(const [x,y,e] of [[.12,h+180,1.5],[.2,h+192,.9],[.7,h+215,1.2],[.9,h+195,1.7],[.45,h+250,1]])o+=abobora(W*x,y,e);
 if(!v)o+=`<path d="M0 ${h+120}q${W*.25}-14 ${W*.5} 0t${W*.5} 0v16q-${W*.25} 12-${W*.5} 0t-${W*.5} 0z" fill="#b9a6dd" opacity=".1"/>`;
 return svg(W,H,o)},
pascoa(W,H,v){s=13;const h=H*.583;let o='<defs>'+grad('c',0,h,[[0,'#27274a'],[.4,'#4b4472'],[.7,'#8b6590'],[.88,'#c98a98'],[1,'#e8bb9c']])+halo('l',W*.3,h-20,180,'#ffe2a8',.5)+`</defs><rect width="${W}" height="${H}" fill="url(#c)"/><rect width="${W}" height="${h+60}" fill="url(#l)"/><circle cx="${W*.3}" cy="${h-20}" r="40" fill="#f8e2a8"/>`;
 for(const [x,y,e] of [[.75,.45,1],[.2,.62,.8],[.6,.72,.65]])o+=`<g transform="translate(${W*x} ${h*y}) scale(${e})" fill="#f6dbe4" opacity=".35"><circle cx="-18" cy="2" r="11"/><circle cx="0" cy="-5" r="17"/><circle cx="20" cy="1" r="13"/><rect x="-29" y="2" width="62" height="11" rx="5"/></g>`;
 // relva, flores e arbustos: quanto mais longe, mais pequenos e apagados
 const tufo=(x,y,e,c)=>`<path d="M${R(x)} ${R(y)}l${R(-3*e)} ${R(-7*e)}M${R(x)} ${R(y)}v${R(-9*e)}M${R(x)} ${R(y)}l${R(3*e)} ${R(-7*e)}" stroke="${c}" stroke-width="${R(1.3*e)}" fill="none" stroke-linecap="round"/>`;
 const planicie=(base,amp,f,prof,n,e,cor,flores)=>{let r='';const pts=[];for(let i=0;i<n;i++){const x=rnd()*W,d=Math.pow(rnd(),.9);pts.push([x,noMonte(W,base,amp,f,x)+4+d*prof,e*(1+d*.35)])}
  pts.sort((a,b)=>a[1]-b[1]).forEach(([x,y,k],i)=>{r+=i%4===3&&flores?flor(x,y-3*k,1.9*k,['#f3b6cb','#f4f1f8','#eecb78'][i%3]):tufo(x,y,k,cor)});return r};
 const arbusto=(x,y,e,c)=>`<g fill="${c}"><circle cx="${R(x-6*e)}" cy="${R(y-3*e)}" r="${R(5*e)}"/><circle cx="${R(x)}" cy="${R(y-7*e)}" r="${R(6.500*e)}"/><circle cx="${R(x+7*e)}" cy="${R(y-3*e)}" r="${R(5*e)}"/><rect x="${R(x-11*e)}" y="${R(y-3*e)}" width="${R(23*e)}" height="${R(4*e)}" rx="${R(2*e)}"/></g>`;
 o+=monte(W,H,h+4,16,'#6f8578',1.2);
 for(const [x,e] of [[.06,.7],[.11,.5],[.44,.45],[.5,.6],[.55,.4],[.74,.5],[.97,.65]])o+=arbusto(W*x,noMonte(W,h+4,16,1.2,W*x)+5,e,'#587065');
 o+=planicie(h+4,16,1.2,34,70,.34,'#8aa294',true);
 o+=monte(W,H,h+52,18,'#57775c',3.8);
 for(const [x,e] of [[.08,1],[.17,.7],[.36,.6]])o+=arbusto(W*x,noMonte(W,h+52,18,3.8,W*x)+14,e,'#446149');
 o+=planicie(h+52,18,3.8,70,80,.55,'#78a277',true);
 // a coelha, com uma maçã pequenina à frente
 const bx=W*.6,by=noMonte(W,h+52,18,3.8,bx)+8;if(!v)o+=coelha(bx,by,.3);
 const mx=bx-38,my=by-5;o+=`<ellipse cx="${mx}" cy="${my+5}" rx="6" ry="1.400" fill="#000" opacity=".22"/><path d="M${mx} ${my-3}c3-3 7-1 6 3c0 3-3 6-6 5c-3 1-6-2-6-5c-1-4 3-6 6-3z" fill="#d8434a"/><path d="M${mx} ${my-3}q0-3 2-4" stroke="#5a3b25" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M${mx+1} ${my-5}q3-3 5-1q-2 3-5 1z" fill="#7fbf6a"/><circle cx="${mx-3}" cy="${my-.5}" r="1.100" fill="#fff" opacity=".7"/>`;
 o+=monte(W,H,h+128,16,'#416650',.6)+planicie(h+128,16,.6,90,75,.85,'#6fae68',true);
 o+=monte(W,H,h+232,14,'#2a493f',2.6)+planicie(h+232,14,2.6,H-h-250,55,1.2,'#5f9a5f',true);
 // cerejeira em flor
 o+=`<g fill="none" stroke="#4a3440" stroke-linecap="round"><path d="M${W*.9} ${h+80}Q${(W*.9-16)} ${h+20} ${W*.9} ${h-34}" stroke-width="10"/><path d="M${(W*.9-8)} ${h+6}q-26-12-34-36M${(W*.9-4)} ${h-20}q22-8 28-30" stroke-width="4"/></g>`;
 // tronco mais largo no pé, com um S pequeno arranhado a cor-de-rosa
 const sx=(W*.9-3.5),sy=h+64;o+=`<path d="M${sx-10} ${h+85}Q${sx-5} ${h+70} ${sx-6} ${h+52}L${sx+5} ${h+52}Q${sx+6} ${h+70} ${sx+12} ${h+86}Q${sx+2} ${h+82} ${sx-10} ${h+85}Z" fill="#4a3440"/><g transform="translate(${R(sx)} ${R(sy+3)}) scale(.6)" fill="none" stroke-linecap="butt" stroke-linejoin="bevel"><path d="M3.700-3.900L1.600-4.300 .9-5.300-.6-4.400-2.400-3.900-2.500-2.500-3.200-1.700-1.400-.8 .1-.3 .9.600 2.900 1.100 2.500 2.500 3.100 3.400 1.300 4.100 .2 5.300-1.200 4.400-3.400 4.500" stroke="#ff9ec4" stroke-width=".75"/><path d="M4.300-4.900L1.800-5.100-.9-5.200M-1.300-3.400L-2.900-2.100M-2.700-2.900L-2-1.100 .6.200 2 .5M1.700 1.800L3.600 2.200M2.900 2.300L2.200 4.200-.4 4.900M.9 4.600L-2.300 5.300-4.100 4.800" stroke="#ffc4dc" stroke-width=".4"/><path d="M4.200-3l1.300-.8M-3.900-.2l-1.100.5M3.800 4.700l1 .7M-1.700 1.900l1.100.6" stroke="#8a6478" stroke-width=".5"/></g>`;
 for(let i=0;i<85;i++){const a=rnd()*6.28,d=Math.sqrt(rnd());o+=flor((W*.9-16)+Math.cos(a)*d*58,h-52+Math.sin(a)*d*40,2.6+rnd()*1.6,['#f3b6cb','#f7cbd9','#e99ab8'][i%3])}
 const cs=['#e79ab6','#eecb78','#a795dc','#8ecbb3'];
 [[.1,h+150,1.3,-12],[.2,h+162,.9,14],[.66,h+200,1.1,10],[.82,h+158,1,-8],[.33,h+262,1.4,8],[.72,h+266,1.2,-14]].forEach(([x,y,e,r],i)=>o+=ovo(W*x,y,e,r,cs[i%4],i%2));
 return svg(W,H,o)},
};

const pds=(()=>{
const R=(n)=>Math.round(n*10)/10;
let s=1;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
const svg=(w,h,c)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${c}</svg>`;
const agulhas=(x,y,ang,len)=>{let o='';const cs=['#1f6b43','#2c8555','#15503a'];for(let i=0;i<len;i+=4){o+=`<path d="M${i} 0l7 -6M${i} 0l7 6" stroke="${cs[(i/4)%3]}" stroke-width="1.6" stroke-linecap="round"/>`}return `<g transform="translate(${R(x)} ${R(y)}) rotate(${ang})">${o}</g>`};
const bola=(x,y,r,c)=>`<path d="M${x} ${y-r-7}v7" stroke="#e8b84a" stroke-width="1"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x-r*.3}" cy="${y-r*.3}" r="${r*.22}" fill="#fff"/>`;
const floco=(x,y,r,o=.5)=>{let d='';for(let a=0;a<3;a++){const t=a*Math.PI/3,dx=R(Math.cos(t)*r),dy=R(Math.sin(t)*r);d+=`M${x-dx} ${y-dy}L${x+dx} ${y+dy}`}return `<path d="${d}" stroke="#fff" stroke-width="${R(r/5)}" stroke-linecap="round" opacity="${o}"/>`};
const morcego=(x,y,e,c='#9a7fd6')=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="M0 0L1-2 1.6-.6 2.6-2 3 0C5-3 8-3 11-1C9-1 8.6 1 8.6 2C7 .6 6 1.2 5.6 2.8C4.5 1.5 3 2 1.8 4C.8 2-.8 2-1.8 4C-3 2-4.5 1.5-5.6 2.8C-6 1.2-7 .6-8.6 2C-8.6 1-9-1-11-1C-8-3-5-3-3 0L-2.6-2-1.6-.6-1-2Z" fill="${c}"/></g>`;
const abobora=(x,y,e,cara)=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="M-1-8q0-4 3.5-5l1.5 2q-2.5 1-2 3z" fill="#4f7a2a"/><ellipse cx="-6" rx="5.5" ry="9" fill="#c95f12"/><ellipse cx="6" rx="5.5" ry="9" fill="#c95f12"/><ellipse cx="-3" rx="6" ry="9" fill="#e8761a"/><ellipse cx="3" rx="6" ry="9" fill="#e8761a"/><ellipse rx="5" ry="9" fill="#f68a28"/>${cara?'<path d="M-6-2.5l2.5-3 2 3.5zM6-2.5l-2.5-3-2 3.5zM-7 2.5l3 1.5 1.5-1.5 2.5 2 2.5-2 1.5 1.5 3-1.5q-2 5.5-7 5.5t-7-5.5z" fill="#2a1206"/>':''}</g>`;
const ovo=(x,y,e,rot,c,k)=>`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${e})"><path d="M0-10C5-10 8-2 8 3C8 8.5 4.5 11 0 11C-4.5 11-8 8.5-8 3C-8-2-5-10 0-10Z" fill="${c}"/>${k?'<path d="M-7.5 0L-4.5-2.5-1.5 0 1.5-2.5 4.5 0 7.5-2" fill="none" stroke="#fff" stroke-width="1.4"/>':'<path d="M-7.3-1Q0 2 7.3-1M-8 4Q0 7 8 4" fill="none" stroke="#fff" stroke-width="1.4"/>'}</g>`;
const flor=(x,y,r,c='#f7a8c4')=>{let o='';for(let i=0;i<5;i++){const a=i*2*Math.PI/5-Math.PI/2;o+=`<circle cx="${R(x+Math.cos(a)*r)}" cy="${R(y+Math.sin(a)*r)}" r="${R(r*.85)}" fill="${c}"/>`}return o+`<circle cx="${x}" cy="${y}" r="${R(r*.65)}" fill="#ffe27a"/>`};
const porDoSol=(W,H,v)=>{
 s=11;const h=Math.round(H*.583),largo=W>600,cx=Math.round(W*.5),r=largo?110:78,praia=Math.round(H*.8);
 const n=v=>Math.round(v*10)/10;
 let o=`<defs><clipPath id="sol"><rect width="${W}" height="${h}"/></clipPath></defs>`;
 // céu em faixas lisas, como nas cartas de verão
 for(const[y,c]of[[0,'#8e2a6b'],[.2,'#b8336f'],[.4,'#e8447a'],[.62,'#ff5d73'],[.8,'#ff8a4c'],[.93,'#ffab4a']])o+=`<rect y="${n(h*y)}" width="${W}" height="${n(h-h*y)}" fill="${c}"/>`;
 // sol às riscas, a pôr-se no mar
 let riscas='';for(let i=0;i<5;i++)riscas+=`<rect x="${cx-r}" y="${n(h-r*.62+i*r*.13)}" width="${r*2}" height="${n(2+i*1.6)}" fill="${i<2?'#ff8a4c':'#ffab4a'}"/>`;
 o+=`<g clip-path="url(#sol)"><circle cx="${cx}" cy="${n(h-r*.3)}" r="${r}" fill="#ffd23f"/>${riscas}</g>`;
 // gaivotas
 if(!v)for(const[x,y,e]of[[.2,.3,1],[.28,.25,.7],[.74,.46,.85],[.82,.43,.6]])o+=`<path transform="translate(${n(W*x)} ${n(h*y)}) scale(${e})" d="M-11 0Q-5.5-7 0 0Q5.500-7 11 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
 // mar turquesa, com o reflexo e a espuma
 o+=`<rect y="${h}" width="${W}" height="${H-h}" fill="#24d0c0"/><rect y="${h+22}" width="${W}" height="${H-h}" fill="#14998a"/><rect y="${h+70}" width="${W}" height="${H-h}" fill="#0f7c72"/>`;
 for(let i=0,y=h+5;i<16&&y<praia-8;i++,y+=5+i*.8){const l=r*1.7*(1-i/22);for(let k=0;k<2;k++){const w=n(l*(.2+rnd()*.3));o+=`<rect x="${n(cx-l/2+k*l/2+(rnd()-.5)*14)}" y="${n(y)}" width="${w}" height="3" rx="1.500" fill="${i<8?'#ffd23f':'#ff8a4c'}" opacity="${n(Math.max(.3,1-i*.05))}"/>`}}
 for(let i=0;i<40;i++){const f=`<path d="M${n(rnd()*W)} ${n(h+10+rnd()*(praia-h-20))}q5-4 10 0t10 0" fill="none" stroke="#fff" stroke-width="1.300" stroke-linecap="round" opacity="${n(.25+rnd()*.35)}"/>`;if(!v)o+=f}
 // barco à vela ao longe
 if(!v)o+=`<g transform="translate(${n(W*.2)} ${h+10})"><path d="M-14 0h30l-6 7h-18z" fill="#8e2a6b"/><path d="M1-2v-30l15 28z" fill="#fff"/><path d="M-1-2v-24l-12 24z" fill="#ffd23f"/></g>`;
 // areia e rebentação
 const onda=(y,c)=>{let d=`M0 ${H}V${y}`;for(let x=0;x<W+40;x+=56)d+=`q14-9 28 0t28 0`;return `<path d="${d}V${H}z" fill="${c}"/>`};
 o+=onda(praia-7,'#fff')+onda(praia,'#ffd98a')+onda(praia+74,'#ffcb6b');
 for(let i=0;i<110;i++)o+=`<circle cx="${n(rnd()*W)}" cy="${n(praia+12+rnd()*(H-praia-12))}" r="${n(.7+rnd()*1.2)}" fill="#e8a24a" opacity=".7"/>`;
 // palmeiras a emoldurar
 const folha=(a,l,c)=>{let d='';for(let t=.12;t<1;t+=.075){const x=l*t,y=l*.34*t*t-l*.1*t,c2=16*(1-t)+6;d+=`M${n(x)} ${n(y)}l${n(c2*.9)} ${n(-c2*.45)}M${n(x)} ${n(y)}l${n(c2*.7)} ${n(c2*.95)}`}return `<g transform="rotate(${a})${Math.abs(a)>90?' scale(1 -1)':''}"><path d="M0 0Q${n(l*.5)} ${n(-l*.12)} ${l} ${n(l*.24)}" fill="none" stroke="${c}" stroke-width="3.500" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="3.200" stroke-linecap="round"/></g>`};
 const palmeira=(bx,tx,ty,e)=>{const by=praia+40;let t=`<path d="M${bx} ${by}Q${n(bx+(tx-bx)*.1)} ${n((by+ty)/2)} ${tx} ${ty}" fill="none" stroke="#6b2d4f" stroke-width="${n(13*e)}" stroke-linecap="round"/>`;
  t+=`<g transform="translate(${tx} ${ty}) scale(${e})">${[[-160,72,'#0b5f63'],[-25,74,'#0b5f63'],[-118,62,'#0f7c72'],[-62,64,'#14998a'],[172,78,'#14998a'],[14,80,'#0f7c72']].map(x=>folha(...x)).join('')}<circle cx="-6" cy="6" r="7" fill="#8a4b2a"/><circle cx="7" cy="8" r="7" fill="#a65c30"/></g>`;return t};
 o+=palmeira(n(W*.04),n(W*.12),h-165,1)+palmeira(n(W*1.01),n(W*.9),h-112,.85);
 // guarda-sol e toalha
 const gx=n(W*.73),gy=praia+62;
 o+=`<path d="M${gx-44} ${gy+30}l58-6 20 20-58 8z" fill="#e8447a"/><path d="M${gx-30} ${gy+29}l20 20M${gx-10} ${gy+27}l20 20" stroke="#fff" stroke-width="4"/><path d="M${gx} ${gy-48}L${gx+8} ${gy+30}" stroke="#8a4b2a" stroke-width="4" stroke-linecap="round"/><g transform="translate(${gx} ${gy-44}) rotate(-6)"><path d="M-46 8Q-40-30 0-32Q40-30 46 8Q35 0 23 8Q12 0 0 8Q-12 0-23 8Q-35 0-46 8Z" fill="#ff5d73"/><path d="M-23 8Q-20-24 0-32Q20-24 23 8Q12 0 0 8Q-12 0-23 8Z" fill="#fff"/><path d="M0 8Q-6-18 0-32Q6-18 0 8Z" fill="#ffd23f"/><circle cy="-33" r="3" fill="#ffd23f"/></g>`;
 // prancha, bola de praia, estrela e balde
 o+=`<g transform="translate(${n(W*.13)} ${praia+74}) rotate(-12)"><path d="M0-66C16-44 16 8 6 26H-6C-16 8-16-44 0-66Z" fill="#24d0c0"/><path d="M0-62V24" stroke="#fff" stroke-width="3"/><path d="M-11-18L11-30M-11-6L11-18" stroke="#ff5d73" stroke-width="5"/><ellipse cy="27" rx="17" ry="4" fill="#ffcb6b"/></g>`;
 o+=`<g transform="translate(${n(W*.4)} ${praia+56})"><ellipse cy="17" rx="18" ry="4" fill="#d98f3c" opacity=".5"/><circle r="17" fill="#fff"/><path d="M0 0L0-17A17 17 0 0 1 14.700-8.500ZM0 0L14.700 8.500A17 17 0 0 1 0 17ZM0 0L-14.700 8.500A17 17 0 0 1-14.700-8.500Z" fill="#ff5d73"/><path d="M0 0L14.700-8.500A17 17 0 0 1 14.700 8.500ZM0 0L-14.700-8.500A17 17 0 0 1 0-17Z" fill="#14998a"/><circle r="4" fill="#ffd23f"/></g>`;
 const estrela=(x,y,e,c)=>`<path transform="translate(${x} ${y}) scale(${e}) rotate(12)" d="M0-11L3-3.500 11-3 5 2.500 7 10 0 6-7 10-5 2.500-11-3-3-3.500Z" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`;
 o+=estrela(n(W*.56),praia+110,1,'#ff5d73')+estrela(n(W*.28),praia+128,.65,'#ff8a4c')+estrela(n(W*.9),praia+136,.8,'#e8447a');
 return svg(W,H,o)};
const topos={
 natal:W=>{let o='';const n=Math.round(W/130),p=W/n;for(let i=0;i<n;i++){const x=i*p;for(let k=0;k<=10;k++){const t=k/10,px=x+t*p,py=2+Math.sin(t*Math.PI)*11;o+=agulhas(px-6,py,R(Math.cos(t*Math.PI)*22),14)}o+=bola(R(x+p/2),24,4.5,i%2?'#e8b84a':'#d5404c');o+=bola(R(x),13,3.5,i%2?'#d5404c':'#e8b84a')}return svg(W,32,o)},
 halloween:W=>{const teia=`<path d="M0 0L48 0M0 0L42 20M0 0L24 38M0 0L0 46M32 0Q26 7 27 14Q19 14 14 25Q7 25 0 31M17 0Q15 5 13 8Q9 9 7 13Q3 14 0 17" fill="none" stroke="#cbb8ee" stroke-width=".8" opacity=".75"/>`;let o=teia+`<g transform="translate(${W} 0) scale(-1 1)">${teia}</g>`;o+=morcego(R(W*.2),9,.9)+morcego(R(W*.36),18,.6)+morcego(R(W*.7),12,1.1)+morcego(R(W*.83),22,.6);if(W>600)o+=morcego(R(W*.5),10,.8);o+=`<path d="M${R(W*.56)} 1a8 8 0 1 0 7 11a6.5 6.5 0 0 1-7-11z" fill="#f5e6b8"/>`;return svg(W,44,o)},
 pascoa:W=>{const ramo=`<path d="M-4 3Q30 12 70 4M16 7Q22 20 14 30M40 8Q46 14 52 20" fill="none" stroke="#8a6446" stroke-width="2" stroke-linecap="round"/>`+flor(18,9,4.5)+flor(38,9,3.6)+flor(56,5,3)+flor(16,28,3.2)+flor(52,20,3.4,'#ffd1e0')+flor(70,4,2.6)+`<ellipse cx="29" cy="14" rx="5" ry="2.4" fill="#78b866" transform="rotate(30 29 14)"/><ellipse cx="11" cy="19" rx="5" ry="2.4" fill="#78b866" transform="rotate(-35 11 19)"/>`;let o=ramo+`<g transform="translate(${W} 0) scale(-1 1)">${ramo}</g>`;if(W>600)o+=flor(W*.35,8,3)+flor(W*.65,11,3.4);return svg(W,40,o)},
 verao:W=>{const cs=['#ffd23f','#24d0c0','#f4f7fb','#ff8a5c'];let o='';const n=Math.round(W/195),p=W/n;let c=0;for(let j=0;j<n;j++){o+=`<path d="M${j*p} 2Q${j*p+p/2} 24 ${(j+1)*p} 2" fill="none" stroke="#f4f7fb" stroke-width="1"/>`;for(let k=1;k<8;k++){const t=k/8,x=j*p+t*p,y=2+44*t*(1-t);o+=`<path d="M${R(x-7)} ${R(y-.5)}h14l-7 13z" fill="${cs[c++%4]}"/>`}}return svg(W,32,o)}};
return {porDoSol,topos};
})();
/* ---------- O que se mexe ----------
   O cenário fica parado numa só imagem; cada coisa que se mexe é uma peça pequena por cima, animada só com
   transform e opacity (no fim de estilo.css). Cada peça: c classe, x y w h em píxeis, s desenho, v viewBox, st estilo, f filhas. */
const tela=(x,y,w,h,s,c,st='',f)=>({x,y,w,h,s:s&&svg(R(w),R(h),s,`viewBox="${R(x)} ${R(y)} ${R(w)} ${R(h)}"`),c,st,f});
const P=(c,x,y,w,h,s,st='',f)=>({c,x,y,w,h,s:s&&svg(R(w),R(h),s),st,f});
const vivos={
natal(W,H){const h=H*.583,o=[];
 const rena=x=>`<g transform="translate(${x} ${-x*.1})"><ellipse cx="0" cy="2" rx="8" ry="3.500"/><path d="M6 1l5-7 4 2-3 3zM11-6l-1-6m1 3l4-3M-6 4l-5 7M-2 5l-2 7M3 5l4 6M7 4l6 5" fill="none" stroke="#0f0912" stroke-width="1.600"/></g>`;
 o.push(P('an-treno',-110,h*.42-24,100,48,`<g transform="translate(8 26)" fill="#0f0912"><path d="M0 2h20q4 0 3-6h4q2 12-8 12H4q-6 0-4-6z"/><path d="M-2 10h26q5 0 6-4" fill="none" stroke="#0f0912" stroke-width="1.500"/><circle cx="12" cy="-4" r="4"/><path d="M8 -6l6-6 3 5z"/>${rena(38)}${rena(62)}<path d="M24 2L70 -6" stroke="#0f0912" stroke-width=".8"/></g>`,`--dx:${W+130}px;--dy:-34px`));
 s=21;
 for(const [n,r,op,t,d] of [[16,1,.55,240,26],[9,2,.8,320,17]]){let f='';for(let i=0;i<n;i++)f+=`<circle cx="${R(3+rnd()*(t-6))}" cy="${R(3+rnd()*(t-6))}" r="${R(r*(.8+rnd()*.6))}" fill="#fff" opacity="${op}"/>`;
  o.push({c:'an-neve',x:0,y:-t,w:W,h:H+t,s:svg(t,t,f),st:`--t:${t}px;animation-duration:${d}s`})}
 return o},
halloween(W,H){const h=H*.583,o=[];
 [[.3,.55,1.5],[.45,.47,.9],[.82,.62,1.2],[.2,.68,.7],[.72,.42,.6]].forEach(([x,y,e],i)=>o.push(P('an-vai',W*x-12*e,h*y-4*e,24*e,9*e,'',
  `--dx:${[70,-55,-80,60,-40][i]}px;--dy:${[-22,18,-30,-16,24][i]}px;animation-duration:${[9,11,13,8,10][i]}s`,
  [P('an-asa',0,0,24*e,9*e,morcego(12*e,4*e,e,'#140b22'),`animation-delay:-${i*.13}s`)])));
 const cx=W*.66,cy=noMonte(W,h+12,16,2.2,cx)+4;
 [[-22,-30],[4,-54],[4,-28],[30,-28],[18,-12]].forEach(([dx,dy],i)=>o.push({c:'an-vela',x:cx+dx,y:cy+dy,w:6,h:9,st:`animation-delay:-${i*1.7}s;animation-duration:${5+i*.9}s`}));
 const p=W/2;let n=`M0 14q${p/2}-14 ${p} 0`+`t${p} 0`.repeat(3)+`v16q-${p/2} 12-${p} 0`+`t-${p} 0`.repeat(3)+'z';
 o.push(P('an-desliza',0,h+106,W*2,44,`<path d="${n}" fill="#b9a6dd" opacity=".13"/>`,`--dx:-${W}px;animation-duration:${Math.round(W/14)}s`));
 // abóboras: de vez em quando acendem por uns segundos
 [[.12,h+180,1.5,2,19],[.2,h+192,.9,9,23],[.7,h+215,1.2,5,17],[.9,h+195,1.7,13,21],[.45,h+250,1,16,26]].forEach(([x,y,e,atraso,dur])=>{const t=64*e;
  o.push(P('an-luz',W*x-t/2,y-t/2,t,t,`<defs><radialGradient id="g"><stop offset="0" stop-color="#ffc23d" stop-opacity=".85"/><stop offset=".45" stop-color="#ff9a1f" stop-opacity=".35"/><stop offset="1" stop-color="#ff8a10" stop-opacity="0"/></radialGradient></defs><circle cx="${t/2}" cy="${t/2}" r="${t/2}" fill="url(#g)"/><g transform="translate(${t/2} ${t/2}) scale(${e})"><ellipse cx="-5" rx="6" ry="8.500" fill="#ff9a2a"/><ellipse cx="5" rx="6" ry="8.500" fill="#ff9a2a"/><ellipse rx="6.500" ry="9" fill="#ffa62e"/><path d="M-6-2l2.500-3 2 3zM6-2l-2.500-3-2 3zM-7 2.500l3 1.500 1.500-1.500 2.500 2 2.500-2 1.500 1.500 3-1.500q-2 5-7 5t-7-5z" fill="#fff6b8"/></g>`,`animation-delay:${atraso}s;animation-duration:${dur}s`))});
 return o},
pascoa(W,H){const h=H*.583,o=[];
 // a coelha (mesmas contas do cenário): de vez em quando vai cheirar a maçã; a orelha mexe e o olho pisca
 const bx=W*.6,by=noMonte(W,h+52,18,3.8,bx)+8,e=.3;
 // caixa em coordenadas do desenho da coelha, dentro da peça inteira (que começa em -5,-5)
 const caixa=(c,u,w,lu,lw,s,st,f)=>P(c,(u+5)*e,(w+5)*e,lu*e,lw*e,s&&`<g transform="scale(${e}) translate(${-u} ${-w})">${s}</g>`,st,f);
 const inteira=(c,s,st,f)=>caixa(c,-5,-5,210,190,s,st,f);
 const olho=caixa('an-olho',31,57,22,22,`<ellipse cx="42" cy="68" rx="10" ry="9.500" fill="${castanho}"/><path d="M33 69q9 6 18 0" fill="none" stroke="#2a1d16" stroke-width="2.500" stroke-linecap="round"/>`);
 const ore=caixa('an-orelha',62,0,52,56,orelha+`<path d="M66 40C74 32 78 34 82 27C86 34 94 34 97 30C96 40 90 48 84 56L68 52Z" fill="${escuro}"/>`,`transform-origin:${(78-62)*e}px ${48*e}px`);
 o.push(P('an-coelha',bx-100*e,by-181*e,210*e,190*e,'','',[inteira('',corpoCoelha),
  inteira('an-cabeca',cabecaCoelha+caraCoelha,`transform-origin:${90*e}px ${100*e}px`,[ore,olho])]));
 s=31;
 for(let i=0;i<16;i++){const x=W*.9-16+(rnd()-.6)*90,y=h-70+rnd()*50,r=R(3+rnd()*2);
  o.push(P('an-petala',x,y,r*2,r*2,`<ellipse cx="${r}" cy="${r}" rx="${r}" ry="${R(r*.6)}" fill="${['#f3b6cb','#f7cbd9','#e99ab8'][i%3]}"/>`,
   `--dx:-${R(30+rnd()*W*.55)}px;--dy:${R(150+rnd()*(H-h-110))}px;--r:${R(200+rnd()*500)}deg;animation-duration:${R(9+rnd()*8)}s;animation-delay:-${R(rnd()*16)}s`))}
 return o},
verao(W,H){const h=Math.round(H*.583),praia=Math.round(H*.8),o=[];
 [[.2,.3,1],[.28,.25,.7],[.74,.46,.85],[.82,.43,.6]].forEach(([x,y,e],i)=>o.push(P('an-vai',W*x-13*e,h*y-6*e,26*e,9*e,'',
  `--dx:${[46,38,-52,-40][i]}px;--dy:${[-16,-22,12,18][i]}px;animation-duration:${[10,12,11,9][i]}s`,
  [P('an-asa',0,0,26*e,9*e,`<path transform="translate(${13*e} ${6*e}) scale(${e})" d="M-11 0Q-5.500-7 0 0Q5.500-7 11 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,`animation-duration:1.6s;animation-delay:-${i*.37}s`)])));
 o.push(P('an-vai',W*.2-18,h-24,36,42,'',`--dx:${R(W*.5)}px;--dy:0px;animation-duration:55s`,
  [P('an-balanco',0,0,36,42,`<g transform="translate(18 34)"><path d="M-14 0h30l-6 7h-18z" fill="#8e2a6b"/><path d="M1-2v-30l15 28z" fill="#fff"/><path d="M-1-2v-24l-12 24z" fill="#ffd23f"/></g>`)]));
 s=41;const mar=praia-h-20;
 for(let g=0;g<2;g++){let f='';for(let i=0;i<20;i++)f+=`<path d="M${R(rnd()*W+30)} ${R(6+rnd()*mar)}q5-4 10 0t10 0" fill="none" stroke="#fff" stroke-width="1.300" stroke-linecap="round" opacity="${R(.3+rnd()*.4)}"/>`;
  o.push(P('an-vai',-30,h+4,W+60,mar+12,f,`--dx:${g?-28:28}px;--dy:${g?3:-3}px;animation-duration:${g?6:4.5}s`))}
 let d='M0 12';for(let x=0;x<W+112;x+=56)d+='q14-9 28 0t28 0';
 o.push(P('an-mare',0,praia-19,W+112,20,'',``,[P('an-desliza',-56,0,W+112,20,`<path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,`--dx:56px;animation-duration:4s`)]));
 return o}};
// as lâmpadas da grinalda de Natal acendem e apagam
const luzes={natal(W){const n=Math.round(W/130),p=W/n,o=[];for(let i=0;i<n;i++)for(const [x,y,c] of [[i*p+p/2,24,i%2?'#ffd97a':'#ff8a8a'],[i*p,13,i%2?'#ff8a8a':'#ffd97a']])
 o.push(P('an-pisca',x-11,y-11,22,22,`<defs><radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${c}" stop-opacity=".8"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="11" cy="11" r="11" fill="url(#g)"/>`,`animation-delay:-${o.length*.7%2.4}s`));return o}};
const barrete='<g stroke="none"><path d="M4.6 4.6C4.8 .6 8 -2.6 11.6 -1.8C14.2 -1.2 15.6 .8 16 3.6L13.4 2.2L13.6 4.6Z" fill="#d5404c"/><rect x="3.8" y="3.7" width="10.6" height="2.5" rx="1.25" fill="#f4f7fb"/><circle cx="16.1" cy="4" r="1.7" fill="#f4f7fb"/></g>';
const cabecaAbobora='<g stroke="none"><path d="M8.3 2.2q-.1-2.3 2-3.1l.9 1.3q-1.500.6-1.300 2.1z" fill="#5f9433"/><ellipse cx="6.4" cy="6.8" rx="3.3" ry="4.9" fill="#d96a14"/><ellipse cx="11.6" cy="6.8" rx="3.3" ry="4.9" fill="#d96a14"/><ellipse cx="9" cy="6.8" rx="3.8" ry="5.2" fill="#f68a28"/><path d="M5.6 6l1.500-1.9 1.400 1.9zM9.500 6l1.400-1.9 1.500 1.9zM5.4 8.2l1.400.7.9-.7 1.300.9 1.300-.9.9.7 1.400-.7q-1 2.500-3.600 2.500t-3.600-2.500z" fill="#2a1206"/></g>';
const orelhas='<g stroke="none"><ellipse cx="6.800" cy="-.2" rx="1.700" ry="4" fill="#f4f7fb" transform="rotate(-14 6.800 -.2)"/><ellipse cx="11.200" cy="-.2" rx="1.700" ry="4" fill="#f4f7fb" transform="rotate(16 11.200 -.2)"/><ellipse cx="6.800" cy="0" rx=".7" ry="2.700" fill="#f2a0c0" transform="rotate(-14 6.800 0)"/><ellipse cx="11.200" cy="0" rx=".7" ry="2.700" fill="#f2a0c0" transform="rotate(16 11.200 0)"/></g>';
const antigos={
 coelha,fundo:{...fundos,verao:pds.porDoSol},topos:pds.topos,vivos,luzes,
 cabecas:{natal:barrete,halloween:cabecaAbobora,pascoa:orelhas,
  verao:'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8.600 9.9C6.500 11.6 2.700 11.300 2.700 8V0" stroke="#ff8a4c" stroke-width="1.800"/><path d="M2.700 .2V-1.600" stroke="#ff5d73" stroke-width="2.600"/><path d="M7.600 9.600l1.900.5" stroke="#f4f7fb" stroke-width="1.500"/><path d="M3 6.100h1.500M13.500 6.100h1" stroke="#1c1030" stroke-width="1.200"/><path d="M5.900 3.900h6.200q1.600 0 1.600 1.600v1.100q0 2-2 2h-.8q-.9 0-1.300-.8q-.6-.8-1.200 0q-.4.8-1.300.8h-.8q-2 0-2-2V5.500q0-1.600 1.600-1.600z" fill="#7fe3f0" stroke="#ffd23f" stroke-width="1"/><path d="M6 5.400l1.400-.5M10.400 5.400l.9-.4" stroke="#fff" stroke-width=".8"/></g>'},
 marcas:{natal:'<path d="M2 17C2 8 9 2 17 4c4 1 6 4 6 9-2-3-4-4-6-3l1 8z" fill="#d5404c"/><rect x="1" y="16" width="19" height="5" rx="2.5" fill="#f4f7fb"/><circle cx="23" cy="14" r="3.2" fill="#f4f7fb"/>',halloween:'<path d="M12 1L19 15H6z" fill="#4a2d7a"/><path d="M8 11h9l1 3H7z" fill="#ff8a2a"/><ellipse cx="12.5" cy="17" rx="12" ry="3.5" fill="#4a2d7a"/>',pascoa:'<ellipse cx="8" cy="9" rx="3.2" ry="9" fill="#f4f7fb" transform="rotate(-12 8 9)"/><ellipse cx="17" cy="9" rx="3.2" ry="9" fill="#f4f7fb" transform="rotate(14 17 9)"/><ellipse cx="8" cy="10" rx="1.3" ry="6" fill="#f6a9c4" transform="rotate(-12 8 10)"/><ellipse cx="17" cy="10" rx="1.3" ry="6" fill="#f6a9c4" transform="rotate(14 17 10)"/>',verao:'<path d="M2 12a11 11 0 0 1 21 0z" fill="#ffd23f"/><path d="M9 12a3.500 11 0 0 1 7 0z" fill="#ff8a5c"/><path d="M12.500 12v9q0 2 3 1" fill="none" stroke="#f4f7fb" stroke-width="1.600"/>'},
};
for(const x of['fundo','vivos','topos','luzes','cabecas','marcas'])Object.assign(antigos[x],temasNovos[x]);
return antigos;
})();
const coresDaEpoca={natal:['#8a1f38','#e8b84a','#f4f7fb'],halloween:['#4b2a85','#f47f1f','#f5e6b8'],pascoa:['#6d4a8c','#f2a0c0','#f6d877'],verao:['#0f7c72','#ffd23f','#ff8a4c'],...temasNovos.cores};
function epocaUI(){
  let claro=temaClaro();
  return claro||escondidos.has('temas')?'':temaDoDia();
}
// Por norma só o topo e as cartas se enfeitam; o cenário e as cores na app toda são à escolha, neste aparelho
$('temasTudo').onclick=()=>{temaCompleto=!temaCompleto;try{localStorage.setItem('fmhub.temasTudo',temaCompleto?'1':'0')}catch{}enfeitarEpoca('');modoDinamico()};
let epocaPosta='',medidaPosta='';
const temaParado=matchMedia('(prefers-reduced-motion: reduce)');
function peca(p){
  const e=el('div',{className:'an '+p.c});
  e.style.cssText=`left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;${p.st||''}`;
  if(p.s)e.style.backgroundImage=comoImagem(p.s);
  if(p.f)e.append(...p.f.map(peca));
  return e;
}
const comoImagem=s=>'url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)+'")';
function enfeitarEpoca(k){
  const r=document.documentElement;
  if(!k){
    delete r.dataset.epoca;delete r.dataset.topoEpoca;epocaPosta=medidaPosta='';
    for(const e of document.querySelectorAll('.epoca-peca'))e.remove();
    return;
  }
  // data-topo-epoca dá só o espaço para o enfeite do topo; data-epoca veste a app toda
  r.dataset.topoEpoca=k;if(temaCompleto)r.dataset.epoca=k;
  let fundo=$('cenarioEpoca'),topo=$('enfeiteEpoca');
  if(!fundo){
    fundo=el('div',{id:'cenarioEpoca',className:'epoca-peca',ariaHidden:'true'});topo=el('div',{id:'enfeiteEpoca',className:'epoca-peca',ariaHidden:'true'});
    document.body.append(fundo,topo);
  }
  const W=document.documentElement.clientWidth,H=fundo.offsetHeight||innerHeight,vivo=!temaParado.matches&&!poupanca,medida=k+W+'x'+H+vivo;
  if(medida!==medidaPosta){
    medidaPosta=medida;
    fundo.hidden=!temaCompleto;
    if(temaCompleto){fundo.style.backgroundImage=comoImagem(desenhosUI.fundo[k](W,H,vivo));fundo.replaceChildren(...(vivo?desenhosUI.vivos[k](W,H):[]).map(peca))}
    const faixa=desenhosUI.topos[k](W);
    topo.style.height=faixa.match(/height="(\d+)"/)[1]+'px';topo.style.backgroundImage=comoImagem(faixa);
    topo.replaceChildren(...(vivo&&desenhosUI.luzes[k]?desenhosUI.luzes[k](W):[]).map(peca));
  }
  if(typeof enfeitesInicio!=='undefined')enfeitarInicio(k,vivo);
  if(k===epocaPosta)return;
  epocaPosta=k;
  for(const e of document.querySelectorAll('.epoca-marca,.epoca-cabeca'))e.remove();
  const ns='http://www.w3.org/2000/svg',marca=document.createElementNS(ns,'svg');
  marca.setAttribute('viewBox','0 0 26 24');marca.setAttribute('class','epoca-peca epoca-marca');marca.setAttribute('aria-hidden','true');marca.innerHTML=desenhosUI.marcas[k];
  document.querySelector('.marca-app h1').append(marca);
  if(desenhosUI.cabecas[k]){
    const g=document.createElementNS(ns,'g');g.setAttribute('class','epoca-peca epoca-cabeca');g.innerHTML=desenhosUI.cabecas[k];
    document.querySelector('#navPlantel svg').append(g);
  }
}
// Devolve true quando as cores são as da época (e não as da app, do clube ou as escolhidas à mão)
function vestirEpoca(){
  const antes=epocaPosta,k=epocaUI();enfeitarEpoca(k);
  const cores=coresDaEpoca[k];
  if(!cores||!temaCompleto){if(antes&&(antes!==k||!temaCompleto))tirarTemaDoClube();return false}
  const[um,dois,tres]=cores.map(x=>corPessoal('','',x));
  aplicarTema(temaDe({um,dois,tres,claro:false}),false);
  return true;
}
// Sem uso durante 5 minutos, as animações param. Um toque só não chega para voltarem (pode ser sem querer):
// é preciso continuar a usar a app nos 5 segundos seguintes; senão ficam paradas, sem esperar outros 5 minutos.
{
  const espera=5*60*1000,folga=5000,b=$('pausaAnim');
  let ligada=true,relogio=0,parado=false,toque=0,continuou=false,aConfirmar=0;
  try{ligada=localStorage.getItem('fmhub.pausa')!=='0'}catch{}
  const parar=v=>{parado=v;document.documentElement.toggleAttribute('data-parado',v)};
  const contar=()=>{clearTimeout(relogio);clearTimeout(aConfirmar);toque=0;parar(false);if(ligada)relogio=setTimeout(()=>parar(true),espera)};
  const usar=()=>{
    if(!parado)return contar();
    const agora=Date.now();
    if(toque){if(agora-toque>500)continuou=true;return}
    toque=agora;continuou=false;
    aConfirmar=setTimeout(()=>{toque=0;if(continuou)contar()},folga);
  };
  for(const e of['pointerdown','pointermove','touchmove','wheel','keydown'])addEventListener(e,usar,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)contar()});
  b.setAttribute('aria-checked',String(ligada));
  b.onclick=()=>{ligada=!ligada;try{localStorage.setItem('fmhub.pausa',ligada?'1':'0')}catch{}b.setAttribute('aria-checked',String(ligada));contar()};
  contar();
}
for(const b of document.querySelectorAll('.tema-alt'))b.addEventListener('click',()=>modoDinamico());
temaParado.addEventListener('change',()=>{if(epocaPosta)enfeitarEpoca(epocaPosta)});
addEventListener('resize',()=>{if(epocaPosta)enfeitarEpoca(epocaPosta)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&epocaUI()!==epocaPosta)modoDinamico()});
modoDinamico();

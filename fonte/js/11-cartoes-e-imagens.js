/* ---------- Cartões colecionáveis ----------
   A moldura segue sempre o número do cartão: os jogos oficiais pelo clube (campo "oficiais", do FM HUB Sync).
   Nas épocas sem esse dado contam os do historial de carreira, onde o jogo só põe os de liga. Todas as passagens somam; a equipa B não conta. Sem historial não há moldura.
   As épocas no clube, dos prints e das datas de entrada (campo "estadias", junto da nota), são só informação.
   Golos: total de carreira escrito no print. Bola de Ouro: só anos confirmados à mão (campo "bolas", junto da nota). */
const molduras=[['lenda','Lenda do Clube',600],['ouro','Ouro',400],['prata','Prata',250],['bronze','Bronze',100],['normal','Normal',0]];
// Só o Lenda do Clube se escreve: nos outros níveis fala o número de jogos, na cor da moldura
const nomeNivel=q=>q.nivel[0]==='lenda'?'Lenda do Clube':'';
// Estadias no clube. As registadas à mão mandam; senão, as entradas e saídas definitivas das transferências.
// Uma estadia aberta conta até à última exportação em que o jogador aparece.
function estadiasDe(j){
  const minhas=notas.get(j.id)?.estadias;let l=[];
  if(minhas?.length)l=minhas.map(x=>({...x,minha:true}));
  else for(const x of [...mercado].reverse()){
    if(/empr[ée]st/i.test(x.valor)||(x.idJogador?x.idJogador!==j.id:simples(x.nome)!==simples(nomeFM(j)))||donoDe(x)?.id!==j.id)continue;
    const u=l.at(-1);
    if(x.sentido==='entrada'){if(!u||u.ate)l.push({de:x.data,ate:''})}else if(u&&!u.ate)u.ate=x.data;
  }
  return l.map(x=>({...x,fim:x.ate||j.ultima})).filter(x=>x.de<=x.fim).sort((a,b)=>a.de.localeCompare(b.de));
}
// Épocas que uma estadia cobre (a de 2034/35 é 2034). Quem sai em Julho ou Agosto já não conta a que começa
function epocasDe(x){
  const ano=d=>+epocaDe(d).slice(0,4),de=ano(x.de),ate=Math.max(de,ano(x.fim)-(x.ate&&/^0[78]$/.test(x.ate.slice(5,7))?1:0));
  return Array.from({length:ate-de+1},(_,i)=>de+i);
}
// As contas que pesam (cartas e lista GOAT) guardam-se até os dados voltarem a ser lidos
let contas_j=new WeakMap(),goat_j=new WeakMap(),goatFeita=null;
function esquecerContas(){contas_j=new WeakMap();goat_j=new WeakMap();goatFeita=null}
function conquistas(j){
  let q=contas_j.get(j);if(!q)contas_j.set(j,q=contarConquistasDe(j));return q;
}
function contarConquistasDe(j){
  const meus=[...printsTodos.filter(p=>p.id===j.id&&(p.carreira?.length||p.carreiraTotal||p.oficiais?.length)),...sairam.has(j.id)?[sairam.get(j.id)]:[]].sort((a,b)=>a.data.localeCompare(b.data)),linhas=new Map(),oficiais=new Map(),nosso=x=>clubeBase&&simples(x.equipa)===simples(clubeBase);
  let total=null,jogosTotal=0;const golos=[];
  for(const p of meus){
    const vezes={};
    for(const x of p.carreira||[]){const k=(anoDe(x.ano)||x.ano)+'|'+simples(x.equipa);vezes[k]=(vezes[k]||0)+1;linhas.set(k+'|'+vezes[k],x)}
    for(const x of p.oficiais||[])if(nosso(x))oficiais.set(anoDe(x.ano),x);
    const g=p.carreiraTotal?.golos;
    if(g!=null&&(total===null||g>total)){for(let n=200;n<=g;n+=100)if(!golos.some(x=>x.n===n))golos.push({n,data:p.data});total=g}
    jogosTotal=Math.max(jogosTotal,p.carreiraTotal?.jogos||0);
  }
  const todas=[...linhas.values()],soLiga=todas.filter(x=>nosso(x)&&!oficiais.has(anoDe(x.ano))),casa=[...oficiais.values(),...soLiga];
  const soma=(l,k)=>l.some(x=>x[k]!=null)?l.reduce((a,x)=>a+(x[k]||0),0):null;
  const estadias=estadiasDe(j),anos=[...new Set([...casa.map(x=>anoDe(x.ano)).filter(Boolean),...estadias.flatMap(epocasDe)])].sort((a,b)=>a-b),n=anos.length,jogos=soma(casa,'jogos'),i=molduras.findIndex(x=>(jogos||0)>=x[2]);
  // um total só se mostra com todas as parcelas; a classificação pesa os jogos de cada época
  const jogou=casa.filter(x=>x.jogos>0),certo=(...ks)=>jogou.length&&jogou.every(x=>ks.every(k=>x[k]!=null))?jogou.reduce((a,x)=>a+ks.reduce((b,k)=>b+x[k],0),0):null;
  const comNota=jogou.filter(x=>x.nota>0),nota=comNota.length?comNota.reduce((a,x)=>a+x.nota*x.jogos,0)/soma(comNota,'jogos'):null;
  return{nivel:molduras[i],seguinte:molduras[i-1],linhas:todas,estadias,anos,epocas:todas.length||estadias.length||n?n:null,jogos,participa:certo('golos','assist'),semSofrer:certo('semSofrer'),nota,golos,total,
    golosClube:soma(casa,'golos'),assistClube:soma(casa,'assist'),soLiga:soLiga.some(x=>x.jogos>0),
    falta:jogosTotal>(soma(todas,'jogos')||0),casa,bolas:[...new Set([...notas.get(j.id)?.bolas||[],...bolasDoSave(j)])].sort(),print:meus.at(-1)?.data};
}
const anoDe=a=>{const n=parseInt(a);return n<100?n+(n>60?1900:2000):n||0}; // "34/35" -> 2034
// Época em que passou cada patamar de jogos pelo clube; vazio se faltar algum jogo
function patamaresDe(q){
  const l=[];if(q.falta||q.soLiga)return l;let t=0;
  for(const x of [...q.casa].sort((x,y)=>anoDe(x.ano)-anoDe(y.ano))){const antes=t;t+=x.jogos||0;for(const[classe,,n]of molduras)if(n&&antes<n&&t>=n)l.push({ano:anoDe(x.ano),n,classe})}
  return l;
}
const bolasDoSave=j=>premiosDe(j).filter(x=>x[1]==='Bola de Ouro'&&x[2]===1).map(x=>String(x[0]));
const temConquista=q=>q.nivel[2]>0||q.golos.length>0||q.bolas.length>0;
/* Os retratos do FM trazem um fundo liso. Tira-se só esse, a partir das margens, para o jogador ficar à frente do cartão.
   Uma foto com outro fundo fica inteira. A foto guardada nunca muda */
// Um de cada vez, com uma folga entre eles, para a lista não prender o telemóvel
const recortes=new Map();let filaRecortes=Promise.resolve();
function recortar(dados){
  if(!recortes.has(dados))recortes.set(dados,(filaRecortes=filaRecortes.then(()=>new Promise(r=>setTimeout(r))).then(()=>fazerRecorte(dados)).catch(()=>dados)).then(l=>(recortes.set(dados,l),l)));
  return Promise.resolve(recortes.get(dados));
}
// os prints do jogo podem acabar antes do queixo; as fotos dos pacotes acabam sempre nele
const printsFM=new Set();
async function fazerRecorte(dados){
  const i=await carregar(dados),L=i.naturalWidth,A=i.naturalHeight,tela=el('canvas',{width:L,height:A}),c=tela.getContext('2d',{willReadFrequently:true});
  c.drawImage(i,0,0);const im=c.getImageData(0,0,L,A),d=im.data,n=L*A;
  let vazios=0;for(let k=0;k<L;k++)if(!d[k*4+3])vazios++;
  if(vazios>L/2)return tela.toDataURL('image/webp',.92);
  const alto=Math.round(A*.5),borda=[];for(let x=0;x<L;x++)borda.push(x);for(let y=1;y<alto;y++)borda.push(y*L,y*L+L-1);
  const meio=k=>{const v=borda.map(p=>d[p*4+k]).sort((a,b)=>a-b);return v[v.length>>1]},f=[0,1,2].map(meio),longe=p=>Math.max(...f.map((v,k)=>Math.abs(d[p*4+k]-v)));
  // fundo sem cor (preto, cinzento, branco) confunde-se com cabelo e camisolas: não se mexe
  // cabelo grande tapa parte das margens: no azul do FM basta mais de metade
  const doFM=[27,39,56].every((v,k)=>Math.abs(f[k]-v)<5);
  if(Math.max(...f)-Math.min(...f)<15||borda.filter(p=>longe(p)<14).length<borda.length*(doFM?.55:.8))return dados;
  const visto=new Uint8Array(n),fila=borda.filter(p=>longe(p)<14);for(let y=alto;y<A;y++)for(const p of[y*L,y*L+L-1])if(longe(p)<14)fila.push(p);
  for(const p of fila)visto[p]=1;
  while(fila.length){const p=fila.pop(),x=p%L;d[p*4+3]=0;for(const v of[x>0?p-1:-1,x<L-1?p+1:-1,p-L,p+L])if(v>=0&&v<n&&!visto[v]){visto[v]=1;const l=longe(v);if(l<14)fila.push(v);else d[v*4+3]=Math.min(255,l*6)}}
  c.putImageData(im,0,0);const feito=tela.toDataURL('image/webp',.92);if(doFM)printsFM.add(feito);return feito;
}
// Para uma imagem que se está à espera de ver: passa à frente da fila, que pode ter o plantel inteiro por recortar
function recortarJa(dados){
  const feito=recortes.get(dados);if(typeof feito==='string')return Promise.resolve(feito);
  const l=fazerRecorte(dados).catch(()=>dados).then(l=>(recortes.set(dados,l),l));recortes.set(dados,l);return l;
}
/* Ombros e camisola: os retratos do FM são só cabeça e pescoço. Desenha-se a camisola por baixo do queixo,
   na cor do clube (ou da seleção, na carta Internacional). Uma foto com ombros ou com fundo fica como está */
const camisolasPais={POR:'#c8102e',ESP:'#c8102e',ENG:'#f4f5f7',FRA:'#1f3a93',ITA:'#0066b3',GER:'#f4f5f7',NED:'#f36c21',BEL:'#c8102e',BRA:'#f7d117',ARG:'#75aadb',
  URU:'#6cace4',COL:'#f7d117',CHI:'#c8102e',MEX:'#006847',USA:'#f4f5f7',CRO:'#d7141a',SRB:'#c8102e',SUI:'#c8102e',AUT:'#c8102e',DEN:'#c8102e',SWE:'#f7d117',
  NOR:'#c8102e',POL:'#f4f5f7',CZE:'#c8102e',TUR:'#c8102e',GRE:'#1f5fbf',SCO:'#14213d',WAL:'#c8102e',IRL:'#169b62',UKR:'#f7d117',MAR:'#c1272d',SEN:'#f4f5f7',
  NGA:'#008751',CIV:'#f77f00',GHA:'#f4f5f7',CMR:'#007a5e',ALG:'#f4f5f7',EGY:'#c8102e',JPN:'#1b2a6b',KOR:'#c8102e',AUS:'#f7d117',CAN:'#c8102e',CPV:'#003893',ANG:'#c8102e',MOZ:'#c8102e',GNB:'#c8102e'};
let corDoEmblema={};
// a cor do emblema que ocupa mais sem ser branco (no Caldas, o preto)
async function corCamisolaClube(){
  const url=fotos.get(idEmblema)?.dados;if(!url)return '#3a4a63';
  if(corDoEmblema.url!==url)corDoEmblema={url,cor:pixeisDe(url).then(p=>{const l=coresDosPixeis(p,96),x=l.find(k=>k.l<.85)||l[0];return x?corDe(x.l,x.c,x.h):'#3a4a63'}).catch(()=>'#3a4a63')};
  return corDoEmblema.cor;
}
const vestidas=new Map();
const chaveVestida=(dados,cor)=>(cor||'')+'|'+(fotos.get(idEmblema)?.dados.length||0)+'|'+dados;
function vestir(dados,cor,ja){
  const chave=chaveVestida(dados,cor);
  if(!vestidas.has(chave))vestidas.set(chave,(ja?recortarJa:recortar)(dados).then(async l=>comOmbros(l,cor||await corCamisolaClube())).then(l=>(vestidas.set(chave,l),l),()=>(vestidas.set(chave,dados),dados)));
  return Promise.resolve(vestidas.get(chave));
}
/* As proporções vêm de um retrato verdadeiro que já traz ombros, com a largura da cara por unidade: o queixo fica 0,84
   abaixo dos olhos, o pescoço tem 0,76 de largura e vê-se abaixo do queixo, a gola encosta-lhe dos dois lados e desce
   à frente até 0,4 abaixo do queixo, e os ombros passam o dobro da cara. No retrato de 1 por 1 a cara ocupa 0,4 */
const caraS=.45,queixoNoRetrato=.8,queixoNaCara=.7,meioPescoco=.375;
async function comOmbros(dados,cor){
  const i=await carregar(dados),L=i.naturalWidth,A=i.naturalHeight,t=el('canvas',{width:L,height:A}),c=t.getContext('2d',{willReadFrequently:true});
  c.drawImage(i,0,0);const im=c.getImageData(0,0,L,A),d=im.data,linhas=[];if(limparSoltos(d,L,A))c.putImageData(im,0,0);let x0=L,x1=-1,y0=A,y1=-1,vazios=0;
  for(let y=0;y<A;y++){let a=L,b=-1;for(let x=0;x<L;x++)if(d[(y*L+x)*4+3]>128){if(x<a)a=x;b=x}else vazios++;linhas[y]=[a,b];if(b>=0){x0=Math.min(x0,a);x1=Math.max(x1,b);y0=Math.min(y0,y);y1=y}}
  if(y1<0||vazios<L*A*.15)return dados; // com fundo: não se sabe onde acaba a cara
  const h=y1-y0+1,larg=y=>Math.max(0,linhas[y][1]-linhas[y][0]+1),maior=(de,ate)=>{let m=0;for(let y=de;y<ate;y++)m=Math.max(m,larg(y));return m};
  const cabeca=maior(y0,y0+Math.round(h*.6)),pescoco=larg(y1-Math.round(h*.06)),comRoupa=maior(y0+Math.round(h*.75),y1+1)>cabeca*1.15;
  const S=300,r=medirCara(d,L,x0,x1,y0,y1),tela=el('canvas',{width:S,height:S}),k=tela.getContext('2d');
  // sem olhos à vista (foto de lado, óculos escuros) não se sabe o tamanho da cara: a foto fica como está
  if(!r||!comRoupa&&!pescoco)return dados;
  // o tamanho e o queixo saem da distância entre os olhos e da boca; sem eles à vista, da largura da cara
  let P=pontosDaCara(d,L,A,r);
  // uma cara muito escura mede-se estreita de mais e os olhos saem noutro sítio. Nota-se porque sobraria pescoço a mais por
  // baixo: procura-se outra vez com a cara mais larga e, se nada bater certo, a foto fica como está
  const sobra=P=>(y1-P.ey)/(P.D*.98+Math.max(1,Math.min(1.2,P.boca/P.D))*P.D*.86);
  if(P&&sobra(P)>1.42){let melhor=null;
    for(const q of[1.2,1.4,1.6])for(const z of[0,-.12,.12]){const t={...r,w:r.w*q,eixo:r.eixo+r.w*q*z},v=pontosDaCara(d,L,A,t);if(v&&sobra(v)<1.38&&sobra(v)>.85&&!(melhor?.[0].certeza>=v.certeza))melhor=[v,t]}
    if(!melhor)return dados;
    P=melhor[0];r.w=P.D/.382;r.eixo=P.ex}
  const ate=(y1-r.olhos)/r.w,D=P&&Math.min(P.D,r.w*.415);
  let alturaQ=P?D*.98+Math.max(1,Math.min(1.2,P.boca/D))*D*.86:r.w*(ate<.55?.66:Math.min(queixoNaCara,ate+.05));
  // se a foto acaba quase onde devia estar o queixo, é porque acaba mesmo no queixo
  const resto=(y1-(P?P.ey:r.olhos))/alturaQ;if(resto>(printsFM.has(dados)?.97:.76)&&resto<1)alturaQ*=resto;
  const U=P?D*1.35+r.w*.25+alturaQ*.36:r.w;
  if(P){r.olhos=P.ey;r.eixo=P.ex*.6+r.eixo*.4}
  const cx=S/2,queixo=S*queixoNoRetrato,e=Math.max(.78*S*caraS/U,Math.min(S*caraS/U,(queixo-S*.015)/(r.olhos+alturaQ-y0))),F=U*e, // cabelo muito alto: encolhe um pouco para caber
    olhos=queixo-alturaQ*e,topo=olhos-(r.olhos-y0)*e,fim=topo+h*e,esq=cx-(r.eixo-x0)*e,larga=(x1-x0+1)*e,n=F*meioPescoco;
  const t2=S-h*e;
  if(comRoupa&&t2<S*.27){ // só com uma nesga de roupa, a cabeça descia demais: leva a camisola desenhada
    // já tem ombros: a cara fica do tamanho das outras e a roupa assenta no fundo do retrato
    const a=Math.max(0,esq),z=Math.min(S,esq+larga),canto=S*.07;
    k.beginPath();k.moveTo(a,0);k.lineTo(z,0);k.lineTo(z,S*.93);k.quadraticCurveTo(z,S,z-canto,S);k.lineTo(a+canto,S);k.quadraticCurveTo(a,S,a,S*.93);k.closePath();k.clip();
    k.drawImage(t,x0,y0,x1-x0+1,h,esq,t2,larga,h*e);
    return tela.toDataURL('image/webp',.92);
  }
  const bocaY=P?olhos+Math.max(1.05,Math.min(1.25,P.boca/D))*D*e:olhos+(queixo-olhos)*.59;
  // a cabeça desenha-se à parte, para se aparar o que passasse do pescoço para os lados
  const f=el('canvas',{width:S,height:S}),c2=f.getContext('2d',{willReadFrequently:true});
  c2.drawImage(t,x0,y0,x1-x0+1,h,esq,topo,larga,h*e);
  arredondarCortes(c2,d,L,A,(x,y)=>[esq+(x-x0)*e,topo+(y-y0)*e]);
  const falta=fim<queixo-F*.035,rente=!falta&&fim<queixo+F*.12; // o print acaba antes do fim do queixo
  const comprido=apararPescoco(c2,r,S,cx,olhos,F,queixo);
  // o cabelo comprido fica por trás do pescoço, e as pontas cortadas pela foto desvanecem
  if(comprido){const g=k.createLinearGradient(0,fim-F*.1,0,fim);k.drawImage(f,0,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');k.globalCompositeOperation='destination-out';k.fillStyle=g;k.fillRect(0,fim-F*.1,S,S);k.globalCompositeOperation='source-over'}
  // a meia largura que a cara tem mesmo, acima do queixo: nem o maxilar nem o pescoço podem passar dela
  const yCara=Math.round(Math.min(queixo-F*.3,fim-F*.05)),meiaCara=Math.min(F*.47,meiaLargura(c2,S,cx,yCara)),
    [ladoE,ladoD]=ladosDe(c2,S,cx,Math.round(Math.min(queixo-F*.12,fim-F*.05))).map(v=>Math.min(n,v*.95));
  // o pescoço, por trás de tudo: a gola encosta-lhe dos lados
  const luz=v=>.299*v[0]+.587*v[1]+.114*v[2],media=(a,b,q)=>a.map((v,i)=>v*q+b[i]*(1-q)),cara=r.cara||r.pele||[150,115,95],
    // com o pescoço à vista, a cor é a que ele tem no fim da foto; com barba ou lábios lá, é a da cara
    pele=falta||!r.base?media(cara,cara,1).map(v=>v*.95):luz(r.base)<luz(cara)*.6?media(r.base,cara,.35):media(r.base,cara,.65);
  // em cima tem a largura que o pescoço traz na foto, para continuar sem degrau
  const cima=queixo-F*.02,cimo=falta||rente?queixo-F*.3:Math.min(fim-F*.2,queixo-F*.16);
  const baixo=queixo+F*.02,forma=[ladoE,ladoD].map(l=>y=>y>=baixo?n:y>=queixo-F*.1?l+(n-l)*Math.pow((y-queixo+F*.1)/(baixo-queixo+F*.1),2):l*(.7+.3*Math.min(1,(y-cimo)/(F*.05))));
  pintarPescoco(k,c2,S,cx,olhos,queixo,F,Math.round(cimo),forma,falta||rente?cara:pele,falta||rente);
  if(falta){completarQueixo(k,c2,r,S,cx,olhos,F,fim,queixo,meiaCara,bocaY,n)}
  else if(rente){
    // a foto acaba no queixo: corta-se pela linha do maxilar, com a sombra dele no pescoço
    const cimoM=queixo-F*.34,lobulo=queixo-F*.24,meia=meiaCara,
      // de cada lado sai da largura que a cara lá tem, para não ficar um bico; mais do que isto já é a orelha
      [mE,mD]=ladosDe(f.getContext('2d'),S,cx,Math.round(cimoM)).map(v=>v>meia&&v<F*.57?v:meia),
      maxilar=k=>{k.beginPath();if(printsFM.has(dados)){for(let q=-20;q<=20;q++){const t=1-Math.abs(q)/20,o=meiaDoMaxilar(t)*F+F*.012;k.lineTo(cx+Math.sign(q)*(t<.999?Math.min(meia,o*(1+.1*(1-t))):0),cimoM+(queixo+F*.01-cimoM)*t)}return}k.moveTo(cx-mE,cimoM);k.bezierCurveTo(cx-(mE+meia)*.48,queixo-F*.12,cx-meia*.62,queixo+F*.01,cx,queixo+F*.01);k.bezierCurveTo(cx+meia*.62,queixo+F*.01,cx+(mD+meia)*.48,queixo-F*.12,cx+mD,cimoM)};
    k.save();maxilar(k);k.lineTo(cx+mD+F*.03,cimoM);k.lineTo(cx+mD+F*.06,lobulo-F*.05);k.lineTo(S,lobulo);k.lineTo(S,0);k.lineTo(0,0);k.lineTo(0,lobulo);k.lineTo(cx-mE-F*.06,lobulo-F*.05);k.lineTo(cx-mE-F*.03,cimoM);k.closePath();k.clip();
    // o rebordo do queixo arredonda para a sombra, em vez de acabar a direito
    const m=el('canvas',{width:S,height:S}),z=m.getContext('2d'),some=z.createLinearGradient(0,cimoM,0,queixo-F*.1);some.addColorStop(0,'#000');some.addColorStop(1,'rgba(0,0,0,0)');
    z.strokeStyle='rgba(30,8,0,.028)';for(let q=1;q<=12;q++){maxilar(z);z.lineWidth=F*.2*q/12;z.stroke()}
    z.globalCompositeOperation='destination-out';z.fillStyle=some;z.fillRect(0,0,S,queixo-F*.1);
    c2.globalCompositeOperation='source-atop';c2.drawImage(m,0,0);c2.globalCompositeOperation='source-over';
    k.drawImage(f,0,0);k.restore();
  }else{
    // o que o print tem abaixo do queixo desvanece no pescoço desenhado, sem emenda
    const dura=F*(fim<queixo+F*.08?.09:.12),de=Math.min(fim-1,queixo+F*.26)-dura,g=c2.createLinearGradient(0,de,0,de+dura);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');
    c2.globalCompositeOperation='destination-out';c2.fillStyle=g;c2.fillRect(0,de,S,S-de);c2.globalCompositeOperation='source-over';
    k.drawImage(f,0,0);
  }
  desenharCamisola(k,S,cx,queixo,F,n,cor);
  return tela.toDataURL('image/webp',.92);
}
/* O relevo de um pescoço visto de frente, em partes da largura da cara: x a partir do meio, y a partir do queixo.
   Os dois músculos descem de trás do maxilar até ao meio da gola, com a sombra do lado de dentro, a maçã de Adão e a cova */
function relevoDoPescoco(x,y){
  const g=(v,s)=>Math.exp(-v*v/(2*s*s)),o=Math.abs(x),q=Math.max(0,Math.min(1,(y+.1)/.52)),m=.33-.25*Math.pow(q,1.15),forca=Math.max(0,Math.min(1,(y+.02)/.16));
  return 1+forca*(.11*g(o-m,.028)-.24*g(o-m+.06,.032)-.1*g(o-m-.065,.03)+.09*g(x,.045)*g(y-.17,.05)-.12*g(x,.06)*g(y-.25,.028)-.2*g(x,.055)*g(y-.41,.05));
}
// O pescoço ponto a ponto, na cor da cara: a sombra do queixo, a luz do lado de onde ela vem na foto, o relevo e o grão da pele
function pintarPescoco(k,c2,S,cx,olhos,queixo,F,de,forma,cor,sombra){
  const ate=Math.min(S,Math.round(queixo+F*.5)),g=el('canvas',{width:S,height:ate-de}),c=g.getContext('2d'),im=c.createImageData(S,ate-de),e=im.data,luz=v=>.299*v[0]+.587*v[1]+.114*v[2];
  // as duas faces, para saber de que lado vem a luz
  const y0=Math.round(olhos+F*.16),d=c2.getImageData(0,y0,S,Math.max(1,Math.round(F*.16))).data,[le,ld]=[-1,1].map(l=>{const v=[];for(let i=0;i<d.length;i+=4){const o=((i>>2)%S-cx)*l/F;if(o>.16&&o<.36&&d[i+3]>250)v.push(luz([d[i],d[i+1],d[i+2]]))}return v.length>20?v.sort((a,b)=>a-b)[v.length>>1]:0}),
    lado=le&&ld?Math.max(-.3,Math.min(.3,(ld-le)/(ld+le)*1.1)):0;
  // grão fino mais manchas largas, sempre iguais para a mesma foto
  let semente=7;const acaso=()=>(semente=semente*16807%2147483647)/2147483647-.5,M=Math.max(3,Math.round(F*.05)),lm=Math.ceil(S/M)+2,malha=Array.from({length:lm*(Math.ceil((ate-de)/M)+2)},acaso),
    mancha=(x,y)=>{const a=x/M,b=y/M,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,p=j*lm+i;return(malha[p]*(1-u)+malha[p+1]*u)*(1-v)+(malha[p+lm]*(1-u)+malha[p+lm+1]*u)*v};
  for(let y=de;y<ate;y++){const v=(y-queixo)/F;
    for(let x=0;x<S;x++){const u=(x+.5-cx)/F,o=Math.abs(u),w=forma[u<0?0:1](y),borda=w-o*F;if(borda<-.5)continue;
      // distância à linha do maxilar, que sobe para os lados
      const jaw=-.62*o*o-1.1*o*o*o*o*6,dist=Math.max(0,v-jaw),r=o*F/w;
      let l=(1-.34*Math.pow(r,3.2))*(1+lado*u/.38)*relevoDoPescoco(u,v);
      if(sombra)l*=1-.52*Math.exp(-Math.pow(dist/.1,1.25))-.1*Math.exp(-dist/.22);
      l*=.97+.035*mancha(x,y-de)+.03*acaso();
      const p=((y-de)*S+x)*4,b=Math.min(1.12,Math.max(.05,l));
      // na sombra a pele fica mais quente, não cinzenta
      e[p]=cor[0]*Math.pow(b,.86);e[p+1]=cor[1]*Math.pow(b,1.06);e[p+2]=cor[2]*Math.pow(b,1.14);e[p+3]=255*Math.min(1,borda+.5)}}
  c.putImageData(im,0,0);k.drawImage(g,0,de);
}
const ladosDe=(c,S,cx,y)=>{const p=c.getImageData(0,y,S,1).data;let a=Math.round(cx),b=a;while(a>0&&p[a*4-1]>128)a--;while(b<S-1&&p[b*4+7]>128)b++;return[cx-a,b-cx]};
const meiaLargura=(...v)=>{const[a,b]=ladosDe(...v);return(a+b)/2};
// Bocados do ecrã do jogo que vieram no print e não tocam na cabeça
function limparSoltos(d,L,A){
  const n=L*A,grupo=new Int32Array(n),tamanhos=[0];
  for(let i=0;i<n;i++){if(grupo[i]||d[i*4+3]<=40)continue;const g=tamanhos.length,fila=[i];grupo[i]=g;let t=0;
    while(fila.length){const p=fila.pop(),x=p%L;t++;for(const v of[x>0?p-1:-1,x<L-1?p+1:-1,p-L,p+L])if(v>=0&&v<n&&!grupo[v]&&d[v*4+3]>40){grupo[v]=g;fila.push(v)}}
    tamanhos.push(t)}
  const maior=Math.max(...tamanhos);let mexeu=false;
  for(let i=0;i<n;i++)if(grupo[i]&&tamanhos[grupo[i]]<maior*.02){d[i*4+3]=0;mexeu=true}
  return mexeu;
}
function desenharCamisola(k,S,cx,queixo,F,n,cor){
  const debrum=contraste(cor,'#ffffff')<1.6?'#1d2430':'#ffffff',cima=queixo-F*.02,fundo=queixo+F*.3,ombro=queixo+F*.27,fora=Math.min(S*.485,F*1.2);
  const decote=()=>k.bezierCurveTo(cx-n*.8,fundo-F*.09,cx-n*.45,fundo,cx,fundo),volta=()=>k.bezierCurveTo(cx+n*.45,fundo,cx+n*.8,fundo-F*.09,cx+n,cima);
  k.beginPath();k.moveTo(cx-fora,S);k.bezierCurveTo(cx-fora,ombro+F*.16,cx-fora*.9,ombro,cx-fora*.7,ombro-F*.04);
  k.bezierCurveTo(cx-n*1.5,cima+F*.17,cx-n*1.2,cima+F*.07,cx-n,cima);decote();volta();
  k.bezierCurveTo(cx+n*1.2,cima+F*.07,cx+n*1.5,cima+F*.17,cx+fora*.7,ombro-F*.04);k.bezierCurveTo(cx+fora*.9,ombro,cx+fora,ombro+F*.16,cx+fora,S);k.closePath();
  k.fillStyle=cor;k.fill();
  const lado=k.createLinearGradient(cx-fora,0,cx+fora,0);lado.addColorStop(0,'rgba(0,0,0,.34)');lado.addColorStop(.3,'rgba(255,255,255,.04)');lado.addColorStop(.5,'rgba(255,255,255,.07)');lado.addColorStop(.7,'rgba(255,255,255,.04)');lado.addColorStop(1,'rgba(0,0,0,.34)');
  k.fillStyle=lado;k.fill();k.lineWidth=S*.006;k.strokeStyle='rgba(255,255,255,.2)';k.stroke();
  // as costuras das mangas
  k.beginPath();for(const s of[-1,1]){k.moveTo(cx+s*fora*.66,ombro-F*.02);k.quadraticCurveTo(cx+s*fora*.56,ombro+F*.18,cx+s*fora*.6,S)}
  k.strokeStyle='rgba(128,128,128,.3)';k.stroke();
  k.beginPath();k.moveTo(cx-n,cima);decote();volta();k.lineWidth=S*.026;k.lineCap='round';k.strokeStyle=debrum;k.stroke();
}
// Um print que cortou o cabelo deixava-o a direito: onde a cabeça toca a margem da foto, arredondam-se os cantos do corte
function arredondarCortes(c,d,L,A,no){
  const cheio=(x,y)=>x>=0&&y>=0&&x<L&&y<A&&d[(y*L+x)*4+3]>128;
  // ponto(q,p): q ao longo da margem, p para dentro da foto
  for(const[total,ponto,dx,dy]of[[L,(q,p)=>[q,p],0,1],[Math.round(A*.6),(q,p)=>[p,q],1,0],[Math.round(A*.6),(q,p)=>[L-1-p,q],-1,0]]){
    // o maior troço encostado à margem, com pequenas falhas entre madeixas
    let a=-1,b=-1,ini=-1,ult=-99;
    for(let q=0;q<=total;q++){if(q<total&&cheio(...ponto(q,0))){if(q-ult>total*.04)ini=q;ult=q;if(ult-ini>b-a){a=ini;b=ult}}}
    if(b-a<total*.06)continue;
    const comp=b-a,meio=(a+b)/2,mais=Math.round(comp*.22),
      // até onde se pode arredondar de cada lado: nunca abaixo do cabelo que lá está ao lado, senão ficava um degrau
      desce=q=>{let p=0;while(p<comp*.4&&!cheio(...ponto(q,p)))p++;return p},lado=[desce(Math.round(a-mais)),desce(Math.round(b+mais))].map(p=>Math.max(comp*(dy?.13:.02),p));
    c.save();c.globalCompositeOperation='destination-out';c.beginPath();
    const vai=(q,p)=>{const[x,y]=ponto(q,p),[u,v]=no(x+(dx<0),y);c.lineTo(u,v)},R=comp/2+mais;
    for(let t=-1;t<=1.001;t+=.05)vai(meio+R*t,(t<0?lado[0]:lado[1])*Math.pow(Math.abs(t),2.4));
    vai(meio+R,-L*.05);vai(meio-R,-L*.05);c.closePath();c.fill();c.restore();
  }
}
/* Um print cortado acima do queixo. A forma e a luz do que falta são as médias dos rostos inteiros do jogo, da boca
   (linha 0,2 do caminho até ao queixo) ao queixo (1), de um lado ao outro do maxilar: uma tabela para pele lisa e outra
   para barba curta. A cor é a da própria cara e acerta-se com a última linha da foto, para não haver emenda */
const maxilarFM=[[0,.385],[.2,.36],[.45,.285],[.65,.215],[.8,.155],[.9,.1],[.96,.055],[1,0]],
  luzQueixo=[[.5,.7,.9,.84,.9,.96,1.02,1,.72],[.52,.71,.88,.9,.98,1.01,1.03,.97,.79],[.52,.7,.85,.93,1.05,1.05,1.02,.95,.79],[.53,.71,.83,.93,1.06,1.03,1.01,.95,.79],[.54,.72,.84,.97,1.1,1.07,1.01,.95,.8],[.56,.73,.85,.97,1.07,1.07,1.01,.96,.82],[.58,.7,.82,.92,1,1.01,.97,.92,.81],[.58,.65,.74,.8,.84,.87,.86,.82,.77],[.58,.62,.66,.68,.7,.71,.71,.7,.7]],
  luzBarba=[[.35,.5,.84,.91,.95,1,.92,.67,.5],[.37,.5,.84,.9,.82,1,.9,.64,.51],[.4,.48,.8,.9,.68,.95,.94,.6,.51],[.38,.48,.76,.8,.6,.85,.88,.54,.5],[.36,.52,.68,.73,.59,.74,.74,.54,.46],[.34,.5,.64,.68,.6,.66,.6,.5,.42],[.32,.44,.55,.57,.55,.5,.48,.46,.38],[.31,.38,.43,.44,.43,.39,.38,.36,.35],[.3,.32,.34,.35,.35,.34,.33,.32,.32]];
const meiaDoMaxilar=t=>{for(let q=1;q<maxilarFM.length;q++)if(t<=maxilarFM[q][0]){const[a,b]=maxilarFM[q-1],[x,y]=maxilarFM[q];return b+(y-b)*(t-a)/(x-a)}return 0};
function completarQueixo(k,c2,r,S,cx,olhos,F,fim,queixo,meiaCara,bocaY,n){
  const corte=Math.floor(Math.min(fim-2,queixo-F*.04)),cara=r.cara||r.pele||[150,115,95],antes=Math.round(F*.17),cima=corte-antes,
    im=c2.getImageData(0,cima,S,antes),d=im.data,faixa=Math.max(3,Math.round(F*.03)),naBoca=(corte-bocaY)<F*.1,
    misto=(t,m)=>{const q=Math.min(m.length-1.001,Math.max(0,t)),i=Math.floor(q);return[i,q-i]};
  const meia=t=>meiaDoMaxilar(t)*F;
  const luz=(m,t,s)=>{const[i,a]=misto((t-.2)/.1,m),[j,b]=misto((s+1)*4,m[0]);return(m[i][j]*(1-b)+m[i][j+1]*b)*(1-a)+(m[i+1][j]*(1-b)+m[i+1][j+1]*b)*a};
  // a última faixa da foto, coluna a coluna
  const coluna=[];for(let x=0;x<S;x++){const s=[0,0,0];let q=0;for(let y=antes-faixa;y<antes;y++){const p=(y*S+x)*4;if(d[p+3]>200){q++;for(let z=0;z<3;z++)s[z]+=d[p+z]}}coluna.push(q?s.map(v=>v/q):null)}
  // barba curta: mais escura do que a cara e com grão (um queixo liso à sombra também escurece, mas não tem grão)
  let ruido=0,claro=1,escuro=0,quantos=0;for(let y=antes-Math.round(F*.09);y<antes-1;y++)for(let x=1;x<S-1;x++){const p=(y*S+x)*4,o=Math.abs(x-cx);if(o<F*.2||o>F*.32||d[p+3]<250)continue;ruido+=Math.abs(d[p+1]-d[p+5]);claro+=d[p+1];escuro+=d[p]+d[p+1]+d[p+2];quantos++}
  const barba=quantos&&ruido/claro>.055&&escuro/quantos<(cara[0]+cara[1]+cara[2])*.92,tabela=barba?luzBarba:luzQueixo;
  // o grão da barba, tirado da cara dele, ao lado da boca
  const grao=(x,y)=>{const o=Math.abs(x-cx),L=Math.max(4,Math.round(F*.12)),A=Math.max(4,Math.round(F*.1)),dobra=(v,m)=>{v=((v%(2*m))+2*m)%(2*m);return v<m?v:2*m-1-v},
      gx=Math.round(cx+(x<cx?-1:1)*(F*.2+dobra(Math.round(o+Math.floor((y-corte)/A)*5),L))),gy=antes-3-dobra(Math.round(y-corte),A),p=(gy*S+gx)*4;
    let t=0,q=0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const v=((gy+b)*S+gx+a)*4;if(d[v+3]>200){t+=d[v+1];q++}}
    return q>12&&d[p+3]>200?Math.max(.62,Math.min(1.35,d[p+1]/(t/q))):1};
  const pescoco=(x,y,dist)=>{const q=Math.min(1,dist/(F*.16));return(.56+.34*q)*(1-.24*Math.pow(Math.abs(x-cx)/n,4))*relevoDoPescoco((x-cx)/F,(y-queixo)/F)};
  const modelo=(x,y)=>{const t=(y-bocaY)/(queixo-bocaY),m=meia(t),o=Math.abs(x-cx);
    return o<m?[luz(tabela,t,(x-cx)/Math.max(1,m)),1]:[pescoco(x,y,t>=1?Math.hypot(o,y-queixo):o-m),0]};
  // quanto a foto difere do modelo no corte; por baixo dos lábios vale o que está aos lados deles
  let acerto=[];for(let x=0;x<S;x++){const v=coluna[x],[l]=modelo(x,corte);acerto.push(v&&!(naBoca&&Math.abs(x-cx)<F*.2)?v.map((w,z)=>Math.max(.55,Math.min(1.7,w/(cara[z]*l)))):null)}
  const vizinho=(x,s)=>{while(x>=0&&x<S&&!acerto[x])x+=s;return x>=0&&x<S?x:-1};
  acerto=acerto.map((v,x)=>{if(v)return v;const a=vizinho(x,-1),b=vizinho(x,1);if(a<0&&b<0)return[1,1,1];if(a<0||b<0)return acerto[a<0?b:a];return acerto[a].map((w,z)=>w+(acerto[b][z]-w)*(x-a)/(b-a))});
  const raio=Math.round(F*.035);acerto=acerto.map((_,x)=>[0,1,2].map(z=>{let t=0,q=0;for(let a=Math.max(0,x-raio);a<=Math.min(S-1,x+raio);a++){t+=acerto[a][z];q++}return t/q}));
  // de cada lado, o pescoço da foto estreita até à gola sem degrau
  const cheia=x=>{for(let y=antes-Math.round(F*.08);y<antes;y++)if(d[(y*S+x)*4+3]<200)return false;return true},real=[-1,1].map(q=>{let x=Math.round(cx);while(x>0&&x<S-1&&cheia(x+q))x+=q;return Math.min(F*.47,Math.abs(x+.5-cx)-1)}),
    // onde a foto não traz pescoço, desenha-se desde trás do maxilar
    lado=real.map(v=>Math.max(n*.95,v)),sobe=Math.round(F*.2);
  // o que a foto tem para fora do pescoço (uma patilha, a ponta do cabelo) não pode acabar a direito no corte
  c2.save();c2.globalCompositeOperation='destination-out';for(const q of[0,1]){const v=q?1:-1,x=cx+v*(lado[q]+1);c2.beginPath();c2.moveTo(x,corte+2);c2.quadraticCurveTo(x,corte-F*.07,x+v*F*.07,corte-F*.13);c2.lineTo(x+v*S,corte-F*.05);c2.lineTo(x+v*S,corte+2);c2.closePath();c2.fill()}c2.restore();
  const de=corte-sobe,ate=Math.min(S,Math.round(queixo+F*.34)),g=el('canvas',{width:S,height:ate-de}),c3=g.getContext('2d'),novo=c3.createImageData(S,ate-de),e=novo.data;
  for(let y=de;y<ate;y++){const some=Math.exp(-Math.pow(Math.max(0,y-corte)/(F*.13),1.3)),t=(y-bocaY)/(queixo-bocaY),m=meia(t);
    for(let x=0;x<S;x++){const o=Math.abs(x+.5-cx),atras=real[x<cx?0:1]<n*.95&&o>real[x<cx?0:1]-1;if(y<corte-F*.05&&!atras)continue;const u=Math.min(1,Math.max(0,(y-corte)/Math.max(1,queixo-F*.04-corte))),larg=Math.max(y<queixo&&!atras?m:0,n*.97+(lado[x<cx?0:1]-n*.97)*(1-u*u*(3-2*u)))*(atras?.78+.22*Math.sin(Math.min(1,(y-de)/(sobe*.75))*Math.PI/2):1);if(o>larg+1)continue;
      const[l,dentro]=atras?[pescoco(x,y,(y-de)*.5),0]:modelo(x,y),borda=atras?0:Math.max(0,Math.min(1,(m-o)/2.2+.5)),lp=!atras&&t<1&&borda<1?pescoco(x,y,Math.max(0,o-m)):l,valor=t<1?(dentro?l:luz(tabela,t,x<cx?-1:1))*borda+lp*(1-borda):l,h=barba&&t<1&&borda>0?1+(grao(x,y)-1)*borda:1,p=((y-de)*S+x)*4;
      for(let z=0;z<3;z++)e[p+z]=cara[z]*valor*h*(1+(acerto[x][z]-1)*some);
      e[p+3]=255*Math.max(0,Math.min(1,larg+.5-o))}}
  c3.putImageData(novo,0,0);k.drawImage(g,0,de);
  // o fim da foto desvanece sobre o que se desenhou
  const some=F*(naBoca?.02:.045),gr=c2.createLinearGradient(0,corte-some,0,corte);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'#000');
  c2.globalCompositeOperation='destination-out';c2.fillStyle=gr;c2.fillRect(0,corte-some,S,S);c2.globalCompositeOperation='source-over';
  k.drawImage(c2.canvas,0,0);
  if(naBoca&&corte>bocaY-F*.05){
    // o resto do lábio de baixo, na cor do que se vê, e a sombra por baixo dele
    const l=coluna.filter((v,x)=>v&&Math.abs(x-cx)<F*.09),labios=l.length?[0,1,2].map(z=>l.reduce((t,v)=>t+v[z],0)/l.length):cara.map(v=>v*.8),w=F*.145,topo=corte-F*.012,alto=Math.max(F*.025,bocaY+F*.07-corte);
    const sob=k.createRadialGradient(cx,topo+alto+F*.03,0,cx,topo+alto+F*.03,F*.11);sob.addColorStop(0,'rgba(0,0,0,.17)');sob.addColorStop(1,'rgba(0,0,0,0)');k.fillStyle=sob;k.fillRect(cx-F*.12,topo+alto*.7,F*.24,F*.14);
    k.beginPath();k.moveTo(cx-w,topo);k.bezierCurveTo(cx-w*.65,topo+alto*.9,cx-w*.35,topo+alto,cx,topo+alto);k.bezierCurveTo(cx+w*.35,topo+alto,cx+w*.65,topo+alto*.9,cx+w,topo);k.closePath();
    const cor=q=>labios.map(v=>Math.round(v*q)).join(),lab=k.createLinearGradient(0,topo,0,topo+alto);lab.addColorStop(0,`rgb(${cor(1)})`);lab.addColorStop(1,`rgba(${cor(.92)},.7)`);k.fillStyle=lab;k.fill();
  }else if(naBoca){
    // cortado acima da boca: um traço discreto, para a cara não ficar sem ela
    const w=F*.15;k.beginPath();k.moveTo(cx-w,bocaY);k.quadraticCurveTo(cx,bocaY+F*.02,cx+w,bocaY);
    k.lineWidth=F*.022;k.lineCap='round';k.strokeStyle=`rgba(${cara.map(v=>Math.round(v*.45)).join()},.85)`;k.stroke();
  }
}
// Abaixo da boca nada passa da linha do maxilar e do pescoço. Só o cabelo comprido fica: nesse caso sai apenas o que é pele
function apararPescoco(c,r,S,cx,olhos,F,queixo){
  if(!r.cara)return false;
  const de=Math.round(queixo-F*.25),im=c.getImageData(0,de,S,S-de),p=im.data,
    ycc=(a,g,b)=>[.299*a+.587*g+.114*b,128-.169*a-.331*g+.5*b,128+.5*a-.419*g-.081*b],[Yp,U,V]=ycc(...r.cara),
    // de cada lado começa na largura que a cara lá tem, para não ficar um bico no maxilar
    largo=[-1,1].map(l=>{let x=Math.round(cx);while(x>0&&x<S-1&&p[(x+l)*4+3]>128)x+=l;const v=Math.abs(x+.5-cx)/F;return v>.5&&v<.64?v:.5}),
    meioEm=(y,x)=>{const q=Math.min(1,y/(queixo-F*.07-de)),m=largo[x<cx?0:1];return F*(m-(m-meioPescoco+.005)*q*(2-q))},
    // numa cara muito escura o cabelo tem o tom da pele à sombra: só sai o que é claramente pele
    volume=[-1,1].map(l=>{const x=Math.round(cx+l*F*.58);if(x<0||x>=S)return false;for(let y=0;y<F*.1;y++)if(p[(y*S+x)*4+3]>128)return true;return false}),escura=Yp<75&&volume.some(Boolean);
  // cabelo comprido: há muito para os lados da cara, à altura da boca, que não é pele
  const pele=(i,escuro=escura?.75:.6)=>{const[Y,u,v]=ycc(p[i],p[i+1],p[i+2]);return Y>Yp*escuro&&Math.abs(u-U)<13&&Math.abs(v-V)<13};
  // cabelo quase preto encostado ao pescoço e que continua para fora: não se lhe abre uma risca
  const negro=(i,x)=>volume[x<cx?0:1]&&ycc(p[i],p[i+1],p[i+2])[0]<Yp*(escura?.5:.2)&&p[i+(x<cx?-1:1)*Math.round(F*.06)*4+3]>200;
  // uma madeixa também se conhece por estar separada da cara por um espaço vazio, mesmo quando tem a cor da pele
  const solta=new Uint8Array(S*(S-de)),meioX=Math.round(cx);
  for(let y=0;y<S-de;y++)for(const lado of[-1,1]){let vazio=false;for(let x=meioX;x>=0&&x<S;x+=lado){const q=y*S+x;if(p[q*4+3]<60)vazio=true;else if(vazio)solta[q]=1}}
  let soltos=0;for(let y=0;y<F*.14;y++)for(let x=0;x<S;x++){const q=y*S+x,i=q*4;if(p[i+3]>128&&(solta[q]||Math.abs(x+.5-cx)>meioEm(y,x)+F*.03&&!pele(i)))soltos++}
  const comprido=soltos>F*F*.0025;
  for(let y=0;y<S-de;y++){
    for(let x=0;x<S;x++){const fora=Math.abs(x+.5-cx)-meioEm(y,x),q=y*S+x,i=q*4;
      if(fora>0&&p[i+3]&&(!comprido||!solta[q]&&(fora<F*.035&&!negro(i,x)||pele(i,escura?.75:.35)||fora<F*.14&&y>F*.08&&ycc(p[i],p[i+1],p[i+2])[0]>Yp*(escura?.75:.33))))p[i+3]=Math.round(p[i+3]*Math.max(0,1-fora/1.5))}
  }
  if(comprido){for(let i=3;i<p.length;i+=4)if(p[i]<90)p[i]=0;c.putImageData(im,0,de);const tudo=c.getImageData(0,0,S,S);if(limparSoltos(tudo.data,S,S))c.putImageData(tudo,0,0)}else c.putImageData(im,0,de);
  // de cabelo curto, do maxilar para baixo a cara só estreita: uma ponta que volte a alargar é cabelo cortado pela foto
  const alto=Math.round(F*.09),z=c.getImageData(0,de-alto,S,S-de+alto),v=z.data;
  for(const lado of[-1,1]){let madeixa=0;for(let y=0;y<F*.2;y++)for(let x=meioX;x>=0&&x<S;x+=lado)madeixa+=solta[y*S+x]&&p[(y*S+x)*4+3]>128?1:0;if(madeixa>F*F*.0015)continue;
    // uma massa de cabelo ao lado da cara fica: só saem pontas pequenas
    let massa=0;for(let y=0;y<alto*2;y++)for(let x=Math.round(cx+lado*F*.5);x>=0&&x<S;x+=lado)massa+=v[(y*S+x)*4+3]>128?1:0;if(comprido&&massa>alto*F*.16)continue;let max=S;for(let y=0;y<S-de+alto;y++){let x=meioX;while(x>0&&x<S-1&&v[(y*S+x+lado)*4+3]>128)x+=lado;const o=Math.abs(x-meioX);if(!o)break;max=Math.min(max,o+(y<2?1:0));
    for(let q=max+1;meioX+q*lado>=0&&meioX+q*lado<S;q++){const i=(y*S+meioX+q*lado)*4+3;v[i]=q>max+1?0:Math.min(v[i],110)}}}
  c.putImageData(z,0,de-alto);return comprido;
}
/* Onde estão os olhos e que largura tem a cara, pela cor da pele. O branco dos olhos é a única zona clara
   e sem o vermelho da pele, dos dois lados do nariz. Devolve null quando não dá para ter a certeza */
function medirCara(d,L,x0,x1,y0,y1){
  const h=y1-y0+1,meio=Math.round((x0+x1)/2),mediana=l=>l.sort((a,b)=>a-b)[l.length>>1];
  const cor=p=>{const r=d[p],g=d[p+1],b=d[p+2];return[.299*r+.587*g+.114*b,128-.169*r-.331*g+.5*b,128+.5*r-.419*g-.081*b]};
  const am=[[],[],[]];for(let y=Math.round(y0+h*.5);y<y0+h*.68;y++)for(let x=meio-Math.round(h*.08);x<meio+h*.08;x++){const p=(y*L+x)*4;if(d[p+3]>128)cor(p).forEach((v,q)=>am[q].push(v))}
  if(!am[0].length)return null;
  const[Y,U,V]=am.map(mediana);if(V<136)return null; // a preto e branco não há pele que se distinga
  const pele=p=>{if(d[p+3]<=128)return false;const[y,u,v]=cor(p);return Math.abs(u-U)<11&&Math.abs(v-V)<11&&y>Y*.55&&y<Y*1.45};
  const medir=pele=>{const linhas=[];for(let y=y0;y<=y1;y++){let a=-1,b=-1;for(let x=x0;x<=x1;x++)if(pele((y*L+x)*4)){if(a<0)a=x;b=x}linhas.push([a,b])}
    const larg=linhas.map(([a,b])=>a<0?0:b-a+1),zona=larg.slice(Math.round(h*.45),Math.round(h*.85)).sort((a,b)=>a-b);return{linhas,larg,w:zona[Math.floor(zona.length*.85)]}};
  // com luz de lado, metade da cara ou as orelhas ficam fora do tom da pele: mede-se outra vez com mais folga
  const justa=medir(pele),folga=medir(p=>{if(d[p+3]<=128)return false;const[y,u,v]=cor(p);return Math.abs(u-U)<20&&Math.abs(v-V)<20&&y>Y*.4}),
    {linhas,larg,w:wPele}=folga.w<justa.w*1.3?folga:justa;
  // de cabelo curto, a silhueta à altura das orelhas diz a largura certa mesmo com metade da cara na sombra
  let sa=L,sb=-1;for(let y=y0+Math.round(h*.45);y<y0+h*.65;y++)for(let x=x0;x<=x1;x++)if(d[(y*L+x)*4+3]>128){sa=Math.min(sa,x);sb=Math.max(sb,x)}
  const sil=sb-sa+1,naSombra=sil<h*.72&&wPele<sil*.88,w=naSombra?sil*.95:wPele;
  if(!(w>h*.3))return null;
  const centros=[];for(let q=Math.round(h*.45);q<h*.85;q++)if(larg[q]>w*.85&&larg[q]<=w*1.04)centros.push((linhas[q][0]+linhas[q][1])/2);
  if(!centros.length&&!naSombra)return null;
  const eixo=naSombra?(sa+sb)/2:mediana(centros),lin=[];
  // cada linha vale pelo branco dos olhos e pelo escuro das íris, dos dois lados e com pele ao meio (os dentes, a franja e a boca têm-no também ao meio)
  for(let y=y0;y<=y1;y++){const br=[0,0],es=[0,0];let meioBranco=0,meioEscuro=0;
    for(let x=Math.max(x0,Math.round(eixo-w*.32));x<=Math.min(x1,eixo+w*.32);x++){const p=(y*L+x)*4,aoLado=Math.abs(x-eixo);if(d[p+3]<=128)continue;const[c,,v]=cor(p),lado=x<eixo?0:1,claro=v<V-10&&c>Y*.7,negro=c<Y*.55;
      if(aoLado<=w*.08){if(claro)meioBranco++;if(negro)meioEscuro++}else if(aoLado>w*.1){if(claro)br[lado]++;if(negro)es[lado]++}}
    lin.push([...br,...es,meioBranco,meioEscuro])}
  // cada lado soma-se à parte, numa faixa: com a cabeça inclinada os dois olhos não ficam na mesma linha
  const jan=Math.max(2,Math.round(w*.025)),soma=q=>{const t=[0,0,0,0,0,0];for(let z=-jan;z<=jan;z++)lin[q+z]?.forEach((v,i)=>t[i]+=v);
    const teto=w*.1*(2*jan+1);return Math.max(0,3*Math.min(t[0],t[1])-6*t[4])+.35*Math.max(0,Math.min(teto,t[2],t[3])-2*t[5])};
  let melhor=0,onde=0;for(let q=Math.round(h*.36);q<h*.68;q++){const s=soma(q);if(s>melhor){melhor=s;onde=q}}
  if(melhor<w*.04)return null;
  // as sobrancelhas também contam como escuro: se logo abaixo houver outra linha quase tão forte, são os olhos
  {const de=onde+Math.round(w*.07);let m=0,o=0;for(let q=de;q<=onde+w*.17;q++){const v=soma(q);if(v>m&&v>=soma(q-1)&&v>=soma(q+1)){m=v;o=q}}if(m>melhor*.75)onde=o}
  // o que há no fundo do recorte (pele ou barba) e a largura que lá tem, para o que faltar por baixo
  const fim=[[],[],[]],flancos=[[],[],[]],abas=[];for(let y=y1-Math.max(5,Math.round(h*.05));y<y1;y++){let a=-1,b=-1;for(let x=x0;x<=x1;x++){const p=(y*L+x)*4;if(d[p+3]<=128)continue;if(a<0)a=x;b=x;
    if(Math.abs(x-eixo)<w*.3&&cor(p)[0]>Y*.35)[0,1,2].forEach(n=>fim[n].push(d[p+n]));if(Math.abs(x-eixo)<w*.33&&Math.abs(x-eixo)>w*.17&&cor(p)[0]>Y*.45)[0,1,2].forEach(n=>flancos[n].push(d[p+n]))}if(a>=0)abas.push(b-a+1)}
  const face=[[],[],[]];for(let q=Math.round(h*.5);q<h*.72;q++)for(let x=Math.round(eixo-w*.3);x<eixo+w*.3;x++){const p=((y0+q)*L+x)*4;if(x>=0&&x<L&&pele(p))[0,1,2].forEach(n=>face[n].push(d[p+n]))}
  return{w,y1,eixo,olhos:y0+onde,cara:face[0].length?face.map(mediana):null,base:flancos[0].length?flancos.map(mediana):null,pele:fim[0].length&&face[0].length?fim.map((v,n)=>Math.round((mediana(v)+mediana(face[n]))/2)):null,fundo:abas.length?mediana(abas):0};
}
/* Afina a medida pela própria cara: o sítio de cada olho e da boca. A distância entre os olhos e a dos olhos à boca
   não dependem do cabelo, das orelhas nem do corte do print; delas saem o tamanho, o queixo e a inclinação da cabeça */
function pontosDaCara(d,L,A,r){
  const w=r.w,lum=new Float64Array((L+1)*(A+1)),ver=new Float64Array((L+1)*(A+1)),area=new Float64Array((L+1)*(A+1)),J=L+1;
  for(let y=0;y<A;y++){let a=0,b=0,n=0;for(let x=0;x<L;x++){const p=(y*L+x)*4,ha=d[p+3]>128,R=d[p],G=d[p+1],B=d[p+2];
    a+=ha?.299*R+.587*G+.114*B:0;b+=ha?.5*R-.419*G-.081*B:0;n+=ha;const q=(y+1)*J+x+1;area[q]=area[q-J]+n;lum[q]=lum[q-J]+a;ver[q]=ver[q-J]+b}}
  const media=(t,x,y,mx,my)=>{const a=Math.max(0,Math.round(x-mx)),b=Math.min(L,Math.round(x+mx)+1),c=Math.max(0,Math.round(y-my)),e=Math.min(A,Math.round(y+my)+1);
    return b<=a||e<=c?0:(t[e*J+b]-t[c*J+b]-t[e*J+a]+t[c*J+a])/((b-a)*(e-c))};
  const tomV=r.cara?.5*r.cara[0]-.419*r.cara[1]-.081*r.cara[2]:14,Yp=r.cara?.299*r.cara[0]+.587*r.cara[1]+.114*r.cara[2]:120,R=Math.max(1,w*.026),passo=Math.max(1,w/110);
  // um olho é uma mancha escura com claro (e menos vermelho) dos dois lados e pele por baixo; numa sobrancelha os lados são escuros
  const olho=lado=>{const l=[];for(let y=r.olhos-w*.17;y<=r.olhos+w*.36;y+=passo)for(let q=w*.1;q<=w*.32;q+=passo){const x=r.eixo+lado*q;if(media(area,x,y,w*.08,w*.04)<.98)continue;const
      c=media(lum,x,y,R,R),a=media(lum,x-w*.062,y,R*.7,R*.7),b=media(lum,x+w*.062,y,R*.7,R*.7),baixo=media(lum,x,y+w*.1,R,R),
      vm=media(ver,x,y+w*.12,R*2,R),rosto=media(ver,x,y+w*.17,R*2,R*2),va=media(ver,x-w*.05,y,R,R),vb=media(ver,x+w*.05,y,R,R);
      l.push([(Math.min(a,b)-c+.35*Math.min(baixo-c,Yp*.6)+1.2*Math.max(-6,Math.min(20,vm-(va+vb)/2)))/Yp-(rosto<tomV*.45?1:0),x,y])}
    return l.sort((a,b)=>b[0]-a[0]).slice(0,140)};
  const es=olho(-1),di=olho(1);let par=null,m=-9;
  for(const a of es)for(const b of di){const dx=b[1]-a[1],dy=Math.abs(b[2]-a[2]);if(dx<w*.31||dx>w*.5||dy>dx*.22)continue;
    const v=a[0]+b[0]-Math.abs((a[1]+b[1])/2-r.eixo)/w*1.2-dy/w*2.5-(media(lum,(a[1]+b[1])/2,(a[2]+b[2])/2,w*.04,w*.03)<Yp*.55?.5:0)-Math.abs(dx/w-.38)*2.2-Math.abs((a[2]+b[2])/2-r.olhos)/w*.25;if(v>m){m=v;par=[a,b]}}
  if(!par||m<.25)return null;
  const[a,b]=par,D=Math.hypot(b[1]-a[1],b[2]-a[2]),ang=Math.atan2(b[2]-a[2],b[1]-a[1]),ex=(a[1]+b[1])/2,ey=(a[2]+b[2])/2;
  // a boca: uma linha mais escura do que o que tem por cima e por baixo, com lábios mais vermelhos
  let boca=0,mb=-9;const linha=(t,q,my)=>media(t,ex-Math.sin(ang)*q,ey+Math.cos(ang)*q,D*.3,my);
  for(let q=D*.85;q<=D*1.42;q+=.5){if(ey+q+D*.05>r.y1)break;const v=((linha(lum,q-D*.13,D*.03)+linha(lum,q+D*.13,D*.03))/2-linha(lum,q,D*.025))/Yp+.04*(linha(ver,q,D*.08)-linha(ver,q-D*.3,D*.05))-Math.pow((q/D-1.13)/.3,2)*.12;if(v>mb){mb=v;boca=q}}
  return{D,ang,ex,ey,boca,certeza:m};
}
// Retrato grande dos cartões e dos destaques; sem foto, as iniciais
function figuraDe(j,cor){
  const foto=fotos.get(j.id);
  const figura=el('span',{className:'figura'},foto?el('img',{alt:''}):el('span',{className:'iniciais',textContent:retrato(j).textContent,ariaHidden:'true'}));
  if(foto){
    const por=l=>{figura.classList.toggle('solta',l!==foto.dados);figura.firstChild.src=l};
    // o que já está feito vai logo, sem piscar
    const feito=[vestidas.get(chaveVestida(foto.dados,cor)),recortes.get(foto.dados)].find(x=>typeof x==='string');
    por(feito||foto.dados);vestir(foto.dados,cor).then(l=>l!==foto.dados&&por(l));
  }
  return figura;
}
// A moldura escolhida só vale enquanto for uma das já ganhas; sem escolha, manda o número de jogos
function molduraDaCarta(j,q){const k=notas.get(j.id)?.moldura;return molduras.slice(molduras.indexOf(q.nivel)).some(m=>m[0]===k)?k:''}
// O sazonal só existe na sua época: '' segue o interruptor do menu, escolhido aparece mesmo com ele desligado
function temaDaCarta(j){const k=notas.get(j.id)?.tema,hoje=temaDeAgora();return k==='nenhum'?'':k===hoje||!escondidos.has('temas')?hoje:''}
// A frente mostra sempre o mesmo: golos (ao guarda-redes, jogos sem sofrer), assistências e classificação
function statsFrente(x,gr,mais='',rotulo='Class. Ger.'){
  const num=v=>v==null?'—':milhar(v)+mais;
  return[[num(gr?x.semSofrer:x.golos),gr?'Sem sofrer':'Golos'],[num(x.assist),'Ast'],[x.nota?dec(x.nota):'—',rotulo]]
    .map(([v,r],i)=>el('span',i?{}:{className:'anos-c'},el('b',{textContent:v}),el('small',{textContent:r})));
}
// Quem já saiu: está nos registos de saída e não veio na última importação
const jaSaiu=j=>sairam.has(j.id)&&(!!j.antigo||j.ultima!==ultimaData);
// Os anos no clube, no lugar do nome da moldura
const anosDeCromo=q=>q.anos.length?`${q.anos[0]} – ${q.anos.at(-1)+1}`:'Antigo';
// A melhor média de uma época pelo clube; com poucos jogos não conta, para um jogo bom não a inflar
const melhorEpoca=(q,epoca)=>q.casa.filter(y=>y.nota>0&&y.jogos>=minimoNota&&(!epoca||anoDe(y.ano)===epoca)).sort((a,b)=>b.nota-a.nota)[0];
// forcar: nos livros da Coleção; '' é só a moldura, sem edição nem sazonal, ou o nome da edição a mostrar
function cartaoColecao(j,q=conquistas(j),forcar){
  const gr=areaDe(j)==='GR',escolhida=forcar==null&&molduraDaCarta(j,q),classe=escolhida||q.nivel[0],num=v=>v==null?'—':milhar(v)+(q.falta?'+':'');
  const dado=(v,rot)=>el('span',{},el('b',{textContent:v}),el('small',{textContent:rot}));
  // quanto falta para a moldura seguinte, desde zero
  const meta=q.jogos!=null&&el('span',{className:'meta-c'},el('i',{},el('i',{style:`width:${q.seguinte?Math.floor(q.jogos/q.seguinte[2]*100):100}%`})),q.seguinte?String(q.seguinte[2]):'');
  const especial=forcar==null?especialDaCarta(j):forcar==='bola'?'':forcar,bola=forcar==null?q.bolas.length>0&&!especial&&notas.get(j.id)?.carta!=='nenhuma':forcar==='bola',tema=bola||especial||forcar!=null||jaSaiu(j)?'':temaDaCarta(j),meu=notas.get(j.id)?.tema===tema,pos=melhorPos(j)||[...posicoesDe(j.campos['Posição'])][0],numero=printDe(j)?.camisola;
  const figura=figuraDe(j,especial==='internacional'?camisolasPais[codigoPais(j)]:undefined);
  const posNumero=[pos&&(pos==='GR-C'?'GR':pos==='PL-C'?'PL':pos.replace('-','')),numero&&'#'+numero].filter(Boolean).join(' ');
  // o cromo de caderneta é a carta de quem saiu; edições e Bola de Ouro mantêm o seu desenho
  const cromo=forcar==null&&!especial&&!bola&&jaSaiu(j);
  const melhor=cromo&&melhorEpoca(q);
  const carta=el('span',{className:cromo?'colecao antiga':'colecao '+classe+(bola?' bola':'')+(tema?' tema tema-'+tema+(meu?'':' auto'):'')},el('span',{className:'dentro'},
    tema&&imagemTema(tema,0),figura,el('i',{className:'veu'}),tema&&desenhosTema[tema][1]&&imagemTema(tema,1),
    el('span',{className:'topo-c'},fotos.has(idEmblema)?emblema():el('i'),el('span',{className:'nivel',textContent:cromo?anosDeCromo(q):nomeNivel(q)||clubeBase||'Plantel'}),el('i',{className:'losangos',textContent:cromo?'':q.nivel[0]==='lenda'?'★':'◆'.repeat(4-molduras.indexOf(q.nivel)),ariaHidden:'true'})),
    el('span',{className:'quem-c'},el('strong',{textContent:curtoNome(j)}),bandeira(codigoPais(j))||'',el('small',{textContent:posNumero})),
    el('span',{className:'fila-c'},stampsDaCarta(j.id),(q.golos.length>0||q.bolas.length>0)&&el('span',{className:'selos-c'},q.bolas.length>0&&el('span',{className:'de-bola'},'Bola',el('i',{textContent:' de Ouro'}),q.bolas.length>1?' ×'+q.bolas.length:' '+q.bolas[0]),q.golos.length>0&&el('span',{textContent:q.golos.at(-1).n+' golos'}))),
    el('span',{className:'dados-c'},...statsFrente({golos:q.golosClube,assist:q.assistClube,semSofrer:q.semSofrer,nota:melhor?melhor.nota:q.nota},gr,q.falta?'+':'',melhor?'Melhor época':'Class. Ger.')),!cromo&&meta||''));
  return darForma(especial?vestirEspecial(carta,j,q,especial):carta,especial);
}
// Faltam linhas nos prints e não há datas: pode ter mais épocas do que as contadas
const minimo=q=>q.falta&&!q.estadias.length;
const tempoCartao=q=>q.epocas==null?'Sem historial de carreira nem data de entrada':(minimo(q)?'Pelo menos ':'')+(q.epocas===1?'1 época':q.epocas+' épocas')+' no clube';
const jogosCartao=q=>q.jogos==null?'Jogos no clube por saber':(q.falta?'Pelo menos ':'')+(q.jogos===1?'1 jogo':milhar(q.jogos)+' jogos')+' no clube';
const resumoCartao=q=>[jogosCartao(q),q.golos.length&&q.golos.at(-1).n+' golos',q.bolas.length&&'Bola de Ouro'].filter(Boolean).join(' · ');
/* Cartão em imagem (1080×1350), feito no aparelho: o cartão é montado fora do ecrã e copiado para um canvas
   a partir dos estilos calculados. Assim a imagem segue o CSS e não precisa de rede nem de bibliotecas.
   Só cobre o que os cartões usam: cores, gradientes, imagens, limites, sombras e texto centrado */
const partes=t=>t.split(/,\s*(?![^()]*(?:\([^()]*\)[^()]*)*\))/); // vírgulas fora de parênteses
const px=v=>parseFloat(v)||0;
const carregar=src=>new Promise((ok,mau)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>mau(Error('imagem'));i.src=src});
function gradiente(c,texto,x,y,w,h){
  const[,tipo,dentro]=/^([a-z-]+)\((.*)\)$/s.exec(texto),p=partes(dentro),circular=tipo.includes('radial');
  let tam,g,m=null;
  if(circular){
    const at=/at ([\d.]+)% ([\d.]+)%/.exec(p[0]),cx=w*(at?at[1]:50)/100,cy=h*(at?at[2]:50)/100,dx=Math.max(cx,w-cx),dy=Math.max(cy,h-cy);
    const circulo=p[0].includes('circle');if(at||circulo)p.shift();
    tam=circulo?Math.hypot(dx,dy):dx*Math.SQRT2;m=[x+cx,y+cy,circulo?1:dy/dx];g=c.createRadialGradient(0,0,0,0,0,tam);
  }else{
    const a=/^[\d.]+deg$/.test(p[0])?px(p.shift())*Math.PI/180:Math.PI,s=Math.sin(a),k=-Math.cos(a);
    tam=Math.abs(w*s)+Math.abs(h*k);const X=x+w/2,Y=y+h/2;g=c.createLinearGradient(X-s*tam/2,Y-k*tam/2,X+s*tam/2,Y+k*tam/2);
  }
  // o navegador devolve algumas paragens como "calc(100% - 0.5px)": passam a píxeis
  const l=p.map(q=>q.replace(/calc\((-?[\d.]+)% ([+-]) ([\d.]+)px\)/g,(_,a,s,b)=>a*tam/100+(s==='-'?-b:+b)+'px')).flatMap(q=>{const[,cor,pos]=/^(.*?)((?:\s-?[\d.]+(?:px|%))*)$/s.exec(q);
    return pos?pos.trim().split(/\s+/).map(v=>[cor,v.endsWith('%')?px(v)/100:px(v)/tam]):[[cor,null]]});
  l[0][1]??=0;l.at(-1)[1]??=1;
  l.forEach((q,i)=>{if(q[1]===null){const f=l.findIndex((z,n)=>n>i&&z[1]!==null);q[1]=l[i-1][1]+(l[f][1]-l[i-1][1])/(f-i+1)}});
  const passo=tipo.startsWith('repeating')?l.at(-1)[1]:0;
  for(let d=0;d<=1;d+=passo||2)for(const[cor,v]of l)if(d+v<=1&&d+v>=0)g.addColorStop(d+v,cor);
  c.save();if(m){c.translate(m[0],m[1]);c.scale(1,m[2]);x-=m[0];y=(y-m[1])/m[2];h/=m[2]}
  c.fillStyle=g;c.fillRect(x,y,w,h);c.restore();
}
// Imagem ajustada à caixa, como object-fit
function encaixar(c,i,x,y,w,h,modo,pos='50% 50%'){
  const e=Math[modo==='contain'?'min':'max'](w/i.naturalWidth,h/i.naturalHeight),W=i.naturalWidth*e,H=i.naturalHeight*e,[a,b]=pos.split(' ').map(px);
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.drawImage(i,x+(w-W)*a/100,y+(h-H)*b/100,W,H);c.restore();
}
async function pintarCaixa(c,s,x,y,w,h,e){
  const b=px(s.borderTopWidth),igual=px(s.borderLeftWidth)>0,raio=/%/.test(s.borderTopLeftRadius)?w*px(s.borderTopLeftRadius)/100:px(s.borderTopLeftRadius);
  const forma=d=>{c.beginPath();c.roundRect(x+d,y+d,w-2*d,h-2*d,Math.max(0,Math.min(raio,w/2,h/2)-d))};
  const sombras=s.boxShadow==='none'?[]:partes(s.boxShadow).map(q=>{const[,cor,m]=/^(.*?)((?:\s-?[\d.]+px){4})/s.exec(q);return{cor,m:m.trim().split(' ').map(px),dentro:q.endsWith('inset')}});
  for(const q of sombras.filter(q=>!q.dentro)){c.save();c.shadowColor=q.cor;c.shadowOffsetX=q.m[0]*e;c.shadowOffsetY=q.m[1]*e;c.shadowBlur=q.m[2]*e;c.fillStyle='#1e293a';forma(.5);c.fill();c.restore()}
  c.save();forma(0);c.clip();c.fillStyle=s.backgroundColor;c.fillRect(x,y,w,h);c.restore();
  const zonas=s.backgroundClip.split(', ');
  for(const[n,f]of[...partes(s.backgroundImage).entries()].reverse()){
    if(f==='none')continue;
    const d=zonas[n%zonas.length]==='padding-box'?b:0;c.save();forma(d);c.clip();
    if(f.startsWith('url('))encaixar(c,await carregar(f.slice(5,-2).replace(/\\(["'()])/g,'$1').replace(' viewBox'," width='1000' height='1400' viewBox")),x,y,w,h,'cover');
    else gradiente(c,f,x+d,y+d,w-2*d,h-2*d);
    c.restore();
  }
  for(const q of sombras.filter(q=>q.dentro)){c.strokeStyle=q.cor;c.lineWidth=q.m[3];forma(b+q.m[3]/2);c.stroke()}
  if(b&&s.borderTopStyle!=='none'){c.strokeStyle=s.borderTopColor;c.lineWidth=b;if(igual)forma(b/2);else{c.beginPath();c.moveTo(x,y+b/2);c.lineTo(x+w,y+b/2)}c.stroke()}
  return forma;
}
function pintarTexto(c,no,s,e,limite){
  const r=document.createRange(),linhas=[];let i=0;
  for(const l of no.data){
    r.setStart(no,i);r.setEnd(no,i+=l.length);const q=r.getClientRects()[0];if(!q?.width)continue;
    const u=linhas.at(-1);if(u&&Math.abs(u.y-q.top)<q.height/2){u.t+=l;u.f=q.right}else linhas.push({t:l,x:q.left,f:q.right,y:q.top});
  }
  c.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;c.letterSpacing=s.letterSpacing==='normal'?'0px':s.letterSpacing;
  const centro=s.textAlign==='center',direita=s.textAlign==='right';c.textAlign=centro?'center':direita?'right':'left';c.textBaseline='alphabetic';c.fillStyle=s.color;
  const sombra=/^(.*?) 0px 0px ([\d.]+)px$/.exec(s.textShadow);if(sombra){c.shadowColor=sombra[1];c.shadowBlur=sombra[2]*e}
  const cabem=linhas.filter(l=>l.y<limite-4);if(cabem.length<linhas.length)cabem.at(-1).t=cabem.at(-1).t.trimEnd()+'…';
  for(const l of cabem)c.fillText(l.t,centro?(l.x+l.f)/2:direita?l.f:l.x,l.y+c.measureText(l.t).fontBoundingBoxAscent);
  c.shadowColor='transparent';c.shadowBlur=0;
}
async function pintarElemento(c,o,e,limite=1e6){
  const s=getComputedStyle(o),q=o.getBoundingClientRect();if(s.display==='none'||!q.width)return;
  const recorte=/^polygon\((?:evenodd,\s*)?(.*)\)$/.exec(s.clipPath);
  if(recorte){c.save();c.beginPath();for(const p of recorte[1].split(',')){const[x,y]=p.trim().split(' ').map(px);c.lineTo(q.left+q.width*x/100,q.top+q.height*y/100)}c.clip(s.clipPath.includes('evenodd')?'evenodd':'nonzero')}
  const forma=await pintarCaixa(c,s,q.left,q.top,q.width,q.height,e),b=px(s.borderTopWidth);
  c.save();if(s.overflow==='hidden'){if(px(s.borderTopLeftRadius)){forma(b);c.clip()}limite=Math.min(limite,q.bottom)}
  for(const n of['::before','::after']){const z=getComputedStyle(o,n);if(z.content==='none'||z.position!=='absolute')continue;
    const x=q.left+b+px(z.left),y=q.top+b+px(z.top),w=o.clientWidth-px(z.left)-px(z.right),h=o.clientHeight-px(z.top)-px(z.bottom);
    // a camisola de quem não tem fotografia é uma máscara: recorta-se pelo mesmo traço, centrado como na app
    const traco=/ d='([^']+)'/.exec(z.maskImage)?.[1];c.save();
    if(traco){const t=Math.min(w,h)/100,p=new Path2D();p.addPath(new Path2D(traco),new DOMMatrix([t,0,0,t,x+(w-100*t)/2,y+(h-100*t)/2]));c.clip(p)}
    await pintarCaixa(c,z,x,y,w,h,e);c.restore()}
  if(o.tagName==='IMG'){if(o.naturalWidth){if(px(s.borderTopLeftRadius)){forma(0);c.clip()}c.filter=s.filter;encaixar(c,o,q.left,q.top,q.width,q.height,s.objectFit,s.objectPosition);c.filter='none'}}
  else for(const f of o.childNodes)if(f.nodeType===3)pintarTexto(c,f,s,e,limite);else await pintarElemento(c,f,e,limite);
  c.restore();
  if(recorte)c.restore();
}
// Só a carta, como para imprimir: cortada pela moldura, que enche também os cantos, e sem nada à volta
async function imagemCartao(j){
  if(fotos.has(j.id))await vestir(fotos.get(j.id).dados,especialDaCarta(j)==='internacional'?camisolasPais[codigoPais(j)]:undefined,true);
  const L=1500,cartao=cartaoColecao(j),fora=el('div',{className:'fora-ecra',ariaHidden:'true'},cartao);
  document.body.append(fora);
  try{
    await Promise.all([...fora.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));
    const q=cartao.getBoundingClientRect(),e=L/q.width,A=Math.round(q.height*e),tela=Object.assign(document.createElement('canvas'),{width:L,height:A}),c=tela.getContext('2d');
    c.setTransform(e,0,0,e,-q.left*e,-q.top*e);
    // a moldura está no interior da carta: por baixo pinta-se só ela, em esquadria, para os cantos não ficarem vazios,
    // e tira-se o brilho de fora, que os escureceria
    const moldura=cartao.querySelector('.dentro')??cartao,m=getComputedStyle(moldura),zonas=m.backgroundClip.split(', ');
    const camadas=partes(m.backgroundImage).filter((f,n)=>f!=='none'&&zonas[n%zonas.length]!=='padding-box');
    await pintarCaixa(c,{borderTopWidth:'0px',borderLeftWidth:'0px',borderTopLeftRadius:'0px',boxShadow:'none',backgroundClip:'border-box',
      backgroundColor:camadas.length?m.backgroundColor:m.borderTopColor,backgroundImage:camadas.join(', ')||'none'},q.left,q.top,q.width,q.height,e);
    moldura.style.boxShadow=partes(m.boxShadow).filter(s=>s.endsWith('inset')).join(',')||'none';
    await pintarElemento(c,cartao,e);
    return await new Promise((ok,mau)=>tela.toBlob(b=>b?ok(b):mau(Error('imagem')),'image/png'));
  }finally{fora.remove()}
}
// PDF de uma página com a imagem, sem bibliotecas. A página mede 63,5 mm de largura, a de um cromo:
// impressa a 100% sai nesse tamanho; "ajustar à página" enche a folha, e os 1500 píxeis aguentam
async function pdfDaImagem(png){
  const i=await createImageBitmap(png),L=i.width,A=i.height,tela=el('canvas',{width:L,height:A});tela.getContext('2d').drawImage(i,0,0);i.close();
  const jpg=new Uint8Array(await(await new Promise((ok,mau)=>tela.toBlob(b=>b?ok(b):mau(Error('imagem')),'image/jpeg',.95))).arrayBuffer());
  const w=180,h=+(w*A/L).toFixed(2),t=new TextEncoder(),desenho=`q ${w} 0 0 ${h} 0 0 cm /I Do Q`,partes=[],sitios=[];let tamanho=0;
  const juntar=x=>{const b=typeof x==='string'?t.encode(x):x;partes.push(b);tamanho+=b.length};
  const objecto=(...x)=>{sitios.push(tamanho);juntar(sitios.length+' 0 obj\n');x.forEach(juntar);juntar('\nendobj\n')};
  juntar('%PDF-1.4\n');
  objecto('<</Type/Catalog/Pages 2 0 R>>');
  objecto('<</Type/Pages/Kids[3 0 R]/Count 1>>');
  objecto(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>`);
  objecto(`<</Type/XObject/Subtype/Image/Width ${L}/Height ${A}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`,jpg,'\nendstream');
  objecto(`<</Length ${desenho.length}>>\nstream\n${desenho}\nendstream`);
  const indice=tamanho;
  juntar(`xref\n0 ${sitios.length+1}\n0000000000 65535 f \n${sitios.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${sitios.length+1}/Root 1 0 R>>\nstartxref\n${indice}\n%%EOF\n`);
  return new Blob(partes,{type:'application/pdf'});
}
// Folha de partilha do aparelho; onde não existir, o ficheiro vai para as transferências
async function entregarImagem(blob,nome){
  const f=new File([blob],nome,{type:blob.type});
  if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return''}catch(e){if(e.name==='AbortError')return''}
  return descarregar(f);
}
function descarregar(f){
  const a=el('a',{href:URL.createObjectURL(f),download:f.name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  return(f.type.startsWith('image/')?'Imagem criada: ':'Ficheiro criado: ')+f.name+'.';
}
/* ---------- Ficha do jogador em imagem ---------- */
// Cada campo só aparece se houver dados. Salário e nota pessoal começam desligados; a nota nunca fica lembrada.
function camposFicha(j){
  const c=j.campos,pr=prints.get(j.id),d=pr?.dados||{},eq=equipaDe(j),ep=epocasComDados()[0],eu=ep&&linhasEpoca(ep).find(x=>x.id===j.id);
  const caixa=(t,v)=>v&&v!=='-'&&el('div',{},el('small',{textContent:t}),el('b',{textContent:v})),caixas=l=>(l=l.filter(Boolean)).length&&el('div',{className:'dados-f'},...l);
  const pos=[melhorPos(j),...posicoesDe(c['Posição'])].find(k=>chaves[k]),[nomePos,chave,desejavel]=chaves[pos]||[],atr=pos?[...new Set([...lista(chave),...lista(desejavel||'')])].filter(k=>Number(c[k])).slice(0,10):[];
  const jogou=eu&&jogosDe(eu.campos)!==null,ms=areaDe(j)==='GR'?['jogos','min','nota']:['jogos','golos','assist','nota'],nomesM={jogos:'Jogos',min:'Minutos',golos:'Golos',assist:'Assist.',nota:'Nota'};
  const texto=notas.get(j.id)?.texto?.trim(),salario=c['Salário']||d['Salário']||'',contrato=dataCurta(expiraDe(j)),sel=selecao(c['Internacionalizações'],c.Golos)||d['Selecção'];
  return[
    ['foto','Fotografia',fotos.has(j.id),true],
    ['clube','Clube',eq.g==='Loans'?c.Clube&&`Emprestado · ${c.Clube}`:[clubeBase,eq.g].filter(Boolean).join(' · '),true],
    ['estrelas','Estrelas',[caixa('Capacidade',pr?.capAtual!=null&&textoEstrelas(pr,'capAtual')),caixa('Potencial',pr?.capPotencial!=null&&textoEstrelas(pr,'capPotencial'))].filter(Boolean),true],
    ['valor','Valor',[caixa('Valor estimado',valorCurto(c['Valor Estimado']))].filter(Boolean),true],
    ['contrato','Contrato',[caixa('Contrato até',contrato)].filter(Boolean),true],
    ['selecao','Seleção',[caixa('Seleção A',sel)].filter(Boolean),true],
    ['salario','Salário',[caixa(/p\/?s|seman/i.test(salario)?'Salário semanal':'Salário',valorCurto(salario)?.replace(/ ?p\/?s$/i,''))].filter(Boolean),false],
    ['epoca','Época',jogou&&el('div',{},el('h3',{textContent:'Época '+ep}),caixas(ms.map(k=>caixa(nomesM[k],mostrarMetrica(metrica[k],eu.campos))))),true],
    ['atributos','Atributos',atr.length>0&&el('div',{},el('h3',{textContent:'Atributos para '+nomePos}),el('div',{className:'atr-f'},...atr.map(k=>el('div',{},el('span',{textContent:nomes[k]}),el('b',{className:cor(Number(c[k])),textContent:c[k]}))))),true],
    ['nota','Nota pessoal',texto&&el('div',{className:'nota-f',textContent:texto}),false]
  ].filter(x=>Array.isArray(x[2])?x[2].length:x[2]).map(([k,nome,v,ligado])=>({k,nome,v,ligado}));
}
function desenharFicha(j,campos,ligados){
  const c=j.campos,v=k=>ligados.has(k)&&campos.find(x=>x.k===k)?.v,cod=codigoPais(j),caixas=['estrelas','valor','contrato','selecao','salario'].flatMap(k=>v(k)||[]);
  const datas=textoPt(linhaDatas(j)).split(' · ').filter(t=>t.startsWith('Dados')||t.startsWith('atributos')&&v('atributos')||t.startsWith('estrelas')&&v('estrelas')).join(' · ');
  return el('div',{className:'ficha-img'},
    el('div',{className:'quem-f'},retrato(j,v('foto')?fotos.get(j.id):null),el('div',{},
      el('small',{},bandeira(cod)||'',[c['Posição'],c.Idade&&c.Idade+' anos'].filter(Boolean).join(' · ')),el('strong',{textContent:curtoNome(j)}),
      c['Descrição da Imprensa']&&el('small',{className:'desc',textContent:c['Descrição da Imprensa']}),v('clube')&&el('small',{textContent:v('clube')}))),
    caixas.length>0&&el('div',{className:'dados-f'},...caixas),v('epoca'),v('atributos'),v('nota'),
    el('div',{className:'pe-f'},el('span',{textContent:datas}),el('b',{textContent:'FM HUB'})));
}
const imagemFicha=(j,campos,ligados)=>imagemDe(desenharFicha(j,campos,ligados));
// Um elemento com 360 px de largura, pintado a 1080
async function imagemDe(ficha){
  const fora=el('div',{className:'fora-ecra',ariaHidden:'true'},ficha);document.body.append(fora);
  try{
    await Promise.all([...fora.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));
    const q=ficha.getBoundingClientRect(),tela=el('canvas',{width:1080,height:Math.round(q.height*3)}),c=tela.getContext('2d');
    c.setTransform(3,0,0,3,-q.left*3,-q.top*3);await pintarElemento(c,ficha,3);
    return await new Promise((ok,mau)=>tela.toBlob(b=>b?ok(b):mau(Error('imagem')),'image/png'));
  }finally{fora.remove()}
}
// O que se vê é a própria imagem que vai ser partilhada
function abrirFicha(id){
  const j=jogadores.get(id),campos=camposFicha(j);let mudados={},vez=0,ficheiro=null,endereco='';
  try{mudados=JSON.parse(localStorage.getItem('fmhub.ficha'))||{}}catch{}
  const ligados=new Set(campos.filter(x=>x.k==='nota'?false:mudados[x.k]??x.ligado).map(x=>x.k));
  const d=el('dialog',{className:'pergunta mostra',ariaLabel:'Partilhar a ficha de '+nomeDe(j)}),ver=el('img',{className:'ver-ficha',alt:'Ficha de '+nomeDe(j)}),msg=el('small',{role:'status'});
  const botao=(t,classe,f)=>el('button',{type:'button',className:classe,textContent:t,onclick:f}),partilhavel=()=>ficheiro&&navigator.canShare?.({files:[ficheiro]});
  const partilhar=botao('Partilhar','',async()=>{msg.textContent=await entregarImagem(ficheiro,ficheiro.name)}),guardar=botao('Guardar','sec',()=>{msg.textContent=descarregar(ficheiro)});
  const pintar=async()=>{
    const eu=++vez;partilhar.disabled=guardar.disabled=true;msg.className=msg.textContent='';
    try{
      const b=await imagemFicha(j,campos,ligados);if(eu!==vez||!d.isConnected)return;
      ficheiro=new File([b],`fmhub-ficha-${simples(curtoNome(j)).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'jogador'}.png`,{type:'image/png'});
      URL.revokeObjectURL(endereco);ver.src=endereco=URL.createObjectURL(ficheiro);
      partilhar.hidden=!partilhavel();guardar.className=partilhar.hidden?'':'sec';partilhar.disabled=guardar.disabled=false;
    }catch{if(eu===vez){msg.className='mau';msg.textContent='Não consegui criar a imagem.'}}
  };
  const filtros=el('div',{className:'filtros campos-ficha',role:'group',ariaLabel:'O que mostrar na ficha'},...campos.map(x=>{
    const b=botao(x.nome,'',()=>{
      const sim=!ligados.has(x.k);ligados[sim?'add':'delete'](x.k);b.setAttribute('aria-pressed',sim);
      if(x.k!=='nota'){mudados[x.k]=sim;try{localStorage.setItem('fmhub.ficha',JSON.stringify(mudados))}catch{}}
      pintar();
    });
    b.setAttribute('aria-pressed',ligados.has(x.k));return b;
  }));
  d.append(ver,filtros,msg,el('div',{className:'accoes'},botao('Fechar','sec',()=>d.close()),guardar,partilhar));
  d.onclose=()=>{vez++;URL.revokeObjectURL(endereco);d.remove()};
  document.body.append(d);d.showModal();return pintar();
}
function botaoPartilhar(id){
  const b=el('button',{type:'button',className:'sec partilhar',title:'Partilhar imagem',ariaLabel:'Partilhar imagem'},icone('partilhar')),pdf=el('button',{type:'button',className:'sec carta-pdf',textContent:'PDF',title:'Exportar em PDF',ariaLabel:'Exportar em PDF'}),msg=el('small',{role:'status'});
  const exportar=(tipo,criar,aviso)=>async()=>{
    const j=jogadores.get(id);b.disabled=pdf.disabled=true;msg.className='';msg.textContent=aviso;
    try{msg.textContent=await entregarImagem(await criar(j),`fmhub-cartao-${simples(curtoNome(j)).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'jogador'}.${tipo}`)}
    catch{msg.className='mau';msg.textContent='Não consegui criar o ficheiro.'}
    b.disabled=pdf.disabled=false;
  };
  b.onclick=exportar('png',imagemCartao,'A criar a imagem…');pdf.onclick=exportar('pdf',async j=>pdfDaImagem(await imagemCartao(j)),'A criar o PDF…');
  return el('div',{className:'partilha'},b,pdf,msg);
}
// Cartão grande: partilhar, selos, moldura e tema
function abrirCartao(id,comPerfil){
  const d=el('dialog',{className:'pergunta mostra carta-grande',ariaLabel:'Carta de '+nomeDe(pessoa(id))}),saiu=!!pessoa(id).antigo;
  const pintar=()=>{
    const partilha=botaoPartilhar(id),[b,pdf,msg]=partilha.children,y=d.scrollTop;
    const{caixa,virar}=virarCarta(selosTocaveis(cartaoColecao(pessoa(id)),pessoa(id),d),pessoa(id),d);
    const bv=el('button',{type:'button',className:'sec virar-carta',title:'Virar a carta',ariaLabel:'Virar a carta',onclick:virar});
    bv.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14-5L3 9M3 4v5h5M4 13a8 8 0 0 0 14 5l3-3m0 5v-5h-5"/></svg>';
    d.replaceChildren(caixa,el('div',{className:'partilha'},el('div',{className:'accoes-carta'},bv,b,pdf,botaoSelos(id,pintar)),msg),...escolhasNoCartao(id,pintar),
      // quem saiu não tem perfil: os registos abrem-se daqui
      el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}),
        ...[saiu?el('button',{type:'button',className:'sec',textContent:'Registos',onclick:()=>abrirRegistos(id,pintar)}):comPerfil&&el('button',{type:'button',textContent:'Ver perfil',onclick:()=>{d.close();location.hash='#j/'+encodeURIComponent(id)}})].filter(Boolean)));
    d.scrollTop=y;
  };
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};
  d.tabIndex=-1;pintar();document.body.append(d);d.showModal();d.focus();d.scrollTop=0;
  verCarta(id);
}
// Registos do jogador: a origem de cada marco e o que se junta à mão
function abrirRegistos(id,depois){
  const d=el('dialog',{className:'pergunta mostra registos-j',ariaLabel:'Registos de '+nomeDe(pessoa(id))}),saiu=!!pessoa(id).antigo;
  const pintar=erro=>{
    const j=pessoa(id),q=conquistas(j),marco=(t,de,...x)=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:t}),el('small',{textContent:de})),...x);
    const guardarBolas=async l=>{try{await gravar([],[],[{...notas.get(id),id,texto:notas.get(id)?.texto||'',bolas:l,quando:Date.now()}]);await mostrar();depois?.();pintar()}catch{pintar('Não consegui guardar.')}};
    const ano=el('input',{type:'number',inputMode:'numeric',placeholder:ultimaData.slice(0,4),ariaLabel:'Ano da Bola de Ouro'});
    const juntar=el('form',{className:'nova-bola'},ano,el('button',{className:'sec',textContent:'Juntar'}));
    juntar.onsubmit=e=>{e.preventDefault();const a=ano.value.trim();
      if(!/^\d{4}$/.test(a)||a<'1950'||a>ultimaData.slice(0,4))return pintar(`Escreve um ano com quatro algarismos, até ${ultimaData.slice(0,4)}.`);
      if(q.bolas.includes(a))return pintar('Esse ano já está registado.');
      guardarBolas([...notas.get(id)?.bolas||[],a])};
    const tirar=a=>{const b=el('button',{type:'button',className:'icone',title:'Apagar',ariaLabel:'Apagar Bola de Ouro '+a},icone('lixo'));b.onclick=async()=>{if(await perguntar(`Apagar a Bola de Ouro de ${a}?`,'Apagar'))guardarBolas((notas.get(id)?.bolas||[]).filter(x=>x!==a))};return b};
    const abertos=[...d.querySelectorAll('details')].map(x=>x.open),falha=erro?.datas?{datas:erro.datas}:{bola:erro};
    // datas no clube
    const guardarEstadias=async l=>{try{await gravar([],[],[{...notas.get(id),id,texto:notas.get(id)?.texto||'',estadias:l,quando:Date.now()}]);await mostrar();depois?.();pintar()}catch{pintar({datas:'Não consegui guardar.'})}};
    const minhas=notas.get(id)?.estadias||[],de=el('input',{type:'date'}),ate=el('input',{type:'date'});
    const juntarDatas=el('form',{className:'novas-datas'},el('label',{},'Entrou',de),el('label',{},'Saiu (se saiu)',ate),el('button',{className:'sec',textContent:'Juntar'}));
    juntarDatas.onsubmit=e=>{e.preventDefault();const x={de:de.value,ate:ate.value},nasceu=(j.campos['Data Nasc.']||'').match(/\d{4}/)?.[0]||'1950';
      const mau=!x.de?'Escolhe a data em que entrou.':x.de>j.ultima||x.ate>j.ultima?`As datas vão até ${dataPt(j.ultima)}, a última exportação deste jogador.`:x.de.slice(0,4)<=nasceu?'A data de entrada é anterior ao nascimento.':x.ate&&x.ate<=x.de?'A saída tem de ser depois da entrada.'
        :minhas.some(y=>x.de<(y.ate||'9999')&&y.de<(x.ate||'9999'))?'Essas datas cruzam-se com outra estadia já registada.':'';
      if(mau){pintar({datas:mau});const i=d.querySelectorAll('.novas-datas input');i[0].value=x.de;i[1].value=x.ate;return}
      guardarEstadias([...minhas,x].sort((a,b)=>a.de.localeCompare(b.de)))};
    const tirarDatas=x=>{const b=el('button',{type:'button',className:'icone',title:'Apagar',ariaLabel:'Apagar a estadia desde '+diaCurto(x.de)},icone('lixo'));b.onclick=async()=>{if(await perguntar(`Apagar a estadia desde ${diaCurto(x.de)}?`,'Apagar'))guardarEstadias(minhas.filter(y=>y.de!==x.de))};return b};
    const quais=q.anos.length>0&&(q.anos.length>1?`De ${epocaDoAno(q.anos[0])} a ${epocaDoAno(q.anos.at(-1))}`:epocaDoAno(q.anos[0]));
    d.replaceChildren(...[el('h2',{textContent:'Registos de '+curtoNome(j)}),
      el('ul',{className:'mov marcos'},
        q.jogos!=null?marco(jogosCartao(q),[nomeNivel(q),q.soLiga?'Há épocas em que só contam os jogos de liga. O ficheiro do FM HUB Sync traz os outros':'Liga, taças e provas continentais',q.seguinte&&(q.seguinte[0]==='lenda'?'Lenda do Clube':'Próxima moldura')+` aos ${q.seguinte[2]} jogos`].filter(Boolean).join('. ')+'.')
          :marco('Jogos no clube por saber','Importa o ficheiro do FM HUB Sync.'),
        q.epocas!=null&&marco(tempoCartao(q),quais||'Sem ano nos dados'),
        ...q.estadias.map(x=>marco(x.ate?`No clube de ${diaCurto(x.de)} a ${diaCurto(x.ate)}`:`No clube desde ${diaCurto(x.de)}`,x.minha?'Registada por ti':'Das transferências',x.minha&&tirarDatas(x))),
        ...[...q.golos].reverse().map(g=>marco(g.n+' golos na carreira','No perfil de '+diaCurto(g.data))),
        ...[...q.bolas].reverse().map(a=>bolasDoSave(j).includes(a)?marco('Bola de Ouro '+a,'Lida do save'):marco('Bola de Ouro '+a,'Registada por ti',tirar(a))),
        ...juntarPremios(premiosDe(j).filter(x=>x[2]===1&&x[1]!=='Bola de Ouro')).map(([n,v])=>marco(n+(v.length>1?' ×'+v.length:''),v.map(quandoPremio).join(', ')))),
      !saiu&&el('details',{open:abertos[0]||!!falha.datas},el('summary',{textContent:'Registar datas no clube'}),vazio('Conta para as épocas no clube, não para a moldura. Um empréstimo não interrompe; uma venda sim. Se voltou, junta outra estadia.'+(q.estadias.some(x=>!x.minha)?' O que registares aqui substitui as datas das transferências.':'')),juntarDatas,falha.datas&&el('small',{className:'mau',role:'alert',textContent:falha.datas})),
      q.falta&&vazio('Faltam linhas da carreira no historial: os números da carta são mínimos.'),
      !saiu&&el('details',{open:abertos[1]||!!falha.bola},el('summary',{textContent:'Registar Bola de Ouro'}),vazio('A exportação do FM não a traz; o ficheiro do FM HUB Sync sim. Regista só prémios confirmados.'),juntar,falha.bola&&el('small',{className:'mau',role:'alert',textContent:falha.bola})),
      ...torneiosNoRegisto(id,()=>pintar()),...finaisNoRegisto(id,()=>pintar()),
      el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}))].filter(Boolean));
  };
  d.onclose=()=>{d.remove();depois?.()};d.onclick=e=>{if(e.target===d)d.close()};
  pintar();document.body.append(d);d.showModal();d.scrollTop=0;
}
function atalhoCartao(j){
  const q=conquistas(j),b=el('button',{type:'button',className:'resumo-indice atalho-cartao '+q.nivel[0]},el('span',{className:'icone-carta',ariaHidden:'true'},el('span',{className:'mini-moldura'}),cartaPorVer(j.id)?el('b',{className:'ponto-novo'}):''),
    el('span',{},el('strong',{textContent:'Carta'+(nomeNivel(q)&&' '+nomeNivel(q))}),el('small',{textContent:resumoCartao(q)})),el('i',{textContent:'›',ariaHidden:'true'}),cartaPorVer(j.id)?el('span',{className:'so-leitor',textContent:'Por ver'}):'');
  b.onclick=()=>abrirCartao(j.id);return b;
}
const divisaoActual=()=>{const m={};for(const j of plantelAtual())if(j.campos.Clube===clubeBase&&j.campos['Divisão'])m[j.campos['Divisão']]=(m[j.campos['Divisão']]||0)+1;return Object.entries(m).sort((p,q)=>q[1]-p[1])[0]?.[0]||''};
// Classificação: a da liga na época mais recente que tiver sido registada
// "Primeira Liga" não cabe bem nos destaques
const liga=n=>n.replace(/^Primeira\b/,'1.ª');
const ultimaClassificacao=d=>historia.filter(x=>x.tipo==='epoca'&&x.lugar).sort((x,y)=>y.epoca.localeCompare(x.epoca)||(simples(y.nome)===simples(d))-(simples(x.nome)===simples(d)))[0];

// Troféus a partir dos quais o cabeçalho do Clube muda de moldura: as mesmas cores dos cartões
const moldurasClube=[['lenda',100],['ouro',50],['prata',25],['bronze',10]];
// Onze com mais jogos pelo clube na táctica principal: cada um numa posição que sabe fazer bem, e o total de jogos o maior possível
const onzeBase=['GR-C','D-E','D-C','D-C','D-D','MD-C','MD-C','MO-E','MO-C','MO-D','PL-C'];
// Escolhe-se pela melhor média de uma época (com minimoNota jogos); quem não a tem só entra se faltar gente, pelos jogos
// Com uma época, conta só essa época
function onzeHistorico(epoca){
  const t=tacticas.find(x=>x.principal)||tacticas[0]||{nome:'4-2-3-1',onze:onzeBase.map(pos=>({pos}))},q=new Map(deSempre().map(j=>[j,conquistas(j)]).filter(([,q])=>q.jogos>0));
  if(epoca)for(const[j,x]of q){const n=x.casa.filter(y=>anoDe(y.ano)===epoca).reduce((a,y)=>a+(y.jogos||0),0);if(n)q.set(j,{...x,jogosAqui:n});else q.delete(j)}
  const jogos=x=>epoca?x.jogosAqui:x.jogos,melhor=x=>melhorEpoca(x,epoca),peso=x=>(melhor(x)?.nota||0)*1e5+jogos(x),l=distribuir(t.onze,[...q.keys()],false,(j,v)=>{const a=avaliar(j,{pos:v.pos});return a?.grau===2&&a},a=>peso(q.get(a.j)));
  return l.every(Boolean)?{t,l:l.map(a=>({j:a.j,q:q.get(a.j),jogos:jogos(q.get(a.j)),melhor:melhor(q.get(a.j))}))}:null;
}
// no relvado não cabe um nome comprido: "João Carlos Silva" fica "J. Silva"
const nomePeca=j=>{const n=curtoNome(j),p=n.split(' ');return n.length>10&&p.length>1?`${p[0][0]}. ${p.at(-1)}`:n};
let onzeDaEpoca=0;
function seccaoOnzeHistorico(){
  if(!onzeHistorico())return null;
  const epocas=epocasDoClube().map(x=>x[0]);if(!epocas.includes(onzeDaEpoca))onzeDaEpoca=0;
  const s=el('section'),escolha=el('select',{ariaLabel:'Época do onze'},new Option('De sempre',0),...epocas.map(a=>new Option(epocaDoAno(a),a,a===onzeDaEpoca,a===onzeDaEpoca)));
  const pintar=()=>{
    const a=onzeDaEpoca,o=onzeHistorico(a),ep=a&&epocaDoAno(a),qual=a?`em ${ep}`:'pelo clube';
    s.replaceChildren(el('h2',{textContent:'Onze histórico'}),epocas.length>1?escolha:'',...o?[el('div',{className:'relvado'},...o.l.map(({j,q,jogos,melhor},i)=>{const[x,y]=sitio(o.t,i),n=jogos===1?'1 jogo':jogos+' jogos',marca=melhor?dec(melhor.nota)+(a?'':` · ${epocaDoAno(anoDe(melhor.ano)).slice(2)}`):n;
      return el('button',{type:'button',className:'peca mc hist',style:`left:${x}%;top:${y}%`,ariaLabel:`${chaves[o.t.onze[i].pos][0]}: ${nomeDe(j)}, ${melhor?`melhor média ${dec(melhor.nota)} em ${epocaDoAno(anoDe(melhor.ano))}`:a?`${n} em ${ep}`:resumoCartao(q)}`,onclick:()=>abrirCartao(j.id,true)},
        miniCarta(j,true),el('b',{textContent:nomePeca(j)}),el('small',{textContent:marca}))})),
      vazio(`Quem tem a melhor média ${a?qual:'numa época pelo clube'} em cada posição que sabe fazer${tacticas.length?`, na tática ${o.t.nome}, que é a de agora`:''}. Contam as épocas com ${minimoNota} ou mais jogos. ${sairam.size?'Conta com quem já saiu':'Só entra quem está nos teus dados'}${a?', menos os que o jogo já apagou. Não é a lista dos titulares de cada jogo.':'.'}`)]
      :[vazio(`Não há jogadores suficientes para um onze ${qual}: faltam posições, ou o jogo já apagou quem as fazia.`)]);
  };
  escolha.onchange=()=>{onzeDaEpoca=+escolha.value;pintar()};pintar();return s;
}
// Melhores de cada época, a partir da carreira de cada jogador. Quem saiu do clube antes da primeira importação não está nos dados
function epocasDoClube(){
  const epocas=new Map();for(const j of deSempre()){const q=conquistas(j);for(const x of q.casa)if(anoDe(x.ano)&&x.jogos>0)(epocas.get(anoDe(x.ano))||epocas.set(anoDe(x.ano),[]).get(anoDe(x.ano))).push({j,x,q})}
  // uma época só com um ou dois jogadores não tem um "melhor"
  return[...epocas].filter(([,l])=>l.length>2).sort((a,b)=>b[0]-a[0]);
}
const melhorDa=(l,k)=>{const m=l.filter(y=>y.x[k]>0).sort((a,b)=>b.x[k]-a.x[k]||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt'))[0];return m&&{...m,v:m.x[k],iguais:l.filter(y=>y.x[k]===m.x[k]).length-1}};
/* ---------- Resumo da época em imagem ---------- */
const minimoNota=10; // jogos para entrar na melhor classificação
// Os destaques que há nessa época; a média só conta com jogos suficientes
function destaquesDe(l){
  return[['golos','Golos','golo','golos',melhorDa(l,'golos')],['assist','Assistências','assistência','assistências',melhorDa(l,'assist')],
    ['nota','Cl. média','cl. média','cl. média',melhorDa(l.filter(y=>y.x.jogos>=minimoNota),'nota')],['jogos','Jogos','jogo','jogos',melhorDa(l,'jogos')]]
    .filter(x=>x[4]).map(([k,nome,um,varios,m])=>({k,nome,m,v:k==='nota'?dec(m.v):m.v,rot:m.v===1?um:varios}));
}
// foco: '' são todos com o mesmo peso; 'golos', 'assist', 'nota' ou 'jogos' é só esse
function desenharResumo(a,l,foco=''){
  const ep=epocaDoAno(a),decorre=epocaDe(ultimaData)===ep,todos=destaquesDe(l),um=todos.find(x=>x.k===foco),quem=m=>curtoNome(m.j)+(m.iguais?` +${m.iguais}`:'');
  const linha=(t,v)=>v&&el('div',{},el('span',{textContent:t}),el('b',{textContent:v}));
  const topo=el('div',{className:'topo-r'},fotos.has(idEmblema)?emblema():'',el('div',{},el('b',{textContent:clubeBase||'O meu clube'}),el('small',{textContent:`Época ${ep}`+(decorre?` · até ${diaCurto(ultimaData)}`:'')})));
  const pe=el('div',{className:'pe-f'},el('span',{textContent:decorre?'Jogos oficiais':sairam.size?'Jogos oficiais, entre os jogadores que o jogo ainda guarda':'Jogos oficiais, entre os jogadores que ainda tenho nos dados'}),el('b',{textContent:'FM HUB'}));
  if(um){
    // os três seguintes, só se não houver empate a deixar alguém de fora
    const k=um.k,outros=um.m.iguais?[]:l.filter(y=>y.x[k]>0&&y.j!==um.m.j&&(k!=='nota'||y.x.jogos>=minimoNota)).sort((x,y)=>y.x[k]-x.x[k]||nomeDe(x.j).localeCompare(nomeDe(y.j),'pt')),mais=outros.slice(0,3);
    if(outros[3])while(mais.length&&mais.at(-1).x[k]===outros[3].x[k])mais.pop();
    const valor=y=>k==='nota'?dec(y.x[k]):y.x[k]===1?'1 '+(k==='assist'?'assistência':k==='golos'?'golo':'jogo'):y.x[k]+' '+(k==='assist'?'assistências':k);
    return el('div',{className:'resumo-img'},figuraDe(um.m.j),el('i',{className:'veu'}),topo,
      el('div',{className:'heroi'},el('b',{textContent:um.v}),el('small',{textContent:um.rot}),el('strong',{textContent:quem(um.m)})),
      mais.length>0&&el('div',{className:'linhas-r'},...mais.map(y=>linha(curtoNome(y.j),valor(y)))),pe);
  }
  const tr=mercado.filter(x=>epocaDe(x.data)===ep&&x.data<=ultimaData),lado=s=>{const t=tr.filter(x=>x.sentido===s),v=t.reduce((n,x)=>n+pago(x),0);return t.length>0&&`${t.length}${v>0?' · '+curto(v):''}`};
  const chegou=l.flatMap(({j,q})=>patamaresDe(q).filter(x=>x.ano===a).map(x=>({...x,j}))).sort((x,y)=>y.n-x.n),maior=chegou[0]&&chegou.filter(x=>x.n===chegou[0].n);
  const meus=historia.filter(x=>x.epoca===ep),tacas=meus.filter(x=>x.tipo==='trofeu').map(x=>x.nome),lugar=meus.find(x=>x.tipo==='epoca'&&x.lugar);
  const linhas=[linha(tacas.length===1?'Troféu':'Troféus',tacas.length>2?`${tacas[0]} e mais ${tacas.length-1}`:tacas.join(' e ')),linha(lugar?.nome,lugar&&lugar.lugar+'.º lugar'),
    maior&&linha(`${maior[0].n} jogos no clube`,maior.length>2?`${curtoNome(maior[0].j)} e mais ${maior.length-1}`:maior.map(x=>curtoNome(x.j)).join(' e ')),linha('Entradas',lado('entrada')),linha('Saídas',lado('saida'))].filter(Boolean).slice(0,5);
  return el('div',{className:'resumo-img todos'},topo,
    el('div',{className:'todos-r'},...todos.map(x=>el('div',{},figuraDe(x.m.j),el('span',{},el('small',{textContent:x.nome}),el('strong',{textContent:quem(x.m)})),el('b',{textContent:x.v})))),
    linhas.length>0&&el('div',{className:'linhas-r'},...linhas),pe);
}
async function imagemResumo(a,l,foco=''){
  await Promise.all(destaquesDe(l).filter(x=>!foco||x.k===foco).map(x=>fotos.get(x.m.j.id)).filter(Boolean).map(f=>vestir(f.dados,undefined,true)));
  return imagemDe(desenharResumo(a,l,foco));
}
function abrirResumo(a){
  const l=epocasDoClube().find(x=>x[0]===a)?.[1];if(!l)return;
  const ep=epocaDoAno(a),d=el('dialog',{className:'pergunta mostra',ariaLabel:'Resumo da época '+ep}),ver=el('img',{className:'ver-ficha',alt:'Resumo da época '+ep,hidden:true}),msg=el('small',{role:'status'});let f,endereco='',vez=0;
  const botao=(t,classe,x)=>el('button',{type:'button',className:classe,textContent:t,onclick:x,disabled:t!=='Fechar'});
  const partilhar=botao('Partilhar','',async()=>{msg.textContent=await entregarImagem(f,f.name)}),guardar=botao('Guardar','sec',()=>{msg.textContent=descarregar(f)});
  // cada imagem faz-se uma vez: voltar a uma já vista é imediato
  const feitas=new Map();
  const pintar=async foco=>{
    const eu=++vez;partilhar.disabled=guardar.disabled=true;msg.className='';msg.textContent=feitas.has(foco)?'':'A criar a imagem…';ver.style.opacity=.4;
    try{
      const b=feitas.get(foco)||await imagemResumo(a,l,foco);feitas.set(foco,b);if(eu!==vez||!d.isConnected)return;
      f=new File([b],`fmhub-epoca-${ep.replace('/','-')}${foco&&'-'+foco}.png`,{type:'image/png'});URL.revokeObjectURL(endereco);ver.src=endereco=URL.createObjectURL(f);ver.hidden=false;ver.style.opacity='';msg.textContent='';
      partilhar.hidden=!navigator.canShare?.({files:[f]});guardar.className=partilhar.hidden?'':'sec';partilhar.disabled=guardar.disabled=false;
    }catch{if(eu===vez){msg.className='mau';msg.textContent='Não consegui criar a imagem.'}}
  };
  const escolhas=[{k:'',nome:'Todos'},...destaquesDe(l)].map(({k,nome})=>{
    const b=el('button',{type:'button',textContent:nome,onclick:()=>{for(const x of b.parentNode.children)x.setAttribute('aria-pressed',x===b);pintar(k)}});
    b.setAttribute('aria-pressed',k==='');return b;
  });
  d.append(ver,el('div',{className:'filtros campos-ficha',role:'group',ariaLabel:'O que partilhar'},...escolhas),msg,el('div',{className:'accoes'},botao('Fechar','sec',()=>d.close()),guardar,partilhar));
  d.onclose=()=>{vez++;URL.revokeObjectURL(endereco);d.remove()};document.body.append(d);d.showModal();return pintar('');
}

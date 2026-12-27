/* ---------- Modo dinâmico: a app com as cores do emblema do clube ----------
   A cor com mais área no emblema é a principal (o lugar do azul-escuro), a segunda é a secundária
   (o lugar do turquesa) e a terceira fica nos detalhes. Só mexe em variáveis CSS; verde, coral, âmbar,
   ouro e prata continuam a querer dizer o mesmo em qualquer clube. */
const chaveDinamico='fmhub.dinamico';
let dinamico=false;try{dinamico=localStorage.getItem(chaveDinamico)==='1'}catch{}
const entre=(v,a,b)=>Math.max(a,Math.min(b,v));
const paraLinear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,deLinear=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
const rgbDe=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const hexDe=rgb=>'#'+rgb.map(v=>Math.round(entre(v,0,1)*255).toString(16).padStart(2,'0')).join('');
function oklabDe(r,g,b){
  [r,g,b]=[r,g,b].map(paraLinear);
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
// L, força e tom para #rrggbb; o que o ecrã não mostra perde força, nunca claridade
function corDe(L,C,H){
  for(;;C-=.005){
    const a=C*Math.cos(H*Math.PI/180),b=C*Math.sin(H*Math.PI/180);
    const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
    const rgb=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];
    if(C<=0||rgb.every(v=>v>-.001&&v<1.001))return hexDe(rgb.map(v=>deLinear(entre(v,0,1))));
  }
}
const luz=hex=>{const[r,g,b]=rgbDe(hex).map(paraLinear);return .2126*r+.7152*g+.0722*b};
const contraste=(a,b)=>{const[x,y]=[luz(a),luz(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)};
const misturar=(a,b,p)=>{const x=rgbDe(a),y=rgbDe(b);return hexDe(x.map((v,i)=>v*p+y[i]*(1-p)))};
// Sobe ou desce a claridade até se ler sobre todos os fundos
function legivel(L,C,H,fundos,passo,min=4.6){
  let c=corDe(L,C,H);
  while(L>0&&L<1&&fundos.some(f=>contraste(c,f)<min)){L=entre(L+passo,0,1);c=corDe(L,C,H)}
  return c;
}
/* As cores do emblema, da que ocupa mais para a que ocupa menos. "pixeis" é o RGBA de um quadrado */
function coresDosPixeis(pixeis,lado){
  const d=pixeis,branco=p=>d[p*4+3]>200&&d[p*4]>235&&d[p*4+1]>235&&d[p*4+2]>235,fora=new Uint8Array(lado*lado);
  // um fundo branco à volta (emblema sem transparência) não é cor do clube
  if([0,lado-1,lado*(lado-1),lado*lado-1].every(branco)){
    const fila=[];for(let i=0;i<lado;i++)fila.push(i,lado*(lado-1)+i,i*lado,i*lado+lado-1);
    while(fila.length){const p=fila.pop();if(p<0||p>=lado*lado||fora[p]||!branco(p))continue;fora[p]=1;const x=p%lado;fila.push(p-lado,p+lado,x?p-1:-1,x<lado-1?p+1:-1)}
  }
  const caixas=new Map();let total=0;
  for(let p=0;p<lado*lado;p++){
    if(fora[p]||d[p*4+3]<200)continue;total++;
    const[L,A,B]=oklabDe(d[p*4]/255,d[p*4+1]/255,d[p*4+2]/255),C=Math.hypot(A,B);
    const chave=C<.05?(L>.85?'branco':L<.35?'preto':'cinza'):Math.floor(((Math.atan2(B,A)*180/Math.PI+360)%360)/20);
    const k=caixas.get(chave)||{n:0,L:0,A:0,B:0};k.n++;k.L+=L;k.A+=A;k.B+=B;caixas.set(chave,k);
  }
  return[...caixas.values()].filter(k=>k.n>total*.04).sort((a,b)=>b.n-a.n)
    .map(k=>({l:k.L/k.n,c:Math.hypot(k.A,k.B)/k.n,h:Math.round((Math.atan2(k.B,k.A)*180/Math.PI+360)%360)}));
}
function papeisDe(cores){
  const um=cores[0]||{l:.25,c:.03,h:260},claro=um.l>.72;
  const dois=cores[1]||(claro?{l:.45,c:.14,h:um.c>.05?(um.h+180)%360:260}:{l:.95,c:0,h:0});
  // sem terceira cor: ouro, ou cinzento quando a secundária já é amarela
  const tres=cores[2]||(dois.c>.05&&dois.h>60&&dois.h<110?{l:.6,c:.02,h:260}:{l:.78,c:.13,h:85});
  return{um,dois,tres,claro};
}
function temaDe({um,dois,tres,claro}){
  const h=um.c<.05?dois.h:um.h,c=um.c<.05?.006:Math.min(um.c,.13),dc=dois.c<.05?0:Math.min(dois.c,.19);
  const L=um.l<.35?.17:entre(um.l*.55,.22,.3),C=um.c<.05?.004:Math.min(um.c,.1);
  const fundo=claro?corDe(.975,c*.4,h):corDe(L,C,h),painel=claro?'#ffffff':corDe(L+.05,C,h),claroF=claro?corDe(.955,c*.6,h):corDe(L+.09,C,h);
  let botao=corDe(claro?entre(dois.l,.3,.82):entre(dois.l,.5,.9),dc,dois.h);
  const sobre=contraste(botao,'#14161c')>contraste(botao,'#ffffff')?'#14161c':'#ffffff';
  if(contraste(botao,sobre)<4.5)botao=legivel(oklabDe(...rgbDe(botao))[0],dc,dois.h,[sobre],sobre==='#ffffff'?-.01:.01);
  const topo=misturar(botao,fundo,claro?.34:.22),fundos=[fundo,painel,claroF,misturar(botao,painel,claro?.16:.3)],passo=claro?-.01:.01;
  const teal=legivel(claro?entre(dois.l,.3,.55):entre(dois.l,.74,.95),dc,dois.h,fundos,passo);
  // onde os azuis da folha de estilo assentam; no tema claro são os cartões que ficam escuros
  const base=claro?{L:.22,C:Math.min(c,.06),h}:{L,C,h};
  return{claro,topo,base,vars:{
    '--fundo':fundo,'--painel':painel,'--claro':claroF,'--linha':claro?corDe(.9,c,h):corDe(L+.2,C*.8,h),'--divide':claro?'#172b3012':'#ffffff12',
    '--texto':legivel(claro?.24:.97,claro?.04:.005,tres.h,[...fundos,topo],passo),'--suave':legivel(claro?.47:.8,.02,claro?tres.h:h,[...fundos,topo,misturar(topo,fundo,.5)],passo,5),
    '--teal':teal,'--botao':botao,'--sobre':sobre,'--cor2':botao,'--activa':misturar(botao,painel,claro?.16:.3),'--topo':topo,'--nav':claro?'#ffffff':corDe(L-.04,C,h),
    '--noite':legivel(entre(dois.l,.74,.95),dc,dois.h,[corDe(base.L+.09,base.C,base.h)],.01),
    '--detalhe':corDe(claro?entre(tres.l,.45,.8):entre(tres.l,.65,.9),tres.c<.05?0:Math.min(tres.c,.17),tres.h)}};
}
// Os turquesas escritos na folha de estilo são var(--d-rrggbb): cada um passa a um tom da secundária
function derivada(nome,{vars,claro}){
  const hex='#'+nome.slice(0,6),alfa=nome.slice(6),[r,g,b]=rgbDe(hex),l=(Math.max(r,g,b)+Math.min(r,g,b))/2;
  // o que já era transparente fica com a cor viva; o resto segue a claridade do original
  const c=alfa&&claro?vars['--cor2']:l>.6?(claro?misturar(vars['--cor2'],'#ffffff',Math.min(1,(1-l)*2.6)):vars['--teal'])
    :l<.4?(claro?misturar(vars['--teal'],'#000000',Math.min(1,l*3.2)):misturar(vars['--cor2'],vars['--painel'],Math.min(1,l*1.8)))
    :alfa?vars['--cor2']:vars['--teal'];
  // o que serve de fundo não pode engolir o texto secundário: aproxima-se do painel até se ler
  let final=c;
  if(claro?l>.6:l<.4&&!alfa)for(let p=.9;p>=0&&contraste(final,vars['--suave'])<4.6;p-=.1)final=misturar(c,vars['--painel'],p);
  return final+(!claro&&alfa?menos(alfa):alfa);
}
// Os azuis escritos na folha de estilo são var(--a-rrggbb): mantêm a distância ao fundo, com o tom da principal
function doFundo(nome,{base}){
  const hex='#'+nome.slice(0,6),[L,A,B]=oklabDe(...rgbDe(hex)),ref=oklabDe(...rgbDe('#141d2b'));
  const forca=base.C*Math.min(1.3,Math.hypot(A,B)/Math.hypot(ref[1],ref[2]));
  // acima de .6 é texto: fica com a claridade que tinha e só um toque de cor
  return corDe(L>.6?L:entre(L-ref[0]+base.L,0,1),L>.6?Math.min(forca,.02):forca,base.h)+nome.slice(6);
}
// no escuro, um véu claro por cima do fundo tira leitura ao texto: fica com metade da força
const menos=a=>Math.round(parseInt(a,16)*.55).toString(16).padStart(2,'0');
let postas=[];
function tirarTemaDoClube(){
  const r=document.documentElement;if(!r.dataset.clube)return;
  for(const k of postas)r.style.removeProperty(k);postas=[];delete r.dataset.clube;
  let t='escuro';try{if(localStorage.getItem('fmhub.tema')==='claro')t='claro'}catch{}
  pintarTema(t);
}
async function pixeisDe(url){
  const i=await carregar(url),t=el('canvas',{width:96,height:96}),c=t.getContext('2d',{willReadFrequently:true});
  c.drawImage(i,0,0,96,96);return c.getImageData(0,0,96,96).data;
}
let emblemaLido={},vez=0;
async function modoDinamico(){
  const url=dinamico&&fotos.get(idEmblema)?.dados,minha=++vez;pintarEscolhaDinamico();
  if(!url)return tirarTemaDoClube();
  if(emblemaLido.url!==url)try{emblemaLido={url,cores:coresDosPixeis(await pixeisDe(url),96)}}catch{return tirarTemaDoClube()}
  if(minha!==vez)return;
  const tema=temaDe(papeisDe(emblemaLido.cores)),r=document.documentElement,vars={...tema.vars};
  for(const[,f,n]of document.querySelector('style').textContent.matchAll(/var\(--([ad])-([0-9a-f]{6}(?:[0-9a-f]{2})?),/g))vars[`--${f}-${n}`]=(f==='a'?doFundo:derivada)(n,tema);
  pintarTema(tema.claro?'claro':'escuro');r.dataset.clube='1';
  for(const[k,v]of Object.entries(vars))r.style.setProperty(k,v);
  postas=Object.keys(vars);document.querySelector('meta[name=theme-color]').content=tema.topo;
}
// Definições → Aspeto
function ligarDinamico(v){dinamico=v;try{localStorage.setItem(chaveDinamico,v?'1':'0')}catch{}modoDinamico()}
// o interruptor do menu lateral; sem emblema, leva a Definições para o escolher
$('dinamicoMenu').onclick=()=>{ligarDinamico(!dinamico);if(dinamico&&!fotos.has(idEmblema)){$('lateral').hidePopover();location.hash='#definicoes'}};
function pintarEscolhaDinamico(){
  $('dinamicoMenu').setAttribute('aria-checked',String(dinamico));
  const opcao=(t,v)=>el('button',{type:'button',textContent:t,ariaPressed:String(dinamico===v),onclick:()=>ligarDinamico(v)});
  const tem=fotos.has(idEmblema);
  $('dinamico').replaceChildren(
    el('div',{className:'filtros',role:'group',ariaLabel:'Cores da app'},opcao('Cores da app',false),opcao('Modo dinâmico',true)),
    el('small',{textContent:!dinamico?'O modo dinâmico pinta a app com as cores do emblema do teu clube.'
      :tem?'As cores vêm do emblema do teu clube, incluindo o fundo claro ou escuro.':'Falta o emblema do clube: toca no círculo para o escolher.'}),
    ...dinamico?[el('div',{className:'emblema-dinamico'},...trocaEmblema())]:[]);
}

/* ---------- Modo dinâmico: a app com as cores do clube ----------
   Vêm do equipamento principal, se o FM HUB Sync o encontrar num kitpack, ou então do emblema.
   A cor com mais área é a principal (o lugar do azul-escuro), a segunda é a secundária
   (o lugar do turquesa) e a terceira fica nos detalhes. Só mexe em variáveis CSS; verde, coral, âmbar,
   ouro e prata continuam a querer dizer o mesmo em qualquer clube. */
const chaveDinamico='fmhub.dinamico';
let dinamico=false,pessoal=false;try{const v=localStorage.getItem(chaveDinamico);dinamico=v==='1';pessoal=v==='p'}catch{}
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
  // uma cor viva conta mesmo quando ocupa pouco (o vermelho de um emblema quase todo branco e preto)
  return[...caixas.values()].filter(k=>k.n>total*(Math.hypot(k.A,k.B)/k.n<.08?.04:.02)).sort((a,b)=>b.n-a.n)
    .map(k=>({l:k.L/k.n,c:Math.hypot(k.A,k.B)/k.n,h:Math.round((Math.atan2(k.B,k.A)*180/Math.PI+360)%360),n:k.n}));
}
const labDe=k=>[k.l,k.c*Math.cos(k.h*Math.PI/180),k.c*Math.sin(k.h*Math.PI/180)];
/* As cores da camisola. As dobras e as sombras dão tons a mais, que contam para a cor de que são sombra;
   se sobrarem menos de três, o emblema completa */
function coresDoEquipamento(cores,emblema=[]){
  const l=[];
  for(const k of cores){
    const viva=k.c>=.05,igual=l.find(x=>viva&&x.c>=.05?Math.abs((x.h-k.h+540)%360-180)<=25:!viva&&x.c<.05&&Math.abs(x.l-k.l)<.4);
    if(igual)igual.n+=k.n;else l.push({...k});
  }
  l.sort((a,b)=>b.n-a.n);
  for(const k of emblema)if(l.length<3&&l.every(x=>Math.hypot(...labDe(x).map((v,i)=>v-labDe(k)[i]))>.2))l.push(k);
  return l;
}
function papeisDe(cores){
  const um=cores[0]||{l:.25,c:.03,h:260},claro=um.l>.72;
  let resto=cores.slice(1);
  // com a principal branca, preta ou cinzenta, a secundária é a primeira cor viva: senão o clube ficava sem cor
  const viva=um.c<.05&&resto.find(x=>x.c>=.08);if(viva)resto=[viva,...resto.filter(x=>x!==viva)];
  const dois=resto[0]||(claro?{l:.45,c:.14,h:um.c>.05?(um.h+180)%360:260}:{l:.95,c:0,h:0});
  // sem terceira cor: ouro, ou cinzento quando a secundária já é amarela
  const tres=resto[1]||(dois.c>.05&&dois.h>60&&dois.h<110?{l:.6,c:.02,h:260}:{l:.78,c:.13,h:85});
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
  for(const k of postas)r.style.removeProperty(k);postas=[];delete r.dataset.clube;r.removeAttribute('data-pessoal');
  pintarTema(temaClaro()?'claro':'escuro');
}
async function pixeisDe(url){
  const i=await carregar(url),t=el('canvas',{width:96,height:96}),c=t.getContext('2d',{willReadFrequently:true});
  c.drawImage(i,0,0,96,96);return c.getImageData(0,0,96,96).data;
}
let emblemaLido={},vez=0;
const equipamento=()=>clubeBase&&fotos.get('#k|'+clubeBase),haCores=()=>!!equipamento()||fotos.has(idEmblema);
async function lerCores(){
  const [kit,url]=[equipamento()?.dados,fotos.get(idEmblema)?.dados];
  if(emblemaLido.kit===kit&&emblemaLido.url===url)return;
  const ler=async u=>u?coresDosPixeis(await pixeisDe(u),96):[];
  // uma imagem que não se consiga abrir não estraga a outra
  const [k,e]=await Promise.all([ler(kit).catch(()=>[]),ler(url).catch(()=>[])]);
  if(!k.length&&!e.length)throw Error('sem cores');
  emblemaLido={kit,url,cores:k.length?coresDoEquipamento(k,e):e};
}
async function modoDinamico(){
  const ha=(dinamico||pessoal&&!defs.cores)&&haCores(),minha=++vez;pintarEscolhaDinamico();
  if(vestirEpoca())return; // na época, as cores são as do tema sazonal
  if(ha)try{await lerCores()}catch{if(!pessoal)return tirarTemaDoClube()}
  if(minha!==vez)return;
  if(pessoal){
    const claro=temaClaro();
    pintarEscolhaDinamico(); // o emblema acabado de ler pode mudar a escolha de partida
    return aplicarTema(temaPessoal(claro),true);
  }
  if(!ha)return tirarTemaDoClube();
  aplicarTema(temaDe(papeisDe(emblemaLido.cores)),false);
}
function aplicarTema(tema,meu){
  const r=document.documentElement,vars={...tema.vars};
  for(const k of postas)r.style.removeProperty(k);
  r.toggleAttribute('data-pessoal',meu);
  for(const[,f,n]of document.querySelector('style').textContent.matchAll(/var\(--([ad])-([0-9a-f]{6}(?:[0-9a-f]{2})?),/g))vars[`--${f}-${n}`]=(f==='a'?doFundo:derivada)(n,tema);
  pintarTema(tema.claro?'claro':'escuro');r.dataset.clube='1';
  for(const[k,v]of Object.entries(vars))r.style.setProperty(k,v);
  postas=Object.keys(vars);document.querySelector('meta[name=theme-color]').content=tema.topo;
}
/* ---------- Tema personalizado: três cores escolhidas à mão ---------- */
const chaveCores='fmhub.cores';
// nome, amostra, {l,c,h} em OKLab
const corPessoal=(id,nome,hex)=>{const[l,a,b]=oklabDe(...rgbDe(hex));return{id,nome,hex,l,c:Math.hypot(a,b),h:(Math.atan2(b,a)*180/Math.PI+360)%360,lab:[l,a,b]}};
const principais=[['marinho','Azul-marinho','#14284b'],['azul','Azul-real','#1450b4'],['vermelho','Vermelho','#c8102e'],['bordo','Bordô','#7a1f3d'],['verde','Verde','#067a46'],['roxo','Roxo','#4b2a85'],['preto','Preto','#111214'],['branco','Branco','#ffffff'],['cinza','Cinza claro','#c9ced6'],
  ['anil','Anil','#2a2f8f'],['ceu','Azul-céu','#6cabdd'],['petroleo','Azul-petróleo','#0d5c75'],['turquesa','Turquesa','#00857c'],['garrafa','Verde-garrafa','#0f4d2e'],['grena','Grená','#5e0f1f'],['rosa','Rosa','#c2185b'],['violeta','Violeta','#7b4fc9'],
  ['laranja','Laranja','#d9580d'],['amarelo','Amarelo','#ffd400'],['dourado','Dourado','#b38b1d'],['castanho','Castanho','#5a3a22'],['antracite','Antracite','#2b2f36'],['chumbo','Chumbo','#5c6470'],['creme','Creme','#f3ead2']].map(x=>corPessoal(...x));
const vivas=[['branco','Branco','#ffffff'],['dourado','Dourado','#d4a92c'],['amarelo','Amarelo','#ffd400'],['turquesa','Turquesa','#35c2a8'],['ceu','Azul-céu','#6cabdd'],['vermelho','Vermelho','#e0303f'],['laranja','Laranja','#f07818'],
  ['creme','Creme','#f3e2b3'],['prata','Prata','#c9ced6'],['lima','Lima','#a8d928'],['verde','Verde','#2fbf5a'],['esmeralda','Esmeralda','#0f9d6e'],['menta','Menta','#8fe3c4'],['ciano','Ciano','#19c3e6'],['azul','Azul','#3b7ef0'],
  ['anil','Anil','#6a6ff0'],['roxo','Roxo','#9b5de5'],['magenta','Magenta','#d63ac4'],['rosa','Rosa','#ff6fa8'],['coral','Coral','#ff7a66'],['carmim','Carmim','#c8102e'],['bordo','Bordô','#8e2545'],['bronze','Bronze','#b57a45'],['preto','Preto','#111214']].map(x=>corPessoal(...x));
const porFamilia=(lista,ids)=>lista.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));
porFamilia(principais,'marinho anil azul ceu petroleo turquesa verde garrafa bordo grena vermelho rosa roxo violeta laranja castanho amarelo dourado preto antracite chumbo cinza creme branco'.split(' '));
porFamilia(vivas,'branco prata creme dourado bronze amarelo laranja coral vermelho carmim bordo rosa magenta roxo anil azul ceu ciano turquesa menta esmeralda verde lima preto'.split(' '));
const distancia=(a,b)=>Math.hypot(...a.lab.map((v,i)=>v-b.lab[i]));
// com principal branca ou cinza só o branco se confunde
const parecidas=(a,b)=>a.id==='branco'||a.id==='cinza'?b.id==='branco':distancia(a,b)<.2;
const maisProxima=(lista,k)=>{const lab=[k.l,k.c*Math.cos(k.h*Math.PI/180),k.c*Math.sin(k.h*Math.PI/180)];return lista.reduce((m,x)=>distancia(x,{lab})<distancia(m,{lab})?x:m)};
// As cores são de cada carreira (vão nas definições, e por isso na cópia). Sem escolha feita, partem do emblema.
// no menu lateral as cores ficam em pré-visualização até "Guardar"
let rascunho=null;
function coresDaqui(){
  if(rascunho)return rascunho;
  if(defs.cores)return defs.cores;
  if(!emblemaLido.cores||!haCores())return{p:'marinho',s:'turquesa',t:'dourado'};
  const{um,dois,tres}=papeisDe(emblemaLido.cores),p=maisProxima(principais,um),s=maisProxima(vivas,dois);
  return{p:p.id,s:(parecidas(p,s)?vivas.find(x=>!parecidas(p,x)):s).id,t:maisProxima(vivas,tres).id};
}
const escolhida=(lista,id)=>lista.find(x=>x.id===id)||lista.find(x=>x.id===(lista===principais?'marinho':'turquesa'));
function temaPessoal(claro){
  const cores=coresDaqui(),p=escolhida(principais,cores.p),s=escolhida(vivas,cores.s),t=escolhida(vivas,cores.t);
  // no escuro, o branco e o cinza dão um fundo neutro e fundo
  const um=!claro&&p.l>.75?{...p,l:.36}:p;
  // no claro, uma secundária branca não se vê: os botões passam para a principal
  const dois=claro&&s.id==='branco'?(p.l>.75?{l:.3,c:0,h:0}:p):s;
  const tema=temaDe({um,dois,tres:t,claro});
  if(claro){
    const{vars}=tema,forte=p.l>.75?'#2b2f36':p.hex,leve=misturar(p.hex,'#ffffff',p.l>.75?.6:.24);
    vars['--topo']=tema.topo=leve;
    vars['--fundo']=misturar(p.hex,'#ffffff',p.l>.75?.2:.05);
    vars['--texto']=legivel(.28,Math.min(p.c,.09),p.h,[leve,'#ffffff'],-.01,7);
    vars['--pri']=forte;
  }
  return tema;
}
function escolherCor(papel,id,previa){
  const cores={...coresDaqui(),[papel]:id};
  // a principal mudou para perto da secundária: a secundária salta para a primeira livre
  const p=escolhida(principais,cores.p);
  if(parecidas(p,escolhida(vivas,cores.s)))cores.s=vivas.find(x=>!parecidas(p,x)).id;
  if(previa){rascunho=cores;return modoDinamico()}
  // fica já em memória, para dois toques seguidos não se atropelarem
  defs={...defs,cores};
  return guardarDefs({cores});
}
function linhaDeCores(titulo,papel,lista,previa){
  const cores=coresDaqui(),p=escolhida(principais,cores.p);
  return el('div',{className:'cores-linha'},el('span',{textContent:titulo+': '+escolhida(lista,cores[papel]).nome}),
    el('div',{className:'cores-bolas',role:'group',ariaLabel:titulo},...lista.map(x=>{
      const b=el('button',{type:'button',title:x.nome,ariaLabel:x.nome,ariaPressed:String(cores[papel]===x.id),disabled:papel==='s'&&parecidas(p,x),onclick:()=>escolherCor(papel,x.id,previa)});
      b.style.setProperty('--bola',x.hex);return b;
    })));
}
// Definições → Aspeto
function ligarModo(v){
  // o sazonal tapa as cores dos outros modos: só um fica ligado
  if(v!=='0')porSazonal(false);
  if(v!=='p')coresAbertas=false;
  rascunho=null;
  dinamico=v==='1';pessoal=v==='p';try{localStorage.setItem(chaveDinamico,v)}catch{}
  modoDinamico();
}
function ligarDinamico(v){ligarModo(v?'1':'0')}
for(const b of document.querySelectorAll('.tema-alt'))b.addEventListener('click',()=>{
  // nada desaparece: o que não combina com o tema escolhido desliga-se
  if(temaClaro()&&temaDeAgora())porSazonal(false); // no claro não há cenários de época
  if(dinamico)ligarModo('0');else if(pessoal)modoDinamico(); // no dinâmico é o emblema que manda no claro e no escuro
});
// o interruptor do menu lateral; sem emblema, leva a Definições para o escolher
$('dinamicoMenu').onclick=()=>{ligarDinamico(!dinamico);if(dinamico&&!haCores()){$('lateral').hidePopover();location.hash='#definicoes'}};
// o sazonal, ao ligar, desliga o dinâmico e o personalizado
function ligarSazonal(v){
  if(v&&(dinamico||pessoal))ligarModo('0');
  if(v&&temaDeAgora()&&temaClaro()){try{localStorage.setItem('fmhub.tema','escuro')}catch{}pintarTema('escuro')}
  porSazonal(v);modoDinamico();
}
$('temasMenu').onclick=()=>ligarSazonal(escondidos.has('temas'));
// nas Definições são quatro à escolha e só um fica marcado: as cores da app também tiram o sazonal
function escolherTema(v){
  if(v==='s')return ligarSazonal(true);
  if(v==='0')porSazonal(false);
  ligarModo(v);
}
// Fora de época: como no Personalizado, ligar abre logo a lista e o nome volta a abri-la ou a fechá-la
let foraAberto=false;
function foraDeEpoca(){
  const ligado=temaFora!==null,aberto=ligado&&foraAberto;
  const repintar=()=>{pintarSazonal();modoDinamico()};
  const nome=el('button',{type:'button',className:'nome-fora',textContent:'Temas fora de época',onclick:()=>{
    if(temaFora===null){porTemaFora('');foraAberto=true}else foraAberto=!foraAberto;pintarEscolhaDinamico()}});
  nome.setAttribute('aria-expanded',String(aberto));
  const chave=el('button',{type:'button',className:'interruptor',role:'switch',ariaLabel:'Ligar os temas fora de época',ariaChecked:String(ligado),onclick:()=>{
    porTemaFora(ligado?null:'');foraAberto=!ligado;repintar()}});
  const opcao=([k,n])=>el('button',{type:'button',ariaPressed:String(temaFora===k),onclick:()=>{porTemaFora(k);ligarSazonal(true)}},el('i',{},imagemTema(k,0),desenhosTema[k][1]&&imagemTema(k,1)),n);
  return el('div',{className:'fora-epoca'},el('div',{className:'liga-fora'},nome,chave),
    ...aberto?[el('div',{className:'escolha-fora',role:'group',ariaLabel:'Temas fora de época'},...temasDaApp().map(k=>opcao([k,nomesTema[k]])))]:[]);
}
// Personalizado: ligar abre logo as cores ali mesmo; o nome volta a abri-las ou a fechá-las
let coresAbertas=false;
$('pessoalMenu').onclick=()=>{coresAbertas=!pessoal;ligarModo(pessoal?'0':'p')};
$('pessoalNome').onclick=()=>{
  if(!pessoal){coresAbertas=true;return ligarModo('p')}
  if(coresAbertas)return largarCores();
  coresAbertas=true;pintarEscolhaDinamico();
};
// fechar as cores ou o menu sem guardar volta às cores que estavam
function largarCores(){
  if(!coresAbertas&&!rascunho)return;
  coresAbertas=false;rascunho=null;modoDinamico();
}
$('lateral').addEventListener('toggle',e=>{if(e.newState==='closed')largarCores()});
async function guardarCores(){
  const cores=coresDaqui();defs={...defs,cores};rascunho=null;coresAbertas=false;
  $('lateral').hidePopover();modoDinamico();await guardarDefs({cores});
}
function pintarEscolhaDinamico(){
  $('pessoalMenu').setAttribute('aria-checked',String(pessoal));
  $('dinamicoMenu').setAttribute('aria-checked',String(dinamico));
  const caixa=$('pessoalCores');caixa.hidden=!(pessoal&&coresAbertas);$('pessoalNome').setAttribute('aria-expanded',String(!caixa.hidden));
  caixa.replaceChildren(...caixa.hidden?[]:[linhaDeCores('Principal','p',principais,true),linhaDeCores('Secundária','s',vivas,true),linhaDeCores('Detalhes','t',vivas,true),
    el('button',{type:'button',id:'guardarCores',textContent:'Guardar',onclick:guardarCores})]);
  const actual=pessoal?'p':dinamico?'1':escondidos.has('temas')?'0':'s';
  const opcao=(t,v)=>el('button',{type:'button',textContent:t,ariaPressed:String(actual===v),onclick:()=>escolherTema(v)});
  const tem=haCores();
  $('dinamico').replaceChildren(
    el('div',{className:'filtros',role:'group',ariaLabel:'Cores da app'},opcao('Cores da app','0'),opcao('Modo dinâmico','1'),opcao('Sazonal','s'),opcao('Personalizado','p')),
    el('small',{textContent:pessoal?'Escolhe as cores. O modo claro e o escuro continuam a funcionar.':actual==='s'?'Enfeita a app nas épocas festivas, como o Natal ou o Verão.':actual==='0'?'As cores de origem do FM HUB.'
      :equipamento()?'As cores vêm do equipamento principal do teu clube, incluindo o fundo claro ou escuro.':tem?'As cores vêm do emblema do teu clube, incluindo o fundo claro ou escuro.':'Falta o emblema do clube: toca no círculo para o escolher.'}),
    foraDeEpoca(),
    ...pessoal?[linhaDeCores('Principal','p',principais),linhaDeCores('Secundária','s',vivas),linhaDeCores('Detalhes','t',vivas)]:[],
    ...dinamico?[el('div',{className:'emblema-dinamico'},...trocaEmblema())]:[]);
}

/* ---------- A Caminhada: os miúdos da formação a caminho de lendas ---------- */
const escaloesJovens=['U-23','U-21','U-19','U-18'],idadeFormacao=21;
let gloria={recusados:false,todas:false},gloriaAberto='',gloriaVista='';
const marcarGloria=async(id,estado)=>{await gravar([],[],[],[{id:'g|'+id,tipo:'gloria',idJogador:id,estado,quando:Date.now()}]);await mostrar()};
// O save não diz quem saiu da formação: aceita-se quem está num escalão jovem ou fez a primeira época conhecida no nosso clube
function daFormacao(j,q){
  const idade=nEst(j.campos.Idade);if(!idade||idade>idadeFormacao)return'';
  const anos=q.linhas.filter(x=>anoDe(x.ano)),primeiro=Math.min(...anos.map(x=>anoDe(x.ano)));
  if(clubeBase&&anos.some(x=>anoDe(x.ano)===primeiro&&simples(x.equipa)===simples(clubeBase)))return'O primeiro clube dele é o teu.';
  const{g,duvida}=equipaDe(j); // uma equipa adivinhada só pela idade não conta
  return!duvida&&escaloesJovens.includes(g)?`Está na equipa ${g}.`:'';
}
// o patamar já alcançado e o que vem a seguir
function caminho(j){
  const q=conquistas(j),jogos=q.jogos,feitos=molduras.filter(m=>m[2]&&(jogos||0)>=m[2]),metal=feitos[0]?.[0]||'',seguinte=[...molduras].reverse().find(m=>m[2]>(jogos||0));
  return{q,jogos,metal,seguinte};
}
function ondeEsta(j){
  if(plantelAtual().some(x=>x.id===j.id))return{texto:equipaDe(j).g==='Loans'?'emprestado'+(j.campos.Clube&&j.campos.Clube!==clubeBase?' ('+j.campos.Clube+')':''):'no clube',saiu:false};
  const clube=sairam.get(j.id)?.clube||j.campos.Clube;
  return{texto:clube&&clube!==clubeBase?'agora no '+clube:'saiu do clube',saiu:true};
}
const sobre=j=>[j.campos['Posição'],nEst(j.campos.Idade)&&j.campos.Idade+' anos'].filter(Boolean).join(' · ');
const quemGloria=(j,detalhe)=>el('div',{className:'jogador-g'},retrato({...j,id:''},fotos.get(j.id)),el('span',{className:'quem'},el('strong',{textContent:curtoNome(j)}),el('small',{textContent:detalhe})));
// primeiro quem está mais perto do patamar seguinte; quem saiu fica no fim
function ordemGloria(){
  return[...seguidos].filter(x=>x[1]==='segue').map(x=>x[0]).filter(id=>pessoa(id)).map(id=>{const j=pessoa(id),c=caminho(j);return{j,perto:ondeEsta(j).saiu?-1:(c.jogos||0)/(c.seguinte?.[2]||molduras[0][2])}}).sort((a,b)=>b.perto-a.perto||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt'));
}
function sugestoesGloria(){
  const candidatos=plantelAtual().filter(j=>nEst(j.campos.Idade)&&nEst(j.campos.Idade)<=idadeFormacao&&seguidos.get(j.id)!=='segue').map(j=>{const q=conquistas(j);return{j,q,porque:daFormacao(j,q)}});
  const sugestoes=candidatos.filter(x=>x.porque&&seguidos.get(x.j.id)!=='nao').sort((a,b)=>(b.q.jogos||0)-(a.q.jogos||0)||nEst(a.j.campos.Idade)-nEst(b.j.campos.Idade));
  const recusados=candidatos.filter(x=>seguidos.get(x.j.id)==='nao'),outros=candidatos.filter(x=>!x.porque&&seguidos.get(x.j.id)!=='nao');
  const botao=(t,classe,f)=>el('button',{type:'button',className:classe,textContent:t,onclick:f});
  const sugestao=(x,recusado)=>el('li',{},quemGloria(x.j,[sobre(x.j),x.q.jogos>0&&x.q.jogos+' jogos'].filter(Boolean).join(' · ')),el('small',{textContent:x.porque}),
    el('div',{className:'accoes'},botao('Seguir','',()=>marcarGloria(x.j.id,'segue')),!recusado&&botao('Agora não','sec',()=>marcarGloria(x.j.id,'nao'))||''));
  const juntar=outros.length>0&&el('select',{ariaLabel:'Juntar outro jovem',onchange:e=>marcarGloria(e.target.value,'segue')},new Option('Falta alguém? Juntar outro jovem',''),...outros.map(x=>new Option(`${curtoNome(x.j)} (${x.j.campos.Idade} anos)`,x.j.id)));
  return(sugestoes.length||recusados.length||juntar)&&el('section',{},el('h2',{textContent:'Sugestões da formação'}),
      sugestoes.length?el('ul',{className:'lista-g'},...(gloria.todas?sugestoes:sugestoes.slice(0,3)).map(x=>sugestao(x))):vazio('Sem sugestões novas.'),
      !gloria.todas&&sugestoes.length>3&&botao(`Ver as ${sugestoes.length}`,'sec',()=>{gloria.todas=true;paginaGloria()})||'',
      recusados.length>0&&el('details',{open:gloria.recusados,ontoggle:e=>gloria.recusados=e.target.open},el('summary',{textContent:`Deixados de fora (${recusados.length})`}),el('ul',{className:'lista-g'},...recusados.map(x=>sugestao(x,true))))||'',
      juntar||'');
}
// A barra por cima do jogador: o nome com a cor da moldura, e as setas para os outros que segues
const abrirGloria=id=>location.replace('#gloria/'+encodeURIComponent(id));
function trocarGloria(passo){
  const ids=ordemGloria().map(x=>x.j.id),i=ids.indexOf(gloriaAberto),id=i<0?null:ids[i+passo];
  if(!id||!location.hash.startsWith('#gloria/')||location.hash==='#gloria/todos')return false;
  addEventListener('hashchange',()=>entrar($('vLegado'),passo),{once:true});abrirGloria(id);return true;
}
function barraTroca(j){
  const ids=ordemGloria().map(x=>x.j.id),i=ids.indexOf(j.id),{metal}=caminho(j);
  const seta=(passo,t,nome)=>el('button',{type:'button',textContent:t,ariaLabel:nome,disabled:!ids[i+passo],onclick:()=>trocarGloria(passo)});
  return el('nav',{className:'troca-g '+classeEstatuto(metal),ariaLabel:'Jogadores que segues'},seta(-1,'‹','Jogador anterior'),el('div',{},el('strong',{textContent:curtoNome(j)}),el('small',{textContent:`${i+1} de ${ids.length}`})),seta(1,'›','Jogador seguinte'));
}
/* A insígnia de cada patamar ganha enfeite à medida que sobe: aro (bronze), dois ramos (prata), coroa de louros (ouro) e coroa de louros com estrela (lenda) */
const folhasDe={prata:3,ouro:7,lenda:8};
// os metais até ao ouro têm o degradê das etiquetas; o roxo da lenda fica liso
const tonsDe={bronze:['#a5602f','#ecb790','#bf7444'],prata:['#98a2af','#f4f7fa','#b3bcc8'],ouro:['#a9802f','#f0dcaa','#c49a48']};
let enfeites=0;
// o certo é desenhado: o símbolo do teclado muda de aparelho para aparelho
Object.assign(icones,{certo:'M5 12.500l4.500 4.500L19 7.500',livro:'M12 6c-2-1.500-5-2-8-1v13c3-1 6-.500 8 1 2-1.500 5-2 8-1V5c-3-1-6-.500-8 1zM12 6v13',carta:'M5 3h14v14l-7 4-7-4zM12 7a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M8.500 15.500h7'});
function insigniaGloria(metal,aro=19,raio=21){
  const s=svg('svg',{viewBox:'0 0 56 56',class:'enfeite','aria-hidden':'true'});
  // as folhas sobem pelos dois lados, a partir de baixo, onde os ramos se cruzam
  const n=folhasDe[metal]||0,ponto=(graus,r)=>[28+r*Math.sin(graus*Math.PI/180),28+r*Math.cos(graus*Math.PI/180)].map(v=>+v.toFixed(2));
  const folha=(graus,r,roda,tam)=>{const[x,y]=ponto(graus,r);return svg('path',{d:'M0 0C2.6-2.6 2.8-6.200 0-9.500C-2.800-6.200-2.600-2.600 0 0Z',transform:`translate(${x} ${y}) rotate(${roda}) scale(${tam})`,class:'folha'})};
  if(tonsDe[metal]){
    const id='rg'+ ++enfeites;s.append(svg('defs',{},svg('linearGradient',{id,x1:0,y1:0,x2:1,y2:1},...tonsDe[metal].map((c,i)=>svg('stop',{offset:i/2,'stop-color':c})))));s.style.setProperty('--enche',`url(#${id})`);
  }
  if(metal==='bronze')s.append(svg('circle',{cx:28,cy:28,r:aro,class:'aro-g'}));
  if(n)for(const lado of[1,-1]){
    const fim=18+(n-1)*(metal==='prata'?19:21.500),[x0,y0]=ponto(0,raio),[x1,y1]=ponto(lado*fim,raio);
    s.append(svg('path',{d:`M${x0} ${y0}A${raio} ${raio} 0 0 ${lado>0?0:1} ${x1} ${y1}`,class:'ramo'}));
    for(let i=0;i<n;i++){
      const a=lado*(18+i*(metal==='prata'?19:21.500)),tam=1-i*.035,segue=lado*(90-Math.abs(a));// a direcção do ramo nesse ponto
      s.append(folha(a,raio+.5,segue+lado*32,tam));
      if(metal!=='prata')s.append(folha(a+lado*7,raio-.5,segue-lado*32,metal==='ouro'?tam:tam*.72));
    }
  }
  if(metal==='lenda')s.append(svg('path',{d:'M28 0l2.300 4.700 5.200.800-3.800 3.600.9 5.100L28 11.800l-4.600 2.400.9-5.100-3.800-3.600 5.200-.8z',class:'folha'}));
  return s;
}
// O nome que o jogador tem no clube, pelos jogos que já fez
const estatutos={'':'Novato',bronze:'Regular',prata:'Veterano',ouro:'Símbolo',lenda:'Lenda do Clube'};
const cantos=()=>el('span',{className:'cantos-g',ariaHidden:'true'},el('i'),el('i'),el('i'),el('i'));
const classeEstatuto=metal=>'cartao-g '+(metal?'e-'+metal+' m-'+metal:'e-novato');
const corGloria=m=>m==='ouro'?'var(--rg-ouro)':`var(--${m})`;
// um passo do caminho; o metal só entra nos que já foram alcançados
const passo=(feito,titulo,detalhe,{metal='',agora=false,seg='',extra}={})=>{const li=el('li',{className:[feito?'ok':agora?'ag':'pf',metal&&'m-'+metal].filter(Boolean).join(' ')},el('span',{className:'marca-g'},metal?insigniaGloria(metal):'',el('i',{ariaHidden:'true'},feito?icone('certo'):'')),el('div',{},el('strong',{textContent:titulo}),el('small',{textContent:detalhe}),extra||''));if(metal)li.dataset.metal=metal;if(seg){li.dataset.seg=seg;li.style.setProperty('--seg',corGloria(seg))}return li};
const marcosEstrada=[[0,'Estreia',''],...[...molduras].reverse().filter(m=>m[2]).map(([classe,nome,n])=>[n,estatutos[classe],classe])];
const irAoMapa=(j,classe,...filhos)=>el('a',{className:classe,href:'#gloria/'+encodeURIComponent(j.id),ariaLabel:nomeDe(j)},...filhos);
const faceG=j=>retrato({...j,id:''},fotos.get(j.id));
const jogosG=n=>n===null?'Sem jogos nos dados':n===1?'1 jogo':`${milhar(n)} jogos`;
// Quem está no clube e mais perto do patamar seguinte
function proximoPasso(lista){
  const x=lista.map(({j})=>({j,c:caminho(j)})).filter(x=>x.c.jogos>0&&x.c.seguinte&&!ondeEsta(x.j).saiu).sort((a,b)=>(a.c.seguinte[2]-a.c.jogos)-(b.c.seguinte[2]-b.c.jogos))[0];
  if(!x)return'';
  const[classe,,meta]=x.c.seguinte;
  return irAoMapa(x.j,'proximo-c m-'+(x.c.metal||classe),faceG(x.j),el('span',{},el('strong',{textContent:`Faltam ${meta-x.c.jogos} jogos a ${curtoNome(x.j)}`}),el('small',{textContent:`para chegar a ${estatutos[classe]} (${meta})`})));
}
/* A paisagem da estrada: peças desenhadas, sempre no lado mais largo para não taparem o caminho */
const pecasCampo={
  arvore:[30,42,'<rect x="13" y="28" width="4" height="12" fill="#6b4a32"/><circle cx="15" cy="17" r="13" fill="#46875c"/><circle cx="11" cy="13" r="5" fill="#5a9d6e"/>'],
  pinheiro:[28,42,'<rect x="12" y="32" width="4" height="9" fill="#6b4a32"/><path d="M14 0l11 20h-6l8 14H1l8-14H3z" fill="#357a60"/>'],
  pedras:[46,24,'<path d="M2 22l5-12 11-4 9 8 3 8z" fill="#8d99a6"/><path d="M7 10l11-4 2 6-8 3z" fill="#aab5c0"/><path d="M27 22l4-9 8-1 5 10z" fill="#77838f"/>'],
  tufos:[34,16,'<path d="M2 15l3-10 3 10 3-13 3 13M22 15l2-8 3 8 3-10 2 10" fill="none" stroke="#5a9d6e" stroke-width="2"/>'],
  lago:[96,62,'<path d="M8 30C6 12 30 4 52 8s42 6 40 24-24 26-46 24S10 48 8 30z" fill="#c9b48a"/><path d="M14 30C13 17 32 10 52 13s35 6 34 20-20 20-40 18S15 43 14 30z" fill="#3f86b5"/><path d="M30 26q7-4 14 0t14 0M40 39q6-4 12 0t12 0" fill="none" stroke="#a9d4ee" stroke-width="2"/>'],
  estadio:[104,58,'<path d="M8 30Q52 4 96 30v26H8z" fill="#48607f"/><path d="M16 34Q52 14 88 34v22H16z" fill="#2c3c57"/><rect x="28" y="42" width="48" height="14" fill="#4a9a62"/><path d="M10 30V7M94 30V7" stroke="#8fa0ba" stroke-width="3"/><rect x="3" y="1" width="14" height="8" rx="2" fill="#fbeaa8"/><rect x="87" y="1" width="14" height="8" rx="2" fill="#fbeaa8"/>']
};
function pecaCampo(nome,lado,recuo,y){
  const[w,h,desenho]=pecasCampo[nome],s=el('span',{className:'peca-c p-'+nome,ariaHidden:'true'});
  s.innerHTML=`<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${desenho}</svg>`;s.style.cssText=`${lado}:${recuo}px;top:${y}px`;return s;
}
// xEmY diz onde passa a estrada (em %) a cada altura
function paisagem(H,xEmY){
  const largo=y=>xEmY(y)>50?'left':'right';
  const l=[pecaCampo('estadio','left',8,66)];
  const ponto=(nome,y,recuo)=>{const h=pecasCampo[nome][1];l.push(pecaCampo(nome,largo(y+h/2),recuo,y))};
  const ordem=['arvore','pedras','pinheiro','arvore','lago','pinheiro','pedras','arvore'],recuos=[10,34,58,18];
  for(let y=150,i=0;y<H-80;y+=70,i++){const nome=ordem[i%ordem.length];ponto(nome,y,nome==='lago'?-22:recuos[i%recuos.length])}
  // as árvores a mais e a relva ficam entre as outras peças, mais afastadas da margem ou mais junto dela
  for(let y=180,i=0;y<H-60;y+=70,i++){
    // árvore só uma vez sim, outra não, e nunca em cima do lago
    if(i%2===0&&Math.abs((y-430+280)%560-280)>75)ponto(i%4?'pinheiro':'arvore',y,[82,6][i/2%2]);
    ponto('tufos',y+28,[20,64,44][i%3]);
  }
  for(const[recuo,y]of[[14,H-52],[58,H-78],[96,H-40]])l.push(pecaCampo('tufos','right',recuo,y));
  l.push(pecaCampo('arvore','right',22,H-124),pecaCampo('pinheiro','left',16,H-60));
  return l;
}
/* A estrada: cada troço vai de um marco ao seguinte; os jogadores ficam no troço dos jogos que têm */
function estradaC(lista){
  const com=lista.map(({j})=>({j,n:caminho(j).jogos,metal:caminho(j).metal})),andam=com.filter(x=>x.n>0).sort((a,b)=>a.n-b.n),espera=com.filter(x=>!(x.n>0));
  const margem=48,passoJ=46,xs=[50,76,24,76,50];
  const troços=marcosEstrada.map(([de],i)=>{const ate=marcosEstrada[i+1]?.[0]??Infinity;return andam.filter(x=>x.n>=de&&x.n<ate)});
  const altos=troços.slice(0,4).map(l=>Math.max(128,margem*2+(l.length-1)*passoJ));
  const acima=troços[4].length*passoJ,H=altos.reduce((a,b)=>a+b,0)+acima+64,y=[H-32];
  for(const h of altos)y.push(y.at(-1)-h);
  // a curva entre dois marcos e o x dela a uma altura dada
  const curva=(i,t,k)=>{const u=1-t,a=k==='x'?[xs[i],xs[i],xs[i+1],xs[i+1]]:[y[i],y[i]-altos[i]*.45,y[i+1]+altos[i]*.45,y[i+1]];return u*u*u*a[0]+3*u*u*t*a[1]+3*u*t*t*a[2]+t*t*t*a[3]};
  const xEm=(i,alvo)=>{let a=0,b=1;for(let k=0;k<20;k++){const m=(a+b)/2;curva(i,m,'y')>alvo?a=m:b=m}return curva(i,a,'x')};
  const lugares=[];
  troços.forEach((l,i)=>{
    if(!l.length)return;
    if(i===4){l.forEach((x,k)=>lugares.push({...x,x:xs[4],y:y[4]-passoJ*(k+1)+8}));return}
    const de=marcosEstrada[i][0],ate=marcosEstrada[i+1][0],alto=altos[i];
    // à altura dos jogos, mas sem tapar os marcos nem uns aos outros
    const d=l.map(x=>Math.min(alto-margem,Math.max(margem,alto*(x.n-de)/(ate-de))));
    for(let k=1;k<d.length;k++)d[k]=Math.max(d[k],d[k-1]+passoJ);
    for(let k=d.length-1;k>=0;k--)d[k]=Math.min(d[k],alto-margem-(d.length-1-k)*passoJ);
    l.forEach((x,k)=>lugares.push({...x,x:xEm(i,y[i]-d[k]),y:y[i]-d[k]}));
  });
  const d=altos.map((h,i)=>`M${xs[i]} ${y[i]}C${xs[i]} ${y[i]-h*.45} ${xs[i+1]} ${y[i+1]+h*.45} ${xs[i+1]} ${y[i+1]}`).join('')+(acima?`M50 ${y[4]}V${y[4]-acima}`:'');
  const xEmY=alvo=>{const i=altos.findIndex((h,k)=>alvo>=y[k+1]);return i<0||alvo>y[0]?50:xEm(i,alvo)};
  const fundo=svg('svg',{class:'via',viewBox:`0 0 100 ${H}`,preserveAspectRatio:'none','aria-hidden':'true'},svg('path',{d,class:'piso'}),svg('path',{d,class:'tracos'}));
  const marcos=marcosEstrada.map(([n,nome,classe],i)=>el('div',{className:'marco-c'+(classe?' m-'+classe:''),style:`left:${xs[i]}%;top:${y[i]}px`},n?el('b',{textContent:String(n)}):'',el('span',{textContent:nome})));
  const gente=lugares.map(x=>{const b=bolaC(x.j,x.metal,ondeEsta(x.j).saiu);b.style.cssText=`left:${x.x}%;top:${x.y}px`;return b});
  return el('div',{className:'caminhada-c'},el('div',{className:'estrada-c',style:`height:${H}px`},...paisagem(H,xEmY),fundo,...marcos,...gente),
    espera.length>0&&el('div',{className:'espera-c'},el('h3',{textContent:'Por estrear'}),...espera.map(x=>bolaC(x.j,'',false)))||'');
}
const iniciaisC=j=>{const p=nomeDe(j).split(/[\s.]+/).filter(Boolean);return((p[0]?.[0]||'')+(p.length>1?p.at(-1)[0]:'')).toUpperCase()};
const bolaC=(j,metal,fora)=>el('button',{type:'button',className:['bola-c',fora?'fora':'',metal?'m-'+metal:''].filter(Boolean).join(' '),ariaLabel:nomeDe(j),title:nomeDe(j),onclick:()=>abrirBola(j.id)},el('span',{textContent:iniciaisC(j)}));
function abrirBola(id){
  const j=pessoa(id),d=el('dialog',{className:'pergunta mostra ficha-c',ariaLabel:nomeDe(j)});
  d.append(cartaoC(j),el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}),
    el('button',{type:'button',textContent:'Ver a caminhada',onclick:()=>{d.close();abrirGloria(id)}})));
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();
}
// O retângulo do jogador: a moldura do estatuto, o nome e os números pelo clube
function cartaoC(j,...extra){
  const c=caminho(j),{q,jogos:n}=c,gr=areaDe(j)==='GR',onde=ondeEsta(j);
  const numeros=[[n,'Jogos'],gr?[q.semSofrer,'Sem sofrer']:[q.golosClube,'Golos'],!gr&&[q.assistClube,'Ast.'],[q.nota&&dec(q.nota),'Cl. média']].filter(x=>x&&x[0]!=null&&x[0]!==false);
  return el('section',{className:'topo-g '+classeEstatuto(c.metal)},el('div',{className:'jogador-g'},el('span',{className:'avatar-g'},faceG(j),c.metal?insigniaGloria(c.metal,21,c.metal==='ouro'?23:21):''),el('span',{className:'quem'},el('strong',{textContent:curtoNome(j)}),el('small',{textContent:[sobre(j),onde.texto].join(' · ')}),el('span',{className:'selo-g',textContent:estatutos[c.metal]}))),
    numeros.length>0&&el('div',{},el('div',{className:'sub',textContent:'Pelo clube'}),el('div',{className:'numeros-p'},...numeros.map(([v,t])=>el('div',{},el('b',{textContent:typeof v==='number'?milhar(v)+(q.falta?'+':''):v}),el('small',{textContent:t}))))),...extra,cantos());
}
/* As pistas: uma barra por jogador, até aos 600 */
function pistasC(lista){
  const meta=molduras[0][2],l=lista.map(({j})=>({j,c:caminho(j)})).sort((a,b)=>(b.c.jogos||0)-(a.c.jogos||0));
  return el('ul',{className:'pistas-c'},...l.map(({j,c})=>{
    const n=c.jogos,onde=ondeEsta(j),falta=c.seguinte&&!onde.saiu&&n!==null&&`faltam ${c.seguinte[2]-n} para ${estatutos[c.seguinte[0]]}`;
    return el('li',{},irAoMapa(j,c.metal?'m-'+c.metal:'',el('span',{className:'linha'},faceG(j),el('span',{className:'quem'},el('strong',{textContent:curtoNome(j)}),el('small',{textContent:[onde.texto,falta].filter(Boolean).join(' · ')})),el('b',{textContent:n===null?'–':milhar(n)+(c.q.falta?'+':'')})),
      el('span',{className:'barra-c',role:'progressbar',ariaValueNow:String(n||0),ariaValueMin:'0',ariaValueMax:String(meta),ariaLabel:`${n||0} de ${meta} jogos pelo clube`},el('i',{style:`width:${Math.min(100,(n||0)/meta*100)}%`}),
        ...molduras.filter(m=>m[2]).map(([classe,,v])=>el('s',{className:'m-'+classe+((n||0)>=v?' feito':''),style:`left:${Math.min(98,v/meta*100)}%`})))));
  }));
}
/* ---------- Momentos ---------- */
const momentosDe=j=>patamaresDe(conquistas(j));
function ultimoMomento(lista){
  const x=lista.flatMap(({j})=>momentosDe(j).map(m=>({j,m}))).sort((a,b)=>b.m.ano-a.m.ano||b.m.n-a.m.n)[0];
  if(!x)return'';
  return irAoMapa(x.j,'proximo-c ultimo m-'+x.m.classe,faceG(x.j),el('span',{},el('small',{textContent:'Último momento · '+epocaDoAno(x.m.ano)}),el('strong',{textContent:`${curtoNome(x.j)} chegou aos ${x.m.n} jogos`})));
}
const metaisImagem={bronze:['#a5602f','#ecb790','#7a4a22'],prata:['#98a2af','#f4f7fa','#7d8794'],ouro:['#a9802f','#f0dcaa','#8a6a2a'],lenda:['#7b52c7','#c9a8ff','#5a3a96']};
async function imagemMomento(j,m){
  const L=1080,A=1350,tela=Object.assign(document.createElement('canvas'),{width:L,height:A}),c=tela.getContext('2d'),tons=metaisImagem[m.classe],letra=getComputedStyle(document.body).fontFamily;
  c.fillStyle='#141c2b';c.fillRect(0,0,L,A);c.strokeStyle=tons[0];c.lineWidth=10;c.strokeRect(40,40,L-80,A-80);c.textAlign='center';
  const texto=(t,y,tam,cor,peso=700)=>{c.font=`${peso} ${tam}px ${letra}`;c.fillStyle=cor;c.fillText(traduzir(t),L/2,y,L-160)};
  texto('A Caminhada',150,40,'#9aa8bd');
  const g=c.createLinearGradient(250,200,830,520);tons.forEach((t,i)=>g.addColorStop(i/2,t));
  texto(String(m.n),500,360,g,900);texto(`jogos pelo ${clubeBase}`,590,52,'#fff');
  const foto=fotos.get(j.id)?.dados,img=foto&&await carregar(await recortar(foto)).catch(()=>null);
  c.save();c.beginPath();c.arc(L/2,830,170,0,7);c.fillStyle='#35455f';c.fill();c.clip();
  if(img){const e=Math.max(340/img.naturalWidth,340/img.naturalHeight);c.drawImage(img,L/2-img.naturalWidth*e/2,660,img.naturalWidth*e,img.naturalHeight*e)}
  else texto(nomeDe(j).split(' ').map(x=>x[0]).slice(0,2).join(''),870,120,'#fff');
  c.restore();c.beginPath();c.arc(L/2,830,170,0,7);c.strokeStyle=tons[1];c.lineWidth=10;c.stroke();
  texto(nomeDe(j),1110,72,'#fff',800);texto(`${estatutos[m.classe]} · ${epocaDoAno(m.ano)}`,1180,42,tons[1]);texto('FM HUB',1275,30,'#9aa8bd');
  return new Promise((ok,mau)=>tela.toBlob(b=>b?ok(b):mau(Error('imagem')),'image/png'));
}
function momentoC(j,m){
  const estado=el('small',{role:'status'});
  return el('div',{className:'momento-c m-'+m.classe},el('small',{textContent:'Momento · '+epocaDoAno(m.ano)}),el('b',{textContent:String(m.n)}),el('span',{textContent:`jogos pelo ${clubeBase}`}),el('strong',{textContent:estatutos[m.classe]}),
    el('button',{type:'button',textContent:'Partilhar',onclick:async()=>{try{estado.textContent=await entregarImagem(await imagemMomento(j,m),`momento-${m.n}-jogos.png`)}catch{estado.textContent='Não consegui criar a imagem.'}}}),estado);
}
/* ---------- O mapa de um jogador ---------- */
// Uma linha por época: o que fez no clube e, se saiu emprestado, onde
function epocasCaminhada(j){
  const q=conquistas(j),anos=new Map(),ano=a=>anos.get(a)||anos.set(a,{ano:a,casa:null,fora:[]}).get(a);
  for(const x of q.casa)if(anoDe(x.ano))ano(anoDe(x.ano)).casa=x;
  for(const x of q.linhas)if(anoDe(x.ano)&&x.jogos>0&&simples(x.equipa)!==simples(clubeBase))ano(anoDe(x.ano)).fora.push(x.equipa);
  const l=[...anos.values()].filter(x=>x.casa?.jogos>0||x.fora.length).sort((a,b)=>a.ano-b.ano);
  const estreia=l.find(x=>x.casa?.jogos>0),golo=l.find(x=>x.casa?.golos>0),melhor=[...l].sort((a,b)=>(b.casa?.jogos||0)-(a.casa?.jogos||0))[0],marcos=patamaresDe(q);
  return l.map(x=>{
    const jogos=x.casa?.jogos||0,passou=marcos.filter(m=>m.ano===x.ano);
    const titulo=x===estreia?'A estreia':passou.length?`Passa os ${passou.at(-1).n}`:x===golo?'O primeiro golo':x===melhor&&jogos>=20?'A época da afirmação':x.fora.length&&jogos<10?'Fora de casa':jogos>=20?'Na rotação':'À procura de minutos';
    return{...x,jogos,titulo,passou,trofeus:jogos?historia.filter(t=>t.tipo==='trofeu'&&anoDe(t.epoca)===x.ano):[]};
  });
}
const idadeNaCaminhada=(j,a)=>idadeNaEpoca(j,a)??(nEst(j.campos.Idade)&&ultimaData?nEst(j.campos.Idade)-(anoEpoca()-a):null);
function agoraC(j){
  const c=caminho(j),onde=ondeEsta(j),l=[],n=c.jogos;
  const linha=(t,v,feito)=>l.push(el('li',{className:feito?'feito':''},el('span',{textContent:t}),el('b',{textContent:v})));
  if(c.seguinte)linha(`Chegar aos ${c.seguinte[2]} jogos`,onde.saiu?'só se voltar':n===null?'sem dados':`${n} de ${c.seguinte[2]}`);
  const caps=parseInt(j.campos['Internacionalizações'])||0;
  linha('Jogar pela seleção A',caps?'feito':'por fazer',caps>0);
  const capitao=!!notas.get(j.id)?.capitao?.length||historia.some(f=>f.tipo==='final'&&f.capitao===j.id&&f.jogaram?.includes(j.id));
  linha('Ser capitão numa final',capitao?'feito':'por fazer',capitao);
  return el('section',{className:'agora-c'},el('h2',{textContent:'Agora'}),el('ul',{},...l));
}
function mapaC(j){
  const gr=areaDe(j)==='GR',l=epocasCaminhada(j),conta=(n,um,muitos)=>n===1?'1 '+um:`${n} ${muitos}`;
  if(!l.length)return el('section',{},el('h2',{textContent:'O caminho'}),vazio('Ainda não há épocas com jogos nos dados.'));
  const itens=l.flatMap(x=>{
    const idade=idadeNaCaminhada(j,x.ano),marco=x.passou.at(-1);
    const feitos=[conta(x.jogos,'jogo','jogos'),gr?x.casa?.semSofrer>0&&`${x.casa.semSofrer} sem sofrer`:x.casa?.golos>0&&conta(x.casa.golos,'golo','golos'),x.trofeus.length&&conta(x.trofeus.length,'troféu','troféus')].filter(Boolean).join(' · ');
    return[el('li',{className:marco?'m-'+marco.classe:''},el('i',{textContent:idade??''}),el('div',{},el('h3',{},el('span',{textContent:x.titulo}),el('small',{textContent:epocaDoAno(x.ano)})),el('p',{textContent:feitos}),x.fora.length>0&&el('p',{textContent:'Também no '+[...new Set(x.fora)].join(', ')})||'')),
      ...x.passou.map(m=>el('li',{className:'com-momento m-'+m.classe},el('i',{textContent:'★'}),momentoC(j,m)))];
  });
  const fim=estaRetirado(j)&&el('li',{className:'fim-c'},el('i',{textContent:'★'}),el('div',{},camisolaRetirada(j),el('strong',{textContent:'No Hall of Fame'})));
  return el('section',{},el('h2',{textContent:'O caminho'}),el('ol',{className:'mapa-c'},...itens,...fim?[fim]:[]));
}
function percursoGloria(j){
  const{q}=caminho(j),gr=areaDe(j)==='GR',campos=j.campos;
  // o resto do save: só o que os dados dizem
  const texto=selecao(campos['Internacionalizações'],campos.Golos)||prints.get(j.id)?.dados['Selecção']||'',caps=parseInt(campos['Internacionalizações'])||parseInt(texto)||0,semCaps=!caps&&!campos['Internacionalizações'];
  const golos=q.total,bolas=q.bolas;
  const save=[passo(caps>0,'Seleção A',caps?`${caps} ${caps===1?'internacionalização':'internacionalizações'}`:semCaps?'Sem dados da seleção':'Ainda por estrear'),
    passo(caps>=100,'100 internacionalizações',caps&&caps<100?'faltam '+(100-caps):''),
    !gr&&passo(golos>=200,'200 golos de carreira',golos==null?'Sem dados de carreira':golos>=200?golos+' golos':golos+' até agora'),
    passo(bolas.length>0,'Bola de Ouro',bolas.length?bolas.join(', '):'Ainda por ganhar')].filter(Boolean);
  save.forEach((li,i)=>{const p=save[i+1];if(p)li.style.setProperty('--prox',p.classList.contains('ok')?'var(--teal)':'var(--linha)')});
  const janela=el('div',{className:'janela-g',id:'maisJogador',popover:'auto'}),mais=el('button',{type:'button',className:'mais-g',ariaLabel:'Mais opções'});
  const opcao=(ic,t,f)=>el('button',{type:'button',onclick:()=>{janela.hidePopover();f()}},icone(ic),el('span',{textContent:t}));
  janela.append(opcao('livro','A história dele',()=>j.antigo?abrirCartao(j.id):location.hash='#j/'+encodeURIComponent(j.id)+'/carreira'),opcao('carta','Carta dele',()=>abrirCartao(j.id)));
  // abre por baixo do "+", encostada à direita dele
  mais.onclick=()=>{janela.togglePopover();const r=mais.getBoundingClientRect();janela.style.top=r.bottom+6+'px';janela.style.right=document.documentElement.clientWidth-r.right+'px'};
  return[barraTroca(j),
    cartaoC(j,mais,janela),
    agoraC(j),mapaC(j),
    el('section',{},el('h2',{textContent:'Lenda mundial'}),el('ol',{className:'caminho-g'},...save)),
    el('a',{className:'voltar-g',href:'#gloria',textContent:'‹ Voltar à estrada'}),
    el('button',{type:'button',className:'sec deixar-g',textContent:'Deixar de seguir',onclick:async()=>{await marcarGloria(j.id,'nao');location.replace('#gloria')}})];
}
let modoCaminhada='estrada';
function entradaC(){
  const lista=ordemGloria(),corpo=el('div',{className:'entrada-c'});
  const pintar=()=>corpo.replaceChildren(...[proximoPasso(lista),botoes([['estrada','Estrada'],['pistas','Pistas']],modoCaminhada,v=>{modoCaminhada=v;pintar()},'Como ver a caminhada'),
    modoCaminhada==='pistas'?pistasC(lista):estradaC(lista),ultimoMomento(lista)].filter(Boolean));
  if(lista.length)pintar();else corpo.append(vazio('Ainda não segues ninguém. Escolhe nas sugestões.'));
  return[el('header',{className:'titulo-c'},el('h2',{textContent:'A Caminhada'}),el('small',{textContent:[clubeBase,lista.length&&`${lista.length} que segues`].filter(Boolean).join(' · ')})),corpo,sugestoesGloria()];
}
// A entrada é a estrada com todos; tocar num jogador abre o mapa dele
function paginaGloria(){
  const m=location.hash.match(/^#gloria\/(.+)$/),pedido=m?decodeURIComponent(m[1]):'',id=ordemGloria().some(x=>x.j.id===pedido)?pedido:'';
  $('vLegado').replaceChildren(...(id?percursoGloria(pessoa(id)):entradaC()).filter(Boolean));
  if(id!==gloriaVista){gloriaVista=id;scrollTo(0,0)}
  gloriaAberto=id;
}

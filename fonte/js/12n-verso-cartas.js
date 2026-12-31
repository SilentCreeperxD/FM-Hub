/* ---------- Carta grande: o verso e o brilho ----------
   O verso diz porque é que a carta tem aquela moldura e aquela edição, só com o que os dados provam. */
// Cada símbolo explica-se numa caixa pequena, ao tocar ou ao passar o rato
function explicar(alvo,texto){
  const tirar=()=>alvo.closest('.verso-carta')?.querySelector('.v-dica')?.remove();
  const mostrar=()=>{
    const v=alvo.closest('.verso-carta');if(!v)return;tirar();
    const d=el('span',{className:'v-dica',role:'tooltip',textContent:texto});d.alvo=alvo;v.append(d);
    d.style.left=Math.max(4,Math.min(v.clientWidth-d.offsetWidth-4,alvo.offsetLeft+(alvo.offsetWidth-d.offsetWidth)/2))+'px';
    const cima=alvo.offsetTop-d.offsetHeight-4;d.style.top=(cima<4?alvo.offsetTop+alvo.offsetHeight+4:cima)+'px';
  };
  alvo.tabIndex=0;alvo.classList.add('v-explica');
  alvo.onpointerenter=e=>{if(e.pointerType==='mouse')mostrar()};
  alvo.onpointerleave=e=>{if(e.pointerType==='mouse')tirar()};
  alvo.onfocus=()=>{if(alvo.matches(':focus-visible'))mostrar()};alvo.onblur=tirar;
  // tocar no símbolo não vira a carta; um segundo toque fecha a caixa
  alvo.onclick=e=>{e.stopPropagation();const d=alvo.closest('.verso-carta')?.querySelector('.v-dica');if(d?.alvo===alvo&&e.pointerType!=='mouse')tirar();else mostrar()};
  return alvo;
}
const iconesVerso={
  bandeira:'<path d="M5 21V4M5 5c4-2.5 7 2.5 14 0v9c-7 2.5-10-2.5-14 0"/>',
  epocas:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  jogos:'<path d="M9 4 4 6.5 2.5 11l3.5 1.200V20h12v-7.800l3.500-1.200L20 6.500 15 4a3 3 0 0 1-6 0z"/>',
  golos:'<circle cx="12" cy="12" r="9"/><path d="m12 8 3.800 2.800-1.500 4.400H9.700l-1.500-4.400zM12 8V3.200M15.800 10.800l4.700-1.500M14.300 15.200l2.900 4M9.700 15.200l-2.900 4M8.200 10.800 3.500 9.300"/>',
  assist:'<path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 17l4-10 4 10M9.500 13.500h5"/>',
  semSofrer:'<path d="M12 3 4.500 6v6c0 4.500 3.200 7.500 7.500 9 4.300-1.500 7.500-4.500 7.500-9V6z"/>',
  nota:'<path d="m12 3 2.700 5.600 6.100.8-4.500 4.200 1.100 6L12 16.700 6.600 19.600l1.100-6-4.500-4.200 6.100-.8z"/>',
  liga:'<circle cx="12" cy="14.500" r="6"/><path d="M8.500 9.500 6 3h4l2 5 2-5h4l-2.500 6.500M12 12v5"/>',
  taca:'<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1.500 4.500 3.300 4.800M17 6h3c0 3-1.500 4.500-3.300 4.800M12 14v3M8 20h8M9.500 17h5"/>',
  cl:'<path d="M8 3h8c0 6-1 9.500-4 11-3-1.500-4-5-4-11zM8 5C3 4 3 11 9.500 12.500M16 5c5-1 5 6-1.500 7.500M12 14v4M7.500 21h9"/>',
  aniversario:'<path d="M4 20h16M5 20v-7h14v7M5 16c2.300 2 4.700-2 7 0s4.700-2 7 0M12 13V9M12 4v2"/>'
};
function iconeVerso(k){
  const s=el('span',{className:'v-ic',ariaHidden:'true'});
  s.innerHTML=`<svg viewBox="0 0 24 24">${iconesVerso[k]}</svg>`;return s;
}
// Um ícone com o seu número; o nome fica para quem passa o rato ou usa leitor de ecrã
const dadoVerso=(k,nome,v,clube=true)=>explicar(el('span',{className:'v-dado'},iconeVerso(k),el('b',{textContent:v}),el('small',{className:'so-leitor',textContent:nome})),nome+(clube?' no clube':''));
// A moldura em vigor: os jogos que pede e a época em que lá chegou
function medalhaMoldura(j,q){
  const atual=molduraDaCarta(j,q)||q.nivel[0],feito=moldurasExtra.find(x=>x[0]===atual);
  if(feito){const t=`Moldura ${feito[1]}: ${feito[2]}`;return explicar(el('span',{className:'v-medalha'},el('span',{className:'v-moldura',ariaHidden:'true',textContent:'★'}),el('small',{className:'so-leitor',textContent:t})),t)}
  const n=molduras.find(x=>x[0]===atual)[2],quando=patamaresDe(q).find(x=>x.n===n);
  const nome=(n?`Moldura dos ${n} jogos`:'Moldura normal')+(quando?`, ganha em ${epocaDoAno(quando.ano)}`:'');
  return explicar(el('span',{className:'v-medalha'},el('span',{className:'v-moldura'+(n?'':' sem'),ariaHidden:'true',textContent:n||''}),
    quando&&el('small',{className:'v-chip',textContent:epocaDoAno(quando.ano),ariaHidden:'true'}),el('small',{className:'so-leitor',textContent:nome})),nome);
}
// A edição: um desenho grande e, por baixo, o que a valeu em poucas letras
function medalhaEdicao(j,q){
  const id=j.id,especial=especialDaCarta(j),k=especial||(q.bolas.length&&notas.get(id)?.carta!=='nenhuma'?'bola':'');
  if(!k)return null;
  const ano=stampsDe(id).get(k),curto=a=>'’'+String(a).slice(-2);
  let desenho,chips=[],nome=nomesEspeciais[k]||'Bola de Ouro';
  if(k==='internacional'){
    const caps=internacionalizacoes(j),torneios=torneiosDe(id);
    desenho=bandeira(codigoPais(j))||iconeVerso('nota');desenho.title='';chips=torneios.map(t=>t.n+' '+curto(t.a));
    nome+=`: ${caps||0} internacionalizações, ${torneios.map(t=>t.n+' '+t.a).join(', ')}`;
  }else if(k==='goat'){const x=lugarGoat(j);desenho=el('b',{textContent:'#'+x.lugar});chips=[pts(x.pontos)];nome+=`: n.º ${x.lugar} da lista, ${pts(x.pontos)}`}
  else if(k==='bola'){desenho=iconeVerso('golos');chips=q.bolas.map(curto);nome+=' '+q.bolas.join(', ')}
  else if(k==='aniversario'){const m=nascimentoDe(j);desenho=iconeVerso(k);chips=[m[1]+'/'+m[2]];nome+=': faz anos hoje'}
  else if(k==='toty'){const a=Math.max(...totys().get(id).keys());desenho=iconeVerso('nota');chips=[epocaDoAno(a)];nome+=`: Equipa do Ano em ${epocaDoAno(a)}`}
  else if(edicoesDeEpoca.includes(k)){const a=edicoesDe(id).get(k)-1;desenho=iconeVerso(k==='garcom'?'assist':k==='marcador'?'golos':k==='veterano'?'epocas':'nota');chips=[epocaDoAno(a)];nome+=`: ${livroEdicoes.find(e=>e[0]===k)[1]}`}
  else{desenho=imagemStamp(k,ano,'');chips=[ano?epocaDoAno(ano-1):''];nome+=`: ${stampDe(k)[3]}`}
  return explicar(el('span',{className:'v-medalha'},el('span',{className:'v-selo v-'+k,ariaHidden:'true'},desenho),
    el('span',{className:'v-chips',ariaHidden:'true'},...chips.filter(Boolean).map(c=>el('small',{className:'v-chip',textContent:c}))),el('small',{className:'so-leitor',textContent:nome})),nome);
}
function versoDaCarta(j){
  const q=conquistas(j),gr=areaDe(j)==='GR',num=v=>v==null?'—':milhar(v)+(q.falta?'+':'');
  const jogou=new Set(q.casa.filter(x=>x.jogos>0).map(x=>anoDe(x.ano))),titulos=titulosDasEpocas();
  const ganhos=[['liga','Campeonatos'],['taca','Taças'],['cl','Ligas dos Campeões']].map(([k,nome])=>[k,nome,[...jogou].filter(a=>titulos.get(a)?.has(k)).length]).filter(x=>x[2]);
  // quanto já andou para a moldura seguinte
  const meta=q.jogos!=null&&q.seguinte&&explicar(el('span',{className:'v-meta'},
    el('i',{},el('i',{style:`width:${Math.floor(q.jogos/q.seguinte[2]*100)}%`})),el('b',{textContent:q.seguinte[2]})),`${q.jogos} de ${q.seguinte[2]} jogos para a moldura seguinte`);
  return el('div',{className:'verso-carta'},
    el('strong',{textContent:curtoNome(j)}),
    el('span',{className:'v-medalhas'},medalhaEdicao(j,q),medalhaMoldura(j,q)),meta,
    el('span',{className:'v-dados'},dadoVerso('epocas','Épocas',q.epocas==null?'—':String(q.epocas)),dadoVerso('jogos','Jogos',num(q.jogos)),
      gr?dadoVerso('semSofrer','Jogos sem sofrer',num(q.semSofrer)):dadoVerso('golos','Golos',num(q.golosClube)),!gr&&dadoVerso('assist','Assistências',num(q.assistClube)),
      dadoVerso('nota','Classificação média',q.nota?dec(q.nota):'—'),
      internacionalizacoes(j)>0&&dadoVerso('bandeira','Internacionalizações',String(internacionalizacoes(j)),false)),
    ganhos.length>0&&el('span',{className:'v-titulos'},...ganhos.map(([k,nome,n])=>dadoVerso(k,nome,'×'+n,false))));
}
// A frente e o verso, com a inclinação e o brilho que seguem o dedo ou o rato
function virarCarta(carta,j,d){
  const verso=versoDaCarta(j),frente=el('div',{className:'face frente'},carta),costas=el('div',{className:'face costas'},verso);
  // o foil é só das edições mais raras
  const brilha=carta.matches('.esp-toty,.esp-goat,.bola');
  if(brilha)for(const f of[frente,costas])f.append(el('i',{className:'brilho-c',ariaHidden:'true'}));
  // o verso e o brilho têm a forma da frente
  const forma=Object.keys(formasCarta).find(k=>carta.classList.contains('forma-'+k));
  if(forma){
    for(const x of[verso,...[frente,costas].map(f=>f.querySelector(':scope>.brilho-c')).filter(Boolean)])x.style.clipPath=recorteForma(formasCarta[forma]);
    const aro=el('i',{className:'aro-verso',ariaHidden:'true'});aro.style.clipPath=recorteForma(formasCarta[forma],2);
    costas.classList.add('forma','forma-'+forma);costas.append(aro);
  }
  const gira=el('div',{className:'gira'},frente,costas),caixa=el('div',{className:'carta-3d',title:'Tocar para virar'},el('div',{className:'inclina'},gira));
  const virar=sim=>{
    // o verso leva as cores que a carta tem neste momento
    for(const v of['--m','--liga','--base'])costas.style.setProperty(v,getComputedStyle(carta).getPropertyValue(v));
    d.dataset.virada=sim?'sim':'';verso.querySelector('.v-dica')?.remove();gira.classList.toggle('virada',sim);frente.inert=sim;costas.inert=!sim;
  };
  costas.inert=true;if(d.dataset.virada)requestAnimationFrame(()=>virar(true));
  let inicio=null,arrastou=false;
  const seguir=e=>{
    const r=caixa.getBoundingClientRect(),x=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y=Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));
    if(inicio&&Math.hypot(e.clientX-inicio[0],e.clientY-inicio[1])>10)arrastou=true;
    caixa.classList.add('a-seguir');
    for(const[n,v]of[['--px',x*100+'%'],['--py',y*100+'%'],['--ry',(x-.5)*14+'deg'],['--rx',(.5-y)*10+'deg']])caixa.style.setProperty(n,v);
  };
  const largar=()=>{inicio=null;caixa.classList.remove('a-seguir');for(const n of['--rx','--ry','--px','--py'])caixa.style.removeProperty(n)};
  caixa.onpointerdown=e=>{inicio=[e.clientX,e.clientY];arrastou=false;seguir(e)};
  caixa.onpointermove=e=>{if(e.pointerType==='mouse'||inicio)seguir(e)};
  caixa.onpointerup=e=>{inicio=null;if(e.pointerType!=='mouse')largar()};
  caixa.onpointerleave=caixa.onpointercancel=largar;
  caixa.onclick=e=>{
    if(arrastou||e.target.closest('.stamps-c img'))return;
    // com uma explicação aberta, o toque fora só a fecha
    const dica=verso.querySelector('.v-dica');if(dica){dica.remove();if(e.pointerType!=='mouse')return}
    virar(!d.dataset.virada);
  };
  return{caixa,virar:()=>virar(!d.dataset.virada)};
}

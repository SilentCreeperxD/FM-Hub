/* ---------- Recordes em ícones e Hall of Fame de camisolas retiradas ---------- */
const iconesRecorde={
  jogos:()=>iconesVerso.jogos,golos:()=>iconesVerso.golos,
  assist:()=>'<path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 17l4-10 4 10M9.500 13.500h5"/>',
  semSofrer:()=>iconesVerso.golos+'<path d="M4.9 4.9l14.2 14.2" stroke-width="3"/>', // a bola dos golos, cortada
  titulos:()=>iconesVerso.taca,nota:()=>iconesVerso.nota,mec:()=>iconesVerso.liga
};
function iconeRecorde(k){
  const s=el('span',{className:'rec-ic',ariaHidden:'true'});
  s.innerHTML=`<svg viewBox="0 0 24 24">${iconesRecorde[k]()}</svg>`;return s;
}
const jogosMinimos=10; // para a melhor nota de uma época
const comJogos=()=>deSempre().map(j=>({j,q:conquistas(j)})).filter(x=>x.q.jogos>0||prints.get(x.j.id)?.carreira?.length||prints.get(x.j.id)?.carreiraTotal);
// Títulos ganhos com o jogador a jogar pelo clube nessa época
function titulosPorJogador(){
  const porEpoca=new Map(),m=new Map();
  for(const{j,q}of comJogos())for(const c of q.casa)if(c.jogos>0&&anoDe(c.ano))(porEpoca.get(anoDe(c.ano))||porEpoca.set(anoDe(c.ano),new Set()).get(anoDe(c.ano))).add(j.id);
  for(const t of historia.filter(x=>x.tipo==='trofeu'))for(const id of porEpoca.get(anoDe(t.epoca))||[])m.set(id,(m.get(id)||0)+1);
  return m;
}
const categoriasRecorde={
  c:[['jogos','Mais jogos',x=>x.q.jogos],['golos','Mais golos',x=>x.q.golosClube],['assist','Mais assistências',x=>x.q.assistClube],['semSofrer','Mais jogos sem sofrer',x=>areaDe(x.j)==='GR'?x.q.semSofrer:0],['titulos','Mais títulos',(x,t)=>t.get(x.j.id)],['mec','Mais vezes homem do jogo',x=>x.q.casa.reduce((a,c)=>a+(c.mec||0),0)]],
  e:[['jogos','Mais jogos',x=>x.c.jogos],['golos','Mais golos',x=>x.c.golos],['assist','Mais assistências',x=>x.c.assist],['semSofrer','Mais jogos sem sofrer',x=>areaDe(x.j)==='GR'?x.c.semSofrer:0],['nota','Melhor nota média',x=>x.c.contaNota||x.c.jogos>=jogosMinimos?x.c.nota:0],['mec','Mais vezes homem do jogo',x=>x.c.mec]],
  t:[['jogos','Mais jogos',x=>prints.get(x.j.id)?.carreiraTotal?.jogos],['golos','Mais golos',x=>prints.get(x.j.id)?.carreiraTotal?.golos],['assist','Mais assistências',x=>prints.get(x.j.id)?.carreiraTotal?.assist]]
};
// Uma linha por jogador e época: a do save e, nas épocas que ele não traz, a das exportações (só a equipa A)
function linhasDeEpoca(){
  const l=comJogos().flatMap(x=>x.q.casa.filter(c=>c.jogos>0&&anoDe(c.ano)).map(c=>({...x,c}))),ha=new Set(l.map(x=>x.j.id+'|'+anoDe(x.c.ano)));
  for(const ep of epocasComDados())for(const x of linhasEpoca(ep)){
    const j=pessoa(x.id),v=k=>valorRank(metrica[k],x.campos)||0;
    if(!j||equipaDe(x).g!=='Equipa A'||ha.has(x.id+'|'+anoDe(ep)))continue;
    l.push({j,q:conquistas(j),c:{ano:ep,jogos:v('jogos'),golos:v('golos'),assist:v('assist'),nota:v('nota'),mec:v('mec'),contaNota:true}});
  }
  return l;
}
function rankingRecorde(modo,f){
  const t=titulosPorJogador(),l=modo==='e'?linhasDeEpoca():comJogos();
  return l.map(x=>({...x,n:f(x,t)||0})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt'));
}
const valorRecorde=(k,n)=>k==='nota'?dec(n):milhar(n);
const notaRecorde=(modo,x)=>modo==='e'?epocaDoAno(anoDe(x.c.ano)):[anosNoClube(x.q),modo==='c'&&x.q.falta&&'faltam linhas',modo==='c'&&x.q.soLiga&&'só liga'].filter(Boolean).join(' · ');
const anosNoClube=q=>q.anos.length?(q.anos.length>1?`${String(q.anos[0])}–${String(q.anos.at(-1)+1).slice(2)}`:epocaDoAno(q.anos[0])):'';
// Marcas de futebolistas reais, só como texto: quem, quando e quanto. `e` numa época, `c` num só clube, `t` na carreira (com seleção).
// Contam todas as competições; as assistências de uma época só há de confiança no campeonato e dizem-no. Confirmadas a 1/1/2027.
const marcasReais={
  e:{golos:[['Messi','2011/12',73],['Gerd Müller','1972/73',67],['Cristiano Ronaldo','2014/15',61]],
    assist:[['Messi','2019/20, só liga',21],['Thomas Müller','2019/20, só liga',21]],
    semSofrer:[['Čech','2004/05',28]]},
  c:{golos:[['Messi','Barcelona',672],['Pelé','Santos',643],['Cristiano Ronaldo','Real Madrid',450]],
    jogos:[['Rogério Ceni','São Paulo',1197],['Giggs','Manchester United',963],['Maldini','Milan',902]],
    semSofrer:[['Buffon','Juventus',300]],
    titulos:[['Messi','Barcelona',35]]},
  t:{golos:[['Cristiano Ronaldo','até 12/2026',992],['Messi','até 12/2026',937],['Pelé','1956–1977',775]],
    jogos:[['Fábio','até 12/2026',1461],['Shilton','1966–1997',1387],['Cristiano Ronaldo','até 12/2026',1354]]}
};
// O teu melhor no meio das marcas reais, pela ordem dos números
function comparacaoReal(modo,k,melhor){
  const reais=marcasReais[modo]?.[k];if(!reais||!melhor)return'';
  const linhas=[...reais.map(([quem,quando,n])=>({quem,quando,n})),{quem:curtoNome(melhor.j),quando:[notaRecorde(modo,melhor),modo==='t'&&'só liga'].filter(Boolean).join(' · '),n:melhor.n,meu:true}].sort((a,b)=>b.n-a.n||(b.meu?1:0)-(a.meu?1:0));
  return el('section',{className:'reais'},el('h3',{textContent:'Contra a história'}),el('ul',{},...linhas.map(x=>el('li',{className:x.meu?'meu':''},el('span',{},el('strong',{textContent:x.quem}),el('small',{textContent:x.quando})),el('b',{textContent:valorRecorde(k,x.n)})))));
}
function abrirTop5(modo,[k,titulo,f]){
  const l=rankingRecorde(modo,f).slice(0,5),meus=new Set(plantelAtual().map(j=>j.id)),d=el('dialog',{className:'pergunta mostra top5',ariaLabel:titulo});
  d.append(iconeRecorde(k),el('h2',{textContent:titulo}),el('ol',{},...l.map(x=>{
    const pos=1+l.filter(y=>y.n>x.n).length;
    return el('li',{className:'p'+pos},el('span',{className:'ord',textContent:pos+'.º'}),retrato(x.j,fotos.get(x.j.id)),
      el('span',{className:'tq'},el('strong',{textContent:curtoNome(x.j)}),el('small',{textContent:notaRecorde(modo,x)}),el('i',{style:`width:${Math.round(x.n/l[0].n*100)}%`})),
      meus.has(x.j.id)&&el('em',{className:'vivo',title:'Ainda no plantel',ariaLabel:'Ainda no plantel'}),el('b',{textContent:(modo==='c'&&x.q.falta?'+':'')+valorRecorde(k,x.n)}));
  })),comparacaoReal(modo,k,l[0]),el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()})));
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();
}
let modoRecordes='c';
function seccaoRecordes(){
  const s=el('section',{className:'recordes-i'});
  const pintar=()=>{
    const meus=new Set(plantelAtual().map(j=>j.id)),agora=ultimaData?anoDe(epocaDe(ultimaData)):0;
    const quadros=categoriasRecorde[modoRecordes].map(cat=>{
      const[k,titulo,f]=cat,l=rankingRecorde(modoRecordes,f);if(!l.length)return null;
      const a=l[0],daqui=x=>meus.has(x.j.id)&&(modoRecordes!=='e'||anoDe(x.c.ano)===agora),vivo=daqui(a);
      const iguais=l.filter(x=>x!==a&&x.n===a.n).length;
      return el('button',{type:'button',className:'quadro-r',onclick:()=>abrirTop5(modoRecordes,cat),ariaLabel:`${titulo}: ${nomeDe(a.j)}, ${valorRecorde(k,a.n)}. Ver os 5 primeiros`,title:titulo},
        vivo&&el('em',{className:'vivo'}),modoRecordes==='e'&&el('small',{className:'ano',textContent:epocaDoAno(anoDe(a.c.ano))}),iconeRecorde(k),el('b',{textContent:valorRecorde(k,a.n)}),
        el('span',{className:'dono'},retrato({...a.j,id:''},fotos.get(a.j.id)),el('span',{textContent:nomePeca(a.j)+(iguais?` +${iguais}`:'')})));
    }).filter(Boolean);
    s.replaceChildren(el('h2',{textContent:'Recordes'}),botoes([['c','No clube'],['e','Numa época'],['t','Carreira toda']],modoRecordes,v=>{modoRecordes=v;pintar()},'Que recordes ver'),
      quadros.length?el('div',{className:'quadros-r'},...quadros):vazio('Ainda não há dados.'));
  };
  pintar();return s;
}

/* ---------- Épocas contra a história ---------- */
// Os melhores campeonatos de sempre em cada liga: clube, época, total e jornadas. Confirmados a 1/1/2027
const epocasReais={
  POR:{pontos:[['Porto','2021/22',91,34],['Sporting','2023/24',90,34]],v:[['Porto','2021/22',29,34],['Sporting','2023/24',29,34]],gm:[['Sporting','1946/47',123,26]]},
  ENG:{pontos:[['Manchester City','2017/18',100,38]],v:[['Manchester City','2017/18',32,38]],gm:[['Manchester City','2017/18',106,38]]},
  ESP:{pontos:[['Real Madrid','2011/12',100,38],['Barcelona','2012/13',100,38]],v:[['Real Madrid','2011/12',32,38],['Barcelona','2012/13',32,38]],gm:[['Real Madrid','2011/12',121,38]]},
  ITA:{pontos:[['Juventus','2013/14',102,38]],v:[['Juventus','2013/14',33,38]]},
  GER:{pontos:[['Bayern','2012/13',91,34]],v:[['Bayern','2012/13',29,34]],gm:[['Bayern','2025/26',122,34]]},
  FRA:{pontos:[['PSG','2015/16',96,38]],v:[['PSG','2015/16',30,38]]}
};
// só a primeira divisão: o nome inteiro, para a Serie A do Brasil ou a Bundesliga da Áustria não passarem por estas
const ligasReais=[['POR',/^(primeira liga( portuguesa)?|liga portugal( bwin| betclic)?)$/],['ENG',/^(english )?premier (league|division)$/],
  ['ESP',/^(la ?liga( santander| ea sports)?|spanish first division)$/],['ITA',/^(italian )?serie a( tim| enilive)?$/],['GER',/^bundesliga$/],['FRA',/^ligue 1( uber eats| mcdonald'?s)?$/]];
const ligaReal=nome=>ligasReais.find(x=>x[1].test(simples(nome)))?.[0];
const invenciveis=[['Arsenal','2003/04'],['Porto','2010/11'],['Leverkusen','2023/24']];
// Campeonato, taça e Liga dos Campeões na mesma época
const tripletesReais=[['Celtic','1966/67'],['Ajax','1971/72'],['PSV','1987/88'],['Manchester United','1998/99'],['Barcelona','2008/09'],['Inter','2009/10'],['Bayern','2012/13'],['Barcelona','2014/15'],['Bayern','2019/20'],['Manchester City','2022/23'],['PSG','2024/25']];
// A tua melhor época de cada liga no meio das marcas, pela média por jogo (as ligas têm jornadas diferentes)
function quadrosDeEpocas(){
  const minhas=historia.filter(x=>x.tipo==='epoca'&&!x.apagado&&x.tabela?.jogos>0&&ligaReal(x.nome)),l=[];
  for(const pais of new Set([...minhas].sort((a,b)=>b.epoca.localeCompare(a.epoca)).map(x=>ligaReal(x.nome))))for(const[k,titulo]of[['pontos','Pontos'],['v','Vitórias'],['gm','Golos']]){
    const reais=epocasReais[pais][k],meu=minhas.filter(x=>ligaReal(x.nome)===pais&&x.tabela[k]>0).sort((a,b)=>b.tabela[k]/b.tabela.jogos-a.tabela[k]/a.tabela.jogos||b.tabela[k]-a.tabela[k])[0];
    if(!reais||!meu)continue;
    const linhas=[...reais.map(([quem,epoca,n,jogos])=>({quem,epoca,n,jogos})),{quem:clubeBase||'O teu clube',epoca:meu.epoca,n:meu.tabela[k],jogos:meu.tabela.jogos,meu:true}]
      .sort((a,b)=>b.n/b.jogos-a.n/a.jogos||(b.meu?1:0)-(a.meu?1:0));
    l.push({titulo,liga:liga(meu.nome),linhas});
  }
  return l;
}
function epocasContraHistoria(){
  const quadros=quadrosDeEpocas(),titulos=titulosDasEpocas();
  const semDerrotas=historia.filter(x=>x.tipo==='epoca'&&!x.apagado&&x.tabela?.d===0&&x.tabela.jogos>=20).map(x=>x.epoca);
  const triplas=[...titulos].filter(([,t])=>t.has('liga')&&t.has('taca')&&t.has('cl')).map(([a])=>epocaDoAno(a));
  if(!quadros.length&&!semDerrotas.length&&!triplas.length)return null;
  const linha=(quem,quando,valor,meu)=>el('li',{className:meu?'meu':''},el('span',{},el('strong',{textContent:quem}),el('small',{textContent:quando})),el('b',{textContent:valor}));
  const mitica=(titulo,minhas,reais)=>minhas.length>0&&el('div',{className:'reais'},el('h3',{textContent:titulo}),el('ul',{},
    ...[...new Set(minhas)].map(e=>linha(clubeBase||'O teu clube',e,'★',true)),...reais.map(([quem,quando])=>linha(quem,quando,'★'))));
  return el('section',{className:'epocas-reais'},el('h2',{textContent:'Épocas contra a história'}),
    ...quadros.map(q=>el('div',{className:'reais'},el('h3',{},el('span',{textContent:q.titulo}),' · ',el('span',{textContent:q.liga})),el('ul',{},
      ...q.linhas.map(x=>linha(x.quem,`${x.epoca} · ${dec(x.n/x.jogos)} por jogo`,milhar(x.n),x.meu))))),
    ...[mitica('Sem derrotas',semDerrotas,invenciveis),mitica('Triplete',triplas,tripletesReais)].filter(Boolean),
    quadros.length>0&&vazio('Campeonatos reais até 2025/26, ordenados pela média por jogo.'));
}

/* Hall of Fame: quem o fez por merecer entra quando se retira */
const jogosOuro=()=>molduras.find(x=>x[0]==='ouro')[2];
const jogosComTitulos=200,titulosNoHof=15;
// A marca à mão manda; sem ela, o que o Sync vier a ler. Quem está no plantel não está retirado
function estaRetirado(j){
  if(plantelAtual().some(x=>x.id===j.id))return false;
  const m=notas.get(j.id)?.retirado,quando=retiradas.get(j.id);
  return m??!!(quando&&quando<=ultimaData); // o save pode trazer só o anúncio, com a data ainda por chegar
}
function motivosHof(j,q=conquistas(j),titulos=titulosPorJogador()){
  const l=[],t=titulos.get(j.id)||0;
  if(q.jogos>=jogosOuro())l.push(`${milhar(q.jogos)} jogos pelo clube`);
  else if(q.jogos>=jogosComTitulos&&t>=titulosNoHof)l.push(`${milhar(q.jogos)} jogos e ${t} títulos`);
  if(q.bolas.length)l.push('Bola de Ouro');
  if(notas.get(j.id)?.hof)l.push('Escolha tua');
  return l;
}
// O número que usava: o escrito à mão, ou o da última importação que o trouxe
function numeroDe(j){
  return notas.get(j.id)?.camisola??[...printsTodos].filter(p=>p.id===j.id&&p.camisola).sort((a,b)=>a.data.localeCompare(b.data)).at(-1)?.camisola??null;
}
// As cores do clube: as do tema escolhido ou as do emblema; sem nada disso, as da app
function coresCamisola(){
  const c=coresDaqui(),um=escolhida(principais,c.p).hex,dois=escolhida(vivas,c.s).hex;
  const sobre=contraste(um,dois)>=3?dois:contraste(um,'#ffffff')>=contraste(um,'#14181f')?'#ffffff':'#14181f';
  return{um,dois,sobre};
}
function camisolaRetirada(j,cores=coresCamisola()){
  const nome=separarNome(nomeDe(j)).nome.split(' ').at(-1).toUpperCase(),n=numeroDe(j),s=el('span',{className:'camisola-r'});
  s.innerHTML=`<svg viewBox="0 0 100 104" aria-hidden="true"><path class="c-um" d="M32 8 8 20 2 44l18 7 3-9v56h54V42l3 9 18-7-6-24L68 8c-3 8-10 11-18 11S35 16 32 8z"/><path class="c-gola" d="M32 8c3 8 10 11 18 11s15-3 18-11"/><text class="c-nome" x="50" y="38"></text><text class="c-num" x="50" y="78"></text></svg>`;
  const t=s.querySelectorAll('text');t[0].textContent=nome.slice(0,12);if(nome.length>8)t[0].style.fontSize='7.5px';t[1].textContent=n??'';
  s.style.cssText=`--um:${cores.um};--dois:${cores.dois};--sobre:${cores.sobre}`;return s;
}
// Sem cores escolhidas, o emblema pode ainda não ter sido lido (o modo dinâmico pode estar desligado)
async function lerCoresDoEmblema(){
  const url=fotos.get(idEmblema)?.dados;
  if(defs.cores||!url||emblemaLido.url===url)return false;
  try{emblemaLido={url,cores:coresDosPixeis(await pixeisDe(url),96)};return true}catch{return false}
}
async function marcarNota(id,mudar){
  const n={...notas.get(id),id,texto:notas.get(id)?.texto||'',...mudar,quando:Date.now()};
  try{await gravar([],[],[n]);notas.set(id,n)}catch(e){document.querySelector('dialog[open]:last-of-type')?.append(el('small',{role:'alert',textContent:dizer(e,'Não consegui guardar.')}));return false}
  return true;
}
const retirouSeTalvez=j=>{if(!ultimaData)return false;const i=idadeNaEpoca(j,anoDe(epocaDe(ultimaData)));return notas.get(j.id)?.retirado==null&&!(j.campos.Clube||'').trim()&&i>=33};
function abrirCamisola(id){
  const j=pessoa(id),q=conquistas(j),plantel=plantelAtual().some(x=>x.id===id),d=el('dialog',{className:'pergunta mostra camisola-d',ariaLabel:'Camisola de '+nomeDe(j)});
  const pintar=()=>{
    const ret=estaRetirado(j),motivos=motivosHof(j,q),num=el('input',{type:'number',min:'1',max:'99',value:numeroDe(j)??'',ariaLabel:'Número da camisola'});
    num.onchange=async()=>{const n=num.value===''?null:Math.round(+num.value);if(n!==null&&!(n>=1&&n<=99))return;if(await marcarNota(id,{camisola:n??undefined})){pintar();repintarHof()}};
    d.replaceChildren(...[camisolaRetirada(j),el('h2',{textContent:nomeDe(j)}),el('small',{textContent:[anosNoClube(q),q.jogos===1?'1 jogo':`${milhar(q.jogos||0)} jogos`].filter(Boolean).join(' · ')}),
      motivos.length&&el('ul',{className:'motivos'},...motivos.map(t=>el('li',{textContent:t}))),
      el('label',{className:'numero-c'},el('span',{textContent:'Número'}),num),
      !plantel&&!ret&&retirouSeTalvez(j)&&el('small',{textContent:'Está sem clube e já passou dos 33: retirou-se?'}),
      el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}),el('button',{type:'button',className:'sec',textContent:'Ver carta',onclick:()=>abrirCartao(id,true)}),
        !plantel&&el('button',{type:'button',textContent:ret?'Ainda joga':'Retirou-se',onclick:async()=>{if(await marcarNota(id,{retirado:!ret})){pintar();repintarHof()}}})),
      notas.get(id)?.hof&&el('button',{type:'button',className:'sec',textContent:'Tirar dos candidatos',onclick:async()=>{if(await marcarNota(id,{hof:false})){repintarHof();d.close()}}})].filter(Boolean));
  };
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};pintar();document.body.append(d);d.showModal();
}
const repintarHof=()=>{const s=$('vLegado').querySelector('.hof');if(s)s.replaceWith(hallOfFame()||'')};
function escolherCandidato(ja){
  const l=deSempre().map(j=>({j,q:conquistas(j)})).filter(x=>x.q.jogos>0&&!ja.has(x.j.id)).sort((a,b)=>b.q.jogos-a.q.jogos);
  const d=el('dialog',{className:'pergunta mostra',ariaLabel:'Escolher candidato'}),s=el('select',{ariaLabel:'Jogador'},...l.map(x=>new Option(`${nomeDe(x.j)} · ${x.q.jogos} jogos`,x.j.id)));
  d.append(el('h2',{textContent:'Escolher candidato'}),l.length?s:vazio('Não há mais ninguém para escolher.'),el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}),
    l.length&&el('button',{type:'button',textContent:'Juntar',onclick:async()=>{if(await marcarNota(s.value,{hof:true})){d.close();repintarHof()}}})));
  d.onclose=()=>d.remove();document.body.append(d);d.showModal();
}
function hallOfFame(){
  const titulos=titulosPorJogador(),todos=deSempre().map(j=>({j,q:conquistas(j)})).filter(x=>motivosHof(x.j,x.q,titulos).length).sort((a,b)=>b.q.jogos-a.q.jogos||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt'));
  if(!deSempre().some(j=>conquistas(j).jogos>0))return null;
  const dentro=todos.filter(x=>estaRetirado(x.j)),fora=todos.filter(x=>!estaRetirado(x.j)),cores=coresCamisola();
  const peca=({j,q})=>el('button',{type:'button',className:'cabide',ariaLabel:`Camisola de ${nomeDe(j)}`,onclick:()=>abrirCamisola(j.id)},camisolaRetirada(j,cores),
    el('small',{className:'placa-c',textContent:anosNoClube(q)}),retirouSeTalvez(j)&&el('em',{textContent:'?',title:'Retirou-se?'}));
  const s=el('section',{className:'hof'},
    // a parede de honra está sempre acesa: sem ninguém, há um lugar à espera
    el('div',{className:'parede'},el('span',{className:'foco-p',ariaHidden:'true'}),el('p',{className:'titulo-p',role:'heading',ariaLevel:'2',textContent:'★ Hall of Fame ★'}),
      el('div',{className:'balneario'},...dentro.length?dentro.map(peca):[el('div',{className:'cabide vaga-h',role:'img',ariaLabel:'Ainda ninguém entrou'},el('span',{className:'camisola-r',ariaHidden:'true',textContent:'?'}))]),
      !dentro.length&&el('small',{className:'legenda-p',textContent:'À espera de candidatos...'})),
    fora.length>0&&el('h3',{textContent:'Candidatos'}),fora.length>0&&el('div',{className:'balneario candidatos'},...fora.map(peca)),
    vazio(`Entram os que se retiram com ${jogosOuro()} jogos pelo clube, ${jogosComTitulos} jogos e ${titulosNoHof} títulos ou uma Bola de Ouro.`),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'+ Candidato',onclick:()=>escolherCandidato(new Set(todos.map(x=>x.j.id)))})));
  lerCoresDoEmblema().then(mudou=>mudou&&s.isConnected&&repintarHof());
  return s;
}

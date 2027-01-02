/* ---------- Lista GOAT: os jogadores da carreira no meio dos reais ----------
   Cada prémio, título, jogo e golo vale pontos. O lugar é o que se tem na lista junta, com os reais. O que os dados não dizem não soma */
const goatValor={bdo:2000,bdo2:1000,bdo3:500,bota:1000,uefa:700,pliga:300,cl:600,mundial:500,cont:300,le:200,lf:200,tt:150,lp:150,taca:80,sel:60,lm:50,super:20};
const goatNomes={bdo:'Bola de Ouro',bdo2:'Bola de Ouro, 2.º',bdo3:'Bola de Ouro, 3.º',bota:'Bota de Ouro',uefa:'Prémio UEFA ou Champions',pliga:'Prémio de liga',cl:'Champions ou Libertadores',mundial:'Mundial de seleções',
  cont:'Euro, Copa América ou CAN',le:'Liga Europa e equivalentes',lf:'Campeonato forte',tt:'Taça das Taças',lp:'Outro campeonato principal',taca:'Taça nacional',sel:'Outro título de seleção',lm:'Campeonato menor',super:'Supertaça e mundial de clubes'};
const goatPorGolo={GR:0,Defesas:10,'Médios':6,'Avançados':4};
const selecoes=[['mundial','Mundial'],['cont','Euro, Copa América ou CAN'],['sel','Outro de seleção']];
const pts=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' pts';
// a que grupo pertence um troféu do clube, pelo nome
function goatTitulo(nome){
  const n=simples(nome);
  if(/supertaca|supercopa|supercup|community shield|mundial de clubes|intercontinental/.test(n))return'super';
  if(/campeoes|champions|libertadores/.test(n))return'cl';
  if(/liga europa|liga conferencia|taca uefa|sudamericana/.test(n))return'le';
  if(/tacas das tacas|taca das tacas/.test(n))return'tt';
  if(/taca|cup|copa|coppa|coupe|pokal/.test(n))return'taca';
  if(/^(premier league|la liga|serie a|bundesliga|ligue 1)\b/.test(n))return'lf';
  if(/^(primeira liga|liga portugal|eredivisie|brasileirao|campeonato brasileiro)/.test(n))return'lp';
  return'lm';
}
// um prémio individual do save: [ano, nome, lugar]
function goatPremio([,nome,lugar]){
  if(nome==='Bola de Ouro')return lugar===1?'bdo':lugar===2?'bdo2':'bdo3';
  if(lugar!==1||/Jovem|FIFA|Kopa|Yashin/.test(nome))return'';
  if(/^Bota de Ouro/.test(nome))return'bota';
  return/UEFA|Campeões/.test(nome)?'uefa':/Liga|Premier|Série|Serie|Bundesliga/.test(nome)?'pliga':'';
}
const goatPesos=j=>{const area=areaDe(j);return{porJogo:area==='GR'?4:area==='Defesas'?3:2,porGolo:goatPorGolo[area]??4}};
// troféus do clube nas épocas em que jogou; o campeonato ganho vem como troféu e como 1.º lugar e conta uma vez
function goatTrofeus(q){
  const epocas=new Set(q.casa.filter(x=>x.jogos>0&&anoDe(x.ano)).map(x=>epocaDoAno(anoDe(x.ano)))),vistos=new Set();
  return historia.filter(x=>{
    if(!(x.tipo==='trofeu'||x.tipo==='epoca'&&x.lugar===1)||!epocas.has(x.epoca))return false;
    const k=x.epoca+'|'+simples(x.nome);return!vistos.has(k)&&!!vistos.add(k);
  });
}
function goatDe(j){
  let g=goat_j.get(j);if(!g)goat_j.set(j,g=contarGoat(j));return g;
}
function contarGoat(j){
  const q=conquistas(j),n={},mais=k=>k&&(n[k]=(n[k]||0)+1);
  const premios=premiosDe(j);premios.forEach(x=>mais(goatPremio(x)));
  // as Bolas de Ouro registadas à mão, sem repetir as que vieram do save
  const doSave=bolasDoSave(j);q.bolas.filter(a=>!doSave.includes(a)).forEach(()=>mais('bdo'));
  for(const x of goatTrofeus(q))mais(goatTitulo(x.nome));
  (notas.get(j.id)?.selecao||[]).forEach(x=>mais(x.t));
  const soma=k=>q.linhas.reduce((a,x)=>a+(x[k]||0),0);
  // no clube contam todos os jogos oficiais; nos outros, o save só tem os da liga
  const jogos=Math.max(soma('jogos'),...printsTodos.filter(p=>p.id===j.id).map(p=>p.carreiraTotal?.jogos||0),sairam.get(j.id)?.carreiraTotal?.jogos||0)+q.alemJogos,golos=Math.max(soma('golos'),q.total||0)+q.alemGolos;
  const{porJogo,porGolo}=goatPesos(j);
  const linhas=[...Object.entries(n).map(([k,c])=>[`${c}× ${goatNomes[k]}`,c*goatValor[k]]).sort((a,b)=>b[1]-a[1]),
    ...jogos?[[`${jogos} ${jogos===1?'jogo':'jogos'}`,jogos*porJogo]]:[],...golos&&porGolo?[[`${golos} ${golos===1?'golo':'golos'}`,golos*porGolo]]:[]];
  const teste=emTeste()&&notas.get(j.id)?.goatTeste;if(teste)linhas.push(['Ajuste de teste',teste]);
  return{pontos:linhas.reduce((a,x)=>a+x[1],0),linhas};
}
// Os mesmos pontos, época a época: [[ano, pontos], ...]. O que não tem época (ou falta no historial) vai em "resto"
function goatPorEpoca(j){
  const q=conquistas(j),anos=new Map(),soma=(a,v)=>v&&a&&anos.set(a,(anos.get(a)||0)+v),{porJogo,porGolo}=goatPesos(j);
  for(const x of q.linhas)soma(anoDe(x.ano),(x.jogos||0)*porJogo+(x.golos||0)*porGolo);
  for(const x of q.casa){
    const liga=k=>q.linhas.filter(y=>simples(y.equipa)===simples(clubeBase)&&anoDe(y.ano)===anoDe(x.ano)).reduce((a,y)=>a+(y[k]||0),0);
    soma(anoDe(x.ano),Math.max(0,(x.jogos||0)-liga('jogos'))*porJogo+Math.max(0,(x.golos||0)-liga('golos'))*porGolo);
  }
  // um prémio ou título de seleção de 2034 é da época 2033/34
  for(const x of premiosDe(j))soma(x[0]-1,goatValor[goatPremio(x)]);
  const doSave=bolasDoSave(j);for(const a of q.bolas)if(!doSave.includes(a))soma(a-1,goatValor.bdo);
  for(const x of notas.get(j.id)?.selecao||[])soma(x.a-1,goatValor[x.t]);
  for(const x of goatTrofeus(q))soma(anoDe(x.epoca),goatValor[goatTitulo(x.nome)]);
  const l=[...anos].sort((a,b)=>b[0]-a[0]);
  return{epocas:l,resto:goatDe(j).pontos-l.reduce((a,x)=>a+x[1],0)};
}
// O lugar a seguir e o que chega para lá: exemplos com um só tipo de feito. Empatado fica atrás, por isso é mais um ponto
function goatSubir(j,lista=goatLista()){
  const eu=lista.find(x=>x.j?.id===j.id),pontos=eu?.pontos||0,lugar=eu?.lugar||Infinity;
  if(lugar===1)return null;
  const alvo=lugar>100?lista[99]:lista[lugar-2],falta=alvo.pontos-pontos+1,{porJogo,porGolo}=goatPesos(j);
  const liga=ligaAtual?.nome&&goatTitulo(ligaAtual.nome),exemplos=['bdo','cl',...['lf','lp'].includes(liga)?[liga]:[]].map(k=>[Math.ceil(falta/goatValor[k]),goatNomes[k],goatValor[k]]).filter(x=>x[0]<=5).map(([n,nome,v])=>[`${n}× ${nome}`,n*v]);
  const golos=porGolo&&Math.ceil(falta/porGolo),jogos=Math.ceil(falta/porJogo);
  if(golos&&golos<=100)exemplos.push([`${golos} ${golos===1?'golo':'golos'}`,golos*porGolo]);
  else if(jogos<=100)exemplos.push([`${jogos} ${jogos===1?'jogo':'jogos'}`,jogos*porJogo]);
  if(!exemplos.length)exemplos.push([`${Math.ceil(falta/goatValor.bdo)}× ${goatNomes.bdo}`,Math.ceil(falta/goatValor.bdo)*goatValor.bdo]);
  return{alvo,falta,lugar:lugar>100?100:lugar-1,exemplos:exemplos.sort((a,b)=>a[1]-b[1]).slice(0,3)};
}
// Os reais e os da carreira juntos, por pontos. Em caso de empate, o real fica à frente
function goatLista(){
  return goatFeita||=contarGoatLista();
}
function contarGoatLista(){
  const meus=deSempre().map(j=>({j,...goatDe(j)})).filter(x=>x.pontos>0);
  const todos=[...goatReais.map(r=>({real:r,pontos:r[1]})),...meus].sort((a,b)=>b.pontos-a.pontos||!!b.real-!!a.real||goatNome(a).localeCompare(goatNome(b),'pt'));
  todos.forEach((x,i)=>x.lugar=i+1);
  return todos;
}
const goatNome=x=>x.real?x.real[0]:curtoNome(x.j);
const goatNomeInteiro=goatNome;
const goatRetrato=x=>x.real?imgCamisola(x.real[0],'goat-mini'):retrato({...x.j,id:''},fotos.get(x.j.id));
const lugarMundial=l=>l<=100?`#${l} no mundo`:'fora do top 100';
function cabecaGoat(x){
  const a=molduraGoat(x.lugar||Infinity),nome=goatNomeInteiro(x),caixa=el('div',{className:'goat-cab p'+a.chave},el('img',{src:a.img,alt:''}),
    el('div',{},el('h2',{},x.real?el('img',{src:camisolaGoat(x.real[0]),alt:x.real[0],className:'goat-costas'}):nome.length>14?nome.replace(' ','\n'):nome),el('small',{textContent:goatQuem(x)})));
  if(x.real)caixa.classList.add('lenda');
  const placa=(v,r)=>{const s=el('span',{},el('b',{textContent:v}),el('small',{textContent:r}));s.style.setProperty('--f',a.chave==='1'?'#17120a':a.cor);return s};
  return[caixa,el('div',{className:'goat-placas'},placa(x.lugar?x.lugar<=100?'#'+x.lugar:'+100':'—','Lugar'),placa(pts(x.pontos).replace(' pts',''),'Pontos'))];
}
function abrirGoat(x){
  const d=el('dialog',{className:'pergunta mostra goat-ficha',ariaLabel:'Pontos GOAT de '+goatNome(x)});
  const fechar=el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()});
  const linhas=l=>el('ul',{className:'mov'},...l.map(([t,v])=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:t})),v!=null&&el('b',{textContent:pts(v)}))));
  const pintar=erro=>{
    const j=x.real?null:pessoa(x.j.id),lista=goatLista(),eu=x.real?lista.find(y=>y.real===x.real):lista.find(y=>y.j?.id===j.id),agora=x.real?eu:{j,...goatDe(j),lugar:eu?.lugar};
    const topo=cabecaGoat(agora),conquistasG=(...c)=>[el('h3',{textContent:'Conquistas'}),el('div',{className:'goat-conq'},...c)];
    if(x.real){
      const[nome,,jogos,golos,c]=x.real,total=goatTotais[nome],minimo=goatMinimos[nome];
      return d.replaceChildren(...topo,...conquistasG(linhas([...Object.entries(c).sort((a,b)=>goatValor[b[0]]*b[1]-goatValor[a[0]]*a[1]).map(([k,n])=>[`${n}× ${goatNomes[k]}`]),[total?`${milhar(total[0])} jogos e ${milhar(total[1])} golos na carreira`:minimo?`pelo menos ${milhar(minimo[0])} jogos e ${milhar(minimo[1])} golos na carreira`:`${jogos} jogos e ${golos} golos de campeonato`]])),
        el('div',{className:'accoes'},fechar));
    }
    const minhas=notas.get(j.id)?.selecao||[];
    const guardar=async l=>{try{await gravar([],[],[{...notas.get(j.id),id:j.id,texto:notas.get(j.id)?.texto||'',selecao:l,quando:Date.now()}]);await mostrar();pintar()}catch{pintar('Não consegui guardar.')}};
    const tipo=el('select',{ariaLabel:'Título de seleção'},...selecoes.map(([v,t])=>new Option(t,v))),ano=el('input',{type:'number',inputMode:'numeric',placeholder:ultimaData.slice(0,4),ariaLabel:'Ano do título'});
    const juntar=el('form',{className:'goat-selecao'},tipo,ano,el('button',{className:'sec',textContent:'Juntar'}));
    juntar.onsubmit=e=>{e.preventDefault();const t=tipo.value,a=ano.value.trim();
      if(!/^\d{4}$/.test(a)||a<'1950'||a>ultimaData.slice(0,4))return pintar(`Escreve um ano com quatro algarismos, até ${ultimaData.slice(0,4)}.`);
      if(minhas.some(y=>y.t===t&&y.a===a))return pintar('Esse título já está registado.');
      guardar([...minhas,{t,a}])};
    const tirar=y=>{const nome=selecoes.find(s=>s[0]===y.t)[1],b=el('button',{type:'button',className:'icone',title:'Apagar',ariaLabel:`Apagar ${nome} ${y.a}`},icone('lixo'));b.onclick=async()=>{if(await perguntar(`Apagar ${nome} ${y.a}?`,'Apagar'))guardar(minhas.filter(z=>z!==y))};return el('li',{},el('span',{className:'quem'},el('strong',{textContent:`${nome} ${y.a}`})),b)};
    const subir=!j.antigo&&goatSubir(j,lista),por=goatPorEpoca(j),epocasAbertas=!!d.querySelector('.goat-epocas')?.open;
    const aberto=!!d.querySelector('.goat-selecoes')?.open||!!erro;
    d.replaceChildren(...[...topo,...conquistasG(agora.linhas.length?linhas(agora.linhas):vazio('Os dados deste jogador ainda não trazem jogos, golos, prémios nem títulos.')),
      subir&&el('section',{className:'goat-subir'},el('h3',{textContent:`Faltam ${pts(subir.falta)} para o #${subir.lugar}`}),
        vazio(`Passa ${goatNome(subir.alvo)}. Chega um destes:`),linhas(subir.exemplos)),
      por.epocas.length>0&&el('details',{className:'goat-epocas',open:epocasAbertas},el('summary',{textContent:'Pontos por época'}),linhas([...por.epocas.map(([a,v])=>[epocaDoAno(a),v]),...por.resto?[['Sem época conhecida',por.resto]]:[]])),
      vazio('Só soma o que a app sabe: jogos e golos oficiais no teu clube (nos outros, só os da liga), títulos ganhos no teu clube, prémios lidos do save e o que registares.'),
      el('details',{className:'goat-selecoes',open:aberto},el('summary',{textContent:'Registar título de seleção'}),minhas.length>0&&el('ul',{className:'mov'},...minhas.map(tirar)),juntar,erro&&el('small',{className:'mau',role:'alert',textContent:erro})),
      el('div',{className:'accoes'},fechar,!j.antigo&&document.body.dataset.vista!=='perfil'&&el('button',{type:'button',textContent:'Ver perfil',onclick:()=>{d.close();location.hash='#j/'+encodeURIComponent(j.id)}}))].filter(Boolean));
  };
  d.onclose=()=>{d.remove();if(document.body.dataset.vista==='goat')mostrar();else if(!x.real)document.querySelector('.atalho-goat')?.replaceWith(atalhoGoat(pessoa(x.j.id)))};
  d.onclick=e=>{if(e.target===d)d.close()};
  pintar();document.body.append(d);d.showModal();d.scrollTop=0;
}
// No perfil, por baixo da carta
function atalhoGoat(j){
  const eu=goatLista().find(x=>x.j?.id===j.id),b=el('button',{type:'button',className:'resumo-indice atalho-goat'},el('span',{className:'goat-selo',textContent:'GOAT',ariaHidden:'true'}),
    el('span',{},el('strong',{textContent:pts(eu?.pontos||0)}),el('small',{textContent:eu?lugarMundial(eu.lugar):'Ainda sem pontos'})),el('i',{textContent:'›',ariaHidden:'true'}));
  b.onclick=()=>abrirGoat(eu||{j,pontos:0,linhas:[]});return b;
}
let goatSoClube=false,goatTudo=false,goatAberto='';
// A página usa as peças das cartas GOAT: o pódio em cartas e os patamares nas cores de cada um, que abrem um de cada vez
// quem, na lista, ainda jogava em dezembro de 2026; o resto são lendas
const goatNoAtivo=new Set(['Messi','Cristiano Ronaldo','Modrić','Neymar','Lewandowski','Mbappé','Neuer','Luis Suárez','Sergio Ramos','Benzema','Salah','De Bruyne','Haaland']);
const goatQuem=x=>!x.real?'Do teu clube':goatNoAtivo.has(x.real[0])?'No ativo':'Lenda';
const goatFaixas=[['10',3,10],['25',10,25],['50',25,50],['100',50,100]];
function corGoat(e,lugar){
  const p=patamaresGoat.find(x=>lugar<=x[0]);
  e.dataset.p=p?.[1]||'';e.style.setProperty('--f',p?.[3]||'#2b2619');e.style.setProperty('--s',p?.[4]||'#221e13');e.style.setProperty('--m',p?.[2]||goatOuro);return e;
}
function cartaPodio(x){
  const p=patamaresGoat.find(y=>x.lugar<=y[0]),[,k,,b]=p,nome=goatNome(x).replace(/^Cristiano /,'C. '),foto=x.j&&fotos.get(x.j.id);
  const busto=el('span',{className:'goat-busto',ariaHidden:'true'});
  if(x.real)busto.append(imgCamisola(x.real[0],'goat-costas'));
  else if(foto)busto.append(retrato({...x.j,id:''},foto));
  else{const cor=k==='1'?'#c9a24a':'#ffffffd0';busto.innerHTML=`<svg viewBox="0 0 60 64" preserveAspectRatio="xMidYMax meet"><path d="M6 64C7 48 16 44 24 42V36H36V42C44 44 53 48 54 64Z" fill="${cor}"/><ellipse cx="30" cy="23" rx="13" ry="17" fill="${cor}"/></svg>`}
  const faixa=el('span',{className:'goat-nome'},el('strong',{textContent:nome}),el('small',{textContent:pts(x.pontos)}));faixa.style.background=b;
  return el('button',{type:'button',className:'goat-col p'+k+(x.j?' meu':''),onclick:()=>abrirGoat(x)},
    el('img',{src:svgGoat(fundoGoat(p)),alt:''}),busto,el('img',{src:svgGoat(frenteGoat(p,x.lugar,x.pontos,true)),alt:`Lugar ${x.lugar} da lista GOAT, ${pts(x.pontos)}`}),faixa);
}
function paginaGoat(){
  const s=el('section',{className:'goat'});
  const pintar=()=>{
    const todos=goatLista(),top=todos.slice(0,100),aqui=new Set(plantelAtual().map(j=>j.id)),meus=todos.filter(x=>x.j&&aqui.has(x.j.id));
    const linha=x=>corGoat(el('li',{className:x.j?'meu':''},el('button',{type:'button',onclick:()=>abrirGoat(x)},el('b',{textContent:x.lugar<=100?'#'+x.lugar:'—'}),goatRetrato(x),el('span',{textContent:goatNome(x)}),el('small',{textContent:pts(x.pontos)}))),x.lugar);
    // do 11 para baixo só o lugar e o nome, em 2, 3 e 4 colunas, para caber em pouco espaço
    const quadro=x=>corGoat(el('li',{className:x.j?'meu':''},el('button',{type:'button',title:pts(x.pontos),onclick:()=>abrirGoat(x)},el('b',{textContent:'#'+x.lugar}),el('span',{textContent:goatNome(x).replace(/^Cristiano /,'C. ')}))),x.lugar);
    const faixa=([k,de,ate])=>{
      const aberta=goatAberto===k,b=corGoat(el('button',{type:'button',className:'goat-faixa',ariaExpanded:String(aberta)},el('span',{},'Top ',el('b',{textContent:k})),el('i',{textContent:aberta?'▴':'▾',ariaHidden:'true'})),ate);
      b.onclick=()=>{
        const antes=b.getBoundingClientRect().top;goatAberto=aberta?'':k;pintar();const n=s.querySelector(`.goat-faixa.t${k}`);n.focus({preventScroll:true});
        // a barra carregada não sai do sítio: o que abre desce por baixo dela e vê-se a rolar
        scrollBy({top:n.getBoundingClientRect().top-antes,behavior:'instant'});
      };
      b.classList.add('t'+k);
      return[b,aberta&&el('ul',{className:ate>10?'goat-grelha c'+(ate>50?4:ate>25?3:2):'goat-lista'},...top.slice(de,ate).map(ate>10?quadro:linha))];
    };
    const clube=()=>{
      const ver=goatTudo?meus:meus.slice(0,20);
      return[meus.length?el('ul',{className:'goat-lista'},...ver.map(linha)):vazio('Os jogadores do plantel atual ainda não têm pontos. Somam com jogos, golos, prémios e títulos.'),
        ver.length<meus.length&&el('button',{type:'button',className:'sec',textContent:`Ver os ${meus.length}`,onclick:()=>{goatTudo=true;pintar()}}),
        meus.length>0&&vazio('O número é o lugar no mundo, no meio dos jogadores reais.')];
    };
    // o melhor do plantel; fora do top 100 diz quanto falta (empatado fica atrás de um jogador real)
    const melhor=!goatSoClube&&meus[0],meu=melhor&&el('button',{type:'button',className:'goat-meu',onclick:()=>abrirGoat(melhor)},el('strong',{textContent:'O teu melhor'}),
      el('span',{},el('b',{textContent:goatNome(melhor)}),el('small',{textContent:melhor.lugar>100?`Faltam ${pts(top[99].pontos-melhor.pontos+1)} para o top 100`:lugarMundial(melhor.lugar)})),el('i',{textContent:'›',ariaHidden:'true'}));
    const marca=el('img',{className:'goat-marca',alt:'G.O.A.T',src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='270' height='180' viewBox='4 4 27 18'>${sMarca()}</svg>`)});
    // no computador o pódio fica à esquerda, em cima dos degraus, e o resto à direita
    const degraus=[2,1,3].map(n=>el('i',{className:'goat-degrau d'+n,textContent:n,ariaHidden:'true'}));
    const esq=el('div',{className:'goat-esq'},marca,el('div',{className:'goat-podio'},cartaPodio(top[1]),cartaPodio(top[0]),cartaPodio(top[2]),...degraus));
    const dir=el('div',{className:'goat-dir'},...[botoes([[false,'Todos'],[true,'Só o meu clube']],goatSoClube,v=>{goatSoClube=v;goatTudo=false;pintar()},'Que jogadores mostrar'),
      ...goatSoClube?clube():goatFaixas.flatMap(faixa),meu,
      (goatSoClube||goatAberto)&&el('small',{className:'nota',textContent:'Jogadores reais: ordem cruzada de várias listas de melhores de sempre; conquistas da Wikipédia (dezembro de 2026). Os pontos deles seguem a posição.'})].filter(Boolean));
    s.classList.toggle('fechada',!goatSoClube&&!goatAberto);
    s.replaceChildren(esq,dir);
  };
  pintar();return s;
}

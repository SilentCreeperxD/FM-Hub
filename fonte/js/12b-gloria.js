/* ---------- Road to Glory: os miúdos da formação a caminho de lendas ---------- */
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
const barraMeta=(n,meta,metal)=>el('div',{className:'barrinha'+(metal?' m-'+metal:''),role:'progressbar',ariaValueNow:String(n),ariaValueMin:'0',ariaValueMax:String(meta),ariaLabel:`${n} de ${meta} jogos pelo clube`},el('i',{style:`width:${Math.min(100,n/meta*100)}%`}));
const sobre=j=>[j.campos['Posição'],nEst(j.campos.Idade)&&j.campos.Idade+' anos'].filter(Boolean).join(' · ');
const quemGloria=(j,detalhe,destino)=>el(destino?'a':'div',{className:'jogador-g',...destino?{href:destino}:{}},retrato({...j,id:''},fotos.get(j.id)),el('span',{className:'quem'},el('strong',{textContent:curtoNome(j)}),el('small',{textContent:detalhe})));
function metaGloria(j){
  const c=caminho(j),onde=ondeEsta(j),n=c.jogos,mais=c.q.falta?'+':'';
  if(n===null)return[el('small',{textContent:'Sem jogos pelo clube nos dados.'})];
  const meta=c.seguinte?.[2]||molduras[0][2],falta=meta-n;
  return[barraMeta(n,meta,c.metal),el('div',{className:'meta'+(c.metal?' m-'+c.metal:'')},el('span',{textContent:c.seguinte?`${n}${mais} de ${meta} jogos`:`${n}${mais} jogos`}),el('b',{textContent:!c.seguinte?'Lenda do Clube':onde.saiu?'só se voltar':'faltam '+falta}))];
}
// primeiro quem está mais perto do patamar seguinte; quem saiu fica no fim
function ordemGloria(){
  return[...seguidos].filter(x=>x[1]==='segue').map(x=>x[0]).filter(id=>pessoa(id)).map(id=>{const j=pessoa(id),c=caminho(j);return{j,perto:ondeEsta(j).saiu?-1:(c.jogos||0)/(c.seguinte?.[2]||molduras[0][2])}}).sort((a,b)=>b.perto-a.perto||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt'));
}
function todosGloria(lista){
  return el('section',{},el('h2',{textContent:'A caminho da glória'}),lista.length?el('ul',{className:'lista-g'},...lista.map(({j})=>el('li',{},quemGloria(j,[sobre(j),ondeEsta(j).texto].join(' · '),'#gloria/'+encodeURIComponent(j.id)),...metaGloria(j)))):vazio('Ainda não segues ninguém. Escolhe nas sugestões.'));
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
  if(!id||location.hash==='#gloria/todos')return false;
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
function percursoGloria(j){
  const c=caminho(j),{q,jogos:n}=c,gr=areaDe(j)==='GR',onde=ondeEsta(j),campos=j.campos;
  const estreia=Math.min(...q.casa.filter(x=>x.jogos>0&&anoDe(x.ano)).map(x=>anoDe(x.ano))),quando=new Map(patamaresDe(q).map(x=>[x.n,'Na época '+epocaDoAno(x.ano)]));
  const clube=[passo(n>0,'Estreia',n>0?(Number.isFinite(estreia)?'Época '+epocaDoAno(estreia):''):'Ainda por acontecer',{agora:!(n>0)}),
    ...[...molduras].reverse().filter(m=>m[2]).map(([classe,nome,meta])=>{
      const feito=n>=meta,agora=c.seguinte?.[2]===meta&&n>0;
      return passo(feito,`${meta} jogos · ${nome}`,feito?quando.get(meta)||'Alcançado':agora?(onde.saiu?`Saiu com ${n} jogos`:`${n} jogos · faltam ${meta-n}`):'',{metal:feito?classe:'',agora,seg:agora?classe:'',extra:agora&&barraMeta(n,meta,c.metal)})})];
  // o resto do save: só o que os dados dizem. A selecção não vem no FM Sync, só na exportação do jogo ou na ficha
  const texto=selecao(campos['Internacionalizações'],campos.Golos)||prints.get(j.id)?.dados['Selecção']||'',caps=parseInt(campos['Internacionalizações'])||parseInt(texto)||0,semCaps=!caps&&!campos['Internacionalizações'];
  const golos=q.total,bolas=q.bolas;
  const save=[passo(caps>0,'Seleção A',caps?`${caps} ${caps===1?'internacionalização':'internacionalizações'}`:semCaps?'Sem dados da seleção':'Ainda por estrear'),
    passo(caps>=100,'100 internacionalizações',caps&&caps<100?'faltam '+(100-caps):''),
    !gr&&passo(golos>=200,'200 golos de carreira',golos==null?'Sem dados de carreira':golos>=200?golos+' golos':golos+' até agora'),
    passo(bolas.length>0,'Bola de Ouro',bolas.length?bolas.join(', '):'Ainda por ganhar')].filter(Boolean);
  // a linha de cada passo desvanece para a cor do seguinte, até lhe tocar
  for(const l of[clube,save])l.forEach((li,i)=>{const p=l[i+1];if(p)li.style.setProperty('--prox',p.classList.contains('ok')?p.dataset.metal?corGloria(p.dataset.metal):'var(--teal)':p.dataset.seg?corGloria(p.dataset.seg):'var(--linha)')});
  const numeros=[[n,'Jogos'],gr?[q.semSofrer,'Sem sofrer']:[q.golosClube,'Golos'],!gr&&[q.assistClube,'Ast.'],[q.nota&&dec(q.nota),'Cl. média']].filter(x=>x&&x[0]!=null&&x[0]!==false);
  const janela=el('div',{className:'janela-g',id:'maisJogador',popover:'auto'}),mais=el('button',{type:'button',className:'mais-g',ariaLabel:'Mais opções'});
  const opcao=(ic,t,f)=>el('button',{type:'button',onclick:()=>{janela.hidePopover();f()}},icone(ic),el('span',{textContent:t}));
  janela.append(opcao('livro','A história dele',()=>j.antigo?abrirCartao(j.id):location.hash='#j/'+encodeURIComponent(j.id)+'/carreira'),opcao('carta','Carta dele',()=>abrirCartao(j.id)));
  // abre por baixo do "+", encostada à direita dele
  mais.onclick=()=>{janela.togglePopover();const r=mais.getBoundingClientRect();janela.style.top=r.bottom+6+'px';janela.style.right=document.documentElement.clientWidth-r.right+'px'};
  return[barraTroca(j),
    el('section',{className:'topo-g '+classeEstatuto(c.metal)},el('div',{className:'jogador-g'},el('span',{className:'avatar-g'},retrato({...j,id:''},fotos.get(j.id)),c.metal?insigniaGloria(c.metal,21,c.metal==='ouro'?23:21):''),el('span',{className:'quem'},el('strong',{textContent:curtoNome(j)}),el('small',{textContent:[sobre(j),onde.texto].join(' · ')}),el('span',{className:'selo-g',textContent:estatutos[c.metal]}))),
      numeros.length>0&&el('div',{},el('div',{className:'sub',textContent:'Pelo clube'}),el('div',{className:'numeros-p'},...numeros.map(([v,t])=>el('div',{},el('b',{textContent:typeof v==='number'?milhar(v)+(q.falta?'+':''):v}),el('small',{textContent:t}))))),mais,janela,cantos()),
    el('section',{className:'estatuto-g '+classeEstatuto(c.metal)},Object.assign(el('h2',{className:'titulo-g'},el('span',{textContent:estatutos[c.metal]})),{painel:'Estatuto'}),el('ol',{className:'caminho-g'},...clube),cantos()),
    el('section',{},el('h2',{textContent:'Lenda mundial'}),el('ol',{className:'caminho-g'},...save)),
    sugestoesGloria(),
    el('a',{className:'voltar-g',href:'#gloria/todos',textContent:'Ver todos os que segues'}),
    el('button',{type:'button',className:'sec deixar-g',textContent:'Deixar de seguir',onclick:async()=>{await marcarGloria(j.id,'nao');location.replace('#gloria')}})];
}
// O separador abre logo num jogador: o último que viste, ou o primeiro da ordem
function paginaGloria(){
  const m=location.hash.match(/^#gloria\/(.+)$/),pedido=m?decodeURIComponent(m[1]):'',ids=ordemGloria().map(x=>x.j.id);
  const id=pedido==='todos'?'':[pedido,gloriaAberto,ids[0]].find(x=>ids.includes(x))||'';
  $('vLegado').replaceChildren(...(id?percursoGloria(pessoa(id)):[todosGloria(ordemGloria()),sugestoesGloria()]).filter(Boolean));
  if(id!==gloriaVista){gloriaVista=id;scrollTo(0,0)}
  if(id)gloriaAberto=id;
}

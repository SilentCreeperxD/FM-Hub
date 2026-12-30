/* ---------- Coleção: os livros das Molduras e das Edições ---------- */
const nomesAte=l=>l.length<3?l.map(curtoNome).join(', '):`${curtoNome(l[0])} e mais ${l.length-1}`;
const botaoCarta=(j,q,forcar)=>el('button',{type:'button',className:'carta-livro',ariaLabel:'Carta de '+nomeDe(j),onclick:()=>abrirCartao(j.id)},cartaoColecao(j,q,forcar));
const lugarVazio=()=>el('span',{className:'carta-vazia',ariaHidden:'true'},'?');
const semJogadores=(v,titulo)=>v.replaceChildren(voltarColecao(titulo),vazio('Ainda não há jogadores. Traz os dados do jogo em Dados.'));
/* As Molduras são um livro como o dos Selos: capa, folhas que se viram e contracapa. A altura é a que sobra no ecrã: nunca se rola */
const paginaAberta={molduras:0},folhasEm={molduras:0};
function desenharPasta(vista,titulo,folhas){
  const v=$(maiusculaId(vista)),passo=duasPaginas.matches?2:1,total=folhasEm[vista]=folhas.length;
  // uma posição depois da última folha é a contracapa
  const fim=paginaAberta[vista]>=total,ultima=total-1-(total-1)%passo;
  paginaAberta[vista]=fim?total:Math.max(0,Math.min(ultima,paginaAberta[vista]-paginaAberta[vista]%passo));
  const p=paginaAberta[vista],primeira=fim?ultima:p,onde='#'+v.id+' .livro>.capa';
  const seta=(s,t,nome)=>el('button',{type:'button',textContent:t,ariaLabel:nome,disabled:s<0?p===0:fim,onclick:()=>virarPasta(vista,s)});
  const vistas=folhas.slice(primeira,primeira+passo).map((f,i)=>{f.append(el('span',{className:'numero-s',textContent:String(primeira+i+1)}));return f});
  if(vistas.length<passo)vistas.push(el('div',{className:'folha'}));
  v.replaceChildren(voltarColecao(titulo),
    el('div',{className:'livro livro-'+vista},el('div',{className:'capa'},
      el('div',{className:'paginas'},el('div',{className:'folhas'},...vistas),!fim?cantoDobrado(()=>virarPasta(vista,1)):''),
      el('div',{className:'virar'},seta(-1,'‹','Página anterior'),el('span',{textContent:passo===2&&primeira+1<total?`${primeira+1}–${primeira+2} de ${total}`:`${primeira+1} de ${total}`}),seta(1,'›','Página seguinte')),
      ...fim?[contracapa(tipoDaCapa(onde),()=>virarPasta(vista,-1))]:[],
      ...capaDe(onde))));
  caberNoEcra();
}
const repintarPasta=vista=>({molduras:paginaMolduras})[vista](true);
const virarPasta=(vista,s)=>virarFolha({s,pagina:paginaAberta[vista],total:folhasEm[vista],passo:duasPaginas.matches?2:1,folhas:'#'+maiusculaId(vista)+' .folhas',onde:'#'+maiusculaId(vista),mudar:p=>{paginaAberta[vista]=p;repintarPasta(vista)}});
duasPaginas.addEventListener('change',()=>{if(atual in paginaAberta)repintarPasta(atual)});
function abrirPasta(vista,titulo,pintar){
  // só ao entrar; voltar de um perfil ou chegarem dados novos não fecha o livro
  const entra=atual!==vista&&atual!=='perfil';if(entra)paginaAberta[vista]=0;
  pintar();
  if(entra)abrirCapa('#'+maiusculaId(vista)+' .livro>.capa',titulo,pintar);
}
function paginaMolduras(repintar){
  const v=$('vMolduras');if(!jogadores.size)return semJogadores(v,'Molduras');
  const todos=[...jogadores.values()].map(j=>({j,q:conquistas(j)})),presentes=new Set(plantelAtual().map(j=>j.id));
  const folhas=()=>molduras.map(([k,nome,n])=>{
    const tem=todos.filter(x=>x.q.nivel[0]===k).sort((a,b)=>(b.q.jogos||0)-(a.q.jogos||0));
    // o mais perto de lá chegar, entre os que ainda estão no plantel
    const perto=n&&todos.filter(x=>presentes.has(x.j.id)&&x.q.jogos!=null&&x.q.jogos<n).sort((a,b)=>b.q.jogos-a.q.jogos)[0];
    return el('div',{className:'folha f-moldura o-'+k},el('h2',{textContent:nome}),el('p',{textContent:n?n+' jogos pelo clube':'Até 99 jogos'}),
      el('div',{className:'lugar'},tem.length?botaoCarta(tem[0].j,tem[0].q,''):lugarVazio()),
      el('strong',{textContent:tem.length?tem.length===1?'1 jogador':tem.length+' jogadores':'Ninguém ainda'}),
      el('small',{textContent:tem.length?nomesAte(tem.map(x=>x.j)):' '}),
      el('small',{textContent:perto?`Mais perto: ${curtoNome(perto.j)}, ${n-perto.q.jogos===1?'falta 1':'faltam '+(n-perto.q.jogos)}`:' '}));
  });
  const pintar=()=>desenharPasta('molduras','Molduras',folhas());
  if(repintar===true)pintar();else abrirPasta('molduras','Molduras',pintar);
}
// [edição, como se ganha]; sem texto, é o do selo com o mesmo nome
const livroEdicoes=[
  ['toty','Eleito para a Equipa do Ano da liga na última época.'],
  ['triplete'],['threepeat'],['capitao'],['lenda'],
  ['internacional','Jogou um grande torneio pela seleção.'],
  ['goat','Entrou na lista GOAT.'],
  ['bola','O melhor do mundo nesse ano.']
];
const datasTema={natal:'1 dez a 6 jan',anonovo:'30 dez a 2 jan',carnaval:'sábado gordo a terça',pascoa:'à volta da Páscoa',santos:'1 a 29 jun',verao:'21 jun a 31 ago',halloween:'20 out a 2 nov'};
// Quem tem cada edição
function donosDasEdicoes(){
  const m=new Map(livroEdicoes.map(([k])=>[k,[]]));
  for(const j of deSempre()){
    for(const k of especiaisDe(j))m.get(k).push(j);
    if(conquistas(j).bolas.length)m.get('bola').push(j);
  }
  return m;
}
// As Edições não se folheiam: abrem-se pelos separadores vermelhos
let abaDasEdicoes='toty';
const abasCurtas={toty:'Equipa',capitao:'Capitão',lenda:'Lenda',internacional:'Intern.',bola:'Bola Ouro'};
function separadoresDasEdicoes(){
  const temas=Object.keys(nomesTema).filter(k=>k!=='nenhum'&&(k!=='santos'||emPortugal()));
  return[...livroEdicoes.map(([k])=>[k,abasCurtas[k]||nomesEspeciais[k]]),...Array.from({length:Math.ceil(temas.length/4)},(_,i)=>['temas'+i,'Temas '+(i+1),temas.slice(i*4,i*4+4)])];
}
function folhaDaAba([k,,temas]){
  if(temas){
    const agora=temaDoDia();
    return el('div',{className:'folha f-temas'},el('h2',{textContent:'Temas da época'}),el('div',{className:'quatro'},...temas.map(t=>{
      const fundo=imagemTema(t,0),frente=desenhosTema[t][1]&&imagemTema(t,1);fundo.className='';if(frente)frente.className='';
      return el('figure',{className:'tema-ed'+(t===agora?' agora':'')},el('div',{className:'lugar'},el('span',{},fundo,frente||'')),el('b',{textContent:nomesTema[t]}),el('small',{textContent:t===agora?'Agora':datasTema[t]}));
    })));
  }
  const l=donosDasEdicoes().get(k),j=l[0],como=livroEdicoes.find(e=>e[0]===k)[1]||stamps.find(x=>x[0]===k)[3];
  return el('div',{className:'folha f-edicoes'},el('h2',{textContent:k==='bola'?'Bola de Ouro':nomesEspeciais[k]}),el('p',{textContent:como}),
    el('div',{className:'lugar'},j?botaoCarta(j,conquistas(j),k):lugarVazio()),
    el('strong',{textContent:j?l.length===1?'1 jogador':l.length+' jogadores':'Por ganhar'}),el('small',{textContent:j?nomesAte(l):' '}));
}
function desenharEdicoes(){
  const abas=separadoresDasEdicoes(),aberta=abas.find(a=>a[0]===abaDasEdicoes)||abas[0];
  $('vEdicoes').replaceChildren(voltarColecao('Edições'),el('div',{className:'livro livro-edicoes'},el('div',{className:'capa'},
    el('div',{className:'abas-ed',role:'tablist'},...abas.map(([k,nome])=>el('button',{type:'button',role:'tab',ariaSelected:String(k===aberta[0]),textContent:nome,onclick:()=>{abaDasEdicoes=k;tocarSom('pagina');desenharEdicoes()}}))),
    el('div',{className:'paginas'},el('div',{className:'folhas'},folhaDaAba(aberta))),
    ...capaDe('#vEdicoes .livro>.capa'))));
  caberNoEcra();
}
// o dedo para o lado passa ao separador do lado
function trocarEdicao(passo){
  const abas=separadoresDasEdicoes(),a=abas[abas.findIndex(x=>x[0]===abaDasEdicoes)+passo];
  if(a){abaDasEdicoes=a[0];desenharEdicoes()}
  return!!a;
}
function paginaEdicoes(){
  if(!jogadores.size&&!antigos.size)return semJogadores($('vEdicoes'),'Edições');
  // só ao entrar; voltar de um perfil ou chegarem dados novos não fecha o livro
  const entra=atual!=='edicoes'&&atual!=='perfil';if(entra)abaDasEdicoes='toty';
  desenharEdicoes();
  if(entra)abrirCapa('#vEdicoes .livro>.capa','Edições',desenharEdicoes);
}

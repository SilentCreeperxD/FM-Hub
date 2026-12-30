/* ---------- Coleção: os livros das Molduras e das Edições ---------- */
const nomesAte=l=>l.length<3?l.map(curtoNome).join(', '):`${curtoNome(l[0])} e mais ${l.length-1}`;
const botaoCarta=(j,q,forcar)=>el('button',{type:'button',className:'carta-livro',ariaLabel:'Carta de '+nomeDe(j),onclick:()=>abrirCartao(j.id)},cartaoColecao(j,q,forcar));
const lugarVazio=()=>el('span',{className:'carta-vazia',ariaHidden:'true'},'?');
const semJogadores=(v,titulo)=>v.replaceChildren(voltarColecao(titulo),vazio('Ainda não há jogadores. Traz os dados do jogo em Dados.'));
function paginaMolduras(){
  const v=$('vMolduras');if(!jogadores.size)return semJogadores(v,'Molduras');
  const todos=[...jogadores.values()].map(j=>({j,q:conquistas(j)})),presentes=new Set(plantelAtual().map(j=>j.id));
  v.replaceChildren(voltarColecao('Molduras'),el('div',{className:'molduras-livro'},...molduras.map(([k,nome,n])=>{
    const tem=todos.filter(x=>x.q.nivel[0]===k).sort((a,b)=>(b.q.jogos||0)-(a.q.jogos||0));
    // o mais perto de lá chegar, entre os que ainda estão no plantel
    const perto=n&&todos.filter(x=>presentes.has(x.j.id)&&x.q.jogos!=null&&x.q.jogos<n).sort((a,b)=>b.q.jogos-a.q.jogos)[0];
    return el('figure',{className:'obra o-'+k},el('div',{className:'aro'},tem.length?botaoCarta(tem[0].j,tem[0].q,''):lugarVazio()),
      el('figcaption',{},el('b',{textContent:nome}),el('i',{textContent:n?n+' jogos':'até 99 jogos'}),
        el('strong',{textContent:tem.length?tem.length===1?'1 jogador':tem.length+' jogadores':'Ninguém ainda'}),
        tem.length>0&&el('small',{textContent:nomesAte(tem.map(x=>x.j))}),
        perto&&el('small',{textContent:`Mais perto: ${curtoNome(perto.j)}, ${n-perto.q.jogos===1?'falta 1':'faltam '+(n-perto.q.jogos)}`})));
  })));
}
// [edição, separador, como se ganha]
const livroEdicoes=[
  ['toty','Equipa','Eleito para a Equipa do Ano da liga na última época.'],
  ['triplete','Triplete'],['threepeat','Three-Peat'],['capitao','Capitão'],['lenda','Lenda'],
  ['internacional','Intern.','Jogou um grande torneio pela seleção.'],
  ['goat','GOAT','Entrou na lista GOAT.'],
  ['bola','Bola de Ouro','O melhor do mundo nesse ano.']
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
const irPara=id=>$(id).scrollIntoView({block:'start',behavior:semMovimento.matches?'auto':'smooth'});
function paginaEdicoes(){
  const v=$('vEdicoes');if(!jogadores.size&&!antigos.size)return semJogadores(v,'Edições');
  const donos=donosDasEdicoes(),nome=k=>k==='bola'?'Bola de Ouro':nomesEspeciais[k];
  const agora=temaDoDia(),temas=Object.entries(nomesTema).filter(([k])=>k!=='nenhum'&&(k!=='santos'||emPortugal()));
  v.replaceChildren(voltarColecao('Edições'),
    el('div',{className:'abas-ed'},...[...livroEdicoes.map(([k,t])=>[k,t]),['temas','Épocas']].map(([k,t])=>el('button',{type:'button',textContent:t,onclick:()=>irPara('ed-'+k)}))),
    el('div',{className:'folhas-ed'},...livroEdicoes.map(([k,,como])=>{
      const l=donos.get(k),j=l[0];
      return el('article',{id:'ed-'+k,className:'ficha-ed'},j?botaoCarta(j,conquistas(j),k):lugarVazio(),el('h3',{textContent:nome(k)}),
        el('p',{textContent:como||stamps.find(s=>s[0]===k)[3]}),el(j?'strong':'small',{textContent:j?nomesAte(l):'Por ganhar'}));
    })),
    el('section',{id:'ed-temas',className:'temas-ed'},el('h3',{textContent:'Temas da época'}),el('div',{},...temas.map(([k,n])=>{
      const fundo=imagemTema(k,0),frente=desenhosTema[k][1]&&imagemTema(k,1);fundo.className='';if(frente)frente.className='';
      return el('figure',{className:k===agora?'agora':''},el('span',{},fundo,frente||''),el('b',{textContent:n}),el('small',{textContent:k===agora?'Agora':datasTema[k]}));
    }))));
}

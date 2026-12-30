/* ---------- Coleção: os livros das Molduras e das Edições ---------- */
const nomesAte=l=>l.length<3?l.map(curtoNome).join(', '):`${curtoNome(l[0])} e mais ${l.length-1}`;
const botaoCarta=(j,q,forcar)=>el('button',{type:'button',className:'carta-livro',ariaLabel:'Carta de '+nomeDe(j),onclick:()=>abrirCartao(j.id)},cartaoColecao(j,q,forcar));
const lugarVazio=()=>el('span',{className:'carta-vazia',ariaHidden:'true'},'?');
const semJogadores=(v,titulo)=>v.replaceChildren(voltarColecao(titulo),vazio('Ainda não há jogadores. Traz os dados do jogo em Dados.'));
/* Um livro como o dos Selos: capa, folhas que se viram e contracapa. A altura é a que sobra no ecrã: nunca se rola */
const paginaAberta={molduras:0,edicoes:0},folhasEm={molduras:0,edicoes:0};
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
const repintarPasta=vista=>({molduras:paginaMolduras,edicoes:paginaEdicoes})[vista](true);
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
// Como se ganha, num toque no nome, como nos selos
function abrirEdicao(nome,como,donos){
  const d=janela(nome,'folha-stamp');
  d.append(el('button',{type:'button',className:'icone fechar-s',ariaLabel:'Fechar',textContent:'✕',onclick:()=>d.close()}),el('h2',{textContent:nome}),el('p',{textContent:como}),
    el('p',{className:'rodape-s',textContent:donos.length?'Ganho por: '+donos.map(curtoNome).join(', '):'Ainda ninguém o ganhou.'}));
  abrirJanela(d);
}
function paginaEdicoes(repintar){
  const v=$('vEdicoes');if(!jogadores.size&&!antigos.size)return semJogadores(v,'Edições');
  const nome=k=>k==='bola'?'Bola de Ouro':nomesEspeciais[k];
  const folhas=()=>{
    const donos=donosDasEdicoes(),agora=temaDoDia(),temas=Object.entries(nomesTema).filter(([k])=>k!=='nenhum'&&(k!=='santos'||emPortugal()));
    const bolsas=livroEdicoes.map(([k,como])=>{
      const l=donos.get(k),j=l[0],texto=como||stamps.find(s=>s[0]===k)[3],ver=()=>abrirEdicao(nome(k),texto,l);
      return el('div',{className:'bolsa-ed'},el('div',{className:'lugar'},j?botaoCarta(j,conquistas(j),k):el('button',{type:'button',className:'carta-livro',ariaLabel:nome(k)+', por ganhar',onclick:ver},lugarVazio())),
        el('button',{type:'button',className:'nome-ed',onclick:ver},el('strong',{textContent:nome(k)}),el('small',{textContent:j?nomesAte(l):'Por ganhar'})));
    });
    const cartoes=temas.map(([k,n])=>{
      const fundo=imagemTema(k,0),frente=desenhosTema[k][1]&&imagemTema(k,1);fundo.className='';if(frente)frente.className='';
      return el('figure',{className:'tema-ed'+(k===agora?' agora':'')},el('div',{className:'lugar'},el('span',{},fundo,frente||'')),el('b',{textContent:n}),el('small',{textContent:k===agora?'Agora':datasTema[k]}));
    });
    const quatro=(titulo,classe,l)=>Array.from({length:Math.ceil(l.length/4)},(_,i)=>el('div',{className:'folha '+classe},el('h2',{textContent:titulo}),el('div',{className:'quatro'},...l.slice(i*4,i*4+4))));
    return[...quatro('Edições','f-edicoes',bolsas),...quatro('Temas da época','f-temas',cartoes)];
  };
  const pintar=()=>desenharPasta('edicoes','Edições',folhas());
  if(repintar===true)pintar();else abrirPasta('edicoes','Edições',pintar);
}

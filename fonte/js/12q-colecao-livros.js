/* ---------- Coleção: os livros das Molduras e das Edições ---------- */
const nomesAte=l=>l.length<3?l.map(curtoNome).join(', '):`${curtoNome(l[0])} e mais ${l.length-1}`;
const botaoCarta=(j,q,forcar,extra)=>el('button',{type:'button',className:'carta-livro',ariaLabel:'Carta de '+nomeDe(j),onclick:()=>abrirCartao(j.id)},cartaoColecao(j,q,forcar,extra));
const lugarVazio=()=>el('span',{className:'carta-vazia',ariaHidden:'true'},'?');
const semJogadores=(v,titulo)=>v.replaceChildren(voltarColecao(titulo),vazio('Ainda não há jogadores. Traz os dados do jogo em Dados.'));
/* As Molduras são uma só página, na mesma forma das Edições: um lugar por moldura. Sem moldura não conta */
function bolsaDaMoldura([k,nome,pede,como,prova],todos,presentes){
  const tem=todos.filter(x=>prova(x)).sort((a,b)=>(b.q.jogos||0)-(a.q.jogos||0)),j=tem[0];
  // o mais perto de lá chegar, entre os que ainda estão no plantel
  const perto=!j&&pede&&todos.filter(x=>presentes.has(x.j.id)&&x.q.jogos!=null&&x.q.jogos<pede).sort((a,b)=>b.q.jogos-a.q.jogos)[0];
  const ver=()=>abrirEdicao(nome,como,tem.map(x=>x.j));
  return el('div',{className:'bolsa-ed o-'+(pede?k:'mx-'+k)},el('div',{className:'lugar'},j?botaoCarta(j.j,j.q,'',k):el('button',{type:'button',className:'carta-livro',ariaLabel:nome+', por ganhar',onclick:ver},lugarVazio())),
    el('button',{type:'button',className:'nome-ed',onclick:ver},el('strong',{textContent:nome}),el('small',{textContent:j?tem.length===1?curtoNome(j.j):tem.length+' jogadores':perto?`Faltam ${pede-perto.q.jogos} a ${curtoNome(perto.j)}`:'Por ganhar'})));
}
function paginaMolduras(){
  const v=$('vMolduras');if(!jogadores.size)return semJogadores(v,'Molduras');
  const desenhar=()=>{
    const todos=[...jogadores.values()].map(j=>({j,q:conquistas(j)})),presentes=new Set(plantelAtual().map(j=>j.id));
    const lista=[...molduras.filter(m=>m[2]).reverse().map(([k,nome,n])=>[k,nome,n,n+' jogos pelo clube.',x=>molduras.indexOf(x.q.nivel)<=molduras.findIndex(m=>m[0]===k)]),
      ...moldurasExtra.map(([k,nome,como,prova])=>[k,nome,0,como,x=>prova(x.q,stampsDe(x.j.id))])];
    v.replaceChildren(voltarColecao('Molduras'),el('div',{className:'livro livro-molduras'},el('div',{className:'capa'},
      el('div',{className:'paginas'},el('div',{className:'folhas'},el('div',{className:'folha f-edicoes f-moldura'},el('h2',{textContent:'Molduras'}),el('div',{className:'quatro cinco'},...lista.map(x=>bolsaDaMoldura(x,todos,presentes)))))),
      ...capaDe('#vMolduras .livro>.capa'))));
    caberNoEcra();
  };
  // só ao entrar; voltar de um perfil ou chegarem dados novos não fecha o livro
  const entra=atual!=='molduras'&&atual!=='perfil';
  desenhar();
  if(entra)abrirCapa('#vMolduras .livro>.capa','Molduras',desenhar);
}
// [edição, como se ganha]; sem texto, é o do selo com o mesmo nome
const livroEdicoes=[
  ['toty','Eleito para a Equipa do Ano da liga na última época.'],
  ['internacional','Jogou um grande torneio pela seleção.'],
  ['goat','Entrou na lista GOAT.'],
  ['marcador','Mais golos do clube na última época. Dura uma época.'],
  ['garcom','Mais assistências do clube na última época. Dura uma época.'],
  ['revelacao','O jovem até 21 anos que chegou na última época com a melhor média, com 20 jogos. Só um. Dura uma época.'],
  ['reforco','Quem veio de fora na última época com a melhor média, com 20 jogos. Só um. Dura uma época.'],
  ['veterano','Uma época com 20 jogos aos 33 anos ou mais.'],
  ['bola','O melhor do mundo nesse ano.']
];
const datasTema={natal:'1 a 29 dez',anonovo:'30 dez a 2 jan',carnaval:'sábado gordo a terça',pascoa:'à volta da Páscoa',santos:'1 a 29 jun',verao:'21 jun a 31 ago',halloween:'20 out a 2 nov'};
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
/* As Edições são um livro de separadores: cada um abre a sua categoria. Só os temas têm mais do que uma página.
   As cores são as das abas da capa na estante, pela mesma ordem */
const sepsEdicoes=[
  ['individual','Individual','#d9b362',['goat','bola','internacional']],
  ['epoca','Época','#a8323f',['toty','marcador','garcom','revelacao','reforco','veterano']],
  ['temas','Temas','#53131d']
];
let separadorAberto='individual',paginaDosTemas=0;
const temasDaApp=()=>Object.keys(nomesTema).filter(k=>k!=='nenhum'&&(k!=='santos'||emPortugal()));
const paginasDeTemas=()=>Math.ceil(temasDaApp().length/4);
function bolsaDaEdicao(k,donos){
  const l=donos.get(k),j=l[0],nome=k==='bola'?'Bola de Ouro':nomesEspeciais[k],como=livroEdicoes.find(e=>e[0]===k)[1]||stamps.find(x=>x[0]===k)[3],ver=()=>abrirEdicao(nome,como,l);
  return el('div',{className:'bolsa-ed'},el('div',{className:'lugar'},j?botaoCarta(j,conquistas(j),k):el('button',{type:'button',className:'carta-livro',ariaLabel:nome+', por ganhar',onclick:ver},lugarVazio())),
    el('button',{type:'button',className:'nome-ed',onclick:ver},el('strong',{textContent:nome}),el('small',{textContent:j?nomesAte(l):'Por ganhar'})),botaoValidade(k,'na-bolsa')||'');
}
function folhaDoSeparador([k,nome,,edicoes]){
  if(edicoes){
    const donos=donosDasEdicoes();
    return el('div',{className:'folha f-edicoes'},el('h2',{textContent:nome}),el('div',{className:'quatro'+(edicoes.length>5?' seis':edicoes.length>4?' cinco':'')},...edicoes.map(e=>bolsaDaEdicao(e,donos))));
  }
  const agora=temaDeAgora();
  return el('div',{className:'folha f-temas'},el('h2',{textContent:'Temas da época'}),el('div',{className:'quatro'},...temasDaApp().slice(paginaDosTemas*4,paginaDosTemas*4+4).map(t=>{
    const fundo=imagemTema(t,0),frente=desenhosTema[t][1]&&imagemTema(t,1);fundo.className='';if(frente)frente.className='';
    return el('figure',{className:'tema-ed'+(t===agora?' agora':'')},el('div',{className:'lugar'},el('span',{},fundo,frente||'')),el('b',{textContent:nomesTema[t]}),el('small',{textContent:t===agora?'Agora':datasTema[t]}));
  })),el('span',{className:'numero-s',textContent:String(paginaDosTemas+1)}));
}
function virarTemas(s){
  const p=paginaDosTemas+s;if(separadorAberto!=='temas'||p<0||p>=paginasDeTemas())return false;
  folhear('#vEdicoes .folhas',s,()=>{paginaDosTemas=p;desenharEdicoes()});tocarSom('pagina');return true;
}
function abrirSeparador(k){separadorAberto=k;paginaDosTemas=0;tocarSom('pagina');desenharEdicoes()}
function desenharEdicoes(){
  const aberto=sepsEdicoes.find(x=>x[0]===separadorAberto),temas=separadorAberto==='temas',total=paginasDeTemas();
  const fila=$('vEdicoes').querySelector('.seps-ed'),rolado=fila?.scrollLeft||0;
  const seta=(s,t,nome)=>el('button',{type:'button',textContent:t,ariaLabel:nome,disabled:s<0?!paginaDosTemas:paginaDosTemas>=total-1,onclick:()=>virarTemas(s)});
  $('vEdicoes').replaceChildren(voltarColecao('Edições'),el('div',{className:'livro livro-edicoes'},el('div',{className:'capa',style:'--sep:'+aberto[2]},
    el('div',{className:'seps-ed',role:'tablist'},...sepsEdicoes.map(([k,nome,cor])=>el('button',{type:'button',role:'tab',ariaSelected:String(k===separadorAberto),textContent:nome,style:'--sep:'+cor,onclick:()=>abrirSeparador(k)}))),
    el('div',{className:'paginas'},el('div',{className:'folhas'},folhaDoSeparador(aberto)),temas&&paginaDosTemas<total-1?cantoDobrado(()=>virarTemas(1)):''),
    temas?el('div',{className:'virar'},seta(-1,'‹','Página anterior'),el('span',{textContent:`${paginaDosTemas+1} de ${total}`}),seta(1,'›','Página seguinte')):'',
    ...capaDe('#vEdicoes .livro>.capa'))));
  $('vEdicoes').querySelector('.seps-ed').scrollLeft=rolado;
  caberNoEcra();
}
// o dedo para o lado vira a página dos temas; no fim dela passa ao separador do lado
function trocarEdicao(passo){
  if(virarTemas(passo))return true;
  const a=sepsEdicoes[sepsEdicoes.findIndex(x=>x[0]===separadorAberto)+passo];
  if(a)abrirSeparador(a[0]);
  return!!a;
}
function paginaEdicoes(){
  if(!jogadores.size&&!antigos.size)return semJogadores($('vEdicoes'),'Edições');
  // só ao entrar; voltar de um perfil ou chegarem dados novos não fecha o livro
  const entra=atual!=='edicoes'&&atual!=='perfil';if(entra){
    // abre no primeiro separador com alguma edição ganha
    const donos=donosDasEdicoes();paginaDosTemas=0;
    separadorAberto=(sepsEdicoes.find(x=>x[3]?.some(k=>donos.get(k).length))||sepsEdicoes[0])[0];
  }
  desenharEdicoes();
  if(entra)abrirCapa('#vEdicoes .livro>.capa','Edições',desenharEdicoes);
}

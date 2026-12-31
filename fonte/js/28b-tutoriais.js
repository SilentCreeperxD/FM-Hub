/* ---------- Tutoriais: um pop-up na primeira vez em cada funcionalidade, e um "?" para o rever ----------
   O que já se viu fica neste aparelho. A imagem do pop-up é uma cópia do que está no ecrã. */
const tutoriais={
  gloria:{ancora:'#vLegado>.titulo-c',arte:'#vLegado .estrada-c',cor:'#a78bfa',titulo:'A Caminhada',frase:'Os miúdos da formação, a caminho de lendas.',botao:'Começar a caminhada',
    pontos:()=>[['A estrada conta os jogos','100 Regular, 250 Veterano, 400 Símbolo e 600 Lenda do Clube.'],['Toca num jogador','Abre o percurso dele, época a época.'],
      // quem já escolheu os seus não lê que a app escolheu por si
      gloria.semeados.length&&[...seguidos].every(([id,estado])=>estado!=='segue'||gloria.semeados.includes(id))?['Já segues jogadores da formação','Podes mudar: tira quem quiseres e junta outros nas sugestões.']:['Escolhes quem segues','Tira quem quiseres e junta outros nas sugestões.']]},
  goat:{ancora:'#vLegado>section.goat',arte:'#vLegado .goat-podio',cor:'#fbbf24',titulo:'GOAT',frase:'Os teus jogadores no meio dos maiores de sempre.',botao:'Ver a lista',
    pontos:()=>[['Tudo vale pontos','Prémios, títulos, jogos e golos pelo teu clube.'],['Chega ao top 100','Vê quanto falta ao teu melhor jogador.'],['Toca num nome','Mostra de onde vêm os pontos. Nos teus, podes juntar títulos de seleção.']]},
  estante:{ancora:'#vEstante:has(.estante)',arte:'#vEstante .estante',cor:'#d9b263',titulo:'Coleção',frase:'As cartas do teu clube, que valorizam a cada época.',botao:'Abrir a coleção',
    pontos:()=>[['Cada jogador tem uma carta','A moldura muda com os jogos pelo clube.'],['Coleciona selos','Cada feito vale um selo: Época de sonho, Bola de Ouro, Triplete… Alguns são secretos. Os 4 melhores vão na carta.'],['Há edições especiais','Aparecem à medida que a carreira evolui.']]},
  planeamento:{ancora:'#vPlaneamento>section:has(.pl-escolha)',arte:'#vPlaneamento .relvado',cor:'#2dd4bf',titulo:'Planear as épocas',frase:'O teu onze de hoje e dos próximos anos.',botao:'Planear',
    pontos:()=>[['Escolhe a época','Quem acaba contrato sai do campo.'],['Toca numa posição','Vê quem pode jogar ali e os alvos a contratar.'],['Muda a vista','Titulares, suplentes, jovens ou experiência.']]},
  simulador:{ancora:'#vSimulador>section:first-child',arte:['#vSimulador .exemplo','#vSimulador>section:first-child'],cor:'#4ade80',titulo:'Simulador',frase:'Experimenta vendas e contratações antes de as fazeres no jogo.',botao:'Experimentar',
    pontos:()=>[['Monta um plano','Junta quem sai, quem entra e quem renova.'],['Vê o que muda','No orçamento, nos salários e nas posições do campo.'],['Os teus dados não mudam','São só hipóteses. Podes ter vários planos e compará-los.']]}
};
const tutoriaisVistos=()=>{try{return JSON.parse(localStorage.getItem('fmhub.tutoriais'))||[]}catch{return[]}};
// a imagem: o bloco do ecrã, dentro de cópias vazias de quem o envolve (sem caixa própria), para ficar com o mesmo aspeto
// (com vários seletores, serve o primeiro que houver)
function arteTutorial(sel){
  const de=[sel].flat().map(s=>document.querySelector(s)).find(Boolean);if(!de?.offsetWidth)return null;
  let copia=de.cloneNode(true);copia.style.width=de.offsetWidth+'px';copia.style.margin='0';
  for(let p=de.parentElement;p&&p.tagName!=='MAIN';p=p.parentElement){const c=p.cloneNode(false);c.hidden=false;c.removeAttribute('style');c.style.display='contents';c.append(copia);copia=c}
  const palco=el('div',{className:'tut-palco'},copia);palco.style.width=de.offsetWidth+'px';
  return el('div',{className:'tut-arte',inert:true,ariaHidden:'true'},palco);
}
function abrirTutorial(v){
  const t=tutoriais[v];if(!t||document.querySelector('dialog[open]'))return;
  const arte=arteTutorial(t.arte),d=el('dialog',{className:'tutorial',ariaLabel:'Como funciona: '+t.titulo});
  d.style.setProperty('--cor',t.cor);
  d.append(...[arte,el('div',{className:'tut-txt'},el('h2',{textContent:t.titulo}),el('p',{textContent:t.frase}),
    el('ol',{},...t.pontos().map(([a,b])=>el('li',{},el('div',{},el('b',{textContent:a}),el('span',{textContent:b}))))),
    el('button',{type:'button',textContent:t.botao,onclick:()=>d.close()}))].filter(Boolean));
  const vistos=tutoriaisVistos();
  if(!vistos.includes(v))try{localStorage.setItem('fmhub.tutoriais',JSON.stringify([...vistos,v]))}catch{}
  d.onclose=()=>{d.remove();soltarConquista()};
  d.onclick=e=>{if(e.target===d)d.close()};
  calarConquista();document.body.append(d);d.tabIndex=-1;d.showModal();d.focus();
  // a cópia encolhe até caber na largura do pop-up (no PC o ecrã é bem mais largo)
  const palco=arte?.firstChild;if(palco){const l=parseFloat(palco.style.width);palco.style.zoom=Math.min(1,arte.clientWidth/l)}
}
// Depois de cada pintura: o "?" no ecrã e, na primeira vez, o pop-up
let tutorialMarcado=0;
function verTutorial(){
  const v=document.body.dataset.vista,t=tutoriais[v],onde=t&&document.querySelector(t.ancora);
  if(!onde)return;
  if(!onde.querySelector(':scope>.tut-q')){
    onde.classList.add('com-tut');
    onde.append(el('button',{type:'button',className:'tut-q',textContent:'?',title:'Como funciona',ariaLabel:'Como funciona: '+t.titulo,onclick:e=>{e.stopPropagation();abrirTutorial(v)}}));
  }
  if(tutoriaisVistos().includes(v)||chegada||document.querySelector('.visita'))return;
  // nunca por cima de outra janela: fica para quando ela fechar
  const outra=document.querySelector('dialog[open]');
  if(outra){if(!outra.esperaTutorial){outra.esperaTutorial=true;outra.addEventListener('close',marcarTutorial,{once:true})}return}
  // a Caminhada escolhe primeiro os três da formação
  if(v==='gloria'&&aSemear)return marcarTutorial();
  abrirTutorial(v);
}
// espera que o ecrã assente antes de o copiar
// (sem recomeçar a espera a cada mudança, senão um ecrã que se mexe nunca chegava a vez)
function marcarTutorial(){tutorialMarcado||=setTimeout(()=>{tutorialMarcado=0;verTutorial()},350)}
new MutationObserver(marcarTutorial).observe(document.body,{childList:true,subtree:true});
addEventListener('hashchange',marcarTutorial);

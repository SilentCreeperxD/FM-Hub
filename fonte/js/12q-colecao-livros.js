/* ---------- Coleção: os livros das Molduras e das Edições ---------- */
const nomesAte=l=>l.length<3?l.map(curtoNome).join(', '):`${curtoNome(l[0])} e mais ${l.length-1}`;
const botaoCarta=(j,q,forcar,extra)=>el('button',{type:'button',className:'carta-livro',ariaLabel:'Carta de '+nomeDe(j),onclick:()=>abrirCartao(j.id)},cartaoColecao(j,q,forcar,extra));
const lugarVazio=()=>el('span',{className:'carta-vazia',ariaHidden:'true'},'?');
const semJogadores=(v,titulo)=>v.replaceChildren(voltarColecao(titulo),vazio('Ainda não há jogadores. Traz os dados do jogo em Dados.'));
/* As Molduras são um provador: o jogador no palco, as cinco molduras no guarda-roupa.
   Tocar experimenta, Confirmar guarda. As setas passam por jogadores com edições diferentes */
const tonsProva={bronze:['#f3c79a','#a8602c','#e0a06a','#7c421c'],prata:['#ffffff','#8d9aab','#dfe6ee','#6b7686'],ouro:['#fff0b8','#b8892a','#f5d676','#86601a'],
  lenda:['#d9c2ff','#6a39b8','#b384f0','#3a2068'],iris:['#e0525c','#f08a3c','#f2cf4a','#62c46a','#47c6d2','#5a86e6','#9a63e6','#e264b0']};
let provaVez=0,provaMoldura=null;
const listaDeProva=()=>[...molduras.filter(m=>m[2]).reverse().map(([k,nome,n])=>({k,nome,pede:n,como:n+' jogos pelo clube'})),...moldurasExtra.map(([k,nome,como])=>({k,nome,como:como.replace(/\.$/,'')}))];
const temMoldura=(j,q,k)=>extraDaCarta(k)?extrasDe(j,q).some(x=>x[0]===k):molduras.indexOf(q.nivel)<=molduras.findIndex(m=>m[0]===k);
// uma de cada desenho de carta (sem edição, e cada edição que alguém tenha), com quem tem mais jogos
function elencoDeProva(){
  const todos=[...jogadores.values()].map(j=>({j,q:conquistas(j)})).sort((a,b)=>(b.q.jogos||0)-(a.q.jogos||0)),donos=donosDasEdicoes(),usados=new Set(),elenco=[];
  for(const ed of['',...livroEdicoes.map(e=>e[0])]){
    const l=ed?todos.filter(x=>donos.get(ed).some(d=>d.id===x.j.id)):todos,x=l.find(x=>!usados.has(x.j.id))||l[0];
    if(x){usados.add(x.j.id);elenco.push({...x,ed})}
  }
  return elenco;
}
function molduraSozinha(k,tem){
  const coroada=k==='lenda'||k==='iris',fora=coroada?'M9 2H91L98 9V126L50 139 2 126V9Z':'M8 2H92Q98 2 98 8V132Q98 138 92 138H8Q2 138 2 132V8Q2 2 8 2Z';
  const dentro=coroada?'M13 11H87L89 13V119L50 130 11 119V13Z':'M12 11H88Q89 11 89 12V128Q89 129 88 129H12Q11 129 11 128V12Q11 11 12 11Z';
  const t=tonsProva[k],grad=`<defs><linearGradient id='pm-${k}' x1='0' y1='0' x2='1' y2='1'>${t.map((c,i)=>`<stop offset='${i/(t.length-1)}' stop-color='${c}'/>`).join('')}</linearGradient></defs>`;
  const cima=coroada?`<path d='M9 -4.5H91L104.5 9V129L50 145 -4.5 129V9Z' fill='none' stroke='${k==='iris'?'url(#pm-iris)':'#b384f0'}' stroke-width='1.8'/><path transform='translate(50 -1) scale(.6)' d='M-17 9L-19 -11-9 -3 0 -15 9 -3 19 -11 17 9Z' fill='${k==='iris'?'#f2cf4a':'#d3b6ff'}' stroke='#2a1c40' stroke-width='1.6'/>`:'';
  const moldura=`<path d='${fora}${dentro}' fill='url(#pm-${k})' fill-rule='evenodd'/>${cima}`;
  // por ganhar: apagada e com cadeado, para se ver o que há
  const cadeado=`<g transform='translate(50 70)'><circle r='27' fill='#170a1c' stroke='#d9b362' stroke-width='2.5'/><path d='M-8 -2V-8A8 8 0 0 1 8 -8V-2' fill='none' stroke='#fbefd2' stroke-width='4.5'/><rect x='-13' y='-3' width='26' height='19' rx='3' fill='#fbefd2'/><circle cy='5' r='3' fill='#170a1c'/></g>`;
  return`<svg viewBox='-8 -12 116 162' aria-hidden='true'>${grad}${tem?moldura:`<g opacity='.38'>${moldura}</g>${cadeado}`}</svg>`;
}
// quem tem a moldura ou, se ninguém, o mais perto dela
function abrirDaMoldura(m){
  const todos=[...jogadores.values()].map(j=>({j,q:conquistas(j)}));
  abrirEdicao(m.nome,m.como+'.',todos.filter(x=>temMoldura(x.j,x.q,m.k)).sort((a,b)=>(b.q.jogos||0)-(a.q.jogos||0)).map(x=>x.j));
}
/* ---- a cerimónia de uma moldura nova ---- */
// o que cada um já ganhou: o nível dos jogos em que está e a Ultimate
const ganhasPor=()=>[...jogadores.values()].map(j=>{const q=conquistas(j);return{j,q,l:[...q.nivel[2]?[q.nivel[0]]:[],...extrasDe(j,q).map(x=>x[0])]}});
const ordemFesta=['iris','lenda','ouro','prata','bronze'];
// as que o clube já tem, e de quem: primeiro quem acabou de lá chegar
const moldurasDoClube=()=>{const l=ganhasPor();return ordemFesta.flatMap(k=>{const x=l.filter(x=>x.l.includes(k)).sort((a,b)=>(a.q.jogos||0)-(b.q.jogos||0))[0];return x?[{j:x.j,q:x.q,k}]:[]})};
// festeja-se cada moldura uma só vez, na primeira do clube, e não uma por jogador
const moldurasNovas=()=>!defs.molduras?[]:moldurasDoClube().filter(x=>!defs.molduras.includes(x.k));
// à primeira, o que já se ganhou é o ponto de partida: só se festeja o que vier depois
let aPartir=false;
function partidaDasMolduras(){
  if(defs.molduras||aPartir||!jogadores.size)return;aPartir=true;
  // quem tem um nível dos jogos já deixou os de baixo para trás
  const tem=ganhasPor().flatMap(x=>[...x.l,...x.q.nivel[2]?molduras.slice(molduras.indexOf(x.q.nivel)).filter(m=>m[2]).map(m=>m[0]):[]]);
  guardarDefs({molduras:[...new Set(tem)]}).finally(()=>{aPartir=false});
}
// a festa em curso: de quem, que moldura e se a cortina já abriu
let festa=null;
const proximaFesta=()=>{const x=moldurasNovas()[0];return x?{id:x.j.id,k:x.k,aberta:false}:null};
async function acabarFesta(confirma){
  const{id,k}=festa,j=jogadores.get(id),q=conquistas(j);
  if(confirma)await gravar([],[],[{...notas.get(id),id,texto:notas.get(id)?.texto||'',moldura:k===q.nivel[0]?'':k,quando:Date.now()}]);
  provaVez=Math.max(0,elencoDeProva().findIndex(x=>x.j.id===id));
  await guardarDefs({molduras:[...new Set([...defs.molduras||[],k])]});
  festa=proximaFesta();contarStamps();desenharProva();
}
function abrirFesta(){
  festa.aberta=true;const p=$('vMolduras').querySelector('.prova');
  p.classList.remove('fechada');p.classList.add('aberta');tocarSom('aceitar');
}
const confetes=()=>el('span',{className:'confetes',ariaHidden:'true'},...Array.from({length:36},(_,n)=>el('i',{style:`left:${(n*29+7)%100}%;background:${tonsProva.iris[n%8]};animation-delay:${(n%12)*.11+.5}s;animation-duration:${2+(n%5)*.35}s`})));
function desenharFesta(v){
  const{id,k,aberta}=festa,j=jogadores.get(id),q=conquistas(j),m=listaDeProva().find(x=>x.k===k),resto=moldurasNovas().length;
  const botao=(texto,classe,faz)=>el('button',{type:'button',className:classe,textContent:texto,onclick:faz});
  const novo=el('div',{className:'prova festa '+(aberta?'aberta':'fechada')},
    el('i',{className:'prova-chao',ariaHidden:'true'}),el('i',{className:'prova-luz',ariaHidden:'true'}),
    el('div',{className:'prova-nome'},el('strong',{textContent:m.nome}),el('small',{textContent:curtoNome(j)+' · '+(m.pede?m.pede+' jogos pelo clube':'um selo Ultimate')})),
    el('div',{className:'prova-palco'},el('i',{className:'prova-pedestal',ariaHidden:'true'}),el('span',{className:'prova-carta m-'+k},cartaoColecao(j,q,'',k))),
    el('i',{className:'prova-pano e',ariaHidden:'true'}),el('i',{className:'prova-pano d',ariaHidden:'true'}),el('i',{className:'prova-sanefa',ariaHidden:'true'}),
    el('div',{className:'festa-anuncio'},el('small',{textContent:resto>1?`1 de ${resto} novas`:'Moldura nova'}),el('strong',{textContent:curtoNome(j)}),botao('Abrir a cortina','prova-confirmar',abrirFesta)),
    el('div',{className:'festa-botoes'},botao('Confirmar','prova-confirmar',()=>acabarFesta(true)),botao('Agora não','festa-depois',()=>acabarFesta(false))),
    confetes());
  const palco=v.querySelector('.prova');
  if(palco)palco.replaceWith(novo);else v.replaceChildren(voltarColecao('Molduras'),novo);
  caberNoEcra();
}
function desenharProva(){
  if(festa&&jogadores.has(festa.id))return desenharFesta($('vMolduras'));
  const v=$('vMolduras'),elenco=elencoDeProva();provaVez=(provaVez%elenco.length+elenco.length)%elenco.length;
  const{j,q,ed}=elenco[provaVez],lista=listaDeProva(),atualDele=molduraDaCarta(j,q)||q.nivel[0],k=provaMoldura||atualDele,m=lista.find(x=>x.k===k),tem=!!m&&temMoldura(j,q,k);
  const carta=cartaoColecao(j,q,ed,m?k:undefined);
  const falta=m&&!tem?m.pede?q.jogos==null?'Por ganhar':`Faltam ${m.pede-q.jogos} jogos`:'Precisa de um selo Ultimate':'';
  const seta=(s,t,nome)=>elenco.length>1?el('button',{type:'button',className:'prova-seta '+(s<0?'antes':'depois'),textContent:t,ariaLabel:nome,onclick:()=>trocarProva(s)}):'';
  const palco=v.querySelector('.prova'),novo=el('div',{className:'prova'+(palco?.classList.contains('fechada')?' fechada':'')},
    el('i',{className:'prova-chao',ariaHidden:'true'}),el('i',{className:'prova-luz',ariaHidden:'true'}),
    el('button',{type:'button',className:'prova-nome',onclick:()=>abrirDaMoldura(m||lista[0])},el('strong',{textContent:m?m.nome:'Sem moldura'}),el('small',{textContent:m?m.como:'Ainda não chegou aos '+lista[0].pede+' jogos'})),
    el('div',{className:'prova-palco'},el('i',{className:'prova-pedestal',ariaHidden:'true'}),el('button',{type:'button',className:'carta-livro prova-carta',ariaLabel:'Carta de '+nomeDe(j),onclick:()=>abrirCartao(j.id)},carta),seta(-1,'‹','Jogador anterior'),seta(1,'›','Jogador seguinte')),
    el('i',{className:'prova-pano e',ariaHidden:'true'}),el('i',{className:'prova-pano d',ariaHidden:'true'}),el('i',{className:'prova-sanefa',ariaHidden:'true'}),
    el('button',{type:'button',className:'prova-confirmar',disabled:!tem||k===atualDele,textContent:falta||(k===atualDele?'É a moldura dele':'Confirmar'),onclick:()=>{provaMoldura=null;guardarNaCarta(j.id,{moldura:k===q.nivel[0]?'':k},desenharProva)}}),
    el('div',{className:'prova-roupa',role:'group',ariaLabel:'Molduras'},...lista.map(x=>{
      const ganha=temMoldura(j,q,x.k),b=el('button',{type:'button',className:'prova-peca m-'+x.k+(ganha?'':' fechada-p'),ariaPressed:String(x.k===k),ariaLabel:x.nome+(ganha?'':', por ganhar'),onclick:()=>x.k!==k&&mudarProva(()=>{provaMoldura=x.k})});
      b.innerHTML=molduraSozinha(x.k,ganha);b.append(el('span',{textContent:x.k==='lenda'?'Lenda':x.nome}));return b;
    })));
  if(palco)palco.replaceWith(novo);else v.replaceChildren(voltarColecao('Molduras'),novo);
  caberNoEcra();
}
// a cortina fecha, troca e abre
function mudarProva(muda){
  const p=$('vMolduras').querySelector('.prova');muda();
  if(!p||semMovimento.matches)return desenharProva();
  p.classList.add('fechada');tocarSom('pagina');
  setTimeout(()=>{desenharProva();requestAnimationFrame(()=>requestAnimationFrame(()=>$('vMolduras').querySelector('.prova')?.classList.remove('fechada')))},260);
}
function trocarProva(s){
  if(festa||elencoDeProva().length<2)return false;
  mudarProva(()=>{provaVez+=s;provaMoldura=null});return true;
}
function paginaMolduras(){
  const v=$('vMolduras');if(!jogadores.size)return semJogadores(v,'Molduras');
  // só ao entrar a cortina abre; voltar de um perfil ou chegarem dados novos não a mexe
  const entra=atual!=='molduras'&&atual!=='perfil';
  partidaDasMolduras();
  if(entra){provaVez=0;provaMoldura=null;festa=proximaFesta();v.replaceChildren()}
  desenharProva();
  if(!entra||festa||semMovimento.matches)return;
  const p=v.querySelector('.prova');p.classList.add('fechada','sem-pressa');p.offsetWidth;
  requestAnimationFrame(()=>requestAnimationFrame(()=>p.classList.remove('fechada')));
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

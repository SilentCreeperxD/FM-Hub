/* ---------- Visita guiada ----------
   Um cartão que não tapa o ecrã: em cada passo diz o que experimentar ali e só avança quando se quiser.
   Começa no cartão de boas-vindas e pode rever-se nas Definições. */
// cada coisa a experimentar: [texto, o que se toca (fica a piscar), endereço que a dá por feita, ecrã onde se faz]
// (sem ecrã próprio, é o do passo; 'menu' abre o ☰). onde: como se chega lá, no telemóvel e no computador
const fichaDeExemplo=()=>'j/'+encodeURIComponent(plantelAtual()[0]?.id??'');
const passosVisita=[
  {v:'hoje',t:'Clube',p:'Como está a época e o que pede a tua atenção. É aqui que começas.',onde:['Clube, na barra de baixo.','Clube, na barra da esquerda.'],
    fazer:[['Toca num jogador em destaque','#vHoje .destaques-h a[href^="#j/"]',/^#j\//],['Abre os alertas, por baixo dos destaques','#vHoje a[href="#alertas"]',/^#alertas/]]},
  {v:'alertas',t:'Por tratar',p:'Contratos a acabar e outros avisos, do mais urgente para o menos.',onde:['Clube, no bloco dos alertas.','Clube, nos alertas por baixo dos destaques.'],
    fazer:[['Toca no nome de um aviso para ver o jogador','#vAlertas a[href^="#j/"]',/^#j\//],['Marca um aviso como lido no ✓','#vAlertas .li-alerta'],['Cria uma tarefa para fazeres no jogo','#vAlertas button.sec:not(.li-alerta)']]},
  {v:'plantel',t:'Plantel',p:'Os teus jogadores.',onde:['Plantel, na barra de baixo.','Plantel, na barra da esquerda.'],
    fazer:[['Filtra por posição','#filtros button'],['Toca num jogador para abrir o perfil','#vPlantel a.cartao',/^#j\//],['No perfil, desliza e vê o menu +','button:has(>.mais-sinal)',null,fichaDeExemplo]]},
  {v:'planeamento',t:'Planeamento',p:'O teu onze de hoje e das próximas épocas.',onde:['Plantel, depois Onze no topo.','Plantel, depois Campo por baixo, na barra da esquerda.'],
    fazer:[['Escolhe outra época','#vPlaneamento .pl-escolha button'],['Toca numa posição do campo','#vPlaneamento .peca']]},
  {v:'estatisticas',t:'Época',p:'Os números da época e quem lidera.',onde:['Plantel, depois Estatísticas no topo.','Plantel, depois Época por baixo, na barra da esquerda.'],
    fazer:[['Muda entre Individuais, Posições e Equipa','#vEstatisticas button'],['Vê a Classificação, por cima','#abasPlano button:nth-child(2),#submenu button:nth-child(5)',/^#classificacao/]]},
  {v:'estante',t:'Coleção',p:'As cartas e os livros do teu clube, que se vão completando com as épocas.',onde:['Coleção, na barra de baixo. Cada livro abre-se na estante.','Coleção, na barra da esquerda. Cada livro abre-se na estante.'],
    fazer:[['A estante: toca num livro para o abrir','#vEstante .na-estante',/^#(cartas|stamps|molduras|edicoes)/],['Álbum de cartas: toca numa carta para a ver em grande','#colecao button:has(.colecao)',null,'cartas'],
      ['Livro de Selos: toca num selo para saber como se ganha','#vStamps button:has(.casa-s)',null,'stamps'],['Molduras: mudam com os jogos pelo clube','#vMolduras .prova-roupa, #vMolduras .livro',null,'molduras'],
      ['Edições: as cartas especiais','#vEdicoes .folha, #vEdicoes .livro',null,'edicoes']]},
  {v:'financas',t:'Finanças',p:'O saldo, os salários e os contratos.',onde:['Finanças, na barra de baixo. Os separadores estão no topo.','Finanças, na barra da esquerda. Os separadores abrem por baixo.'],
    fazer:[['Abre Plantel e contratos','#submenu button:nth-child(2)',/^#salarios/],['Abre o Mercado','#submenu button:nth-child(3)',/^#transferencias/]]},
  {v:'simulador',t:'Simulador',p:'Experimenta vendas e contratações antes de as fazeres no jogo. Os teus dados não mudam.',onde:['Finanças, depois Mercado nos separadores do topo.','Finanças, depois Mercado por baixo, na barra da esquerda.'],
    fazer:[['Carrega em «Criar um plano»','#vSimulador button.criar-plano'],['Junta quem sai ou quem entra e vê o que muda','#vSimulador select, #vSimulador input']]},
  {v:'epocas',t:'Legado',p:'A história que vais fazendo: épocas, troféus e outras surpresas.',onde:['Legado, na barra de baixo. Épocas e Museu estão por cima do conteúdo.','Legado, na barra da esquerda. Épocas e Museu estão por cima do conteúdo.'],
    fazer:[['Regista uma classificação ou um troféu','#vLegado button.sec, #vLegado summary'],['Abre o Museu, por cima','#abasPlano button:nth-child(2)',/^#museu/]]},
  {v:'gloria',t:'A Caminhada',p:'Os miúdos da formação, a caminho de lendas. A estrada conta os jogos pelo clube.',onde:['Clube, no botão A Caminhada.','Clube, no botão A Caminhada.'],
    fazer:[['Escolhe quem queres seguir','#vLegado select, #vLegado button:not(.seta-painel):not(.tut-q)'],['Toca num jogador para ver o percurso dele','#vLegado .bola-c']]},
  {v:'goat',t:'GOAT',p:'Os teus jogadores no meio dos maiores de sempre.',onde:['Clube, no botão G.O.A.T, ou Legado, Lendas, GOAT.','Clube, no botão G.O.A.T, ou Legado, Lendas, GOAT.'],
    fazer:[['Toca num nome para ver de onde vêm os pontos','#vLegado .goat-col'],['Abre um dos Top','#vLegado .goat-faixa'],['Experimenta «Só o meu clube»','#vLegado section.goat .filtros button:nth-child(2)']]},
  {v:'hoje',t:'Temas',p:'No menu ☰ escolhes o aspeto da app. Só um destes três fica ligado de cada vez:',onde:['☰, no canto de cima à direita.','☰, no canto de cima à direita.'],
    fazer:[['Abre o menu ☰','#abrirMenu'],['Experimenta um tema no menu','#temasCaixa button',null,'menu'],['Pré-visualiza um tema sazonal, aqui no cartão','aside.visita .epocas-v button']]},
  {v:'dados',t:'Atualizar',p:'Jogaste mais uns meses? O FM HUB Sync, um programa para o PC, lê o teu save sem o alterar e traz as novidades.',onde:['☰, depois Dados.','☰, depois Dados.'],
    fazer:[['Vê como arranjar o FM HUB Sync','#ajudaSync summary']]}
];
// o que conta como estar no ecrã de um passo (abrir um jogador ou um submenu não é sair)
const doPasso={plantel:['perfil','onze'],estante:['cartas','stamps','molduras','edicoes','conquistas'],financas:['salarios','transferencias'],epocas:['museu'],goat:['lendas','onzeh','antigos'],hoje:['mudancas'],planeamento:['onze','reforcos'],estatisticas:['classificacao','jogos'],dados:['copias']};
// a visita curta, à chegada: quatro ecrãs, uma coisa em cada um. A completa fica nas Definições
const passosCurtos=()=>[['hoje',0],['plantel',1],['estante',0],['gloria',[...seguidos.values()].includes('segue')?1:0]].map(([v,i])=>{const x=passosVisita.find(y=>y.v===v);return{...x,fazer:[x.fazer[i]]}});
function acabouCurta(){
  const d=janela('Visita à app','fim-visita');
  d.append(el('h2',{textContent:'Já conheces o essencial'}),el('p',{textContent:`A visita completa passa por ${passosVisita.length} ecrãs: finanças, simulador, legado e outros. Está sempre nas Definições.`}),
    el('div',{className:'accoes'},el('button',{type:'button',textContent:'Ver a visita completa',onclick:()=>{d.close();visitar()}}),el('button',{type:'button',className:'sec',textContent:'Agora não',onclick:()=>{d.close();soltarConquista()}})));
  d.addEventListener('cancel',()=>soltarConquista());abrirJanela(d);
}
function visitar(curta=false){
  if(!jogadores.size||document.querySelector('.visita'))return;
  // o aviso das conquistas espera pelo fim da visita
  calarConquista();chegada=false;document.querySelector('.chegada')?.remove();
  const passos=curta?passosCurtos():passosVisita;let n=0,k=0,pequeno=false,marca=0;
  const feitas=new Set,
    conta=el('small'),titulo=el('h2',{id:'visitaTitulo'}),texto=el('p'),lista=el('ul',{className:'fazer'}),
    sync=el('div',{},el('ol',{className:'passos'},
      el('li',{textContent:'No PC, abre o FM HUB Sync.'}),
      el('li',{className:'so-toque',textContent:'Com o telemóvel no mesmo Wi-Fi, aponta a câmara ao código QR do PC. Depois da primeira vez, basta "Ir buscar ao PC".'}),
      el('li',{className:'so-rato',textContent:'Carrega em "Abrir o FM HUB neste PC". Para o telemóvel, aponta-lhe a câmara ao código QR.'}),
      el('li',{textContent:'Vê o que muda antes de gravar.'})),
      el('small',{textContent:'Encontras isto no menu, em Atualizar.'}),
      el('div',{className:'pacotes-v'},el('b',{textContent:'Caras e emblemas'}),
        el('p',{textContent:'O Sync leva para a app as imagens dos pacotes que tiveres na pasta graphics do FM. Recomendamos:'}),
        el('ul',{},el('li',{textContent:'Caras: Cut-Out Player Faces Megapack'}),el('li',{textContent:'Emblemas: TCM Logos Megapack'})),
        el('p',{},el('a',{href:'https://sortitoutsi.net/graphics/style/13/tcm-logos-megapack',target:'_blank',rel:'noopener',textContent:'Ver no sortitoutsi.net'})),
        el('small',{textContent:'São feitos pela comunidade, sem ligação ao FM HUB. Os kits não são precisos: a app ainda não os mostra.'}))),
    // os temas que existem, com uma amostra de cada época e o interruptor ali mesmo
    ligar=el('button',{type:'button',className:'interruptor',role:'switch',ariaLabel:'Ligar o sazonal',ariaChecked:String(!escondidos.has('temas')),onclick:()=>{ligarSazonal(escondidos.has('temas'));ligar.ariaChecked=String(!escondidos.has('temas'));setTimeout(medir,60)}}),
    aspetos=el('div',{},el('ul',{className:'temas-v'},...[['Dinâmico','as cores do emblema do teu clube.'],['Personalizado','as cores que tu escolheres.'],['Sazonal','a app veste-se nestas alturas do ano.']].map(([n,t])=>el('li',{},el('b',{textContent:n}),el('span',{textContent:t})))),
      el('div',{className:'epocas-v'},...Object.entries(nomesTema).filter(([k])=>desenhosTema[k]&&(k!=='santos'||emPortugal())).map(([k,n])=>el('button',{type:'button',ariaPressed:'false',onclick:e=>prever(k,e.currentTarget)},el('i',{},imagemTema(k,0),desenhosTema[k][1]&&imagemTema(k,1)),n))),
      el('small',{textContent:'Toca numa imagem para veres como fica. Não muda a tua escolha.'}),
      el('div',{className:'liga-v'},el('span',{textContent:'Ligar o sazonal'}),ligar)),
    sair=el('button',{type:'button',className:'x-fechar',textContent:'✕',ariaLabel:'Sair da visita',onclick:()=>fechar()}),
    menor=el('button',{type:'button',className:'menor',onclick:()=>{pequeno=!pequeno;pintar()}}),
    agora=el('p',{className:'agora'}),onde=el('p',{className:'onde'}),
    mostraMe=el('button',{type:'button',className:'sec',textContent:'Mostra-me',onclick:()=>{pequeno=false;mostrar(k,true);ajudar()}}),
    dica=el('p',{}),ajuda=el('div',{className:'ajuda-v',role:'status',hidden:true},dica,mostraMe),
    voltar=el('button',{type:'button',className:'sec voltar',onclick:()=>mostrar(k)}),
    antes=el('button',{type:'button',className:'sec',textContent:'Anterior',onclick:()=>k?mostrar(k-1):ir(n-1,passos[n-1].fazer.length-1)}),
    // só se avança depois de experimentar; no fim de um passo volta ao que tenha ficado por fazer
    depois=el('button',{type:'button',onclick:()=>{if(semAlvo())sem.add(chave(k));const j=seguinte();if(j>=0)mostrar(j);else if(n<passos.length-1)ir(n+1);else fechar(curta)}}),
    corpo=el('div',{className:'corpo'},texto,onde,aspetos,lista,sync),
    d=el('aside',{className:'visita'},el('div',{className:'topo'},el('div',{},conta,titulo,agora),menor,sair),corpo,ajuda,voltar,el('div',{className:'accoes'},antes,depois));
  d.setAttribute('aria-labelledby','visitaTitulo');
  const passo=()=>passos[n],chave=i=>n+':'+i,lateral=$('lateral');
  const noPasso=()=>{const v=document.body.dataset.vista,p=passo().v;return v===p||!!doPasso[p]?.includes(v)};
  // o ecrã de cada linha
  const destino=i=>{const x=passo().fazer[i][3];return typeof x==='function'?x():x&&x!=='menu'?x:passo().v};
  const alvo=i=>[...document.querySelectorAll(passo().fazer[i][1])].find(e=>e.offsetParent&&(!d.contains(e)||e.closest('.epocas-v')));
  // se, já no ecrã certo, não há nada em que tocar (sem alertas, por exemplo), não se fica preso
  let assente=false,relogios=[];
  const semAlvo=()=>assente&&passo().fazer[k][3]!=='menu'&&(noPasso()||document.body.dataset.vista===destino(k))&&!alvo(k);
  const pronto=()=>feitas.has(chave(k))||semAlvo();
  const sem=new Set; // linhas sem nada em que tocar, já passadas à frente
  const seguinte=()=>passo().fazer.findIndex((_,i)=>i!==k&&!feitas.has(chave(i))&&!sem.has(chave(i)));
  // a quem está a demorar, diz-se onde é e leva-se lá
  function ajudar(){
    if(!d.isConnected||feitas.has(chave(k)))return;
    ajuda.hidden=false;apontar(true);
    const x=alvo(k);x?.classList.add('visita-ajuda');
    pintarAjuda();medir();
  }
  function pintarAjuda(){
    const ha=alvo(k);
    dica.textContent=ha?`Procura o que está a piscar: «${passo().fazer[k][0]}».`:noPasso()?'Não encontras? Carrega em «Mostra-me» para voltar ao sítio certo.':`Estás noutro ecrã. ${passo().onde[deLado.matches?1:0]}`;
  }
  function esperar(){
    relogios.forEach(clearTimeout);assente=false;ajuda.hidden=true;
    relogios=[setTimeout(()=>{assente=true;pintar()},1500),setTimeout(()=>{if(!pronto())ajudar()},12000)];
  }
  // a amostra de um tema veste a app só enquanto se está neste passo
  function prever(t,b){
    const liga=temaPrevia!==t;temaPrevia=liga?t:'';
    for(const x of aspetos.querySelectorAll('.epocas-v button'))x.ariaPressed=String(liga&&x===b);
    modoDinamico();
  }
  function semPrevia(){if(!temaPrevia)return;temaPrevia='';for(const x of aspetos.querySelectorAll('.epocas-v button'))x.ariaPressed='false';modoDinamico()}
  // o que se está a experimentar fica a piscar no ecrã
  function apontar(rolar){
    marca=0;
    for(const x of document.querySelectorAll('.visita-aqui'))x.classList.remove('visita-aqui','visita-ajuda');
    const x=alvo(k);
    if(!x)return;
    x.classList.add('visita-aqui');if(!ajuda.hidden)x.classList.add('visita-ajuda');
    if(!rolar)return;
    if(d.contains(x))return x.scrollIntoView({block:'nearest'});
    x.scrollIntoView({block:'center',inline:'nearest'});
    // se o cartão o tapa, sobe-se a página; se mesmo assim tapar, encolhe (a primeira linha de cada passo fica aberta, para se ler o que é)
    const c=d.getBoundingClientRect(),tapa=r=>r.bottom>c.top&&r.top<c.bottom&&r.right>c.left&&r.left<c.right;
    const r=x.getBoundingClientRect();
    if(tapa(r))scrollBy({top:r.bottom-c.top+16,behavior:'instant'});
    if(k&&!pequeno&&tapa(x.getBoundingClientRect())){pequeno=true;pintar()}
    // com o telemóvel deitado sobra pouco ecrã entre o topo e o cartão: se não se consegue tocar, encolhe também na primeira linha
    const r2=x.getBoundingClientRect(),e=document.elementFromPoint(r2.x+r2.width/2,r2.y+r2.height/2);
    if(innerHeight<500&&!deLado.matches&&!pequeno&&!x.contains(e)&&!e?.contains(x)){pequeno=true;pintar();x.scrollIntoView({block:'center',inline:'nearest'})}
  }
  function medir(){
    // no telemóvel o cartão assenta por cima da barra de menus, e a página ganha espaço para rolar até ao fim
    d.style.bottom=deLado.matches?'':document.querySelector('nav').offsetHeight+8+'px';
    // no computador o ☰ abre à direita: o cartão afasta-se para o lado
    d.style.right=deLado.matches&&d.parentElement===lateral?lateral.offsetWidth+20+'px':'';
    document.body.style.setProperty('--visita',d.offsetHeight+'px');
  }
  function pintar(){
    const{t,p,fazer}=passo();
    const ja=fazer.filter((_,i)=>feitas.has(chave(i))).length;
    conta.textContent=`${n+1} de ${passos.length}`+(pequeno&&ja?` · ✓ ${ja}/${fazer.length}`:'');titulo.textContent=t;texto.textContent=p;
    onde.replaceChildren(el('b',{textContent:'Onde:'}),el('span',{textContent:passo().onde[deLado.matches?1:0]}));
    agora.textContent=fazer[k][0];agora.hidden=!pequeno;
    lista.replaceChildren(...fazer.map(([x],i)=>el('li',{className:[feitas.has(chave(i))&&'visto',i===k&&'atual'].filter(Boolean).join(' ')},
      el('button',{type:'button',ariaCurrent:i===k?'step':'false',onclick:()=>mostrar(i,true)},el('span',{textContent:x})))));
    sync.hidden=passo().v!=='dados';aspetos.hidden=t!=='Temas';
    antes.hidden=!n&&!k;depois.textContent=n<passos.length-1||seguinte()>=0?'Seguinte':'Concluir';
    depois.classList.toggle('pronto',feitas.has(chave(k)));depois.disabled=!pronto();
    if(semAlvo()){ajuda.hidden=false;dica.textContent='Aqui ainda não há nada para experimentar. Podes seguir.';mostraMe.hidden=true}
    else{mostraMe.hidden=false;if(feitas.has(chave(k)))ajuda.hidden=true;else if(!ajuda.hidden)pintarAjuda()}
    voltar.hidden=noPasso()||lateral.matches(':popover-open');voltar.textContent=`Voltar a ${t}`;
    d.classList.toggle('pequeno',pequeno);
    menor.textContent=pequeno?'▴':'▾';menor.ariaLabel=pequeno?'Mostrar as indicações':'Esconder as indicações';menor.ariaExpanded=String(!pequeno);
    medir();apontar();
  }
  // mostra a linha i: vai ao ecrã dela, abre o menu se for lá, e aponta o que se toca
  function mostrar(i,tocada){
    k=i;esperar();
    // no telemóvel, fora da primeira linha, o cartão encolhe para se ver o ecrã (menos quando o que se toca está nele)
    pequeno=!deLado.matches&&(k>0||!!tocada)&&!passo().fazer[k][1].startsWith('aside.visita');
    const menu=passo().fazer[k][3]==='menu',v=destino(k);
    if(!menu&&lateral.matches(':popover-open'))lateral.hidePopover();
    if(location.hash!=='#'+v){scrollTo(0,0);location.replace('#'+v)}
    if(menu&&!lateral.matches(':popover-open'))lateral.showPopover();
    pintar();
    // o ecrã só se pinta depois de o endereço mudar (os livros da Coleção ainda abrem a capa)
    setTimeout(()=>{pintar();apontar(true)},menu?260:120);
    lista.children[k]?.scrollIntoView({block:'nearest'});
  }
  function ir(i,linha=0){
    n=i;corpo.scrollTop=0;semPrevia();
    const v=passo().v;
    // a visita já explica estes ecrãs: o pop-up de cada um fica para o "?"
    if(tutoriais[v])try{localStorage.setItem('fmhub.tutoriais',JSON.stringify([...new Set([...tutoriaisVistos(),v])]))}catch{}
    mostrar(linha);corpo.scrollTop=0;
  }
  const feito=i=>{if(!feitas.has(chave(i))){feitas.add(chave(i));pintar()}};
  const toque=e=>{passo().fazer.forEach(([,sel],i)=>{const meu=d.contains(e.target);if((meu?sel.startsWith('aside.visita'):noPasso()||/^(molduras|edicoes|stamps|cartas)$/.test(destino(i))&&document.body.dataset.vista===destino(i))&&e.target.closest?.(sel))feito(i)})};
  const mudou=()=>setTimeout(()=>{if(!d.isConnected)return;// ir a um ecrã pela mão da visita não conta como experimentado
    if(location.hash!=='#'+destino(k))passo().fazer.forEach(([,,h],i)=>{if(h?.test(location.hash))feito(i)});pintar()},60);
  // no telemóvel, assim que se mexe na página o cartão encolhe e deixa ver tudo
  const afastar=e=>{if(!pequeno&&!deLado.matches&&!d.contains(e.target)){pequeno=true;pintar()}};
  // o ☰ abre por cima de tudo: o cartão muda-se para dentro dele, para continuar à vista
  const noMenu=e=>{(e.newState==='open'?lateral:document.body).append(d);pintar()};
  const tecla=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open],[popover]:popover-open'))fechar()};
  const vigia=new MutationObserver(()=>{marca||=setTimeout(apontar,200)});
  function fechar(acabou=false){
    semPrevia();lateral.removeEventListener('toggle',noMenu);if(lateral.matches(':popover-open'))lateral.hidePopover();
    removeEventListener('resize',medir);removeEventListener('hashchange',mudou);
    document.removeEventListener('click',toque,true);document.removeEventListener('click',afastar);document.removeEventListener('touchmove',afastar);document.removeEventListener('wheel',afastar);document.removeEventListener('change',toque,true);document.removeEventListener('keydown',tecla);
    vigia.disconnect();clearTimeout(marca);relogios.forEach(clearTimeout);d.remove();document.body.classList.remove('em-visita');
    for(const x of document.querySelectorAll('.visita-aqui'))x.classList.remove('visita-aqui','visita-ajuda');
    tocarSom('fechar');if(!acabou)soltarConquista();
    // já no Clube não há mudança de endereço: pinta-se outra vez, para voltar a faixa
    // mudar de ecrã fecha as janelas abertas: a do fim só se mostra depois
    const fim=()=>acabou&&setTimeout(acabouCurta,80);
    if(location.hash==='#hoje'){navegar();fim()}else{addEventListener('hashchange',fim,{once:true});location.replace('#hoje')}
  }
  lateral.addEventListener('toggle',noMenu);
  addEventListener('resize',medir);addEventListener('hashchange',mudou);
  document.addEventListener('click',toque,true);document.addEventListener('click',afastar);document.addEventListener('touchmove',afastar,{passive:true});document.addEventListener('wheel',afastar,{passive:true});document.addEventListener('change',toque,true);document.addEventListener('keydown',tecla);
  document.body.classList.add('em-visita');document.body.append(d);
  vigia.observe(document.querySelector('main')||document.body,{childList:true,subtree:true});
  ir(0);
}

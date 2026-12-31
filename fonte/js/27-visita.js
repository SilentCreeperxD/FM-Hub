/* ---------- Visita guiada ----------
   Um cartão que não tapa o ecrã: em cada passo diz o que experimentar ali e só avança quando se quiser.
   Começa no cartão de boas-vindas e pode rever-se nas Definições. */
// cada coisa a experimentar: [texto, o que se toca (fica a piscar), endereço que também a dá por feita]
const passosVisita=[
  {v:'hoje',t:'Clube',p:'Como está a época e o que pede a tua atenção. É aqui que começas.',
    fazer:[['Toca num jogador em destaque','#vHoje a[href^="#j/"]',/^#j\//],['Abre os alertas, por baixo dos destaques','#vHoje a[href="#alertas"]',/^#alertas/]]},
  {v:'alertas',t:'Por tratar',p:'Contratos a acabar e outros avisos, do mais urgente para o menos.',
    fazer:[['Toca no nome de um aviso para ver o jogador','#vAlertas a[href^="#j/"]',/^#j\//],['Marca um aviso como lido no ✓','#vAlertas .li-alerta'],['Cria uma tarefa para fazeres no jogo','#vAlertas button.sec:not(.li-alerta)']]},
  {v:'plantel',t:'Plantel',p:'Os teus jogadores.',
    fazer:[['Filtra por posição','#filtros button'],['Toca num jogador para abrir o perfil','#vPlantel a.cartao',/^#j\//],['No perfil, desliza e vê o menu +','button:has(>.mais-sinal)']]},
  {v:'planeamento',t:'Planeamento',p:'O teu onze de hoje e das próximas épocas.',
    fazer:[['Escolhe outra época','#vPlaneamento .pl-escolha button'],['Toca numa posição do campo','#vPlaneamento .peca']]},
  {v:'estatisticas',t:'Época',p:'Os números da época e quem lidera.',
    fazer:[['Muda entre Individuais, Posições e Equipa','#vEstatisticas button'],['Vê a Classificação, por cima','#abasPlano button:nth-child(2)',/^#classificacao/]]},
  {v:'estante',t:'Coleção',p:'As cartas e os livros do teu clube, que se vão completando com as épocas.',
    fazer:[['Abre o Álbum de cartas','#vEstante .na-estante',/^#cartas/],['Toca numa carta para a ver em grande','#colecao button:has(.colecao)'],['No Livro de Selos, toca num selo para saber como se ganha','#vStamps button:has(.casa-s)']]},
  {v:'financas',t:'Finanças',p:'O saldo, os salários e os contratos.',
    fazer:[['Abre Plantel e contratos','#submenu button:nth-child(2)',/^#salarios/],['Abre o Mercado','#submenu button:nth-child(3)',/^#transferencias/]]},
  {v:'simulador',t:'Simulador',p:'Experimenta vendas e contratações antes de as fazeres no jogo. Os teus dados não mudam.',
    fazer:[['Carrega em «Criar um plano»','#vSimulador button:not(.seta-painel):not(.tut-q)'],['Junta quem sai ou quem entra e vê o que muda','#vSimulador select, #vSimulador input']]},
  {v:'epocas',t:'Legado',p:'A história que vais fazendo: épocas, troféus e outras surpresas.',
    fazer:[['Regista uma classificação ou um troféu','#vLegado button.sec, #vLegado summary'],['Abre o Museu, por cima','#abasPlano button:nth-child(2)',/^#museu/]]},
  {v:'gloria',t:'A Caminhada',p:'Os miúdos da formação, a caminho de lendas. A estrada conta os jogos pelo clube.',
    fazer:[['Escolhe quem queres seguir','#vLegado select, #vLegado button:not(.seta-painel):not(.tut-q)'],['Toca num jogador para ver o percurso dele','#vLegado .bola-c']]},
  {v:'goat',t:'GOAT',p:'Os teus jogadores no meio dos maiores de sempre.',
    fazer:[['Toca num nome para ver de onde vêm os pontos','#vLegado .goat-col'],['Abre um dos Top','#vLegado .goat-faixa'],['Experimenta «Só o meu clube»','#vLegado section.goat .filtros button:nth-child(2)']]},
  {v:'hoje',t:'Temas',p:'No menu ☰ escolhes o aspeto da app. Só um destes três fica ligado de cada vez:',
    fazer:[['Abre o menu ☰','#abrirMenu'],['Experimenta um tema','#temasCaixa button']]},
  {v:'dados',t:'Atualizar',p:'Jogaste mais uns meses? O FM HUB Sync, um programa para o PC, lê o teu save sem o alterar e traz as novidades.',
    fazer:[['Vê como arranjar o FM HUB Sync','#ajudaSync summary']]}
];
// o que conta como estar no ecrã de um passo (abrir um jogador ou um submenu não é sair)
const doPasso={plantel:['perfil','onze'],estante:['cartas','stamps','molduras','edicoes','conquistas'],financas:['salarios','transferencias'],epocas:['museu'],goat:['lendas','onzeh','antigos'],hoje:['mudancas'],planeamento:['onze','reforcos'],estatisticas:['classificacao','jogos'],dados:['copias']};
function visitar(){
  if(!jogadores.size||document.querySelector('.visita'))return;
  // o aviso das conquistas espera pelo fim da visita
  calarConquista();chegada=false;document.querySelector('.chegada')?.remove();
  let n=0,pequeno=false,marca=0;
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
      el('div',{className:'epocas-v'},...Object.entries(nomesTema).filter(([k])=>desenhosTema[k]&&(k!=='santos'||emPortugal())).map(([k,n])=>el('span',{},el('i',{},imagemTema(k,0),desenhosTema[k][1]&&imagemTema(k,1)),n))),
      el('div',{className:'liga-v'},el('span',{textContent:'Ligar o sazonal'}),ligar)),
    sair=el('button',{type:'button',className:'x-fechar',textContent:'✕',ariaLabel:'Sair da visita',onclick:()=>fechar()}),
    menor=el('button',{type:'button',className:'menor',onclick:()=>{pequeno=!pequeno;pintar()}}),
    voltar=el('button',{type:'button',className:'sec voltar',onclick:()=>{location.hash='#'+passosVisita[n].v}}),
    antes=el('button',{type:'button',className:'sec',textContent:'Anterior',onclick:()=>ir(n-1)}),
    depois=el('button',{type:'button',onclick:()=>n<passosVisita.length-1?ir(n+1):fechar()}),
    corpo=el('div',{className:'corpo'},texto,aspetos,lista,sync),
    d=el('aside',{className:'visita'},el('div',{className:'topo'},el('div',{},conta,titulo),menor,sair),corpo,voltar,el('div',{className:'accoes'},antes,depois));
  d.setAttribute('aria-labelledby','visitaTitulo');
  const passo=()=>passosVisita[n],chave=i=>n+':'+i;
  const noPasso=()=>{const v=document.body.dataset.vista,p=passo().v;return v===p||!!doPasso[p]?.includes(v)};
  // o que falta experimentar fica a piscar no ecrã
  function apontar(){
    marca=0;
    for(const x of document.querySelectorAll('.visita-aqui'))x.classList.remove('visita-aqui');
    for(const[i,[,sel]]of passo().fazer.entries()){
      if(feitas.has(chave(i)))continue;
      const x=[...document.querySelectorAll(sel)].find(e=>e.offsetParent&&!d.contains(e));
      if(x){x.classList.add('visita-aqui');break}
    }
  }
  function medir(){
    // no telemóvel o cartão assenta por cima da barra de menus, e a página ganha espaço para rolar até ao fim
    d.style.bottom=deLado.matches?'':document.querySelector('nav').offsetHeight+8+'px';
    document.body.style.setProperty('--visita',d.offsetHeight+'px');
  }
  function pintar(){
    const{t,p,fazer}=passo();
    const ja=fazer.filter((_,i)=>feitas.has(chave(i))).length;
    conta.textContent=`${n+1} de ${passosVisita.length}`+(pequeno&&ja?` · ✓ ${ja}/${fazer.length}`:'');titulo.textContent=t;texto.textContent=p;
    lista.replaceChildren(...fazer.map(([x],i)=>el('li',{className:feitas.has(chave(i))?'feito':''},el('span',{textContent:x}))));
    sync.hidden=passo().v!=='dados';aspetos.hidden=t!=='Temas';
    antes.hidden=!n;depois.textContent=n<passosVisita.length-1?'Seguinte':'Concluir';
    depois.classList.toggle('pronto',fazer.every((_,i)=>feitas.has(chave(i))));
    voltar.hidden=noPasso();voltar.textContent=`Voltar a ${t}`;
    d.classList.toggle('pequeno',pequeno);
    menor.textContent=pequeno?'▴':'▾';menor.ariaLabel=pequeno?'Mostrar as indicações':'Esconder as indicações';menor.ariaExpanded=String(!pequeno);
    medir();apontar();
  }
  function ir(i){
    n=i;pequeno=false;corpo.scrollTop=0;
    const v=passo().v;
    // a visita já explica estes ecrãs: o pop-up de cada um fica para o "?"
    if(tutoriais[v])try{localStorage.setItem('fmhub.tutoriais',JSON.stringify([...new Set([...tutoriaisVistos(),v])]))}catch{}
    if(location.hash!=='#'+v)location.replace('#'+v);
    scrollTo(0,0);pintar();
    // o ecrã só se pinta depois de o endereço mudar
    setTimeout(pintar,80);
  }
  const feito=i=>{if(!feitas.has(chave(i))){feitas.add(chave(i));pintar()}};
  const toque=e=>{if(!d.contains(e.target)&&noPasso())passo().fazer.forEach(([,sel],i)=>{if(e.target.closest?.(sel))feito(i)})};
  const mudou=()=>setTimeout(()=>{if(!d.isConnected)return;passo().fazer.forEach(([,,h],i)=>{if(h?.test(location.hash))feito(i)});pintar()},60);
  // no telemóvel, assim que se mexe na página o cartão encolhe e deixa ver tudo
  const afastar=e=>{if(!pequeno&&!deLado.matches&&!d.contains(e.target)){pequeno=true;pintar()}};
  const tecla=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open],[popover]:popover-open'))fechar()};
  const vigia=new MutationObserver(()=>{marca||=setTimeout(apontar,200)});
  function fechar(){
    removeEventListener('resize',medir);removeEventListener('hashchange',mudou);
    document.removeEventListener('click',toque,true);document.removeEventListener('click',afastar);document.removeEventListener('touchmove',afastar);document.removeEventListener('wheel',afastar);document.removeEventListener('change',toque,true);document.removeEventListener('keydown',tecla);
    vigia.disconnect();clearTimeout(marca);d.remove();document.body.classList.remove('em-visita');
    for(const x of document.querySelectorAll('.visita-aqui'))x.classList.remove('visita-aqui');
    tocarSom('fechar');soltarConquista();
    // já no Clube não há mudança de endereço: pinta-se outra vez, para voltar a faixa
    if(location.hash==='#hoje')navegar();else location.replace('#hoje');
  }
  addEventListener('resize',medir);addEventListener('hashchange',mudou);
  document.addEventListener('click',toque,true);document.addEventListener('click',afastar);document.addEventListener('touchmove',afastar,{passive:true});document.addEventListener('wheel',afastar,{passive:true});document.addEventListener('change',toque,true);document.addEventListener('keydown',tecla);
  document.body.classList.add('em-visita');document.body.append(d);
  vigia.observe(document.querySelector('main')||document.body,{childList:true,subtree:true});
  ir(0);
}

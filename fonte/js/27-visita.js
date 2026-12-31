/* ---------- Visita guiada ----------
   Sete passos por cima dos ecrãs verdadeiros: ilumina o botão do menu de cada um e diz para que serve.
   Começa no cartão de boas-vindas e pode rever-se nas Definições. */
const passosVisita=[
  ['hoje','#navHoje','Clube','Como está a época e o que pede a tua atenção. É aqui que começas.'],
  ['plantel','#navPlantel','Plantel','Os teus jogadores. Toca num deles para abrir o perfil.'],
  ['cartas','#navColecao','Coleção','As cartas e os livros do teu clube, que se vão completando com as épocas.'],
  ['financas','#navFinancas','Finanças','O saldo, os salários e os contratos.'],
  ['epocas','#navLegado','Legado','A história que vais fazendo: épocas, troféus e outras surpresas.'],
  ['hoje','#abrirMenu','Temas','No menu escolhes o aspeto da app. Só um destes três fica ligado de cada vez:'],
  ['dados','#abrirMenu','Atualizar','Jogaste mais uns meses? O FM HUB Sync, um programa para o PC, lê o teu save sem o alterar e traz as novidades.']
];
function visitar(){
  if(!jogadores.size||document.querySelector('dialog.visita'))return;
  // o aviso das conquistas espera pelo fim da visita
  calarConquista();chegada=false;document.querySelector('.chegada')?.remove();
  let n=0,alvo;
  const foco=el('div',{className:'foco',ariaHidden:'true'}),conta=el('small'),titulo=el('h2',{id:'visitaTitulo'}),texto=el('p'),
    sync=el('div',{},el('ol',{className:'passos'},
      el('li',{textContent:'No PC, abre o FM HUB Sync.'}),
      el('li',{className:'so-toque',textContent:'Com o telemóvel no mesmo Wi-Fi, aponta a câmara ao código QR do PC. Depois da primeira vez, basta "Ir buscar ao PC".'}),
      el('li',{className:'so-rato',textContent:'Carrega em "Abrir o FM HUB neste PC". Para o telemóvel, aponta-lhe a câmara ao código QR.'}),
      el('li',{textContent:'Vê o que muda antes de gravar.'})),
      el('small',{textContent:'Encontras isto no menu, em Atualizar.'})),
    // os temas que existem, com uma amostra de cada época e o interruptor ali mesmo
    ligar=el('button',{type:'button',className:'interruptor',role:'switch',ariaLabel:'Ligar o sazonal',ariaChecked:String(!escondidos.has('temas')),onclick:()=>{ligarSazonal(escondidos.has('temas'));ligar.ariaChecked=String(!escondidos.has('temas'));setTimeout(arrumar,60)}}),
    aspetos=el('div',{},el('ul',{className:'temas-v'},...[['Dinâmico','as cores do emblema do teu clube.'],['Personalizado','as cores que tu escolheres.'],['Sazonal','a app veste-se nestas alturas do ano.']].map(([n,t])=>el('li',{},el('b',{textContent:n}),el('span',{textContent:t})))),
      el('div',{className:'epocas-v'},...Object.entries(nomesTema).filter(([k])=>desenhosTema[k]&&(k!=='santos'||emPortugal())).map(([k,n])=>el('span',{},el('i',{},imagemTema(k,0),desenhosTema[k][1]&&imagemTema(k,1)),n))),
      el('div',{className:'liga-v'},el('span',{textContent:'Ligar o sazonal'}),ligar)),
    sair=el('button',{type:'button',className:'sec',textContent:'Sair',onclick:()=>d.close()}),
    antes=el('button',{type:'button',className:'sec',textContent:'Anterior',onclick:()=>ir(n-1)}),
    depois=el('button',{type:'button',onclick:()=>n<passosVisita.length-1?ir(n+1):d.close()}),
    balao=el('div',{className:'balao'},conta,titulo,texto,aspetos,sync,el('div',{className:'accoes'},sair,antes,depois)),
    d=el('dialog',{className:'visita'},foco,balao);
  d.setAttribute('aria-labelledby','visitaTitulo');
  // o balão fica ao lado do botão iluminado: à direita no menu do computador, senão por cima ou por baixo
  function arrumar(){
    const r=alvo?.getBoundingClientRect(),ha=!!r&&r.width>0,m=12;
    foco.hidden=!ha;balao.style.cssText='';
    if(!ha)return;
    foco.style.cssText=`left:${r.left-4}px;top:${r.top-4}px;width:${r.width+8}px;height:${r.height+8}px`;
    const L=innerWidth,A=innerHeight,w=balao.offsetWidth,h=balao.offsetHeight,entre=(v,max)=>Math.max(m,Math.min(v,max-m));
    const ladoDir=r.right<L/3&&r.right+w+2*m<=L,ladoEsq=!ladoDir&&A<500&&r.left-w-2*m>=0;
    const x=ladoDir?r.right+m:ladoEsq?r.left-w-m:entre(r.left+r.width/2-w/2,L-w);
    const y=ladoDir||ladoEsq?entre(r.top,A-h):r.top>A/2?entre(r.top-h-m,A-h):entre(r.bottom+m,A-h);
    balao.style.cssText=`left:${x}px;top:${y}px`;
  }
  function ir(i){
    n=i;const[vista,sel,t,dica]=passosVisita[n];alvo=document.querySelector(sel);
    conta.textContent=`${n+1} de ${passosVisita.length}`;titulo.textContent=t;texto.textContent=dica;sync.hidden=vista!=='dados';aspetos.hidden=t!=='Temas';
    antes.hidden=!n;depois.textContent=n<passosVisita.length-1?'Seguinte':'Concluir';
    if(location.hash!=='#'+vista)location.replace('#'+vista);
    // o ecrã só se pinta depois de o endereço mudar
    setTimeout(()=>{arrumar();depois.focus({preventScroll:true})},60);
  }
  const outraMedida=()=>arrumar();
  d.addEventListener('close',()=>{removeEventListener('resize',outraMedida);d.remove();soltarConquista();
    // já no Clube não há mudança de endereço: pinta-se outra vez, para voltar a faixa
    if(location.hash==='#hoje')navegar();else location.replace('#hoje')});
  addEventListener('resize',outraMedida);
  document.body.append(d);d.showModal();ir(0);
}

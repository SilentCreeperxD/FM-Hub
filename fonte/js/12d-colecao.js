/* ---------- Coleção: stamps ganhos pelos jogadores ----------
   Nada se grava ao ganhar: refaz-se sempre a partir dos dados desta carreira. Guardam-se só os 4 escolhidos de cada carta
   (nota do jogador, campo "stamps"), o "capitão na final" marcado à mão ("capitao") e o que já foi visto (definições, "stamps"). */
const niveisStamp=[['comum','Comum'],['rara','Incomum'],['epica','Raro'],['lendaria','Épico'],['mitica','Ultimate']];
// [id, nível, nome, como se ganha, pista dos secretos]
const stamps=[
  ['jogos','comum','Cliente habitual','100 jogos pelo clube.'],
  ['golos','comum','Faro de golo','50 golos pelo clube.'],
  ['assist','comum','Servido à mesa','25 assistências pelo clube.'],
  ['limpo25','comum','Porta fechada','25 jogos sem sofrer golos.'],
  ['casa','comum','Feito em casa','Saiu da academia e chegou à equipa principal.','Já cá andava antes de ter cacifo.'],
  ['taca','rara','Noite de taça','Ganhou uma taça.'],
  ['hdj','rara','Dono do espetáculo','15 vezes homem do jogo.'],
  ['golos100','rara','Três dígitos','100 golos pelo clube.'],
  ['limpo100','rara','Muralha','100 jogos sem sofrer golos.'],
  ['premio','rara','Para a vitrina','Ganhou um prémio individual.'],
  ['epoca','rara','Época de sonho','Fechou uma época com média de 7,50 em pelo menos 25 jogos.','Nem o treinador se atreveu a mexer.'],
  ['campeao','epica','Campeão','Ganhou o campeonato.'],
  ['ferro','epica','De ferro','Uma época com 30 ou mais jogos e sem lesões de 3 semanas ou mais.'],
  ['cadeado','epica','Cadeado','5 jogos seguidos sem sofrer golos.'],
  ['artilheiro','epica','Artilheiro','Melhor marcador do clube numa época.'],
  ['golos200','epica','Máquina de golos','200 golos pelo clube.'],
  ['dez','epica','Já é mobília','10 épocas no clube.','Sabe onde se guarda cada chave.'],
  ['champions','lendaria','Rei da Europa','Ganhou a Liga dos Campeões.'],
  ['jogos300','rara','Meio caminho','300 jogos pelo clube.'],
  ['selecao','rara','Hino ao peito','Jogou um grande torneio pela seleção.'],
  ['assist100','epica','Maestro','100 assistências pelo clube.'],
  ['hdj50','lendaria','Noites dele','50 vezes homem do jogo.'],
  ['penta','lendaria','Penta','5 campeonatos ganhos.'],
  ['bola3','lendaria','Trono','3 Bolas de Ouro ao serviço do clube.','Há quem ganhe uma e há quem faça disto hábito.'],
  ['boladeouro','lendaria','Bola de Ouro','O melhor do mundo nesse ano.'],
  ['golos300','lendaria','Fora de série','300 golos pelo clube.'],
  ['maior','lendaria','O Maior','1.º de sempre em jogos ou golos do clube.','Nos recordes, só há um nome no topo.'],
  ['triplete','mitica','Triplete','Campeonato, taça e Liga dos Campeões na mesma época.'],
  ['threepeat','mitica','Three-Peat','Três Ligas dos Campeões seguidas.','Uma é sorte, duas é classe, e depois?'],
  ['capitao','mitica','Capitão Eterno','Da academia, capitão na época da Liga dos Campeões e jogou a final.','Entrou pela mão dos pais, saiu de orelhuda na mão.'],
  ['lenda','mitica','Lenda do Clube','600 jogos pelo clube.']
];
const lugaresStamp=4,stampDe=id=>stamps.find(s=>s[0]===id),ordemStamp=id=>niveisStamp.findIndex(n=>n[0]===stampDe(id)[1]);
const imagens=new Map();
const imagemStamp=(id,ano,extra)=>{const k=id+'|'+(ano||'');if(!imagens.has(k))imagens.set(k,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgStamp(stampDe(id)[1],id,ano||0)));return el('img',{src:imagens.get(k),alt:extra??stampDe(id)[2],draggable:false,className:'stamp'})};
// Os títulos de cada época (pelo ano em que começa): os troféus e o 1.º lugar do campeonato
function titulosDasEpocas(){
  const m=new Map();
  for(const x of historia){
    if(x.apagado||x.tipo!=='trofeu'&&!(x.tipo==='epoca'&&x.lugar===1))continue;
    const n=simples(x.nome),f=formaTaca(x.nome),t=f!=='super'&&/campeoes|champions|libertadores/.test(n)?'cl':f==='liga'||f==='divisao'?'liga':f==='taca'||f==='tacaliga'?'taca':'',a=anoDe(x.epoca);
    if(t&&a)(m.get(a)||m.set(a,new Set()).get(a)).add(t);
  }
  return m;
}
// da academia: a primeira época conhecida da carreira é no nosso clube
const daAcademia=q=>{const l=q.linhas.filter(x=>anoDe(x.ano));if(!clubeBase||q.falta||!l.length)return false;const p=Math.min(...l.map(x=>anoDe(x.ano)));return l.some(x=>anoDe(x.ano)===p&&simples(x.equipa)===simples(clubeBase))};
// A melhor série sem sofrer golos que o Sync já viu (só lê os últimos jogos: fica a maior de todas as importações)
const seguidosDe=id=>printsTodos.reduce((m,p)=>p.id===id&&p.seguidos?.n>(m?.n||0)?p.seguidos:m,null);
// O save só tem as lesões atuais: a época conta se houve pelo menos 3 importações nela e nenhuma apanhou uma paragem de 3 semanas ou mais
const lesaoLonga=l=>!!l?.volta&&!!l.desde&&Date.parse(l.volta)-Date.parse(l.desde)>=21*864e5;
function semParagens(id,a){
  const vistos=new Set();
  for(const p of printsTodos){
    if(p.id!==id||!('lesao' in p))continue;
    if(lesaoLonga(p.lesao)&&[p.lesao.desde,p.lesao.volta].some(d=>anoDe(epocaDe(d))===a))return false;
    const d=p.dataLesao||p.data;if(anoDe(epocaDe(d))===a)vistos.add(d);
  }
  return vistos.size>=3;
}
// O que se calcula uma vez para todos; refaz-se quando os dados mudam
let stampsCalculados=null,finais=[];
function todosOsStamps(){
  if(stampsCalculados)return stampsCalculados;
  const titulos=titulosDasEpocas(),gente=deSempre().map(j=>({j,q:conquistas(j)}));
  const marcadores=new Map();
  for(const[a,l]of epocasDoClube()){if(a>=anoEpoca())continue;const max=Math.max(0,...l.map(y=>y.x.golos||0));if(max)marcadores.set(a,new Set(l.filter(y=>y.x.golos===max).map(y=>y.j.id)))}
  const maxJogos=Math.max(0,...gente.map(x=>x.q.jogos||0)),maxGolos=Math.max(0,...gente.map(x=>x.q.golosClube||0));
  const ctx={titulos,marcadores,maxJogos,maxGolos,finais};
  return stampsCalculados=new Map(gente.map(({j,q})=>[j.id,{j,q,g:ganhosDe(j,q,ctx)}]));
}
// Map id -> ano a escrever no stamp (0: sem ano)
function ganhosDe(j,q,c){
  const g=new Map(),dar=(id,se,ano=0)=>{if(se)g.set(id,Math.max(ano,g.get(id)||0))};
  const jogou=new Set(q.casa.filter(x=>x.jogos>0).map(x=>anoDe(x.ano))),ganhou=(a,t)=>jogou.has(a)&&c.titulos.get(a)?.has(t);
  dar('jogos',q.jogos>=100);dar('lenda',q.jogos>=molduras[0][2]);
  for(const[id,n]of[['golos',50],['golos100',100],['golos200',200],['golos300',300]])dar(id,q.golosClube>=n);
  dar('jogos300',q.jogos>=300);dar('selecao',torneiosDe(j.id).length>0);dar('assist100',q.assistClube>=100);dar('hdj50',q.casa.reduce((s,x)=>s+(x.mec||0),0)>=50);
  dar('penta',[...jogou].filter(a=>c.titulos.get(a)?.has('liga')).length>=5);
  dar('assist',q.assistClube>=25);dar('casa',q.jogos>0&&daAcademia(q));
  if(areaDe(j)==='GR'){dar('limpo25',q.semSofrer>=25);dar('limpo100',q.semSofrer>=100)}
  dar('hdj',q.casa.reduce((s,x)=>s+(x.mec||0),0)>=15);dar('dez',q.anos.length>=10);
  for(const x of q.casa){const a=anoDe(x.ano);dar('epoca',a<anoEpoca()&&x.jogos>=25&&x.nota>=7.5,a+1)}
  for(const a of jogou){
    dar('taca',ganhou(a,'taca'),a+1);dar('campeao',ganhou(a,'liga'),a+1);dar('champions',ganhou(a,'cl'),a+1);
    dar('triplete',ganhou(a,'taca')&&ganhou(a,'liga')&&ganhou(a,'cl'),a+1);
    dar('threepeat',ganhou(a,'cl')&&ganhou(a+1,'cl')&&ganhou(a+2,'cl'),a+3);
    dar('artilheiro',c.marcadores.get(a)?.has(j.id),a+1);
    if(ganhou(a,'cl')&&daAcademia(q))dar('capitao',notas.get(j.id)?.capitao?.includes(String(a))||c.finais.some(f=>anoDe(f.epoca)===a&&f.capitao===j.id&&f.jogaram?.includes(j.id)),a+1);
  }
  const s=seguidosDe(j.id);dar('cadeado',areaDe(j)==='GR'&&s?.n>=5,s?.ano+1||0);
  for(const x of q.casa){const a=anoDe(x.ano);dar('ferro',a<anoEpoca()&&x.jogos>=30&&semParagens(j.id,a),a+1)}
  // prémios e Bolas de Ouro só contam ganhos ao serviço do clube
  const aoServico=a=>jogou.has(a)||jogou.has(a-1);
  for(const x of premiosDe(j))if(x[2]===1&&x[1]!=='Bola de Ouro')dar('premio',aoServico(x[0]),x[0]);
  for(const a of q.bolas)dar('boladeouro',aoServico(+a),+a);
  dar('bola3',q.bolas.filter(a=>aoServico(+a)).length>=3);
  dar('maior',q.jogos>=100&&q.jogos===c.maxJogos||q.golosClube>=50&&q.golosClube===c.maxGolos);
  return g;
}
const stampsDe=id=>todosOsStamps().get(id)?.g||new Map();
const imagemForma=nivel=>el('img',{src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(nivel==='mitica'?svgStamp(nivel,'',0).replace('fill="#1d1b26"','fill="url(#claro)"').replace('</svg>','<linearGradient id="claro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6c9d8"/><stop offset=".3" stop-color="#f8e9b8"/><stop offset=".55" stop-color="#bfe3ff"/><stop offset="1" stop-color="#cdbdf5"/></linearGradient></svg>'):svgStamp(nivel,'',0)),alt:'',draggable:false,className:'stamp'});
const porRaridade=l=>[...l].sort((a,b)=>ordemStamp(b)-ordemStamp(a));
// Os que a carta mostra. Sem escolha tua, os 4 mais raros; com escolha, um novo entra se houver lugar
function postosDe(id){
  const g=stampsDe(id),meus=notas.get(id)?.stamps;
  if(!meus)return porRaridade(g.keys()).slice(0,lugaresStamp);
  const l=meus.filter(x=>g.has(x)),vistos=defs.stamps?.[id]||[];
  return[...l,...porRaridade(g.keys()).filter(x=>!l.includes(x)&&!vistos.includes(x))].slice(0,lugaresStamp);
}
function stampsDaCarta(id){
  const g=stampsDe(id),l=postosDe(id);
  // os lugares por preencher ficam a tracejado, para se ver o máximo e as cartas ficarem iguais
  return el('span',{className:'stamps-c'},...l.map(x=>imagemStamp(x,g.get(x))),...Array.from({length:lugaresStamp-l.length},()=>el('i',{className:'vaga',ariaHidden:'true'})));
}
/* ---- o que é novo ---- */
const stampsNovos=()=>[...todosOsStamps().values()].flatMap(({j,g})=>[...g].filter(([id])=>!defs.stamps?.[j.id]?.includes(id)).map(([id,ano])=>({j,id,ano})));
async function marcarVistos(){
  const vistos={...defs.stamps},minhas=[];
  for(const[id,{g}]of todosOsStamps()){
    if(notas.get(id)?.stamps||g.size>=lugaresStamp)minhas.push({...notas.get(id),id,texto:notas.get(id)?.texto||'',stamps:postosDe(id),quando:Date.now()});
    if(g.size)vistos[id]=[...new Set([...vistos[id]||[],...g.keys()])];
  }
  await gravar([],[],minhas,[{...defs,id:'definicoes',tipo:'definicoes',stamps:vistos,quando:Date.now()}]);await mostrar();
}
function janela(rotulo,classe){
  const d=el('dialog',{className:'pergunta mostra '+classe,ariaLabel:rotulo});
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};return d;
}
const abrirJanela=d=>{document.body.append(d);d.showModal();d.scrollTop=0};
const fechar=(d,texto='Fechar')=>el('button',{type:'button',className:'sec',textContent:texto,onclick:()=>d.close()});
// A janela salta sozinha uma vez por cada leva de stamps novos
const avisados=new Set();
function abrirNovos(sozinha,aberto){
  const l=stampsNovos();if(!l.length||document.querySelector('dialog.folha-stamp[open]'))return;
  const chaves=l.map(x=>x.j.id+':'+x.id);
  if(sozinha===true&&chaves.every(k=>avisados.has(k)))return;
  for(const k of chaves)avisados.add(k);
  // cada selo aparece uma só vez, com quem o ganhou lá dentro
  const porSelo=new Map();
  for(const x of l)porSelo.set(x.id,[...porSelo.get(x.id)||[],x]);
  const d=janela('Selos desbloqueados','folha-stamp'),grupos=[...porSelo].sort((a,b)=>ordemStamp(b[0])-ordemStamp(a[0]));
  const trocar=(j,id)=>!postosDe(j.id).includes(id)&&el('button',{type:'button',className:'sec',textContent:'Trocar',onclick:()=>{d.close();escolherStamps(j.id,()=>abrirNovos(false,id))}});
  const quem=({j,id})=>curtoNome(j)+(postosDe(j.id).includes(id)?'':' · carta cheia');
  const linha=(id,quantos,texto)=>[imagemStamp(id,Math.max(...quantos.map(x=>x.ano))),el('span',{},el('strong',{textContent:stampDe(id)[2]}),el('small',{textContent:texto}))];
  d.append(el('h2',{tabIndex:-1,autofocus:true,textContent:porSelo.size===1?'Selo desbloqueado':`${porSelo.size} selos desbloqueados`}),
    el('ul',{className:'novos-s'},...grupos.map(([id,x])=>x.length===1
      ?el('li',{},...linha(id,x,quem(x[0])),trocar(x[0].j,id))
      :el('li',{className:'varios'},el('details',{open:id===aberto},el('summary',{},...linha(id,x,`${x.length} jogadores`)),
        el('ul',{},...x.map(y=>el('li',{},el('span',{textContent:quem(y)}),trocar(y.j,id)))))))),
    el('div',{className:'accoes'},fechar(d,'Mais tarde'),el('button',{type:'button',textContent:'Visto',onclick:async()=>{d.close();await marcarVistos()}})));
  abrirJanela(d);
}
// A bolinha na carta: nunca foi aberta, ou o jogador tem selos que ainda não viste
const cartaPorVer=id=>!defs.cartas?.includes(id)||!!defs.stamps&&[...stampsDe(id).keys()].some(x=>!defs.stamps[id]?.includes(x));
async function verCarta(id){
  if(!cartaPorVer(id))return;
  const g=stampsDe(id),minhas=notas.get(id)?.stamps||g.size>=lugaresStamp?[{...notas.get(id),id,texto:notas.get(id)?.texto||'',stamps:postosDe(id),quando:Date.now()}]:[];
  // à primeira carta aberta, o que já se ganhou passa a ser o ponto de partida: a janela só anuncia o que vier depois
  const vistos=defs.stamps?{...defs.stamps}:Object.fromEntries([...todosOsStamps()].filter(([,x])=>x.g.size).map(([k,x])=>[k,[...x.g.keys()]]));
  if(g.size)vistos[id]=[...new Set([...vistos[id]||[],...g.keys()])];
  await gravar([],[],minhas,[{...defs,id:'definicoes',tipo:'definicoes',stamps:vistos,cartas:[...new Set([...defs.cartas||[],id])],quando:Date.now()}]);await mostrar();
}
function escolherStamps(id,depois){
  const j=pessoa(id),g=stampsDe(id),d=janela('Selos de '+nomeDe(j),'folha-stamp'),erro=el('small',{className:'mau',role:'alert'});let l=postosDe(id);
  const corpo=el('div',{className:'escolher-s'});
  const pintar=()=>corpo.replaceChildren(...porRaridade(g.keys()).map(x=>el('button',{type:'button',ariaPressed:String(l.includes(x)),onclick:()=>{
    erro.textContent='';
    if(l.includes(x))l=l.filter(y=>y!==x);else if(l.length<lugaresStamp)l=[...l,x];else erro.textContent='A carta já tem 4. Toca num dos escolhidos para o tirar.';
    pintar();
  }},imagemStamp(x,g.get(x),''),el('span',{textContent:stampDe(x)[2]}))));
  pintar();
  d.append(el('h2',{textContent:'Selos de '+curtoNome(j)}),vazio('Escolhe até 4 para a carta.'),corpo,erro,el('div',{className:'accoes'},fechar(d,'Cancelar'),
    el('button',{type:'button',textContent:'Guardar',onclick:async()=>{
      try{
        // o que já se ganhou fica visto, para um que tiraste não voltar a entrar
        await gravar([],[],[{...notas.get(id),id,texto:notas.get(id)?.texto||'',stamps:l,quando:Date.now()}],[{...defs,id:'definicoes',tipo:'definicoes',stamps:{...defs.stamps,[id]:[...g.keys()]},quando:Date.now()}]);
        await mostrar();d.close();depois?.();
      }catch{erro.textContent='Não consegui guardar.'}
    }})));
  abrirJanela(d);
}
// Na carta grande: o botão dos selos, ao lado do de partilhar
function botaoSelos(id,depois){
  const tem=todosOsStamps().get(id)?.g.size>0;
  return el('button',{type:'button',className:'sec escolher-selos',title:'Escolher selos',ariaLabel:'Escolher selos',disabled:!tem,onclick:()=>escolherStamps(id,depois)},icone('selo'));
}
// Para os selos da academia, dizer quem foi capitão na final
function finaisNoRegisto(id,depois){
  const{q}=todosOsStamps().get(id)||{},t=titulosDasEpocas(),finais=q&&daAcademia(q)?q.casa.filter(x=>x.jogos>0&&t.get(anoDe(x.ano))?.has('cl')).map(x=>anoDe(x.ano)):[];
  const marcar=async a=>{const l=notas.get(id)?.capitao||[],s=String(a);await gravar([],[],[{...notas.get(id),id,texto:notas.get(id)?.texto||'',capitao:l.includes(s)?l.filter(x=>x!==s):[...l,s],quando:Date.now()}]);await mostrar();depois()};
  return finais.map(a=>el('button',{type:'button',className:'sec final-s',ariaPressed:String(!!notas.get(id)?.capitao?.includes(String(a))),textContent:(notas.get(id)?.capitao?.includes(String(a))?'✓ ':'')+`Foi capitão e jogou a final de ${epocaDoAno(a)}`,onclick:()=>marcar(a)}));
}
/* ---- o livro ---- */
let paginaDoLivro=0;
const duasPaginas=matchMedia('(min-width:1000px)');
const voltarColecao=titulo=>el('div',{className:'volta-c'},el('button',{type:'button',textContent:'‹',ariaLabel:'Voltar à Coleção',onclick:()=>{location.hash='#estante'}}),el('h2',{textContent:titulo}));
// A entrada da Coleção: o álbum das cartas e o livro dos desbloqueáveis, fechados
const argolas=()=>el('span',{className:'argolas',ariaHidden:'true'},...[0,1,2,3].map(()=>el('i')));
function paginaEstante(){
  partidaDasMolduras();
  const v=$('vEstante');if(!plantelAtual().length&&!antigos.size)return v.replaceChildren(el('section',{},vazio('Ainda não há jogadores. Traz os dados do jogo em Dados.')));
  const n=jogadores.size,tem=new Set([...todosOsStamps().values()].flatMap(x=>[...x.g.keys()])).size;
  const niveis=new Set([...jogadores.values()].flatMap(j=>{const q=conquistas(j);return[q.nivel[2]?q.nivel[0]:'',...extrasDe(j,q).map(x=>x[0])].filter(Boolean)})).size,donos=donosDasEdicoes(),ganhas=[...donos.values()].filter(l=>l.length).length;
  const capa=(destino,classe,titulo,conta,...dentro)=>{const b=el('button',{type:'button',className:'na-estante',onclick:()=>{location.hash='#'+destino}},
    el('span',{className:'capa-c '+classe},...dentro,el('strong',{textContent:titulo})),el('small',{textContent:conta}));b.dataset.destino=destino;return b};
  const selo=tipo=>el('span',{className:'selo-fecho',ariaHidden:'true'},desenhoLivro(tipo));
  // o arquivo das edições: os separadores de cor saem pelo lado
  const arquivo=capa('edicoes','livro-t fancy','Edições',`${ganhas} de ${donos.size} edições`,selo('temas'));
  arquivo.classList.add('arquivo');arquivo.prepend(el('span',{className:'seps',ariaHidden:'true'},...[0,1,2].map(()=>el('i'))));
  // as Molduras não são um livro: são a cabine do provador, com a cortina fechada
  const coroa=el('span',{className:'coroa-cabine',ariaHidden:'true'});
  coroa.innerHTML="<svg viewBox='-24 -20 48 34'><path d='M-19 8L-21 -12-10 -3 0 -17 10 -3 21 -12 19 8Z' fill='#f5d676' stroke='#7c5716' stroke-width='1.6' stroke-linejoin='round'/><rect x='-19' y='8' width='38' height='5' rx='1.5' fill='#d9a93e' stroke='#7c5716'/></svg>";
  const cabine=capa('molduras','cabine','Molduras',`${niveis} de ${molduras.filter(m=>m[2]).length+moldurasExtra.length} molduras`,el('i',{className:'pano-cabine',ariaHidden:'true'}),el('i',{className:'pano-cabine d',ariaHidden:'true'}),coroa);
  v.replaceChildren(...[el('div',{className:'estante'},
    capa('cartas','pasta fancy','Álbum de cartas',n===1?'1 carta':`${n} cartas`,argolas(),el('span',{className:'leque',ariaHidden:'true'},el('i'),el('i'),el('i',{textContent:'★'}))),
    capa('stamps','livro-d fancy','Livro de Selos',`${tem} de ${stamps.length} selos`,el('span',{className:'monte',ariaHidden:'true'},...['champions','taca','jogos'].map(id=>imagemStamp(id,0,'')))),
    cabine,arquivo)].filter(Boolean));
  caberNoEcra();
  if(defs.stamps)abrirNovos(true);
}
// vindo de um selo: abre o álbum na página da carta, já sem capa, com a carta aberta
let cartaPedida=null;
function irParaCarta(id){
  cartaPedida=id;
  if(atual==='cartas')paginaCartas();else location.hash='#cartas';
}
function paginaCartas(){
  const id=cartaPedida;cartaPedida=null;
  if(id){filtrosAlbum={...semFiltros};capaViva?.remove();capaViva=null}
  coleccao($('colecao'));
  if(id){
    const l=ordenarCartas([...jogadores.values()].map(j=>({j,q:conquistas(j),selos:stampsDe(j.id),area:areaDe(j)}))),i=l.findIndex(x=>x.j.id===id);
    if(i>=0){paginaDoAlbum=Math.floor(i/9);repintarAlbum()}
    abrirCartao(id,true);
  // só ao entrar; voltar de um perfil ou chegarem dados novos não fecha o álbum
  }else if(atual!=='cartas'&&atual!=='perfil'){paginaDoAlbum=0;abrirCapa('#colecao .album-pasta','Álbum de cartas',repintarAlbum)}
  if(defs.stamps&&!id)abrirNovos(true);
}
const quemTem=id=>[...todosOsStamps().values()].filter(x=>x.g.has(id));
// O que a janela de um selo mostra: o desenho, o nome e como se ganha
function descricaoStamp(id,ano,quem){
  const[,nivel,nome,como,pista]=stampDe(id),secreto=pista&&!quem.length;
  return[secreto?el('span',{className:'casa-s grande',textContent:'?'}):Object.assign(imagemStamp(id,ano),{className:'stamp grande'+(quem.length?'':' por-ganhar')}),
    el('h2',{className:'n-'+nivel,textContent:secreto?'? ? ?':nome}),el('p',{textContent:secreto?'Ainda está por desbloquear.':como})];
}
// Vindo do livro diz quem o ganhou; vindo de uma carta ("dono"), só o que é o selo, com o ano desse jogador
function abrirStamp(id,dono){
  const[,nivel,nome,,pista]=stampDe(id),quem=quemTem(id),secreto=pista&&!quem.length,d=janela(secreto?'Selo secreto':nome,'folha-stamp selo-um b-'+nivel);
  const ano=dono?dono.ano:Math.max(0,...quem.map(x=>x.g.get(id)));
  d.append(el('button',{type:'button',className:'icone fechar-s',ariaLabel:'Fechar',textContent:'✕',onclick:()=>d.close()}),...descricaoStamp(id,ano,quem),
    ...dono?[]:[secreto?el('p',{className:'rodape-s',textContent:`«${pista}»`}):ganhoPor(quem,d)]);
  abrirJanela(d);
}
// Na carta grande os selos tocam-se; com o rato basta passar por cima
function selosTocaveis(carta,j,d){
  const g=stampsDe(j.id),l=postosDe(j.id);
  carta.querySelectorAll('.stamps-c img').forEach((img,i)=>{
    const id=l[i];let dica;
    const tirar=()=>{dica?.remove();dica=null};
    Object.assign(img,{tabIndex:0,role:'button',onclick:()=>{tirar();abrirStamp(id,{ano:g.get(id)})},onkeydown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.onclick()}}});
    img.onpointerenter=e=>{
      if(e.pointerType!=='mouse')return;tirar();
      dica=el('div',{className:'pergunta folha-stamp selo-um dica-selo b-'+stampDe(id)[1],role:'tooltip'},...descricaoStamp(id,g.get(id),[j]));d.append(dica);
      const r=img.getBoundingClientRect(),w=dica.offsetWidth,h=dica.offsetHeight;
      dica.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';
      dica.style.top=(r.top-h-8>=8?r.top-h-8:r.bottom+8)+'px';
    };
    img.onpointerleave=tirar;
  });
  return carta;
}
// À vista só até 3 do plantel atual; o "(…)" traz os restantes. Cada nome leva à carta no álbum
function ganhoPor(quem,d){
  const p=el('p',{className:'rodape-s'});if(!quem.length){p.textContent='Ainda ninguém o ganhou.';return p}
  const meus=new Set(plantelAtual().map(j=>j.id)),daqui=quem.filter(x=>meus.has(x.j.id)),todos=[...daqui,...quem.filter(x=>!meus.has(x.j.id))];
  const pintar=l=>{
    const nomes=l.flatMap((x,i)=>[i?', ':'',el('button',{type:'button',className:'nome-s',textContent:curtoNome(x.j),onclick:()=>{d.close();irParaCarta(x.j.id)}})]);
    const resto=todos.length-l.length;
    p.replaceChildren('Ganho por: ',...nomes,...resto?[l.length?', ':'',el('button',{type:'button',className:'nome-s',textContent:'(…)',ariaLabel:`Ver mais ${resto}`,onclick:()=>pintar(todos)})]:[]);
  };
  pintar(daqui.slice(0,3));return p;
}
Object.assign(icones,{aberto:'M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 6.800-1.200M12 14.500v2',fechado:'M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11M12 14.500v2'});
let filtrosLivro={estado:'',raridade:''},ordemLivro='raridade',inverterLivro=false;
const opcoesLivro=()=>[
  ['estado','Estado',[['','Todos'],['ganhos','Desbloqueados',x=>x.quem.length,{cont:()=>quadrado('',icone('aberto'))}],['falta','Por desbloquear',x=>!x.quem.length,{cont:()=>quadrado('',icone('fechado'))}]]],
  ['raridade','Raridade',chipsRaridade((x,k)=>x.s[1]===k)]
];
const ordensLivro=[['raridade','Raridade',null,true],['donos','Jogadores com o selo',x=>x.quem.length],['nome','Nome',x=>x.s[2],true]];
const selosDoLivro=()=>stamps.map(s=>({s,quem:quemTem(s[0])}));
const eSecreto=x=>!!x.s[4]&&!x.quem.length;
// dentro de cada raridade: os ganhos, depois os por ganhar e por fim os secretos
const lugarSelo=x=>x.quem.length?0:eSecreto(x)?2:1;
// Por raridade há uma folha por nível; nas outras ordens, nove selos por folha
function folhasDoLivro(){
  const todos=selosDoLivro(),l=todos.filter(x=>passaFiltros(x,opcoesLivro(),filtrosLivro));
  if(ordemLivro==='raridade'){
    const f=niveisStamp.map(([nivel,titulo])=>({nivel,titulo,l:l.filter(x=>x.s[1]===nivel).sort((a,b)=>lugarSelo(a)-lugarSelo(b)),todos:todos.filter(x=>x.s[1]===nivel)})).filter(x=>x.l.length);
    return inverterLivro?f.reverse():f;
  }
  const[,titulo,valor,subir]=ordensLivro.find(o=>o[0]===ordemLivro),d=(subir?1:-1)*(inverterLivro?-1:1);
  // os secretos vão para o fim: a ordem não pode denunciar o nome
  l.sort((a,b)=>eSecreto(a)-eSecreto(b)||!eSecreto(a)&&d*(ordemLivro==='nome'?valor(a).localeCompare(valor(b),'pt'):valor(a)-valor(b))||0);
  return Array.from({length:Math.ceil(l.length/9)},(_,i)=>({titulo,l:l.slice(i*9,i*9+9),todos}));
}
function enfeiteCabecalho(nivel){
  const n=Math.max(0,niveisStamp.findIndex(x=>x[0]===nivel)),c=['#8d96a3','#4b9a5e','#3f74b8','#7a55b0','url(#a)'][nivel?n:0],cheio=['#8d96a3','#4b9a5e','#3f74b8','#7a55b0','#7a5fd0'][n];
  const losango=(x,r)=>`<path d="M${x} ${14-r}l${r} ${r}-${r} ${r}-${r}-${r}z" fill="${cheio}" stroke="none"/>`;
  const estrela=(x,y,r,cor=cheio)=>`<path d="M${Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;return `${(x+q*Math.cos(a)).toFixed(1)} ${(y+q*Math.sin(a)).toFixed(1)}`}).join('L')}z" fill="${cor}" stroke="none"/>`;
  const volutas='M78 14c-6-9-17-6-15 1 1 4 7 4 7 0M122 14c6-9 17-6 15 1-1 4-7 4-7 0';
  const s=[
    '<path d="M50 14h100"/>',
    `<path d="M36 14h52M112 14h52"/>${losango(100,5)}`,
    `<path d="M24 12h60M116 12h60M36 17h48M116 17h48"/>${losango(100,7)}${losango(89,3)}${losango(111,3)}`,
    `<path d="M12 12h52M136 12h52M24 17h40M136 17h40${volutas}"/>${estrela(100,13,10)}${losango(84,3.500)}${losango(116,3.500)}${losango(12,3)}${losango(188,3)}`,
    `<path d="M6 12h56M138 12h56M18 17h44M138 17h44${volutas}M80 20q20 10 40 0"/>${estrela(100,12,11,'#e0525c')}${estrela(83,9,5.500,'#e9c23f')}${estrela(117,9,5.500,'#35a9b5')}${[20,32,44,156,168,180].map((x,i)=>`<circle cx="${x}" cy="23" r="1.800" fill="${['#ee8a3a','#e9c23f','#57b368','#35a9b5','#4a7fd6','#c455a8'][i]}" stroke="none"/>`).join('')}`
  ][nivel?n:0];
  const arco=['#e0525c','#ee8a3a','#e9c23f','#57b368','#35a9b5','#4a7fd6','#7a5fd0','#c455a8'].map((k,i)=>`<stop offset="${i/7}" stop-color="${k}"/>`).join('');
  return el('img',{className:'enfeite-cab',alt:'',draggable:false,src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 28" fill="none" stroke="${c}" stroke-width="1.600" stroke-linecap="round"><linearGradient id="a" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="200" y2="0">${arco}</linearGradient>${s}</svg>`)});
}
// filas todas iguais, com linhas ténues da cor da raridade entre os selos
function grelha(f,...casas){
  const filas=Math.ceil(casas.length/3),g=el('div',{className:'casas r-'+(f.nivel||'todas')+(filas>2?' juntas':filas<2?' uma':'')},...casas);
  g.style.setProperty('--filas',filas);return g;
}
function folhaDoLivro(f,n){
  return el('div',{className:'folha'},el('div',{className:'placa'},el('h2',{className:f.nivel?'n-'+f.nivel:'',textContent:f.titulo}),el('small',{className:'conta-s',textContent:`${f.todos.filter(x=>x.quem.length).length} de ${f.todos.length}`})),enfeiteCabecalho(f.nivel),
    grelha(f,...f.l.map(x=>{
      const[id,,titulo,,pista]=x.s,q=x.quem,secreto=eSecreto(x);
      return el('button',{type:'button',className:q.length?'ganho':'',ariaLabel:secreto?'Selo secreto':titulo+(q.length?'':', por ganhar'),onclick:()=>abrirStamp(id)},
        el('span',{className:'casa-s'},secreto?el('b',{textContent:'?'}):imagemStamp(id,0,'')),el('strong',{textContent:secreto?'? ? ?':titulo}),secreto&&el('small',{textContent:pista}));
    })),el('span',{className:'numero-s',textContent:String(n+1)}));
}
let folhasNoLivro=0;
function desenharLivro(){
  const v=$('vStamps');if(!plantelAtual().length&&!antigos.size)return v.replaceChildren(el('section',{},el('h2',{textContent:'Selos'}),vazio('Ainda não há jogadores. Traz os dados do jogo em Dados.')));
  const folhas=folhasDoLivro(),passo=duasPaginas.matches?2:1,total=folhasNoLivro=folhas.length;
  // uma posição depois da última folha é a contracapa
  const fim=total>0&&paginaDoLivro>=total,ultima=Math.max(0,total-1-(total-1)%passo);
  if(fim)paginaDoLivro=total;else paginaDoLivro=Math.max(0,Math.min(ultima,paginaDoLivro-paginaDoLivro%passo));
  const primeira=fim?ultima:paginaDoLivro;
  const seta=(s,t,nome)=>el('button',{type:'button',textContent:t,ariaLabel:nome,disabled:s<0?paginaDoLivro===0:fim||!total,onclick:()=>virarPagina(s)});
  const mudou=()=>{paginaDoLivro=0;desenharLivro()};
  const filtrar=()=>janelaDeFiltros({opcoes:opcoesLivro(),escolha:filtrosLivro,lista:selosDoLivro(),mudar:mudou,um:'selo',varios:'selos'});
  const ordenar=()=>janelaDeOrdem(ordensLivro,()=>ordemLivro,()=>inverterLivro,(k,inv)=>{ordemLivro=k;inverterLivro=inv;mudou()});
  v.replaceChildren(...[voltarColecao('Livro de Selos'),menusDoAlbum(filtrar,filtrosAtivos(opcoesLivro(),filtrosLivro),ordenar,ordensLivro.find(o=>o[0]===ordemLivro)[1]),
    !total&&vazio('Nenhum selo com estes filtros.'),
    el('div',{className:'livro'},el('div',{className:'capa'},
      el('div',{className:'paginas'},el('div',{className:'folhas'},...folhas.map(folhaDoLivro).slice(primeira,primeira+passo)),total&&!fim?cantoDobrado(()=>virarPagina(1)):''),
      el('div',{className:'virar'},seta(-1,'‹','Página anterior'),el('span',{textContent:passo===2&&primeira+1<total?`${primeira+1}–${primeira+2} de ${total}`:`${total?primeira+1:0} de ${total}`}),seta(1,'›','Página seguinte')),
      ...fim?[contracapa('selos',()=>virarPagina(-1))]:[],
      ...capaDe('#vStamps .livro>.capa')))].filter(Boolean));
  caberNoEcra();
}
function paginaStamps(){
  const entra=atual!=='stamps'&&atual!=='perfil';if(entra)paginaDoLivro=0;
  desenharLivro();
  if(entra)abrirCapa('#vStamps .livro>.capa','Livro de Selos',desenharLivro);
  if($('vStamps').querySelector('.livro')&&defs.stamps)abrirNovos(true);
}
const virarPagina=s=>virarFolha({s,pagina:paginaDoLivro,total:folhasNoLivro,passo:duasPaginas.matches?2:1,folhas:'#vStamps .folhas',onde:'#vStamps',mudar:p=>{paginaDoLivro=p;desenharLivro()}});
duasPaginas.addEventListener('change',()=>{if(atual==='stamps')desenharLivro()});
// O número no menu: quantos stamps há por ver
function contarStamps(){
  stampsCalculados=totyCalculado=epocasCalculadas=null;
  const b=$('navColecao').querySelector('b'),n=defs.stamps?stampsNovos().length:0;
  b.hidden=!n;b.textContent=n>99?'99+':String(n);porAviso('stamps',n?b.textContent:undefined);
  const m=moldurasNovas().length;porAviso('molduras',m?String(m):undefined);
  if(m){b.hidden=false;b.textContent=n+m>99?'99+':String(n+m)}
}

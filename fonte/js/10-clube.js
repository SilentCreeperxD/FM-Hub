/* ---------- Clube ---------- */
// quem já saiu não tem perfil: abre-se o cartão
const ligacao=j=>j.antigo?el('a',{href:'#lendas',textContent:curtoNome(j),title:nomeDe(j),onclick:e=>{e.preventDefault();abrirCartao(j.id)}}):el('a',{href:'#j/'+encodeURIComponent(j.id),textContent:curtoNome(j),title:nomeDe(j)});
// onde o círculo já está numa ligação, num botão ou a trocar a foto, manda esse
addEventListener('click',e=>{
  const id=e.target.closest?.('.retrato[data-j]')?.dataset.j;
  if(!id||e.defaultPrevented||e.target.closest('a,button,label,summary'))return;
  const j=pessoa(id);if(!j)return;
  if(j.antigo)return abrirCartao(id);
  e.target.closest('dialog')?.close();location.hash='#j/'+encodeURIComponent(id);
});
const seccao=(id,titulo,...filhos)=>$(id).replaceChildren(el('h2',{textContent:titulo}),...filhos.filter(Boolean));
const vazio=t=>el('small',{textContent:t});
// Num ecrã sem dados, o caminho para os trazer fica ali mesmo
const irAtualizar=()=>el('button',{type:'button',className:'sec ir-dados',textContent:'Atualizar dados',onclick:()=>{location.hash='#dados'}});
// Onde ainda não há nada para mostrar: como vai ficar, com nomes inventados
const exemplo=linhas=>el('div',{className:'exemplo',inert:true},el('small',{className:'etiqueta-ex',textContent:'Exemplo'}),
  el('ul',{className:'mov'},...linhas.map(([nome,de,v,classe])=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:nome}),el('small',{textContent:de})),el('b',{textContent:v,className:classe||''})))));
// "2033/34" termina a meio de 2034; "2034" no fim de 2034
const fimEpoca=e=>e.includes('/')?`${+e.slice(0,4)+1}-06-30`:`${e}-12-31`;
const textoRegisto=x=>x.tipo==='trofeu'?x.nome:x.nome+(x.lugar?`: ${x.lugar}.º lugar`:'');

// O que o save diz da tabela: "88 pontos · 29V 1E 4D · 84-17"
const textoTabela=t=>t?`${t.pontos} pontos · ${t.v}V ${t.e}E ${t.d}D · ${t.gm}-${t.gs}`:'';

// Taça para troféus; nas classificações, o lugar (ouro, prata e bronze só nos três primeiros)
const insignia=x=>x.tipo==='trofeu'?el('span',{className:'insignia m1'},icone('trofeu')):el('span',{className:'insignia'+(x.lugar<=3&&x.lugar?' m'+x.lugar:''),textContent:x.lugar?x.lugar+'.º':'–'});
const linhaRegisto=(x,...mais)=>el('li',{className:'registo'},insignia(x),el('span',{className:'quem'},el('strong',{textContent:x.nome}),
  el('small',{textContent:x.tipo==='trofeu'?'Troféu':x.lugar?x.lugar+'.º lugar':'Sem classificação registada'}),x.tabela&&el('small',{textContent:textoTabela(x.tabela)}),x.notas&&el('small',{className:'nota',textContent:x.notas})),...mais);
let aArrumar=false;
function itemRegisto(x,...extra){
  const botao=(nome,texto)=>{const b=el('button',{type:'button',className:'icone',title:texto,ariaLabel:`${texto} ${x.nome}, ${x.epoca}`},icone(nome));return b};
  const editar=botao('lapis','Editar'),apagar=botao('lixo','Apagar');
  editar.onclick=()=>editarHistoria(x);
  apagar.onclick=async()=>{
    if(!await perguntar(`Apagar "${textoRegisto(x)}" (${x.epoca})?`,'Apagar'))return;
    // fica marcado como apagado, para uma cópia antiga não o trazer de volta
    try{await gravar([],[],[],[{...x,apagado:true,quando:Date.now()}]);if(aEditar===x.id)limparForm();await mostrar()}
    catch{await perguntar('Não consegui apagar.','Está bem')}
  };
  return linhaRegisto(x,...extra,...aArrumar?[editar,apagar]:[]);
}

// Entradas, saídas e regressos, comparando cada importação com a anterior
function movimentos(){
  const porData=new Map();
  for(const[id,h]of historias)for(const r of h)(porData.get(r.data)||porData.set(r.data,new Set()).get(r.data)).add(id);
  const vistos=new Set();let antes;
  return[...porData.keys()].sort().map(data=>{
    const ids=porData.get(data),grupos=antes?[
      ['Novos',[...ids].filter(id=>!vistos.has(id))],
      ['De regresso',[...ids].filter(id=>vistos.has(id)&&!antes.has(id))],
      ['Deixaram de aparecer',[...antes].filter(id=>!ids.has(id))]].filter(g=>g[1].length):[];
    for(const id of ids)vistos.add(id);
    const primeira=!antes;antes=ids;
    return{data,total:ids.size,primeira,grupos};
  });
}

// Linha com o jogador e um número; "lugar" só nas listas ordenadas
const linhaMarca=(j,texto,valor,lugar)=>el('li',{},lugar&&el('span',{className:'ordem-n m'+lugar,textContent:lugar+'.º'}),retrato(j,fotos.get(j.id)),
  el('span',{className:'quem'},ligacao(j),texto&&el('small',{textContent:texto})),el('b',{textContent:valor}));
function recordes(){
  const l=[];
  const melhor=(titulo,itens,texto)=>{
    if(!itens.length)return;
    const x=itens.reduce((a,b)=>b.n>a.n?b:a),[valor,quando]=texto(x);
    l.push(linhaMarca(jogadores.get(x.id),`${titulo} · ${quando}`,valor));
  };
  const registos=[...historias].flatMap(([id,h])=>{
    const a=comAtributos(h);
    return h.map(r=>({id,data:r.data,c:r.campos,antes:a[a.indexOf(r)-1]}));
  });
  melhor('Maior valor estimado',registos.map(r=>({...r,n:valorNum(r.c['Valor Estimado'])})).filter(r=>r.n!==null),
    r=>[valorCurto(r.c['Valor Estimado']),diaCurto(r.data)]);
  melhor('Maior subida de atributos entre duas importações',
    registos.filter(r=>r.antes).map(r=>{const e=diferencas(r.antes.campos,r.c);return{...r,n:e.sobe-e.desce}}).filter(r=>r.n>0),
    r=>['+'+r.n,`${diaCurto(r.antes.data)} a ${diaCurto(r.data)}`]);
  const idades=registos.filter(r=>Number(r.c.Idade));
  melhor('Mais novo registado',idades.map(r=>({...r,n:-r.c.Idade})),r=>[r.c.Idade+' anos',diaCurto(r.data)]);
  melhor('Mais velho registado',idades.map(r=>({...r,n:+r.c.Idade})),r=>[r.c.Idade+' anos',diaCurto(r.data)]);
  return l;
}
// O melhor numa só época, na equipa A, entre as épocas com estatísticas importadas
function recordesEpoca(){
  const l=epocasComDados().flatMap(ep=>linhasEpoca(ep).filter(x=>equipaDe(x).g==='Equipa A').map(x=>({...x,ep})));
  return[['golos','Mais golos'],['assist','Mais assistências'],['nota','Melhor nota média'],['mec','Mais vezes homem do jogo'],['jogos','Mais jogos']].map(([k,titulo])=>{
    const m=metrica[k],v=x=>valorRank(m,x.campos)||0,x=l.filter(x=>v(x)>0).sort((a,b)=>v(b)-v(a)||a.ep.localeCompare(b.ep)||nomeDe(a).localeCompare(nomeDe(b),'pt'))[0];
    if(!x)return null;
    const iguais=l.filter(y=>y!==x&&v(y)===v(x)).length;
    return linhaMarca(jogadores.get(x.id),`${titulo} · ${x.ep}${iguais?` · mais ${iguais} com o mesmo`:''}`,mostrarMetrica(m,x.campos));
  }).filter(Boolean);
}
// Carreira: no clube, os mesmos números dos cartões; na carreira toda, só o total escrito no print, que é de liga;
// se o total do print tiver mais jogos do que as linhas visíveis, faltam linhas e a soma é um mínimo.
const melhoresSempre={onde:'clube',k:'jogos'};
function topoCarreira(){
  const{onde,k}=melhoresSempre;
  return(onde==='clube'?deSempre():[...jogadores.values()]).map(j=>{
    const pr=prints.get(j.id);if(!sairam.has(j.id)&&!pr?.carreira?.length&&!pr?.oficiais?.length)return null;
    if(onde!=='clube')return{j,v:pr.carreiraTotal?.[k]??null,nota:'Carreira toda, só liga'};
    const q=conquistas(j);return{j,v:q[{jogos:'jogos',golos:'golosClube',assist:'assistClube'}[k]],minimo:q.falta,nota:[q.epocas!=null&&(q.epocas===1?'1 época':q.epocas+' épocas'),q.soLiga&&'só liga'].filter(Boolean).join(' · ')};
  }).filter(x=>x?.v>0).sort((a,b)=>b.v-a.v||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt'));
}
function seccaoSempre(){
  const s=el('section'),comPrint=[...jogadores.values()].filter(j=>prints.get(j.id)?.carreira?.length).length;
  const pintar=()=>{
    const l=topoCarreira();
    s.replaceChildren(el('h2',{textContent:'Melhores de sempre'}),...comPrint||antigos.size?[
      botoes([['clube','No clube'],['total','Carreira toda']],melhoresSempre.onde,v=>{melhoresSempre.onde=v;pintar()},'Que carreira contar'),
      Object.assign(botoes([['jogos','Jogos'],['golos','Golos'],['assist','Assistências']],melhoresSempre.k,v=>{melhoresSempre.k=v;pintar()},'O que contar'),{className:'ordenar'}),
      l.length?el('ul',{className:'mov'},...l.slice(0,5).map(x=>linhaMarca(x.j,x.nota+(x.minimo?' · faltam linhas no historial':''),(x.minimo?'pelo menos ':'')+milhar(x.v),1+l.filter(y=>y.v>x.v).length))):vazio('Ninguém com este número no historial.'),
      vazio(`Só conta quem tem historial de carreira: ${comPrint} de ${jogadores.size} jogadores${antigos.size&&melhoresSempre.onde==='clube'?`, e ${antigos.size===1?'1 que já saiu':antigos.size+' que já saíram'}`:''}.`)]
      :[vazio('Precisa do historial de carreira dos jogadores. Vem com o FM HUB Sync, em Dados.')]);
  };
  pintar();return s;
}

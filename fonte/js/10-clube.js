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

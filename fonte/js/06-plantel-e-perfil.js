/* ---------- Evolução ---------- */
// Só compara atributos que existem nas duas datas.
function diferencas(a,b){
  const d={};let sobe=0,desce=0;
  for(const[k]of gruposPara(b['Posição']||a['Posição']).flatMap(g=>g[1])){
    const x=Number(b[k])-Number(a[k]);
    if(!x)continue;
    d[k]=x;
    if(x>0)sobe+=x;else desce-=x;
  }
  return{d,sobe,desce};
}
// Última data do jogador contra a anterior
// Um ficheiro só com estatísticas não conta: compara as duas últimas datas com atributos
const nomesAtr=Object.keys(nomes),temAtrib=r=>{let n=0;for(const k of nomesAtr)if(Number(r.campos[k])&&++n>4)return true;return false};
const comAtributos=h=>h.filter(temAtrib);
function evolucao(id){
  const h=comAtributos(historias.get(id));
  return h.length>1?{...diferencas(h.at(-2).campos,h.at(-1).campos),de:h.at(-2).data,ate:h.at(-1).data}:null;
}
const setas=e=>[e.sobe>0&&el('span',{className:'ok',textContent:'▲'+e.sobe}),' ',
  e.desce>0&&el('span',{className:'mau',textContent:'▼'+e.desce})].filter(Boolean);
const delta=x=>x?el('small',{className:x>0?'ok':'mau',textContent:(x>0?'+':'−')+Math.abs(x)}):null;

// Seta de um atributo: a direcção e a cor dizem quanto mudou (3 ou mais aponta a direito). Os comportamentos ficam a cinzento.
const setaAtributo=(x,neutro)=>{
  if(!x)return null;
  const muito=Math.abs(x)>2,s=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},svg('path',{d:'M12 1.500 20 22 12 16.500 4 22z',transform:`rotate(${x>0?muito?0:40:muito?180:125} 12 12)`}));
  const texto=(x>0?'+':'−')+Math.abs(x),e=el('span',{className:'mudanca',role:'img',ariaLabel:texto},s,texto);
  e.style.setProperty('--seta',`var(--${neutro?'suave':x>0?'sobe':muito?'cai':'desce'})`);
  e.dataset.dica=texto+' entre as datas escolhidas em Evolução';return e;
};

// O que se mostra ao lado dos atributos. Preferência deste aparelho: fora da base de dados e da cópia
// Os temas sazonais vêm desligados num aparelho novo; quem já usava a app fica como estava
try{if(localStorage.getItem('fmhub.temas')===null)localStorage.setItem('fmhub.temas',localStorage.getItem('fmhub.escolhas')===null?'0':'1')}catch{}
const escondidos=new Set();try{for(const k of['setas','lugares','temas'])if(localStorage.getItem('fmhub.'+k)==='0')escondidos.add(k)}catch{}
const interruptor=(k,texto,caixa)=>{
  const aplicar=()=>{const on=!escondidos.has(k);caixa.classList.toggle('sem-'+k,!on);b.ariaChecked=String(on)};
  const b=el('button',{type:'button',role:'switch',textContent:texto,onclick:()=>{escondidos[escondidos.has(k)?'delete':'add'](k);try{localStorage.setItem('fmhub.'+k,escondidos.has(k)?'0':'1')}catch{}aplicar()}});
  aplicar();return b;
};

function destaques(){
  const ha31=j=>(Date.parse(ultimaData)-Date.parse(j.ultima))/864e5<=31;
  let l=[...jogadores.values()].filter(ha31).map(j=>({j,e:evolucao(j.id)})).filter(x=>x.e);
  const ate=l.map(x=>x.e.ate).sort().at(-1);
  l=l.filter(x=>x.e.ate===ate).map(x=>({...x,s:x.e.sobe-x.e.desce}));
  $('destaques').hidden=!l.length;
  if(!l.length)return;
  const grupo=(titulo,itens)=>itens.length?[el('div',{},el('small',{textContent:titulo}),el('div',{className:'grupo-mini'},...itens.map(({j,e})=>
    el('a',{className:'mini',href:'#j/'+encodeURIComponent(j.id),title:nomeDe(j)},retrato(j,fotos.get(j.id)),el('span',{},el('strong',{textContent:curtoNome(j)}),el('small',{},...setas(e)))))))]:[];
  const sobem=l.filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,3);
  const descem=l.filter(x=>x.s<0).sort((a,b)=>a.s-b.s).slice(0,3);
  $('destaques').replaceChildren(el('div',{className:'entre'},el('h2',{textContent:'Evolução dos atributos'}),el('small',{textContent:'até '+diaCurto(ate)})),
    sobem.length||descem.length?el('div',{className:'mini-lista'},...grupo('Mais subiram',sobem),...grupo('Mais desceram',descem)):el('small',{textContent:'Sem alterações no total dos atributos.'}));
}

// letras que a normalização não separa (o turco "ı", o polaco "ł"…)
const letras={ı:'i',ł:'l',ø:'o',đ:'d',ð:'d',ß:'ss',æ:'ae',œ:'oe',þ:'th'};
// vários pedidos no mesmo instante (imagens a chegar, por exemplo) fazem a conta uma só vez, antes de pintar
const porFrame=f=>{let p=0;return()=>{p||=requestAnimationFrame(()=>{p=0;f()})}};
// chamada dezenas de milhares de vezes por ecrã, quase sempre com os mesmos nomes: guarda o que já fez
const simplesFeitos=new Map();
const simples=t=>{
  let s=simplesFeitos.get(t);
  if(s===undefined){
    s=t.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[ıłøđðßæœþ]/g,c=>letras[c]);
    if(simplesFeitos.size>2e4)simplesFeitos.clear();
    simplesFeitos.set(t,s);
  }
  return s;
};

const areas=['GR','Defesas','Médios','Avançados'];
// Melhor posição da exportação ou do print. Um MO que também joga a PL, sem print, conta como avançado.
function areaDe(j){
  const d=melhorPos(j),todas=setoresDe(j.campos['Posição']);
  if(d&&(!d.startsWith('MO')||printDe(j)?.destaque||!todas.has('Avançados')))return setores[d.split('-')[0]];
  if(todas.has('GR'))return 'GR';
  if(todas.has('Avançados'))return 'Avançados';
  return todas.values().next().value||'Sem posição';
}
let equipasSel=['Equipa A'],inverter=false; // [] = todas
// Botões de equipa: podem ficar várias escolhidas ao mesmo tempo
function escolheEquipas(sel,conta,mudar,...extra){
  const b=(t,sim,novo)=>{const x=el('button',{type:'button',textContent:t,ariaPressed:String(sim)});x.onclick=()=>mudar(novo);return x};
  return el('div',{className:'filtros',role:'group',ariaLabel:'Equipas, podes escolher várias'},b(`Todas (${conta('')})`,!sel.length,[]),
    ...equipas.filter(g=>conta(g)||sel.includes(g)).map(g=>b(`${nomeGrupo(g)} (${conta(g)})`,sel.includes(g),sel.includes(g)?sel.filter(x=>x!==g):equipas.filter(x=>x===g||sel.includes(x)))),...extra.map(([t,v])=>b(t,sel.includes(v),[v])));
}
const naEquipa=(sel,j)=>!sel.length||sel.includes(equipaDe(j).g);
function filtroEquipa(){
  const l=[...jogadores.values()],n=g=>l.filter(j=>!g||equipaDe(j).g===g).length,actuais=l.filter(j=>j.ultima===ultimaData).length;
  if(l.length&&(actuais===l.length&&equipasSel[0]==='ultima'||equipasSel[0]!=='ultima'&&!equipasSel.some(n)))equipasSel=[];
  const x0=$('quem').firstChild?.scrollLeft||0;
  $('quem').replaceChildren(escolheEquipas(equipasSel,n,x=>{equipasSel=x;plantel()},...actuais<l.length?[[`Última importação (${actuais})`,'ultima']]:[]));
  $('quem').firstChild.scrollLeft=x0;
}
const titulosArea={GR:'Guarda-redes',Defesas:'Defesa',Médios:'Meio-campo',Avançados:'Ataque'};
const sinal=(classe,s,t)=>el('small',{className:classe,title:t[0].toUpperCase()+t.slice(1)},s,el('span',{className:'txt',textContent:' '+t}));
function plantel(){
  filtroEquipa();
  const haFavoritos=[...jogadores.keys()].some(ehFavorito);
  if(!haFavoritos)soFavoritos=false;
  $('soFavoritos').hidden=!haFavoritos;$('soFavoritos').ariaPressed=String(soFavoritos);
  const q=simples($('pesquisa').value.trim()),ordem=$('ordem').value,m=metrica[ordem.slice(2)];
  const valor=j=>valorNum(j.campos['Valor Estimado']);
  const chave=j=>{
    const c=j.campos;
    if(ordem==='nome')return simples(nomeDe(j));
    if(ordem==='evo'){const e=evolucao(j.id);return e?e.sobe-e.desce:null}
    if(ordem==='cap')return prints.get(j.id)?.capAtual??null;
    if(ordem==='valor')return valor(j);
    if(ordem==='salario')return salarioDe(j);
    if(ordem==='expira')return valorOrd(expiraDe(j));
    if(ordem.startsWith('s:'))return valorRank(m,c);
    const n=Number((ordem==='idade'?c.Idade:c[ordem.slice(2)])||NaN);
    return Number.isNaN(n)?null:n;
  };
  // a pesquisa procura em todas as equipas
  const lista=[...jogadores.values()].filter(j=>
      (q?simples(nomeDe(j)).includes(q):soFavoritos?ehFavorito(j.id):equipasSel[0]==='ultima'?j.ultima===ultimaData:naEquipa(equipasSel,j))
      &&(!soFavoritos||ehFavorito(j.id))
      &&(!setor||setoresDe(j.campos['Posição']).has(setor))
      &&(!soJovens||nEst(j.campos.Idade)&&nEst(j.campos.Idade)<=idadeFormacao));
  $('verFormacao').hidden=!soJovens;
  // por área: dentro de cada uma, estrelas de capacidade se todos as tiverem, senão valor estimado
  const porArea=ordem==='area',bloco=j=>equipaDe(j).g+'|'+(porArea?areaDe(j):'');
  const grupos_=new Map();
  for(const j of lista)(grupos_.get(bloco(j))||grupos_.set(bloco(j),[]).get(bloco(j))).push(j);
  const comEstrelas=b=>grupos_.get(b).every(j=>prints.get(j.id)?.capAtual!=null);
  const idx=j=>(areas.indexOf(areaDe(j))+5)%5;
  const desce=!['nome','idade','expira'].includes(ordem)!==inverter;
  $('sentido').textContent=desce?'↓':'↑';
  // a Equipa A vem sempre primeiro
  lista.sort((a,b)=>ordemEquipa(a)-ordemEquipa(b)||(porArea?idx(a)-idx(b)
    ||(comEstrelas(bloco(a))?cmp(prints.get(a.id).capAtual,prints.get(b.id).capAtual,desce):0)||cmp(valor(a),valor(b),desce)
    :cmp(chave(a),chave(b),desce))||nomeDe(a).localeCompare(nomeDe(b),'pt'));
  $('contagem').textContent=!jogadores.size?'Ainda não há jogadores. Importa uma exportação em Dados (símbolo em cima à direita).':lista.length?`${lista.length} de ${jogadores.size} · ${soFavoritos&&!q?'Favoritos':q||!equipasSel.length?'Todas as equipas':equipasSel[0]==='ultima'?'Última importação':equipasSel.map(nomeGrupo).join(', ')}${porArea?'':' · '+$('ordem').selectedOptions[0].text}`:'Nenhum jogador com estes filtros.';
  const ajuda=[lista.some(j=>equipaDe(j).g==='VIZ (B)')&&'VIZ (B): jogadores no Vizela, a equipa B do clube.',lista.some(j=>equipaDe(j).duvida)&&'"?" depois da equipa: por confirmar, no perfil, em Ficha.',lista.some(j=>evolucao(j.id))&&'▲ e ▼: pontos de atributos ganhos e perdidos desde a data anterior.'].filter(Boolean).join('\n');
  $('ajudaPlantel').replaceChildren(...ajuda?[dica('ajuda',ajuda)]:[]);
  $('cartoes').classList.toggle('lista',emLista);
  let antes;
  const varias=new Set(lista.map(j=>equipaDe(j).g)).size>1;
  $('cartoes').replaceChildren(...lista.flatMap(j=>{
    const c=j.campos,a=ordem.startsWith('a:')&&ordem.slice(2),e=evolucao(j.id),eq=equipaDe(j),b=bloco(j);
    // um título por setor (e por equipa, quando há várias à vista)
    const nova=b!==antes&&(porArea||varias);antes=b;
    const titulo=nova&&el('h2',{className:'area'+(porArea?' s-'+idx(j):'')},
      el('span',{textContent:[varias&&nomeGrupo(eq.g),porArea&&(titulosArea[areaDe(j)]||areaDe(j))].filter(Boolean).join(' · ')}),
      el('small',{textContent:grupos_.get(b).length}));
    const numero=ordem==='salario'?c['Salário']:ordem==='expira'?expiraDe(j):m?`${mostrarMetrica(m,c)} ${m.t}`:a?c[a]||'-':'';
    const cartao=el('a',{className:'cartao'+classeMoldura(j)+' s-'+idx(j),href:'#j/'+encodeURIComponent(j.id)},
      retrato(j,fotos.get(j.id),'aro-'+conquistas(j).nivel[0]),
      el('div',{className:'quem-e'},el('strong',{title:nomeFM(j)},curtoNome(j),...etiquetas(j).flatMap(t=>[' ',t])),
        el('small',{},bandeira(codigoPais(j))||'',el('span',{className:'pos-e',textContent:c['Posição']||''}),c.Idade&&el('span',{className:'sep',textContent:c['Posição']?' · ':''}),c.Idade&&el('span',{className:'idade',textContent:c.Idade+' anos'})),
        eq.g==='Loans'&&c.Clube&&el('small',{textContent:c.Clube})),
      el('div',{className:'quanto'},estrelas(prints.get(j.id)?.capAtual,estimada(prints.get(j.id),'capAtual')),
        numero?pintaNota(el('b',{className:'destaque',textContent:numero}),m?.k==='nota'?m.f(c):null):c['Valor Estimado']&&el('b',{textContent:valorCurto(c['Valor Estimado'])})),
      // estado: nas cartas vai ao canto, só com o sinal; na lista leva a palavra
      (veioEmprestado(j)||lesionado(j)||castigado(j)||e&&(e.sobe||e.desce))&&el('div',{className:'sinais'},
        veioEmprestado(j)&&sinal('veio','⇄','Emprestado'),
        lesionado(j)&&sinal('mau','✚','lesionado'),
        castigado(j)&&sinal('mau','⊘','castigado'),
        e&&(e.sobe||e.desce)&&el('small',{},...setas(e))),
      (eq.duvida||j.ultima!==ultimaData)&&el('div',{className:'notas-c'},
        eq.duvida&&el('small',{className:'duvida',textContent:nomeGrupo(eq.g)+'?'}),
        j.ultima!==ultimaData&&el('small',{textContent:'visto em '+dataPt(j.ultima)})));
    return titulo?[titulo,cartao]:[cartao];
  }));
}

const icones={
  foto:'M4 5h9M4 5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-8M3 17l5-5 4 4 2-2 4 4M8.5 9.5h.01M15 4h6l-2-2M21 7h-6l2 2',
  estrela:'M12 3.500l2.700 5.400 6 .900-4.300 4.200 1 6-5.400-2.800-5.400 2.800 1-6-4.300-4.200 6-.900z',
  comparar:'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  mais:'M5 12h.01M12 12h.01M19 12h.01',ajuda:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .800-1 1.700M12 16.700h.01',
  linhas:'M4 6h16M4 12h16M4 18h16',grelha:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  trofeu:'M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 3 2 5 4 5M17 6h4c0 3-2 5-4 5M12 14v4M8 21h8M9 18h6v3H9z',lapis:'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  selo:'M18.1 13.5Q19.82 16.53 16.65 17.97M16.65 17.97Q16.26 21.43 12.85 20.73M12.85 20.73Q10.5 23.3 8.15 20.73M8.15 20.73Q4.74 21.43 4.35 17.97M4.35 17.97Q1.18 16.53 2.9 13.5M2.9 13.5Q1.18 10.47 4.35 9.03M4.35 9.03Q4.74 5.57 8.15 6.27M8.15 6.27Q10.5 3.7 12.85 6.27M16.65 9.03Q19.82 10.47 18.1 13.5M6.5 13.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0M19 1.8v6.4M15.8 5h6.4',
  vercarta:'M5 2.500h14a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1zM11 7.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 1 0 0-7M13.500 13.500l3 3',
  partilhar:'M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1',
  afinar:'M4 7h9M19 7h1M13 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M4 17h1M11 17h9M5 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  ordenar:'M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4',
  lixo:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'
};
const icone=n=>svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},svg('path',{d:icones[n]}));
const noCabecalho=['Nascimento','Altura','Peso','Salário','Contrato até','Selecção','Selecção sub-21','Nacionalidade','Pé esquerdo','Pé direito','Descrição da imprensa','Personalidade','Relação com a imprensa'];

// Valores escritos como no FM ("3M €") mostram-se como os outros: "3 M€"
const comUnidade=v=>(v||'').replace(/(\d)\s*(mM|M|m)\s*([€£])/g,(_,n,u,s)=>n+' '+{mM:'mil M',M:'M',m:'mil '}[u]+s);
// O save traz o salário por extenso ("82.000 € p/s"): escreve-se como no resto da app
const salarioCurto=v=>/\d\s*[€£]/.test(v||'')&&valorNum(v)!==null?euros(valorNum(v)):valorCurto(v);
// "37M € - 41M €" -> "37–41 M€"; "105m € p/s" -> "105 mil €". O texto do FM fica ao tocar.
function valorCurto(v){
  const s=/£/.test(v||'')?'£':'€';
  const l=[...(v||'').matchAll(/([\d.,]+)\s*(mM|M|m)?/g)].map(([,n,u])=>[n.replace('.',','),{mM:'mil M'+s,M:'M'+s,m:'mil '+s}[u]||s]);
  // "820.000 €" também se escreve curto
  if(l.length===1&&l[0][1]===s&&valorNum(v)>=1e4&&valorNum(v)<1e6)return (valorNum(v)/1e3).toLocaleString('pt-PT',{maximumFractionDigits:1})+' mil '+s;
  if(!l.length||l.length>2||l.some(x=>x[1]===s))return v||'';
  const[a,b]=l;
  if(b&&a[1]==='mil '+s&&b[1]==='M'+s){a[0]=String(+(parseFloat(a[0].replace(',','.'))/1000).toFixed(2)).replace('.',',');a[1]='M'+s} // 900 mil a 1,4 M€ -> 0,9–1,4 M€
  return !b?a.join(' '):a[1]===b[1]?`${a[0]}–${b[0]} ${b[1]}`:`${a.join(' ')} – ${b.join(' ')}`;
}
const meses3=['jan.','fev.','mar.','abr.','maio','jun.','jul.','ago.','set.','out.','nov.','dez.'];
const dataCurta=t=>{const d=(t||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return d&&meses3[d[2]-1]?`${+d[1]} ${meses3[d[2]-1]} ${d[3]}`:t||''};
// Número grande com rótulo; se o original disser mais, aparece ao tocar
function kpi(rotulo,valor,original,extra){
  if(!valor)return null;
  const toca=original&&original!==valor,b=el(toca?'button':'div',{className:'kpi'},el('small',{textContent:rotulo}),el('b',{textContent:valor,className:valor.length>12?'longo':''}),extra&&el('small',{textContent:extra}));
  if(toca){b.type='button';b.dataset.dica=`${rotulo}: ${original}`}
  return b;
}
const selecao=(jg,g)=>jg&&jg!=='-'&&jg!=='0'?`${jg} ${jg==='1'?'jogo':'jogos'}, ${g&&g!=='-'?g:0} ${g==='1'?'golo':'golos'}`:'';
function faltaContrato(j){
  const m=mesesContrato(j);
  return m===null?'':m<0?'terminado':m<1?'menos de um mês':[Math.floor(m/12)&&`${Math.floor(m/12)} ${m<24?'ano':'anos'}`,m%12&&`${m%12} ${m%12>1?'meses':'mês'}`].filter(Boolean).join(' e ');
}
// De quando é cada grupo de dados do jogador: a data mais recente em que veio mesmo preenchido
function datasDe(j){
  const h=[...historias.get(j.id)].reverse(),com=(...ks)=>h.find(r=>ks.some(k=>r.campos[k]&&r.campos[k]!=='-'))?.data;
  const at=[...new Set(gruposPara(j.campos['Posição']).flatMap(g=>g[1]).map(([k])=>h.find(r=>r.campos[k]&&r.campos[k]!=='-')?.data).filter(Boolean))].sort();
  const estr=printsTodos.filter(p=>p.id===j.id&&(p.capAtual??p.capPotencial??p.reputacao)!=null).map(p=>p.data).sort().at(-1);
  return{valor:com('Valor Estimado'),salario:com('Salário'),contrato:com('Expira'),estatisticas:h.find(r=>r.campos.Jogos!==undefined)?.data,atributos:at,estrelas:estr};
}
// Quantos jogadores têm mesmo um dado: quem falta nunca conta como zero. `antigos` são os que vêm de uma importação anterior à última.
const camposCobertos={valor:['Valor Estimado',j=>valorNum(j.campos['Valor Estimado'])!==null],salario:['Salário',j=>salarioDe(j)!==null],contrato:['Expira',j=>!!valorOrd(expiraDe(j))]};
function coberturaDados(l,k){
  const[campo,ha]=camposCobertos[k],com=l.filter(ha);
  const antigos=com.filter(j=>{const d=[...historias.get(j.id)||[]].reverse().find(r=>r.campos[campo]&&r.campos[campo]!=='-')?.data;return d&&d<ultimaData});
  return{de:l.length,n:com.length,antigos:antigos.length,faltam:l.filter(j=>!ha(j))};
}
// "21 de 29 avaliados · 3 de importações anteriores"; vazio quando está tudo e é tudo da última
const notaCobertura=(c,palavra='')=>[c.n<c.de&&`${c.n} de ${c.de}${palavra&&' '+palavra}`,c.antigos>0&&`${c.antigos} de ${c.antigos===1?'importação anterior':'importações anteriores'}`].filter(Boolean).join(' · ');
// Quem não tem salário ou contrato, junto pelo motivo que o Sync escreveu
function porMotivo(l){
  const m=new Map();
  for(const j of l){const k=j.campos['Falta no contrato']||'';m.set(k,[...m.get(k)||[],curtoNome(j)])}
  return[...m].map(([k,nomes])=>(k?k+': ':m.size>1?'Sem motivo registado: ':'')+nomes.join(', ')).join('. ');
}
const intervalo=l=>l.length>1?`${diaCurto(l[0])} a ${diaCurto(l.at(-1))}`:l.length?diaCurto(l[0]):'';
// Uma linha: a exportação mais recente e só o que for de outra data
function linhaDatas(j){
  const d=datasDe(j),outra=(t,x)=>x&&x!==diaCurto(j.ultima)&&`${t} de ${x}`;
  return el('p',{className:'fisico datas',textContent:['Dados de '+diaCurto(j.ultima),outra('atributos',intervalo(d.atributos)),outra('estrelas',d.estrelas&&diaCurto(d.estrelas)),prints.get(j.id)?.estimadas&&'estrelas com ≈ estimadas pelo Sync'].filter(Boolean).join(' · ')});
}
function cabecalho(j,pr,foto,eq,msg){
  // a exportação mensal manda; o print completa o que faltar
  const c=j.campos,d=pr?.dados||{},cod=codigoPais(j),pais=paises[cod]?.[0]||d.Nacionalidade||cod;
  const ep=epocasComDados()[0],eu=ep&&linhasEpoca(ep).find(x=>x.id===j.id),jogos=eu&&jogosDe(eu.campos),nota=eu&&nEst(eu.campos['Cl Med']);
  const sel=selecao(c['Internacionalizações'],c.Golos)||d['Selecção']||'',salario=c['Salário']||d['Salário']||'',fim=expiraDe(j);
  const estrela=(t,k)=>pr?.[k]!=null&&el('div',{},el('small',{textContent:aprox(pr,k)+t}),estrelas(pr[k],estimada(pr,k),ate(pr,k)));
  const pe=c['Pé Preferido']||d['Pé preferido']||(n=>n&&(n[0]===n[1]?'Dois pés':n[0]>n[1]?'Pé esquerdo':'Pé direito'))(niveisPes(j));
  // só as naturais, na cor da área do campo (a mesma dos filtros de posição); sem perfil com níveis, as da exportação
  const comNivel=Object.keys(lugares).filter(k=>niveis[pr?.posicoes?.[k]]?.[2]==='natural'),naturais=(comNivel.length?comNivel:[...posicoesDe(c['Posição'])].filter(k=>chaves[k])).map(k=>[chaves[k][0],areas.indexOf(setores[k.split('-')[0]])]);
  const rotulo=(t,classe='')=>el('span',{className:'tag '+classe,textContent:t});
  // o retângulo veste o que a carta veste: a moldura escolhida, a edição (cores e desenho) ou a Bola de Ouro
  const q=conquistas(j),edicao=especialDaCarta(j),comBola=!edicao&&q.bolas.length>0&&notas.get(j.id)?.carta!=='nenhuma',moldura=molduraDaCarta(j,q),
    classe=moldura&&extraDaCarta(moldura)?'mx-'+moldura:moldura||q.nivel[0];
  const caixa=el('section',{className:'cabeca'+(q.nivel[2]||comBola||edicao||extraDaCarta(moldura)?' moldura-cartao '+classe:'')+(comBola?' com-bola':'')+(edicao?' ed ed-'+edicao:'')},
    el('div',{className:'identidade'+(foto?' com-busto':'')},foto?figuraDe(j):retrato(j,foto,'grande'),el('div',{},
      el('small',{className:'origem'},bandeira(cod)||'',[pais,c.Idade&&c.Idade+' anos',pr?.camisola&&'N.º '+pr.camisola].filter(Boolean).join(' · ')),
      el('h2',{textContent:curtoNome(j),title:nomeFM(j)}),
      naturais.length>0&&el('div',{className:'posicoes-c'},...naturais.map(([t,a])=>el('b',{textContent:t,style:`--area:var(--area${a})`}))),
      (c['Descrição da Imprensa']||d['Descrição da imprensa'])&&el('p',{className:'descricao',textContent:c['Descrição da Imprensa']||d['Descrição da imprensa']}),
      el('div',{className:'tags'},rotulo(eq.g==='Loans'?'Emprestado'+(c.Clube?' · '+c.Clube:''):eq.g+(eq.duvida?' (por confirmar)':''),eq.duvida?'duvida':''),veioEmprestado(j)&&rotulo('Veio emprestado'+(valorOrd(c['Fim do empréstimo'])?' · até '+dataCurta(c['Fim do empréstimo']):''),'veio'),...etiquetas(j),lesionado(j)&&rotulo('Lesionado','mau')))),
    [pr?.capAtual,pr?.reputacao,pr?.capPotencial].some(x=>x!=null)&&el('div',{className:'avaliacao'},estrela('Capacidade','capAtual'),estrela('Potencial','capPotencial'),estrela('Reputação','reputacao')),
    el('div',{className:'kpis'},...[
      kpi('Valor estimado',valorCurto(c['Valor Estimado']),c['Valor Estimado']),
      kpi(/p\/?s|seman/i.test(salario)?'Salário semanal':'Salário',salarioCurto(salario),salario),
      ].filter(Boolean)),
    textoLesao(j)&&el('p',{className:'fisico mau',textContent:'✚ '+textoLesao(j)}),
    castigado(j)&&el('p',{className:'fisico mau',textContent:'⊘ Castigado'}),
    // em baixo, quatro retângulos pequenos: altura e peso, pés; contrato e nota
    el('div',{className:'kpis pequenos'},
      el('div',{className:'kpi medidas'},...[['altura',c.Altura||d.Altura,'Altura'],['peso',c.Peso||d.Peso,'Peso']].map(([ic,v,n])=>el('span',{title:n},icone(ic),el('b',{textContent:v||'–',ariaLabel:n+' '+(v||'por saber')})))),
      el('div',{className:'kpi pes-c'},el('small',{textContent:'Pés'}),pes(j)||el('b',{textContent:pe||'–'})),
      ...[kpi('Contrato até',dataCurta(fim),'',faltaContrato(j)),
        nota?pintaNota(kpi(`Nota média ${ep}`,dec(nota),'',`${jogos} ${jogos===1?'jogo':'jogos'}`),nota):sel?kpi('Seleção A',sel.split(',')[0],'',sel.split(', ')[1]):jogos!=null&&kpi(`Jogos ${ep}`,String(jogos))].filter(Boolean)),
    // a data só aparece quando há dados de outra altura ou estrelas estimadas
    (j.ultima!==ultimaData||/ de \d| a \d/.test(textoPt(linhaDatas(j)).split(' · ').slice(1).join()))&&linhaDatas(j),msg);
  if(edicao){
    const carta=cartaoColecao(j,q),arte=carta.querySelector('.esp-bandeira')||carta.querySelector('.esp-fundo,.goat-fundo'); // na Internacional, a bandeira
    for(const v of['--m','--base','--liga'])caixa.style.setProperty(v,carta.style.getPropertyValue(v));
    // na Internacional, o fundo é o mesmo do painel da carta: a cor mais escura da bandeira
    if(carta.style.getPropertyValue('--painel-int'))caixa.style.setProperty('--base',carta.style.getPropertyValue('--painel-int'));
    if(arte)caixa.prepend(el('img',{src:arte.getAttribute('src'),alt:'',className:'ed-arte'}));
  }
  return caixa;
}
// Voltar ao ecrã de onde se veio. Cada entrada do histórico guarda a quantos passos ele está.
function barraPerfil(j,foto,escolher,remover,comparar){
  const de=history.state?.de||{vista:'plantel',passos:0},voltar=el('a',{className:'voltar',href:'#plantel',textContent:nomeVista(de.vista)});
  voltar.ariaLabel='Voltar: '+voltar.textContent;
  if(de.passos)voltar.onclick=e=>{e.preventDefault();history.go(-de.passos)};
  const mais=el('button',{type:'button',className:'icone',title:'Mais opções',ariaLabel:'Mais opções'},icone('mais'));
  mais.setAttribute('aria-expanded','false');
  const item=(t,ic,f)=>{const b=el('button',{type:'button'},icone(ic),t);b.onclick=()=>{fechar();f()};return b};
  const menu=el('div',{className:'menu',hidden:true},item('Partilhar ficha','partilhar',()=>abrirFicha(j.id)),item('Nova tarefa','epoca',()=>novaDecisao(j.id)),item(foto?'Mudar fotografia':'Escolher fotografia','foto',()=>escolher.click()),foto&&Object.assign(item('Remover fotografia','lixo',remover),{className:'mau'}));
  const fechar=()=>{menu.hidden=true;mais.setAttribute('aria-expanded','false')};
  mais.onclick=()=>{menu.hidden=!menu.hidden;mais.setAttribute('aria-expanded',String(!menu.hidden));if(!menu.hidden)menu.firstChild.focus()};
  const caixa=el('div',{className:'com-menu'},mais,menu,escolher);
  caixa.onkeydown=e=>{if(e.key==='Escape'&&!menu.hidden){fechar();mais.focus()}};
  caixa.addEventListener('focusout',e=>{if(!caixa.contains(e.relatedTarget))setTimeout(()=>{if(!caixa.contains(document.activeElement))fechar()},150)});
  const juntar=el('button',{type:'button',className:'icone',title:'Comparar com outros',ariaLabel:'Comparar com outros'},icone('comparar'));
  juntar.onclick=comparar;
  const fav=ehFavorito(j.id),estrela=el('button',{type:'button',className:'icone favorito',title:fav?'Tirar dos favoritos':'Juntar aos favoritos',ariaLabel:'Favorito'},icone('estrela'));
  estrela.setAttribute('aria-pressed',fav);
  estrela.onclick=async()=>{try{await gravar([],[],[{texto:'',...notas.get(j.id),id:j.id,favorito:!fav,quando:Date.now()}]);await mostrar();document.querySelector('.favorito')?.focus()}catch{estrela.title='Não consegui guardar.'}};
  return el('div',{className:'barra-perfil'},voltar,el('strong',{textContent:curtoNome(j),ariaHidden:'true'}),estrela,juntar,caixa);
}
// Separadores do perfil. Fica aberto o mesmo enquanto se está no mesmo jogador.
let atributosNoTempo=false;
const abaPerfil={id:'',nome:''};let vigiaNome;
function separadores(id,abas,aberta=abaPerfil,rotulo='Secções do perfil',pre='',aoAbrir){
  if(aberta.id!==id)Object.assign(aberta,{id,nome:abas[0][0]});
  const paineis=abas.map(([,...l],i)=>{const p=el('div',{className:'aba',role:'tabpanel',id:pre+'aba'+i},...l);p.setAttribute('aria-labelledby',pre+'sep'+i);return p});
  const barra=el('div',{className:'separadores',role:'tablist',ariaLabel:rotulo});
  const bots=abas.map(([nome],i)=>{const b=el('button',{type:'button',role:'tab',id:pre+'sep'+i,textContent:nome});b.setAttribute('aria-controls',pre+'aba'+i);b.onclick=()=>abrir(nome,true);return b});
  barra.append(...bots);
  const centrar=nome=>{const b=bots[abas.findIndex(a=>a[0]===nome)];barra.scrollTo({left:b.offsetLeft-barra.clientWidth/2+b.clientWidth/2})};
  const abrir=(nome,mexe)=>{
    aberta.nome=nome;
    abas.forEach(([n],i)=>{paineis[i].hidden=n!==nome;bots[i].ariaSelected=String(n===nome);bots[i].tabIndex=n===nome?0:-1});
    aoAbrir?.(nome,paineis);
    if(!mexe)return;
    history.replaceState(history.state,'','#j/'+encodeURIComponent(id)+'/'+simples(nome)); // recarregar volta ao mesmo separador; o "voltar" sai do jogador
    centrar(nome);
    // com o separador preso ao topo, o conteúdo novo começa do princípio
    const topo=paineis[0].parentNode.getBoundingClientRect().top+scrollY-barra.offsetHeight-alturaBarra();
    if(scrollY>topo)scrollTo(0,topo);
    const calor=paineis[abas.findIndex(a=>a[0]===nome)].querySelector('.calor');if(calor)calor.scrollLeft=calor.scrollWidth; // as datas mais recentes à vista
  };
  const alturaBarra=()=>document.querySelector('.barra-perfil')?.offsetHeight||0;
  barra.onkeydown=e=>{
    const passo={ArrowRight:1,ArrowLeft:-1}[e.key];if(!passo)return;
    const i=(bots.indexOf(document.activeElement)+passo+bots.length)%bots.length;e.preventDefault();abrir(abas[i][0],true);bots[i].focus();
  };
  abrir(abas.some(a=>a[0]===aberta.nome)?aberta.nome:abas[0][0]);
  requestAnimationFrame(()=>centrar(aberta.nome)); // ao voltar, o separador aberto fica à vista
  barra.deslizar=passo=>{const i=abas.findIndex(a=>a[0]===aberta.nome)+passo;if(!abas[i])return;abrir(abas[i][0],true);entrar(paineis[i],passo)};
  return{barra,corpo:el('div',{className:'abas'},...paineis),abrir:n=>abrir(n,true)};
}

const nomesCurtosAtr={'Comunicação':'Comunic.','Concentração':'Concentr.','Determinação':'Determin.','Aptidão física':'Apt. física','Visão de jogo':'Visão jogo','Cabeceamento':'Cabeceam.','Lançamentos longos':'Lanç. longos','Primeiro toque':'1.º toque','Remates de longe':'Remat. longe','Agressividade':'Agressivid.','Imprevisibilidade':'Imprevisib.','Índice de trabalho':'Índ. trab.','Posicionamento':'Posicionam.','Trabalho de equipa':'Trab. equipa','Alcance aéreo':'Alc. aéreo','Comando de área':'Com. área','Jogo de mãos':'J. de mãos','Excentricidade':'Excentric.','Tendência para socar':'Tend. socar','Tendência para sair da baliza':'Tend. a sair'};
function perfil(j){
  const c=j.campos,id=j.id,foto=fotos.get(id);
  const msg=el('p',{role:'status',className:'mau'});

  const escolher=el('input',{type:'file',accept:'image/*',hidden:true});
  escolher.onchange=async()=>{
    const f=escolher.files[0];if(!f)return;
    try{await gravar([],[{id,dados:await reduzir(f),quando:Date.now()}]);await mostrar()}
    catch(e){msg.textContent=dizer(e,'Não consegui ler ou guardar essa imagem.')}
  };
  const remover=async()=>{
    if(!await perguntar('Remover a fotografia deste jogador?','Remover'))return;
    const t=db.transaction('fotos','readwrite');t.objectStore('fotos').delete(id);
    await feito(t);marcarAlteracoes(['foto '+id]);await mostrar();
  };

  const pr=prints.get(id);
  let textoLido=notas.get(id)?.texto||'';const nota=el('textarea',{id:'nota',value:textoLido});
  const estadoNota=el('small',{role:'status'});
  let espera;
  const guardarNota=async()=>{
    clearTimeout(espera);
    if(nota.value===textoLido)return;
    const n={...notas.get(id),id,texto:nota.value,quando:Date.now()};
    try{await gravar([],[],[n]);notas.set(id,n);textoLido=n.texto;estadoNota.textContent='Nota guardada.'}
    catch(e){estadoNota.textContent=dizer(e,'Não consegui guardar a nota.')}
  };
  nota.oninput=()=>{estadoNota.textContent='';clearTimeout(espera);espera=setTimeout(guardarNota,600)};
  nota.onblur=guardarNota;

  const ordem=gruposPara(c['Posição']);
  const atributos=el('div'),h=historias.get(id);
  const temAtributos=Object.keys(nomes).some(k=>Number(c[k])),eq=equipaDe(j);
  // atributos-chave das posições do jogador, a começar pela melhor
  const minhas=[...new Set([melhorPos(j),...posicoesDe(c['Posição'])])].filter(k=>chaves[k]);
  const doPapel=pr?.atributosChave; // os que o FM sublinha no print, para o papel escolhido
  if(doPapel)minhas.unshift('papel');
  const listaDe=k=>k==='papel'?[doPapel.papel,doPapel.chave.join('|'),doPapel.desejavel.join('|')]:chaves[k]||[];
  let posA=minhas[0],ultimaD={};
  const colegas=[...jogadores.values()];
  const pintarAtributos=(d={})=>{
    ultimaD=d;
    if(!temAtributos)return atributos.replaceChildren(el('section',{},el('h2',{textContent:'Atributos'}),vazio('Ainda não há atributos deste jogador. Vêm na exportação do FM com as colunas de atributos.')));
    const[,ch='',de='']=listaDe(posA),uls=[];
    const blocos=ordem.map(([titulo,l])=>{
      const ul=el('ul',{className:'atributos'},...l.map(([abr,nome])=>{
        const v=c[abr],n=Number(v),neutro=comportamentos.has(abr),tipo=lista(ch).includes(abr)?'chave':lista(de).includes(abr)?'desejavel':'';
        const nomeEl=el('span',{textContent:nome});if(tipo)nomeEl.title=tipo==='chave'?'Essencial':'Desejável';
        return comChaves(el('li',{className:tipo},nomeEl,setaAtributo(d[abr],neutro)||el('i'),
          el('b',{textContent:v||'–',className:v&&!neutro?cor(n):''}),
          n&&!neutro&&selo(lugar(j,colegas,x=>x[abr]?Number(x[abr]):null),eq.g)||el('i')),simples(nome),v?n:null,tipo==='chave'?2:tipo?1:0);
      }));
      uls.push(ul);
      const m=media(c,l.map(x=>x[0]),pesoAtributo(ch,de));
      const g=el('details',{className:'grupo',open:!gruposFechados.has(titulo)},el('summary',{},el('h3',{textContent:titulo}),m!==null&&el('small',{textContent:'média '+virgula(m)})),ul,
        l.some(x=>comportamentos.has(x[0]))&&el('small',{className:'pe-grupo',textContent:'A cinzento, comportamentos: o número diz quanto o faz, não se é bom ou mau.'}));
      g.ontoggle=()=>gruposFechados[g.open?'delete':'add'](titulo);
      return g;
    });
    let funcao;
    if(minhas.length>1){
      const sel=el('select',{},...minhas.map(k=>new Option(listaDe(k)[0],k,k===posA,k===posA)));
      sel.onchange=()=>{posA=sel.value;pintarAtributos(ultimaD)};funcao=el('label',{className:'funcao'},'Destacar para',sel);
    }else funcao=minhas.length&&el('div',{className:'funcao'},'Destacar para',el('b',{textContent:listaDe(posA)[0]}));
    const temSetas=uls.some(u=>u.querySelector('.mudanca')),temLugares=uls.some(u=>u.querySelector('.selo'));
    atributos.replaceChildren(el('section',{className:'painel-atributos'},el('div',{className:'entre'},el('h2',{textContent:'Atributos'}),el('small',{textContent:intervalo(datasDe(j).atributos)})),funcao,
      barraOrdem(uls,[['Valor',1,true],['Nome',0],...minhas.length?[['Importância',2,true]]:[]]),
      (temSetas||temLugares)&&el('div',{className:'mostrar',role:'group',ariaLabel:'Mostrar nos atributos'},temSetas&&interruptor('setas','Evolução',atributos),temLugares&&interruptor('lugares','Lugar na equipa',atributos)),
      minhas.length&&el('div',{className:'importancia'},el('span',{textContent:'Essencial'}),el('span',{className:'desejavel',textContent:'Desejável'})),
      el('div',{className:'grupos'},...blocos),
      temLugares&&el('small',{className:'pe-grupo nota-lugares',textContent:`1.º, 2.º e 3.º: lugar dentro de ${eq.g}.`}),
      temSetas&&el('small',{className:'pe-grupo nota-setas',textContent:'Setas: mudança entre as datas escolhidas em «No tempo»; a direito para cima ou para baixo são 3 pontos ou mais.'}),
      escala()));
  };

  let evo,mapa;
  if(h.length<2){
    pintarAtributos();
    evo=el('section',{},el('h2',{textContent:'Evolução'}),
      el('small',{textContent:'Aparece quando este jogador estiver em duas importações com datas diferentes.'}));
  }else{
    const escolha=i=>el('select',{},...h.map((r,k)=>new Option(dataPt(r.data),k,k===i,k===i)));
    const hA=comAtributos(h),[iDe,iAte]=hA.length>1?[h.indexOf(hA.at(-2)),h.indexOf(hA.at(-1))]:[h.length-2,h.length-1],de=escolha(iDe),ate=escolha(iAte),resumo=el('div');
    const mudarDatas=()=>{
      const[x,y]=[+de.value,+ate.value].sort((a,b)=>a-b),A=h[x].campos,B=h[y].campos;
      const e=diferencas(A,B),falta=x===y?[]:[h[x],h[y]].filter(r=>!temAtrib(r)),comuns=Object.keys(nomes).filter(k=>Number(A[k])&&Number(B[k])).length;
      pintarAtributos(e.d);
      const mudou=['Valor Estimado','Posição'].filter(k=>A[k]&&B[k]&&A[k]!==B[k]&&(k==='Posição'||valorMudou(A[k],B[k]))).map(k=>linha(k==='Posição'?k:'Valor estimado',A[k]+' → '+B[k]));
      const alterados=Object.keys(e.d).sort((a,b)=>e.d[b]-e.d[a])
        .map(k=>[nomes[k],el('small',{},`${A[k]} → ${B[k]} `,delta(e.d[k])),e.d[k]]);
      resumo.replaceChildren(
        x===y?el('small',{textContent:'Escolhe duas datas diferentes.'}):
        el('p',{},...(falta.length?[`Não dá para comparar os atributos: não há em ${falta.map(r=>dataPt(r.data)).join(' nem em ')}.`+(hA.length<2?` ${hA.length?`Só há atributos de ${dataPt(hA[0].data)}; `:''}a evolução aparece com ${hA.length?'outra importação que os traga':'duas importações que os tragam'}.`:' Escolhe datas com atributos.')]
          :e.sobe||e.desce?['Atributos: ',...setas(e)]:[`Sem alterações nos ${comuns} atributos que existem nas duas datas.`])),
        el('ul',{},...mudou),alterados.length>0&&listaValores(alterados,['Nome','Mudança'])||'');
    };
    de.onchange=ate.onchange=mudarDatas;
    mudarDatas();
    evo=el('section',{},el('h2',{textContent:'Evolução'}),
      el('div',{className:'duas'},el('label',{},'De',de),el('label',{},'Até',ate)),resumo);
    if(hA.length>1)mapa=mapaCalor(hA,ordem);
  }

  const comparar=()=>{
    escolhidos=[id]; // começa uma comparação nova, com este jogador primeiro
    posChave='';
    location.hash='#comparar';
  };

  const gr=setoresDe(c['Posição']).has('GR');
  const escolhaEq=el('select',{},...[['','Automático ('+nomeGrupo(equipaDe({...j,id:'\0'}).g)+')'],...equipas.filter(g=>g==='Equipa A'||/^U-/.test(g)).map(g=>[g,g])].map(([v,t])=>{
    const s=v===(eq.manual?eq.g:'');return new Option(t,v,s,s)}));
  escolhaEq.onchange=async()=>{
    clearTimeout(espera);
    try{await gravar([],[],[{...notas.get(id),id,texto:nota.value===textoLido?notas.get(id)?.texto||'':nota.value,...mudarGrupo(notas.get(id),escolhaEq.value,equipaDe({...j,id:'\0'}).duvida),quando:Date.now()}]);await mostrar()}
    catch{msg.textContent='Não consegui guardar a equipa.'}
  };
  const semNada=(titulo,texto)=>el('section',{className:'sem-dados'},el('h2',{textContent:titulo}),vazio(texto));
  // os atributos de agora e a mudança entre datas são duas vistas do mesmo separador
  const agora=el('div',{},atributos),noTempo=el('div',{},...[evo,mapa].filter(Boolean)),modoAtr=el('div'),verAtr=()=>{agora.hidden=atributosNoTempo;noTempo.hidden=!atributosNoTempo;modoAtr.replaceChildren(botoes([[false,'Agora'],[true,'No tempo']],atributosNoTempo,x=>{atributosNoTempo=x;verAtr();const c=noTempo.querySelector('.calor');if(x&&c)c.scrollLeft=c.scrollWidth},'Que atributos mostrar'))};verAtr();
  // Perfil em carrossel: o cartão com moldura é o 1.º ecrã e dá o tamanho a todos
  const barra=barraPerfil(j,foto,escolher,remover,comparar),cabeca=cabecalho(j,pr,foto,eq,msg);
  const ecra=(titulo,extra,...l)=>el('section',{className:'ecra'},titulo&&el('div',{className:'ecra-topo'},el('h2',{textContent:titulo}),extra||''),...l.filter(Boolean));

  const sc=campo(j,pr),sg=temAtributos&&graficos(c,gr),sk=caracteristicas(pr);
  // o que não cabe num ecrã abre-se por um botão no topo desse ecrã
  const abre=(texto,nome,f)=>el('button',{type:'button',className:'sec abre',textContent:texto,'onclick':f,title:nome,ariaLabel:nome});
  const deFolha=[
    sk&&['Características','Características',()=>folha(sk)],
    pr?.funcoes?.length&&['Funções','Funções',()=>folha(funcoesPrint(pr))]].filter(Boolean);
  const botoesDe=l=>l.length>0&&el('div',{className:'abres'},...l.map(x=>abre(...x)));
  const posicoes=(sc||sg)&&ecra('Posições',botoesDe(deFolha),
    el('div',{className:'pos-par'},sc&&sc.querySelector('svg.campo'),sc&&sc.querySelector('.posicoes-n'),sg&&sg.querySelector('svg.hexa')));

  let atrEcra=null;
  if(temAtributos){
    const lst=el('div',{className:'atr-col'});
    // nos ecrãs estreitos, o nome que não cabe passa à forma curta (o completo fica no title)
    const naoCabe=s=>{const r=document.createRange();r.selectNodeContents(s);return r.getBoundingClientRect().width>s.getBoundingClientRect().width+.02};
    lst.encurtar=()=>{
      const l=[...lst.querySelectorAll('p span')].filter(s=>nomesCurtosAtr[s.title]);
      for(const s of l)if(s.textContent!==s.title)s.textContent=s.title;
      for(const s of l.filter(naoCabe))s.textContent=nomesCurtosAtr[s.title];
    };new ResizeObserver(lst.encurtar).observe(lst);
    const pintar=()=>{
      const[,ch='',de='']=listaDe(posA);
      const blocos=ordem.map(([titulo,l])=>{const m=media(c,l.map(x=>x[0]),pesoAtributo(ch,de));return el('div',{},
        el('h3',{className:titulo.length>10?'longo':''},titulo,m!==null&&el('small',{textContent:virgula(m)})),
        ...l.map(([abr,nome])=>{const v=c[abr],neutro=comportamentos.has(abr);return el('p',{className:lista(ch).includes(abr)?'chave':lista(de).includes(abr)?'desejavel':''},
          el('span',{textContent:nome,title:nome}),el('b',{textContent:v||'–',className:v&&!neutro?cor(Number(v)):''}))}))});
      // o guarda-redes tem quatro grupos: os técnicos, que são poucos, vão por baixo dos físicos
      lst.replaceChildren(...blocos.length>3?[blocos[0],blocos[2],el('div',{},blocos[3],blocos[1])]:blocos);
    };
    let funcao=null;
    if(minhas.length){funcao=el('select',{ariaLabel:'Destacar para'},...minhas.map(k=>new Option(listaDe(k)[0],k,k===posA,k===posA)));funcao.onchange=()=>{posA=funcao.value;pintar()}}
    pintar();
    atrEcra=ecra('Atributos',el('div',{className:'abres'},funcao||'',abre('Detalhe','Atributos em detalhe',()=>folha(el('div',{},modoAtr,agora,noTempo)))),lst);
  }

  const st=estatisticasPerfil(j),comp=estatisticas(pr),ind=seccaoIndice(j);
  let selo_=null;
  if(ind){
    const x=indice(j,indice(j)?.pos||posicoesJoga(j)[0]);
    if(x){selo_=el('button',{type:'button',className:'ind-botao',ariaLabel:'Índice'},el('small',{textContent:'Índice'}),seloIndice(x));
      selo_.onclick=()=>folha(ind)}
  }
  const querem=['Minutos','G+A por 90','Homem do jogo','% Remates','% Passe','Fintas por 90','Desarmes ganhos','Amarelos'];
  const nomeBloco=d=>textoPt(d.querySelector('small')),todos=st?[...st.querySelectorAll('.blocos>div')]:[];
  let tiles=todos.filter(d=>querem.includes(nomeBloco(d)));
  if(!comp)tiles.push(...todos.filter(d=>['Jogos','Golos','Assistências','Nota média'].includes(nomeBloco(d))));
  // no computador são nove, em três por três; os que faltarem (guarda-redes) saem da lista de reserva
  const casa=conquistas(j);
  if(st&&casa.epocas!=null)todos.push(el('div',{},el('b',{textContent:casa.epocas+(minimo(casa)?'+':'')}),el('small',{textContent:'Anos no clube'})));
  if(matchMedia('screen and (min-width:1000px)').matches)tiles=['Nota média','Minutos','Homem do jogo','G+A por 90','Fintas por 90','Desarmes ganhos','% Remates','% Passe','Anos no clube','Amarelos','Golos','Assistências','Jogos','Golos + assist.'].map(n=>todos.find(d=>nomeBloco(d)===n)).filter(Boolean).slice(0,9);
  const epocaE=(st||comp||selo_)&&ecra(st?textoPt(st.querySelector('h2')).replace('Estatísticas','Época'):'Época',selo_,
    tiles.length>0&&el('div',{className:'blocos'},...tiles),
    comp&&comp.querySelector('.rolar'));

  const passa=passaporte(j);
  if(passa){passa.classList.add('ecra');passa.prepend(abre('Época a época','Percurso completo',()=>{
    const s=passaporte(j);s.querySelector('details').open=true;folha(el('div',{className:'folha-epocas'},s,carreira(j,pr)||''))}))}

  const fichas=fichaJogador(j,pr,eq,escolhaEq),val={};
  for(const s of fichas)for(const li of s.querySelectorAll('ul.ficha li'))val[textoPt(li.firstChild)]??=textoPt(li.lastChild);
  const grelha=ks=>el('ul',{className:'ficha-g'},...ks.map(([k,r])=>val[k]&&el('li',{},el('small',{textContent:r||k}),el('b',{textContent:val[k]}))).filter(Boolean));
  const extras=[...(pr?.contrato?.premios||[]),...(pr?.contrato?.clausulas||[])];
  const fora=c.Clube&&c.Clube!==clubeBase;
  // em «Mais dados» só fica o que o primeiro cartão e este ecrã ainda não mostram
  const vistos=['Nacionalidade','Nascimento','Altura','Peso','Pé preferido','Pé esquerdo','Pé direito','Personalidade','Seleção A','Seleção jovem','Início do contrato','Fim do contrato','Falta para acabar','Valor estimado','Salário','Tempo de jogo acordado','Características',...fora?['Clube atual']:[]];
  const maisDados=()=>{
    const l=fichaJogador(j,pr,eq,escolhaEq);
    for(const s of l){
      if(s.querySelector('details'))continue;
      if(/^(Prémios|Cláusulas) do contrato$/.test(textoPt(s.querySelector('h2')))){s.replaceChildren();continue}
      for(const li of s.querySelectorAll('ul.ficha li'))if(vistos.includes(textoPt(li.firstChild)))li.remove();
    }
    folha(el('div',{},...l.filter(s=>s.querySelector('li'))));
  };
  const fichaE=ecra('Pessoal e contrato',el('div',{className:'abres'},abre('Mais dados','Mais dados',maisDados)),
    grelha([['Nascimento'],['Personalidade'],['Seleção A'],['Seleção jovem'],...fora?[['Clube atual']]:[],['Início do contrato','Contrato desde'],['Tempo de jogo acordado','Tempo de jogo']]),
    extras.length>0&&el('div',{className:'sub',textContent:'Prémios e cláusulas'}),
    extras.length>0&&el('ul',{className:'clausulas'},...extras.map(x=>linha(...x))));

  // menu +
  function folha(conteudo){
    const d=el('dialog',{className:'pl-folha folha-perfil'},conteudo,el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}));
    d.onclose=()=>d.remove();$('vPerfil').append(d);d.showModal();
  }
  const menu=barra.querySelector('.menu'),mais=barra.querySelector('[aria-label="Mais opções"]');
  mais.replaceChildren(el('b',{className:'mais-sinal',textContent:'+'}));
  const item=(t,ic,f)=>{const b=el('button',{type:'button'},icone(ic),t);b.onclick=()=>{menu.hidden=true;f()};return b};
  const prem=premios(j),goat=atalhoGoat(j);
  const primeiros=[
    item('Notas','epoca',()=>folha(el('section',{},el('h2',{textContent:'Notas'}),nota,estadoNota))),
    plantelAtual().includes(j)&&item('Planeamento','transf',()=>folha(planeamento(j))),
    goat&&item('GOAT','estrela',()=>goat.click()),
    // sem o ecrã onde estaria o botão, continua aqui
    ...posicoes?[]:deFolha.map(x=>item(x[1],'ajuda',x[2])),
    ...atrEcra?[]:[item('Atributos em detalhe','comparar',()=>folha(el('div',{},modoAtr,agora,noTempo)))]
  ].filter(Boolean);
  menu.prepend(...primeiros);

  const nomeados=[['Geral',cabeca],['Posições',posicoes],['Atributos',atrEcra],['Desempenho',epocaE],['Carreira',passa],['Ficha',fichaE]].filter(x=>x[1]),ecras=nomeados.map(x=>x[1]);
  if(abaPerfil.id!==id)Object.assign(abaPerfil,{id,nome:'Geral'});
  const aberto=Math.max(0,nomeados.findIndex(x=>x[0]===abaPerfil.nome));
  const pista=el('div',{className:'carrossel'},...ecras);
  const pontos=el('div',{className:'pontos-c',role:'tablist',ariaLabel:'Ecrãs do perfil'},...ecras.map((_,i)=>el('button',{type:'button',role:'tab',ariaLabel:nomeados[i][0],onclick:e=>pista.scrollTo({left:[...pontos.children].indexOf(e.currentTarget)*(cabeca.offsetWidth+12),behavior:'smooth'})})));
  const marcar=()=>{const i=Math.round(pista.scrollLeft/(ecras[0].offsetWidth+12||1));if(ecras[0].offsetWidth&&nomeados[i]&&nomeados[i][0]!==abaPerfil.nome&&pista.classList.contains('pronto')){abaPerfil.nome=nomeados[i][0];history.replaceState(history.state,'','#j/'+encodeURIComponent(id)+(i?'/'+simples(abaPerfil.nome):''))}[...pontos.children].forEach((p,k)=>{p.classList.toggle('on',k===i);p.ariaSelected=String(k===i)})};
  pista.onscroll=marcar;
  // Por baixo do carrossel, igual em todos os ecrãs: a carta e a vitrine
  $('vPerfil').replaceChildren(barra,pista,pontos,blocoFixo(j));
  const fixo=$('vPerfil').querySelector('.fixo-p');
  // a vitrine abre os prémios, com os nomes inteiros e as épocas
  if(prem){
    const v=fixo.querySelector('section'),h=v.querySelector('h2');
    h.replaceChildren(el('button',{type:'button',className:'abre-vitrine',textContent:'Vitrine ›',ariaLabel:'Prémios individuais'}));
    v.classList.add('abre');v.onclick=()=>folha(prem);
  }
  ajuste={pista,pontos,cabeca,fixo,marcar,aberto:()=>Math.max(0,nomeados.findIndex(x=>x[0]===abaPerfil.nome)),ecras,nomeados};
  requestAnimationFrame(()=>{ajustarPerfil();pista.classList.add('pronto');marcar()});
  vigiaNome?.disconnect();vigiaNome=new IntersectionObserver(([x])=>barra.classList.toggle('descida',!x.isIntersecting),{rootMargin:'-60px 0px 0px'});
  vigiaNome.observe(cabeca.querySelector('h2'));
}

// O perfil cabe inteiro no ecrã do telemóvel: o carrossel e, por baixo, a carta com a vitrine
// repartem a altura que há, e cada ecrã cresce ou encolhe até a encher.
let ajuste=null;
addEventListener('resize',()=>{if(ajuste?.pista.isConnected&&document.body.dataset.vista==='perfil'&&!document.querySelector('dialog[open]'))requestAnimationFrame(()=>{ajustarPerfil();ajuste.marcar()})});
function ajustarPerfil(){
  const{pista,pontos,cabeca,fixo,ecras}=ajuste,v=$('vPerfil');
  const limitar=(x,a,b)=>Math.max(a,Math.min(b,x));
  // repor o que um ajuste anterior mudou
  pista.classList.remove('pronto');fixo.classList.remove('tira');cabeca.classList.remove('justo');
  if(fixo.parentNode===pista){v.append(fixo);fixo.classList.remove('ecra');pontos.children[1].remove();ecras.splice(1,1);ajuste.nomeados.splice(1,1)}
  for(const e of[...ecras,fixo])for(const x of e.querySelectorAll('*'))if(x.style.zoom&&!x.closest('.mini-carta'))x.style.zoom='';
  for(const g of pista.querySelectorAll('.epocas-p')){g.style.removeProperty('height');for(const x of g.querySelectorAll('i[data-alt]'))x.style.height=x.dataset.alt+'px'}
  // no computador abre-se como um livro: dois quadrados de cada vez, com a carta e a vitrine ao lado
  if(matchMedia('screen and (min-width:1000px)').matches){
    const livre=Math.floor(innerHeight-(pista.getBoundingClientRect().top+scrollY)-pontos.offsetHeight-28),alto=Math.min(livre,590);
    v.style.setProperty('--folga',Math.floor((livre-alto)/2)+'px');
    const altoF=Math.max(200,Math.min(330,alto*.52));
    fixo.style.setProperty('--alto-f',altoF+'px');fixo.style.setProperty('--zoom-f',(altoF/410).toFixed(3));
    v.style.setProperty('--alto',alto+'px');
    pista.classList.toggle('impar',ecras.length%2===1);
    if(!v.querySelector(':scope>.seta-roda'))v.append(setaRoda(-1,'Quadrados anteriores',passarPar),setaRoda(1,'Quadrados seguintes',passarPar));
    encher(alto);return;
  }
  for(const x of v.querySelectorAll(':scope>.seta-roda'))x.remove();
  v.style.removeProperty('--alto');pista.classList.remove('impar');
  const nav=document.querySelector('nav').getBoundingClientRect(),baixo=nav.top>innerHeight/2?innerHeight-nav.top:0;
  // com o telemóvel deitado não cabe nada que se leia: a ficha fica de tamanho normal e a página rola
  const livre=Math.max(innerWidth>innerHeight&&innerHeight<600?480:0,Math.floor(innerHeight-(pista.getBoundingClientRect().top+scrollY)-baixo-pontos.offsetHeight-pontos.offsetTop+pista.offsetTop+pista.offsetHeight-6-8));
  const natural=()=>cabeca.offsetHeight;
  let h=natural(),modo='inteiro';
  if(livre-h<190){cabeca.classList.add('justo');h=natural();if(livre-h<170)modo=livre-h>=80?'tira':'ecra'}
  let alto,altoF=0;
  if(modo==='inteiro'){altoF=limitar(livre-h,170,Math.min(308,(v.clientWidth-8)*.55/.695));alto=livre-altoF}
  else if(modo==='tira'){fixo.classList.add('tira');altoF=limitar(livre-h,80,110);alto=livre-altoF}
  else{
    alto=livre+4;
    // ecrã pequeno: a carta e a vitrine passam a ser o 2.º ecrã do carrossel, logo a seguir ao cartão
    fixo.classList.add('ecra');cabeca.after(fixo);ecras.splice(1,0,fixo);ajuste.nomeados.splice(1,0,['Vitrine',fixo]);
    const b=el('button',{type:'button',role:'tab',ariaLabel:'Vitrine',onclick:()=>pista.scrollTo({left:cabeca.offsetWidth+12,behavior:'smooth'})});pontos.children[0].after(b);
    altoF=limitar(alto-200,160,308);
  }
  fixo.style.setProperty('--alto-f',altoF+'px');fixo.style.setProperty('--zoom-f',(altoF/410).toFixed(3));
  encher(alto);
}
// Medir o ecrã é o que mais demora. De n tamanhos, do maior para o menor, encontra o primeiro que cabe sem os
// experimentar a todos: começa no palpite, afasta-se aos saltos e acerta ao meio. Se nenhum couber, fica o último
function primeiroQueCabe(n,cabe,palpite=0){
  let nao=-1,sim=n-1,i=Math.max(0,Math.min(n-1,palpite)),salto=1;
  if(cabe(i)){sim=i;while(sim-salto>nao){if(cabe(sim-salto)){sim-=salto;salto*=2}else{nao=sim-salto;break}}}
  else{nao=i;while(nao+salto<sim){if(cabe(nao+salto)){sim=nao+salto;break}nao+=salto;salto*=2}}
  while(sim-nao>1){const m=(sim+nao)>>1;if(cabe(m))sim=m;else nao=m}
  return sim;
}
// Com a altura decidida, cada quadrado ajusta-se ao que tem
function encher(alto){
  const{pista,cabeca,fixo,ecras}=ajuste,limitar=(x,a,b)=>Math.max(a,Math.min(b,x));
  const grande=matchMedia('screen and (min-width:1000px)').matches;
  pista.classList.add('pronto');
  pista.style.setProperty('--alto',alto+'px');
  // --u: 1 num quadrado de 590 px; as letras e a foto crescem com ele
  pista.style.setProperty('--u',(alto/590).toFixed(3));
  // atributos: a altura das linhas sai do número de linhas da coluna mais comprida
  const col=pista.querySelector('.atr-col');
  if(col){
    const linhas=Math.max(...[...col.children].map(d=>d.querySelectorAll('p').length+(d.querySelectorAll('h3').length-1)*1.6));
    const topo=col.parentNode.querySelector('.ecra-topo').offsetHeight,l=limitar((alto-topo-60)/linhas,13,grande?40:29);
    col.style.setProperty('--la',l.toFixed(2)+'px');col.encurtar?.();document.fonts?.ready.then(()=>col.encurtar?.()); // a letra mudou: volta a ver o que cabe
  }
  // os outros ecrãs ampliam-se ou reduzem-se até caber
  const caber=(caixa,partes,max,altura)=>{
    // a altura natural mede-se com a caixa solta; só se volta a prender no fim, para cada tentativa custar uma medição
    const presa=caixa.style.height,mede=()=>caixa.offsetHeight;
    caixa.style.height='auto';
    const ks=[Math.min(max,altura/mede())];while(ks.length<30&&ks.at(-1)>.55)ks.push(ks.at(-1)-.025);
    // ao ampliar, os nomes dos clubes no passaporte também não podem ficar cortados
    const cortado=k=>k>1&&[...caixa.querySelectorAll('.quem')].some(x=>x.scrollWidth>x.clientWidth+1);
    const ampliar=i=>{for(const x of partes)x.style.zoom=ks[i].toFixed(3)};
    ampliar(primeiroQueCabe(ks.length,i=>{ampliar(i);return mede()<=altura-3&&!cortado(ks[i])}));
    // o que sobrar no passaporte vai para as barras das épocas (as alturas, não as letras)
    const grafico=caixa.querySelector('.epocas-p');
    if(grafico){
      const barras=[...grafico.querySelectorAll('i')];for(const x of barras)x.dataset.alt??=parseFloat(x.style.height);
      caixa.style.height=presa;
      const base=grafico.offsetHeight/(Number(grafico.style.zoom)||1); // a altura natural, sem forçar nada
      caixa.style.height='auto';
      const por=g=>{for(const x of barras)x.style.height=Math.round(x.dataset.alt*g)+'px';
        if(g>1.001)grafico.style.setProperty('height',Math.round(base+82*(g-1))+'px','important');else grafico.style.removeProperty('height')};
      // de 2,6 vezes até 1, de décima em décima
      const gs=Array.from({length:17},(_,i)=>1+(16-i)/10);
      por(gs[primeiroQueCabe(gs.length,i=>{por(gs[i]);return mede()<=altura-3})]);
    }
    caixa.style.height=presa;
  };
  // no computador os quadrados enchem-se pelo desenho (pc.css); só se encolhe o que mesmo assim não couber
  if(grande){
    for(const e of ecras){
      if(e===fixo||e.querySelector('.pos-par,.atr-col'))continue;
      let k=1;while(e.scrollHeight>e.clientHeight+1&&k>.65){k-=.025;for(const x of e.children)x.style.zoom=k.toFixed(3)}
    }
    // as barras das épocas sobem até onde o quadrado deixar
    for(const g of pista.querySelectorAll('.epocas-p')){
      const barras=[...g.querySelectorAll('i')];for(const x of barras)x.dataset.alt??=parseFloat(x.style.height);
      const maior=Math.max(...barras.map(x=>Number(x.dataset.alt)),1),espaco=Math.max(40,g.clientHeight-62);
      for(const x of barras)x.style.height=Math.round(x.dataset.alt/maior*espaco)+'px';
      // abre nas épocas mais recentes
      g.scrollLeft=g.scrollWidth;
    }
  }else{
  caber(cabeca,[...cabeca.children],1,alto);
  for(const e of ecras)if(e!==cabeca&&e!==fixo&&!e.querySelector('.pos-par,.atr-col'))caber(e,[...e.children],1.35,alto);
  }
  const vit=fixo.querySelector('.vitrine-v');
  if(vit){let k=1;while(vit.scrollHeight>vit.clientHeight+1&&k>.6){k-=.05;vit.style.zoom=k.toFixed(2)}}
  const livro=matchMedia('screen and (min-width:1000px)').matches,a=ajuste.aberto();
  pista.scrollLeft=(livro?a-a%2:a)*(cabeca.offsetWidth+12);
}
// No livro, a roda do rato e as setas passam ao par de quadrados seguinte
let passouEm=0;
function passarPar(sentido){
  if(Date.now()-passouEm<450)return;passouEm=Date.now();
  const{pista,cabeca}=ajuste;pista.scrollBy({left:sentido*2*(cabeca.offsetWidth+12),behavior:'smooth'});
}
const noLivro=()=>ajuste?.pista.isConnected&&document.body.dataset.vista==='perfil'&&matchMedia('screen and (min-width:1000px)').matches&&!document.querySelector('dialog[open]');
addEventListener('wheel',e=>{
  if(!noLivro()||!e.target.closest?.('#vPerfil')||e.ctrlKey)return;
  e.preventDefault();const d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;
  // por cima do gráfico das épocas, a roda percorre primeiro as épocas
  const g=e.target.closest('.epocas-p');
  if(g&&(d<0?g.scrollLeft>0:g.scrollLeft<g.scrollWidth-g.clientWidth-1)){g.scrollLeft+=d;return}
  if(Math.abs(d)>3)passarPar(Math.sign(d));
},{passive:false});
addEventListener('keydown',e=>{
  const s={ArrowRight:1,ArrowLeft:-1,PageDown:1,PageUp:-1}[e.key];
  if(s&&noLivro()&&!e.target.closest('input,select,textarea')){e.preventDefault();passarPar(s)}
});

// Mapa de calor: atributos por data; a cor mostra a mudança face à data anterior.
function mapaCalor(h,ordem){
  const caixa=el('div',{className:'rolar calor'});
  const todosBtn=el('button',{className:'sec'});
  let tudo=false;
  const pintar=()=>{
    const corpos=[];
    for(const[titulo,l]of ordem){
      const linhas=[];
      const usados=l.filter(([k])=>tudo||new Set(h.map(r=>r.campos[k]).filter(Boolean)).size>1);
      if(!usados.length)continue;
      linhas.push(fixa(el('tr',{},el('th',{colSpan:h.length+1,textContent:titulo})),'topo'));
      for(const[k,nome]of usados)linhas.push(el('tr',{},el('th',{scope:'row',textContent:nome}),
        ...h.map((r,i)=>{
          const d=i?Number(r.campos[k])-Number(h[i-1].campos[k]):0;
          return el('td',{textContent:r.campos[k]||'-',className:d>0?(d>1?'s2':'s1'):d<0?(d<-1?'d2':'d1'):''});
        })));
      corpos.push(linhas);
    }
    caixa.replaceChildren(corpos.length?ordenavel(tabela('',
      el('tr',{},el('th',{textContent:'Atributo'}),...h.map(r=>el('th',{textContent:dataPt(r.data).replace(/\d\d(\d\d)$/,'$1')}))),
      ...corpos)):el('small',{textContent:'Nenhum atributo mudou.'}));
    todosBtn.textContent=tudo?'Mostrar só os que mudaram':'Mostrar todos os atributos';
  };
  todosBtn.onclick=()=>{tudo=!tudo;pintar()};
  pintar();
  return el('section',{},el('h2',{textContent:'Mapa de calor'}),
    el('small',{textContent:'Verde subiu, vermelho desceu (cor mais forte: 2 ou mais pontos).'}),caixa,todosBtn);
}


function blocoFixo(j){
  const q=conquistas(j),carta=el('button',{type:'button',className:'mini-carta',ariaLabel:'Abrir a carta',onclick:()=>abrirCartao(j.id)},cartaoColecao(j,q),cartaPorVer(j.id)?el('b',{className:'ponto-novo'}):'');if(cartaPorVer(j.id))carta.ariaLabel='Abrir a carta, por ver';
  // no computador a vitrine é de ícones grandes, por isso o nome vai na forma curta
  const peca=(ic,n,t,curto)=>el('li',{title:t},icone(ic),el('b',{textContent:n}),el('small',{},el('span',{className:'longo',textContent:t}),el('span',{className:'curto',textContent:curto})));
  const curto=n=>n.replace(/ d[ao] (?:\d\.ª |Primeira |Segunda |Terceira )?(?:Liga|Divisão|League|Premier|Serie)\b.*$/i,'').replace(/^Mais (.)/,(_,c)=>c.toUpperCase());
  const l=[...juntarPremios(premiosDe(j).filter(x=>x[2]===1)).map(([n,v])=>peca('taca','×'+v.length,n,curto(n))),
    q.jogos>0&&peca('camisola',milhar(q.jogos),'jogos pelo clube','jogos'),q.semSofrer>0&&areaDe(j)==='GR'&&peca('visto',milhar(q.semSofrer),'jogos sem sofrer','sem sofrer'),q.golosClube>0&&peca('bola',q.golosClube,'golos pelo clube','golos'),q.assistClube>0&&peca('chuteira',q.assistClube,'assistências','assistências')].filter(Boolean);
  return el('div',{className:'fixo-p'},carta,el('section',{},el('h2',{textContent:'Vitrine'}),l.length?el('ul',{className:'vitrine-v'+(l.length>4?' duas':'')},...l):vazio('Ainda está por encher.')));
}

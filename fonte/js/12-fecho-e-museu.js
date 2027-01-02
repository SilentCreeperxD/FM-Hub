/* ---------- Fecho da época: tudo o que se sabe dela, e o que ainda falta. Não grava nada: refaz-se a partir dos dados ---------- */
const idadeNaEpoca=(j,a)=>{const m=(j.campos['Data Nasc.']||prints.get(j.id)?.dados?.Nascimento||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?a-m[3]-(+m[2]>7||+m[2]===7&&+m[1]>1?1:0):a===anoEpoca()&&nEst(j.campos.Idade)||null};
function dadosFecho(a){
  const ep=epocaDoAno(a),l=epocasDoClube().find(x=>x[0]===a)?.[1]||[],meus=historia.filter(x=>x.epoca===ep),decorre=epocaDe(ultimaData)===ep;
  // primeira e última observação dentro da época
  const pares=tem=>[...historias].map(([id,h])=>{const o=h.filter(r=>epocaDe(r.data)===ep&&tem(r));return o.length>1&&{j:pessoa(id),a:o[0],b:o.at(-1)}}).filter(x=>x&&x.j);
  const mudancas=pares(temAtrib).map(x=>{const e=diferencas(x.a.campos,x.b.campos);return{...x,e,n:e.sobe-e.desce}}).sort((x,y)=>y.n-x.n||nomeDe(x.j).localeCompare(nomeDe(y.j),'pt'));
  const evolucao=mudancas.filter(x=>x.n>0),queda=mudancas.filter(x=>x.n<0).reverse();
  const valor=pares(r=>valorNum(r.campos['Valor Estimado'])>0).map(x=>({...x,n:valorNum(x.b.campos['Valor Estimado'])-valorNum(x.a.campos['Valor Estimado'])})).filter(x=>x.n>0&&valorMudou(x.a.campos['Valor Estimado'],x.b.campos['Valor Estimado'])).sort((x,y)=>y.n-x.n);
  // revelação: a mesma da carta, uma só por época
  const r=revelacaoDe(a),novos=l.filter(y=>y.j===r?.j);
  const entradas=mercado.filter(x=>x.sentido==='entrada'&&epocaDe(x.data)===ep).map(x=>({...x,y:l.find(y=>simples(separarNome(nomeDe(y.j)).nome)===simples(separarNome(x.nome).nome))})).sort((x,y)=>(y.y?.x.jogos||0)-(x.y?.x.jogos||0)||pago(y)-pago(x));
  const datas=[...new Set([...historias.values()].flat().map(r=>r.data).filter(d=>epocaDe(d)===ep))].sort(),lugares=meus.filter(x=>x.tipo==='epoca'&&x.lugar),trofeus=meus.filter(x=>x.tipo==='trofeu'),contasEp=resultadoPorEpoca().find(x=>x.ep===ep);
  const falta=[!l.length&&'jogos e golos dos jogadores',!lugares.length&&'a classificação',datas.length<2&&'duas importações dessa época, para ver quem evoluiu',!contasEp&&'as contas',!decorre&&datas.length>0&&datas.at(-1).slice(5)<'05-01'&&datas.at(-1).slice(0,4)===String(a+1)&&`uma importação do fim da época (a última é de ${diaCurto(datas.at(-1))})`].filter(Boolean);
  return{ep,l,decorre,evolucao,queda,valor,novos,entradas,datas,lugares,trofeus,contasEp,falta};
}
function abrirFecho(a){
  const f=dadosFecho(a),d=el('dialog',{className:'pergunta mostra conquista',ariaLabel:'Fecho da época '+f.ep}),bloco=(t,l,pe)=>l.length>0&&[el('div',{className:'sub',textContent:t}),el('ul',{className:'mov'},...l),pe&&el('small',{textContent:pe})];
  // cada jogador abre a sua carta, mesmo quem já saiu
  const li=(j,de,v)=>el('li',{},el('button',{type:'button',className:'abre-carta',title:'Ver carta',onclick:()=>abrirCartao(j.id,true)},retrato({...j,id:''},fotos.get(j.id)),el('span',{className:'quem'},el('strong',{textContent:curtoNome(j)}),de&&el('small',{textContent:de})),v)),b=(v,c='')=>el('b',{className:c,textContent:v}),jg=n=>n===1?'1 jogo':n+' jogos';
  const m=(k,um,varios,l=f.l,ver=x=>x)=>{const x=melhorDa(l,k);return x&&li(x.j,x.iguais?`com mais ${x.iguais}`:'',b(`${ver(x.v)} ${x.v===1?um:varios}`))};
  const periodo=f.datas.length>1?`De ${diaCurto(f.datas[0])} a ${diaCurto(f.datas.at(-1))}, o que os teus dados mostram.`:'';
  d.append(...[el('h2',{textContent:'Época '+f.ep}),el('small',{textContent:f.decorre?`Provisório, com dados até ${diaCurto(ultimaData)}`:f.falta.length?'Época terminada, com dados por completar':'Época terminada'}),
    f.decorre&&['05','06'].includes(ultimaData.slice(5,7))&&el('p',{className:'aviso-data',textContent:'A época está a acabar. Depois do último jogo, grava no FM e importa outra vez antes de a época nova começar: as estatísticas da época recomeçam do zero.'}),
    ...[bloco('Resultados',[...f.trofeus.map(x=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:liga(x.nome)})),b('Troféu','ok'))),...f.lugares.map(x=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:liga(x.nome)}),x.tabela&&el('small',{textContent:textoTabela(x.tabela)})),b(x.lugar+'.º')))]),
      bloco('Os melhores',[m('golos','golo','golos'),m('assist','assistência','assistências'),m('nota','de média','de média',f.l.filter(y=>y.x.jogos>=minimoNota),dec),m('jogos','jogo','jogos')].filter(Boolean)),
      bloco('Revelação',f.novos.slice(0,1).map(y=>li(y.j,`Média de ${dec(y.x.nota)} na primeira época no clube`,b(jg(y.x.jogos)))),'Uma por época: o jovem até 21 anos que chegou ao clube com a melhor média, com 20 jogos ou mais.'),
      bloco('Quem mais evoluiu',f.evolucao.slice(0,3).map(x=>li(x.j,'',el('b',{},...setas(x.e)))),periodo),bloco('Quem mais valorizou',f.valor.slice(0,3).map(x=>li(x.j,`${valorCurto(x.a.campos['Valor Estimado'])} → ${valorCurto(x.b.campos['Valor Estimado'])}`,b('+'+curto(x.n),'ok'))),periodo),
      bloco('Contratações',f.entradas.slice(0,5).map(x=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:x.nome}),el('small',{textContent:[x.clube,comUnidade(x.valor)].filter(Boolean).join(' · ')})),b(x.y?jg(x.y.x.jogos):'sem jogos nos dados'))),f.entradas.length>5?`E mais ${f.entradas.length-5}.`:''),
      f.contasEp&&bloco('Contas',[el('li',{},el('span',{className:'quem'},el('strong',{textContent:'Resultado da época'}),(f.contasEp.ate||f.contasEp.cerca)&&el('small',{textContent:f.contasEp.ate?'até '+diaCurto(f.contasEp.ate):'soma aproximada dos meses'})),b((f.contasEp.cerca?'≈ ':'')+euros(f.contasEp.lucro),f.contasEp.lucro<0?'mau':'ok'))])].filter(Boolean).flat().filter(Boolean),
    f.falta.length>0&&el('p',{className:'aviso-data',textContent:`Ainda falta nos dados: ${f.falta.join('; ')}.`}),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}),f.l.length>0&&el('button',{type:'button',textContent:'Imagem para partilhar',onclick:()=>{d.close();abrirResumo(a)}}))].filter(Boolean));
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();d.scrollTop=0;
}
// A mesma peça do Plantel, no papel do cromo; a risca de baixo diz o setor
const cromoAntigo=(k,[um,varios])=>({j,q})=>{
  const n=q[{jogos:'jogos',golos:'golosClube',assist:'assistClube'}[k]]||0,pos=[...posicoesDe(j.campos['Posição'])][0];
  return el('a',{className:'cartao s-'+(areas.indexOf(areaDe(j))+5)%5,href:'#lendas',ariaLabel:curtoNome(j),title:nomeDe(j),onclick:e=>{e.preventDefault();abrirCartao(j.id,true)}},
    retrato(j,fotos.get(j.id)),
    el('div',{className:'quem-e'},el('strong',{textContent:nomePeca(j)}),el('small',{},bandeira(codigoPais(j))||'',pos?pos==='GR-C'?'GR':pos==='PL-C'?'PL':pos.replace('-',''):'')),
    el('div',{className:'quanto'},el('small',{textContent:anosDeCromo(q)}),el('b',{textContent:`${milhar(n)} ${n===1?um:varios}`}))); // o clube de agora fica de fora, para a carta ter a altura das do Plantel
};
// Quem já saiu, com o que fez no clube. O perfil fica para quem ainda está nos dados
const ordemAntigos={k:'jogos'};
function arquivoAntigos(){
  const campo={jogos:'jogos',golos:'golosClube',assist:'assistClube'},l=[...sairam.keys()].map(pessoa).filter(j=>j.antigo||j.ultima!==ultimaData).map(j=>({j,q:conquistas(j)})).filter(x=>x.q.jogos>0);
  if(!l.length)return null;
  const s=el('section'),procura=el('input',{type:'search',placeholder:'Pesquisar por nome',ariaLabel:'Pesquisar antigos jogadores'}),lista=el('div');let todosA=false;
  const pintar=()=>{
    const k=ordemAntigos.k,t=simples(procura.value.trim()),v=x=>x.q[campo[k]]||0,o=l.filter(x=>simples(nomeDe(x.j)).includes(t)&&(!ordemAntigos.area||areaDe(x.j)===ordemAntigos.area)).sort((a,b)=>v(b)-v(a)||b.q.jogos-a.q.jogos||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt')),ver=todosA||t?o:o.slice(0,12),rotulo={jogos:['jogo','jogos'],golos:['golo','golos'],assist:['assist.','assist.']}[k];
    lista.replaceChildren(...[chipsArea(ordemAntigos.area||'',a=>{ordemAntigos.area=a;pintar()}),Object.assign(botoes([['jogos','Jogos'],['golos','Golos'],['assist','Assistências']],k,x=>{ordemAntigos.k=x;pintar()},'Ordenar por'),{className:'ordenar'}),
      o.length?el('div',{className:'cromos'},...ver.map(cromoAntigo(k,rotulo))):vazio('Ninguém com esse nome.'),
      ver.length<o.length&&el('button',{type:'button',className:'sec',textContent:`Ver os ${o.length}`,onclick:()=>{todosA=true;pintar()}})].filter(Boolean));
  };
  procura.oninput=pintar;pintar();
  s.append(...[el('div',{className:'entre'},el('h2',{textContent:'Antigos jogadores'}),el('small',{textContent:l.length===1?'1 jogador':l.length+' jogadores'})),l.length>8&&procura,lista,vazio('Jogos oficiais pelo clube, lidos do save. Faltam os que se retiraram e o jogo já não guarda.')].filter(Boolean));
  return s;
}
/* ---------- Museu (a sala está em 12h-legado.js) ---------- */
const finalPerdida=x=>x.tipo==='epoca'&&x.lugar===2&&!x.tabela&&['super','europa','tacaliga','taca'].includes(formaTaca(x.nome));
function abrirConquista(x){
  const perdida=x.tipo==='epoca',a=anoDe(x.epoca),l=(epocasDoClube().find(e=>e[0]===a)?.[1]||[]),d=el('dialog',{className:'pergunta mostra conquista',ariaLabel:`${x.nome}, ${x.epoca}`});
  const tabela=historia.find(y=>y.tipo==='epoca'&&y.tabela&&y.epoca===x.epoca&&simples(y.nome)===simples(x.nome))?.tabela,outros=historia.filter(y=>y.tipo==='trofeu'&&y.epoca===x.epoca&&y.id!==x.id).map(y=>y.nome);
  const cx=(m,v,t,n)=>m&&el('div',{},pintaNota(el('b',{textContent:v}),n),el('small',{textContent:t}),el('strong',{textContent:curtoNome(m.j)+(m.iguais?` +${m.iguais}`:'')}));
  const golos=melhorDa(l,'golos'),assist=melhorDa(l,'assist'),nota=melhorDa(l.filter(y=>y.x.jogos>=minimoNota),'nota');
  const mais=[...l].sort((y,z)=>z.x.jogos-y.x.jogos||nomeDe(y.j).localeCompare(nomeDe(z.j),'pt')).slice(0,11);
  d.append(...[el('div',{className:'nicho'},desenhoTaca(x.nome,perdida),el('h2',{textContent:liga(x.nome)}),el('small',{textContent:(perdida?'Final perdida em ':'Conquistada em ')+x.epoca})),
    tabela&&el('p',{className:'centro',textContent:textoTabela(tabela)}),!perdida&&x.notas&&el('p',{className:'centro',textContent:x.notas}),
    outros.length>0&&el('p',{className:'centro'},el('small',{textContent:`${perdida?'Ganhou nessa época':'Na mesma época'}: ${outros.join(', ')}`})),
    (golos||assist||nota)&&el('div',{className:'lideres-a'},...[cx(golos,golos?.v,golos?.v===1?'golo':'golos'),cx(assist,assist?.v,assist?.v===1?'assistência':'assistências'),cx(nota,nota&&dec(nota.v),'cl. média',nota?.v)].filter(Boolean)),
    mais.length>0&&el('div',{className:'sub',textContent:'Quem mais jogou nessa época'}),
    mais.length>0&&el('ul',{className:'mov'},...mais.map(y=>el('li',{},retrato(y.j,fotos.get(y.j.id)),el('span',{className:'quem'},el('strong',{textContent:curtoNome(y.j)})),el('b',{textContent:y.x.jogos===1?'1 jogo':y.x.jogos+' jogos'})))),
    l.length?vazio('Jogos e números da época inteira, em todas as provas, de quem ainda está nos dados.'):vazio('Sem jogadores dessa época nos dados.'),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}))].filter(Boolean));
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();d.scrollTop=0;
}
// O que o Sync conseguiu ler do palmarés: não ter lido não é o mesmo que não ter ganho
function avisoPalmares(){
  const x=leituraPalmares;if(!x)return'';
  if(!x.lido)return x.titulos?'O Sync não conseguiu confirmar as classificações neste save.':'O Sync não conseguiu confirmar as classificações e os troféus neste save. Podem faltar aqui.';
  return[x.semNome.length&&(x.titulos?`O Sync ainda não reconhece a liga de ${x.semNome.join(', ')}. Podem faltar classificações.`:`O Sync ainda não reconhece a liga de ${x.semNome.join(', ')}. Podem faltar troféus e classificações.`),
    x.tacasPorLer.length&&`Finais por confirmar no save: ${x.tacasPorLer.join(', ')}.`].filter(Boolean).join(' ');
}
// O que o clube ganhou antes desta carreira: vem do save e não conta para as conquistas de quem joga
function titulosAntigos(){
  const l=historialClube?.provas||[],n=l.reduce((s,p)=>s+p.epocas.length,0);
  return n>0&&el('details',{className:'mais-h historial-clube',open:historialAberto,ontoggle:e=>historialAberto=e.target.open},el('summary',{textContent:`Palmarés antes desta carreira (${n})`}),
    el('ul',{className:'mov'},...l.map(p=>el('li',{className:'registo'},insignia({tipo:'trofeu'}),el('span',{className:'quem'},el('strong',{textContent:liga(p.nome)}),el('small',{textContent:p.epocas.join(' · ')})),el('b',{textContent:p.epocas.length+'×'})))),
    vazio('Os campeonatos e taças que o save guarda. Não contam para as tuas conquistas.'));
}
const registar=(texto,tipo)=>el('button',{type:'button',className:'sec',textContent:texto,onclick:()=>{limparForm();$('hTipo').value=tipo;formTipo();abrirRegisto()}});
function legado(vista){
  const nt=historia.filter(x=>x.tipo==='trofeu').length;
  const div=divisaoActual(),pos=ultimaClassificacao(div),[troca,erro]=trocaEmblema(),np=plantelAtual().length;
  const nivel=moldurasClube.find(x=>nt>=x[1]);
  const kpis=[nt&&Object.assign(kpi(nt===1?'Troféu':'Troféus',String(nt)),{id:'kpiTrofeus'}),pos&&kpi(`${liga(pos.nome)} ${pos.epoca}`,pos.lugar+'.º lugar')].filter(Boolean);
  const cab=el('section',{className:'cabeca'+(nivel?' moldura-cartao '+nivel[0]:'')},el('div',{className:'identidade'},troca,el('div',{},el('h2',{textContent:clubeBase||'O teu clube'}),
    el('small',{className:'origem',textContent:[div,ultimaData&&'Época '+epocaDe(ultimaData)].filter(Boolean).join(' · ')}),np>0&&el('small',{className:'origem',textContent:`${np===1?'1 jogador':np+' jogadores'} no plantel`}),erro)),kpis.length&&el('div',{className:'kpis'},...kpis));

  const lugares=historia.filter(x=>x.tipo==='epoca').sort((a,b)=>b.epoca.localeCompare(a.epoca)||a.nome.localeCompare(b.nome,'pt')),melhor=new Map();
  for(const x of lugares)if(x.lugar){const k=simples(x.nome),m=melhor.get(k);if(!m||x.lugar<m.lugar||x.lugar===m.lugar&&(x.tabela?.pontos||0)>=(m.tabela?.pontos||0))melhor.set(k,x)}
  const ro=recordes();
  const abaRecordes=[seccaoRecordes(),epocasContraHistoria(),el('section',{},el('h2',{textContent:'Outros recordes'}),ro.length?el('ul',{className:'mov'},...ro):vazio('Ainda não há dados.'),ro.length>0&&vazio('Calculados só com as importações guardadas aqui.'))];

  // cronologia: do mais recente para o mais antigo
  const epocas=new Map();
  for(const x of historia)(epocas.get(x.epoca)||epocas.set(x.epoca,[]).get(x.epoca)).push(x);
  const eMelhor=x=>melhor.get(simples(x.nome))===x&&lugares.filter(y=>y.lugar&&simples(y.nome)===simples(x.nome)).length>1;
  // o campeonato ganho vem como troféu e como 1.º lugar: mostra-se uma vez, com a taça. A editar, aparecem os dois
  const campeao=(x,itens)=>x.tipo==='epoca'&&x.lugar===1&&itens.some(y=>y.tipo==='trofeu'&&simples(y.nome)===simples(x.nome));
  const linhasDe=itens=>aArrumar?itens:itens.filter(x=>!(x.tipo==='trofeu'&&!x.notas&&itens.some(y=>campeao(y,itens)&&simples(y.nome)===simples(x.nome))));
  const itemDe=(x,itens)=>{
    const li=itemRegisto(x,...eMelhor(x)?[el('small',{className:'melhor-marca',textContent:'Melhor registo'})]:[]);
    if(!aArrumar&&campeao(x,itens)){li.querySelector('.insignia').replaceWith(insignia({tipo:'trofeu'}));li.querySelector('.quem small').textContent='Campeão · 1.º lugar'}
    return li;
  };
  const blocos=[...epocas].map(([epoca,itens])=>({quando:fimEpoca(epoca),no:el('li',{className:'marco epoca'},el('h3',{textContent:'Época '+epoca}),
      el('ul',{className:'mov'},...linhasDe(itens).sort((a,b)=>b.tipo.localeCompare(a.tipo)||a.nome.localeCompare(b.nome,'pt')).map(x=>itemDe(x,itens))))}))
    .sort((a,b)=>b.quando.localeCompare(a.quando));
  const aviso=avisoPalmares(),lidoSemFalhas=leituraPalmares?.lido&&!aviso;
  const registos=el('details',{className:'mais-h registos-epocas',open:aArrumar||registosAbertos,ontoggle:e=>registosAbertos=e.target.open},el('summary',{textContent:'Classificações e troféus: ver, editar e apagar'}),
    blocos.length>0&&el('div',{className:'accoes-registos'},el('button',{type:'button',className:'sec',textContent:aArrumar?'Concluir':'Editar',ariaPressed:String(aArrumar),ariaLabel:aArrumar?'Concluir a edição':'Editar ou apagar registos',onclick:()=>{aArrumar=!aArrumar;legado('epocas')}})),
    blocos.length?el('ol',{className:'cronologia'},...blocos.map(b=>b.no)):vazio(lidoSemFalhas?'Sem troféus nem classificações nas competições que o Sync reconhece no save.':'Ainda não há épocas nem troféus registados.'));
  const arquivo=el('section',{className:'registos-h'},el('div',{className:'entre'},registos,registar('Registar','epoca')),
    titulosAntigos(),
    !blocos.length&&vazio(lidoSemFalhas?'Sem troféus nem classificações nas competições que o Sync reconhece no save.':'Ainda não há épocas nem troféus registados.'),
    aviso&&el('small',{className:'nota aviso-palmares',textContent:aviso}));
  const vistas={goat:()=>[paginaGoat()],epocas:()=>epocasLargas.matches?[palcoEpocas(),arquivo]:[cab,linhaDoTempo(),arquivo],lendas:()=>parteLendas(hallOfFame(),'Lendas','Ainda não há jogos pelo clube para contar. As cartas de todos estão na Coleção.'),onzeh:()=>parteLendas(seccaoOnzeHistorico(),'Onze histórico','Ainda não há jogadores com jogos e posições para fazer um onze.'),antigos:()=>parteLendas(arquivoAntigos(),'Antigos jogadores','Ainda não há antigos jogadores.'),museu:()=>[...museu(),el('section',{className:'registos-h'},registar('Registar troféu','trofeu'))],recordes:()=>abaRecordes};
  $('vLegado').replaceChildren(...vistas[vista]().filter(Boolean));
}
// Cada separador das Lendas: o que há para mostrar ou um aviso de que ainda não há
const parteLendas=(s,t,aviso)=>[s||el('section',{},el('h2',{textContent:t}),vazio(aviso))];
// Quem entrou, saiu ou voltou em cada importação
function historicoImportacoes(){
  const l=movimentos().reverse();
  return l.length>0&&el('section',{},el('details',{className:'mais-h'},el('summary',{textContent:`Entradas e saídas por importação (${l.length})`}),el('ol',{className:'cronologia'},...l.map(m=>el('li',{className:'marco'},el('h3',{textContent:diaCurto(m.data)}),
      vazio(m.primeira?`Primeira importação: ${m.total} jogadores.`:`Importação com ${m.total} jogadores.`+(m.grupos.length?'':' Sem entradas nem saídas.')),
      ...m.grupos.map(([titulo,ids])=>el('details',{},el('summary',{textContent:`${titulo}: ${ids.length}`}),
        el('ul',{className:'mov'},...ids.map(id=>{const j=jogadores.get(id);return el('li',{},retrato(j,fotos.get(id)),el('span',{className:'quem'},ligacao(j)))})))))))));
}
// Quem não veio na importação mais recente
function foraDaUltima(){
  const s=$('foraUltima'),fora=[...jogadores.values()].filter(j=>j.ultima!==ultimaData).sort((a,b)=>b.ultima.localeCompare(a.ultima));
  s.classList.toggle('vazio',!fora.length);
  s.replaceChildren(...fora.length?[el('h2',{textContent:`Fora da última importação (${fora.length})`}),el('ul',{className:'mov'},...fora.map(j=>el('li',{},retrato(j,fotos.get(j.id)),el('span',{className:'quem'},ligacao(j),el('small',{textContent:'Visto em '+diaCurto(j.ultima)})))))]:[]);
}

// Sem argumento, limpa o formulário
let aEditar=null;
function formTipo(){
  const trofeu=$('hTipo').value==='trofeu';
  $('hRotulo').textContent=trofeu?'Troféu':'Competição';
  $('hLugarCaixa').hidden=trofeu;
}
const limparForm=()=>editarHistoria(null);
function editarHistoria(x){
  aEditar=x?.id||null;
  $('formHistoria').reset();
  if(x){$('hTipo').value=x.tipo;$('hEpoca').value=x.epoca;$('hNome').value=x.nome;$('hLugar').value=x.lugar||'';$('hNotas').value=x.notas||''}
  formTipo();
  $('tituloForm').textContent=x?'Editar registo':'Registar época ou troféu';
  $('msgHistoria').textContent='';
  if(x)abrirRegisto();
}
$('hTipo').onchange=formTipo;
// O formulário abre por cima do ecrã e volta ao seu sítio quando se fecha
const abrirRegisto=()=>{
  const caixa=$('registo');if(caixa.closest('dialog'))return;
  const casa=caixa.parentNode,seguinte=caixa.nextSibling,d=el('dialog',{className:'pergunta mostra registo-d',ariaLabel:textoPt($('tituloForm'))},caixa);
  caixa.hidden=false;d.onclose=()=>{caixa.hidden=true;casa.insertBefore(caixa,seguinte);d.remove();limparForm()};d.onclick=e=>{if(e.target===d)d.close()};
  document.body.append(d);d.showModal();
};
$('hCancelar').onclick=()=>$('registo').closest('dialog')?.close();
$('formHistoria').onsubmit=async ev=>{
  ev.preventDefault();
  const msg=$('msgHistoria'),tipo=$('hTipo').value,nome=$('hNome').value.trim();
  const botao=$('formHistoria').querySelector('button');
  if(botao.disabled)return;
  msg.className='resultado mau';msg.textContent='';
  if(!db)return msg.textContent='Este navegador não deixa guardar dados.';
  if(!nome)return msg.textContent='Falta o nome.';
  const x={id:aEditar||Date.now().toString(36)+Math.random().toString(36).slice(2),tipo,epoca:$('hEpoca').value,nome,
    lugar:tipo==='epoca'?Number($('hLugar').value)||null:null,notas:$('hNotas').value.trim(),quando:Date.now()},antes=historia.find(y=>y.id===aEditar);
  if(antes?.tabela&&['tipo','epoca','nome','lugar'].every(k=>x[k]===antes[k]))x.tabela=antes.tabela; // deixa de valer se mudar a que se refere
  botao.disabled=true;
  try{
    await gravar([],[],[],[x]);
    limparForm();
    // mantém o tipo e a época, para registar várias coisas seguidas
    $('hTipo').value=tipo;$('hEpoca').value=x.epoca;formTipo();
    await mostrar();
    msg.className='resultado ok';msg.textContent=`Guardado: ${textoRegisto(x)} (${x.epoca}).`;
  }catch{msg.textContent='Não consegui guardar.'}
  finally{botao.disabled=false}
};


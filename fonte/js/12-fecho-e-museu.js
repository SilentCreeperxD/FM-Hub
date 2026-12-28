/* ---------- Fecho da época: tudo o que se sabe dela, e o que ainda falta. Não grava nada: refaz-se a partir dos dados ---------- */
const idadeNaEpoca=(j,a)=>{const m=(j.campos['Data Nasc.']||prints.get(j.id)?.dados?.Nascimento||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?a-m[3]-(+m[2]>7||+m[2]===7&&+m[1]>1?1:0):a===anoEpoca()&&nEst(j.campos.Idade)||null};
const jovemAte=21;
function dadosFecho(a){
  const ep=epocaDoAno(a),l=epocasDoClube().find(x=>x[0]===a)?.[1]||[],meus=historia.filter(x=>x.epoca===ep),decorre=epocaDe(ultimaData)===ep;
  // primeira e última observação dentro da época
  const pares=tem=>[...historias].map(([id,h])=>{const o=h.filter(r=>epocaDe(r.data)===ep&&tem(r));return o.length>1&&{j:pessoa(id),a:o[0],b:o.at(-1)}}).filter(x=>x&&x.j);
  const evolucao=pares(temAtrib).map(x=>{const e=diferencas(x.a.campos,x.b.campos);return{...x,e,n:e.sobe-e.desce}}).filter(x=>x.n>0).sort((x,y)=>y.n-x.n||nomeDe(x.j).localeCompare(nomeDe(y.j),'pt'));
  const valor=pares(r=>valorNum(r.campos['Valor Estimado'])>0).map(x=>({...x,n:valorNum(x.b.campos['Valor Estimado'])-valorNum(x.a.campos['Valor Estimado'])})).filter(x=>x.n>0&&valorMudou(x.a.campos['Valor Estimado'],x.b.campos['Valor Estimado'])).sort((x,y)=>y.n-x.n);
  // revelação: até aos 21 no início da época, com mais jogos, e sem uma época anterior com muitos jogos no clube
  const novos=l.filter(y=>{const i=idadeNaEpoca(y.j,a);return i&&i<=jovemAte&&y.x.jogos>=minimoNota&&!y.q.casa.some(c=>anoDe(c.ano)<a&&c.jogos>=minimoNota)}).sort((x,y)=>y.x.jogos-x.x.jogos||nomeDe(x.j).localeCompare(nomeDe(y.j),'pt'));
  const entradas=mercado.filter(x=>x.sentido==='entrada'&&epocaDe(x.data)===ep).map(x=>({...x,y:l.find(y=>simples(separarNome(nomeDe(y.j)).nome)===simples(separarNome(x.nome).nome))})).sort((x,y)=>(y.y?.x.jogos||0)-(x.y?.x.jogos||0)||pago(y)-pago(x));
  const datas=[...new Set([...historias.values()].flat().map(r=>r.data).filter(d=>epocaDe(d)===ep))].sort(),lugares=meus.filter(x=>x.tipo==='epoca'&&x.lugar),trofeus=meus.filter(x=>x.tipo==='trofeu'),contasEp=resultadoPorEpoca().find(x=>x.ep===ep);
  const falta=[!l.length&&'jogos e golos dos jogadores',!lugares.length&&'a classificação',datas.length<2&&'duas importações dessa época, para ver quem evoluiu',!contasEp&&'as contas',!decorre&&datas.length>0&&datas.at(-1).slice(5)<'05-01'&&datas.at(-1).slice(0,4)===String(a+1)&&`uma importação do fim da época (a última é de ${diaCurto(datas.at(-1))})`].filter(Boolean);
  return{ep,l,decorre,evolucao,valor,novos,entradas,datas,lugares,trofeus,contasEp,falta};
}
function abrirFecho(a){
  const f=dadosFecho(a),d=el('dialog',{className:'pergunta mostra conquista',ariaLabel:'Fecho da época '+f.ep}),bloco=(t,l,pe)=>l.length>0&&[el('div',{className:'sub',textContent:t}),el('ul',{className:'mov'},...l),pe&&el('small',{textContent:pe})];
  const li=(j,de,v)=>el('li',{},retrato(j,fotos.get(j.id)),el('span',{className:'quem'},el('strong',{textContent:curtoNome(j)}),de&&el('small',{textContent:de})),v),b=(v,c='')=>el('b',{className:c,textContent:v}),jg=n=>n===1?'1 jogo':n+' jogos';
  const m=(k,um,varios,l=f.l,ver=x=>x)=>{const x=melhorDa(l,k);return x&&li(x.j,x.iguais?`com mais ${x.iguais}`:'',b(`${ver(x.v)} ${x.v===1?um:varios}`))};
  const periodo=f.datas.length>1?`De ${diaCurto(f.datas[0])} a ${diaCurto(f.datas.at(-1))}, o que os teus dados mostram.`:'';
  d.append(...[el('h2',{textContent:'Época '+f.ep}),el('small',{textContent:f.decorre?`Provisório, com dados até ${diaCurto(ultimaData)}`:f.falta.length?'Época terminada, com dados por completar':'Época terminada'}),
    ...[bloco('Resultados',[...f.trofeus.map(x=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:x.nome})),b('Troféu','ok'))),...f.lugares.map(x=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:x.nome}),x.tabela&&el('small',{textContent:textoTabela(x.tabela)})),b(x.lugar+'.º')))]),
      bloco('Os melhores',[m('golos','golo','golos'),m('assist','assistência','assistências'),m('nota','de média','de média',f.l.filter(y=>y.x.jogos>=minimoNota),dec),m('jogos','jogo','jogos')].filter(Boolean)),
      bloco('Revelação',f.novos.slice(0,1).map(y=>li(y.j,`${idadeNaEpoca(y.j,a)} anos no início da época`,b(jg(y.x.jogos)))),`Até ${jovemAte} anos, com mais jogos, na primeira época a sério no clube.`),
      bloco('Quem mais evoluiu',f.evolucao.slice(0,3).map(x=>li(x.j,'',el('b',{},...setas(x.e)))),periodo),bloco('Quem mais valorizou',f.valor.slice(0,3).map(x=>li(x.j,`${valorCurto(x.a.campos['Valor Estimado'])} → ${valorCurto(x.b.campos['Valor Estimado'])}`,b('+'+curto(x.n),'ok'))),periodo),
      bloco('Contratações',f.entradas.slice(0,5).map(x=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:x.nome}),el('small',{textContent:[x.clube,comUnidade(x.valor)].filter(Boolean).join(' · ')})),b(x.y?jg(x.y.x.jogos):'sem jogos nos dados'))),f.entradas.length>5?`E mais ${f.entradas.length-5}.`:''),
      f.contasEp&&bloco('Contas',[el('li',{},el('span',{className:'quem'},el('strong',{textContent:'Resultado da época'}),(f.contasEp.ate||f.contasEp.cerca)&&el('small',{textContent:f.contasEp.ate?'até '+diaCurto(f.contasEp.ate):'soma aproximada dos meses'})),b((f.contasEp.cerca?'≈ ':'')+euros(f.contasEp.lucro),f.contasEp.lucro<0?'mau':'ok'))])].filter(Boolean).flat().filter(Boolean),
    f.falta.length>0&&el('p',{className:'aviso-data',textContent:`Ainda falta nos dados: ${f.falta.join('; ')}.`}),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}),f.l.length>0&&el('button',{type:'button',textContent:'Imagem para partilhar',onclick:()=>{d.close();abrirResumo(a)}}))].filter(Boolean));
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();d.scrollTop=0;
}
// Em Maio e Junho do jogo, lembra que as estatísticas recomeçam na época nova
function avisoFecho(){
  if(!['05','06'].includes(ultimaData.slice(5,7)))return null;
  return el('section',{className:'fecho-h'},el('h2',{textContent:'A época está a acabar'}),el('p',{textContent:'Depois do último jogo, grava no FM e importa outra vez antes de a época nova começar: as estatísticas da época recomeçam do zero.'}),el('button',{type:'button',className:'sec',textContent:'Ver o fecho da época',onclick:()=>abrirFecho(anoEpoca())}));
}
function arquivoEpocas(){
  const l=epocasDoClube();if(!l.length)return null;
  const lider=(l,k,um,varios)=>{const m=melhorDa(l,k);if(!m)return null;
    const n=m.iguais;return el('div',{},el('b',{textContent:m.x[k]}),el('small',{textContent:m.x[k]===1?um:varios}),ligacao(m.j),n>0&&el('small',{textContent:`e mais ${n}`}))};
  const li=([a,l])=>el('li',{},el('div',{className:'epoca-a'},el('h3',{textContent:epocaDoAno(a)}),el('button',{type:'button',className:'sec',textContent:'Ver a época',ariaLabel:'Ver a época '+epocaDoAno(a),onclick:()=>abrirFecho(a)}),el('button',{type:'button',className:'icone',title:'Resumo da época',ariaLabel:'Resumo da época '+epocaDoAno(a),onclick:()=>abrirResumo(a)},icone('partilhar'))),el('div',{className:'lideres-a'},...[lider(l,'golos','golo','golos'),lider(l,'assist','assistência','assistências'),lider(l,'jogos','jogo','jogos')].filter(Boolean)));
  return el('section',{},el('h2',{textContent:'Época a época'}),el('ul',{className:'mov arquivo'},...l.slice(0,3).map(li)),
    l.length>3&&el('details',{className:'mais-h'},el('summary',{textContent:l.length===4?'Mais 1 época':`Mais ${l.length-3} épocas`}),el('ul',{className:'mov arquivo'},...l.slice(3).map(li))),
    vazio(sairam.size?'Conta com quem já saiu. O jogo não guarda todos os que se retiraram, por isso nas épocas mais antigas pode faltar alguém.':'Só entre os jogadores que estão nos teus dados: quem saiu antes não aparece, por isso podem não ser os melhores dessas épocas.'));
}
// Quem já saiu, com o que fez no clube. O perfil fica para quem ainda está nos dados
const ordemAntigos={k:'jogos'};
function arquivoAntigos(){
  const campo={jogos:'jogos',golos:'golosClube',assist:'assistClube'},l=[...sairam.keys()].map(pessoa).filter(j=>j.antigo||j.ultima!==ultimaData).map(j=>({j,q:conquistas(j)})).filter(x=>x.q.jogos>0);
  if(!l.length)return null;
  const s=el('section'),procura=el('input',{type:'search',placeholder:'Pesquisar por nome',ariaLabel:'Pesquisar antigos jogadores'}),lista=el('div');let todosA=false;
  const pintar=()=>{
    const k=ordemAntigos.k,t=simples(procura.value.trim()),v=x=>x.q[campo[k]]||0,o=l.filter(x=>simples(nomeDe(x.j)).includes(t)&&(!ordemAntigos.area||areaDe(x.j)===ordemAntigos.area)).sort((a,b)=>v(b)-v(a)||b.q.jogos-a.q.jogos||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt')),ver=todosA||t?o:o.slice(0,8);
    lista.replaceChildren(...[chipsArea(ordemAntigos.area||'',a=>{ordemAntigos.area=a;pintar()}),Object.assign(botoes([['jogos','Jogos'],['golos','Golos'],['assist','Assistências']],k,x=>{ordemAntigos.k=x;pintar()},'Ordenar por'),{className:'ordenar'}),
      o.length?el('ul',{className:'mov antigos'},...ver.map(({j,q})=>{const a=q.anos,li=linhaMarca(j,[a.length>1?`${epocaDoAno(a[0])} a ${epocaDoAno(a.at(-1))}`:epocaDoAno(a[0]),sairam.get(j.id).clube||'sem clube'].join(' · '),milhar(v({q})));li.querySelector('.retrato').classList.add('aro-'+q.nivel[0]);return li})):vazio('Ninguém com esse nome.'),
      ver.length<o.length&&el('button',{type:'button',className:'sec',textContent:`Ver os ${o.length}`,onclick:()=>{todosA=true;pintar()}})].filter(Boolean));
  };
  procura.oninput=pintar;pintar();
  s.append(...[el('div',{className:'entre'},el('h2',{textContent:'Antigos jogadores'}),el('small',{textContent:l.length===1?'1 jogador':l.length+' jogadores'})),l.length>8&&procura,lista,vazio('Jogos oficiais pelo clube, lidos do save. Faltam os que se retiraram e o jogo já não guarda.')].filter(Boolean));
  return s;
}
/* ---------- Museu: uma vitrina por competição, com um troféu por época ---------- */
// Desenhos nossos, só para distinguir o tipo de prova; não copiam os troféus verdadeiros
const formasTaca={
  liga:['M20 12h40v10c0 17-8 26-20 28-12-2-20-11-20-28z','M20 17H9c0 14 6 21 15 23M60 17h11c0 14-6 21-15 23','M36 50h8v14h-8z','M26 64h28v7H26zM21 71h38v11H21z'],
  taca:['M24 10h32c0 9 3 13 3 22 0 13-8 20-19 20s-19-7-19-20c0-9 3-13 3-22z','M23 15C8 13 7 33 22 39M57 15c15-2 16 18 1 24','M37 52h6l3 13H34z','M28 65h24v6H28zM24 71h32v11H24z'],
  tacaliga:['M27 8h26l-4 30c-1 7-4 10-9 10s-8-3-9-10z','','M38 48h4l2 18h-8z','M29 66h22v5H29zM25 71h30v11H25z'],
  super:['M40 9c10 5 19 6 26 6 0 22-8 37-26 45C22 52 14 37 14 15c7 0 16-1 26-6z','','M36 58h8v8h-8z','M28 66h24v5H28zM23 71h34v11H23z'],
  europa:['M27 8h26v8c0 6 5 9 5 19 0 12-8 19-18 19s-18-7-18-19c0-10 5-13 5-19z','M27 11C6 8 5 40 23 43M53 11c21-3 22 29 4 32','M36 54h8v10h-8z','M30 64h20v7H30zM26 71h28v11H26z'],
  divisao:['M26 20h28v8c0 13-6 20-14 21-8-1-14-8-14-21z','M26 24h-7c0 9 4 14 10 16M54 24h7c0 9-4 14-10 16','M37 49h6v16h-6z','M29 65h22v6H29zM25 71h30v11H25z']};
const formaTaca=nome=>{const n=simples(nome);return/supertaca/.test(n)?'super':/campeoes|europa|conferencia|mundial|libertadores/.test(n)?'europa':/taca da liga/.test(n)?'tacaliga':/taca/.test(n)?'taca':/segunda|terceira|liga [23]|divis/.test(n)?'divisao':'liga'};
function desenhoTaca(nome,perdida){
  const[copa,asas,pe,base]=formasTaca[formaTaca(nome)];
  if(!$('douro'))document.body.append(svg('svg',{width:0,height:0,style:'position:absolute','aria-hidden':'true'},svg('linearGradient',{id:'douro'},...[['0','#ffdf83'],['.45','#f0b93a'],['1','#a86c15']].map(([o,c])=>svg('stop',{offset:o,'stop-color':c})))));
  return svg('svg',{viewBox:'0 0 80 86',class:'taca-m'+(perdida?' perdida':''),'aria-hidden':'true'},...[asas&&svg('path',{class:'asa',d:asas}),svg('path',{class:'copa',d:copa}),svg('path',{class:'pe',d:pe}),svg('path',{class:'base',d:base}),!perdida&&svg('path',{class:'brilho',d:{divisao:'M31 24c0 7 1 11 4 15',super:'M22 20c0 12 3 20 9 27',europa:'M28 27c-3 7-1 14 4 19',tacaliga:'M32 13l3 24',taca:'M29 17c-3 10-2 19 4 26'}[formaTaca(nome)]||'M27 17c0 12 3 20 8 25'})].filter(Boolean));
}
const finalPerdida=x=>x.tipo==='epoca'&&x.lugar===2&&!x.tabela&&['super','europa','tacaliga','taca'].includes(formaTaca(x.nome));
function abrirConquista(x){
  const perdida=x.tipo==='epoca',a=anoDe(x.epoca),l=(epocasDoClube().find(e=>e[0]===a)?.[1]||[]),d=el('dialog',{className:'pergunta mostra conquista',ariaLabel:`${x.nome}, ${x.epoca}`});
  const tabela=historia.find(y=>y.tipo==='epoca'&&y.tabela&&y.epoca===x.epoca&&simples(y.nome)===simples(x.nome))?.tabela,outros=historia.filter(y=>y.tipo==='trofeu'&&y.epoca===x.epoca&&y.id!==x.id).map(y=>y.nome);
  const cx=(m,v,t)=>m&&el('div',{},el('b',{textContent:v}),el('small',{textContent:t}),el('strong',{textContent:curtoNome(m.j)+(m.iguais?` +${m.iguais}`:'')}));
  const golos=melhorDa(l,'golos'),assist=melhorDa(l,'assist'),nota=melhorDa(l.filter(y=>y.x.jogos>=minimoNota),'nota');
  const mais=[...l].sort((y,z)=>z.x.jogos-y.x.jogos||nomeDe(y.j).localeCompare(nomeDe(z.j),'pt')).slice(0,11);
  d.append(...[el('div',{className:'nicho'},desenhoTaca(x.nome,perdida),el('h2',{textContent:x.nome}),el('small',{textContent:(perdida?'Final perdida em ':'Conquistada em ')+x.epoca})),
    tabela&&el('p',{className:'centro',textContent:textoTabela(tabela)}),!perdida&&x.notas&&el('p',{className:'centro',textContent:x.notas}),
    outros.length>0&&el('p',{className:'centro'},el('small',{textContent:`${perdida?'Ganhou nessa época':'Na mesma época'}: ${outros.join(', ')}`})),
    (golos||assist||nota)&&el('div',{className:'lideres-a'},...[cx(golos,golos?.v,golos?.v===1?'golo':'golos'),cx(assist,assist?.v,assist?.v===1?'assistência':'assistências'),cx(nota,nota&&dec(nota.v),'cl. média')].filter(Boolean)),
    mais.length>0&&el('div',{className:'sub',textContent:'Quem mais jogou nessa época'}),
    mais.length>0&&el('ul',{className:'mov'},...mais.map(y=>el('li',{},retrato(y.j,fotos.get(y.j.id)),el('span',{className:'quem'},el('strong',{textContent:curtoNome(y.j)})),el('b',{textContent:y.x.jogos===1?'1 jogo':y.x.jogos+' jogos'})))),
    l.length?vazio('Jogos e números da época inteira, em todas as provas, de quem ainda está nos dados.'):vazio('Sem jogadores dessa época nos dados.'),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}))].filter(Boolean));
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();d.scrollTop=0;
}
function museu(){
  const tr=historia.filter(x=>x.tipo==='trofeu'),perdidas=historia.filter(finalPerdida),porNome=new Map(),porEpoca=new Map();
  for(const x of tr){const k=simples(x.nome);(porNome.get(k)||porNome.set(k,[]).get(k)).push(x);(porEpoca.get(x.epoca)||porEpoca.set(x.epoca,[]).get(x.epoca)).push(x)}
  if(!tr.length&&!perdidas.length)return[el('section',{},el('h2',{textContent:'Museu'}),vazio('Ainda está vazio. Os troféus vêm do ficheiro do FM HUB Sync ou registam-se à mão.'))];
  const peca=(x,rotulo)=>el('button',{type:'button',className:'peca-m',ariaLabel:`${x.nome}, ${x.epoca}`,onclick:()=>abrirConquista(x)},desenhoTaca(x.nome,x.tipo==='epoca'),rotulo&&el('strong',{textContent:rotulo}),el('small',{textContent:x.epoca}));
  const recente=(a,b)=>b.epoca.localeCompare(a.epoca)||a.nome.localeCompare(b.nome,'pt'),ordemForma=['europa','liga','taca','tacaliga','super','divisao'];
  const salas=[...porNome.values()].sort((a,b)=>ordemForma.indexOf(formaTaca(a[0].nome))-ordemForma.indexOf(formaTaca(b[0].nome))||b.length-a.length);
  const maior=Math.max(0,...[...porEpoca.values()].map(l=>l.length)),douradas=maior>1?[...porEpoca].filter(([,l])=>l.length===maior).sort((a,b)=>b[0].localeCompare(a[0])):[];
  // quem jogou pelo clube nas épocas com mais troféus
  const pessoas=new Map();for(const[a,l]of epocasDoClube()){const n=(porEpoca.get(epocaDoAno(a))||[]).length;if(n)for(const{j}of l){const p=pessoas.get(j.id)||pessoas.set(j.id,{j,n:0,epocas:0}).get(j.id);p.n+=n;p.epocas++}}
  const top=[...pessoas.values()].sort((a,b)=>b.n-a.n||a.epocas-b.epocas||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt')).slice(0,8);
  const unicos=salas.filter(l=>l.length===1).map(l=>l[0]),varios=salas.filter(l=>l.length>1);
  return[...varios.map(l=>el('section',{className:'sala'},el('h2',{textContent:`${l[0].nome} ×${l.length}`}),el('div',{className:'prateleira'},...l.sort(recente).map(x=>peca(x))))),
    unicos.length>0&&el('section',{className:'sala'},el('h2',{textContent:varios.length?'Outras conquistas':'Conquistas'}),el('div',{className:'prateleira nomes'},...unicos.sort(recente).map(x=>peca(x,x.nome)))),
    douradas.length>0&&el('section',{},el('h2',{textContent:douradas.length>1?'As melhores épocas':'A melhor época'}),el('ul',{className:'mov'},...douradas.map(([ep,l])=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:ep}),el('small',{textContent:l.map(x=>x.nome).sort((a,b)=>a.localeCompare(b,'pt')).join(', ')})),el('b',{textContent:l.length+' troféus'}))))),
    top.length>0&&el('section',{},el('h2',{textContent:'Quem viveu mais conquistas'}),el('ul',{className:'mov'},...top.map(p=>el('li',{},retrato(p.j,fotos.get(p.j.id)),el('span',{className:'quem'},ligacao(p.j),el('small',{textContent:p.epocas===1?'1 época com troféus':p.epocas+' épocas com troféus'})),el('b',{textContent:p.n===1?'1 troféu':p.n+' troféus'})))),
      vazio('Troféus do clube nas épocas em que cada um jogou por ele, mesmo que não tenha entrado nessa prova.')),
    perdidas.length>0&&el('section',{className:'sala'},el('h2',{textContent:'Finais perdidas'}),el('div',{className:'prateleira nomes'},...perdidas.sort(recente).map(x=>peca(x,x.nome))))].filter(Boolean);
}
// O que o Sync conseguiu ler do palmarés: não ter lido não é o mesmo que não ter ganho
function avisoPalmares(){
  const x=leituraPalmares;if(!x)return'';
  if(!x.lido)return'O Sync não conseguiu confirmar as classificações e os troféus neste save. Podem faltar aqui.';
  return[x.semNome.length&&`O Sync ainda não reconhece a liga de ${x.semNome.join(', ')}. Podem faltar troféus e classificações.`,
    x.tacasPorLer.length&&`Finais por confirmar no save: ${x.tacasPorLer.join(', ')}.`].filter(Boolean).join(' ');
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
  const re=recordesEpoca(),ro=recordes();
  const abaRecordes=[seccaoSempre(),el('section',{},el('h2',{textContent:'Recordes de uma época'}),re.length?el('ul',{className:'mov'},...re):vazio('Precisa de uma exportação com estatísticas.'),re.length>0&&vazio(`Equipa A, nas épocas importadas. Nota média a partir de ${minimoMin} minutos.`)),
    el('section',{},el('h2',{textContent:'Outros recordes'}),ro.length?el('ul',{className:'mov'},...ro):vazio('Ainda não há dados.'),ro.length>0&&vazio('Calculados só com as importações guardadas aqui.'))];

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
  const registos=el('section',{},el('div',{className:'entre'},el('h2',{textContent:'Classificações e troféus'}),el('div',{className:'accoes-registos'},blocos.length>0&&el('button',{type:'button',className:'sec',textContent:aArrumar?'Concluir':'Editar',ariaPressed:String(aArrumar),ariaLabel:aArrumar?'Concluir a edição':'Editar ou apagar registos',onclick:()=>{aArrumar=!aArrumar;legado('epocas')}})||'',registar('Registar','epoca'))),blocos.length?el('ol',{className:'cronologia'},...blocos.map(b=>b.no)):vazio(lidoSemFalhas?'Sem troféus nem classificações nas competições que o Sync reconhece no save.':'Ainda não há épocas nem troféus registados.'),
    aviso&&el('small',{className:'nota aviso-palmares',textContent:aviso}));
  const vistas={goat:()=>[paginaGoat()],epocas:()=>[cab,registos,arquivoEpocas()],lendas:()=>{const l=[hallOfFame(),seccaoOnzeHistorico(),arquivoAntigos()].filter(Boolean);return l.length?l:[el('section',{},el('h2',{textContent:'Lendas'}),vazio('Aos 100 jogos pelo clube um jogador entra no Hall of Fame. As cartas de todos estão na Coleção.'))]},museu:()=>[...museu(),el('section',{},registar('Registar troféu','trofeu'))],recordes:()=>abaRecordes};
  $('vLegado').replaceChildren(...vistas[vista]().filter(Boolean));
}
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
  const casa=caixa.parentNode,seguinte=caixa.nextSibling,d=el('dialog',{className:'pergunta mostra registo-d',ariaLabel:$('tituloForm').textContent},caixa);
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


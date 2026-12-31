/* ---------- Comparar ---------- */
// Por posição: [nome, chave, desejáveis]. MD vem do destaque do FM num print; as outras são listas nossas.
const laterais=['Des|Mar|Pos|Acl|Tr Eq','Cruz|Ant|Cnc|Res|Vel'];
const alas=['Cruz|Des|Acl|Res|Tr Eq|In Tr','Fnt|Téc|SB|Vel|Pos'];
const medios=['Cruz|Pas|Decis|Tr Eq|In Tr|Res','Fnt|Téc|SB|Acl|Vel'];
const extremos=['Cruz|Fnt|Téc|Acl|Vel','Pri|SB|Agi|Vis|Imp'];
const chaves={
  'GR-C':['GR','Aer|Cmd|Jg Mãos|Ref|1x1|Pos|Cnc','Com|Pont|Ant|Decis|Agi'],
  'D-C':['D (C)','Cab|Des|Mar|Pos|For|Imp#2','Ant|Bra|Cmp|Cnc|Decis'],
  'D-E':['D (E)',...laterais],'D-D':['D (D)',...laterais],'DA-E':['DA (E)',...alas],'DA-D':['DA (D)',...alas],
  'MD-C':['MD','Pri|Pas|Téc|Cmp|Decis|Tr Eq|Vis','Des|Ant|Pos|Eql'],
  'M-C':['M (C)','Pri|Pas|Des|Decis|Tr Eq','Téc|Ant|Cmp|Vis|In Tr|Res'],
  'M-E':['M (E)',...medios],'M-D':['M (D)',...medios],
  'MO-C':['MO (C)','Pri|Pas|Téc|Cmp|Decis|Vis|SB','Fnt|Ant|Imp|Acl|Agi'],
  'MO-E':['MO (E)',...extremos],'MO-D':['MO (D)',...extremos],
  'PL-C':['PL','Fnl|Pri|Cmp|SB|Acl','Cab|Fnt|Téc|Ant|Decis|Vel|For']
};
let posChave='';
// Primeiro a posição, depois o valor estimado mais próximo, depois a capacidade.
function semelhantes(ref,outros){
  const a=posicoesDe(ref.campos['Posição']),sa=setoresDe(ref.campos['Posição']);
  const posicao=j=>{
    const b=posicoesDe(j.campos['Posição']),comum=[...a].filter(x=>b.has(x)).length;
    if(comum)return comum/new Set([...a,...b]).size>=.5?3:2;
    return [...setoresDe(j.campos['Posição'])].some(x=>sa.has(x))?1:0;
  };
  const dist=(x,y)=>x==null||y==null?Number.MAX_VALUE:Math.abs(x-y);
  const valor=valorNum(ref.campos['Valor Estimado']),cap=prints.get(ref.id)?.capAtual;
  return outros.map(j=>({j,p:posicao(j),v:dist(valor,valorNum(j.campos['Valor Estimado'])),c:dist(cap,prints.get(j.id)?.capAtual)}))
    .filter(x=>x.p).sort((x,y)=>y.p-x.p||x.v-y.v||x.c-y.c||nomeDe(x.j).localeCompare(nomeDe(y.j),'pt')).slice(0,6)
    .map(x=>({j:x.j,motivo:['','Mesmo setor','Posição em comum','Mesma posição'][x.p]}));
}
let verDiferenca=false;
let nEscolhidos=0;
const juntarJogador=id=>{if(id&&escolhidos.length<4){escolhidos.push(id);comparacao()}};
/* Perfis sobrepostos: dois de cada vez, sempre com os mesmos eixos e a mesma escala */
let radarDe=[];
function radarComparar(js){
  const s=$('radarComp');s.hidden=js.length<2;if(js.length<2)return s.replaceChildren();
  radarDe=radarDe.filter(id=>js.some(j=>j.id===id));
  for(const j of js)if(radarDe.length<2&&!radarDe.includes(j.id))radarDe.push(j.id);
  const par=js.filter(j=>radarDe.includes(j.id)),gr=par.map(j=>setoresDe(j.campos['Posição']).has('GR')),mistura=gr[0]!==gr[1];
  const dados=par.map(j=>(gr[0]?eixosGR:eixosCampo).map(([nome,l])=>({nome,v:media(j.campos,lista(l))}))),semAtr=par.filter((j,k)=>dados[k].some(e=>e.v===null));
  const xy=(i,r)=>[Math.cos((i*60-90)*Math.PI/180)*r,Math.sin((i*60-90)*Math.PI/180)*r],pontos=f=>dados[0].map((_,i)=>xy(i,f(i)).join(',')).join(' ');
  const marca=k=>svg('svg',{class:'amostra r'+k,viewBox:'0 0 30 12','aria-hidden':'true'},svg('path',{class:'linha',d:'M1 6h28'}),k?svg('rect',{class:'ponto',x:11,y:2,width:8,height:8}):svg('circle',{class:'ponto',cx:15,cy:6,r:4.2}));
  const datas=par.map(j=>intervalo(datasDe(j).atributos));
  // com três ou quatro, tocar num nome põe-no no lugar do que lá estava há mais tempo
  const nomes_=js.length>2&&el('div',{className:'filtros',role:'group',ariaLabel:'Que dois jogadores sobrepor'},...js.map(j=>{
    const b=el('button',{type:'button',textContent:curtoNome(j),onclick:()=>{if(!radarDe.includes(j.id)){radarDe=[radarDe[1],j.id];radarComparar(js)}}});b.setAttribute('aria-pressed',radarDe.includes(j.id));return b}));
  s.replaceChildren(...[el('h2',{textContent:'Perfis sobrepostos'}),nomes_,
    mistura?vazio('Um guarda-redes e um jogador de campo têm eixos diferentes, por isso não se sobrepõem.'):el('div',{},
      el('ul',{className:'legenda-r'},...par.map((j,k)=>el('li',{},marca(k),el('span',{},el('strong',{textContent:curtoNome(j)}),datas[0]!==datas[1]&&el('small',{textContent:datas[k]?'Atributos de '+datas[k]:'Sem atributos'}))))),
      svg('svg',{class:'hexa duplo',viewBox:'-148 -145 296 290',role:'img','aria-label':par.map((j,k)=>`${curtoNome(j)}: ${dados[k].map(e=>e.nome+' '+virgula(e.v)).join(', ')}`).join('. ')},
        ...[5,10,15,20].map(n=>svg('polygon',{class:'grelha',points:pontos(()=>n*4.4)})),
        ...dados[0].map((e,i)=>svg('line',{class:'grelha',x1:0,y1:0,x2:xy(i,88)[0],y2:xy(i,88)[1]})),
        ...[5,10,15,20].map(n=>svg('text',{class:'marcas',x:3,y:-n*4.4+9},String(n))),
        ...dados.flatMap((d,k)=>[!semAtr.includes(par[k])&&svg('polygon',{class:'linha r'+k,points:pontos(i=>d[i].v*4.4)}),
          ...d.map((e,i)=>{if(e.v===null)return null;const[x,y]=xy(i,e.v*4.4);return k?svg('rect',{class:'ponto r1',x:x-3.2,y:y-3.2,width:6.4,height:6.4}):svg('circle',{class:'ponto r0',cx:x,cy:y,r:3.8})})]),
        ...dados[0].map((e,i)=>{const[x,y]=xy(i,118);return svg('g',{},svg('text',{x,y:y-4,'text-anchor':'middle'},e.nome),svg('text',{class:'valores-r',x,y:y+13,'text-anchor':'middle'},svg('tspan',{class:'r0'},virgula(dados[0][i].v)),svg('tspan',{class:'sep'},' · '),svg('tspan',{class:'r1'},virgula(dados[1][i].v))))})),
      semAtr.length>0&&vazio(`Faltam atributos de ${semAtr.map(curtoNome).join(' e ')} para fechar o desenho.`),
      el('small',{className:'pe-grupo',textContent:'Médias nossas dos atributos, de 1 a 20, com os mesmos eixos do perfil. Não são avaliações do FM.'}))].filter(Boolean));
}
// Sem ninguém escolhido, o ecrã não fica em branco: os dois mais valiosos de cada setor, a um toque
function sugestoesComparar(){
  const valor=j=>valorNum(j.campos['Valor Estimado'])||0,gente=plantelAtual().filter(j=>equipaDe(j).g==='Equipa A').sort((a,b)=>valor(b)-valor(a));
  const pares=areas.map(a=>[a,gente.filter(j=>areaDe(j)===a).slice(0,2)]).filter(x=>x[1].length===2);
  return pares.length>0&&el('div',{className:'sugestoes-c'},el('small',{textContent:'Ou começa por aqui: os dois mais valiosos de cada setor'}),
    ...pares.map(([a,l])=>el('button',{type:'button',className:'sec',onclick:()=>{escolhidos=l.map(j=>j.id);comparacao()}},el('b',{textContent:siglas[a]}),el('span',{textContent:l.map(curtoNome).join(' e ')}))));
}
function comparacao(){
  escolhidos=escolhidos.filter(id=>jogadores.has(id));
  const js=escolhidos.map(id=>jogadores.get(id));
  const outros=[...jogadores.values()].filter(j=>!escolhidos.includes(j.id))
    .sort((a,b)=>nomeDe(a).localeCompare(nomeDe(b),'pt'));
  const perto=js.length&&js.length<4?semelhantes(js[0],outros):[];
  const opcao=j=>new Option(nomeDe(j),j.id);
  $('juntar').replaceChildren(new Option('Escolher jogador…',''),...perto.length?
    [el('optgroup',{label:'Mais semelhantes'},...perto.map(x=>opcao(x.j))),el('optgroup',{label:'Todos'},...outros.map(opcao))]:outros.map(opcao));
  $('juntar').value='';
  // com 3 ou 4, só o último nome nos cabeçalhos; se dois forem iguais, o nome todo
  const ultimo=j=>curtoNome(j).split(/\s+/).at(-1),nomeTopo=j=>js.length<3||js.some(o=>o!==j&&ultimo(o)===ultimo(j))?curtoNome(j):ultimo(j);
  $('semelhantes').replaceChildren(...perto.length?[el('small',{textContent:'Parecidos com '+curtoNome(js[0])+', pela posição e pelo valor'}),
    el('div',{className:'mini-lista'},...perto.map(({j,motivo})=>{
      const b=el('button',{type:'button',className:'mini'},retrato(j,fotos.get(j.id)),el('span',{},el('strong',{textContent:curtoNome(j)}),
        el('small',{textContent:motivo}),el('small',{textContent:valorCurto(j.campos['Valor Estimado'])})));
      b.ariaLabel='Juntar '+nomeDe(j);b.onclick=()=>juntarJogador(j.id);return b;
    }))]:[]);
  $('juntarMais').hidden=js.length>=4||!jogadores.size;
  if(js.length<2)$('juntarMais').open=true;else if(js.length!==nEscolhidos)$('juntarMais').open=false; // com 2 já se vê a tabela
  nEscolhidos=js.length;
  procurarJuntar();
  $('escolhidos').replaceChildren(...js.map(j=>{
    const x=el('button',{type:'button',className:'x',textContent:'✕',ariaLabel:'Retirar '+nomeDe(j)});
    x.onclick=()=>{escolhidos=escolhidos.filter(id=>id!==j.id);comparacao()};
    return el('div',{className:'escolhido'},retrato(j,fotos.get(j.id)),el('span',{},Object.assign(ligacao(j),{textContent:nomeTopo(j),title:nomeDe(j)}),el('small',{textContent:[j.campos['Posição'],j.campos.Idade&&j.campos.Idade+' anos'].filter(Boolean).join(' · ')}),el('small',{textContent:valorCurto(j.campos['Valor Estimado'])})),x);
  }));
  if(!js.length)$('escolhidos').append(sugestoesComparar()||'');
  $('avisoComparar').textContent=!jogadores.size?'Ainda não há jogadores. Importa uma exportação em Dados.':!js.length?'Escolhe 2 a 4 jogadores.':js.length<2?'Escolhe mais um jogador.':'';
  $('tabela').hidden=js.length<2;
  radarComparar(js);
  if(js.length<2)return $('tabela').replaceChildren();

  // atributos-chave: só de posições em que todos os comparados jogam
  const comuns=Object.keys(chaves).filter(k=>js.every(j=>posicoesDe(j.campos['Posição']).has(k)));
  const destaque=prints.get(js[0].id)?.destaque;
  const pos=comuns.includes(posChave)?posChave:comuns.includes(destaque)?destaque:comuns[0];
  const[,chave='',desejavel='']=chaves[pos]||[];
  const marca=k=>lista(chave).includes(k)?'chave':lista(desejavel).includes(k)?'desejavel':'';
  let escolhaPos;
  if(comuns.length){
    const sel=el('select',{},...comuns.map(k=>new Option(chaves[k][0],k,k===pos,k===pos)));
    sel.onchange=()=>{posChave=sel.value;comparacao()};
    escolhaPos=comuns.length>1?el('label',{className:'funcao'},'Atributos-chave da posição',sel):el('div',{className:'funcao'},'Atributos-chave da posição',el('b',{textContent:chaves[pos][0]}));
  }else escolhaPos=el('small',{className:'pe-grupo',textContent:'Sem posição comum a todos: não há atributos essenciais assinalados.'});
  const titulo=t=>el('tr',{},el('th',{colSpan:js.length+1,textContent:t}));
  // cor do número = nível de 1 a 20; fundo e seta = o maior da linha. Idade, valor, minutos e comportamentos não têm vencedor.
  const fila=(nome,textos,numeros,{cores,vence=true,atributo,classe=''}={})=>{
    const validos=(numeros||[]).filter(Number.isFinite),max=Math.max(...validos),destacar=vence&&new Set(validos).size>1;
    return el('tr',{},el('th',{scope:'row',textContent:nome,className:classe}),...textos.map((t,i)=>{
      const n=numeros?.[i]??NaN,base=numeros?.[0];
      let c;
      if(atributo&&verDiferenca&&i&&Number.isFinite(n)&&Number.isFinite(base)){
        const d=n-base;c=el('td',{textContent:d?(d>0?'+':'−')+Math.abs(d):'=',className:!vence||!d?'neutro':d>0?'ok':'mau',title:t});
      }else c=el('td',{className:[cores&&vence&&cor(n),!vence&&atributo&&'neutro'].filter(Boolean).join(' ')},el('span',{textContent:t&&t!=='-'?t:'–'}));
      if(destacar&&n===max&&!(atributo&&verDiferenca)){c.classList.add('melhor');c.append(el('i',{textContent:'↑',role:'img',ariaLabel:'o maior'}))}
      if(numeros)c.dataset.v=Number.isFinite(n)?n:'';
      return c;
    }));
  };
  const campo=k=>js.map(j=>j.campos[k]);
  const soGR=js.every(j=>setoresDe(j.campos['Posição']).has('GR'));
  // três perguntas separadas, sem as somar: serve para a função, está a render, quanto custa
  const aval=js.map(j=>pos?avaliar(j,{pos}):null),mediaDe=l=>js.map(j=>{const v=lista(l).map(k=>Number(j.campos[k])).filter(Boolean);return{v:v.length>=lista(l).length/2?v.reduce((a,b)=>a+b)/v.length:NaN,n:v.length,t:lista(l).length}});
  const filaMedia=(nome,l)=>{const m=mediaDe(l);return fila(nome,m.map(x=>Number.isFinite(x.v)?virgula(x.v)+(x.n<x.t?` (${x.n} de ${x.t})`:''):'–'),m.map(x=>x.v),{cores:true,vence:m.every(x=>x.n===x.t)})};
  const estrelasDe=k=>js.map(j=>prints.get(j.id)?.[k]??null),filaEstrelas=(nome,k)=>{const v=estrelasDe(k);return v.some(x=>x!==null)&&fila(nome,v.map((x,i)=>x===null?'–':textoEstrelas(prints.get(js[i].id),k)),v.map(x=>x??NaN),{vence:v.every(x=>x!==null)})};
  const temEst=js.some(j=>j.campos.Jogos!==undefined),divisoes=new Set(js.map(j=>j.campos['Divisão']).filter(x=>x&&x!=='-')),semPrint=js.filter(j=>prints.get(j.id)?.capAtual==null);
  const metricasComp=['nota','min',...soGR?[]:['golos','assist','ga90']].map(k=>metrica[k]).filter(m=>js.some(j=>m.f(j.campos)!==null));
  const bloco=(t,...l)=>(l=>l.length?[[titulo(t),...l].map(x=>fixa(x,'topo'))]:[])(l.filter(Boolean));
  const salarios=js.map(salarioDe),fins=js.map(expiraDe);
  const modo=botoes([[false,'Valores'],[true,'Diferença para '+ultimo(js[0])]],verDiferenca,v=>{verDiferenca=v;comparacao()},'Como mostrar os atributos');
  $('tabela').replaceChildren(...[escolhaPos,modo,
    comuns.length&&el('div',{className:'importancia'},el('span',{textContent:'Essencial'}),el('span',{className:'desejavel',textContent:'Desejável'})),
    ordenavel(tabela('comparar n'+js.length,
    el('tr',{},el('th',{textContent:'Atributo',className:'nomes'}),...js.map(j=>{
      const h=el('th',{},retrato(j,fotos.get(j.id)),el('a',{href:'#j/'+encodeURIComponent(j.id),textContent:nomeTopo(j),title:nomeDe(j)}));h.dataset.nome=nomeDe(j);return h})),
    [fila('Idade',campo('Idade'),campo('Idade').map(v=>Number(v||NaN)),{vence:false}),fila('Posição',campo('Posição'))].map(x=>fixa(x,'topo')),
    ...bloco(pos?'Função: '+chaves[pos][0]:'Função',pos&&fila('À vontade',aval.map(a=>!a?'não joga aqui':a.nivel===null?'sem perfil':niveis[a.nivel][2])),
      pos&&filaMedia('Média dos essenciais',chave),pos&&filaMedia('Média dos desejáveis',desejavel),filaEstrelas('Capacidade','capAtual'),filaEstrelas('Potencial','capPotencial')),
    ...bloco('Desempenho',js.length<3&&temEst&&divisoes.size>0&&fila('Divisão',campo('Divisão')),...metricasComp.map(m=>{const tr=fila(m.k==='ga90'?'Golos e assist. por 90':m.n,js.map(j=>mostrarMetrica(m,j.campos)),js.map(j=>valorRank(m,j.campos)??NaN),{vence:m.k!=='min'&&divisoes.size<2});
      if(m.k==='nota')js.forEach((j,i)=>pintaNota(tr.cells[i+1],m.f(j.campos)));return tr})),
    ...bloco('Custo',fila('Valor estimado',campo('Valor Estimado').map(valorCurto),campo('Valor Estimado').map(v=>valorNum(v)??NaN),{vence:false}),
      salarios.some(x=>x!==null)&&fila('Salário por semana',js.map((j,i)=>salarios[i]===null?'–':euros(salarios[i])),salarios.map(x=>x??NaN),{vence:false}),
      fins.some(Boolean)&&fila('Contrato até',fins.map(x=>x?dataCurta(x):'–'))),
    ...(soGR?gruposGR:js.some(j=>setoresDe(j.campos['Posição']).has('GR'))?grupos:grupos.slice(0,3)).map(([t,l])=>[fixa(titulo(t),'topo'),
      ...l.map(([k,nome])=>fila(nome,campo(k),campo(k).map(v=>Number(v||NaN)),{cores:true,atributo:true,vence:!comportamentos.has(k),classe:marca(k)}))]))),
    el('small',{className:'pe-grupo',textContent:['As médias são cálculo nosso, não do FM.',js.length>2&&temEst&&divisoes.size>0&&`Divisão: ${[...divisoes].map(d=>divisoes.size<2?d:`${d} (${js.filter(j=>j.campos['Divisão']===d).map(nomeTopo).join(', ')})`).join('; ')}.`,divisoes.size>1&&'Jogam em divisões diferentes, por isso as notas não se comparam diretamente.',`Nota e valores por 90 só contam para o destaque a partir de ${minimoMin} minutos.`,semPrint.length&&`Faltam as estrelas de: ${semPrint.map(nomeDe).join(', ')}.`].filter(Boolean).join(' ')}),
    el('small',{className:'pe-grupo',textContent:(verDiferenca?`Diferença de cada um para ${curtoNome(js[0])}.`:'A cor é o nível do atributo. O fundo e a seta marcam o maior valor da linha.')+(js.some(j=>setoresDe(j.campos['Posição']).has('GR'))?' A cinzento, comportamentos: não têm melhor nem pior.':'')}),
    !verDiferenca&&escala()].filter(Boolean));
}
$('juntar').onchange=()=>juntarJogador($('juntar').value);
function procurarJuntar(){
  const q=simples($('juntarNome').value.trim());
  $('juntarChips').replaceChildren(chipsArea(compArea,a=>{compArea=a;procurarJuntar()}));
  const l=q||compArea?[...jogadores.values()].filter(j=>!escolhidos.includes(j.id)&&(!compArea||areaDe(j)===compArea)&&simples(nomeDe(j)).includes(q)).sort((a,b)=>(valorNum(b.campos['Valor Estimado'])||0)-(valorNum(a.campos['Valor Estimado'])||0)):[];
  $('juntarAchados').replaceChildren(...l.slice(0,8).map(j=>el('button',{type:'button',onclick:()=>{$('juntarNome').value='';juntarJogador(j.id)}},retrato(j,fotos.get(j.id)),el('span',{},curtoNome(j),el('small',{textContent:[j.campos['Posição'],nomeGrupo(equipaDe(j).g)].filter(Boolean).join(' · ')})))),
    ...(q||compArea)&&!l.length?[el('small',{textContent:'Ninguém com este filtro.'})]:[]);
}
$('juntarNome').oninput=procurarJuntar;

// Reduz a fotografia para ocupar pouco espaço na base de dados e na cópia.
async function reduzir(ficheiro,lado=480,tipo='image/jpeg'){
  verTamanho(ficheiro,'imagem');
  const img=await createImageBitmap(ficheiro,{imageOrientation:'from-image'});
  const k=Math.min(1,lado/Math.max(img.width,img.height));
  const tela=el('canvas',{width:Math.round(img.width*k),height:Math.round(img.height*k)});
  tela.getContext('2d').drawImage(img,0,0,tela.width,tela.height);
  img.close();
  return tela.toDataURL(tipo,0.85);
}

// Pergunta dentro da página: há visualizadores que bloqueiam o confirm() do navegador e respondem "não"
const perguntar=(texto,sim,extra,obrigatoria)=>new Promise(ok=>{
  const nao=el('button',{type:'button',className:'sec',textContent:'Cancelar'}),faz=el('button',{type:'button',textContent:sim});
  const d=el('dialog',{className:'pergunta'},el('p',{textContent:texto}),extra,el('div',{className:'accoes'},...obrigatoria?[faz]:[nao,faz]));
  nao.onclick=()=>d.close();faz.onclick=()=>d.close('sim');
  // uma pergunta obrigatória não tem saída: nem com Esc nem com o "voltar" do telemóvel
  d.oncancel=e=>obrigatoria&&e.preventDefault();
  d.onclose=()=>{if(obrigatoria&&d.returnValue!=='sim')return d.showModal();d.remove();ok(d.returnValue==='sim')};
  document.body.append(d);d.showModal();
});


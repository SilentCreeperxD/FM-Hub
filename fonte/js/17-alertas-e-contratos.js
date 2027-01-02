/* ---------- Alertas ---------- */
icones.cruz='M9 4h6v5h5v6h-5v5H9v-5H4V9h5z';
icones.visto='M5 12.5l4.5 4.5L19 7';
function mesesContrato(j){
  const fim=valorOrd(expiraDe(j));
  return fim&&ultimaData?(Math.floor(fim/1e4)-+ultimaData.slice(0,4))*12+Math.floor(fim/100)%100-+ultimaData.slice(5,7):null;
}
// [chave, nome, valor de partida, unidade]
const limitesDe=[['contrato','Contrato: avisar a',12,'meses do fim'],['contratoUrgente','Contrato: urgente a',6,'meses do fim'],['minutos','Poucos minutos: abaixo de',25,'% do mais utilizado da equipa'],
  ['salario','Salário: peso acima de',2,'vezes o peso nos minutos'],['nota','Em destaque: nota a partir de',7,''],['notaMin','Em destaque: com pelo menos',900,'minutos']];
const limite=k=>defs.limites?.[k]??limitesDe.find(x=>x[0]===k)[2];
// parte do que está gravado agora: outra janela da app pode ter mudado uma definição entretanto
const guardarDefs=async m=>{const la=await pedido(db.transaction('historia').objectStore('historia').get('definicoes'));await gravar([],[],[],[{...defs,...la,id:'definicoes',tipo:'definicoes',...m,quando:Date.now()}]);await mostrar()};
// [nome, ícone, motivo no cartão do jogador, como ler]
const tiposAlerta={lesao:['Titulares lesionados','cruz','Titular lesionado','Titulares das tuas táticas com "Les" na exportação ou lesionados no save.'],contrato:['Contratos a acabar','epoca','Contrato a acabar','Só os da Equipa A contam como urgentes.'],
  promessa:['Tempo de jogo abaixo do prometido','relogio','Tempo de jogo abaixo do prometido','Compara o tempo de jogo atual com o acordado.'],salario:['Salário alto para o que joga','carteira','Salário alto para o que joga','Só Equipa A. Não conta o motivo: pode ser lesão ou chegada recente.'],destaque:['Emprestados e VIZ (B) em destaque','estrela','Em destaque','Notas de divisões diferentes não valem o mesmo.'],
  minutos:['Poucos minutos','relogio','Poucos minutos','Só Equipa A e emprestados. A percentagem é face aos minutos do mais utilizado da equipa. Quem saiu ou voltou há pouco também aparece.']};
const temposJogo=['estrela','jogador importante','titular regular','jogador do plantel','suplente de impacto','suplente'];
const minutosDe=j=>j.campos.Jogos===undefined?null:nEst(j.campos.Mins)||0; // "-" numa exportação com estatísticas: não jogou
const milhar=n=>n.toLocaleString('pt-PT',{useGrouping:'always'});

// Um ecrã pede os alertas várias vezes: fazem-se uma vez por data, até os dados voltarem a ser lidos ou mudar a tática ou uma definição
function alertas(){
  const f=alertasFeitos.get(ultimaData);
  if(f&&f.de===jogadores&&f.tacticas===tacticas&&f.defs===defs)return[...f.l];
  const l=fazerAlertas();alertasFeitos.set(ultimaData,{de:jogadores,tacticas,defs,l});return[...l];
}
function fazerAlertas(){
  const l=[],gente=plantelAtual().map(j=>({j,g:equipaDe(j).g,min:minutosDe(j)}));
  const por=(k,x,texto,urg=0)=>l.push({k,j:x.j,g:x.g,texto,urg,chave:k+':'+x.j.id});
  const titulares=new Map();
  for(const t of tacticas)for(const v of t.onze)if(v.titular)titulares.set(v.titular,[...(titulares.get(v.titular)||[]),t.nome]);
  for(const x of gente){
    if(lesionado(x.j)&&titulares.has(x.j.id))por('lesao',x,[textoLesao(x.j),'Titular em '+[...new Set(titulares.get(x.j.id))].join(' e ')].filter(Boolean).join('. '),2);
    const m=mesesContrato(x.j);
    if(m!==null&&m<=limite('contrato'))por('contrato',x,`${m<0?'Terminou':'Termina'} em ${dataCurta(expiraDe(x.j))}${m>0?` (${m} ${m===1?'mês':'meses'})`:''}`,x.g!=='Equipa A'?0:m<=limite('contratoUrgente')?2:1); // fora da equipa A fica a acompanhar, para não encher a chegada de urgentes
    const d=prints.get(x.j.id)?.dados||{},a=temposJogo.indexOf(simples(d['Tempo de jogo actual']||'')),b=temposJogo.indexOf(simples(d['Tempo de jogo acordado']||''));
    if(a>=0&&b>=0&&a>b)por('promessa',x,`É ${d['Tempo de jogo actual']}; o acordado é ${d['Tempo de jogo acordado']}`,1);
  }
  for(const g of ['Equipa A','Loans']){
    const eq=gente.filter(x=>x.g===g&&x.min!==null),max=Math.max(0,...eq.map(x=>x.min));
    if(max<900)continue; // no início da época ainda não diz nada
    for(const x of eq)if(x.min<max*limite('minutos')/100)por('minutos',x,x.min?`${milhar(x.min)} minutos, ${Math.round(x.min/max*100)}% do mais utilizado`:'Sem minutos em jogos oficiais');
  }
  const a=gente.filter(x=>x.g==='Equipa A'&&x.min!==null&&salarioDe(x.j)),ts=a.reduce((s,x)=>s+salarioDe(x.j),0),tm=a.reduce((s,x)=>s+x.min,0);
  if(tm>9000)for(const x of a){
    const ps=salarioDe(x.j)/ts*100,pm=x.min/tm*100;
    if(ps>limite('salario')*pm)por('salario',x,`${dec1(+ps.toFixed(1))}% dos salários, ${dec1(+pm.toFixed(1))}% dos minutos (${euros(salarioDe(x.j))} por semana)`);
  }
  const t=tacticas[0];let tit;
  for(const x of gente)if(['Loans','VIZ (B)'].includes(x.g)){
    const c=x.j.campos,n=nEst(c['Cl Med']);
    if(n===null||n<limite('nota')||(x.min||0)<limite('notaMin'))continue;
    // compara com o titular de nota mais baixa entre os lugares que sabe fazer
    tit??=t?onzeDe(t).titular:[];
    const lug=(t?.onze||[]).map((v,i)=>({v,a:tit[i]})).filter(({v,a})=>a&&a.nota!=null&&avaliar(x.j,v)).sort((p,q)=>p.a.nota-q.a.nota)[0];
    por('destaque',x,`Nota ${dec(n)} em ${milhar(x.min)} minutos, ${[c.Clube,c['Divisão']&&`(${c['Divisão']})`].filter(Boolean).join(' ')||'clube por saber'}${lug?`. Titular em ${chaves[lug.v.pos][0]}: ${curtoNome(lug.a.j)}, ${dec(lug.a.nota)}${lug.a.j.campos['Divisão']?` (${lug.a.j.campos['Divisão']})`:''}`:''}`);
  }
  const ordem=Object.keys(tiposAlerta);
  return l.sort((p,q)=>q.urg-p.urg||ordem.indexOf(p.k)-ordem.indexOf(q.k)||equipas.indexOf(p.g)-equipas.indexOf(q.g)||nomeDe(p.j).localeCompare(nomeDe(q.j),'pt'));
}
// Um alerta dado como lido não volta a contar enquanto for o mesmo: se ficar mais urgente, ou for outro contrato, promessa ou lesão, volta
function assinatura(a){
  const j=a.j,d=prints.get(j.id)?.dados||{},l=a.k==='lesao'&&lesaoDe(j);
  return[a.urg,a.k==='contrato'?expiraDe(j):a.k==='promessa'?d['Tempo de jogo actual']+'>'+d['Tempo de jogo acordado']:l?l.nome+' '+(l.volta||''):''].join('|');
}
const lido=a=>defs.lidos?.[a.chave]===assinatura(a);
// Lido, ou ainda dentro de um adiamento feito numa versão anterior
const adiado=a=>lido(a)||(defs.adiados?.[a.chave]||'')>ultimaData;
// Cada jogador uma vez, com todos os motivos; fica na ordem do motivo mais urgente
const porJogador=l=>[...l.reduce((m,a)=>m.set(a.j.id,[...m.get(a.j.id)||[],a]),new Map()).values()];
const soMinutos=as=>as.length===1&&as[0].k==='minutos';
function cartaoAlerta(as,botao){
  return el('div',{className:'alerta'},el('div',{},el('div',{},ligacao(as[0].j),el('small',{textContent:nomeGrupo(as[0].g)})),
    ...as.map(a=>el('div',{className:'motivo'+(a.urg>1?' mau':'')},icone(tiposAlerta[a.k][1]),el('span',{},el('strong',{textContent:tiposAlerta[a.k][2]}),el('small',{textContent:a.texto}))))),botao);
}
// Quem só tem poucos minutos: uma linha, sem repetir o motivo
const linhaMinutos=(as,botao)=>el('div',{className:'alerta curta'},el('div',{},ligacao(as[0].j),el('small',{textContent:nomeGrupo(as[0].g)+' · '+as[0].texto.replace(/, (\d+%) do mais utilizado$/,' ($1)')})),botao);
function contarAlertas(){
  const a=$('navHoje'),n=jogadores.size?porJogador(alertas().filter(x=>x.urg>0&&!adiado(x))).length:0,b=a.lastChild;
  b.hidden=!n;b.textContent=n>99?'99+':n;porAviso('alertas',n?b.textContent:undefined);contarContratos();
  a.title=n?`Clube: ${n} ${n===1?'jogador pede':'jogadores pedem'} atenção`:'Clube';a.setAttribute('aria-label',a.title);
}
// contratos a acabar: o aviso das Finanças
const aExpirar=()=>plantelAtual().filter(j=>{const m=mesesContrato(j);return m!==null&&m>=0&&m<=limite('contrato')&&equipaDe(j).g==='Equipa A'}).length;
function contarContratos(){
  const a=$('navFinancas'),n=jogadores.size?aExpirar():0,b=a.lastChild;
  b.hidden=!n;b.textContent=n>99?'99+':n;porAviso('salarios',n?b.textContent:undefined);
  a.title=n?`Finanças: ${n===1?'1 contrato a expirar':n+' contratos a expirar'}`:'Finanças';a.setAttribute('aria-label',a.title);
}
function paginaAlertas(){
  const v=$('vAlertas');
  if(!jogadores.size)return v.replaceChildren(seccaoDecisoes(),el('section',{},faltaPlantel()));
  const todos_=alertas(),l=todos_.filter(a=>!adiado(a)),fora=todos_.filter(adiado),erro=el('p',{className:'mau',role:'status'});
  const mudar=m=>guardarDefs(m).catch(()=>{erro.textContent='Não consegui guardar.'});
  // ao marcar, esquecem-se as marcas de alertas que já não existem
  const marcar=as=>{const agora=new Set(todos_.map(a=>a.chave));return{...Object.fromEntries(Object.entries(defs.lidos||{}).filter(([k])=>agora.has(k))),...Object.fromEntries(as.map(a=>[a.chave,assinatura(a)]))}};
  const li=as=>{const b=el('button',{type:'button',className:'sec li-alerta',title:'Marcar como lido: deixa de contar, a não ser que mude',ariaLabel:'Marcar como lidos os alertas de '+nomeDe(as[0].j)},icone('visto'));
    b.onclick=()=>mudar({lidos:marcar(as)});return b};
  const repor=as=>{const b=el('button',{type:'button',className:'sec',textContent:'Repor',ariaLabel:'Repor os alertas de '+nomeDe(as[0].j)});
    b.onclick=()=>{const x={...defs.adiados},y={...defs.lidos};for(const a of as){delete x[a.chave];delete y[a.chave]}mudar({adiados:x,lidos:y})};return b};
  const gente=porJogador(l),deFora=porJogador(fora),notas_=Object.keys(tiposAlerta).filter(k=>l.some(a=>a.k===k)&&tiposAlerta[k][3]).map(k=>tiposAlerta[k]);
  const semEst=!plantelAtual().some(j=>j.campos.Jogos!==undefined);
  // os mesmos avisos que o bloco do Clube conta; as tarefas e o fecho têm aqui o seu lugar próprio
  const doClube=agora().filter(x=>x.href&&x.href!=='#alertas');
  v.replaceChildren(...[seccaoDecisoes(),erro,
    doClube.length>0&&el('section',{},el('h2',{textContent:`Avisos do clube (${doClube.length})`}),el('div',{className:'atalhos-av'},...doClube.map(x=>atalho(`${x.t}: ${x.d}`,x.href)))),
    ['05','06'].includes(ultimaData.slice(5,7))&&el('section',{},el('h2',{textContent:'Fim de época'}),el('button',{type:'button',className:'sec',textContent:'Ver o fecho',onclick:()=>abrirFecho(anoEpoca())})),
    semEst&&el('section',{},vazio('Faltam estatísticas: os alertas de minutos, salários e notas só aparecem com uma exportação que traga Jogos, Mins e Cl Med.')),
    !l.length&&el('section',{},vazio('Nada a assinalar com os limites atuais.')),
    ...[['Urgente','al-urgente',g=>g.some(a=>a.urg>1),cartaoAlerta],['A acompanhar','al-acompanhar',g=>!g.some(a=>a.urg>1)&&!soMinutos(g),cartaoAlerta],['Só poucos minutos','al-minutos',soMinutos,linhaMinutos]].map(([nome,cor,entra,mostra])=>{
      const x=gente.filter(entra),linhas=x.map(g=>mostra(g,li(g)));
      return x.length&&el('section',{className:cor},el('h2',{textContent:`${nome} (${x.length})`}),...linhas.slice(0,5),x.length>5&&el('details',{},el('summary',{textContent:`Mais ${x.length-5}`}),...linhas.slice(5)));
    }),
    deFora.length&&el('section',{},el('details',{},el('summary',{textContent:`Lidos (${deFora.length})`}),...deFora.map(g=>cartaoAlerta(g.map(a=>lido(a)?a:{...a,texto:`${a.texto} · volta a ${dataPt(defs.adiados[a.chave])}`}),repor(g))))),
    notas_.length>0&&el('section',{},el('details',{},el('summary',{textContent:'Como ler estes alertas'}),el('ul',{},...notas_.map(([nome,,,nota])=>el('li',{className:'coluna'},el('span',{textContent:nome}),el('small',{textContent:nota})))))),
    el('section',{},el('div',{className:'accoes'},l.some(a=>a.k==='contrato')&&el('a',{className:'botao sec',href:'#salarios',textContent:'Ver contratos'}),el('a',{className:'botao sec',href:'#definicoes',textContent:'Limites dos alertas'})))].filter(Boolean));
}
function definirLimites(){
  const erro=el('p',{className:'mau',role:'status'});
  const campos=limitesDe.map(([k,nome,,uni])=>[k,el('input',{type:'number',min:0,step:'any',inputMode:'decimal',value:limite(k),required:true}),nome,uni]);
  const f=el('form',{},...campos.map(([,i,nome,uni])=>el('label',{},`${nome} (${uni||'nota'})`,i)),el('button',{textContent:'Guardar limites'}));
  f.onsubmit=e=>{e.preventDefault();guardarDefs({limites:Object.fromEntries(campos.map(([k,i])=>[k,Number(i.value)]))}).catch(()=>{erro.textContent='Não consegui guardar.'})};
  $('defLimites').replaceChildren(el('details',{className:'def-mais',open:!!$('defLimites').querySelector('details[open]')},el('summary',{textContent:'Limites dos alertas'}),f),erro);
}

/* ---------- Contratos e salários ---------- */
// O que já está assinado em cada época, e quem acaba contrato no fim dela
function planoContratos(){
  const l=plantelAtual().filter(j=>valorOrd(expiraDe(j)));if(!l.length)return[];
  const sem=plantelAtual().length-l.length,semSal=l.filter(j=>salarioDe(j)===null).length,soma=js=>js.reduce((s,j)=>s+(salarioDe(j)||0),0),total=soma(l),epocas=[];
  for(let n=0,js=l;js.length&&n<12;n++){
    const fim=(anoEpoca()+1+n)*1e4+701,ficam=js.filter(j=>valorOrd(expiraDe(j))>=fim);
    epocas.push({n,js,saem:js.filter(j=>!ficam.includes(j)).sort((a,b)=>(salarioDe(b)||0)-(salarioDe(a)||0))});js=ficam;
  }
  const jogadoresN=n=>n===1?'1 jogador':n+' jogadores';
  return[el('section',{className:'assinados-fin'},el('h2',{textContent:'Salários já assinados'}),...epocas.map(({n,js,saem})=>{
    const s=soma(js),ep=epocaDoAno(anoEpoca()+n),d=el('details',{open:abertosFin.has('assinados'+ep)},el('summary',{},el('span',{className:'entre'},el('span',{textContent:ep}),total>0&&el('b',{textContent:valorFin(s)+' /s'})),
        total>0&&el('span',{className:'trilho',ariaHidden:'true'},el('span',{style:`--cor:var(--teal);width:${s/total*100}%`})),
        el('small',{textContent:[jogadoresN(js.length),n&&total>s&&valorFin(total-s)+' livres'].filter(Boolean).join(' · ')})),
      el('p',{className:'pe-grupo',textContent:saem.length?`Acabam no fim de ${ep}:`:`Ninguém acaba contrato no fim de ${ep}.`}),
      saem.length>0&&el('ul',{},...saem.map(j=>el('li',{},ligacao(j),el('small',{textContent:[nomeGrupo(equipaDe(j).g),expiraDe(j),salarioDe(j)&&euros(salarioDe(j))].filter(Boolean).join(' · ')})))));
    d.ontoggle=()=>d.open?abertosFin.add('assinados'+ep):abertosFin.delete('assinados'+ep);return d;
  }),vazio('Salários por semana de quem já tem contrato para cada época. Toca numa para ver quem acaba.'+(sem?` Sem data de contrato: ${sem}.`:'')+(semSal?` Sem salário: ${semSal}.`:'')))];
}
let areaDisp='',equipasDisp=['Equipa A'];
function salarioRendimento(){
  const base=plantelAtual().filter(j=>salarioDe(j)&&valorRank(metrica.nota,j.campos)!==null).map(j=>({j,s:salarioDe(j),n:nEst(j.campos['Cl Med']),m:minutosDe(j),a:areaDe(j),g:equipaDe(j).g}));
  if(base.length<5)return[];
  const sec=el('section'),W=350,H=264,e=34,b=40;
  const passo=v=>{const p=10**Math.floor(Math.log10(v/4));return[1,2,5,10].map(k=>k*p).find(k=>v/k<=5)};
  const pintar=()=>{
    const l=base.filter(x=>naEquipa(equipasDisp,x.j)),cabeca=[el('h2',{textContent:'Salário e rendimento'}),
      escolheEquipas(equipasDisp,g=>base.filter(x=>!g||x.g===g).length,x=>{equipasDisp=x;pintar()}),
      Object.assign(botoes([['','Todas'],...areas.map(a=>[a,siglas[a]])],areaDisp,a=>{areaDisp=a;pintar()},'Área do campo'),{className:'filtros camadas'})];
    if(!l.length)return sec.replaceChildren(...cabeca,vazio(`Ninguém com ${minimoMin} minutos nesta escolha.`));
    const maxS=Math.max(...l.map(x=>x.s))*1.06,ps=passo(maxS),n0=Math.floor((Math.min(...l.map(x=>x.n))-.08)*5)/5,n1=Math.ceil((Math.max(...l.map(x=>x.n))+.05)*5)/5,maxM=Math.max(...l.map(x=>x.m));
    const X=s=>e+s/maxS*(W-e-8),Y=n=>H-b-(n-n0)/(n1-n0)*(H-b-22),R=m=>4+Math.sqrt(m/maxM)*7;
    const activos=l.filter(x=>!areaDisp||x.a===areaDisp),g=[];
    for(let n=n0;n<=n1+.001;n+=.2)g.push(svg('line',{x1:e,x2:W-6,y1:Y(n),y2:Y(n)}),svg('text',{x:e-5,y:Y(n)+3,'text-anchor':'end'},dec(n)));
    for(let s=0;s<=maxS;s+=ps)g.push(svg('line',{x1:X(s),x2:X(s),y1:17,y2:H-b}),svg('text',{x:X(s),y:H-b+13,'text-anchor':'middle'},s?curto(s).replace(/ M[€£]$/,'M').replace(/ [€£]$/,''):'0'));
    g.push(svg('line',{class:'eixo',x1:e,x2:e,y1:17,y2:H-b}),svg('line',{class:'eixo',x1:e,x2:W-6,y1:H-b,y2:H-b}),
      svg('text',{x:2,y:8},'Nota média'),svg('text',{x:W-6,y:H-10,'text-anchor':'end'},naMoeda('Salário por semana (€)')));
    // nomes só nos extremos, e só onde cabem
    const quer=[...new Set([...[...activos].sort((x,y)=>y.s-x.s).slice(0,3),...[...activos].sort((x,y)=>y.n-x.n).slice(0,3),...(areaDisp?activos:[])])],caixas=l.map(x=>[X(x.s)-R(x.m),Y(x.n)-R(x.m),X(x.s)+R(x.m),Y(x.n)+R(x.m)]),nomes_=[];
    for(const x of quer){
      const t=curtoNome(x.j),larg=t.length*5.4,r=R(x.m)+3;
      for(const[x0,anc,dy]of [[X(x.s)+r,'start',3],[X(x.s)-r,'end',3],[X(x.s),'middle',-r-1],[X(x.s),'middle',r+8]]){
        const esq=anc==='start'?x0:anc==='end'?x0-larg:x0-larg/2,c=[esq,Y(x.n)+dy-9,esq+larg,Y(x.n)+dy+2];
        if(c[0]<e||c[2]>W-2||c[1]<2||c[3]>H-b+6||caixas.some(k=>c[0]<k[2]&&c[2]>k[0]&&c[1]<k[3]&&c[3]>k[1]))continue;
        caixas.push(c);nomes_.push(svg('text',{class:'nome',x:x0,y:Y(x.n)+dy,'text-anchor':anc},t));break;
      }
    }
    const pts=[...l].sort((x,y)=>activos.includes(x)-activos.includes(y)||y.m-x.m);
    sec.replaceChildren(...cabeca,
      el('small',{textContent:'Cor: área do campo. Círculo maior: mais minutos. Toca num círculo para ver quem é.'}),
      svg('svg',{class:'disp',viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':'Salário por semana e nota média'},...g,
        ...pts.map(x=>svg('circle',{class:'pt '+(!activos.includes(x)?'fora':'a'+areas.indexOf(x.a)),cx:X(x.s),cy:Y(x.n),r:R(x.m)})),...nomes_,
        ...pts.filter(x=>activos.includes(x)).map(x=>{
          // círculos sobrepostos: o balão diz todos os que estão ali
          const dist=y=>Math.hypot(X(x.s)-X(y.s),Y(x.n)-Y(y.n)),ali=activos.filter(y=>dist(y)<10).sort((y,z)=>dist(y)-dist(z)),diz=y=>`${nomeDe(y.j)}: ${euros(y.s)} por semana, nota ${dec(y.n)}, ${milhar(y.m)} minutos${siglas[y.a]?', '+siglas[y.a]:''}`;
          const t=[...ali.slice(0,4).map(diz),ali.length>4&&`e mais ${ali.length-4}`].filter(Boolean).join('\n'),c=svg('circle',{class:'alvo',cx:X(x.s),cy:Y(x.n),r:Math.max(13,R(x.m)+3),tabindex:0,role:'button','aria-label':t});c.dataset.dica=t;return c})),el('small',{className:'legenda pontos'},...areas.map((a,i)=>el('span',{style:`--cor:var(--area${i})`,textContent:siglas[a]}))),
      vazio(`Só com ${minimoMin} minutos ou mais. Compara dentro da mesma área do campo: a nota não mede o mesmo num guarda-redes e num avançado. Os números estão na ficha salarial e em Estatísticas.`));
  };
  pintar();return[sec];
}

/* ---------- Índice de 0 a 10 (cálculo nosso, não do FM) ---------- */
// Cada critério vale de 0 a 10 e tem um peso. O que não se sabe não conta: o peso reparte-se pelos outros.
const semSaber=4;
const pesosIndice={Capacidade:30,Desempenho:25,'Adequação à posição':15,Potencial:12,'Valor estimado':10,Idade:8};
const indices=new Map();let maxValor=0;
const entre0e10=v=>Math.max(0,Math.min(10,v));
const corIndice=v=>cor(Math.round(v*10)/5); // a mesma escala de cores, com 20 a valer 10
const posicoesJoga=j=>{const l=Object.keys(lugares).filter(p=>avaliar(j,{pos:p})),m=melhorPos(j);return l.sort((a,b)=>(b===m)-(a===m))};
function indice(j,pos){
  const chave=j.id+'|'+(pos||'');
  if(!indices.has(chave))indices.set(chave,pos?calcularIndice(j,pos):melhorPos(j)&&calcularIndice(j,melhorPos(j))||posicoesJoga(j).map(p=>calcularIndice(j,p)).filter(Boolean).sort((a,b)=>b.v-a.v)[0]||null);
  return indices.get(chave);
}
function calcularIndice(j,pos){
  const a=avaliar(j,{pos});if(!a)return null;
  const pr=prints.get(j.id),c=j.campos,gr=pos==='GR-C',l=[];
  const por=(n,v,t)=>l.push({n,t,v:v===null?null:entre0e10(v),peso:pesosIndice[n]});
  const cap=pr?.capAtual??null,pot=pr?.capPotencial??null,idade=nEst(c.Idade),valor=valorNum(c['Valor Estimado']);
  por('Capacidade',cap===null?null:cap*2,cap===null?'sem perfil':textoEstrelas(pr,'capAtual'));
  // com poucos minutos a nota pesa menos e aproxima-se de 6,70
  const min=a.min||((pr?.total?.jogos||0)+(pr?.total?.suplente||0))*60,nota=a.nota===null?null:6.7+(a.nota-6.7)*min/(min+900);
  por('Desempenho',nota===null?null:(nota-6.2)/1.6*10,a.nota===null?`menos de ${minimoMin} minutos`:`nota ${dec(a.nota)}`+(a.min?` em ${milhar(a.min)} min`:''));
  // papel da táctica principal com menos estrelas do que a capacidade: desconta a diferença
  const papeis=(tacticas[0]?.onze||[]).filter(v=>v.pos===pos&&v.papel).flatMap(v=>(pr?.funcoes||[]).filter(f=>f[1]!=null&&semTarefa(f[0])===simples(v.papel)).map(f=>f[1]));
  const falta=papeis.length&&cap!==null?Math.max(0,cap-Math.max(...papeis)):0;
  por('Adequação à posição',(a.nivel===null?9:a.nivel*2)-falta*2,(a.nivel===null?'faz a posição':niveis[a.nivel][2])+(falta?`, ${dec1(falta)}★ a menos no papel`:''));
  por('Potencial',pot===null?null:pot*2,pot===null?'sem perfil':textoEstrelas(pr,'capPotencial'));
  por('Valor estimado',valor&&maxValor?10+5*Math.log10(valor/maxValor):null,c['Valor Estimado']||'sem valor');
  por('Idade',idade===null?null:10-Math.max(0,idade-(gr?27:23)),idade===null?'sem idade':idade+' anos');
  if(l[0].v===null&&l[1].v===null)return null; // sem capacidade nem desempenho não há base
  const sei=l.filter(x=>x.v!==null),sabe=sei.reduce((s,x)=>s+x.peso,0),v=sei.reduce((s,x)=>s+x.v*x.peso,0)/sabe;
  // ordem: o que não se sabe conta como fraco, para um índice incompleto não passar à frente só por lhe faltarem dados
  return{v,ordem:(v*sabe+semSaber*(100-sabe))/100,sabe,l,pos,parcial:sei.length<l.length};
}
const seloIndice=x=>x&&el('span',{className:`indice ${corIndice(x.v)}${x.parcial?' parcial':''}`,textContent:virgula(x.v),title:`Índice em ${chaves[x.pos][0]}, cálculo nosso`});
const melhoresEm=pos=>plantelAtual().map(j=>({j,i:indice(j,pos)})).filter(x=>x.i).sort((a,b)=>b.i.ordem-a.i.ordem);
function seccaoIndice(j){
  const pos=posicoesJoga(j),s=el('section');if(!pos.length)return null;
  let p=indice(j)?.pos||pos[0];
  const pintar=()=>{
    const x=indice(j,p),l=melhoresEm(p),n=l.findIndex(y=>y.j.id===j.id)+1;
    s.replaceChildren(...[el('h2',{textContent:'Índice'}),pos.length>1&&botoes(pos.map(k=>[k,chaves[k][0]]),p,k=>{p=k;pintar()},'Posição do índice'),
      x?el('div',{className:'nota-indice'},seloIndice(x),el('div',{},n>0&&el('strong',{textContent:`${n}.º de ${l.length} em ${chaves[p][0]}`}),
        x.parcial&&el('small',{style:'display:block',textContent:`Incompleto: falta ${x.l.filter(y=>y.v===null).map(y=>y.n.toLowerCase()).join(' e ')}. Só se sabe ${x.sabe}% do índice, por isso conta menos na ordem.`}))):vazio(`Sem índice: falta um perfil com a capacidade ou uma nota com ${minimoMin} minutos.`),
      x&&el('ul',{className:'criterios'},...x.l.map(y=>el('li',{className:y.v===null?'':corIndice(y.v)},el('span',{textContent:`${y.n} (${y.peso}%)`}),el('small',{textContent:y.t}),el('b',{textContent:virgula(y.v)}),y.v!==null&&el('div',{className:'barra',style:`width:${y.v*10}%`})))),
      l.length>1&&el('div',{className:'sub',textContent:`Os melhores em ${chaves[p][0]}`}),
      l.length>1&&el('ul',{className:'mov'},...l.slice(0,3).map(y=>el('li',{},retrato(y.j,fotos.get(y.j.id)),el('span',{className:'quem'},ligacao(y.j),el('small',{textContent:[nomeGrupo(equipaDe(y.j).g),y.j.campos.Idade&&y.j.campos.Idade+' anos'].filter(Boolean).join(' · ')})),seloIndice(y.i)))),
      vazio('Cálculo nosso, não do FM. As notas de divisões diferentes contam por igual e as estrelas são as do teu clube. Tracejado: índice incompleto, menos seguro.')].filter(Boolean));
  };
  pintar();return s;
}
function caracteristicas(pr){
  const x=lerCaracteristicas(pr?.dados);if(!x)return null;
  return el('section',{className:'caracteristicas'},el('h2',{textContent:'Características'}),x.l.length?el('div',{className:'tags'},...x.l.map(t=>el('span',{className:'tag',textContent:t}))):!x.faltam&&vazio('Nenhuma.'),
    x.faltam>0&&el('small',{textContent:`${x.l.length?'E mais ':'Tem '}${x.faltam} que a app ainda não sabe nomear. Um ficheiro de perfis mostra ${x.faltam===1?'qual é':'quais são'}.`}));
}
/* Prémios individuais lidos do save: [ano, nome, lugar]. Nos que são de uma época, o ano é aquele em que ela acaba. */
const premiosDe=j=>prints.get(j.id)?.premios||sairam.get(j.id)?.premios||[];
const premioDeEpoca=nome=>/Primeira Liga|Campeões|Bota de Ouro|UEFA/.test(nome),quandoPremio=([ano,nome])=>premioDeEpoca(nome)?epocaDoAno(ano-1):String(ano);
// [nome, quando], um por prémio, do que mais se repete para o que menos
function juntarPremios(l){
  const m=new Map();for(const x of [...l].sort((a,b)=>a[0]-b[0]))(m.get(x[1])||m.set(x[1],[]).get(x[1])).push(x);
  return[...m].sort((a,b)=>(b[0]==='Bola de Ouro')-(a[0]==='Bola de Ouro')||b[1].length-a[1].length||a[0].localeCompare(b[0],'pt'));
}
function premios(j){
  const l=premiosDe(j),ganhos=juntarPremios(l.filter(x=>x[2]===1)),perto=juntarPremios(l.filter(x=>x[2]>1));if(!l.length)return null;
  const fila=(nome,de,n)=>el('li',{},el('span',{className:'insignia'},icone('taca')),el('span',{className:'quem'},el('strong',{textContent:nome}),el('small',{textContent:de})),n>1&&el('b',{textContent:'×'+n}));
  const pertos=perto.length>0&&el('ul',{className:'mov marcos-p'},...perto.map(([n,v])=>fila(n,v.map(x=>`${x[2]}.º em ${quandoPremio(x)}`).join(', '))));
  return el('section',{className:'passaporte premios'},el('h2',{textContent:'Prémios individuais'}),ganhos.length>0&&el('ul',{className:'mov marcos-p'},...ganhos.map(([n,v])=>fila(n,v.map(quandoPremio).join(', '),v.length))),
    pertos&&(ganhos.length?el('details',{},el('summary',{textContent:'Segundos e terceiros lugares'}),pertos):pertos),
    el('small',{textContent:'Lidos do save. Só os prémios que a app sabe nomear.'}));
}

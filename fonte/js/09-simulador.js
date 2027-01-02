/* ---------- Simulador: planos com hipóteses, à parte dos dados ---------- */
let planoAberto='';
// Um valor escrito à mão: "8M", "8 milhões", "50k", "50.000", "50,000", "50 000 €" (como a app o volta a mostrar).
// Em inglês "5m" são cinco milhões; em português, como no FM, são cinco mil. Um número negativo não é um preço
function lerDinheiro(t){
  t=t.trim();if(!t||/^[-−]/.test(t))return null;
  t=t.replace(/(\d)\s+(?=\d{3}(?!\d))/g,'$1').replace(/\d{1,3}(?:,\d{3})+(?!\d)(?![\d.,]*\s*m)/gi,x=>x.replaceAll(',',''))
    .replace(/mil\s+milh(?:ões|oes)|billion/i,'mM').replace(/milh(?:ões|oes|ão|ao)|million/i,'M');
  if(EM_INGLES)t=t.replace(/(\d)\.(\d+)(?=\s*[mk])/gi,'$1,$2').replace(/(\d\s*)m(?:il)?(?![a-z])/i,'$1M');
  const n=valorNum(t.replace(/k\b/i,'m'));return n!=null&&Number.isFinite(n)?n:null;
}
const mostrarDinheiro=n=>n==null?'':n>=1e6?(n/1e6).toLocaleString('pt-PT',{maximumFractionDigits:6})+' M'+simbolo:euros(n);
// Efeito de um plano. O que falta preencher não entra nas contas e vai em `falta`
function contasDoPlano(c){
  const f=contas.at(-1)||{},aqui=new Map(plantelAtual().map(j=>[j.id,j])),falta=[],r={vendas:0,compras:0,sai:0,entra:0,falta,fora:new Set()};
  for(const x of c.saidas){
    const j=aqui.get(x.id);if(!j)continue;const sal=salarioDe(j);r.fora.add(x.id);
    if(x.valor==null)falta.push('o valor da venda de '+curtoNome(j));else r.vendas+=x.valor;
    if(sal===null)falta.push('o salário atual de '+curtoNome(j));else if(x.poupa==null)falta.push('quanto poupas no salário de '+curtoNome(j));else r.sai+=sal*x.poupa/100;
  }
  for(const x of c.entradas){
    if(x.valor==null)falta.push('o preço de '+x.nome);else r.compras+=x.valor;
    if(x.salario==null)falta.push('o salário de '+x.nome);else r.entra+=x.salario;
  }
  for(const x of c.renovacoes){
    const j=aqui.get(x.id);if(!j||r.fora.has(x.id))continue;const sal=salarioDe(j);
    if(sal===null)falta.push('o salário atual de '+curtoNome(j));else if(x.salario==null)falta.push('o salário novo de '+curtoNome(j));else r.entra+=x.salario-sal;
  }
  const mais=(a,b)=>a==null?null:a+b;
  r.gasto=mais(f.gastoSalarial,r.entra-r.sai);r.folga=f.orcSalarial==null||r.gasto==null?null:f.orcSalarial-r.gasto;
  r.orc=mais(f.orcTransf,r.vendas*(c.volta??100)/100-r.compras);r.saldo=mais(f.saldo,r.vendas-r.compras);
  return r;
}
// O plantel principal com um plano: quantos ficam, a idade média (só de quem a tem) e as posições da táctica com falhas
function plantelDoPlano(c){
  const fora=new Set(c?.saidas.map(x=>x.id)),l=plantelAtual().filter(j=>equipaDe(j).g==='Equipa A'&&!fora.has(j.id)),novos=c?.entradas||[],idades=[...l.map(j=>nEst(j.campos.Idade)),...novos.map(x=>x.idade)].filter(Boolean),t=tacticas[0];
  const avisos=t?[...new Set(t.onze.map(x=>x.pos))].map(k=>cobertura(t,k,fora,novos.filter(x=>x.pos===k).length).aviso):null,n=a=>avisos&&avisos.filter(x=>x===a).length;
  return{n:l.length+novos.length,idade:idades.length?idades.reduce((a,b)=>a+b,0)/idades.length:null,semAlguem:n('sem cobertura'),semSuplente:n('sem suplente'),semIdade:novos.some(x=>!x.idade)};
}
function simulador(){
  const f=contas.at(-1),c=cenarios.find(x=>x.id===planoAberto)||cenarios[0],gente=plantelAtual().sort((a,b)=>nomeDe(a).localeCompare(nomeDe(b),'pt')),aqui=new Map(gente.map(j=>[j.id,j]));
  const erro=el('p',{className:'mau',role:'status'});
  // os campos são refeitos ao gravar: o que estava a ser usado volta a ficar activo
  const guardar=async x=>{try{await gravar([],[],[],[{...x,quando:Date.now()}]);const k=document.activeElement?.dataset?.campo;planoAberto=x.apagado?'':x.id;await mostrar();if(k)document.querySelector(`[data-campo="${CSS.escape(k)}"]`)?.focus({preventScroll:true})}catch{erro.textContent='Não consegui guardar o plano.'}};
  const novo=()=>{let n=1;while(cenarios.some(x=>simples(x.nome)===`plano ${n}`))n++;return{id:'cenario-'+Date.now().toString(36)+Math.random().toString(36).slice(2),tipo:'cenario',nome:'Plano '+n,volta:100,saidas:[],entradas:[],renovacoes:[]}};
  const intro=vazio('Experimenta vendas, compras e renovações. São só hipóteses tuas: não mexem nos dados do clube. Cada mudança guarda-se sozinha, neste aparelho.');
  if(!gente.length)return[el('section',{},el('h2',{textContent:'Simulador'}),vazio('Traz primeiro o plantel, em Dados.'))];
  if(!c)return[el('section',{},el('h2',{textContent:'Simulador'}),intro,el('button',{type:'button',className:'criar-plano',textContent:'Criar um plano',onclick:()=>guardar(novo())}),erro,exemplo([['Salários por semana','Vendes um jogador e renovas com outro','−40 mil €','ok'],['Orçamento de transferências','Depois da venda','+8 M€','ok'],['Equipa A','Posições sem suplente','1','mau']]))];
  planoAberto=c.id;
  const r=contasDoPlano(c),botaoP=(t,x,classe='sec')=>el('button',{type:'button',className:classe,textContent:t,onclick:x});
  const mudarNome=async()=>{const i=el('input',{value:c.nome,maxLength:30,ariaLabel:'Nome do plano'});if(await perguntar('Nome do plano','Guardar',i)&&i.value.trim())guardar({...c,nome:i.value.trim()})};
  const escolha=cenarios.length>1&&Object.assign(botoes(cenarios.map(x=>[x.id,x.nome]),c.id,k=>{planoAberto=k;paginaSimulador()},'Plano'),{className:'filtros camadas'});
  const cabeca=el('section',{},el('h2',{textContent:'Gerir planos'}),intro,
    el('div',{className:'accoes accoes-plano'},botaoP('Novo plano',()=>guardar(novo())),botaoP('Duplicar',()=>guardar({...c,...(({id,nome})=>({id,nome}))(novo())})),botaoP('Mudar nome',mudarNome),botaoP('Apagar',async()=>{if(await perguntar(`Apagar "${c.nome}"?`,'Apagar'))guardar({id:c.id,tipo:'cenario',nome:c.nome,apagado:true})})),erro);
  // resultado
  const linhaR=(t,antes,depois,melhor=1)=>antes!=null&&el('li',{},el('span',{textContent:t}),el('span',{className:'depois'},el('small',{textContent:milhoes(antes)}),el('b',{textContent:milhoes(depois),className:depois===antes?'':(depois-antes)*melhor>0?'ok':'mau'})));
  const folga0=f?.orcSalarial!=null&&f.gastoSalarial!=null?f.orcSalarial-f.gastoSalarial:null,u=f&&r.gasto!=null&&usoSalarial({...f,gastoSalarial:r.gasto});
  const resultado=el('section',{className:'resultado-plano'},el('div',{className:'entre'},el('h2',{textContent:c.nome}),f&&el('small',{textContent:'Contas de '+diaCurto(f.data)})),escolha,
    f&&el('div',{className:'kpis obs-orc'},...[['Para transferências',r.orc,f.orcTransf],['Folga salarial por semana',r.folga,folga0]].map(([t,v,a])=>v!=null&&el('div',{className:'kpi'},el('small',{textContent:t}),el('b',{textContent:milhoes(v),className:v<0?'mau':''}),a!=null&&v!==a&&el('small',{textContent:'antes '+milhoes(a)}))).filter(Boolean)),
    f?el('ul',{className:'antes-plano'},...[linhaR('Salários por semana',f.gastoSalarial,r.gasto,-1),linhaR('Saldo do clube',f.saldo,r.saldo)].filter(Boolean)):vazio('Faltam as contas do clube. Vêm no ficheiro do FM HUB Sync. Sem elas, vês só as somas do plano.'),
    u&&u.p!=null&&el('div',{className:'uso'},barraUso(u),el('small',{className:u.p>100?'mau':'',textContent:u.nota})),
    el('p',{className:'sub',textContent:`Vendas ${milhoes(r.vendas)||'0 '+simbolo} · Compras ${milhoes(r.compras)||'0 '+simbolo} · Salários ${r.entra-r.sai>0?'+':''}${inteiro(r.entra-r.sai)} por semana`}),
    r.falta.length>0&&el('p',{className:'aviso-data',textContent:`Por preencher, e fora das contas: ${r.falta.join('; ')}.`}));
  const mudar=(lista,i,m)=>guardar({...c,[lista]:c[lista].map((x,k)=>k===i?{...x,...m}:x)}),tirar=(lista,i)=>guardar({...c,[lista]:c[lista].filter((_,k)=>k!==i)});
  const campoD=(rotulo,lista,i,k,ajuda)=>{const x=c[lista][i],e=el('input',{value:mostrarDinheiro(x[k]),placeholder:'Ex.: '+ajuda,autocomplete:'off'});e.dataset.campo=lista+i+k;
    e.onchange=()=>{const v=lerDinheiro(e.value);if(e.value.trim()&&v===null){erro.textContent='';e.setCustomValidity('Escreve um valor, por exemplo '+ajuda);e.reportValidity();return}e.setCustomValidity('');mudar(lista,i,{[k]:v})};e.oninput=()=>e.setCustomValidity('');return el('label',{},rotulo,e)};
  const campoPct=(rotulo,v,campo,f)=>{const e=el('input',{type:'number',min:0,max:100,inputMode:'numeric',value:v??''});e.dataset.campo=campo;e.onchange=()=>{if(!e.reportValidity())return;f(e.value===''?null:Number(e.value))};return el('label',{},rotulo,e)};
  const lixo=(lista,i,nome)=>el('button',{type:'button',className:'icone',title:'Tirar',ariaLabel:'Tirar '+nome,onclick:()=>tirar(lista,i)},icone('lixo'));
  const semana=j=>salarioDe(j)===null?'Salário por saber':inteiro(salarioDe(j))+' por semana';
  const linhaP=(lista,i,j,nome,de,...campos)=>el('li',{className:'item-plano'},el('div',{className:'entre'},j?retrato(j,fotos.get(j.id)):'',el('span',{className:'quem'},j&&!j.semFicha?ligacao(j):el('strong',{textContent:nome}),el('small',{textContent:de})),lixo(lista,i,nome)),campos.length>0&&el('div',{className:'campos-plano'},...campos));
  const usados=new Set([...c.saidas,...c.renovacoes].map(x=>x.id)),juntar=(rotulo,campo,f)=>{const s=el('select',{ariaLabel:rotulo},new Option(rotulo,''),...['Equipa A',...new Set(gente.map(j=>equipaDe(j).g))].filter((g,i,l)=>l.indexOf(g)===i).map(g=>el('optgroup',{label:nomeGrupo(g)},...gente.filter(j=>equipaDe(j).g===g&&!usados.has(j.id)).map(j=>new Option(`${curtoNome(j)} · ${j.campos['Posição']||''}`,j.id)))));s.dataset.campo=campo;s.onchange=()=>s.value&&f(aqui.get(s.value));return s};
  const saiu=(lista,i,x)=>linhaP(lista,i,null,pessoa(x.id)?curtoNome(pessoa(x.id)):'Jogador','Já não está no plantel. Não conta.');
  const saidas=el('section',{},el('h2',{textContent:'Quem sai'}),c.saidas.length>0&&el('ul',{className:'lista-plano'},...c.saidas.map((x,i)=>{const j=aqui.get(x.id);return j?linhaP('saidas',i,j,curtoNome(j),[j.campos['Posição'],semana(j)].filter(Boolean).join(' · '),campoD('Recebes','saidas',i,'valor','12,5M'),campoPct('Salário que poupas (%)',x.poupa,'saidas'+i+'poupa',v=>mudar('saidas',i,{poupa:v}))):saiu('saidas',i,x)})),
    juntar('Juntar uma saída','+saida',j=>guardar({...c,saidas:[...c.saidas,{id:j.id,valor:valorNum(j.campos['Valor Estimado']),poupa:equipaDe(j).g==='Loans'?null:100}]})),
    c.saidas.length>0&&campoPct('Parte das vendas que vai para o orçamento (%)',c.volta??100,'volta',v=>guardar({...c,volta:v??100})),
    vazio('O valor começa no estimado; muda-o para o que achas que recebes. Num empréstimo, põe a taxa e a parte do salário que o outro clube paga. Em quem já está emprestado, o jogo não diz quanto pagas tu.'));
  const nome=el('input',{placeholder:'Nome',required:true,maxLength:40,ariaLabel:'Nome de quem entra'}),pos=el('select',{ariaLabel:'Posição de quem entra'},...Object.keys(lugares).map(k=>new Option(chaves[k][0],k))),formE=el('form',{className:'nova-entrada'},nome,pos,el('button',{className:'sec',textContent:'Juntar entrada'}));nome.dataset.campo='+entrada';
  const porJuntar=alvos.map(alvoAgora).filter(x=>!['desisti','contratado'].includes(x.estado)&&!c.entradas.some(y=>simples(y.nome)===simples(x.nome)));
  const doAlvo=porJuntar.length>0&&el('select',{ariaLabel:'Juntar um alvo'},new Option('Juntar um alvo',''),...porJuntar.map(x=>new Option(`${x.nome} · ${chaves[x.pos][0]}`,x.id)));
  if(doAlvo)doAlvo.onchange=()=>doAlvo.value&&alvoNoSimulador(porJuntar.find(x=>x.id===doAlvo.value));
  formE.onsubmit=e=>{e.preventDefault();if(nome.value.trim())guardar({...c,entradas:[...c.entradas,{nome:nome.value.trim(),pos:pos.value,valor:null,salario:null}]})};
  const entradas=el('section',{},el('h2',{textContent:'Quem entra'}),c.entradas.length>0&&el('ul',{className:'lista-plano'},...c.entradas.map((x,i)=>linhaP('entradas',i,{campos:{Jogador:x.nome},semFicha:true},x.nome,chaves[x.pos][0],campoD('Pagas','entradas',i,'valor','8M'),campoD('Salário por semana','entradas',i,'salario','50.000')))),doAlvo,formE);
  const renovacoes=el('section',{},el('h2',{textContent:'Renovações'}),c.renovacoes.length>0&&el('ul',{className:'lista-plano'},...c.renovacoes.map((x,i)=>{const j=aqui.get(x.id);return j?linhaP('renovacoes',i,j,curtoNome(j),[semana(j),expiraDe(j)&&'até '+dataCurta(expiraDe(j))].filter(Boolean).join(' · '),campoD('Salário novo por semana','renovacoes',i,'salario','60.000')):saiu('renovacoes',i,x)})),
    juntar('Juntar uma renovação','+renovacao',j=>guardar({...c,renovacoes:[...c.renovacoes,{id:j.id,salario:null}]})));
  // posições
  const t=tacticas[0],perdidos=t?t.onze.map(l=>r.fora.has(l.titular)&&[l,aqui.get(l.titular)]).filter(Boolean):[];
  const linhasPos=t?[...new Set(t.onze.map(x=>x.pos))].map(k=>({k,a:cobertura(t,k),d:cobertura(t,k,r.fora,c.entradas.filter(x=>x.pos===k).length)})).filter(x=>x.a.q!==x.d.q||['sem cobertura','sem suplente'].includes(x.d.aviso)):[];
  const posicoes=el('section',{},el('h2',{textContent:'O que muda no campo'}),!t?vazio('Cria uma tática no Onze para ver aqui as posições em falta.'):el('div',{},perdidos.length>0&&el('p',{className:'aviso-data',textContent:`Ficas sem titular em ${t.nome}: ${perdidos.map(([l,j])=>`${curtoNome(j)} (${chaves[l.pos][0]})`).join(', ')}.`}),
    linhasPos.length?el('ul',{},...linhasPos.map(({k,a,d})=>el('li',{},el('span',{textContent:chaves[k][0]}),el('small',{className:d.aviso&&d.aviso!=='a mais'?'mau':'',textContent:`${a.q===d.q?d.q:`${a.q} → ${d.q}`} para ${d.n} ${d.n===1?'lugar':'lugares'}${d.aviso?' · '+d.aviso:''}`})))):vazio('Nada muda, e todas têm suplente.'),
    vazio(`Quantos da Equipa A fazem bem cada posição da tática ${t.nome}. Quem entra conta só na posição que lhe deste.`)));
  // lado a lado
  const lado0=[null,...cenarios].map(plantelDoPlano),linhasPl=[['Equipa A',x=>x.n],['Idade média',x=>x.idade==null?'-':virgula(x.idade)],['Sem ninguém',x=>x.semAlguem??'-',1],['Sem suplente',x=>x.semSuplente??'-',1]].map(([t,v,mau])=>el('tr',{},el('th',{scope:'row',textContent:t}),...lado0.map(x=>el('td',{className:mau&&v(x)>0?'mau':'',textContent:v(x)}))));
  const lado=cenarios.length>1&&el('section',{},el('h2',{textContent:'Planos lado a lado'}),el('div',{className:'rolar planos-lado'},el('table',{},el('thead',{},el('tr',{},el('th',{textContent:''}),el('th',{textContent:'Agora'}),...cenarios.map(x=>el('th',{textContent:x.nome})))),
    el('tbody',{},...[['Orçamento','orc',f?.orcTransf],['Salários','gasto',f?.gastoSalarial],['Folga','folga',folga0],['Saldo','saldo',f?.saldo]].map(([t,k,v])=>el('tr',{},el('th',{scope:'row',textContent:t}),el('td',{textContent:v==null?'-':milhoes(v)}),...cenarios.map(x=>{const n=contasDoPlano(x)[k];return el('td',{className:n<0?'mau':'',textContent:n==null?'-':milhoes(n)})}))),...linhasPl))),vazio('Sem ninguém e sem suplente: quantas posições da tática principal.'),lado0.some(x=>x.semIdade)&&vazio('Quem entra sem idade não conta para a idade média. Os alvos levam a idade que lhes deste.'),cenarios.some(x=>contasDoPlano(x).falta.length)&&vazio('Há planos com valores por preencher, que não entram nestas contas.'));
  return[resultado,entradas,saidas,renovacoes,posicoes,lado,cabeca].filter(Boolean);
}
const paginaSimulador=()=>$('vSimulador').replaceChildren(...simulador());
// valores curtos em todo o menu: 44,7 M€, 375 mil €, 9 310 €
const valorFin=n=>n==null?'-':Math.abs(n)>=999500?milhoes(Math.abs(n)<1e6?Math.sign(n)*1e6:n):Math.abs(n)>=1e4?(n<0?'−':'')+Math.round(Math.abs(n)/1e3)+' mil '+simbolo:euros(n).replace('-','−');
const mesAno=o=>o?`${maiuscula(meses3[Math.floor(o/100)%100-1]||'')} ${Math.floor(o/1e4)}`.trim():'';
// uma carta por jogador, com um valor e uma linha por baixo
function cartaFin(j,valor,nota){
  const c=cartaoColecao(j);for(const x of c.querySelectorAll('.topo-c,.fila-c,.meta-c,.quem-c small,.quem-c .bandeira,.goat-frente'))x.remove();
  c.querySelector('.dados-c').replaceWith(el('span',{className:'um-numero'},el('b',{textContent:valor}),el('small',{textContent:nota})));
  return pessoa(j.id)?el('a',{className:'carta-p',href:'#j/'+encodeURIComponent(j.id)},c):el('span',{className:'carta-p'},c);
}
const fitaCartas=(cartas,rotulo)=>el('div',{className:'fita-fin',role:'group',ariaLabel:rotulo},...cartas);
const quadro=(rotulo,valor,classe='',props)=>el(props?'button':'div',{className:'quadro',...props?{type:'button',...props}:{}},el('small',{textContent:rotulo}),el('b',{textContent:valor,className:classe}));
const atalho=(texto,href)=>el('a',{className:'atalho-fin',href},el('span',{textContent:texto}),el('span',{textContent:'›',ariaHidden:'true'}));
// o que só se vê quando se pede
let abertosFin=new Set();
function gaveta(titulo,...filhos){
  const d=el('details',{className:'gaveta-fin',open:abertosFin.has(titulo)},el('summary',{textContent:titulo}),...filhos.filter(Boolean));
  d.ontoggle=()=>d.open?abertosFin.add(titulo):abertosFin.delete(titulo);return d;
}
const classeSinal=n=>n<0?'mau':n>0?'ok':'';
const faltaFin='Vem com o FM HUB Sync ou num ficheiro de perfis. Importa-o em Dados.';
function financas(vista){
  const semNada=(titulo,texto)=>el('section',{},el('h2',{textContent:titulo}),vazio(texto),irAtualizar());
  if(!contas.length&&!mercado.length&&!plantelAtual().some(j=>salarioDe(j)!==null))return $('vFinancas').replaceChildren(semNada('Finanças','Ainda não há dados. Vêm com o FM HUB Sync ou num ficheiro de perfis, em Dados.'));
  $('vFinancas').replaceChildren(...{financas:resumoFinancas,salarios:plantelFinancas,transferencias:mercadoFinancas}[vista]().filter(Boolean));
}
// Receitas e despesas de uma época, mês a mês. Tocar num mês mostra as dele
let epocaMeses,mesAberto;
function mesesDaEpoca(){
  const todos=[...new Map(contas.filter(x=>x.receitaMes!=null&&x.despesaMes!=null).map(x=>[x.data.slice(0,7),x])).values()];if(!todos.length)return;
  // de junho a maio, como em resultadoPorEpoca: é o mais perto da época do jogo, que fecha a meio de junho
  const daEpoca=x=>epocaDoAno(+x.data.slice(0,4)-(+x.data.slice(5,7)<6?1:0)),epocas=[...new Set(todos.map(daEpoca))].reverse(),sec=el('section',{className:'meses-fin'});
  const pintar=()=>{
    if(!epocas.includes(epocaMeses))epocaMeses=epocas[0];
    const l=todos.filter(x=>daEpoca(x)===epocaMeses),soma=k=>l.reduce((a,x)=>a+x[k],0),R=soma('receitaMes'),D=soma('despesaMes'),max=Math.max(1,...l.flatMap(x=>[x.receitaMes,x.despesaMes]));
    const aberto=l.find(x=>x.data.slice(0,7)===mesAberto)||l.findLast(x=>x.receitaMes||x.despesaMes)||l.at(-1),nomeMes=x=>meses3[+x.data.slice(5,7)-1],W=350,H=140,base=H-20,passo=W/12,alt=v=>Math.max(0,v)/max*(base-8);
    // doze lugares, de junho a maio: um mês sem dados fica vazio
    const grupo=x=>{const e=(+x.data.slice(5,7)+6)%12*passo,g=svg('g',{class:'alvo-mes'+(x===aberto?' aberto':''),tabindex:0,role:'button','aria-pressed':String(x===aberto),'aria-label':`${mesAno(+x.data.replaceAll('-',''))}: receita ${inteiro(x.receitaMes)}, despesa ${inteiro(x.despesaMes)}`},
      svg('rect',{class:'fundo',x:e+1,y:0,width:passo-2,height:H,rx:6}),svg('rect',{class:'no ok',x:e+4,y:base-alt(x.receitaMes),width:10,height:alt(x.receitaMes),rx:2}),svg('rect',{class:'no mau',x:e+passo-14,y:base-alt(x.despesaMes),width:10,height:alt(x.despesaMes),rx:2}),
      svg('text',{x:e+passo/2,y:H-6,'text-anchor':'middle'},nomeMes(x)));
      const abrir=()=>{mesAberto=x.data.slice(0,7);pintar();sec.querySelector('.aberto')?.focus({preventScroll:true})};
      g.onclick=abrir;g.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();abrir()}};return g};
    const sel=epocas.length>1&&el('select',{ariaLabel:'Contas da época'},...epocas.map(e=>new Option(e,e,e===epocaMeses,e===epocaMeses)));
    if(sel)sel.onchange=()=>{epocaMeses=sel.value;mesAberto=null;pintar()};
    const doJogo=resultadoPorEpoca().find(x=>x.ep===epocaMeses&&!x.cerca)?.lucro,difere=doJogo!=null&&Math.abs(doJogo-(R-D))>Math.max(1e3,Math.abs(doJogo)*.01),maior=Math.max(aberto.receitaMes,aberto.despesaMes);
    const partes=[['Receita',aberto.receitaMes,'positivo',aberto.receitas],['Despesa',aberto.despesaMes,'negativo',aberto.despesas]].filter(x=>x[1]&&x[3]?.length).map(x=>composicao(...x,maior)),porTipo=gaveta('Ver o mês por tipo',...partes);
    for(const d of porTipo.querySelectorAll('details'))d.open=true;
    sec.replaceChildren(...[el('div',{className:'entre'},el('h2',{textContent:'Receitas e despesas'}),sel||el('small',{textContent:epocaMeses})),
      el('div',{className:'quadros tres'},quadro('Receita',valorFin(R)),quadro('Despesa',valorFin(D)),quadro('Resultado',valorFin(R-D),classeSinal(R-D))),
      svg('svg',{class:'disp meses',viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':'Receitas e despesas por mês'},svg('line',{class:'eixo',x1:0,x2:W,y1:base,y2:base}),...l.map(grupo)),
      el('div',{className:'mes-fin'},el('h3',{textContent:mesAno(+aberto.data.replaceAll('-',''))}),el('small',{textContent:`Receita ${valorFin(aberto.receitaMes)} · Despesa ${valorFin(aberto.despesaMes)}`}),partes.length>0&&porTipo),
      difere&&el('small',{className:'pe-grupo',textContent:`O jogo dá ${valorFin(doJogo)} à época, porque a fecha a meio de junho.`})].filter(Boolean));
  };
  pintar();return sec;
}
function resumoFinancas(){
  const f=contas.at(-1),antes=contas.at(-2);
  if(!f)return[el('section',{},el('h2',{textContent:'Contas do clube'}),vazio('Ainda não há contas. '+faltaFin))];
  const epocas=resultadoPorEpoca(),detalhe=el('div',{className:'detalhe-fin'}),escolher=k=>{metricaConta=k;pintar()};
  const ha=metricasConta.filter(([k])=>!/^(receita|despesa)Mes$/.test(k)&&contas.some(x=>x[k]!=null));
  const rotulos={saldo:'Saldo global',lucroMes:'Resultado do mês',lucroEpoca:'Resultado da época'};
  const botoesK=[];
  const botaoK=(k,rotulo,v,classe,texto)=>{const b=quadro(rotulo,texto||valorFin(v),classe,{onclick:()=>escolher(k)});b.dataset.k=k;b.dataset.dica=`${rotulo}: ${inteiro(v)}`;botoesK.push(b);return b};
  // no início do mês o jogo tem tudo a zero: um traço e uma frase, para não parecer que faltam dados
  const mesVazio=f.receitaMes===0&&f.despesaMes===0;
  const tiles=Object.entries(rotulos).filter(([k])=>f[k]!=null).map(([k,r])=>botaoK(k,r,f[k],/^(saldo|lucro)/.test(k)?classeSinal(f[k]):'',mesVazio&&/Mes$/.test(k)&&f[k]===0?'—':''));
  const maxE=Math.max(0,...epocas.map(x=>x.lucro)),minE=Math.min(0,...epocas.map(x=>x.lucro)),largE=maxE-minE;
  const porEpoca=()=>[el('ul',{className:'partes por-epoca'},...epocas.map(x=>el('li',{},el('div',{className:'entre'},el('span',{},x.ep,x.ate&&el('small',{textContent:'até '+diaCurto(x.ate)})),el('b',{textContent:x.cerca?'≈ '+milhoes(Math.round(x.lucro/1e6)*1e6):milhoes(x.lucro),className:x.lucro<0?'mau':'ok'})),
      el('div',{className:'trilho dois',ariaHidden:'true'},el('div',{style:`--cor:var(--${x.lucro<0?'negativo':'positivo'});margin-left:${(Math.min(0,x.lucro)-minE)/largE*100}%;width:${Math.abs(x.lucro)/largE*100}%`}),el('i',{style:`left:${-minE/largE*100}%`}))))),
    epocas.some(x=>x.cerca)&&vazio('Com ≈, é a soma dos meses de junho a maio: o jogo só guarda o valor certo da época atual e da anterior.')];
  const pintar=()=>{
    const k=ha.some(x=>x[0]===metricaConta)?metricaConta:ha[0]?.[0];
    for(const b of botoesK)b.ariaPressed=String(b.dataset.k===k);
    if(!k)return detalhe.replaceChildren();
    const nome=ha.find(x=>x[0]===k)[1],pts=(barrasConta[k]?mesAMes(k):contas.filter(x=>x[k]!=null)).map(x=>({d:x.data,v:x[k]}));
    detalhe.replaceChildren(...[el('h3',{textContent:nome}),
      k==='lucroEpoca'&&epocas.length>1&&largE>0?porEpoca():
      pts.length>1?linhaTempo(pts,nome,{barras:barrasConta[k],sinal:true}):vazio('Só há uma data com este valor. A linha aparece quando trouxeres dados de outra data.'),
      pts.length>1&&!(k==='lucroEpoca'&&epocas.length>1)&&gaveta(`Ver os ${pts.length} valores`,listaValores([...pts].reverse().map(x=>[diaCurto(x.d),inteiro(x.v),x.v]),['','Valor']))].flat().filter(Boolean));
  };
  const u=usoSalarial(f),doPlantel=plantelAtual().reduce((x,j)=>x+(salarioDe(j)||0),0);
  const orc=[f.orcTransf!=null&&botaoK('orcTransf','Transferências',f.orcTransf),f.orcObs!=null&&quadro('Observação',valorFin(f.orcObs))].filter(Boolean);
  const acabam=aAcabar(0).length,ultima=[...mercado].sort((a,b)=>b.data.localeCompare(a.data))[0];
  pintar();
  return[el('section',{className:'conta'},el('div',{className:'entre'},el('h2',{textContent:'Contas do clube'}),el('small',{textContent:diaCurto(f.data)})),
      el('div',{className:'quadros'},...tiles),
      mesVazio&&el('small',{className:'pe-grupo',textContent:'Este mês ainda não tem receitas nem despesas.'}),
      f.saldo!=null&&antes?.saldo!=null&&el('small',{className:'pe-grupo',textContent:f.saldo===antes.saldo?`Saldo igual ao de ${diaCurto(antes.data)}.`:`${f.saldo>antes.saldo?'Mais':'Menos'} ${valorFin(Math.abs(f.saldo-antes.saldo))} do que em ${diaCurto(antes.data)}.`}),
      detalhe),
    mesesDaEpoca(),
    f.aviso&&el('section',{className:'alerta-conta'},el('strong',{textContent:'Aviso do FM'}),el('p',{textContent:f.aviso}),el('div',{className:'entre'},el('small',{textContent:'Texto do FM, de '+diaCurto(f.data)}))),
    el('section',{},el('h2',{textContent:'Orçamentos'}),
      u&&el('div',{className:'uso'},el('div',{className:'entre'},el('strong',{textContent:'Salários por semana'}),u.pct&&el('b',{textContent:u.pct,style:`color:var(--${u.cor})`})),barraUso(u),el('div',{textContent:u.texto}),el('small',{className:u.p>100?'mau':'',textContent:u.nota}),doPlantel>0&&f.gastoSalarial!=null&&el('small',{textContent:`São as contas do clube, lidas do FM. Os salários dos jogadores do plantel somam ${inteiro(doPlantel)} por semana.`})),
      orc.length>0&&el('div',{className:'quadros'},...orc),
      !u&&!orc.length&&vazio('Ainda não há orçamentos. '+faltaFin),
      acabam>0&&atalho(acabam===1?'1 contrato a acabar':`${acabam} contratos a acabar`,'#salarios'),
      ultima&&atalho(`Última transferência: ${ultima.nome}`,'#transferencias'))];
}
// contratos que acabam no fim desta época (p=0) ou no fim da próxima (p=1)
function aAcabar(p){
  const fim=n=>(anoEpoca()+1+n)*1e4+701,de=p?fim(p-1):0;
  return plantelAtual().filter(j=>{const f=valorOrd(expiraDe(j));return f&&f>=de&&f<fim(p)&&equipaDe(j).g!=='VIZ (B)'}).sort((a,b)=>valorOrd(expiraDe(a))-valorOrd(expiraDe(b))||(salarioDe(b)||0)-(salarioDe(a)||0));
}
let prazoContratos=0;
function plantelFinancas(){
  const l=plantelAtual();if(!l.length)return[el('section',{},el('h2',{textContent:'Plantel e contratos'}),vazio('Traz primeiro o plantel, em Dados.'))];
  const comSalario=l.filter(j=>salarioDe(j)!==null),total=comSalario.reduce((a,j)=>a+salarioDe(j),0),p=prazoContratos,acabam=aAcabar(p);
  const pct=j=>total&&salarioDe(j)!==null?(salarioDe(j)/total*100).toFixed(1).replace('.',',')+'%':'';
  const carta=j=>cartaFin(j,salarioDe(j)===null?'-':valorFin(salarioDe(j))+' /s',[mesAno(valorOrd(expiraDe(j))),pct(j)].filter(Boolean).join(' · '));
  const salarios=contas.filter(x=>x.gastoSalarial!=null&&x.orcSalarial>0).map(x=>({d:x.data,v:x.gastoSalarial,w:x.orcSalarial})),us=salarios.at(-1);
  const massa=massaSalarial(),maxMassa=Math.max(...massa.map(x=>x.v));
  const noTempo=salarios.length>1&&el('section',{},el('h2',{textContent:'Salários no tempo'}),
    el('div',{className:'legenda-l'},el('span',{},el('i'),`Gasto ${milhoes(us.v)}`),el('span',{},el('i',{className:'limite'}),`Orçamento ${milhoes(us.w)}`)),linhaTempo(salarios,'Salários por semana',{nomes:['Gasto','Orçamento']}));
  const porEpoca=massa.length>0&&el('section',{},el('h2',{textContent:'Salários por época'}),
    el('ul',{className:'partes'},...massa.map(x=>el('li',{},el('div',{className:'entre'},el('span',{textContent:x.ep}),el('b',{textContent:inteiro(x.v)})),
      maxMassa>0&&el('div',{className:'trilho',ariaHidden:'true'},el('div',{style:`--cor:var(--teal);width:${x.v/maxMassa*100}%`})),el('small',{textContent:`${x.n===1?'1 jogador':x.n+' jogadores'} · exportação de ${diaCurto(x.data)}`})))),
    vazio('Só conta quem vinha no ficheiro de cada época.'));
  const opcao=j=>{const v=prints.get(j.id)?.contrato?.clausulas?.find(x=>x[0]==='Opção de prolongar pelo clube')?.[1];return v?'Opção: +'+v:''};
  const cartaFim=j=>cartaFin(j,salarioDe(j)===null?'-':valorFin(salarioDe(j))+' /s',opcao(j)||[mesAno(valorOrd(expiraDe(j))),pct(j)].filter(Boolean).join(' · '));
  const rendimento=salarioRendimento();
  return[el('section',{className:'contratos-fin'},el('div',{className:'entre'},el('h2',{textContent:'Contratos a acabar'}),el('small',{textContent:'no fim de '+epocaDoAno(anoEpoca()+p)})),
      el('div',{className:'quadros tres'},quadro('Por semana',comSalario.length?valorFin(total):'-'),quadro('Por ano',comSalario.length?valorFin(total*52):'-'),quadro('A acabar',String(acabam.length))),
      Object.assign(botoes([[0,'Esta época'],[1,'Próxima época']],p,x=>{prazoContratos=x;financas('salarios')},'Prazo'),{className:'filtros fila'}),
      acabam.length?fitaCartas(acabam.map(cartaFim),'Contratos a acabar'):vazio('Ninguém acaba contrato no fim de '+epocaDoAno(anoEpoca()+p)+'.')),
    ...planoContratos(),
    el('section',{className:'plantel-fin'},el('h2',{textContent:'Plantel'}),plantelTodo(l,carta)),
    el('div',{className:'gavetas-fin'},
      (noTempo||porEpoca)&&gaveta('Salários ao longo das épocas',noTempo,porEpoca),
      rendimento.length>0&&gaveta('Salário e rendimento',...rendimento))];
}
// o plantel em cartas, por equipa, do mais bem pago para o menos: em fila, ou todo à vista
let equipaFin='Equipa A',emGrelha=false;
function plantelTodo(l,carta){
  const caixa=el('div'),ha=equipas.filter(g=>l.some(j=>equipaDe(j).g===g));
  const pintar=()=>{
    if(equipaFin&&!ha.includes(equipaFin))equipaFin='';
    const q=l.filter(j=>!equipaFin||equipaDe(j).g===equipaFin).sort((a,b)=>(salarioDe(b)??-1)-(salarioDe(a)??-1)||nomeDe(a).localeCompare(nomeDe(b),'pt'));
    const total=l.reduce((s,j)=>s+(salarioDe(j)||0),0),deles=q.reduce((s,j)=>s+(salarioDe(j)||0),0);
    caixa.replaceChildren(Object.assign(botoes([...ha.map(g=>[g,nomeGrupo(g)]),['','Todos']],equipaFin,g=>{equipaFin=g;pintar()},'Equipa'),{className:'filtros fila'}),
      el('small',{className:'pe-grupo',textContent:`${q.length===1?'1 jogador':q.length+' jogadores'} · ${valorFin(deles)} por semana${equipaFin&&total?` · ${(deles/total*100).toFixed(1).replace('.',',')}% dos salários`:''}`}),
      emGrelha?el('div',{className:'grelha-fin'},...q.map(carta)):fitaCartas(q.map(carta),'Plantel'),
      q.length>3?el('button',{type:'button',className:'sec',textContent:emGrelha?'Ver em fila':`Ver todos (${q.length})`,onclick:()=>{emGrelha=!emGrelha;pintar()}}):'');
  };
  pintar();return caixa;
}
// vendas e compras de cada época; tocar numa mostra-a em cima
function balancoMercado(epocas){
  if(epocas.length<2)return;
  const soma=(ep,s)=>mercado.filter(x=>x.sentido===s&&epocaDe(x.data)===ep).reduce((a,x)=>a+pago(x),0),l=epocas.map(ep=>({ep,v:soma(ep,'saida'),c:soma(ep,'entrada')})),antiga=mercado.reduce((a,x)=>x.data<a?x.data:a,mercado[0].data),max=Math.max(1,...l.flatMap(x=>[x.v,x.c]));
  const barra=(v,cor)=>el('div',{className:'trilho',ariaHidden:'true'},el('div',{style:`--cor:var(--${cor});width:${v/max*100}%`}));
  const linha=x=>el('li',{},el('button',{type:'button',className:'epoca-fin',ariaPressed:String(x.ep===epocaMercado),onclick:()=>{epocaMercado=x.ep;financas('transferencias');document.querySelector('.mercado-fin')?.scrollIntoView({block:'nearest'})}},
    el('span',{className:'entre'},el('span',{textContent:x.ep}),el('b',{className:classeSinal(x.v-x.c),textContent:(x.v>x.c?'+':'')+valorFin(x.v-x.c)})),barra(x.v,'positivo'),barra(x.c,'negativo'),el('small',{textContent:`Vendas ${valorFin(x.v)} · Compras ${valorFin(x.c)}`}),
    // a primeira época pode ter entrado a meio: sem o verão, não é a época toda
    epocaDe(antiga)===x.ep&&!/-0[78]-/.test(antiga)&&el('small',{className:'parcial',textContent:`Só há dados desde ${mesAno(+antiga.replaceAll('-','')).toLowerCase()}.`})));
  return el('section',{className:'balanco-fin'},el('h2',{textContent:'Transferências por época'}),el('ul',{className:'partes'},...l.slice(0,5).map(linha)),l.length>5&&gaveta('Épocas anteriores',el('ul',{className:'partes'},...l.slice(5).map(linha))));
}
function mercadoFinancas(){
  const simular=el('section',{},el('h2',{textContent:'Simulador'}),vazio('Experimenta vendas, compras e renovações sem mexer nos dados.'),el('a',{className:'botao sec bloco-fin',href:'#simulador',textContent:'Abrir o Simulador'}));
  if(!mercado.length)return[el('section',{},el('h2',{textContent:'Transferências'}),vazio('Ainda não há transferências registadas. O FM HUB Sync traz as da época atual e da anterior. Também podem vir num ficheiro de perfis.')),simular];
  const epocas=[...new Set(mercado.map(x=>epocaDe(x.data)))].sort().reverse();
  if(!epocas.includes(epocaMercado))epocaMercado=epocas[0];
  const sel=el('select',{ariaLabel:'Transferências da época'},...epocas.map(e=>new Option(e,e,e===epocaMercado,e===epocaMercado)));
  sel.onchange=()=>{epocaMercado=sel.value;financas('transferencias')};
  const itens=mercado.filter(x=>epocaDe(x.data)===epocaMercado),soma=s=>itens.filter(x=>x.sentido===s).reduce((a,x)=>a+pago(x),0),sai=soma('entrada'),entra=soma('saida');
  const lado=(sentido,titulo,cor)=>{
    const l=itens.filter(x=>x.sentido===sentido).sort((a,b)=>pago(b)-pago(a)||b.data.localeCompare(a.data));
    return el('div',{},el('h3',{className:cor,textContent:`${titulo} (${l.length})`}),l.length?fitaCartas(l.map((x,i)=>cartaFin(donoDe(x)||{id:'transferencia-'+sentido+i,campos:{Jogador:x.nome}},pago(x)?valorFin(pago(x)):comUnidade(x.valor)||'-',[x.clube,mesAno(+x.data.replaceAll('-',''))].filter(Boolean).join('\n'))),titulo):vazio('Ninguém.'));
  };
  return[el('section',{className:'mercado-fin'},el('div',{className:'entre'},el('h2',{textContent:'Transferências'}),sel),
      el('div',{className:'quadros tres'},quadro('Entradas',valorFin(sai)),quadro('Saídas',valorFin(entra)),quadro('Diferença',(entra>sai?'+':'')+valorFin(entra-sai),classeSinal(entra-sai))),
      el('div',{className:'lados-fin'},lado('entrada','Entradas','ok'),lado('saida','Saídas','mau'))),balancoMercado(epocas),simular];
}

function graficos(c,gr){
  const eixos=(gr?eixosGR:eixosCampo).map(([nome,l])=>({nome,abrs:lista(l),v:media(c,lista(l))}));
  const xy=(i,r)=>[Math.cos((i*60-90)*Math.PI/180)*r,Math.sin((i*60-90)*Math.PI/180)*r];
  const forma=(raio,classe)=>svg('polygon',{class:classe,points:eixos.map((e,i)=>xy(i,raio(e)).join(',')).join(' ')});
  const detalhe=el('div',{},el('small',{textContent:'Toca num eixo para ver os atributos.'}));
  let aberto;
  const grupo=eixos.map((e,i)=>{
    const[x,y]=xy(i,118);
    const g=svg('g',{role:'button',tabindex:0,'aria-pressed':false,'aria-label':e.nome+' '+virgula(e.v)},
      svg('rect',{class:'toque',x:x-42,y:y-23,width:84,height:46,rx:8}),
      svg('text',{x,y:y-4,'text-anchor':'middle'},e.nome),
      svg('text',{class:'valor '+cor(e.v),x,y:y+14,'text-anchor':'middle'},virgula(e.v)));
    const abrir=()=>{
      aberto=aberto===i?null:i;
      grupo.forEach((o,k)=>o.setAttribute('aria-pressed',k===aberto));
      detalhe.replaceChildren(...aberto===null?[el('small',{textContent:'Toca num eixo para ver os atributos.'})]:
        [el('strong',{textContent:e.nome}),el('ul',{className:'valores'},...e.abrs.map(k=>el('li',{},el('span',{textContent:nomes[k]}),
          el('b',{className:cor(Number(c[k]||NaN)),textContent:c[k]||'-'}))))]);
    };
    g.onclick=abrir;
    g.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();abrir()}};
    return g;
  });
  return el('section',{},el('h2',{textContent:'Perfil gráfico'}),
    svg('svg',{class:'hexa',viewBox:'-148 -145 296 290'},
      ...[5,10,15,20].map(n=>forma(()=>n*4.4,'grelha')),
      ...eixos.map((e,i)=>svg('line',{class:'grelha',x1:0,y1:0,x2:xy(i,88)[0],y2:xy(i,88)[1]})),
      ...[5,10,15,20].map(n=>svg('text',{class:'marcas',x:3,y:-n*4.4+9},String(n))),
      eixos.every(e=>e.v!==null)&&forma(e=>e.v*4.4,'area'),
      ...eixos.map((e,i)=>e.v!==null&&svg('circle',{class:'ponto '+cor(e.v),cx:xy(i,e.v*4.4)[0],cy:xy(i,e.v*4.4)[1],r:3.5})),
      ...grupo),
    detalhe,aneis(c,gr),el('small',{className:'pe-grupo',textContent:'Médias nossas dos atributos, de 1 a 20. Não são avaliações do FM. No gráfico, cada eixo junta só os atributos que vês ao tocar; nos círculos, a média é a do grupo inteiro, igual à do separador Atributos.'}));
}

function aneis(c,gr){
  const l=(gr?gruposGR.filter(g=>g[0]!=='Técnicos'):grupos.slice(0,3)).map(([nome,a])=>[nome,media(c,a.map(x=>x[0]))]);
  return el('div',{className:'aneis'},...l.map(([nome,v])=>el('div',{},
    svg('svg',{viewBox:'0 0 80 80',role:'img','aria-label':`${nome}: ${virgula(v)} em 20`},
      svg('circle',{class:'arco',cx:40,cy:40,r:33}),
      v!==null&&svg('circle',{class:'arco cheio '+cor(v),cx:40,cy:40,r:33,pathLength:100,'stroke-dasharray':`${v*5} 100`,transform:'rotate(-90 40 40)'}),
      svg('text',{x:40,y:47},virgula(v))),
    el('small',{textContent:nome}))));
}


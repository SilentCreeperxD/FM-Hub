/* ---------- Plano do plantel: o que fazer com cada um e quem se segue ---------- */
const estadosPlano=[['intransferivel','Intransferível','Intransferíveis'],['renovar','Renovar','Para renovar'],['promover','Promover','Para promover'],['emprestar','Emprestar','Para emprestar'],['sair','Pode sair','Podem sair']];
const planoDe=id=>notas.get(id)?.plano||{},guardarPlano=async(id,m)=>{await gravar([],[],[{texto:'',...notas.get(id),id,plano:{...planoDe(id),...m},quando:Date.now()}]);await mostrar()};
const anoEpoca=()=>+epocaDe(ultimaData).slice(0,4),idadeEm=(j,n)=>nEst(j.campos.Idade)&&nEst(j.campos.Idade)+n;
// com contrato no princípio da época daqui a n; sem data de contrato não se sabe
const ligadoEm=(j,n)=>{const f=valorOrd(expiraDe(j));return!n||(f?f>(anoEpoca()+n)*1e4+701:null)};
// quem faz bem a posição e é mais novo, do melhor para o pior
function sucessoresDe(j,pos,fora=new Set()){
  return plantelAtual().filter(x=>x!==j&&!fora.has(x.id)&&planoDe(x.id).estado!=='sair'&&nEst(x.campos.Idade)<nEst(j.campos.Idade)).map(x=>avaliar(x,pos)).filter(a=>a?.grau===2).sort((a,b)=>pesoDe(b,true)-pesoDe(a,true));
}
function campoSucessor(j,pos){
  const p=planoDe(j.id),l=sucessoresDe(j,pos).slice(0,12),nomeS=x=>`${curtoNome(x)}${x.campos.Idade?`, ${x.campos.Idade} anos`:''} · ${nomeGrupo(equipaDe(x).g)}`,actual=jogadores.get(p.sucessor),resto=plantelAtual().filter(x=>x!==j&&avaliar(x,pos)&&!l.some(a=>a.j===x)).sort((a,b)=>nomeDe(a).localeCompare(nomeDe(b),'pt'));
  const op=x=>new Option(nomeS(x),x.id,x.id===p.sucessor,x.id===p.sucessor),s=el('select',{ariaLabel:'Sucessor de '+curtoNome(j)},new Option('Por escolher',''),l.length?el('optgroup',{label:'Fazem a posição e são mais novos'},...l.map(a=>op(a.j))):'',el('optgroup',{label:'Outros que fazem a posição'},...(actual&&!l.some(a=>a.j===actual)&&!resto.includes(actual)?[actual]:[]).concat(resto).map(op)));
  s.onchange=()=>guardarPlano(j.id,{sucessor:s.value});return s;
}
function planeamento(j){
  if(!plantelAtual().includes(j))return null;
  const p=planoDe(j.id),k=melhorPos(j)||[...posicoesDe(j.campos['Posição'])][0],e=el('select',{ariaLabel:'O que fazer'},new Option('Por decidir',''),...estadosPlano.map(([v,t])=>new Option(t,v,v===p.estado,v===p.estado))),de=plantelAtual().filter(x=>planoDe(x.id).sucessor===j.id);
  e.onchange=()=>guardarPlano(j.id,{estado:e.value});
  return el('section',{className:'planeamento'},el('h2',{textContent:'Planeamento'}),el('div',{className:'campos-plano'},el('label',{},'O que fazer',e),el('label',{},'Sucessor',campoSucessor(j,{pos:k}))),
    de.length>0&&el('p',{className:'pe-grupo'},'Escolhido para suceder a ',...de.flatMap((x,i)=>[i?', ':'',ligacao(x)]).filter(Boolean),'.'),el('a',{className:'botao sec',href:'#plano',textContent:'Ver o plano do plantel'}));
}
let horizonte=0;
function paginaPlano(){
  const v=$('vPlano'),l=plantelAtual();if(!l.length)return v.replaceChildren(el('section',{},vazio('Traz primeiro o plantel, em Dados.')));
  const t=tacticas[0],n=horizonte,ep=a=>epocaDoAno(anoEpoca()+a);
  // mapa de sucessão
  const mapa=el('section',{},el('h2',{textContent:'Sucessão'}));
  if(!t)mapa.append(vazio('Cria uma tática no Onze para ver aqui quem se segue em cada posição.'));
  else{
    const tit=onzeDe(t).titular,usados=new Set(tit.filter(Boolean).map(a=>a.j.id));for(const a of tit)if(a&&planoDe(a.j.id).sucessor)usados.add(planoDe(a.j.id).sucessor);
    const linhas=t.onze.map((lugar,i)=>{
      const a=tit[i];if(!a)return{lugar};const esc=jogadores.get(planoDe(a.j.id).sucessor),certo=esc&&l.includes(esc)?esc:null,sug=!certo&&sucessoresDe(a.j,lugar,usados)[0]?.j;if(sug)usados.add(sug.id);
      const fica=x=>x&&!(n&&planoDe(x.id).estado==='sair')&&ligadoEm(x,n)!==false,quem=fica(a.j)?a.j:fica(certo)?certo:fica(sug)?sug:null;
      return{lugar,j:a.j,certo,sug,quem};
    });
    const sem=linhas.filter(x=>!x.quem).length,porEscolher=linhas.filter(x=>x.j&&!x.certo).length;
    mapa.append(Object.assign(botoes([0,1,2,3,5].map(a=>[a,a?ep(a):'Agora']),n,a=>{horizonte=a;paginaPlano()},'Época'),{className:'filtros fila'}),
      el('p',{className:sem?'aviso-data':'pe-grupo',textContent:n?sem?`Em ${ep(n)}, ${sem===1?'há 1 posição':`há ${sem} posições`} sem titular nem sucessor.`:`Em ${ep(n)}, todas as posições têm titular ou sucessor.`:porEscolher?`${porEscolher} de 11 ainda sem sucessor escolhido por ti.`:'Todos os titulares têm sucessor escolhido.'}),
      el('ul',{className:'lista-plano'},...linhas.map(({lugar,j,certo,sug,quem})=>{
        if(!j)return el('li',{className:'item-plano'},el('strong',{textContent:chaves[lugar.pos][0]}),el('small',{className:'mau',textContent:'Sem titular na tática'}));
        const f=expiraDe(j),notasL=x=>[idadeEm(x,n)&&(n?`terá ${idadeEm(x,n)} anos`:`${idadeEm(x,n)} anos`),expiraDe(x)?'contrato até '+dataCurta(expiraDe(x)):'contrato por saber',estadosPlano.find(e=>e[0]===planoDe(x.id).estado)?.[1]].filter(Boolean).join(' · ');
        const segue=certo||sug,mostra=n?quem:j;
        return el('li',{className:'item-plano'},el('small',{textContent:nomePapel(lugar)+' · '+chaves[lugar.pos][0]}),
          mostra?el('div',{className:'entre'},retrato(mostra,fotos.get(mostra.id)),el('span',{className:'quem'},ligacao(mostra),el('small',{textContent:notasL(mostra)+(n&&mostra!==j?` · sucede a ${curtoNome(j)}${certo?'':' (sugestão)'}`:'')}))):el('p',{className:'mau',textContent:`Ninguém em ${ep(n)}: ${curtoNome(j)} ${planoDe(j.id).estado==='sair'?'pode sair':'fica sem contrato'}${segue?` e ${curtoNome(segue)} também não chega lá`:' e não há sucessor'}.`}),
          !n&&el('label',{},certo?'Sucessor':sug?`Sucessor (sugestão: ${curtoNome(sug)})`:'Sucessor',campoSucessor(j,lugar)),
          !n&&sug&&el('button',{type:'button',className:'sec aceitar',textContent:'Aceitar sugestão',ariaLabel:`Aceitar sugestão: ${curtoNome(sug)} depois de ${curtoNome(j)}`,onclick:()=>guardarPlano(j.id,{sucessor:sug.id})}));
      })),vazio(`Titulares da tática ${t.nome}. Conta quem tem contrato no princípio da época e não está marcado como "Pode sair". As sugestões são os mais novos que fazem bem a posição.`));
  }
  v.replaceChildren(mapa);
}
// Tudo o que é contrato: quem falta decidir, o que já se decidiu e quando acaba cada um
let prazoContratos=1;
function paginaContratos(){
  const v=$('vContratos'),l=plantelAtual();if(!l.length)return v.replaceChildren(el('section',{},vazio('Traz primeiro o plantel, em Dados.')));
  const ep=a=>epocaDoAno(anoEpoca()+a),p=prazoContratos,limiteC=p<0?Infinity:(anoEpoca()+1+p)*1e4+701,ate=p<0?'em qualquer data':'até ao fim de '+ep(p);
  const acabam=l.filter(j=>{const f=valorOrd(expiraDe(j));return f&&f<limiteC&&equipaDe(j).g!=='VIZ (B)'&&!planoDe(j.id).estado}).sort((a,b)=>valorOrd(expiraDe(a))-valorOrd(expiraDe(b))||(valorNum(b.campos['Valor Estimado'])||0)-(valorNum(a.campos['Valor Estimado'])||0));
  const decidir=j=>{const e=el('select',{ariaLabel:'O que fazer com '+curtoNome(j)},new Option('Por decidir',''),...estadosPlano.map(([v,t])=>new Option(t,v)));e.onchange=()=>guardarPlano(j.id,{estado:e.value});return e};
  const contratos=el('section',{},el('h2',{textContent:`Contratos por decidir (${acabam.length})`}),Object.assign(botoes([[0,'Esta época'],[1,'Até à próxima'],[-1,'Todos']],p,x=>{prazoContratos=x;paginaContratos()},'Prazo'),{className:'filtros fila'}),acabam.length?el('ul',{className:'lista-plano'},...acabam.map(j=>el('li',{className:'item-plano'},el('div',{className:'entre'},retrato(j,fotos.get(j.id)),el('span',{className:'quem'},ligacao(j),el('small',{textContent:[`até ${dataCurta(expiraDe(j))}`,j.campos.Idade&&j.campos.Idade+' anos',valorCurto(j.campos['Valor Estimado'])].filter(Boolean).join(' · ')})),decidir(j))))):vazio(`Todos os contratos que acabam ${ate} já têm decisão.`),vazio(`Acabam ${ate}. Escolhe o que fazer e saem desta lista.`));
  // listas
  const levar=(estado,l)=>el('button',{type:'button',className:'sec',textContent:'Experimentar no Simulador',onclick:async()=>{
    let k=1;while(cenarios.some(x=>simples(x.nome)===`plano ${k}`))k++;const c={id:'cenario-'+Date.now().toString(36)+Math.random().toString(36).slice(2),tipo:'cenario',nome:'Plano '+k,volta:100,entradas:[],saidas:estado==='sair'?l.map(j=>({id:j.id,valor:valorNum(j.campos['Valor Estimado']),poupa:equipaDe(j).g==='Loans'?null:100})):[],renovacoes:estado==='renovar'?l.map(j=>({id:j.id,salario:null})):[],quando:Date.now()};
    await gravar([],[],[],[c]);planoAberto=c.id;location.hash='#simulador';await mostrar()}});
  const listas=estadosPlano.map(([k,,t])=>{const g=l.filter(j=>planoDe(j.id).estado===k).sort((a,b)=>(valorNum(b.campos['Valor Estimado'])||0)-(valorNum(a.campos['Valor Estimado'])||0));
    return g.length>0&&el('section',{},el('h2',{textContent:`${t} (${g.length})`}),el('ul',{className:'mov'},...g.map(j=>el('li',{},retrato(j,fotos.get(j.id)),el('span',{className:'quem'},ligacao(j),el('small',{textContent:[j.campos['Posição'],j.campos.Idade&&j.campos.Idade+' anos',expiraDe(j)&&'até '+dataCurta(expiraDe(j))].filter(Boolean).join(' · ')})),j.campos['Valor Estimado']&&el('b',{textContent:valorCurto(j.campos['Valor Estimado'])})))),['sair','renovar'].includes(k)&&levar(k,g))}).filter(Boolean);
  v.replaceChildren(contratos,...listas,...listas.length?[]:[el('section',{},el('h2',{textContent:'As tuas decisões'}),vazio('Marca aqui, ou no perfil de cada jogador, quem é intransferível, quem renova, quem sobe, quem é emprestado e quem pode sair.'))],...planoContratos());
}
/* ---------- Formação: onde estão os jovens, quem joga pouco e quem foi lançado ---------- */
const formacao={idade:21,todos:false,poucos:false},poucoTempo=450,epocaAndada=900; // minutos: cinco jogos inteiros; e quando a época já vai a meio
// Quem fez o primeiro jogo oficial pelo clube ainda novo. A primeira época guardada fica de fora: não se sabe quem já lá estava.
function lancados(ate){
  const l=deSempre().map(j=>{const casa=conquistas(j).casa.filter(x=>x.jogos>0&&anoDe(x.ano));return casa.length?{j,ano:Math.min(...casa.map(x=>anoDe(x.ano))),jogos:casa.reduce((a,x)=>a+x.jogos,0)}:null}).filter(Boolean),inicio=Math.min(...l.map(x=>x.ano));
  return l.filter(x=>x.ano>inicio).map(x=>({...x,idade:idadeNaEpoca(x.j,x.ano)})).filter(x=>x.idade&&x.idade<=ate).sort((a,b)=>b.jogos-a.jogos||b.ano-a.ano);
}
function paginaFormacao(){
  const v=$('vFormacao'),l=plantelAtual();if(!l.length)return v.replaceChildren(el('section',{},vazio('Traz primeiro o plantel, em Dados.')));
  const jovens=l.filter(j=>nEst(j.campos.Idade)&&nEst(j.campos.Idade)<=formacao.idade),epoca=epocaDe(ultimaData),daEpoca=new Map(linhasEpoca(epoca).map(x=>[x.id,x.campos])),min=j=>daEpoca.has(j.id)?nEst(daEpoca.get(j.id).Mins)||0:null;
  const andada=Math.max(0,...[...daEpoca.values()].map(c=>nEst(c.Mins)||0))>=epocaAndada,valor=j=>valorNum(j.campos['Valor Estimado'])||0,tempo=j=>min(j)===null?'minutos por saber':min(j)?milhar(min(j))+' min':'sem minutos',decisao=j=>estadosPlano.find(e=>e[0]===planoDe(j.id).estado)?.[1];
  const linha=(j,fim,...mais)=>el('li',{},retrato(j,fotos.get(j.id)),el('span',{className:'quem'},ligacao(j),el('small',{textContent:[j.campos.Idade+' anos',j.campos['Posição'],...mais].filter(Boolean).join(' · ')})),fim);
  const topo=el('section',{},el('h2',{textContent:`Jovens (${jovens.length})`}),Object.assign(botoes([18,19,21,23].map(a=>[a,`Até ${a}`]),formacao.idade,a=>{Object.assign(formacao,{idade:a,todos:false,poucos:false});paginaFormacao()},'Idade'),{className:'filtros fila'}),
    !jovens.length?vazio('Ninguém com esta idade no plantel.'):el('div',{className:'blocos'},...[['Na Equipa A',jovens.filter(j=>equipaDe(j).g==='Equipa A').length],['Emprestados',jovens.filter(j=>equipaDe(j).g==='Loans').length],...andada?[['Com pouco tempo',jovens.filter(j=>min(j)!==null&&min(j)<poucoTempo).length]]:[]].map(([t,n])=>el('div',{},el('b',{textContent:n}),el('small',{textContent:t})))));
  const poucos=andada?jovens.filter(j=>min(j)!==null&&min(j)<poucoTempo&&!planoDe(j.id).estado).sort((a,b)=>valor(b)-valor(a)):[];
  const rever=poucos.length>0&&el('section',{},el('h2',{textContent:`Jogam pouco e estão por decidir (${poucos.length})`}),el('ul',{className:'lista-plano'},...(formacao.poucos?poucos:poucos.slice(0,5)).map(j=>{
    const e=el('select',{ariaLabel:'O que fazer com '+curtoNome(j)},new Option('Por decidir',''),...estadosPlano.map(([v,t])=>new Option(t,v)));e.onchange=()=>guardarPlano(j.id,{estado:e.value});
    return el('li',{className:'item-plano'},el('div',{className:'entre'},retrato(j,fotos.get(j.id)),el('span',{className:'quem'},ligacao(j),el('small',{textContent:[j.campos.Idade+' anos',j.campos['Posição'],equipaDe(j).g==='Loans'?'emprestado'+(j.campos.Clube?': '+j.campos.Clube:''):nomeGrupo(equipaDe(j).g),tempo(j),valorCurto(j.campos['Valor Estimado'])].filter(Boolean).join(' · ')})),e))})),
    !formacao.poucos&&poucos.length>5&&el('button',{type:'button',className:'sec',textContent:`Ver os ${poucos.length}`,onclick:()=>{formacao.poucos=true;paginaFormacao()}}),
    vazio(`Menos de ${poucoTempo} minutos em ${epoca}, o mesmo que cinco jogos inteiros, em qualquer equipa. Conta o que vem na exportação: jogos de sub-19 e sub-23 podem não entrar.`));
  const grupos=equipas.map(g=>{const m=jovens.filter(j=>equipaDe(j).g===g).sort((a,b)=>(min(b)??-1)-(min(a)??-1)||valor(b)-valor(a));
    return m.length>0&&el('section',{},el('h2',{textContent:`${g==='Loans'?'Emprestados':g} (${m.length})`}),...ateN(m.map(j=>linha(j,el('b',{textContent:tempo(j)}),g==='Loans'&&j.campos.Clube,valorCurto(j.campos['Valor Estimado']),decisao(j))),5))}).filter(Boolean);
  const la=lancados(formacao.idade),ver=formacao.todos?la:la.slice(0,5);
  const historico=el('section',{},el('h2',{textContent:`Lançados por ti (${la.length})`}),la.length?el('ul',{className:'mov'},...ver.map(x=>el('li',{},retrato(x.j,fotos.get(x.j.id)),el('span',{className:'quem'},ligacao(x.j),el('small',{textContent:`${x.idade} anos no início de ${epocaDoAno(x.ano)}${x.j.antigo?' · já saiu':''}`})),el('b',{textContent:x.jogos===1?'1 jogo':milhar(x.jogos)+' jogos'})))):vazio('Ainda ninguém. Precisa do historial de carreira, que vem do FM HUB Sync ou dos prints.'),
    la.length>ver.length&&el('button',{type:'button',className:'sec',textContent:`Ver os ${la.length}`,onclick:()=>{formacao.todos=true;paginaFormacao()}}),
    la.length>0&&vazio(`Primeiro jogo oficial pela equipa principal com ${formacao.idade} anos ou menos, da casa ou contratados: o save não diz aqui quem veio da academia. A primeira época guardada não conta, e faltam os antigos que o jogo já apagou.`));
  v.replaceChildren(...[topo,rever,...grupos,historico].filter(Boolean));
}
/* ---------- Alvos: quem se quer contratar, escrito à mão e à parte do plantel ---------- */
const estadosAlvo=[['prioritario','Prioritário'],['acompanhar','A acompanhar'],['alternativa','Alternativa'],['proposta','Proposta planeada'],['contratado','Contratado'],['desisti','Desisti']];
const areaDeLugar=k=>areas[k==='GR-C'?0:/^DA?-/.test(k)?1:k.startsWith('PL')?3:2];
let alvosArea='',compArea='',alvosPos='',alvosLista='',alvosNome='',alvosIdade='',alvosTodos=false,alvosOrdem='valor';
const nomeLista=t=>t||'Lista sem nome',idadeA=(nasc,data)=>nasc&&data?+data.slice(0,4)-+nasc.slice(0,4)-(data.slice(5)<nasc.slice(5)?1:0):null;
// Um alvo tirado das listas do jogo leva o que o save diz agora; o preço, o estado e as notas são dele
function alvoAgora(x){const o=x.idJogador&&observados.find(y=>y.idJogador===x.idJogador);return o?{...x,o,idade:idadeA(o.nascimento,o.data)??x.idade,clube:o.clube||x.clube,salario:x.salario??valorNum(o.salario),valor:x.valor===valorNum(o.valor)?null:x.valor}:x} // até à 0.159 o preço vinha preenchido com o valor de base
const listasDe=x=>[x.lista,...(x.o||x).listas?.map(l=>nomeLista(l[0]))||[]].filter(Boolean);
const seguir=o=>{const p=[...posicoesDe(o.posicao)].filter(k=>Object.hasOwn(lugares,k));return guardarAlvo({id:'alvo-'+o.idJogador,tipo:'alvo',idJogador:o.idJogador,nome:separarNome(o.nome).nome,pos:p.includes(alvosPos)?alvosPos:p[0]||'M-C',idade:idadeA(o.nascimento,o.data),clube:o.clube||'',valor:null,salario:null,estado:'acompanhar',lista:'',nota:'',criado:ultimaData||''})};
const guardarAlvo=async x=>{await gravar([],[],[],[{...x,quando:Date.now()}]);await mostrar()};
async function editarAlvo(x){
  const campo=(t,k,m={})=>{const e=el('input',{value:m.type==='number'?x?.[k]??'':m.dinheiro?mostrarDinheiro(x?.[k]):x?.[k]||'',maxLength:60,...m.type?{type:m.type,min:14,max:50,inputMode:'numeric'}:{},placeholder:m.p||''});return[el('label',{},t,e),e]};
  const[l1,nome]=campo('Nome','nome'),[l2,idade]=campo('Idade','idade',{type:'number'}),[l3,clube]=campo('Clube','clube'),[l4,valor]=campo('Preço que esperas pagar','valor',{dinheiro:1,p:'Ex.: 12,5M'}),[l5,salario]=campo('Salário por semana','salario',{dinheiro:1,p:'Ex.: 50.000'}),[l6,lista]=campo('Lista (opcional)','lista',{p:'Ex.: Jovens, Verão'});
  const pos=el('select',{},...Object.keys(lugares).map(k=>new Option(chaves[k][0],k,k===(x?.pos||alvosPos),k===(x?.pos||alvosPos)))),estado=el('select',{},...estadosAlvo.map(([k,t])=>new Option(t,k,k===(x?.estado||'acompanhar'),k===(x?.estado||'acompanhar')))),nota=el('textarea',{value:x?.nota||'',maxLength:500});
  lista.setAttribute('list','listasAlvo');const falta=el('p',{className:'mau',role:'alert'}),caixa=el('div',{className:'form-alvo'},l1,el('div',{className:'campos-plano'},el('label',{},'Posição',pos),l2),l3,el('div',{className:'campos-plano'},l4,l5),el('div',{className:'campos-plano'},el('label',{},'Estado',estado),l6),el('label',{},'Notas',nota),el('datalist',{id:'listasAlvo'},...[...new Set(alvos.map(a=>a.lista).filter(Boolean))].map(t=>new Option(t))),falta);
  // o que se escreveu não se perde se faltar alguma coisa
  while(await perguntar(x?'Editar alvo':'Novo alvo','Guardar',caixa)){
    const v=lerDinheiro(valor.value),sal=lerDinheiro(salario.value),i=idade.value?Number(idade.value):null;
    const erro=!nome.value.trim()?'Falta o nome.':valor.value.trim()&&v===null?'Não percebi o preço. Escreve, por exemplo, 12,5M.':salario.value.trim()&&sal===null?'Não percebi o salário. Escreve, por exemplo, 50.000.':i!==null&&!(i>=14&&i<=50)?'A idade tem de estar entre 14 e 50.':'';
    if(erro){falta.textContent=erro;continue}
    return guardarAlvo({...x,id:x?.id||'alvo-'+Date.now().toString(36)+Math.random().toString(36).slice(2),tipo:'alvo',nome:nome.value.trim(),pos:pos.value,idade:i,clube:clube.value.trim(),valor:v,salario:sal,estado:estado.value,lista:lista.value.trim(),nota:nota.value.trim(),criado:x?.criado||ultimaData||''});
  }
}
async function alvoNoSimulador(x){
  let c=cenarios.find(y=>y.id===planoAberto)||cenarios[0];
  if(!c){c={id:'cenario-'+Date.now().toString(36)+Math.random().toString(36).slice(2),tipo:'cenario',nome:'Plano 1',volta:100,saidas:[],entradas:[],renovacoes:[]}}
  if(!c.entradas.some(y=>simples(y.nome)===simples(x.nome)))await gravar([],[],[],[{...c,entradas:[...c.entradas,{nome:x.nome,pos:x.pos,valor:x.valor??null,salario:x.salario??null,...x.idade?{idade:x.idade}:{}}],quando:Date.now()}]);
  planoAberto=c.id;location.hash='#simulador';await mostrar();
}
const comparaAbertos=new Set();
// Os atributos de quem é de fora só aparecem a quem disser que o seu jogo os mostra todos
const atributosDe=o=>defs.tudoVisivel&&o?.atributos&&Object.keys(o.atributos).length?o.atributos:null;
const mediaEssenciais=(a,pos)=>{const l=lista(chaves[pos]?.[1]||'').filter(Boolean),v=l.map(k=>Number(a?.[k])).filter(Boolean);return l.length&&v.length===l.length?v.reduce((x,y)=>x+y)/v.length:null};
// colunas: [nome, atributos]; primeiro os essenciais da posição, depois os desejáveis e o resto
function tabelaAtributos(cols,pos){
  const[,essenciais='',desejaveis='']=chaves[pos]||[],a=lista(essenciais).filter(Boolean),b=lista(desejaveis).filter(k=>k&&!a.includes(k)),resto=gruposPara(chaves[pos]?.[0]||'').flatMap(g=>g[1].map(x=>x[0])).filter(k=>!a.includes(k)&&!b.includes(k));
  const linha=k=>{const v=cols.map(c=>Number(c[1][k])||null),m=Math.max(...v),unico=cols.length>1&&!comportamentos.has(k)&&new Set(v.filter(Boolean)).size>1;return el('tr',{},el('th',{scope:'row',textContent:nomes[k]||k}),...v.map(n=>el('td',{className:unico&&n===m?'verde':'',textContent:n??'-'})))};
  const bloco=(t,l)=>l.length?[[el('tr',{},el('th',{colSpan:cols.length+1,textContent:t})),...l.map(linha)]]:[],medias=cols.map(c=>mediaEssenciais(c[1],pos));
  return el('div',{className:'rolar'},tabela('stats grande-tab',el('tr',{},el('th',{textContent:'Atributo'}),...cols.map(c=>el('th',{textContent:c[0]}))),
    ...(medias.some(x=>x!==null)?[[el('tr',{},el('th',{scope:'row',textContent:'Média dos essenciais'}),...medias.map(m=>el('td',{textContent:virgula(m)})))]]:[]),...bloco('Essenciais',a),...bloco('Desejáveis',b),...bloco('Outros',resto)));
}
// O alvo ao lado de quem faz bem a posição e dos outros alvos para o mesmo lugar: só números públicos, sem atributos
function compararAlvo(x,outros){
  const meus=plantelAtual().map(j=>avaliar(j,{pos:x.pos})).filter(a=>a?.grau===2).sort((a,b)=>pesoDe(b)-pesoDe(a)).slice(0,5).map(a=>a.j);
  const data=d=>[d?dataCurta(d):'-',d?valorOrd(d):null],num=(v,t)=>[v==null?'-':t(v),v],nota=j=>valorRank(metrica.nota,j.campos);
  const doAlvo=y=>({nome:y===x?el('strong',{textContent:y.nome}):y.nome,ordem:y.nome,sub:y===x?'Este alvo':'Outro alvo',cels:[num(y.idade||null,String),y.valor==null&&y.o?.valor?['base '+valorCurto(y.o.valor),valorNum(y.o.valor)]:num(y.valor,milhoes),num(y.salario,euros),data(y.o?.expira&&dataPt(y.o.expira)),['-',null]]});
  const linhas=[doAlvo(x),...meus.map(j=>({nome:ligacao(j),ordem:nomeDe(j),sub:[equipaDe(j).g==='Loans'?'Emprestado':nomeGrupo(equipaDe(j).g),estadosPlano.find(e=>e[0]===planoDe(j.id).estado)?.[1]].filter(Boolean).join(' · '),cels:[num(nEst(j.campos.Idade)||null,String),num(valorNum(j.campos['Valor Estimado']),milhoes),num(salarioDe(j),euros),data(expiraDe(j)),num(nota(j),dec)]})),
    ...outros.filter(y=>y.id!==x.id&&y.pos===x.pos&&!['desisti','contratado'].includes(y.estado)).map(doAlvo)];
  const t=ordenavel(tabela('stats grande-tab',el('tr',{},...['Jogador','Idade','Valor','Por semana','Contrato','Nota'].map(c=>el('th',{textContent:c}))),linhas.map(l=>{
    const n=el('th',{scope:'row'},l.nome,el('small',{textContent:l.sub}));n.dataset.v=l.ordem;return el('tr',{},n,...l.cels.map(([a,b])=>cel(a,b)))})));
  const meu=j=>[curtoNome(j),j.campos],comA=atributosDe(x.o)&&[[x.nome,x.o.atributos],...meus.filter(j=>mediaEssenciais(j.campos,x.pos)!==null).slice(0,3).map(meu)];
  const d=el('details',{open:comparaAbertos.has(x.id)},el('summary',{textContent:'Comparar com os teus'}),el('div',{className:'rolar'},t),comA&&tabelaAtributos(comA,x.pos),
    el('small',{textContent:`${chaves[x.pos][0]}: ${meus.length?'os teus que fazem bem a posição':'não tens ninguém que faça bem a posição'}${linhas.length>meus.length+1?' e os outros alvos para o mesmo lugar':''}. Valor do alvo: o preço que escreveste ou, sem ele, o valor de base do save, que costuma ser menos do que o clube pede. Salário e contrato vêm do save quando lá estão. A nota é a da época.`}));
  d.ontoggle=()=>comparaAbertos[d.open?'add':'delete'](x.id);return d;
}
// Os atributos dos jogadores de fora só aparecem a quem já os vê no jogo
function definirAtributos(){
  $('defAtributos').replaceChildren(el('h2',{textContent:'Atributos dos jogadores de fora'}),vazio('O save traz os atributos completos. Mostra-os só se o teu jogo já tos mostra todos, sem intervalos nem espaços em branco: senão ficas a saber mais do que o treinador sabe.'),
    defs.tudoVisivel?el('button',{type:'button',className:'sec',textContent:'Esconder os atributos dos jogadores de fora',onclick:()=>guardarDefs({tudoVisivel:false})}):el('button',{type:'button',textContent:'O meu jogo mostra tudo',onclick:()=>guardarDefs({tudoVisivel:true})}));
}
// As estrelas estimadas vêm de números escondidos do save: só aparecem a quem as pedir
function definirNomes(){
  const marca=el('input',{type:'checkbox',checked:!defs.nomesFM});
  marca.onchange=()=>guardarDefs({nomesFM:!marca.checked});
  $('defNomes').replaceChildren(el('h2',{textContent:'Nomes dos jogadores'}),el('label',{className:'linha-marca'},marca,'Tirar as alcunhas dos nomes'),vazio('Mostra "Tom Moro" em vez de "Tom Moro-2" ou "Tom Moro-SUB-9". Se dois jogadores ficassem com o mesmo nome, ficam os dois completos.'));
}
function definirEstrelas(){
  $('defEstrelas').replaceChildren(el('h2',{textContent:'Estrelas estimadas'}),vazio('O Sync pode estimar as estrelas de capacidade, potencial e reputação. A conta usa a capacidade e o potencial escondidos no save, por isso pode revelar o que os teus olheiros e treinadores ainda não sabem. É aproximada, sobretudo no potencial, e aparece sempre com ≈. As estrelas que puseste à mão ficam sempre à vista.'),
    defs.estrelasEstimadas?el('button',{type:'button',className:'sec',textContent:'Esconder as estrelas estimadas',onclick:()=>guardarDefs({estrelasEstimadas:false})}):el('button',{type:'button',textContent:'Mostrar as estrelas estimadas',onclick:()=>guardarDefs({estrelasEstimadas:true})}));
}
function paginaAlvos(){$('vAlvos').replaceChildren(...conteudoAlvos())}
function conteudoAlvos(){
  const novo=el('button',{type:'button',textContent:'Novo alvo',onclick:()=>editarAlvo()}),meus_=alvos.map(alvoAgora),seguidos=new Set(alvos.map(x=>x.idJogador).filter(Boolean)),livres=observados.filter(o=>!seguidos.has(o.idJogador));
  if(!meus_.length&&!livres.length)return[el('section',{},el('h2',{textContent:'Alvos'}),vazio('Escreve aqui quem queres contratar, com o preço e o salário que esperas. Com o FM HUB Sync, as tuas listas preferenciais do FM também aparecem aqui.'),novo)];
  const onde=x=>x.o||x.posicao?new Set([x.pos,...posicoesDe((x.o||x).posicao)]):new Set([x.pos]),tudo=[...meus_,...livres],listas=[...new Set(tudo.flatMap(listasDe))].sort((a,b)=>a.localeCompare(b,'pt')),posicoes=Object.keys(lugares).filter(k=>tudo.some(x=>onde(x).has(k)));
  if(!listas.includes(alvosLista))alvosLista='';if(!posicoes.includes(alvosPos))alvosPos='';
  const anos=x=>x.listas?idadeA(x.nascimento,x.data):x.idade,passa=x=>(!alvosArea||[...onde(x)].some(k=>k&&areaDeLugar(k)===alvosArea))&&(!alvosPos||onde(x).has(alvosPos))&&(!alvosLista||listasDe(x).includes(alvosLista))&&simples([x.nome,(x.o||x).clube].join(' ')).includes(simples(alvosNome))&&(!alvosIdade||anos(x)!=null&&anos(x)<=+alvosIdade);
  const filtro=(rotulo,itens,v,f)=>{const s=el('select',{},...itens.map(([k,t])=>new Option(t,k,k===v,k===v)));s.onchange=()=>{f(s.value);pintar()};return el('label',{},rotulo,s)};
  const gente=plantelAtual(),noPlantel=x=>x.idJogador?jogadores.get(x.idJogador)&&gente.find(j=>j.id===x.idJogador):gente.find(j=>simples(separarNome(nomeDe(j)).nome)===simples(x.nome));
  const doSave_=o=>[valorNum(o.valor)>0&&'Valor de base '+valorCurto(o.valor),valorNum(o.salario)>0&&euros(valorNum(o.salario))+' por semana',o.expira&&'contrato até '+dataCurta(dataPt(o.expira))].filter(Boolean).join(' · ');
  const cartao=x=>{
    const meus=gente.filter(j=>equipaDe(j).g==='Equipa A').map(j=>avaliar(j,{pos:x.pos})).filter(a=>a?.grau===2).sort((a,b)=>pesoDe(b)-pesoDe(a)).slice(0,3),ja=x.estado!=='contratado'&&noPlantel(x);
    const estado=el('select',{ariaLabel:'Estado de '+x.nome},...estadosAlvo.map(([k,t])=>new Option(t,k,k===x.estado,k===x.estado))),cru=alvos.find(y=>y.id===x.id);estado.onchange=()=>guardarAlvo({...cru,estado:estado.value});
    const b=(t,ic,f)=>el('button',{type:'button',className:'icone',title:t,ariaLabel:`${t} ${x.nome}`,onclick:f},icone(ic));
    return el('li',{className:'item-plano'},el('div',{className:'entre'},el('span',{className:'quem'},el('strong',{textContent:x.nome}),el('small',{textContent:[chaves[x.pos][0],x.idade&&x.idade+' anos',x.clube,...listasDe(x)].filter(Boolean).join(' · ')}),el('small',{textContent:[x.valor!=null&&milhoes(x.valor),x.salario!=null&&inteiro(x.salario)+' por semana'].filter(Boolean).join(' · ')||'Preço e salário por saber'}),x.o&&el('small',{textContent:`No save de ${diaCurto(x.o.data)}: ${doSave_(x.o)||'sem valor nem contrato'}`})),b('Editar','lapis',()=>editarAlvo(cru)),b('Apagar','lixo',async()=>{if(await perguntar(x.o?`Deixar de acompanhar ${x.nome}? Continua na tua lista do FM.`:`Apagar o alvo ${x.nome}?`,'Apagar'))guardarAlvo({id:x.id,tipo:'alvo',nome:x.nome,apagado:true})})),
      x.nota&&el('p',{className:'pe-grupo',textContent:x.nota}),x.idJogador&&observados.length>0&&!x.o&&el('small',{textContent:'Já não está nas tuas listas do FM.'}),ja&&el('p',{className:'aviso-data'},x.idJogador?'Já está no plantel: ':'Há um jogador com este nome no plantel: ',ligacao(ja),x.idJogador?'. Muda o estado para Contratado.':'. Se é ele, muda o estado para Contratado.'),
      el('small',{},meus.length?'Tens em '+chaves[x.pos][0]+': ':'Não tens ninguém na Equipa A que faça bem esta posição.',...meus.flatMap((a,i)=>[i?', ':'',ligacao(a.j),[a.j.campos.Idade&&` ${a.j.campos.Idade} anos`,a.valor&&' '+valorCurto(a.j.campos['Valor Estimado'])].filter(Boolean).join(',')]).filter(Boolean)),
      compararAlvo(x,meus_),
      el('div',{className:'campos-plano'},estado,el('button',{type:'button',className:'sec',textContent:'No Simulador',onclick:()=>alvoNoSimulador(x)})));
  };
  const lugarDe=o=>alvosPos||Object.keys(lugares).find(k=>posicoesDe(o.posicao).has(k)),nota=o=>mediaEssenciais(atributosDe(o),lugarDe(o));
  // a tabela só se faz quando se abre: são centenas de jogadores
  const verAtributos=o=>{const k=lugarDe(o),m=nota(o),d=el('details',{},el('summary',{textContent:m===null?'Ver atributos':`Essenciais em ${chaves[k][0]}: ${virgula(m)}`}));d.ontoggle=()=>{if(d.open&&!d.children[1])d.append(tabelaAtributos([[separarNome(o.nome).nome,o.atributos]],k))};return d};
  const linhaObs=o=>{const ja=noPlantel(o),foi=!ja&&sairam.has(o.idJogador),n=separarNome(o.nome).nome;
    return el('li',{},el('span',{className:'quem'},ja?ligacao(ja):el('strong',{textContent:n}),el('small',{textContent:[o.posicao,idadeA(o.nascimento,o.data)+' anos',o.clube,o.nac&&(paises[o.nac]?.[0]||o.nac)].filter(Boolean).join(' · ')}),el('small',{textContent:doSave_(o)}),atributosDe(o)&&verAtributos(o),(ja||foi)&&el('small',{textContent:ja?'Já está no plantel':'Já jogou no clube'})),!ja&&el('button',{type:'button',className:'sec',textContent:'Acompanhar',ariaLabel:'Acompanhar '+n,onclick:()=>seguir(o)}))};
  const temAtributos=observados.some(o=>o.atributos&&Object.keys(o.atributos).length),temOlheiros=observados.some(o=>o.listas.some(l=>/^Olheiros/.test(l[0]))),res=el('div'),pintar=()=>{
    const l=meus_.filter(passa),o=livres.filter(passa).sort((a,b)=>!!noPlantel(a)-!!noPlantel(b)||(alvosOrdem==='atributos'&&defs.tudoVisivel?(nota(b)||0)-(nota(a)||0):0)||(valorNum(b.valor)||0)-(valorNum(a.valor)||0)||a.nome.localeCompare(b.nome,'pt')),ver=alvosTodos?o:o.slice(0,20);
    res.replaceChildren(...estadosAlvo.map(([k,t])=>{const g=l.filter(x=>(x.estado||'acompanhar')===k);return g.length>0&&el('section',{},el('h2',{textContent:`${t} (${g.length})`}),el('ul',{className:'lista-plano'},...g.map(cartao)))}).filter(Boolean),
      ...o.length?[el('section',{className:'listas-fm'},el('h2',{textContent:`${temOlheiros?'Das tuas listas e dos teus olheiros':'Das tuas listas do FM'} (${o.length})`}),el('small',{textContent:`Lidas do save de ${diaCurto(observados[0].data)}, ${alvosOrdem==='atributos'&&defs.tudoVisivel?'pela média dos atributos essenciais'+(alvosPos?' em '+chaves[alvosPos][0]:' na primeira posição de cada um'):'do valor mais alto para o mais baixo'}. O valor de base é o que o save guarda: o preço no jogo costuma ser maior.${temOlheiros?' «Olheiros» é quem os olheiros desse foco já observaram, mesmo noutro trabalho: por isso podes ver idades ou posições fora do foco.':''}`}),el('ul',{className:'mov'},...ver.map(linhaObs)),o.length>ver.length&&el('button',{type:'button',className:'sec',textContent:`Ver os ${o.length}`,onclick:()=>{alvosTodos=true;pintar()}}))]:[],
      ...!l.length&&!o.length?[el('section',{},vazio('Ninguém com estes filtros.'))]:[]);
  };
  const nome=el('input',{type:'search',value:alvosNome,placeholder:'Nome ou clube',ariaLabel:'Pesquisar alvos'}),idade=el('input',{type:'number',min:14,max:50,inputMode:'numeric',value:alvosIdade,placeholder:'Ex.: 23'});
  nome.oninput=()=>{alvosNome=nome.value;pintar()};idade.oninput=()=>{alvosIdade=idade.value;pintar()};pintar();
  return[el('section',{},el('h2',{textContent:`Alvos (${alvos.length})`}),novo,el('div',{className:'barra-p'},tudo.length>1&&nome,tudo.length>1&&(()=>{const c=el('div'),ver=()=>c.replaceChildren(chipsArea(alvosArea,a=>{alvosArea=a;ver();pintar()}));ver();return c})()),(posicoes.length>1||listas.length>0||livres.length>0)&&el('div',{className:'campos-plano'},posicoes.length>1&&filtro('Posição',[['','Todas'],...posicoes.map(k=>[k,chaves[k][0]])],alvosPos,v=>{alvosPos=v}),listas.length>0&&filtro('Lista',[['','Todas'],...listas.map(k=>[k,k])],alvosLista,v=>{alvosLista=v}),livres.length>0&&el('label',{},'Idade até',idade),defs.tudoVisivel&&temAtributos&&filtro('Ordenar por',[['valor','Valor de base'],['atributos','Atributos essenciais']],alvosOrdem,v=>{alvosOrdem=v}))),
    ...temAtributos&&!defs.tudoVisivel?[el('section',{},vazio('O save traz os atributos dos jogadores de fora, mas estão escondidos.'),el('a',{className:'botao sec',href:'#definicoes',textContent:'Escolher em Definições'}))]:[],res];
}

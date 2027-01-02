/* ---------- Atributos ---------- */
const grupos=[
  ['Técnicos','Cab:Cabeceamento|Cnt:Cantos|Cruz:Cruzamentos|Des:Desarme|Fnl:Finalização|Fnt:Finta|LnçL:Lançamentos longos|Liv:Livres|Mar:Marcação|Pas:Passe|Pen:Penáltis|Pri:Primeiro toque|Rem Lo:Remates de longe|Téc:Técnica'],
  ['Mentais','Agr:Agressividade|Ant:Antecipação|Bra:Bravura|Cmp:Compostura|Cnc:Concentração|Decis:Decisões|Det:Determinação|Imp:Imprevisibilidade|In Tr:Índice de trabalho|Lid:Liderança|Pos:Posicionamento|SB:Sem bola|Tr Eq:Trabalho de equipa|Vis:Visão de jogo'],
  ['Físicos','Acl:Aceleração|Agi:Agilidade|AF:Aptidão física|Eql:Equilíbrio|For:Força|Imp#2:Impulsão|Res:Resistência|Vel:Velocidade'],
  ['Guarda-redes','Aer:Alcance aéreo|Cmd:Comando de área|Com:Comunicação|Exc:Excentricidade|Jg Mãos:Jogo de mãos|Lan:Lançamentos|Pont:Pontapé|Ref:Reflexos|Soc:Tendência para socar|TSB:Tendência para sair da baliza|1x1:Um para um']
].map(([nome,l])=>[nome,l.split('|').map(x=>x.split(':'))]);
const nomes=Object.fromEntries(grupos.flatMap(g=>g[1]));
// O que interessa a cada um: jogadores de campo sem os de baliza; guarda-redes sem os de campo. Sem posição conhecida, todos.
const semUsoGR=['Cab','Cnt','Cruz','Des','Fnl','Fnt','LnçL','Liv','Mar','Pen','Rem Lo','SB'];
const gruposGR=[grupos[3],...grupos.slice(0,3)].map(([t,l])=>[t,l.filter(x=>!semUsoGR.includes(x[0]))]);
const gruposPara=p=>{const s=setoresDe(p);return s.has('GR')?gruposGR:s.size?grupos.slice(0,3):grupos};

// Dizem como o jogador se comporta, não se é melhor: sem cor, sem lugar e sem vencedor
const comportamentos=new Set(['Exc','Soc','TSB']);
const gruposFechados=new Set(); // grupos recolhidos no perfil

/* ---------- Posições e valor ---------- */
const setores={GR:'GR',D:'Defesas',DA:'Defesas',MD:'Médios',M:'Médios',MO:'Médios',PL:'Avançados'};
// "D/DA (DE), M (D)" -> Defesas e Médios
const setoresDe=p=>new Set((p||'').replace(/\([^)]*\)/g,'').split(/[,\/]/).map(x=>setores[x.trim()]).filter(Boolean));
// A moeda da carreira: "€" sem mais nada; o Sync diz "£" a quem joga em libras, e traz a taxa do save
let simbolo='€',eurosPorLibra=null;
function moedaDe(m){simbolo=m?.simbolo==='£'?'£':'€';eurosPorLibra=m?.euros_por_libra||null}
// para os títulos fixos, escritos em euros
const naMoeda=t=>t.replace(/€/g,simbolo);
// "37M € - 41M €" -> 39000000 (média; M = milhões, m = milhares). "8.5M" é 8,5 milhões; em "10.000" o ponto separa milhares.
// Um valor guardado na outra moeda passa para a da carreira, para as somas e comparações não misturarem as duas
function valorNum(v){
  const outra=eurosPorLibra&&(v||'').includes(simbolo==='£'?'€':'£'),taxa=!outra?1:simbolo==='£'?1/eurosPorLibra:eurosPorLibra;
  const n=[...(v||'').matchAll(/([\d.,]+)\s*(mM|M|m)?/g)]
    .map(([,x,u])=>parseFloat((u&&/^\d+\.\d{1,2}$/.test(x)?x:x.replace(/\./g,'')).replace(',','.'))*({mM:1e9,M:1e6,m:1e3}[u]||1));
  return n.length?n.reduce((a,b)=>a+b)/n.length*taxa:null;
}

/* ---------- Ecrã ---------- */
function el(tag,props={},...filhos){
  const e=Object.assign(document.createElement(tag),props);
  e.append(...filhos.filter(Boolean));return e;
}
const linha=(esq,dir)=>el('li',{},el('span',{textContent:esq}),el('small',{textContent:dir}));
const nomeFM=j=>j.campos.Jogador||j.id;
// Sem as alcunhas (o normal) ou tal como está no FM, conforme a escolha em Definições
const nomeDe=j=>{const n=nomeFM(j);if(defs.nomesFM)return n;const x=separarNome(n).nome;return nomesIguais.has(x)?n:x};
/* O sufixo de gestão ("-7", "-SUB-6", " 23", "-u19", "Loan") mostra-se em etiquetas, tal como foi escrito.
   É só apresentação: o nome importado não muda, e a pesquisa e as ligações continuam a usá-lo inteiro */
const sufixos=[[/[\s-]+sub[\s-]*(\d+)$/i,m=>'SUB '+m[1]],[/[\s-]+u-?(\d\d)$/i,m=>'U-'+m[1]],[/-(\d+)$/,m=>'#'+m[1]],[/\s23$/,()=>'U-23'],[/[\s-]+loan$/i,()=>'Loan'],[/\s*\(\s*(loan[^()]*?)\s*\)$/i,m=>m[1]],[/\s*\(\s*b\s*-?\s*(\d+)\s*\)$/i,m=>'B-'+m[1]],[/\s*(€+)$/,m=>m[1]]];
function separarNome(n){
  const tags=[];
  for(let i=0;i<sufixos.length;i++){const m=n.match(sufixos[i][0]);if(m&&m.index>0){tags.unshift(sufixos[i][1](m));n=n.slice(0,m.index);i=-1}}
  return{nome:n,tags};
}
let nomesIguais=new Set(); // sem o sufixo ficariam dois com o mesmo nome: esses mostram-se inteiros
const curtoNome=j=>nomeDe(j);
// Com as alcunhas à vista, o nome já as traz: não há etiquetas à parte
const etiquetas=()=>[];
function retrato(j,foto,classe=''){
  // o círculo de um jogador do clube abre a ficha, como o nome
  const abre=x=>{if(j.id&&pessoa(j.id))x.dataset.j=j.id;return x};
  if(foto)return abre(el('img',{className:'retrato '+classe,src:foto.dados,alt:''}));
  const iniciais=separarNome(nomeFM(j)).nome.split(/[\s.\-]+/).filter(p=>/^\p{L}/u.test(p)).slice(0,2).map(p=>p[0]).join('').toUpperCase();
  return abre(el('span',{className:'retrato '+classe+(j.id?' sem-foto':''),textContent:iniciais||'?',ariaHidden:'true'}));
}

// O emblema de outro clube, no canto da cara. Sem imagem dele, fica só a cara
function comEmblemaDe(cara,clube){
  const f=clube&&fotos.get(clube===clubeBase?idEmblema:'#e|'+clube);
  return f?el('span',{className:'com-emblema'},cara,el('img',{className:'emblema-c',src:f.dados,alt:''})):cara;
}

let retiradas=new Map(),seguidos=new Map(),jogadores=new Map(),historias=new Map(),fotos=new Map(),notas=new Map(),historia=[],mercado=[],contas=[],tacticas=[],pesquisas=[],alvos=[],observados=[],cenarios=[],decisoes=[],defs={},prints=new Map(),printsTodos=[],ultimaData,setor='',soJovens=false,escolhidos=[];

// Quem já saiu do clube, lido do save: "sairam" são os registos, "antigos" quem deles não está nos jogadores
let sairam=new Map(),antigos=new Map();
// Classificações e troféus que o Sync leu do save
const doSave=x=>/^[ep]\|/.test(x.id),taticaDoSave=x=>x.id.startsWith('s|');let noSave=[],leituraPalmares=null,historialClube=null,ligaAtual=null,calendarioAtual=null;
const pessoa=id=>jogadores.get(id)||antigos.get(id),deSempre=()=>[...jogadores.values(),...antigos.values()];
const lojas_=['registos','fotos','notas','historia','prints'];
const lerTudo=async(ler=todos)=>Object.fromEntries(await Promise.all(lojas_.map(async l=>[l,await ler(l)])));
/* Um registo estragado não pode fechar a app inteira. Só quando um ecrã falha é que se procura o culpado, entre os que não têm
   o formato de uma cópia: esse fica de lado, sem se apagar, e o resto aparece. Um formato estranho que não faz mal a nada continua à vista. */
const estragadosFora=new Set(),chaveRegisto=(loja,x)=>[loja,x?.id,x?.data].join('|');
let aExperimentar=false,aMostrar=false;
async function mostrar(){
  const tudo=await lerTudo(guardados),sem=fora=>Object.fromEntries(lojas_.map(l=>[l,tudo[l].filter(x=>!fora.has(chaveRegisto(l,x)))]));
  const abre=fora=>{aExperimentar=true;try{pintarTudo(sem(fora));return true}catch{return false}finally{aExperimentar=false}};
  if(!abre(estragadosFora)){
    const suspeitos=Object.entries(separarEstragados(sem(estragadosFora)).fora).flatMap(([l,r])=>r.map(x=>chaveRegisto(l,x))),fora=new Set([...estragadosFora,...suspeitos]);
    // junta-os de volta às metades, até sobrar só quem faz falhar
    const testar=l=>{
      for(const k of l)fora.delete(k);
      if(abre(fora))return;
      for(const k of l)fora.add(k);
      if(l.length===1)return estragadosFora.add(l[0]);
      testar(l.slice(0,l.length>>1));testar(l.slice(l.length>>1));
    };
    if(suspeitos.length&&abre(fora))testar(suspeitos);
    aMostrar=true;try{pintarTudo(sem(estragadosFora))}finally{aMostrar=false}
  }
  const faixa=$('estragados'),n=estragadosFora.size;faixa.hidden=!n;
  faixa.firstChild.textContent=n===1?'1 registo está estragado e ficou de lado.':`${n} registos estão estragados e ficaram de lado.`;
  if(n&&document.body.dataset.vista==='hoje')caberCapa(); // com mais uma faixa, a capa volta a medir-se
}
function pintarTudo({registos,fotos:f,notas:n,historia:ht,prints:pr}){
  prints=new Map();printsTodos=pr;
  for(const x of pr.sort((a,b)=>a.data.localeCompare(b.data)))prints.set(x.id,juntarPrint(prints.get(x.id)||{},x));
  // antes de tudo o resto: as estrelas estimadas só entram se o utilizador as quiser
  defs=ht.find(x=>x.tipo==='definicoes')||{};
  moedaDe(defs.carreira?.moeda);
  if(defs.estrelasEstimadas!==false)for(const[id,p]of prints)prints.set(id,comEstimativa(p));
  // o que se registou à mão vale mais do que o mesmo lido do save
  const mesmoRegisto=x=>[x.tipo,x.epoca,simples(x.nome)].join('|'),aMao=new Set(ht.filter(x=>!x.apagado&&!doSave(x)).map(x=>['epoca','trofeu'].includes(x.tipo)&&mesmoRegisto(x)));
  historia=ht.filter(x=>!x.apagado&&['epoca','trofeu'].includes(x.tipo)&&!(doSave(x)&&aMao.has(mesmoRegisto(x))));
  leituraPalmares=ht.find(x=>x.tipo==='palmares'&&!x.apagado)||null;
  historialClube=ht.find(x=>x.tipo==='historial'&&!x.apagado)||null;
  ligaAtual=ht.find(x=>x.tipo==='liga'&&!x.apagado)||null;
  calendarioAtual=ht.find(x=>x.tipo==='calendario'&&!x.apagado)||null;
  finais=ht.filter(x=>x.tipo==='final'&&!x.apagado);
  mercado=ht.filter(x=>x.tipo==='transferencia').sort((a,b)=>b.data.localeCompare(a.data));
  // as tácticas do save vêm todas com a hora dele; uma feita na app com o mesmo nome vale mais
  {const l=ht.filter(x=>!x.apagado&&x.tipo==='tactica'),minhas=l.filter(x=>!taticaDoSave(x)),dele=l.filter(taticaDoSave),hora=Math.max(...dele.map(x=>x.quando||0)),temPrincipal=minhas.some(x=>x.principal);
    noSave=dele.filter(x=>(x.quando||0)===hora);
    tacticas=[...minhas,...noSave.filter(x=>!minhas.some(y=>simples(y.nome)===simples(x.nome))).map(x=>temPrincipal?{...x,principal:false}:x)]}
  tacticas.sort((a,b)=>!!b.principal-!!a.principal||a.nome.localeCompare(b.nome,'pt'));
  decisoes=ht.filter(x=>!x.apagado&&x.tipo==='decisao').sort((a,b)=>(a.prazo||'9').localeCompare(b.prazo||'9')||a.criada.localeCompare(b.criada));
  alvos=ht.filter(x=>!x.apagado&&x.tipo==='alvo').sort((a,b)=>a.nome.localeCompare(b.nome,'pt'));
  // quem sai de uma lista no jogo sai daqui: só contam os do save mais recente
  {const l=ht.filter(x=>x.tipo==='observado'),hora=Math.max(...l.map(x=>x.quando||0));observados=l.filter(x=>(x.quando||0)===hora)}
  cenarios=ht.filter(x=>!x.apagado&&x.tipo==='cenario').sort((a,b)=>a.nome.localeCompare(b.nome,'pt',{numeric:true}));
  pesquisas=ht.filter(x=>!x.apagado&&x.tipo==='pesquisa').sort((a,b)=>a.nome.localeCompare(b.nome,'pt'));
  seguidos=new Map(ht.filter(x=>x.tipo==='gloria').map(x=>[x.idJogador,x.estado]));
  contas=ht.filter(x=>x.tipo==='financas').sort((a,b)=>a.data.localeCompare(b.data));
  jogadores=atuais(registos);
  sairam=new Map(ht.filter(x=>x.tipo==='antigo').map(x=>[x.idJogador,x]));
  retiradas=new Map(ht.filter(x=>x.tipo==='retirada').map(x=>[x.idJogador,x.data]));
  antigos=new Map([...sairam.values()].filter(x=>!jogadores.has(x.idJogador)).map(x=>[x.idJogador,{id:x.idJogador,antigo:true,ultima:'',campos:{Jogador:x.nome,...x.nascimento?{'Data Nasc.':dataPt(x.nascimento)}:{},Nac:x.nac||'','Posição':x.posicao,Clube:x.clube||''}}]));
  {const vistos=new Set();nomesIguais=new Set();for(const j of jogadores.values()){const n=separarNome(nomeFM(j)).nome;(vistos.has(n)?nomesIguais:vistos).add(n)}}
  historias=new Map();
  for(const x of [...registos].sort((a,b)=>a.data.localeCompare(b.data)))
    (historias.get(x.id)||historias.set(x.id,[]).get(x.id)).push(x);
  fotos=new Map(f.filter(x=>x.dados).map(x=>[x.id,x]));
  notas=new Map(n.map(x=>[x.id,x]));
  pintarDev();
  const porData={};
  for(const r of registos)porData[r.data]=(porData[r.data]||0)+1;
  const datas=Object.keys(porData).sort().reverse();
  ultimaData=datas[0];lerEscaloes();
  $('estado').textContent=datas.length||ht.length||pr.length?'':'Ainda não há dados guardados.';
  $('dataJogo').textContent=datas.length?dataPt(datas[0]):'';$('busca').hidden=!jogadores.size;
  const clubes={};
  for(const j of jogadores.values())if(j.campos.Clube&&j.campos.Clube!=='VIZ')clubes[j.campos.Clube]=(clubes[j.campos.Clube]||0)+1;
  clubeBase=Object.keys(clubes).sort((a,b)=>clubes[b]-clubes[a])[0]||'';
  esquecerContas();indices.clear();maxValor=Math.max(0,...plantelAtual().map(j=>valorNum(j.campos['Valor Estimado'])||0));
  anotarCarreira();mostrarCarreiras();mostrarAnular();contarAlertas();contarStamps();contarConquistas(ht.find(x=>x.id==='conquistas'));inicio();modoDinamico();
  mostrarLembrete(registos.length+ht.length+pr.length);
  const caixa=(t,v)=>el('div',{className:'kpi'},el('small',{textContent:t}),el('b',{textContent:v}));
  $('estadoDados').replaceChildren(el('h2',{textContent:'Guardado neste aparelho'}),datas.length||prints.size||ht.length?el('div',{className:'kpis'},
    caixa('Jogadores',milhar(jogadores.size)),caixa('Última importação',datas.length?diaCurto(datas[0]):'—'),caixa('Fotografias',milhar([...fotos.keys()].filter(k=>k[0]!=='#').length)),caixa('Com dados do perfil',milhar(prints.size)))
    :vazio('Ainda não há dados. Recebe-os do PC, importa uma exportação do FM ou repõe uma cópia de segurança.'));
  // de quando é cada tipo de dados, em todo o plantel
  const ultimaCom=t=>{const d=registos.filter(t).map(r=>r.data).sort().at(-1);return d&&[diaCurto(d),registos.filter(r=>r.data===d&&t(r)).length]};
  const tipos=[['Valores e contratos',ultimaCom(r=>r.campos['Valor Estimado']||r.campos.Expira)],['Atributos',ultimaCom(temAtrib)],['Estatísticas',ultimaCom(r=>r.campos.Jogos!==undefined)],
    ['Perfis',pr.length&&[diaCurto(pr.map(x=>x.data).sort().at(-1)),prints.size]],['Finanças',contas.length&&[diaCurto(contas.at(-1).data)]]].filter(x=>x[1]);
  if(tipos.length)$('estadoDados').append(el('div',{className:'sub',textContent:'De quando são os dados'}),el('ul',{},...tipos.map(([t,[d,n]])=>linha(t,d+(n?` · ${nJogadores(n)}`:'')))));
  const plantel=plantelAtual();
  if(plantel.length)$('estadoDados').append(el('div',{className:'sub',textContent:'O que se sabe do plantel'}),el('ul',{},...[['Valor estimado','valor'],['Salário','salario'],['Fim de contrato','contrato']].map(([t,k])=>{
    const c=coberturaDados(plantel,k);
    if(!c.faltam.length)return linha(t,c.n<c.de?notaCobertura(c):[`${c.n} de ${c.de}`,notaCobertura(c)].filter(Boolean).join(' · '));
    // a linha toda abre a lista de quem falta
    return el('li',{className:'quem-falta'},el('details',{className:'def-mais'},el('summary',{},el('span',{textContent:t}),el('small',{textContent:c.n<c.de?notaCobertura(c):[`${c.n} de ${c.de}`,notaCobertura(c)].filter(Boolean).join(' · ')})),
      el('small',{textContent:k==='valor'?c.faltam.map(curtoNome).join(', '):porMotivo(c.faltam)})));
  })));
  mostrarAparelho();
  // sem dados ainda, os passos do Sync ficam à vista
  if(!registos.length&&$('ajudaSync'))$('ajudaSync').open=true;
  $('msgHistorico').textContent='';
  $('historico').replaceChildren(...datas.map(d=>{
    const b=el('button',{type:'button',className:'sec',textContent:'Corrigir',ariaLabel:'Corrigir a importação de '+diaCurto(d)}),est=estranheza(d,registos.filter(r=>r.data===d),datas.filter(x=>x!==d));
    b.onclick=()=>corrigirImportacao(d);
    return el('li',{className:'importacao'},el('div',{},diaCurto(d),el('small',{textContent:nJogadores(porData[d])}),est&&el('small',{className:'aviso-data',textContent:est+' Confirma a data.'})),b);
  }));
  navegar();
}


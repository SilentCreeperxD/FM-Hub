/* ---------- Cópia de segurança ---------- */
// O que mudou desde a última cópia confirmada. Fica fora da base de dados e da cópia.
const chaveCopia=base=>'fmhub.copia'+base.slice(basePrincipal.length);
const lerPorGuardar=()=>{try{return JSON.parse(localStorage.getItem(chaveCopia(carreiras.aberta)))}catch{return null}};
function escreverPorGuardar(v){try{localStorage.setItem(chaveCopia(carreiras.aberta),JSON.stringify(v))}catch{}}
function marcarAlteracoes(l){
  if(!l.length)return; // os planos do Simulador são só hipóteses: não contam
  const e=lerPorGuardar()||{feita:null,mudou:[]};
  escreverPorGuardar({...e,desde:e.mudou.length&&e.desde||Date.now(),mudou:[...new Set([...e.mudou,...l])]});
  mostrarLembrete(1);
}
// Com uma cópia já feita, o aviso só aparece quando há dados novos, várias alterações ou uma alteração com alguns dias
const poucasAlteracoes=5,diasSemAviso=3;
const pedeCopia=e=>!e?.feita||e.mudou.some(x=>x.startsWith('importação '))||e.mudou.length>=poucasAlteracoes||Date.now()-e.desde>=diasSemAviso*864e5;
function mostrarLembrete(haDados){
  const e=lerPorGuardar(),n=e?.mudou.length||0;
  $('estadoCopia').replaceChildren(...haDados?[el('div',{className:'estado-copia '+(e?.feita&&!n?'em-dia':'falta')},el('strong',{textContent:!e?.feita?'Sem cópia guardada':e.pc?n?'Sem cópia guardada':'Recebido do PC':n?'Cópia por atualizar':'Cópia em dia'}),
    el('small',{textContent:!e?.feita?'Os dados estão só neste aparelho.':`${e.pc?'Dados recebidos do PC a':e.reposta?'Reposta de um ficheiro a':'Última cópia:'} ${new Date(e.feita).toLocaleDateString('pt-PT')}`+(n?` · ${n} ${n===1?'alteração':'alterações'} desde então`:'')}))]:[]);
  $('lembrete').hidden=!haDados||emTeste()||!!e&&(!n||!pedeCopia(e));
  $('lembrete').firstChild.textContent=e?.feita&&!e.pc?`${n} ${n===1?'alteração':'alterações'} desde a última cópia (${new Date(e.feita).toLocaleDateString('pt-PT')}).`
    :'Ainda não guardaste nenhuma cópia dos dados.';
  pintarPonto();
}
// Os avisos vivem em Dados. No símbolo fica um ponto, com "!" quando há uma versão nova da app
function pintarPonto(){
  const nova=!$('versaoNova').hidden,copia=!$('lembrete').hidden,ponto=$('pontoDados'),a=$('abrirMenu');
  ponto.hidden=!nova&&!copia;ponto.textContent=nova?'!':'';
  porAviso('dados',nova?'!':copia?'':undefined);porAviso('copias',copia?'':undefined);
  a.title=a.ariaLabel=nova?'Menu: há uma versão nova em Dados':copia?'Menu: falta guardar uma cópia':'Menu';
}
$('lembrete').lastChild.onclick=()=>{location.hash='#copias';mudarPainel($('exportar').closest('section'),false);$('exportar').click()};

// A cópia completa, como texto: é a que se guarda em ficheiro e a que se envia para o PC
async function copiaTexto(){
  if(emTeste())throw claro(emExemplo()?'O clube de exemplo não se exporta.':'A carreira de teste não se exporta.');
  // o que estiver estragado vai à parte, para a cópia se poder repor sem perder nada de vista
  const{bons:{registos,fotos,notas,historia,prints},fora,n}=separarEstragados(await lerTudo());
  return !registos.length&&!historia.length&&!prints.length?null
    :JSON.stringify({app:'fmclubhub',versao:1,...idsDaqui().length?{carreira:{id:idsDaqui().at(-1),clube:clubeBase}}:{},registos,fotos,notas,historia,prints,...n?{estragados:fora}:{}});
}
$('exportar').onclick=async()=>{
  const msg=$('msgCopia');
  try{
    const antes=lerPorGuardar()?.mudou||[];
    const texto=await copiaTexto();
    if(!texto){msg.className='resultado mau';return msg.textContent='Ainda não há dados para guardar.'}
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([texto],{type:'application/json'}));
    a.download=`fmhub-${outrasCarreiras().length?simples(nomeCarreira(carreiras.aberta)).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-':''}${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    msg.className='resultado ok';
    msg.textContent=`Cópia criada: ${a.download}.`;
    const maus=JSON.parse(texto).estragados,postos=maus?Object.values(maus).flat().length:0;
    if(postos)msg.append(` ${postos===1?'1 registo estragado vai à parte e não se repõe':`${postos} registos estragados vão à parte e não se repõem`}.`);
    if(!await perguntar(`Foi criado o ficheiro ${a.download}.\nConfirma que está nas transferências. Convém guardá-lo também fora do telemóvel.`,'Está guardado')){
      msg.className='resultado mau';msg.textContent='Cópia por confirmar: o lembrete mantém-se.';return;
    }
    // o que mudou entretanto continua por guardar
    escreverPorGuardar({feita:Date.now(),mudou:(lerPorGuardar()?.mudou||[]).filter(x=>!antes.includes(x))});
    mostrarLembrete(1);
  }catch(e){msg.className='resultado mau';msg.textContent=e.message}
};

/* ---------- Partilhar só uma parte: um ficheiro para mostrar a alguém, que não serve de cópia ----------
   Só passa o que está escrito aqui. Vai com `quando` a zero no que foi cortado, para nunca tapar os dados completos de quem o abrir. */
const partesPartilha=[['fotos','Fotografias',true],['atributos','Atributos, estrelas e funções',true],['dinheiro','Finanças, transferências, salários, valores e contratos',false],['pessoal','Notas, planos, decisões, alvos e pesquisas',false]];
const tiposPartilha={tactica:'',epoca:'',trofeu:'',palmares:'',historial:'',antigo:'',final:'',financas:'dinheiro',transferencia:'dinheiro',decisao:'pessoal',alvo:'pessoal',observado:'pessoal',cenario:'pessoal',pesquisa:'pessoal'};
const colunasAtributo=new Set(grupos.flatMap(([,l])=>l.map(x=>x[0])));
const deDinheiro=(k,v)=>/sal[áa]rio|valor|expira|contrat|cl[áa]usula|pre[çc]o|pr[ée]mio|tempo de jogo/i.test(k)||k!=='Jogador'&&/\d.*[€£$]/.test(v);
function parteDe({registos,fotos,notas,historia,prints},com){
  const sem=(o,fora)=>Object.fromEntries(Object.entries(o).filter(([k,v])=>!fora(k,v))),campo=(k,v)=>!com.dinheiro&&deDinheiro(k,v)||!com.atributos&&colunasAtributo.has(k);
  return{registos:registos.map(x=>({...x,campos:sem(x.campos,campo)})),fotos:com.fotos?fotos:[],
    notas:notas.filter(n=>n.id!=='definicoes').map(n=>com.pessoal?n:{id:n.id,texto:'',...sem(n,k=>!['grupo','grupos','estadias','bolas','selecao','stamps','capitao','carta','moldura','tema','torneios','retirado','hof','camisola'].includes(k)),quando:0}),
    historia:historia.filter(x=>Object.hasOwn(tiposPartilha,x.tipo)&&(!tiposPartilha[x.tipo]||com[tiposPartilha[x.tipo]])&&(com.dinheiro||x.tipo!=='cenario')).map(x=>{
      if(['epoca','trofeu'].includes(x.tipo)&&!com.pessoal)return{...x,notas:'',quando:0};
      return!com.dinheiro&&['alvo','observado'].includes(x.tipo)?{...sem(x,k=>['valor','salario','expira'].includes(k)),quando:0}:x}).map(x=>!com.atributos&&x.atributos?{...sem(x,k=>k==='atributos'),quando:0}:x),
    prints:prints.map(x=>{const y=sem(x,k=>!com.dinheiro&&k==='contrato'||!com.atributos&&['capAtual','capPotencial','reputacao','estimativa','destaque','atributosChave','dataFuncoes'].includes(k));
      return{...y,dados:sem(x.dados||{},campo),funcoes:com.atributos?x.funcoes:[],...x.carreira?{carreira:x.carreira.map(l=>com.dinheiro||!/[€£$]/.test(l.info||'')?l:sem(l,k=>k==='info'))}:{},quando:com.dinheiro&&com.atributos?x.quando:0}})};
}
$('partilharParte').onclick=async()=>{
  const msg=$('msgCopia');
  try{
    const{registos,fotos,notas,historia,prints}=separarEstragados(await lerTudo()).bons;
    if(!registos.length&&!historia.length&&!prints.length){msg.className='resultado mau';msg.textContent='Ainda não há dados para partilhar.';return}
    const caixas=partesPartilha.map(([k,t,v])=>[k,el('input',{type:'checkbox',checked:v}),t]);
    if(!await perguntar('Vão sempre os nomes, posições, estatísticas, carreiras, táticas, classificações e troféus. O que mais queres pôr no ficheiro?','Criar ficheiro',el('div',{},...caixas.map(([,c,t])=>el('label',{className:'visto'},c,t)),el('small',{textContent:'Quem o receber abre-o no FM HUB, em Dados. Não serve de cópia de segurança.'}))))return;
    const com=Object.fromEntries(caixas.map(([k,c])=>[k,c.checked])),f=new File([JSON.stringify({app:'fmclubhub',versao:1,...idsDaqui().length?{carreira:{id:idsDaqui().at(-1),clube:clubeBase}}:{},...parteDe({registos,fotos,notas,historia,prints},com)})],`fmhub-partilha-${new Date().toISOString().slice(0,10)}.json`,{type:'application/json'});
    msg.className='resultado ok';msg.textContent=await entregarImagem(f,f.name);
  }catch(e){msg.className='resultado mau';msg.textContent=e.message}
};

// Ficheiros de prints podem trazer o nome em vez do ID. Só liga quando há um único jogador possível.
const chaveNome=t=>simples(t||'').replace(/[^a-z0-9]/g,'');
function porNome(nome,gente=jogadores){
  const k=chaveNome(nome),l=[...gente.values()].map(j=>[j.id,chaveNome(nomeFM(j))]);
  if(k.length<4)return null;
  const exactos=l.filter(x=>x[1]===k),perto=exactos.length?exactos:l.filter(x=>x[1].length>3&&(x[1].endsWith(k)||k.endsWith(x[1])));
  return perto.length===1?perto[0][0]:null;
}
// Um ficheiro completo traz também os jogadores: os nomes procuram-se nos daqui e nos dele
const genteCom=c=>new Map([...jogadores,...(Array.isArray(c?.registos)?c.registos:[]).filter(r=>typeof r?.id==='string'&&!jogadores.has(r.id)&&typeof r.campos?.Jogador==='string').map(r=>[r.id,r])]);
function resolverNomes(c,escolhas){
  const falta=new Set(),gente=genteCom(c);
  const id=n=>{const x=porNome(n,gente)||escolhas[n];if(!x)falta.add(n);return x};
  for(const k of ['fotos','prints'])if(Array.isArray(c?.[k]))c[k]=c[k].map(x=>x&&!x.id&&x.nome?{...x,id:id(x.nome)}:x).filter(x=>!x||x.id||!x.nome).map(x=>{if(!x)return x;const{nome,...y}=x;return y});
  if(Array.isArray(c?.historia))for(const t of c.historia)if(t?.tipo==='tactica'&&Array.isArray(t.onze))
    for(const v of t.onze)if(v?.nomeTitular){v.titular=id(v.nomeTitular);delete v.nomeTitular}
  return[...falta];
}
// Nomes que a app não encontrou: escolhe o utilizador, com os mais parecidos primeiro
async function escolherNomes(nomes_,gente){
  const pares=t=>{const k=chaveNome(t).replace(/(sub|u)?\d+$/,'');return new Set(Array.from({length:Math.max(0,k.length-1)},(_,i)=>k.slice(i,i+2)))};
  const listas=nomes_.map(n=>{
    const a=pares(n),l=[...gente.values()].map(j=>{const b=pares(nomeFM(j));return{j,s:[...b].filter(x=>a.has(x)).length*2/(a.size+b.size||1)}})
      .sort((x,y)=>y.s-x.s||nomeDe(x.j).localeCompare(nomeDe(y.j),'pt'));
    return[n,el('select',{},new Option('Deixar de fora',''),...l.map(({j})=>new Option([nomeDe(j),j.campos['Posição'],j.campos.Idade&&j.campos.Idade+' anos'].filter(Boolean).join(' · '),j.id)))];
  });
  if(!await perguntar('Não encontrei estes nomes no plantel. Escolhe o jogador de cada um; os mais parecidos vêm primeiro.','Continuar',el('div',{},...listas.map(([n,s])=>el('label',{},n,s)))))return null;
  return Object.fromEntries(listas.filter(x=>x[1].value).map(([n,s])=>[n,s.value]));
}
// Os tipos que o historiaOk sabe conferir. Um tipo novo tem de entrar nos dois.
const tiposHistoria=new Set(['transferencia','financas','definicoes','antigo','observado','alvo','cenario','pesquisa','tactica','decisao','epoca','trofeu','palmares','historial','liga','calendario','gloria','final','retirada','conquistas']);
const avisoFora=n=>`Dados que esta versão da app não conhece, ficam de fora: ${n}. Atualiza a app e volta a importar.`;
const objeto=o=>o&&typeof o==='object'&&!Array.isArray(o);
// O formato de cada registo guardado: serve para conferir uma cópia e para achar o que se estragou neste aparelho
const formatoDe=(()=>{
  const registoOk=r=>objeto(r)&&typeof r.id==='string'&&r.id&&/^\d{4}-\d\d-\d\d$/.test(r.data)
    &&objeto(r.campos)&&Object.values(r.campos).every(v=>typeof v==='string')&&(r.quando==null||Number.isFinite(r.quando));
  const fotoOk=f=>objeto(f)&&typeof f.id==='string'&&f.id&&typeof f.dados==='string'&&f.dados.startsWith('data:image/');
  const notaOk=n=>objeto(n)&&typeof n.id==='string'&&n.id&&typeof n.texto==='string'
    &&(n.grupos==null||Array.isArray(n.grupos)&&n.grupos.every(x=>objeto(x)&&[x.de,x.em,x.g].every(v=>typeof v==='string')))
    &&(n.estadias==null||Array.isArray(n.estadias)&&n.estadias.every(x=>objeto(x)&&/^\d{4}-\d\d-\d\d$/.test(x.de)&&typeof x.ate==='string'&&/^(\d{4}-\d\d-\d\d)?$/.test(x.ate)))
    &&(n.favorito==null||typeof n.favorito==='boolean')
    &&(n.retirado==null||typeof n.retirado==='boolean')&&(n.hof==null||typeof n.hof==='boolean')
    &&(n.camisola==null||Number.isInteger(n.camisola)&&n.camisola>0&&n.camisola<100)
    &&(n.plano==null||objeto(n.plano)&&[n.plano.estado,n.plano.sucessor].every(v=>v==null||typeof v==='string'))
    &&(n.bolas==null||Array.isArray(n.bolas)&&n.bolas.every(a=>/^\d{4}$/.test(a)&&typeof a==='string'))
    &&(n.stamps==null||Array.isArray(n.stamps)&&n.stamps.every(x=>typeof x==='string'))
    &&(n.capitao==null||Array.isArray(n.capitao)&&n.capitao.every(a=>typeof a==='string'&&/^\d{4}$/.test(a)))
    &&(n.carta==null||typeof n.carta==='string')&&(n.moldura==null||typeof n.moldura==='string')&&(n.tema==null||typeof n.tema==='string')
    &&(n.torneios==null||Array.isArray(n.torneios)&&n.torneios.every(x=>objeto(x)&&typeof x.n==='string'&&typeof x.a==='string'&&/^\d{4}$/.test(x.a)))
    &&(n.selecao==null||Array.isArray(n.selecao)&&n.selecao.every(x=>objeto(x)&&['mundial','cont','sel'].includes(x.t)&&typeof x.a==='string'&&/^\d{4}$/.test(x.a)));
  const dia=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d),texto_=v=>typeof v==='string';
  const premiosOk=l=>l==null||Array.isArray(l)&&l.every(x=>Array.isArray(x)&&x.length===3&&Number.isInteger(x[0])&&texto_(x[1])&&[1,2,3].includes(x[2]));
  const historiaOk=x=>objeto(x)&&texto_(x.id)&&x.id&&(
    x.tipo==='transferencia'?dia(x.data)&&['entrada','saida'].includes(x.sentido)&&[x.nome,x.clube,x.valor].every(texto_)&&(x.idJogador==null||texto_(x.idJogador)):
    x.tipo==='financas'?dia(x.data)&&['saldo','lucroMes','lucroEpoca','lucroUltima','receitaMes','despesaMes','orcTransf','orcSalarial','gastoSalarial','orcObs'].every(k=>x[k]==null||Number.isFinite(x[k]))
      &&[x.receitas,x.despesas].every(l=>l==null||Array.isArray(l)&&l.every(i=>Array.isArray(i)&&texto_(i[0])&&Number.isFinite(i[1]))):
    x.tipo==='definicoes'?(x.cartas==null||Array.isArray(x.cartas)&&x.cartas.every(texto_))&&(x.stamps==null||objeto(x.stamps)&&Object.values(x.stamps).every(v=>Array.isArray(v)&&v.every(texto_)))&&(x.planeamento==null||objeto(x.planeamento)&&Object.values(x.planeamento).every(v=>Array.isArray(v)&&v.every(texto_)))&&(x.limites==null||objeto(x.limites)&&Object.values(x.limites).every(Number.isFinite))&&(x.adiados==null||objeto(x.adiados)&&Object.values(x.adiados).every(texto_))&&(x.lidos==null||objeto(x.lidos)&&Object.values(x.lidos).every(texto_))&&(x.apagadas==null||objeto(x.apagadas)&&Object.values(x.apagadas).every(Number.isFinite))
      &&(x.carreira==null||objeto(x.carreira)&&Array.isArray(x.carreira.ids)&&x.carreira.ids.every(texto_)&&(x.carreira.nome==null||texto_(x.carreira.nome))):
    x.tipo==='antigo'?dia(x.data)&&[x.idJogador,x.nome,x.posicao].every(texto_)&&x.idJogador&&(x.nascimento==null||dia(x.nascimento))&&premiosOk(x.premios)&&[x.nac,x.clube].every(v=>v==null||texto_(v))&&Array.isArray(x.oficiais)&&x.oficiais.every(y=>linhaOk(y)&&texto_(y.ano)&&texto_(y.equipa)):
    x.tipo==='observado'?dia(x.data)&&[x.idJogador,x.nome,x.posicao].every(texto_)&&x.idJogador&&[x.nascimento,x.expira].every(d=>d==null||dia(d))&&[x.nac,x.clube,x.valor,x.salario].every(v=>v==null||texto_(v))&&(x.atributos==null||objeto(x.atributos)&&Object.values(x.atributos).every(v=>Number.isInteger(v)&&v>0&&v<=20))&&Array.isArray(x.listas)&&x.listas.every(l=>Array.isArray(l)&&texto_(l[0])&&dia(l[1])):
    x.tipo==='alvo'?texto_(x.nome)&&(x.apagado||Object.hasOwn(lugares,x.pos)&&[x.estado,x.clube,x.lista,x.nota].every(v=>v==null||texto_(v))&&[x.idade,x.valor,x.salario].every(v=>v==null||Number.isFinite(v)&&v>=0)):
    x.tipo==='cenario'?texto_(x.nome)&&(x.apagado||(x.volta==null||Number.isFinite(x.volta)&&x.volta>=0&&x.volta<=100)&&[x.saidas,x.entradas,x.renovacoes].every(Array.isArray)&&[...x.saidas,...x.entradas,...x.renovacoes].every(y=>objeto(y)&&[y.valor,y.salario,y.poupa].every(v=>v==null||Number.isFinite(v)&&v>=0))
      &&[...x.saidas,...x.renovacoes].every(y=>texto_(y.id))&&x.entradas.every(y=>texto_(y.nome)&&Object.hasOwn(lugares,y.pos))):
    x.tipo==='pesquisa'?texto_(x.nome)&&(x.equipas==null||Array.isArray(x.equipas)&&x.equipas.every(texto_))&&(x.apagado||Array.isArray(x.criterios)&&x.criterios.every(k=>objeto(k)&&texto_(k.c)&&['min','max'].includes(k.op)&&Number.isFinite(k.v))):
    x.tipo==='tactica'?texto_(x.nome)&&(x.apagado||Array.isArray(x.onze)&&x.onze.length===11&&x.onze.every(v=>objeto(v)&&Object.hasOwn(lugares,v.pos)&&[v.papel,v.sigla,v.tarefa,v.titular,v.suplente,v.jovem].every(k=>k==null||texto_(k))&&(v.x==null||Number.isFinite(v.x)))):
    x.tipo==='decisao'?texto_(x.texto)&&dia(x.criada)&&[x.prazo,x.feita].every(d=>d==null||d===''||dia(d))&&(x.jogador==null||texto_(x.jogador))&&(x.estado==null||texto_(x.estado))&&(x.alerta==null||texto_(x.alerta)&&x.alerta.includes(':')&&(x.acao==null||texto_(x.acao))&&objeto(x.base)&&dia(x.base.data)&&Number.isFinite(x.base.urg)&&texto_(x.base.texto)):
    x.tipo==='retirada'?dia(x.data)&&texto_(x.idJogador)&&x.idJogador&&(x.anunciada==null||dia(x.anunciada)):
    x.tipo==='final'?texto_(x.epoca)&&texto_(x.nome)&&Array.isArray(x.jogaram)&&x.jogaram.every(texto_)&&(x.capitao==null||texto_(x.capitao)):
    x.tipo==='conquistas'?objeto(x.ganhas)&&Object.values(x.ganhas).every(v=>v==null||Number.isFinite(v)):
    x.tipo==='gloria'?texto_(x.idJogador)&&['segue','nao'].includes(x.estado):
    x.tipo==='liga'?texto_(x.epoca)&&/^\d{4}(\/\d\d)?$/.test(x.epoca)&&typeof x.nome==='string'&&Number.isFinite(x.lugar)&&objeto(x.tabela)&&['jogos','pontos'].every(k=>Number.isFinite(x.tabela[k]))&&(x.classificacao==null||Array.isArray(x.classificacao)&&x.classificacao.every(y=>objeto(y)&&texto_(y.nome)&&['jogos','v','e','d','gm','gs','pontos'].every(k=>Number.isFinite(y[k])))):
    x.tipo==='calendario'?texto_(x.epoca)&&dia(x.data)&&Array.isArray(x.jogos)&&x.jogos.every(y=>objeto(y)&&dia(y.data)&&texto_(y.adversario)&&typeof y.prova==='string'&&(y.lugar==null||Number.isFinite(y.lugar))&&(y.forma==null||typeof y.forma==='string'&&/^[ved]{0,5}$/.test(y.forma))&&(y.golos==null||Array.isArray(y.golos)&&y.golos.length===2&&y.golos.every(Number.isFinite)))&&(x.outros==null||Array.isArray(x.outros)&&x.outros.every(y=>objeto(y)&&dia(y.data)&&texto_(y.casa)&&texto_(y.fora)&&typeof y.prova==='string'&&Array.isArray(y.golos)&&y.golos.length===2&&y.golos.every(Number.isFinite))):
    x.tipo==='historial'?Array.isArray(x.provas)&&x.provas.every(p=>objeto(p)&&texto_(p.nome)&&Array.isArray(p.epocas)&&p.epocas.every(e=>texto_(e)&&/^\d{4}(\/\d\d)?$/.test(e))):
    x.tipo==='palmares'?typeof x.lido==='boolean'&&[x.semNome,x.tacasPorLer].every(l=>Array.isArray(l)&&l.every(texto_)):
    ['epoca','trofeu'].includes(x.tipo)&&texto_(x.epoca)&&/^\d{4}(\/\d\d)?$/.test(x.epoca)&&texto_(x.nome)&&(x.tabela==null||objeto(x.tabela)&&['pontos','v','e','d','gm','gs'].every(k=>Number.isFinite(x.tabela[k]))));
  const num=v=>v==null||Number.isFinite(v),estrela=v=>v==null||(Number.isFinite(v)&&v>=0&&v<=5&&v*2%1===0);
  const linhaOk=x=>objeto(x)&&['jogos','suplente','golos','assist','mec','am','verm','nota','sofridos','semSofrer'].every(k=>num(x[k]));
  const printOk=p=>objeto(p)&&typeof p.id==='string'&&p.id&&/^\d{4}-\d\d-\d\d$/.test(p.data)
    &&[p.capAtual,p.capPotencial,p.reputacao].every(estrela)&&(p.estimativa==null||objeto(p.estimativa)&&['capAtual','capPotencial','capPotencialMax','reputacao'].every(k=>estrela(p.estimativa[k])))
    &&objeto(p.posicoes)&&objeto(p.dados)&&Object.values(p.dados).every(v=>typeof v==='string')
    &&Array.isArray(p.funcoes)&&p.funcoes.every(f=>Array.isArray(f)&&typeof f[0]==='string'&&estrela(f[1]))
    &&Array.isArray(p.stats)&&p.stats.every(x=>linhaOk(x)&&typeof x.comp==='string')&&(p.total==null||linhaOk(p.total))
    &&(p.carreira==null||Array.isArray(p.carreira)&&p.carreira.every(x=>linhaOk(x)&&typeof x.ano==='string'&&typeof x.equipa==='string'))
    &&(p.oficiais==null||Array.isArray(p.oficiais)&&p.oficiais.every(x=>linhaOk(x)&&texto_(x.ano)&&texto_(x.equipa)))
    &&(p.carreiraTotal==null||linhaOk(p.carreiraTotal))&&premiosOk(p.premios)&&(p.seguidos==null||objeto(p.seguidos)&&Number.isInteger(p.seguidos.n)&&Number.isInteger(p.seguidos.ano))&&(p.torneios==null||Array.isArray(p.torneios)&&p.torneios.every(x=>objeto(x)&&Number.isInteger(x.ano)&&texto_(x.nome)&&Number.isInteger(x.jogos)))&&(p.camisola==null||Number.isInteger(p.camisola))
    &&(p.lesao==null||objeto(p.lesao)&&(p.lesao.nome==null||texto_(p.lesao.nome))&&[p.lesao.desde,p.lesao.treino,p.lesao.volta].every(d=>d==null||dia(d)))&&(p.dataLesao==null||dia(p.dataLesao))
    &&(p.contrato==null||objeto(p.contrato)&&dia(p.contrato.data)&&dia(p.contrato.inicio)&&[p.contrato.premios,p.contrato.clausulas].every(l=>Array.isArray(l)&&l.every(x=>Array.isArray(x)&&x.length===2&&x.every(texto_))))
    &&(p.atributosChave==null||objeto(p.atributosChave)&&typeof p.atributosChave.papel==='string'&&[p.atributosChave.chave,p.atributosChave.desejavel].every(l=>Array.isArray(l)&&l.every(k=>typeof k==='string')));
  return{registos:registoOk,fotos:fotoOk,notas:notaOk,historia:historiaOk,prints:printOk};
})();
// Separa o que está estragado do resto: {bons, fora}, cada um por loja
function separarEstragados(tudo){
  const bons={},fora={};let n=0;
  for(const[loja,l]of Object.entries(tudo)){
    // um tipo que esta versão não conhece não está estragado
    const ok=x=>{try{return loja==='historia'&&objeto(x)&&typeof x.tipo==='string'&&!tiposHistoria.has(x.tipo)||!!formatoDe[loja](x)}catch{return false}};
    bons[loja]=l.filter(ok);const maus=l.filter(x=>!ok(x));if(maus.length){fora[loja]=maus;n+=maus.length}
  }
  return{bons,fora,n};
}
// Diz o que é um ficheiro que não é uma cópia, e para onde deve ir
function conhecerFicheiro(f,paraCopia){
  if(/\.fm$/i.test(f.name))throw claro('Isso é um save do FM. A app não o lê diretamente: abre-o no FM HUB Sync, no PC, e recebe-o aqui.');
  if(paraCopia&&/\.html?$/i.test(f.name))throw claro('Isso é uma exportação do FM, não uma cópia. Importa-a em Atualizar, "Importar exportação do FM24".');
  if(!paraCopia&&/\.json$/i.test(f.name))throw claro('Isso é uma cópia do FM HUB, não uma exportação do FM. Repõe-na em Cópias, "Repor ou importar".');
}
function lerCopia(texto,escolhas={}){
  let c;try{c=JSON.parse(texto)}catch{throw claro(/^\s*\{\s*"app":\s*"fmclubhub"/.test(texto)?'Este ficheiro não é uma cópia válida do FM HUB: está cortado ou estragado. Usa outra cópia, ou volta a trazer os dados do PC.':'Este ficheiro não é uma cópia válida do FM HUB.')}
  const{registos:registoOk,fotos:fotoOk,notas:notaOk,historia:historiaOk,prints:printOk}=formatoDe;
  if(c?.app==='fmclubhub'&&c.versao>1)throw claro('Esta cópia foi feita por uma versão mais recente da app. Atualiza a app e tenta outra vez.');
  const semDono=resolverNomes(c,escolhas);
  // um Sync mais novo pode trazer um tipo que esta versão não conhece: fica de fora e o resto entra
  if(Array.isArray(c?.historia)){const n=c.historia.length;c.historia=c.historia.filter(x=>!(objeto(x)&&typeof x.tipo==='string'&&!tiposHistoria.has(x.tipo)));c.historiaFora=n-c.historia.length}
  if(c?.carreira!=null&&!(objeto(c.carreira)&&(c.carreira.id==null||typeof c.carreira.id==='string')))throw new Error();
  if(c?.app!=='fmclubhub'||c.versao!==1||!Array.isArray(c.registos)||!c.registos.every(registoOk)
    ||!Array.isArray(c.fotos)||!c.fotos.every(fotoOk)
    ||(c.notas!==undefined&&(!Array.isArray(c.notas)||!c.notas.every(notaOk)))
    ||(c.historia!==undefined&&(!Array.isArray(c.historia)||!c.historia.every(historiaOk)))
    ||(c.prints!==undefined&&(!Array.isArray(c.prints)||!c.prints.every(printOk))))throw new Error();
  // só imagens simples: um SVG pode trazer mais do que uma imagem
  const antes=c.fotos.length;c.fotos=c.fotos.filter(f=>/^data:image\/(png|jpe?g|webp|gif|avif);base64,/.test(f.dados));c.fotosFora=antes-c.fotos.length;
  c.semDono=semDono;return c;
}

function resumoCopia(nome,c){
  const datas=[...new Set(c.registos.map(r=>r.data))].sort(),ids=new Set(c.registos.map(r=>r.id));
  const novos=[...ids].filter(id=>!jogadores.has(id)).length,vivos=(c.historia||[]).filter(x=>!x.apagado),de=t=>vivos.filter(x=>x.tipo===t).length;
  const n=(v,um,varios)=>v&&`${v} ${v===1?um:varios}`;
  const quantos=!novos?'todos já cá estavam':novos===ids.size?(novos===1?'novo':'todos novos'):n(novos,'novo','novos');
  const clube=[n(de('epoca'),'época','épocas'),n(de('trofeu'),'troféu','troféus'),n(de('transferencia'),'transferência','transferências'),n(de('financas'),'mês de finanças','meses de finanças')].filter(Boolean);
  return[nome,'',ids.size&&`${n(ids.size,'jogador','jogadores')}: ${quantos}`,
    datas.length&&(datas.length===1?`Dados do jogo de ${dataPt(datas[0])}`:`Dados do jogo de ${datas.length} datas, de ${dataPt(datas[0])} a ${dataPt(datas.at(-1))}`),
    n(c.fotos.length,'fotografia','fotografias'),c.fotosFora&&`Fotografias num formato que a app não aceita, ficam de fora: ${c.fotosFora}`,n((c.notas||[]).length,'nota','notas'),clube.length&&`Do clube: ${clube.join(', ')}`,
    n(de('antigo'),'antigo jogador','antigos jogadores'),n((c.prints||[]).length,'perfil de jogador','perfis de jogador'),n(de('tactica'),'tática','táticas'),n(de('pesquisa'),'pesquisa guardada','pesquisas guardadas'),n(de('alvo'),'alvo','alvos'),n(de('observado'),'jogador das listas do FM','jogadores das listas do FM'),n(de('cenario'),'plano do simulador','planos do simulador'),n(de('decisao'),'decisão','decisões'),de('definicoes')&&'Limites e alertas adiados',
    c.semDono?.length&&`Sem jogador correspondente, ficam de fora: ${c.semDono.join(', ')}`,c.historiaFora&&avisoFora(c.historiaFora),'',nadaGuardado()&&outrasCarreiras().length?'Fica numa carreira à parte. As outras não mudam.':'Junta-se ao que já tens. Nada é apagado.'].filter(x=>x!==0&&x!==false).join('\n');
}
// Antes de repor: o que na cópia contraria o que está aqui, e as importações que já saíram
function escolhasCopia(c){
  const saiu=r=>(r.quando||0)<=(defs.apagadas?.[r.data]??-1),datas=[...new Set(c.registos.filter(saiu).map(r=>r.data))].sort(),dif=new Set();let teima=false;
  for(const r of c.registos){
    const a=!saiu(r)&&historias.get(r.id)?.find(x=>x.data===r.data);
    if(!a||!Object.entries(r.campos).some(([k,v])=>v!=='-'&&a.campos[k]&&a.campos[k]!=='-'&&a.campos[k]!==v))continue;
    dif.add(r.id);if((r.quando||0)<=(a.quando||0))teima=true;
  }
  const opcao=t=>{const i=el('input',{type:'checkbox'});return[i,el('label',{className:'marca-opcao'},i,el('span',{textContent:t}))]};
  const[usar,lUsar]=opcao('Usar antes os valores desta cópia'),[trazer,lTrazer]=opcao(`Trazer também ${datas.map(dataPt).join(', ')}`);
  // o que muda depende da escolha: refaz-se quando ela muda
  const antigos=[...historias.values()].flat(),muda=el('div'),ver=()=>{
    const l=trazer.checked?c.registos:c.registos.filter(r=>!saiu(r));
    muda.replaceChildren(...antigos.length&&l.length?[vistaPrevia(previaImportacao(l,antigos,(a,r)=>usar.checked||!a?{id:r.id,data:r.data,campos:juntarCampos(a?.campos||{},r.campos)}:fundir(a,r)),[],c.historia?.length||c.prints?.length||c.fotos.length||c.notas?.length?'Nada muda nos valores dos jogadores. O resto do ficheiro é guardado.':undefined)]:[]);
  };
  usar.onchange=trazer.onchange=ver;ver();
  return{extra:(dif.size||datas.length||muda.firstChild)&&el('div',{},...[muda.firstChild&&muda,dif.size&&el('p',{className:'aviso-data',textContent:`${dif.size===1?'1 jogador tem':dif.size+' jogadores têm'} aqui valores diferentes nas mesmas datas. ${teima?'Ficam os que já estão aqui, a não ser que os da cópia sejam mais recentes.':'Ficam os da cópia, que são mais recentes.'}`}),teima&&lUsar,
      datas.length&&el('p',{className:'aviso-data',textContent:`A cópia traz ${datas.length===1?'uma importação que apagaste ou corrigiste':datas.length+' importações que apagaste ou corrigiste'}. Fica de fora.`.replace('importações que apagaste ou corrigiste. Fica','importações que apagaste ou corrigiste. Ficam')}),datas.length&&lTrazer].filter(Boolean)),
    registos:()=>trazer.checked?c.registos:c.registos.filter(r=>!saiu(r)),modo:()=>usar.checked?'ficheiro':'recente',trazidas:()=>trazer.checked?datas:[]};
}
$('copia').onchange=()=>{const f=$('copia').files[0];if(f)return importarCopia(f)};
// As caras do próprio jogo trazem o fundo à parte: branco é a cara, preto é o que sai
async function recortarCaras(fotos,diz){
  let n=0;
  const imagem=async u=>createImageBitmap(new Blob([Uint8Array.from(atob(u.slice(u.indexOf(',')+1)),x=>x.charCodeAt(0))]));
  for(const f of fotos){
    if(++n%25===0&&fotos.length>50){diz?.(`A preparar imagens: ${n} de ${fotos.length}…`);await new Promise(r=>setTimeout(r))}
    const mascara=f.mascara;delete f.mascara;
    if(typeof mascara!=='string')continue;
    try{
      const[a,m]=await Promise.all([imagem(f.dados),imagem(mascara)]),tela=el('canvas',{width:a.width,height:a.height}),t=tela.getContext('2d',{willReadFrequently:true});
      t.drawImage(m,0,0,a.width,a.height);const fundo=t.getImageData(0,0,a.width,a.height).data;
      t.drawImage(a,0,0);const im=t.getImageData(0,0,a.width,a.height);
      for(let i=3;i<im.data.length;i+=4)im.data[i]=fundo[i-3];
      t.putImageData(im,0,0);f.dados=tela.toDataURL('image/webp',.85);
    }catch{} // sem recorte, fica a fotografia como veio
  }
}
// O PC manda também as leituras anteriores, que podem não ter cá chegado. As que já cá estão, ou que apagaste, não voltam a entrar
function soLeiturasNovas(c){
  const ca=new Set([...historias.values()].flat().map(r=>r.data)),ultima=c.registos.map(r=>r.data).sort().at(-1),nova=r=>r.data===ultima||!ca.has(r.data)&&defs.apagadas?.[r.data]==null;
  c.registos=c.registos.filter(nova);c.prints=(c.prints||[]).filter(nova);
}
// aoGravar corre só depois de confirmar e gravar
async function importarCopia(f,aoGravar){
  const msg=$('msgCopia');
  msg.className='resultado mau';
  if(!db){$('copia').value='';return msg.textContent='Não foi possível importar: '+$('estado').textContent}
  msg.className='resultado';msg.textContent='A ler '+f.name+'…';
  msg.scrollIntoView({block:'nearest'});
  let c,onde;
  try{
    conhecerFicheiro(f,true);verTamanho(f,'copia');const texto=await f.text();c=lerCopia(texto);
    if(!c.semDono.length&&!lojas_.some(k=>c[k]?.length))throw claro(c.fotosFora?'As fotografias deste ficheiro estão num formato que a app não aceita.':c.historiaFora?avisoFora(c.historiaFora):'Este ficheiro não traz dados nenhuns.');
    if(c.semDono.length&&genteCom(c).size){
      const e=await escolherNomes(c.semDono,genteCom(c));
      if(!e){$('copia').value='';msg.textContent='Nada foi alterado.';return}
      c=lerCopia(texto,e);
    }
  }
  catch(e){$('copia').value='';msg.className='resultado mau';return msg.textContent=dizer(e,'Este ficheiro não é uma cópia válida do FM HUB.')}
  try{
    onde=await escolherCarreira(idsDe(c),c.registos);
    if(!onde){$('copia').value='';msg.textContent='Nada foi alterado.';return}
    const vazia=nadaGuardado();
    if(aoGravar)soLeiturasNovas(c);
    const escolhas=escolhasCopia(c);
    if(!await perguntar(resumoCopia(f.name,c),aoGravar?'Guardar':c.registos.length?'Repor':'Juntar',escolhas.extra)){
      await onde.desistir();$('copia').value='';msg.className='resultado';msg.textContent='Nada foi alterado.';return;
    }
    const novosIds=idsDe(c).filter(x=>!idsDaqui().includes(x));
    c.registos=escolhas.registos();
    await recortarCaras(c.fotos,t=>{msg.className='resultado';msg.textContent=t});
    const antesDe=await fotografar();
    await gravar(c.registos,c.fotos,c.notas,c.historia,c.prints,escolhas.modo());
    aoGravar?.(c);
    // a carreira fica ligada ao save. Sem "quando" novo, para não passar à frente das definições de uma cópia
    if(novosIds.length){const d=(await todos('historia')).find(x=>x.id==='definicoes');await gravar([],[],[],[{id:'definicoes',tipo:'definicoes',quando:0,...d,carreira:{ids:novosIds}}])}
    // a moeda em que se joga, que o Sync manda em cada ficheiro
    const moeda=c.carreira?.moeda;
    if(moeda&&['€','£'].includes(moeda.simbolo)){const d=(await todos('historia')).find(x=>x.id==='definicoes');await gravar([],[],[],[{id:'definicoes',tipo:'definicoes',quando:0,...d,carreira:{ids:[],...d?.carreira,moeda}}])}
    // repor uma cópia numa app vazia: não há nada por guardar
    if(vazia&&c.registos.length)escreverPorGuardar({feita:Date.now(),mudou:[],...aoGravar?{pc:true}:{reposta:true}});
    await mostrar();
    if(escolhas.trazidas().length){const apagadas={...defs.apagadas};for(const d of escolhas.trazidas())delete apagadas[d];await guardarDefs({apagadas})}
    await guardarAnulavel(f.name,antesDe);
    tocarSom('importado');
    msg.className='resultado ok';
    const semPlantel=(c.prints||[]).filter(p=>!jogadores.has(p.id)).map(p=>p.id);
    if(semPlantel.length||c.semDono.length||c.historiaFora)msg.className='resultado mau';
    msg.textContent=`Cópia reposta: ${new Set(c.registos.map(r=>r.id)).size} jogadores, ${c.fotos.length} fotografias, ${c.notas?.length||0} notas, ${c.historia?.filter(x=>!x.apagado&&['epoca','trofeu'].includes(x.tipo)).length||0} épocas e troféus, ${c.historia?.filter(x=>x.tipo==='transferencia').length||0} transferências, ${c.historia?.filter(x=>x.tipo==='financas').length||0} registos de finanças, ${c.prints?.length||0} perfis de jogador, ${c.historia?.filter(x=>x.tipo==='tactica'&&!x.apagado).length||0} táticas.`
      +(c.historiaFora?' '+avisoFora(c.historiaFora):'')
      +(c.semDono.length?` Atenção: não encontrei no plantel: ${c.semDono.join(', ')}.`:'')
      +(semPlantel.length?` Atenção: ID sem jogador no plantel: ${semPlantel.join(', ')}. Importa primeiro a exportação do FM.`:'');
    await onde.acabar({onde:'msgCopia',classe:msg.className,texto:textoPt(msg)});
    // com avisos, fica em Dados para se lerem
    if(vazia&&c.registos.length&&!onde.mudou&&msg.className==='resultado ok')return void($('copia').value='',abrirNoHoje());
  }catch(e){await onde?.desistir().catch(()=>{});msg.className='resultado mau';msg.textContent=e.message}
  $('copia').value='';
  msg.scrollIntoView({block:'nearest'});
}


/* ---------- Registos estragados e arranque falhado ---------- */
$('estragados').lastChild.onclick=()=>{
  const d=janela('Registos estragados','fim-visita'),b=(t,f,c='')=>el('button',{type:'button',className:c,textContent:t,onclick:()=>{d.close();f?.()}});
  d.append(el('h2',{textContent:'Registos estragados'}),el('p',{textContent:'Uma parte dos dados guardados neste aparelho não se consegue ler. O resto está bem e podes usar a app.'}),
    el('p',{textContent:'Para arrumar: guarda uma cópia, retira os estragados e volta a trazer os dados do PC.'}),
    el('div',{className:'accoes'},b('Guardar uma cópia',()=>$('exportar').click()),b('Retirar os estragados',retirarEstragados,'sec'),b('Agora não',null,'sec')));
  abrirJanela(d);
};
async function retirarEstragados(){
  const n=estragadosFora.size;
  if(!n||!await perguntar(`${n===1?'Apaga-se 1 registo que não se consegue':`Apagam-se ${n} registos que não se conseguem`} ler. O resto não muda.`,'Retirar'))return;
  try{
    const tudo=await lerTudo(),t=db.transaction(lojas_,'readwrite');
    for(const loja of lojas_)for(const x of tudo[loja])if(estragadosFora.has(chaveRegisto(loja,x)))t.objectStore(loja).delete(['registos','prints'].includes(loja)?[x.id,x.data]:x.id);
    await feito(t);estragadosFora.clear();await mostrar();
  }catch(e){aviso(dizer(e,'Não consegui retirar os registos estragados.'))}
}
// A app não abriu: no ecrã inicial diz-se porquê e o que fazer
function arranqueFalhou(titulo,texto,detalhe){
  $('save').hidden=true;document.body.classList.remove('vazia');
  $('comecar').replaceChildren(el('section',{className:'arranque',role:'alert'},el('h2',{textContent:titulo}),el('p',{textContent:texto}),
    el('div',{className:'accoes'},el('button',{type:'button',textContent:'Tentar outra vez',onclick:()=>location.reload()}),
      db?el('button',{type:'button',className:'sec',textContent:'Guardar uma cópia',onclick:()=>$('exportar').click()}):''),
    detalhe?el('small',{translate:false,textContent:detalhe}):''));
}

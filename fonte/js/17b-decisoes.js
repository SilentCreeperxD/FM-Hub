/* ---------- Decisões a partir dos alertas, e o que mudou desde a importação anterior ----------
   A decisão é uma tarefa com o alerta, a ação e o ponto de partida. Se ficou resolvido é sempre lido dos dados, nunca escrito */
// por tipo de alerta: [chave, nome da ação, estado a pôr no plano do plantel]
const acoesDe={
  contrato:[['renovar','Renovar','renovar'],['deixar','Deixar sair','sair']],
  minutos:[['minutos','Dar mais minutos'],['emprestar','Emprestar','emprestar'],['sair','Vender ou dispensar','sair']],
  promessa:[['minutos','Dar mais minutos'],['falar','Falar com o jogador no FM']],
  salario:[['minutos','Dar mais minutos'],['emprestar','Emprestar','emprestar'],['sair','Vender ou dispensar','sair']],
  lesao:[['substituto','Escolher um substituto'],['esperar','Esperar que recupere']],
  destaque:[['promover','Trazer para a Equipa A','promover'],['manter','Deixar onde está mais uns tempos']]
};
const decisaoDe=chave=>decisoes.filter(x=>x.alerta===chave&&!x.feita).at(-1);
// Um alerta que desaparece só conta como resolvido se os dados de agora permitiam que ele aparecesse
function daParaConfirmar(k,id){
  const j=jogadores.get(id);if(!j)return false;
  if(k==='contrato')return!!expiraDe(j);
  if(k==='promessa'){const d=prints.get(id)?.dados||{};return!!(d['Tempo de jogo actual']&&d['Tempo de jogo acordado'])}
  if(k==='lesao')return j.campos.Inf!==undefined||lesaoDe(j)!==undefined;
  if(minutosDe(j)===null)return false;
  const g=equipaDe(j).g,eq=plantelAtual().filter(x=>equipaDe(x).g===g);
  if(k==='minutos')return Math.max(0,...eq.map(x=>minutosDe(x)||0))>=900; // no início da época ainda não diz nada
  if(k==='salario')return!!salarioDe(j)&&eq.reduce((s,x)=>s+(minutosDe(x)||0),0)>9000;
  return minutosDe(j)>=limite('notaMin');
}
// [situação, frase, classe]
function seguimento(x,agora){
  const[k,id]=[x.alerta.slice(0,x.alerta.indexOf(':')),x.alerta.slice(x.alerta.indexOf(':')+1)],j=jogadores.get(id),a=agora.find(y=>y.chave===x.alerta);
  if(!j||!plantelAtual().includes(j))return['saiu','Já não está no plantel',''];
  const novos=ultimaData>x.base.data,desde=diaCurto(x.base.data);
  if(a&&a.urg>x.base.urg)return['piorou','Piorou desde '+desde,'mau'];
  if(!novos)return['espera','Por confirmar na próxima importação',''];
  // estes três vivem das estatísticas: sem estatísticas trazidas depois da decisão, repetem-se as antigas e não dizem nada
  if(['minutos','salario','destaque'].includes(k)&&!(historias.get(id)||[]).some(r=>r.data>x.base.data&&r.campos.Jogos!==undefined))return['semdados','Os dados novos não chegam para confirmar',''];
  if(a)return['aberto','Ainda por resolver desde '+desde,'aviso'];
  if(!daParaConfirmar(k,id))return['semdados','Os dados novos não chegam para confirmar',''];
  return['resolvido','Resolvido, confirmado a '+diaCurto(ultimaData),'ok'];
}
const acaoDe=x=>acoesDe[x.alerta.split(':')[0]]?.find(y=>y[0]===x.acao)?.[1]||x.texto;
async function decidir(a,[acao,nome,plano]){
  const velha=decisaoDe(a.chave);
  if(plano)await gravar([],[],[{texto:'',...notas.get(a.j.id),id:a.j.id,plano:{...planoDe(a.j.id),estado:plano},quando:Date.now()}]);
  await guardarDecisao({...velha||{id:'decisao-'+Date.now().toString(36)+Math.random().toString(36).slice(2),tipo:'decisao',criada:ultimaData,feita:'',prazo:'',estado:'decidido',prioridade:false},
    jogador:a.j.id,texto:`${nome}: ${curtoNome(a.j)}`,alerta:a.chave,acao,base:{data:ultimaData,urg:a.urg,texto:a.texto}});
}
// Abrir o problema: o que se passa e o que se pode fazer
function abrirProblema(a){
  const x=decisaoDe(a.chave),s=x&&seguimento(x,alertas());
  const d=folha(tiposAlerta[a.k][2],`${curtoNome(a.j)} · ${nomeGrupo(equipaDe(a.j).g)}`,
    el('p',{textContent:a.texto}),
    x&&el('p',{className:s[2]},`Decidiste: ${acaoDe(x)}. ${s[1]}.`,x.base.texto!==a.texto&&el('small',{style:'display:block',textContent:'Na altura: '+x.base.texto})),
    el('h3',{textContent:x?'Mudar de decisão':'O que vais fazer?'}),
    el('div',{className:'escolhas-d'},...acoesDe[a.k].map(o=>botaoS(o[1],null,async()=>{d.close();await decidir(a,o)},x?.acao===o[0]?'':'sec'))),
    a.k==='lesao'&&el('a',{className:'botao sec',href:'#onze',textContent:'Ver o Onze'}),
    el('a',{className:'botao sec',href:'#j/'+encodeURIComponent(a.j.id),textContent:'Ficha do jogador'}),
    x&&botaoS('Retirar a decisão',null,async()=>{d.close();await guardarDecisao({...x,apagado:true})}),
    vazio('A app não mexe no FM. Fazes lá, e a próxima importação diz se o alerta desapareceu.'));
}
// Por baixo de cada motivo: decidir, ou a situação do que já se decidiu
function linhaDecisao(a){
  const x=decisaoDe(a.chave),s=x&&seguimento(x,alertas());
  return botaoS(x?`${acaoDe(x)} · ${s[1]}`:'Decidir',`${x?'Ver a decisão':'Decidir'}: ${tiposAlerta[a.k][2]}, ${curtoNome(a.j)}`,()=>abrirProblema(a),'sec decidir '+(x?'tomada '+s[2]:''));
}
function seccaoSeguimento(){
  const l=decisoes.filter(x=>x.alerta&&!x.feita);if(!l.length)return'';
  const agora=alertas(),ordem=['piorou','aberto','espera','semdados','resolvido','saiu'];
  const linhas=l.map(x=>({x,s:seguimento(x,agora),a:agora.find(a=>a.chave===x.alerta),j:jogadores.get(x.jogador)})).sort((a,b)=>ordem.indexOf(a.s[0])-ordem.indexOf(b.s[0]));
  return el('section',{className:'seguimento'},el('h2',{textContent:`Decisões a acompanhar (${l.length})`}),el('ul',{className:'mov'},...linhas.map(({x,s,a,j})=>
    el('li',{},el('span',{className:'quem'},el('strong',{textContent:x.texto}),el('small',{className:s[2],textContent:s[1]}),j&&el('small',{},ligacao(j))),
      ['resolvido','saiu'].includes(s[0])?botaoS('Fechar','Fechar: '+x.texto,()=>guardarDecisao({...x,feita:ultimaData})):a?botaoS('Abrir','Abrir: '+x.texto,()=>abrirProblema(a)):botaoS('Retirar','Retirar: '+x.texto,()=>guardarDecisao({...x,apagado:true}))))));
}

/* Os alertas como eram na importação anterior: volta-se a calcular só com o que se sabia nessa data */
function alertasEm(data){
  const agora=[jogadores,ultimaData];
  try{jogadores=atuais([...historias.values()].flat().filter(r=>r.data<=data));ultimaData=data;return alertas()}
  finally{[jogadores,ultimaData]=agora}
}
function continuidade(){
  const datas=[...new Set([...historias.values()].flat().map(r=>r.data))].sort();if(datas.length<2)return null;
  const de=datas.at(-2),antes=alertasEm(de),agora=alertas(),tinha=new Map(antes.map(a=>[a.chave,a])),ha=new Set(agora.map(a=>a.chave)),ids=new Set(plantelAtual().map(j=>j.id));
  return{de,novos:agora.filter(a=>!tinha.has(a.chave)),piores:agora.filter(a=>tinha.get(a.chave)?.urg<a.urg),
    resolvidos:antes.filter(a=>!ha.has(a.chave)&&ids.has(a.j.id)&&daParaConfirmar(a.k,a.j.id)),
    decisoes:decisoes.filter(x=>x.alerta&&!x.feita).map(x=>({x,s:seguimento(x,agora)}))};
}
const contar=(n,um,muitos)=>n&&`${n} ${n===1?um:muitos}`;
function resumoContinuidade(c){
  const d=k=>c.decisoes.filter(y=>k.includes(y.s[0])).length;
  return[contar(c.novos.length,'alerta novo','alertas novos'),contar(c.piores.length,'piorou','pioraram'),contar(c.resolvidos.length,'resolvido','resolvidos'),
    contar(d(['aberto','piorou']),'decisão por cumprir','decisões por cumprir'),contar(d(['resolvido','saiu']),'decisão cumprida','decisões cumpridas')].filter(Boolean).join(' · ');
}
function seccaoContinuidade(){
  const c=continuidade();if(!c)return'';
  const grupo=(t,l,texto)=>l.length>0&&el('div',{},el('div',{className:'sub',textContent:`${t} (${l.length})`}),...ateN(l.map(a=>cadaUm(a.j,`${tiposAlerta[a.k][2]}. ${texto?texto+' ':''}${a.texto}`,!texto&&botaoS('Abrir','Abrir: '+tiposAlerta[a.k][2]+', '+curtoNome(a.j),()=>abrirProblema(a)))),3));
  const corpo=[grupo('Passou a exigir atenção',[...c.piores,...c.novos]),grupo('Deixou de ser problema',c.resolvidos,'Antes:'),
    c.decisoes.length>0&&el('div',{},el('div',{className:'sub',textContent:`As tuas decisões (${c.decisoes.length})`}),el('ul',{className:'mov'},...c.decisoes.map(({x,s})=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:x.texto}),el('small',{className:s[2],textContent:s[1]}))))))].filter(Boolean);
  return el('section',{className:'continuidade'},el('h2',{textContent:'Desde a última importação'}),el('small',{textContent:'Comparado com '+diaCurto(c.de)}),...corpo.length?corpo:[vazio('Os alertas são os mesmos.')]);
}

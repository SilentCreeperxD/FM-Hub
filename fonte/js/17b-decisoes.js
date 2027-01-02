/* ---------- O que mudou desde a importação anterior ---------- */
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
/* Os alertas como eram na importação anterior: volta-se a calcular só com o que se sabia nessa data */
function alertasEm(data){
  const feitos=alertasFeitos.get('em '+data);if(feitos)return[...feitos];
  const agora=[jogadores,ultimaData];
  try{jogadores=atuais([...historias.values()].flat().filter(r=>r.data<=data));ultimaData=data;const l=fazerAlertas();alertasFeitos.set('em '+data,l);return[...l]}
  finally{[jogadores,ultimaData]=agora}
}
function continuidade(){
  const datas=[...new Set([...historias.values()].flat().map(r=>r.data))].sort();if(datas.length<2)return null;
  const de=datas.at(-2),antes=alertasEm(de),agora=alertas(),tinha=new Map(antes.map(a=>[a.chave,a])),ha=new Set(agora.map(a=>a.chave)),ids=new Set(plantelAtual().map(j=>j.id));
  return{de,novos:agora.filter(a=>!tinha.has(a.chave)),piores:agora.filter(a=>tinha.get(a.chave)?.urg<a.urg),
    resolvidos:antes.filter(a=>!ha.has(a.chave)&&ids.has(a.j.id)&&daParaConfirmar(a.k,a.j.id))};
}
const contar=(n,um,muitos)=>n&&`${n} ${n===1?um:muitos}`;
function resumoContinuidade(c){
  return[contar(c.novos.length,'alerta novo','alertas novos'),contar(c.piores.length,'piorou','pioraram'),contar(c.resolvidos.length,'resolvido','resolvidos')].filter(Boolean).join(' · ');
}
function seccaoContinuidade(){
  const c=continuidade();if(!c)return'';
  const grupo=(t,l,texto)=>l.length>0&&el('div',{},el('div',{className:'sub',textContent:`${t} (${l.length})`}),...ateN(l.map(a=>cadaUm(a.j,`${tiposAlerta[a.k][2]}. ${texto?texto+' ':''}${a.texto}`)),3));
  const corpo=[grupo('Passou a exigir atenção',[...c.piores,...c.novos]),grupo('Deixou de ser problema',c.resolvidos,'Antes:')].filter(Boolean);
  return el('section',{className:'continuidade'},el('h2',{textContent:'Desde a última importação'}),el('small',{className:'comparado',textContent:'Comparado com '+diaCurto(c.de)}),...corpo.length?corpo:[vazio('Os alertas são os mesmos.')]);
}

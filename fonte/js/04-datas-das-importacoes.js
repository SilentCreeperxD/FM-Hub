/* ---------- Datas das importações ---------- */
const iso=t=>new Date(t).toISOString().slice(0,10),maisDias=(d,n)=>iso(Date.parse(d)+n*864e5);
// Nascimento e idade dizem entre que dias pode ter sido feita a exportação. null se não chegar para saber.
function janelaIdades(registos){
  let de='',ate='9999',n=0;
  for(const r of registos){
    const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(r.campos['Data Nasc.']||jogadores.get(r.id)?.campos['Data Nasc.']||''),i=parseInt(r.campos.Idade);
    if(!m||!Number.isFinite(i))continue;
    const anos=x=>iso(Date.UTC(+m[3]+x,m[2]-1,+m[1])),a=anos(i),b=maisDias(anos(i+1),-1);
    if(a>de)de=a;if(b<ate)ate=b;n++;
  }
  return n>=5&&de<=ate?{de,ate}:null;
}
// O que não bate certo numa data; '' se nada. As idades valem mais do que a distância às outras importações.
function estranheza(data,registos,outras){
  const j=janelaIdades(registos);
  if(j)return data>=j.de&&data<=j.ate?'':`As idades dos jogadores apontam para ${j.de===j.ate?dataPt(j.de):`uma data entre ${dataPt(j.de)} e ${dataPt(j.ate)}`}.`;
  const perto=Math.min(...outras.map(d=>Math.abs(Date.parse(d)-Date.parse(data))/864e5));
  return outras.length&&perto>400?'Fica a mais de um ano das outras importações.':'';
}
// Muda a data de uma importação, ou apaga-a (para = ''). Tudo numa só transacção.
async function mudarImportacao(de,para){
  const t=db.transaction(['registos','notas','historia'],'readwrite'),fim=feito(t),[loja,lojaNotas,lojaHist]=['registos','notas','historia'].map(n=>t.objectStore(n));
  fim.catch(()=>{});
  try{
    const[rs,ns,d]=await Promise.all([loja.getAll(),lojaNotas.getAll(),lojaHist.get('definicoes')].map(pedido)),agora=Date.now();
    const la=new Map(rs.filter(r=>r.data===para).map(r=>[r.id,r])),antiga=rs.map(r=>r.data).sort().at(-1);
    for(const r of rs)if(r.data===de){
      loja.delete([r.id,de]);
      if(para)loja.put(la.has(r.id)?fundir(la.get(r.id),r):{...r,data:para});
    }
    const ultima=[...rs.map(r=>r.data).filter(x=>x!==de),para].sort().at(-1);
    if(ultima){
      // a equipa escolhida à mão e os alertas adiados guardam datas de jogo: seguem a correcção
      const troca=x=>x===de?para||ultima:x;
      for(const n of ns)if(n.grupos?.some(x=>x.de===de||x.em===de))
        lojaNotas.put({...n,quando:agora,grupos:n.grupos.map(x=>({...x,de:troca(x.de),em:troca(x.em)})).sort((a,b)=>a.de.localeCompare(b.de))});
    }
    // fica registado o que saiu, para uma cópia antiga não o trazer de volta sem perguntar
    const apagadas={...d?.apagadas,[de]:agora},x={...d,id:'definicoes',tipo:'definicoes',quando:agora,apagadas};
    if(para)delete apagadas[para];
    if(d?.adiados&&ultima&&antiga===de)x.adiados=Object.fromEntries(Object.entries(d.adiados).map(([k,v])=>[k,v>maisDias(ultima,30)?maisDias(ultima,30):v]));
    lojaHist.put(x);
  }catch(e){try{t.abort()}catch{}throw e}
  await fim;marcarAlteracoes(['importação '+de,...para?['importação '+para]:[]]);
}
const nJogadores=n=>n===1?'1 jogador':n+' jogadores';
function corrigirImportacao(data){
  const daqui=[...historias.values()].flat().filter(r=>r.data===data),datas=[...new Set([...historias.values()].flat().map(r=>r.data))].filter(d=>d!==data);
  const nova=el('input',{type:'date',value:data}),erro=el('small',{className:'mau',role:'alert'}),aviso_=estranheza(data,daqui,datas);
  const d=el('dialog',{className:'pergunta',ariaLabel:'Corrigir importação'}),botao=(t,classe,f)=>el('button',{type:'button',className:classe,textContent:t,onclick:f});
  const fazer=async(para,feito_)=>{
    d.close();const msg=$('msgHistorico');
    try{await mudarImportacao(data,para);await esquecerAnular();await mostrar();msg.className='resultado ok';msg.textContent=feito_}
    catch{msg.className='resultado mau';msg.textContent='Não consegui guardar. Nada foi alterado.'}
  };
  const mudar=async()=>{
    const para=nova.value;
    if(!para||para===data)return erro.textContent='Escolhe uma data diferente.';
    const est=estranheza(para,daqui,datas),la=new Set([...historias.values()].flat().filter(r=>r.data===para).map(r=>r.id)),juntos=daqui.filter(r=>la.has(r.id)).length;
    if((est||juntos)&&!await perguntar(`Mudar de ${dataPt(data)} para ${dataPt(para)}?`+(juntos?`\nJá há dados de ${nJogadores(juntos)} em ${dataPt(para)}. Juntam-se e, onde forem diferentes, fica o que importaste por último.`:''),'Mudar data',est&&el('p',{className:'aviso-data',textContent:est})))return;
    fazer(para,`Importação de ${dataPt(data)} passou para ${dataPt(para)}.`);
  };
  const apagar=async()=>{
    const so=daqui.filter(r=>historias.get(r.id).length===1).length;
    if(await perguntar(`Apagar os dados de ${nJogadores(daqui.length)} importados em ${dataPt(data)}?\n`+(so?`${so===1?'1 deles só existe':so+' deles só existem'} nesta data e ${so===1?'deixa':'deixam'} de aparecer no plantel.\n`:'')
      +'As outras datas, fotografias, notas e perfis ficam como estão. Para voltar atrás é preciso uma cópia de segurança.','Apagar'))fazer('',`Importação de ${dataPt(data)} apagada.`);
  };
  d.append(...[el('p',{textContent:`Importação de ${dataPt(data)}, com ${nJogadores(daqui.length)}.`}),aviso_&&el('p',{className:'aviso-data',textContent:aviso_}),el('label',{},'Data certa no jogo',nova),erro,
    el('div',{className:'accoes tres-accoes'},botao('Mudar data','',mudar),botao('Apagar importação','sec apaga',apagar),botao('Cancelar','sec',()=>d.close()))].filter(Boolean));
  d.onclose=()=>d.remove();document.body.append(d);d.showModal();
}

// "A; B; mais 2 por identificar" ou "Nenhuma"
function lerCaracteristicas(d){
  const t=d?.['Características'];if(!t)return null;
  const l=t.split(/\s*;\s*/).filter(Boolean),faltam=+(l.at(-1)?.match(/^(?:mais )?(\d+) por identificar$/)?.[1]||0);
  return{l:l.filter(x=>x!=='Nenhuma'&&!/por identificar$/.test(x)),faltam};
}

// O Sync estima as estrelas do jogo. Só enchem o que ninguém pôs, e fica dito quais são: `estimadas` nunca se grava.
function comEstimativa(p){
  const falta=['capAtual','capPotencial','reputacao'].filter(k=>p[k]==null&&p.estimativa?.[k]!=null);
  return falta.length?{...p,...Object.fromEntries(falta.map(k=>[k,p.estimativa[k]])),estimadas:falta}:p;
}
const estimada=(p,k)=>!!p?.estimadas?.includes(k),aprox=(p,k)=>estimada(p,k)?'≈ ':'';
// Nos jovens o jogo mostra um intervalo de potencial: estrelas douradas até ao mínimo e brancas até ao máximo
const ate=(p,k)=>k==='capPotencial'&&estimada(p,k)&&p.estimativa.capPotencialMax>p[k]?p.estimativa.capPotencialMax:null;
const textoEstrelas=(p,k)=>aprox(p,k)+dec1(p[k])+(ate(p,k)?' a '+dec1(ate(p,k)):'')+'★';

// Junta dois prints do mesmo jogador: o que vem vazio no novo não apaga o antigo.
// Cada secção guarda a data do print de onde veio.
function juntarPrint(a,b){
  const r={...a,id:b.id,data:b.data,quando:b.quando};
  for(const k of ['capAtual','capPotencial','reputacao','destaque','atributosChave','contrato','oficiais','camisola','premios'])if(b[k]!=null)r[k]=b[k];
  if(b.estimativa)r.estimativa=b.estimativa;
  // o save só guarda os torneios dos últimos anos: juntam-se aos das importações anteriores
  if(a.torneios||b.torneios){
    const m=new Map();for(const t of[...a.torneios||[],...b.torneios||[]]){const k=t.ano+' '+t.nome;m.set(k,{...t,jogos:Math.max(t.jogos,m.get(k)?.jogos||0)})}
    r.torneios=[...m.values()];
  }
  // `null` quer dizer que não está lesionado; sem o campo, não se sabe
  if('lesao' in b){r.lesao=b.lesao;r.dataLesao=b.dataLesao||b.data}
  if('castigo' in b){r.castigo=b.castigo;r.dataCastigo=b.dataCastigo||b.data}
  r.posicoes=Object.keys(b.posicoes||{}).length?b.posicoes:a.posicoes||{};
  r.dados={...a.dados,...b.dados};
  // o save dá características por identificar: se o print as tem todas e são as mesmas, fica o print
  {const x=lerCaracteristicas(a.dados),y=lerCaracteristicas(b.dados);if(x&&y&&!x.faltam&&y.faltam&&x.l.length===y.l.length+y.faltam&&y.l.every(t=>x.l.some(u=>simples(u)===simples(t))))r.dados['Características']=a.dados['Características']}
  for(const[k,quando,extra]of[['funcoes','dataFuncoes'],['stats','dataStats','total'],['carreira','dataCarreira','carreiraTotal']]){
    const de=b[k]?.length?b:a;
    r[k]=de[k]||[];
    if(r[k].length){r[quando]=de[quando]||de.data;if(extra){if(de[extra]!=null)r[extra]=de[extra];else delete r[extra]}}
  }
  // O historial mais recente pode começar mais tarde (o Sync só tem o que se passou desde o início da carreira): as épocas anteriores vêm do outro
  if(a.data&&a.data!==b.data&&b.carreira?.length&&a.carreira?.length){
    const primeiro=Math.min(...b.carreira.map(x=>parseInt(x.ano)));
    r.carreira=[...b.carreira,...a.carreira.filter(x=>parseInt(x.ano)<primeiro)];
  }
  // O save só tem o preço da compra; o historial do jogo pode mostrar mais. Da mesma compra fica o valor mais alto
  if(b.carreira?.length&&a.carreira?.length){
    const preco=t=>/^[\d.,]+\s?[mM]?\s?[€£]$/.test(t||'')?valorNum(t):null,chave=x=>parseInt(x.ano)+'|'+simples(x.equipa),antes=new Map(a.carreira.map(x=>[chave(x),x.info]));
    r.carreira=r.carreira.map(x=>{const v=antes.get(chave(x));return preco(x.info)!==null&&preco(v)>preco(x.info)?{...x,info:v}:x});
  }
  return r;
}

// Colunas de estatísticas: valem em conjunto, só da exportação de onde vieram
const colunasEstat=['Jogos','Mins','Gls','Ast','Cl Med','HdJ','% Remates','% Passe','Fnt/90','Des G','Pens','Amr','Vermelhos'];
const semEstat=c=>Object.fromEntries(Object.entries(c||{}).filter(([k])=>!colunasEstat.includes(k)));

// Estado atual de cada jogador: o valor mais recente de cada campo.
function atuais(registos){
  const m=new Map();
  for(const r of [...registos].sort((a,b)=>a.data.localeCompare(b.data))){
    const j=m.get(r.id);
    if(!j){m.set(r.id,{id:r.id,ultima:r.data,campos:{...r.campos}});continue}
    // as estatísticas novas substituem as antigas todas, mesmo as que já não vêm
    if(r.campos.Jogos!==undefined)for(const k of colunasEstat)delete j.campos[k];
    j.ultima=r.data;Object.assign(j.campos,r.campos);
  }
  for(const j of m.values())j.campos={...j.campos};
  return m;
}


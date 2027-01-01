/* ---------- Carreiras ---------- */
// ids: a identificação que o Sync lê do save. Uma exportação do FM não a traz.
const juntarCarreira=(a,b)=>a||b?{...a,...b,ids:[...new Set([...a?.ids||[],...b?.ids||[]])]}:null;
// carreira de teste, criada no modo de programador: não conta, não se exporta e não recebe ficheiros das outras
const emTeste=()=>!!(carreiras.lista[carreiras.aberta]?.teste||defs.teste);
const idsDaqui=()=>defs.carreira?.ids||[],idsDe=c=>[...new Set([c.carreira?.id,...(c.historia||[]).find(x=>x.id==='definicoes')?.carreira?.ids||[]].filter(Boolean))];
const comuns=(a,b)=>a.some(x=>b.includes(x));
const nomeCarreira=base=>{const c=carreiras.lista[base];return c?.nome||c?.clube||(c?.data?'Carreira sem clube':'Carreira sem dados')};
const descreverCarreira=base=>[nomeCarreira(base),carreiras.lista[base]?.data&&dataPt(carreiras.lista[base].data)].filter(Boolean).join(', ');
const outrasCarreiras=()=>Object.keys(carreiras.lista).filter(b=>b!==carreiras.aberta).sort((a,b)=>nomeCarreira(a).localeCompare(nomeCarreira(b),'pt'));
function anotarCarreira(){
  carreiras.lista[carreiras.aberta]={...carreiras.lista[carreiras.aberta],nome:defs.carreira?.nome||'',clube:clubeBase,data:ultimaData||'',ids:idsDaqui()};
  // enquanto se escolhe onde fica um ficheiro, a carreira aberta ao arrancar continua a ser a de antes
  if(!carreiras.aExperimentar)escreverCarreiras();
}
// Se a lista se perdeu, as bases continuam cá: lê de cada uma o nome, a data e a identificação
async function acharCarreiras(){
  const nomes=(await indexedDB.databases?.().catch(()=>null))?.map(x=>x.name);if(!nomes)return;
  for(const base of Object.keys(carreiras.lista))if(base!==carreiras.aberta&&!nomes.includes(base))delete carreiras.lista[base];
  for(const base of nomes.filter(n=>n===basePrincipal||n?.startsWith(basePrincipal+'-')))if(!carreiras.lista[base]){
    const b=await abrir(base).catch(()=>null);if(!b)continue;
    const t=b.transaction(['registos','historia']),[rs,h]=await Promise.all([t.objectStore('registos').getAll(),t.objectStore('historia').getAll()].map(pedido)),d=h.find(x=>x.id==='definicoes');b.close();
    if(!rs.length&&!h.length){if(base!==carreiras.aberta)await pedido(indexedDB.deleteDatabase(base)).catch(()=>{});continue}
    const clubes={},data=rs.map(x=>x.data).sort().at(-1)||'';
    for(const x of rs)if(x.data===data&&x.campos.Clube&&x.campos.Clube!=='VIZ')clubes[x.campos.Clube]=(clubes[x.campos.Clube]||0)+1;
    carreiras.lista[base]={nome:d?.carreira?.nome||'',clube:Object.keys(clubes).sort((a,b)=>clubes[b]-clubes[a])[0]||'',data,ids:d?.carreira?.ids||[],...d?.teste?{teste:true}:{},...d?.exemplo?{exemplo:true}:{}};
  }
  if(!carreiras.lista[carreiras.aberta]&&carreiras.aberta!==basePrincipal&&!nomes.includes(carreiras.aberta))carreiras.aberta=Object.keys(carreiras.lista)[0]||basePrincipal;
}
const ligarBase=async base=>{const nova=await abrir(base);db?.close();db=nova;carreiras.aberta=base;db.onversionchange=()=>db.close()};
const baseNova=()=>basePrincipal+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
// Recarregar é a forma segura de mudar: nenhum ecrã fica com escolhas da outra carreira
function mudarCarreira(base,recado,onde='#hoje'){
  carreiras.aberta=base;delete carreiras.aExperimentar;escreverCarreiras();
  try{if(recado)sessionStorage.setItem('fmhub.recado',JSON.stringify(recado))}catch{}
  history.replaceState(null,'',onde);location.reload();
}
async function carreiraNova(){
  if(!await perguntar('Abrir uma carreira nova, sem dados?\nA que tens aberta fica guardada e podes voltar a ela quando quiseres.','Criar carreira'))return;
  const base=baseNova();carreiras.lista[base]={nome:'',clube:'',data:'',ids:[]};mudarCarreira(base,null,'#dados');
}
async function apagarBase(base){
  if(base===carreiras.aberta)db.close();
  await new Promise((ok,erro)=>{const r=indexedDB.deleteDatabase(base);r.onsuccess=ok;r.onerror=()=>erro(r.error);r.onblocked=()=>erro(Error('blocked'))});
  await esquecerAnular(base);
  delete carreiras.lista[base];try{localStorage.removeItem(chaveCopia(base))}catch{}
}
function editarCarreira(){
  const nome=el('input',{value:defs.carreira?.nome||'',maxLength:40,placeholder:clubeBase||'Nome'}),d=el('dialog',{className:'pergunta',ariaLabel:'Editar carreira'}),erro=el('small',{className:'mau',role:'alert'});
  const botao=(t,classe,f)=>el('button',{type:'button',className:classe,textContent:t,onclick:f});
  const guardar=async()=>{try{await guardarDefs({carreira:{ids:idsDaqui(),nome:nome.value.trim()}});d.close()}catch{erro.textContent='Não consegui guardar.'}};
  const apagar=async()=>{
    d.close();if(!await perguntar(`Apagar a carreira ${descreverCarreira(carreiras.aberta)}?\nSaem deste aparelho os jogadores, fotografias, notas e perfis dela. As outras carreiras ficam como estão. Para voltar atrás é preciso uma cópia de segurança.`,'Apagar carreira'))return;
    try{await apagarBase(carreiras.aberta);mudarCarreira(Object.keys(carreiras.lista)[0]||basePrincipal,null,'#dados')}
    catch{await ligarBase(carreiras.aberta);await mostrar();$('msgCarreiras').className='resultado mau';$('msgCarreiras').textContent='Não consegui apagar. Fecha as outras janelas da app e tenta outra vez.'}
  };
  d.append(el('label',{},'Nome da carreira',nome),erro,el('div',{className:'accoes tres-accoes'},botao('Guardar','',guardar),botao('Apagar carreira','sec apaga',apagar),botao('Cancelar','sec',()=>d.close())));
  d.onclose=()=>d.remove();document.body.append(d);d.showModal();
}
function mostrarCarreiras(){
  const linhaDe=(base,b)=>el('li',{className:'importacao'},el('div',{},nomeCarreira(base),el('small',{textContent:[carreiras.lista[base]?.data&&diaCurto(carreiras.lista[base].data),base===carreiras.aberta&&'aberta'].filter(Boolean).join(' · ')})),b);
  const outras=outrasCarreiras(),n=nomeCarreira(carreiras.aberta);$('carreiras').hidden=nadaGuardado()&&!outras.length;
  $('listaCarreiras').replaceChildren(linhaDe(carreiras.aberta,el('button',{type:'button',className:'sec',textContent:'Editar',ariaLabel:'Editar a carreira '+n,onclick:editarCarreira})),
    ...outras.map(b=>linhaDe(b,el('button',{type:'button',className:'sec',textContent:'Abrir',ariaLabel:'Abrir a carreira '+nomeCarreira(b),onclick:()=>mudarCarreira(b)}))));
  $('soDesta').textContent=outras.length?`Só com a carreira aberta (${n}). As outras guardam-se à parte.`:'';
}
/* Em que carreira fica um ficheiro. null: cancelado. Se for noutra, abre-a para tudo o resto (comparações, avisos, gravação) já ser com ela;
   só depois de gravar é que passa a ser a carreira do arranque. */
async function escolherCarreira(ids,registos){
  const antes=carreiras.aberta,aqui=idsDaqui(),ficar={mudou:false,desistir:async()=>{},acabar:async()=>{}};
  if(comuns(ids,aqui))return ficar;
  const doExemplo=emExemplo();
  if(emTeste()&&!doExemplo)return await perguntar('Esta é uma carreira de teste.\nO ficheiro fica só nela: a tua carreira não é atualizada.','Juntar ao teste')?ficar:null;
  const experimentar=async base=>{
    const nova=!base;base||=baseNova();
    carreiras.aExperimentar=true;await ligarBase(base);await mostrar();
    return{mudou:true,desistir:async()=>{await ligarBase(antes);if(nova)await apagarBase(base);await mostrar();delete carreiras.aExperimentar},acabar:recado=>{anotarCarreira();mudarCarreira(base,recado,'#dados')}};
  };
  // os dados verdadeiros nunca entram no clube de exemplo: vão para a carreira de quem importa, e o exemplo sai
  if(doExemplo){
    const destino=outrasCarreiras().find(b=>!carreiras.lista[b].teste&&comuns(ids,carreiras.lista[b].ids||[]))||origemDoExemplo(),vazia=!carreiras.lista[destino]?.data;
    if(!await perguntar(vazia?'Tens aberto o clube de exemplo.\nOs teus dados ficam à parte, na tua carreira, e o exemplo apaga-se deste aparelho.':`Tens aberto o clube de exemplo.\nOs dados vão para a carreira ${descreverCarreira(destino)}, e o exemplo apaga-se deste aparelho.`,'Continuar'))return null;
    const onde=await experimentar(destino),acabar=onde.acabar;
    return{...onde,acabar:async recado=>{await apagarBase(antes).catch(()=>{});if(vazia)try{sessionStorage.setItem(chaveChegada,'1')}catch{}vazia?(anotarCarreira(),mudarCarreira(destino,null,'#hoje')):acabar(recado)}};
  }
  const dona=outrasCarreiras().find(b=>!carreiras.lista[b].teste&&comuns(ids,carreiras.lista[b].ids||[]));
  if(dona)return await perguntar(`Este ficheiro é da carreira ${descreverCarreira(dona)}.\nAbro essa carreira e junto-o lá. A que está aberta não muda.`,'Abrir e continuar')?experimentar(dona):null;
  if(nadaGuardado())return ficar;
  const porque=avisoSave(registos),outroSave=ids.length>0&&aqui.length>0;
  if(!porque&&!outroSave&&!ids.length)return ficar;
  // o save diz que é outra e os jogadores também: juntar aqui nem se propõe
  const l=[...porque&&outroSave?[]:[[antes,'Juntar à carreira aberta: '+descreverCarreira(antes)]],['','Guardar numa carreira nova'],...ids.length?[]:outrasCarreiras().filter(b=>!carreiras.lista[b].teste).map(b=>[b,'Juntar a '+descreverCarreira(b)])];
  let escolha=porque||outroSave?'':antes;
  const opcoes=el('div',{role:'radiogroup',ariaLabel:'Onde fica'},...l.map(([v,t])=>el('label',{className:'marca-opcao'},el('input',{type:'radio',name:'destino',checked:v===escolha,onchange:()=>{escolha=v}}),el('span',{textContent:t}))));
  const texto=[outroSave?'O FM diz que este save é de outra carreira.':'',porque].filter(Boolean).join(' ');
  if(!await perguntar(texto?'Isto parece ser de outra carreira. Onde fica?':'Este ficheiro foi lido diretamente do save, e a app ainda não sabe a que carreira pertence. Só pergunta uma vez. Onde fica?','Continuar',el('div',{},...[texto&&el('p',{className:'aviso-data',textContent:texto}),opcoes].filter(Boolean))))return null;
  return escolha===antes?ficar:experimentar(escolha);
}
// Colunas que faltam num grupo que veio só em parte. Conta as que a app já tinha; sem dados, todas as do grupo.
function colunasEmFalta(colunas,antigos){
  const tinha=new Set(antigos.flatMap(r=>Object.keys(r.campos)));
  return[['atributos',Object.keys(nomes),k=>nomes[k]],['estatísticas',colunasEstat,k=>k]].flatMap(([t,l,nome])=>{
    const certas=l.some(k=>tinha.has(k))?l.filter(k=>tinha.has(k)):t==='atributos'?l:[],faltam=certas.filter(k=>!colunas.has(k)).map(nome);
    return faltam.length&&l.some(k=>colunas.has(k))?[`Faltam colunas de ${t}: ${faltam.slice(0,6).join(', ')}${faltam.length>6?` e mais ${faltam.length-6}`:''}.`]:[];
  });
}
// Compara o plantel de agora com o que fica depois de importar
function previaImportacao(registos,antigos,junta=(a,r)=>({id:r.id,data:r.data,campos:juntarCampos(a?.campos||{},r.campos)})){
  const chave=r=>r.id+'|'+r.data,depois_=new Map(antigos.map(r=>[chave(r),r]));let igual=true;
  for(const r of registos){
    const a=depois_.get(chave(r)),{campos}=junta(a,r);
    if(!a||Object.keys(campos).some(k=>campos[k]!==a.campos[k]))igual=false;
    depois_.set(chave(r),{id:r.id,data:r.data,campos});
  }
  if(igual)return{igual};
  const antes=atuais(antigos),depois=atuais([...depois_.values()]),v=(j,k)=>j.campos[k]&&j.campos[k]!=='-'?j.campos[k]:'';
  const p={novos:[],sobem:[],descem:[],valor:[],contrato:[],clube:[]};
  for(const id of new Set(registos.map(r=>r.id))){
    const a=antes.get(id),b=depois.get(id),nome=nomeDe(b);
    if(!a){p.novos.push([nome,[v(b,'Posição'),v(b,'Idade')&&v(b,'Idade')+' anos'].filter(Boolean).join(' · ')]);continue}
    const e=diferencas(a.campos,b.campos),mudou=(k,l,t=x=>x)=>{const x=v(a,k),y=v(b,k);if(x&&y&&x!==y&&(k!=='Valor Estimado'||valorMudou(x,y)))l.push([nome,t(x)+' → '+t(y)])};
    if(e.sobe)p.sobem.push([nome,'▲'+e.sobe,e.sobe]);if(e.desce)p.descem.push([nome,'▼'+e.desce,e.desce]);
    mudou('Valor Estimado',p.valor,valorCurto);mudou('Expira',p.contrato,dataCurta);mudou('Clube',p.clube);
  }
  for(const l of[p.sobem,p.descem])l.sort((x,y)=>y[2]-x[2]);
  return p;
}
function vistaPrevia(p,avisos,igual='Nada muda: estes dados já cá estão.'){
  const linhas=[['novos','jogador novo','jogadores novos'],['sobem','com atributos a subir'],['descem','com atributos a descer'],['valor','com outro valor estimado'],['contrato','com outro fim de contrato'],['clube','com outro clube']].filter(([k])=>p[k]?.length)
    .map(([k,um,varios])=>el('details',{},el('summary',{textContent:varios?`${p[k].length} ${p[k].length===1?um:varios}`:`${nJogadores(p[k].length)} ${um}`}),el('ul',{},...p[k].slice(0,10).map(([n,t])=>linha(n,t)),p[k].length>10&&el('li',{},el('small',{textContent:`e mais ${p[k].length-10}`})))));
  return el('div',{className:'previa'},...avisos.map(t=>el('p',{className:'aviso-data',textContent:t})),
    p.igual?vazio(igual):linhas.length?el('div',{},el('strong',{textContent:'O que muda'}),...linhas):vazio('Não muda atributos, valores, contratos nem clubes. O resto do ficheiro é guardado.'));
}


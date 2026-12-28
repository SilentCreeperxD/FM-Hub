/* ---------- Anular a última importação ----------
   Antes de importar fotografa-se o que há; depois guarda-se só o que a importação mudou, com o valor de antes.
   Fica numa base à parte, só neste aparelho: não entra nas cópias nem conta como carreira. */
const baseAnular='fmhub-anular',lojasAnular=['registos','fotos','notas','historia','prints'];
const chaveDe=(loja,x)=>loja==='registos'||loja==='prints'?[x.id,x.data]:x.id;
async function noAnular(modo,fazer){
  const r=indexedDB.open(baseAnular,1);r.onupgradeneeded=()=>r.result.createObjectStore('ultima');
  const b=await pedido(r);
  try{const t=b.transaction('ultima',modo),fim=feito(t),p=fazer(t.objectStore('ultima'));await fim;return p.result}
  finally{b.close()}
}
const lerAnular=()=>noAnular('readonly',l=>l.get(carreiras.aberta)).catch(()=>null);
const esquecerAnular=(base=carreiras.aberta)=>noAnular('readwrite',l=>l.delete(base)).catch(()=>{});
// impressão curta de um registo, para saber se alguém lhe mexeu depois da importação
function marcaDe(x){const t=JSON.stringify(x);let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return t.length+':'+(h>>>0)}
async function fotografar(){
  const listas=await Promise.all(lojasAnular.map(todos));
  return new Map(listas.flatMap((l,i)=>l.map(x=>{const loja=lojasAnular[i],chave=chaveDe(loja,x);return[JSON.stringify([loja,chave]),{loja,chave,x}]})));
}
// depois de uma importação gravada. Se não couber, a importação fica na mesma e não se oferece anular
async function guardarAnulavel(nome,antes){
  try{
    const depois=await fotografar(),mudou=[];
    for(const[k,{loja,chave,x}]of depois){const a=antes.get(k),m=marcaDe(x);if(!a||marcaDe(a.x)!==m)mudou.push({loja,chave,antes:a?.x??null,depois:m})}
    if(mudou.length)await noAnular('readwrite',l=>l.put({nome,quando:Date.now(),mudou},carreiras.aberta));
  }catch{await esquecerAnular()}
  await mostrarAnular();
}
// o que foi mudado à mão depois da importação fica como está
async function anularImportacao(){
  const u=await lerAnular();if(!u)return 0;
  const t=db.transaction(lojasAnular,'readwrite'),fim=feito(t);let ficaram=0;
  for(const m of u.mudou){
    const l=t.objectStore(m.loja);
    l.get(m.chave).onsuccess=e=>{
      const agora=e.target.result;
      if(!agora||marcaDe(agora)!==m.depois){ficaram++;return}
      m.antes?l.put(m.antes):l.delete(m.chave);
    };
  }
  await fim;
  await esquecerAnular();
  marcarAlteracoes(['importação anulada']);
  return ficaram;
}
async function mostrarAnular(){
  const s=$('anular'),u=await lerAnular();
  s.hidden=!u;
  if(!u)return;
  const quando=new Date(u.quando).toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  const b=el('button',{type:'button',className:'sec',textContent:'Anular última importação'});
  b.onclick=async()=>{
    const msg=$('msgCopia');
    if(!await perguntar(`Anular a importação de ${quando} (${u.nome})?\nOs dados voltam a estar como antes dela. O que mudaste à mão depois fica como está.`,'Anular importação'))return;
    try{
      const ficaram=await anularImportacao();await mostrar();
      msg.className='resultado ok';msg.textContent='Importação anulada.'+(ficaram?` ${ficaram===1?'1 registo mudado depois ficou':ficaram+' registos mudados depois ficaram'} como ${ficaram===1?'está':'estão'}.`:'');
    }catch{msg.className='resultado mau';msg.textContent='Não consegui anular. Nada foi alterado.'}
    msg.scrollIntoView({block:'nearest'});
  };
  s.replaceChildren(el('h2',{textContent:'Última importação'}),el('small',{style:'display:block;margin-bottom:8px',textContent:`${quando} · ${u.nome}`}),b);
}

/* ---------- Versão 8: equipas, ícones, explicações, ordenar ---------- */
const equipas=['Equipa A','Equipa B','U-23','U-21','U-19','U-18','VIZ (B)','Loans'];
// Os escalões jovens por que se estima quem não vem identificado: os que o save diz que o clube tem ou, sem isso, os portugueses
let escaloes=[['U-19',19],['U-23',23]];
function lerEscaloes(){
  const l=[...jogadores.values()].filter(j=>j.ultima===ultimaData).map(j=>j.campos['Equipa do Clube']);
  const ha=['U-18','U-19','U-21','U-23'].filter(g=>l.includes(g));
  escaloes=ha.some(g=>g==='U-18'||g==='U-21')?[...new Set([...ha,'U-21'])].sort().map(g=>[g,+g.slice(2)]):[['U-19',19],['U-23',23]];
}
let clubeBase='';
// Equipa escolhida à mão, com a data de jogo a partir da qual vale ('' = desde sempre)
const gruposDe=n=>n?.grupos||(n?.grupo?[{de:'',em:'',g:n.grupo}]:[]);
const grupoEm=(n,data)=>gruposDe(n).filter(x=>x.de<=(data||'')).at(-1)?.g||'';
function mudarGrupo(n,g,duvida){
  const l=[...gruposDe(n)],u=l.at(-1);
  if(u&&u.em===ultimaData)l[l.length-1]={...u,g}; // correcção na mesma data
  else l.push({de:!u&&duvida?'':ultimaData,em:ultimaData,g});
  return{grupo:g,grupos:l};
}
// Clube diferente do nosso manda; depois a escolha manual; depois a equipa lida do save; depois o sufixo do nome; por fim a idade (por confirmar).
function equipaDe(j){
  const c=j.campos,n=nomeFM(j);
  if(c.Clube==='VIZ')return{g:'VIZ (B)',fixo:true};
  if(c.Inf==='Emp'||c.Clube&&clubeBase&&c.Clube!==clubeBase)return{g:'Loans',fixo:true};
  const manual=grupoEm(notas.get(j.id),j.data||ultimaData);
  if(equipas.includes(manual))return{g:manual,manual:true};
  if(equipas.includes(c['Equipa do Clube']))return{g:c['Equipa do Clube'],save:true};
  if(/sub[- ]?\d+$|-\d+$/i.test(n))return{g:'Equipa A'};
  {const m=/u-?(18|19|21)$/i.exec(n);if(m)return{g:'U-'+m[1]}}
  if(/\s23$/.test(n))return{g:'U-23'};
  if(!c.Clube&&/loan/i.test(n))return{g:'Loans'};
  const i=Number(c.Idade);
  return{g:i&&escaloes.find(e=>i<=e[1])?.[0]||'Equipa A',duvida:true};
}
// 'Loans' continua a ser a chave guardada; no ecrã diz-se Emprestados
const nomeGrupo=g=>g==='Loans'?'Emprestados':g;
// Está no nosso plantel mas é de outro clube: o save diz "Emprestado a" com o nome do nosso
const veioEmprestado=j=>{const c=j.campos,fim=valorOrd(c['Fim do empréstimo']);
  return!!c['Emprestado a']&&c['Emprestado a']===clubeBase&&equipaDe(j).g!=='Loans'&&(!(fim>0)||!ultimaData||fim>=+ultimaData.replaceAll('-',''))};
const ordemEquipa=j=>equipas.indexOf(equipaDe(j).g);

Object.assign(icones,{
  dados:'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
  cofre:'M3 5h18v13H3zM6 18v2M18 18v2M12 8.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M17 9v5',
  mes:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15h6',
  epoca:'M4 18l5-6 4 3 7-9M15 6h5v5',
  anterior:'M4 12a8 8 0 1 0 3-6.200M4 4v5h5M12 8v5l3 2',
  transf:'M4 8h14l-3-3M20 16H6l3 3',
  olho:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  carteira:'M3 7h16v12H3zM3 7l12-3v3M19 11h2v4h-5v-4z',
  entra:'M12 3v12M7 10l5 5 5-5M4 20h16',sai:'M12 15V3M7 8l5-5 5 5M4 20h16',
  bilhete:'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10',
  cartao:'M3 6h18v12H3zM3 10h18M6 15h5',tv:'M3 6h18v12H3zM8 21h8M8 2l4 4 4-4',
  taca:'M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 3 2 5 4 5M17 6h4c0 3-2 5-4 5M12 14v5M8 20h8',
  coracao:'M12 20S3 14 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 14 12 20 12 20z',
  moeda:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M15 9a4 4 0 1 0 0 6M7.500 11h5M7.500 13h5',
  regua:'M8 2h8v20H8zM8 6h3M8 10h4M8 14h3M8 18h4',peso:'M5 8h14l2 13H3zM12 3a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5',
  bolo:'M4 20h16v-8H4zM4 15c3 3 5-2 8 0s5 2 8 0M12 12V8M12 4v1',
  camisola:'M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c-1 3-7 3-8 0',
  altura:'M6 6a2 2 0 1 0 .01 0M3 20v-7h6v7M18 4v16M15 7l3-3 3 3M15 17l3 3 3-3',
  peso:'M9 8a3 3 0 1 1 6 0M6 8h12l2 12H4z',
  chuteira:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 17l4-10 4 10M9.500 13.500h5', // assistências: um A num quadradinho
  pessoas:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 7M18 15c2.500.700 4 2.700 4 6',
  relogio:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
  bola:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8l4 3-1.500 4.500h-5L8 11zM12 3v5M16 11l4.500-2M14.500 15.500l3 3.500M9.500 15.500l-3 3.500M8 11L3.500 9',
  passe:'M3 17c5 0 9-3 12-9M10 7l6-1 1 6M19 19h.01',estrela:'M12 3l2.700 6 6.300.600-4.800 4.200 1.500 6.200-5.700-3.300L6.300 20l1.500-6.200L3 9.600 9.300 9z',
  amarelo:'M7 3h10v18H7z',alvo:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 12h.01'
});

// Símbolo que explica o que é: passar o rato ou tocar
const dica=(nome,texto,classe='')=>{
  const b=el('button',{type:'button',className:'dica '+classe,ariaLabel:texto},icone(nome));
  b.dataset.dica=texto;return b;
};
const balao=el('div',{id:'balao',hidden:true,role:'status'});
document.body.append(balao);
function mostrarBalao(alvo){
  balao.textContent=alvo.dataset.dica;balao.hidden=false;
  const r=alvo.getBoundingClientRect(),b=balao.getBoundingClientRect(),larg=document.documentElement.clientWidth;
  balao.style.left=Math.max(8,Math.min(larg-b.width-8,r.left+r.width/2-b.width/2))+'px';
  balao.style.top=(r.top-b.height-6<4?r.bottom+6:r.top-b.height-6)+'px';
}
const esconderBalao=()=>{balao.hidden=true};
addEventListener('click',e=>{const a=e.target.closest?.('[data-dica]');a?mostrarBalao(a):esconderBalao()});
addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const a=e.target.closest?.('[data-dica]');a?mostrarBalao(a):esconderBalao()});
addEventListener('scroll',esconderBalao,{passive:true,capture:true});
addEventListener('keydown',e=>{if(e.key==='Escape')esconderBalao()});

// Texto de uma célula -> valor que se pode ordenar (datas, "12M €", "28 (3)", "7,51")
function valorOrd(t){
  t=String(t??'').trim();
  if(!t||/^[-–]+$/.test(t))return null;
  const d=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if(d)return d[3]*1e4+d[2]*100+ +d[1];
  if(/^\d{4}\/\d\d$/.test(t))return +t.slice(0,4);
  if(/^[\d+−-]/.test(t)){
    if(/[€£]/.test(t))return(/^[−-]/.test(t)?-1:1)*valorNum(t);
    const m=t.replace('−','-').match(/^[+-]?\d+(?:[.,]\d+)?/);
    if(m)return parseFloat(m[0].replace(',','.'));
  }
  return simples(t);
}
// Sem dado fica sempre no fim, seja qual for o sentido
function cmp(a,b,desc){
  if(a==null||b==null)return a==null?(b==null?0:1):-1;
  const d=typeof a==='string'||typeof b==='string'?String(a).localeCompare(String(b),'pt'):a-b;
  return desc?-d:d;
}
const cel=(t,v,classe='')=>{const c=el('td',{textContent:t??'-',className:classe});if(v!==undefined)c.dataset.v=v??'';return c};
const fixa=(tr,onde)=>{tr.dataset.fixa=onde;return tr};
const tabela=(classe,cab,...corpos)=>el('table',{className:classe},el('thead',{},cab),...corpos.map(l=>el('tbody',{},...l)));
// Tocar num cabeçalho ordena cada bloco da tabela; títulos e totais não se mexem
function ordenavel(tab,{ini,aoMudar}={}){
  const cabs=[...tab.tHead.rows[0].cells];
  const ler=(tr,i)=>{const c=tr.cells[i];if(!c)return null;
    if(c.dataset.v!==undefined)return c.dataset.v===''?null:Number.isNaN(+c.dataset.v)?simples(c.dataset.v):+c.dataset.v;
    return valorOrd(textoPt(c))};
  const aplicar=(i,desc)=>{
    cabs.forEach((c,k)=>k===i?c.setAttribute('aria-sort',desc?'descending':'ascending'):c.removeAttribute('aria-sort'));
    for(const tb of tab.tBodies){
      const linhas=[...tb.rows],livres=linhas.filter(r=>!r.dataset.fixa).map(r=>[r,ler(r,i)]);
      livres.sort((a,b)=>cmp(a[1],b[1],desc));
      tb.append(...linhas.filter(r=>r.dataset.fixa==='topo'),...livres.map(x=>x[0]),...linhas.filter(r=>r.dataset.fixa==='fim'));
      let n=0,antes;
      livres.forEach(([r,v],k)=>{const p=r.querySelector('.pos');if(!p)return;
        if(v!==antes)n=k+1;antes=v;p.replaceChildren(v==null?'–':n<=3&&p.dataset.medalha&&(v>0||typeof v==='string')&&desc&&typeof v==='number'?selo([n,livres.length],'este ranking'):String(n))});
    }
  };
  cabs.forEach((th,i)=>{
    if(!th.textContent.trim()||th.dataset.semOrdem)return;
    const link=th.querySelector('a,.retrato');
    const b=el('button',{type:'button',className:'ord',ariaLabel:'Ordenar por '+(th.dataset.nome||textoPt(th))},...(link?['⇅']:th.childNodes));
    th.append(b);
    b.onclick=()=>{
      const antes=th.getAttribute('aria-sort');
      const texto=[...tab.tBodies].some(tb=>[...tb.rows].some(r=>!r.dataset.fixa&&typeof ler(r,i)==='string'));
      const desc=antes?antes==='ascending':!texto;
      aplicar(i,desc);aoMudar?.(i,desc);
    };
  });
  if(ini)aplicar(...ini);
  return tab;
}
// Barra para ordenar listas: modos = [[nome, posição do valor em li.chaves, começa a descer]]
function barraOrdem(listas,modos){
  const originais=listas.map(u=>[...u.children]);
  let modo=-1,desc=false;
  const bots=[['Padrão'],...modos].map(([nome,k,d],i)=>{
    const b=el('button',{type:'button',textContent:nome,ariaPressed:String(!i)});
    b.onclick=()=>{
      if(!i)modo=-1;else if(modo===i)desc=!desc;else{modo=i;desc=!!d}
      bots.forEach((x,n)=>{x.ariaPressed=String(n===(i?modo:0));x.textContent=(n?modos[n-1][0]:'Padrão')+(i&&n===modo?desc?' ↓':' ↑':'')});
      listas.forEach((u,n)=>u.append(...i?[...originais[n]].sort((a,b)=>cmp(a.chaves?.[k],b.chaves?.[k],desc)):originais[n]));
    };
    return b;
  });
  return el('div',{className:'ordenar',role:'group',ariaLabel:'Ordenar'},...bots);
}
const comChaves=(li,...v)=>Object.assign(li,{chaves:v});
const listaValores=(itens,rotulos=['Nome','Valor'])=>{ // itens: [nome, texto, número]
  const ul=el('ul',{},...itens.map(([a,t,n,no])=>comChaves(el('li',{},no||el('span',{textContent:a}),t instanceof Node?t:el('small',{textContent:t})),simples(a),n)));
  return itens.length>1?el('div',{},barraOrdem([ul],[[rotulos[0],0],[rotulos[1],1,true]].filter(m=>m[0])),ul):ul;
};

const etiqueta=v=>v&&el('span',{className:'etiqueta',textContent:v});
const paisPorNome=Object.fromEntries(Object.entries(paises).map(([k,[n]])=>[n,k]));
const codigoPais=j=>{const c=j.campos.Nac;return c||paisPorNome[prints.get(j.id)?.dados.Nacionalidade]};
const bandeira=(cod,classe='')=>paises[cod]&&el('img',{className:'bandeira '+classe,src:'data:image/webp;base64,'+paises[cod][1],alt:paises[cod][0],title:paises[cod][0]});

// Pés em 1 a 5, como no EA. O FM tem 6 níveis: "Bastante Forte" e "Forte" contam ambos 4.
const niveisPe={'muito fraco':1,fraco:2,razoavel:3,'bastante forte':4,forte:4,'muito forte':5};
const textosPes=j=>{const c=j.campos,d=prints.get(j.id)?.dados||{};return[c['Pé Esquerdo']||d['Pé esquerdo'],c['Pé Direito']||d['Pé direito']]};
const niveisPes=j=>{const l=textosPes(j).map(t=>niveisPe[simples(t||'')]);return l.every(Boolean)?l:null};
function pes(j){
  const l=niveisPes(j);if(!l)return null;
  const[ne,nd]=l,[e,r]=textosPes(j);
  const pe=(n,x,espelho)=>svg('g',{transform:`translate(${x} 0)`},
    svg('path',{class:n===Math.max(ne,nd)?'pe bom':'pe',transform:espelho?'translate(26 0) scale(-1 1)':'',
      d:'M9 1C17 0 24 6 24 15c0 6-3 9-3 14 0 6 1 9-1 13-3 5-11 5-13 0-2-5 0-9-1-15C5 21 2 18 2 11 2 6 4 2 9 1z'}),
    svg('text',{x:13,y:28},String(n)));
  const b=el('button',{type:'button',className:'pes',ariaLabel:`Pé esquerdo ${ne} em 5, pé direito ${nd} em 5`},
    svg('svg',{viewBox:'0 0 60 47','aria-hidden':'true'},pe(ne,2,true),pe(nd,32,false)));
  b.dataset.dica=`Pé esquerdo: ${e} · Pé direito: ${r}`;
  return b;
}

// Melhor posição (uma só) segundo a exportação; senão a do print
// Numa época passada não conta um print tirado depois dela
function printDe(j){
  if(!j.data)return prints.get(j.id);
  return printsTodos.filter(p=>p.id===j.id&&epocaDe(p.data)<=epocaDe(j.data)).reduce((a,p)=>juntarPrint(a||{},p),undefined);
}
function melhorPos(j){
  for(const k of ['Melhor Pos#2','Melhor Pos']){const s=posicoesDe(j.campos[k]);if(s.size===1)return[...s][0]}
  return printDe(j)?.destaque||null;
}


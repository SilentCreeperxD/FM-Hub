/* ---------- Idioma ---------- */
// A app é escrita em português. Em inglês, traduz-se só o que aparece no ecrã (texto, atributos e desenhos):
// os dados guardados, as chaves e a lógica ficam sempre em português.
const EM_INGLES=(()=>{try{
  // num aparelho que nunca abriu a app, começa no idioma dele; depois manda sempre a escolha do globo
  if(localStorage.getItem('idioma')===null&&!Object.keys(localStorage).some(k=>k.startsWith('fmhub.')))
    localStorage.setItem('idioma',(navigator.languages?.length?navigator.languages:[navigator.language||'pt']).some(l=>/^pt\b/i.test(l))?'pt':'en');
  return localStorage.getItem('idioma')==='en';
}catch{return false}})();
// siglas de uma ou duas letras: no dicionário confundiam-se com as iniciais dos jogadores
const emIngles=(pt,en)=>EM_INGLES?en:pt;
const papelCurto=s=>EM_INGLES?traduzir(s+'-De').replace(/-De$/,''):s;
const ATRIBUTOS_COM_TEXTO=['aria-label','placeholder','title','data-dica','alt'];
// texto em português de um elemento, mesmo depois de traduzido: é o que a lógica da app deve ler
const textoPt=e=>!EM_INGLES?e.textContent:e.nodeType===3?(e.__en===e.nodeValue?e.__pt:e.nodeValue):[...e.childNodes].map(textoPt).join('');
const atributoPt=(e,a)=>{const g=e.__atr?.[a];return g&&g[1]===e.getAttribute(a)?g[0]:e.getAttribute(a)};
const traduzir=(()=>{
  const limpa=s=>s.replace(/[ \t\r\n]+/g,' ').trim(),escapa=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const exato=new Map,minusculas=new Map,moldes=[],feitos=new Map;
  // textos de várias frases valem também frase a frase, quando as duas línguas têm as mesmas
  const entradas=Object.entries(INGLES),frasesDe=s=>s.split(/(?<=[.?!])\s+(?=[\p{Lu}\d{])/u);
  for(const[pt,en]of[...entradas]){
    const a=frasesDe(pt),b=frasesDe(en);if(a.length<2||a.length!==b.length||/\{\d/.test(en))continue;
    if(a.every((x,i)=>x.split('{}').length===b[i].split('{}').length))a.forEach((x,i)=>{if(!Object.hasOwn(INGLES,x)&&/\p{L}{3}.* /u.test(x))entradas.push([x,b[i]])});
  }
  for(const[pt,en]of entradas){
    if(!pt.includes('{}')){exato.set(pt,en);const m=pt.toLowerCase();if(!minusculas.has(m))minusculas.set(m,en);continue}
    const fixo=pt.replaceAll('{}','');
    if(!/\p{L}{2}|\p{L}.*\p{L}| \p{L} /u.test(fixo))continue;
    moldes.push({re:new RegExp('^'+pt.split('{}').map(escapa).join('(.*?)')+'$','su'),en,peso:fixo.length,
      chave:pt.split('{}').reduce((a,b)=>b.length>a.length?b:a)});
  }
  moldes.sort((a,b)=>b.peso-a.peso);
  const ordinais=t=>t.replace(/(\d+)\.º/g,(_,n)=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th'));
  // números e dinheiro à britânica: 1,5 M € -> €1.5M
  const numeros=s=>{
    let t=s.replace(/(\d),(\d)(?!\d{2}(?!\d))/g,'$1.$2').replace(/(\d)[\u00a0\u202f](?=\d{3}(?!\d))/g,'$1,');
    if(/[€£]/.test(t))t=t.replace(/(\d) (?=\d{3}(?!\d))/g,'$1,').replace(/ p\/s\b/g,' p/w').replace(/(\d)\.(?=\d{3}(?!\d))/g,'$1,').replace(/([+\-−]?)(\d[\d.,]*) ?(mM|M|m|mil M|mil)? ?([€£])/g,(_,s,n,u,c)=>s+c+n+({mM:'bn','mil M':'bn',M:'M',m:'k',mil:'k'}[u]||''));
    return ordinais(t);
  };
  const direto=s=>{
    let r=exato.get(s);if(r!==undefined)return r;
    r=minusculas.get(s.toLowerCase());
    if(r===undefined)return;
    if(s===s.toUpperCase())return r.toUpperCase();
    return s[0]===s[0].toLowerCase()?r[0].toLowerCase()+r.slice(1):r[0].toUpperCase()+r.slice(1);
  };
  // posições à maneira do FM em inglês: "D (C)", "DA/MD (E)", "MO (D), PL (C)" e as siglas das cartas
  const funcoesCampo={GR:'GK',D:'D',DA:'WB',MD:'DM',M:'M',MO:'AM',PL:'ST'},lados={D:'R',E:'L',C:'C'};
  const siglas={'jan.':'Jan','fev.':'Feb','mar.':'Mar','abr.':'Apr',maio:'May','jun.':'Jun','jul.':'Jul','ago.':'Aug','set.':'Sep','out.':'Oct','nov.':'Nov','dez.':'Dec',GR:'GK',PL:'ST',DC:'DC',DD:'DR',DE:'DL',DAE:'WBL',DAD:'WBR',MDC:'DM',MC:'MC',ME:'ML',MD:'DM',MOC:'AMC',MOE:'AML',MOD:'AMR',AMR:'AMR',MED:'MID',ATQ:'ATT'};
  // siglas dos papéis da tática com a tarefa: "DBI-De 3.5★" -> "BPD-De 3.5★"
  const papeisEn={GR:'GK',GRL:'SK',DC:'CD',DL:'FB',Al:'WB',DBI:'BPD',Tri:'A',CJ:'DLP',MC:'CM',Ex:'W',AI:'IF',AS:'SS',PL:'AF',AC:'CF',AvR:'DLF'},tarefasEn={De:'De',Ap:'Su',At:'At',Au:'Au'};
  const posicoes=/^(?:GR|DA|D|MD|MO|M|PL)(?:\/(?:DA|D|MD|MO|M|PL))*(?: \([DEC]+\))?(?:, ?(?:GR|DA|D|MD|MO|M|PL)(?:\/(?:DA|D|MD|MO|M|PL))*(?: \([DEC]+\))?)*$/;
  const posicao=s=>s.replace(/\(([DEC]+)\)|[A-Z]+/g,(x,l)=>l?'('+[...l].map(c=>lados[c]).join('')+')':funcoesCampo[x]??x);
  const mesesEn={jan:'Jan',fev:'Feb',mar:'Mar',abr:'Apr',maio:'May',jun:'Jun',jul:'Jul',ago:'Aug',set:'Sep',out:'Oct',nov:'Nov',dez:'Dec'};
  // "1 set. 2034" -> "1 Sep 2034"; antes de separar frases, para o ponto do mês não contar
  const datas=s=>s.replace(/(\d{1,2}) (jan|fev|mar|abr|jun|jul|ago|set|out|nov|dez)\./g,(_,d,m)=>d+' '+mesesEn[m]).replace(/(\d{1,2}) maio\b/g,'$1 May')
    .replace(/\b(jan|fev|mar|abr|jun|jul|ago|set|out|nov|dez)\.? (\d{4})\b/gi,(_,m,a)=>mesesEn[m.toLowerCase()]+' '+a).replace(/\bmaio\.? (\d{4})\b/gi,'May $1');
  function parte(s,fundo){
    const corte=datas(s).match(/^(\s*)(.*?)(\s*)$/s),[,antes,meio,depois]=corte;
    if(!meio||!/\p{L}/u.test(meio))return antes+numeros(meio)+depois;
    // textos com várias linhas traduzem-se linha a linha
    if(meio.includes('\n'))return antes+meio.split('\n').map(x=>parte(x,fundo)).join('\n')+depois;
    return antes+corpo(limpa(meio),fundo)+depois;
  }
  function corpo(s,fundo){
    if(Object.hasOwn(siglas,s))return siglas[s];
    // cartas: "PL #9"
    const comNumero=s.match(/^([A-Z]{1,3}) (#\d+)$/);
    if(comNumero&&siglas[comNumero[1]])return siglas[comNumero[1]]+' '+comNumero[2];
    const papel=s.match(/^([A-Z][A-Za-z]{1,2})-(De|Ap|At|Au)(?![\p{L}])(.*)$/u);
    if(papel&&papeisEn[papel[1]])return papeisEn[papel[1]]+'-'+tarefasEn[papel[2]]+numeros(papel[3]);
    // "Ponta de Lança (At): Nome"
    const comTarefa=s.match(/^(.+?) \((De|Ap|At|Au|Co)\)(.*)$/s),nomeDoPapel=comTarefa&&direto(comTarefa[1].replace(/^em /,''));
    if(nomeDoPapel)return(s.startsWith('em ')?'in ':'')+nomeDoPapel+' ('+(tarefasEn[comTarefa[2]]??comTarefa[2])+')'+(comTarefa[3]&&parte(comTarefa[3],fundo+1));
    if(posicoes.test(s)&&/[ ,\/]|^(DA|MO)$/.test(s))return posicao(s);
    let r=direto(s);if(r!==undefined)return r;
    // as frases do dicionário estão em euros
    if(s.includes('£')){r=direto(s.replace(/£/g,'€'));if(r!==undefined)return r.replace(/€/g,'£')}
    // listas de coisas conhecidas: "Extrovertida, Volátil", características separadas por ";"
    for(const sep of ['; ',', ']){const p=s.split(sep);if(p.length>1){const l=p.map(direto);if(l.every(x=>x!==undefined))return l.join(sep);if(sep==='; '&&l.some(x=>x!==undefined))return l.map((x,i)=>x??parte(p[i],fundo+1)).join(sep)}}
    if(fundo>4)return numeros(s);
    // pontuação, setas e números à volta não mudam a frase
    let m=s.match(/^([^\p{L}]+?\s*)(\p{L}.*)$/u);
    if(m&&!/\d/.test(m[1])){r=direto(m[2])??direto(m[1].replace(/^[\d.,\s]+$/,'')+m[2]);if(r!==undefined)return numeros(m[1])+r}
    m=s.match(/^(.*\p{L}.*?)(\s*[:.…!?›→]+|:? *\([^()]*\)| -| [+\-−]?\d[\d.,/%]*)$/u);
    if(m){r=direto(m[1]);if(r!==undefined)return r+parte(m[2],fundo+1)}
    // frases seguidas traduzem-se uma a uma
    const frases=s.split(/(?<=[.?!])\s+(?=[\p{Lu}\d])/u);
    if(frases.length>1)return frases.map(x=>parte(x,fundo+1)).join(' ');
    m=s.match(/^(\d+×) (.+)$/s);
    if(m)return m[1]+' '+parte(m[2],fundo+1);
    if(s.includes(' · '))return s.split(' · ').map(x=>parte(x,fundo+1)).join(' · ');
    for(const x of moldes){
      if(!s.includes(x.chave))continue;
      const c=x.re.exec(s);if(!c)continue;
      // "3 de 10" traduz-se; "Vitória de Guimarães" é um nome
      if(x.peso<5&&!/\d/.test(c[1]??'')&&/^\p{Lu}/u.test(s)&&(direto(c[1]??'')===undefined||/^\p{Lu}/u.test(c[2]??'')))continue;
      let i=0;
      // o ordinal só se sabe depois de o número lá estar: "{}.º" -> "3rd"
      return ordinais(x.en.replace(/\{(\d*)\}/g,(_,n)=>parte(c[n?+n:++i]??'',fundo+1)));
    }
    for(const sep of [' · ','; ','. ',': ',', ',' — ',' – ',' / ',' + ']){
      const p=s.split(sep);
      if(p.length>1)return p.map((x,i)=>parte(sep==='. '&&i<p.length-1?x+'.':x,fundo+1)).join(sep==='. '?' ':sep);
    }
    // "12 jogos", "Jogos 12", "Jogos (3)"
    m=s.match(/^([+\-−]?\d[\d.,]*[%★]?)\s+(\p{L}.*)$/u);
    if(m&&!/^(?:mM|M|m|mil M|mil)? ?[€£]/.test(m[2]))return numeros(m[1])+' '+parte(m[2],fundo+1);
    m=s.match(/^(.*\p{L}.*?)(\s+[+\-−]?\(?\d.*)$/u);
    if(m){const t=direto(m[1]);if(t!==undefined)return t+numeros(m[2])}
    return numeros(s);
  }
  return s=>{
    if(!EM_INGLES||!s)return s;
    let r=feitos.get(s);
    if(r===undefined){if(feitos.size>20000)feitos.clear();feitos.set(s,r=parte(String(s),0))}
    return r;
  };
})();
if(EM_INGLES&&typeof document!=='undefined'){
  document.documentElement.lang='en-GB';
  const fora=e=>e&&(e.closest?.('script,style,textarea,[translate="no"],[contenteditable="true"]'));
  const no=n=>{
    if(n.nodeValue===n.__en||fora(n.parentElement))return;
    const en=traduzir(n.nodeValue);
    if(en!==n.nodeValue){n.__pt=n.nodeValue;n.__en=en;n.nodeValue=en}
  };
  const atributo=(e,a)=>{
    const v=e.getAttribute(a);if(!v||e.__atr?.[a]?.[1]===v)return;
    const en=traduzir(v);
    if(en!==v){(e.__atr??={})[a]=[v,en];e.setAttribute(a,en)}
  };
  const tudo=raiz=>{
    if(raiz.nodeType===3)return no(raiz);
    if(raiz.nodeType!==1||raiz.matches('script,style'))return;
    for(const a of ATRIBUTOS_COM_TEXTO)atributo(raiz,a);
    for(const f of raiz.childNodes)tudo(f);
  };
  new MutationObserver(l=>{
    for(const m of l){
      if(m.type==='childList')m.addedNodes.forEach(tudo);
      else if(m.type==='characterData')no(m.target);
      else atributo(m.target,m.attributeName);
    }
  }).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATRIBUTOS_COM_TEXTO});
  tudo(document.documentElement);
  // o que se desenha em imagem (cartas, passaporte, infografias) também muda
  const c=globalThis.CanvasRenderingContext2D?.prototype;
  if(c)for(const f of ['fillText','strokeText','measureText']){const de=c[f];c[f]=function(t,...r){return de.call(this,traduzir(String(t)),...r)}}
  const perguntar=globalThis.confirm;
  if(perguntar)globalThis.confirm=t=>perguntar.call(globalThis,traduzir(t));
}
if(typeof document!=='undefined'){
  // o globo do menu inicial troca de idioma; a app volta a abrir já traduzida
  const globo=document.getElementById('idioma');
  if(globo){
    if(EM_INGLES)globo.setAttribute('aria-label','Language: English (UK). Switch to Portuguese');
    globo.onclick=()=>{
      try{localStorage.setItem('idioma',EM_INGLES?'pt':'en')}catch{return}
      location.reload();
    };
  }
}

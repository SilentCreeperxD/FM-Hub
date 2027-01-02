const $=id=>document.getElementById(id);
const noInicio=()=>['','#','#inicio'].includes(location.hash);
document.body.classList.toggle('inicio',noInicio()); // antes de ler os dados, para não se ver o plantel a piscar
$('versaoInicio').textContent='Versão '+/versão ([\d.]+)/.exec(textoPt($('vDados')))[1];
let db;
/* Cada carreira tem a sua base de dados: nada se mistura, e a primeira fica onde sempre esteve.
   A lista (nome, data e identificação de cada uma) vive neste aparelho e refaz-se a partir das bases, se se perder. */
const basePrincipal='fmclubhub',carreiras={aberta:basePrincipal,lista:{}};
try{const c=JSON.parse(localStorage.getItem('fmhub.carreiras'));if(c?.lista&&typeof c.aberta==='string')Object.assign(carreiras,{aberta:c.aberta,lista:c.lista})}catch{}
const escreverCarreiras=()=>{try{localStorage.setItem('fmhub.carreiras',JSON.stringify(carreiras))}catch{}};
const pedido=r=>new Promise((ok,erro)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>erro(r.error)});
const feito=t=>new Promise((ok,erro)=>{t.oncomplete=ok;t.onabort=t.onerror=()=>erro(t.error)});
function abrir(base=carreiras.aberta){
  const r=indexedDB.open(base,5);
  r.onupgradeneeded=e=>{
    if(e.oldVersion<1)r.result.createObjectStore('registos',{keyPath:['id','data']});
    if(e.oldVersion<2)r.result.createObjectStore('fotos',{keyPath:'id'});
    if(e.oldVersion<3)r.result.createObjectStore('notas',{keyPath:'id'});
    if(e.oldVersion<4)r.result.createObjectStore('historia',{keyPath:'id'});
    if(e.oldVersion<5)r.result.createObjectStore('prints',{keyPath:['id','data']});
  };
  r.onblocked=()=>aviso('Há outra janela do FM HUB aberta com uma versão antiga. Fecha todos os separadores e volta a abrir.');
  return pedido(r).then(vigiar);
}
const aviso=t=>{$('estado').className='mau';$('estado').textContent=t};
const todos=loja=>pedido(db.transaction(loja).objectStore(loja).getAll());
const dataPt=d=>d.split('-').reverse().join('/');

/* Ler os registos e os prints é o que mais demora a actualizar o ecrã: ficam em memória até alguém escrever
   numa dessas lojas, neste separador ou noutro. Quem os recebe não os pode alterar. */
const emMemoria=['registos','prints'],lidos=new Map(),canal=new BroadcastChannel('fmhub');
// outra janela gravou: as notas e as definições relêem-se, para o que se guardar aqui não repor as antigas. O ecrã fica como está
canal.onmessage=async e=>{
  if(e.data)lidos.clear();
  const base=db;if(!base)return;
  try{const[n,d]=await Promise.all([todos('notas'),pedido(base.transaction('historia').objectStore('historia').get('definicoes'))]);if(db===base){notas=new Map(n.map(x=>[x.id,x]));defs=d||{}}}catch{}
};
// toda a escrita passa por aqui, venha de onde vier
function vigiar(base){
  const transaccao=base.transaction.bind(base);
  base.transaction=(lojas,modo,...resto)=>{
    const t=transaccao(lojas,modo,...resto);
    if(modo==='readwrite'){
      const pesa=emMemoria.some(l=>[lojas].flat().includes(l));if(pesa)lidos.clear();
      if(pesa||['notas','historia'].some(l=>[lojas].flat().includes(l)))t.addEventListener('complete',()=>canal.postMessage(pesa?1:0));
    }
    return t;
  };
  lidos.clear(); // outra base de dados: nada do que estava lido serve
  return base;
}
function guardados(loja){
  if(!emMemoria.includes(loja))return todos(loja);
  if(!lidos.has(loja))lidos.set(loja,todos(loja).catch(e=>{lidos.delete(loja);throw e}));
  return lidos.get(loja);
}

/* ---------- Limites dos ficheiros ---------- */
// Muito acima do que o FM exporta: servem para recusar um ficheiro errado antes de bloquear o telemóvel
const limites_={html:20,copia:150,imagem:50,linhas:20000,colunas:400},semEspaco='Não há espaço livre neste aparelho. Nada foi gravado: liberta espaço e tenta outra vez.';
// Erros com texto para o utilizador; os outros mostram a frase de quem chamou
const claro=t=>Object.assign(Error(t),{claro:true}),dizer=(e,t)=>e?.claro?e.message:t;
function verTamanho(f,tipo){
  if(!f.size)throw claro('O ficheiro está vazio.');
  if(f.size>limites_[tipo]*1048576)throw claro(`O ficheiro tem ${milhar(Math.ceil(f.size/1048576))} MB e o limite é ${limites_[tipo]} MB.`);
}

/* ---------- Exportações do FM em inglês ---------- */
// A app guarda tudo com os nomes das colunas em português: uma tabela em inglês traduz-se ao ler, colunas e valores.
// Várias siglas existem nas duas línguas com outro sentido (Cnt, Com, Pos): só se traduz um ficheiro que tenha UID e não IDU.
const colunasIngles=Object.fromEntries(('UID:IDU|Unique ID:IDU|Name:Jogador|Player:Jogador|Position:Posição|Age:Idade|DoB:Data Nasc.|Date of Birth:Data Nasc.|Nat:Nac|Club:Clube|Division:Divisão|Based:Baseado Em|'
  +'Transfer Value:Valor Estimado|Wage:Salário|Salary:Salário|Expires:Expira|Inf:Inf|Height:Altura|Weight:Peso|Personality:Personalidade|Media Handling:Relação com Imprensa|Media Description:Descrição da Imprensa|'
  +'Preferred Foot:Pé Preferido|Left Foot:Pé Esquerdo|Right Foot:Pé Direito|Best Pos:Melhor Pos|Best Role:Melhor Papel|Caps:Internacionalizações|Int Apps:Internacionalizações|'
  +'Apps:Jogos|Mins:Mins|Gls:Gls|Ast:Ast|Av Rat:Cl Med|PoM:HdJ|Shot %:% Remates|Pas %:% Passe|Drb/90:Fnt/90|Tck W:Des G|Pens:Pens|Yel:Amr|Red:Vermelhos|'
  +'Hea:Cab|Cor:Cnt|Cro:Cruz|Tck:Des|Fin:Fnl|Dri:Fnt|L Th:LnçL|Fre:Liv|Mar:Mar|Pas:Pas|Pen:Pen|Fir:Pri|Lon:Rem Lo|Tec:Téc|'
  +'Agg:Agr|Ant:Ant|Bra:Bra|Cmp:Cmp|Cnt:Cnc|Dec:Decis|Det:Det|Fla:Imp|Wor:In Tr|Ldr:Lid|Pos:Pos|OtB:SB|Tea:Tr Eq|Vis:Vis|'
  +'Acc:Acl|Agi:Agi|Bal:Eql|Str:For|Jum:Imp#2|Sta:Res|Pac:Vel|Aer:Aer|Cmd:Cmd|Com:Com|Ecc:Exc|Han:Jg Mãos|Thr:Lan|Kic:Pont|Ref:Ref|Pun:Soc|TRO:TSB|1v1:1x1').split('|').map(x=>{const i=x.indexOf(':');return[x.slice(0,i).toLowerCase(),x.slice(i+1)]}));
const posicaoDoIngles=t=>t.replace(/\(([RLC]+)\)|[A-Z]+/g,(x,l)=>l?'('+[...l].map(c=>({R:'D',L:'E',C:'C'})[c]).join('')+')':({GK:'GR',WB:'DA',DM:'MD',AM:'MO',ST:'PL'})[x]||x);
// "€1.5M - €3.1M" -> "1,5M € - 3,1M €"; "£82,000 p/w" -> "82.000 £ p/s"
const dinheiroDoIngles=t=>t.replace(/([€£$])\s*([\d.,]+)\s*(bn|[KMB])?(?![a-z])/gi,(_,s,n,u)=>n.replace(/[.,]/g,c=>c==='.'?',':'.')+({k:'m',m:'M',b:'mM',bn:'mM'}[(u||'').toLowerCase()]||'')+' '+s).replace(/p\/w/,'p/s');
const pesDoIngles={'very strong':'Muito Forte',strong:'Forte','fairly strong':'Bastante Forte',reasonable:'Razoável',weak:'Fraco','very weak':'Muito Fraco',left:'Esquerdo','left only':'Só Esquerdo',right:'Direito','right only':'Só Direito',either:'Qualquer'};
let frasesDoIngles=null; // o dicionário ao contrário, feito só quando é preciso
function fraseDoIngles(t){
  if(!frasesDoIngles){frasesDoIngles=new Map();for(const[pt,en]of Object.entries(INGLES))if(!en.includes('{')&&!frasesDoIngles.has(en.toLowerCase()))frasesDoIngles.set(en.toLowerCase(),pt)}
  return frasesDoIngles.get(t.toLowerCase())||t;
}
// Muda a tabela no sítio: linhas[0] são os cabeçalhos
function doIngles(linhas){
  const cab=linhas[0]||[],tem=h=>cab.some(x=>x.toLowerCase()===h);
  if(cab.includes('IDU')||!tem('uid')&&!tem('unique id'))return;
  const corpo=linhas.slice(1),usados=new Set(),valores=i=>corpo.map(l=>l[i]).filter(v=>v&&v!=='-');
  const destino=cab.map((h,i)=>{
    let d=Object.hasOwn(colunasIngles,h.toLowerCase())?colunasIngles[h.toLowerCase()]:'';
    // "Nat" é a nacionalidade e a aptidão física ao mesmo tempo: decide o que lá está, ou a ordem se vier vazia
    if(d==='Nac'){const v=valores(i);if(v.length?v.every(x=>/^\d/.test(x)):usados.has('Nac'))d='AF'}
    if(!d||usados.has(d))return h;
    usados.add(d);return d;
  });
  // datas à americana (mês primeiro): só quando as do ficheiro não deixam dúvida
  const datas=destino.flatMap((d,i)=>d==='Expira'||d==='Data Nasc.'?valores(i):[]).map(v=>/^(\d{1,2})\/(\d{1,2})\/\d{4}/.exec(v)).filter(Boolean);
  const americana=datas.some(m=>+m[2]>12)&&!datas.some(m=>+m[1]>12);
  const data=v=>(americana?v.replace(/^(\d{1,2})\/(\d{1,2})\//,'$2/$1/'):v).replace(/\((\d+) years old\)/,'($1 anos)');
  const valor={Jogador:v=>v.replace(/\s*-\s*Pick Player$/,''),'Posição':posicaoDoIngles,'Melhor Pos':posicaoDoIngles,'Valor Estimado':dinheiroDoIngles,'Salário':dinheiroDoIngles,'Data Nasc.':data,Expira:data,
    Inf:v=>({Inj:'Les',Loa:'Emp'})[v]||v,Personalidade:fraseDoIngles,'Relação com Imprensa':fraseDoIngles,'Descrição da Imprensa':fraseDoIngles};
  for(const k of['Pé Preferido','Pé Esquerdo','Pé Direito'])valor[k]=v=>pesDoIngles[v.toLowerCase()]||v;
  for(const k of colunasEstat)valor[k]=v=>/^\d{1,3}(,\d{3})+$/.test(v)?v.replace(/,/g,'.'):v;
  linhas[0]=destino;
  for(const l of corpo)destino.forEach((d,i)=>{if(l[i]&&valor[d])l[i]=valor[d](l[i])});
}

/* ---------- Leitor ---------- */
function lerExportacao(texto){
  // DOMParser não executa scripts do ficheiro
  const tabela=new DOMParser().parseFromString(texto,'text/html').querySelector('table');
  if(!tabela)throw new Error('O ficheiro não tem nenhuma tabela. É a exportação HTML do FM24?');
  // o navegador aceita uma tabela a meio: uma cópia ou transferência interrompida gravava valores cortados
  if(!/<\/table\s*>/i.test(texto))throw new Error('O ficheiro está incompleto: a tabela não chega ao fim. Exporta de novo no FM.');
  const linhas=[...tabela.rows].map(tr=>[...tr.cells].map(c=>c.textContent.trim()));
  if(linhas.length>limites_.linhas||linhas[0]?.length>limites_.colunas)throw new Error('A tabela é grande demais para ser um plantel do FM.');
  doIngles(linhas);
  // cabeçalhos repetidos (ex.: "Imp") ficam "Imp" e "Imp#2"
  const vistos={};
  const cab=(linhas.shift()||[]).map(h=>{vistos[h]=(vistos[h]||0)+1;return vistos[h]>1?h+'#'+vistos[h]:h});
  if(!cab.includes('IDU'))throw new Error('O ficheiro não tem a coluna IDU. Acrescenta-a à vista no FM e exporta de novo.');
  if(!cab.includes('Jogador'))throw new Error('O ficheiro não tem a coluna Jogador.');
  const jogadores=new Map(),semId=[];let repetidos=0;
  for(const l of linhas){
    const campos={};
    cab.forEach((h,i)=>{if(h&&l[i])campos[h]=l[i];else if(h==='Inf')campos.Inf='-'}); // vazio: já não está emprestado
    if(campos.Jogador)campos.Jogador=campos.Jogador.replace(/\s*-\s*Escolher Jogador$/,'');
    const id=campos.IDU;
    if(!id){if(campos.Jogador)semId.push(campos.Jogador);continue}
    if(jogadores.has(id))repetidos++;
    jogadores.set(id,{...jogadores.get(id),...campos});
  }
  return{jogadores,semId,repetidos,colunas:new Set(cab.filter(Boolean))};
}

/* ---------- Dados ---------- */
// Junta por jogador e data: um campo vazio (ou "-") nunca apaga o que já existe nessa data.
// Fotografias, notas, épocas, troféus e prints: fica a versão mais recente.
// "-" não apaga um valor já guardado na mesma data
const juntarCampos=(a,b)=>({...a,...Object.fromEntries(Object.entries(b).filter(([k,v])=>v!=='-'||!a[k]))});
// Uma só transacção: grava tudo ou nada
// Dois registos do mesmo jogador na mesma data: nos campos diferentes fica o que foi importado por último; em caso de dúvida, o primeiro
function fundir(a,b){
  const[velho,novo]=(b.quando||0)>(a.quando||0)?[a,b]:[b,a],quando=Math.max(a.quando||0,b.quando||0);
  return{id:a.id,data:a.data,campos:juntarCampos(velho.campos,novo.campos),...quando?{quando}:{}};
}
// copia: '' numa importação (o ficheiro manda), 'recente' ao repor uma cópia, 'ficheiro' se se escolher usar os valores dela
async function gravar(registos,fotos=[],notas=[],historia=[],prints=[],copia=''){
  // o mesmo jogador na mesma data, em dois ficheiros: junta antes de gravar
  const unicos=new Map();
  for(const r of registos){
    const k=r.id+'|'+r.data,a=unicos.get(k);
    unicos.set(k,{...r,campos:juntarCampos(a?.campos||{},r.campos)});
  }
  // abrem-se só as lojas com alguma coisa para gravar: mexer numa nota não obriga a reler os registos
  const listas=[['registos',registos],['fotos',fotos],['notas',notas],['historia',historia],['prints',prints]],comDados=listas.filter(x=>x[1].length);
  const t=db.transaction((comDados.length?comDados:listas).map(x=>x[0]),'readwrite'),fim=feito(t);
  try{
    const loja=unicos.size?t.objectStore('registos'):null;
    for(const r of unicos.values())loja.get([r.id,r.data]).onsuccess=e=>{
      const a=e.target.result,quando=copia?Math.max(a?.quando||0,r.quando||0):Date.now();
      loja.put(copia==='recente'&&a?fundir(a,r):{id:r.id,data:r.data,campos:juntarCampos(a?.campos||{},r.campos),...quando?{quando}:{}});
    };
    for(const[nome,itens]of comDados.filter(x=>x[0]!=='registos')){
      const l=t.objectStore(nome);
      for(const y of itens)l.get(nome==='prints'?[y.id,y.data]:y.id).onsuccess=e=>{
        const a=e.target.result;
        // o que se acaba de mudar à mão ganha sempre, mesmo que o anterior tenha vindo de um aparelho com o relógio adiantado
        const x=!copia&&nome!=='prints'&&y.quando>=Date.now()-6e4&&a?.quando>y.quando?{...y,quando:a.quando+1}:y;
        if(nome==='prints'&&a)l.put((x.quando||0)>=(a.quando||0)?juntarPrint(a,x):juntarPrint(x,a));
        // a identificação da carreira nunca se perde, venha a cópia de onde vier
        else if(x.id==='definicoes'){const[y,z]=(x.quando||0)>=(a?.quando||0)?[x,a]:[a,x],c=juntarCarreira(z?.carreira,y.carreira);l.put(c?{...y,carreira:c}:y)}
        else if(!a||(x.quando||0)>=(a.quando||0))l.put(x);
      };
    }
  }catch(e){fim.catch(()=>{});t.abort();throw e}
  // uma transacção cancelada pelo navegador pode não dizer porquê
  await fim.catch(e=>{throw e?.name==='QuotaExceededError'?claro(semEspaco):e||claro('A gravação foi interrompida. Nada foi gravado: tenta outra vez.')});
  marcarAlteracoes([...registos.map(r=>'importação '+r.data),...fotos.map(x=>'foto '+x.id),...notas.map(x=>'nota '+x.id),...historia.filter(x=>x.tipo!=='cenario'&&x.tipo!=='conquistas').map(x=>'história '+x.id),...prints.map(x=>'print '+x.id+x.data)]);
}

/* ---------- O que uma importação muda, antes de gravar ---------- */
// Clube da maioria dos jogadores com clube, se for mais de metade e não for o nosso
function outroClube(registos){
  const m={};let n=0;
  for(const r of registos){const c=r.campos.Clube;if(c&&c!=='VIZ'&&c!=='-'){m[c]=(m[c]||0)+1;n++}}
  const[c,q]=Object.entries(m).sort((a,b)=>b[1]-a[1])[0]||[];
  return clubeBase&&c&&c!==clubeBase&&q>n/2?c:'';
}
// Sinais de que os dados não são deste save
function avisoSave(registos){
  if(!jogadores.size||!registos.length)return'';
  const ids=new Map(registos.map(r=>[r.id,r])),c=outroClube(registos),nasc=x=>(x?.campos['Data Nasc.']||'').split(' ')[0];
  const comuns=[...ids.values()].filter(r=>jogadores.has(r.id)),trocados=comuns.filter(r=>nasc(r)&&nasc(jogadores.get(r.id))&&nasc(r)!==nasc(jogadores.get(r.id))).length;
  const porque=c?`A maioria destes jogadores é do ${c}, e o teu clube é o ${clubeBase}.`:trocados?`${trocados===1?'1 jogador tem':trocados+' jogadores têm'} o mesmo ID mas outra data de nascimento.`:ids.size>=5&&!comuns.length?'Nenhum destes jogadores está no teu plantel.':'';
  return porque;
}


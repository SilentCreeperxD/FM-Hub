/* ---------- A Caminhada: os miúdos da formação a caminho de lendas ---------- */
const escaloesJovens=['U-23','U-21','U-19','U-18'],idadeFormacao=21;
let gloria={recusados:false,todas:false,semeados:[]},gloriaAberto='',gloriaVista='';
const marcarGloria=async(id,estado)=>{await gravar([],[],[],[{id:'g|'+id,tipo:'gloria',idJogador:id,estado,quando:Date.now()}]);await mostrar()};
// O save não diz quem saiu da formação: aceita-se quem está num escalão jovem ou fez a primeira época conhecida no nosso clube
function daFormacao(j,q){
  const idade=nEst(j.campos.Idade);if(!idade||idade>idadeFormacao)return'';
  const anos=q.linhas.filter(x=>anoDe(x.ano)),primeiro=Math.min(...anos.map(x=>anoDe(x.ano)));
  if(clubeBase&&anos.some(x=>anoDe(x.ano)===primeiro&&simples(x.equipa)===simples(clubeBase)))return'O primeiro clube dele é o teu.';
  const{g,duvida}=equipaDe(j); // uma equipa adivinhada só pela idade não conta
  return!duvida&&escaloesJovens.includes(g)?`Está na equipa ${g}.`:'';
}
// o patamar já alcançado e o que vem a seguir
function caminho(j){
  const q=conquistas(j),jogos=q.jogos,feitos=molduras.filter(m=>m[2]&&(jogos||0)>=m[2]),metal=feitos[0]?.[0]||'',seguinte=[...molduras].reverse().find(m=>m[2]>(jogos||0));
  return{q,jogos,metal,seguinte};
}
function ondeEsta(j){
  if(plantelAtual().some(x=>x.id===j.id))return{texto:equipaDe(j).g==='Loans'?'emprestado'+(j.campos.Clube&&j.campos.Clube!==clubeBase?' ('+j.campos.Clube+')':''):'no clube',saiu:false};
  const clube=sairam.get(j.id)?.clube||j.campos.Clube;
  return{texto:clube&&clube!==clubeBase?'agora no '+clube:'saiu do clube',saiu:true};
}
const sobre=j=>[j.campos['Posição'],nEst(j.campos.Idade)&&j.campos.Idade+' anos'].filter(Boolean).join(' · ');
const quemGloria=(j,detalhe)=>el('div',{className:'jogador-g'},retrato({...j,id:''},fotos.get(j.id)),el('span',{className:'quem'},el('strong',{textContent:curtoNome(j)}),el('small',{textContent:detalhe})));
// primeiro quem está mais perto do patamar seguinte; quem saiu fica no fim
function ordemGloria(){
  return[...seguidos].filter(x=>x[1]==='segue').map(x=>x[0]).filter(id=>pessoa(id)).map(id=>{const j=pessoa(id),c=caminho(j);return{j,perto:ondeEsta(j).saiu?-1:(c.jogos||0)/(c.seguinte?.[2]||molduras[0][2])}}).sort((a,b)=>b.perto-a.perto||nomeDe(a.j).localeCompare(nomeDe(b.j),'pt'));
}
function sugestoesGloria(){
  const candidatos=candidatosGloria().filter(x=>seguidos.get(x.j.id)!=='segue');
  const sugestoes=candidatos.filter(x=>x.porque&&seguidos.get(x.j.id)!=='nao').sort(porJogos);
  const recusados=candidatos.filter(x=>seguidos.get(x.j.id)==='nao'),outros=candidatos.filter(x=>!x.porque&&seguidos.get(x.j.id)!=='nao');
  const botao=(t,classe,f)=>el('button',{type:'button',className:classe,textContent:t,onclick:f});
  const sugestao=(x,recusado)=>el('li',{},quemGloria(x.j,[sobre(x.j),x.q.jogos>0&&x.q.jogos+' jogos'].filter(Boolean).join(' · ')),el('small',{textContent:x.porque}),
    el('div',{className:'accoes'},botao('Seguir','',()=>marcarGloria(x.j.id,'segue')),!recusado&&botao('Agora não','sec',()=>marcarGloria(x.j.id,'nao'))||''));
  const juntar=outros.length>0&&el('select',{ariaLabel:'Juntar outro jovem',onchange:e=>marcarGloria(e.target.value,'segue')},new Option('Falta alguém? Juntar outro jovem',''),...outros.map(x=>new Option(`${curtoNome(x.j)} (${x.j.campos.Idade} anos)`,x.j.id)));
  return(sugestoes.length||recusados.length||juntar)&&el('section',{},el('h2',{textContent:'Sugestões da formação'}),
      sugestoes.length?el('ul',{className:'lista-g'},...(gloria.todas?sugestoes:sugestoes.slice(0,3)).map(x=>sugestao(x))):vazio('Sem sugestões novas.'),
      !gloria.todas&&sugestoes.length>3&&botao(`Ver as ${sugestoes.length}`,'sec',()=>{gloria.todas=true;paginaGloria()})||'',
      recusados.length>0&&el('details',{open:gloria.recusados,ontoggle:e=>gloria.recusados=e.target.open},el('summary',{textContent:`Deixados de fora (${recusados.length})`}),el('ul',{className:'lista-g'},...recusados.map(x=>sugestao(x,true))))||'',
      juntar||'');
}
// A barra por cima do jogador: o nome com a cor da moldura, e as setas para os outros que segues
const abrirGloria=id=>location.replace('#gloria/'+encodeURIComponent(id));
function trocarGloria(passo){
  const ids=ordemGloria().map(x=>x.j.id),i=ids.indexOf(gloriaAberto),id=i<0?null:ids[i+passo];
  if(!id||!location.hash.startsWith('#gloria/')||location.hash==='#gloria/todos')return false;
  addEventListener('hashchange',()=>entrar($('vLegado'),passo),{once:true});abrirGloria(id);return true;
}
function barraTroca(j){
  const ids=ordemGloria().map(x=>x.j.id),i=ids.indexOf(j.id),{metal}=caminho(j);
  const seta=(passo,t,nome)=>el('button',{type:'button',textContent:t,ariaLabel:nome,disabled:!ids[i+passo],onclick:()=>trocarGloria(passo)});
  return el('nav',{className:'troca-g '+classeEstatuto(metal),ariaLabel:'Jogadores que segues'},seta(-1,'‹','Jogador anterior'),el('div',{},el('strong',{textContent:curtoNome(j)}),el('small',{textContent:`${i+1} de ${ids.length}`})),seta(1,'›','Jogador seguinte'));
}
/* A insígnia de cada patamar ganha enfeite à medida que sobe: aro (bronze), dois ramos (prata), coroa de louros (ouro) e coroa de louros com estrela (lenda) */
const folhasDe={prata:3,ouro:7,lenda:8};
// os metais até ao ouro têm o degradê das etiquetas; o roxo da lenda fica liso
const tonsDe={bronze:['#a5602f','#ecb790','#bf7444'],prata:['#98a2af','#f4f7fa','#b3bcc8'],ouro:['#a9802f','#f0dcaa','#c49a48']};
let enfeites=0;
// o certo é desenhado: o símbolo do teclado muda de aparelho para aparelho
Object.assign(icones,{certo:'M5 12.500l4.500 4.500L19 7.500',livro:'M12 6c-2-1.500-5-2-8-1v13c3-1 6-.500 8 1 2-1.500 5-2 8-1V5c-3-1-6-.500-8 1zM12 6v13',carta:'M5 3h14v14l-7 4-7-4zM12 7a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M8.500 15.500h7'});
function insigniaGloria(metal,aro=19,raio=21){
  const s=svg('svg',{viewBox:'0 0 56 56',class:'enfeite','aria-hidden':'true'});
  // as folhas sobem pelos dois lados, a partir de baixo, onde os ramos se cruzam
  const n=folhasDe[metal]||0,ponto=(graus,r)=>[28+r*Math.sin(graus*Math.PI/180),28+r*Math.cos(graus*Math.PI/180)].map(v=>+v.toFixed(2));
  const folha=(graus,r,roda,tam)=>{const[x,y]=ponto(graus,r);return svg('path',{d:'M0 0C2.6-2.6 2.8-6.200 0-9.500C-2.800-6.200-2.600-2.600 0 0Z',transform:`translate(${x} ${y}) rotate(${roda}) scale(${tam})`,class:'folha'})};
  if(tonsDe[metal]){
    const id='rg'+ ++enfeites;s.append(svg('defs',{},svg('linearGradient',{id,x1:0,y1:0,x2:1,y2:1},...tonsDe[metal].map((c,i)=>svg('stop',{offset:i/2,'stop-color':c})))));s.style.setProperty('--enche',`url(#${id})`);
  }
  if(metal==='bronze')s.append(svg('circle',{cx:28,cy:28,r:aro,class:'aro-g'}));
  if(n)for(const lado of[1,-1]){
    const fim=18+(n-1)*(metal==='prata'?19:21.500),[x0,y0]=ponto(0,raio),[x1,y1]=ponto(lado*fim,raio);
    s.append(svg('path',{d:`M${x0} ${y0}A${raio} ${raio} 0 0 ${lado>0?0:1} ${x1} ${y1}`,class:'ramo'}));
    for(let i=0;i<n;i++){
      const a=lado*(18+i*(metal==='prata'?19:21.500)),tam=1-i*.035,segue=lado*(90-Math.abs(a));// a direcção do ramo nesse ponto
      s.append(folha(a,raio+.5,segue+lado*32,tam));
      if(metal!=='prata')s.append(folha(a+lado*7,raio-.5,segue-lado*32,metal==='ouro'?tam:tam*.72));
    }
  }
  if(metal==='lenda')s.append(svg('path',{d:'M28 0l2.300 4.700 5.200.800-3.800 3.600.9 5.100L28 11.800l-4.600 2.400.9-5.100-3.800-3.600 5.200-.8z',class:'folha'}));
  return s;
}
// O nome que o jogador tem no clube, pelos jogos que já fez
const estatutos={'':'Novato',bronze:'Regular',prata:'Veterano',ouro:'Símbolo',lenda:'Lenda do Clube'};
const cantos=()=>el('span',{className:'cantos-g',ariaHidden:'true'},el('i'),el('i'),el('i'),el('i'));
const classeEstatuto=metal=>'cartao-g '+(metal?'e-'+metal+' m-'+metal:'e-novato');
const marcosEstrada=[[0,'Estreia',''],...[...molduras].reverse().filter(m=>m[2]).map(([classe,nome,n])=>[n,estatutos[classe],classe])];
const irAoMapa=(j,classe,...filhos)=>el('a',{className:classe,href:'#gloria/'+encodeURIComponent(j.id),ariaLabel:nomeDe(j)},...filhos);
const faceG=j=>retrato({...j,id:''},fotos.get(j.id));
/* A paisagem da estrada: peças desenhadas, sempre do lado contrário ao caminho. Na época de um tema, mudam as peças e o céu */
const tronco=(x,y,h)=>`<rect x="${x}" y="${y}" width="4" height="${h}" fill="#6b4a32"/>`;
const copa=(c,luz,extra='')=>tronco(13,28,12)+`<circle cx="15" cy="17" r="13" fill="${c}"/><circle cx="11" cy="13" r="5" fill="${luz}"/>`+extra;
const pinho=(c,extra='')=>tronco(12,32,9)+`<path d="M14 0l11 20h-6l8 14H1l8-14H3z" fill="${c}"/>`+extra;
const agua=(margem,fundo,risco,extra='')=>`<path d="M8 30C6 12 30 4 52 8s42 6 40 24-24 26-46 24S10 48 8 30z" fill="${margem}"/><path d="M14 30C13 17 32 10 52 13s35 6 34 20-20 20-40 18S15 43 14 30z" fill="${fundo}"/><path d="${risco}" fill="none" stroke="#dff0fb" stroke-width="2" opacity=".75"/>`+extra;
const ondas='M30 26q7-4 14 0t14 0M40 39q6-4 12 0t12 0';
const ervas=c=>`<path d="M2 15l3-10 3 10 3-13 3 13M22 15l2-8 3 8 3-10 2 10" fill="none" stroke="${c}" stroke-width="2"/>`;
const bolas=(l,r)=>l.map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const pecasCampo={
  arvore:[30,42,copa('#46875c','#5a9d6e')],
  pinheiro:[28,42,pinho('#357a60')],
  pedras:[46,24,'<path d="M2 22l5-12 11-4 9 8 3 8z" fill="#8d99a6"/><path d="M7 10l11-4 2 6-8 3z" fill="#aab5c0"/><path d="M27 22l4-9 8-1 5 10z" fill="#77838f"/>'],
  tufos:[34,16,ervas('#5a9d6e')],
  lago:[96,62,agua('#c9b48a','#3f86b5',ondas)],
  estadio:[104,58,'<path d="M8 30Q52 4 96 30v26H8z" fill="#48607f"/><path d="M16 34Q52 14 88 34v22H16z" fill="#2c3c57"/><rect x="28" y="42" width="48" height="14" fill="#4a9a62"/><path d="M10 30V7M94 30V7" stroke="#8fa0ba" stroke-width="3"/><rect x="3" y="1" width="14" height="8" rx="2" fill="#fbeaa8"/><rect x="87" y="1" width="14" height="8" rx="2" fill="#fbeaa8"/>']
};
const morcego=[44,20,'<path d="M22 7l3-4 1 5c6-6 12-6 17-3-4 1-5 4-5 7-4-3-7-2-9 2-2-3-5-3-7 0-2-3-5-3-7 0-2-4-5-5-9-2 0-3-1-6-5-7 5-3 11-3 17 3l1-5z" fill="#14101f"/>'];
const fogo=c=>[52,52,`<g stroke="${c}" stroke-width="3" stroke-linecap="round">`+Array.from({length:10},(_,i)=>{const a=i*Math.PI/5,p=r=>`${(26+r*Math.cos(a)).toFixed(1)} ${(26+r*Math.sin(a)).toFixed(1)}`;return`<path d="M${p(9)}L${p(i%2?19:24)}"/>`}).join('')+'</g>'+bolas([[26,26,'#fff']],3)];
const bandeirinhas=[360,30,'<path d="M0 3Q180 22 360 3" fill="none" stroke="#f4f7fb" stroke-width="1.500"/>'+Array.from({length:18},(_,i)=>{const x=6+i*20,t=(x+6)/360,y=3+38*t*(1-t);return`<path d="M${x} ${y.toFixed(1)}h13l-6.500 13z" fill="${['#e8434f','#ffd23f','#2bb598','#4aa3e0'][i%4]}"/>`}).join('')];
// o que cada tema troca (mesmo nome) ou junta (extras: peça, ao longo do caminho de 0 a 1, afastamento da margem)
const palmeira='<ellipse cx="27" cy="58" rx="16" ry="4" fill="#a8814a" opacity=".55"/><path d="M24 58q-4-20 5-38" stroke="#7a4f2a" stroke-width="6" fill="none"/><path d="M29 20Q14 4 1 22q16-6 28-1zM29 20Q18-4 3 7q17 1 25 16zM29 20Q34-3 50 4q-16 3-21 19zM29 20q18-9 23 9-10-11-23-6z" fill="#1f7a42" stroke="#14532d" stroke-width="1"/>'+bolas([[27,23,'#6b3f1c'],[33,22,'#8a5526']],4);
const chapeu=(a,b)=>`<path d="M5 45h34l-4-7H9z" fill="${b}" opacity=".9"/><path d="M22 14v28" stroke="#6b4a32" stroke-width="3"/><path d="M2 19Q5 2 22 2t20 17q-10-6-20 0-10-6-20 0z" fill="${a}"/><path d="M22 2q-9 5-9 15 9-5 9 2 0-7 9-2 0-10-9-15z" fill="${b}"/>`;
const boia='<circle cx="10" cy="10" r="9" fill="#fff"/><path d="M10 1q-7 9 0 18z" fill="#e8434f"/><path d="M10 1q7 9 0 18z" fill="#1f9ad6"/>';
// no lugar do lago, cada época tem a sua peça e o seu sítio; só o Natal e o Halloween ficam com lago (gelado e pântano)
const champanhe=[64,58,'<g transform="rotate(-14 20 34)"><path d="M13 56V30q0-6 4-9V6h8v15q4 3 4 9v26z" fill="#1f6b46"/><rect x="17" y="3" width="8" height="9" fill="#e7c35a"/><rect x="13" y="36" width="16" height="11" fill="#f4e7c0"/></g><path d="M38 22h11q0 14-5.500 14T38 22zM50 26h11q0 14-5.500 14T50 26z" fill="#ffe08a" stroke="#f4f7fb" stroke-width="1.500"/><path d="M43.500 36v18M38 55h11M55.500 40v14M50 55h11" stroke="#f4f7fb" stroke-width="2"/>'+bolas([[34,6,'#ffd23f'],[44,11,'#e8649a'],[52,5,'#4ad0c0']],2.500)];
const cesto=[70,58,'<path d="M12 30Q35-8 58 30" fill="none" stroke="#a9713c" stroke-width="5"/><ellipse cx="22" cy="28" rx="9" ry="12" fill="#f2a0c0"/><ellipse cx="48" cy="28" rx="9" ry="12" fill="#9fd3e8"/><ellipse cx="35" cy="24" rx="10" ry="13" fill="#f6d877"/><path d="M26 22q9 6 18 0" stroke="#fff" stroke-width="2.500" fill="none"/><path d="M6 30h58l-7 26H13z" fill="#c98f52"/><path d="M8 39h54M11 48h48M22 31l3 24M35 31v24M48 31l-3 24" stroke="#8a5c2e" stroke-width="2"/>'];
const grelhador=[72,64,'<path d="M24 14q-6-6 0-12M38 16q-6-7 0-14M52 14q-6-6 0-12" stroke="#dfe6ee" stroke-width="2.500" fill="none" opacity=".7"/><path d="M8 30h56q-3 16-28 16T8 30z" fill="#2b2f3a"/><path d="M20 44l-8 19M52 44l8 19M36 46v17" stroke="#9aa6b8" stroke-width="3"/><path d="M5 29h62" stroke="#c3ccd9" stroke-width="3"/>'+[[10,22],[30,19],[47,22]].map(([x,y])=>`<path d="M${x} ${y+3}q8-8 16 0-8 8-16 0zM${x+15} ${y+3}l6-5v10z" fill="#b9d3e3"/><circle cx="${x+4}" cy="${y+2}" r="1.300" fill="#20303f"/>`).join('')];
const castelo=[78,62,'<ellipse cx="39" cy="56" rx="37" ry="6" fill="#a9763c" opacity=".6"/><path d="M10 56V24h5v5h5v-5h5v32zM53 56V24h5v5h5v-5h5v32zM25 56V34h6v-5h5v5h6v-5h5v5h6v22z" fill="#c08a4a" stroke="#86592a" stroke-width="1.500"/><path d="M34 56V47q5-7 10 0v9z" fill="#7a4f25"/><path d="M39 29V8" stroke="#6b4a32" stroke-width="2"/><path d="M40 8l15 5-15 5z" fill="#e8434f"/>'];
// no fim da estrada, cada tema troca o estádio pela sua peça (menos o Ano novo)
const janelas=(l,c)=>l.map(([x,y])=>`<path d="M${x} ${y+10}v-6q4-6 8 0v6z" fill="${c}"/>`).join('');
const assombrado=[104,74,'<path d="M10 74V30h-4l11-20 11 20h-4v12h12V26h-4L44 2l12 24h-4v16h24V30h-4l11-20 11 20h-4v44z" fill="#1c1430"/><path d="M36 74V42h16v32z" fill="#261c40"/><path d="M45 74V62q7-10 14 0v12z" fill="#f4a13a"/>'+janelas([[13,36],[13,52],[40,30],[83,36],[83,52],[66,48]],'#ffd23f')];
const cabana=[104,72,'<path d="M18 70V36h68v34z" fill="#8a5a35"/><path d="M18 46h68M18 56h68" stroke="#6b4327" stroke-width="2"/><path d="M8 40L52 8l44 32-6 5-38-27-38 27z" fill="#a5352f"/><path d="M8 38L52 6l44 32q-8 3-12-4-6 5-11-3L52 16 31 31q-5 8-11 3-4 7-12 4z" fill="#f8fbfe"/><rect x="72" y="12" width="9" height="16" fill="#6b4327"/><rect x="70" y="9" width="13" height="5" fill="#f8fbfe"/><path d="M44 70V50h16v20z" fill="#3f2718"/><rect x="24" y="48" width="14" height="12" fill="#ffd86b"/><rect x="66" y="48" width="14" height="12" fill="#ffd86b"/><path d="M31 48v12M24 54h14M73 48v12M66 54h14" stroke="#8a5a35" stroke-width="1.500"/><circle cx="52" cy="40" r="6" fill="none" stroke="#2f8a55" stroke-width="4"/><circle cx="52" cy="46" r="2" fill="#e8434f"/>'];
const circo=[104,76,'<path d="M14 40h76v36H14z" fill="#f4f7fb"/><path d="M28 40h16v36H28zM62 40h14v36H62z" fill="#e8434f"/><path d="M41 76V56q11-14 22 0v20z" fill="#3a1d5c"/><path d="M6 42L52 12l46 30q-11 9-23 0-11 9-23 0-12 9-23 0-11 9-23 0z" fill="#e8434f"/><path d="M52 12L29 42q12 6 23 0 11 6 23 0z" fill="#ffd23f"/><path d="M52 12V1l16 5-16 6" fill="#4ad0c0" stroke="#4ad0c0"/>'];
const coreto=[96,74,'<path d="M10 62h76v10H10z" fill="#c9a06a"/><path d="M18 62V30M34 62V30M62 62V30M78 62V30" stroke="#f4f7fb" stroke-width="3"/><path d="M14 50h68" stroke="#f4f7fb" stroke-width="2"/><path d="M6 32Q48-8 90 32z" fill="#3f9a62"/><path d="M48 12V2" stroke="#e7c35a" stroke-width="3"/><path d="M6 32q7 8 14 0t14 0 14 0 14 0 14 0 14 0" fill="#e8434f"/>'+bolas([[26,42,'#ffd23f'],[48,45,'#ff8a4c'],[70,42,'#ffd23f']],4)];
const farol=[70,88,'<ellipse cx="35" cy="84" rx="32" ry="5" fill="#8d99a6"/><path d="M23 82l5-56h14l5 56z" fill="#f4f7fb"/><path d="M26 45h18l1 13H25zM24 70h22l1 12H23z" fill="#e8434f"/><rect x="24" y="22" width="22" height="5" fill="#2c3c57"/><rect x="28" y="11" width="14" height="11" fill="#ffd86b"/><path d="M26 12l9-9 9 9z" fill="#e8434f"/><path d="M26 15L4 8v16zM44 15l22-7v16z" fill="#fff3bf" opacity=".55"/>'];
const bombo=[64,54,'<ellipse cx="32" cy="44" rx="24" ry="8" fill="#8e1f4a"/><path d="M8 24h48v20H8z" fill="#d13b6f"/><path d="M8 24l8 20 8-20 8 20 8-20 8 20 8-20" fill="none" stroke="#ffd23f" stroke-width="2"/><ellipse cx="32" cy="24" rx="24" ry="9" fill="#f4e7c0" stroke="#c9a06a" stroke-width="3"/><path d="M6 4l24 20M58 4L34 24" stroke="#c98f52" stroke-width="3"/>'+bolas([[6,4,'#f4f7fb'],[58,4,'#f4f7fb']],4)];
const fita=(c,d)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
const serpentinas=(a,b)=>[44,56,fita(a,'M12 2q18 6 4 14t2 14-4 14 6 10')+fita(b,'M30 6q-14 8 0 14t-2 14 8 16')];
const encolhe=([w,h,d],k)=>[Math.round(w*k),Math.round(h*k),`<g transform="scale(${k})">${d}</g>`];
const casaOvo=[88,82,'<ellipse cx="44" cy="76" rx="40" ry="6" fill="#8d4a6b" opacity=".35"/><path d="M44 3C66 3 78 34 78 50c0 18-15 28-34 28S10 68 10 50C10 34 22 3 44 3z" fill="#fff4e6"/><path d="M17 27l7-6 7 6 7-6 6 6 7-6 7 6 7-6 6 6" fill="none" stroke="#7fc6e0" stroke-width="5"/><path d="M11 49q8-7 16 0t17 0 17 0 16 0" fill="none" stroke="#f0869f" stroke-width="5"/><path d="M36 78V64q8-12 16 0v14z" fill="#a9713c"/><circle cx="48" cy="70" r="1.500" fill="#f6d877"/><circle cx="25" cy="62" r="6" fill="#ffd86b" stroke="#c9a0d8" stroke-width="2.500"/><circle cx="63" cy="62" r="6" fill="#ffd86b" stroke="#c9a0d8" stroke-width="2.500"/><circle cx="44" cy="37" r="6" fill="#ffd86b" stroke="#c9a0d8" stroke-width="2.500"/>'+bolas([[8,74,'#f6d877'],[17,78,'#c7a6f0'],[72,78,'#fff'],[81,73,'#f6d877']],4)];
const lugarDestaque={natal:[4],halloween:[4],anonovo:[1,.14],carnaval:[6,.8],pascoa:[2,.3],verao:[5,.64],santos:[3,.2]};
const paisagensTema={
  natal:{pecas:{estadio:cabana,arvore:[30,42,copa('#3d7a62','#4d8c70','<path d="M3 14C5 2 25 2 27 14q-6-4-12-1T3 14z" fill="#f4f8fc"/>')],pinheiro:[28,42,pinho('#2f6b55','<path d="M14 0l6 11q-6-3-12 0z" fill="#f4f8fc"/>'+bolas([[10,19,'#e8434f'],[18,25,'#ffd23f'],[8,31,'#4aa3e0'],[21,32,'#e8434f']],2))],
      pedras:[46,24,'<path d="M2 22Q8 6 20 8t10 7q12-5 14 7z" fill="#f4f8fc"/>'],tufos:[34,16,'<path d="M2 15q7-12 15 0zM19 15q6-9 13 0z" fill="#f4f8fc"/>'],lago:[96,62,agua('#e8f1f8','#a9d4ee','M28 24l12 8-4 10M40 32l18-2 10 8')]},
    extras:[[[30,44,'<circle cx="15" cy="32" r="11" fill="#f8fbfe"/><circle cx="15" cy="15" r="8" fill="#f8fbfe"/><rect x="9" y="3" width="12" height="6" fill="#222a3a"/><path d="M7 9h16" stroke="#222a3a" stroke-width="2"/><path d="M15 15l8 2-8 2z" fill="#f08a2f"/><path d="M8 22q7 4 14 0" stroke="#d13b4a" stroke-width="4" fill="none"/>'],.62,26]]},
  halloween:{pecas:{estadio:assombrado,arvore:[30,42,'<path d="M15 42V14M15 24L5 14M15 20l10-10M15 30l8-6M15 14l-5-10M15 14l4-12" stroke="#1d1626" stroke-width="3" fill="none"/>'],pinheiro:[28,42,pinho('#1f3a38')],
      pedras:[30,30,'<path d="M4 29V12a11 11 0 0 1 22 0v17z" fill="#8d8a9c"/><path d="M15 9v12M10 13h10" stroke="#57546a" stroke-width="3"/>'],tufos:[34,16,ervas('#4d4560')],lago:[96,62,agua('#4a3f57','#4f7f45',ondas)]},
    extras:[[[34,30,'<ellipse cx="17" cy="19" rx="16" ry="11" fill="#f47f1f"/><path d="M17 8q-9 11 0 22M17 8q9 11 0 22" stroke="#c25e10" fill="none"/><path d="M16 9l1-7 4 1" stroke="#4d7a3a" stroke-width="3" fill="none"/><path d="M8 17l4-4 3 4zM19 17l3-4 4 4zM9 22q8 7 16 0z" fill="#ffd23f"/>'],.3,20],['abobora',.82,44],['abobora',.95,8],[morcego,.02,60],[morcego,.12,16],[morcego,.45,36]]},
  pascoa:{pecas:{estadio:casaOvo,lago:encolhe(cesto,.6),arvore:[30,42,copa('#d9548c','#f08db5')],tufos:[34,18,'<path d="M7 17V9M17 17V6M27 17v-7" stroke="#4d8a4f" stroke-width="2"/>'+bolas([[7,8,'#f2a0c0'],[17,6,'#f6d877'],[27,9,'#c7a6f0']],4)+bolas([[7,8,'#fff'],[17,6,'#e8a33a'],[27,9,'#fff']],1.500)],
      pedras:[46,24,'<ellipse cx="11" cy="14" rx="7" ry="9" fill="#f2a0c0"/><ellipse cx="25" cy="15" rx="7" ry="9" fill="#f6d877"/><ellipse cx="38" cy="14" rx="7" ry="9" fill="#9fd3e8"/><path d="M5 13q6 4 12 0M19 14q6-4 12 0M32 13h12" stroke="#fff" stroke-width="2" fill="none"/>']},
    extras:[]},
  verao:{pecas:{estadio:farol,lago:encolhe(castelo,.64),arvore:[52,62,palmeira],pinheiro:[52,62,palmeira],pedras:[44,46,chapeu('#ff6b4a','#fff4d6')],
      tufos:[24,22,'<path d="M12 1l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#f0743c"/>'+bolas([[12,12,'#ffd9a8']],2)]},
    extras:[[[44,46,chapeu('#1f8fd0','#fff4d6')],.3,30],[[44,46,chapeu('#ffc23a','#e8434f')],.72,24],[[20,20,boia],.55,34],[[52,62,palmeira],.92,34]]},
  santos:{pecas:{estadio:coreto,lago:encolhe(grelhador,.62),pedras:[30,36,'<path d="M6 22h18l-3 13H9z" fill="#c4663f"/><circle cx="15" cy="15" r="11" fill="#3f9a52"/><circle cx="10" cy="11" r="4" fill="#59b468"/><path d="M19 8V1h9v6h-9" fill="#ffd23f"/>']},
    extras:[['bandeiras',.2,0],['bandeiras',.55,0],['bandeiras',.86,0]]},
  anonovo:{pecas:{lago:encolhe(champanhe,.6)},extras:[[fogo('#ffd23f'),.1,88],[fogo('#e8649a'),.24,12],[fogo('#4ad0c0'),.34,52],[fogo('#c7a6f0'),.72,30]]},
  carnaval:{pecas:{estadio:circo,lago:encolhe(bombo,.65),tufos:[34,22,fita('#ffd23f','M2 16q6-16 11-4t11 0 8-6').replace(' stroke-linecap="round"','')+fita('#e8649a','M6 20q8-8 12-2t12-2').replace(' stroke-linecap="round"','')],arvore:[30,42,copa('#46875c','#5a9d6e','<path d="M3 14q6 8 12 0t12 4" stroke="#e8649a" stroke-width="3" fill="none"/>')],pinheiro:[28,42,pinho('#357a60','<path d="M6 16q8 10 18 4M4 30q10 6 20-4" stroke="#ffd23f" stroke-width="2.500" fill="none"/>')]},
    extras:[[serpentinas('#ffd23f','#e8649a'),.04,10],[serpentinas('#4ad0c0','#ffd23f'),.24,62],[serpentinas('#c7a6f0','#ffd23f'),.78,48],[[40,30,'<path d="M2 6q16-8 36 0-1 20-12 20-6 0-6-8 0 8-6 8C3 26 2 6 2 6z" fill="#e8649a"/><ellipse cx="11" cy="13" rx="5" ry="3.500" fill="#2a1a45"/><ellipse cx="29" cy="13" rx="5" ry="3.500" fill="#2a1a45"/>'],.35,24],[[40,30,'<path d="M2 6q16-8 36 0-1 20-12 20-6 0-6-8 0 8-6 8C3 26 2 6 2 6z" fill="#ffd23f"/><ellipse cx="11" cy="13" rx="5" ry="3.500" fill="#2a1a45"/><ellipse cx="29" cy="13" rx="5" ry="3.500" fill="#2a1a45"/>'],.75,30]]}
};
function desenhoDaPeca(nome,tema){
  if(Array.isArray(nome))return nome;
  if(nome==='bandeiras')return bandeirinhas;
  if(nome==='abobora')return paisagensTema.halloween.extras[0][0];
  return paisagensTema[tema]?.pecas[nome]||pecasCampo[nome];
}
function pecaCampo(nome,onde,tema){
  const[w,h,desenho]=desenhoDaPeca(nome,tema),s=el('span',{className:'peca-c p-'+(typeof nome==='string'?nome:'extra'),ariaHidden:'true'}),larga=nome==='bandeiras';
  s.innerHTML=`<svg viewBox="0 0 ${w} ${h}" width="${larga?'100%':w}" height="${h}"${larga?' preserveAspectRatio="none"':''}>${desenho}</svg>`;s.style.cssText=onde;return s;
}
// em(f) diz onde fica um ponto a f (0 a 1) do comprimento: a posição ao longo e o lado onde a estrada não passa
// deitada há muito mais chão: enche-se por filas, em todo o sítio onde a estrada não passa
const ALTO=500;
function paisagemLarga(comprido,estradaY,tema){
  const l=[],ocupado=[];
  // a peça cabe se ficar longe da estrada (e dos marcos) e das peças já postas
  const cabe=(x,y,w,h)=>[-60,-30,0,30,60].every(k=>{const e=estradaY(x+w/2+k);return e<y-30||e>y+h+30})&&!ocupado.some(([a,b,c,d])=>x<a+c+14&&x+w+14>a&&y<b+d+8&&y+h+8>b);
  const por=(nome,x,y,forcar)=>{
    const[w,h]=desenhoDaPeca(nome,tema);
    if(!forcar&&(!cabe(x,y,w,h)||tema==='verao'&&y<170))return false; // no Verão, o mar fica limpo
    ocupado.push([x,y,w,h]);l.push(pecaCampo(nome,`left:${x/comprido*100}%;top:${y}px`,tema));return true;
  };
  // na Páscoa não há horizonte: a paisagem sobe quase até ao topo
  const semCeu=tema==='pascoa';
  por('estadio',comprido-134,semCeu?62:96,true);
  // o lago onde sobra mais chão, por baixo do cimo da estrada
  let fundo=0;for(let x=120;x<comprido-220;x+=20)if(estradaY(x+48)<estradaY(fundo+48))fundo=x;
  const fx=lugarDestaque[tema]?.[1];
  if(!fx)por('lago',fundo,ALTO-50,true);
  else{const[,h]=desenhoDaPeca('lago',tema),x=fx*comprido;[0,60,-60,120,-120,180,-180].some(k=>[ALTO-h-8,170].some(y=>por('lago',x+k,y)))||por('lago',fundo,ALTO-h-8,true)}
  for(const[nome,f,recuo]of paisagensTema[tema]?.extras||[]){
    const x=Math.max(8,f*(comprido-80));
    if(nome==='bandeiras'){ // fitas de ponta a ponta: cada entrada é uma fila
      const n=Math.ceil(comprido/300),fila=l.filter(p=>p.classList.contains('p-bandeiras')).length/n;
      if(fila<2)for(let k=0;k<n;k++)l.push(pecaCampo(nome,`left:${k/n*100}%;top:${fila*56}px;width:${100/n}%`,tema));
    }
    else if(nome===morcego||nome[2]?.includes('stroke-linecap'))por(nome,x,8+recuo,true); // no céu
    else[0,60,-60,120,-120].some(k=>[ALTO-60,180,ALTO-130].some(y=>por(nome,x+k,y)));
  }
  // as palmeiras primeiro, logo abaixo da rebentação
  if(tema==='verao')for(const f of[.08,.3,.62])[0,50,-50,100,-100].some(k=>[182,238].some(y=>por('arvore',f*comprido+k,y)));
  const vez=['arvore','tufos','pedras','tufos','pinheiro','tufos','arvore','tufos','pinheiro'];
  (semCeu?[45,115,185,255,320,385,448]:tema==='verao'?[182,238,305,372,436]:[128,190,255,320,385,448]).forEach((y,fila)=>{for(let x=20+(fila*47)%110,i=fila*4;x<comprido-60;x+=108,i++)if(tema!=='carnaval'||vez[i%vez.length]!=='tufos'||i%2)por(vez[i%vez.length],x+(i*29)%31,y+(i*17)%19-9)});
  return l;
}
function paisagem(comprido,deitada,ladoLivre,tema){
  const l=[];
  const ponto=(nome,ao,recuo)=>{
    const[,h]=desenhoDaPeca(nome,tema),lado=ladoLivre(ao+h/2);
    if(nome==='bandeiras'){l.push(pecaCampo(nome,`left:0;top:${ao}px;width:100%`,tema));return}
    l.push(pecaCampo(nome,`${lado}:${nome==='lago'?(cortado?-22:4):recuo}px;top:${ao}px`,tema));
  };
  if(deitada)return paisagemLarga(comprido,ladoLivre,tema);
  l.push(pecaCampo('estadio','left:8px;top:66px',tema));
  const passoP=70,recuos=[10,34,58,18],ordem=['arvore','pedras','pinheiro','arvore','pinheiro','pedras','arvore'],[lugar,fx]=lugarDestaque[tema]||[4];
  ordem.splice(lugar,0,'lago');
  const cortado=!fx; // lago na margem
  for(let a=150,i=0;a<comprido-80;a+=passoP,i++){const nome=ordem[i%ordem.length];ponto(nome,a,recuos[i%recuos.length])}
  for(let a=180,i=0;a<comprido-60;a+=passoP,i++){
    // árvore só uma vez sim, outra não, e nunca em cima do lago
    if(i%2===0&&Math.abs((a-(150+lugar*passoP)+4*passoP)%(8*passoP)-4*passoP)>75)ponto(i%4?'pinheiro':'arvore',a,[52,6][i/2%2]);
    if(tema!=='carnaval'||i%2)ponto('tufos',a+28,[20,44,30][i%3]);
  }
  // o caminho começa a meio: o canto de baixo à direita fica livre
  for(const[nome,dy,recuo]of[['pedras',190,12],['tufos',150,46],['arvore',112,14],['pinheiro',74,48],['tufos',40,16]])l.push(pecaCampo(nome,`right:${recuo}px;top:${comprido-dy}px`,tema));
  for(const[nome,f,recuo]of paisagensTema[tema]?.extras||[])ponto(nome,Math.max(8,f*(comprido-80)),recuo);
  return l;
}
/* A estrada: cada troço vai de um marco ao seguinte; os jogadores ficam no troço dos jogos que têm.
   No telemóvel sobe; no computador anda da esquerda para a direita */
const ecraLargo=matchMedia('(min-width:1000px)');
function estradaC(lista){
  const com=lista.map(({j})=>({j,n:caminho(j).jogos,metal:caminho(j).metal})),andam=com.filter(x=>x.n>0).sort((a,b)=>a.n-b.n),espera=com.filter(x=>!(x.n>0));
  const deitada=ecraLargo.matches,tema=document.documentElement.dataset.epoca||'';
  // "ao" é ao longo do caminho, em píxeis; "a través" é em percentagem
  const margem=deitada?66:48,passoJ=46,minimo=deitada?190:128;
  // deitada, "a través" é a altura: a estrada começa e acaba a meio
  const xs=deitada?[50,70,34,70,50]:[50,76,24,76,50];
  const troços=marcosEstrada.map(([de],i)=>{const ate=marcosEstrada[i+1]?.[0]??Infinity;return andam.filter(x=>x.n>=de&&x.n<ate)});
  const altos=troços.slice(0,4).map(l=>Math.max(minimo,margem*2+(l.length-1)*passoJ));
  // no telemóvel as lendas ficam ao lado do último marco e não esticam a estrada
  const acima=deitada?troços[4].length*passoJ:0,antes=deitada?60:32,depois=deitada?80:32,inicio=[antes];
  for(const h of altos)inicio.push(inicio.at(-1)+h);
  const C=inicio[4]+acima+depois;
  // a curva entre dois marcos: a posição ao longo (ao) e a través (at)
  const curva=(i,t,k)=>{const u=1-t,a=k==='at'?[xs[i],xs[i],xs[i+1],xs[i+1]]:[inicio[i],inicio[i]+altos[i]*.45,inicio[i+1]-altos[i]*.45,inicio[i+1]];return u*u*u*a[0]+3*u*u*t*a[1]+3*u*t*t*a[2]+t*t*t*a[3]};
  const atravesEm=ao=>{
    if(ao<inicio[0])return xs[0];
    const i=altos.findIndex((h,k)=>ao<=inicio[k+1]);if(i<0)return xs[4];
    let a=0,b=1;for(let k=0;k<20;k++){const m=(a+b)/2;curva(i,m,'ao')<ao?a=m:b=m}return curva(i,a,'at');
  };
  const lugares=[];let junto=[];
  troços.forEach((l,i)=>{
    if(!l.length)return;
    // quem chegou ao último marco: no telemóvel fica ao lado dele, dois de cada lado; se forem mais de quatro, o último lugar abre os restantes
    if(i===4){
      if(deitada)l.forEach((x,k)=>lugares.push({...x,ao:inicio[4]+passoJ*(k+1)-8,at:xs[4]}));
      else junto=[...l].reverse();
      return;
    }
    const de=marcosEstrada[i][0],ate=marcosEstrada[i+1][0],alto=altos[i];
    // à medida dos jogos, mas sem tapar os marcos nem uns aos outros
    const d=l.map(x=>Math.min(alto-margem,Math.max(margem,alto*(x.n-de)/(ate-de))));
    for(let k=1;k<d.length;k++)d[k]=Math.max(d[k],d[k-1]+passoJ);
    for(let k=d.length-1;k>=0;k--)d[k]=Math.min(d[k],alto-margem-(d.length-1-k)*passoJ);
    l.forEach((x,k)=>lugares.push({...x,ao:inicio[i]+d[k],at:atravesEm(inicio[i]+d[k])}));
  });
  const P=(ao,at)=>deitada?`${ao} ${at}`:`${at} ${C-ao}`;
  const d=altos.map((h,i)=>`M${P(inicio[i],xs[i])}C${P(inicio[i]+h*.45,xs[i])} ${P(inicio[i+1]-h*.45,xs[i+1])} ${P(inicio[i+1],xs[i+1])}`).join('')+(acima?`M${P(inicio[4],xs[4])}L${P(inicio[4]+acima,xs[4])}`:'');
  const onde=(ao,at)=>deitada?`left:${ao/C*100}%;top:${at}%`:`left:${at}%;top:${C-ao}px`;
  const fundo=svg('svg',{class:'via',viewBox:deitada?`0 0 ${C} 100`:`0 0 100 ${C}`,preserveAspectRatio:'none','aria-hidden':'true'},svg('path',{d,class:'piso'}),svg('path',{d,class:'tracos'}));
  const marcos=marcosEstrada.map(([n,nome,classe],i)=>el('div',{className:'marco-c'+(classe?' m-'+classe:''),style:onde(inicio[i],xs[i])},n?el('b',{textContent:String(n)}):'',el('span',{textContent:nome})));
  const gente=lugares.map(x=>{const b=bolaC(x.j,x.metal,ondeEsta(x.j).saiu);b.style.cssText=onde(x.ao,x.at);return b});
  // de dentro para fora, alternando os lados; as distâncias encolhem nos ecrãs estreitos
  const lados=[['-',102,62],['+',102,62],['-',150,22],['+',150,22]],cabem=junto.length>lados.length?lados.length-1:junto.length;
  const aoLado=(b,k)=>{const[sinal,longe,margemL]=lados[k];b.style.cssText=`left:calc(50% ${sinal} min(${longe}px, 50% - ${margemL}px));top:${C-inicio[4]}px`;return b};
  junto.slice(0,cabem).forEach((x,k)=>gente.push(aoLado(bolaC(x.j,x.metal,ondeEsta(x.j).saiu),k)));
  if(junto.length>cabem)gente.push(aoLado(el('button',{type:'button',className:'bola-c m-lenda mais-lendas',ariaLabel:`Mais ${junto.length-cabem} lendas`,onclick:()=>abrirLendas(junto.slice(cabem))},el('span',{textContent:'+'+(junto.length-cabem)})),cabem));
  // nas peças, "ao" conta do topo (em pé) ou da esquerda (deitada)
  const livre=a=>deitada?atravesEm(a)*ALTO/100:(atravesEm(C-a)>50?'left':'right');
  const caixa=el('div',{className:'estrada-c'+(deitada?' deitada':''),style:deitada?`min-width:${Math.round(C)}px`:`height:${C}px`},...paisagem(C,deitada,livre,tema),fundo,...marcos,...gente);
  // quem ainda não se estreou fica por baixo da estrada, preso ao fundo do ecrã para se ver sem descer
  return el('div',{className:'caminhada-c'},deitada?el('div',{className:'rolo-c'},caixa):caixa,
    espera.length>0&&el('div',{className:'espera-c'},el('h3',{textContent:'Por estrear'}),...espera.map(x=>bolaC(x.j,'',false)))||'');
}
// mudar de tema, ou passar de telemóvel a computador, pede outra estrada
const repintarEstrada=()=>{if(document.querySelector('#vLegado .estrada-c')&&!location.hash.startsWith('#gloria/'))paginaGloria()};
ecraLargo.addEventListener('change',repintarEstrada);
new MutationObserver(repintarEstrada).observe(document.documentElement,{attributes:true,attributeFilter:['data-epoca','data-tema']});
const iniciaisC=j=>{const p=nomeDe(j).split(/[\s.]+/).filter(Boolean);return((p[0]?.[0]||'')+(p.length>1?p.at(-1)[0]:'')).toUpperCase()};
const bolaC=(j,metal,fora)=>el('button',{type:'button',className:['bola-c',fora?'fora':'',metal?'m-'+metal:'',nivelMundo(j,conquistas(j))===4?'mundial':''].filter(Boolean).join(' '),ariaLabel:nomeDe(j),title:nomeDe(j),onclick:()=>abrirBola(j.id)},el('span',{textContent:iniciaisC(j)}));
function abrirLendas(l){
  const d=el('dialog',{className:'pergunta mostra',ariaLabel:'Mais lendas do clube'});
  d.append(el('h2',{textContent:'Lendas do Clube'}),el('div',{className:'mais-bolas'},...l.map(x=>bolaC(x.j,x.metal,ondeEsta(x.j).saiu))),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()})));
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();
}
function abrirBola(id){
  const j=pessoa(id),d=el('dialog',{className:'pergunta mostra ficha-c',ariaLabel:nomeDe(j)});
  d.append(cartaoC(j),el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}),
    el('button',{type:'button',textContent:'Ver a caminhada',onclick:()=>{d.close();abrirGloria(id)}})));
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();
}
// O retângulo do jogador: a moldura do estatuto, o nome e os números pelo clube
function cartaoC(j,...extra){
  const c=caminho(j),{q,jogos:n}=c,gr=areaDe(j)==='GR',onde=ondeEsta(j);
  const numeros=[[n,'Jogos'],gr?[q.semSofrer,'Sem sofrer']:[q.golosClube,'Golos'],!gr&&[q.assistClube,'Ast.'],[q.nota&&dec(q.nota),'Cl. média']].filter(x=>x&&x[0]!=null&&x[0]!==false);
  const objetivos=objetivosMundo(j,q),nivel=objetivos.filter(o=>o.feito).length;
  let globo='';if(nivel>2){globo=svg('svg',{class:'globo-m',viewBox:'0 0 100 100','aria-hidden':'true'});globo.innerHTML=globoMundo}
  return el('section',{className:'topo-g '+classeEstatuto(c.metal)+(nivel?' mundo mundo-'+nivel:'')},globo,el('div',{className:'jogador-g'},el('span',{className:'avatar-g'},faceG(j),c.metal?insigniaGloria(c.metal,21,c.metal==='ouro'?23:21):'',marcaMundo(nivel)),el('span',{className:'quem'},el('strong',{textContent:curtoNome(j)}),el('small',{textContent:[sobre(j),onde.texto].join(' · ')}),el('span',{className:'selo-g',textContent:estatutos[c.metal]}))),
    numeros.length>0&&el('div',{},el('div',{className:'sub',textContent:'Pelo clube'}),el('div',{className:'numeros-p'},...numeros.map(([v,t])=>el('div',{},el('b',{textContent:typeof v==='number'?milhar(v)+(q.falta?'+':''):v}),el('small',{textContent:t}))))),...extra,cantos());
}
/* ---------- Momentos ---------- */
const momentosDe=j=>patamaresDe(conquistas(j));
function ultimoMomento(lista){
  const x=lista.flatMap(({j})=>momentosDe(j).map(m=>({j,m}))).sort((a,b)=>b.m.ano-a.m.ano||b.m.n-a.m.n)[0];
  if(!x)return'';
  return irAoMapa(x.j,'proximo-c ultimo m-'+x.m.classe,faceG(x.j),el('span',{},el('small',{textContent:'Último momento · '+epocaDoAno(x.m.ano)}),el('strong',{textContent:`${curtoNome(x.j)} chegou aos ${x.m.n} jogos`})));
}
const metaisImagem={bronze:['#a5602f','#ecb790','#7a4a22'],prata:['#98a2af','#f4f7fa','#7d8794'],ouro:['#a9802f','#f0dcaa','#8a6a2a'],lenda:['#7b52c7','#c9a8ff','#5a3a96']};
async function imagemMomento(j,m){
  const L=1080,A=1350,tela=Object.assign(document.createElement('canvas'),{width:L,height:A}),c=tela.getContext('2d'),tons=metaisImagem[m.classe],letra=getComputedStyle(document.body).fontFamily;
  c.fillStyle='#141c2b';c.fillRect(0,0,L,A);c.strokeStyle=tons[0];c.lineWidth=10;c.strokeRect(40,40,L-80,A-80);c.textAlign='center';
  const texto=(t,y,tam,cor,peso=700)=>{c.font=`${peso} ${tam}px ${letra}`;c.fillStyle=cor;c.fillText(traduzir(t),L/2,y,L-160)};
  texto('A Caminhada',150,40,'#9aa8bd');
  const g=c.createLinearGradient(250,200,830,520);tons.forEach((t,i)=>g.addColorStop(i/2,t));
  texto(String(m.n),500,360,g,900);texto(`jogos pelo ${clubeBase}`,590,52,'#fff');
  const foto=fotos.get(j.id)?.dados,img=foto&&await carregar(await recortar(foto)).catch(()=>null);
  c.save();c.beginPath();c.arc(L/2,830,170,0,7);c.fillStyle='#35455f';c.fill();c.clip();
  if(img){const e=Math.max(340/img.naturalWidth,340/img.naturalHeight);c.drawImage(img,L/2-img.naturalWidth*e/2,660,img.naturalWidth*e,img.naturalHeight*e)}
  else texto(nomeDe(j).split(' ').map(x=>x[0]).slice(0,2).join(''),870,120,'#fff');
  c.restore();c.beginPath();c.arc(L/2,830,170,0,7);c.strokeStyle=tons[1];c.lineWidth=10;c.stroke();
  texto(nomeDe(j),1110,72,'#fff',800);texto(`${estatutos[m.classe]} · ${epocaDoAno(m.ano)}`,1180,42,tons[1]);texto('FM HUB',1275,30,'#9aa8bd');
  return new Promise((ok,mau)=>tela.toBlob(b=>b?ok(b):mau(Error('imagem')),'image/png'));
}
function momentoC(j,m){
  const estado=el('small',{role:'status'});
  return el('div',{className:'momento-c m-'+m.classe},el('small',{textContent:'Momento · '+epocaDoAno(m.ano)}),el('b',{textContent:String(m.n)}),el('span',{textContent:`jogos pelo ${clubeBase}`}),el('strong',{textContent:estatutos[m.classe]}),
    el('button',{type:'button',textContent:'Partilhar',onclick:async()=>{try{estado.textContent=await entregarImagem(await imagemMomento(j,m),`momento-${m.n}-jogos.png`)}catch{estado.textContent='Não consegui criar a imagem.'}}}),estado);
}
/* ---------- O mapa de um jogador ---------- */
// Uma linha por época: o que fez no clube e, se saiu emprestado, onde
function epocasCaminhada(j){
  const q=conquistas(j),anos=new Map(),ano=a=>anos.get(a)||anos.set(a,{ano:a,casa:null,fora:[]}).get(a);
  for(const x of q.casa)if(anoDe(x.ano))ano(anoDe(x.ano)).casa=x;
  for(const x of q.linhas)if(anoDe(x.ano)&&x.jogos>0&&simples(x.equipa)!==simples(clubeBase))ano(anoDe(x.ano)).fora.push(x);
  const l=[...anos.values()].filter(x=>x.casa?.jogos>0||x.fora.length).sort((a,b)=>a.ano-b.ano);
  const estreia=l.find(x=>x.casa?.jogos>0),golo=l.find(x=>x.casa?.golos>0),melhor=[...l].sort((a,b)=>(b.casa?.jogos||0)-(a.casa?.jogos||0))[0],marcos=patamaresDe(q);
  return l.map(x=>{
    const jogos=x.casa?.jogos||0,passou=marcos.filter(m=>m.ano===x.ano);
    const titulo=x===estreia?'A estreia':passou.length?`Passa os ${passou.at(-1).n}`:x===golo?'O primeiro golo':x===melhor&&jogos>=20?'A época da afirmação':x.fora.length&&jogos<10?'Fora de casa':jogos>=20?'Na rotação':'À procura de minutos';
    return{...x,jogos,titulo,passou,trofeus:jogos?historia.filter(t=>t.tipo==='trofeu'&&anoDe(t.epoca)===x.ano):[]};
  });
}
const idadeNaCaminhada=(j,a)=>idadeNaEpoca(j,a)??(nEst(j.campos.Idade)&&ultimaData?nEst(j.campos.Idade)-(anoEpoca()-a):null);
function agoraC(j){
  const c=caminho(j),onde=ondeEsta(j),l=[],n=c.jogos;
  const linha=(t,v,feito)=>l.push(el('li',{className:feito?'cumprido':''},el('span',{textContent:t}),el('b',{textContent:v})));
  if(c.seguinte)linha(`Chegar aos ${c.seguinte[2]} jogos`,onde.saiu?'só se voltar':n===null?'sem dados':`${n} de ${c.seguinte[2]}`);
  const caps=parseInt(j.campos['Internacionalizações'])||0;
  linha('Jogar pela seleção A',caps?'feito':'por fazer',caps>0);
  const capitao=!!notas.get(j.id)?.capitao?.length||historia.some(f=>f.tipo==='final'&&f.capitao===j.id&&f.jogaram?.includes(j.id));
  linha('Ser capitão numa final',capitao?'feito':'por fazer',capitao);
  return el('section',{className:'agora-c'},el('h2',{textContent:'Agora'}),el('ul',{},...l));
}
// Da primeira à última importação: os valores e os atributos que mais subiram
function cresceuC(j){
  const l=primeiraEUltima(j).filter(x=>['Idade','Valor estimado','Média dos atributos'].includes(x[0])),com=comAtributos(historias.get(j.id)||[]);
  const subiu=com.length>1?Object.entries(diferencas(com[0].campos,com.at(-1).campos).d).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,3):[];
  return el('section',{className:'cresceu-c'},el('h2',{textContent:'Como cresceu'}),l.length?listaAntesDepois(l):vazio('Aparece a partir da segunda importação com este jogador.'),
    subiu.length>0&&el('p',{className:'subiu-c'},el('small',{textContent:'O que mais subiu'}),...subiu.map(([k,n])=>el('span',{},el('span',{textContent:nomes[k]}),el('b',{textContent:'+'+n})))));
}
function mapaC(j){
  const gr=areaDe(j)==='GR',l=epocasCaminhada(j),conta=(n,um,muitos)=>n===1?'1 '+um:`${n} ${muitos}`;
  if(!l.length)return el('section',{className:'mapa-s'},el('h2',{textContent:'Época a época'}),vazio('Ainda não há épocas com jogos nos dados.'));
  const itens=l.flatMap(x=>{
    const idade=idadeNaCaminhada(j,x.ano),marco=x.passou.at(-1);
    const feitos=[conta(x.jogos,'jogo','jogos'),gr?x.casa?.semSofrer>0&&`${x.casa.semSofrer} sem sofrer`:x.casa?.golos>0&&conta(x.casa.golos,'golo','golos'),x.trofeus.length&&conta(x.trofeus.length,'troféu da equipa','troféus da equipa')].filter(Boolean).join(' · ');
    // nos outros clubes, uma linha por passagem, com o que o historial traz (só a liga)
    const fora=x.fora.map(f=>{const emprestado=/empr[ée]st/i.test(f.info||'');
      return el('div',{className:'fora-c'},el('strong',{textContent:f.equipa}),el('small',{textContent:(emprestado?'Empréstimo':'Outro clube')+' · só liga'}),
        el('p',{textContent:[conta(f.jogos,'jogo','jogos'),gr?f.semSofrer>0&&`${f.semSofrer} sem sofrer`:f.golos>0&&conta(f.golos,'golo','golos'),!gr&&f.assist>0&&conta(f.assist,'assistência','assistências'),f.nota>0&&'nota '+dec(f.nota)].filter(Boolean).join(' · ')}))});
    return[el('li',{className:marco?'m-'+marco.classe:''},el('i',{ariaHidden:'true'}),el('div',{},el('h3',{},el('span',{textContent:x.titulo}),el('b',{textContent:epocaDoAno(x.ano)})),idade!=null&&el('small',{textContent:`com ${idade} anos`})||'',(x.jogos>0||!fora.length)&&el('p',{textContent:feitos})||'',...fora)),
      ...x.passou.map(m=>el('li',{className:'com-momento m-'+m.classe},el('i',{textContent:'★'}),momentoC(j,m)))];
  });
  const fim=estaRetirado(j)&&el('li',{className:'fim-c'},el('i',{textContent:'★'}),el('div',{},camisolaRetirada(j),el('strong',{textContent:'No Hall of Fame'})));
  return el('section',{className:'mapa-s'},el('h2',{textContent:'Época a época'}),el('p',{className:'mapa-d',textContent:`O que fez pelo ${clubeBase} em cada época.`}),el('ol',{className:'mapa-c'},...itens,...fim?[fim]:[]));
}
// O grande objetivo depende de onde joga: um defesa não se mede em golos
// a carreira nunca pode ter menos do que o que já fez no clube
const maior=(a,b)=>a==null&&b==null?null:Math.max(a||0,b||0);
// médios e extremos medem-se em golos e assistências juntos
const golosEAssist=(q,t)=>{const g=maior(t.golos??q.total,q.golosClube),a=maior(t.assist,q.assistClube);return g==null&&a==null?null:(g||0)+(a||0)};
const objetivosPosicao=[[150,'jogos sem sofrer pelo clube',(q)=>q.semSofrer],[400,'jogos de carreira',(q,t)=>maior(t.jogos,q.jogos)],[150,'golos e assistências de carreira',golosEAssist],[200,'golos de carreira',(q,t)=>maior(t.golos??q.total,q.golosClube)]];
function objetivoDaPosicao(j,q){
  // um extremo que também faz de ponta de lança conta como extremo, se é atrás do avançado que joga melhor
  // o trinco mede-se como os defesas, em jogos
  const pos=melhorPos(j),area=areaDe(j)==='Avançados'&&pos?.startsWith('MO')?'Médios':areaDe(j)==='Médios'&&(pos||j.campos['Posição'])?.startsWith('MD')?'Defesas':areaDe(j);
  const[meta,nome,ler]=objetivosPosicao[Math.max(0,areas.indexOf(area))],n=ler(q,prints.get(j.id)?.carreiraTotal||{});
  return{feito:n>=meta,titulo:`${meta} ${nome}`,detalhe:n==null?'Sem dados':n>=meta?`${milhar(n)} até agora`:`faltam ${milhar(meta-n)}`};
}
// Os quatro objetivos de Lenda mundial: cada um cumprido dá uma estrela, o terceiro muda o fundo do cartão e o quarto traz a coroa
function objetivosMundo(j,q){
  const campos=j.campos,texto=selecao(campos['Internacionalizações'],campos.Golos)||prints.get(j.id)?.dados['Selecção']||'',caps=parseInt(campos['Internacionalizações'])||parseInt(texto)||0,semCaps=!caps&&!campos['Internacionalizações'];
  return[{feito:caps>0,titulo:'Seleção A',detalhe:caps?`${caps} ${caps===1?'internacionalização':'internacionalizações'}`:semCaps?'Sem dados da seleção':'Ainda por estrear'},
    {feito:caps>=100,titulo:'100 internacionalizações',detalhe:caps&&caps<100?'faltam '+(100-caps):''},
    objetivoDaPosicao(j,q),
    {feito:q.bolas.length>0,titulo:'Bola de Ouro',detalhe:q.bolas.length?q.bolas.join(', '):'Ainda por ganhar'}];
}
const nivelMundo=(j,q)=>objetivosMundo(j,q).filter(o=>o.feito).length;
const coroaMundo='<path d="M6 34L3 10l15 11L30 3l12 18 15-11-3 24z" fill="#ffd45e" stroke="#fff3c4" stroke-width="2" stroke-linejoin="round"/><path d="M8 38h44" stroke="#ffd45e" stroke-width="3"/><circle cx="30" cy="26" r="4" fill="#8fb4ff"/>';
const globoMundo='<circle cx="50" cy="50" r="46"/><ellipse cx="50" cy="50" rx="22" ry="46"/><path d="M50 4v92M4 50h92M11 26h78M11 74h78"/>';
const coroaG=()=>svg('svg',{class:'coroa-m',viewBox:'0 0 60 40','aria-hidden':'true'});
function marcaMundo(n){
  if(!n)return'';
  if(n<4)return el('span',{className:'estrelas-m',role:'img',ariaLabel:`${n} de 4 objetivos de Lenda mundial`},...Array.from({length:n},()=>el('b',{textContent:'★'})));
  const c=coroaG();c.innerHTML=coroaMundo;return c;
}
function marcaFinal(ganha){
  const c=coroaG();c.innerHTML=coroaMundo;
  return el('span',{className:'coroa-g'+(ganha?'':' antes'),role:'img',ariaLabel:ganha?'Lenda Mundial':'Lenda Mundial, por ganhar'},c);
}
function percursoGloria(j){
  const{q}=caminho(j);
  // o resto do save: só o que os dados dizem
  // três estrelas que se acendem; o quarto é a coroa, o símbolo de Lenda mundial, apagada até ter os quatro
  const objetivos=objetivosMundo(j,q),nivel=objetivos.filter(o=>o.feito).length;
  const save=objetivos.map((o,i)=>{const texto=el('div',{},el('strong',{textContent:o.titulo}),el('small',{textContent:o.detalhe}));return el('li',{className:(o.feito?'ok':'pf')+(i===3?' premio-g':'')},i===3?marcaFinal(nivel===4):el('span',{className:'marca-g'},el('b',{className:'estrela-g',textContent:'★',ariaHidden:'true'})),texto)});
  save.forEach((li,i)=>{const p=save[i+1];if(p)li.style.setProperty('--prox',p.classList.contains('ok')?'var(--teal)':'var(--linha)')});
  const janela=el('div',{className:'janela-g',id:'maisJogador',popover:'auto'}),mais=el('button',{type:'button',className:'mais-g',ariaLabel:'Mais opções'});
  const opcao=(ic,t,f)=>el('button',{type:'button',onclick:()=>{janela.hidePopover();f()}},icone(ic),el('span',{textContent:t}));
  janela.append(opcao('livro','A história dele',()=>j.antigo?abrirCartao(j.id):location.hash='#j/'+encodeURIComponent(j.id)+'/carreira'),opcao('carta','Carta dele',()=>abrirCartao(j.id)));
  // abre por baixo do "+", encostada à direita dele
  mais.onclick=()=>{janela.togglePopover();const r=mais.getBoundingClientRect();janela.style.top=r.bottom+6+'px';janela.style.right=document.documentElement.clientWidth-r.right+'px'};
  return[barraTroca(j),
    cartaoC(j,mais,janela),
    agoraC(j),cresceuC(j),mapaC(j),
    el('section',{},el('h2',{textContent:'Lenda mundial'}),el('ol',{className:'caminho-g'},...save)),
    el('a',{className:'voltar-g',href:'#gloria',textContent:'‹ Voltar à estrada'}),
    el('button',{type:'button',className:'sec deixar-g',textContent:'Deixar de seguir',onclick:async()=>{await marcarGloria(j.id,'nao');location.replace('#gloria')}})];
}
function entradaC(){
  const lista=ordemGloria(),corpo=el('div',{className:'entrada-c'});
  if(lista.length)corpo.append(...[estradaC(lista),ultimoMomento(lista)].filter(Boolean));
  else corpo.append(vazio('Ainda não segues ninguém. Escolhe nas sugestões.'));
  return[el('header',{className:'titulo-c'},el('h2',{textContent:'A Caminhada'}),el('div',{className:'sub-c'},el('small',{textContent:[clubeBase,lista.length&&`${lista.length} que segues`].filter(Boolean).join(' · ')}),
      el('a',{className:'lado-c',href:'#goat'},el('span',{textContent:'G.O.A.T'}),el('b',{textContent:'›',ariaHidden:'true'})))),
    corpo,sugestoesGloria()];
}
// Quem nunca escolheu ninguém não começa numa estrada vazia: seguem-se as três primeiras sugestões, que pode tirar
let aSemear=false;
function candidatosGloria(){
  return plantelAtual().filter(j=>nEst(j.campos.Idade)&&nEst(j.campos.Idade)<=idadeFormacao).map(j=>{const q=conquistas(j);return{j,q,porque:daFormacao(j,q)}});
}
const porJogos=(a,b)=>(b.q.jogos||0)-(a.q.jogos||0)||nEst(a.j.campos.Idade)-nEst(b.j.campos.Idade);
async function semearGloria(){
  if(aSemear||seguidos.size||!location.hash.startsWith('#gloria'))return;
  const ids=candidatosGloria().filter(x=>x.porque).sort(porJogos).slice(0,3).map(x=>x.j.id);
  if(!ids.length)return;
  aSemear=true;
  try{gloria.semeados=ids;await gravar([],[],[],ids.map(id=>({id:'g|'+id,tipo:'gloria',idJogador:id,estado:'segue',quando:Date.now()})));await mostrar()}
  finally{aSemear=false}
}
// A entrada é a estrada com todos; tocar num jogador abre o mapa dele
function paginaGloria(){
  const m=location.hash.match(/^#gloria\/(.+)$/),pedido=m?decodeURIComponent(m[1]):'',id=ordemGloria().some(x=>x.j.id===pedido)?pedido:'';
  $('vLegado').replaceChildren(...(id?percursoGloria(pessoa(id)):entradaC()).filter(Boolean));
  if(id!==gloriaVista){gloriaVista=id;scrollTo(0,0)}
  gloriaAberto=id;
  semearGloria();
}

/* ---------- Wrapped: a época em ecrãs, que se passam com um toque. Não grava nada: refaz-se a partir dos dados ---------- */
const nJogos=n=>n===1?'1 jogo':n+' jogos';
function ecrasWrapped(a){
  const f=dadosFecho(a),l=f.l;if(!l.length)return[];
  const t=(tag,textContent,className)=>el(tag,className?{textContent,className}:{textContent});
  const caixa=(classe,...c)=>el('section',{className:'wr-caixa '+classe},...c);
  const numeros=(...n)=>caixa('wr-tres',...n.map(([v,r])=>el('div',{},t('b',v),t('small',r))));
  const linha=(y,titulo,sub,v)=>el('li',{},retrato({...y.j,id:''},fotos.get(y.j.id)),el('span',{className:'quem'},t('strong',titulo),t('small',sub)),t('b',v));
  const lista=(...li)=>caixa('wr-lista',el('ul',{},...li.filter(Boolean)));
  // a carta da coleção, mas só com os números desta época
  const carta=y=>{
    const c=cartaoColecao(y.j),x=y.x,dado=(v,r)=>el('span',{},t('b',v),t('small',r));
    c.querySelector('.meta-c')?.remove();
    c.querySelector('.dados-c')?.replaceChildren(...statsFrente(x,areaDe(y.j)==='GR'));
    return el('div',{className:'wr-carta'},c);
  };
  const melhor=(k,l2=l)=>melhorDa(l2,k),comNota=l.filter(y=>y.x.jogos>=minimoNota);
  const ecras=[];
  ecras.push({nome:'capa',c:[el('div',{className:'wr-emblema'},emblema()),caixa('wr-capa',t('strong',clubeBase?`A tua época no ${clubeBase}`:'A tua época','wr-titulo'),t('div',f.ep,'wr-num'),
    t('p',f.decorre?`Até agora, com dados de ${diaCurto(ultimaData)}`:'Toca para começar'))]});
  const liga1=ligaDaEpoca(a);
  if(liga1){
    const tb=liga1.tabela,barra=tb&&el('div',{className:'wr-barra'},...[[tb.v,'v'],[tb.e,'e'],[tb.d,'d']].map(([n,c])=>{const i=el('i',{className:c});i.style.flex=n;return i}));
    ecras.push({nome:'liga',c:[caixa('wr-liga',t('p',`Na ${liga(liga1.nome)} ficaste em`),t('div',liga1.lugar+'.º','wr-lugar'),
      ...tb?[t('strong',tb.pontos+' pontos','wr-titulo'),barra,t('p',`${tb.v} ${tb.v===1?'vitória':'vitórias'} · ${tb.e} ${tb.e===1?'empate':'empates'} · ${tb.d} ${tb.d===1?'derrota':'derrotas'}`)]:[]),
      tb?.gm!=null&&numeros([tb.gm,'marcados'],[tb.gs,'sofridos'],[(tb.gm>tb.gs?'+':'')+(tb.gm-tb.gs),'diferença'])]});
  }
  const ordem=(x,y)=>ordemTaca(x.nome)-ordemTaca(y.nome),tacas=[...f.trofeus].sort(ordem),perdidas=f.lugares.filter(finalPerdida).sort(ordem);
  if(tacas.length||perdidas.length){
    const peca=(x,p)=>el('div',{},desenhoTaca(x.nome,p),t('strong',x.nome.replace(' Portuguesa','')),t('small',p?'Final perdida':'Conquistado'));
    ecras.push({nome:'trofeus',c:[t('h2',tacas.length===0?'Ficou perto':tacas.length===1?'1 troféu para o museu':`${tacas.length} troféus para o museu`),
      caixa('wr-tacas',...tacas.map(x=>peca(x)),...perdidas.map(x=>peca(x,true)))]});
  }
  const figura=melhor('golos')||melhor('jogos'),entradaDe=y=>f.entradas.find(e=>e.y?.j===y.j);
  if(figura){
    const e=entradaDe(figura),golos=figura.x.golos>0;
    ecras.push({nome:'figura',c:[t('h2','A figura da época'),carta(figura),caixa('wr-frase',t('div',golos?figura.x.golos+(figura.x.golos===1?' golo':' golos'):nJogos(figura.x.jogos),'wr-num'),
      t('p',[golos&&`em ${nJogos(figura.x.jogos)}`,e&&[`chegou esta época`,e.clube&&`do ${e.clube}`,e.valor&&`por ${comUnidade(e.valor)}`].filter(Boolean).join(' ')].filter(Boolean).join(', ')))]});
  }
  const assist=melhor('assist'),nota=melhor('nota',comNota),marc=l.filter(y=>y.x.golos>0&&y.j!==figura?.j).sort((x,y)=>y.x.golos-x.x.golos)[0],jogos=melhor('jogos');
  const tops=[assist&&linha(assist,curtoNome(assist.j),'Mais assistências',assist.x.assist),nota&&linha(nota,curtoNome(nota.j),'Melhor classificação média',dec(nota.x.nota)),
    jogos&&jogos.j!==assist?.j&&jogos.j!==nota?.j&&linha(jogos,curtoNome(jogos.j),'Mais jogos',jogos.x.jogos),marc&&linha(marc,curtoNome(marc.j),'2.º melhor marcador',marc.x.golos)].filter(Boolean);
  if(tops.length>1)ecras.push({nome:'melhores',c:[t('h2','Os melhores'),lista(...tops)]});
  const novo=f.novos.find(y=>y.j!==figura?.j)||f.novos[0];
  if(novo)ecras.push({nome:'revelacao',c:[t('h2','A revelação'),carta(novo),caixa('wr-frase',t('p',`Média de ${dec(novo.x.nota)} na primeira época no clube`)),
    numeros([novo.x.jogos,'jogos'],[novo.x.golos||0,'golos'],[novo.x.assist||0,'assistências'])]});
  const mudou=[[f.evolucao[0],'Quem mais melhorou','ok',1],[f.queda[0],'Quem mais piorou','mau',-1]].filter(x=>x[0]);
  if(mudou.length)ecras.push({nome:'atributos',c:[t('h2','Nos atributos'),...mudou.map(([x,titulo,classe,lado])=>{
    // os atributos que mais mexeram nesse sentido
    const quais=Object.entries(x.e.d).filter(([,v])=>v*lado>0).sort((a,b)=>(b[1]-a[1])*lado).slice(0,4);
    return caixa('wr-mudou',t('p',titulo),el('div',{className:'wr-quem'},retrato({...x.j,id:''},fotos.get(x.j.id)),t('strong',curtoNome(x.j)),
        t('b',(lado>0?'+':'−')+Math.abs(x.n),classe)),
      el('ul',{},...quais.map(([k,v])=>el('li',{},t('span',nomes[k]),t('b',(v>0?'+':'−')+Math.abs(v),classe)))));
  })]});
  const marcos=l.flatMap(y=>patamaresDe(y.q).filter(x=>x.ano===a).map(x=>({y,n:x.n}))).sort((x,y)=>y.n-x.n);
  if(marcos.length){
    const n=marcos[0].n,topo=marcos.filter(x=>x.n===n);
    ecras.push({nome:'marcos',c:[t('h2',topo.length===1?`${curtoNome(topo[0].y.j)} chegou aos ${n} jogos`:`${topo.length} chegaram aos ${n} jogos`),
      lista(...marcos.slice(0,5).map(x=>linha(x.y,curtoNome(x.y.j),`${x.n} jogos pelo clube`,x.n))),marcos.length>5&&t('p',`E mais ${marcos.length-5}.`)]});
  }
  const ent=f.entradas.filter(e=>e.y).slice(0,3),din=f.contasEp;
  if(ent.length||din)ecras.push({nome:'fora',c:[t('h2',ent.length?'Fora do campo':'As contas'),
    din&&caixa('wr-frase',t('p',din.lucro<0?'Prejuízo da época':'Lucro da época'),t('div',(din.cerca?'≈ ':'')+(din.lucro>0?'+':'')+milhoes(din.lucro),'wr-num'+(din.lucro<0?' mau':''))),
    ent.length>0&&t('p','Quem chegou'),ent.length>0&&lista(...ent.map(e=>linha(e.y,curtoNome(e.y.j),[e.clube,comUnidade(e.valor)].filter(Boolean).join(' · '),nJogos(e.y.x.jogos))))]});
  ecras.push({nome:'resumo',c:[t('h2','Para partilhar')]});
  const comparado=comparacaoWrapped(a);
  if(comparado)ecras.push({nome:'comparacao',c:comparado});
  for(const e of ecras)e.c=e.c.filter(Boolean);
  return ecras;
}
// A época ao lado da anterior: só as linhas que os dados têm nas duas; verde é melhor, vermelho é pior
function comparacaoWrapped(a){
  const f=dadosFecho(a),g=dadosFecho(a-1);if(!g.l.length&&!g.lugares.length&&!g.trofeus.length)return null;
  const de=ligaDaEpoca(a-1),agora=ligaDaEpoca(a),mesma=de&&agora&&simples(de.nome)===simples(agora.nome),tb=x=>mesma?x?.tabela:null;
  const top=(x,k)=>melhorDa(x.l,k)?.x[k],mil=v=>milhar(v),linhas=[];
  // menor=true quando descer é melhor (o lugar na liga e os golos sofridos)
  const linha=(nome,antes,depois,ver=mil,menor)=>{
    if(antes==null||depois==null)return;
    const dif=depois-antes,cor=!dif?'':(dif<0)===!!menor?'ok':'mau';
    linhas.push(el('tr',{},el('th',{scope:'row',textContent:nome}),el('td',{textContent:ver(antes)}),el('td',{},el('b',{className:cor,textContent:ver(depois)}),el('i',{className:cor,textContent:!dif?'=':dif>0?'▲':'▼',ariaHidden:'true'}))));
  };
  if(mesma)linha('Lugar na liga',de.lugar,agora.lugar,v=>v+'.º',true);
  linha('Pontos',tb(de)?.pontos,tb(agora)?.pontos);linha('Vitórias',tb(de)?.v,tb(agora)?.v);
  linha('Golos marcados',tb(de)?.gm,tb(agora)?.gm);linha('Golos sofridos',tb(de)?.gs,tb(agora)?.gs,mil,true);
  if(f.trofeus.length||g.trofeus.length)linha('Troféus',g.trofeus.length,f.trofeus.length);
  linha('Melhor marcador',top(g,'golos'),top(f,'golos'));linha('Mais assistências',top(g,'assist'),top(f,'assist'));
  linha('Contas',g.contasEp?.lucro,f.contasEp?.lucro,milhoes);
  if(!linhas.length)return null;
  const ganhos=linhas.filter(x=>x.querySelector('b.ok')).length,perdas=linhas.filter(x=>x.querySelector('b.mau')).length;
  return[el('h2',{textContent:ganhos>perdas?'Melhor do que no ano anterior':perdas>ganhos?'Abaixo do ano anterior':'Ao nível do ano anterior'}),
    el('section',{className:'wr-caixa wr-compara'},el('table',{},el('thead',{},el('tr',{},el('td'),el('th',{scope:'col',textContent:epocaDoAno(a-1)}),el('th',{scope:'col',textContent:epocaDoAno(a)}))),el('tbody',{},...linhas))),
    de&&agora&&!mesma&&el('p',{textContent:`A liga mudou: antes, ${de.lugar}.º na ${liga(de.nome)}.`})].filter(Boolean);
}
// A imagem de resumo é feita só quando lá se chega
function resumoWrapped(a,fim){
  const ep=epocaDoAno(a),l=epocasDoClube().find(x=>x[0]===a)[1],ver=el('img',{className:'wr-imagem',alt:'Resumo da época '+ep}),msg=el('small',{role:'status'});let ficheiro,endereco='';
  const botao=(textContent,className,onclick)=>el('button',{type:'button',className,textContent,onclick,disabled:true});
  const partilhar=botao('Partilhar','',async()=>{msg.textContent=await entregarImagem(ficheiro,ficheiro.name)}),guardar=botao('Guardar','sec',()=>{msg.textContent=descarregar(ficheiro)});
  const no=el('div',{className:'wr-fim'},ver,msg,el('div',{className:'accoes'},guardar,partilhar));
  const fazer=()=>imagemResumo(a,l).then(b=>{
    ficheiro=new File([b],`fmhub-epoca-${ep.replace('/','-')}.png`,{type:'image/png'});ver.src=endereco=URL.createObjectURL(b);
    partilhar.hidden=!navigator.canShare?.({files:[ficheiro]});if(partilhar.hidden)guardar.className='';partilhar.disabled=guardar.disabled=false;
  }).catch(()=>{msg.className='mau';msg.textContent='Não consegui criar a imagem.'});
  fim.addEventListener('close',()=>URL.revokeObjectURL(endereco));
  return{no,fazer};
}
// O fundo segue o tema escolhido: o cenário da época, ou riscas e emblema nas cores que a app tem postas
function cenaWrapped(){
  const cena=el('div',{className:'wr-cena',ariaHidden:'true'}),k=epocaUI();
  const pintar=()=>{
    if(!k){cena.replaceChildren(...fotos.has(idEmblema)?[emblema()]:[]);return}
    const W=cena.offsetWidth,H=cena.offsetHeight,vivo=!temaParado.matches&&!poupanca,topo=el('div',{className:'wr-enfeite'}),faixa=desenhosUI.topos[k](W),fundo=el('div',{className:'wr-fundo'});
    fundo.style.backgroundImage=comoImagem(desenhosUI.fundo[k](W,H,vivo));fundo.append(...(vivo?desenhosUI.vivos[k](W,H):[]).map(peca));
    topo.style.height=faixa.match(/height="(\d+)"/)[1]+'px';topo.style.backgroundImage=comoImagem(faixa);topo.append(...(vivo&&desenhosUI.luzes[k]?desenhosUI.luzes[k](W):[]).map(peca));
    cena.replaceChildren(fundo,topo);
  };
  return{cena,pintar};
}
function abrirWrapped(a){
  const ecras=ecrasWrapped(a);if(!ecras.length)return;
  const ep=epocaDoAno(a),d=el('dialog',{className:'wrapped',ariaLabel:'Wrapped da época '+ep}),{cena,pintar}=cenaWrapped();
  const tracos=ecras.map(()=>el('i')),meio=el('div',{className:'wr-meio'}),fim=resumoWrapped(a,d);let actual=0,feito=false;
  ecras.find(x=>x.nome==='resumo').c.push(fim.no);
  const ir=i=>{
    if(i<0||i>=ecras.length)return;actual=i;tocarSom(ecras[i].nome==='resumo'?'wrappedFim':'wrapped');d.dataset.ecra=ecras[i].nome;d.classList.toggle('ultimo',i===ecras.length-1);
    tracos.forEach((x,n)=>x.className=n<=i?'on':'');
    const dentro=el('div',{className:'wr-dentro'},...ecras[i].c);meio.replaceChildren(dentro);
    if(ecras[i].nome==='resumo'&&!feito){feito=true;fim.fazer()}
    // num ecrã baixo encolhe tudo por igual, para não haver scroll
    else if(meio.clientHeight<dentro.offsetHeight)dentro.style.zoom=meio.clientHeight/dentro.offsetHeight;
  };
  const fechar=el('button',{type:'button',className:'wr-fechar',textContent:'✕',ariaLabel:'Fechar',onclick:()=>d.close()});
  const seta=(classe,nome,passo,sinal)=>el('button',{type:'button',className:'wr-seta '+classe,textContent:sinal,ariaLabel:nome,onclick:()=>ir(actual+passo)});
  d.append(cena,el('div',{className:'wr-prog'},...tracos),el('div',{className:'wr-cab'},el('span',{textContent:[clubeBase,ep].filter(Boolean).join(' · ')}),fechar),meio,
    seta('antes','Ecrã anterior',-1,'‹'),seta('depois','Ecrã seguinte',1,'›'));
  // toque à direita avança, no terço da esquerda volta; puxar para o lado faz o mesmo
  let x0=null,puxou=false;
  d.onpointerdown=e=>{x0=e.clientX;puxou=false};
  d.onpointerup=e=>{if(x0===null)return;const dx=e.clientX-x0;x0=null;if(Math.abs(dx)>40&&!e.target.closest('button')){puxou=true;ir(actual+(dx<0?1:-1))}};
  d.onclick=e=>{if(!puxou&&!e.target.closest('button'))ir(actual+(e.clientX<innerWidth/3?-1:1))};
  d.onkeydown=e=>{const p={ArrowRight:1,ArrowLeft:-1}[e.key];if(p){e.preventDefault();ir(actual+p)}};
  d.addEventListener('close',()=>d.remove());document.body.append(d);d.tabIndex=-1;d.showModal();d.focus();pintar();ir(0);
}
// Sem calendário, guiam as datas do jogo: o Wrapped de uma época que acabou fica de 1 de julho a 1 de agosto
function wrappedDaData(){
  const md=ultimaData?.slice(5);
  if(!md||md<'07-01'||md>'08-01')return null;
  const a=anoEpoca()-1;
  return epocasDoClube().some(x=>x[0]===a)?a:null;
}
// Só depois de o aviso ter saltado, já dentro da carreira, é que aparece em Legado, Histórico
const wrappedAberto=a=>a===wrappedDaData()&&carreiras.lista[carreiras.aberta]?.wrapped===a;
function avisarWrapped(){
  if(!ultimaData||noInicio()||carreiras.aExperimentar)return;
  const a=wrappedDaData(),carreira=carreiras.lista[carreiras.aberta];
  if(a===null||!carreira||carreira.wrapped===a)return;
  // nunca por cima de outra janela: fica para quando ela fechar
  const outra=document.querySelector('dialog[open]');
  if(outra){if(!outra.esperaWrapped){outra.esperaWrapped=true;outra.addEventListener('close',()=>setTimeout(avisarWrapped),{once:true})}return}
  carreira.wrapped=a;escreverCarreiras();
  const ep=epocaDoAno(a),d=el('dialog',{className:'pergunta mostra aviso-wrapped',ariaLabel:'Wrapped da época '+ep});
  d.append(el('section',{},el('div',{className:'wr-emblema'},emblema()),el('strong',{className:'wr-titulo',textContent:`O teu Wrapped de ${ep} já está disponível`}),
      el('small',{textContent:`${clubeBase?clubeBase+': a':'A'} época acabou. Fica em Legado, Histórico até 1 de agosto de ${a+1}, pela data do jogo.`})),
    el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Agora não',onclick:()=>d.close()}),el('button',{type:'button',textContent:'Ver',onclick:()=>{d.close();abrirWrapped(a)}})));
  d.onclose=()=>d.remove();document.body.append(d);d.tabIndex=-1;d.showModal();d.focus();
}

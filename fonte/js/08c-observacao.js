/* ---------- Observação: onde reforçar e os alvos ---------- */
const reforcos={epoca:1};
let alvosSeg='meus',alvosFiltrar=false;
// O que falta num lugar numa época: [gravidade (2 falta mesmo, 1 a vigiar, 0 coberto), frase curta]
function faltaNo(l,n){
  if(l.perdido)return[2,'titular a sair'];
  const[a,b]=l.lista;if(!a)return[2,'sem ninguém'];
  const acaba=a.j&&!emprestimoDe(a.j).paraNos&&valorOrd(expiraDe(a.j)),ultimo=acaba&&acaba<inicioDaEpoca(n+1),idade=idadeNo(a,n);
  if(a.alvo)return[b?0:1,'no plano'];
  if(ultimo)return[b?1:2,'último ano'];
  if(!b)return[1,'sem reserva'];
  if(idade>=32)return[1,idade+' anos'];
  if(b.j&&b.grau<2)return[1,'reserva adaptada'];
  const ia=a.j&&indice(a.j,l.v.pos),ib=b.j&&indice(b.j,l.v.pos);
  if(ia&&ib&&ia.ordem-ib.ordem>=quedaGrande)return[1,'reserva fraca'];
  return[0,'coberto'];
}
const quedaGrande=1.5;
// Porque é que o lugar está assim: a qualidade do titular e da reserva, e quantos fazem a posição
function porqueDe(p,l){
  const pos=l.v.pos,dos=p.lugares.filter(x=>x.v.pos===pos).length,fazem=p.gente.filter(j=>avaliar(j,{pos})?.grau===2).length;
  const titulares=p.lugares.map(x=>titularDe(x)?.j&&indice(titularDe(x).j,x.v.pos)?.v).filter(v=>v!=null).sort((a,b)=>a-b),meio=titulares.length>2?(titulares[(titulares.length-1)>>1]+titulares[titulares.length>>1])/2:null;
  const linha=(rotulo,a)=>{
    if(!a)return el('li',{},el('strong',{textContent:rotulo+': ninguém'}));
    if(a.alvo)return el('li',{className:'coluna'},el('strong',{textContent:`${rotulo}: ${a.alvo.nome}`}),el('small',{textContent:'Está no plano, ainda não no clube: qualidade por saber.'}));
    const i=indice(a.j,pos),compara=i&&meio!=null&&(i.v>=meio+.5?'acima dos teus titulares':i.v<=meio-.5?'abaixo dos teus titulares':'ao nível dos teus titulares');
    return el('li',{className:'coluna'},el('strong',{textContent:`${rotulo}: ${curtoNome(a.j)}`}),el('small',{textContent:[a.nivel!=null?niveis[a.nivel][2]:'posição por confirmar',a.estr!=null&&dec1(a.estr)+'★'].filter(Boolean).join(' · ')}),
      el('small',{textContent:i?`Índice ${virgula(i.v)}${i.parcial?` (incompleto, sabe-se ${i.sabe}%)`:''}${compara?', '+compara:''}`:'Sem índice: falta o perfil ou a nota.'}));
  };
  return[el('ul',{},linha('Titular',titularDe(l)),linha('Reserva',reservaDe(l))),
    el('small',{style:'display:block',textContent:`${fazem} ${fazem===1?'jogador faz':'jogadores fazem'} bem esta posição, para ${dos} ${dos===1?'lugar':'lugares'} na tática.`})];
}
const coresFalta=['#4bbf73','#e8a53c','#ef6b62'];
function paginaReforcos(){
  const v=$('corpoReforcos');if(!plantelAtual().length)return v.replaceChildren(el('section',{},el('h2',{textContent:'Onde reforçar'}),vazio('Traz primeiro o plantel, em Dados.')));
  const p=planoDaEpoca(reforcos.epoca),{t,n}=p,faltas=p.lugares.map(l=>faltaNo(l,n));
  const relvado=el('div',{className:'relvado obs-campo'},...p.lugares.map((l,i)=>{
    const a=titularDe(l),[x,y]=sitio(t,l.i),[g,texto]=faltas[i],nome=a?nomeNo(a):l.perdido?'vago':'ninguém',sigla=l.v.sigla||chaves[l.v.pos][0];
    return el('button',{type:'button',className:'peca mc',ariaLabel:`${sigla}: ${nome}, ${texto}`,style:`left:${x}%;top:${y}%;--n:${coresFalta[g]}`,onclick:()=>abrirReforco(l.i)},
      l.perdido?el('i',{className:'vazia perdido',textContent:'!'}):miniCarta(a&&(a.j||{campos:{Jogador:a.alvo.nome}})),el('b',{textContent:nome}),el('small',{textContent:sigla}),el('span',{className:'falta g'+g,textContent:texto}));
  }));
  const conta=g=>faltas.filter(f=>f[0]===g).length,urgentes=conta(2),vigiar=conta(1);
  v.replaceChildren(el('section',{},el('h2',{textContent:'Onde reforçar'}),
    Object.assign(botoes(nomesEpoca.map((x,i)=>[i,epocaDoAno(anoEpoca()+i)]),n,x=>{reforcos.epoca=x;paginaReforcos()},'Época'),{className:'filtros camadas'}),
    el('small',{className:urgentes?'mau':'',style:'display:block;margin-bottom:8px',textContent:[urgentes&&`${urgentes} ${urgentes===1?'posição urgente':'posições urgentes'}`,vigiar&&`${vigiar} a vigiar`].filter(Boolean).join(' · ')||'Todas as posições cobertas.'}),
    relvado,
    el('small',{className:'legenda pontos',style:'margin-top:8px'},...[[2,'urgente'],[1,'a vigiar'],[0,'coberto']].map(([g,t])=>el('span',{style:'--cor:'+coresFalta[g],textContent:t}))),
    el('small',{className:'so-rato',style:'display:block',textContent:'Toca numa posição para ver quem tens e quem podes contratar.'+(t.modelo?' Sem tática do save ou criada no Onze, mostra-se um 4-2-3-1.':'')}),
    // no telemóvel os alvos só aparecem quando se pedem, por baixo do campo
    el('button',{type:'button',className:'sec ir-alvos',style:'margin:10px 0 0',textContent:'Ver os alvos',onclick:()=>{$('vReforcos').classList.add('com-alvos');$('vAlvos').scrollIntoView({behavior:'smooth'})}})));
  // pelo endereço dos alvos chega-se com eles à vista
  if(ancoras[location.hash.slice(1)]==='vAlvos')$('vReforcos').classList.add('com-alvos');
}
// Uma linha de jogador: o círculo, o nome com o que se sabe por baixo, e à direita um valor ou um botão
function linhaObs(cara,nome,textos,fim,abrir,rotulo){
  const meio=[el('strong',{textContent:nome}),...textos.filter(Boolean).map(([t,c])=>el('small',{className:c||'',textContent:t}))];
  return el('li',{className:'obs-linha'},cara,abrir?el('button',{type:'button',className:'quem',ariaLabel:rotulo||'Ficha de '+nome,onclick:abrir},...meio):el('span',{className:'quem'},...meio),fim||'');
}
// A cara e o emblema vêm do Sync, se houver imagens no PC. "x" é o observado ou o alvo
const caraDe=(nome,x)=>comEmblemaDe(retrato({campos:{Jogador:nome}},fotos.get(x?.idJogador)),x?.clube);
// Uma folha que sobe de baixo; uma ligação lá dentro fecha-a
function folha(titulo,sub,...corpo){
  document.querySelector('dialog.pl-folha')?.close();
  const d=el('dialog',{className:'pergunta escolha pl-folha'});
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d||e.target.closest('a'))d.close()};
  d.append(el('div',{className:'pl-cabeca'},el('div',{},el('h2',{textContent:titulo}),sub&&el('small',{textContent:sub})),
    el('button',{type:'button',className:'sec',textContent:'×',ariaLabel:'Fechar',onclick:()=>d.close()})),...corpo.filter(Boolean));
  document.body.append(d);d.showModal();return d;
}
const botaoS=(texto,rotulo,f,classe='sec')=>el('button',{type:'button',className:classe,textContent:texto,ariaLabel:rotulo,onclick:f});
const foraDoClube=()=>{const ids=new Set(plantelAtual().map(j=>j.id)),seguidos=new Set(alvos.map(x=>x.idJogador).filter(Boolean));return observados.filter(o=>!ids.has(o.idJogador)&&!seguidos.has(o.idJogador))};
const acabaEm=(expira,n)=>{const f=expira&&valorOrd(dataPt(expira));return f&&f<inicioDaEpoca(n+1)?'Acaba contrato em '+dataCurta(dataPt(expira)):''};
// Cabe nas contas do clube? Só se diz com preço e salário escritos por ti: o valor de base do save não é o preço
function cabeNas(x){
  const f=contas.at(-1);if(!f||x.valor==null||x.salario==null||f.orcTransf==null||f.orcSalarial==null||f.gastoSalarial==null)return null;
  const preco=x.valor>f.orcTransf,sal=x.salario>f.orcSalarial-f.gastoSalarial;
  return preco&&sal?['Acima do orçamento e da folga salarial','mau']:preco?['Acima do orçamento','mau']:sal?['Salário acima da folga','mau']:['Cabe no orçamento e nos salários','ok'];
}
/* Quem podes contratar para um lugar. Não há pontuação: primeiro os teus alvos, depois quem vem nas listas e nos olheiros,
   por fim de contrato próximo, média dos essenciais (se o teu jogo a mostra), número de listas e valor. Cada um diz porquê */
function recomendados(pos,n,titular){
  const ordem=['proposta','prioritario','alternativa','acompanhar'],estado=x=>ordem.indexOf(x.estado||'acompanhar');
  const mais=idade=>titular&&idade&&idadeNo(titular,n)-(idade+n)>=3&&`${idadeNo(titular,n)-(idade+n)} anos mais novo`;
  const meus=alvos.map(alvoAgora).filter(x=>x.pos===pos&&!['desisti','contratado'].includes(x.estado)).sort((a,b)=>estado(a)-estado(b));
  const nota=o=>mediaEssenciais(atributosDe(o),pos);
  const fora=foraDoClube().filter(o=>posicoesDe(o.posicao).has(pos)).sort((a,b)=>!!acabaEm(b.expira,n)-!!acabaEm(a.expira,n)||(nota(b)??-1)-(nota(a)??-1)||b.listas.length-a.listas.length||(valorNum(b.valor)||0)-(valorNum(a.valor)||0));
  return[...meus.map(x=>({x,nome:x.nome,dados:[x.idade&&x.idade+' anos',x.clube,x.valor!=null&&milhoes(x.valor)].filter(Boolean).join(' · '),
      porque:[estadosAlvo.find(e=>e[0]===(x.estado||'acompanhar'))[1],mais(x.idade),x.o&&acabaEm(x.o.expira,n)],cabe:cabeNas(x)})),
    ...fora.map(o=>{const idade=idadeA(o.nascimento,o.data),l=o.listas[0]?.[0]||'';return{o,nome:separarNome(o.nome).nome,dados:[idade&&idade+' anos',o.clube,valorNum(o.valor)>0&&'base '+valorCurto(o.valor)].filter(Boolean).join(' · '),
      porque:[/^Olheiros/.test(l)?'Visto pelos olheiros':'Na tua lista '+nomeLista(l),mais(idade),acabaEm(o.expira,n),nota(o)!=null&&'essenciais '+virgula(nota(o))]}})].slice(0,6);
}
function abrirReforco(i){
  const n=reforcos.epoca,p=planoDaEpoca(n),l=p.lugares[i],v=l.v,[g,texto]=faltaNo(l,n),erro=el('p',{className:'mau',role:'status'});
  const depois=async f=>{try{await f();abrirReforco(i)}catch{erro.textContent='Não consegui guardar.'}};
  const meu=a=>{const idade=idadeNo(a,n);if(a.alvo)return linhaObs(caraDe(a.alvo.nome,a.alvo),a.alvo.nome,[[[idade&&idade+' anos','no teu plano'].filter(Boolean).join(' · ')]]);
    const m=marcaNo(a,n),d=linhaObs(caraNoLugar(a),curtoNome(a.j),[[[idade&&idade+' anos',expiraDe(a.j)&&'contrato até '+dataCurta(expiraDe(a.j))].filter(Boolean).join(' · ')],m&&[m[0],m[1]]],null,()=>{d.closest('dialog').close();location.hash='#j/'+encodeURIComponent(a.j.id)});return d};
  const linha=r=>{
    const b=r.x?botaoS('Simular','Simular '+r.nome,()=>{d.close();alvoNoSimulador(r.x)}):botaoS('Seguir','Seguir '+r.nome,()=>depois(()=>seguir(r.o,v.pos)));
    return linhaObs(caraDe(r.nome,r.x||r.o),r.nome,[[r.dados],[r.porque.filter(Boolean).join(' · '),'novo'],r.cabe],b,r.x&&(()=>fichaAlvo(r.x.id)));
  };
  const rec=recomendados(v.pos,n,l.perdido?{j:l.perdido.j}:l.lista[0]);
  const d=folha(`${chaves[v.pos][0]}${v.papel?' · '+nomePapel(v):''}`,`${epocaDoAno(anoEpoca()+n)} · ${texto}`,erro,
    el('h3',{textContent:g?'Porquê':'Porque está coberta'}),...porqueDe(p,l),
    l.perdido?el('p',{className:'mau',textContent:`Perdes o titular: ${curtoNome(l.perdido.j)} (${l.perdido.motivo}).`}):'',
    el('h3',{textContent:'Quem tens'}),l.lista.length?el('ul',{},...l.lista.map(meu)):el('p',{className:g?'mau':'',textContent:'Ninguém do clube para esta posição.'}),
    el('h3',{textContent:'Quem podes contratar'}),rec.length?el('ul',{},...rec.map(linha)):vazio('Ainda não há alvos nem jogadores das tuas listas para esta posição. Junta jogadores a uma lista no FM ou escreve um alvo.'),
    el('div',{className:'accoes'},botaoS('Ver todos nos Alvos',null,()=>{d.close();alvosPos=v.pos;alvosFiltrar=true;alvosSeg=alvos.some(x=>x.pos===v.pos)?'meus':'listas';verAlvos()}),
      botaoS('Novo alvo',null,()=>{d.close();alvosPos=v.pos;editarAlvo()})));
}

/* ---------- Os alvos: uma linha cada, o resto na ficha ---------- */
let indicePlantel={};
function noPlantelComo(x){
  const de=plantelGuardado();
  if(indicePlantel.de!==de||indicePlantel.defs!==defs){
    indicePlantel={de,defs,ids:new Map(de.map(j=>[j.id,j])),nomes:new Map()};
    for(const j of de){const n=simples(separarNome(nomeDe(j)).nome);if(!indicePlantel.nomes.has(n))indicePlantel.nomes.set(n,j)}
  }
  return x.idJogador?indicePlantel.ids.get(x.idJogador):indicePlantel.nomes.get(simples(x.nome));
}
const textoDoSave=o=>[valorNum(o.valor)>0&&'Valor de base '+valorCurto(o.valor),valorNum(o.salario)>0&&euros(valorNum(o.salario))+' por semana',o.expira&&'contrato até '+dataCurta(dataPt(o.expira))].filter(Boolean).join(' · ');
const osMeusNa=pos=>plantelAtual().filter(j=>equipaDe(j).g==='Equipa A').map(j=>avaliar(j,{pos})).filter(a=>a?.grau===2).sort((a,b)=>pesoDe(b)-pesoDe(a)).slice(0,3);
const tens=pos=>{const meus=osMeusNa(pos);return el('small',{},meus.length?'Tens em '+chaves[pos][0]+': ':'Não tens ninguém na Equipa A que faça bem esta posição.',...meus.flatMap((a,i)=>[i?', ':'',ligacao(a.j),[a.j.campos.Idade&&` ${a.j.campos.Idade} anos`,a.valor&&' '+valorCurto(a.j.campos['Valor Estimado'])].filter(Boolean).join(',')]).filter(Boolean))};
function fichaAlvo(id){
  const cru=alvos.find(y=>y.id===id);if(!cru)return;
  const meus_=alvos.map(alvoAgora),x=meus_.find(y=>y.id===id),ja=x.estado!=='contratado'&&noPlantelComo(x);
  const estado=el('select',{ariaLabel:'Estado de '+x.nome},...estadosAlvo.map(([k,t])=>new Option(t,k,k===(x.estado||'acompanhar'),k===(x.estado||'acompanhar'))));
  estado.onchange=async()=>{await guardarAlvo({...cru,estado:estado.value});fichaAlvo(id)};
  const b=(t,ic,f)=>el('button',{type:'button',className:'icone',title:t,ariaLabel:`${t} ${x.nome}`,onclick:f},icone(ic));
  const d=folha(x.nome,[chaves[x.pos][0],x.idade&&x.idade+' anos',x.clube,...listasDe(x)].filter(Boolean).join(' · '),el('div',{className:'item-plano'},
    el('div',{className:'entre'},el('span',{className:'quem'},el('small',{textContent:[x.valor!=null&&milhoes(x.valor),x.salario!=null&&inteiro(x.salario)+' por semana'].filter(Boolean).join(' · ')||'Preço e salário por saber'}),
        cabeNas(x)&&el('small',{className:cabeNas(x)[1],textContent:cabeNas(x)[0]}),x.o&&el('small',{textContent:`No save de ${diaCurto(x.o.data)}: ${textoDoSave(x.o)||'sem valor nem contrato'}`})),
      b('Editar','lapis',()=>{d.close();editarAlvo(cru).then(()=>fichaAlvo(id))}),b('Apagar','lixo',async()=>{d.close();if(await perguntar(x.o?`Deixar de acompanhar ${x.nome}? Continua na tua lista do FM.`:`Apagar o alvo ${x.nome}?`,'Apagar'))guardarAlvo({id:x.id,tipo:'alvo',nome:x.nome,apagado:true})})),
    x.nota&&el('p',{className:'pe-grupo',textContent:x.nota}),x.idJogador&&observados.length>0&&!x.o&&el('small',{textContent:'Já não está nas tuas listas do FM.'}),ja&&el('p',{className:'aviso-data'},x.idJogador?'Já está no plantel: ':'Há um jogador com este nome no plantel: ',ligacao(ja),x.idJogador?'. Muda o estado para Contratado.':'. Se é ele, muda o estado para Contratado.'),
    tens(x.pos),compararAlvo(x,meus_),
    el('div',{className:'campos-plano'},estado,botaoS('Simulador →',null,()=>{d.close();alvoNoSimulador(x)}))));
}
// Um jogador das listas ou dos olheiros que ainda não segues
function fichaObservado(o){
  const nome=separarNome(o.nome).nome,k=alvosPos||Object.keys(lugares).find(k=>posicoesDe(o.posicao).has(k)),idade=idadeA(o.nascimento,o.data);
  const d=folha(nome,[o.posicao,idade&&idade+' anos',o.clube,o.nac&&(paises[o.nac]?.[0]||o.nac)].filter(Boolean).join(' · '),
    el('small',{textContent:textoDoSave(o)}),el('small',{textContent:o.listas.map(l=>nomeLista(l[0])).join(' · ')}),k&&tens(k),
    atributosDe(o)&&k&&tabelaAtributos([[nome,o.atributos]],k),
    el('div',{className:'accoes'},botaoS('Acompanhar','Acompanhar '+nome,async()=>{await seguir(o);d.close()},'')));
}
function paginaAlvos(){
  const v=$('vAlvos'),meus_=alvos.map(alvoAgora),seguidos=new Set(alvos.map(x=>x.idJogador).filter(Boolean)),livres=observados.filter(o=>!seguidos.has(o.idJogador));
  const novo=botaoS('Novo alvo',null,()=>editarAlvo(),'');
  if(!meus_.length&&!livres.length)return v.replaceChildren(el('section',{},el('h2',{textContent:'Alvos'}),vazio('Escreve aqui quem queres contratar, com o preço e o salário que esperas. Com o FM HUB Sync, as tuas listas do FM aparecem também.'),novo));
  if(alvosSeg==='meus'&&!meus_.length)alvosSeg='listas';if(alvosSeg==='listas'&&!livres.length)alvosSeg='meus';
  const onde=x=>x.o||x.posicao?new Set([x.pos,...posicoesDe((x.o||x).posicao)]):new Set([x.pos]),tudo=[...meus_,...livres],listas=[...new Set(tudo.flatMap(listasDe))].sort((a,b)=>a.localeCompare(b,'pt'));
  const posicoes=Object.keys(lugares).filter(k=>tudo.some(x=>onde(x).has(k)));
  if(!listas.includes(alvosLista))alvosLista='';if(!posicoes.includes(alvosPos))alvosPos='';
  const anos=x=>x.listas?idadeA(x.nascimento,x.data):x.idade,passa=x=>(!alvosArea||[...onde(x)].some(k=>k&&areaDeLugar(k)===alvosArea))&&(!alvosPos||onde(x).has(alvosPos))&&(!alvosLista||listasDe(x).includes(alvosLista))
    &&(!alvosNome||simples(`${x.nome} ${x.clube||''}`).includes(simples(alvosNome)))&&(!alvosIdade||anos(x)<=+alvosIdade);
  const filtro=(rotulo,itens,v,f)=>{const s=el('select',{},...itens.map(([k,t])=>new Option(t,k,k===v,k===v)));s.onchange=()=>{f(s.value);pintar()};return el('label',{},rotulo,s)};
  const lugarDe=o=>alvosPos||Object.keys(lugares).find(k=>posicoesDe(o.posicao).has(k)),nota=o=>mediaEssenciais(atributosDe(o),lugarDe(o));
  const linhaMeu=x=>{const ja=x.estado!=='contratado'&&noPlantelComo(x);
    return linhaObs(caraDe(x.nome,x),x.nome,[[[chaves[x.pos][0],x.idade&&x.idade+' anos',x.clube].filter(Boolean).join(' · ')],ja&&['Já está no plantel','aviso'],x.idJogador&&observados.length>0&&!x.o&&['Já não está nas tuas listas do FM.','aviso']],
      el('b',{textContent:x.valor!=null?milhoes(x.valor):''}),()=>fichaAlvo(x.id))};
  const linhaLista=o=>{const ja=noPlantelComo(o),foi=!ja&&sairam.has(o.idJogador),n=separarNome(o.nome).nome,m=nota(o);
    return linhaObs(caraDe(n,o),n,[[[o.posicao,idadeA(o.nascimento,o.data)+' anos',o.clube,o.nac&&(paises[o.nac]?.[0]||o.nac)].filter(Boolean).join(' · ')],[textoDoSave(o)],m!==null&&[`Essenciais em ${chaves[lugarDe(o)][0]}: ${virgula(m)}`],(ja||foi)&&[ja?'Já está no plantel':'Já jogou no clube','aviso']],
      !ja&&botaoS('Seguir','Acompanhar '+n,()=>seguir(o)),()=>fichaObservado(o))};
  const res=el('div'),activos=()=>[alvosNome,alvosArea,alvosPos,alvosLista,alvosIdade].filter(Boolean).length;
  const filtrar=botaoS('',null,()=>{alvosFiltrar=!alvosFiltrar;caixa.hidden=!alvosFiltrar;rotuloFiltrar()}),rotuloFiltrar=()=>{filtrar.textContent=activos()?`Filtrar (${activos()})`:'Filtrar';filtrar.ariaExpanded=String(alvosFiltrar)};
  const pintar=()=>{
    rotuloFiltrar();
    if(alvosSeg==='meus'){
      const l=meus_.filter(passa);
      return res.replaceChildren(...estadosAlvo.map(([k,t])=>{const g=l.filter(x=>(x.estado||'acompanhar')===k);return g.length>0&&el('div',{},el('h3',{textContent:`${t} (${g.length})`}),el('ul',{},...g.map(linhaMeu)))}).filter(Boolean),...l.length?[]:[vazio('Ninguém com estes filtros.')]);
    }
    const o=livres.filter(passa).sort((a,b)=>!!noPlantelComo(a)-!!noPlantelComo(b)||(alvosOrdem==='atributos'&&defs.tudoVisivel?(nota(b)||0)-(nota(a)||0):0)||(valorNum(b.valor)||0)-(valorNum(a.valor)||0)||a.nome.localeCompare(b.nome,'pt')),ver=alvosTodos?o:o.slice(0,20);
    const temOlheiros=observados.some(o=>o.listas.some(l=>/^Olheiros/.test(l[0])));
    res.replaceChildren(el('div',{className:'listas-fm'},el('h3',{textContent:`${temOlheiros?'Das tuas listas e dos teus olheiros':'Das tuas listas do FM'} (${o.length})`}),el('small',{textContent:`Lidas do save de ${diaCurto(observados[0].data)}, ${alvosOrdem==='atributos'&&defs.tudoVisivel?'pela média dos atributos essenciais':'do valor mais alto para o mais baixo'}. O valor de base é o que o save guarda: o preço no jogo pode ser outro.`}),
      o.length?el('ul',{},...ver.map(linhaLista)):vazio('Ninguém com estes filtros.'),o.length>ver.length&&botaoS(`Ver os ${o.length}`,null,()=>{alvosTodos=true;pintar()})));
  };
  const nome=el('input',{type:'search',value:alvosNome,placeholder:'Nome ou clube',ariaLabel:'Pesquisar alvos'}),idade=el('input',{type:'number',min:14,max:50,inputMode:'numeric',value:alvosIdade,placeholder:'Ex.: 23'});
  nome.oninput=()=>{alvosNome=nome.value;pintar()};idade.oninput=()=>{alvosIdade=idade.value;pintar()};
  const area=el('div'),verArea=()=>area.replaceChildren(chipsArea(alvosArea,a=>{alvosArea=a;verArea();pintar()}));verArea();
  const temAtributos=observados.some(o=>o.atributos&&Object.keys(o.atributos).length);
  const caixa=el('div',{className:'obs-filtros',hidden:!alvosFiltrar},nome,area,el('div',{className:'campos-plano'},filtro('Posição',[['','Todas'],...posicoes.map(k=>[k,chaves[k][0]])],alvosPos,v=>{alvosPos=v}),filtro('Lista',[['','Todas'],...listas.map(t=>[t,t])],alvosLista,v=>{alvosLista=v}),el('label',{},'Idade até',idade),temAtributos&&defs.tudoVisivel&&filtro('Ordenar por',[['valor','Valor'],['atributos','Atributos essenciais']],alvosOrdem,v=>{alvosOrdem=v})));
  pintar();
  v.replaceChildren(el('section',{},el('h2',{textContent:`Alvos (${alvos.length})`}),
    meus_.length&&livres.length?Object.assign(botoes([['meus',`Os meus (${meus_.length})`],['listas',`Listas do FM (${livres.length})`]],alvosSeg,x=>{alvosSeg=x;paginaAlvos()},'Que alvos'),{className:'filtros camadas'}):'',
    el('div',{className:'accoes'},filtrar,novo),caixa,
    temAtributos&&!defs.tudoVisivel&&alvosSeg==='listas'?el('p',{className:'sub'},'O save traz os atributos dos jogadores de fora, mas estão escondidos. ',el('a',{href:'#definicoes',textContent:'Escolher em Definições'})):'',res));
}

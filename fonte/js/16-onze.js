/* ---------- Onze e profundidade ---------- */
const idadeJovem=21,oz={tactica:'',camada:'titular'};
const camadas=[['titular','Titulares'],['suplente','Suplentes'],['jovem','Jovens'],['sugestao','Sugestão']];
const nomePapel=v=>(v.papel||v.sigla||chaves[v.pos][0])+(v.tarefa?` (${v.tarefa})`:'');
const semTarefa=t=>simples(t).replace(/\s*\([^)]*\)$/,'');

// A lesão lida do save, se não houver uma exportação mais recente. `undefined`: não se sabe
const lesaoDe=j=>{const p=prints.get(j.id);return p?.dataLesao>=j.ultima?p.lesao:undefined};
const lesionado=j=>{const l=lesaoDe(j);return l===undefined?j.campos.Inf==='Les':!!l}; // "Les" confirmado num print; os outros códigos da coluna não se usam
// O castigo lido do save, com a mesma regra da lesão
const castigado=j=>{const p=prints.get(j.id);return!!(p?.dataCastigo>=j.ultima&&p.castigo)};
const semBola=v=>v.semBola?` · sem bola: ${v.semBola}`:'';
const maiuscula=t=>t&&t[0].toUpperCase()+t.slice(1);
function textoLesao(j){
  const l=lesaoDe(j);if(!l)return'';
  return[maiuscula(l.nome)||'Lesão',l.treino&&(l.treino>prints.get(j.id).dataLesao?'volta aos treinos a '+diaCurto(l.treino):'já treina'),l.volta&&'recuperado a '+diaCurto(l.volta)].filter(Boolean).join(' · ');
}
// O que se sabe de um jogador num lugar. Sem print, só se sabe que a exportação lista a posição.
function avaliar(j,v){
  const pr=prints.get(j.id),temNivel=pr&&Object.keys(pr.posicoes||{}).length,c=j.campos,por=[];
  const nivel=temNivel?pr.posicoes[v.pos]||0:null;
  if(temNivel?nivel<3:!posicoesDe(c['Posição']).has(v.pos))return null;
  // o FM só lista na exportação as posições em que o jogador está à vontade, por isso contam como as de nível 4 e 5
  const grau=nivel===null||nivel>=4?2:1;
  por.push(nivel===null?'Faz a posição (exportação); nível desconhecido':niveis[nivel][2][0].toUpperCase()+niveis[nivel][2].slice(1)+' na posição');
  let estr=null,semPapel=false;
  const f=pr?.funcoes||[],exacta=f.find(x=>simples(x[0])===simples(nomePapel(v))),mesma=exacta||f.filter(x=>semTarefa(x[0])===simples(v.papel||'')).sort((a,b)=>b[1]-a[1])[0];
  if(mesma?.[1]!=null){estr=mesma[1];por.push(`${dec1(estr)}★ em ${mesma[0]}`)}
  else if(f.length&&v.papel&&pr.destaque===v.pos&&f.at(-1)[1]!=null){estr=f.at(-1)[1];por.push(`Até ${dec1(estr)}★ em ${v.papel} (não está nas funções visíveis do perfil)`)}
  else if(pr?.capAtual!=null){estr=pr.capAtual;semPapel=true;por.push(`${aprox(pr,'capAtual')}${dec1(estr)}★ de capacidade; papel sem estrelas no perfil`)}
  let nota=valorRank(metrica.nota,c);
  if(nota!==null)por.push(`Nota ${dec(nota)}`);
  else if(pr?.total?.nota!=null&&(pr.total.jogos||0)+(pr.total.suplente||0)>=5){nota=pr.total.nota;por.push(`Nota ${dec(nota)} em ${(pr.total.jogos||0)+(pr.total.suplente||0)} jogos (perfil)`)}
  const min=nEst(c.Mins);
  if(min)por.push(min.toLocaleString('pt-PT',{useGrouping:'always'})+' minutos');
  const valor=valorNum(c['Valor Estimado']);
  if(estr===null&&c['Valor Estimado'])por.push('Valor '+c['Valor Estimado']);
  if(lesionado(j))por.push('Lesionado em '+dataPt(j.ultima)+(textoLesao(j)&&': '+textoLesao(j)));
  return{j,g:equipaDe(j).g,nivel,grau,estr,semPapel,nota,min,valor,por};
}
const dec1=n=>String(n).replace('.',',');
// Ordem dos critérios posta em números, só para comparar; nunca se mostra.
const pesoDe=(a,jovem)=>1e7+(!jovem&&a.g==='Equipa A'?1e6:0)+a.grau*1e5+Math.max(0,(a.estr||0)-(a.semPapel?.5:0))*4e3+(a.nivel||0)*1500+(a.nota||0)*20+(a.min||0)/1e3+Math.log10((a.valor||0)+1)/10;

// Distribui os jogadores pelos lugares para o conjunto ficar o melhor possível (algoritmo húngaro).
function distribuir(vagas,gente,jovem,ver=avaliar,peso=pesoDe){
  const n=vagas.length,m=gente.length+n;if(!n)return[];
  const av=vagas.map(v=>gente.map(j=>ver(j,v)));
  const custo=(i,k)=>k<gente.length?av[i][k]?-peso(av[i][k],jovem):1e12:0;
  const u=Array(n+1).fill(0),w=Array(m+1).fill(0),p=Array(m+1).fill(0),caminho=Array(m+1).fill(0);
  for(let i=1;i<=n;i++){
    p[0]=i;let j0=0;const minv=Array(m+1).fill(Infinity),usado=Array(m+1).fill(false);
    do{
      usado[j0]=true;const i0=p[j0];let d=Infinity,j1=0;
      for(let k=1;k<=m;k++)if(!usado[k]){
        const x=custo(i0-1,k-1)-u[i0]-w[k];
        if(x<minv[k]){minv[k]=x;caminho[k]=j0}
        if(minv[k]<d){d=minv[k];j1=k}
      }
      for(let k=0;k<=m;k++)if(usado[k]){u[p[k]]+=d;w[k]-=d}else minv[k]-=d;
      j0=j1;
    }while(p[j0]);
    do{const k=caminho[j0];p[j0]=p[k];j0=k}while(j0);
  }
  const r=Array(n).fill(null);
  for(let k=1;k<=gente.length;k++)if(p[k]&&av[p[k]-1][k-1])r[p[k]-1]=av[p[k]-1][k-1];
  return r;
}
// Preenche uma camada: primeiro as escolhas do utilizador, depois a sugestão para os lugares vagos
function camada(t,campo_,gente,jovem){
  const porId=new Map(gente.map(j=>[j.id,j])),fixos=t.onze.map(v=>campo_&&porId.get(v[campo_])||null),ocupados=new Set(fixos.filter(Boolean).map(j=>j.id));
  const vagas=t.onze.filter((v,i)=>!fixos[i]),resto=distribuir(vagas,gente.filter(j=>!ocupados.has(j.id)),jovem);
  return t.onze.map((v,i)=>fixos[i]?{...(avaliar(fixos[i],v)||{j:fixos[i],g:equipaDe(fixos[i]).g,nivel:0,estr:null,por:['Fora das posições que se conhecem']}),tua:true}:resto.shift());
}
function onzeDe(t){
  const todos_=plantelAtual(),disponiveis=todos_.filter(j=>equipaDe(j).g!=='Loans'),fora=new Set();
  const livre=l=>l.filter(j=>!fora.has(j.id)),marcar=l=>{for(const a of l)if(a)fora.add(a.j.id)};
  const marcados=k=>new Set(t.onze.map(v=>v[k]).filter(Boolean)),so=(l,...ks)=>{const x=ks.map(marcados);return l.filter(j=>!x.some(s=>s.has(j.id)))};
  const sugestao=camada(t,null,disponiveis);
  // quem foi escolhido à mão para uma camada não entra noutra
  const titular=camada(t,'titular',so(todos_,'suplente','jovem').filter(j=>equipaDe(j).g!=='Loans'||marcados('titular').has(j.id)));marcar(titular);
  const suplente=camada(t,'suplente',so(livre(todos_),'jovem').filter(j=>equipaDe(j).g!=='Loans'||marcados('suplente').has(j.id)));marcar(suplente);
  // sem ninguém livre, o mesmo suplente pode cobrir dois lugares
  suplente.forEach((a,i)=>{
    if(a)return;
    const x=suplente.filter((b,k)=>b&&t.onze[k].pos!==t.onze[i].pos).map(b=>avaliar(b.j,t.onze[i])).filter(Boolean).sort((b,c)=>pesoDe(c)-pesoDe(b))[0];
    if(x)suplente[i]={...x,repetido:true};
  });
  const jovem=camada(t,'jovem',livre(todos_).filter(j=>marcados('jovem').has(j.id)||Number(j.campos.Idade)&&Number(j.campos.Idade)<=idadeJovem),true);
  return{titular,suplente,jovem,sugestao};
}
// Quantos da Equipa A fazem cada posição, face aos lugares da táctica
function cobertura(t,pos,fora=new Set(),mais=0){
  const n=t.onze.filter(v=>v.pos===pos).length,q=mais+plantelAtual().filter(j=>!fora.has(j.id)&&equipaDe(j).g==='Equipa A'&&avaliar(j,{pos})?.grau===2).length;
  return{n,q,aviso:q<n?'sem cobertura':q===n?'sem suplente':q>=2*n+2?'a mais':''};
}
const alturas={GR:92,D:77,DA:64,MD:61,M:44,MO:27,PL:9};
// As filas que a tática usa, de cima para baixo, com a distância precisa para uma carta nunca tapar a de trás. De 0 (ataque) a 1 (baliza)
function filasDe(t){
  const usadas=[...new Set(t.onze.map(v=>alturas[v.pos.split('-')[0]]))].sort((a,b)=>a-b),n=usadas.length,passo=Math.min(.25,1/Math.max(1,n-1)),y=usadas.map(a=>(a-9)/83);
  for(let k=n-2;k>=0;k--)y[k]=Math.min(y[k],y[k+1]-passo);
  for(let k=0;k<n;k++)y[k]=Math.max(y[k],k?y[k-1]+passo:0);
  return new Map(usadas.map((a,k)=>[a,y[k]]));
}
// o lugar de uma peça no campo, já em estilo
function sitio(t,i){
  const v=t.onze[i],[l,lado]=v.pos.split('-'),mesmos=t.onze.map((x,k)=>x.pos===v.pos?k:-1).filter(k=>k>=0),n=mesmos.length;
  const x=v.x??(lado==='E'?12:lado==='D'?88:n===1?50:50+(mesmos.indexOf(i)-(n-1)/2)*26),filas=filasDe(t);
  return`left:${x}%;top:calc(58px + (100% - 126px)*${filas.get(alturas[l]).toFixed(3)});--filas:${Math.max(5,filas.size)}`;
}
const novaTacticaId=()=>'tactica-'+Date.now().toString(36)+Math.random().toString(36).slice(2);
// mexer numa táctica do save faz uma cópia tua, que o save seguinte não substitui
const guardarTactica=async t=>{if(taticaDoSave(t)&&!t.apagado)oz.tactica=(t={...t,id:novaTacticaId()}).id;await gravar([],[],[],[{...t,quando:Date.now()}]);await mostrar()};

function paginaOnze(){
  const v=$('vOnze'),t=tacticas.find(x=>x.id===oz.tactica)||tacticas[0];
  const nova=el('button',{type:'button',className:'sec',textContent:'Nova tática'});
  nova.onclick=()=>editarTactica();
  const reforcar=el('a',{className:'botao sec',href:'#reforcos',textContent:'Onde reforçar'});
  if(!t)nova.classList.add('ir-dados');
  if(!jogadores.size||!t)return v.replaceChildren(el('section',{},el('h2',{textContent:'Onze'}),
    vazio(jogadores.size?'Ainda não há táticas. Cria uma aqui ou importa em Dados o ficheiro com as tuas.':'Traz primeiro os dados do jogo, em Dados.'),jogadores.size&&nova,jogadores.size>0&&reforcar));
  oz.tactica=t.id;
  const o=onzeDe(t),actual=o[oz.camada],tuas=o.titular.filter(a=>a?.tua).length;
  const relvado=el('div',{className:'relvado'},...t.onze.map((l,i)=>{
    const a=actual[i],b=el('button',{type:'button',className:'peca mc'+(a?.tua?' tua':'')+(a&&a.nivel==null?' desconhecido':''),
      ariaLabel:`${nomePapel(l)}${semBola(l)}: ${a?nomeDe(a.j):'ninguém'}`,style:`${sitio(t,i)};--n:${niveis[a?.nivel]?.[0]||'var(--a-64748b,#64748b)'}`},
      miniCarta(a?.j),el('b',{},a&&lesionado(a.j)&&el('span',{className:'mau',textContent:'✚ '}),a&&castigado(a.j)&&el('span',{className:'mau',textContent:'⊘ '}),el('span',{textContent:a?curtoNome(a.j):'ninguém'})),
      el('small',{textContent:(l.sigla&&(l.tarefa?l.sigla:papelCurto(l.sigla))||chaves[l.pos][0])+(l.tarefa?'-'+l.tarefa:'')+(a?.estr!=null?` ${dec1(a.estr)}★`:'')}));
    b.onclick=()=>a?menuPeca(b,[['Trocar','comparar',()=>escolherLugar(t,i,o)],['Ver carta','vercarta',()=>abrirCartao(a.j.id,true)]]):escolherLugar(t,i,o);return b;
  }));
  const textos={titular:tuas?`${tuas} escolhidos por ti (ponto verde)${tuas<11?`, ${11-tuas} sugeridos`:''}.`:'Todos sugeridos.',
    suplente:'O melhor a seguir em cada lugar. Os emprestados não contam.',jovem:`Até ${idadeJovem} anos, de qualquer equipa, fora dos titulares e suplentes.`,
    sugestao:'O onze da app, sem olhar para as tuas escolhas.'};
  // só compara quando se conhecem estrelas do titular; sem print não há base para o trocar
  const entra=o.sugestao.map((a,i)=>[a,o.titular[i],i]).filter(([a])=>a&&!o.titular.some(x=>x?.j===a.j));
  // não sugere quem, lesionado, só recupera depois do próximo jogo
  const hoje=calendarioAtual?.data,proximo=hoje&&calendarioAtual.jogos.filter(x=>!x.golos&&x.data>=hoje).map(x=>x.data).sort()[0];
  const chega=j=>!lesionado(j)||!!proximo&&lesaoDe(j)?.volta<=proximo;
  const difer=entra.filter(([a,b])=>chega(a.j)&&a.estr!==null&&(!b||b.estr!==null)),semBase=o.titular.filter(a=>a&&a.estr===null).map(a=>curtoNome(a.j));
  const passa=b=>{const k=o.sugestao.findIndex(a=>a?.j===b.j);return k<0?` (tens ${curtoNome(b.j)})`:` (${curtoNome(b.j)} passa para ${chaves[t.onze[k].pos][0]})`};
  const editar=el('button',{type:'button',className:'sec',textContent:'Editar tática'});editar.onclick=()=>editarTactica(t);
  const doJogo=!taticaDoSave(t)&&noSave.find(x=>simples(x.nome)===simples(t.nome)),usar=doJogo&&el('button',{type:'button',className:'sec',textContent:'Usar a do save'});
  if(usar)usar.onclick=async()=>{if(await perguntar(`Usar a tática "${t.nome}" como está no save?\nA tua versão, com as escolhas feitas nela, é apagada. A do save atualiza-se em cada importação.`,'Usar a do save')){oz.tactica=doJogo.id;await guardarTactica({...t,apagado:true})}};
  const avisos=[...new Set(t.onze.map(x=>x.pos))].map(p=>({p,...cobertura(t,p)}));
  const ajudaTactica=[taticaDoSave(t)&&'Lida do save, com os jogadores que lá estão escolhidos.',textos[oz.camada],'Toca numa carta para trocar ou ver a carta.','Como a app sugere: Equipa A primeiro; depois à-vontade na posição, estrelas no papel, nota e minutos. Os lesionados aparecem com ✚, mas não perdem o lugar por isso.','Os castigados aparecem com ⊘, quando o save os traz.'].filter(Boolean).join(' ');
  v.replaceChildren(...[
    el('section',{className:'onze-topo'},
      el('div',{className:'seg'},botoes(camadas,oz.camada,x=>{oz.camada=x;paginaOnze()},'O que mostrar')),
      el('div',{className:'linha-cx'},caixinha('epoca','Agora',false,epocasDoOnze('')),
        caixinha('tactica',t.nome+(t.principal?' ★':''),false,
          tacticas.length>1&&botoes(tacticas.map(x=>[x.id,x.nome+(x.principal?' ★':'')]),t.id,x=>{oz.tactica=x;paginaOnze()},'Tática'),
          (t.mentalidade||taticaDoSave(t))&&el('small',{textContent:[t.mentalidade&&'Mentalidade: '+t.mentalidade,taticaDoSave(t)&&'Lida do save'].filter(Boolean).join(' · ')})),
        (()=>{const q=dica('ajuda',ajudaTactica);q.ariaLabel='Ajuda: Tática';return q})()),
      relvado,
      el('small',{className:'legenda pontos',style:'margin-top:8px'},...[3,4,5].map(n=>el('span',{style:'--cor:'+niveis[n][0],textContent:niveis[n][2]}))),
      oz.camada==='titular'&&tuas>0&&el('small',{style:'display:block',textContent:textos.titular}),
      el('div',{className:'accoes'},botaoPartilharOnze(relvado,`${t.nome} · ${camadas.find(c=>c[0]===oz.camada)[1]}`),editar,tacticas.length<3&&nova,usar,reforcar)),
    tuas>0&&el('section',{},el('h2',{textContent:'A app mudaria'}),difer.length?el('ul',{},...difer.map(([a,b,i])=>el('li',{className:'coluna'},el('span',{},ligacao(a.j),' em '+nomePapel(t.onze[i])+(b?passa(b):'')),el('small',{textContent:a.por.join(' · ')})))):vazio(semBase.length?'Nada, com o que se sabe.':'Nada: a sugestão tem os mesmos onze jogadores.'),
      semBase.length&&el('small',{style:'display:block;margin-top:8px',textContent:`Sem comparação, porque faltam as estrelas de: ${semBase.join(', ')}.`})),
    el('section',{},tituloComDica('Cobertura na Equipa A','Quantos fazem a posição, para um titular e um suplente por lugar. Conta quem a faz muito à vontade, natural ou segundo a exportação; o mesmo jogador pode contar em várias. A vermelho: falta suplente.'),
      el('ul',{className:'cobertura'},...avisos.map(c=>el('li',{className:c.q<2*c.n?'mau':'',title:`${c.q} para ${c.n} ${c.n===1?'lugar':'lugares'}${c.aviso?' · '+c.aviso:''}`},el('span',{textContent:chaves[c.p][0]}),el('b',{textContent:`${c.q}/${2*c.n}`})))))].filter(Boolean));
}

// tocar numa carta do campo: os botões aparecem por cima dela, e um toque fora fecha-os
function menuPeca(peca,accoes){
  const campo_=peca.parentElement,aberto=campo_.querySelector('.menu-peca'),outra=aberto?.peca!==peca;
  aberto?.fechar();if(!outra)return;
  const m=el('div',{className:'menu-peca',role:'group',ariaLabel:peca.ariaLabel,style:`left:clamp(62px,${peca.style.left},calc(100% - 62px));top:${peca.style.top}`},
    ...accoes.map(([nome,desenho,f])=>el('button',{type:'button',title:nome,ariaLabel:nome,onclick:()=>{m.fechar();f()}},icone(desenho))));
  const fora=e=>{if(!m.isConnected)return m.fechar();if(e.type==='keydown'?e.key==='Escape':!m.contains(e.target)&&!peca.contains(e.target))m.fechar()};
  m.peca=peca;m.fechar=()=>{m.remove();document.removeEventListener('click',fora,true);document.removeEventListener('keydown',fora,true)};
  document.addEventListener('click',fora,true);document.addEventListener('keydown',fora,true);
  campo_.append(m);m.querySelector('button').focus({preventScroll:true});
}

/* ---------- O onze em imagem, para partilhar ---------- */
function desenharOnze(campo_,legenda){
  const copia=campo_.cloneNode(true);copia.querySelector('.menu-peca')?.remove();
  for(const x of copia.querySelectorAll('.peca'))x.classList.remove('tua','vaga');
  return el('div',{className:'onze-img'},el('div',{className:'topo-o'},fotos.has(idEmblema)?emblema():'',el('div',{},el('b',{textContent:clubeBase||'O meu clube'}),el('small',{textContent:legenda}))),
    copia,el('div',{className:'pe-f'},el('span',{textContent:ultimaData?'Dados de '+diaCurto(ultimaData):''}),el('b',{textContent:'FM HUB'})));
}
function abrirOnzeImagem(campo_,legenda){
  const d=el('dialog',{className:'pergunta mostra',ariaLabel:'Partilhar o onze'}),ver=el('img',{className:'ver-ficha',alt:'Onze'}),msg=el('small',{role:'status'});let f,endereco='';
  const botao=(t,classe,x)=>el('button',{type:'button',className:classe,textContent:t,onclick:x,disabled:t!=='Fechar'});
  const partilhar=botao('Partilhar','',async()=>{msg.textContent=await entregarImagem(f,f.name)}),guardar=botao('Guardar','sec',()=>{msg.textContent=descarregar(f)});
  d.append(ver,msg,el('div',{className:'accoes'},botao('Fechar','sec',()=>d.close()),guardar,partilhar));d.onclose=()=>{URL.revokeObjectURL(endereco);d.remove()};document.body.append(d);d.showModal();
  imagemDe(desenharOnze(campo_,legenda)).then(b=>{
    if(!d.isConnected)return;f=new File([b],'fmhub-onze.png',{type:'image/png'});ver.src=endereco=URL.createObjectURL(f);
    partilhar.hidden=!navigator.canShare?.({files:[f]});if(partilhar.hidden)guardar.className='';partilhar.disabled=guardar.disabled=false;
  }).catch(()=>{msg.className='mau';msg.textContent='Não consegui criar a imagem.'});
}
const botaoPartilharOnze=(campo_,legenda)=>el('button',{type:'button',className:'sec partilhar-onze',onclick:()=>abrirOnzeImagem(campo_,legenda)},icone('partilhar'),el('span',{textContent:'Partilhar o onze'}));

function escolherLugar(t,i,o){
  const l=t.onze[i],k=oz.camada==='sugestao'?'titular':oz.camada,rotulo={titular:'Titular',suplente:'Suplente',jovem:'Jovem'}[k];
  const agora=o[k][i],sugerido=oz.camada==='sugestao'?o.sugestao[i]:null;
  const onde=j=>['titular','suplente','jovem'].flatMap(c=>o[c].map((a,n)=>a?.j===j&&`${c} em ${t.onze[n].sigla&&papelCurto(t.onze[n].sigla)||chaves[t.onze[n].pos][0]}`)).filter(Boolean)[0];
  const lista=plantelAtual().filter(j=>k!=='jovem'||Number(j.campos.Idade)<=idadeJovem).map(j=>avaliar(j,l)).filter(Boolean).sort((a,b)=>pesoDe(b,k==='jovem')-pesoDe(a,k==='jovem'));
  if(agora&&!lista.some(a=>a.j===agora.j))lista.unshift(agora);
  const d=el('dialog',{className:'pergunta escolha trocar'}),fechar=el('button',{type:'button',className:'sec',textContent:'Fechar'});
  fechar.onclick=()=>d.close();d.onclose=()=>d.remove();
  const erro=el('p',{className:'mau',role:'status'});
  const gravarEscolha=async onze=>{try{await guardarTactica({...t,onze});d.close()}catch{erro.textContent='Não consegui guardar.'}};
  const escolher=j=>{
    const onze=t.onze.map(x=>({...x})),antes=agora?.j.id,outro=o[k].findIndex((a,n)=>n!==i&&a?.j===j);
    for(const x of onze)for(const c of ['titular','suplente','jovem'])if(x[c]===j.id)delete x[c];
    onze[i][k]=j.id;
    // já ocupava outro lugar: trocam entre si, se o outro souber jogar lá
    if(outro>=0&&antes&&avaliar(agora.j,t.onze[outro]))onze[outro][k]=antes;
    return gravarEscolha(onze);
  };
  const cand=a=>{
    const eu=agora?.j===a.j,nota_=onde(a.j),b=el('button',{type:'button',className:'cand'+(eu?' atual':''),disabled:eu&&!!agora.tua,ariaLabel:nomeDe(a.j),onclick:()=>escolher(a.j)},
      el('span',{className:'peca mc'},miniCarta(a.j)),el('b',{},lesionado(a.j)&&el('span',{className:'mau',textContent:'✚ '}),curtoNome(a.j)),
      el('small',{textContent:[a.estr!=null?dec1(a.estr)+'★':a.nivel!=null&&niveis[a.nivel][2],a.j.campos.Idade&&a.j.campos.Idade+' anos'].filter(Boolean).join(' · ')}),
      eu?el('small',{className:'ok',textContent:agora.tua?'Tua escolha':'Em campo'}):sugerido?.j===a.j?el('small',{className:'ok',textContent:'Sugestão da app'}):el('small',{textContent:nota_||nomeGrupo(a.g)}));
    return b;
  };
  const soltar=agora?.tua&&el('button',{type:'button',className:'sec',textContent:'Voltar à sugestão'});
  if(soltar)soltar.onclick=()=>gravarEscolha(t.onze.map((x,n)=>{if(n!==i)return x;const y={...x};delete y[k];return y}));
  d.onclick=e=>{if(e.target===d)d.close()};
  d.append(el('h2',{textContent:`${rotulo}: ${chaves[l.pos][0]} · ${nomePapel(l)}${semBola(l)}`}),erro,lista.length?el('div',{className:'escolha-cartas'},...lista.slice(0,15).map(cand)):vazio('Ninguém faz esta posição.'),
    el('div',{className:'accoes',style:'margin-top:12px'},soltar,fechar));
  document.body.append(d);d.showModal();
}

const modelo4231=['GR-C','D-E','D-C','D-C','D-D','MD-C','M-C','MO-E','MO-C','MO-D','PL-C'];
function editarTactica(t){
  const v=$('vOnze'),erro=el('p',{className:'mau',role:'status'}),base=t?.onze||modelo4231.map(pos=>({pos}));
  const nome=el('input',{required:true,value:t?.nome||'',maxLength:30}),ment=el('input',{value:t?.mentalidade||''}),princ=el('input',{type:'checkbox',checked:t?!!t.principal:!tacticas.length});
  const papeis=[...new Set([...[...prints.values()].flatMap(p=>(p.funcoes||[]).map(f=>f[0].replace(/\s*\([^)]*\)$/,''))),...tacticas.flatMap(x=>x.onze.map(l=>l.papel))].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt'));
  const linhas=base.map((l,n)=>{
    const pos=el('select',{ariaLabel:`Posição ${n+1}`},...Object.keys(lugares).map(k=>new Option(chaves[k][0],k,k===l.pos,k===l.pos)));
    const papel=el('input',{value:l.papel||'',placeholder:'Papel',ariaLabel:`Papel ${n+1}`});papel.setAttribute('list','papeis');
    const tarefa=el('select',{ariaLabel:`Tarefa ${n+1}`},...['','De','Ap','At','Au','Co','Bl'].map(k=>new Option(k||'-',k,k===(l.tarefa||''),k===(l.tarefa||''))));
    return{l,pos,papel,tarefa};
  });
  const guardar=el('button',{textContent:'Guardar'}),cancelar=el('button',{type:'button',className:'sec',textContent:'Cancelar'});
  cancelar.onclick=()=>paginaOnze();
  const apagar=t&&el('button',{type:'button',className:'sec',textContent:'Apagar'});
  if(apagar)apagar.onclick=async()=>{
    if(!await perguntar(`Apagar a tática "${t.nome}" e as escolhas feitas nela?`,'Apagar'))return;
    try{oz.tactica='';await guardarTactica({...t,apagado:true})}catch{erro.textContent='Não consegui apagar.'}
  };
  const f=el('form',{},el('label',{},'Nome',nome),el('label',{},'Mentalidade (opcional)',ment),el('label',{className:'visto'},princ,'Tática principal'),
    el('datalist',{id:'papeis'},...papeis.map(x=>new Option(x))),...linhas.map(x=>el('div',{className:'lugar'},x.pos,x.papel,x.tarefa)),
    erro,el('div',{className:'accoes'},cancelar,apagar,guardar));
  f.onsubmit=async ev=>{
    ev.preventDefault();erro.textContent='';
    if(!nome.value.trim())return erro.textContent='Falta o nome.';
    if(linhas.filter(x=>x.pos.value==='GR-C').length!==1)return erro.textContent='A tática precisa de um guarda-redes, e só um.';
    const onze=linhas.map(({l,pos,papel,tarefa})=>{
      const x={...l,pos:pos.value,papel:papel.value.trim(),tarefa:tarefa.value};
      if(x.papel!==(l.papel||''))delete x.sigla;
      if(x.pos!==l.pos)delete x.x;
      return x;
    });
    const x={...t,id:t&&!taticaDoSave(t)?t.id:novaTacticaId(),tipo:'tactica',nome:nome.value.trim(),mentalidade:ment.value.trim(),principal:princ.checked,onze,quando:Date.now()};
    try{
      // só uma pode ser a principal
      await gravar([],[],[],[x,...(x.principal?tacticas.filter(y=>y.principal&&y.id!==x.id&&!taticaDoSave(y)).map(y=>({...y,principal:false,quando:Date.now()})):[])]);
      oz.tactica=x.id;await mostrar();
    }catch{erro.textContent='Não consegui guardar.'}
  };
  v.replaceChildren(el('section',{},el('h2',{textContent:t?'Editar tática':'Nova tática'}),f));scrollTo(0,0);
}


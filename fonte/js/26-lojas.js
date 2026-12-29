/* ---------- Caminho até às lojas ----------
   Saco no canto do menu inicial, só no aparelho onde se abriu o endereço com #dono (outra vez desliga). A cada avaliação
   de 10 em 10 versões mudam-se as notas e o 3.º valor de cada requisito (0, 0.5 ou 1); os pesos ficam. */
{
  const CHAVE='fmhub.dono',notas=[9,8.5,8.5,8.5,9,8.5],avaliada='0.241';
  const blocos=[
{nome:'App pronta e legal',curto:'App pronta',itens:[
['Qualidade (avaliação de 10 em 10)',25,'q'],
['Instalável no telemóvel, com ícones e cache para abrir sem rede',4,1],
['Os dados do Sync chegam à app instalada pela loja',5,0,'Hoje o PC devolve o telemóvel ao site, no browser. É o ponto técnico mais importante.'],
['Carreira de exemplo para experimentar sem PC nem save',4,0,'Quem analisa a app na loja não tem um save.'],
['Sem secções "Em breve"',1,0,'Temas e Molduras na Coleção.'],
['FM HUB Sync instala sem aviso do Windows (assinado)',3,0,'As lojas não o exigem, os utilizadores sim.'],
['Testada num Android real',1,1],
['Testada num iPhone real',1,0,'Sem registo de teste.'],
['Política de privacidade publicada e ligada na app',5,0],
['Aviso de app não oficial dentro da app',2,0.5,'Está no README, não na app.'],
['Nome, ícone e textos da loja sem marcas de terceiros',4,0,'"FM" é a abreviatura de Football Manager. A Apple e a Google podem recusar.'],
['Nomes de jogadores reais e imagens: autorizados ou retirados',3,0,'A lista GOAT usa jogadores reais.'],
['Licenças do código usado à vista',2,0.5,'Só o Sync traz a licença do fmsave.']]},
{nome:'Google Play',curto:'Google Play',itens:[
['Conta de programador (25 USD, uma vez)',2,0,'Sem registo de que já exista.'],
['Pacote Android assinado, para Android 16 (API 36)',6,0],
['Página da loja, classificação etária e ficha de dados',4,0],
['Teste fechado: 12 pessoas durante 14 dias seguidos',4,0,'Obrigatório em contas pessoais novas.'],
['Aprovada e pública',4,0]]},
{nome:'App Store',curto:'App Store',itens:[
['Conta de programador Apple (99 USD por ano)',2,0,'Sem registo de que já exista.'],
['Pacote iOS com a app lá dentro (Xcode 26), sem se atualizar sozinha',7,0,'É preciso um Mac ou um serviço de compilação.'],
['Mais do que um site embrulhado (regra 4.2)',3,0],
['Teste no iPhone pelo TestFlight',2,0],
['Página da loja e etiquetas de privacidade',2,0],
['Aprovada e pública',4,0]]}];
  if(location.hash==='#dono'){
    try{localStorage.getItem(CHAVE)?localStorage.removeItem(CHAVE):localStorage.setItem(CHAVE,'1')}catch{}
    history.replaceState(null,'','#inicio');
  }
  addEventListener('hashchange',()=>{if(location.hash==='#dono')location.reload()});
  let ligado=false;try{ligado=!!localStorage.getItem(CHAVE)}catch{}
  if(ligado){
    const num=v=>v.toLocaleString('pt-PT',{maximumFractionDigits:1}),media=notas.reduce((a,n)=>a+n,0)/notas.length;
    const q=notas.reduce((a,n)=>a+Math.min(1,Math.max(0,(n-7)/2)),0)/notas.length;
    let total=0;
    const barras=blocos.map(b=>{
      let tem=0,max=0;const falta=[];
      for(const [nome,peso,f,nota] of b.itens){
        const v=f==='q'?q:f;tem+=v*peso;max+=peso;
        if(v<1)falta.push(el('li',{},el('div',{},el('span',{textContent:nome}),el('small',{textContent:f==='q'?`Versão ${avaliada}: média ${num(media)} em 10. Tudo conta a partir de 9 em cada critério.`:[v?'Feito em parte.':'',nota].filter(Boolean).join(' ')})),el('b',{textContent:'+'+num((1-v)*peso)+'%'})));
      }
      total+=tem;
      const p=Math.round(tem/max*100),barra=el('i');barra.style.width=p+'%';
      return el('button',{type:'button',onclick:()=>{
        const d=el('dialog',{className:'pl-folha folha-lojas'},el('h2',{textContent:b.nome+': o que falta'}),el('ul',{},...falta),el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}));
        d.onclose=()=>d.remove();document.body.append(d);d.showModal();
      }},el('span',{textContent:b.curto}),el('b',{textContent:p+'%'}),el('span',{className:'trilho'},barra));
    });
    const saco=$('lojas');
    saco.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12H4zM9 10V7a3 3 0 0 1 6 0v3"/></svg>';
    saco.onclick=()=>{
      const d=el('dialog',{className:'pl-folha folha-barras'},el('h2',{textContent:`Até às lojas: ${Math.round(total)}%`}),...barras,el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()}));
      d.onclose=()=>d.remove();document.body.append(d);d.showModal();
    };
    $('lojas').hidden=false;
  }
}

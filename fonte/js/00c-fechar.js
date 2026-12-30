/* ---------- O X das janelas ---------- */
// O "Fechar" de todas as janelas é um X no canto de cima, que fica à vista mesmo depois de rolar.
// O botão antigo fica escondido e é ele que o X carrega, para cada janela fechar à sua maneira.
(()=>{
  const fecha=b=>!b.closest('.x-topo')&&(atributoPt(b,'aria-label')==='Fechar'||/^(Fechar|Sair)$/.test(textoPt(b).trim())&&!!b.closest('dialog'));
  function porX(d){
    const casa=d.querySelector(':scope>.balao')||d,velho=[...casa.querySelectorAll('button')].find(fecha);
    if(!velho)return;
    velho.classList.add('x-velho');
    const actual=casa.querySelector(':scope>.x-topo');
    if(actual){actual.velho=velho;return}
    const topo=document.createElement('div'),x=document.createElement('button');
    topo.className='x-topo';topo.velho=velho;x.type='button';x.className='x-fechar';x.textContent='✕';x.setAttribute('aria-label','Fechar');
    x.onclick=()=>topo.velho.click();
    topo.append(x);casa.prepend(topo);casa.classList.add('com-x');
  }
  const mostrar=HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal=function(){
    if(!this.matches('.wrapped,.jogo'))porX(this);
    mostrar.call(this);
    // o X não rouba o primeiro foco ao que lá estava (um campo, um botão)
    if(document.activeElement?.classList.contains('x-fechar')){
      const outro=[...this.querySelectorAll('button,input,select,textarea,a[href],summary')].find(e=>!e.matches('.x-fechar,.x-velho')&&!e.disabled&&e.offsetParent);
      if(outro)outro.focus({preventScroll:true});else{this.tabIndex=-1;this.focus({preventScroll:true})}
    }
    // há janelas que se voltam a pintar enquanto estão abertas
    if(!this.vigiaX&&!this.matches('.wrapped,.jogo'))(this.vigiaX=new MutationObserver(()=>porX(this))).observe(this,{childList:true,subtree:true});
  };
})();

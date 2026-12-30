/* ---------- A carta do jogador em pequeno, para o campo ---------- */
// É a própria carta grande (moldura, edição e forma) sem os números; o nome e a posição vão por cima
// antigo: quem já saiu também tem carta (no onze histórico)
function miniCarta(j,antigo){
  if(!j?.id||!antigo&&!jogadores.has(j.id))return el('i',{className:'vazia'},j?retrato(j):'?');
  const c=cartaoColecao(j);
  for(const x of c.querySelectorAll('.topo-c,.quem-c,.fila-c,.dados-c,.meta-c,.goat-frente'))x.remove();
  return c;
}

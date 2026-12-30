/* ---------- Dar opinião ----------
   O botão só aparece quando há um formulário (ver lojas/LEIA.md). Nada é enviado pela app. */
{
  const FORMULARIO='https://docs.google.com/forms/d/e/1FAIpQLSd2vUPBCoRl1zgwbekQIwbPiY0pIVyCVy0oA-JqkrvX_sdjpA/viewform';
  if(FORMULARIO){$('opiniao').hidden=false;$('opiniao').querySelector('a').href=FORMULARIO}
}

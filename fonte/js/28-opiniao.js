/* ---------- Dar opinião ----------
   O botão só aparece quando houver um formulário: pôr aqui o endereço (ver lojas/LEIA.md). Nada é enviado pela app. */
{
  const FORMULARIO='';
  if(FORMULARIO){$('opiniao').hidden=false;$('opiniao').querySelector('a').href=FORMULARIO}
}

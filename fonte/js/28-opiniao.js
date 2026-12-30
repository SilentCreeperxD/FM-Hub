/* ---------- Dar opinião ----------
   O botão só aparece quando há um formulário (ver lojas/LEIA.md). Nada é enviado pela app. */
{
  const FORMULARIO='https://forms.gle/ES3wpvWZdyhZcVbY6';
  if(FORMULARIO){$('opiniao').hidden=false;$('opiniao').querySelector('a').href=FORMULARIO}
}

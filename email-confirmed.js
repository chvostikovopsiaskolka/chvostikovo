/* This page verifies confirmation with Auth; it never stores or logs tokens. */
(async()=>{
  const copy=new Map([["Overujem potvrdenie e-mailu…","Verifying your email…"],["Prosím, chvíľu počkajte.","Please wait a moment."],["Potvrdenie e-mailu – Chvostíkovo","Email confirmation – Chvostíkovo"],["Odkaz je neplatný alebo jeho platnosť vypršala. Otvorte najnovší potvrdzovací e-mail. Ak už bol e-mail potvrdený, môžete sa prihlásiť.","The link is invalid or has expired. Open your most recent confirmation email. If your email has already been verified, you can sign in."],["Potvrdenie sa nepodarilo overiť. Otvorte najnovší potvrdzovací e-mail alebo sa skúste prihlásiť, ak už bol potvrdený.","We could not verify the confirmation. Open your latest confirmation email, or try signing in if your email has already been verified."],["E-mail zatiaľ nie je potvrdený. Otvorte odkaz v potvrdzovacom e-maile.","Your email is not verified yet. Open the link in your confirmation email."],["Váš e-mail je potvrdený","Your email is verified"],["Vráťte sa do aplikácie Chvostíkovo cez ikonu na ploche a prihláste sa.","Return to Chvostíkovo using the Home Screen icon and sign in."],["Potvrdenie e-mailu","Email confirmation"],["Potvrdenie sa nepodarilo overiť pre problém s pripojením. Skúste odkaz otvoriť znovu alebo sa prihlásiť do aplikácie.","We could not verify your email due to a connection problem. Try opening the link again or signing in to the app."]]);
  let lang='sk';
  try{const requested=new URL(location.href).searchParams.get('lang');const saved=localStorage.getItem('chvostikovo-customer-locale-v408');lang=requested==='en'||requested==='sk'?requested:saved==='en'||saved==='sk'?saved:/^en(?:-|$)/i.test(navigator.language||'')?'en':'sk'}catch(_){}
  const tr=s=>lang==='en'?(copy.get(s)||s):s;
  document.documentElement.lang=lang;document.title=tr(document.title);
  const params=new URLSearchParams(location.hash.slice(1));
  const access=params.get('access_token'),error=params.get('error')||params.get('error_code');
  history.replaceState(null,'',location.pathname);
  const title=document.getElementById('confirmationTitle'),message=document.getElementById('confirmationMessage');
  title.textContent=tr(title.textContent);message.textContent=tr(message.textContent);
  try{
    if(error||!access)throw new Error('Odkaz je neplatný alebo jeho platnosť vypršala. Otvorte najnovší potvrdzovací e-mail. Ak už bol e-mail potvrdený, môžete sa prihlásiť.');
    const response=await fetch('https://tlhcqwsluyqpywymjoxn.supabase.co/auth/v1/user',{headers:{apikey:"sb_publishable_43vD4AvQwchu1V2MwDbniA_j2tLiLi_",Authorization:'Bearer '+access},cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error('Potvrdenie sa nepodarilo overiť. Otvorte najnovší potvrdzovací e-mail alebo sa skúste prihlásiť, ak už bol potvrdený.');
    const user=await response.json();
    if(!user.email_confirmed_at)throw new Error('E-mail zatiaľ nie je potvrdený. Otvorte odkaz v potvrdzovacom e-maile.');
    const installed=window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true;
    if(installed){
      // Carry only verified display data, never callback tokens, into the login screen.
      sessionStorage.setItem('chvostikovo_verified_email_return',JSON.stringify({email:user.email||'',at:Date.now()}));
      localStorage.removeItem('chvostikovo_customer_session');
      sessionStorage.removeItem('chvostikovo_customer_session');
      location.replace('/?email_confirmed=1');
      return;
    }
    title.textContent=tr('Váš e-mail je potvrdený');
    message.textContent=tr('Vráťte sa do aplikácie Chvostíkovo cez ikonu na ploche a prihláste sa.');
  }catch(error){
    title.textContent=tr('Potvrdenie e-mailu');
    message.textContent=tr(error.name==='TimeoutError'||error.name==='TypeError'?'Potvrdenie sa nepodarilo overiť pre problém s pripojením. Skúste odkaz otvoriť znovu alebo sa prihlásiť do aplikácie.':error.message);
  }
})();

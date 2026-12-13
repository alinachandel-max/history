(()=>{
const ok=window.supabase&&window.SB_URL&&window.SB_KEY;
const sb=ok?supabase.createClient(SB_URL,SB_KEY,{auth:{flowType:'pkce',persistSession:true,detectSessionInUrl:true}}):null;
const ready=(async()=>{if(!sb)return null;try{const {data}=await sb.auth.getSession();
  if(location.search.includes('code=')){const u=new URL(location.href);u.searchParams.delete('code');history.replaceState(null,'',u.pathname+u.search+u.hash)}
  return data.session}catch(e){return null}})();
const chk=r=>{if(r.error)throw r.error;return r};
const mkDB=uid=>{
  const doc=path=>({
    get:async()=>{const r=chk(await sb.from('kv').select('data').eq('user_id',uid).eq('path',path).maybeSingle());return{exists:!!r.data,data:()=>r.data?r.data.data:undefined,metadata:{}}},
    set:async v=>{chk(await sb.from('kv').upsert({user_id:uid,path,data:v,updated_at:new Date().toISOString()}))},
    delete:async()=>{chk(await sb.from('kv').delete().eq('user_id',uid).eq('path',path))}});
  const collection=path=>({doc:id=>doc(path+'/'+id),
    get:async()=>{const r=chk(await sb.from('kv').select('path,data').eq('user_id',uid).like('path',path.replace(/[%_]/g,'\\$&')+'/%'));
      return{docs:(r.data||[]).map(x=>({id:x.path.slice(path.length+1),data:()=>x.data})),metadata:{}}}});
  return{doc,collection}};
window.claude={use:async k=>{const s=await ready;if(!s)return null;
  if(k==='db')return mkDB(s.user.id);if(k==='user')return{id:async()=>s.user.id,email:s.user.email};return null}};
// ---- UI ----
const css=document.createElement('style');css.textContent=`
#apanel{position:fixed;top:0;right:0;bottom:0;width:min(420px,100vw);background:#fff;z-index:46;transform:translateX(100%);transition:transform .25s;display:flex;flex-direction:column;box-shadow:0 0 40px rgba(0,0,0,.08)}
#apanel.open{transform:none}
#apanel header{display:flex;justify-content:space-between;align-items:center;height:60px;flex:none;padding:0 20px;font:700 18px Manrope,sans-serif}
#apanel .x{background:none;border:0;font-size:20px;cursor:pointer;color:#111;width:44px;height:44px}
#apanel .ab{padding:12px 20px 40px;font:16px/1.55 Literata,serif;color:#111}
#apanel p{margin:0 0 28px}
#apanel .mute{color:#737373;font:14px/1.5 Manrope,sans-serif}
#apanel input{width:100%;box-sizing:border-box;height:52px;padding:0 20px;border:1px solid #d4d4d4;border-radius:28px;corner-shape:squircle;font:16px Manrope,sans-serif;margin:0 0 16px;outline:none}
#apanel input:focus{border-color:#111}
#apanel button.pill{width:100%;height:52px;border-radius:999px;font:700 15px Manrope,sans-serif;cursor:pointer;border:1px solid #111;background:#111;color:#fff}
#apanel button.pill.sec{background:#fff;color:#111;border-color:#d4d4d4}
`;document.head.appendChild(css);
const pnl=document.createElement('div');pnl.id='apanel';pnl.setAttribute('aria-label','Вход');
pnl.innerHTML='<header><span>Вход</span><button class="x" aria-label="Закрыть">✕</button></header><div class="ab"></div>';
document.body.appendChild(pnl);
const ab=pnl.querySelector('.ab');pnl.querySelector('.x').onclick=()=>pnl.classList.remove('open');
const btn=document.createElement('button');btn.id='authB';btn.textContent='Войти';
const oc=document.getElementById('openC');if(oc)oc.after(btn);
btn.onclick=()=>pnl.classList.add('open');
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const render=s=>{
  if(!sb){ab.innerHTML='<p>Вход пока не настроен.</p>';return}
  if(s){btn.textContent='Аккаунт';pnl.querySelector('header span').textContent='Аккаунт';
    ab.innerHTML='<p>Вы вошли как <b>'+esc(s.user.email||'')+'</b>. Заметки, тесты и место чтения сохраняются и открываются на любом устройстве.</p><button class="pill sec" id="aOut">Выйти</button>';
    ab.querySelector('#aOut').onclick=async()=>{await sb.auth.signOut();location.reload()};return}
  btn.textContent='Войти';
  ab.innerHTML='<p>Войдите по почте, чтобы заметки, тесты и место чтения были на телефоне и компьютере.</p><form id="aF"><input type="email" id="aE" placeholder="Email" required autocomplete="email"><button class="pill" type="submit">Получить ссылку для входа</button></form>';
  ab.querySelector('#aF').onsubmit=async e=>{e.preventDefault();const em=ab.querySelector('#aE').value.trim();const b=ab.querySelector('button');b.disabled=true;
    const r=await sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:location.origin+location.pathname}});
    ab.innerHTML=r.error?'<p>Не получилось отправить письмо: '+esc(r.error.message)+'</p>':'<p>Письмо отправлено на <b>'+esc(em)+'</b>. Откройте его на этом устройстве и нажмите ссылку.</p><p class="mute">Если письма нет, проверьте папку «Спам».</p>'}};
ready.then(render);
if(sb)sb.auth.onAuthStateChange((ev)=>{if(ev==='SIGNED_IN'&&!window.__sbIn){window.__sbIn=1;ready.then(s=>{if(!s)location.reload()})}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')pnl.classList.remove('open')});
})();

try{const f=location.pathname.split("/").pop();if(/^ch\d+\.html$/.test(f))localStorage.setItem("lastCh",f)}catch(e){}
// ---- mobile burger menu ----
(()=>{const bar=document.getElementById('bar');if(!bar)return;const w=bar.querySelector('.wrap');if(!w)return;
const st=document.createElement('style');st.textContent=`
#burg{display:none;flex:none;margin-left:auto;width:44px;height:44px;min-height:44px;padding:0;align-items:center;justify-content:center;background:none;border:0;border-radius:8px;cursor:pointer;color:#111}
#burg svg{display:block}
@media(max-width:700px){
#bar .wrap{flex-wrap:wrap;height:auto;min-height:60px;row-gap:0}
#bar .brand{order:0}
#burg{display:flex;order:1}
#bar:not(.mopen) .wrap>*:not(.brand):not(#burg){display:none!important}
#bar.mopen .wrap>.scroll,#bar.mopen .wrap>.cur{display:none!important}
#bar.mopen .wrap{height:auto!important;max-height:none!important;overflow:visible!important;padding-bottom:8px;background:#fff}
#bar.mopen{box-shadow:0 12px 32px rgba(0,0,0,.08)}
#bar.mopen .wrap>.fs,#bar.mopen #openC,#bar.mopen #authB,#bar.mopen #openP{display:flex!important;order:2;flex-basis:100%;align-items:center;justify-content:flex-start;min-height:48px;padding:0 4px;font-size:16px;color:#111;border-top:1px solid #eee;border-radius:0}
#bar.mopen .wrap>.fs{gap:8px}
#bar.mopen .wrap>.fs button{border-top:0;font-size:16px;color:#111}
#bar.mopen #openP #cnt{margin-left:8px}
}`;document.head.appendChild(st);
const b=document.createElement('button');b.id='burg';b.setAttribute('aria-label','Меню');b.setAttribute('aria-expanded','false');
const ico=o=>o?'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>':'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
b.innerHTML=ico(false);w.appendChild(b);
const set=o=>{bar.classList.toggle('mopen',o);b.innerHTML=ico(o);b.setAttribute('aria-expanded',String(o))};
b.onclick=e=>{e.stopPropagation();set(!bar.classList.contains('mopen'))};
w.addEventListener('click',e=>{const t=e.target.closest('#openC,#authB,#openP');if(t)set(false)});
document.addEventListener('click',e=>{if(!bar.contains(e.target))set(false)});
})();

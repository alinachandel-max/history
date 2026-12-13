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

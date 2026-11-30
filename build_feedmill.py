# builds app/feedmill/index.html from the Claude feed-mill page, wired to the farm's Firebase
import re,os
s=open('feedmill-src/orig.html').read()
a=s.index('<!DOCTYPE html>');s=s[a:]
s=s[:s.rindex('</body></html>')].rstrip()
if not s.endswith('</html>'):s+='\n'
def rep(x,y):
    global s
    assert s.count(x)==1,(s.count(x),x[:80]);s=s.replace(x,y)
# downloads: real browser download
rep("window.claude&&claude.use('downloads').then","(window.claude?claude.use('downloads'):Promise.resolve({save:o=>{const u=URL.createObjectURL(new Blob(['\\ufeff'+o.data],{type:'text/csv'}));const a=document.createElement('a');a.href=u;a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},500);return Promise.resolve()}})).then")
rep(" tab(d){tab=d.v;render()},"," tab(d){tab=d.v;render()},\n fmth(d){fmSetTheme(d.v)},\n fmout(){try{sessionStorage.removeItem('lf-session');localStorage.removeItem('lf-session');localStorage.removeItem('lf-remember')}catch(e){}const go=()=>location.replace('../');try{const u=firebase.auth().currentUser;if(u&&!u.isAnonymous)return void firebase.auth().signOut().then(go,go)}catch(e){}go()},")
# firebase + farm login gate
rep("(window.claude?claude.use('db'):Promise.resolve(null)).then(d=>{db=d;ready=true;","fmConnect().then(d=>{db=d;ready=true;")
rep("render()}).catch(()=>{ready=true;render()});","render()}).catch(()=>{if(window.__fmLocked)return;ready=true;render()});")
loader=r"""
/* ===== hosted with the farm app: same Firebase, admin login from the farm app ===== */
function fmTheme(){let p='auto';try{p=localStorage.getItem('lf-theme')||'auto'}catch(e){}if(p==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=p;return p}
fmTheme();
function fmSetTheme(p){try{localStorage.setItem('lf-theme',p)}catch(e){}fmTheme();render()}
function fmThemeBtns(){const p=fmTheme();return `<div style="display:flex;gap:4px;margin-bottom:8px">${[['light','Light'],['dark','Dark'],['auto','Auto']].map(([k,l])=>`<button data-a="fmth" data-v="${k}" class="${p===k?'on':''}" style="flex:1;padding:6px 4px;font-size:12px">${l}</button>`).join('')}</div>`}
function fmUserBox(){const u=window.__fmUser;if(!u)return'';return `<div style="margin-bottom:8px"><b style="color:var(--brn)">${h(u.name)}</b><br><small>${u.mill==='admin'?'Feed mill admin':'Feed mill staff'}</small></div>${u.layer?'<a class="btn" href="../" style="display:block;text-align:center;margin-bottom:8px">Layer farm</a>':''}${fmThemeBtns()}<button data-a="fmout" style="display:block;width:100%;margin-bottom:8px">Log out</button>`}
function fmImportBtn(){const u=window.__fmUser;return u&&u.mill==='admin'?'<label class="btn" style="display:block;text-align:center;cursor:pointer;margin-bottom:8px">Import backup<input type="file" accept=".json" hidden data-imp="1"></label>':''}
function fmUserChip(){const u=window.__fmUser;if(!u)return'';return `<span class="pill fmchip">${h(u.name)}</span>${u.layer?'<a class="btn fmmob" href="../">Layer farm</a>':''}<button class="fmmob" data-a="fmth" data-v="${fmTheme()==='dark'?'light':'dark'}">${fmTheme()==='dark'?'☀️':'🌙'}</button><button class="fmmob" data-a="fmout">Log out</button>`}
function fmSel(el){if(!el||el===document.body||!el.matches||!el.matches('input,select,textarea'))return'';if(el.id)return '#'+CSS.escape(el.id);
  const a=[...el.attributes].filter(x=>x.name.startsWith('data-')&&x.name!=='data-fm-dirty').map(x=>'['+x.name+'="'+CSS.escape(x.value)+'"]');return a.length?el.tagName.toLowerCase()+a.join(''):''}
function fmKeep(){const el=document.activeElement,k={sel:fmSel(el),y:window.scrollY,sc:[...document.querySelectorAll('.sc')].map(x=>[x.scrollTop,x.scrollLeft])};
  if(k.sel){k.val=el.value;k.chk=el.checked;try{k.s0=el.selectionStart;k.s1=el.selectionEnd}catch(e){}k.dirty=el.dataset&&el.dataset.fmDirty==='1'}return k}
function fmRestore(k){if(!k)return;document.querySelectorAll('.sc').forEach((x,i)=>{const p=k.sc[i];if(p){x.scrollTop=p[0];x.scrollLeft=p[1]}});if(Math.abs(window.scrollY-k.y)>2)window.scrollTo(0,k.y);
  if(!k.sel)return;const el=document.querySelector(k.sel);if(!el)return;if(k.dirty&&el.type!=='checkbox'){el.value=k.val;el.dataset.fmDirty='1'}
  el.focus({preventScroll:true});try{if(k.s0!=null)el.setSelectionRange(k.s0,k.s1)}catch(e){}}
document.addEventListener('input',e=>{const t=e.target;if(t&&t.dataset&&t.matches('input,textarea'))t.dataset.fmDirty='1'},true);
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset)delete t.dataset.fmDirty;window.__fmInChange=true;setTimeout(()=>{window.__fmInChange=false},0)},true);
function fmLoad(src){return new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=no;document.head.appendChild(e)})}
async function fmConnect(){
  await fmLoad('../firebase-config.js');const B='https://www.gstatic.com/firebasejs/10.14.1/';
  await fmLoad(B+'firebase-app-compat.js');await fmLoad(B+'firebase-auth-compat.js');await fmLoad(B+'firebase-firestore-compat.js');
  firebase.initializeApp(window.FIREBASE_CONFIG);const cu=await new Promise(r=>{const u=firebase.auth().onAuthStateChanged(x=>{u();r(x)})});if(!cu){try{await firebase.auth().signInAnonymously()}catch(e){if(!firebase.auth().currentUser)throw e}}
  const f=firebase.firestore();try{f.settings({experimentalForceLongPolling:true,ignoreUndefinedProperties:true,merge:true})}catch(e){}try{await f.enablePersistence({synchronizeTabs:true})}catch(e){}
  let sess=null;try{sess=sessionStorage.getItem('lf-session')||(localStorage.getItem('lf-remember')==='1'?localStorage.getItem('lf-session'):null)}catch(e){}let ok=false;
  if(sess){if(sess==='owner'){ok=true;window.__fmUser={name:'Admin',mill:'admin',layer:'admin'}}else{let pub=null;try{const ps=await f.doc('public/staff').get();pub=ps.exists?ps.data():null}catch(e){}const authed=!!(firebase.auth().currentUser&&!firebase.auth().currentUser.isAnonymous);const st=pub&&pub.secured?null:await f.doc('settings/staff').get();const u=pub&&pub.secured?(authed?(pub.list||[]).find(x=>x.id===sess):null):((st.exists&&st.data().list)||[]).find(x=>x.id===sess);
    if(u){const mill=u.mill!==undefined?u.mill:(u.role==='admin'?'admin':u.role==='mill'?'staff':'');const layer=['sup','chk','admin'].includes(u.role)?u.role:'';if(mill){ok=true;window.__fmUser={name:u.name,mill,layer}}}}}
  if(!ok){window.__fmLocked=true;setTimeout(()=>location.replace('../'),1200);document.getElementById('app').innerHTML='<div style="max-width:420px;margin:80px auto;padding:24px;text-align:center;background:var(--sf);border:1px solid var(--bd);border-radius:18px"><h2 style="text-transform:none;font-size:20px;color:var(--brn)">Feed Mill</h2><p>Taking you to the login page…</p><a class="btn" href="../">Go to login</a></div>';throw new Error('login')}
  return{doc:p=>f.doc('fm_'+p),collection:c=>f.collection('fm_'+c),_f:f}}
async function fmImport(file){try{const o=JSON.parse(await file.text());const F=db._f;let n=0;
  for(const c of ['items','days','led','reg','cfg']){const m=o[c]||{};const ks=Object.keys(m);for(let i=0;i<ks.length;i+=400){const b=F.batch();ks.slice(i,i+400).forEach(k=>{b.set(F.doc('fm_'+c+'/'+k),m[k]);n++});await b.commit()}}
  say('Imported '+n+' records from the backup.')}catch(e){say('Could not import: '+(e.message||e))}}
"""
rep("function sub(c,k){",loader+"function sub(c,k){")
rep("${!db&&ready&&MODE!='local'?'<div class=\"bn\">Not connected to shared storage: changes live in this tab only.</div>':''}","${!db&&ready&&MODE!='local'?'<div class=\"bn\">Not connected to shared storage: changes live in this tab only.</div>':''}${db&&ready&&!Object.keys(S.items).length&&window.__fmUser&&window.__fmUser.mill==='admin'?'<div class=\"bn\">No feed mill data here yet. Import your backup file (feedmill-backup.json) to bring over your stock, formulas and purchases. <label class=\"btn\" style=\"cursor:pointer;margin-left:8px\">Import backup<input type=\"file\" accept=\".json\" hidden data-imp=\"1\"></label></div>':''}")
rep("<span class=\"pill\">${pill}</span>${EXTRA}","<span class=\"pill\">${pill}</span>${EXTRA}${fmUserChip()}")
rep("</style>","@media(min-width:861px){.fmmob{display:none!important}}</style>")

# keep the user's place when the page redraws (save, sync from other devices): focused box, cursor, typed value, scroll
rep("function render(){const ae=document.activeElement,ds=ae&&ae.dataset||{},fs=","function render(){if(window.__fmInChange){clearTimeout(window.__fmRT);window.__fmRT=setTimeout(render,0);return}const ae=document.activeElement,ds=ae&&ae.dataset||{},KP=fmKeep(),fs=")
rep(" if(fs){const e2=document.querySelector(fs);if(e2){e2.focus();try{e2.setSelectionRange(99,99)}catch(x){}}}}"," if(fs){const e2=document.querySelector(fs);if(e2){e2.focus();try{e2.setSelectionRange(99,99)}catch(x){}}}else fmRestore(KP)}")

# stock transfers both ways: godown -> mill (issue) and mill -> godown (return)
rep("if(e.type=='I'){x.g-=num(e.qty);x.m+=num(e.qty)}else if(e.inc!==false)","if(e.type=='I'){x.g-=num(e.qty);x.m+=num(e.qty)}else if(e.type=='R'){x.m-=num(e.qty);x.g+=num(e.qty)}else if(e.inc!==false)")
rep('<option value="I">Issue godown → mill</option>','<option value="I">Transfer: Godown → Mill (issue)</option><option value="R">Transfer: Mill → Godown (return)</option>')
rep("const e={date:g('ld'),type:t,item:it.n,qty,rate:num(g('lr'))||num(it.r),party:g('lp'),dest:t=='I'?'M':g('lm'),inc:t=='I'?true:$('#lc').checked};","if(t!=='P'){const C=calc(),x=C[id(it.n)],have=x?(t=='I'?x.g:x.m):0;if(qty>have+1e-9)return say('Only '+f2(have)+' kg of '+it.n+' in the '+(t=='I'?'godown':'mill')+'. Reduce the quantity.')}const e={date:g('ld'),type:t,item:it.n,qty,rate:num(g('lr'))||num(it.r),party:g('lp'),dest:t=='I'?'M':t=='R'?'G':g('lm'),inc:t=='P'?$('#lc').checked:true};")
rep("${e.type=='P'?'Purchase':'Issue'}","${e.type=='P'?'Purchase':e.type=='R'?'Mill → Godown':'Godown → Mill'}")
rep('Purchase entries and godown issues','Purchases, and transfers between godown and mill (both ways)')

rep('.grid2{display:grid;grid-template-columns:1.25fr 1fr;gap:16px;margin-top:16px}','.grid2{display:grid;grid-template-columns:1.25fr 1fr;gap:16px;margin-top:16px}.grid2>*{min-width:0}.seg{flex-wrap:wrap;max-width:100%}button.ni.on,button.ni.on:hover{background:var(--brbg);color:var(--brt);filter:none}')
# least-cost formula maker with cost cap and Claude review
rep("function regv(){",open('patches/lc.js').read()+"\nfunction regv(){")
rep('<button data-a="rv" data-v="med" class="${RV==\'med\'?\'on\':\'\'}">Medicines</button></div></div>${RV==\'nutri\'?nutriv():RV==\'med\'?medv():regvF()}','<button data-a="rv" data-v="med" class="${RV==\'med\'?\'on\':\'\'}">Medicines</button><button data-a="rv" data-v="lc" class="${RV==\'lc\'?\'on\':\'\'}">Lowest cost</button></div></div>${RV==\'nutri\'?nutriv():RV==\'med\'?medv():RV==\'lc\'?lcv():regvF()}')
rep(" rv(d){RV=d.v;render()},"," rv(d){RV=d.v;render()},\n lcuse(){const c0=cur(RG),t0=Object.values(c0).reduce((s,v)=>s+num(v),0),R=lcSolve(RG,LCB||Math.round(t0)||1000);if(!R.f)return;RDR[RG]=clone(R.f);RV='formula';say('Loaded as a draft for '+RG+'. Check it, then press Save formula.')},\n lcai(){lcAsk()},\n lckey(){lsS('fm-ai-key',($('#lckey').value||'').trim());lsS('fm-ai-model',($('#lcmod').value||'').trim());say('Claude key saved on this device.')},")
rep("document.addEventListener('change',e=>{const t=e.target,d=t.dataset;","document.addEventListener('change',e=>{const t=e.target,d=t.dataset;\n  if(d.lck!==undefined){if(d.lck=='mode'){(S.cfg.lc=S.cfg.lc||{}).mode=t.value;put('cfg','lc',S.cfg.lc)}else if(d.lck=='b'){LCB=num(t.value)>=100?num(t.value):0;render()}else{lcSet(d.lci||'',d.lck,t.type=='checkbox'?t.checked:t.value);render()}return}")

# AI feed mill monitor
rep("function regv(){",open('patches/mon.js').read()+"\nfunction regv(){")
rep("const NAV=[['dash','Dashboard'],","const NAV=[['dash','Dashboard'],['mon','Monitor'],")
rep("const TT={dash:['Dashboard','Stock, consumption and alerts at a glance'],","const TT={dash:['Dashboard','Stock, consumption and alerts at a glance'],mon:['Monitor','Automatic checks and Claude\\'s daily review'],")
rep("const IC={dash:","const IC={mon:'<path d=\"M3 12h4l3-8 4 16 3-8h4\"/>',dash:")
rep("const v={dash,prod,","const v={dash:()=>monBanner()+dash(),mon:monv,prod,")
rep(" rv(d){RV=d.v;render()},"," rv(d){RV=d.v;render()},\n monai(){monAsk()},")

# stock page: show transfers and make current mill/godown stock clear
rep("r[k]={m:num(i.m),g:num(i.g),p:0,c:0}","r[k]={m:num(i.m),g:num(i.g),p:0,c:0,tr:0}")
rep("if(e.type=='I'){x.g-=num(e.qty);x.m+=num(e.qty)}else if(e.type=='R'){x.m-=num(e.qty);x.g+=num(e.qty)}","if(e.type=='I'){x.g-=num(e.qty);x.m+=num(e.qty);x.tr+=num(e.qty)}else if(e.type=='R'){x.m-=num(e.qty);x.g+=num(e.qty);x.tr-=num(e.qty)}")
rep("<th>Purchased</th><th>Consumed</th><th>Mill</th><th>Godown</th>","<th>Purchased</th><th>Transfers<br><small>to mill +, to godown −</small></th><th>Consumed</th><th>Now in mill</th><th>Now in godown</th>")
rep("<td>${f2(x.p)}</td><td>${f2(x.c)}</td><td>${f2(x.m)}</td><td>${f2(x.g)}</td>","<td>${f2(x.p)}</td><td>${x.tr?(x.tr>0?'+':'−')+f2(Math.abs(x.tr)):'–'}</td><td>${f2(x.c)}</td><td><b>${f2(x.m)}</b></td><td><b>${f2(x.g)}</b></td>")
rep("'<tr><td colspan=11>No items</td></tr>'","'<tr><td colspan=12>No items</td></tr>'")

# one look with the farm app: same cream/brown/gold palette, Playfair headings, Manrope text
rep("@media(min-width:861px){.fmmob{display:none!important}}</style>","@media(min-width:861px){.fmmob{display:none!important}}"
 ":root{--bg:#eef1f5;--sf:#ffffff;--sf2:#f5f7fa;--ink:#16202c;--mu:#5b6878;--bd:#dfe4eb;--bd2:#c9d2dd;--br:#1d3a5c;--br2:#3d6593;--brbg:#eaf0f7;--brt:#1d3a5c;--brn:#1d3a5c;--gold:#3d6593;--sh2:0 1px 2px rgba(16,36,59,.06)}"
 "@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#121314;--sf:#1c1d20;--sf2:#232428;--ink:#ececed;--mu:#a4a6ab;--bd:#2f3136;--bd2:#3a3c42;--br:#e4e4e6;--br2:#bdbdc2;--brbg:#2a2b2f;--brt:#e4e4e6;--brn:#e4e4e6}}"
 ":root[data-theme=dark]{--bg:#121314;--sf:#1c1d20;--sf2:#232428;--ink:#ececed;--mu:#a4a6ab;--bd:#2f3136;--bd2:#3a3c42;--br:#e4e4e6;--br2:#bdbdc2;--brbg:#2a2b2f;--brt:#e4e4e6;--brn:#e4e4e6}"
 "body{font-family:'Manrope','Noto Sans Tamil',system-ui,sans-serif}.ph h1,.panel h3,.card h3{font-family:'Playfair Display',Georgia,serif;font-weight:700;letter-spacing:0}"
 "@media(prefers-color-scheme:dark){:root:not([data-theme=light]) button.on,:root:not([data-theme=light]) button.pri{color:#1b120b}}:root[data-theme=dark] button.on,:root[data-theme=dark] button.pri{color:#1b120b}"
 "</style>")
rep("</head>","<link rel='preconnect' href='https://fonts.gstatic.com' crossorigin><link rel='stylesheet' href='https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap'></head>")
# sidebar: back link + import
rep("<div class=\"sidef\">NSR Poultry Farms · ${dFmt(td())}</div>","<div class=\"sidef\">${fmUserBox()}${fmImportBtn()}NSR Poultry Farms · ${dFmt(td())}</div>")
rep("document.addEventListener('change',e=>{const t=e.target,d=t.dataset;","document.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(d.imp&&t.files[0]){if(confirm('Import this backup into the shared feed mill data?'))fmImport(t.files[0]);t.value='';return}")
rep('<title>NSR Feed Mill Stock</title>','<title>NSR Feed Mill</title><link rel="manifest" href="../manifest.json">')

# Sales: raw materials sold to outside customers; stock goes down from godown or mill
rep("function regv(){",open('patches/sale.js').read()+"\nfunction regv(){")
rep("const NAV=[['dash','Dashboard'],['mon','Monitor'],","const NAV=[['dash','Dashboard'],['mon','Monitor'],['sale','Sales'],")
rep("const TT={dash:['Dashboard','Stock, consumption and alerts at a glance'],","const TT={dash:['Dashboard','Stock, consumption and alerts at a glance'],sale:['Sales','Raw materials sold to outside customers – stock goes down'],")
rep("const IC={mon:","const IC={sale:'<path d=\"M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2\"/><circle cx=\"10\" cy=\"20\" r=\"1.4\"/><circle cx=\"17\" cy=\"20\" r=\"1.4\"/>',mon:")
rep("const v={dash:()=>monBanner()+dash(),mon:monv,prod,","const v={dash:()=>monBanner()+dash(),mon:monv,sale:salev,prod,")
# purchases: after posting, the rate can be corrected; quantity stays locked
rep("<td>${f2(e.qty)}</td><td>${f2(e.rate)}</td><td>${e.dest=='G'?'Godown':'Mill'}</td>","<td>${f2(e.qty)}</td><td>${e.type=='P'?`<input type=\"number\" step=\"any\" inputmode=\"decimal\" data-prate=\"${k}\" value=\"${num(e.rate)||''}\" style=\"width:84px\" title=\"Change the rate. Quantity cannot be changed.\">`:f2(e.rate)}</td><td>${e.dest=='G'?'Godown':'Mill'}</td>")
rep("<th>Qty</th><th>Rate</th><th>Store</th>","<th>Qty</th><th>Rate ₹<br><small>can be changed</small></th><th>Store</th>")
rep("r[k]={m:num(i.m),g:num(i.g),p:0,c:0,tr:0}","r[k]={m:num(i.m),g:num(i.g),p:0,c:0,tr:0,sl:0}")
rep("else if(e.type=='R'){x.m-=num(e.qty);x.g+=num(e.qty);x.tr-=num(e.qty)}","else if(e.type=='R'){x.m-=num(e.qty);x.g+=num(e.qty);x.tr-=num(e.qty)}else if(e.type=='S'){x[e.src=='M'?'m':'g']-=num(e.qty);x.sl+=num(e.qty)}")
rep("<th>Consumed</th><th>Now in mill</th>","<th>Consumed</th><th>Sold</th><th>Now in mill</th>")
rep("<td>${f2(x.c)}</td><td><b>${f2(x.m)}</b></td>","<td>${f2(x.c)}</td><td>${x.sl?f2(x.sl):'–'}</td><td><b>${f2(x.m)}</b></td>")
rep("'<tr><td colspan=12>No items</td></tr>'","'<tr><td colspan=13>No items</td></tr>'")
rep("function buy(){const L=Object.keys(S.led).filter(k=>String(S.led[k].date).startsWith(M))","function buy(){const L=Object.keys(S.led).filter(k=>S.led[k].type!=='S'&&String(S.led[k].date).startsWith(M))")

# PDF / Excel / CSV of the page's report tables, same format as the farm app
rep("function regv(){",open('patches/xport.js').read()+"\nfunction regv(){")
rep("<div class=\"acts\"><span class=\"pill\">${pill}</span>","<div class=\"acts\">${['stock','buy','sale','rep','reg','mon','prod','dash','silo'].includes(tab)?`<span class=\"fmx\"><small>Download</small><button data-a=\"fmx\" data-k=\"pdf\">PDF</button><button data-a=\"fmx\" data-k=\"xls\">Excel</button><button data-a=\"fmx\" data-k=\"csv\">CSV</button></span>`:''}<span class=\"pill\">${pill}</span>")
rep("@media(min-width:861px){.fmmob{display:none!important}}","@media(min-width:861px){.fmmob{display:none!important}}.fmx{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}.fmx small{color:var(--mu);font-weight:600}.fmx button{padding:6px 12px}@media print{.fmx{display:none!important}}")

# publish daily raw-material kg (no prices) for the HR feed mill contract
rep("if(k=='days'||k=='reg')initF();render()}","if(k=='days'||k=='reg')initF();if(window.rmSyncSoon&&(k=='led'||k=='items'||k=='rmin'))rmSyncSoon();render()}")
rep("sub('cfg','cfg')}","sub('cfg','cfg');sub('rmin','rmin')}")

# Feed silos (read-only): weights from Poultry Manager, feed produced vs silo refilled
rep("function regv(){",open('patches/silo.js').read()+"\nfunction regv(){")
rep("const NAV=[['dash','Dashboard'],['mon','Monitor'],['sale','Sales'],","const NAV=[['dash','Dashboard'],['mon','Monitor'],['silo','Silos'],['sale','Sales'],")
rep("const TT={dash:['Dashboard','Stock, consumption and alerts at a glance'],","const TT={dash:['Dashboard','Stock, consumption and alerts at a glance'],silo:['Silos','Live silo weights, refills and feed sent'],")
rep("const IC={sale:","const IC={silo:'<path d=\"M7 3h10v12l-3 4h-4l-3-4z\"/><path d=\"M7 7h10M7 11h10\"/><path d=\"M10 19v2.5M14 19v2.5\"/>',sale:")
rep("const v={dash:()=>monBanner()+dash(),mon:monv,sale:salev,","const v={dash:()=>monBanner()+dash(),mon:monv,silo:silov,sale:salev,")
rep(" rv(d){RV=d.v;render()},"," rv(d){RV=d.v;render()},\n silsel(d){SIL.sel=d.v||null;SIL.date='';render();scrollTo(0,0)},")
rep("document.addEventListener('change',e=>{const t=e.target,d=t.dataset;","document.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(t.id=='sild'){SIL.date=t.value;render();return}")

# Stock count: physical vs system with adjustment entries
rep("function regv(){",open('patches/scount.js').read()+"\nfunction regv(){")
rep("r[k]={m:num(i.m),g:num(i.g),p:0,c:0,tr:0,sl:0}","r[k]={m:num(i.m),g:num(i.g),p:0,c:0,tr:0,sl:0,adj:0}")
rep("else if(e.type=='S'){x[e.src=='M'?'m':'g']-=num(e.qty);x.sl+=num(e.qty)}","else if(e.type=='S'){x[e.src=='M'?'m':'g']-=num(e.qty);x.sl+=num(e.qty)}else if(e.type=='A'){x[e.dest=='G'?'g':'m']+=num(e.qty);x.adj+=num(e.qty)}")
rep("function stock(){const C=calc(),","function stock(){if(SCN)return scView();const C=calc(),")
rep("<button data-a=\"csvstock\">Export CSV</button></div>\n <div class=\"sc\"><table><tr><th>Item</th><th>Rate ₹</th><th>Opening mill</th><th>Opening godown</th><th>Purchased</th><th>Transfers<br><small>to mill +, to godown −</small></th><th>Consumed</th><th>Sold</th>",
    "<button data-a=\"csvstock\">Export CSV</button><button class=\"pri\" data-a=\"scopen\">📋 Stock count / adjust</button></div>\n <div class=\"sc\"><table><tr><th>Item</th><th>Rate ₹</th><th>Opening mill</th><th>Opening godown</th><th>Purchased</th><th>Transfers<br><small>to mill +, to godown −</small></th><th>Consumed</th><th>Sold</th><th>Count adjustment</th>")
rep("<td>${x.sl?f2(x.sl):'–'}</td><td><b>${f2(x.m)}</b></td>","<td>${x.sl?f2(x.sl):'–'}</td><td>${x.adj?(x.adj>0?'+':'')+f2(x.adj):'–'}</td><td><b>${f2(x.m)}</b></td>")
rep("}).join('')||'<tr><td colspan=13>No items</td></tr>'}</table></div>\n <h2>Add item</h2>","}).join('')||'<tr><td colspan=14>No items</td></tr>'}</table></div>\n ${scHist()}\n <h2>Add item</h2>")
rep("function buy(){const L=Object.keys(S.led).filter(k=>S.led[k].type!=='S'&&","function buy(){const L=Object.keys(S.led).filter(k=>S.led[k].type!=='S'&&S.led[k].type!=='A'&&")

# Mill gate: gate entry (photos, pass/reject) → unloading → bill price → Management approval → purchase entry
rep("function regv(){",open('patches/gate.js').read()+"\nfunction regv(){")
rep("const S={items:{},days:{},led:{},reg:{},cfg:{}}","const S={items:{},days:{},led:{},reg:{},cfg:{},gate:{}}")
rep("sub('cfg','cfg');sub('rmin','rmin')}","sub('cfg','cfg');sub('rmin','rmin');sub('gate','gate')}")
rep("const NAV=[['dash','Dashboard'],['mon','Monitor'],['silo','Silos'],","const NAV=[['dash','Dashboard'],['gate','Purchase · gate & approval'],['mon','Monitor'],['silo','Silos'],")
rep("const TT={dash:['Dashboard','Stock, consumption and alerts at a glance'],","const TT={dash:['Dashboard','Stock, consumption and alerts at a glance'],gate:['Purchase · gate & approval','New purchases: gate entry with photos, unloading, bill price, Management approval, approved vendors'],")
rep("const IC={silo:","const IC={gate:'<path d=\"M1 16V7h12v9\"/><path d=\"M13 10h5l4 4v2h-9\"/><circle cx=\"6\" cy=\"18\" r=\"2\"/><circle cx=\"17\" cy=\"18\" r=\"2\"/>',silo:")
rep("const v={dash:()=>monBanner()+dash(),mon:monv,silo:silov,","const v={dash:()=>monBanner()+dash(),gate:gatev,mon:monv,silo:silov,")
rep("await fmLoad(B+'firebase-firestore-compat.js');","await fmLoad(B+'firebase-firestore-compat.js');try{await fmLoad(B+'firebase-storage-compat.js')}catch(e){}")
rep("@media(min-width:861px){.fmmob{display:none!important}}","@media(min-width:861px){.fmmob{display:none!important}}"
 ".gseg{margin-bottom:14px}.gpan{max-width:560px;display:flex;flex-direction:column;gap:10px}.gpan label{display:flex;flex-direction:column;gap:4px;font-weight:600}"
 ".gph{border:2px dashed var(--bd2);border-radius:12px;padding:10px 12px;cursor:pointer;display:grid!important;grid-template-columns:1fr auto;gap:6px;align-items:center}.gph.ok{border-style:solid;border-color:var(--ac)}.gph b{font-size:12px;color:var(--mu)}.gph.ok b{color:var(--ac)}.gph img{grid-column:1/-1;max-height:170px;width:100%;object-fit:cover;border-radius:8px}"
 ".gbtn{gap:8px}.gbtn button{flex:1;padding:12px}button.bad{background:var(--bad);color:#fff;border-color:var(--bad)}.gwide{width:100%;padding:14px;font-size:15px}.gnote{color:var(--mu)}"
 ".gkv{display:grid;grid-template-columns:1fr auto;gap:2px 10px;background:var(--sf2);border-radius:10px;padding:10px 12px}"
 ".gchip{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;background:var(--sf2)}.gchip.ok{background:var(--okbg);color:var(--ac)}.gchip.wn{background:var(--wnbg);color:var(--wn)}.gchip.bad{background:var(--badbg);color:var(--bad)}"
 ".ggal{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin:8px 0}.ggal a{text-decoration:none;color:var(--mu)}.ggal img{width:100%;height:100px;object-fit:cover;border-radius:8px;border:1px solid var(--bd);display:block}.ggal small{font-size:11.5px}"
 ".gapr{margin-bottom:14px}.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:8px 0}.g3>div{background:var(--sf2);border-radius:10px;padding:10px}.g3 small{display:block;color:var(--mu)}.g3 b{display:block;font-size:16px}.gbad{color:var(--bad)}.gwn{color:var(--wn)}.gok{color:var(--ac)}@media(max-width:760px){.g3{grid-template-columns:1fr}}")

# formula guard: post with the formula current for the date; repair days posted with an outdated version
rep("function sub(c,k){",open('patches/fmguard.js').read()+"\nfunction sub(c,k){")
rep("async function autoPost(){","async function autoPost(){fmGuard();")
rep(" tab(d){tab=d.v;render()},"," tab(d){tab=d.v;render()},\n fmfix(){const ch=fmGuard();if(ch.length){if(S.days[D.date]||LOC.some(l=>num(D.b[l])))autoPost()}else say('All sheds already use the current formula.')},")
rep('return `<div class="row"><label>Production date','return fmBar()+`<div class="row"><label>Production date')
rep(" async post(){const f={},b={};"," async post(){fmGuard();const f={},b={};")
rep("S[k]=o;if(k=='days'||k=='reg')initF();","S[k]=o;if(k=='days'||k=='reg'||k=='items'){if(k!='items')initF();clearTimeout(window.__fxT);window.__fxT=setTimeout(fmRepair,2500)}")
rep("else if(D.src=='day'&&Object.keys(S.reg).length){fromReg();D.touched=true}","else if(D.src!='file'||!UP.some(u=>u.date==D.date)){if(Object.keys(S.reg).length){fromReg();D.touched=true}}else{useUp(UP.find(u=>u.date==D.date))}")

# opened from the NSR office portal: #tab selects the page, ?embed=1 hides the feed mill's own side menu
rep("render();\nfmConnect().then(d=>{db=d;","(function(){const go=()=>{const x=(location.hash||'').slice(1).split(':');if(x[0]&&NAV.some(n=>n[0]==x[0])){tab=x[0];if(x[0]=='reg'&&x[1])RV=x[1]}};go();addEventListener('hashchange',()=>{go();render()});if(/embed=1/.test(location.search))document.documentElement.classList.add('fmembed')})();\nrender();\nfmConnect().then(d=>{db=d;")
rep("@media(min-width:861px){.fmmob{display:none!important}}","@media(min-width:861px){.fmmob{display:none!important}}.fmembed .side{display:none!important}.fmembed .shell{display:block!important}.fmembed main{max-width:none}")

# Feed Mill phone app: on a phone (or the installed app) only Gate entry, Formulas and Stock, with its own home-screen icon
rep('<title>NSR Feed Mill</title><link rel="manifest" href="../manifest.json">','<title>NSR Feed Mill</title><link rel="manifest" href="fm-manifest.json"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="NSR Feed Mill"><link rel="apple-touch-icon" href="../icons/apple-touch-icon.png">')
rep("(function(){const go=()=>{","(function(){try{const A=/[?&]app=1/.test(location.search)||(!/embed=1/.test(location.search)&&(matchMedia('(max-width:860px)').matches||matchMedia('(display-mode: standalone)').matches));if(A&&!/[?&]full=1/.test(location.search)){window.FMAPP=1;document.documentElement.classList.add('fmapp');const K={gate:'Gate entry',reg:'Formulas',stock:'Stock'};NAV.splice(0,NAV.length,...Object.keys(K).map(k=>[k,K[k]]));if(!K[tab])tab='gate';TT.gate=['Gate entry','']}}catch(e){}})();\n(function(){const go=()=>{")
rep("@media(min-width:861px){.fmmob{display:none!important}}","@media(min-width:861px){.fmmob{display:none!important}}"
 ".fmapp .fmx{display:none!important}.fmapp .side{justify-content:space-around}.fmapp .ni{font-size:12px!important;padding:9px 0!important}.fmapp .ni span{font-size:12px!important;font-weight:700}.fmapp .ni svg{width:24px;height:24px}"
 "@media(min-width:861px){.fmapp .side{position:fixed!important;top:auto!important;left:0;right:0;bottom:0;height:auto!important;flex-direction:row!important;border-top:1px solid var(--bd);border-right:0;padding:6px 4px;z-index:30}.fmapp .side .brand,.fmapp .side .sidef{display:none}.fmapp .shell{display:block}.fmapp main{padding-bottom:100px;max-width:760px;margin:0 auto}}")

# Feed Mill phone app interface: compact header, one-line sub-tabs, stock card list, bigger bottom bar
rep("function regv(){",open('patches/fmapp.js').read()+"\nfunction regv(){")
rep("const v={dash:()=>monBanner()+dash(),gate:gatev,mon:monv,silo:silov,sale:salev,prod,reg:regv,stock,","const v={dash:()=>monBanner()+dash(),gate:gatev,mon:monv,silo:silov,sale:salev,prod,reg:regv,stock:()=>window.FMAPP?stockApp():stock(),")
rep(" tab(d){tab=d.v;render()},"," tab(d){tab=d.v;render()},\n safil(d){SAF=d.v;render()},\n saop(d){SAO=SAO==d.k?'':d.k;render()},")
rep("@media(min-width:861px){.fmmob{display:none!important}}","@media(min-width:861px){.fmmob{display:none!important}}"
 ".fmapp #nsrMods{display:none!important}.fmapp body{background:var(--bg)}"
 ".fmapp main{padding:0 14px calc(96px + env(safe-area-inset-bottom,0px))!important}"
 ".fmapp .ph{position:sticky;top:0;z-index:20;margin:0 -14px 12px;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 10px;background:var(--brn,#6a4d35);color:#fff;display:flex;align-items:center;justify-content:space-between;flex-wrap:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.15)}"
 ".fmapp .ph h1{font-size:20px!important;color:#fff!important;margin:0}.fmapp .ph h1::before{content:'NSR Feed Mill';display:block;font:700 10.5px Manrope,sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:.75}.fmapp .ph h1::after{display:none!important}.fmapp .ph p{display:none}"
 ".fmapp .ph .acts .pill{background:rgba(255,255,255,.14);color:#fff;border:0;font-size:11px}.fmapp .ph .acts .pill:not(:first-of-type),.fmapp .ph .fmchip{display:none}.fmapp .ph .acts .fmmob{display:none}"
 ".fmapp .seg{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto;max-width:100%;scrollbar-width:none;margin-bottom:10px}.fmapp .seg::-webkit-scrollbar{display:none}.fmapp .seg button{flex:none;white-space:nowrap;padding:9px 14px}"
 ".fmapp input,.fmapp select,.fmapp textarea{font-size:16px!important;min-height:44px}.fmapp button{min-height:40px}.fmapp .panel,.fmapp .card{border-radius:16px}"
 ".fmapp .sheds .row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.fmapp .sheds small{grid-column:1/-1;margin-top:4px}.fmapp .sheds button{padding:9px 0;font-size:13px}"
 ".fmapp .side{bottom:0!important;height:auto!important;min-height:66px;padding:6px 10px calc(6px + env(safe-area-inset-bottom,0px))!important;gap:8px!important;background:var(--sf)!important;box-shadow:0 -6px 20px rgba(0,0,0,.08)}"
 ".fmapp .ni{border-radius:14px!important;flex:1;gap:3px!important;min-height:54px}.fmapp .ni span{display:block!important;line-height:1.1}.fmapp .ph .acts .pill:first-of-type{font-size:0;padding:6px;gap:0}.fmapp .bn[style*=\"var(--bd)\"]{display:none}.fmapp .sheds .row{grid-template-columns:repeat(5,minmax(0,1fr))}.fmapp .sheds button{white-space:nowrap;font-size:12px!important}"
 ".fmapp .ni.on{background:var(--brbg)!important;color:var(--brt)!important}"
 ".fa-tot{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:10px}.fa-tot div{background:var(--sf);border:1px solid var(--bd);border-radius:14px;padding:10px 12px}.fa-tot small{display:block;color:var(--mu);font-size:11.5px}.fa-tot b{font-size:18px}.fa-tot .bad b{color:var(--bad)}"
 ".fa-search{width:100%;border-radius:12px;margin-bottom:8px}.fa-chips{display:flex;gap:6px;overflow-x:auto;margin-bottom:10px;scrollbar-width:none}.fa-chip{flex:none;border-radius:99px!important;padding:7px 14px!important;min-height:0!important}.fa-chip.on{background:var(--brn,#6a4d35)!important;color:#fff!important;border-color:transparent!important}"
 ".fa-list{display:flex;flex-direction:column;gap:8px}.fa-card{background:var(--sf);border:1px solid var(--bd);border-radius:14px;padding:12px 14px;cursor:pointer}.fa-card.low{border-color:var(--bad);box-shadow:inset 4px 0 0 var(--bad)}"
 ".fa-row{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.fa-row small{display:block;color:var(--mu);font-size:12px}.fa-q{text-align:right}.fa-q b{font-size:19px}.fa-card.low .fa-q b{color:var(--bad)}"
 ".fa-split{display:flex;gap:14px;margin-top:6px;font-size:12.5px;color:var(--mu)}.fa-split span:last-child{margin-left:auto}.fa-split b{color:var(--ink)}"
 ".fa-more{display:grid;grid-template-columns:1fr auto;gap:4px 10px;margin-top:10px;padding-top:10px;border-top:1px dashed var(--bd);font-size:13px}.fa-more span{color:var(--mu)}.fa-more b{text-align:right}"
 ".fa-empty{text-align:center;color:var(--mu);padding:30px}.fa-wide{width:100%;margin-top:14px;padding:14px;border-radius:14px;font-weight:700}")
s=s.replace('</head>','<link rel="stylesheet" href="../corp.css"></head>',1)
os.makedirs('app/feedmill',exist_ok=True)
try:
  _UPD=UPD.replace('__SWPATH__','../sw.js');_V2=re.search(r"nsr-v\d+",open('static/sw.js').read()).group(0)
  _i=s.rfind('</script>');s=s[:_i]+_UPD.replace('__APPVER__',_V2)+'\n'+s[_i:]
except NameError: pass
open('app/feedmill/index.html','w').write(s)
import json as _j
_j.dump({'name':'NSR Feed Mill','short_name':'Feed Mill','description':'Feed mill gate entry, formulas and stock','id':'/feedmill/','start_url':'./?app=1','scope':'./','display':'standalone','orientation':'portrait','background_color':'#24180f','theme_color':'#6a4d35','icons':[{'src':'../icons/icon-192.png','sizes':'192x192','type':'image/png'},{'src':'../icons/icon-512.png','sizes':'512x512','type':'image/png'},{'src':'../icons/icon-512-maskable.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open('app/feedmill/fm-manifest.json','w'),indent=1)
print('feedmill ok',len(s))

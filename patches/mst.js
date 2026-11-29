
/* ================= MASTERS (from HenKart): accounts, groups, items, vendors, flocks, cost centres … =================
   Collection `mst/{type}` = {rows:[{c,n,…}], ts, by, src}. Import once from the HenKart masters file; then add/edit here. */
const MS={tab:'accounts',q:'',docs:{},sub:null,edit:null,lim:150};
const MSTYPES=[['accounts',L2('Accounts','கணக்குகள்')],['groups',L2('Groups','குழுக்கள்')],['parentGroups',L2('Main groups','முதன்மை குழுக்கள்')],['items',L2('Items','பொருட்கள்')],['vendors',L2('Vendors','விற்பனையாளர்கள்')],['flocks',L2('Flocks','மந்தைகள்')],['costCentres',L2('Cost centres','செலவு மையங்கள்')],['godowns',L2('Godowns','கிடங்குகள்')],['departments',L2('Departments','துறைகள்')],['vehicles',L2('Vehicles','வாகனங்கள்')],['reasonsDocs',L2('Doc types','ஆவண வகைகள்')],['places',L2('Places','இடங்கள்')]];
function msWatch(){if(!MS.sub&&db&&db.collection)MS.sub=db.collection('mst').onSnapshot(q=>{const o={};q.docs.forEach(d=>o[d.id]=d.data());MS.docs=o;if(cur==='mst'){const a=document.activeElement;if(!(a&&a.id==='msQ'))V.mst.draw()}},e=>{MS.sub=null;console.warn('mst',e)})}
const msRows=k=>((MS.docs[k]||{}).rows)||[];
const msLk=k=>(((MS.docs.lookups||{}).map||{})[k])||[];
const msName=(list,c)=>{const r=list.find(x=>x.c===c);return r?r.n:''};
/* account → group (first 7 digits) → main group (longest matching prefix) */
function msGroupOf(code){const g=msRows('groups').find(x=>x.c===String(code).slice(0,7));return g||null}
function msParentOf(gc){gc=String(gc||'');const P=msRows('parentGroups');for(const n of [5,4,3]){const p=P.find(x=>x.c===gc.slice(0,n).padEnd(7,'0'));if(p)return p}return null}
const MSACT={BA:L2('Bank','வங்கி'),CA:L2('Cash','ரொக்கம்'),CL:L2('Control','கட்டுப்பாடு'),NA:L2('Normal','சாதாரண'),SL:L2('Sub-ledger','துணை கணக்கு')};
/* HenKart raw file → Firestore-safe rows (no nested arrays) */
function msFromHenkart(m){const pair=a=>(a||[]).map(x=>({c:String(x[0]),n:String(x[1]||'')}));const out={};
 out.accounts=(m.accounts||[]).map(x=>({c:String(x[0]),n:String(x[1]||''),t:String(x[2]||''),x:String(x[3]||'')}));
 out.groups=(m.groups||[]).map(x=>({c:String(x[0]),n:String(x[1]||''),l:lpN(x[2])}));
 ['parentGroups','items','vendors','flocks','vehicles','costCentres','departments','reasonsDocs','places'].forEach(k=>out[k]=pair(m[k]));
 out.godowns=[];Object.entries(m.godowns||{}).forEach(([b,a])=>(a||[]).forEach(x=>out.godowns.push({c:String(x[0]),n:String(x[1]||'').replace(/\.$/,'').trim(),b})));
 const lk={};Object.entries(m.lookups||{}).forEach(([k,a])=>lk[k]=pair(a));out.lookups=lk;return out}
function msCols(k){const it=msLk('itemTypes');switch(k){
 case 'accounts':return [[L2('Code','குறி'),r=>r.c],[L2('Account','கணக்கு'),r=>r.n],[L2('Type','வகை'),r=>MSACT[r.t]||r.t||'—'],[L2('Group','குழு'),r=>{const g=msGroupOf(r.c);return g?g.n:'—'}],[L2('Main group','முதன்மை'),r=>{const g=msGroupOf(r.c),p=g&&msParentOf(g.c);return p?p.n:'—'}]];
 case 'groups':return [[L2('Code','குறி'),r=>r.c],[L2('Group','குழு'),r=>r.n],[L2('Main group','முதன்மை'),r=>{const p=msParentOf(r.c);return p?p.n:'—'}],[L2('Accounts','கணக்குகள்'),r=>msRows('accounts').filter(a=>a.c.slice(0,7)===r.c).length]];
 case 'items':return [[L2('Code','குறி'),r=>r.c],[L2('Item','பொருள்'),r=>r.n],[L2('Type','வகை'),r=>msName(it,r.c.slice(0,2))||r.c.slice(0,2)]];
 case 'godowns':return [[L2('Code','குறி'),r=>r.c],[L2('Godown','கிடங்கு'),r=>r.n],[L2('Branch','கிளை'),r=>r.b]];
 default:return [[L2('Code','குறி'),r=>r.c],[L2('Name','பெயர்'),r=>r.n]]}}

V.mst={mount(el){this.el=el;msWatch();if(typeof hkgWatch==='function'&&lpOff())hkgWatch();this.draw()},update(){},
draw(){const el=this.el||$('#view'),k=MS.tab,R=msRows(k),q=MS.q.trim().toUpperCase(),mg=lpMg(),cols=msCols(k),meta=MS.docs[k]||{};
 const F=q?R.filter(r=>(r.c+' '+r.n+' '+cols.slice(2).map(c=>c[1](r)).join(' ')).toUpperCase().includes(q)):R;
 const empty=!Object.keys(MS.docs).length;
 el.innerHTML=`<div class="card"><h2>🗂️ ${L2('Masters','மாஸ்டர்கள்')}</h2><div class="muted">${L2('Accounts, groups, items, vendors, flocks and other masters from HenKart – one list for every module.','HenKart மாஸ்டர்கள் – அனைத்து பகுதிகளுக்கும் ஒரே பட்டியல்.')}</div>
 ${MS.docs.hkinfo2&&typeof hkVerify==='function'?(()=>{const v=hkVerify();return `<div class="alert ${v.bad?'a':''}" style="margin-top:8px">${L2('HenKart vouchers','HenKart வவுச்சர்கள்')}: ${(MS.docs.hkinfo2.lines||0).toLocaleString('en-IN')} ${L2('ledger lines to','வரிகள்')} ${esc(MS.docs.hkinfo2.asOf||'')} · ${L2('closing check','இறுதி சரிபார்ப்பு')}: <b>${v.ok}/${v.n}</b> ${L2('accounts match HenKart','கணக்குகள் பொருந்துகின்றன')}${v.bad?` · ${v.bad} ${L2('differ','வேறுபடுகின்றன')} (${esc(v.sample.join(', '))})`:' ✓'}</div>`})():''}${empty?`<div class="alert a" style="margin-top:8px">${L2('No masters yet.','மாஸ்டர்கள் இல்லை.')} ${mg?L2('Import the HenKart masters file below.','கீழே HenKart கோப்பை இறக்கவும்.'):L2('Management imports them.','நிர்வாகம் இறக்கும்.')}</div>`:''}
 ${mg?`<div class="row" style="margin-top:8px;align-items:center"><label class="ghost btn" style="cursor:pointer">⬆️ ${L2('Import HenKart file (.json)','HenKart கோப்பு இறக்கு')}<input type="file" id="msFile" accept=".json,application/json" style="display:none"></label><small class="muted">${(MS.docs.accounts&&MS.docs.accounts.src)?esc(MS.docs.accounts.src):''}</small></div>`:''}
 <div class="tabs" style="margin-top:10px;flex-wrap:wrap">${MSTYPES.map(([t2,l])=>`<button data-mst="${t2}" class="${k===t2?'on':''}">${l} <small>${msRows(t2).length||''}</small></button>`).join('')}</div></div>
 <div class="card"><div class="row" style="align-items:flex-end"><div style="flex:3"><label class="f">${L2('Search','தேடு')}</label><input id="msQ" value="${esc(MS.q)}" placeholder="${L2('code or name','குறி அல்லது பெயர்')}"></div>${mg?`<div><button id="msAdd">＋ ${L2('Add','சேர்')}</button></div>`:''}</div>
 ${MS.edit?this.form(k):''}
 <div class="muted" style="margin:8px 0">${F.length.toLocaleString('en-IN')} ${L2('of','/')} ${R.length.toLocaleString('en-IN')}${meta.ts?' · '+L2('updated','புதுப்பிப்பு')+' '+esc(fmtDate(new Date(meta.ts).toISOString().slice(0,10)))+' · '+esc(meta.by||''):''}</div>
 <div style="overflow:auto"><table class="lp-t"><tr>${cols.map(c=>`<th>${c[0]}</th>`).join('')}${mg?'<th></th>':''}</tr>${F.slice(0,MS.lim).map(r=>`<tr>${cols.map(c=>`<td>${esc(String(c[1](r)))}</td>`).join('')}${mg?`<td><button class="ghost" data-mse="${esc(r.c)}" style="padding:2px 8px">✎</button></td>`:''}</tr>`).join('')||`<tr><td colspan="${cols.length+1}" class="muted">—</td></tr>`}</table></div>
 ${F.length>MS.lim?`<button class="ghost wide" id="msMore" style="margin-top:8px">${L2('Show more','மேலும்')} (${(F.length-MS.lim).toLocaleString('en-IN')})</button>`:''}</div>`;
 el.querySelectorAll('[data-mst]').forEach(b=>b.onclick=()=>{MS.tab=b.dataset.mst;MS.edit=null;MS.lim=150;this.draw()});
 const qi=$('#msQ');qi.oninput=()=>{MS.q=qi.value;MS.lim=150;clearTimeout(this._t);this._t=setTimeout(()=>{this.draw();const n=$('#msQ');n.focus();n.setSelectionRange(n.value.length,n.value.length)},250)};
 const mo=$('#msMore');if(mo)mo.onclick=()=>{MS.lim+=300;this.draw()};
 const ad=$('#msAdd');if(ad)ad.onclick=()=>{MS.edit={isNew:true,c:'',n:'',t:'NA',b:''};this.draw()};
 el.querySelectorAll('[data-mse]').forEach(b=>b.onclick=()=>{MS.edit={...msRows(k).find(r=>r.c===b.dataset.mse)};this.draw()});
 const fi=$('#msFile');if(fi)fi.onchange=()=>this.imp(fi.files[0]);
 const sv=$('#msSave');if(sv)sv.onclick=()=>this.save();const cx=$('#msCancel');if(cx)cx.onclick=()=>{MS.edit=null;this.draw()}},
form(k){const e=MS.edit;return `<div class="card" style="background:var(--pri-soft,#f3f5fa);margin-top:10px"><div class="row"><div><label class="f">${L2('Code','குறி')}</label><input id="msC" value="${esc(e.c)}" ${e.isNew?'':'disabled'}></div><div style="flex:2"><label class="f">${L2('Name','பெயர்')}</label><input id="msN" value="${esc(e.n)}"></div>
 ${k==='accounts'?`<div><label class="f">${L2('Type','வகை')}</label><select id="msT">${Object.entries(MSACT).map(([c,l])=>`<option value="${c}"${e.t===c?' selected':''}>${l}</option>`).join('')}</select></div>`:''}${k==='godowns'?`<div><label class="f">${L2('Branch','கிளை')}</label><input id="msB" value="${esc(e.b||'')}"></div>`:''}</div>
 ${k==='accounts'?`<div class="muted">${L2('The first 7 digits of the code decide the group','குறியின் முதல் 7 இலக்கம் = குழு')}${e.c&&msGroupOf(e.c)?': '+esc(msGroupOf(e.c).n):''}</div>`:''}
 <div class="row" style="margin-top:8px"><button id="msSave">💾 ${L2('Save','சேமி')}</button><button class="ghost" id="msCancel">${L2('Cancel','ரத்து')}</button></div></div>`},
async save(){if(!lpMg())return;const k=MS.tab,e=MS.edit,c=($('#msC').value||'').trim().toUpperCase(),n=($('#msN').value||'').trim().toUpperCase();
 if(!c||!n)return toast(L2('Code and name are needed','குறி, பெயர் தேவை'));
 const ref=db.collection('mst').doc(k);
 try{await firebase.firestore().runTransaction(async tx=>{const s=await tx.get(ref),d=s.exists?s.data():{rows:[]},rows=(d.rows||[]).slice(),i=rows.findIndex(r=>r.c===c);
   if(e.isNew&&i>=0)throw new Error(L2('This code already exists','இந்த குறி ஏற்கனவே உள்ளது'));if(!e.isNew&&i<0)throw new Error('not found');
   const o={...(i>=0?rows[i]:{}),c,n};if(k==='accounts')o.t=$('#msT').value;if(k==='godowns')o.b=($('#msB').value||'').trim();if(k==='groups'&&o.l==null)o.l=0;
   if(i>=0)rows[i]=o;else rows.push(o);rows.sort((a,b)=>a.c.localeCompare(b.c,'en',{numeric:true}));tx.set(ref,{...d,rows,ts:Date.now(),by:S.user.name})});
  if(typeof audit==='function')audit('master',k+':'+c,n);MS.edit=null;toast(L2('Saved','சேமிக்கப்பட்டது'));this.draw()}catch(er){toast(er.message||String(er))}},
async imp(file){if(!file||!lpMg())return;let m;try{m=JSON.parse(await file.text())}catch(e){return toast(L2('Not a valid file','சரியான கோப்பு இல்லை'))}
 if(m.hkExport===2){/* HenKart ledgers: opening balances 1 Apr + every GL and sub-ledger entry, per branch */
  if(!confirm(L2('Load HenKart vouchers from 1 April to ','HenKart வவுச்சர்களை ஏற்றவா? ')+(m.asOf||'')+L2('? This replaces earlier HenKart vouchers and balances in NSR.','')))return;
  try{const ts=Date.now(),by=S.user.name;let n=0,docs=0;
   const old=await db.collection('hkgl').get();for(const d of old.docs)await db.collection('hkgl').doc(d.id).delete();
   for(const [br,rows] of Object.entries(m.op||{}))await lpPut('mst','hkop_'+br,{br,asOf:'2026-04-01',rows,ts,by});
   for(const br of Object.keys(m.da||{})){const L=m.da[br]||[];const by_m={};L.forEach(x=>{const k=String(x[1]).slice(0,7);(by_m[k]=by_m[k]||[]).push(x)});
    for(const [mo,arr] of Object.entries(by_m)){for(let i=0;i<arr.length;i+=3500){const part=arr.slice(i,i+3500).map(x=>x.map(v=>String(v==null?'':v).replace(/\|/g,'/')).join('|'));await lpPut('hkgl',br+'_'+mo+'_'+(i/3500),{br,mo,lines:part,ts});docs++;n+=part.length}}}
   await lpPut('mst','hkinfo2',{asOf:m.asOf,pulled:m.pulled,branches:Object.keys(m.da||{}),lines:n,docs,ts,by,names:m.names||{},cl:Object.fromEntries(Object.entries(m.cl||{}).map(([b,r])=>[b,r]))});
   if(typeof audit==='function')audit('master','henkart vouchers',n+' lines');toast(L2('HenKart vouchers loaded: ','HenKart வவுச்சர்கள்: ')+n.toLocaleString('en-IN')+L2(' ledger lines',' வரிகள்'))}catch(e){toast('Import failed: '+(e.message||e.code||e))}return this.draw()}
 if(m.hkExport){/* full HenKart export: balances per branch (sub-ledger trial balance) and stock per godown, plus masters when included */
  if(!confirm(L2('Load HenKart balances and stock as on ','HenKart இருப்புகளை ஏற்றவா? ')+(m.asOf||'')+L2('? Earlier HenKart balances in NSR are replaced.','')))return;
  try{const ts=Date.now(),by=S.user.name,src='HenKart · '+(m.pulled||'');
   for(const [br,rows] of Object.entries(m.tb||{}))await lpPut('mst','hkbal_'+br,{br,asOf:m.asOf,rows,ts,by,src});
   for(const [br,rows] of Object.entries(m.stock||{}))await lpPut('mst','hkstk_'+br,{br,asOf:m.asOf,rows,ts,by,src});
   await lpPut('mst','hkinfo',{asOf:m.asOf,pulled:m.pulled,branches:Object.keys(m.tb||{}),stockBranches:Object.keys(m.stock||{}),ts,by,src,diff:m.diff||null});
   if(m.masters&&m.masters.accounts){const out=msFromHenkart(m.masters);for(const [k,rows] of Object.entries(out)){await lpPut('mst',k,k==='lookups'?{map:rows,ts,by,src}:{rows,ts,by,src})}}
   if(typeof audit==='function')audit('master','henkart import',src);toast(L2('HenKart data loaded','HenKart தரவு ஏற்றப்பட்டது'))}catch(e){toast('Import failed: '+(e.message||e.code||e))}return this.draw()}
 if(!m.accounts||!m.items||!m.vendors)return toast(L2('This is not the HenKart masters file','இது HenKart கோப்பு இல்லை'));
 const out=msFromHenkart(m),have=Object.keys(MS.docs).length;
 if(have&&!confirm(L2('Masters already exist. Replace all lists with this file? Rows added here since the last import will be lost.','ஏற்கனவே உள்ளது. மாற்றவா?')))return;
 const src='HenKart · '+(m.pulled||'')+(m.from?' · '+m.from:''),ts=Date.now(),by=S.user.name;
 try{for(const [k,rows] of Object.entries(out)){const d=k==='lookups'?{map:rows,ts,by,src}:{rows,ts,by,src};await lpPut('mst',k,d)}
  if(typeof audit==='function')audit('master','import',src);toast(L2('Imported: ','இறக்கப்பட்டது: ')+out.accounts.length+' '+L2('accounts','கணக்குகள்')+', '+out.items.length+' '+L2('items','பொருட்கள்')+', '+out.vendors.length+' '+L2('vendors','விற்பனையாளர்கள்'))}
 catch(e){toast('Import failed: '+(e.message||e.code||e))}this.draw()}};

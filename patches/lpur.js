
/* ================= COMMON GATE (Supervisor, Management) + LAYER APPROVED VENDORS + OFFICE PAYMENTS =================
   Raw material: same two-save gate as the feed mill (fm_gate) – weighment, pass/reject, unloading.
   Feed medicine, chick crumble (feed mill) and farm medicine, vaccine, DOC chicks (layer): vendor, product lines with
   quantity, "Add" for more or new products, two photos per product (product · batch code & expiry). Saved in `gin`;
   each department's PO pulls them next. */
const LP={tab:'rm',f:{ph:{vi:[]}},g:{lines:[{}]},u:null,av:{cat:'MED'},fm:{},gin:{},fmv:null,lv:null,busy:'',subs:{}};
const L2=(en,ta)=>LANG==='ta'?ta:en;
const LPCAT=[['FMD','FM',()=>L2('Feed medicine','தீவன மருந்து'),'kg'],['CC','FM',()=>L2('Chick crumble','குஞ்சு தீவனம்'),'bags'],['MED','LY',()=>L2('Farm medicine','பண்ணை மருந்து'),'nos'],['VAC','LY',()=>L2('Vaccine','தடுப்பூசி'),'doses'],['DOC','LY',()=>L2('DOC chicks','ஒரு நாள் குஞ்சுகள்'),'chicks']];
const lpCat=c=>LPCAT.find(z=>z[0]===c)||LPCAT[0];
const lpKey=n=>String(n||'').trim().toUpperCase().replace(/[^A-Z0-9]+/g,'_');
const lpFY=()=>{const d=new Date(),y=d.getFullYear(),m=d.getMonth()+1;return String((m>=4?y+1:y)%100).padStart(2,'0')};
const lpN=v=>Number(String(v??'').replace(/,/g,''))||0;
const lpR=v=>'₹'+lpN(v).toLocaleString('en-IN',{maximumFractionDigits:2});
const lpNow=()=>new Date().toTimeString().slice(0,5);
const lpMg=()=>role()==='admin',lpOff=()=>['chk','admin'].includes(role());
const lpFmMap=()=>(LP.fmv&&LP.fmv.map)||{},lpLyMap=()=>(LP.lv&&LP.lv.map)||{};
const lpMapOf=c=>lpCat(c)[1]==='FM'?lpFmMap():lpLyMap();
function lpVendorsOf(c){const v=new Set();Object.values(lpMapOf(c)).filter(x=>x.cat===c).forEach(x=>(x.vendors||[]).forEach(y=>v.add(y)));return [...v].sort((a,b)=>a.localeCompare(b))}
function lpProdsOf(c,vendor){return Object.values(lpMapOf(c)).filter(x=>x.cat===c&&(!vendor||(x.vendors||[]).some(y=>lpKey(y)===lpKey(vendor)))).sort((a,b)=>a.prod.localeCompare(b.prod))}
function lpShrink(file){return new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const z=Math.min(1,1280/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*z);c.height=Math.round(im.height*z);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.72))};im.onerror=()=>no(new Error('Not an image'));im.src=u})}
async function lpSeq(name,pre){const F=firebase.firestore(),ref=F.doc('seq/'+name),fy=lpFY();return F.runTransaction(async tx=>{const s=await tx.get(ref),d=s.exists?s.data():{},n=lpN(d[fy])+1;tx.set(ref,{...d,[fy]:n});return pre+fy+'/'+n})}
async function lpPut(coll,id,obj,merge){const p=db.collection(coll).doc(id).set(obj,merge?{merge:true}:undefined);await (typeof soon==='function'&&FB?soon(p):p)}
function lpSub(k,ref,fn){if(LP.subs[k]||!db)return;LP.subs[k]=ref.onSnapshot(fn,e=>console.warn(k,e))}
function lpWatch(){if(!db||!db.collection)return;
 lpSub('fmv',db.doc('fm_cfg/vendors'),d=>{LP.fmv=d.exists?d.data():{};lpRedraw()});
 lpSub('lv',db.doc('settings/lvendors'),d=>{LP.lv=d.exists?d.data():{};lpRedraw()});
 lpSub('fm',db.collection('fm_gate'),q=>{const o={};q.docs.forEach(d=>o[d.id]=d.data());LP.fm=o;lpRedraw()});
 lpSub('gin',db.collection('gin'),q=>{const o={};q.docs.forEach(d=>o[d.id]=d.data());LP.gin=o;lpRedraw()})}
function lpRedraw(){if(!['gate','lven','pay','pur'].includes(cur))return;const el=$('#view'),a=document.activeElement;if(a&&el.contains(a)&&['INPUT','SELECT','TEXTAREA'].includes(a.tagName))return;V[cur].draw()}
function lpPh(k,lab,v,multi){const has=multi?(v||[]).length:!!v;return `<label class="lp-ph${has?' ok':''}"><span>📷 ${lab}${multi?' <small>(1–3)</small>':''}</span><b>${has?'✓':L2('Required','தேவை')}</b><input type="file" accept="image/*" capture="environment" data-lph="${k}" hidden>${multi?(v||[]).map(u=>`<img src="${u}" alt="">`).join(''):v?`<img src="${v}" alt="">`:''}</label>`}
const lpChip=s=>`<span class="lp-chip ${/Reject|back/i.test(s)?'r':/Approved|Unloaded|Received|PO done|Paid/.test(s)?'g':'a'}">${esc(s)}</span>`;

V.gate={
mount(el){this.el=el;lpWatch();this.draw()},
update(){lpRedraw()},
draw(){const el=this.el||$('#view'),w=Object.values(LP.fm).filter(e=>e.state==='Waiting unloading').length;
 const tabs=[['rm',L2('Raw material','மூலப்பொருள்')],['unl',L2('Unloading','இறக்குதல்')+(w?' ('+w+')':'')],['med',L2('Medicine · vaccine · crumble · chicks','மருந்து · தடுப்பூசி · குஞ்சு')],['today',L2('Today','இன்று')]];
 el.innerHTML=`<div class="card"><h2>🚚 ${L2('Gate entry','கேட் பதிவு')}</h2><div class="muted">${L2('All goods coming in, for the Feed mill and the Layer. Each department then makes its PO from these entries.','தீவன ஆலை மற்றும் லேயருக்கு வரும் அனைத்து பொருட்களும்.')}</div>
 <div class="tabs" style="margin-top:10px">${tabs.map(([k,l])=>`<button data-lgt="${k}" class="${LP.tab===k?'on':''}">${l}</button>`).join('')}</div></div>${LP.busy?`<div class="alert a">${esc(LP.busy)}</div>`:''}${this[LP.tab]()}`;this.bind(el)},
rm(){const f=LP.f,P=Object.values(lpFmMap()).filter(x=>x.cat==='RM'&&(x.vendors||[]).length).sort((a,b)=>a.prod.localeCompare(b.prod)),x=lpFmMap()[lpKey(f.prod)],vs=x?x.vendors:[];
 return `<div class="card"><h3>${L2('Raw material · save 1','மூலப்பொருள் · சேமிப்பு 1')}</h3>${P.length?'':`<div class="alert a">${L2('No approved raw-material vendors yet (Feed mill → Approved vendors).','அங்கீகரிக்கப்பட்ட விற்பனையாளர் இல்லை.')}</div>`}
 <label class="f">${L2('Product','பொருள்')}</label><select data-lgf="prod"><option value="">—</option>${P.map(y=>`<option${f.prod===y.prod?' selected':''}>${esc(y.prod)}</option>`).join('')}</select>
 <label class="f">${L2('Approved vendor','அங்கீகரிக்கப்பட்ட விற்பனையாளர்')}</label><select data-lgf="vendor" ${vs.length?'':'disabled'}><option value="">—</option>${vs.map(v=>`<option${f.vendor===v?' selected':''}>${esc(v)}</option>`).join('')}</select>
 <div class="row"><div><label class="f">${L2('Vehicle no.','வாகன எண்')}</label><input data-lgf="veh" value="${esc(f.veh||'')}" placeholder="TN 69 AB 1234"></div><div><label class="f">${L2('Net weight on slip (kg)','எடைச் சீட்டு நிகர எடை')}</label><input data-lgf="wt" type="number" inputmode="decimal" value="${esc(f.wt||'')}"></div></div>
 ${lpPh('veh',L2('Vehicle with number plate','வாகனம் (நம்பர் பிளேட்)'),f.ph.veh)}${lpPh('inv',L2('Invoice','பில்'),f.ph.inv)}${lpPh('wb',L2('Weighment slip','எடைச் சீட்டு'),f.ph.wb)}${lpPh('vi',L2('Visual inspection','பார்வை ஆய்வு'),f.ph.vi,1)}
 <div class="row" style="margin-top:10px"><button class="${f.res==='Pass'?'':'ghost'}" data-lgres="Pass">✓ ${L2('Pass','ஏற்பு')}</button><button class="${f.res==='Reject'?'':'ghost'}" data-lgres="Reject">✕ ${L2('Reject','நிராகரி')}</button></div>
 ${f.res==='Reject'?`<label class="f">${L2('Reason','காரணம்')}</label><select data-lgf="why"><option value="">—</option>${['Moisture high','Fungus / smell','Foreign matter','Wrong product','Short weight','Bags damaged','Other'].map(r=>`<option${f.why===r?' selected':''}>${r}</option>`).join('')}</select>`:''}
 <button class="wide" id="lgSave1" style="margin-top:12px" ${LP.busy?'disabled':''}>💾 ${L2('Save 1','சேமி 1')}</button></div>`},
unl(){const W=Object.entries(LP.fm).filter(([k,e])=>e.state==='Waiting unloading').sort((a,b)=>(b[1].ts||0)-(a[1].ts||0));if(!W.length)return `<div class="card muted">${L2('No passed vehicle is waiting.','காத்திருக்கும் வாகனம் இல்லை.')}</div>`;
 const [k,e]=W.find(([k2])=>LP.u&&LP.u.k===k2)||W[0];if(!LP.u||LP.u.k!==k)LP.u={k,load:'',ph:[]};const u=LP.u;
 return `<div class="card"><h3>${L2('Unloading · save 2','இறக்குதல் · சேமிப்பு 2')}</h3>${W.length>1?`<select data-lgu="1">${W.map(([k2,x])=>`<option value="${esc(k2)}"${k2===k?' selected':''}>${esc(x.no)} · ${esc(x.veh)} · ${esc(x.prod)}</option>`).join('')}</select>`:''}
 <div class="lp-3"><div><small>${esc(e.no)}</small><b>${esc(e.veh)}</b></div><div><small>${esc(e.prod)}</small><b>${lpN(e.wt).toLocaleString('en-IN')} kg</b></div><div><small>${esc(e.vendor)}</small><b>${esc(e.t1||'')}</b></div></div>
 <div class="row"><button class="${u.load==='Full'?'':'ghost'}" data-lgload="Full">${L2('Full load','முழு லோடு')}</button><button class="${u.load==='Part'?'':'ghost'}" data-lgload="Part">${L2('Part load','பகுதி லோடு')}</button></div>
 ${lpPh('u0',L2('After unloading photo 1','இறக்கிய பின் படம் 1'),u.ph[0])}${lpPh('u1',L2('After unloading photo 2','இறக்கிய பின் படம் 2'),u.ph[1])}
 <button class="wide" id="lgSave2" style="margin-top:12px" ${LP.busy?'disabled':''}>💾 ${L2('Save 2 · finish','சேமி 2 · முடி')}</button></div>`},
med(){const g=LP.g,c=g.cat||'',vs=c?lpVendorsOf(c):[],P=c&&g.vendor?lpProdsOf(c,g.vendor):[],unit=c?lpCat(c)[3]:'';
 return `<div class="card"><h3>${L2('Medicine · vaccine · crumble · chicks','மருந்து · தடுப்பூசி · குஞ்சு')}</h3>
 <label class="f">${L2('Type','வகை')}</label><select data-lgg="cat"><option value="">—</option>${LPCAT.map(([k,d,n])=>`<option value="${k}"${c===k?' selected':''}>${n()} · ${d==='FM'?L2('Feed mill','தீவன ஆலை'):L2('Layer','லேயர்')}</option>`).join('')}</select>
 <label class="f">${L2('Vendor','விற்பனையாளர்')}</label><select data-lgg="vendor" ${vs.length?'':'disabled'}><option value="">${c&&!vs.length?L2('No approved vendor for this type','அங்கீகரிக்கப்பட்ட விற்பனையாளர் இல்லை'):'—'}</option>${vs.map(v=>`<option${g.vendor===v?' selected':''}>${esc(v)}</option>`).join('')}</select>
 ${g.vendor?g.lines.map((l,i)=>`<div class="lp-line"><div class="row" style="justify-content:space-between"><b>${L2('Product','பொருள்')} ${i+1}</b>${g.lines.length>1?`<button class="ghost lp-x" data-lgdel="${i}">✕ ${L2('Remove','நீக்கு')}</button>`:''}</div>
  ${l.isNew?`<label class="f">${L2('New product name','புதிய பொருள் பெயர்')}</label><input data-lgl="${i}|prod" value="${esc(l.prod||'')}"><small class="muted">${L2('New product: Management approves it with this vendor at the PV.','புதிய பொருள்: நிர்வாகம் ஒப்புதல் தரும்.')}</small> <button class="ghost lp-x" data-lgold="${i}">${L2('Pick from list','பட்டியலில் தேர்வு')}</button>`:
  `<label class="f">${L2('Product','பொருள்')}</label><select data-lgl="${i}|prod"><option value="">—</option>${P.map(p=>`<option${l.prod===p.prod?' selected':''}>${esc(p.prod)}</option>`).join('')}</select><button class="ghost lp-x" data-lgnew="${i}">＋ ${L2('New product','புதிய பொருள்')}</button>`}
  <div class="row"><div><label class="f">${L2('Quantity','அளவு')} (${esc(l.unit||unit)})</label><input data-lgl="${i}|qty" type="number" inputmode="decimal" value="${esc(l.qty||'')}"></div><div><label class="f">${L2('Unit','அலகு')}</label><input data-lgl="${i}|unit" value="${esc(l.unit||unit)}"></div></div>
  ${lpPh('l'+i+'p',L2('Photo 1 · product','படம் 1 · பொருள்'),(l.ph||{}).p)}${lpPh('l'+i+'b',c==='DOC'?L2('Photo 2 · hatchery challan / batch','படம் 2 · ஹேச்சரி சலான்'):L2('Photo 2 · batch code & expiry date','படம் 2 · பேட்ச் எண் & காலாவதி'),(l.ph||{}).b)}</div>`).join('')+
 `<button class="ghost wide" data-lgadd="1" style="margin-top:8px">＋ ${L2('Add product','பொருள் சேர்')}</button>`:''}
 <button class="wide" id="lgSaveM" style="margin-top:12px" ${LP.busy||!g.vendor?'disabled':''}>💾 ${L2('Save','சேமி')}</button>
 <div class="muted" style="margin-top:6px">${L2('Saving gives a GI number. The department then pulls it into its PO, GRN and purchase voucher.','சேமித்ததும் GI எண் கிடைக்கும்.')}</div></div>`},
today(){const T=today(),A=Object.values(LP.fm).filter(e=>e.date===T).map(e=>({no:e.no,t:e.prod+' · '+e.vendor,s:e.state,q:lpN(e.wt).toLocaleString('en-IN')+' kg'})),B=Object.values(LP.gin).filter(e=>e.date===T).map(e=>({no:e.no,t:(e.lines||[]).map(l=>l.prod).join(', ')+' · '+e.vendor,s:e.state,q:(e.lines||[]).length+' '+L2('items','பொருள்')}));
 const R=A.concat(B).sort((a,b)=>String(b.no).localeCompare(String(a.no)));return `<div class="card">${R.map(r=>`<div class="row" style="justify-content:space-between;border-top:1px solid var(--line);padding:6px 0"><span><b>${esc(r.no)}</b> ${esc(r.t)}<br><small class="muted">${esc(r.q)}</small></span>${lpChip(r.s)}</div>`).join('')||`<div class="muted">—</div>`}</div>`},
bind(el){const me=this;
 el.querySelectorAll('[data-lgt]').forEach(b=>b.onclick=()=>{LP.tab=b.dataset.lgt;me.draw()});
 el.querySelectorAll('[data-lgf]').forEach(i=>{const k=i.dataset.lgf;if(i.tagName==='SELECT')i.onchange=()=>{LP.f[k]=i.value;if(k==='prod')LP.f.vendor='';me.draw()};else i.oninput=()=>{LP.f[k]=i.value}});
 el.querySelectorAll('[data-lgg]').forEach(i=>i.onchange=()=>{LP.g[i.dataset.lgg]=i.value;if(i.dataset.lgg==='cat'){LP.g.vendor='';LP.g.lines=[{}]}if(i.dataset.lgg==='vendor')LP.g.lines=[{}];me.draw()});
 el.querySelectorAll('[data-lgl]').forEach(i=>{const [n,k]=i.dataset.lgl.split('|'),L=LP.g.lines[+n];if(i.tagName==='SELECT')i.onchange=()=>{L[k]=i.value;const p=lpMapOf(LP.g.cat)[lpKey(i.value)];if(p&&p.unit)L.unit=p.unit;me.draw()};else i.oninput=()=>{L[k]=i.value}});
 el.querySelectorAll('[data-lgnew]').forEach(b=>b.onclick=()=>{const L=LP.g.lines[+b.dataset.lgnew];L.isNew=true;L.prod='';me.draw()});
 el.querySelectorAll('[data-lgold]').forEach(b=>b.onclick=()=>{const L=LP.g.lines[+b.dataset.lgold];L.isNew=false;L.prod='';me.draw()});
 el.querySelectorAll('[data-lgadd]').forEach(b=>b.onclick=()=>{LP.g.lines.push({});me.draw()});
 el.querySelectorAll('[data-lgdel]').forEach(b=>b.onclick=()=>{LP.g.lines.splice(+b.dataset.lgdel,1);me.draw()});
 el.querySelectorAll('[data-lgu]').forEach(i=>i.onchange=()=>{LP.u={k:i.value,load:'',ph:[]};me.draw()});
 el.querySelectorAll('[data-lgres]').forEach(b=>b.onclick=()=>{LP.f.res=b.dataset.lgres;me.draw()});
 el.querySelectorAll('[data-lgload]').forEach(b=>b.onclick=()=>{LP.u.load=b.dataset.lgload;me.draw()});
 el.querySelectorAll('[data-lph]').forEach(i=>i.onchange=async()=>{if(!i.files[0])return;const k=i.dataset.lph;try{const d=await lpShrink(i.files[0]);
   if(k[0]==='u')LP.u.ph[+k[1]]=d;else if(k==='vi')LP.f.ph.vi=(LP.f.ph.vi||[]).concat(d).slice(-3);else if(/^l\d+[pb]$/.test(k)){const L=LP.g.lines[+k.slice(1,-1)];(L.ph=L.ph||{})[k.slice(-1)]=d}else LP.f.ph[k]=d}catch(e){toast(e.message)}me.draw()});
 if($('#lgSave1'))$('#lgSave1').onclick=()=>me.save1();if($('#lgSave2'))$('#lgSave2').onclick=()=>me.save2();if($('#lgSaveM'))$('#lgSaveM').onclick=()=>me.saveM()},
async save1(){const f=LP.f,x=lpFmMap()[lpKey(f.prod)],miss=[];if(!f.prod)miss.push('product');if(!f.vendor)miss.push('vendor');if(!(f.veh||'').trim())miss.push('vehicle no.');if(!(lpN(f.wt)>0))miss.push('net weight');['veh','inv','wb'].forEach(k=>{if(!f.ph[k])miss.push(k+' photo')});if(!(f.ph.vi||[]).length)miss.push('inspection photo');if(!f.res)miss.push('pass or reject');if(f.res==='Reject'&&!f.why)miss.push('reason');
 if(miss.length)return toast(L2('Missing: ','விடுபட்டது: ')+miss.join(', '));
 try{LP.busy=L2('Saving… uploading photos','சேமிக்கிறது…');this.draw();const no=await lpSeq('gate','GE'),id=no.replace(/\//g,'-'),ph={vi:[]};for(const k of ['veh','inv','wb'])ph[k]=await toStore('gate/'+id+'/'+k+'.jpg',f.ph[k]);for(let i=0;i<f.ph.vi.length;i++)ph.vi.push(await toStore('gate/'+id+'/vi'+(i+1)+'.jpg',f.ph.vi[i]));
  await lpPut('fm_gate',id,{no,date:today(),ts:Date.now(),t1:lpNow(),by:S.user.name,cat:'RM',prod:x?x.prod:f.prod,vendor:f.vendor,veh:f.veh.trim().toUpperCase(),wt:lpN(f.wt),ph,res:f.res,why:f.why||'',state:f.res==='Reject'?'Rejected':'Waiting unloading'});
  LP.f={ph:{vi:[]}};LP.busy='';if(f.res==='Pass'){LP.tab='unl';LP.u={k:id,load:'',ph:[]}}toast(no+(f.res==='Reject'?L2(' rejected',' நிராகரிக்கப்பட்டது'):L2(' passed · unload now',' ஏற்பு · இறக்கவும்')))}catch(e){LP.busy='';toast('Not saved: '+(e.message||e.code||e))}this.draw()},
async save2(){const u=LP.u,e=LP.fm[u.k];if(!e)return;if(!u.load)return toast(L2('Full or part load?','முழு / பகுதி லோடு?'));if(!(u.ph[0]&&u.ph[1]))return toast(L2('Take both photos','இரண்டு படமும் எடுக்கவும்'));
 try{LP.busy=L2('Saving… uploading photos','சேமிக்கிறது…');this.draw();const uph=[await toStore('gate/'+u.k+'/u1.jpg',u.ph[0]),await toStore('gate/'+u.k+'/u2.jpg',u.ph[1])];
  await lpPut('fm_gate',u.k,{...e,load:u.load,uph,t2:lpNow(),by2:S.user.name,state:'Unloaded'});LP.u=null;LP.busy='';LP.tab='today';toast(e.no+L2(' finished',' முடிந்தது'))}catch(x){LP.busy='';toast('Not saved: '+(x.message||x.code||x))}this.draw()},
async saveM(){const g=LP.g,miss=[];if(!g.cat)miss.push('type');if(!g.vendor)miss.push('vendor');g.lines.forEach((l,i)=>{const n=L2('product ','பொருள் ')+(i+1);if(!(l.prod||'').trim())miss.push(n+' name');if(!(lpN(l.qty)>0))miss.push(n+' qty');if(!(l.ph&&l.ph.p))miss.push(n+' photo 1');if(!(l.ph&&l.ph.b))miss.push(n+' photo 2')});
 if(miss.length)return toast(L2('Missing: ','விடுபட்டது: ')+miss.join(', '));
 try{LP.busy=L2('Saving… uploading photos','சேமிக்கிறது…');this.draw();const no=await lpSeq('gin','GI'),id=no.replace(/\//g,'-'),lines=[];
  for(let i=0;i<g.lines.length;i++){const l=g.lines[i],p=lpMapOf(g.cat)[lpKey(l.prod)];lines.push({prod:p?p.prod:l.prod.trim(),isNew:!p,qty:lpN(l.qty),unit:l.unit||(p&&p.unit)||lpCat(g.cat)[3],ph:{p:await toStore('gin/'+id+'/'+(i+1)+'p.jpg',l.ph.p),b:await toStore('gin/'+id+'/'+(i+1)+'b.jpg',l.ph.b)}})}
  await lpPut('gin',id,{id,no,date:today(),ts:Date.now(),t:lpNow(),by:S.user.name,dept:lpCat(g.cat)[1],cat:g.cat,vendor:g.vendor,lines,state:'Received'});
  LP.g={lines:[{}]};LP.busy='';LP.tab='today';toast(no+L2(' saved · '+(lines.length)+' products',' சேமிக்கப்பட்டது'))}catch(e){LP.busy='';toast('Not saved: '+(e.message||e.code||e))}this.draw()}};

/* ---------- Layer approved vendors (farm medicine, vaccine, DOC chicks) ---------- */
V.lven={mount(el){this.el=el;lpWatch();this.draw()},update(){lpRedraw()},
draw(){const el=this.el||$('#view'),m=lpLyMap(),mg=lpMg(),f=LP.av,LC=LPCAT.filter(c=>c[1]==='LY');
 el.innerHTML=`<div class="card"><h2>✅ ${L2('Approved vendors · Layer','அங்கீகரிக்கப்பட்ட விற்பனையாளர்')}</h2><div class="muted">${L2('Farm medicine, vaccines and DOC chicks may only be bought from these vendors. Feed raw material, feed medicine and chick crumble vendors are kept in the Feed mill.','பண்ணை மருந்து, தடுப்பூசி, குஞ்சுகள் இந்த விற்பனையாளர்களிடம் மட்டும்.')}</div></div>
 ${mg?`<div class="card"><h3>${L2('Add','சேர்')}</h3><div class="row"><div><label class="f">${L2('Type','வகை')}</label><select data-lav="cat">${LC.map(([k,d,n])=>`<option value="${k}"${f.cat===k?' selected':''}>${n()}</option>`).join('')}</select></div>
 <div><label class="f">${L2('Product','பொருள்')}</label><input data-lav="prod" list="lavp" value="${esc(f.prod||'')}"><datalist id="lavp">${Object.values(m).filter(x=>x.cat===f.cat).map(x=>`<option value="${esc(x.prod)}">`).join('')}</datalist></div></div>
 <div class="row"><div><label class="f">${L2('Vendor','விற்பனையாளர்')}</label><input data-lav="vendor" list="lavv" value="${esc(f.vendor||'')}"><datalist id="lavv">${[...new Set(Object.values(m).flatMap(x=>x.vendors||[]))].map(v=>`<option value="${esc(v)}">`).join('')}</datalist></div><div><label class="f">${L2('Unit','அலகு')}</label><input data-lav="unit" value="${esc(f.unit||lpCat(f.cat)[3])}"></div></div>
 <button class="wide" id="lavAdd">${L2('Approve vendor','அங்கீகரி')}</button></div>`:`<div class="alert a">${L2('Only Management can change this list.','நிர்வாகம் மட்டுமே மாற்ற முடியும்.')}</div>`}
 ${LC.map(([c,d,n])=>{const R=Object.values(m).filter(x=>x.cat===c&&(x.vendors||[]).length).sort((a,b)=>a.prod.localeCompare(b.prod));return `<div class="card"><h3>${n()} <small class="muted">(${R.length})</small></h3>${R.map(x=>`<div style="border-top:1px solid var(--line);padding:6px 0"><b>${esc(x.prod)}</b> <small class="muted">${esc(x.unit||'')}</small><div>${x.vendors.map(v=>`<span class="lp-chip g" style="margin:2px">${esc(v)}${mg?` <button class="lp-x" data-lavdel="${esc(lpKey(x.prod))}|${esc(v)}" aria-label="Remove ${esc(v)}">✕</button>`:''}</span>`).join(' ')}</div></div>`).join('')||'<div class="muted">—</div>'}</div>`}).join('')}`;
 el.querySelectorAll('[data-lav]').forEach(i=>{const k=i.dataset.lav;if(i.tagName==='SELECT')i.onchange=()=>{LP.av={cat:i.value};this.draw()};else i.oninput=()=>{LP.av[k]=i.value}});
 if($('#lavAdd'))$('#lavAdd').onclick=async()=>{const p=(f.prod||'').trim(),v=(f.vendor||'').trim();if(!p||!v)return toast(L2('Product and vendor?','பொருள், விற்பனையாளர்?'));const M=JSON.parse(JSON.stringify(m)),k=lpKey(p),x=M[k]=M[k]||{cat:f.cat,prod:p,unit:f.unit||lpCat(f.cat)[3],vendors:[]};if(x.vendors.some(y=>lpKey(y)===lpKey(v)))return toast(L2('Already approved','ஏற்கனவே உள்ளது'));x.vendors.push(v);await lpPut('settings','lvendors',{map:M,ts:Date.now(),by:S.user.name});LP.av={cat:f.cat};toast(v+' ✓ '+p)};
 el.querySelectorAll('[data-lavdel]').forEach(b=>b.onclick=async()=>{const [k,v]=b.dataset.lavdel.split('|'),M=JSON.parse(JSON.stringify(m));if(!M[k])return;M[k].vendors=M[k].vendors.filter(y=>y!==v);await lpPut('settings','lvendors',{map:M,ts:Date.now(),by:S.user.name});toast(v+' ✕')})}};

/* ---------- Office payments: every approved purchase ---------- */
V.pay={tab:'due',f:{},
mount(el){this.el=el;lpWatch();if(typeof puWatch==='function')puWatch();if(typeof tdWatch==='function')tdWatch();this.draw()},
update(){lpRedraw()},
rows(){return Object.entries(LP.fm).filter(([k,e])=>e.state==='Approved').map(([k,e])=>({src:'fm_gate',id:k,no:e.no,div:L2('Feed mill','தீவன ஆலை'),ap:e.appr&&e.appr.ts,prod:e.prod,vendor:e.vendor,qty:e.wt,unit:'kg',rate:e.rate,amt:lpN(e.wt)*lpN(e.rate),pay:e.pay})).concat(typeof puList==='function'?puList('Posted').map(e=>({src:'pur',id:e.id,no:e.pv.no,div:(e.dept==='FM'?L2('Feed mill','தீவன ஆலை'):L2('Layer','லேயர்'))+' · '+e.grn.no+(e.note?' · '+e.note.no:''),ap:e.pv.ts,prod:e.grn.lines.map(l=>l.prod).join(', '),vendor:e.vendor,qty:e.grn.lines.reduce((a,l)=>a+lpN(l.recv),0),unit:e.grn.lines.length>1?L2('items','பொருட்கள்'):(e.grn.lines[0]||{}).unit||'',rate:e.grn.lines.length>1?0:lpN((e.grn.lines[0]||{}).po),amt:lpN(e.pv.acc),pay:e.pay})):[]).concat(typeof tdList==='function'?tdList('pur','Confirmed').map(e=>({src:'trd',id:e.id,no:e.no,div:L2('Trading · egg purchase','வர்த்தகம் · முட்டை கொள்முதல்'),ap:e.conf.ts,prod:tdGtxt(e.g),vendor:e.vendN,qty:tdTr(e.g),unit:L2('trays','அட்டை'),rate:0,amt:lpN(e.conf.value),pay:e.pay})):[]).sort((a,b)=>(a.ap||0)-(b.ap||0))},
draw(){const el=this.el||$('#view'),R=this.rows(),due=R.filter(r=>!r.pay),paid=R.filter(r=>r.pay).sort((a,b)=>(b.pay.ts||0)-(a.pay.ts||0)),tot=due.reduce((a,r)=>a+r.amt,0);
 el.innerHTML=`<div class="card"><h2>💳 ${L2('Payments to suppliers','விற்பனையாளர் பணம்')}</h2><div class="muted">${L2('Approved purchases of every department. The Office pays from here.','அனைத்து பிரிவின் ஒப்புதல் பெற்ற கொள்முதல். அலுவலகம் செலுத்தும்.')}</div>
 <div class="lp-3" style="margin-top:10px"><div><small>${L2('To pay','செலுத்த வேண்டியது')}</small><b>${lpR(tot)}</b><small>${due.length} ${L2('bills','பில்கள்')}</small></div><div><small>${L2('Paid','செலுத்தப்பட்டது')}</small><b>${lpR(paid.reduce((a,r)=>a+lpN(r.pay.amt),0))}</b><small>${paid.length} ${L2('bills','பில்கள்')}</small></div><div><small>${L2('Oldest unpaid','பழைய நிலுவை')}</small><b>${due.length?Math.round((Date.now()-(due[0].ap||Date.now()))/864e5)+' '+L2('days','நாள்'):'—'}</b></div></div>
 <div class="tabs"><button data-pyt="due" class="${this.tab==='due'?'on':''}">${L2('To pay','செலுத்த')} (${due.length})</button><button data-pyt="paid" class="${this.tab==='paid'?'on':''}">${L2('Paid','செலுத்தியது')}</button></div></div>
 <div class="card" style="overflow:auto"><table class="lp-t"><tr><th>No.</th><th>${L2('Vendor · product','விற்பனையாளர்')}</th><th>${L2('Amount','தொகை')}</th><th>${this.tab==='due'?L2('Age','நாட்கள்'):L2('Payment','பணம்')}</th>${this.tab==='due'?'<th></th>':''}</tr>
 ${(this.tab==='due'?due:paid).map(r=>`<tr><td><b>${esc(r.no)}</b><br><small class="muted">${esc(r.div)}</small></td><td>${esc(r.vendor)}<br><small class="muted">${esc(r.prod)} · ${lpN(r.qty).toLocaleString('en-IN')} ${esc(r.unit)} × ${lpR(r.rate)}</small></td><td><b>${lpR(r.amt)}</b></td>
 <td>${r.pay?`${esc(r.pay.no)}<br><small class="muted">${esc(fmtDate(r.pay.date))} · ${esc(r.pay.mode)}${r.pay.ref?' · '+esc(r.pay.ref):''}</small>`:Math.max(0,Math.round((Date.now()-(r.ap||Date.now()))/864e5))+' '+L2('days','நாள்')}</td>
 ${this.tab==='due'?`<td>${this.f.id===r.id?`<div class="row" style="gap:6px;flex-wrap:wrap"><select id="pyMode"><option>Bank transfer</option><option>Cheque</option><option>UPI</option><option>Cash</option></select><input id="pyRef" placeholder="UTR / cheque no." style="width:130px"><input id="pyDate" type="date" value="${today()}"><button data-pyok="${esc(r.id)}">${L2('Mark paid','செலுத்தியது')}</button></div>`:`<button data-pyopen="${esc(r.id)}">${L2('Pay','செலுத்து')}</button>`}</td>`:''}</tr>`).join('')||'<tr><td colspan="5" class="muted">—</td></tr>'}</table></div>`;
 el.querySelectorAll('[data-pyt]').forEach(b=>b.onclick=()=>{this.tab=b.dataset.pyt;this.draw()});
 el.querySelectorAll('[data-pyopen]').forEach(b=>b.onclick=()=>{this.f={id:b.dataset.pyopen};this.draw()});
 el.querySelectorAll('[data-pyok]').forEach(b=>b.onclick=()=>this.pay(b.dataset.pyok))},
async pay(id){if(!lpOff())return;const r=this.rows().find(x=>x.id===id);if(!r||r.pay)return;const mode=$('#pyMode').value,ref=($('#pyRef').value||'').trim(),date=$('#pyDate').value||today();
 if(mode!=='Cash'&&!ref)return toast(L2('Enter the UTR / cheque no.','குறிப்பு எண்ணை உள்ளிடவும்'));
 try{const no=await lpSeq('pay','PAY'),pay={no,mode,ref,date,amt:Math.round(r.amt*100)/100,by:S.user.name,ts:Date.now()};await lpPut(r.src,id,{pay},true);this.f={};toast(no+' · '+lpR(pay.amt)+' → '+r.vendor)}catch(e){toast('Not saved: '+(e.message||e.code||e))}this.draw()}};


/* ===== Mill gate: gate entry (save 1, pass/reject) → unloading (save 2) → bill price → Management approval → purchase entry =====
   Entries live in fm_gate/<GE27-n>; photos in Storage gate/<GE27-n>/<name>.jpg; the approved purchase is a normal fm_led entry. */
const G={sub:'new',f:{ph:{vi:[]}},u:null,busy:'',rej:'',pr:{},dt:''};
const gIsMg=()=>!!(window.__fmUser&&window.__fmUser.layer==='admin');
const gIsMa=()=>!!(window.__fmUser&&(window.__fmUser.mill==='admin'||gIsMg()));
const gWho=()=>(window.__fmUser&&window.__fmUser.name)||'';
const gFY=()=>{const d=new Date(),y=d.getFullYear(),m=d.getMonth()+1;return String((m>=4?y+1:y)%100).padStart(2,'0')};
const gNow=()=>new Date().toTimeString().slice(0,5);
const gSt={'Waiting unloading':'wn','Unloaded':'wn','Waiting approval':'wn','Approved':'ok','Rejected':'bad','Sent back':'bad'};
const gChip=e=>`<span class="gchip ${gSt[e.state]||''}">${h(e.state)}</span>`;
const gList=()=>Object.values(S.gate||{}).sort((a,b)=>(b.ts||0)-(a.ts||0));
const gItems=()=>Object.values(S.items).map(i=>i.n).filter(Boolean).sort((a,b)=>a.localeCompare(b));
const GCAT=[['RM','Raw material'],['FMD','Feed medicine'],['CC','Chick crumble']];
const gAV=()=>(S.cfg.vendors&&S.cfg.vendors.map)||{};
const gCatOf=n=>{const x=gAV()[id(n)];if(x)return x.cat;const it=S.items[id(n)];return it?(it.t=='MD'?'FMD':'RM'):'CC'};
function gProds(){const m=gAV();return Object.values(m).filter(x=>(x.vendors||[]).length).sort((a,b)=>a.cat.localeCompare(b.cat)||a.prod.localeCompare(b.prod))}
const gApproved=(p,v)=>{const x=gAV()[id(p)];return !!(x&&(x.vendors||[]).some(y=>key(y)==key(v)))};
async function gAVsave(m){await put('cfg','vendors',{map:m,ts:Date.now(),by:gWho()})}
function gVendv(){const m=gAV(),mg=gIsMg(),f=G.av=G.av||{cat:'RM'},miss=Object.values(S.items).filter(i=>(i.t=='RM'||i.t=='MD')&&!((m[id(i.n)]||{}).vendors||[]).length).map(i=>i.n).sort();
 const opts=f.cat=='CC'?[...new Set(Object.values(m).filter(x=>x.cat=='CC').map(x=>x.prod).concat(Object.values(S.items).filter(i=>/crumb/i.test(i.n)).map(i=>i.n)))]:Object.values(S.items).filter(i=>f.cat=='FMD'?i.t=='MD':i.t!='MD').map(i=>i.n).sort();
 return `<div class="bn" style="border-color:var(--bd);color:var(--mu)">Every product bought must have at least one approved vendor. The gate can only choose from this list. ${mg?'Management adds and removes vendors here.':'<b>Only Management can change this list.</b>'}</div>
 ${miss.length?`<div class="bn">No approved vendor yet for ${miss.length} feed mill item${miss.length>1?'s':''}: ${miss.slice(0,12).map(h).join(', ')}${miss.length>12?' …':''}. These cannot be received at the gate until one is added.</div>`:''}
 ${mg?`<div class="panel gpan" style="max-width:none"><h3>Add an approved vendor</h3><div class="row" style="gap:10px;align-items:flex-end;flex-wrap:wrap">
  <label>Category<select data-avf="cat">${GCAT.map(([k,l])=>`<option value="${k}"${f.cat==k?' selected':''}>${l}</option>`).join('')}</select></label>
  <label>Product<input data-avf="prod" list="gavp" value="${h(f.prod||'')}" placeholder="${f.cat=='CC'?'e.g. Chick crumble':'Pick an item'}"><datalist id="gavp">${opts.map(o=>`<option value="${h(o)}">`).join('')}</datalist></label>
  <label>Vendor<input data-avf="vendor" list="gavv" value="${h(f.vendor||'')}" placeholder="Vendor name"><datalist id="gavv">${gVendors().map(v=>`<option value="${h(v)}">`).join('')}</datalist></label>
  <button class="pri" data-avadd="1">Approve vendor</button></div>
  <small class="gnote">Raw materials and feed medicines come from the feed mill item list (add a missing one in Stock first); chick crumble can be typed. Farm medicine, vaccines and DOC chicks are approved in the Layer app.</small></div>`:''}
 ${GCAT.map(([c,l])=>{const R=Object.values(m).filter(x=>x.cat==c&&(x.vendors||[]).length).sort((a,b)=>a.prod.localeCompare(b.prod));return `<h3 style="margin-top:16px">${l} <small style="color:var(--mu)">(${R.length})</small></h3><div class="sc"><table><tr><th>Product</th><th>Approved vendors</th></tr>${R.map(x=>`<tr><td><b>${h(x.prod)}</b></td><td>${x.vendors.map(v=>`<span class="gchip ok" style="margin:2px">${h(v)}${mg?` <button data-avdel="${h(id(x.prod))}|${h(v)}" title="Remove" aria-label="Remove ${h(v)}" style="padding:0 6px;border:0;background:none;color:inherit;cursor:pointer">✕</button>`:''}</span>`).join(' ')}</td></tr>`).join('')||'<tr><td colspan="2">None yet</td></tr>'}</table></div>`}).join('')}`}
function gVendors(item){const v=new Set();Object.values(S.led).forEach(e=>{if(e.type=='P'&&e.party&&(!item||id(e.item)==id(item)))v.add(String(e.party).trim())});gList().forEach(e=>{if(e.vendor&&(!item||id(e.prod)==id(item)))v.add(e.vendor)});return [...v].sort((a,b)=>a.localeCompare(b))}
function gLast(item,skipRef){return Object.entries(S.led).filter(([k,e])=>e.type=='P'&&id(e.item)==id(item)&&e.ref!==skipRef).map(([k,e])=>e).sort((a,b)=>String(b.date).localeCompare(String(a.date))||num(b.ts)-num(a.ts))}
function gShrink(file,max=1280,q=.72){return new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const z=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*z);c.height=Math.round(im.height*z);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',q))};im.onerror=()=>no(new Error('Not an image'));im.src=u})}
async function gUp(path,data){if(!(window.firebase&&firebase.storage))throw new Error('Photo storage is not available on this phone');const r=firebase.storage().ref(path);await r.putString(data,'data_url',{contentType:'image/jpeg'});return r.getDownloadURL()}
async function gNo(){const F=db._f,ref=F.doc('seq/gate'),fy=gFY();return F.runTransaction(async tx=>{const s=await tx.get(ref),d=s.exists?s.data():{},n=num(d[fy])+1;tx.set(ref,{...d,[fy]:n});return 'GE'+fy+'/'+n})}
const gKey=no=>no.replace(/\//g,'-');
function gPh(k,lab,v,multi){const has=multi?(v||[]).length:!!v;return `<label class="gph${has?' ok':''}"><span>📷 ${lab}${multi?' <small>(1–3)</small>':''}</span><b>${has?'✓':'Required'}</b><input type="file" accept="image/*" capture="environment" data-gph="${k}" hidden>${multi?(v||[]).map(u=>`<img src="${u}" alt="">`).join(''):v?`<img src="${v}" alt="">`:''}</label>`}
function gTabs(){const w=gList().filter(e=>e.state=='Waiting unloading').length,p=gList().filter(e=>e.state=='Waiting approval').length;
 return `<div class="seg gseg">${[['new','1 · Gate entry'],['unl','2 · Unloading'+(w?' ('+w+')':'')],['reg','Register'],['appr','Price approval'+(p?' ('+p+')':'')],['ven','Approved vendors']].map(([k,l])=>`<button data-gsub="${k}" class="${G.sub==k?'on':''}">${l}</button>`).join('')}</div>`}
function gatev(){if(!db)return '<div class="bn">Gate entries need the shared database. Check the connection.</div>';let b=gTabs();
 if(G.busy)b+=`<div class="bn">${h(G.busy)}</div>`;
 if(G.sub=='new'){const f=G.f,vs=f.prod?((gAV()[id(f.prod)]||{}).vendors||[]):[];
  b+=`<div class="panel gpan"><h3>Gate entry · save 1</h3>
  ${gProds().length?'':'<div class="bn">No approved vendors yet. Management must add them under Approved vendors before goods can be received.</div>'}
  <label>Product<select data-gf="prod"><option value="">— choose —</option>${GCAT.filter(([c])=>c=='RM').map(([c,l])=>{const P=gProds().filter(x=>x.cat==c);return P.length?`<optgroup label="${l}">${P.map(x=>`<option${f.prod==x.prod?' selected':''}>${h(x.prod)}</option>`).join('')}</optgroup>`:''}).join('')}</select></label>
  <label>Approved vendor<select data-gf="vendor" ${vs.length?'':'disabled'}><option value="">${f.prod?'— choose —':'Choose the product first'}</option>${vs.map(v=>`<option${f.vendor==v?' selected':''}>${h(v)}</option>`).join('')}</select></label>
  <label>Vehicle no.<input data-gf="veh" value="${h(f.veh||'')}" placeholder="TN 69 AB 1234" autocapitalize="characters"></label>
  <label>Net weight on the weighment slip (kg)<input data-gf="wt" type="number" inputmode="decimal" value="${h(f.wt||'')}" placeholder="10000"></label>
  ${gPh('veh','Vehicle with number plate',f.ph.veh)}${gPh('inv','Invoice',f.ph.inv)}${gPh('wb','Weighment slip',f.ph.wb)}${gPh('vi','Visual inspection',f.ph.vi,1)}
  <div class="row gbtn"><button data-gres="Pass" class="${f.res=='Pass'?'pri':''}">✓ Pass</button><button data-gres="Reject" class="${f.res=='Reject'?'bad':''}">✕ Reject</button></div>
  ${f.res=='Reject'?`<label>Reason for reject<select data-gf="why"><option value="">— choose —</option>${['Moisture high','Fungus / smell','Foreign matter','Wrong product','Short weight','Bags damaged','Other'].map(x=>`<option${f.why==x?' selected':''}>${x}</option>`).join('')}</select></label>`:''}
  <button class="pri gwide" data-gsave1="1" ${G.busy?'disabled':''}>Save 1 · ${f.res=='Reject'?'reject and close':'pass → unloading'}</button>
  <small class="gnote">Save 1 gives the entry a GE number. Reject closes it (vehicle goes back). Pass sends it to Unloading.</small></div>`}
 if(G.sub=='unl'){const W=gList().filter(e=>e.state=='Waiting unloading'),e=W.find(x=>x.no==(G.u&&G.u.no))||W[0];
  if(!e)b+='<div class="panel gpan"><p>No passed vehicle is waiting for unloading.</p></div>';
  else{if(!G.u||G.u.no!==e.no)G.u={no:e.no,load:'',ph:[]};const u=G.u;
   b+=`<div class="panel gpan"><h3>Unloading · save 2</h3>${W.length>1?`<label>Vehicle<select data-gu="1">${W.map(x=>`<option value="${h(x.no)}"${x.no==e.no?' selected':''}>${h(x.no)} · ${h(x.veh)} · ${h(x.prod)}</option>`).join('')}</select></label>`:''}
   <div class="gkv"><span>${h(e.no)} · ${h(e.veh)}</span><b>${f2(e.wt)} kg</b><span>${h(e.prod)} · ${h(e.vendor)}</span><span>Gate ${h(e.t1||'')}</span></div>
   <div class="row gbtn"><button data-gload="Full" class="${u.load=='Full'?'pri':''}">Full load</button><button data-gload="Part" class="${u.load=='Part'?'pri':''}">Part load</button></div>
   ${gPh('u0','After unloading photo 1',u.ph[0])}${gPh('u1','After unloading photo 2',u.ph[1])}
   <button class="pri gwide" data-gsave2="1" ${G.busy?'disabled':''}>Save 2 · finish entry</button>
   <small class="gnote">Finishing sends the slip weight to the office for the bill price, then to Management for approval.</small></div>`}}
 if(G.sub=='reg'){const L=gList().filter(e=>!G.dt||e.date==G.dt);
  b+=`<div class="row"><label>Date<input type="date" data-gdt="1" value="${h(G.dt)}"></label>${G.dt?'<button data-gdt0="1">All dates</button>':''}</div>
  <div class="sc"><table><tr><th>No.</th><th>Date</th><th>Vehicle</th><th>Product · vendor</th><th>Net kg</th><th>Status</th><th>Price / action</th></tr>${L.map(e=>`<tr><td><b>${h(e.no)}</b></td><td>${dFmt(e.date)}<br><small>${h(e.t1||'')}${e.t2?' → '+h(e.t2):''}</small></td><td>${h(e.veh)}</td><td>${h(e.prod)}<br><small>${h(e.vendor)}</small></td><td>${f2(e.wt)}${e.load?'<br><small>'+h(e.load)+' load</small>':''}</td><td>${gChip(e)}${e.why?'<br><small>'+h(e.why)+'</small>':''}${e.back?'<br><small>Sent back: '+h(e.back)+'</small>':''}</td>
  <td>${(e.state=='Unloaded'||e.state=='Sent back')&&gIsMa()?`<div class="row" style="gap:6px;flex-wrap:nowrap"><input type="number" step="any" inputmode="decimal" placeholder="₹/kg" data-gpr="${h(e.no)}" value="${h(G.pr[e.no]||e.rate||'')}" style="width:90px"><select data-gds="${h(e.no)}"><option value="G">Godown</option><option value="M"${e.dest=='M'?' selected':''}>Mill</option></select><button class="pri" data-gsend="${h(e.no)}">To Management</button></div>`:e.rate?'₹'+f2(e.rate)+'/kg = ₹'+f2(e.rate*e.wt):''}
  <div><button data-gview="${h(e.no)}">Photos</button></div></td></tr>${G.view==e.no?`<tr><td colspan="7">${gGal(e)}</td></tr>`:''}`).join('')||'<tr><td colspan="7">No gate entries yet.</td></tr>'}</table></div>`}
 if(G.sub=='appr')b+=gApprv();
 if(G.sub=='ven')b+=gVendv();
 return b}
function gGal(e){const P=[['Vehicle',e.ph&&e.ph.veh],['Invoice',e.ph&&e.ph.inv],['Weighment slip',e.ph&&e.ph.wb],...((e.ph&&e.ph.vi)||[]).map((u,i)=>['Visual inspection '+(i+1),u]),...(e.uph||[]).map((u,i)=>['After unloading '+(i+1),u])].filter(x=>x[1]);
 return `<div class="ggal">${P.map(([n,u])=>`<a href="${h(u)}" target="_blank" rel="noopener"><img src="${h(u)}" alt="${h(n)}" loading="lazy"><small>${h(n)}</small></a>`).join('')||'<small>No photos</small>'}</div>`}
function gApprv(){const L=gList().filter(e=>e.state=='Waiting approval'),done=gList().filter(e=>e.state=='Approved'||e.back).slice(0,15),mg=gIsMg();
 return `<div class="bn" style="border-color:var(--bd);color:var(--mu)">Management approves the price of each raw-material purchase. Quantity comes locked from the gate entry. Approve and the purchase is entered by itself, so stock and value update at once, and the bill goes to the Office for payment (Layer app → Payments).${mg?'':' <b>Only Management can approve.</b>'}</div>
 ${L.map(e=>{const H=gLast(e.prod,e.no),l=H[0],dp=l&&num(l.rate)?(e.rate-num(l.rate))/num(l.rate)*100:null;
  return `<div class="panel gapr"><div class="row" style="justify-content:space-between"><h3>${h(e.no)} · ${h(e.prod)} · ${h(e.vendor)} ${gApproved(e.prod,e.vendor)?'<span class="gchip ok">Approved vendor</span>':'<span class="gchip bad">Vendor not approved</span>'}</h3>${gChip(e)}</div>
  <div class="g3">
   <div><small>This purchase</small><b>${f2(e.wt)} kg × ₹${f2(e.rate)}</b><small>= ₹${f2(e.wt*e.rate)} · ${h(e.load||'')} load · ${h(e.veh)} · to ${e.dest=='M'?'Mill':'Godown'}</small></div>
   <div><small>Last purchase of ${h(e.prod)}</small>${l?`<b>${f2(l.qty)} kg × ₹${f2(l.rate)}</b><small>${dFmt(l.date)} · ${h(l.party||'—')}</small>`:'<b>—</b><small>No earlier purchase</small>'}</div>
   <div><small>Price change</small>${dp==null?'<b>—</b>':`<b class="${Math.abs(dp)>=3?'gbad':dp>0?'gwn':'gok'}">${dp>0?'+':''}${dp.toFixed(1)}%</b><small>${dp>0?'+':'−'}₹${f2(Math.abs(e.rate-num(l.rate)))}/kg · ${dp>0?'+':'−'}₹${f2(Math.abs((e.rate-num(l.rate))*e.wt))} on this load</small>`}</div></div>
  ${H.length>1?`<details><summary>Earlier purchases of ${h(e.prod)}</summary><table>${H.slice(0,6).map(x=>`<tr><td>${dFmt(x.date)}</td><td>${h(x.party||'—')}</td><td>${f2(x.qty)} kg</td><td>₹${f2(x.rate)}</td></tr>`).join('')}</table></details>`:''}
  ${gGal(e)}<small class="gnote">Price entered by ${h(e.prBy||'—')}</small>
  <div class="row gbtn">${mg?`<button class="pri" data-gapp="${h(e.no)}">Approve price</button>${G.rej==e.no?`<input data-gwhy="1" placeholder="Reason"><button class="bad" data-gbackok="${h(e.no)}">Send back</button>`:`<button data-gback="${h(e.no)}">Send back</button>`}`:''}</div></div>`}).join('')||'<div class="panel"><p>Nothing is waiting for approval.</p></div>'}
 ${done.length?`<h3 style="margin-top:18px">Recently decided</h3><div class="sc"><table><tr><th>No.</th><th>Product</th><th>Qty</th><th>Rate</th><th>Decision</th></tr>${done.map(e=>`<tr><td>${h(e.no)}</td><td>${h(e.prod)}</td><td>${f2(e.wt)} kg</td><td>₹${f2(e.rate)}</td><td>${e.state=='Approved'?'Approved by '+h(e.appr&&e.appr.by||''):'Sent back: '+h(e.back||'')}</td></tr>`).join('')}</table></div>`:''}`}
async function gSave(e){await put('gate',gKey(e.no),e)}
document.addEventListener('input',ev=>{const t=ev.target;if(t.dataset&&t.dataset.avf&&t.tagName!=='SELECT')G.av[t.dataset.avf]=t.value;if(t.dataset&&t.dataset.gf&&t.tagName!=='SELECT')G.f[t.dataset.gf]=t.value;if(t.dataset&&t.dataset.gpr)G.pr[t.dataset.gpr]=t.value},true);
document.addEventListener('change',async ev=>{const t=ev.target;if(!t.dataset)return;
 if(t.dataset.gf&&t.tagName==='SELECT'){G.f[t.dataset.gf]=t.value;if(t.dataset.gf=='prod')G.f.vendor='';render();return}
 if(t.dataset.avf&&t.tagName==='SELECT'){G.av[t.dataset.avf]=t.value;G.av.prod='';render();return}
 if(t.dataset.gu){G.u={no:t.value,load:'',ph:[]};render();return}
 if(t.dataset.gdt){G.dt=t.value;render();return}
 if(t.dataset.gph&&t.files&&t.files[0]){const k=t.dataset.gph;try{const d=await gShrink(t.files[0]);if(k[0]=='u')G.u.ph[+k[1]]=d;else if(k=='vi')G.f.ph.vi=(G.f.ph.vi||[]).concat(d).slice(-3);else G.f.ph[k]=d}catch(e){say(e.message)}render()}},true);
document.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b||b.disabled)return;const D=b.dataset;
 if(D.gsub){G.sub=D.gsub;render();return}
 if(D.gres){G.f.res=D.gres;render();return}
 if(D.gload){G.u.load=D.gload;render();return}
 if(D.gview){G.view=G.view==D.gview?'':D.gview;render();return}
 if(D.gdt0){G.dt='';render();return}
 if(D.gback){G.rej=D.gback;render();return}
 if(D.avadd){if(!gIsMg())return say('Only Management can approve vendors');const f=G.av,p=(f.prod||'').trim(),v=(f.vendor||'').trim();if(!p||!v)return say('Product and vendor?');
  if(f.cat!='CC'&&!S.items[id(p)])return say(p+' is not in the feed mill item list. Add it in Stock first.');const it=S.items[id(p)],nm=it?it.n:p,cat=f.cat=='CC'?'CC':(it.t=='MD'?'FMD':'RM');
  const m=JSON.parse(JSON.stringify(gAV())),x=m[id(nm)]=m[id(nm)]||{cat,prod:nm,vendors:[]};if(x.vendors.some(y=>key(y)==key(v)))return say(v+' is already approved for '+nm);x.vendors.push(v);x.cat=cat;
  await gAVsave(m);G.av={cat:f.cat};say(v+' approved for '+nm);return}
 if(D.avdel){if(!gIsMg())return;const [k,v]=D.avdel.split('|');const m=JSON.parse(JSON.stringify(gAV()));if(m[k]){m[k].vendors=m[k].vendors.filter(y=>y!==v);await gAVsave(m);say(v+' removed')}return}
 if(D.gsave1){const f=G.f,miss=[];if(!f.prod)miss.push('product');if(!(f.vendor||'').trim())miss.push('vendor');if(!(f.veh||'').trim())miss.push('vehicle no.');if(!(num(f.wt)>0))miss.push('net weight');if(!f.ph.veh)miss.push('vehicle photo');if(!f.ph.inv)miss.push('invoice photo');if(!f.ph.wb)miss.push('weighment slip photo');if(!(f.ph.vi||[]).length)miss.push('visual inspection photo');if(!f.res)miss.push('pass or reject');if(f.res=='Reject'&&!f.why)miss.push('reason');if(f.prod&&f.vendor&&!gApproved(f.prod,f.vendor))miss.push('an approved vendor');
  if(miss.length)return say('Missing: '+miss.join(', '));
  try{G.busy='Saving… uploading photos';render();const no=await gNo(),k=gKey(no),ph={vi:[]};
   for(const n of ['veh','inv','wb'])ph[n]=await gUp('gate/'+k+'/'+n+'.jpg',f.ph[n]);
   for(let i=0;i<f.ph.vi.length;i++)ph.vi.push(await gUp('gate/'+k+'/vi'+(i+1)+'.jpg',f.ph.vi[i]));
   const e={no,date:td(),ts:Date.now(),t1:gNow(),by:gWho(),cat:gCatOf(f.prod),prod:f.prod,vendor:f.vendor.trim(),veh:f.veh.trim().toUpperCase(),wt:num(f.wt),ph,res:f.res,why:f.why||'',state:f.res=='Reject'?'Rejected':'Waiting unloading'};
   await gSave(e);G.f={ph:{vi:[]}};G.busy='';if(f.res=='Pass'){G.sub='unl';G.u={no,load:'',ph:[]}}say(no+(f.res=='Reject'?' rejected and closed':' passed · go to Unloading'))}catch(e){G.busy='';say('Not saved: '+(e.message||e.code||e))}return}
 if(D.gsave2){const u=G.u,e=S.gate[gKey(u.no)];if(!e)return;if(!u.load)return say('Full load or part load?');if(!(u.ph[0]&&u.ph[1]))return say('Take both after-unloading photos');
  try{G.busy='Saving… uploading photos';render();const k=gKey(e.no),uph=[await gUp('gate/'+k+'/u1.jpg',u.ph[0]),await gUp('gate/'+k+'/u2.jpg',u.ph[1])];
   await gSave({...e,load:u.load,uph,t2:gNow(),by2:gWho(),state:'Unloaded'});G.u=null;G.busy='';G.sub='reg';say(e.no+' finished · waiting for the bill price')}catch(x){G.busy='';say('Not saved: '+(x.message||x.code||x))}return}
 if(D.gsend){const e=S.gate[gKey(D.gsend)],r=num(G.pr[D.gsend]||(document.querySelector(`[data-gpr="${CSS.escape(D.gsend)}"]`)||{}).value),ds=(document.querySelector(`[data-gds="${CSS.escape(D.gsend)}"]`)||{}).value||'G';
  if(!(r>0))return say('Enter the bill price per kg');await gSave({...e,rate:r,dest:ds,prBy:gWho(),prTs:Date.now(),state:'Waiting approval',back:''});delete G.pr[D.gsend];say(e.no+' sent to Management');return}
 if(D.gapp){if(!gIsMg())return say('Only Management can approve');const e=S.gate[gKey(D.gapp)];if(!e||e.state!=='Waiting approval')return;
  if(!gApproved(e.prod,e.vendor))return say(e.vendor+' is not an approved vendor for '+e.prod+'. Add it under Approved vendors first.');
  try{if(S.items[id(e.prod)])await put('led','ge_'+gKey(e.no),{date:td(),type:'P',item:e.prod,qty:num(e.wt),rate:num(e.rate),party:e.vendor,dest:e.dest||'G',inc:true,ref:e.no,ts:Date.now(),by:gWho()});
   await gSave({...e,state:'Approved',appr:{by:gWho(),ts:Date.now()}});say(e.no+(S.items[id(e.prod)]?' approved · purchase entered, stock updated':' approved · recorded (not a feed mill stock item) · sent to the Office for payment'))}catch(x){say('Not approved: '+(x.message||x.code||x))}return}
 if(D.gbackok){const e=S.gate[gKey(D.gbackok)],why=((document.querySelector('[data-gwhy]')||{}).value||'').trim();if(!why)return say('Reason?');
  await gSave({...e,state:'Sent back',back:why,backBy:gWho()});G.rej='';say(e.no+' sent back to the office');return}
},true);

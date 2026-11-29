
/* ================= LAYER DIRECT SALES: culls and manure (direct posting, no SO/invoice) =================
   Collection `lsale`. Posting = customer ledger (Dr), broker ledger (Cr commission), daily P&L income, batch P&L income. */
const LQ={tab:'cull',f:{cull:{},manure:{}},docs:{},sub:null,busy:''};
function lsWatch(){if(!LQ.sub&&db&&db.collection)LQ.sub=db.collection('lsale').onSnapshot(q=>{const o={};q.docs.forEach(d=>o[d.id]=d.data());LQ.docs=o;if(['lsale','sales'].includes(cur)){const el=$('#view'),a=document.activeElement;if(!(a&&el.contains(a)&&['INPUT','SELECT','TEXTAREA'].includes(a.tagName)))V[cur].draw()}},e=>{LQ.sub=null;console.warn('lsale',e)})}
const lsPosted=()=>Object.values(LQ.docs).filter(e=>e.state==='Posted').sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0));
const lsR2=v=>Math.round(v*100)/100;
/* culls: net kg = |1st − 2nd weighment| ± water loss; avg = net ÷ birds; value = net × ₹/kg */
function lsCull(f){const g=Math.abs(lpN(f.w1)-lpN(f.w2)),wl=lpN(f.wl)*(f.wlm==='add'?1:-1),net=Math.max(0,g+wl),b=lpN(f.birds),val=lsR2(net*lpN(f.rate));return {gross:g,wl,net:lsR2(net),avg:b?net/b:0,val,net2:val}}
/* manure: net kg = |1st − 2nd weighment| − tare; value = net × ₹/kg; broker commission ₹/kg or fixed ₹ */
function lsMan(f){const g=Math.abs(lpN(f.w1)-lpN(f.w2)),net=Math.max(0,g-lpN(f.tare)),val=lsR2(net*lpN(f.rate)),com=f.broker?lsR2(f.cm==='fix'?lpN(f.com):net*lpN(f.com)):0;return {gross:g,net:lsR2(net),val,com,net2:lsR2(val-com)}}
const lsCalc=e=>e.kind==='manure'?lsMan(e):lsCull(e);
/* income for the daily P&L and the batch P&L */
function lsIncomeOn(d){let cull=0,man=0,com=0;lsPosted().forEach(e=>{if(e.date!==d)return;const c=lsCalc(e);if(e.kind==='cull')cull+=c.val;else{man+=c.val;com+=c.com}});return {cull,man,com,net:cull+man-com}}
function lsBatchEntries(code,from,to){const E=[];lsPosted().forEach(e=>{if(e.flock!==code||!e.date||e.date<=(from||'')||e.date>to)return;const c=lsCalc(e);
  E.push({d:e.date,cat:e.kind==='cull'?'cull':'manure',sh:e.shed,amt:c.val,qty:c.net,unit:'kg',rate:lpN(e.rate),item:e.cust+' · '+e.no+(e.kind==='cull'?' · '+lpN(e.birds)+' '+t('birds'):''),auto:1,src:'lsale'});
  if(c.com)E.push({d:e.date,cat:'exp',sh:e.shed,amt:c.com,item:L2('Broker commission','தரகர் கமிஷன்')+' · '+e.broker+' · '+e.no,auto:1,src:'lsale'})});return E}
function lsFlocks(){return btList().filter(b=>!b.closed).map(b=>b.code)}
function lsShedsOf(code){const s=code&&typeof btSheds==='function'?btSheds(code).map(x=>x.sh):[];return s.length?s:SHEDS}
const lsKg=v=>lpN(v).toLocaleString('en-IN',{maximumFractionDigits:2})+' kg';

V.lsale={mount(el){this.el=el;lsWatch();this.draw()},update(){},
draw(){const el=this.el||$('#view');
 el.innerHTML=`<div class="card"><h2>🐔 ${L2('Culls & manure sale','கல்ஸ் & எரு விற்பனை')}</h2><div class="muted">${L2('Direct sale: saving posts the value to the customer ledger, the broker ledger (manure), the P&L and the batch P&L.','நேரடி விற்பனை: சேமித்தவுடன் வாடிக்கையாளர் கணக்கு, தரகர் கணக்கு, லாப நஷ்டம், மந்தை லாப நஷ்டத்தில் பதிவாகும்.')}</div>
 <div class="tabs" style="margin-top:10px">${[['cull',L2('Cull birds','கல் கோழி')],['manure',L2('Manure','எரு')],['reg',L2('Register','பதிவேடு')]].map(([k,l])=>`<button data-lst="${k}" class="${LQ.tab===k?'on':''}">${l}</button>`).join('')}</div></div>${LQ.tab==='reg'?this.reg():this.form(LQ.tab)}`;
 el.querySelectorAll('[data-lst]').forEach(b=>b.onclick=()=>{LQ.tab=b.dataset.lst;this.draw()});
 el.querySelectorAll('[data-lsf]').forEach(i=>{const k=i.dataset.lsf,ev=i.tagName==='SELECT'?'onchange':'oninput';i[ev]=()=>{LQ.f[LQ.tab][k]=i.value;if(i.tagName==='SELECT')this.draw();else this.calc()}});
 const s=$('#lsSave');if(s)s.onclick=()=>this.save();this.calc()},
form(kind){const f=LQ.f[kind],P=(S.parties||[]).slice().sort(),fl=lsFlocks(),man=kind==='manure';
 const inp=(k,l,tp='number')=>`<div><label class="f">${l}</label><input type="${tp}" ${tp==='number'?'step="any" inputmode="decimal"':''} data-lsf="${k}" value="${esc(f[k]||'')}"></div>`;
 const sel=(k,l,opts,blank=true)=>`<div><label class="f">${l}</label><select data-lsf="${k}">${blank?'<option value="">—</option>':''}${opts.map(o=>{const [v,tx]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}"${f[k]===v?' selected':''}>${esc(tx)}</option>`}).join('')}</select></div>`;
 return `<div class="card">
 <div class="row">${sel('flock',L2('Flock code','மந்தை குறியீடு'),fl)}${sel('shed',L2('Shed','ஷெட்'),lsShedsOf(f.flock))}</div>
 ${fl.length?'':`<div class="alert a">${L2('No flock codes yet. Create them in Batches.','மந்தை குறியீடு இல்லை.')}</div>`}
 <div class="row">${sel('cust',man?L2('Vendor (buyer)','வாங்குபவர்'):L2('Customer','வாடிக்கையாளர்'),P)}${man?sel('broker',L2('Broker (if any)','தரகர் (இருந்தால்)'),P):inp('birds',L2('Number of birds','கோழி எண்ணிக்கை'))}</div>
 ${P.length?'':`<div class="alert a">${L2('No parties yet. The office adds them in Settings → Parties.','பெயர்கள் இல்லை.')}</div>`}
 <div class="row">${inp('veh',L2('Vehicle no.','வாகன எண்'),'text')}${inp('date',L2('Date','தேதி'),'date')}</div>
 <div class="row">${inp('w1',L2('1st weighment kg','முதல் எடை கிலோ'))}${inp('w2',L2('2nd weighment kg','இரண்டாம் எடை கிலோ'))}</div>
 ${man?`<div class="row">${inp('tare',L2('Tare kg (less)','டேர் கிலோ (கழி)'))}${inp('rate',L2('Price ₹/kg','விலை ₹/கிலோ'))}</div>
   ${f.broker?`<div class="row">${sel('cm',L2('Commission basis','கமிஷன் முறை'),[['kg',L2('₹ per kg','₹ / கிலோ')],['fix',L2('Fixed ₹','நிலையான ₹')]],false)}${inp('com',f.cm==='fix'?L2('Commission ₹','கமிஷன் ₹'):L2('Commission ₹/kg','கமிஷன் ₹/கிலோ'))}</div>`:''}`
  :`<div class="row">${sel('wlm',L2('Water loss','நீர் இழப்பு'),[['less',L2('Less','கழி')],['add',L2('Add','கூட்டு')]],false)}${inp('wl',L2('Water loss kg','நீர் இழப்பு கிலோ'))}</div><div class="row">${inp('rate',L2('Price ₹/kg','விலை ₹/கிலோ'))}<div></div></div>`}
 <div id="lsCalc" class="lp-3" style="margin-top:10px"></div>
 <button class="wide" id="lsSave" style="margin-top:12px" ${LQ.busy?'disabled':''}>💾 ${L2('Save & post','சேமித்து பதிவு செய்')}</button></div>
 <div class="card"><h3>${L2('Recent','சமீபத்தியவை')}</h3>${lsPosted().filter(e=>e.kind===kind).slice(0,8).map(e=>{const c=lsCalc(e);return `<div class="row" style="justify-content:space-between;border-top:1px solid var(--line);padding:6px 0"><span><b>${esc(e.no)}</b> ${esc(e.cust)}<br><small class="muted">${esc(fmtDate(e.date))} · ${esc(e.flock)} · ${esc(e.shed)} · ${lsKg(c.net)}${kind==='cull'?' · '+lpN(e.birds)+' '+L2('birds','கோழி'):''}</small></span><b>${lpR(c.val)}</b></div>`}).join('')||'<div class="muted">—</div>'}</div>`},
calc(){const box=$('#lsCalc');if(!box)return;const k=LQ.tab,f=LQ.f[k];
 if(k==='cull'){const c=lsCull(f);box.innerHTML=`<div><small>${L2('Gross kg','மொத்த கிலோ')}</small><b>${lsKg(c.gross)}</b><small>${c.wl?(c.wl>0?'+ ':'− ')+lsKg(Math.abs(c.wl))+' '+L2('water','நீர்'):''}</small></div><div><small>${L2('Net kg','நிகர கிலோ')}</small><b>${lsKg(c.net)}</b><small>${L2('Avg / bird','சராசரி / கோழி')} ${c.avg?c.avg.toFixed(3)+' kg':'—'}</small></div><div><small>${L2('Net value','நிகர மதிப்பு')}</small><b>${lpR(c.val)}</b><small>${c.avg&&lpN(f.rate)?L2('₹/bird ','₹/கோழி ')+(c.val/lpN(f.birds)).toFixed(2):''}</small></div>`}
 else{const c=lsMan(f);box.innerHTML=`<div><small>${L2('Gross kg','மொத்த கிலோ')}</small><b>${lsKg(c.gross)}</b><small>${lpN(f.tare)?'− '+lsKg(f.tare)+' '+L2('tare','டேர்'):''}</small></div><div><small>${L2('Net kg','நிகர கிலோ')}</small><b>${lsKg(c.net)}</b><small>${L2('Value','மதிப்பு')} ${lpR(c.val)}</small></div><div><small>${L2('Net income','நிகர வருமானம்')}</small><b>${lpR(c.net2)}</b><small>${c.com?L2('after commission ','கமிஷன் பின் ')+lpR(c.com):''}</small></div>`}},
async save(){const k=LQ.tab,f=LQ.f[k],man=k==='manure',c=lsCalc({...f,kind:k}),miss=[];
 if(!f.flock)miss.push(L2('flock code','மந்தை'));if(!f.shed)miss.push(L2('shed','ஷெட்'));if(!f.cust)miss.push(man?L2('vendor','வாங்குபவர்'):L2('customer','வாடிக்கையாளர்'));
 if(!man&&!(lpN(f.birds)>0))miss.push(L2('birds','கோழி'));if(!lpN(f.w1)||!lpN(f.w2))miss.push(L2('both weighments','இரு எடைகள்'));if(!(lpN(f.rate)>0))miss.push(L2('price','விலை'));
 if(man&&f.broker&&!(lpN(f.com)>0))miss.push(L2('commission','கமிஷன்'));if(man&&f.broker&&f.broker===f.cust)miss.push(L2('broker is the same as vendor','தரகர் = வாங்குபவர்'));
 if(!(c.net>0))miss.push(L2('net kg','நிகர கிலோ'));if(miss.length)return toast(L2('Missing: ','விடுபட்டது: ')+miss.join(', '));
 const date=f.date||today();if(date>today())return toast(L2('Date is in the future','எதிர்கால தேதி'));
 try{LQ.busy='1';const no=await lpSeq(man?'ms':'cs',man?'MS':'CS'),id=no.replace(/\//g,'-');
  const o={id,no,kind:k,date,ts:Date.now(),by:S.user.name,flock:f.flock,shed:f.shed,cust:f.cust,veh:(f.veh||'').toUpperCase(),w1:lpN(f.w1),w2:lpN(f.w2),rate:lpN(f.rate),netKg:c.net,value:c.val,state:'Posted'};
  if(man)Object.assign(o,{tare:lpN(f.tare),broker:f.broker||'',cm:f.broker?(f.cm||'kg'):'',com:f.broker?lpN(f.com):0,comAmt:c.com});else Object.assign(o,{birds:lpN(f.birds),wl:lpN(f.wl),wlm:f.wlm||'less',avg:lsR2(c.avg*1000)/1000});
  await lpPut('lsale',id,o);LQ.f[k]={};LQ.busy='';toast(no+L2(' posted',' பதிவானது'))}catch(e){LQ.busy='';toast('Not saved: '+(e.message||e.code||e))}this.draw()},
reg(){const P=lsPosted(),sum=k=>P.filter(e=>e.kind===k).reduce((a,e)=>a+lsCalc(e).val,0),com=P.reduce((a,e)=>a+(e.kind==='manure'?lsCalc(e).com:0),0);
 return `<div class="card"><div class="lp-3"><div><small>${L2('Cull sales','கல் விற்பனை')}</small><b>${lpR(sum('cull'))}</b><small>${P.filter(e=>e.kind==='cull').reduce((a,e)=>a+lpN(e.birds),0).toLocaleString('en-IN')} ${L2('birds','கோழி')}</small></div><div><small>${L2('Manure sales','எரு விற்பனை')}</small><b>${lpR(sum('manure'))}</b><small>${L2('commission','கமிஷன்')} ${lpR(com)}</small></div><div><small>${L2('Net income','நிகர வருமானம்')}</small><b>${lpR(sum('cull')+sum('manure')-com)}</b></div></div></div>
 <div class="card" style="overflow:auto"><table class="lp-t"><tr><th>${L2('No.','எண்')}</th><th>${L2('Date','தேதி')}</th><th>${L2('Flock · shed','மந்தை · ஷெட்')}</th><th>${L2('Customer / broker','வாடிக்கையாளர் / தரகர்')}</th><th>${L2('Net kg','நிகர கிலோ')}</th><th>${L2('Birds · avg','கோழி · சராசரி')}</th><th>₹/kg</th><th>${L2('Value','மதிப்பு')}</th><th>${L2('Commission','கமிஷன்')}</th></tr>
 ${P.map(e=>{const c=lsCalc(e);return `<tr><td><b>${esc(e.no)}</b><br><small class="muted">${e.kind==='cull'?L2('Culls','கல்ஸ்'):L2('Manure','எரு')}</small></td><td>${esc(fmtDate(e.date))}</td><td>${esc(e.flock)} · ${esc(e.shed)}</td><td>${esc(e.cust)}${e.broker?'<br><small class="muted">'+esc(e.broker)+'</small>':''}</td><td>${lsKg(c.net)}</td><td>${e.kind==='cull'?lpN(e.birds).toLocaleString('en-IN')+' · '+(c.avg?c.avg.toFixed(3):'—'):'—'}</td><td>${lpN(e.rate)}</td><td><b>${lpR(c.val)}</b></td><td>${c.com?lpR(c.com):'—'}</td></tr>`}).join('')||'<tr><td colspan="9" class="muted">—</td></tr>'}</table></div>`}};

/* party ledger across egg direct sales, culls and manure (customer Dr; broker Cr) */
function partyLedger(){const L={};const add=(p,r)=>{(L[p]=L[p]||[]).push(r)};
 dsList('Posted').forEach(e=>add(e.cust,{date:e.date,no:e.sv.no,what:L2('Egg sale','முட்டை விற்பனை'),dr:dsVal(e).net,cr:0}));
 lsPosted().forEach(e=>{const c=lsCalc(e);add(e.cust,{date:e.date,no:e.no,what:e.kind==='cull'?L2('Cull birds','கல் கோழி'):L2('Manure','எரு'),dr:c.val,cr:0});if(c.com)add(e.broker,{date:e.date,no:e.no,what:L2('Manure commission','எரு கமிஷன்'),dr:0,cr:c.com})});
 if(typeof puList==='function')puList('Posted').forEach(e=>{add(e.vendor,{date:e.pv.date,no:e.pv.no,what:L2('Purchase · invoice ','கொள்முதல் · பில் ')+(e.inv.no||''),dr:0,cr:e.pv.inv});if(e.note)add(e.vendor,{date:e.note.date,no:e.note.no,what:e.note.type==='DN'?L2('Debit note','பற்று குறிப்பு'):L2('Credit note','வரவு குறிப்பு'),dr:e.note.type==='DN'?e.note.amt:0,cr:e.note.type==='CN'?e.note.amt:0});if(e.pay)add(e.vendor,{date:e.pay.date,no:e.pay.no,what:L2('Payment · ','பணம் · ')+e.pay.mode,dr:lpN(e.pay.amt),cr:0})});
 Object.values(LP.fm||{}).filter(e=>e.state==='Approved').forEach(e=>{const amt=puR2(lpN(e.wt)*lpN(e.rate));add(e.vendor,{date:(e.appr&&e.appr.date)||e.date,no:e.no,what:L2('Raw material · ','மூலப்பொருள் · ')+e.prod,dr:0,cr:amt});if(e.pay)add(e.vendor,{date:e.pay.date,no:e.pay.no,what:L2('Payment · ','பணம் · ')+e.pay.mode,dr:lpN(e.pay.amt),cr:0})});
 if(typeof tdList==='function'){(tdC().cust||[]).forEach(c=>{if(lpN(c.ob))add(c.n,{date:c.obd||'',no:'—',what:L2('Opening balance','தொடக்க நிலுவை'),dr:lpN(c.ob)>0?lpN(c.ob):0,cr:lpN(c.ob)<0?-lpN(c.ob):0})});
  tdList('sale').forEach(s=>{add(s.custN,{date:s.date,no:s.no,what:L2('Egg sale · ','முட்டை விற்பனை · ')+s.trays+' '+L2('trays','அட்டை'),dr:lpN(s.bill),cr:0});if(lpN(s.cash))add(s.custN,{date:s.date,no:s.no,what:L2('Cash received','பணம் பெற்றது'),dr:0,cr:lpN(s.cash)})});
  tdList('pur','Confirmed').forEach(e=>{add(e.vendN,{date:e.conf.date,no:e.no,what:L2('Egg purchase · ','முட்டை கொள்முதல் · ')+tdTr(e.g)+' '+L2('trays','அட்டை'),dr:0,cr:lpN(e.conf.value)});if(e.pay)add(e.vendN,{date:e.pay.date,no:e.pay.no,what:L2('Payment · ','பணம் · ')+e.pay.mode,dr:lpN(e.pay.amt),cr:0})})}
 if(typeof AC!=='undefined')Object.values(AC.docs).forEach(v=>(v.lines||[]).forEach(l=>{if(String(l.k).startsWith('p:'))add(l.k.slice(2),{date:v.date,no:v.no,what:acVtN(v.t)+(v.narr?' · '+v.narr:''),dr:lpN(l.dr),cr:lpN(l.cr)})}));
 Object.values(L).forEach(a=>a.sort((x,y)=>(x.date||'').localeCompare(y.date||'')));return L}

/* ===== formula guard =====
   Production must use the shed formula that is current for its date. A day's formula that is an exact copy of an
   older registry version (left over from an uploaded sheet, a copied day or an open draft) is replaced by the
   version in force on that date before posting; formulas edited for the day (not matching any version) are kept.
   fmRepair() re-posts already-posted days that were saved with an outdated version, once, and logs it. */
const fmLD=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
/* version in force at a moment: the latest saved at or before that time (no time = the current version) */
function fmVerAt(l,when){return vers(l).find(x=>!when||!x.at||x.at<=when)||null}
function fmSetShed(l,src){for(const n in D.f){if(D.f[n])delete D.f[n][l];if(D.f[n]&&!Object.keys(D.f[n]).length)delete D.f[n]}for(const n in src)if(num(src[n]))(D.f[n]=D.f[n]||{})[l]=num(src[n])}
function fmShedF(f,l){const m={};for(const n in f)if(f[n]&&num(f[n][l]))m[n]=num(f[n][l]);return m}
function fmGuard(){const ch=[];LOC.forEach(l=>{if(!num(D.b[l]))return;const vs=vers(l);if(!vs.length)return;const t=fmVerAt(l);if(!t)return;const m=fileMap(l),has=Object.keys(m).length;
  const x=has?vs.find(z=>same(m,z.f)):null;if(has&&!x)return;if(x&&x.v>=t.v)return;fmSetShed(l,t.f);ch.push(l+' '+(x?code(l,x.v):'none')+' → '+code(l,t.v))});
 if(ch.length){D.touched=true;setTimeout(()=>say('Formula corrected before posting: '+ch.join(', ')+'.'),50)}return ch}
let fmRepaired=false;
async function fmRepair(){if(fmRepaired||!db||!Object.keys(S.reg).length||!Object.keys(S.days).length||!Object.keys(S.items).length)return;
 if(window.__fmUser&&!window.__fmUser.mill)return;fmRepaired=true;const log=[];
 for(const d of Object.keys(S.days).sort()){const day=S.days[d];if(!day||!day.b)continue;const f=clone(day.f||{}),fv=Object.assign({},day.fv||{});let ch=false;
  for(const l of LOC){if(!num(day.b[l]))continue;const vs=vers(l);if(!vs.length)continue;const m=fmShedF(f,l);if(!Object.keys(m).length)continue;const x=vs.find(z=>same(m,z.f));if(!x)continue;
   const t=fmVerAt(l,day.at);if(!t||t.v<=x.v)continue;
   for(const n in f){if(f[n])delete f[n][l];if(f[n]&&!Object.keys(f[n]).length)delete f[n]}for(const n in t.f)if(num(t.f[n]))(f[n]=f[n]||{})[l]=num(t.f[n]);
   fv[l]=code(l,t.v);ch=true;log.push({d,l,from:code(l,x.v),to:code(l,t.v)})}
  if(ch){await ensure(f);await put('days',d,Object.assign({},day,{f,fv,fixed:Date.now()}))}}
 if(log.length){const o=S.cfg.fixlog||{};o.list=[...(o.list||[]),...log.map(x=>Object.assign({at:Date.now()},x))].slice(-300);await put('cfg','fixlog',o);
  if(D.date&&log.some(x=>x.d===D.date)){const pd=S.days[D.date];D.f=clone(pd.f);D.src='day';D.sd=D.date;D.adj=false}
  say('Formula corrected and stock recalculated: '+log.map(x=>x.l+' on '+dFmt(x.d)+' '+x.from+' → '+x.to).join('; ')+'.')}}

/* production screen: show the formula code each shed is using and a one-tap fix when it is not the current one */
function fmStale(){return LOC.filter(l=>{if(!num(D.b[l]))return false;const vs=vers(l);if(!vs.length)return false;const t=fmVerAt(l);if(!t)return false;const m=fileMap(l),has=Object.keys(m).length,x=has?vs.find(z=>same(m,z.f)):null;return !has||(x&&x.v<t.v)})}
function fmCodeOf(l){const vs=vers(l),m=fileMap(l);if(!Object.keys(m).length)return 'none';const x=vs.find(z=>same(m,z.f));return x?code(l,x.v):'edited for this day'}
function fmBar(){const u=LOC.filter(l=>num(D.b[l]));if(!u.length)return '';const st=fmStale();
 return `<div class="row"><small>Formula in use: ${u.map(l=>st.includes(l)?`<b style="color:var(--bad)">${l} ${h(fmCodeOf(l))}</b>`:`${l} ${h(fmCodeOf(l))}`).join(' · ')}</small></div>${st.length?`<div class="bn" style="color:var(--bad);border-color:var(--bad)"><b>Old formula in use:</b> ${st.map(l=>`${l} is on ${h(fmCodeOf(l))}, current is ${h(code(l,fmVerAt(l).v))}`).join(' · ')} <button class="pri" data-a="fmfix">Use current formula${S.days[D.date]?' and re-post this day':''}</button></div>`:''}`}

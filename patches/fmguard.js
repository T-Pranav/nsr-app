/* ===== formula guard =====
   Production must use the shed formula that is current for its date. A day's formula that is an exact copy of an
   older registry version (left over from an uploaded sheet, a copied day or an open draft) is replaced by the
   version in force on that date before posting; formulas edited for the day (not matching any version) are kept.
   fmRepair() re-posts already-posted days that were saved with an outdated version, once, and logs it. */
const fmLD=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function fmVerAt(l,date,before){return vers(l).find(x=>(!x.at||fmLD(x.at)<=date)&&(!before||!x.at||x.at<=before))||null}
function fmSetShed(l,src){for(const n in D.f){if(D.f[n])delete D.f[n][l];if(D.f[n]&&!Object.keys(D.f[n]).length)delete D.f[n]}for(const n in src)if(num(src[n]))(D.f[n]=D.f[n]||{})[l]=num(src[n])}
function fmShedF(f,l){const m={};for(const n in f)if(f[n]&&num(f[n][l]))m[n]=num(f[n][l]);return m}
function fmGuard(){const ch=[];LOC.forEach(l=>{if(!num(D.b[l]))return;const vs=vers(l);if(!vs.length)return;const t=fmVerAt(l,D.date);if(!t)return;const m=fileMap(l),has=Object.keys(m).length;
  const x=has?vs.find(z=>same(m,z.f)):null;if(has&&!x)return;if(x&&x.v>=t.v)return;fmSetShed(l,t.f);ch.push(l+' '+(x?code(l,x.v):'none')+' → '+code(l,t.v))});
 if(ch.length){D.touched=true;setTimeout(()=>say('Formula corrected before posting: '+ch.join(', ')+'.'),50)}return ch}
let fmRepaired=false;
async function fmRepair(){if(fmRepaired||!db||!Object.keys(S.reg).length||!Object.keys(S.days).length||!Object.keys(S.items).length)return;
 if(window.__fmUser&&window.__fmUser.mill!=='admin')return;fmRepaired=true;const log=[];
 for(const d of Object.keys(S.days).sort()){const day=S.days[d];if(!day||!day.b)continue;const f=clone(day.f||{}),fv=Object.assign({},day.fv||{});let ch=false;
  for(const l of LOC){if(!num(day.b[l]))continue;const vs=vers(l);if(!vs.length)continue;const m=fmShedF(f,l);if(!Object.keys(m).length)continue;const x=vs.find(z=>same(m,z.f));if(!x)continue;
   const t=fmVerAt(l,d,day.at);if(!t||t.v<=x.v)continue;
   for(const n in f){if(f[n])delete f[n][l];if(f[n]&&!Object.keys(f[n]).length)delete f[n]}for(const n in t.f)if(num(t.f[n]))(f[n]=f[n]||{})[l]=num(t.f[n]);
   fv[l]=code(l,t.v);ch=true;log.push({d,l,from:code(l,x.v),to:code(l,t.v)})}
  if(ch){await ensure(f);await put('days',d,Object.assign({},day,{f,fv,fixed:Date.now()}))}}
 if(log.length){const o=S.cfg.fixlog||{};o.list=[...(o.list||[]),...log.map(x=>Object.assign({at:Date.now()},x))].slice(-300);await put('cfg','fixlog',o);
  if(D.date&&log.some(x=>x.d===D.date)){const pd=S.days[D.date];D.f=clone(pd.f);D.src='day';D.sd=D.date;D.adj=false}
  say('Formula corrected and stock recalculated: '+log.map(x=>x.l+' on '+dFmt(x.d)+' '+x.from+' → '+x.to).join('; ')+'.')}}

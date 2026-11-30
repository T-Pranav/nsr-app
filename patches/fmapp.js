/* ===== Feed Mill phone app: stock as a card list (search, filters, totals, tap for details) ===== */
let SAF='all',SAO='';
function stockApp(){if(SCN)return scView();const C=calc();let rv=0,mv=0,low=0;const all=Object.keys(S.items).map(k=>{const i=S.items[k],x=C[k]||{m:0,g:0},t=x.m+x.g,v=t*num(i.r),lw=t<0||(num(i.lv)>0&&t<=num(i.lv));i.t=='RM'?rv+=v:mv+=v;if(lw)low++;return {k,i,x,t,v,lw}});
 const list=all.filter(r=>(SAF=='all'||(SAF=='low'?r.lw:r.i.t==SAF))&&key(r.i.n).includes(key(q))).sort((a,b)=>b.lw-a.lw||a.i.n.localeCompare(b.i.n));
 const chip=(v,l,n)=>`<button class="fa-chip${SAF==v?' on':''}" data-a="safil" data-v="${v}">${l}${n!=null?` <b>${n}</b>`:''}</button>`;
 return `<div class="fa-tot"><div><small>Raw materials</small><b>₹${cpt(rv)}</b></div><div><small>Medicines</small><b>₹${cpt(mv)}</b></div><div class="${low?'bad':''}"><small>Low / negative</small><b>${low}</b></div></div>
 <input id="q" class="fa-search" type="search" placeholder="Search item" value="${h(q)}">
 <div class="fa-chips">${chip('all','All',all.length)}${chip('RM','Raw material')}${chip('MD','Medicine')}${chip('low','Low',low)}</div>
 <div class="fa-list">${list.map(r=>{const o=SAO==r.k,x=r.x;return `<div class="fa-card${r.lw?' low':''}${o?' open':''}" data-a="saop" data-k="${r.k}">
  <div class="fa-row"><div><b>${h(r.i.n)}</b><small>${r.i.t=='RM'?'Raw material':'Medicine'}${num(r.i.r)?' · ₹'+f2(r.i.r)+'/kg':''}</small></div><div class="fa-q"><b>${f2(r.t)}</b><small>kg</small></div></div>
  <div class="fa-split"><span>Mill <b>${f2(x.m)}</b></span><span>Godown <b>${f2(x.g)}</b></span><span>₹${cpt(r.v)}</span></div>
  ${o?`<div class="fa-more"><span>Opening</span><b>${f2(num(r.i.m)+num(r.i.g))}</b><span>Purchased</span><b>${f2(x.p)}</b><span>Consumed</span><b>${f2(x.c)}</b>${x.tr?`<span>Transfers</span><b>${f2(x.tr)}</b>`:''}${x.sl?`<span>Sold</span><b>${f2(x.sl)}</b>`:''}${num(r.i.lv)?`<span>Reorder at</span><b>${f2(r.i.lv)}</b>`:''}${r.i.ex?`<span>Expiry</span><b>${dFmt(r.i.ex)}</b>`:''}</div>`:''}</div>`}).join('')||'<div class="fa-empty">No items</div>'}</div>
 <button class="fa-wide" data-a="scopen">📋 Physical stock count</button>`}

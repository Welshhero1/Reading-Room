/* =====================================================================
   Supernovas, rules only (1 Jan 2027, REQ-273 to REQ-278). No 3D and no page code: unit-tested in tests/novas.spec.js.
   A group's star lives on what the owner finishes. When its whole group is finished its sun swells and reddens, and waits; the owner sets
   it off. One record for each group, in the account as state/nova_<room>_<group>:
     {at, n, ids, past}   n: how often it has gone off. ids: the titles this star counts, fixed at the first finish, so that new
                          arrivals do not move the finish line. past: every title an earlier star has counted.
   Records are kept by group, never by sun: small groups share a sun, and which ones do changes with the shelves.
   An item here is {id, g, vols:[ids], coming}; lit(id) says whether that title has its permanent star (05g-stars.js).
   ===================================================================== */
const NOVA_PREFIX="nova_",NOVA_LEAST=3;   // at least three real finishes: clearing shelves alone never sets one off
const novaIds=L=>[...new Set((Array.isArray(L)?L:[]).filter(x=>typeof x==="string"&&x&&x.length<64))].slice(0,600);
const novaWhole=r=>r&&typeof r==="object"&&+r.at>0?{at:+r.at,n:Math.max(0,Math.floor(+r.n)||0),ids:novaIds(r.ids),past:novaIds(r.past)}:null;
const novaFin=(i,lit)=>lit(i.id)||!!(i.vols&&i.vols.length&&i.vols.every(lit));
/* One group: what its star counts, how much of that is finished, and what has arrived since. A title no longer on the shelves is not
   in the way, and counts as finished only if it was. */
function novaCount(rec,items,lit){ const on=new Map(items.map(i=>[i.id,i])),past=new Set(rec?rec.past:[]),fresh=items.filter(i=>!past.has(i.id)&&!i.coming).map(i=>i.id);
  const begun=!!(rec&&rec.ids.length),ids=begun?rec.ids:fresh,fin=id=>on.has(id)?novaFin(on.get(id),lit):lit(id);
  const done=ids.filter(fin).length,left=ids.filter(id=>on.has(id)&&!fin(id)).length;
  return {ids,begun,fresh,done,left,of:done+left,n:rec?rec.n:0}; }
/* A sun, from the groups that share it. burn: still being finished. ready: everything is. after: it has gone off, and too little that is
   new has arrived to make another star. */
function novaSun(counts){ const sum=k=>counts.reduce((a,c)=>a+c[k],0),done=sum("done"),left=sum("left"),n=Math.max(0,...counts.map(c=>c.n)),fresh=counts.reduce((a,c)=>a+c.fresh.length,0);
  return {done,left,of:done+left,n,phase:!left&&done>=NOVA_LEAST?"ready":n&&fresh<NOVA_LEAST?"after":"burn"}; }
/* The groups of one sun whose record should now be written: {key:record}. The count begins at the first finish; a star that has run out
   of titles with fewer than three finished takes in what has arrived since. recs, counts: by group key. */
function novaDue(recs,counts,now){ const K=Object.keys(counts),out={},s=novaSun(K.map(k=>counts[k])); if(!s.done||s.phase==="ready") return out;
  K.forEach(k=>{ const c=counts[k],r=recs[k]||{at:0,n:0,ids:[],past:[]},more=c.begun?(s.left?[]:c.fresh.filter(id=>!c.ids.includes(id))):c.ids; if(more.length) out[k]={at:Math.max(now,r.at+1),n:r.n,ids:c.begun?c.ids.concat(more):more,past:r.past}; });
  return out; }
/* After it has gone off: everything it counted is behind it. */
const novaAfter=(rec,count,now)=>({at:Math.max(now,rec?rec.at+1:0),n:(rec?rec.n:0)+1,ids:[],past:novaIds((rec?rec.past:[]).concat(count.ids))});
/* Two devices: the newest record wins, but what has gone off on either stays behind it. */
function mergeNovas(local,remote){ const novas={},push=[]; let changed=false; const same=(a,b)=>!!a&&!!b&&JSON.stringify(a)===JSON.stringify(b);
  new Set([...Object.keys(local),...Object.keys(remote)]).forEach(k=>{ const l=novaWhole(local[k]),r=novaWhole(remote[k]); if(!l&&!r) return;
    const top=!r||l&&l.at>=r.at?l:r,x=!l||!r?top:Object.assign({},top,{n:Math.max(l.n,r.n),past:novaIds(top.past.concat((top===l?r:l).past))}); x.ids=x.ids.filter(id=>!x.past.includes(id));
    novas[k]=x; if(!same(x,r)) push.push(k); if(!same(x,l)) changed=true; });
  return {novas,push,changed}; }

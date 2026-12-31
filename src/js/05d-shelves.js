/* ==================================================================
   Refresh the shelves (31 Dec 2026, REQ-221 to REQ-225). Rules only: no 3D and no page code (tests/shelves.spec.js).
   A list of what the owner has shown no interest in, so they can clear it. Nothing is ever removed without their say-so.
   ================================================================== */
/* Has the owner shown any interest? S: keepState() (05b). Part of a series counts for the whole of it. */
function shelfTouched(b,S){ const ids=[b.id].concat((b.vols||[]).map(v=>v.id));
  return ids.some(id=>isMarked(id,S))||!!b.mine||!!b.kept||!!(keepLive((S.kept||{})[b.id])&&S.kept[b.id].chosen); }
/* What to look through, shelf by shelf, oldest first; the top shelf (podcasts, channels, sites) has no years, so it goes by title. items: the room's own list; stay: {id:{on,at}}. */
function shelfCandidates(items,S,stay){ const year=b=>parseInt(String(b.y||b.date||"").match(/\d{4}/)||0,10)||9999;
  return (items||[]).filter(b=>b&&b.id&&b.t&&!b.nb&&!((stay||{})[b.id]||{}).on&&!shelfTouched(b,S)).sort((a,b)=>year(a)-year(b)||(a.t<b.t?-1:1)); }
/* "Stay": the newest answer wins, per item. {stay, push: this copy has something the other lacks}. */
function mergeStay(local,remote){ const out={}; let push=false; const L=local||{},R=remote&&typeof remote==="object"?remote:{};
  new Set([...Object.keys(L),...Object.keys(R)]).forEach(id=>{ const l=+((L[id]||{}).at)>0?L[id]:null,r=+((R[id]||{}).at)>0?R[id]:null; if(!l&&!r) return;
    const mine=!!l&&(!r||+l.at>+r.at),x=mine?l:r; if(mine) push=true; out[id]={on:!!x.on,at:+x.at}; });
  return {stay:Object.fromEntries(Object.entries(out).sort((a,b)=>b[1].at-a[1].at).slice(0,1000)),push}; }

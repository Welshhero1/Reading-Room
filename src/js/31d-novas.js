/* =====================================================================
   Supernovas (1 Jan 2027, REQ-273 to REQ-278): keeping the records. The rules are in 05h-novas.js, the picture in 69c-nova-art.js.
   ===================================================================== */
const NOVA_KEY="reading-room-novas-v1"; let NOVAS=store.get(NOVA_KEY,{})||{};
const novaLit=id=>starLive(STARS[id]),novaRec=k=>novaWhole(NOVAS[DIM+"_"+k]);
function novaPut(k,rec){ const id=DIM+"_"+k; NOVAS[id]=rec; store.set(NOVA_KEY,NOVAS); if(SYNC.ready) syncPush("state",NOVA_PREFIX+id,rec); }
/* The groups of a sun (constData), counted. */
function novaCounts(s){ const out={}; s.keys.forEach(k=>{ out[k]=novaCount(novaRec(k),s.items.filter(i=>i.g===k).map(i=>({id:i.id,vols:i.b.series?i.moons.map(m=>m.id):[],coming:i.b.status==="coming"})),novaLit); }); return out; }
const novaOf=s=>novaSun(Object.values(novaCounts(s)));
/* Begin the count where something has been finished. Only once the account has answered and the shelves are complete, or a star would
   count too few titles. */
function novaSweep(){ if(!SYNC.ready||!SYNC.jready||!tasteReady||DIM==="books"&&!REFRESH.settled||!CX.ok) return;
  constData().suns.forEach(s=>{ const recs={}; s.keys.forEach(k=>{ recs[k]=novaRec(k); }); const due=novaDue(recs,novaCounts(s),Date.now()); Object.keys(due).forEach(k=>novaPut(k,due[k])); }); }
function novaFire(s){ const C=novaCounts(s); if(novaSun(Object.values(C)).phase!=="ready") return false; s.keys.forEach(k=>novaPut(k,novaAfter(novaRec(k),C[k],Date.now()))); return true; }
function novasFromAccount(state){ const R={}; Object.keys(state).forEach(k=>{ if(k.startsWith(NOVA_PREFIX)) R[k.slice(NOVA_PREFIX.length)]=state[k]; });
  const M=mergeNovas(NOVAS,R); NOVAS=M.novas; M.push.forEach(k=>syncPush("state",NOVA_PREFIX+k,NOVAS[k])); if(M.changed){ store.set(NOVA_KEY,NOVAS); constChanged(); } }

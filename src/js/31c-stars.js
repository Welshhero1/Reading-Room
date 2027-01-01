/* =====================================================================
   Permanent stars (1 Jan 2027, REQ-269 to REQ-272): keeping them. The rules are in 05g-stars.js, the drawing in 70-constellation.js.
   ===================================================================== */
const STAR_KEY="reading-room-stars-v1"; let STARS=store.get(STAR_KEY,{})||{};
const STARNEW={};   // lit by you since the page opened: id → when its flare began (0: not seen yet)
/* The room and group of a title. Only its own room knows the group for certain: another room has a shorter description to go on. */
function starHome(id){ const b=BY_ID[id]; if(b){ if(b.source||b.nb) return null; const g=groupHome(b.inSeries&&BY_ID[b.inSeries]||b); return {room:DIM,group:g?g.key:"",sure:true}; }
  const x=catGet(id),T=x&&GROUPS_DATA[x.dim]; return T?{room:x.dim,group:groupsOf(x,T.systems,T.tags,{},x.dim)[0]||""}:null; }
function starPut(id,rec){ STARS[id]=rec; store.set(STAR_KEY,STARS); if(SYNC.ready) syncPush("state",STAR_PREFIX+id,rec); }
/* After a change to one title. Returns true if its star has just been lit. */
function starCheck(id){ const n=starNext(STARS[id],JR[id],GONE[id]); if(!n) return false; if(n.off){ delete STARNEW[id]; starPut(id,n); return false; }
  const h=starHome(id); if(!h) return false; starPut(id,Object.assign(n,h)); return true; }
/* Everything finished before, on another device or through Jarvis, and groups that can now be told for certain. */
function starSweep(){ let n=0; new Set([...Object.keys(JR).filter(id=>JR[id].st==="done"),...Object.keys(STARS)]).forEach(id=>{ const was=STARS[id]; starCheck(id);
    const r=STARS[id]; if(starLive(r)&&!r.sure&&r.room===DIM&&BY_ID[id]){ const h=starHome(id); if(h) starPut(id,Object.assign({},r,h)); } if(STARS[id]!==was) n++; }); novaSweep(); if(n) constChanged(); }
let starTimer; window.addEventListener("bookstates",()=>{ clearTimeout(starTimer); starTimer=setTimeout(()=>{ try{ starSweep(); }catch(e){ console.warn("stars",e); } },600); });
function starsFromAccount(state){ const R={}; Object.keys(state).forEach(k=>{ if(k.startsWith(STAR_PREFIX)) R[k.slice(STAR_PREFIX.length)]=state[k]; });
  const M=mergeStars(STARS,R); STARS=M.stars; M.push.forEach(id=>syncPush("state",STAR_PREFIX+id,STARS[id])); if(M.changed){ store.set(STAR_KEY,STARS); constChanged(); } }
const starsOf=room=>Object.keys(STARS).filter(id=>starLive(STARS[id])&&STARS[id].room===room);
const starWords=id=>id in STARNEW&&!STARNEW[id]?". A new star in this galaxy":"";

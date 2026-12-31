/* ==================================================================
   What is kept, and which change wins (30 Dec 2026, REQ-200 to REQ-203). Rules only: no 3D and no page code, so they are
   unit-tested (tests/kept-items.spec.js) and shared with the Drive tools (tools/drive-export).
   The weekly refresh replaces each new-books shelf. A book the owner has marked (or kept from New for you) is saved as a record of its own
   (state/keep_<id>) and never leaves; a book they turned down never comes back under another id.
   ================================================================== */
const KEEP_PREFIX="keep_",WEEKLY_DAYS=150;
const plainWords=s=>String(s==null?"":s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/&/g," and ").replace(/['’]/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const plainTitle=t=>plainWords(String(t==null?"":t).replace(/\s*\([^)]*\)\s*$/,"")).replace(/^(the|a|an) (?=.)/,"");
const mainTitle=t=>{ const s=String(t==null?"":t),k=s.indexOf(":"); return plainTitle(k>0?s.slice(0,k):s); };
const subTitle=t=>{ const s=String(t==null?"":t),k=s.indexOf(":"); return k>0?plainWords(s.slice(k+1)):""; };
const JUST_A_LABEL=/^(a|an|the)? ?(\w+ )?(novel|story|memoir|thriller|novella|stories|biography|history)$/;
/* The same first author: the same names in any order, or the same surname with first names or initials that agree. */
function sameMaker(a,b){ const first=x=>plainWords(String(x==null?"":x).split(/,|&| and | with /i)[0]).split(" ").filter(w=>w&&!/^(jr|sr|ii|iii)$/.test(w)),x=first(a),y=first(b);
  if(!x.length||!y.length) return false; if(x.slice().sort().join()===y.slice().sort().join()) return true;
  return x[x.length-1]===y[y.length-1]&&(x.length<2||y.length<2||x[0][0]===y[0][0]); }
/* The same work under another id. A subtitle missing on one side counts as the same only when it is just a label ("A Novel") or
   both came out in the same year; otherwise it may be a sequel ("Dune" and "Dune: Messiah"). */
function sameWork(a,b){ if(!a||!b||!sameMaker(a.a,b.a)) return false; const ta=plainTitle(a.t),tb=plainTitle(b.t); if(!ta||!tb) return false; if(ta===tb) return true;
  if(mainTitle(a.t)!==mainTitle(b.t)) return false; const sa=subTitle(a.t),sb=subTitle(b.t); if(sa&&sb) return false;
  const y=x=>String(x.y||x.date||"").slice(0,4); return JUST_A_LABEL.test(sa||sb)||(!!y(a)&&y(a)===y(b)); }
/* An id for a book that came without one: from its title and author, so it is the same every week and never another book's. */
function workId(x,wing){ const k=(String(x.t)+"|"+String(x.a)).trim().toLowerCase(); let h=5381; for(let i=0;i<k.length;i++) h=((h*33)^k.charCodeAt(i))>>>0;
  return "r_"+wing+"_"+plainWords(x.t).replace(/[^a-z0-9]+/g,"_").slice(0,20)+"_"+h.toString(36); }
/* Has the owner marked it? S: { journey:{id:entry}, owned:id=>bool, like:[id], dislike:[{id,t,a}], hidden:[id] } */
function isMarked(id,S){ const j=(S.journey||{})[id]; return !!(j&&(j.st||j.rate||j.note))||!!S.owned(id)||(S.like||[]).includes(id); }
const keepLive=k=>!!(k&&k.t&&k.a&&!k.gone);
/* Wanted on a shelf: marked, or kept from New for you (its record says chosen). */
function isWanted(id,S){ const k=(S.kept||{})[id]; return isMarked(id,S)||(keepLive(k)&&!!k.chosen); }
/* Turned down: by id, or the same work under another id. Anything owned stays. */
function isPassed(x,S){ if(S.owned(x.id)) return false;
  if((S.hidden||[]).includes(x.id)||(S.dislike||[]).some(d=>d&&d.id===x.id)) return true;
  return !isWanted(x.id,S)&&(S.dislike||[]).some(d=>d&&(d.dim||"books")==="books"&&sameWork(d,x)); }
/* The usable books of a weekly list, with the id each one goes by: [{id, raw}], or null when it is too short to use.
   S also has: today "YYYY-MM-DD", permanent(id) (already a book of its own on the shelves), kept {id:record}. */
function weeklyList(books,wing,S){
  const cut=Date.parse(S.today)-WEEKLY_DAYS*864e5,kept=S.kept||{};
  const good=(Array.isArray(books)?books:[]).filter(x=>x&&typeof x==="object"&&x.t&&x.a&&(!x.date||!(Date.parse(x.date)<cut)));
  if(good.length<3) return null;
  const seen=new Set(),out=[];
  good.forEach(raw=>{
    let id=String(raw.id||"").toLowerCase().replace(/[^a-z0-9_]/g,"").slice(0,40)||workId(raw,wing);
    if(S.permanent(id)) id="r_"+id;
    /* an id reused for a different book must not take over the kept one's place and marks */
    if(keepLive(kept[id])&&!(sameWork(kept[id],raw)||(mainTitle(kept[id].t)===mainTitle(raw.t)&&sameMaker(kept[id].a,raw.a)))) id=workId(raw,wing);
    /* the same book under a new id keeps the id its status, rating and notes are saved under */
    if(!isMarked(id,S)&&!keepLive(kept[id])){ const old=Object.keys(kept).find(k=>keepLive(kept[k])&&sameWork(kept[k],raw)); if(old) id=old; }
    if(isPassed({id,t:raw.t,a:raw.a},S)) return;
    const twin=out.find(o=>o.id===id); if(twin&&sameWork(twin.raw,raw)) return;
    if(seen.has(id)) id+="_"+(parseInt(raw.rank,10)||out.length+1);
    seen.add(id); out.push({id,raw}); });
  return out; }
/* What goes on the new shelf: only what the owner wants (REQ-211). The rest are finds, in New for you (05c-finds.js). */
function weeklyShelf(books,wing,S){ const list=weeklyList(books,wing,S); return list&&list.filter(o=>isWanted(o.id,S)); }
/* Marked, but not saved yet. A record dropped on purpose stays dropped unless the mark is newer (S.time: when it was last marked). */
function keepDue(id,S){ const k=(S.kept||{})[id]; return isMarked(id,S)&&!keepLive(k)&&!(k&&k.gone&&S.time(id)<=+k.gone); }
const KEEP_FIELDS=["w","t","a","y","date","dateText","status","when","lvl","len","hook","syn","why","best","buzz"];
function keepRecord(b,at){ const r={at}; KEEP_FIELDS.forEach(k=>{ if(b[k]) r[k]=String(b[k]).replace(/\s+/g," ").trim().slice(0,1600); }); if(Array.isArray(b.tags)&&b.tags.length) r.tags=b.tags.slice(0,6).map(x=>String(x).slice(0,30)); if(b.chosen) r.chosen=true; return r; }
/* A record from the account can be trusted to replace this device's copy only if it is whole. */
const keepWhole=r=>!!(r&&typeof r==="object"&&(+r.gone>0||(r.t&&r.a)));
/* Kept books that need a place of their own: not on a shelf already, not turned down, and not a second copy of a marked book. */
function keptShelf(kept,shown,S){ const ids=new Set(shown.map(b=>b.id));
  return Object.keys(kept||{}).filter(id=>keepLive(kept[id])&&!ids.has(id)&&!isPassed({id,t:kept[id].t,a:kept[id].a},S)&&
    !shown.some(b=>sameWork(b,kept[id])&&isMarked(b.id,S))).map(id=>Object.assign({id},kept[id])); }

/* ---------- which change wins between devices, the account and Jarvis: always the newest ---------- */
/* The time for a change made now: always later than the last known change, so a device with a fast clock can't lock an item. */
const nextTime=(now,...known)=>Math.max(now,...known.map(t=>(+t||0)+1));
const newestTimes=(at,max)=>{ const e=Object.entries(at); return e.length<=max?at:Object.fromEntries(e.sort((a,b)=>b[1]-a[1]).slice(0,max)); };
const jrMarks=j=>!!(j&&typeof j==="object"&&(["want","reading","done"].includes(j.st)||+j.rate||j.note));
/* Journey. A cleared item leaves a dated marker ({upd}) in the account, so a device with an old copy can't bring it back.
   local {id:entry}, gone {id:time cleared here}, remote {id:doc}; first: first answer from the account; pending(id): a write is on its way.
   Returns { take:{id:doc}, drop:[id], gone:{id:time}, push:{id:doc} }. */
function mergeJourney(local,gone,remote,first,pending){ const out={take:{},drop:[],gone:Object.assign({},gone),push:{}};
  new Set([...Object.keys(local),...Object.keys(gone),...Object.keys(remote)]).forEach(id=>{ const l=local[id],r=remote[id];
    if(!r||typeof r!=="object"){ if(l){ if(first||pending(id)) out.push[id]=l; else out.drop.push(id); } return; }
    const lt=l?+l.upd||0:id in gone?+gone[id]||0:-1,rt=+r.upd||0;
    if(rt<lt){ out.push[id]=l||{upd:lt}; return; }
    if(jrMarks(r)){ out.take[id]=r; delete out.gone[id]; } else { if(l) out.drop.push(id); out.gone[id]=rt; } });
  return out; }
const trustedTimes=(mine,theirs,since)=>theirs||since===undefined?mine||{}:Object.fromEntries(Object.entries(mine||{}).filter(x=>+x[1]>=since));
/* Owned: { map:{id:bool}, at:{id:time} }. Without a time the account wins, as before. An account copy with no times at all was
   written by a page opened before times existed: only changes made here since `since` (this page opening) can beat it. */
function mergeOwned(local,remote,since){ const L=local.map||{},R=remote.map||{},la=trustedTimes(local.at,remote.at,since),ra=remote.at||{},out={map:Object.assign({},R),at:Object.assign({},ra),push:false};
  Object.keys(la).forEach(id=>{ if(id in L&&(+la[id]||0)>(+ra[id]||0)){ out.map[id]=!!L[id]; out.at[id]=la[id]; out.push=true; } });
  return out; }
/* Likes, Not for me and hidden: newest wins per item; with no times (or the same) both sides are joined, as before. */
function mergeTaste(local,remote,since){ const A=x=>Array.isArray(x)?x:[],side=s=>({like:new Set(A(s.like)),dis:new Map(A(s.dislike).filter(x=>x&&x.id).map(x=>[x.id,x])),hid:new Set(A(s.hidden)),at:s.at||{}});
  const L=side(Object.assign({},local,{at:trustedTimes(local.at,remote.at,since)})),R=side(remote),out={like:[],dislike:[],hidden:[],at:{},push:false};
  new Set([...L.like,...R.like,...L.dis.keys(),...R.dis.keys(),...L.hid,...R.hid,...Object.keys(L.at),...Object.keys(R.at)]).forEach(id=>{
    const la=+L.at[id]||0,ra=+R.at[id]||0,from=la>ra?[L]:ra>la?[R]:[L,R]; if(la>ra) out.push=true;
    if(from.some(s=>s.like.has(id))) out.like.push(id);
    const d=from.map(s=>s.dis.get(id)).find(Boolean); if(d) out.dislike.push(d);
    if(from.some(s=>s.hid.has(id))) out.hidden.push(id);
    if(la||ra) out.at[id]=Math.max(la,ra); });
  return out; }
/* Times for the items that differ between two copies of the taste lists. */
function stampTaste(before,after,at,now){ const has=(s,id)=>[(s.like||[]).includes(id),(s.dislike||[]).some(x=>x&&x.id===id),(s.hidden||[]).includes(id)].join(),out=Object.assign({},at);
  new Set([before,after].flatMap(s=>[...(s.like||[]),...(s.dislike||[]).map(x=>x&&x.id),...(s.hidden||[])])).forEach(id=>{ if(id&&has(before,id)!==has(after,id)) out[id]=nextTime(now,at[id]); });
  return newestTimes(out,2000); }

/* =====================================================================
   Marked weekly books are kept (30 Dec 2026, REQ-200). The rules are in 05b-kept-items.js.
   A new book the owner marks is saved at once, on this device and in the account (state/keep_<id>). When the weekly
   refresh drops it, it moves to its bookcase's Favourites with the same id, so its status, rating and notes stay with it.
   ===================================================================== */
const KEPT_KEY="reading-room-kept-v1"; let KEPT=store.get(KEPT_KEY,{})||{};
const weeklyBook=b=>!!(b&&b.fresh&&!b.start&&!b.source);
function keepState(){ let T={}; try{ T={like:TASTE.like,dislike:TASTE.dislike,hidden:HIDDEN}; }catch(e){}
  return {journey:JR,owned:ownedRaw,like:T.like||[],dislike:T.dislike||[],hidden:T.hidden||[],today:todayISO(),time:id=>{ let t=0; try{ t=+tasteAt[id]||0; }catch(e){} return Math.max(+(JR[id]||{}).upd||0,+ownAt[id]||0,t); },kept:KEPT,permanent:id=>!!BY_ID[id]&&!weeklyBook(BY_ID[id])&&!BY_ID[id].kept}; }
function keepPut(id,rec){ KEPT[id]=rec; store.set(KEPT_KEY,KEPT); syncPush("state",KEEP_PREFIX+id,rec); }
function keepDrop(id){ if(keepLive(KEPT[id])) keepPut(id,{gone:Date.now()}); }
/* After the owner changes one book: save it if it is now marked. Unmarked while still on the weekly shelf, it is only a new book again. */
function keepCheck(id){ if(DIM!=="books") return; const b=BY_ID[id]; if(!weeklyBook(b)) return;
  if(isMarked(id,keepState())){ if(!keepLive(KEPT[id])) keepPut(id,keepRecord(b,Date.now())); } else if(!(KEPT[id]||{}).chosen) keepDrop(id); }   /* a book kept from New for you stays */
/* Save every marked book on the new shelves, including those marked on another device or through Jarvis.
   REFRESH.past holds what the refresh has taken off since the page opened: on a new device the marks can arrive after it. */
function keepSweep(){ if(DIM!=="books") return; const S=keepState(); BOOKS.filter(weeklyBook).concat(Object.values(REFRESH.past).filter(b=>!BY_ID[b.id])).forEach(b=>{ if(keepDue(b.id,S)) keepPut(b.id,keepRecord(b,Date.now())); }); }
let keepTimer; window.addEventListener("bookstates",()=>{ clearTimeout(keepTimer); keepTimer=setTimeout(()=>{ try{ keepSweep(); keptAgain(); }catch(e){ console.warn("keep",e); } },400); });
/* The account's copies: the newest wins, and what only this device has is sent up. */
function keptFromAccount(state){ let changed=false; const when=k=>k?Math.max(+k.at||0,+k.gone||0):-1,seen=new Set();
  Object.keys(state).filter(k=>k.startsWith(KEEP_PREFIX)).forEach(k=>{ const id=k.slice(KEEP_PREFIX.length),r=state[k]; if(!keepWhole(r)) return; seen.add(id);
    if(when(r)>when(KEPT[id])){ KEPT[id]=r.gone?{gone:+r.gone}:Object.assign(keepRecord(r,+r.at||0)); changed=true; } else if(when(r)<when(KEPT[id])) syncPush("state",k,KEPT[id]); });
  Object.keys(KEPT).forEach(id=>{ if(!seen.has(id)) syncPush("state",KEEP_PREFIX+id,KEPT[id]); });
  if(changed){ store.set(KEPT_KEY,KEPT); keptAgain(); } }
/* When the marks or the kept books change from outside, lay the shelves out again. */
function keptAgain(){ if(DIM!=="books"||!REFRESH.settled) return; if(activeBook||readingBook){ clearTimeout(keepTimer); keepTimer=setTimeout(keptAgain,3000); return; }   /* never under an open book */
  Object.keys(REFRESH.docs).forEach(g=>{ try{ applyRefresh(g,REFRESH.docs[g]); }catch(e){ console.warn("refresh",g,e); } }); keptShow(); }
/* Wait for the weekly list before giving kept books a place, so none flits from one shelf to the other. */
function keptSettle(){ if(!REFRESH.settled){ REFRESH.settled=true; } try{ keepSweep(); keptShow(); }catch(e){ console.warn("kept",e); } }
function keptBook(k){ const c=(v,n)=>clean(v,n),w=GENRES.includes(k.w)?k.w:"ai",pal=WINGS[w].palette,b={id:k.id,kept:true,w,t:c(k.t,160),a:c(k.a,90),y:c(k.y,9),lvl:["Light","Moderate","Demanding"].includes(k.lvl)?k.lvl:"Moderate",len:["Short","Medium","Long"].includes(k.len)?k.len:"Medium",
    tags:(Array.isArray(k.tags)?k.tags:[]).slice(0,6).map(x=>c(x,30)).filter(Boolean),hook:c(k.hook,240),syn:c(k.syn,1400),why:c(k.why,900),best:c(k.best,400),like:[]};
  const i=b.t.indexOf(": "); b.st=i>0?b.t.slice(0,i):b.t; b.sub=i>0?b.t.slice(i+2):""; b.col=pal[(b.id.length*7+b.t.length)%pal.length]; b.pick=800+b.t.length; b.sur=b.a.split(/,| & | with /)[0].trim().split(" ").pop(); return b; }
function keptHide(which){ const out=BOOKS.filter(b=>b.kept&&which(b)); if(!out.length) return; const relay=new Set();
  out.forEach(b=>{ BOOKS.splice(BOOKS.indexOf(b),1); delete BY_ID[b.id]; if(!has3D||!scene) return; const o=books3d.find(x=>x.b===b); if(!o||o===activeBook) return;
    const cs=cases[o.caseKey]; cs.books=cs.books.filter(x=>x!==o); cs.order=cs.order.filter(x=>x!==o); disposeBookObj(o); relay.add(o.caseKey); });
  relay.forEach(g=>{ try{ layoutCase(cases[g],false); }catch(e){ console.warn("layout",e); } }); }
function keptShow(){ if(DIM!=="books"||!REFRESH.settled) return; const S=keepState();
  const want=new Map(keptShelf(KEPT,BOOKS.filter(b=>!b.kept&&!b.source),S).map(k=>[k.id,k])); keptHide(b=>!want.has(b.id));
  const add=[...want.values()].filter(k=>!BY_ID[k.id]).map(keptBook); if(add.length){ add.forEach(b=>{ BOOKS.push(b); BY_ID[b.id]=b; });
    if(has3D&&scene&&cases.ai){ const relay=new Set(); add.forEach(b=>{ if(books3d.some(o=>o.b===b)) return; const c=cases[b.w]; c.order.push(makeBookObj(c,b)); relay.add(b.w); }); relay.forEach(g=>{ try{ layoutCase(cases[g],false); }catch(e){ console.warn("layout",e); } }); }
    updateBrand(); saveList(); if(catOpen()) renderCatalogue(); if(listDrawer.classList.contains("open")) renderMyList(); } }

/* =====================================================================
   One catalogue of everything (13 Dec 2026, REQ-109 and REQ-110).
   Every room's items, available in any room: books (from the copy in 00b), albums, films and series, games, their
   new and upcoming lists, and the owner's own additions. Read-only: the rooms still own their shelves.
   Each entry: {id, dim, t, a, y, w, hook, tags, lvl, len, fresh, coming, mine}. Ids are unique across rooms:
   books plain, albums m_, films and series s_, games g_, the owner's additions u_.
   ===================================================================== */
const CAT={base:null};
const CAT_DIMS=["books","music","screen","games"];
function catEntry(b,dim,extra){ return Object.assign({id:b.id,dim,t:b.t||"",a:b.a||"",y:b.y||"",w:b.w||"",hook:b.hook||"",tags:Array.isArray(b.tags)?b.tags.slice(0,6):[],
  lvl:b.lvl||"",len:b.len||"",fresh:!!b.fresh,coming:b.status==="coming",mine:false},extra||{}); }
function catBase(){ if(CAT.base) return CAT.base; const out={books:[],music:[],screen:[],games:[]},seen=new Set();
  const add=(list,dim)=>(list||[]).forEach(b=>{ if(!b||!b.id||!b.t||b.source||b.nb||seen.has(b.id)) return; seen.add(b.id); out[dim].push(catEntry(b,dim)); });
  add(BOOKS_ALL,"books"); try{ add(FRESH_BOOKS_ADD,"books"); }catch(e){}
  add(MUSIC.albums,"music"); add(MUSIC.fresh,"music");
  add(SCREEN.titles,"screen"); add(SCREEN.fresh,"screen");
  add(GAMES.titles,"games"); add(GAMES.fresh,"games");
  CAT.base=out; return out; }
/* The owner's additions from every room (addList is loaded later, by 42-add-your-own.js). */
function catAdditions(dim){ const L=typeof addList!=="undefined"&&Array.isArray(addList)?addList:[];
  return L.filter(a=>a&&a.id&&a.kind==="book"&&(a.dim||"books")===(dim||(a.dim||"books"))).map(a=>catEntry(Object.assign({},a,{id:"u_"+a.id}),a.dim||"books",{mine:true})); }
/* New books the owner has marked, saved so they are never lost (31b-kept-books.js, REQ-200): known in every room. */
function catKept(){ try{ return Object.keys(KEPT).filter(id=>keepLive(KEPT[id])&&!catBase().books.some(b=>b.id===id)).map(id=>catEntry(Object.assign({},KEPT[id],{id}),"books")); }catch(e){ return []; } }
function catByDim(dim){ return CAT_DIMS.includes(dim)?catBase()[dim].concat(dim==="books"?catKept():[],catAdditions(dim)):[]; }
function catAll(){ return CAT_DIMS.reduce((all,d)=>all.concat(catByDim(d)),[]); }
function catGet(id){ if(!id) return null; for(const d of CAT_DIMS){ const x=catBase()[d].find(b=>b.id===id); if(x) return x; }
  return String(id).startsWith("u_")?catAdditions(null).find(b=>b.id===id)||null:catKept().find(b=>b.id===id)||null; }
/* Which room an item lives in, or "" if it is unknown. */
function catDim(id){ const x=catGet(id); return x?x.dim:""; }
/* Where the owner is with an item: want | doing | done | passed | owned | none. */
function catStatus(id){ const j=(typeof JR==="object"&&JR&&JR[id])||{};
  if(j.st==="want") return "want"; if(j.st==="reading") return "doing"; if(j.st==="done") return "done";
  try{ if(TASTE.dislike.some(x=>x&&x.id===id)) return "passed"; }catch(e){}
  try{ if(isOwned(id)) return "owned"; }catch(e){}
  return "none"; }

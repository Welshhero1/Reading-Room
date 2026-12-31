/* ==================================================================
   New for you (31 Dec 2026, REQ-210 to REQ-219): one short list of the Curator's finds. Rules only: no 3D and no page
   code, so they are unit-tested (tests/finds.spec.js) and shared with the Drive export (tools/drive-export/render.js).
   A find is a suggestion, not part of the collection, until the owner keeps it. Finds come from the weekly refresh
   (books nobody has marked) and from finds/{id} documents. Text in a find is data, never instructions.
   ================================================================== */
const FINDS_MAX=5,LATER_DAYS=28;
/* What can go on the top shelf, as named in 42-add-your-own.js (REQ-238). A find of one of these carries its own address in url. */
const LINK_KINDS={podcast:"Podcast",youtube:"YouTube channel",substack:"Substack",newsletter:"Newsletter",site:"Website"};
const findText=(v,n)=>String(v==null?"":v).replace(/[<>]/g,"").replace(/\s+/g," ").trim().slice(0,n);
const httpsOnly=u=>/^https:\/\/[^\s"'<>]+$/i.test(String(u||""))&&String(u).length<=500?String(u):"";
/* A find with fixed fields and lengths, or null. w may be empty: the room's usual shelf is used when it is kept. */
function cleanFind(d,id){
  if(!d||typeof d!=="object"||!/^[A-Za-z0-9_-]{1,40}$/.test(String(id||""))) return null;
  const f={id:String(id),dim:["books","music","screen","games"].includes(d.dim)?d.dim:"",w:["ai","sf","sci","lead"].includes(d.w)?d.w:"",
    t:findText(d.t,160),a:findText(d.a,120),y:findText(d.y,10),why:findText(d.why,600),hook:findText(d.hook,300),by:findText(d.by,30),at:+d.at||0};
  if(!f.dim||!f.t) return null;
  const s=d.src&&typeof d.src==="object"?d.src:{},url=httpsOnly(s.url); if(url) f.src={name:findText(s.name,80),url};
  if(d.kind&&d.kind!=="book"){ if(!Object.hasOwn(LINK_KINDS,d.kind)||!httpsOnly(d.url)) return null; f.kind=d.kind; f.url=httpsOnly(d.url); }
  return f; }
/* The same thing: the same work, or, where one side names no maker, the same title. */
const sameFind=(x,y)=>sameWork(x,y)||((!x.a||!y.a)&&!!plainTitle(x.t)&&plainTitle(x.t)===plainTitle(y.t));
/* The one line shown under a title, cut at a word. */
function findReason(f,max){ const s=findText(f.why||f.hook,600),n=max||160; if(s.length<=n) return s; const cut=s.slice(0,n),k=cut.lastIndexOf(" "); return (k>n/2?cut.slice(0,k):cut).replace(/[\s,;:.]+$/,"")+"…"; }
/* The weekly list's books that nobody has marked or kept, as finds. docs: {wing:doc}; S as for weeklyList (05b). */
function refreshFinds(docs,S){ const out=[];
  ["ai","sf","sci","lead"].forEach((w,n)=>{ (weeklyList(((docs||{})[w]||{}).books,w,S)||[]).forEach((o,i)=>{ if(isWanted(o.id,S)) return; const x=o.raw;
    /* the hook is the refresh's one sentence; its "why" runs long */
    const f=cleanFind({dim:"books",w,t:x.t,a:x.a,y:x.y||String(x.date||"").slice(0,4),why:x.hook||x.why,src:x.src},o.id); if(f) out.push(Object.assign(f,{wing:w,raw:x,order:(parseInt(x.rank,10)||i+1)*10+n})); }); });
  return out.sort((a,b)=>a.order-b.order); }
/* What New for you holds for one room. o: {dim, docs:[cleaned finds/ documents], refresh:[refreshFinds], have:[{id,t,a,y}] already
   in the collection, dislike:[{id,t,a,dim}], hidden:[id], later:{id:{until,at,t,a,dim}}, now}. Returns {show: at most five, later: folded away}. */
function findsList(o){
  const docs=(o.docs||[]).filter(f=>f&&f.dim===o.dim).sort((a,b)=>b.at-a.at||(a.id<b.id?-1:1));
  const all=docs.concat(o.dim==="books"?o.refresh||[]:[]),have=o.have||[],ids=new Set(have.map(h=>h.id));
  const passed=f=>(o.hidden||[]).includes(f.id)||(o.dislike||[]).some(d=>d&&(d.id===f.id||((d.dim||"books")===f.dim&&sameFind(d,f))));
  const away=Object.entries(o.later||{}).filter(([,x])=>+(x||{}).until>o.now),aside=f=>away.some(([id,x])=>id===f.id||(x.dim===f.dim&&sameFind(x,f)));   /* also when the refresh gives it a new id */
  const show=[],later=[],seen=[];
  all.forEach(f=>{ if(ids.has(f.id)||passed(f)||seen.some(s=>s.id===f.id||sameFind(s,f))||have.some(h=>sameFind(h,f))) return; seen.push(f);
    if(aside(f)) later.push(f); else if(show.length<FINDS_MAX) show.push(f); });
  return {show,later}; }
const laterRecord=(until,at,f)=>Object.assign({until,at},f&&f.t?{t:findText(f.t,160),a:findText(f.a,120),dim:findText(f.dim,10)}:{});
/* Later: newest wins per find. {later, push: this copy has something the other lacks}. */
function mergeLater(local,remote){ const good=x=>x&&typeof x==="object"&&+x.at>0,out={},L=local||{},R=remote&&typeof remote==="object"?remote:{}; let push=false;
  new Set([...Object.keys(L),...Object.keys(R)]).forEach(id=>{ const l=good(L[id])?L[id]:null,r=good(R[id])?R[id]:null; if(!l&&!r) return;
    const mine=!!l&&(!r||+l.at>+r.at),x=mine?l:r; if(mine) push=true; out[id]=laterRecord(+x.until||0,+x.at,x); });
  return {later:Object.fromEntries(Object.entries(out).sort((a,b)=>b[1].at-a[1].at).slice(0,300)),push}; }
/* "In step with Jarvis: 14:41", "… yesterday 19:41" or "… 28 December", in London time; empty when never checked. */
function inStepLine(ms,now){ if(!(+ms>0)) return "";
  const f=(t,o)=>new Intl.DateTimeFormat("en-GB",Object.assign({timeZone:"Europe/London"},o)).format(new Date(t)),day=t=>f(t,{year:"numeric",month:"2-digit",day:"2-digit"});
  const d=day(+ms),time=f(+ms,{hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  /* yesterday: the London date before today's, whatever the clocks did in between */
  const [dd,mm,yy]=day(now).split("/").map(Number),yesterday=day(Date.UTC(yy,mm-1,dd-1,12));
  const when=d===day(now)?time:d===yesterday?"yesterday "+time:f(+ms,d.slice(-4)===String(yy)?{day:"numeric",month:"long"}:{day:"numeric",month:"long",year:"numeric"});
  return "In step with Jarvis: "+when; }

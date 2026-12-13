/* =====================================================================
   The Atrium: pure rules (no DOM), unit-tested in tests/atrium.spec.js. REQ-140 to REQ-149.
   A journey entry (05-book-state.js): { st: "want"|"reading"|"done", since, done: "YYYY-MM-DD", upd }.
   ===================================================================== */
const ATR={DAY_START:4,STALE_DAYS:30,LATELY_DAYS:14,PER_DIM:2,DAY_MS:864e5};
const ATR_DIMS=["books","music","screen","games"];
const ATR_WORDS={books:{doing:"Reading",done:"Read",room:"Reading Room"},music:{doing:"Listening",done:"Heard",room:"Music Room"},
  screen:{doing:"Watching",done:"Watched",room:"Screening Room"},games:{doing:"Playing",done:"Played",room:"Games Room"}};
const ATR_MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const ATR_DAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const atrPad=n=>String(n).padStart(2,"0");
const atrIso=d=>d.getFullYear()+"-"+atrPad(d.getMonth()+1)+"-"+atrPad(d.getDate());
/* The Atrium's "day" (local time) starts at 4 am: 2 am on the 14th still belongs to the 13th. */
function atrDayKey(ms){ const d=new Date(ms); if(d.getHours()<ATR.DAY_START) d.setDate(d.getDate()-1); return atrIso(d); }
/* Show the Atrium by itself only on the first open of the day, and never when the page opened to show one item. */
function atrShouldArrive(lastKey,ms,arrivingWithItem){ return !arrivingWithItem&&atrDayKey(ms)!==lastKey; }
/* When the owner last touched an entry (ms). */
const atrTouched=j=>Math.max(+j.upd||0,+j.since||0);
/* On the go: everything marked Reading in any room, newest first, at most two per room;
   untouched for 30 days drops off here (it stays in the journey). get(id) is the catalogue (catGet). */
function atrOnGoAll(jr,get,now){ const out=[];
  Object.keys(jr||{}).forEach(id=>{ const j=jr[id],x=j&&j.st==="reading"?get(id):null;
    if(!x||!ATR_DIMS.includes(x.dim)||now-atrTouched(j)>ATR.STALE_DAYS*ATR.DAY_MS) return; out.push({id,dim:x.dim,item:x,since:+j.since||+j.upd||0,touched:atrTouched(j)}); });
  return out.sort((a,b)=>b.touched-a.touched||(a.id<b.id?-1:1)); }
function atrOnGo(jr,get,now){ const n={}; return atrOnGoAll(jr,get,now).filter(r=>(n[r.dim]=(n[r.dim]||0)+1)<=ATR.PER_DIM); }
/* How many are on the go in each room (for the doors), before the two-per-room limit. */
function atrRoomCounts(jr,get,now){ const c={books:0,music:0,screen:0,games:0}; atrOnGoAll(jr,get,now).forEach(r=>c[r.dim]++); return c; }
/* Lately finished: marked Finished in the last 14 days, newest first. */
function atrLately(jr,get,now,max){ const from=atrIso(new Date(now-ATR.LATELY_DAYS*ATR.DAY_MS)),out=[];
  Object.keys(jr||{}).forEach(id=>{ const j=jr[id],x=j&&j.st==="done"&&/^\d{4}-\d\d-\d\d$/.test(j.done||"")?get(id):null;
    if(x&&ATR_DIMS.includes(x.dim)&&j.done>=from) out.push({id,dim:x.dim,item:x,done:j.done,touched:+j.upd||0}); });
  return out.sort((a,b)=>b.done.localeCompare(a.done)||b.touched-a.touched).slice(0,max||6); }
/* "since Thursday" within the last week, otherwise "since 2 Dec". */
function atrSince(ms,now){ if(!ms) return ""; const d=new Date(ms),days=Math.round((new Date(atrDayKey(now)+"T12:00").getTime()-new Date(atrDayKey(ms)+"T12:00").getTime())/ATR.DAY_MS);
  if(days<=0) return "since today"; if(days===1) return "since yesterday"; if(days<7) return "since "+ATR_DAYS[d.getDay()];
  return "since "+d.getDate()+" "+ATR_MONTHS[d.getMonth()]; }
const atrCue=(dim,ms,now)=>(ATR_WORDS[dim]||ATR_WORDS.books).doing+" "+atrSince(ms,now);
const atrDoneCue=(dim,iso)=>{ const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(iso||""); return (ATR_WORDS[dim]||ATR_WORDS.books).done+(m?" · "+(+m[3])+" "+ATR_MONTHS[+m[2]-1]:""); };
/* The name the greeting uses: the owner types it once; it is kept in their account, never in the code. */
function atrCleanName(s){ return String(s==null?"":s).replace(/[<>"`]/g,"").replace(/\s+/g," ").trim().slice(0,30); }
function atrGreetLine(h,name){ const n=atrCleanName(name); return atrGreeting(h)+(n?", "+n:""); }
function atrGreeting(h){ return h>=4&&h<12?"Good morning":h>=12&&h<18?"Good afternoon":"Good evening"; }
/* "Sunday 13 December · 08:40" */
function atrDateLine(ms){ const d=new Date(ms); return ATR_DAYS[d.getDay()]+" "+d.getDate()+" "+d.toLocaleString("en-GB",{month:"long"})+" · "+atrPad(d.getHours())+":"+atrPad(d.getMinutes()); }
/* The Curator's line: Claude marks titles as [[Title]]. Only titles from the given list may be marked; anything else,
   an empty or over-long reply, or a line with no title at all is refused (null), and the Atrium shows no line.
   Returns [{text}|{text,id}] parts, so the titles can be tapped. */
const atrShort=t=>{ const s=String(t||""),k=s.indexOf(": "); return k>0?s.slice(0,k):s; };
function atrParseLine(raw,items){ const s=String(raw||"").replace(/\s+/g," ").trim().replace(/^["“]|["”]$/g,"");
  if(!s||s.length>260) return null; const byT=new Map(); (items||[]).forEach(x=>{ byT.set(String(x.t).toLowerCase(),x); byT.set(atrShort(x.t).toLowerCase(),x); });
  const re=/\[\[([^\]]{1,120})\]\]/g,parts=[]; let last=0,ok=true,titles=0,m;
  while((m=re.exec(s))){ const x=byT.get(m[1].trim().toLowerCase()); if(!x){ ok=false; break; }
    if(m.index>last) parts.push({text:s.slice(last,m.index)}); parts.push({text:m[1].trim(),id:x.id}); titles++; last=m.index+m[0].length; }
  if(!ok||!titles||/\[\[|\]\]/.test(s.replace(re,""))) return null; if(last<s.length) parts.push({text:s.slice(last)}); return parts; }

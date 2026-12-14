/* =====================================================================
   Threads and Exhibitions: pure rules (no DOM), REQ-150 to REQ-169. See docs/plans/rotunda-places.md.
   A thread and an exhibition share one shape:
     {id, kind:"thread"|"show", title, note, noteBy:"curator"|"you"|"", items:[ids], by:"you"|"curator", created}
   A thread is four things on one string: one book, one album, one film or series and one game, all from the
   owner's own catalogue, never anything they passed on. Titles shown always come from the catalogue (by id).
   The catalogue is passed in as two functions, dimOf(id) and statusOf(id), so these rules are testable alone.
   ===================================================================== */
const THREAD_DIMS=["books","music","screen","games"];
const THREAD_MAX=60; /* threads kept in the one small saved document */
const THREAD_WORDS={books:{noun:"book",an:"a book",medium:"Book",room:"Reading Room",done:"Read",doing:"Reading",want:"Want to read"},
  music:{noun:"album",an:"an album",medium:"Album",room:"Music Room",done:"Heard",doing:"Listening",want:"Want to hear"},
  screen:{noun:"film or series",an:"a film or series",medium:"Film or series",room:"Screening Room",done:"Watched",doing:"Watching",want:"Want to watch"},
  games:{noun:"game",an:"a game",medium:"Game",room:"Games Room",done:"Played",doing:"Playing",want:"Want to play"}};
/* A clean copy in the shared shape, or null when it cannot be one. */
function threadShape(t){ if(!t||typeof t!=="object") return null;
  const id=String(t.id||"").slice(0,40),title=String(t.title||"").replace(/\s+/g," ").trim().slice(0,80);
  if(!id||!title||!Array.isArray(t.items)) return null;
  return {id,kind:t.kind==="show"?"show":"thread",title,note:threadNoteClean(t.note),noteBy:["curator","you"].includes(t.noteBy)?t.noteBy:"",
    items:t.items.filter(x=>typeof x==="string"&&x&&x.length<64).slice(0,12),by:t.by==="curator"?"curator":"you",created:+t.created||0}; }
/* Why a thread cannot be saved, as a list of plain reasons ([] when it can). */
function threadProblems(t,dimOf,statusOf){ const out=[],s=threadShape(t);
  if(!s) return ["It needs a theme and four things."];
  if(s.kind==="thread"){
    const dims=s.items.map(id=>dimOf(id)||"");
    if(dims.some(d=>!d)) out.push("Something in it isn't in the Rotunda any more.");
    if(new Set(s.items).size!==s.items.length) out.push("The same thing is in it twice.");
    THREAD_DIMS.forEach(d=>{ const n=dims.filter(x=>x===d).length; if(n!==1) out.push(n?`It has more than one ${THREAD_WORDS[d].noun}.`:`It needs ${THREAD_WORDS[d].an}.`); });
    if(s.items.length!==4&&!out.length) out.push("A thread holds four things.");
  }
  if(s.items.some(id=>statusOf(id)==="passed")) out.push("It holds something you passed on.");
  return out; }
const threadValid=(t,dimOf,statusOf)=>threadProblems(t,dimOf,statusOf).length===0;
/* The four in room order (book, album, film or series, game), whatever order they were chosen in. */
function threadOrder(items,dimOf){ return items.slice().sort((a,b)=>THREAD_DIMS.indexOf(dimOf(a))-THREAD_DIMS.indexOf(dimOf(b))); }
/* "1 of 4 finished" */
function threadProgress(items,statusOf){ const total=items.length,done=items.filter(id=>statusOf(id)==="done").length;
  return {done,total,text:`${done} of ${total} finished`}; }
/* The word and the shape for one item's status, in that room's words. Shape carries meaning as well as colour. */
function threadStatus(dim,status){ const W=THREAD_WORDS[dim]||THREAD_WORDS.books;
  if(status==="done") return {word:W.done,glyph:"fin"}; if(status==="doing") return {word:W.doing,glyph:"go"};
  if(status==="want") return {word:W.want,glyph:"want"}; return {word:"Not yet",glyph:"not"}; }
/* The saved list, cleaned: unusable entries dropped, newest first, at most THREAD_MAX. */
function threadsClean(list){ return (Array.isArray(list)?list:[]).map(threadShape).filter(Boolean).sort((a,b)=>b.created-a.created).slice(0,THREAD_MAX); }
/* The Curator's note: plain text, no surrounding quotes, at most about 700 characters. */
function threadNoteClean(s){ let t=String(s||"").replace(/\s+/g," ").trim(); t=t.replace(/^["“'‘]+|["”'’]+$/g,"").trim();
  if(t.length>700) t=t.slice(0,700).replace(/\s+\S*$/,"")+"…"; return t; }
/* The prompt for the Curator's note. entries are catalogue entries {dim,t,a,y,hook}. */
function threadNotePrompt(title,entries){
  const lines=entries.map(e=>`- ${(THREAD_WORDS[e.dim]||{}).medium||"Item"}: ${e.t}${e.a?` by ${e.a}`:""}${e.y?` (${e.y})`:""}${e.hook?`. ${e.hook}`:""}`).join("\n");
  return `You are the Curator of the Rotunda, a quiet personal library with four rooms. The owner has tied these four things from their own shelves together on one thread called "${title}":\n${lines}\n\n`+
    `Write the thread's note: two or three warm, specific sentences (at most 70 words) on why these four belong together under that theme, and perhaps which to begin with. Mention only these four. British spelling. No title, no lists, no quotation marks around the note. Reply with the note only.`; }
/* One of a few calm colours for a thread's string, the same every time for the same thread. */
const THREAD_COLOURS=["#e8874a","#a08cff","#3fbfad","#e0a35a","#7898e6","#a2c862","#d97a9a"];
function threadColour(id){ let h=0; for(const c of String(id)) h=(h*31+c.charCodeAt(0))>>>0; return THREAD_COLOURS[h%THREAD_COLOURS.length]; }
/* ---- The Curator proposes threads (slice 2, REQ-157 to REQ-159) ----
   Proposals come only from the owner's own catalogue and never include anything they passed on. The Curator answers
   with ids from a list it is given; anything it names that is not that room's item, or was passed on, drops the whole
   proposal (nothing is invented or patched up). Titles shown come from the catalogue by id. */
const THREAD_KEYS={book:"books",album:"music",screen:"screen",game:"games"};
/* The ISO week, e.g. "2026-W51": weeks start on Monday, so new proposals come each Monday. */
function threadWeek(d){ const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())),day=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-day);
  const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1)); return t.getUTCFullYear()+"-W"+String(Math.ceil(((t-y0)/864e5+1)/7)).padStart(2,"0"); }
function threadHash(s){ let h=2166136261; for(const c of String(s)) h=Math.imul(h^c.charCodeAt(0),16777619)>>>0; return h; }
/* Up to `per` candidates from each room: never passed; already-threaded things left out while the room has enough
   others; things the owner knows first, then a different slice of the rest each week. */
function threadCandidates(entries,statusOf,threaded,week,per){ per=per||40; const used=new Set(threaded||[]),out={};
  const rank=s=>({done:0,doing:0,want:1,owned:1})[s]??2;
  THREAD_DIMS.forEach(d=>{ let L=entries.filter(e=>e&&e.dim===d&&statusOf(e.id)!=="passed"); const fresh=L.filter(e=>!used.has(e.id)); if(fresh.length>=4) L=fresh;
    out[d]=L.map(e=>[rank(statusOf(e.id)),threadHash(week+e.id),e]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,per).map(x=>x[2]); });
  return out; }
/* The prompt for n proposals. cands is threadCandidates' result; avoid is a list of theme titles not to repeat. */
function threadProposalPrompt(cands,n,avoid){ const key={books:"book",music:"album",screen:"screen",games:"game"};
  const lists=THREAD_DIMS.map(d=>`${THREAD_WORDS[d].medium}s ("${key[d]}"):\n`+(cands[d]||[]).map(e=>`${e.id} | ${e.t}${e.a?` | ${e.a}`:""}${e.y?` | ${e.y}`:""}`).join("\n")).join("\n\n");
  return `You are the Curator of the Rotunda, a quiet personal library with four rooms. Propose ${n} threads for the owner. A thread ties together exactly one book, one album, one film or series and one game by a theme.\n\n`+
    `Choose ONLY from the owner's own shelves below, using the id at the start of each line. Never use anything not listed.\n\n${lists}\n\n`+
    (avoid&&avoid.length?`Do not repeat these themes: ${avoid.map(t=>`"${t}"`).join(", ")}.\n\n`:"")+
    `Reply with JSON only, no other text: {"threads":[{"title":"a short theme, at most 6 words","note":"one warm sentence, at most 25 words, on why these four belong together","book":"id","album":"id","screen":"id","game":"id"}]}. British spelling.`; }
function threadJSON(text){ const s=String(text||""),i=s.indexOf("{"),j=s.lastIndexOf("}"); if(i<0||j<i) return null; try{ return JSON.parse(s.slice(i,j+1)); }catch(e){ return null; } }
/* A long title cut at its colon for compact lines ("AI Snake Oil: What Artificial Intelligence Can Do…" → "AI Snake Oil").
   Short titles stay whole ("Dune: Part Two"), and so does one with nothing before the colon. Full titles stay in the viewer and aria labels. */
function threadShortTitle(s){ const t=String(s||"").replace(/\s+/g," ").trim(),i=t.indexOf(":"); if(t.length<=24||i<2) return t;
  return t.slice(0,i).trim()||t; }
const threadLine=(s,max)=>{ let t=threadNoteClean(s); if(t.length>max) t=t.slice(0,max).replace(/\s+\S*$/,"")+"…"; return t; };
/* The Curator's reply, checked strictly: each proposal needs a theme and one real item of the right room for each of the
   four, none passed; otherwise it is dropped. Returns at most n {id,title,note,items} (items in room order). */
function threadProposalsParse(text,dimOf,statusOf,n,week){ const j=threadJSON(text),list=j&&Array.isArray(j.threads)?j.threads:[],out=[],seen=new Set();
  for(const p of list){ if(!p||typeof p!=="object") continue; const title=threadLine(p.title,60);
    const items=Object.keys(THREAD_KEYS).map(k=>typeof p[k]==="string"?p[k].trim():"");
    if(!title||items.some((id,i)=>!id||dimOf(id)!==THREAD_KEYS[Object.keys(THREAD_KEYS)[i]]||statusOf(id)==="passed")) continue;
    const sig=items.join("|"); if(seen.has(sig)) continue; seen.add(sig);
    out.push({id:"p"+threadHash((week||"")+sig).toString(36),title,note:threadLine(p.note,200),items});
    if(out.length>=(n||2)) break; }
  return out; }
/* Three theme ideas for step 1 of "Thread this". entries: the starting item, or a few the owner knows. */
function threadThemePrompt(start,entries){ const line=e=>`${(THREAD_WORDS[e.dim]||{}).medium||"Item"}: ${e.t}${e.a?` by ${e.a}`:""}`;
  return `You are the Curator of the Rotunda, a quiet personal library with four rooms (books, music, film and series, games). `+
    (start?`The owner wants to tie "${start.t}" (${line(start)}) to one thing from each other room by a theme.`:`The owner wants to start a thread: one book, one album, one film or series and one game tied by a theme. Things they know:\n${(entries||[]).map(e=>"- "+line(e)).join("\n")}`)+
    `\n\nSuggest three themes. Reply with JSON only: {"themes":[{"title":"at most 5 words","line":"one short sentence"}]}. British spelling.`; }
function threadThemesParse(text){ const j=threadJSON(text),L=j&&Array.isArray(j.themes)?j.themes:[],out=[];
  for(const t of L){ const title=threadLine(t&&t.title,60); if(title&&!out.some(x=>x.title.toLowerCase()===title.toLowerCase())) out.push({title,line:threadLine(t.line,140)}); if(out.length>=3) break; }
  return out; }
/* This week's proposals as saved: {week, props:[...], hidden:[ids], kept:[ids], upd}. Another week's are of no use. */
function threadWeekClean(v,week){ if(!v||v.week!==week) return {week,props:[],hidden:[],kept:[],upd:0};
  const ids=a=>Array.isArray(a)?a.filter(x=>typeof x==="string").slice(0,20):[];
  return {week,props:(Array.isArray(v.props)?v.props:[]).filter(p=>p&&p.id&&p.title&&Array.isArray(p.items)&&p.items.length===4).slice(0,6)
    .map(p=>({id:String(p.id),title:threadLine(p.title,60),note:threadLine(p.note,200),items:p.items.map(String)})),hidden:ids(v.hidden),kept:ids(v.kept),upd:+v.upd||0}; }
/* The proposals still to show: not hidden, not kept, and still all on the shelves and not passed on. */
function threadPropsShown(W,dimOf,statusOf){ return W.props.filter(p=>!W.hidden.includes(p.id)&&!W.kept.includes(p.id)&&p.items.every(id=>dimOf(id)&&statusOf(id)!=="passed")); }
/* ---- Exhibitions (slice 1, REQ-160 to REQ-169): a thread at gallery size, one show a week ----
   A new show each Monday (the ISO week), until Sunday. The Curator picks 6 to 9 pieces, from at least 3 of the 4 rooms,
   from a numbered list of the owner's own catalogue (never anything passed on), and writes the theme, the wall text and one
   line for each museum label. The reply is checked strictly: unknown, passed, unlisted or repeated ids are dropped, and the
   whole show is refused when fewer than 6 remain. Titles, makers and years always come from the catalogue. Shape:
   {id, kind:"show", week, from, to, title, note (paragraphs split by blank lines), items, labels, by:"curator", created} */
const EX_MIN=6,EX_MAX=9,EX_PAST=12;
const EX_MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
const EX_DAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const exIso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
/* Monday and Sunday of the week d is in, as "2026-12-14" and "2026-12-20". */
function exWeekDates(d){ const m=new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7)),s=new Date(m.getFullYear(),m.getMonth(),m.getDate()+6);
  return {from:exIso(m),to:exIso(s)}; }
/* "2026-12-20" → "Sunday 20 December"; with year → "… December 2026". */
function exDay(iso,year){ const p=String(iso||"").split("-").map(Number); if(p.length!==3||!p[0]) return ""; const d=new Date(p[0],p[1]-1,p[2]);
  return `${EX_DAYS[d.getDay()]} ${d.getDate()} ${EX_MONTHS[d.getMonth()]}${year?" "+d.getFullYear():""}`; }
/* Candidates per room: never passed; things the owner knows (and some still unexplored), a different slice each week;
   pieces from the last shows are left out while a room has enough others. */
function exCandidates(entries,statusOf,week,recent){ const seen=new Set(recent||[]),out={};
  const rank=s=>({done:0,doing:0,want:1,owned:2})[s]??3;
  THREAD_DIMS.forEach(d=>{ let L=entries.filter(e=>e&&e.dim===d&&statusOf(e.id)!=="passed"); const fresh=L.filter(e=>!seen.has(e.id)); if(fresh.length>=6) L=fresh;
    const by=a=>a.map(e=>[rank(statusOf(e.id)),threadHash(week+e.id),e]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]).map(x=>x[2]);
    const k=by(L.filter(e=>rank(statusOf(e.id))<3)).slice(0,12),u=by(L.filter(e=>rank(statusOf(e.id))===3)).slice(0,20-k.length);
    out[d]=k.concat(u); });
  return out; }
function exPrompt(cands,avoid){ let n=0;
  const lists=THREAD_DIMS.filter(d=>(cands[d]||[]).length).map(d=>`${THREAD_WORDS[d].medium}s (${THREAD_WORDS[d].room}):\n`+cands[d].map(e=>`${++n}. ${e.id} | ${e.t}${e.a?` | ${e.a}`:""}${e.y?` | ${e.y}`:""}`).join("\n")).join("\n\n");
  return `You are the Curator of the Rotunda, a quiet personal library with four rooms. Hang this week's exhibition for its owner: a show on one theme, `+
    `of ${EX_MIN} to ${EX_MAX} pieces from at least three of the four rooms.\n\nChoose ONLY from the owner's own shelves below, by the id after each number. Never use anything not listed.\n\n${lists}\n\n`+
    (avoid&&avoid.length?`Earlier shows were called ${avoid.map(t=>`"${t}"`).join(", ")}: choose a different theme.\n\n`:"")+
    `Reply with JSON only, no other text: {"title":"the theme, at most 6 words","wall":["the wall text: 2 to 4 short paragraphs, each at most 60 words"],"pieces":[{"id":"id","line":"one sentence for its museum label, at most 25 words"}]}. `+
    `Calm and specific; no counts or pressure. British spelling.`; }
const exParas=x=>(Array.isArray(x)?x:String(x||"").split(/\n\s*\n/)).map(p=>threadLine(p,600)).filter(Boolean).slice(0,4);
/* The Curator's reply as a show for the week of `d`, or null when it is unusable. allowed: the ids offered (optional). */
function exParse(text,dimOf,statusOf,d,allowed){ const j=threadJSON(text); if(!j||typeof j!=="object") return null;
  const title=threadLine(j.title,60),paras=exParas(j.wall),ok=allowed?new Set(allowed):null,items=[],labels=[];
  for(const p of Array.isArray(j.pieces)?j.pieces:[]){ const id=p&&typeof p.id==="string"?p.id.trim():"";
    if(!id||!dimOf(id)||statusOf(id)==="passed"||items.includes(id)||(ok&&!ok.has(id))) continue;
    items.push(id); labels.push(threadLine(p.line,200)); if(items.length>=EX_MAX) break; }
  if(!title||!paras.length||items.length<EX_MIN||new Set(items.map(dimOf)).size<3) return null;
  const week=threadWeek(d),w=exWeekDates(d);
  return {id:"x"+week,kind:"show",week,from:w.from,to:w.to,title,note:paras.join("\n\n"),items,labels,by:"curator",created:d.getTime()}; }
/* A stored show, tidied, or null. */
function exShowClean(s){ if(!s||typeof s!=="object"||!/^\d{4}-W\d\d$/.test(s.week||"")) return null; const title=threadLine(s.title,60);
  const items=(Array.isArray(s.items)?s.items:[]).filter(x=>typeof x==="string"&&x&&x.length<64).slice(0,EX_MAX); if(!title||!items.length) return null;
  const L=Array.isArray(s.labels)?s.labels:[];
  return {id:String(s.id||"x"+s.week).slice(0,40),kind:"show",week:s.week,from:String(s.from||""),to:String(s.to||""),title,note:exParas(s.note).join("\n\n"),
    items,labels:items.map((x,i)=>threadLine(L[i],200)),by:"curator",created:+s.created||0}; }
/* The saved document {week, show, past, upd}. When the week has turned, this week's show moves to the archive (newest first, at most 12). */
function exStateClean(v,week){ v=v&&typeof v==="object"?v:{}; let show=exShowClean(v.show),past=(Array.isArray(v.past)?v.past:[]).map(exShowClean).filter(Boolean);
  if(show&&show.week!==week){ past=[show].concat(past); show=null; }
  const seen=new Set(); past=past.filter(s=>s.week!==week&&!seen.has(s.week)&&seen.add(s.week)).sort((a,b)=>b.week<a.week?-1:1).slice(0,EX_PAST);
  return {week,show,past,upd:+v.upd||0}; }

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

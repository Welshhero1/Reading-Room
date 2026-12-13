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

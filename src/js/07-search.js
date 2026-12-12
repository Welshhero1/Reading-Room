/* Searching the shelves (Find a book / album / title / game), and checking what the Critic hands back
 when asked to fetch an album that is not on them. Pure functions: no DOM, unit-tested in tests/search.spec.js. */
const normQ=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
/* Every word of the search must appear in the title, maker, year, tags or listed tracks ("einaudi div" finds Divenire). */
function itemMatches(b,q){ const words=normQ(q).split(" ").filter(Boolean); if(!words.length) return true;
  const hay=" "+normQ([b.t,b.st,b.sub,b.a,b.y,(b.tags||[]).join(" "),(b.standout||[]).join(" ")].join(" "))+" ";
  return words.every(w=>hay.includes(w)); }
/* Same album: title and artist agree, ignoring case, accents and punctuation. */
const sameAlbum=(b,t,a)=>!!b&&normQ(b.st||b.t)===normQ(t)&&normQ(b.a)===normQ(a);
/* The Critic's reply, accepted only when it says found, with a title and an artist. Unknown fields fall back to safe values. */
function foundAlbum(v,sections,fallback){ if(!v||typeof v!=="object"||v.found!==true) return null;
  const S=(x,n)=>String(x==null?"":x).replace(/\s+/g," ").trim().slice(0,n),t=S(v.title,160),a=S(v.artist,120); if(!t||!a) return null;
  const y=S(v.year,10);
  return {t,a,y:/^\d{4}$/.test(y)?y:"",w:sections.includes(v.section)?v.section:fallback,hook:S(v.hook,300),syn:S(v.syn,1500),why:S(v.why,600),best:S(v.best,300),
    lvl:["Light","Moderate","Demanding"].includes(v.lvl)?v.lvl:"Moderate",len:["Short","Medium","Long"].includes(v.len)?v.len:"Medium",
    tags:(Array.isArray(v.tags)?v.tags:[]).map(x=>S(x,30)).filter(Boolean).slice(0,5)}; }
/* ---- Choosing from the Curator's matches (REQ-101 to REQ-106) ---- */
const MAX_CHOICES=25;
/* The Curator's list: {"matches":[{title,artist,year,section}],"more":bool,"reason":""}. Each entry is checked like
 foundAlbum (title and artist required, safe fallbacks); repeats and unusable entries are dropped; at most `max`. */
function albumMatches(v,sections,fallback,max){ const raw=v&&typeof v==="object"&&Array.isArray(v.matches)?v.matches:[],out=[];
  raw.forEach(m=>{ const f=m&&typeof m==="object"?foundAlbum(Object.assign({},m,{found:true}),sections,fallback):null;
    if(f&&!out.some(o=>normQ(o.t)===normQ(f.t)&&normQ(o.a)===normQ(f.a))) out.push({t:f.t,a:f.a,y:f.y,w:f.w}); });
  return out.slice(0,max||MAX_CHOICES); }
/* Label each match: "have" (on the shelves, with its id), "passed" (marked Not for me), or "new". */
function markChoices(list,books,dislikes){ return (list||[]).map(f=>{ const have=(books||[]).find(b=>b&&b.album&&sameAlbum(b,f.t,f.a));
  const passed=!have&&(dislikes||[]).some(d=>sameAlbum(d,f.t,f.a));
  return Object.assign({},f,{state:have?"have":passed?"passed":"new",id:have?have.id:""}); }); }
/* The first call: a light list, titles only, so a long list is quick. */
function matchPrompt(q,o){ o=o||{}; const seen=(o.seen||[]).map(f=>`${f.t} (${f.a})`).join("; ");
  return `You are the Curator, the music guide who keeps a private record collection. The listener searched for "${q}". List the real albums that match that search, so they can choose which to add to their library.
What matches: for an album name, every well-known album with that name or a very similar one; for an artist, their studio albums, oldest first; for a song, the album it first appeared on, then other albums of theirs that include it; for a style, well-regarded albums in it, best first.
Rules: list only albums you are certain exist and are already released, with the correct artist and year; leave out anything you are unsure of. Never guess or invent. At most ${o.max||MAX_CHOICES} albums${seen?`, and none of these, which are already listed: ${seen}`:""}. Set "more" to true only if there are further real matches you could list. If you are not sure of any, reply {"matches":[],"more":false,"reason":"one short sentence"}. British English.
Sections, choose the best fit for each: ${o.sections||""}.
Reply with JSON only: {"matches":[{"title":"","artist":"","year":"","section":""}],"more":false}`; }
/* The second call, for the one album chosen: its description. */
function detailPrompt(f,o){ o=o||{};
  return `You are the Curator, the music guide who keeps a private record collection. The listener has chosen to add "${f.t}" by ${f.a}${f.y?` (${f.y})`:""} to their library. Write its catalogue entry.
Rules: only facts you are certain of; never invent track titles, personnel, dates or chart facts; never quote lyrics. If unsure of something, leave it out. British English, plain text.
Their taste, for the "why": ${o.taste||"modern classical, British anthems and international music"}.
Reply with JSON only: {"hook":"one sentence","syn":"2 to 3 sentences on the album","why":"1 to 2 sentences on why it suits them","best":"who or when it suits","lvl":"Light|Moderate|Demanding","len":"Short|Medium|Long","tags":["",""]}`; }
/* The chosen album with its description. Title, artist, year and section always come from the list the owner chose from. */
function withDetail(f,v,sections,fallback){ const d=v&&typeof v==="object"?v:{};
  return foundAlbum(Object.assign({},d,{found:true,title:f.t,artist:f.a,year:f.y,section:f.w}),sections,fallback); }

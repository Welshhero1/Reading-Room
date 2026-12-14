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
/* ---- Choosing from the Curator's matches (REQ-101 to REQ-108) ----
   Written first for albums, so some names say "album"; they work for any item: a book, an album, a film or series, a game. */
const MAX_CHOICES=25;
/* Each room's words, and what a search can mean there (REQ-108). */
const FIND_ROOMS={
  books:{room:"the Reading Room",doing:"Reading now",one:"book",many:"books",maker:"author",reader:"reader",icon:"📚",fallback:"lead",
    guide:"the Curator, the guide who keeps a private library",
    what:"for a book title, every well-known book with that title or a very similar one; for an author, their books, oldest first; for a series, its books in order; for a subject, well-regarded books on it, best first",
    facts:"never invent quotations, chapter titles, awards or sales figures",
    hint:"Try the author and the book's title."},
  music:{room:"the Music Room",doing:"Listening",one:"album",many:"albums",maker:"artist",reader:"listener",icon:"🎧",fallback:"sf",
    guide:"the Curator, the music guide who keeps a private record collection",
    what:"for an album name, every well-known album with that name or a very similar one; for an artist, their studio albums, oldest first; for a song, the album it first appeared on, then other albums of theirs that include it; for a style, well-regarded albums in it, best first",
    facts:"never invent track titles, personnel, dates or chart facts; never quote lyrics",
    hint:"Try the artist and the album's name."},
  screen:{room:"the Screening Room",doing:"Watching",one:"title",many:"titles",maker:"director or creator",reader:"viewer",icon:"🎬",fallback:"ai",
    guide:"the Curator, the film and television guide who keeps a private screening room",
    what:"for a film or series name, every well-known film or series with that name or a very similar one, remakes included; for a director or creator, their films and series, oldest first; for an actor, the best-known films and series they star in, oldest first; for a franchise, its films and series in release order; for a genre or mood, well-regarded titles, best first",
    facts:"never invent cast, quotations, awards or box-office figures",
    hint:"Try the title and the year, or the director."},
  games:{room:"the Games Room",doing:"Playing",one:"game",many:"games",maker:"studio",reader:"player",icon:"🎮",fallback:"sf",
    guide:"the Curator, the games guide who keeps a private games room",
    what:"for a game name, every well-known game with that name or a very similar one, remasters included; for a studio, their games, oldest first; for a series, its games in release order; for a genre or mood, well-regarded games, best first",
    facts:"never invent platforms, release dates, review scores or sales figures",
    hint:"Try the game's full name or the studio."}};
/* doing: the room's own word for "on the go" (its journey button), offered beside Add and Want (REQ-108, REQ-133) */
const findRoom=r=>FIND_ROOMS[r]||FIND_ROOMS.music;
/* The Curator's list: {"matches":[{title,by,year,section}],"more":bool,"reason":""} ("artist" is accepted for "by").
 Each entry is checked like foundAlbum (title and maker required, safe fallbacks); repeats and unusable entries are dropped; at most `max`. */
function albumMatches(v,sections,fallback,max){ const raw=v&&typeof v==="object"&&Array.isArray(v.matches)?v.matches:[],out=[];
  raw.forEach(m=>{ const f=m&&typeof m==="object"?foundAlbum(Object.assign({},m,{found:true,artist:m.by||m.artist}),sections,fallback):null;
    if(f&&!out.some(o=>normQ(o.t)===normQ(f.t)&&normQ(o.a)===normQ(f.a))) out.push({t:f.t,a:f.a,y:f.y,w:f.w}); });
  return out.slice(0,max||MAX_CHOICES); }
/* Label each match: "have" (on the shelves, with its id), "passed" (marked Not for me), or "new". Links and channels
   (sources) are not the same thing as the item, so they never count as having it. */
function markChoices(list,books,dislikes){ return (list||[]).map(f=>{ const have=(books||[]).find(b=>b&&!b.source&&sameAlbum(b,f.t,f.a));
  const passed=!have&&(dislikes||[]).some(d=>sameAlbum(d,f.t,f.a));
  return Object.assign({},f,{state:have?"have":passed?"passed":"new",id:have?have.id:""}); }); }
/* The first call: a light list, titles only, so a long list is quick. o.room picks the room's words (default: music). */
function matchPrompt(q,o){ o=o||{}; const R=findRoom(o.room),seen=(o.seen||[]).map(f=>`${f.t} (${f.a})`).join("; ");
  return `You are ${R.guide}. The ${R.reader} searched for "${q}". List the real ${R.many} that match that search, so they can choose which to add to their library.
What matches: ${R.what}.
Rules: list only ${R.many} you are certain exist and are already released, with the correct ${R.maker} and year; leave out anything you are unsure of. Never guess or invent. At most ${o.max||MAX_CHOICES} ${R.many}${seen?`, and none of these, which are already listed: ${seen}`:""}. Set "more" to true only if there are further real matches you could list. If you are not sure of any, reply {"matches":[],"more":false,"reason":"one short sentence"}. British English.
"by" is the ${R.maker}. Sections, choose the best fit for each: ${o.sections||""}.
Reply with JSON only: {"matches":[{"title":"","by":"","year":"","section":""}],"more":false}`; }
/* The second call, for the one item chosen: its description. */
function detailPrompt(f,o){ o=o||{}; const R=findRoom(o.room);
  return `You are ${R.guide}. The ${R.reader} has chosen to add "${f.t}" by ${f.a}${f.y?` (${f.y})`:""} to their library. Write its catalogue entry.
Rules: only facts you are certain of; ${R.facts}. If unsure of something, leave it out. British English, plain text.
Their taste, for the "why": ${o.taste||"broad"}.
Reply with JSON only: {"hook":"one sentence","syn":"2 to 3 sentences on the ${R.one}","why":"1 to 2 sentences on why it suits them","best":"who or when it suits","lvl":"Light|Moderate|Demanding","len":"Short|Medium|Long","tags":["",""]}`; }
/* The chosen album with its description. Title, artist, year and section always come from the list the owner chose from. */
function withDetail(f,v,sections,fallback){ const d=v&&typeof v==="object"?v:{};
  return foundAlbum(Object.assign({},d,{found:true,title:f.t,artist:f.a,year:f.y,section:f.w}),sections,fallback); }

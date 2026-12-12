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

/* =====================================================================
   Search, then choose, in every room (REQ-101 to REQ-108).
   When a search in Find a book / album / title / game finds nothing (or not the one), the owner asks the Curator.
   Claude lists every real item it is sure matches (titles only, at most 25, "Ask for more" beyond), each labelled
   On your shelves / You passed on this / ＋ Add. Nothing is added until a tap; then a second call writes that item's
   description, it is saved as the Curator's addition with the search that found it, and it opens.
   Agreed for the Music Room on 12 Dec 2026 after a product/design/development/testing review; extended to every
   room on 13 Dec 2026. The pure parts (each room's words, prompts, checks, labels) are in 07-search.js.
   ===================================================================== */
const FIND={q:"",busy:false,list:[],more:false,msg:"",seq:0,picking:-1};
const findWords=()=>findRoom(DIM);
const findDislikes=()=>((typeof TASTE==="object"&&TASTE.dislike)||[]).filter(x=>(x.dim||"books")===DIM);
const findSections=()=>{ const sub=DIM==="music"&&typeof MUSIC_SUB==="object"?MUSIC_SUB:DIM==="screen"&&typeof SCREEN_SUB==="object"?SCREEN_SUB:null;
  return GENRES.map(g=>`${g} = ${WINGS[g].name}${sub&&sub[g]?` (${sub[g].toLowerCase()})`:""}`).join("; "); };
const findTaste=()=>(typeof ROOM_TASTE==="object"&&ROOM_TASTE[DIM])||"";
function catSearchExtra(q,n){ if(!FIND_ROOMS[DIM]||normQ(q).length<2) return "";
  const R=findWords(),mine=FIND.q===q,list=mine?markChoices(FIND.list,BOOKS,findDislikes()):[],busy=mine&&FIND.busy;
  const lab=busy?"Looking…":list.length?"Ask the Curator again":`${R.icon} Ask the Curator for ${R.many} matching “${esc(q)}”`;
  const pill=(f,i)=>FIND.picking===i?["Adding…",""]:f.state==="have"?["On your shelves","own"]:f.state==="passed"?["You passed on this","passed"]:["＋ Add","add"];
  const rows=list.map((f,i)=>{ const [p,c]=pill(f,i),who=`${f.t}, ${f.a}${f.y?", "+f.y:""}.`,act=f.state==="have"?"Already on your shelves. Open.":f.state==="passed"?"You passed on this. Add and open.":"Not yet on your shelves. Add and open.";
    const doing=f.state==="have"&&JR[f.id]&&JR[f.id].st==="reading"?"":`<button type="button" class="cat-doing" data-pick-doing="${i}" aria-label="${esc(f.t+": "+(f.state==="have"?"mark as "+R.doing:"add, mark as "+R.doing+" and open"))}"${FIND.picking>=0?" disabled":""}>${esc(R.doing)}</button>`;
    return `<div class="cat-pick"><button type="button" class="cat-row cat-choice ${f.state}" data-pick="${i}" aria-label="${esc(who+" "+act)}"><span class="sp" style="background:${WINGS[f.w].color}"></span><span><b>${esc(f.t)}</b><span>${esc(f.a)}${f.y?" · "+esc(f.y):""} · ${esc(WINGS[f.w].name)}</span></span><span class="lv ${c}">${p}</span></button>${doing}</div>`; }).join("");
  return `<div class="cat-fetch">${n?`<p class="hint">Not the one you wanted?</p>`:`<p class="empty">“${esc(q)}” isn't on your shelves yet.</p>`}
    <button type="button" class="tool-btn cst-primary" data-fetch="1"${busy?" disabled":""}>${lab}</button>
    <p class="cat-fetch-msg" role="status" aria-live="polite">${mine?esc(FIND.msg):""}</p>
    ${list.length?`<div class="sec-h" id="curHead">From the Curator · ${list.length}</div><p class="hint cur-note">Not added yet. Tap one to add it and open it, or ${esc(R.doing)} to add it as on the go.</p><div class="cat-choices" role="group" aria-labelledby="curHead">${rows}</div>${FIND.more?`<button type="button" class="tool-btn" data-more="1"${busy?" disabled":""}>Ask for more</button>`:""}`:""}</div>`; }
/* Ask Claude for JSON. A call that fails throws; a reply that is not JSON gives null (the Curator then says it is not sure). */
async function curAsk(prompt,ms){ const s=LIB.sample,ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),ms),o={modelTier:"default",cache:false,signal:ctl.signal};
  try{ if(typeof s.json==="function") return await s.json(prompt,o);
    const txt=String(((await s(prompt,o))||{}).text||""); try{ return JSON.parse(txt.replace(/^[^{]*/,"").replace(/[^}]*$/,"")); }catch(e){ return null; } }
  finally{ clearTimeout(t); } }
/* Open an item straight away. The camera's flight to a shelf takes several seconds and is ignored while a shelf
   re-sorts (as it does just after an item is added), so its pages open directly, as they do for an item that is not
   on a shelf. It is still on its shelf afterwards. */
async function openFoundNow(b){ if(!b) return;
  if(readingBook){ switchBook(b); return; }
  if(has3D&&!CONST.open){ bookState="read"; activeBook=null; } showReader(b); }
const findRedraw=()=>{ if(catOpen()) renderCatalogue(); };
async function criticFetch(q,more){ if(FIND.busy&&FIND.q===q) return; /* a double tap sends one request */
  const R=findWords();
  if(FIND.q!==q){ FIND.q=q; FIND.list=[]; FIND.more=false; FIND.msg=""; }
  if(!LIB.sample){ FIND.msg=`The Curator can't reach Claude from here, so it can't fetch ${R.many}. Open ${R.room} on claude.ai, or use Add your own.`; findRedraw(); return; }
  const my=++FIND.seq; FIND.busy=true; FIND.msg=more?"The Curator is looking for more…":`The Curator is looking for ${R.many} matching “${q}”…`; findRedraw(); HOLO.thinking=true;
  let v=null,failed=false;
  try{ v=await curAsk(matchPrompt(q,{room:DIM,sections:findSections(),seen:more?FIND.list:[]}),45000); }
  catch(e){ failed=true; if(e&&e.code==="not_granted") LIB.sample=null; console.warn("curator list",e); }
  if(my!==FIND.seq||FIND.q!==q) return; /* an older search: never shown under a newer one */
  HOLO.thinking=false; FIND.busy=false;
  const got=albumMatches(v,GENRES,R.fallback,MAX_CHOICES).filter(f=>!FIND.list.some(o=>sameAlbum(o,f.t,f.a)));
  FIND.list=more?FIND.list.concat(got):got; FIND.more=!failed&&!!(v&&v.more===true)&&got.length>0;
  const n=FIND.list.length;
  FIND.msg=failed?"The Curator couldn't be reached just now. Try again in a moment."
    :!n?`The Curator isn't sure of any ${R.one} matching “${q}”${v&&v.reason?`: ${String(v.reason).slice(0,160)}`:"."} ${R.hint}`
    :more&&!got.length?`The Curator has no more ${R.many} it is sure of.`
    :`The Curator found ${n===1?"one "+R.one:n+" "+R.many} matching “${q}”. Choose the one you want.`;
  if(catQ===q) findRedraw();
  if(got.length&&catQ===q){ const r=document.querySelector(`#catList [data-pick="${n-got.length}"]`); if(r) r.focus(); } }
/* doing: the room's "on the go" choice beside the row (Reading now, Listening, Watching, Playing): the same, and the journey is
   set to on the go through setJourney, so it shows in the Atrium's On the go (REQ-108). */
async function pickChoice(i,doing){ if(FIND.picking>=0||FIND.busy) return; /* a double tap adds once */
  const f=markChoices([FIND.list[i]].filter(Boolean),BOOKS,findDislikes())[0]; if(!f) return;
  const R0=findWords(),goOn=id=>{ if(doing&&!(JR[id]&&JR[id].st==="reading")) setJourney(id,{st:"reading"}); };
  if(f.state==="have"){ const b=BY_ID[f.id]; goOn(b.id); toast(doing?`"${b.st||b.t}" is on your shelves: now ${R0.doing}`:`"${b.st||b.t}" is already on your shelves`); closeDrawers(); await openFoundNow(b); return; }
  const q=FIND.q,R=findWords(); FIND.picking=i; FIND.msg=`The Curator is writing up “${f.t}”…`; findRedraw(); HOLO.thinking=true;
  let d=null; if(LIB.sample){ try{ d=await curAsk(detailPrompt(f,{room:DIM,taste:findTaste()}),30000); }catch(e){ console.warn("curator detail",e); } }
  HOLO.thinking=false;
  const full=withDetail(f,d,GENRES,R.fallback),now=Date.now();
  const a=full&&cleanAdd(Object.assign({id:"a"+now.toString(36)+Math.random().toString(36).slice(2,6),kind:"book",note:`Found by the Curator for your search “${q}”.`,by:"librarian",dim:DIM,added:now,found:{q,at:now}},full));
  let ok=false; if(a){ try{ await addSave(a); ok=!!BY_ID["u_"+a.id]; }catch(e){ console.warn("curator save",e); } }
  FIND.picking=-1;
  if(!ok){ FIND.msg="The Curator couldn't shelve that one. Try again."; findRedraw(); return; } /* the list stays */
  if(f.state==="passed"&&typeof TASTE==="object"){ TASTE.dislike=TASTE.dislike.filter(x=>!((x.dim||"books")===DIM&&sameAlbum(x,f.t,f.a))); try{ tasteSave(); }catch(e){} }
  goOn("u_"+a.id); FIND.msg=""; toast(`Added to your library${doing?" as "+R.doing:""}: "${a.t}" by ${a.a}`); closeDrawers();
  const nb=BY_ID["u_"+a.id]; await openFoundNow(nb); try{ holoSay(`I've fetched ${a.t} by ${a.a} for you. ${full.why||""}`,{long:true}); }catch(e){} }
document.getElementById("catList").addEventListener("click",e=>{ const d=e.target.closest("[data-pick-doing]"); if(d){ pickChoice(+d.dataset.pickDoing,true); return; }
  const p=e.target.closest("[data-pick]"); if(p){ pickChoice(+p.dataset.pick); return; }
  if(e.target.closest("[data-more]")){ criticFetch(catQ,true); return; } if(e.target.closest("[data-fetch]")) criticFetch(catQ,false); });
/* Enter asks the Curator when nothing on the shelves matches (REQ-101) */
document.getElementById("catSearch").addEventListener("keydown",e=>{ if(e.key==="Enter"&&FIND_ROOMS[DIM]&&catFound===0&&normQ(catQ).length>=2){ e.preventDefault(); criticFetch(catQ,false); } });

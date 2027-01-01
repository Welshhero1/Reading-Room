/* ================================================================== */
/* Drawers                                                             */
/* ================================================================== */
const catDrawer=document.getElementById("catDrawer"),listDrawer=document.getElementById("listDrawer"),nbDrawer=document.getElementById("nbDrawer");
let catWing="all",catLevel="all",catQ="",catFound=0;
const catOpen=()=>catDrawer.classList.contains("open");
function openDrawer(d){ closeSortPop(); DRAWERS().forEach(x=>x.classList.toggle("open",x===d)); const f=d.querySelector("button"); if(f) f.focus({preventScroll:true}); }
let DRAWERS=()=>[catDrawer,listDrawer,nbDrawer,document.getElementById("libDrawer"),document.getElementById("addDrawer"),document.getElementById("findsDrawer")].filter(Boolean);
/* The field to type in, once the panel has slid in; not if it has been closed by then, or the keyboard would be lost in it. */
function focusSoon(d,id){ setTimeout(()=>{ if(d.classList.contains("open")) document.getElementById(id).focus({preventScroll:true}); },320); }
function closeDrawers(){ DRAWERS().forEach(x=>x.classList.remove("open")); }
document.querySelectorAll("[data-closedrawer]").forEach(b=>b.onclick=closeDrawers);
document.getElementById("openCat").onclick=()=>{ renderCatalogue(); openDrawer(catDrawer); };
document.getElementById("openList").onclick=()=>{ renderMyList(); openDrawer(listDrawer); };
function chips(el,items,current,set){
  el.innerHTML=items.map(([k,label,cls])=>`<button class="chip ${cls||""}" data-k="${k}" aria-pressed="${k===current}">${label}</button>`).join("");
  el.onclick=e=>{ const c=e.target.closest(".chip"); if(c){ set(c.dataset.k); renderCatalogue(); } };
}
/* Groups (05f-groups.js): the same ones as the galaxy, to filter and search the shelves by (REQ-244). Links and notebooks have none. */
const GROUP_MAKERS=groupMakers(BOOKS,GROUPS_DATA[DIM].systems,GROUPS_DATA[DIM].tags); let catGroup="";
const groupKeys=b=>b.source||b.nb?[]:groupsOf(b,GROUPS_DATA[DIM].systems,GROUPS_DATA[DIM].tags,GROUP_MAKERS,DIM);
const groupHome=b=>{ const k=groupKeys(b)[0]; return GROUPS_DATA[DIM].systems.find(s=>s.key===k)||null; };
function renderGroupPick(){ const el=document.getElementById("catGroup"),n={}; BOOKS.forEach(b=>{ if(b.inSeries) return; const g=groupHome(b); if(g) n[g.key]=(n[g.key]||0)+1; }); if(!n[catGroup]) catGroup="";
  el.innerHTML=`<option value="">All groups</option>`+GENRES.map(w=>{ const L=GROUPS_DATA[DIM].systems.filter(s=>s.arm===w&&n[s.key]); return L.length?`<optgroup label="${esc(WINGS[w].name)}">${L.map(s=>`<option value="${s.key}"${s.key===catGroup?" selected":""}>${esc(s.name)} (${n[s.key]})</option>`).join("")}</optgroup>`:""; }).join(""); }
document.getElementById("catGroup").onchange=e=>{ catGroup=e.target.value; renderCatalogue(); };
function renderCatalogue(){ renderGroupPick();
  chips(document.getElementById("wingFilters"),[["all","All shelves"]].concat(GENRES.map(g=>[g,DIM!=="books"?WINGS[g].name:({ai:"AI",sf:"Science Fiction",sci:"Science",lead:"Leadership & DevOps"})[g]])),catWing,v=>catWing=v);
  chips(document.getElementById("levelFilters"),[["all","Any level"],["Light","Light"],["Moderate","Moderate"],["Demanding","Demanding"],["fresh","New & latest","freshchip"],["links","Links & notebooks","linkchip"],["gold","★ Golden only","goldchip"],["st_reading","Reading now","stchip"],["st_done","Finished","stchip"],["st_want","Want to read","stchip"]],catLevel,v=>catLevel=v);
  let html="",found=0,direct=0; const homes=catGroup||catQ?new Map(BOOKS.map(b=>[b,groupHome(b)])):new Map(),named=b=>{ const g=homes.get(b); return !!g&&groupMatches(g.name,catQ); },hit=b=>itemMatches(b,catQ);
  GENRES.forEach(w=>{
    if(catWing!=="all"&&catWing!==w) return;
    const grpRank=b=>b.source?2:b.fresh?0:1;
    const rows=BOOKS.filter(b=>b.w===w&&!b.inSeries&&(!catGroup||(homes.get(b)||{}).key===catGroup)&&(hit(b)||named(b))&&(catLevel==="all"||(catLevel==="gold"?ownTouch(b):catLevel==="fresh"?b.fresh:catLevel==="links"?b.source:catLevel.indexOf("st_")===0?((JR[b.id]||{}).st===catLevel.slice(3)):b.lvl===catLevel))).sort((x,y)=>(catQ?hit(y)-hit(x):0)||grpRank(x)-grpRank(y)||(x.source?(x.nb?-1:x.rank)-(y.nb?-1:y.rank):x.fresh?x.rank-y.rank:0));
    if(!rows.length) return; found+=rows.length; direct+=catQ?rows.filter(hit).length:rows.length;
    html+=`<div class="group-h" style="--wc:${WINGS[w].color}">${WINGS[w].name} · ${rows.length}</div>`;
    html+=rows.map(b=>{const own=isOwned(b.id),on=myList.includes(b.id);
      if(b.series){ const ov=ownedVols(b); return `<button class="cat-row" data-go-book="${b.id}">${spineSwatch(b)}<span><b>${esc(b.t)}</b><span>${esc(b.a)} · ${b.vols.length} books · ${esc(b.y)}</span></span><span class="lv ${ov.length?"own":""}">${ov.length?(ov.length===b.vols.length?"★ All yours":"★ Book "+ov.map(v=>v.n).join(", ")):"Series"}</span></button>`; }
      if(b.source) return `<button class="cat-row" data-go-book="${b.id}">${spineSwatch(b)}<span><b>${esc(b.st)}</b><span>${esc(b.a)} · ${esc(b.cad)}</span></span><span class="lv link" style="--kc:${KINDS[b.kind].col}">${b.nb?"My notebook":KINDS[b.kind].label.replace(" channel","")}</span></button>`;
      return `<button class="cat-row" data-go-book="${b.id}">${spineSwatch(b)}<span><b>${esc(b.st)}</b><span>${esc(b.a)} · ${esc(b.y)}</span></span><span class="lv ${own?"own":b.fresh?"fresh "+b.status:""}">${own?"★ Yours":b.fresh?(b.start?(b.w==="ai"?"Learn step "+b.rank:"Start here #"+b.rank):b.status==="coming"?"Coming "+fmtDate(b.date).replace(/ \d{4}$/,""):"New"):on?"On list":b.lvl}</span></button>`;}).join("");
  });
  catFound=found;
  /* while searching with no filter set, phones fold the filter chips away so results stay in view (REQ-107) */
  catDrawer.classList.toggle("searching",!!catQ&&catWing==="all"&&catLevel==="all"&&!catGroup);
  if(catQ&&html) html=`<div class="sec-h">On your shelves · ${found}</div>`+html;
  const extra=catQ&&typeof catSearchExtra==="function"?catSearchExtra(catQ,direct):"";
  document.getElementById("catList").innerHTML=(html||(extra?"":`<p class="empty">${catQ?`Nothing on the shelves matches “${esc(catQ)}”${catWing!=="all"||catLevel!=="all"||catGroup?" with those filters":""}.`:"No books match those filters."}</p>`))+extra;
}
{ const cs=document.getElementById("catSearch");
  cs.placeholder=({music:"Search albums or artists",screen:"Search films, series or directors",games:"Search games or studios"})[DIM]||"Search titles and authors";
  cs.addEventListener("input",()=>{ catQ=cs.value.trim(); renderCatalogue(); });
  cs.addEventListener("keydown",e=>{ if(e.key==="Escape"&&cs.value){ e.stopPropagation(); cs.value=""; catQ=""; renderCatalogue(); } }); }
document.getElementById("catList").addEventListener("click",e=>{ const r=e.target.closest("[data-go-book]"); if(!r) return; closeDrawers(); visitBook(BY_ID[r.dataset.goBook]); });
function renderMyList(){
  const el=document.getElementById("myList"),ft=document.getElementById("listFooter");
  if(!myList.length){ el.innerHTML=`<p class="empty">Nothing here yet. Take a book off a shelf and choose <b>Want to read</b> or <b>Reading now</b>. Books on your list get a red ribbon bookmark on the shelf.</p>`; ft.innerHTML=""; return; }
  el.innerHTML=myList.filter(id=>BY_ID[id]&&(JR[id]||{}).st==="want").map(id=>{const b=BY_ID[id];return `<div class="list-row"><button class="cat-row" data-go-book="${b.id}">${spineSwatch(b)}<span><b>${esc(b.st)}</b><span>${esc(b.a)} · ${WINGS[b.w].short}${isOwned(b.id)?" · ★ on your shelf":""}</span></span><span></span></button><button class="rm" data-rm="${b.id}" aria-label="Remove ${esc(b.st)}">Remove</button></div>`;}).join("");
  ft.innerHTML=`<button class="tool-btn" id="copyList">Copy list</button>`;
  document.getElementById("copyList").onclick=async()=>{
    const text=myList.filter(id=>BY_ID[id]).map((id,i)=>{const b=BY_ID[id]; return b.source?`${i+1}. ${b.t} (${KINDS[b.kind].label}): ${b.url}`:`${i+1}. ${b.t} by ${b.a}${isOwned(id)?" (own a copy)":""}`;}).join("\n");
    try{ await navigator.clipboard.writeText(text); toast("Reading list copied"); }
    catch(e){ ft.innerHTML=`<textarea readonly aria-label="Your reading list as text">${esc(text)}</textarea>`; const ta=ft.querySelector("textarea"); ta.focus(); ta.select(); toast("Select the text to copy it"); }
  };
}
document.getElementById("myList").addEventListener("click",e=>{
  const rm=e.target.closest("[data-rm]"); if(rm){ toggleList(rm.dataset.rm); return; }
  const r=e.target.closest("[data-go-book]"); if(!r) return; closeDrawers(); visitBook(BY_ID[r.dataset.goBook]);
});
document.getElementById("surprise").onclick=()=>{
  const pool=BOOKS.filter(b=>!b.source&&!b.inSeries&&!myList.includes(b.id)&&b!==readingBook);
  closeDrawers(); visitBook(pool[Math.floor(Math.random()*pool.length)]||BOOKS[0]);
};
const help=document.getElementById("help");
document.getElementById("hideHelp").onclick=()=>{ help.classList.add("hidden"); store.set("reading-room-help",0); };
document.getElementById("showHelp").onclick=()=>{ help.classList.remove("hidden"); store.set("reading-room-help",1); };
help.classList.add("hidden");


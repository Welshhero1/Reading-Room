
/* =====================================================================
   v31 (16 Nov 2026): like it or not. In every room, say whether you like
   an item. "Not for me" takes it off the shelf and the Curator shelves a
   replacement. Anything golden (owned) always stays.
   ===================================================================== */
const TASTE_KEY="reading-room-taste-v1",HIDE_KEY="reading-room-hidden-v1";
let TASTE=store.get(TASTE_KEY,{like:[],dislike:[]})||{like:[],dislike:[]}; if(!Array.isArray(TASTE.like)) TASTE.like=[]; if(!Array.isArray(TASTE.dislike)) TASTE.dislike=[];
let HIDDEN=store.get(HIDE_KEY,[])||[]; if(!Array.isArray(HIDDEN)) HIDDEN=[];
const ROOM_TASTE={books:"AI, science fiction, science, leadership and DevOps books",music:"Ludovico Einaudi, modern classical, ambient and film scores to work to; Keane and Coldplay style British anthems; international music; Celtic pub-session music from Ireland, Scotland and Wales",
  screen:"films, series and documentaries with strong audience scores, science fiction, smart drama, tech and science; new forms of video; streams on Netflix, Prime Video, Disney+, Apple TV+, UK broadcasters and YouTube",games:"PS5 games (rarely PC): strategy and systems, story worlds and science fiction, calm puzzle games, co-op and new forms; also football"};
const ROOM_NOUN={books:"book",music:"album",screen:"title",games:"game"};
function tasteSave(){ store.set(TASTE_KEY,TASTE); store.set(HIDE_KEY,HIDDEN); try{ syncPush("state","taste",{like:TASTE.like.slice(-300),dislike:TASTE.dislike.slice(-300),hidden:HIDDEN.slice(-600)}); }catch(e){} }
function hideNow(id){ const b=BY_ID[id]; if(!b) return; try{ leaveList(id); }catch(e){} const i=BOOKS.indexOf(b); if(i>=0) BOOKS.splice(i,1); delete BY_ID[id];
  if(!has3D||!scene||!cases.ai) return; const o=books3d.find(x=>x.b===b); if(!o) return; const g=o.caseKey,c=cases[g],key=grpOf(b);
  if(!key){ c.books=c.books.filter(x=>x!==o); c.order=c.order.filter(x=>x!==o); } disposeBookObj(o);
  try{ if(key) sortSpecial(g,key,c.sp[key].mode,false); else layoutCase(c,false); }catch(e){ console.warn("relayout",e); } updateBrand(); if(catOpen()) renderCatalogue(); }
function initHidden(){ const hide=new Set(HIDDEN); for(let i=BOOKS.length-1;i>=0;i--){ const b=BOOKS[i]; if(hide.has(b.id)&&!isOwned(b.id)){ BOOKS.splice(i,1); delete BY_ID[b.id]; } }
  (async()=>{ for(let k=0;k<40&&!SYNC.db;k++) await new Promise(r=>setTimeout(r,500)); if(!SYNC.db) return;
    try{ SYNC.db.collection("state").onSnapshot(snap=>{ if(snap.metadata.fromCache) return; const d=snap.docs.find(x=>x.id==="taste"); if(!d){ if(TASTE.like.length||TASTE.dislike.length||HIDDEN.length) tasteSave(); return; } const v=d.data()||{};
      const ids=new Set(HIDDEN.concat(Array.isArray(v.hidden)?v.hidden:[])); const likes=new Set(TASTE.like.concat(Array.isArray(v.like)?v.like:[])); const dis=new Map(TASTE.dislike.concat(Array.isArray(v.dislike)?v.dislike:[]).map(x=>[x.id,x]));
      TASTE.like=[...likes]; TASTE.dislike=[...dis.values()]; HIDDEN=[...ids]; store.set(TASTE_KEY,TASTE); store.set(HIDE_KEY,HIDDEN); HIDDEN.forEach(id=>{ if(BY_ID[id]&&!isOwned(id)&&BY_ID[id]!==readingBook) hideNow(id); }); },()=>{}); }catch(e){} })(); }
function tasteHTML(b){ if(b.nb) return ""; const liked=TASTE.like.includes(b.id),own=isOwned(b.id),n=ROOM_NOUN[DIM]||"item";
  return `<div class="taste" role="group" aria-label="Do you like it?"><span class="taste-q">Do you like it?</span><button type="button" class="jst ${liked?"on":""}" data-taste="like" aria-pressed="${liked}">👍 ${liked?"Liked":"I like it"}</button>${own?`<span class="taste-own">★ You own it, so it always stays</span>`:`<button type="button" class="jst" data-taste="no">👎 Not for me</button>`}<span class="taste-hint">${own?"":`Not for me takes this ${n} off the shelf and the Curator shelves a new one.`}</span></div>`; }
{ const _rp9=renderPages; renderPages=function(b){ _rp9(b); try{ if(!b||b.nb) return; const j=pagesEl.querySelector(".journey"),act=pagesEl.querySelector(".actions,.src-acts"),html=tasteHTML(b);
    if(j) j.insertAdjacentHTML("beforeend",html); else if(act) act.insertAdjacentHTML("beforebegin",html); }catch(e){} }; }
pagesEl.addEventListener("click",async e=>{ const t=e.target.closest("[data-taste]"); if(!t||!readingBook) return; const b=readingBook;
  if(t.dataset.taste==="like"){ const on=TASTE.like.includes(b.id); TASTE.like=on?TASTE.like.filter(x=>x!==b.id):TASTE.like.concat([b.id]); TASTE.dislike=TASTE.dislike.filter(x=>x.id!==b.id); tasteSave(); toast(on?`Unliked "${b.st||b.t}"`:`Noted: you like "${b.st||b.t}". The Curator will suggest more like it`); const sp=spread; renderPages(b); spread=sp; applySpread(); return; }
  if(isOwned(b.id)){ toast("You own this one, so it stays on the shelf"); return; }
  if(!t.classList.contains("armed")){ t.classList.add("armed","danger"); t.textContent="Tap again to remove it"; return; }
  notForMe(b); });
async function notForMe(b){ const n=ROOM_NOUN[DIM]||"item",title=b.st||b.t;
  TASTE.like=TASTE.like.filter(x=>x!==b.id); TASTE.dislike=TASTE.dislike.filter(x=>x.id!==b.id).concat([{id:b.id,t:b.t,a:b.a,w:b.w,dim:DIM}]);
  if(b.mine){ try{ await putBack(); }catch(e){} tasteSave(); addRemove(b.id.slice(2)); }
  else { if(!HIDDEN.includes(b.id)) HIDDEN.push(b.id); tasteSave(); try{ await putBack(); }catch(e){} await new Promise(r=>setTimeout(r,250)); hideNow(b.id); }
  if(b.source){ toast(`Removed "${title}". Ask the Curator if you want another source here`); return; }
  replaceFor(b); }
async function replaceFor(old){ const n=ROOM_NOUN[DIM]||"item"; if(!LIB.sample){ toast(`Removed "${old.st||old.t}". Ask the Curator for a new ${n} when you're ready`); return; }
  toast(`Removed "${old.st||old.t}". The Curator is choosing a new ${n}…`); HOLO.thinking=true;
  const on=BOOKS.filter(x=>x.w===old.w&&!x.source).map(x=>x.t+" ("+x.a+")").slice(0,90),liked=TASTE.like.map(id=>BY_ID[id]).filter(Boolean).slice(-15).map(x=>x.t+" ("+x.a+")"),dis=TASTE.dislike.filter(x=>x.dim===DIM).slice(-20).map(x=>x.t+" ("+x.a+")");
  const prompt=`You curate a private ${DIM==="books"?"library":DIM==="music"?"record collection":DIM==="screen"?"film and TV collection":"PS5 games collection"} for one person. Pick ONE ${n} to add to the shelf "${WINGS[old.w].name}" in place of "${old.t}" by ${old.a}, which they decided is not for them.
Their taste: ${ROOM_TASTE[DIM]}.
Their golden items, owned and treasured across every room, are the strongest guide to their taste; favour a pick with a real connection to them: ${(()=>{ try{ return goldenLine(25)||"(none yet)"; }catch(e){ return "(none yet)"; } })()}.
They like: ${liked.join("; ")||"(nothing marked yet)"}.
Not for them: ${dis.join("; ")}.
Already on this shelf, do not repeat: ${on.join("; ")}.
Rules: it must be a real, already released, well-known ${n} you are certain exists, with the correct creator and year${DIM==="games"?", and available on PS5":""}. Prefer something that fits this shelf and their likes, and differs from what they rejected. British English, plain text, no quotes from the work.
Reply with JSON only: {"title":"","creator":"","year":"","hook":"one sentence","syn":"2 to 3 sentences","why":"1 to 2 sentences on why it suits them, naming the golden item it connects to when there is a real link","best":"who or when it suits","lvl":"Light|Moderate|Demanding","len":"Short|Medium|Long","tags":["",""]}`;
  let r=null; for(let k=0;k<2&&!r;k++){ try{ const s=LIB.sample; let v=typeof s.json==="function"?await s.json(prompt,{modelTier:"default",cache:false}):JSON.parse(String((await s(prompt,{modelTier:"default",cache:false})).text||"").replace(/^[^{]*/,"").replace(/[^}]*$/,""));
      if(v&&v.title&&!BOOKS.some(x=>x.t.toLowerCase()===String(v.title).toLowerCase())&&!TASTE.dislike.some(x=>String(x.t).toLowerCase()===String(v.title).toLowerCase())) r=v; }catch(e){ console.warn("replace",e); } }
  HOLO.thinking=false;
  if(!r){ toast(`Removed "${old.st||old.t}". The Curator couldn't pick a replacement just now; ask her later`); return; }
  let a=cleanAdd({id:"a"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind:"book",t:String(r.title),a:String(r.creator||""),y:String(r.year||""),w:old.w,note:`Chosen by the Curator to replace ${old.t}.`,hook:r.hook,syn:r.syn,why:r.why,best:r.best,lvl:r.lvl,len:r.len,tags:r.tags,by:"librarian",dim:DIM,added:Date.now()});
  if(!a) return; await addSave(a); const nb=BY_ID["u_"+a.id];
  toast(`New on the shelf: "${a.t}"${a.a?" by "+a.a:""}`); try{ holoSay(`In its place I've shelved ${a.t}${a.a?" by "+a.a:""}. ${r.why||""}`,{offer:nb}); }catch(e){} }
{ const _atb3=addToBook; addToBook=function(a){ const b=_atb3(a); if(DIM==="games"&&!b.source){ b.psstore=b.psstore||(a.t); b.platforms=b.platforms||["PS5"]; } return b; }; }
/* the Curator can mark things as owned when told ("I own Divenire") */
{ const _ha=holoAct; holoAct=async function(verb,arg){ if(verb==="own"&&BY_ID[arg]){ setOwned(arg,true); toast(`★ "${BY_ID[arg].st||BY_ID[arg].t}" is now golden: yours, and it always stays`); return; } if(verb==="like"&&BY_ID[arg]){ if(!TASTE.like.includes(arg)){ TASTE.like.push(arg); tasteSave(); } return; } return _ha(verb,arg); }; }
{ const _lp5=libPreamble; libPreamble=function(){ const liked=TASTE.like.map(id=>BY_ID[id]).filter(Boolean).slice(-20).map(x=>x.t).join("; "),dis=TASTE.dislike.filter(x=>x.dim===DIM).slice(-20).map(x=>x.t).join("; ");
  return _lp5()+`\n\nOwnership and taste:
- When the reader says they own, have or bought an item that is in the catalogue, end your reply with {{do: own ID}} (one tag per reply; if they list several, mark the first and ask them to confirm the rest one by one, or tell them to tap "Mark as mine" on each). Golden (owned) items always stay on the shelves.
- When they say they like an item, you may add {{do: like ID}}.
- Items they like: ${liked||"none yet"}. Items they rejected as not for them (never recommend these): ${dis||"none"}.`; }; }

/* v32: new & trending shelves keep themselves honest: anything whose date has passed becomes "out" */
function normaliseFresh(){ const now=Date.now(); BOOKS.forEach(b=>{ if(!b||!b.fresh||b.start||!b.date) return; const t=new Date(b.date+"T12:00:00Z").getTime(); if(!isFinite(t)) return;
  if((t<=now||b.date<=TODAY_ISO())&&b.status==="coming"){ b.status="out"; try{ b.when="Out "+fmtDate(b.date); }catch(e){} } }); }

/* v33: a quiet room switcher beside "THE ROTUNDA": four small doors, plus keys 1 to 4 */
function roomStrip(){ const k=document.getElementById("rotKicker"); if(!k||document.getElementById("roomStrip")) return;
  const ICON={books:"📚",music:"♫",screen:"🎬",games:"🎮"},order=["books","music","screen","games"].filter(r=>ROOMS[r]);
  const w=document.createElement("span"); w.id="roomStrip"; w.className="room-strip"; w.setAttribute("role","group"); w.setAttribute("aria-label","Rooms");
  w.innerHTML=order.map((r,i)=>`<button type="button" data-goroom="${r}" class="${r===DIM?"cur":""}" ${r===DIM?'aria-current="true"':""} title="${ROOMS[r].name} (key ${i+1})" aria-label="${ROOMS[r].name}">${ICON[r]}</button>`).join("");
  const row=document.createElement("div"); row.className="rot-row"; k.before(row); row.append(k,w);
  w.onclick=e=>{ const b=e.target.closest("[data-goroom]"); if(b) goRoom(b.dataset.goroom); };
  window.addEventListener("keydown",e=>{ if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||"")) return; const i="1234".indexOf(e.key); if(i>=0&&order[i]&&readerEl.hidden) goRoom(order[i]); }); }

/* v34: golden items in every room steer the Curator and every replacement */
function goldenInfluences(){ const add=(o,r)=>{ if(o&&o.id&&!GOLD_NAMES[o.id]) GOLD_NAMES[o.id]={t:o.t,a:o.a,r}; };
  try{ MUSIC.albums.forEach(x=>add(x,"album")); (typeof FRESH_MUSIC!=="undefined"?FRESH_MUSIC:[]).forEach(x=>add(x,"album")); }catch(e){}
  try{ SCREEN.titles.forEach(x=>add(x,"screen")); (typeof FRESH_SCREEN!=="undefined"?FRESH_SCREEN:[]).forEach(x=>add(x,"screen")); }catch(e){}
  try{ GAMES.titles.forEach(x=>add(x,"game")); (typeof FRESH_GAMES!=="undefined"?FRESH_GAMES:[]).forEach(x=>add(x,"game")); }catch(e){}
  try{ BOOKS.forEach(b=>{ if(!b.source) add(b,DIM==="books"?"book":DIM==="music"?"album":DIM==="screen"?"screen":"game"); }); }catch(e){}
  const ids=new Set([...OWNED_DEFAULT,...Object.keys(ownOverrides)].filter(ownedRaw)),g={book:[],album:[],screen:[],game:[]};
  ids.forEach(id=>{ const n=GOLD_NAMES[id]; if(n&&g[n.r]) g[n.r].push(String(n.t).split(": ")[0]+(n.a?" ("+n.a+")":"")); });
  return g; }
function goldenLine(max){ const g=goldenInfluences(),L={book:"Books",album:"Music",screen:"Films and series",game:"Games"},m=max||40;
  return Object.keys(L).filter(k=>g[k].length).map(k=>`${L[k]}: ${g[k].slice(0,m).join("; ")}`).join(". "); }
{ const _lp=libPreamble; libPreamble=function(){ let gl=""; try{ gl=goldenLine(); }catch(e){} return _lp()+(gl?`\n\nGOLDEN INFLUENCES. These are the person's own golden items across every room of the Rotunda, the things they own and treasure. Treat them as the strongest signal of their taste. When you recommend anything, in any room, favour things that connect to these, and say plainly which golden item it connects to and why (theme, creator, mood or craft) when the link is real. Never invent a link. ${gl}.\n`:""); }; }

/* v37: zoom from the middle of the room. Pinch on iPad/iPhone, pinch or Ctrl+scroll on a trackpad, + and - keys. Nothing new on screen. */
const ZOOM={z:1,max:3.2,pts:new Map(),d0:0,z0:1,last:0};
function setZoom(z){ if(!has3D||cam.mode!=="hub"||bookState!=="walk") return; ZOOM.z=Math.max(1,Math.min(ZOOM.max,z)); ZOOM.last=performance.now(); PERF.lastIn=ZOOM.last; }
function stepAt(cx,cy){ if(cam.moving||bookState!=="walk"||cam.mode!=="hub") return; const p=pickAt(cx,cy); let g=currentGenre(),x=0,row=null;
  if(p&&p.point&&!p.flyer){ const k=p.book?p.book.caseKey:p.caseKey; if(k&&cases[k]){ g=k; const loc=cases[k].grp.worldToLocal(p.point.clone()),bd=GEO[k].boards; x=loc.x; row=bd.findIndex(b=>loc.y>=b); if(row<0) row=bd.length-1; } }
  ZOOM.acc=0; if(currentGenre()!==g) turnTo(g).then(()=>stepUp(g,x,row)); else stepUp(g,x,row); }
function zoomStep(f,cx,cy){ // f>1 zooms in, f<1 zooms out; past the ends it steps up or back
  if(!has3D||bookState!=="walk"||cam.moving) return; const now=performance.now(); if(now<ZOOM.lock) return;
  if(cam.mode==="hub"){
    if(f>1&&ZOOM.z>=ZOOM.max-.01){ ZOOM.acc+=Math.log(f); if(ZOOM.acc>.6){ ZOOM.lock=now+1300; stepAt(cx,cy); } return; }
    ZOOM.acc=0; setZoom(ZOOM.z*f);
  } else if(cam.mode==="shelf"){
    if(f<1){ ZOOM.acc+=-Math.log(f); if(ZOOM.acc>.35){ ZOOM.acc=0; ZOOM.lock=now+1100; ZOOM.z=ZOOM.max*.8; stepBack().then(()=>{ ZOOM.z=ZOOM.max*.8; }); } } else ZOOM.acc=0;
  } }
function zoomUI(){
  ZOOM.acc=0; ZOOM.lock=0;
  canvasEl.addEventListener("pointerdown",e=>{ if(e.pointerType!=="touch") return; ZOOM.pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(ZOOM.pts.size===2){ const [a,b]=[...ZOOM.pts.values()]; ZOOM.d0=Math.hypot(a.x-b.x,a.y-b.y)||1; ZOOM.dl=ZOOM.d0; ZOOM.acc=0; drag=null; canvasEl.classList.remove("dragging"); } });
  canvasEl.addEventListener("pointermove",e=>{ if(!ZOOM.pts.has(e.pointerId)) return; ZOOM.pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(ZOOM.pts.size===2&&ZOOM.d0){ const [a,b]=[...ZOOM.pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y)||1; zoomStep(d/ZOOM.dl,(a.x+b.x)/2,(a.y+b.y)/2); ZOOM.dl=d; } });
  const up=e=>{ ZOOM.pts.delete(e.pointerId); if(ZOOM.pts.size<2){ ZOOM.d0=0; ZOOM.acc=0; } };
  canvasEl.addEventListener("pointerup",up); canvasEl.addEventListener("pointercancel",up);
  // scroll wheel and trackpad: up zooms in, then steps up to the shelf under the pointer; down steps back, then zooms out
  canvasEl.addEventListener("wheel",e=>{ if(!has3D||bookState!=="walk") return; e.preventDefault(); e.stopImmediatePropagation();
    if(cam.mode==="shelf"&&!e.ctrlKey&&Math.abs(e.deltaX)>Math.abs(e.deltaY)){ const xr=shelfXRange(); shelf.x=Math.max(-xr,Math.min(xr,shelf.x+e.deltaX*.002)); return; }
    const dy=Math.max(-120,Math.min(120,e.deltaMode===1?e.deltaY*33:e.deltaY)); zoomStep(Math.exp(-dy*(e.ctrlKey?.012:.0025)),e.clientX,e.clientY); },{passive:false,capture:true});
  ["gesturestart","gesturechange"].forEach(t=>canvasEl.addEventListener(t,e=>e.preventDefault(),{passive:false}));
  window.addEventListener("keydown",e=>{ if(typing()||e.ctrlKey||e.metaKey||e.altKey) return; if(e.key==="+"||e.key==="=") zoomStep(1.35,innerWidth/2,innerHeight/2); else if(e.key==="-"||e.key==="_") zoomStep(1/1.35,innerWidth/2,innerHeight/2); else if(e.key==="0") setZoom(1); });
}
{ const _su=stepUp; stepUp=function(...a){ ZOOM.z=1; return _su.apply(this,a); }; }
{ const _tt=turnTo; turnTo=function(...a){ ZOOM.z=1; return _tt.apply(this,a); }; }
{ const _u=update; update=function(dt){ _u(dt); const want=cam.mode==="hub"?60/ZOOM.z:60;
    if(Math.abs(camera.fov-want)>.01){ camera.fov+=(want-camera.fov)*Math.min(1,dt*(cam.moving?2.8:9)); if(Math.abs(camera.fov-want)<.05) camera.fov=want; camera.updateProjectionMatrix(); ZOOM.dirty=true; PERF.lastIn=performance.now(); }
    else if(ZOOM.dirty){ ZOOM.dirty=false; try{ resize(); }catch(e){} } }; }

/* v39: shelf-edge labels. Every shelf carries a label on its front edge, like a library's shelf talkers.
   Main shelves say what is on them, and the words follow the current sort (A to F, 1998 to 2011, top picks, and so on). */
const EDGE={w:.84,h:.054,dy:.042};
function edgeLabelTex(text,accent){ return canvasTex(1024,66,(x,W,H)=>{ const t=String(text).toUpperCase(); let fs=40; x.font=`800 ${fs}px ${F_UI}`;
    if(x.letterSpacing!==undefined) x.letterSpacing="3px"; while(x.measureText(t).width>W-110&&fs>20){ fs--; x.font=`800 ${fs}px ${F_UI}`; }
    const tw=Math.min(W-8,x.measureText(t).width+(accent?92:64)),x0=(W-tw)/2; x.fillStyle="rgba(14,10,7,.9)"; x.beginPath(); x.roundRect?x.roundRect(x0,3,tw,H-6,10):x.rect(x0,3,tw,H-6); x.fill();
    x.strokeStyle="rgba(209,171,85,.75)"; x.lineWidth=2.5; x.stroke(); if(accent){ x.fillStyle=accent; x.beginPath(); x.arc(x0+30,H/2,8,0,7); x.fill(); }
    x.fillStyle="#f4dc9a"; x.textAlign="center"; x.textBaseline="middle"; x.fillText(t,W/2+(accent?14:0),H/2+2); }); }
function edgeMat(t){ return new THREE.MeshStandardMaterial({map:t,emissive:"#ffffff",emissiveMap:t,emissiveIntensity:.8,transparent:true,roughness:.6}); }
const FOCUS_THEMES=[["Scores for deep work",["m_zim_in","m_joh_te","m_mar_pp","m_his_sa","m_san_tlou"]],["Ambient & steady pulse",["m_eno_ap","m_ric_fs","m_arn_rm","m_tyc_dv","m_eits_te"]],["World & jazz instrumentals",["m_tou_nas","m_sak_pp","m_rg_rg","m_est_sd","m_ggp_v2"]]];
function shelfText(g,mode,s,its,from){ const n=its.length; if(!n) return ""; const B=its.map(o=>o.b),to=from+n-1,first=x=>String(x||"").replace(/^(the|a|an)\s+/i,"").trim().charAt(0).toUpperCase()||"?";
  const range=(a,b)=>a===b?a:`${a} – ${b}`,nums=`${from}–${to}`;
  const noun=DIM==="music"?"albums":DIM==="screen"?"titles":DIM==="games"?"games":"books";
  if(mode==="picks"||mode==="rated"){
    if(DIM==="music"&&g==="ai"){ for(const [lab,ids] of FOCUS_THEMES) if(B.filter(b=>ids.includes(b.id)).length*2>n) return lab; if(B.filter(b=>/einaudi/i.test(b.a||"")).length*2>=n) return "Einaudi & piano"; }
    return mode==="rated"?["★ Highest rated","Rated highly","Well rated","Worth a try"][Math.min(3,s)]:["★ Top picks","Strong picks","More to explore","Deeper cuts"][Math.min(3,s)]; }
  if(mode==="golden"){ const gc=B.filter(b=>ownTouch(b)).length; return gc===n?`★ Your ${DIM==="screen"?"collection":"golden "+noun}`:gc?`★ Yours, then picks`:`Picks · ${nums}`; }
  if(mode==="title") return `Titles ${range(first(B[0].st||B[0].t),first(B[n-1].st||B[n-1].t))}`;
  if(mode==="author"){ const who=DIM==="music"?"Artists":DIM==="games"?"Studios":DIM==="screen"?"Makers":"Authors"; return `${who} ${range(first(B[0].sur||B[0].a),first(B[n-1].sur||B[n-1].a))}`; }
  if(mode==="oldest"||mode==="newest"){ const ys=B.map(b=>parseInt(b.y,10)).filter(isFinite); if(!ys.length) return mode==="oldest"?"Older":"Newer"; return range(String(Math.min(...ys)),String(Math.max(...ys))); }
  const band=(words)=>words[Math.min(3,s)];
  if(mode==="shortest") return band(DIM==="books"?["Quickest reads","Short reads","Longer reads","Longest reads"]:["Shortest","Short","Longer","Longest"]);
  if(mode==="longest") return band(DIM==="books"?["Longest reads","Long reads","Shorter reads","Quickest reads"]:["Longest","Long","Shorter","Shortest"]);
  if(mode==="easiest") return band(["Easy-going","Approachable","Meatier","Most demanding"]);
  if(mode==="hardest") return band(["Most demanding","Meatier","Approachable","Easy-going"]);
  if(mode==="list"){ const L=B.filter(b=>myList.includes(b.id)).length; return L===n?(DIM==="books"?"On your reading list":"On your list"):L?"Your list, then picks":`Picks · ${nums}`; }
  if(mode==="colour") return `By colour · ${s+1} of 4`;
  if(mode==="shuffle") return `Shuffled · ${s+1} of 4`;
  return `${noun[0].toUpperCase()+noun.slice(1)} ${nums}`; }
function shelfLabels(c){ if(!c||!c.grp) return; const plan=shelfPlan(c.order.length),mode=currentSort[c.g]||"picks"; c.edge=c.edge||[]; let bi=0;
  plan.forEach((items,s)=>{ const cnt=items.filter(t=>t!=="D").length,its=c.order.slice(bi,bi+cnt),from=bi+1; bi+=cnt;
    const text=shelfText(c.g,mode,s,its,from); let m=c.edge[s]; if(m&&m.userData.text===text) return;
    const board=c.G.boards[c.G.k+s]; if(!m){ m=new THREE.Mesh(new THREE.PlaneGeometry(EDGE.w,EDGE.h),edgeMat(null)); m.position.set(0,board-EDGE.dy,D/2+.006); c.grp.add(m); c.edge[s]=m; }
    if(m.material.map){ m.material.map.dispose(); } m.visible=!!text; if(!text) return; const t=edgeLabelTex(text,null); m.material.map=t; m.material.emissiveMap=t; m.material.needsUpdate=true; m.userData.text=text; }); }
{ const _lc=layoutCase; layoutCase=function(c,instant){ const r=_lc(c,instant); try{ shelfLabels(c); }catch(e){ console.warn(e); } return r; }; }

/* v40: listen while you browse. Opening an album's Amazon Music or YouTube link pauses the room's music and pins a small
   "now playing" note beside the room switcher, which follows you into every room until you clear it. */
const NP_KEY="rotunda-now-playing";
function npGet(){ try{ const v=JSON.parse(localStorage.getItem(NP_KEY)||"null"); if(v&&Date.now()-v.at<6*3600e3) return v; }catch(e){} return null; }
function npSet(v){ try{ v?localStorage.setItem(NP_KEY,JSON.stringify(v)):localStorage.removeItem(NP_KEY); }catch(e){} npRender(); }
function npRender(){ const row=document.querySelector(".rot-row"); if(!row) return; let el=document.getElementById("npChip"); const v=npGet();
  if(!v){ if(el) el.remove(); return; }
  if(!el){ el=document.createElement("span"); el.id="npChip"; el.className="np-chip"; const strip=document.getElementById("roomStrip"); strip?row.insertBefore(el,strip):row.append(el); }
  el.innerHTML=`<a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" title="Now playing on ${esc(v.svc)}: ${esc(v.t)} · ${esc(v.a)}. Tap to open it again."><span class="np-eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="np-t">${esc(v.t)}</span></a><button type="button" aria-label="Clear now playing" title="Clear">✕</button>`;
  el.querySelector("button").onclick=e=>{ e.stopPropagation(); npSet(null); try{ if(AMB.ctx&&AMB.wasOn){ AMB.wasOn=false; AMB.ctx.resume().catch(()=>{}); AMB.start(); } }catch(_){} }; }
/* v68: while an album is playing in another app, the Rotunda makes no sound at all (room music, ambience, effects, the guide's voice).
   On iPad any sound from this page, even a soft crackle, takes the audio back and pauses the other app. The Now Playing chip's × ends this. */
function extQuiet(){ const v=npGet(); return !!(v&&v.quiet); }
function quietForExternal(){ try{ if(Music.ctx){ try{ Music.stop(); }catch(e){} Music.ctx.suspend().catch(()=>{}); } }catch(e){}
  try{ if(AMB.ctx){ AMB.wasOn=AMB.on||AMB.wasOn; AMB.stop(); setTimeout(()=>{ if(extQuiet()) AMB.ctx.suspend().catch(()=>{}); },600); } }catch(e){}
  try{ window.speechSynthesis&&speechSynthesis.cancel(); }catch(e){} try{ HOLO.tts&&HOLO.tts.stop&&HOLO.tts.stop(); }catch(e){} }
{ const _st=AMB.start.bind(AMB); AMB.start=function(){ if(extQuiet()) return; return _st(); };
  const _r=AMB.ctx; document.addEventListener("visibilitychange",()=>{ if(!document.hidden&&extQuiet()) setTimeout(quietForExternal,50); });
  try{ const _ms=Music.start&&Music.start.bind(Music); if(_ms) Music.start=function(){ if(extQuiet()){ const v=npGet(); if(v){ v.quiet=false; try{ localStorage.setItem(NP_KEY,JSON.stringify(v)); }catch(e){} } } return _ms.apply(this,arguments); }; }catch(e){}
  try{ const _rv=Music.revive&&Music.revive.bind(Music); if(_rv) Music.revive=function(){ if(extQuiet()) return; return _rv.apply(this,arguments); }; }catch(e){} }
function npUI(){ document.addEventListener("click",e=>{ const a=e.target.closest&&e.target.closest("a[data-np]"); if(!a) return; const b=BY_ID[a.dataset.npid]; if(!b) return;
    npSet({t:b.st||b.t,a:b.a||"",svc:a.dataset.np,url:a.href,at:Date.now(),quiet:true});
    try{ if(Music.on){ Music.stop(); musicUI(); musicBtn.setAttribute("aria-pressed","false"); musicRow.hidden=true; } }catch(_){}
    quietForExternal();
    toast(`Enjoy ${b.st||b.t} on ${a.dataset.np}. The Rotunda stays silent while it plays; tap × on Now Playing to bring its sound back.`); },true);
  npRender(); }

/* v41: each room dresses its own bookcases. Back panels and props suit music, film and games instead of books. */
const ROOM_SWING=[]; let ORIG_DECOR=null;
function roomBack(g){ const col=WINGS[g].color;
  if(DIM==="music") return canvasTex(512,720,(x,W,H)=>{ x.fillStyle="#1a110b"; x.fillRect(0,0,W,H); const r=rngFrom("slats"+g);
      for(let i=0;i<16;i++){ const sx=i*32,d=.35+r()*.5; const gr=x.createLinearGradient(sx,0,sx+32,0); gr.addColorStop(0,`rgba(120,78,44,${d})`); gr.addColorStop(.5,`rgba(160,108,64,${d})`); gr.addColorStop(1,`rgba(70,44,24,${d})`); x.fillStyle=gr; x.fillRect(sx+2,0,28,H); }
      x.strokeStyle=col; x.globalAlpha=.55; x.lineWidth=3; x.beginPath(); for(let px=0;px<=W;px+=4){ const y=H*.5+Math.sin(px*.045)*40*Math.sin(px*.011+1.2); px?x.lineTo(px,y):x.moveTo(px,y); } x.stroke();
      x.globalAlpha=.3; x.lineWidth=2; x.beginPath(); for(let px=0;px<=W;px+=4){ const y=H*.5+Math.sin(px*.07+2)*22*Math.cos(px*.013); px?x.lineTo(px,y):x.moveTo(px,y); } x.stroke(); x.globalAlpha=1; });
  if(DIM==="screen") return canvasTex(512,720,(x,W,H)=>{ for(let px=0;px<W;px++){ const f=.5+.5*Math.sin(px/W*Math.PI*14),l=Math.round(18+f*42); x.fillStyle=`rgb(${l+40},${Math.round(l*.18)},${Math.round(l*.25)})`; x.fillRect(px,0,1,H); }
      const sh=x.createLinearGradient(0,0,0,H); sh.addColorStop(0,"rgba(0,0,0,.55)"); sh.addColorStop(.25,"rgba(0,0,0,0)"); sh.addColorStop(.85,"rgba(0,0,0,0)"); sh.addColorStop(1,"rgba(0,0,0,.5)"); x.fillStyle=sh; x.fillRect(0,0,W,H);
      x.fillStyle=col; x.globalAlpha=.8; x.fillRect(0,10,W,6); x.globalAlpha=.35; for(let px=12;px<W;px+=24){ x.beginPath(); x.arc(px,30,6,0,7); x.fill(); } x.globalAlpha=1; });
  return canvasTex(512,720,(x,W,H)=>{ x.fillStyle="#070a14"; x.fillRect(0,0,W,H); const r=rngFrom("hex"+g),R=26,hw=R*Math.sqrt(3);
      for(let row=-1,yy=0;yy<H+R;row++,yy=row*R*1.5) for(let cx=(row%2?hw/2:0);cx<W+hw;cx+=hw){ const lit=r()<.06; x.beginPath(); for(let k=0;k<6;k++){ const a=Math.PI/6+k*Math.PI/3,px=cx+R*.92*Math.cos(a),py=yy+R*.92*Math.sin(a); k?x.lineTo(px,py):x.moveTo(px,py); } x.closePath();
        if(lit){ x.fillStyle=col; x.globalAlpha=.35; x.fill(); } x.globalAlpha=lit?.9:.28; x.strokeStyle=col; x.lineWidth=1.5; x.stroke(); x.globalAlpha=1; } }); }
function roomDecor(g,i){ const grp=new THREE.Group(),life=new THREE.Group(); grp.add(life); grp.userData.life=new THREE.Group();   // detached, so the book props' own animations leave these alone
  const add=(geo,mat,x,y,z)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); life.add(m); return m; },col=WINGS[g].color,glow=new THREE.MeshBasicMaterial({color:col});
  const wood=mstd("#6b4223",{roughness:.55}),dark=mstd("#1c1c20",{roughness:.4,metalness:.3}),steel=mstd("#b8bec6",{metalness:.8,roughness:.3}),cream=mstd("#efe4cc",{roughness:.8}),white=mstd("#f1f1ee",{roughness:.4});
  const k=DIM+":"+g+":"+i;
  const stand=()=>{ add(new THREE.CylinderGeometry(.06,.07,.012,24),dark,0,.006,0); };
  switch(k){
  /* ---- music ---- */
  case "music:ai:0": { const b=add(new THREE.ConeGeometry(.085,.27,4),wood,0,.135,0); b.rotation.y=Math.PI/4; add(new THREE.BoxGeometry(.05,.12,.004),cream,0,.1,.045).rotation.x=-.3;
    const pv=new THREE.Group(); pv.position.set(0,.06,.055); life.add(pv); const rod=new THREE.Mesh(new THREE.BoxGeometry(.006,.2,.006),steel); rod.position.y=.1; pv.add(rod); const wt=new THREE.Mesh(new THREE.BoxGeometry(.025,.02,.012),steel); wt.position.y=.15; pv.add(wt); ROOM_SWING.push({o:pv,amp:.32,sp:2.2}); break; }
  case "music:ai:1": { stand(); add(new THREE.CylinderGeometry(.007,.007,.2,8),steel,0,.11,0); const arc=add(new THREE.TorusGeometry(.075,.012,8,24,Math.PI),dark,0,.21,0);
    [-1,1].forEach(s=>{ const cup=add(new THREE.CylinderGeometry(.038,.038,.032,20),dark,s*.078,.2,0); cup.rotation.z=Math.PI/2; const pad=add(new THREE.CylinderGeometry(.03,.03,.006,20),glow,s*.06,.2,0); pad.rotation.z=Math.PI/2; }); break; }
  case "music:sf:0": { stand(); add(new THREE.CylinderGeometry(.006,.006,.24,8),steel,0,.13,0); const arm=add(new THREE.CylinderGeometry(.005,.005,.08,8),steel,0,.27,.02); arm.rotation.x=.9;
    add(new THREE.CylinderGeometry(.016,.012,.05,16),dark,0,.29,.05).rotation.x=.9; add(new THREE.SphereGeometry(.026,16,12),steel,0,.31,.07); break; }
  case "music:sf:1": { add(new THREE.BoxGeometry(.22,.18,.11),dark,0,.09,0); add(new THREE.PlaneGeometry(.19,.11),mstd("#2b2b2b",{roughness:.9}),0,.075,.056); add(new THREE.BoxGeometry(.2,.012,.004),glow,0,.16,.056);
    for(let j=0;j<4;j++) add(new THREE.CylinderGeometry(.008,.008,.01,12),cream,-.06+j*.04,.145,.058).rotation.x=Math.PI/2; break; }
  case "music:sci:0": { const pts=[[0,0],[.05,0],[.042,.06],[.04,.1],[.055,.15],[.08,.2],[.088,.225],[0,.225]].map(([a,b])=>new THREE.Vector2(a,b)); add(new THREE.LatheGeometry(pts,24),wood,0,0,0);
    add(new THREE.CylinderGeometry(.089,.089,.006,24),cream,0,.228,0); for(let j=0;j<10;j++){ const a=j/10*Math.PI*2,r=add(new THREE.CylinderGeometry(.002,.002,.14,4),mstd(col),Math.cos(a)*.07,.16,Math.sin(a)*.07); r.rotation.z=Math.cos(a)*.2; r.rotation.x=-Math.sin(a)*.2; } break; }
  case "music:sci:1": return ORIG_DECOR("sci",0);
  case "music:lead:0": { add(new THREE.BoxGeometry(.1,.004,.1),cream,0,.002,0); add(new THREE.CylinderGeometry(.042,.034,.15,24),new THREE.MeshStandardMaterial({color:lin("#140a05"),roughness:.15,metalness:.1}),0,.079,0);
    add(new THREE.CylinderGeometry(.043,.042,.026,24),mstd("#f2e6c9",{roughness:.9}),0,.167,0); break; }
  case "music:lead:1": { grp.userData.life=life; const drum=new THREE.Group(); drum.position.set(0,.13,0); drum.rotation.x=-.25; life.add(drum);
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.045,40,1,true),wood); rim.rotation.x=Math.PI/2; drum.add(rim);
    const skin=new THREE.Mesh(new THREE.CircleGeometry(.118,40),new THREE.MeshStandardMaterial({roughness:.85,map:canvasTex(256,256,(x,W,H)=>{ x.fillStyle="#e9dcc0"; x.fillRect(0,0,W,H); x.strokeStyle="#2e6b3e"; x.lineWidth=5; for(let j=0;j<3;j++){ x.beginPath(); x.arc(W/2+Math.cos(j*2.1)*30,H/2+Math.sin(j*2.1)*30,46,0,7); x.stroke(); } x.beginPath(); x.arc(W/2,H/2,118,0,7); x.stroke(); })}));
    skin.position.z=.023; drum.add(skin); const tip=add(new THREE.CylinderGeometry(.006,.008,.16,8),wood,.1,.06,.06); tip.rotation.z=1.1; break; }
  /* ---- screening ---- */
  case "screen:ai:0": { const tex=canvasTex(256,192,(x,W,H)=>{ x.fillStyle="#101010"; x.fillRect(0,0,W,H); x.strokeStyle="#eee"; x.lineWidth=3; [60,110,150].forEach(y=>{ x.beginPath(); x.moveTo(10,y); x.lineTo(W-10,y); x.stroke(); }); x.beginPath(); x.moveTo(W/2,60); x.lineTo(W/2,150); x.stroke(); x.fillStyle="#eee"; x.font="700 26px sans-serif"; x.fillText("SCENE",18,95); x.fillText("TAKE",W/2+12,95); x.font="700 30px sans-serif"; x.fillText("1",50,140); x.fillText("3",W/2+40,140); });
    const stripes=canvasTex(256,32,(x,W,H)=>{ x.fillStyle="#f2f2f2"; x.fillRect(0,0,W,H); x.fillStyle="#111"; for(let s=-1;s<10;s++){ x.beginPath(); x.moveTo(s*32,H); x.lineTo(s*32+16,0); x.lineTo(s*32+32,0); x.lineTo(s*32+16,H); x.fill(); } });
    const brd=add(new THREE.BoxGeometry(.21,.16,.014),new THREE.MeshStandardMaterial({map:tex,roughness:.6}),0,.085,0); brd.rotation.x=-.12;
    const tp=new THREE.Group(); tp.position.set(-.105,.17,.0); tp.rotation.z=.35; life.add(tp); const st=new THREE.Mesh(new THREE.BoxGeometry(.21,.028,.014),new THREE.MeshStandardMaterial({map:stripes,roughness:.6})); st.position.x=.105; tp.add(st);
    add(new THREE.BoxGeometry(.21,.028,.014),new THREE.MeshStandardMaterial({map:stripes,roughness:.6}),0,.178,-.004); break; }
  case "screen:ai:1": { add(new THREE.BoxGeometry(.05,.03,.08),dark,0,.015,0); const reel=new THREE.Group(); reel.position.set(0,.15,0); life.add(reel); const wheel=new THREE.Group(); wheel.userData.spinZ=.6; reel.add(wheel);
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.018,40),steel); disc.rotation.x=Math.PI/2; wheel.add(disc);
    for(let j=0;j<5;j++){ const a=j/5*Math.PI*2,h=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.02,20),dark); h.rotation.x=Math.PI/2; h.position.set(Math.cos(a)*.065,Math.sin(a)*.065,.001); wheel.add(h); }
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.024,12),glow); hub.rotation.x=Math.PI/2; wheel.add(hub); ROOM_SWING.push({o:wheel,spin:.6}); break; }
  case "screen:sf:0": { add(new THREE.BoxGeometry(.22,.17,.15),wood,0,.105,0); add(new THREE.PlaneGeometry(.15,.11),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(.8)}),-.02,.105,.076);
    [0,1].forEach(j=>add(new THREE.CylinderGeometry(.007,.007,.02,12),cream,.08,.14-j*.05,.077).rotation.x=Math.PI/2);
    [-1,1].forEach(s=>{ const an=add(new THREE.CylinderGeometry(.003,.003,.13,6),steel,s*.03,.24,0); an.rotation.z=-s*.5; });
    [-1,1].forEach(s=>add(new THREE.BoxGeometry(.02,.02,.02),dark,s*.08,.01,.05)); break; }
  case "screen:sf:1": { const tex=canvasTex(128,128,(x,W,H)=>{ for(let j=0;j<8;j++){ x.fillStyle=j%2?"#f4f1ea":"#c8102e"; x.fillRect(j*16,0,16,H); } });
    add(new THREE.CylinderGeometry(.065,.048,.15,24,1,true),new THREE.MeshStandardMaterial({map:tex,roughness:.6,side:THREE.DoubleSide}),0,.075,0); const pop=mstd("#f6dd8c",{roughness:.9});
    const r=rngFrom("pop"); for(let j=0;j<16;j++){ const a=r()*7,d=r()*.05; add(new THREE.SphereGeometry(.016+r()*.008,8,6),pop,Math.cos(a)*d,.15+r()*.035,Math.sin(a)*d); } break; }
  case "screen:sci:0": { for(let j=0;j<3;j++){ const a=j/3*Math.PI*2+.5,l=add(new THREE.CylinderGeometry(.005,.005,.2,6),dark,Math.cos(a)*.04,.095,Math.sin(a)*.04); l.rotation.z=Math.cos(a)*.3; l.rotation.x=-Math.sin(a)*.3; }
    add(new THREE.BoxGeometry(.11,.08,.07),dark,0,.23,0); const lens=add(new THREE.CylinderGeometry(.028,.032,.07,20),steel,0,.23,.065); lens.rotation.x=Math.PI/2; add(new THREE.SphereGeometry(.01,8,6),new THREE.MeshBasicMaterial({color:"#ff3b3b"}),.04,.265,.03);
    [-1,1].forEach(s=>{ const m=add(new THREE.CylinderGeometry(.04,.04,.012,24),dark,s*.03,.3,-.01); m.rotation.z=Math.PI/2; }); break; }
  case "screen:sci:1": { [[0,0,0],[.012,.022,.6],[-.01,.044,1.4]].forEach(([dx,y,ry])=>{ const c=add(new THREE.CylinderGeometry(.1,.1,.02,40),steel,dx,y+.01,0); c.rotation.y=ry; add(new THREE.CylinderGeometry(.06,.06,.021,30),glow,dx,y+.011,0); }); break; }
  case "screen:lead:0": case "games:lead:0": { const hs=add(new THREE.BoxGeometry(.17,.085,.09),white,0,.06,0); add(new THREE.PlaneGeometry(.15,.06),new THREE.MeshBasicMaterial({color:col}),0,.06,.0455);
    const strap=add(new THREE.TorusGeometry(.09,.008,8,24,Math.PI),dark,0,.06,-.05); strap.rotation.x=Math.PI/2; strap.rotation.z=Math.PI; break; }
  case "screen:lead:1": { const p=add(new THREE.BoxGeometry(.075,.15,.009),dark,0,.1,0); p.rotation.x=-.18; const sc=add(new THREE.PlaneGeometry(.066,.138),new THREE.MeshBasicMaterial({color:col}),0,.1,.005); sc.rotation.x=-.18; sc.position.z=.0055;
    add(new THREE.BoxGeometry(.08,.025,.06),dark,0,.012,.01); break; }
  /* ---- games ---- */
  case "games:ai:0": { const pts=[[0,0],[.055,0],[.055,.015],[.04,.025],[.028,.04],[.022,.15],[.035,.17],[.04,.2],[.03,.215],[0,.215]].map(([a,b])=>new THREE.Vector2(a,b)); add(new THREE.LatheGeometry(pts,24),mstd("#efe7d6",{roughness:.35}),0,0,0);
    add(new THREE.BoxGeometry(.012,.055,.012),mstd(col),0,.245,0); add(new THREE.BoxGeometry(.04,.012,.012),mstd(col),0,.25,0);
    const pts2=[[0,0],[.035,0],[.03,.02],[.016,.03],[.014,.07],[.025,.08],[0,.1]].map(([a,b])=>new THREE.Vector2(a,b)); add(new THREE.LatheGeometry(pts2,20),dark,.09,0,.04); break; }
  case "games:ai:1": { stand(); const d=add(new THREE.IcosahedronGeometry(.075,0),new THREE.MeshStandardMaterial({color:lin(col),roughness:.3,metalness:.2,flatShading:true}),0,.1,0); d.userData.spin=.5; break; }
  case "games:sf:0": { grp.userData.life=life; const pad=new THREE.Group(); pad.position.set(0,.09,0); pad.rotation.x=.5; life.add(pad); const bodyM=mstd("#ecedef",{roughness:.35}),blk=mstd("#16171a",{roughness:.4});
    const body=new THREE.Mesh(new THREE.BoxGeometry(.16,.07,.03),bodyM); pad.add(body); [-1,1].forEach(s=>{ const gp=new THREE.Mesh(new THREE.CylinderGeometry(.03,.024,.08,16),bodyM); gp.position.set(s*.07,-.04,0); gp.rotation.z=s*.35; pad.add(gp); });
    const face=new THREE.Mesh(new THREE.BoxGeometry(.1,.045,.004),blk); face.position.z=.017; pad.add(face); [-1,1].forEach(s=>{ const st=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.012,12),blk); st.rotation.x=Math.PI/2; st.position.set(s*.025,-.01,.022); pad.add(st); });
    [[.055,.012],[.07,0],[.055,-.012],[.04,0]].forEach(([x,y])=>{ const b=new THREE.Mesh(new THREE.SphereGeometry(.006,8,6),new THREE.MeshBasicMaterial({color:col})); b.position.set(x,y+.01,.018); pad.add(b); });
    [[-.055,.012],[-.055,-.008]].forEach(([x,y])=>{ const b=new THREE.Mesh(new THREE.BoxGeometry(.006,.018,.004),blk); b.position.set(x,y+.002,.018); pad.add(b); }); { const b=new THREE.Mesh(new THREE.BoxGeometry(.018,.006,.004),blk); b.position.set(-.055,.006,.018); pad.add(b); } break; }
  case "games:sf:1": { add(new THREE.CylinderGeometry(.05,.065,.05,6),dark,0,.025,0); const cr=add(new THREE.OctahedronGeometry(.06,0),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.85}),0,.16,0); cr.scale.y=1.5; cr.userData.spin=.8; break; }
  case "games:sci:0": { const cols=["#e8554e","#f2c14e","#4fb3a9","#6c8ef2","#f4f1ea","#ef8a3c"],r=rngFrom("cube"); const cube=new THREE.Group(); cube.position.set(0,.065,0); cube.rotation.y=.6; life.add(cube);
    for(let a=0;a<2;a++) for(let b=0;b<2;b++) for(let c=0;c<2;c++){ const m=new THREE.Mesh(new THREE.BoxGeometry(.058,.058,.058),mstd(cols[Math.floor(r()*6)],{roughness:.35})); m.position.set((a-.5)*.062,(b-.5)*.062,(c-.5)*.062); cube.add(m); } break; }
  case "games:sci:1": { add(new THREE.CylinderGeometry(.045,.04,.1,24),mstd(col,{roughness:.4}),0,.05,0); add(new THREE.CylinderGeometry(.04,.04,.004,24),mstd("#4a2b16"),0,.098,0); const h=add(new THREE.TorusGeometry(.025,.008,8,16),mstd(col,{roughness:.4}),.05,.055,0); h.rotation.y=0;
    const steam=new THREE.MeshBasicMaterial({color:"#ffffff",transparent:true,opacity:.18}); [0,1,2].forEach(j=>add(new THREE.SphereGeometry(.015+j*.006,8,6),steam,(j-1)*.008,.13+j*.03,0)); break; }
  case "games:lead:1": { add(new THREE.BoxGeometry(.08,.02,.06),dark,0,.01,.01); const hc=add(new THREE.BoxGeometry(.22,.1,.018),dark,0,.07,0); hc.rotation.x=-.25; const sc=add(new THREE.PlaneGeometry(.12,.07),new THREE.MeshBasicMaterial({color:col}),0,.07,.0095); sc.rotation.x=-.25; sc.position.z=.012;
    [-1,1].forEach(s=>{ const c=add(new THREE.CylinderGeometry(.011,.011,.01,12),mstd("#3a3a40"),s*.085,.075,.012); c.rotation.x=Math.PI/2-.25; }); break; }
  default: return null; }
  return grp; }
function roomDressing(){ if(DIM==="books") return;
  GENRES.forEach(g=>{ const T=THEMES[g]; if(!T) return; T.back=()=>{ const t=roomBack(g); return new THREE.MeshStandardMaterial({map:t,emissive:"#ffffff",emissiveMap:t,emissiveIntensity:DIM==="screen"?.25:DIM==="games"?.55:.3,roughness:.8}); }; });
  const _df=decorFor; ORIG_DECOR=_df; decorFor=function(g,i){ try{ const d=roomDecor(g,i); if(d) return d; }catch(e){ console.warn("decor",e); } return _df(g,i); }; }
try{ roomDressing(); }catch(e){ console.warn(e); }
{ const _u2=update; update=function(dt){ _u2(dt); if(typeof MAGIC!=="undefined"&&!MAGIC.on) return; const t=elapsed; ROOM_SWING.forEach(s=>{ if(s.spin) s.o.rotation.z-=s.spin*dt; else s.o.rotation.z=s.amp*Math.sin(t*s.sp); }); }; }

/* v42: props in every room's shelves, a centrepiece beside each bookcase that reacts, and a spotlight for golden items */
function planWithDecor(){ const _sp2=shelfPlan; shelfPlan=function(n){ const plan=_sp2(n); if(DIM!=="books") plan.forEach((items,s)=>{ if((s===1||s===3)&&!items.includes("D")&&items.length) items.splice(Math.floor(items.length/2),0,"D"); }); return plan; }; }
/* golden spotlight: a warm pool of light behind and beneath each golden item, rebuilt whenever a shelf is laid out */
const GOLD_GLOW_TEX=(()=>{ let t=null; return ()=>t||(t=canvasTex(128,128,(x,W,H)=>{ const g=x.createRadialGradient(W/2,H/2,2,W/2,H/2,W/2); g.addColorStop(0,"rgba(255,214,120,.95)"); g.addColorStop(.45,"rgba(255,190,80,.35)"); g.addColorStop(1,"rgba(255,170,60,0)"); x.fillStyle=g; x.fillRect(0,0,W,H); })); })();
function goldSpot(c){ if(!c||!c.grp) return; (c.gold||[]).forEach(m=>{ c.grp.remove(m); m.geometry.dispose(); m.material.dispose(); }); c.gold=[];
  c.order.forEach(o=>{ if(!o||!o.home||o.hidden||!ownTouch(o.b)) return; const lp=c.grp.worldToLocal(o.home.p.clone()),face=o.slot==="F",w=face?o.d*1.7:Math.max(.2,o.th*3.2),h=o.h*1.45;
    const mat=new THREE.MeshBasicMaterial({map:GOLD_GLOW_TEX(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.75});
    const back=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat); back.position.set(lp.x,lp.y+o.h*.05,-D/2+.024); c.grp.add(back); c.gold.push(back);
    const pool=new THREE.Mesh(new THREE.PlaneGeometry(w*1.1,.22),mat.clone()); pool.material.opacity=.55; pool.rotation.x=-Math.PI/2; pool.position.set(lp.x,lp.y-o.h/2+.002,.02); c.grp.add(pool); c.gold.push(pool); }); }
{ const _lc2=layoutCase; layoutCase=function(c,instant){ const r=_lc2(c,instant); try{ goldSpot(c); }catch(e){ console.warn("gold",e); } return r; }; }

/* centrepieces: a turntable, a projector and screen, a console, on a small table beside each bookcase */
const STATION={list:[],last:null,np:"",title:""};
function stationTitleTex(lines,bg,fg,accent,w,h){ return canvasTex(w||512,h||300,(x,W,H)=>{ x.fillStyle=bg; x.fillRect(0,0,W,H); if(accent){ x.strokeStyle=accent; x.lineWidth=6; x.strokeRect(10,10,W-20,H-20); }
  x.fillStyle=fg; x.textAlign="center"; x.textBaseline="middle"; const L=lines.filter(Boolean); L.forEach((l,i)=>{ const big=i===1; let fs=big?Math.round(H*.17):Math.round(H*.075); x.font=`${big?"700":"600"} ${fs}px ${big?F_DISPLAY:F_UI}`; while(x.measureText(l).width>W-50&&fs>10){ fs--; x.font=`${big?"700":"600"} ${fs}px ${big?F_DISPLAY:F_UI}`; } x.fillText(l,W/2,H*(L.length===1?.5:[.22,.52,.8][i]||.5)); }); }); }
function stationPick(){ const pool=BOOKS.filter(b=>!b.source&&!b.fresh&&b.w===currentGenre()); return STATION.last&&STATION.last.w===currentGenre()?STATION.last:(pool.find(b=>ownTouch(b))||pool[0]||null); }
function makeStation(g){ const grp=new THREE.Group(),c=cases[g],col=WINGS[g].color,wood=mstd("#3a2416",{roughness:.5}),dark=mstd("#141418",{roughness:.35,metalness:.3}),steel=mstd("#c4c9d0",{metalness:.85,roughness:.25});
  const add=(geo,mat,x,y,z,par)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); (par||grp).add(m); return m; };
  add(new THREE.CylinderGeometry(.3,.3,.035,40),wood,0,.78,0); add(new THREE.CylinderGeometry(.04,.05,.76,16),wood,0,.38,0); add(new THREE.CylinderGeometry(.2,.22,.03,32),wood,0,.015,0);
  add(new THREE.TorusGeometry(.3,.006,6,48),mstd("#c9a24a",{metalness:.8,roughness:.3}),0,.797,0).rotation.x=Math.PI/2;
  const top=.8,st={g,grp,tick:()=>{}};
  if(DIM==="music"){ add(new THREE.BoxGeometry(.46,.07,.36),wood,0,top+.035,0); const plat=new THREE.Group(); plat.position.set(-.05,top+.075,0); grp.add(plat);
    add(new THREE.CylinderGeometry(.155,.155,.012,48),steel,0,0,0,plat); const rec=new THREE.Group(); rec.position.y=.01; plat.add(rec);
    add(new THREE.CylinderGeometry(.15,.15,.004,48),mstd("#0b0b0c",{roughness:.25,metalness:.2}),0,0,0,rec); for(let k=1;k<5;k++) add(new THREE.TorusGeometry(.06+k*.02,.0012,4,48),mstd("#2a2a2e",{roughness:.3}),0,.0025,0,rec).rotation.x=Math.PI/2;
    const lab=add(new THREE.CircleGeometry(.05,32),new THREE.MeshBasicMaterial({color:"#ffffff"}),0,.0026,0,rec); lab.rotation.x=-Math.PI/2;
    const arm=new THREE.Group(); arm.position.set(.16,top+.09,-.12); grp.add(arm); add(new THREE.CylinderGeometry(.02,.02,.03,16),steel,0,0,0,arm); const rod=add(new THREE.BoxGeometry(.008,.008,.22),steel,0,.02,.1,arm); add(new THREE.BoxGeometry(.025,.012,.035),dark,0,.015,.215,arm);
    const led=add(new THREE.SphereGeometry(.008,8,6),new THREE.MeshBasicMaterial({color:"#333"}),.19,top+.072,.15);
    let labelFor="",ang=0;
    st.tick=(dt,now)=>{ const np=npGet(),key=np?np.t:"";
      if(key!==labelFor){ labelFor=key; if(lab.material.map) lab.material.map.dispose(); lab.material.map=canvasTex(256,256,(x,W,H)=>{ x.fillStyle=np?col:"#c9a24a"; x.beginPath(); x.arc(W/2,H/2,W/2,0,7); x.fill(); x.fillStyle="#111"; x.beginPath(); x.arc(W/2,H/2,8,0,7); x.fill(); x.fillStyle="#fff"; x.textAlign="center"; let fs=26; x.font=`700 ${fs}px ${F_UI}`; const t=np?np.t:"The Rotunda"; while(x.measureText(t).width>W-40&&fs>11){ fs--; x.font=`700 ${fs}px ${F_UI}`; } x.fillText(t,W/2,H*.34); x.font=`600 16px ${F_UI}`; x.fillText(np?(np.a||"").slice(0,26):"Listening station",W/2,H*.72); }); lab.material.needsUpdate=true; led.material.color.set(np?"#5dff8a":"#333"); }
      const want=np?-.42:0; ang+=(want-ang)*Math.min(1,dt*2); arm.rotation.y=ang; if(np&&(!MAGIC||MAGIC.on)) rec.rotation.y-=dt*3.49; };
  } else if(DIM==="screen"){ const scr=new THREE.Group(); scr.position.set(0,top,-.16); grp.add(scr); add(new THREE.BoxGeometry(.012,.36,.012),dark,-.24,.18,0,scr); add(new THREE.BoxGeometry(.012,.36,.012),dark,.24,.18,0,scr);
    const cloth=add(new THREE.PlaneGeometry(.46,.27),new THREE.MeshBasicMaterial({color:"#ffffff"}),0,.22,.008,scr); add(new THREE.BoxGeometry(.5,.02,.02),dark,0,.365,0,scr);
    const pj=new THREE.Group(); pj.position.set(.08,top+.06,.17); pj.rotation.y=Math.PI+.25; grp.add(pj); add(new THREE.BoxGeometry(.12,.08,.14),dark,0,0,0,pj); const lens=add(new THREE.CylinderGeometry(.022,.026,.04,16),steel,0,0,.085,pj); lens.rotation.x=Math.PI/2;
    const reels=[]; [-.035,.04].forEach((z,k)=>{ const r=add(new THREE.CylinderGeometry(.045,.045,.012,24),steel,0,.09,z,pj); r.rotation.z=Math.PI/2; reels.push(r); });
    const beamM=new THREE.MeshBasicMaterial({color:"#fff6dc",transparent:true,opacity:.09,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    const from=new THREE.Vector3(.08,top+.06,.17).add(new THREE.Vector3(Math.sin(Math.PI+.25)*.1,0,Math.cos(Math.PI+.25)*.1)),to=new THREE.Vector3(0,top+.22,-.15),len=from.distanceTo(to);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.16,.015,len,24,1,true),beamM); beam.position.copy(from).add(to).multiplyScalar(.5); beam.lookAt(to); beam.rotateX(Math.PI/2); grp.add(beam);
    let shown=null,t0=0; st.tick=(dt,now)=>{ const b=stationPick(); if(b!==shown){ shown=b; if(cloth.material.map) cloth.material.map.dispose(); cloth.material.map=stationTitleTex(["NOW SHOWING",b?(b.st||b.t):"The Screening Room",b?[b.a,b.y].filter(Boolean).join(" · "):""],"#120d0b","#fff4dc",col,512,300); cloth.material.needsUpdate=true; }
      t0+=dt; beamM.opacity=.075+.02*Math.sin(t0*23)*Math.sin(t0*7.3); if(!MAGIC||MAGIC.on) reels.forEach(r=>r.rotation.x+=dt*2.2); };
  } else if(DIM==="games"){ const con=new THREE.Group(); con.position.set(.06,top,-.04); con.rotation.y=-.35; grp.add(con); const white=mstd("#f2f3f5",{roughness:.3});
    [-1,1].forEach(s=>{ const p=add(new THREE.BoxGeometry(.03,.36,.21),white,s*.045,.19,0,con); p.rotation.z=-s*.03; });
    add(new THREE.BoxGeometry(.06,.33,.19),dark,0,.18,0,con); const strip=add(new THREE.BoxGeometry(.062,.008,.17),new THREE.MeshBasicMaterial({color:"#3f8cff"}),0,.345,0,con);
    const glowM=new THREE.MeshBasicMaterial({map:GOLD_GLOW_TEX(),color:"#5aa0ff",transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}); const halo=add(new THREE.PlaneGeometry(.5,.5),glowM,0,.2,-.13,con);
    const golden=BOOKS.filter(b=>!b.source&&ownTouch(b)).slice(0,2),games=golden.length?golden:BOOKS.filter(b=>!b.source&&!b.fresh).slice(0,2);
    games.forEach((b,k)=>{ const tex=canvasTex(256,320,(x,W,H)=>{ x.fillStyle="#101218"; x.fillRect(0,0,W,H); x.fillStyle="#1f4fd8"; x.fillRect(0,0,W,40); x.fillStyle="#fff"; x.font=`700 18px ${F_UI}`; x.textAlign="left"; x.fillText(ownTouch(b)?"★ YOURS":"PICK",14,27);
        const gr=x.createLinearGradient(0,40,0,H); gr.addColorStop(0,b.col||col); gr.addColorStop(1,"#0b0b10"); x.fillStyle=gr; x.fillRect(0,40,W,H-40); x.fillStyle="#fff"; x.textAlign="center"; let fs=40; const t=(b.st||b.t); x.font=`800 ${fs}px ${F_UI}`;
        const words=t.split(" "),lines=[]; let cur=""; words.forEach(w=>{ const tt=cur?cur+" "+w:w; if(x.measureText(tt).width>W-30&&cur){ lines.push(cur); cur=w; } else cur=tt; }); lines.push(cur); lines.slice(0,3).forEach((l,i)=>x.fillText(l,W/2,H*.62+i*44-(Math.min(3,lines.length)-1)*22)); });
      const box=add(new THREE.BoxGeometry(.13,.165,.016),[dark,dark,dark,dark,new THREE.MeshStandardMaterial({map:tex,roughness:.4}),dark],-.17+k*.02,.085,.05+k*.06); box.rotation.set(-.12,.35,0); });
    let t0=0; st.tick=(dt)=>{ t0+=dt; const p=.55+.45*Math.sin(t0*1.6); strip.material.color.setRGB(.25*p+.1,.55*p+.15,1*p); glowM.opacity=.25+.3*p; };
  }
  grp.scale.setScalar(1.25); grp.position.set(1.85,0,D/2+.3); grp.rotation.y=-.35; c.grp.add(grp); return st; }
function stationsInit(){ if(DIM==="books"||!has3D) return; GENRES.forEach(g=>{ try{ STATION.list.push(makeStation(g)); }catch(e){ console.warn("station",e); } }); }
{ const _tb=takeBook; takeBook=function(o){ try{ if(o&&o.b&&!o.b.source) STATION.last=o.b; }catch(e){} return _tb.apply(this,arguments); }; }
{ const _u3=update; update=function(dt){ _u3(dt); if(!STATION.list.length) return; const now=performance.now(); STATION.list.forEach(s=>{ try{ s.tick(dt,now); }catch(e){} }); }; }

/* v43: worlds for the Music, Screening and Games rooms. Each bookcase gets its own place, painted onto the wall all round you,
   with its own sky or ceiling, floor, light and sound. Worlds on/off works here too. */
const RW={
  music:{ai:{name:"Concert hall",kind:2,grade:"#ffb35a",light:"#ffcf8a"},sf:{name:"Stadium at dusk",kind:3,grade:"#ff7a59",light:"#ffd6b0"},sci:{name:"Market square",kind:3,grade:"#ffc04d",light:"#ffe2b0"},lead:{name:"Pub snug",kind:2,grade:"#ff9a3c",light:"#ffbf70"}},
  screen:{ai:{name:"Picture palace",kind:0,grade:"#ff4b4b",light:"#ffcf9a"},sf:{name:"Drive-in",kind:2,grade:"#6c7bff",light:"#c9d2ff"},sci:{name:"Edit suite",kind:0,grade:"#4bd0a0",light:"#bfe9ff"},lead:{name:"VR studio",kind:1,grade:"#c04bff",light:"#e0b0ff"}},
  games:{ai:{name:"War room",kind:0,grade:"#ff5a4b",light:"#ffb0a0"},sf:{name:"Neon city",kind:3,grade:"#ff4bc8",light:"#ffc0ea"},sci:{name:"Cosy nook",kind:2,grade:"#ffb35a",light:"#ffd9a0"},lead:{name:"Neon arcade",kind:0,grade:"#4bd6ff",light:"#c0f0ff"}}};
function rwPaint(k,v,g,W,H){ const r=rngFrom("rw-"+DIM+k+v),R=(a,b)=>a+r()*(b-a),glow=(c,b)=>{ g.shadowColor=c; g.shadowBlur=b; },ng=()=>{ g.shadowBlur=0; };
  const rr=(x,y,w,h,q)=>{ g.beginPath(); g.moveTo(x+q,y); g.arcTo(x+w,y,x+w,y+h,q); g.arcTo(x+w,y+h,x,y+h,q); g.arcTo(x,y+h,x,y,q); g.arcTo(x,y,x+w,y,q); g.closePath(); };
  const cut=fn=>{ g.save(); g.globalCompositeOperation="destination-out"; g.beginPath(); fn(); g.fill(); g.restore(); };
  const grad=(a,b,y0,y1)=>{ const q=g.createLinearGradient(0,y0||0,0,y1||H); q.addColorStop(0,a); q.addColorStop(1,b); g.fillStyle=q; g.fillRect(0,0,W,H); };
  const sides=v===0?[[40,300],[724,984]]:[[60,300],[392,632],[724,964]];   // where features can go: the bookcase hides the middle of its home wall
  const txt=(t,x,y,font,col,c2,bl)=>{ g.font=font; g.fillStyle=col; if(c2) glow(c2,bl||14); g.textAlign="center"; g.textBaseline="middle"; g.fillText(t,x,y); ng(); g.textAlign="left"; };
  const key=DIM+":"+k;
  if(key==="music:ai"){ grad("#3a0c12","#160406"); for(let x=0;x<W;x+=128){ const q=g.createLinearGradient(x,0,x+24,0); q.addColorStop(0,"#8a6420"); q.addColorStop(.5,"#e2bd62"); q.addColorStop(1,"#6b4a14"); g.fillStyle=q; g.fillRect(x,0,18,H); }
    [440,620].forEach((y,ti)=>{ for(let x=12;x<W;x+=128){ g.fillStyle="#1b0507"; rr(x+14,y,96,110,40); g.fill(); g.strokeStyle="#d9b35a"; g.lineWidth=4; rr(x+14,y,96,110,40); g.stroke(); glow("#ffb35a",22); g.fillStyle="rgba(255,190,110,.55)"; g.beginPath(); g.ellipse(x+62,y+40,26,14,0,0,7); g.fill(); ng();
      g.fillStyle="#7a1a22"; g.fillRect(x+14,y+88,96,22); g.fillStyle="#d9b35a"; g.fillRect(x+14,y+86,96,4); } });
    if(v===2){ for(let i=0;i<22;i++){ const x=300+i*20,h=160+Math.sin(i/21*Math.PI)*180; const q=g.createLinearGradient(x,0,x+16,0); q.addColorStop(0,"#9c7a32"); q.addColorStop(.5,"#f0d48a"); q.addColorStop(1,"#7a5a1c"); g.fillStyle=q; g.fillRect(x,400-h,14,h); } }
    sides.forEach(([a,b])=>{ if(v===2&&a===392) return; const cx=(a+b)/2,w=Math.min(170,b-a-60); cut(()=>{ g.moveTo(cx-w/2,380); g.lineTo(cx-w/2,190); g.arc(cx,190,w/2,Math.PI,0); g.lineTo(cx+w/2,380); g.closePath(); });
      g.strokeStyle="#d9b35a"; g.lineWidth=10; g.beginPath(); g.moveTo(cx-w/2,380); g.lineTo(cx-w/2,190); g.arc(cx,190,w/2,Math.PI,0); g.lineTo(cx+w/2,380); g.closePath(); g.stroke(); g.lineWidth=4; g.beginPath(); g.moveTo(cx,105); g.lineTo(cx,380); g.moveTo(cx-w/2,270); g.lineTo(cx+w/2,270); g.stroke(); });
    glow("#ffcf8a",16); g.fillStyle="#e2bd62"; g.fillRect(0,60,W,8); g.fillRect(0,860,W,8); ng(); }
  else if(key==="music:sf"){ cut(()=>g.rect(0,0,W,H));
    g.fillStyle="#1a1420"; g.beginPath(); g.moveTo(0,420); for(let x=0;x<=W;x+=64) g.lineTo(x,400+Math.sin(x*.01+v)*14); g.lineTo(W,H); g.lineTo(0,H); g.fill();
    for(let tier=0;tier<3;tier++){ const y0=440+tier*150; g.fillStyle=["#2a2230","#231c2a","#1c1622"][tier]; g.fillRect(0,y0,W,140); for(let i=0;i<900;i++){ const x=r()*W,y=y0+8+r()*124,c=r(); g.fillStyle=c<.06?"#fff6c8":c<.3?"#e24b4b":c<.5?"#f2f2f2":c<.7?"#3b6fd8":"#5a4a60"; g.fillRect(x,y,3,3); } g.fillStyle="#0d0a10"; g.fillRect(0,y0+136,W,6); }
    [[110,0],[910,1]].forEach(([x])=>{ g.strokeStyle="#2a2a30"; g.lineWidth=10; g.beginPath(); g.moveTo(x,440); g.lineTo(x,140); g.stroke(); glow("#ffffff",30); g.fillStyle="#fffbe8"; for(let i=0;i<4;i++) for(let j=0;j<3;j++) g.fillRect(x-54+i*28,100+j*22,22,16); ng(); });
    if(v===1){ g.fillStyle="#0b0b10"; g.fillRect(360,170,300,170); const q=g.createLinearGradient(370,180,650,330); q.addColorStop(0,"#ff7a59"); q.addColorStop(1,"#6c4bff"); g.fillStyle=q; g.fillRect(372,182,276,146); txt("ANTHEMS",510,255,`800 52px ${F_UI}`,"#ffffff","#ffffff",20); } }
  else if(key==="music:sci"){ cut(()=>g.rect(0,0,W,H)); const cols=["#c8643c","#e0a34a","#2f8f8a","#d9c39a","#b84a5a","#5a7fc0","#e08a5a"];
    let x=0; while(x<W){ const w=R(110,190),top=R(160,330),c=cols[Math.floor(r()*cols.length)]; g.fillStyle=c; g.fillRect(x,top,w+2,H-top); g.fillStyle="rgba(0,0,0,.18)"; g.fillRect(x,top,w,10);
      for(let y=top+40;y<540;y+=80) for(let wx=x+16;wx<x+w-30;wx+=46){ g.fillStyle="#2a1a12"; g.fillRect(wx,y,26,40); g.fillStyle="#3f6b4a"; g.fillRect(wx-6,y,6,40); g.fillRect(wx+26,y,6,40); if(r()<.3){ glow("#ffcf7a",10); g.fillStyle="#ffd98a"; g.fillRect(wx+3,y+3,20,34); ng(); } }
      const aw=["#c0392b","#2e86c1","#27ae60","#f39c12"][Math.floor(r()*4)]; for(let s=0;s<w;s+=20){ g.fillStyle=(s/20)%2?"#f4efe4":aw; g.beginPath(); g.moveTo(x+s,560); g.lineTo(x+s+20,560); g.lineTo(x+s+24,610); g.lineTo(x+s-4,610); g.fill(); }
      for(let i=0;i<14;i++){ g.fillStyle=["#e74c3c","#f1c40f","#e67e22","#27ae60","#8e44ad"][Math.floor(r()*5)]; g.beginPath(); g.arc(x+10+r()*(w-20),660+r()*30,6+r()*5,0,7); g.fill(); }
      g.fillStyle="#5a3a22"; g.fillRect(x+6,700,w-12,14); x+=w; }
    g.fillStyle="#6b6258"; g.fillRect(0,760,W,H-760); for(let i=0;i<260;i++){ g.fillStyle=r()<.5?"#5a5248":"#7a7064"; g.fillRect(r()*W,760+r()*140,14,8); }
    for(let s=0;s<3;s++){ const y0=120+s*40; g.strokeStyle="rgba(40,30,20,.8)"; g.lineWidth=2; g.beginPath(); g.moveTo(0,y0); g.quadraticCurveTo(W/2,y0+90,W,y0); g.stroke(); for(let t=.02;t<1;t+=.04){ const px=t*W,py=(1-t)*(1-t)*y0+2*(1-t)*t*(y0+90)+t*t*y0; glow("#ffd27a",12); g.fillStyle="#fff0b0"; g.beginPath(); g.arc(px,py+6,4,0,7); g.fill(); ng(); } } }
  else if(key==="music:lead"){ grad("#3b2414","#1e1209"); for(let x=0;x<W;x+=42){ g.fillStyle="rgba(0,0,0,.25)"; g.fillRect(x,0,3,H); } g.fillStyle="#2a180c"; g.fillRect(0,600,W,300); g.fillStyle="#7a5a2a"; g.fillRect(0,596,W,8); g.fillRect(0,96,W,8);
    for(let x=10;x<W;x+=128){ g.strokeStyle="#4a2e16"; g.lineWidth=4; g.strokeRect(x+10,640,108,200); }
    sides.forEach(([a,b],i)=>{ const cx=(a+b)/2;
      if(i%2===0){ const w=150,y=170; cut(()=>g.rect(cx-w/2,y,w,190)); g.strokeStyle="#2b1a0c"; g.lineWidth=12; g.strokeRect(cx-w/2,y,w,190); g.strokeStyle="rgba(30,20,10,.9)"; g.lineWidth=3; for(let q=1;q<5;q++){ g.beginPath(); g.moveTo(cx-w/2+q*w/5,y); g.lineTo(cx-w/2+q*w/5,y+190); g.stroke(); } for(let q=1;q<4;q++){ g.beginPath(); g.moveTo(cx-w/2,y+q*190/4); g.lineTo(cx+w/2,y+q*190/4); g.stroke(); }
        glow("#ffb050",30); g.fillStyle="#ffcf80"; g.beginPath(); g.arc(cx,420,14,0,7); g.fill(); ng(); g.fillStyle="#7a5a2a"; g.fillRect(cx-4,434,8,30); }
      else { g.fillStyle="#1a1008"; g.fillRect(cx-120,180,240,300); for(let s=0;s<3;s++){ g.fillStyle="#5a3a1a"; g.fillRect(cx-120,260+s*80,240,8); for(let b2=0;b2<9;b2++){ g.fillStyle=["#2f6b3a","#6b3a1a","#c9a24a","#e8e0c8","#3a2a5a"][Math.floor(r()*5)]; const bh=R(40,64); g.fillRect(cx-110+b2*26,260+s*80-bh,16,bh); } } } });
    g.fillStyle="#1b2a1e"; g.fillRect(v===0?60:404,500,220,80); g.strokeStyle="#7a5a2a"; g.lineWidth=6; g.strokeRect(v===0?60:404,500,220,80); txt("SESSION TONIGHT",(v===0?60:404)+110,528,`700 24px ${F_DISPLAY}`,"#f0ead8"); txt("all welcome · bring a tune",(v===0?60:404)+110,558,`italic 18px ${F_DISPLAY}`,"#d8cfb0");
    g.strokeStyle="#c9a24a"; g.lineWidth=3; for(let x=0;x<W;x+=48){ g.beginPath(); g.arc(x+24,100,14,0,Math.PI); g.stroke(); g.beginPath(); g.arc(x+24,100,14,Math.PI,0); g.stroke(); } }
  else if(key==="screen:ai"){ grad("#2a0508","#0c0203"); for(let x=0;x<W;x+=170){ g.fillStyle="#120304"; g.fillRect(x,0,40,H); g.fillStyle="#d4af5a"; for(let f=0;f<4;f++) g.fillRect(x+6+f*9,0,3,H); }
    sides.forEach(([a,b])=>{ const cx=(a+b)/2; g.save(); g.translate(cx,330); for(let i=-6;i<=6;i++){ g.strokeStyle=i%2?"#8a6a2a":"#e8c870"; g.lineWidth=4; g.beginPath(); g.moveTo(0,0); g.lineTo(Math.sin(i*.24)*150,-Math.cos(i*.24)*190); g.stroke(); } g.strokeStyle="#e8c870"; g.lineWidth=6; g.beginPath(); g.arc(0,0,190,-Math.PI*.95,-Math.PI*.05); g.stroke(); g.restore();
      g.fillStyle="#140306"; g.fillRect(cx-90,400,180,250); g.strokeStyle="#e8c870"; g.lineWidth=6; g.strokeRect(cx-90,400,180,250); const q=g.createLinearGradient(0,410,0,640); q.addColorStop(0,"#5a1020"); q.addColorStop(1,"#1a0508"); g.fillStyle=q; g.fillRect(cx-82,408,164,234);
      txt("NOW",cx,470,`800 30px ${F_UI}`,"#ffe9b0","#ffcf6a",12); txt("SHOWING",cx,510,`800 30px ${F_UI}`,"#ffe9b0","#ffcf6a",12); txt("★ ★ ★",cx,580,`700 28px ${F_UI}`,"#e8c870"); });
    for(let x=10;x<W;x+=22){ glow("#ffd27a",10); g.fillStyle="#fff1b8"; g.beginPath(); g.arc(x,80,5,0,7); g.fill(); g.beginPath(); g.arc(x,700,5,0,7); g.fill(); ng(); }
    g.fillStyle="#6a0a14"; g.fillRect(0,740,W,H-740); for(let x=0;x<W;x+=26){ g.fillStyle="rgba(0,0,0,.3)"; g.fillRect(x,740,8,H-740); } }
  else if(key==="screen:sf"){ cut(()=>g.rect(0,0,W,520)); g.fillStyle="#0d0d14"; g.fillRect(0,520,W,H-520);
    if(v!==2){ const [a,b]=v===0?[40,320]:[360,700]; g.fillStyle="#1a1a22"; g.fillRect(a+40,470,10,60); g.fillRect(b-50,470,10,60); glow("#cfe0ff",40); const q=g.createLinearGradient(a,200,b,460); q.addColorStop(0,"#d6e4ff"); q.addColorStop(1,"#8fa8e8"); g.fillStyle=q; g.fillRect(a,200,b-a,270); ng(); g.fillStyle="rgba(20,30,60,.5)"; g.fillRect(a+30,330,b-a-60,90); }
    else { g.fillStyle="#26131a"; g.fillRect(400,400,260,120); glow("#ff4b8a",18); txt("SNACKS",530,440,`800 44px ${F_UI}`,"#ffd0e0","#ff4b8a",20); txt("HOT DOGS · POPCORN",530,490,`700 20px ${F_UI}`,"#ffe8b0"); }
    for(let i=0;i<9;i++){ const x=20+i*118,y=600+((i%2)*70); g.fillStyle="#141420"; rr(x,y,100,44,14); g.fill(); g.beginPath(); g.moveTo(x+20,y); g.quadraticCurveTo(x+50,y-34,x+80,y); g.fill(); glow("#ff3030",10); g.fillStyle="#ff4040"; g.fillRect(x+4,y+14,8,6); g.fillRect(x+88,y+14,8,6); ng(); g.fillStyle="#2a2a33"; g.fillRect(x+48,y-60,4,60); g.fillStyle="#3a3a44"; g.fillRect(x+40,y-70,20,14); } }
  else if(key==="screen:sci"){ grad("#1a1c20","#0e0f12"); for(let y=0;y<H;y+=36) for(let x=(y/36)%2?18:0;x<W;x+=36){ g.fillStyle="rgba(0,0,0,.35)"; g.beginPath(); g.moveTo(x,y); g.lineTo(x+18,y+18); g.lineTo(x,y+36); g.fill(); }
    g.fillStyle="#141518"; g.fillRect(0,560,W,24); sides.forEach(([a,b])=>{ const w=b-a; for(let m=0;m<2;m++){ const mx=a+m*(w/2)+8,mw=w/2-16; g.fillStyle="#050506"; g.fillRect(mx,340,mw,150); const q=g.createLinearGradient(mx,345,mx+mw,485); q.addColorStop(0,["#2a6b8a","#8a5a2a","#3a7a4a","#6a3a7a"][Math.floor(r()*4)]); q.addColorStop(1,"#0a0f14"); g.fillStyle=q; g.fillRect(mx+5,345,mw-10,140); g.fillStyle="#222"; g.fillRect(mx+mw/2-6,490,12,70); }
      g.fillStyle="#08090b"; g.fillRect(a,600,w,120); for(let t=0;t<4;t++) for(let c=0;c<6;c++){ g.fillStyle=["#3a8fd0","#d07a3a","#5ac07a","#c05a8a"][t]; g.fillRect(a+8+c*(w-16)/6+R(0,10),612+t*26,R(20,(w-16)/6-6),18); }
      g.strokeStyle="#4bd0a0"; g.lineWidth=2; g.beginPath(); for(let x=a;x<b;x+=3){ const y=270+Math.sin(x*.2)*R(2,22); x===a?g.moveTo(x,y):g.lineTo(x,y); } g.stroke(); });
    glow("#ff3030",16); g.fillStyle="#3a0808"; g.fillRect(v===0?120:452,140,120,44); txt("REC",v===0?180:512,162,`800 28px ${F_UI}`,"#ff6060","#ff3030",16); }
  else if(key==="screen:lead"){ grad("#070418","#120830"); g.strokeStyle="rgba(192,75,255,.5)"; g.lineWidth=2; for(let i=-10;i<=10;i++){ g.beginPath(); g.moveTo(W/2+i*40,560); g.lineTo(W/2+i*160,H); g.stroke(); } for(let y=560,s=8;y<H;y+=s,s*=1.25){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); }
    sides.forEach(([a,b],i)=>{ if(v===2&&i===1) return; const w=Math.min(220,b-a-20),cx=(a+b)/2; cut(()=>rr(cx-w/2,150,w,300,40)); glow(i%2?"#4bd6ff":"#c04bff",24); g.strokeStyle=i%2?"#4bd6ff":"#c04bff"; g.lineWidth=8; rr(cx-w/2,150,w,300,40); g.stroke(); ng(); });
    glow("#c04bff",18); g.fillStyle="#e0b0ff"; g.fillRect(0,96,W,5); g.fillRect(0,556,W,5); ng(); txt("SPATIAL · 360 · IMMERSIVE",v===0?170:512,70,`700 18px ${F_UI}`,"#e0c8ff"); }
  else if(key==="games:ai"){ grad("#141a22","#0a0d12"); for(let x=0;x<W;x+=64){ g.fillStyle="rgba(255,255,255,.03)"; g.fillRect(x,0,2,H); }
    const mapA=v===0?[[30,150,280,330],[714,150,280,330]]:[[60,140,900,360]]; mapA.forEach(([x,y,w,h])=>{ g.fillStyle="#0f2a3a"; g.fillRect(x,y,w,h); g.strokeStyle="rgba(120,200,255,.18)"; g.lineWidth=1; for(let gx=x;gx<x+w;gx+=24){ g.beginPath(); g.moveTo(gx,y); g.lineTo(gx,y+h); g.stroke(); } for(let gy=y;gy<y+h;gy+=24){ g.beginPath(); g.moveTo(x,gy); g.lineTo(x+w,gy); g.stroke(); }
      for(let c=0;c<5;c++){ g.fillStyle="#2f5a3a"; g.beginPath(); const cx=x+R(30,w-30),cy=y+R(30,h-30); for(let a=0;a<12;a++){ const rad=R(18,48); g.lineTo(cx+Math.cos(a/12*7)*rad,cy+Math.sin(a/12*7)*rad); } g.fill(); }
      for(let u=0;u<10;u++){ g.fillStyle=r()<.5?"#ff4b4b":"#4b8bff"; g.fillRect(x+R(10,w-20),y+R(10,h-20),10,10); } g.strokeStyle="#c9a24a"; g.lineWidth=6; g.strokeRect(x,y,w,h); });
    ["LONDON","NEW YORK","TOKYO","CAIRO"].forEach((t,i)=>{ const x=v===0?(i<2?70+i*130:754+(i-2)*130):150+i*240; g.fillStyle="#0a0a0a"; g.beginPath(); g.arc(x+40,560,34,0,7); g.fill(); g.strokeStyle="#c9a24a"; g.lineWidth=4; g.stroke(); g.strokeStyle="#eee"; g.lineWidth=3; g.beginPath(); g.moveTo(x+40,560); g.lineTo(x+40+Math.cos(i*1.7)*22,560+Math.sin(i*1.7)*22); g.moveTo(x+40,560); g.lineTo(x+40+Math.cos(i*.6+2)*14,560+Math.sin(i*.6+2)*14); g.stroke(); txt(t,x+40,612,`700 14px ${F_MONO}`,"#c9d6e0"); });
    glow("#ff3b3b",22); g.fillStyle="#ff4b4b"; [[40,60],[984,60]].forEach(([x,y])=>{ g.beginPath(); g.arc(x,y,10,0,7); g.fill(); }); ng(); g.fillStyle="#1a1f26"; g.fillRect(0,680,W,H-680); }
  else if(key==="games:sf"){ cut(()=>g.rect(0,0,W,H)); let x=0; while(x<W){ const w=R(50,120),top=R(120,420); const c=["#2a1640","#1f1236","#331a4a","#24143a"][Math.floor(r()*4)]; g.fillStyle=c; g.fillRect(x,top,w+1,H-top);
      for(let y=top+12;y<680;y+=18) for(let wx=x+6;wx<x+w-8;wx+=14){ if(r()<.45){ g.fillStyle=r()<.7?"#ffd98a":r()<.5?"#ff8ad8":"#8af0ff"; g.fillRect(wx,y,7,9); } } if(r()<.25){ glow("#ff4bc8",16); g.fillStyle="#ff4bc8"; g.fillRect(x+6,top+20,w-12,6); ng(); } x+=w+R(0,10); }
    [[120,0],[880,1],[520,2]].forEach(([px,i])=>{ if(v===0&&i===2) return; g.strokeStyle="#120a1a"; g.lineWidth=10; g.beginPath(); g.moveTo(px,720); g.quadraticCurveTo(px+20,600,px+10,470); g.stroke(); g.fillStyle="#120a1a"; for(let l=0;l<7;l++){ g.beginPath(); g.ellipse(px+10+Math.cos(l)*45,470+Math.sin(l)*14,50,10,l,0,7); g.fill(); } });
    g.fillStyle="#0c0812"; g.fillRect(0,700,W,H-700); for(let i=0;i<40;i++){ const y=730+r()*140,xx=r()*W; glow(r()<.5?"#ff3050":"#ffe0a0",10); g.fillStyle=r()<.5?"#ff4060":"#fff0c0"; g.fillRect(xx,y,R(30,90),3); ng(); }
    glow("#4bf0ff",20); txt(v===0?"HOTEL":"OPEN 24H",v===0?170:512,v===0?640:620,`800 46px ${F_UI}`,"#b0f8ff","#4bf0ff",20); }
  else if(key==="games:sci"){ grad("#3a2a22","#22160f"); for(let y=0;y<600;y+=48) for(let x=(y/48)%2?24:0;x<W;x+=48){ g.fillStyle="rgba(255,220,170,.06)"; g.beginPath(); g.arc(x,y,10,0,7); g.fill(); } g.fillStyle="#4a3020"; g.fillRect(0,600,W,300); g.fillStyle="#8a6a3a"; g.fillRect(0,596,W,6);
    sides.forEach(([a,b],i)=>{ const cx=(a+b)/2; if(i%2===0){ cut(()=>g.arc(cx,280,95,0,7)); g.strokeStyle="#5a3a22"; g.lineWidth=16; g.beginPath(); g.arc(cx,280,95,0,7); g.stroke(); g.lineWidth=5; g.beginPath(); g.moveTo(cx-95,280); g.lineTo(cx+95,280); g.moveTo(cx,185); g.lineTo(cx,375); g.stroke(); g.fillStyle="#3a6b3a"; for(let l=0;l<6;l++){ g.beginPath(); g.ellipse(cx-70+l*28,392,14,30,l-2.5,0,7); g.fill(); } g.fillStyle="#8a4a2a"; g.fillRect(cx-60,400,120,40); }
      else { for(let s=0;s<3;s++){ g.fillStyle="#5a3a22"; g.fillRect(cx-130,240+s*110,260,10); let bx=cx-122; while(bx<cx+110){ const bw=R(22,50),bh=R(40,90); g.fillStyle=["#c0392b","#2e86c1","#27ae60","#f39c12","#8e44ad","#e8d8b8"][Math.floor(r()*6)]; g.fillRect(bx,240+s*110-bh,bw,bh); bx+=bw+3; } } } });
    glow("#ffcf7a",40); g.fillStyle="#fff0c0"; g.beginPath(); g.arc(v===0?512:200,90,22,0,7); g.fill(); ng(); g.fillStyle="#8a2a2a"; g.beginPath(); g.ellipse(W/2,820,420,60,0,0,7); g.fill(); g.strokeStyle="#d8a85a"; g.lineWidth=5; g.beginPath(); g.ellipse(W/2,820,380,48,0,0,7); g.stroke(); }
  else { grad("#06040e","#0d0620"); for(let i=0;i<300;i++){ g.fillStyle=["#ff4bc8","#4bd6ff","#ffe04b","#7bff6b"][Math.floor(r()*4)]; g.globalAlpha=.5; g.fillRect(r()*W,640+r()*260,4,4); } g.globalAlpha=1;
    for(let i=0;i<8;i++){ const x=10+i*128; if(v===0&&x>330&&x<690) continue; g.fillStyle="#120c22"; g.fillRect(x+10,360,108,280); g.fillStyle="#1d1236"; g.beginPath(); g.moveTo(x+10,460); g.lineTo(x+118,460); g.lineTo(x+118,520); g.lineTo(x+10,540); g.fill();
      const c=["#ff4bc8","#4bd6ff","#ffe04b","#7bff6b"][i%4]; glow(c,18); g.fillStyle=c; g.fillRect(x+16,366,96,26); ng(); const q=g.createLinearGradient(0,400,0,455); q.addColorStop(0,c); q.addColorStop(1,"#101020"); g.fillStyle=q; g.fillRect(x+24,400,80,56);
      g.fillStyle="#ffffff"; for(let p=0;p<6;p++) g.fillRect(x+30+r()*68,406+r()*44,4,4); g.fillStyle="#ff4040"; g.beginPath(); g.arc(x+50,500,6,0,7); g.fill(); g.fillStyle="#4040ff"; g.beginPath(); g.arc(x+76,500,6,0,7); g.fill(); }
    glow("#ff4bc8",26); txt(v===0?"ARCADE":"HIGH SCORE",v===0?170:512,180,`800 64px ${F_UI}`,"#ffd0f0","#ff4bc8",26); if(v===0) txt("INSERT COIN",854,180,`800 44px ${F_UI}`,"#c0f6ff","#4bd6ff",22); }
}
function rwFloorTex(k){ const key=DIM+":"+k; return canvasTex(128,128,(g,W,H)=>{ const r=rngFrom("rwf"+key);
  if(key==="music:ai"){ g.fillStyle="#5a3418"; g.fillRect(0,0,W,H); for(let y=0;y<H;y+=16) for(let x=(y/16)%2?16:0;x<W;x+=32){ g.fillStyle=`rgba(${120+r()*40|0},${70+r()*30|0},${30+r()*20|0},.9)`; g.fillRect(x,y,30,14); } }
  else if(key==="music:sf"){ for(let x=0;x<W;x+=32){ g.fillStyle=(x/32)%2?"#2f6b2a":"#3a7a32"; g.fillRect(x,0,32,H); } }
  else if(key==="music:sci"||key==="games:ai"){ g.fillStyle=key==="games:ai"?"#2a3038":"#6b6258"; g.fillRect(0,0,W,H); for(let y=0;y<H;y+=16) for(let x=(y/16)%2?8:0;x<W;x+=16){ g.fillStyle=key==="games:ai"?(r()<.5?"#323a44":"#262c34"):(r()<.5?"#5a5248":"#7a7064"); g.fillRect(x+1,y+1,14,14); } }
  else if(key==="music:lead"){ g.fillStyle="#3a2414"; g.fillRect(0,0,W,H); g.strokeStyle="#22140a"; g.lineWidth=3; for(let x=0;x<=W;x+=21){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,H); g.stroke(); } }
  else if(key==="screen:ai"){ g.fillStyle="#6a0a14"; g.fillRect(0,0,W,H); g.strokeStyle="#d4af5a"; g.lineWidth=2; for(let i=0;i<2;i++) for(let j=0;j<2;j++){ g.beginPath(); g.arc(32+i*64,32+j*64,18,0,7); g.stroke(); } }
  else if(key==="screen:sf"||key==="games:sf"){ g.fillStyle="#17161c"; g.fillRect(0,0,W,H); for(let i=0;i<300;i++){ g.fillStyle=r()<.5?"#222129":"#101015"; g.fillRect(r()*W,r()*H,2,2); } }
  else if(key==="screen:sci"){ g.fillStyle="#1e2024"; g.fillRect(0,0,W,H); g.strokeStyle="#141518"; g.lineWidth=2; g.strokeRect(0,0,64,64); g.strokeRect(64,64,64,64); }
  else if(key==="screen:lead"){ g.fillStyle="#0a0618"; g.fillRect(0,0,W,H); g.strokeStyle="#c04bff"; g.lineWidth=1.5; g.strokeRect(1,1,W-2,H-2); }
  else if(key==="games:sci"){ g.fillStyle="#6b4a2c"; g.fillRect(0,0,W,H); g.strokeStyle="#4a3018"; g.lineWidth=3; for(let y=0;y<=H;y+=32){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); } }
  else { g.fillStyle="#0a0618"; g.fillRect(0,0,W,H); for(let i=0;i<40;i++){ g.fillStyle=["#ff4bc8","#4bd6ff","#ffe04b","#7bff6b"][i%4]; g.beginPath(); g.arc(r()*W,r()*H,2+r()*3,0,7); g.fill(); } } }); }
if(DIM!=="books"&&RW[DIM]){ const C=RW[DIM];
  GENRES.forEach(k=>{ WORLD.names[k]=C[k].name; WORLD.grade[k]=C[k].grade; WORLD.kind[k]=C[k].kind; WL.light[k]={c:C[k].light,k:.95}; });
  WORLD.on=store.get("reading-room-worlds",1)===1;
  { const _wp=worldPaint; worldPaint=function(k,g,W,H){ return rwPaint(k,0,g,W,H); }; const _ws=wallsPaint; wallsPaint=function(k,v,g,W,H){ return rwPaint(k,v,g,W,H); }; }
  try{ SND.extra=true; Object.keys(SND_EVENTS).forEach(k=>{ SND_EVENTS[k]=()=>{}; });
    if(DIM==="music") SND_EVENTS.lead=()=>{ if(Math.random()<.012){ const p=rp(); sndTone("lead","sine",2600,2600,0,.25,.012,p,.002); sndTone("lead","sine",3900,3900,.01,.18,.006,p,.002); } };
    if(DIM==="games") SND_EVENTS.lead=()=>{ if(Math.random()<.02){ const p=rp(),f=[523,659,784,1047][Math.floor(Math.random()*4)]; sndTone("lead","square",f,f,0,.07,.006,p,.002); sndTone("lead","square",f*1.5,f*1.5,.08,.07,.005,p,.002); } };
  }catch(e){}
  worldBeds=function(){ const c=AMB.ctx,B=WORLD.beds={},bus=k=>{ const g=c.createGain(); g.gain.value=0; g.connect(AMB.g); return B[k]=g; };
    const noise=(dest,type,f,q,v,lfo,depth)=>{ const s=c.createBufferSource(); s.buffer=AMB.noise; s.loop=true; const fl=c.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q; const g=c.createGain(); g.gain.value=v; s.connect(fl); fl.connect(g); g.connect(dest); s.start(0,Math.random()*2);
      if(lfo){ const o=c.createOscillator(),og=c.createGain(); o.frequency.value=lfo; og.gain.value=depth; o.connect(og); og.connect(g.gain); o.start(); } return g; };
    const tone=(dest,type,f,v)=>{ const o=c.createOscillator(); o.type=type; o.frequency.value=f; const lp=c.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=300; const g=c.createGain(); g.gain.value=v; o.connect(lp); lp.connect(g); g.connect(dest); o.start(); };
    const S={music:{ai:[["lowpass",220,.7,.05,.05,.02]],sf:[["bandpass",700,.6,.06,.09,.04],["lowpass",160,.7,.05]],sci:[["bandpass",1300,.9,.03,.6,.015],["bandpass",500,.7,.02]],lead:[["bandpass",480,.8,.04,.3,.02],["highpass",3000,.5,.004]]},
      screen:{ai:[["highpass",2500,.6,.006],["lowpass",180,.7,.03]],sf:[["bandpass",4600,6,.012,7,.012],["lowpass",300,.7,.02]],sci:[["bandpass",900,.5,.006],["lowpass",140,.7,.03]],lead:[["lowpass",400,.7,.015,.08,.01]]},
      games:{ai:[["lowpass",150,.7,.04],["bandpass",2200,1.5,.004,.4,.004]],sf:[["lowpass",420,.6,.06,.07,.03]],sci:[["lowpass",500,.6,.02,.05,.01]],lead:[["lowpass",160,.7,.03]]}}[DIM];
    GENRES.forEach(k=>{ const b=bus(k); (S[k]||[]).forEach(a=>noise(b,...a)); });
    if(DIM==="screen"){ tone(B.ai,"sawtooth",48,.012); tone(B.lead,"sine",110,.01); tone(B.lead,"sine",165,.006); } if(DIM==="games"){ tone(B.lead,"sawtooth",60,.01); } if(DIM==="music"){ tone(B.ai,"sine",55,.01); } };
}
{ const _u4=update; update=function(dt){ _u4(dt); if(DIM==="books"||!RW[DIM]) return; if(!WORLD.on){ WORLD.rwG=null; return; } const g=currentGenre(),warm=(DIM==="music"&&g==="lead")||(DIM==="games"&&g==="sci")||(DIM==="music"&&g==="ai");
    if(WORLD.rwG===g) return; WORLD.rwG=g; (WORLD.cols||[]).forEach(o=>{ o.visible=warm; }); (WORLD.fire||[]).forEach(o=>{ o.visible=(DIM==="music"&&g==="lead")||(DIM==="games"&&g==="sci"); }); }; }
function rwPost(){ if(DIM==="books"||!RW[DIM]) return;
  WORLD.parts.filter(m=>m.geometry&&m.geometry.type==="RingGeometry").forEach(m=>{ scene.remove(m); }); WORLD.parts=WORLD.parts.filter(m=>!(m.geometry&&m.geometry.type==="RingGeometry"));
  GENRES.forEach(k=>{ const ft=rwFloorTex(k); ft.wrapS=ft.wrapT=THREE.RepeatWrapping; ft.repeat.set(12,12); const glowy=/lead|sf/.test(k)&&DIM!=="music"||(DIM==="games"&&k==="lead");
    const f=new THREE.Mesh(new THREE.RingGeometry(1.52,R_ROOM-.03,72,1,0,Math.PI*2),new THREE.MeshStandardMaterial({map:ft,roughness:.55,metalness:.15,emissive:glowy?lin("#ffffff"):lin("#000000"),emissiveMap:glowy?ft:null,emissiveIntensity:.25,polygonOffset:true,polygonOffsetFactor:-1,transparent:true,opacity:0}));
    f.rotation.x=-Math.PI/2; f.position.y=.004; f.renderOrder=-2; f.userData.wg=k; f.visible=false; scene.add(f); WORLD.parts.push(f); });
  try{ const C=RW[DIM]; if(WL.fx.ai) WL.fx.ai.mats.forEach(m=>m.color.set(C.ai.light)); if(WL.fx.sf) WL.fx.sf.spin=()=>{ WL.fx.sf.g.material.color.set(C.sf.light); };
    if(DIM==="screen"){ if(WL.fx.sf&&WL.fx.sf.g) WL.fx.sf.g.visible=false; delete WL.fx.sf; if(WL.fx.lead) WL.fx.lead.ims.forEach(o=>o.visible=false); delete WL.fx.lead; }
    if(DIM==="games"){ if(WL.fx.sf&&WL.fx.sf.g) WL.fx.sf.g.visible=false; delete WL.fx.sf; if(WL.fx.lead) WL.fx.lead.ims.forEach(o=>o.visible=false); delete WL.fx.lead; } }catch(e){ console.warn("rw fx",e); }
  const wb=document.getElementById("worldBtn"); if(wb){ wb.style.display=""; wb.title="Each bookcase in its own world: "+GENRES.map(k=>RW[DIM][k].name.toLowerCase()).join(", ")+". Off returns the classic rotunda"; } }

/* v44: the Rotunda itself. A domed hall with a door to each room: 🚪 Rooms opens it, and changing rooms walks you
   through the door, light spilling out, then fades you into the next room. Reduced motion keeps the plain switch. */
const HALL={order:["books","music","screen","games"],col:ROOM_COL,el:null,cv:null,doors:[],busy:false,hover:-1};
function hallEl(){ if(HALL.el) return HALL.el; const el=document.createElement("div"); el.id="hall"; el.setAttribute("role","dialog"); el.setAttribute("aria-label","The Rotunda: choose a room"); el.hidden=true;
  el.innerHTML=`<canvas aria-hidden="true"></canvas><div class="hall-ui"><span class="hall-kick">THE ROTUNDA</span><span class="hall-sub">Choose a door</span><button type="button" class="hall-x" aria-label="Close">×</button></div><div class="hall-doors"></div>`;
  document.body.appendChild(el); HALL.el=el; HALL.cv=el.querySelector("canvas");
  el.querySelector(".hall-x").onclick=()=>hallClose();
  el.querySelector(".hall-doors").innerHTML=HALL.order.filter(r=>ROOMS[r]).map((r,i)=>`<button type="button" class="hall-door" data-hroom="${r}" aria-label="${ROOMS[r].name}${r===DIM?" (you are here)":""}"></button>`).join("");
  el.addEventListener("click",e=>{ const b=e.target.closest("[data-hroom]"); if(b) hallWalk(b.dataset.hroom); });
  el.addEventListener("pointermove",e=>{ const b=e.target.closest("[data-hroom]"),i=b?HALL.order.indexOf(b.dataset.hroom):-1; if(i!==HALL.hover){ HALL.hover=i; if(!HALL.busy) hallDraw(0,-1,0); } });
  window.addEventListener("keydown",e=>{ if(!el.hidden&&e.key==="Escape"&&!HALL.busy){ e.stopPropagation(); hallClose(); } },true);
  window.addEventListener("resize",()=>{ if(!el.hidden&&!HALL.busy) hallDraw(0,-1,0); });
  return el; }
function hallGeom(W,H){ const n=HALL.order.length,narrow=W<640,dw=Math.min(narrow?W/4.6:170,W/5.2),dh=dw*1.9,gap=(W-dw*n)/(n+1),y0=H*(narrow?.42:.40);
  return HALL.order.map((r,i)=>({r,x:gap+(dw+gap)*i,y:y0,w:dw,h:dh})); }
function hallDraw(zoom,target,open){ const cv=HALL.cv,dpr=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight; if(cv.width!==Math.round(W*dpr)){ cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); }
  const g=cv.getContext("2d"); g.setTransform(dpr,0,0,dpr,0,0); const D=hallGeom(W,H); HALL.doors=D;
  if(target>=0&&zoom>0){ const d=D[target],px=d.x+d.w/2,py=d.y+d.h*.55,sc=1+zoom*5.5,cx=px+(W/2-px)*zoom,cy=py+(H*.5-py)*zoom; g.translate(cx,cy); g.scale(sc,sc); g.translate(-px,-py); }
  // dome and walls
  let bg=g.createRadialGradient(W/2,-H*.2,40,W/2,H*.3,Math.max(W,H)); bg.addColorStop(0,"#5a4630"); bg.addColorStop(.45,"#2a1d14"); bg.addColorStop(1,"#0d0806"); g.fillStyle=bg; g.fillRect(-W,-H,W*3,H*3);
  g.strokeStyle="rgba(217,179,90,.35)"; g.lineWidth=2; for(let i=-6;i<=6;i++){ g.beginPath(); g.moveTo(W/2,-H*.05); g.quadraticCurveTo(W/2+i*W*.14,H*.1,W/2+i*W*.2,H*.36); g.stroke(); }
  [H*.12,H*.24,H*.34].forEach((y,i)=>{ g.beginPath(); g.ellipse(W/2,y-H*.12,W*(.18+i*.2),H*(.06+i*.08),0,0,Math.PI); g.stroke(); });
  const oc=g.createRadialGradient(W/2,0,4,W/2,0,H*.28); oc.addColorStop(0,"rgba(255,240,200,.45)"); oc.addColorStop(1,"rgba(255,230,180,0)"); g.fillStyle=oc; g.fillRect(0,-H*.1,W,H*.4);
  g.fillStyle="#d9b35a"; g.fillRect(-W,H*.25,W*3,4);
  // marble floor
  const fy=D[0].y+D[0].h; let fl=g.createLinearGradient(0,fy,0,H); fl.addColorStop(0,"#3a2e26"); fl.addColorStop(1,"#120c08"); g.fillStyle=fl; g.fillRect(-W,fy,W*3,H*2);
  g.strokeStyle="rgba(217,179,90,.25)"; g.lineWidth=1.5; for(let i=1;i<6;i++){ g.beginPath(); g.ellipse(W/2,H*1.05,W*.12*i,H*.07*i,0,Math.PI,0); g.stroke(); } for(let i=-8;i<=8;i++){ g.beginPath(); g.moveTo(W/2,H*1.05); g.lineTo(W/2+i*W*.16,fy); g.stroke(); }
  // doors
  D.forEach((d,i)=>{ const R=ROOMS[d.r]; if(!R) return; const c=HALL.col[d.r],hot=i===HALL.hover||i===target,op=i===target?open:0,ar=d.w/2;
    const path=()=>{ g.beginPath(); g.moveTo(d.x,d.y+d.h); g.lineTo(d.x,d.y+ar); g.arc(d.x+ar,d.y+ar,ar,Math.PI,0); g.lineTo(d.x+d.w,d.y+d.h); g.closePath(); };
    g.save(); g.shadowColor=c; g.shadowBlur=hot?40:16; path(); const lg=g.createLinearGradient(0,d.y,0,d.y+d.h); lg.addColorStop(0,c); lg.addColorStop(1,"#fff3d6"); g.fillStyle=lg; g.fill(); g.restore();
    // door leaves swing open from the middle
    const lw=d.w/2*(1-op); g.save(); path(); g.clip(); g.fillStyle="#3a2312"; g.fillRect(d.x,d.y,lw,d.h); g.fillRect(d.x+d.w-lw,d.y,lw,d.h); g.strokeStyle="#c9a24a"; g.lineWidth=2;
      if(lw>4){ [d.x+6,d.x+d.w-lw+6].forEach(x0=>{ g.strokeRect(x0,d.y+ar*.9,lw-12,d.h*.3); g.strokeRect(x0,d.y+ar*.9+d.h*.34,lw-12,d.h*.3); }); g.fillStyle="#e8c870"; g.beginPath(); g.arc(d.x+lw-8,d.y+d.h*.58,3.5,0,7); g.arc(d.x+d.w-lw+8,d.y+d.h*.58,3.5,0,7); g.fill(); }
    g.restore(); g.strokeStyle=hot?"#ffe6a0":"#c9a24a"; g.lineWidth=hot?5:4; path(); g.stroke();
    g.fillStyle="#e8d6a8"; g.textAlign="center"; g.textBaseline="alphabetic"; g.font=`${Math.round(d.w*.26)}px system-ui,sans-serif`; g.fillText(R.icon,d.x+ar,d.y-d.w*.42);
    g.font=`600 ${Math.max(11,Math.round(d.w*.105))}px ${F_DISPLAY}`; g.fillStyle=hot?"#fff1c8":"#d9c18a"; g.fillText(R.name.replace(/^The /,""),d.x+ar,d.y-d.w*.14);
    if(d.r===DIM){ g.font=`700 ${Math.max(9,Math.round(d.w*.07))}px ${F_UI}`; g.fillStyle="#c9a24a"; g.fillText("YOU ARE HERE",d.x+ar,d.y+d.h+18); }
    const pool=g.createRadialGradient(d.x+ar,d.y+d.h,2,d.x+ar,d.y+d.h,d.w*(.9+op)); pool.addColorStop(0,c+"88"); pool.addColorStop(1,c+"00"); g.fillStyle=pool; g.beginPath(); g.ellipse(d.x+ar,d.y+d.h+4,d.w*(.9+op),d.w*.22,0,0,7); g.fill(); });
  g.setTransform(dpr,0,0,dpr,0,0);
  // hit areas for the HTML door buttons
  HALL.el.querySelectorAll(".hall-door").forEach((b,i)=>{ const d=D[i]; Object.assign(b.style,{left:d.x+"px",top:(d.y-d.w*.6)+"px",width:d.w+"px",height:(d.h+d.w*.6)+"px"}); }); }
function openHall(){ const el=hallEl(); closeRooms(); el.hidden=false; el.style.opacity="0"; HALL.hover=-1; hallDraw(0,-1,0); requestAnimationFrame(()=>{ el.style.opacity="1"; }); try{ el.querySelector(`[data-hroom="${DIM==="books"?"music":"books"}"]`).focus({preventScroll:true}); }catch(e){} }
function hallClose(){ if(!HALL.el) return; HALL.el.style.opacity="0"; setTimeout(()=>{ HALL.el.hidden=true; },300); }
function hallWalk(r){ if(HALL.busy||!ROOMS[r]) return; if(r===DIM){ hallClose(); return; } HALL.busy=true; const el=hallEl(),i=HALL.order.indexOf(r),c=HALL.col[r];
  const wasOpen=!el.hidden; el.hidden=false; el.classList.add("walking"); el.style.opacity="1"; const t0=performance.now()+(wasOpen?0:350),dur=1500;
  if(!wasOpen){ el.style.opacity="0"; hallDraw(0,-1,0); requestAnimationFrame(()=>{ el.style.opacity="1"; }); }
  store.set("reading-room-dimension",r); try{ sessionStorage.setItem("rotunda-arrive",JSON.stringify({r,c})); }catch(e){}
  try{ if(typeof AMB!=="undefined"&&AMB.ctx&&AMB.on){ const t=AMB.ctx.currentTime; AMB.g.gain.setTargetAtTime(0,t,.4); } }catch(e){}
  const step=now=>{ const k=Math.max(0,Math.min(1,(now-t0)/dur)),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2; hallDraw(e,i,Math.min(1,k*1.6));
    const fl=document.getElementById("hallFlash"); if(k>.72){ el.style.setProperty("--flash",String((k-.72)/.28)); }
    if(k<1) requestAnimationFrame(step); else { el.style.setProperty("--flash","1"); setTimeout(()=>location.reload(),120); } };
  el.style.setProperty("--hall-c",c); requestAnimationFrame(step); }
function hallArrive(){ let a=null; try{ a=JSON.parse(sessionStorage.getItem("rotunda-arrive")||"null"); sessionStorage.removeItem("rotunda-arrive"); }catch(e){} if(!a||a.r!==DIM) return;
  const el=document.createElement("div"); el.id="hallArrive"; el.style.setProperty("--hall-c",a.c); document.body.appendChild(el); try{ const l=document.getElementById("loading"); if(l){ l.textContent=""; } document.documentElement.style.background=""; }catch(e){}
  const done=()=>{ el.classList.add("out"); setTimeout(()=>el.remove(),1300); }; const ld=document.getElementById("loading"); let n=0;
  const wait=()=>{ if((ld&&ld.classList.contains("done"))||n++>120) setTimeout(done,60); else setTimeout(wait,100); }; wait(); }
/* Since 13 Dec 2026 nothing in the app calls openRooms(): the ⋯ More menu's Atrium entry (51-rotunda.js) is the way to choose a
   room (REQ-171). The hall stays for now: the Constellation adds its button to it, and tests/island.spec.js still opens it. */
if(!reduceMotion){ const _go=goRoom; goRoom=function(r){ try{ closeRooms(); hallWalk(r); }catch(e){ _go(r); } }; openRooms=function(){ openHall(); }; }

/* v45: atmosphere. Soft light beams with drifting dust in every world, and the glow of each lit bookcase reflected on the floor. */
const ATMO={beams:[],dust:[]};
function atmoBuild(){ if(!has3D) return; const small=typeof phoneMQ!=="undefined"&&phoneMQ.matches;
  const refl=canvasTex(128,256,(g,W,H)=>{ const q=g.createRadialGradient(W/2,0,4,W/2,0,H); q.addColorStop(0,"rgba(255,255,255,.9)"); q.addColorStop(.5,"rgba(255,255,255,.25)"); q.addColorStop(1,"rgba(255,255,255,0)"); g.fillStyle=q; g.fillRect(0,0,W,H); });
  GENRES.forEach(k=>{ const c=cases[k]; if(!c) return; const T=THEMES[k]||{},col=new THREE.Color(DIM==="books"?(T.glow||"#ffc070"):(WORLD.grade[k]||"#ffc070"));
    const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.9),new THREE.MeshBasicMaterial({map:refl,color:col,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false}));
    m.rotation.x=-Math.PI/2; m.position.set(0,.012,D/2+.95); c.grp.add(m); });
  if(small) return;
  const VS="varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.0);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}";
  const FS="uniform vec3 color;uniform float alpha;uniform float time;varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){float edge=pow(abs(dot(vN,vV)),1.6);float v=vUv.y;float f=smoothstep(0.0,0.3,v)*(0.3+0.7*v);float d=0.82+0.18*sin(time*0.5+vUv.x*18.0)*sin(v*7.0-time*0.3);gl_FragColor=vec4(color*f*edge*d*0.42*alpha,1.0);}";
  GENRES.forEach(k=>{ const yaw=GENRE_YAW[k],f=fwd(yaw),side=new THREE.Vector3(-f.z,0,f.x),col=new THREE.Color(DIM==="books"?(WORLD.grade[k]||"#ffd9a0"):(RW[DIM]&&RW[DIM][k]?RW[DIM][k].light:"#ffd9a0"));
    const pts=[]; [-1,1].forEach(s=>{ const top=f.clone().multiplyScalar(3.7).addScaledVector(side,s*2.1).setY(3.9),bot=f.clone().multiplyScalar(2.2).addScaledVector(side,s*.9).setY(.02),len=top.distanceTo(bot);
      const mat=new THREE.ShaderMaterial({uniforms:{color:{value:col},alpha:{value:0},time:WORLD.time},vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
      const b=new THREE.Mesh(new THREE.CylinderGeometry(.22,.75,len,24,1,true),mat); b.position.copy(top).add(bot).multiplyScalar(.5); b.lookAt(top); b.rotateX(Math.PI/2); b.renderOrder=6; b.userData.wg=k; b.visible=false; scene.add(b); WORLD.parts.push(b); ATMO.beams.push(b);
      for(let i=0;i<70;i++){ const t=Math.random(); const p=top.clone().lerp(bot,t); const rad=(.2+.55*t)*Math.sqrt(Math.random()),a=Math.random()*6.283; p.x+=Math.cos(a)*rad; p.z+=Math.sin(a)*rad; pts.push(p.x,p.y,p.z); } });
    const geo=new THREE.BufferGeometry(); geo.setAttribute("position",new THREE.Float32BufferAttribute(pts,3)); geo.userData.base=pts.slice();
    const dm=new THREE.PointsMaterial({color:col.clone().lerp(new THREE.Color("#ffffff"),.5),size:.018,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
    const P=new THREE.Points(geo,dm); P.userData.wg=k; P.visible=false; P.frustumCulled=false; scene.add(P); WORLD.parts.push(P); ATMO.dust.push(P); }); }
{ const _u5=update; update=function(dt){ _u5(dt); if(!ATMO.dust.length||!WORLD.on) return; if(typeof MAGIC!=="undefined"&&!MAGIC.on) return; const g=currentGenre(),t=elapsed;
    ATMO.dust.forEach(P=>{ if(P.userData.wg!==g||!P.visible) return; const a=P.geometry.attributes.position,B=P.geometry.userData.base; for(let i=0;i<a.count;i++){ const s=i*1.7; a.array[i*3]=B[i*3]+Math.sin(t*.21+s)*.05; a.array[i*3+1]=B[i*3+1]+((t*.03+s*.13)%1-.5)*.12; a.array[i*3+2]=B[i*3+2]+Math.cos(t*.17+s)*.05; } a.needsUpdate=true; }); }; }

/* v47: real doors. Each room has an arched door in three of its wall bays, one to each other room, lit in that room's colour.
   Changing rooms turns you to the door, walks you to it as the leaves swing open and the next room's light spills out,
   then you arrive just inside the next room's door as it closes behind you. */
const DOORS={bays:[45,-45,-135],list:[],R:4.02,busy:false,ray:new THREE.Raycaster(),down:null};
function doorBays(){ const others=HALL.order.filter(r=>r!==DIM&&ROOMS[r]); return others.map((r,i)=>({r,deg:DOORS.bays[i]})); }
function doorBayFor(r){ const b=doorBays().find(x=>x.r===r); return b?b.deg:45; }
function doorDir(deg){ const a=deg*Math.PI/180; return new THREE.Vector3(-Math.sin(a),0,-Math.cos(a)); }
function doorsBuild(){ if(!has3D) return; const wood=mstd("#3b2312",{roughness:.55}),brass=mstd("#c9a24a",{metalness:.85,roughness:.3});
  doorBays().forEach(({r,deg})=>{ const R0=ROOMS[r],col=HALL.col[r],grp=new THREE.Group(),dir=doorDir(deg); grp.position.copy(dir.clone().multiplyScalar(DOORS.R)); grp.lookAt(0,0,0);
    const W=1.25,Hd=2.15,ar=W/2,FT=.14;
    // frame: arched architrave
    const outer=new THREE.Shape(); outer.moveTo(-W/2-FT,0); outer.lineTo(-W/2-FT,Hd); outer.absarc(0,Hd,ar+FT,Math.PI,0,true); outer.lineTo(W/2+FT,0); outer.lineTo(-W/2-FT,0);
    const hole=new THREE.Path(); hole.moveTo(-W/2,0); hole.lineTo(W/2,0); hole.lineTo(W/2,Hd); hole.absarc(0,Hd,ar,0,Math.PI,false); hole.lineTo(-W/2,0); outer.holes.push(hole);
    const fr=new THREE.Mesh(new THREE.ExtrudeGeometry(outer,{depth:.12,bevelEnabled:true,bevelSize:.015,bevelThickness:.015,bevelSegments:2,curveSegments:24}),brass); fr.position.z=-.06; grp.add(fr);
    // the light beyond the doorway
    const glowTex=canvasTex(128,256,(g,w,h)=>{ const q=g.createLinearGradient(0,h,0,0); q.addColorStop(0,"#fff6e0"); q.addColorStop(.5,col); q.addColorStop(1,"#1a1008"); g.fillStyle=q; g.fillRect(0,0,w,h); const v=g.createRadialGradient(w/2,h*.6,4,w/2,h*.6,w); v.addColorStop(0,"rgba(255,255,255,.5)"); v.addColorStop(1,"rgba(255,255,255,0)"); g.fillStyle=v; g.fillRect(0,0,w,h); });
    const lightShape=new THREE.Shape(); lightShape.moveTo(-W/2,0); lightShape.lineTo(W/2,0); lightShape.lineTo(W/2,Hd); lightShape.absarc(0,Hd,ar,0,Math.PI,false); lightShape.lineTo(-W/2,0);
    const lg=new THREE.ShapeGeometry(lightShape,24); { const p=lg.attributes.position,uv=lg.attributes.uv; for(let i=0;i<p.count;i++) uv.setXY(i,(p.getX(i)+W/2)/W,p.getY(i)/(Hd+ar)); }
    const lightM=new THREE.MeshBasicMaterial({map:glowTex,transparent:true,opacity:.35}); const lm=new THREE.Mesh(lg,lightM); lm.position.z=-.08; grp.add(lm);
    // fanlight with the room's name, fixed above the leaves
    const fan=canvasTex(512,256,(g,w,h)=>{ g.fillStyle="#120a05"; g.fillRect(0,0,w,h); g.strokeStyle="#c9a24a"; g.lineWidth=6; for(let i=0;i<9;i++){ const a=Math.PI+i*Math.PI/8; g.beginPath(); g.moveTo(w/2,h); g.lineTo(w/2+Math.cos(a)*w/2,h+Math.sin(a)*h); g.stroke(); }
      g.fillStyle=col; g.globalAlpha=.25; g.fillRect(0,0,w,h); g.globalAlpha=1; g.textAlign="center"; g.textBaseline="middle"; g.font="72px system-ui,sans-serif"; g.fillStyle="#fff"; g.fillText(R0.icon,w/2,h*.48); g.font=`700 34px ${F_DISPLAY}`; g.fillStyle="#ffe9b8"; g.fillText(R0.name.replace(/^The /,""),w/2,h*.85); });
    const fanShape=new THREE.Shape(); fanShape.moveTo(-ar,Hd); fanShape.absarc(0,Hd,ar,Math.PI,0,true); fanShape.lineTo(-ar,Hd); const fg=new THREE.ShapeGeometry(fanShape,24); { const p=fg.attributes.position,uv=fg.attributes.uv; for(let i=0;i<p.count;i++) uv.setXY(i,(p.getX(i)+ar)/W,(p.getY(i)-Hd)/ar); }
    const fm=new THREE.Mesh(fg,new THREE.MeshBasicMaterial({map:fan})); fm.position.z=.005; grp.add(fm);
    // two leaves on hinges, panelled, with brass handles
    const leafTex=canvasTex(128,256,(g,w,h)=>{ g.fillStyle="#4a2c14"; g.fillRect(0,0,w,h); for(let i=0;i<60;i++){ g.fillStyle=`rgba(0,0,0,${Math.random()*.12})`; g.fillRect(Math.random()*w,0,2,h); } g.strokeStyle="#2a170a"; g.lineWidth=5; g.strokeRect(16,18,w-32,h*.42); g.strokeRect(16,h*.52,w-32,h*.42); g.strokeStyle="#c9a24a"; g.lineWidth=1.5; g.strokeRect(22,24,w-44,h*.42-12); g.strokeRect(22,h*.52+6,w-44,h*.42-12); });
    const leaves=[-1,1].map(s=>{ const hinge=new THREE.Group(); hinge.position.set(s*W/2,0,0); grp.add(hinge); const lf=new THREE.Mesh(new THREE.BoxGeometry(W/2-.01,Hd,.05),[wood,wood,wood,wood,new THREE.MeshStandardMaterial({map:leafTex,roughness:.6}),wood]); lf.position.set(-s*(W/4),Hd/2,0); hinge.add(lf);
      const kn=new THREE.Mesh(new THREE.SphereGeometry(.028,12,8),brass); kn.position.set(-s*(W/2-.07),Hd*.48,.04); hinge.add(kn); hinge.userData.s=s; return hinge; });
    // a pool of the room's light on the floor
    const pool=new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.2),new THREE.MeshBasicMaterial({map:typeof GOLD_GLOW_TEX==="function"?GOLD_GLOW_TEX():null,color:col,transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false})); pool.rotation.x=-Math.PI/2; pool.position.set(0,.015,.8); grp.add(pool);
    const hit=new THREE.Mesh(new THREE.PlaneGeometry(W+.3,Hd+ar+.2),new THREE.MeshBasicMaterial({visible:false})); hit.position.set(0,(Hd+ar)/2,.05); grp.add(hit);
    scene.add(grp); const D0={r,deg,grp,leaves,lightM,pool,hit,open:0}; hit.userData.door=D0; DOORS.list.push(D0); }); }
function doorSetOpen(D0,k){ D0.open=k; D0.leaves.forEach(h=>{ h.rotation.y=h.userData.s*-1.75*k; }); D0.lightM.opacity=.35+.65*k; D0.pool.material.opacity=.12+.5*k; }
function doorSound(kind){ try{ const c=AMB.ctx; if(!c) return; const t=c.currentTime,out=c.createGain(); out.gain.value=.5; out.connect(c.destination);
    if(kind==="open"){ const s=c.createBufferSource(); s.buffer=AMB.noise; const f=c.createBiquadFilter(); f.type="bandpass"; f.Q.value=9; f.frequency.setValueAtTime(260,t); f.frequency.exponentialRampToValueAtTime(820,t+1.1); const g=c.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.18,t+.15); g.gain.linearRampToValueAtTime(0,t+1.2); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t+1.3);
      const k=c.createBufferSource(); k.buffer=AMB.noise; const hf=c.createBiquadFilter(); hf.type="highpass"; hf.frequency.value=2500; const kg=c.createGain(); kg.gain.setValueAtTime(.25,t); kg.gain.exponentialRampToValueAtTime(.001,t+.04); k.connect(hf); hf.connect(kg); kg.connect(out); k.start(t); k.stop(t+.06); }
    else { const o=c.createOscillator(); o.frequency.setValueAtTime(90,t); o.frequency.exponentialRampToValueAtTime(45,t+.25); const g=c.createGain(); g.gain.setValueAtTime(.35,t); g.gain.exponentialRampToValueAtTime(.001,t+.35); o.connect(g); g.connect(out); o.start(t); o.stop(t+.4); } }catch(e){} }
function doorDark(r){ const c=new THREE.Color(HALL.col[r]||"#ffb35a").lerp(new THREE.Color("#0b0705"),.82); return "#"+c.getHexString(); }
async function doorWalk(r){ if(DOORS.busy||!ROOMS[r]||r===DIM) return; const D0=DOORS.list.find(d=>d.r===r);
  if(!has3D||!D0||reduceMotion){ store.set("reading-room-dimension",r); location.reload(); return; }
  DOORS.busy=true; try{ closeRooms(); }catch(e){} try{ if(!readerEl.hidden&&typeof putBack==="function") await putBack(); }catch(e){}
  try{ if(cam.mode==="shelf") await stepBack(); }catch(e){} ZOOM.z=1; let n=0; while(cam.moving&&n++<60) await new Promise(res=>setTimeout(res,50));
  const yaw=D0.deg*Math.PI/180,dir=doorDir(D0.deg),facing=Math.abs(angleDiff(view.yaw,yaw))<.6;
  store.set("reading-room-dimension",r); let musOn=false; try{ musOn=!!(Music&&Music.on); }catch(e){} try{ sessionStorage.setItem("rotunda-arrive",JSON.stringify({r,from:DIM,dark:doorDark(r),c:HALL.col[r],icon:ROOMS[r].icon,amb:!!AMB.on,music:musOn})); }catch(e){}
  try{ if(AMB.ctx&&AMB.on) AMB.g.gain.setTargetAtTime(0,AMB.ctx.currentTime,.5); }catch(e){} doorSound("open");
  const ov=document.createElement("div"); ov.id="doorVeil"; ov.style.setProperty("--dc",HALL.col[r]); ov.style.setProperty("--dd",doorDark(r)); ov.innerHTML=`<div class="dv-arch"><span aria-hidden="true">${ROOMS[r].icon}</span></div>`; document.body.appendChild(ov);
  ov.style.setProperty("--p","0%");
  if(facing){ camTo(dir.clone().multiplyScalar(DOORS.R-1.4).setY(CAM_H),view.yaw,view.pitch,1100); tween(700,k=>doorSetOpen(D0,1-Math.pow(1-k,3))); await new Promise(res=>setTimeout(res,300)); }
  else { const f=fwd(view.yaw); camTo(camera.position.clone().addScaledVector(f,.4),view.yaw,view.pitch,900); }
  requestAnimationFrame(()=>{ ov.classList.add("on"); ov.style.setProperty("--p","35%"); }); await new Promise(res=>setTimeout(res,520)); location.reload(); }
function doorsUI(){ canvasEl.addEventListener("pointerdown",e=>{ DOORS.down={x:e.clientX,y:e.clientY}; },true);
  canvasEl.addEventListener("pointerup",e=>{ const d=DOORS.down; DOORS.down=null; if(!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)>6||!DOORS.list.length||DOORS.busy||bookState!=="walk"||cam.moving) return;
    const r=canvasEl.getBoundingClientRect(),v=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1); DOORS.ray.setFromCamera(v,camera);
    const hit=DOORS.ray.intersectObjects(DOORS.list.map(x=>x.hit),false)[0]; if(!hit) return; const cHit=DOORS.ray.intersectObjects(GENRES.map(g=>cases[g].hit),false)[0]; if(cHit&&cHit.distance<hit.distance) return;
    e.stopImmediatePropagation(); doorWalk(hit.object.userData.door.r); },true);
  canvasEl.addEventListener("pointermove",e=>{ if(!DOORS.list.length||e.pointerType!=="mouse"||cam.moving) return; const r=canvasEl.getBoundingClientRect(),v=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1); DOORS.ray.setFromCamera(v,camera);
    const on=!!DOORS.ray.intersectObjects(DOORS.list.map(x=>x.hit),false)[0]; canvasEl.classList.toggle("door-hover",on); }); }
function doorArrive(){ let a=null; try{ a=JSON.parse(sessionStorage.getItem("rotunda-arrive")||"null"); sessionStorage.removeItem("rotunda-arrive"); }catch(e){} if(!a||a.r!==DIM) return;
  let ov=document.getElementById("doorVeil"); if(!ov){ ov=document.createElement("div"); ov.id="doorVeil"; ov.className="on still"; ov.style.setProperty("--dc",HALL.col[DIM]); ov.style.setProperty("--dd",a.dark||"#0b0705"); ov.innerHTML=`<div class="dv-arch"><span aria-hidden="true">${ROOMS[DIM].icon}</span></div>`; document.body.appendChild(ov); }
  ov.style.setProperty("--p","100%");
  try{ const l=document.getElementById("loading"); if(l) l.textContent=""; }catch(e){}
  const ld=document.getElementById("loading"); let n=0; const go=async()=>{ document.documentElement.style.background="";
    if(has3D&&cam.mode==="hub"){ const y=view.yaw,home=hubPos(y); camera.position.copy(home.clone().addScaledVector(fwd(y),-.6)); cam.moving=true;
      requestAnimationFrame(()=>{ ov.classList.remove("on"); ov.classList.add("out"); setTimeout(()=>ov.remove(),1400); }); setTimeout(()=>doorSound("close"),200);
      cam.moving=false; doorSoundBack(a); await camTo(home,y,view.pitch,1300); renderDock(); }
    else { ov.classList.remove("on"); ov.classList.add("out"); setTimeout(()=>ov.remove(),1400); doorSoundBack(a); } };
  const wait=()=>{ if((ld&&ld.classList.contains("done"))||n++>150) setTimeout(go,180); else setTimeout(wait,60); }; wait(); }
if(!reduceMotion){ goRoom=function(r){ try{ doorWalk(r); }catch(e){ store.set("reading-room-dimension",r); location.reload(); } }; hallWalk=function(r){ if(r===DIM){ hallClose(); return; } hallClose(); setTimeout(()=>doorWalk(r),320); }; hallArrive=function(){}; }

/* v50: the doorway fills with light as the next room builds, the wait is shorter, and room sounds and music carry on */
function dvP(n){ const v=document.getElementById("doorVeil"); if(v&&window.__arriving) v.style.setProperty("--p",n+"%"); }
dvP(55);
{ const _bs=buildScene; buildScene=function(){ dvP(70); const r=_bs.apply(this,arguments); dvP(90); return r; }; }
function doorSoundBack(a){ if(!a||(!a.amb&&!a.music)) return; const chip=()=>{ if(document.getElementById("soundChip")) return; const c=document.createElement("button"); c.type="button"; c.id="soundChip"; c.className="sound-chip"; c.textContent="🔈 Tap anywhere for sound"; document.body.appendChild(c); };
  try{ if(a.amb&&!AMB.on){ const ab=document.getElementById("ambBtn"); if(ab) ab.click(); } }catch(e){}
  try{ if(a.music&&!Music.on){ musicBtn.click(); } }catch(e){}
  setTimeout(()=>{ const stuck=[AMB.ctx,Music&&Music.ctx].some(c=>c&&c.state!=="running"); if(!stuck) return; chip();
    const go=()=>{ ["pointerdown","keydown","touchend"].forEach(e=>document.removeEventListener(e,go,true)); [AMB.ctx,Music&&Music.ctx].forEach(c=>{ try{ if(c&&c.state!=="running") c.resume(); }catch(e){} }); const el=document.getElementById("soundChip"); if(el){ el.classList.add("gone"); setTimeout(()=>el.remove(),400); } };
    ["pointerdown","keydown","touchend"].forEach(e=>document.addEventListener(e,go,true)); },500); }

/* v51: sharper, richer walls in the Reading Room (a test): the wall behind the bookcase you face is painted at twice the detail
   with lighting, surface texture and soft shadows, built quietly when you first face it. Plus resolution that eases off while you move. */
const HIRES={done:{},on:!(typeof phoneMQ!=="undefined"&&phoneMQ.matches),timer:0};
function relight(k,g0,W,H){ const r=rngFrom("relight-"+k),L=document.createElement("canvas"); L.width=W; L.height=H; const g=L.getContext("2d"); g.save();
  let glowC={ai:"63,216,255",sf:"181,148,255",sci:"255,205,130",lead:"255,214,160"}[k]||"255,220,170";
  if(DIM!=="books"&&RW[DIM]&&RW[DIM][k]){ const c=new THREE.Color(RW[DIM][k].light); glowC=[c.r,c.g,c.b].map(v=>Math.round(v*255)).join(","); }
  const fx=DIM==="books"?k:({"music:ai":"velvet","music:sf":"haze","music:sci":"plaster","music:lead":"grain","screen:ai":"velvet","screen:sf":"haze","screen:sci":"scan","screen:lead":"scan","games:ai":"brushed","games:sf":"haze","games:sci":"grain","games:lead":"scan"})[DIM+":"+k];
  // light from the bookcase in the middle, falling away to the edges
  let q=g.createRadialGradient(W/2,H*.55,H*.1,W/2,H*.55,W*.62); q.addColorStop(0,`rgba(${glowC},.14)`); q.addColorStop(.6,`rgba(${glowC},.04)`); q.addColorStop(1,"rgba(0,0,0,.12)"); g.fillStyle=q; g.fillRect(0,0,W,H);
  // ceiling and floor fall into shade
  q=g.createLinearGradient(0,0,0,H); q.addColorStop(0,"rgba(0,0,0,.42)"); q.addColorStop(.14,"rgba(0,0,0,0)"); q.addColorStop(.8,"rgba(0,0,0,0)"); q.addColorStop(1,"rgba(0,0,0,.45)"); g.fillStyle=q; g.fillRect(0,0,W,H);
  if(fx==="ai"||fx==="scan"){ g.fillStyle="rgba(0,0,0,.07)"; for(let y=0;y<H;y+=4) g.fillRect(0,y,W,1);
    for(let i=0;i<9;i++){ const x=r()*W; q=g.createLinearGradient(x,0,x+160,H); q.addColorStop(0,"rgba(150,230,255,0)"); q.addColorStop(.5,"rgba(150,230,255,.05)"); q.addColorStop(1,"rgba(150,230,255,0)"); g.fillStyle=q; g.beginPath(); g.moveTo(x,0); g.lineTo(x+60,0); g.lineTo(x+220,H); g.lineTo(x+160,H); g.fill(); } }
  else if(fx==="sf"||fx==="brushed"){ for(let i=0;i<900;i++){ g.fillStyle=`rgba(255,255,255,${.01+r()*.02})`; g.fillRect(r()*W,r()*H,40+r()*160,1); }
    g.fillStyle="rgba(0,0,0,.35)"; for(let x=0;x<W;x+=256) for(let y=24;y<H;y+=100){ g.beginPath(); g.arc(x+12,y,3,0,7); g.fill(); g.fillStyle="rgba(220,210,255,.25)"; g.beginPath(); g.arc(x+11,y-1,1.4,0,7); g.fill(); g.fillStyle="rgba(0,0,0,.35)"; } }
  else if(fx==="sci"||fx==="grain"){ g.strokeStyle="rgba(40,20,5,.12)"; g.lineWidth=1.5; for(let i=0;i<160;i++){ const x=r()*W; g.beginPath(); g.moveTo(x,0); for(let y=0;y<=H;y+=30) g.lineTo(x+Math.sin(y*.012+i)*6+r()*2,y); g.stroke(); }
    [88*2,646*2].forEach(y=>{ q=g.createLinearGradient(0,y-12,0,y+12); q.addColorStop(0,"rgba(255,240,200,0)"); q.addColorStop(.5,"rgba(255,240,200,.35)"); q.addColorStop(1,"rgba(255,240,200,0)"); g.fillStyle=q; g.fillRect(0,y-12,W,24); }); }
  else if(fx==="velvet"){ for(let x=0;x<W;x+=3){ g.fillStyle=`rgba(0,0,0,${.04+.05*Math.abs(Math.sin(x*.05))})`; g.fillRect(x,0,1,H); } q=g.createLinearGradient(0,0,W,0); for(let i=0;i<=10;i++) q.addColorStop(i/10,`rgba(255,220,170,${i%2?.06:0})`); g.fillStyle=q; g.fillRect(0,0,W,H); }
  else if(fx==="plaster"){ for(let i=0;i<260;i++){ const x=r()*W,y=r()*H,rad=20+r()*70; q=g.createRadialGradient(x,y,1,x,y,rad); q.addColorStop(0,`rgba(${r()<.5?"0,0,0":"255,240,220"},.07)`); q.addColorStop(1,"rgba(0,0,0,0)"); g.fillStyle=q; g.fillRect(x-rad,y-rad,rad*2,rad*2); } }
  else if(fx==="haze"){ q=g.createLinearGradient(0,H*.45,0,H*.75); q.addColorStop(0,`rgba(${glowC},0)`); q.addColorStop(.5,`rgba(${glowC},.10)`); q.addColorStop(1,`rgba(${glowC},0)`); g.fillStyle=q; g.fillRect(0,H*.45,W,H*.3); }
  else if(fx==="lead"){ g.strokeStyle="rgba(0,0,0,.18)"; g.lineWidth=2; for(let y=1040;y<H;y+=44){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); } for(let i=0;i<120;i++){ g.strokeStyle="rgba(60,30,10,.10)"; const y=1040+r()*(H-1040); g.beginPath(); g.moveTo(r()*W,y); g.lineTo(r()*W,y+r()*4); g.stroke(); }
    q=g.createLinearGradient(0,1030,0,1050); q.addColorStop(0,"rgba(255,236,190,0)"); q.addColorStop(.5,"rgba(255,236,190,.4)"); q.addColorStop(1,"rgba(255,236,190,0)"); g.fillStyle=q; g.fillRect(0,1028,W,24); }
  // soft shade under the top trim and above the skirting
  q=g.createLinearGradient(0,H*.1,0,H*.18); q.addColorStop(0,"rgba(0,0,0,.25)"); q.addColorStop(1,"rgba(0,0,0,0)"); g.fillStyle=q; g.fillRect(0,H*.1,W,H*.08);
  g.restore(); // fade every effect out towards the panel's edges, so it meets the neighbouring walls without a seam
  g.globalCompositeOperation="destination-in"; q=g.createLinearGradient(0,0,W,0); q.addColorStop(0,"rgba(0,0,0,0)"); q.addColorStop(.14,"rgba(0,0,0,1)"); q.addColorStop(.86,"rgba(0,0,0,1)"); q.addColorStop(1,"rgba(0,0,0,0)"); g.fillStyle=q; g.fillRect(0,0,W,H);
  g0.save(); g0.globalCompositeOperation="source-atop"; g0.drawImage(L,0,0); g0.restore(); }
function hiresBuild(k){ if(!HIRES.on||HIRES.done[k]||!WORLD.parts) return; const base=WORLD.parts.find(m=>m.userData.wg===k&&m.material&&m.material.uniforms&&m.material.uniforms.home); if(!base) return; HIRES.done[k]=true;
  const t=canvasTex(2048,1800,(g,W,H)=>{ g.save(); g.scale(2,2); try{ worldPaint(k,g,1024,900); }catch(e){ console.warn("hires",e); } g.restore(); try{ relight(k,g,W,H); }catch(e){ console.warn("relight",e); } });
  t.generateMipmaps=false; t.minFilter=THREE.LinearFilter; t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  t.onUpdate=()=>{ t.onUpdate=null; setTimeout(()=>{ try{ t.image.width=1; t.image.height=1; }catch(e){} },0); };
  const u=Object.assign({},base.material.uniforms,{tex:{value:t},hiq:{value:base.material.uniforms.home.value},skipq:{value:-1},alpha:{value:base.material.uniforms.alpha.value}});
  const mat=base.material.clone(); mat.uniforms=u; const seg=new THREE.Mesh(base.geometry,mat); seg.position.copy(base.position); seg.scale.setScalar(.998); seg.scale.y=1; seg.renderOrder=base.renderOrder+.5; seg.userData.wg=k; seg.visible=base.visible; scene.add(seg); WORLD.parts.push(seg); base.material.uniforms.skipq.value=base.material.uniforms.home.value;
  HIRES.list=HIRES.list||[]; HIRES.list.push({k,seg,base,t});
  while(HIRES.list.length>2){ const o=HIRES.list.shift(); scene.remove(o.seg); WORLD.parts=WORLD.parts.filter(m=>m!==o.seg); o.seg.material.dispose(); o.t.dispose(); o.base.material.uniforms.skipq.value=-1; HIRES.done[o.k]=false; } }
{ const _u6=update; update=function(dt){ _u6(dt); if(!HIRES.on||!WORLD.on) return; const g=currentGenre(); if(HIRES.done[g]) return; if(cam.moving){ HIRES.timer=0; return; } HIRES.timer+=dt; if(HIRES.timer>.6){ HIRES.timer=0; try{ hiresBuild(g); }catch(e){ console.warn(e); HIRES.done[g]=true; } } }; }
/* resolution that eases off while you move, and comes back to full sharpness when you stop */
const DYNRES={full:0,low:0,state:"full",still:0};
{ const _u7=update; update=function(dt){ _u7(dt); if(!has3D||!renderer) return; if(!DYNRES.full){ DYNRES.full=Math.min(window.devicePixelRatio||1,2); DYNRES.low=Math.max(1,DYNRES.full*.7); }
    const moving=cam.moving||(drag&&drag.moved)||(ZOOM&&ZOOM.pts&&ZOOM.pts.size>1)||(typeof sorting!=="undefined"&&sorting>0);
    DYNRES.ft=(DYNRES.ft||.016)*.85+Math.min(dt,.1)*.15; if(moving){ DYNRES.still=0; if(DYNRES.state!=="low"&&DYNRES.full>DYNRES.low&&DYNRES.ft>.026){ DYNRES.state="low"; renderer.setPixelRatio(DYNRES.low); resize(); } }
    else if(DYNRES.state==="low"){ DYNRES.still+=dt; if(DYNRES.still>.4){ DYNRES.state="full"; renderer.setPixelRatio(DYNRES.full); resize(); } } }; }

/* v53: Phase 1. A calmer screen, one clear focus, safer saves, smoother resolution. */
const TODAY_ISO=()=>{ const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
/* saves that fail are no longer silent */
let SAVEWARN=0; store.set=function(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){ if(!SAVEWARN){ SAVEWARN=1; try{ toast("A change couldn't be saved: this browser's storage is full or blocked. Use ⋯ More → Copy backup to keep a copy."); }catch(_){} } } };
function backupCopy(){ const o={}; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(/^(reading-room|rotunda)/.test(k)) o[k]=localStorage.getItem(k); } }catch(e){}
  const txt=JSON.stringify({rotundaBackup:1,at:new Date().toISOString(),data:o});
  const fallback=()=>{ const d=document.createElement("div"); d.className="backup-pop plate"; d.innerHTML=`<p>Select all and copy this backup somewhere safe:</p><textarea readonly></textarea><button type="button" class="tool-btn">Close</button>`; d.querySelector("textarea").value=txt; document.body.appendChild(d); const ta=d.querySelector("textarea"); ta.focus(); ta.select(); d.querySelector("button").onclick=()=>d.remove(); };
  try{ navigator.clipboard.writeText(txt).then(()=>toast("Backup copied. Paste it into a note to keep it safe."),fallback); }catch(e){ fallback(); } }
/* five tools on show, the rest behind ⋯ More (desktop and iPad; the phone keeps its own menu) */
function moreMenu(){ const tools=document.querySelector(".tools"); if(!tools||document.getElementById("moreBtn")) return;
  const keep=["openLib","talkBtn","openCat","musicBtn","ambBtn"],move=["dimBtn","worldBtn","magicBtn","holoBtn","surprise","openAdd","openNb","openList"];
  const btn=document.createElement("button"); btn.type="button"; btn.id="moreBtn"; btn.className="tool-btn"; btn.textContent="⋯ More"; btn.setAttribute("aria-expanded","false"); btn.setAttribute("aria-haspopup","true");
  const pop=document.createElement("div"); pop.id="morePop"; pop.className="more-pop plate"; pop.hidden=true; pop.setAttribute("role","menu");
  move.forEach(id=>{ const el=document.getElementById(id); if(el&&tools.contains(el)) pop.appendChild(el); });
  const bk=document.createElement("button"); bk.type="button"; bk.className="tool-btn"; bk.textContent="⤓ Copy backup"; bk.title="Copy your golden items, notes, lists and settings so nothing is lost"; bk.onclick=()=>{ backupCopy(); close(); }; pop.appendChild(bk);
  tools.append(btn,pop); tools.style.position="relative";
  /* on a phone the menu sits inline in the sheet and stays shown, so its Atrium entry is always the way back (REQ-171) */
  const close=()=>{ if(pop.classList.contains("inline")) return; pop.hidden=true; btn.setAttribute("aria-expanded","false"); };
  btn.onclick=e=>{ e.stopPropagation(); pop.hidden=!pop.hidden; btn.setAttribute("aria-expanded",String(!pop.hidden)); };
  pop.addEventListener("click",e=>{ if(e.target.closest("button")&&e.target!==bk) setTimeout(close,60); });
  document.addEventListener("pointerdown",e=>{ if(!pop.hidden&&!pop.contains(e.target)&&e.target!==btn) close(); },true);
  window.addEventListener("keydown",e=>{ if(e.key==="Escape"&&!pop.hidden){ close(); btn.focus(); } });
  // the phone's sheet shows everything, so put the buttons back in line there
  const sync=()=>{ const ph=typeof phoneMQ!=="undefined"&&phoneMQ.matches; btn.hidden=ph; if(ph){ pop.hidden=false; pop.classList.add("inline"); } else { pop.classList.remove("inline"); if(!pop.classList.contains("was")) pop.hidden=true; } };
  sync(); try{ phoneMQ.addEventListener("change",sync); }catch(e){} }
/* the Curator: one presence. No "quiet" chip while she talks, and her words move aside when an item is open */
/* flying books rest while you are browsing and return when the room is idle */
const FLY={last:performance.now()}; ["pointerdown","keydown","wheel","touchstart"].forEach(ev=>window.addEventListener(ev,()=>{ FLY.last=performance.now(); },{passive:true}));
/* stage lighting: a warm glow behind the bookcase you face */
const STAGE={halos:[]};
function stageBuild(){ if(!has3D) return; const tex=canvasTex(256,256,(g,W,H)=>{ const q=g.createRadialGradient(W/2,H/2,W*.18,W/2,H/2,W/2); q.addColorStop(0,"rgba(255,214,150,.9)"); q.addColorStop(.55,"rgba(255,190,110,.35)"); q.addColorStop(1,"rgba(255,170,90,0)"); g.fillStyle=q; g.fillRect(0,0,W,H); });
  GENRES.forEach(g=>{ const c=cases[g]; if(!c) return; const bb=new THREE.Box3().setFromObject(c.grp),h=Math.max(2.5,bb.max.y-bb.min.y);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(CASE_W+1.6,h+1.0),new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
    m.position.set(0,h/2,-D/2-.04); m.renderOrder=-1; c.grp.add(m); STAGE.halos.push({g,m}); }); }
{ const _u8=update; update=function(dt){ _u8(dt); const now=performance.now();
    try{ const wk=document.getElementById("holoWake"); if(wk) wk.style.visibility=(HOLO.speaking||now<HOLO.simUntil)?"hidden":""; }catch(e){}
    try{ document.body.classList.toggle("reader-open",!readerEl.hidden); }catch(e){}
    try{ if(MAGIC.on){ const idle=now-FLY.last>25000&&cam.mode==="hub"; MAGIC.flyers.forEach((f,i)=>{ const want=idle&&(MAGIC.level>1||i<2); if(f.root.visible!==want) f.root.visible=want; }); } }catch(e){}
    if(STAGE.halos.length){ const g=currentGenre(),on=WORLD.on?1:.55; STAGE.halos.forEach(o=>{ const want=(o.g===g?.5:0)*on; o.m.material.opacity+=(want-o.m.material.opacity)*Math.min(1,dt*3); }); } }; }


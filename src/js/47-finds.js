/* =====================================================================
   New for you (31 Dec 2026, REQ-210 to REQ-220). The panel behind the Curator's button: at most five finds for this room,
   each with Keep, Later and Not for me. The rules are in 05c-finds.js. Nothing here joins the collection until Keep.
   Keep: a weekly book is saved as a kept record (state/keep_<id>, chosen) and shelved; a finds/{id} document becomes the
   addition with the same id. Later: state/finds {later:{id:{until,at,t,a,dim}}}, newest wins. Not for me: the rooms' own TASTE.dislike.
   ===================================================================== */
const FINDS_LATER_KEY="rotunda-finds-later-v1",FINDS_MINE_KEY="rotunda-finds-"+DIM+"-v1";
const FINDS={docs:{},mine:store.get(FINDS_MINE_KEY,{})||{},later:store.get(FINDS_LATER_KEY,{})||{},ready:false,checked:0,said:null,opener:null,was:""};
const FIND_YOURSELF={books:"Find a book…",music:"Find an album…",screen:"Find a film or series…",games:"Find a game…"};
const findsEmpty="Nothing new to look at. The next look is on Monday.";
/* What is already in this room's collection. Built-in new books the weekly list has replaced are not on a shelf, so they don't count. */
function findsHave(){ return BOOKS.filter(b=>b.source).concat(DIM!=="books"?catByDim(DIM):BOOKS.filter(b=>!b.source).concat(BOOKS_ALL.filter(b=>!b.source&&!weeklyBook(b)),catKept(),catAdditions("books"))); }
function findsNow(){
  const have=findsHave().concat(addList.map(a=>({id:a.id,t:a.t,a:a.a,y:a.y}))),docs=Object.entries(Object.assign({},FINDS.mine,FINDS.docs)).map(([id,d])=>cleanFind(d,id)).filter(Boolean);
  return findsList({dim:DIM,docs,refresh:DIM==="books"?refreshFinds(REFRESH.docs,keepState()):[],have,dislike:TASTE.dislike,hidden:HIDDEN,later:FINDS.later,now:Date.now()}); }
/* ---------- the account ---------- */
function findsPushLater(){ syncPush("state","finds",{later:FINDS.later}); }
/* Before the account has answered, a change is only kept here; it goes up with the first merge. */
function findsSetLater(f,until){ const ids=new Set([f.id]); if(!until) Object.keys(FINDS.later).forEach(id=>{ const x=FINDS.later[id]; if(x&&x.until&&x.dim===f.dim&&sameFind(x,f)) ids.add(id); });
  ids.forEach(id=>{ FINDS.later[id]=laterRecord(until,nextTime(Date.now(),(FINDS.later[id]||{}).at),f); }); store.set(FINDS_LATER_KEY,FINDS.later); if(FINDS.ready) findsPushLater(); }
function findsFromAccount(state){
  const M=mergeLater(FINDS.later,(state.finds||{}).later); FINDS.later=M.later; FINDS.ready=true; store.set(FINDS_LATER_KEY,FINDS.later); if(M.push) findsPushLater();
  const s=state["drive-sync"]||{}; FINDS.checked=+s.checked||+s.last||0; findsChanged(); }
/* The finds/ documents. Ones made in this browser (a replacement) are sent up if the account hasn't got them yet. */
function findsWatch(db){ try{ db.collection("finds").onSnapshot(snap=>{ if(snap.metadata.fromCache) return; const r={}; snap.docs.forEach(d=>r[d.id]=d.data()); FINDS.docs=r;
    Object.keys(FINDS.mine).forEach(id=>{ if(r[id]) delete FINDS.mine[id]; else syncPush("finds",id,FINDS.mine[id]); }); store.set(FINDS_MINE_KEY,FINDS.mine); findsChanged(); },e=>console.warn("finds",e&&(e.code||e.message))); }catch(e){ console.warn("finds",e); } }
/* A find made in the room (60-likes-and-later.js: a suggestion in place of something turned down). */
function findsAdd(id,doc){ FINDS.mine[id]=doc; store.set(FINDS_MINE_KEY,FINDS.mine); syncPush("finds",id,doc); findsChanged(); }
/* ---------- the panel ---------- */
const findsDrawer=(()=>{ const d=document.createElement("aside"); d.className="drawer"; d.id="findsDrawer"; d.setAttribute("aria-label","New for you");
  d.innerHTML=`<header><div class="row"><h2>New for you</h2><button type="button" class="icon-btn" data-closedrawer aria-label="Close New for you">×</button></div><p class="fd-sync" id="findsSync" hidden></p></header>
  <div class="fd-said" tabindex="-1"><span id="findsSaid" role="status"></span><button type="button" class="tool-btn" data-fd="undo" hidden>Undo</button></div>
  <div class="list" id="findsBody"></div><footer><button type="button" class="tool-btn" data-fd-find>${FIND_YOURSELF[DIM]}</button><button type="button" class="tool-btn" data-fd-mood>Time and mood</button></footer>`;
  document.body.appendChild(d); return d; })();
function findsRow(f,folded){ const by=[LINK_KINDS[f.kind],f.a,f.y].filter(Boolean).join(" · "),why=findReason(f),b=(k,l,aria)=>`<button type="button" class="tool-btn" data-fd="${k}" data-id="${esc(f.id)}" aria-label="${esc(aria+": "+f.t)}">${l}</button>`;
  return `<li class="fd-row" data-find="${esc(f.id)}"><h3>${esc(f.t)}</h3>${by?`<p class="fd-by">${esc(by)}</p>`:""}${why?`<p class="fd-why">${esc(why)}</p>`:""}
    ${f.url?`<a class="fd-src" href="${esc(safeUrl(f.url))}" target="_blank" rel="noopener noreferrer">Open it <span aria-hidden="true">↗</span></a>`:""}
    ${f.src&&f.src.url!==f.url?`<a class="fd-src" href="${esc(safeUrl(f.src.url))}" target="_blank" rel="noopener noreferrer">Source${f.src.name?": "+esc(f.src.name):""} <span aria-hidden="true">↗</span></a>`:""}
    <div class="fd-acts">${b("keep","Keep","Keep")}${folded?b("back","Bring back","Bring back"):b("later","Later","Later")}${b("no","Not for me","Not for me")}</div></li>`; }
function renderFinds(force){ const body=document.getElementById("findsBody"); if(!body) return;
  const line=inStepLine(FINDS.checked,Date.now()),s=document.getElementById("findsSync"); s.textContent=line; s.hidden=!line;
  const L=findsNow(),S=FINDS.said,open=k=>!!body.querySelector(`[data-fold="${k}"][open]`);
  /* the message has a place of its own that is never redrawn, so a screen reader hears it change */
  const said=document.getElementById("findsSaid"),un=findsDrawer.querySelector('[data-fd="undo"]'),text=S?S.text:""; if(said.textContent!==text) said.textContent=text;
  un.hidden=!(S&&S.undo); un.setAttribute("aria-label",S&&S.undo?"Undo: "+S.text:"Undo");
  const html=`${L.show.length?`<ul class="fd-list">${L.show.map(f=>findsRow(f)).join("")}</ul>`:`<p class="empty">${findsEmpty}</p>`}
    ${L.later.length?`<details class="fd-later" data-fold="later"${open("later")?" open":""}><summary>Set aside for later</summary><ul class="fd-list">${L.later.map(f=>findsRow(f,true)).join("")}</ul></details>`:""}${checksHTML(body.querySelector('[data-fold="checks"]'))}`;
  if(!force&&html===FINDS.was) return; FINDS.was=html;
  /* a change from elsewhere redraws the list: the keyboard stays where it was */
  const a=body.contains(document.activeElement)?document.activeElement:null,at=a&&{id:a.dataset.id,k:a.dataset.fd};
  body.innerHTML=html; if(at&&at.k) findsFocus(`[data-fd="${at.k}"]${at.id?`[data-id="${CSS.escape(at.id)}"]`:""}`); }
function findsFocus(sel){ const el=findsDrawer.querySelector(sel)||findsDrawer.querySelector(".fd-said"); if(el) el.focus({preventScroll:true}); }
let findsTimer; function findsChanged(){ clearTimeout(findsTimer); findsTimer=setTimeout(()=>{ try{ if(findsDrawer.classList.contains("open")) renderFinds(); if(typeof atrShowNew==="function") atrShowNew(); if(typeof TODAY==="object"&&TODAY.fill) TODAY.fill(); if(CONST.open) constChanged(); }catch(e){ console.warn("finds",e); } },50); }
function openFinds(){ FINDS.opener=document.activeElement; FINDS.said=null; renderFinds(true); findsDrawer.querySelector("#findsBody").scrollTop=0; openDrawer(findsDrawer); }
/* Closing gives the keyboard back to whatever opened the panel. */
{ const _cd=closeDrawers; closeDrawers=function(){ const mine=findsDrawer.classList.contains("open")&&findsDrawer.contains(document.activeElement); _cd(); if(!mine) return;
    const o=[FINDS.opener,document.getElementById("phLib"),document.getElementById("openLib")].find(e=>e&&e!==document.body&&document.contains(e)&&e.offsetParent); if(o) o.focus({preventScroll:true}); else document.activeElement.blur(); }; }
/* Keeping something is the newest word on it: an older Not for me, here or on another device, no longer counts. */
function findsClearNo(f){ TASTE.dislike=TASTE.dislike.filter(d=>!(d&&(d.id===f.id||((d.dim||"books")===f.dim&&sameFind(d,f))))); HIDDEN=HIDDEN.filter(id=>id!==f.id); tasteAt[f.id]=nextTime(Date.now(),tasteAt[f.id]); tasteSave(); }
/* A kept find that is later taken off the shelf is not offered again. */
function findsRemoved(id){ if(!FINDS.docs[id]&&!FINDS.mine[id]) return; if(!HIDDEN.includes(id)) HIDDEN.push(id); tasteSave(); }
function findsKeep(f){
  if(f.raw){ const b=sanitizeFresh(f.wing,f.raw,0,f.id),k=KEPT[f.id]||{}; if(!b) return false; findsClearNo(f); keepPut(f.id,Object.assign(keepRecord(b,nextTime(Date.now(),k.at,k.gone)),{chosen:true})); keptAgain(); return true; }
  const w=GENRES.includes(f.w)?f.w:findRoom(DIM).fallback,url=f.url||(f.src?f.src.url:"");
  const a=cleanAdd({id:f.id,kind:f.kind||"book",t:f.t,a:f.a,y:f.y,w,url,note:"Found by the Curator.",hook:f.hook||f.why,syn:f.hook||f.why,why:f.why,by:"librarian",dim:DIM,added:Date.now()});
  if(!a) return false; findsClearNo(f); addSave(a).catch(e=>console.warn("finds keep",e)); return true; }
function findsNotForMe(f){ const was=TASTE.dislike.find(x=>x.id===f.id);
  TASTE.dislike=TASTE.dislike.filter(x=>x.id!==f.id).concat([{id:f.id,t:f.t,a:f.a,y:f.y,w:f.w||findRoom(DIM).fallback,dim:DIM}]); tasteSave();
  return ()=>{ TASTE.dislike=TASTE.dislike.filter(x=>x.id!==f.id).concat(was?[was]:[]); tasteSave(); }; }
findsDrawer.addEventListener("click",e=>{
  if(e.target.closest("[data-closedrawer]")){ closeDrawers(); return; }
  if(e.target.closest("[data-fd-find]")){ renderCatalogue(); openDrawer(catDrawer); setTimeout(()=>document.getElementById("catSearch").focus({preventScroll:true}),320); return; }
  if(e.target.closest("[data-fd-mood]")){ openLibrarian(); return; }
  const t=e.target.closest("[data-fd]"); if(!t||e.detail>1) return; /* a double tap must not act on the row that moves up */
  const k=t.dataset.fd;
  if(k==="undo"){ const S=FINDS.said; FINDS.said=null; if(!S||!S.undo) return; S.undo(); renderFinds(true); findsFocus(`[data-fd="keep"][data-id="${CSS.escape(S.id)}"],[data-check="${CSS.escape(S.id)}"] [data-fd]`); findsChanged(); return; }
  if(k==="ckdrop"||k==="ckleave"){ checksAct(k,t.dataset.id).then(S=>{ FINDS.said=S; renderFinds(true); findsFocus(S?'[data-fd="undo"]':".fd-said"); findsChanged(); }); return; }
  const L=findsNow(),f=L.show.concat(L.later).find(x=>x.id===t.dataset.id); if(!f) { renderFinds(true); return; }
  if(k==="keep"){ FINDS.said={text:findsKeep(f)?`Kept "${f.t}". ${f.kind?"It is on the top shelf.":"It is on your shelves, not started."}`:`"${f.t}" couldn't be kept. Try again.`}; }
  else if(k==="later"){ findsSetLater(f,Date.now()+LATER_DAYS*864e5); FINDS.said={text:`"${f.t}" is set aside for four weeks.`}; }
  else if(k==="back"){ findsSetLater(f,0); FINDS.said={text:`"${f.t}" is back on the list.`}; }
  else if(k==="no"){ FINDS.said={text:`"${f.t}" won't be offered again.`,undo:findsNotForMe(f),id:f.id}; }
  renderFinds(true); findsFocus(k==="no"?`[data-fd="undo"]`:".fd-said"); findsChanged(); });
/* The Curator's button, one tap from any room (the phone bar's button presses this one). */
document.getElementById("openLib").onclick=()=>findsDrawer.classList.contains("open")?closeDrawers():openFinds();

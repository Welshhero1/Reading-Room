
/* =====================================================================
   v21 (15 Nov 2026): add your own books, newsletters, channels, podcasts
   and sites. Saved to your account, shelved in 3D like everything else.
   The librarian can write the description.
   ===================================================================== */
const ADD_KEY="reading-room-additions-v1",ADD_KINDS={book:"Book",substack:"Substack",newsletter:"Newsletter",youtube:"YouTube channel",podcast:"Podcast",site:"Website"};
let addList=[],addDb=null,addMigrated=false;
function ssUrl(u,kind){ try{ const x=new URL(u); if((kind==="substack"||/substack\.com$/.test(x.hostname))&&(x.pathname==="/"||x.pathname==="")){ x.pathname="/archive"; x.search="?sort=new"; } return x.href; }catch(e){ return u; } }
function cleanAdd(a){ if(!a||typeof a!=="object"||!a.id||!a.t) return null; const kind=ADD_KINDS[a.kind]?a.kind:"book"; const url=String(a.url||"").trim(); if(kind!=="book"&&!/^https:\/\//.test(url)) return null;
  const T=(v,n)=>String(v||"").slice(0,n); return {id:T(a.id,40),kind,t:T(a.t,160),a:T(a.a,120),url:url?ssUrl(url,kind):"",yt:/^https:\/\//.test(a.yt||"")?T(a.yt,300):"",w:GENRES.includes(a.w)?a.w:"lead",y:T(a.y,10),note:T(a.note,1200),
    hook:T(a.hook,300),syn:T(a.syn,1500),why:T(a.why,600),best:T(a.best,300),lvl:["Light","Moderate","Demanding"].includes(a.lvl)?a.lvl:"Moderate",len:["Short","Medium","Long"].includes(a.len)?a.len:"Medium",tags:(Array.isArray(a.tags)?a.tags:[]).slice(0,5).map(x=>T(x,30)),by:a.by==="librarian"?"librarian":"you",added:+a.added||Date.now(),dim:["music","screen","games"].includes(a.dim)?a.dim:"books",
    /* provenance for the Curator's finds: the search that found it, and when (only when present, as the account database refuses empty values) */
    ...(a.found&&typeof a.found==="object"&&a.found.q?{found:{q:T(a.found.q,120),at:+a.found.at||0}}:{})}; }
function addToBook(a){ const note=a.note||"Added by you.",lib=a.by==="librarian";
  if(a.kind==="book"){ const k=a.t.indexOf(": "),pal=WINGS[a.w].palette,b={id:"u_"+a.id,mine:true,w:a.w,t:a.t,a:a.a||"Unknown author",y:a.y||"",lvl:a.lvl,len:a.len,tags:a.tags.length?a.tags:["added by you"],url:a.url,
      hook:a.hook||note,syn:a.syn||note,note:a.note||"",why:a.why||"You added this one yourself.",best:a.best||"You.",like:[],_sig:JSON.stringify(a)};
    b.st=k>0?a.t.slice(0,k):a.t; b.sub=k>0?a.t.slice(k+2):""; b.col=pal[(a.id.length*7+a.t.length)%pal.length]; b.pick=900+(a.added%97); b.sur=b.a.split(/,| & | with /)[0].trim().split(" ").pop(); if(lib) b.best+=" (Description written by the librarian.)"; BY_ID[b.id]=b; return b; }
  const b={id:"u_"+a.id,mine:true,source:true,kind:a.kind,w:a.w,rank:40,t:a.t,a:a.a||hostOf(a.url),url:a.url,yt:a.yt,cad:"Added by you",hook:a.hook||note,syn:a.syn||note,why:a.why||(a.note?"Your reason: "+a.note:"You added this source yourself."),best:a.best||"Open it from here.",_sig:JSON.stringify(a)};
  prepSource(b); return b; }
function applyAdditions(){ const want=new Map(addList.filter(a=>(a.dim||"books")===DIM).map(a=>["u_"+a.id,a]));
  for(let i=BOOKS.length-1;i>=0;i--){ const b=BOOKS[i]; if(!b.mine) continue; const a=want.get(b.id); if(!a||JSON.stringify(a)!==b._sig){ BOOKS.splice(i,1); delete BY_ID[b.id]; } }
  addList.forEach(a=>{ if((a.dim||"books")===DIM&&!BY_ID["u_"+a.id]) BOOKS.push(addToBook(a)); });
  updateBrand(); if(catOpen()) renderCatalogue(); renderAddDrawer(); syncAdditions3D(); findsChanged(); }
function syncAdditions3D(){ if(!has3D||!scene||!cases.ai) return; const relink=new Set(),relay=new Set();
  books3d.filter(o=>o.b.mine&&BY_ID[o.b.id]!==o.b&&o!==activeBook).forEach(o=>{ const c=cases[o.caseKey]; if(o.b.source) relink.add(o.caseKey); else { c.books=c.books.filter(x=>x!==o); c.order=c.order.filter(x=>x!==o); relay.add(o.caseKey); } disposeBookObj(o); });
  BOOKS.filter(b=>b.mine&&!books3d.some(o=>o.b===b)).forEach(b=>{ const c=cases[b.w],o=makeBookObj(c,b); if(b.source) relink.add(b.w); else { c.order.push(o); relay.add(b.w); } });
  relink.forEach(g=>sortSpecial(g,"links",cases[g].sp.links.mode,false)); relay.forEach(g=>{ try{ layoutCase(cases[g],false); }catch(e){ console.warn("layout",e); } }); }
/* What the account hasn't confirmed yet: {id:{s:stamp, rm:true when it is a removal}}. It outlives a reload, is laid over every copy
   that comes back from the account, and is sent again until it is saved, so a refused save can never take a title off the shelf (REQ-212). */
const ADD_PEND_KEY="rotunda-additions-pending-v1"; let addPend=store.get(ADD_PEND_KEY,{})||{},addBusy={},addWait=30000,addTimer=null;
function addMark(id,rm){ addPend[id]=Object.assign({s:nextTime(Date.now(),(addPend[id]||{}).s)},rm?{rm:true}:{}); store.set(ADD_PEND_KEY,addPend); }
async function addSend(id){ const p=addPend[id]; if(!addDb||!p||addBusy[id]) return; const a=addList.find(x=>x.id===id); let ok=false; addBusy[id]=true;
  try{ if(p.rm) await addDb.collection("additions").doc(id).delete(); else if(a){ const d=Object.assign({},a); delete d.id; await addDb.collection("additions").doc(id).set(d); } ok=true; }catch(e){ console.warn("additions",id,e&&(e.code||e.message)); }
  addBusy[id]=false;
  if(ok){ if(addPend[id]&&addPend[id].s===p.s){ delete addPend[id]; store.set(ADD_PEND_KEY,addPend); } else return addSend(id); addWait=30000; if(!Object.keys(addPend).length) setAddStatus(""); }
  else { setAddStatus("Your additions can't be saved to your account just now. They're kept in this browser and will be sent again."); clearTimeout(addTimer); addTimer=setTimeout(addFlush,addWait); addWait=Math.min(addWait*2,600000); } }
function addFlush(){ Object.keys(addPend).forEach(addSend); }
window.addEventListener("online",addFlush);
/* The account's list with this browser's unsent changes laid over it. */
function addOver(remote){ return remote.filter(a=>!addPend[a.id]).concat(addList.filter(a=>addPend[a.id]&&!addPend[a.id].rm)); }
async function addSave(a){ addList=addList.filter(x=>x.id!==a.id).concat([a]); store.set(ADD_KEY,addList); addMark(a.id); applyAdditions(); await addSend(a.id); }
async function addRemove(id){ const a=addList.find(x=>x.id===id); addList=addList.filter(x=>x.id!==id); store.set(ADD_KEY,addList); addMark(id,true); findsRemoved(id); leaveList("u_"+id); applyAdditions(); toast(`Removed "${a?a.t:"it"}" from your shelves`); await addSend(id); }
function initAdditions(){ addList=(store.get(ADD_KEY,[])||[]).map(cleanAdd).filter(Boolean); addList.forEach(a=>{ if((a.dim||"books")===DIM&&!BY_ID["u_"+a.id]) BOOKS.push(addToBook(a)); });
  (async()=>{ let db=null; try{ if(window.claude&&typeof window.claude.use==="function") db=await window.claude.use("db"); }catch(e){} if(!db) return; addDb=db;
    try{ db.collection("additions").onSnapshot(snap=>{ if(snap.metadata.fromCache) return; const remote=snap.docs.map(d=>cleanAdd(Object.assign({},d.data(),{id:d.id}))).filter(Boolean);
      if(!addMigrated){ addMigrated=true; const ids=new Set(remote.map(a=>a.id)),local=addList.filter(a=>!ids.has(a.id)); local.forEach(a=>{ if(!addPend[a.id]) addMark(a.id); }); addFlush(); }
      addList=addOver(remote); store.set(ADD_KEY,addList); applyAdditions(); },()=>{ addDb=null; }); }catch(e){ addDb=null; } })(); }
async function addFill(a){ const s=LIB.sample; if(!s) return a;
  const prompt=`Write a short catalogue entry for an item a reader is adding to their personal library. Reply with JSON only, no other text, in this shape:
{"author":"","year":"","hook":"","syn":"","why":"","best":"","lvl":"Light|Moderate|Demanding","len":"Short|Medium|Long","tags":["",""]}
- hook: one sentence on what it is. syn: 2 to 4 sentences on what it covers. why: one or two sentences on why it is worth the reader's time. best: who it suits.
- British English, plain and specific. Only state facts you are confident of. If you do not know this item, say so plainly in syn and base the rest on the reader's note; do not invent authors, dates, chapters or claims. Leave author or year empty if unsure.
- The reader is a technology director and AI lead; their note says why they want it.
Item type: ${ADD_KINDS[a.kind]}. Title: ${a.t}. Author or creator: ${a.a||"(not given)"}. Link: ${a.url||"(none)"}. Bookcase: ${WINGS[a.w].name}. Reader's note: ${a.note||"(none)"}`;
  try{ let r=null; if(typeof s.json==="function") r=await s.json(prompt,{modelTier:"default",cache:false}); else { const t=await s(prompt,{modelTier:"default",cache:false}); r=JSON.parse(String(t.text||"").replace(/^[^{]*/,"").replace(/[^}]*$/,"")); }
    if(r&&typeof r==="object"){ ["hook","syn","why","best","lvl","len"].forEach(k=>{ if(r[k]) a[k]=String(r[k]); }); if(Array.isArray(r.tags)) a.tags=r.tags; if(!a.a&&r.author) a.a=String(r.author); if(!a.y&&r.year) a.y=String(r.year); a.by="librarian"; } }catch(e){ console.warn("fill",e); }
  return cleanAdd(a)||a; }
function setAddStatus(m){ const el=document.getElementById("addStatus"); if(el) el.textContent=m||""; }
function renderAddDrawer(){ const el=document.getElementById("addItems"); if(!el) return; document.getElementById("addCount").textContent=addList.length;
  if(!addList.length){ el.innerHTML=`<p class="empty">Nothing added yet. Anything you add appears on the bookcase you choose: books on the main shelves, everything else on the Links shelf at the top.</p>`; return; }
  el.innerHTML=`<div class="nb-sub">Added by you · ${addList.length}</div>`+addList.slice().sort((x,y)=>y.added-x.added).map(a=>`<div class="nb-item"><b>${esc(a.t)}</b><small>${esc(ADD_KINDS[a.kind])} · ${esc(WINGS[a.w].name)}${a.a?" · "+esc(a.a):""}${a.by==="librarian"?" · described by the librarian":""}</small><div class="row"><button data-addgo="${esc(a.id)}">Show on the shelf</button>${a.url?`<a href="${esc(safeUrl(a.url))}" target="_blank" rel="noopener noreferrer">Open ↗</a>`:""}<button data-addrm="${esc(a.id)}">Remove</button></div></div>`).join(""); }
function addUI(){ const btn=document.createElement("button"); btn.className="tool-btn"; btn.id="openAdd"; btn.type="button"; btn.innerHTML=`＋ Add to shelves <span class="count" id="addCount">0</span>`; document.getElementById("openNb").before(btn);
  const d=document.createElement("aside"); d.className="drawer"; d.id="addDrawer"; d.setAttribute("aria-label","Add to your shelves");
  d.innerHTML=`<header><div class="row"><h2>Add to your shelves</h2><button class="icon-btn" data-closedrawer aria-label="Close">×</button></div><p class="nb-intro">Add a book, Substack, newsletter, YouTube channel, podcast or website. It is saved to your account and shelved on the bookcase you choose.</p></header>
  <div class="list"><form class="nb-form" id="addForm" novalidate>
    <label>What is it<select id="addKind">${Object.keys(ADD_KINDS).map(k=>`<option value="${k}">${ADD_KINDS[k]}</option>`).join("")}</select></label>
    <label>Title<input id="addTitle" type="text" maxlength="160" autocomplete="off" placeholder="e.g. The Director's Notebook"></label>
    <label>Author or creator <span>(optional)</span><input id="addAuthor" type="text" maxlength="120" autocomplete="off"></label>
    <label id="addUrlL">Link<input id="addUrl" type="url" inputmode="url" autocomplete="off" placeholder="https://…"></label>
    <label>YouTube link too <span>(optional, adds a Watch on YouTube button)</span><input id="addYt" type="url" inputmode="url" autocomplete="off" placeholder="https://www.youtube.com/@…"></label>
    <label>Bookcase<select id="addWing"><option value="ai">AI</option><option value="sf">Science Fiction</option><option value="sci">Science</option><option value="lead">Leadership &amp; DevOps</option></select></label>
    <label>Why you're adding it <span>(optional)</span><textarea id="addNote" maxlength="1200" rows="3"></textarea></label>
    <label style="flex-direction:row;align-items:center;gap:8px;font-weight:600"><input id="addFillChk" type="checkbox" checked style="width:auto"> Let the librarian write the description</label>
    <div class="nb-btns"><button type="submit" class="tool-btn primary" id="addSubmit">Add to my shelves</button></div>
  </form><p class="nb-status" id="addStatus" role="status"></p><div id="addItems"></div></div>`;
  document.body.appendChild(d); d.querySelector("[data-closedrawer]").onclick=closeDrawers;

  const kindSel=d.querySelector("#addKind"),urlL=d.querySelector("#addUrlL"); kindSel.onchange=()=>{ urlL.firstChild.textContent=kindSel.value==="book"?"Link (optional)":"Link"; }; kindSel.onchange();
  btn.onclick=()=>{ document.getElementById("addWing").value=has3D&&cases.ai?currentGenre():"lead"; renderAddDrawer(); setAddStatus(""); openDrawer(d); setTimeout(()=>document.getElementById("addTitle").focus({preventScroll:true}),320); };
  d.querySelector("#addForm").onsubmit=async e=>{ e.preventDefault(); const v=id=>document.getElementById(id).value.trim(),kind=v("addKind"),url=v("addUrl"),yt=v("addYt");
    if(!v("addTitle")){ setAddStatus("Give it a title so you can find it on the shelf."); return; }
    if(kind!=="book"&&!/^https:\/\//.test(url)){ setAddStatus("Paste the full link, starting with https://"); return; }
    if(yt&&!/^https:\/\//.test(yt)){ setAddStatus("The YouTube link needs to start with https://"); return; }
    const sub=document.getElementById("addSubmit"); sub.disabled=true;
    let a=cleanAdd({id:"a"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind,t:v("addTitle"),a:v("addAuthor"),url,yt,w:v("addWing"),note:v("addNote"),added:Date.now(),dim:DIM});
    if(document.getElementById("addFillChk").checked&&LIB.sample){ setAddStatus("The librarian is writing it up…"); a=await addFill(a); }
    await addSave(a); sub.disabled=false; d.querySelector("#addForm").reset(); kindSel.onchange(); setAddStatus("");
    toast(`"${a.t}" is now on the ${WINGS[a.w].name} bookcase`); const b=BY_ID["u_"+a.id]; if(b){ closeDrawers(); setTimeout(()=>visitBook(b),400); } };
  d.querySelector("#addItems").addEventListener("click",e=>{ const g=e.target.closest("[data-addgo]"); if(g){ const b=BY_ID["u_"+g.dataset.addgo]; if(b){ closeDrawers(); visitBook(b); } return; }
    const r=e.target.closest("[data-addrm]"); if(r){ if(!r.classList.contains("armed")){ r.classList.add("armed"); r.textContent="Tap again to remove"; return; } addRemove(r.dataset.addrm); } });
  renderAddDrawer(); }


/* ---------- v23: phone layout. A slim bar with Librarian and Menu buttons; everything else in a sheet ---------- */
const phoneMQ=window.matchMedia("(max-width:760px),(max-height:500px)");
function phoneUI(){ const hud=document.querySelector(".hud-top"),tools=document.querySelector(".tools"); if(!hud||!tools) return;
  const bar=document.createElement("div"); bar.className="phone-bar"; bar.innerHTML=`<button type="button" id="phLib" aria-label="New for you">🦉</button><button type="button" id="phMenu" aria-label="Menu" aria-expanded="false">☰ Menu</button>`; hud.appendChild(bar);
  const scrim=document.createElement("div"); scrim.className="menu-scrim"; document.body.appendChild(scrim);
  const setMenu=on=>{ document.body.classList.toggle("menu-open",on); document.getElementById("phMenu").setAttribute("aria-expanded",String(on)); document.getElementById("phMenu").textContent=on?"✕ Close":"☰ Menu"; };
  document.getElementById("phMenu").onclick=()=>setMenu(!document.body.classList.contains("menu-open"));
  document.getElementById("phLib").onclick=()=>{ setMenu(false); document.getElementById("openLib").click(); };
  scrim.onclick=()=>setMenu(false);
  tools.addEventListener("click",e=>{ const b=e.target.closest(".tool-btn"); if(b&&phoneMQ.matches&&!/musicBtn|ambBtn|magicBtn|worldBtn|holoBtn/.test(b.id)) setMenu(false); });
  // the time and weather chips move into the sheet on a phone
  const dc=document.getElementById("dayChip"),row=dc&&dc.parentNode,home=row&&row.parentNode,next=row&&row.nextSibling;
  const place=()=>{ if(!row) return; if(phoneMQ.matches){ row.classList.add("chip-row"); tools.prepend(row); } else { row.classList.remove("chip-row"); home.insertBefore(row,next); setMenu(false); } };
  place(); try{ phoneMQ.addEventListener("change",place); }catch(e){ phoneMQ.addListener(place); } }

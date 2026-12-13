/* =====================================================================
   Threads (13 Dec 2026, REQ-150 to REQ-159). Four things on one string: one book, one album, one film or series and
   one game from the owner's own catalogue, with the Curator's note on why they belong together. The rules are in
   08c-threads-rules.js. This file is the place (registered with placeRegister), the viewer, "Thread this" and saving.
   Saved as one small document, state/threads {list, upd}, with a copy in browser storage. Making, opening and
   reading threads never changes the journey or the shelves.
   ===================================================================== */
const TH_KEY="rotunda-threads-v1";
const TH_ROOM_COL={books:"var(--room-books,#ff8a5c)",music:"var(--room-music,#3fd0c0)",screen:"var(--room-screen,#b08cff)",games:"var(--room-games,#7fd87a)"};
const TH=(()=>{ const s=store.get(TH_KEY,null)||{}; return {list:threadsClean(s.list),upd:+s.upd||0,el:null,view:"home",open:null,draft:null,menu:false,edit:"",armed:false,pending:null,noteSeq:0}; })();
/* The Curator's proposals for this week (slice 2): state/threads-week {week, props, hidden, kept, upd}, with a copy here,
   asked for once a week (only once there is a thread of your own) or when the owner asks for three. */
const TH_WK_KEY="rotunda-threads-week-v1",thWeekNow=()=>threadWeek(new Date());
TH.wk=threadWeekClean(store.get(TH_WK_KEY,null),thWeekNow()); TH.prop="idle"; TH.propTried="";
function thWk(){ const wk=thWeekNow(); if(TH.wk.week!==wk){ TH.wk=threadWeekClean(null,wk); TH.prop="idle"; } return TH.wk; }
function thWkSave(){ TH.wk.upd=Date.now(); store.set(TH_WK_KEY,TH.wk); try{ syncPush("state","threads-week",TH.wk); }catch(e){} }
function thSave(){ TH.upd=Date.now(); const doc={list:TH.list,upd:TH.upd}; store.set(TH_KEY,doc); try{ syncPush("state","threads",doc); }catch(e){} }
/* The account copy wins when it is newer; a newer copy here is sent up. */
(async()=>{ for(let k=0;k<40&&!SYNC.db;k++) await new Promise(r=>setTimeout(r,500)); if(!SYNC.db) return;
  try{ SYNC.db.collection("state").onSnapshot(snap=>{ if(snap.metadata.fromCache) return; const d=snap.docs.find(x=>x.id==="threads"),v=d?d.data()||{}:null,u=v?+v.upd||0:-1;
    if(u>TH.upd){ TH.list=threadsClean(v.list); TH.upd=u; store.set(TH_KEY,{list:TH.list,upd:u}); if(TH.el&&TH.view!=="make"&&!TH.edit) thRender(); }
    else if(u<TH.upd||(!v&&TH.list.length)) syncPush("state","threads",{list:TH.list,upd:TH.upd});
    const w=snap.docs.find(x=>x.id==="threads-week"),wv=w?threadWeekClean(w.data()||{},thWk().week):null;
    if(wv&&wv.upd>TH.wk.upd){ TH.wk=wv; store.set(TH_WK_KEY,wv); if(TH.el&&TH.view==="home") thRender(false); }
    else if(TH.wk.upd&&(!wv||wv.upd<TH.wk.upd)) syncPush("state","threads-week",TH.wk); },()=>{}); }catch(e){} })();
const thById=id=>TH.list.find(t=>t.id===id)||null;
const thDate=ms=>new Date(ms).toLocaleDateString("en-GB",{day:"numeric",month:"long"});
function thCover(e,dim){ return `<span class="th-cov d-${dim}${e?"":" empty"}" style="--rc:${TH_ROOM_COL[dim]}" aria-hidden="true"><b>${esc(e?threadShortTitle(e.t).slice(0,34):"")}</b></span>`; }
function thChip(id,dim){ const s=threadStatus(dim,catStatus(id)); return `<span class="th-chip"><i class="g ${s.glyph}"></i>${esc(s.word)}</span>`; }
const THREAD_PATH=`<svg viewBox="0 0 400 16" preserveAspectRatio="none" aria-hidden="true"><path d="M50 5 Q100 14 150 5 Q200 14 250 5 Q300 14 350 5"/></svg>`;
function thCard(t){ const p=threadProgress(t.items,catStatus);
  const slots=t.items.map(id=>{ const e=catGet(id),dim=e?e.dim:"books"; return `<span class="th-slot"><i class="th-pin"></i><i class="th-hang"></i>${thCover(e,dim)}${thChip(id,dim)}</span>`; }).join("");
  return `<button type="button" class="th-card" data-th-open="${esc(t.id)}" style="--th:${threadColour(t.id)}" aria-label="${esc(t.title)}, ${p.text}"><span class="th-top"><b class="th-ct">${esc(t.title)}</b><span class="th-prog">${p.text}</span></span><span class="th-strip">${THREAD_PATH}${slots}</span></button>`; }
/* A proposal: dashed and cyan, the four hanging on the string, their titles from the catalogue, Keep and Not now. */
function thPropCard(p){ const es=p.items.map(catGet),names=es.map(e=>e?threadShortTitle(e.t):"").join(" · "),full=es.map(e=>e?e.t:"").join(", ");
  const slots=p.items.map((id,i)=>{ const e=es[i],dim=e?e.dim:"books"; return `<span class="th-slot"><i class="th-pin"></i><i class="th-hang"></i>${thCover(e,dim)}${thChip(id,dim)}</span>`; }).join("");
  return `<article class="th-card th-prop" style="--th:#7fd8ee" aria-label="From the Curator: ${esc(p.title)}"><span class="th-top"><b class="th-ct">${esc(p.title)}</b></span>${p.note?`<p class="th-pnote">${esc(p.note)}</p>`:""}
    <span class="th-strip">${THREAD_PATH}${slots}</span><p class="th-pnames"><span aria-hidden="true">${esc(names)}</span><span class="sr">${esc(full)}</span></p>
    <div class="th-pacts"><button type="button" class="th-btn pri" data-th-keep="${esc(p.id)}">Keep</button><button type="button" class="th-btn" data-th-notnow="${esc(p.id)}">Not now</button></div></article>`; }
const TH_REST=`<div class="th-rest" role="status"><span class="th-holo" aria-hidden="true">✦</span><div><h4>The Curator is resting just now</h4><p>New proposals will be back when the Curator is. Your threads and their notes are all here.</p><p><b>Thread this still works:</b> choose the four yourself, and the note can wait until later.</p></div></div>`;
function thPropsHTML(){ const shown=threadPropsShown(thWk(),catDim,catStatus);
  if(shown.length) return `<div class="th-sec cur"><span>From the Curator · ${shown.length} this week</span></div><div class="th-cards">${shown.map(thPropCard).join("")}</div>`;
  if(TH.prop==="busy") return `<div class="th-sec cur"><span>From the Curator</span></div><p class="th-none th-cwait" role="status">The Curator is choosing from your shelves…</p>`;
  return TH.prop==="rest"?`<div class="th-sec cur"><span>From the Curator</span></div>${TH_REST}`:""; }
async function thAskProps(n){ if(TH.prop==="busy") return; const wk=thWk().week; TH.propTried=wk;
  if(!LIB.sample){ TH.prop="rest"; thRender(false); return; }
  TH.prop="busy"; thRender(false);
  const cands=threadCandidates(catAll(),catStatus,TH.list.flatMap(t=>t.items),wk),avoid=TH.list.map(t=>t.title).concat(TH.wk.props.map(p=>p.title)).slice(0,20);
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),45000); let got=[];
  try{ const r=await LIB.sample(threadProposalPrompt(cands,n,avoid),{signal:ctl.signal,cache:false,modelTier:"default"}); got=threadProposalsParse(r&&r.text,catDim,catStatus,n,wk); }
  catch(e){ if(e&&e.code==="not_granted") LIB.sample=null; console.warn("thread proposals",e); } finally{ clearTimeout(tm); }
  const W=thWk(); if(got.length&&W.week===wk){ const have=new Set(W.props.map(p=>p.id)); W.props=W.props.concat(got.filter(p=>!have.has(p.id))).slice(-6); thWkSave(); }
  TH.prop=got.length?"idle":"rest"; if(TH.el&&TH.view==="home") thRender(false); }
/* Once a week, when you have a thread of your own and nothing has come this week yet (not again on every open). */
function thMaybeAsk(){ const W=thWk(); if(TH.list.length&&!W.props.length&&TH.prop!=="busy"&&TH.propTried!==W.week) thAskProps(2); }
function thKeep(pid){ const W=thWk(),p=W.props.find(x=>x.id===pid); if(!p) return;
  const t={id:"t"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind:"thread",title:p.title,note:p.note,noteBy:p.note?"curator":"",items:threadOrder(p.items,catDim),by:"curator",created:Date.now()};
  const bad=threadProblems(t,catDim,catStatus); if(bad.length){ toast(bad[0]); return; }
  TH.list=threadsClean([threadShape(t)].concat(TH.list)); thSave(); W.kept.push(pid); thWkSave(); thRender(); toast(`Kept the thread “${t.title}”`); }
function thHead(back,label,mid){ return `<div class="th-hd"><button type="button" class="th-pill" data-th="${back}">‹ ${label}</button>${mid}<button type="button" class="th-x" data-th="close" aria-label="Close Threads">×</button></div>`; }
/* With no threads, Ask the Curator for three shows only while no proposals are on screen (back once they are all kept or set aside). */
function thHomeHTML(){ const n=TH.list.length,asking=!n&&!threadPropsShown(thWk(),catDim,catStatus).length;
  const body=n?`<div class="th-sec"><span>Your threads · ${n}</span><button type="button" class="th-act" data-th="new">Start a thread</button></div><div class="th-cards">${TH.list.map(thCard).join("")}</div>`
    :`<div class="th-empty"><h3>No threads yet</h3><p>A thread ties one book, one album, one film or series and one game together by a theme, with a note from the Curator on why they belong.</p><p>To start one, open anything you love and tap <b>Thread this</b>.</p><div class="th-stack">${asking?`<button type="button" class="th-btn pri" data-th="ask3"${TH.prop==="busy"?" disabled":""}>Ask the Curator for three</button>`:""}<button type="button" class="th-btn${asking?"":" pri"}" data-th="new">Start with a theme</button></div><p class="th-small">Threads are only ever made from things on your own shelves.</p></div>`;
  return `<div class="th-panel">${thHead("close","Room",`<h2 class="th-ttl" tabindex="-1" data-th-focus>Threads</h2>`)}${body}${thPropsHTML()}</div>`; }
function thViewHTML(t){ const p=threadProgress(t.items,catStatus),E=TH.edit;
  const rows=t.items.map(id=>{ const e=catGet(id); if(!e) return `<li><div class="th-irow gone">No longer in the Rotunda</div></li>`; const W=THREAD_WORDS[e.dim];
    return `<li><button type="button" class="th-irow" data-th-item="${esc(id)}"><span class="th-pinv"></span>${thCover(e,e.dim)}<span class="th-iw"><span class="th-ml" style="--rc:${TH_ROOM_COL[e.dim]}">${W.medium} · ${W.room}</span><b class="th-it">${esc(e.t)}</b><span class="th-im">${esc([e.a,e.y].filter(Boolean).join(" · "))}</span>${thChip(id,e.dim)}</span><span class="th-chev" aria-hidden="true">›</span></button></li>`; }).join("");
  const title=E==="title"?`<div class="th-editrow"><label class="sr" for="thTitleIn">Thread name</label><input id="thTitleIn" class="th-in" maxlength="80" value="${esc(t.title)}"><button type="button" class="th-btn pri" data-th="savetitle">Save</button><button type="button" class="th-btn" data-th="canceledit">Cancel</button></div>`
    :`<h1 class="th-ptitle" tabindex="-1" data-th-focus>${esc(t.title)}</h1>`;
  const note=E==="note"?`<label class="sr" for="thNoteIn">The note</label><textarea id="thNoteIn" class="th-in" rows="5" maxlength="700">${esc(t.note)}</textarea><div class="th-editrow"><button type="button" class="th-btn pri" data-th="savenote">Save note</button><button type="button" class="th-btn" data-th="canceledit">Cancel</button></div>`
    :t.note?`<p>${esc(t.note)}</p>`:`<p class="th-none">No note yet.</p>`;
  const menu=TH.menu?`<div class="th-menu" role="menu"><button type="button" role="menuitem" data-th="rename">Rename</button><button type="button" role="menuitem" data-th="editnote">Edit the note</button><button type="button" role="menuitem" class="${TH.armed?"danger":""}" data-th="delete">${TH.armed?"Tap again to delete":"Delete thread"}</button></div>`:"";
  return `<div class="th-parch" style="--th:${threadColour(t.id)}"><div class="th-ptop"><button type="button" class="th-ipill" data-th="home">‹ Threads</button><span class="th-pbtns"><button type="button" class="th-ixb" data-th="menu" aria-label="More for this thread" aria-haspopup="menu" aria-expanded="${TH.menu}">⋯</button><button type="button" class="th-ixb" data-th="close" aria-label="Close Threads">×</button></span>${menu}</div>
    <div class="th-pbody"><div class="th-kick">Thread · made by ${t.by==="curator"?"the Curator":"you"}</div>${title}<div class="th-psub">${p.text}${t.created?` · started ${thDate(t.created)}`:""}</div>
    <div class="th-note"><div class="th-nl">Why these belong together${t.note?` · ${t.noteBy==="you"?"you":"the Curator"}`:""}</div>${note}</div><ol class="th-items">${rows}</ol></div></div>`; }
/* "Thread this": step 1 the theme, step 2 one from each room and the note. */
function thResults(dim,q){ const words=q.toLowerCase().split(/\s+/).filter(Boolean),rank=s=>({done:0,doing:0,want:1,owned:1})[s]??2;
  return catByDim(dim).filter(e=>catStatus(e.id)!=="passed"&&words.every(w=>(e.t+" "+e.a).toLowerCase().includes(w)))
    .map(e=>[rank(catStatus(e.id)),e]).sort((a,b)=>a[0]-b[0]||a[1].t.localeCompare(b[1].t)).slice(0,40).map(x=>x[1]); }
function thResultsHTML(dim,q){ const L=thResults(dim,q);
  return L.length?L.map(e=>`<button type="button" class="th-res" data-th-pick="${esc(e.id)}"><b>${esc(e.t)}</b><small>${esc([e.a,e.y].filter(Boolean).join(" · "))} · ${esc(threadStatus(dim,catStatus(e.id)).word)}</small></button>`).join("")
    :`<p class="th-none">Nothing on your shelves matches “${esc(q)}”.</p>`; }
function thMakeHTML(){ const D=TH.draft,s=D.start&&catGet(D.start);
  if(D.step===1){ const others=THREAD_DIMS.filter(d=>!s||d!==s.dim).map(d=>THREAD_WORDS[d].noun),list=others.slice(0,-1).join(", ")+" and "+others.slice(-1);
    return `<div class="th-panel th-make">${thHead(s?"close":"home",s?"Back":"Threads",`<span class="th-step">Step 1 of 2</span>`)}<h2 class="th-sh" tabindex="-1" data-th-focus>Thread this</h2>
      <p class="th-lede">${s?`Starting from <b>${esc(s.t)}</b>. A thread ties it to one ${list} from your shelves.`:`A thread ties one ${list} together by a theme, all from your shelves.`}</p>
      <label class="th-fl" for="thTheme">Name the theme yourself</label><input id="thTheme" class="th-in" maxlength="80" placeholder="e.g. Second chances" value="${esc(D.title)}" autocomplete="off">
      ${thThemesHTML(D)}
      <button type="button" class="th-btn pri wide" data-th="next"${D.title.trim()?"":" disabled"}>Next: one from each room</button></div>`; }
  const rows=THREAD_DIMS.map(d=>{ const id=D.picks[d],e=id&&catGet(id),W=THREAD_WORDS[d],fixed=id&&id===D.start,open=D.pick===d;
    const btn=fixed?`<span class="th-tag">Fixed</span>`:`<button type="button" class="th-swap" data-th-swap="${d}" aria-expanded="${open}">${open?"Close":e?"Swap":"Choose"}</button>`;
    const picker=open?`<div class="th-picker"><label class="sr" for="thSearch">Search your ${W.noun==="film or series"?"films and series":W.noun+"s"}</label><input id="thSearch" class="th-in" placeholder="Search your ${W.noun==="film or series"?"films and series":W.noun+"s"}…" value="${esc(D.q)}" autocomplete="off"><div class="th-results" id="thResults">${thResultsHTML(d,D.q)}</div></div>`:"";
    return `<div class="th-prow${open?" open":""}">${thCover(e,d)}<span class="th-iw"><span class="th-ml" style="--rc:${TH_ROOM_COL[d]}">${W.medium}${fixed?" · where you started":""}</span><b class="th-it">${e?esc(e.t):`Choose ${W.an}`}</b>${e?`<span class="th-im">${esc([e.a,threadStatus(d,catStatus(id)).word].filter(Boolean).join(" · "))}</span>`:""}</span>${btn}</div>${picker}`; }).join("");
  const all=THREAD_DIMS.every(d=>D.picks[d]);
  const note=!all?"":D.noteEdit?`<label class="sr" for="thMyNote">Your note</label><textarea id="thMyNote" class="th-in" rows="4" maxlength="700">${esc(D.note)}</textarea>`
    :D.noteState==="busy"?`<p class="th-none" role="status">The Curator is writing the note…</p>`:D.note?`<p>${esc(D.note)}</p>`:`<p class="th-none">No note yet. The Curator is resting just now; the thread still saves, and the note can wait until later.</p>`;
  return `<div class="th-panel th-make">${thHead("back","Theme",`<span class="th-step">Step 2 of 2</span>`)}<h2 class="th-sh" tabindex="-1" data-th-focus>${esc(D.title)}</h2>
    <p class="th-lede">One from each room, all from your own shelves.</p>${rows}
    ${all?`<div class="th-dnote"><div class="th-curlab">${D.noteBy==="you"||D.noteEdit?"Your note":"The Curator's note"}</div>${note}<div class="th-links">${D.noteEdit?"":`<button type="button" data-th="rewrite"${D.noteState==="busy"?" disabled":""}>${D.note?"Rewrite":"Ask the Curator"}</button><button type="button" data-th="mynote">Edit it myself</button>`}</div></div>`:""}
    <div class="th-stick"><button type="button" class="th-btn pri wide" data-th="save"${all?"":" disabled"}>Save thread</button></div></div>`; }
/* Step 1: three theme ideas from the Curator, fetched when the sheet opens. Typing your own replaces the choice. */
function thThemesHTML(D){ const head=`<div class="th-or">or</div><div class="th-sec cur"><span>The Curator suggests</span></div>`;
  if(D.themeState==="busy") return head+`<p class="th-none" role="status">The Curator is thinking of themes…</p>`;
  if(D.themeState!=="done") return `<p class="th-none th-crest">The Curator is resting: name the theme yourself.</p>`;
  return head+`<div class="th-opts">${D.themes.map((t,i)=>`<button type="button" class="th-opt" data-th-theme="${i}" aria-pressed="${D.title===t.title}"><i class="th-radio" aria-hidden="true"></i><span><b>${esc(t.title)}</b>${t.line?`<small>${esc(t.line)}</small>`:""}</span></button>`).join("")}</div>`; }
async function thAskThemes(D){ if(!LIB.sample){ D.themeState="rest"; return; } D.themeState="busy";
  const s=D.start&&catGet(D.start),known=s?[]:catAll().filter(e=>["doing","done"].includes(catStatus(e.id))).slice(0,8);
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),30000); let got=[];
  try{ const r=await LIB.sample(threadThemePrompt(s,known),{signal:ctl.signal,cache:false,modelTier:"default"}); got=threadThemesParse(r&&r.text); }
  catch(e){ if(e&&e.code==="not_granted") LIB.sample=null; console.warn("thread themes",e); } finally{ clearTimeout(tm); }
  if(TH.draft!==D) return; D.themes=got; D.themeState=got.length?"done":"rest"; if(D.step===1&&TH.view==="make") thRender(false); }
function thRender(focusSel){ if(!TH.el) return; const a=document.activeElement,mine=a&&TH.el.contains(a)&&a!==TH.el;
  const keep=mine?{sel:a.id?"#"+a.id:a.dataset.thSwap?`[data-th-swap="${a.dataset.thSwap}"]`:a.dataset.th?`[data-th="${a.dataset.th}"]`:"",id:a.id,pos:a.id?a.selectionEnd:null}:null;
  if(TH.view==="thread"&&!thById(TH.open)) TH.view="home";
  TH.el.innerHTML=TH.view==="make"&&TH.draft?thMakeHTML():TH.view==="thread"?thViewHTML(thById(TH.open)):thHomeHTML();
  const f=(focusSel&&TH.el.querySelector(focusSel))||(keep&&keep.sel&&TH.el.querySelector(keep.sel))||(focusSel!==false&&TH.el.querySelector("[data-th-focus]"));
  if(f){ try{ f.focus({preventScroll:true}); if(keep&&f.id===keep.id&&typeof keep.pos==="number") f.setSelectionRange(keep.pos,keep.pos); }catch(e){} }
  if(TH.view==="home") thMaybeAsk(); }
function thStart(startId){ const D={start:startId||null,title:"",picks:{},step:1,note:"",noteBy:"",noteState:"idle",noteEdit:false,pick:null,q:"",themes:[],themeState:"idle"};
  if(startId&&catDim(startId)) D.picks[catDim(startId)]=startId; else D.start=null;
  TH.draft=D; TH.view="make"; TH.menu=false; TH.edit=""; const ask=thAskThemes(D); thRender("#thTheme"); return ask; }
async function thAskNote(){ const D=TH.draft; if(!D||!THREAD_DIMS.every(d=>D.picks[d])) return; const my=++TH.noteSeq;
  if(!LIB.sample){ D.noteState="none"; thRender(false); return; }
  D.noteState="busy"; thRender(false);
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),30000); let txt="";
  try{ const r=await LIB.sample(threadNotePrompt(D.title,THREAD_DIMS.map(d=>catGet(D.picks[d]))),{signal:ctl.signal,cache:false,modelTier:"default"}); txt=threadNoteClean(r&&r.text); }
  catch(e){ if(e&&e.code==="not_granted") LIB.sample=null; console.warn("thread note",e); } finally{ clearTimeout(tm); }
  if(my!==TH.noteSeq||TH.draft!==D) return;
  if(txt){ D.note=txt; D.noteBy="curator"; } D.noteState=txt?"done":"none"; thRender(false); }
function thSaveDraft(){ const D=TH.draft; if(D.noteEdit){ const v=document.getElementById("thMyNote"); D.note=threadNoteClean(v&&v.value); D.noteBy=D.note?"you":""; }
  const t={id:"t"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind:"thread",title:D.title.trim(),note:D.noteState==="busy"&&!D.noteEdit?"":D.note,noteBy:D.noteBy,
    items:threadOrder(THREAD_DIMS.map(d=>D.picks[d]).filter(Boolean),catDim),by:"you",created:Date.now()};
  const bad=threadProblems(t,catDim,catStatus); if(bad.length){ toast(bad[0]); return; }
  TH.list=threadsClean([threadShape(t)].concat(TH.list)); thSave(); TH.noteSeq++; TH.draft=null; TH.view="thread"; TH.open=t.id; thRender(); toast(`Saved the thread “${t.title}”`); }
function thClick(e){ const q=s=>e.target.closest(s);
  const o=q("[data-th-open]"); if(o){ TH.view="thread"; TH.open=o.dataset.thOpen; TH.menu=false; TH.edit=""; TH.armed=false; thRender(); return; }
  const it=q("[data-th-item]"); if(it){ openItemAnywhere(it.dataset.thItem); return; }
  const D=TH.draft,sw=q("[data-th-swap]"); if(sw&&D){ const d=sw.dataset.thSwap; D.pick=D.pick===d?null:d; D.q=""; thRender(D.pick?"#thSearch":`[data-th-swap="${d}"]`); return; }
  const kp=q("[data-th-keep]"); if(kp){ thKeep(kp.dataset.thKeep); return; }
  const nn=q("[data-th-notnow]"); if(nn){ const W=thWk(); if(!W.hidden.includes(nn.dataset.thNotnow)) W.hidden.push(nn.dataset.thNotnow); thWkSave(); thRender(); return; }
  const tt=q("[data-th-theme]"); if(tt&&D){ const th=D.themes[+tt.dataset.thTheme]; if(th){ D.title=th.title; thRender(`[data-th-theme="${tt.dataset.thTheme}"]`); } return; }
  const pk=q("[data-th-pick]"); if(pk&&D){ const id=pk.dataset.thPick,d=catDim(id); if(!d||catStatus(id)==="passed") return; const was=D.picks[d]; D.picks[d]=id; D.pick=null; D.q="";
    thRender(`[data-th-swap="${d}"]`); if(was!==id&&!D.noteEdit&&D.noteBy!=="you") thAskNote(); return; }
  const b=q("[data-th]"); if(!b) return; const a=b.dataset.th,t=thById(TH.open);
  if(a==="close") return placeClose();
  if(a==="home"){ TH.view="home"; TH.draft=null; TH.noteSeq++; TH.menu=false; TH.edit=""; thRender(); return; }
  if(a==="new"){ thStart(null); return; }
  if(a==="ask3"){ thAskProps(3); return; }
  if(a==="next"&&D){ D.title=(document.getElementById("thTheme")||{}).value||D.title; if(!D.title.trim()) return; D.step=2; thRender(); if(!D.note&&!D.noteEdit) thAskNote(); return; }
  if(a==="back"&&D){ D.step=1; D.pick=null; thRender("#thTheme"); return; }
  if(a==="rewrite"&&D){ D.noteBy=""; thAskNote(); return; }
  if(a==="mynote"&&D){ D.noteEdit=true; D.noteBy="you"; thRender("#thMyNote"); return; }
  if(a==="save"&&D) return thSaveDraft();
  if(!t) return;
  if(a==="menu"){ TH.menu=!TH.menu; TH.armed=false; thRender(TH.menu?".th-menu button":"[data-th=menu]"); return; }
  if(a==="rename"||a==="editnote"){ TH.menu=false; TH.edit=a==="rename"?"title":"note"; thRender(a==="rename"?"#thTitleIn":"#thNoteIn"); return; }
  if(a==="canceledit"){ TH.edit=""; thRender(); return; }
  if(a==="savetitle"){ const v=String(document.getElementById("thTitleIn").value).replace(/\s+/g," ").trim().slice(0,80); if(!v) return; t.title=v; TH.edit=""; thSave(); thRender(); toast("Renamed"); return; }
  if(a==="savenote"){ t.note=threadNoteClean(document.getElementById("thNoteIn").value); t.noteBy=t.note?"you":""; TH.edit=""; thSave(); thRender(); toast("Note saved"); return; }
  if(a==="delete"){ if(!TH.armed){ TH.armed=true; thRender("[data-th=delete]"); return; }
    TH.list=TH.list.filter(x=>x!==t); thSave(); TH.view="home"; TH.menu=false; TH.armed=false; thRender(); toast(`Deleted the thread “${t.title}”`); } }
function thInput(e){ const D=TH.draft; if(!D) return;
  if(e.target.id==="thTheme"){ D.title=e.target.value; const n=TH.el.querySelector("[data-th=next]"); if(n) n.disabled=!D.title.trim();
    TH.el.querySelectorAll("[data-th-theme]").forEach(b=>b.setAttribute("aria-pressed",String((D.themes[+b.dataset.thTheme]||{}).title===D.title))); }
  if(e.target.id==="thSearch"&&D.pick){ D.q=e.target.value; const r=document.getElementById("thResults"); if(r) r.innerHTML=thResultsHTML(D.pick,D.q); }
  if(e.target.id==="thMyNote") D.note=e.target.value; }
function threadThis(id){ if(PLACES.current==="threads"){ thStart(id); return; } TH.pending=id||null; placeOpen("threads"); }
placeRegister({id:"threads",name:"Threads",icon:"🧵",blurb:"Four things from your shelves on one string",
  open(){ const el=document.createElement("div"); el.id="threads"; el.className="th-place"; el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); el.setAttribute("aria-label","Threads");
    el.addEventListener("click",thClick); el.addEventListener("input",thInput); document.body.appendChild(el); TH.el=el;
    const p=TH.pending; TH.pending=null; if(p) thStart(p); else { TH.view=TH.view==="thread"&&thById(TH.open)?"thread":"home"; thRender(); } },
  close(){ if(TH.el) TH.el.remove(); TH.el=null; TH.draft=null; TH.noteSeq++; TH.menu=false; TH.edit=""; TH.armed=false; if(TH.view==="make") TH.view="home"; },
  onKey(e){ if(e.key==="Enter"&&e.target&&e.target.id==="thTheme"){ e.preventDefault(); const n=TH.el&&TH.el.querySelector("[data-th=next]"); if(n&&!n.disabled) n.click(); return true; }
    if(e.key!=="Escape") return false;
    if(TH.menu||TH.edit){ TH.menu=false; TH.edit=""; TH.armed=false; thRender(); return true; }
    if(TH.draft&&TH.draft.pick){ TH.draft.pick=null; thRender(); return true; }
    if(TH.view!=="home"&&!(TH.view==="make"&&TH.draft&&TH.draft.start)){ TH.view="home"; TH.draft=null; TH.noteSeq++; thRender(); return true; }
    return false; }});
/* "Thread this" in the reader, under the status, for anything in the catalogue (not links or notebooks). */
{ const _rp=renderPages; renderPages=function(b){ _rp(b); try{ if(!b||!catDim(b.id)||catStatus(b.id)==="passed"||pagesEl.querySelector("[data-thread-this]")) return;
    const html=`<div class="th-this-row"><button type="button" class="jst th-this" data-thread-this>🧵 Thread this</button></div>`,j=pagesEl.querySelector(".journey .jrow"),act=pagesEl.querySelector(".actions,.src-acts");
    if(j) j.insertAdjacentHTML("afterend",html); else if(act) act.insertAdjacentHTML("beforebegin",html); }catch(e){} }; }
pagesEl.addEventListener("click",e=>{ if(e.target.closest("[data-thread-this]")&&readingBook) threadThis(readingBook.id); });

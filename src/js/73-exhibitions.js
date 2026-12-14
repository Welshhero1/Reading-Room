/* =====================================================================
   Exhibitions (14 Dec 2026, REQ-160 to REQ-169). A thread at gallery size: each Monday the Curator hangs a new show from
   the owner's own shelves (6 to 9 pieces, at least three rooms), with wall text and museum labels. It stays up until Sunday.
   The rules are in 08c-threads-rules.js. Saved as one small document, state/exhibitions {week, show, past, upd}, with a copy
   in browser storage, so the Curator is asked once a week. Earlier shows (up to 12) are kept for the archive.
   Visiting never changes the journey or the shelves. Cyan marks the Curator; brass marks you.
   ===================================================================== */
const EX_KEY="rotunda-exhibitions-v1",exWeekNow=()=>threadWeek(new Date());
const EX={doc:exStateClean(store.get(EX_KEY,null),exWeekNow()),el:null,view:"show",open:null,ask:"idle",tried:""};
function exDoc(){ const wk=exWeekNow(); if(EX.doc.week!==wk){ EX.doc=exStateClean(EX.doc,wk); EX.ask="idle"; } return EX.doc; }
function exSave(){ EX.doc.upd=Date.now(); store.set(EX_KEY,EX.doc); try{ syncPush("state","exhibitions",EX.doc); }catch(e){} }
/* The account copy wins when it is newer; a newer copy here is sent up. */
(async()=>{ for(let k=0;k<40&&!SYNC.db;k++) await new Promise(r=>setTimeout(r,500)); if(!SYNC.db) return;
  try{ SYNC.db.collection("state").onSnapshot(snap=>{ if(snap.metadata.fromCache) return; const d=snap.docs.find(x=>x.id==="exhibitions"),v=d?d.data()||{}:null,u=v?+v.upd||0:-1;
    if(u>EX.doc.upd){ EX.doc=exStateClean(v,exWeekNow()); EX.doc.upd=u; store.set(EX_KEY,EX.doc); if(EX.el) exRender(false); }
    else if(EX.doc.upd&&u<EX.doc.upd) syncPush("state","exhibitions",EX.doc); },()=>{}); }catch(e){} })();
const EX_ROMAN=["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"];
/* Ask the Curator for this week's show: once a week, or when the owner taps Try again. */
async function exAsk(){ if(EX.ask==="busy") return; const D=exDoc(),wk=D.week; EX.tried=wk;
  if(!LIB.sample){ EX.ask="rest"; exRender(false); return; }
  EX.ask="busy"; exRender(false);
  const now=new Date(),cands=exCandidates(catAll(),catStatus,wk,D.past.slice(0,2).flatMap(s=>s.items)),allowed=THREAD_DIMS.flatMap(d=>cands[d].map(e=>e.id));
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),45000); let show=null;
  try{ const r=await LIB.sample(exPrompt(cands,D.past.slice(0,6).map(s=>s.title)),{signal:ctl.signal,cache:false,modelTier:"default"}); show=exParse(r&&r.text,catDim,catStatus,now,allowed); }
  catch(e){ if(e&&e.code==="not_granted") LIB.sample=null; console.warn("exhibition",e); } finally{ clearTimeout(tm); }
  const D2=exDoc(); if(show&&D2.week===show.week){ D2.show=show; exSave(); }
  EX.ask=show?"idle":"rest"; if(EX.el) exRender(false); }
function exMaybeAsk(){ const D=exDoc(); if(!D.show&&EX.ask!=="busy"&&EX.tried!==D.week) exAsk(); }
function exHead(back,label,mid,right){ return `<div class="ex-top"><button type="button" class="ex-pill" data-ex="${back}">‹ ${label}</button><span class="ex-mid">${mid}</span><span class="ex-tr">${right||""}<button type="button" class="ex-x" data-ex="close" aria-label="Close Exhibitions">×</button></span></div>`; }
function exCount(items){ const n=d=>items.filter(id=>catDim(id)===d).length,W={books:["book","books"],music:["album","albums"],screen:["on screen","on screen"],games:["game","games"]};
  return THREAD_DIMS.filter(n).map(d=>`${n(d)} ${W[d][n(d)===1?0:1]}`).join(" · "); }
function exPiece(s,id,i){ const e=catGet(id),num=EX_ROMAN[i]||String(i+1);
  if(!e) return `<li class="ex-piece"><div class="ex-lbl"><span class="ex-num">${num}</span><p class="ex-wt th-none">No longer in the Rotunda</p></div></li>`;
  const W=THREAD_WORDS[e.dim],st=threadStatus(e.dim,catStatus(id)),where=e.dim===DIM?"Open here":`Open in the ${W.room}`;
  return `<li class="ex-piece" style="--rc:${TH_ROOM_COL[e.dim]}"><span class="ex-lamp" aria-hidden="true"></span><div class="ex-frame" aria-hidden="true"><div class="ex-mat">${thCover(e,e.dim)}</div></div>
    <div class="ex-lbl"><div class="ex-lh"><span class="ex-num">${num}</span><span class="th-ml">${W.medium}${e.y?` · ${esc(e.y)}`:""}</span></div><h4 class="ex-pt">${esc(e.t)}</h4>${e.a?`<div class="ex-mk">${esc(e.a)}</div>`:""}
    ${s.labels[i]?`<p class="ex-wt">${esc(s.labels[i])}</p>`:""}<div class="ex-lf"><span class="th-chip"><i class="g ${st.glyph}"></i>${esc(st.word)}</span><button type="button" class="ex-op" data-ex-item="${esc(id)}" aria-label="${esc(where)}: ${esc(e.t)}">${where} ›</button></div></div></li>`; }
const EX_REST=s=>`<div class="ex-held" role="status"><span class="th-holo" aria-hidden="true">✦</span><div><b>The Curator is resting just now</b>, so this week's show isn't hung yet.${s?` <b>${esc(s.title)}</b> stays up until it is.`:""} Everything here still works.
  <div><button type="button" class="ex-btn" data-ex="retry">Try again</button></div></div></div>`;
/* A show on the wall. kind: "now" (this week), "held" (last show, staying a little longer), "past" (read-only, from the archive). */
function exShowHTML(s,kind){ const paras=s.note?s.note.split(/\n\n/):[];
  const kick=kind==="past"?"An earlier exhibition":kind==="held"?"Held over":"This week's exhibition";
  const plate=kind==="past"?`Closed ${exDay(s.to)}`:kind==="held"?"Staying a little longer":`Until ${exDay(s.to)}`;
  const top=kind==="past"?exHead("archive","Earlier shows","Exhibition"):exHead("close","Room","Exhibition",`<button type="button" class="ex-pill" data-ex="archive">Earlier shows</button>`);
  const known=s.items.filter(id=>catStatus(id)==="done").length;
  return `<div class="ex-wallbg">${top}<div class="ex-wall"><section class="ex-plaque" aria-label="Wall text"><div class="ex-kick">${kick}</div>
    <h1 class="ex-title" tabindex="-1" data-ex-focus>${esc(s.title)}</h1><div class="ex-dates">${esc(exDay(s.from))} – ${kind==="held"?"held over":esc(exDay(s.to))} <span class="ex-plate">${esc(plate)}</span></div>
    ${kind==="held"?EX_REST(s):""}<div class="ex-rule"></div><div class="ex-text">${paras.map(p=>`<p>${esc(p)}</p>`).join("")}</div><div class="ex-sig">Wall text by the Curator</div>
    <div class="ex-contents"><b>${s.items.length} pieces:</b> ${exCount(s.items)}${known?` · you've finished ${known}`:""}</div></section>
    <section class="ex-gal" aria-label="The pieces"><div class="ex-rail" tabindex="0" aria-label="The pieces: use the arrow keys to walk along the wall"><ol class="ex-pieces">${s.items.map((id,i)=>exPiece(s,id,i)).join("")}</ol></div>
    <div class="ex-nav"><button type="button" class="ex-rnd" data-ex="prev" aria-label="Along the wall to the left">‹</button><button type="button" class="ex-rnd" data-ex="next" aria-label="Along the wall to the right">›</button></div></section></div></div>`; }
function exEmptyHTML(){ const busy=EX.ask==="busy";
  return `<div class="ex-wallbg">${exHead("close","Room","Exhibition",`<button type="button" class="ex-pill" data-ex="archive">Earlier shows</button>`)}<div class="ex-empty">
    <h1 class="ex-title" tabindex="-1" data-ex-focus>${busy?"Hanging this week's show":"No show on the wall yet"}</h1>
    ${busy?`<p role="status">The Curator is choosing from your shelves…</p>`:`<p>A new exhibition is hung each Monday, chosen by the Curator from your own shelves, and stays up until Sunday.</p>
    <p role="status">The Curator is resting just now, so this week's show isn't ready.</p><button type="button" class="ex-btn pri" data-ex="retry">Try again</button>`}</div></div>`; }
function exArchiveHTML(){ const D=exDoc(),list=D.past.filter(s=>!(exHeld()===s));
  const rows=list.map(s=>`<h3 class="ex-wk">Week of ${esc(exDay(s.from,true))}</h3><button type="button" class="ex-arow" data-ex-past="${esc(s.week)}"><span class="ex-mini" aria-hidden="true">${s.items.slice(0,4).map(id=>{ const e=catGet(id); return e?thCover(e,e.dim):""; }).join("")}</span>
    <span class="ex-aw"><b class="ex-at">${esc(s.title)}</b><span class="ex-am">${s.items.length} pieces · closed ${esc(exDay(s.to))}</span></span><span class="th-chev" aria-hidden="true">›</span></button>`).join("");
  return `<div class="th-panel ex-arch">${exHead("show","Exhibition","Archive")}<h2 class="th-sh" tabindex="-1" data-ex-focus>Earlier shows</h2>
    ${rows||`<p class="th-lede">${exHeld()?`<b>${esc(exHeld().title)}</b> is still on the wall. When a show closes, it is kept here, week by week.`:D.show?`<b>${esc(D.show.title)}</b> is the first exhibition. When it closes on Sunday, it will be kept here.`:"When a show closes, it is kept here, week by week."}</p>`}</div>`; }
/* Last week's show stays up while this week's cannot be hung. */
function exHeld(){ const D=exDoc(); return !D.show&&EX.ask==="rest"?D.past[0]||null:null; }
function exRender(focus){ if(!EX.el) return; const D=exDoc(),past=EX.view==="past"&&D.past.find(s=>s.week===EX.open);
  if(EX.view==="past"&&!past) EX.view="archive";
  EX.el.innerHTML=EX.view==="archive"?exArchiveHTML():past?exShowHTML(past,"past"):D.show?exShowHTML(D.show,"now"):exHeld()?exShowHTML(exHeld(),"held"):exEmptyHTML();
  const f=focus!==false&&EX.el.querySelector(typeof focus==="string"?focus:"[data-ex-focus]"); if(f) try{ f.focus({preventScroll:true}); }catch(e){}
  if(EX.view==="show") exMaybeAsk(); }
const exReduced=()=>{ try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){ return false; } };
function exAlong(dir){ const r=EX.el&&EX.el.querySelector(".ex-rail"),p=r&&r.querySelector(".ex-piece"); if(!r||!p) return false;
  const horiz=r.scrollWidth>r.clientWidth+2; if(!horiz) return false;
  r.scrollBy({left:dir*(p.getBoundingClientRect().width+40),behavior:exReduced()?"auto":"smooth"}); return true; }
function exClick(e){ const q=s=>e.target.closest(s);
  const it=q("[data-ex-item]"); if(it){ openItemAnywhere(it.dataset.exItem); return; }
  const ps=q("[data-ex-past]"); if(ps){ EX.view="past"; EX.open=ps.dataset.exPast; exRender(); EX.el.scrollTop=0; return; }
  const b=q("[data-ex]"); if(!b) return; const a=b.dataset.ex;
  if(a==="close") return placeClose();
  if(a==="archive"){ EX.view="archive"; exRender(); EX.el.scrollTop=0; return; }
  if(a==="show"){ EX.view="show"; exRender(); return; }
  if(a==="retry"){ EX.tried=""; EX.ask="idle"; exAsk(); return; }
  if(a==="prev"||a==="next") exAlong(a==="prev"?-1:1); }
placeRegister({id:"exhibitions",name:"Exhibitions",icon:"🖼",blurb:"This week's show, hung from your own shelves",
  open(){ const el=document.createElement("div"); el.id="exhibitions"; el.className="th-place ex-place"; el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); el.setAttribute("aria-label","Exhibitions");
    el.addEventListener("click",exClick); document.body.appendChild(el); EX.el=el; EX.view="show"; exRender(); },
  close(){ if(EX.el) EX.el.remove(); EX.el=null; },
  onKey(e){ if((e.key==="ArrowRight"||e.key==="ArrowLeft")&&EX.view!=="archive"){ if(exAlong(e.key==="ArrowRight"?1:-1)){ e.preventDefault(); return true; } return false; }
    if(e.key!=="Escape") return false;
    if(EX.view==="past"){ EX.view="archive"; exRender(); return true; }
    if(EX.view==="archive"){ EX.view="show"; exRender(); return true; }
    return false; }});

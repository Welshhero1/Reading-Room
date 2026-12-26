/* ================================================================== */
/* Reader                                                              */
/* ================================================================== */
const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrowMQ=window.matchMedia("(max-width:760px)");
const readerEl=document.getElementById("reader"),bookEl=document.getElementById("book"),pagesEl=document.getElementById("pages");
const prevBtn=document.getElementById("prevPage"),nextBtn=document.getElementById("nextPage"),pagenoEl=document.getElementById("pageno");
let spread=0,readingBook=null,flipping=false;
function spineSwatch(b){ return ownTouch(b)?`<span class="sp gold"></span>`:`<span class="sp" style="background:${b.col}"></span>`; }
function renderSourcePages(b){
  const W=WINGS[b.w],K=KINDS[b.kind],onList=myList.includes(b.id),url=safeUrl(b.url);
  bookEl.style.setProperty("--book-col",b.col); bookEl.classList.remove("golden");
  pagesEl.innerHTML=`
  <section class="page left src" data-p="0">
    <div><span class="wing-chip" style="--wc:${W.color}">${W.name} · Links &amp; notebooks</span></div>
    <div class="fresh-row"><span class="kind-pill" style="--kc:${K.col}">${esc(K.label)}</span><span class="status-pill out">${esc(b.cad)}</span></div>
    ${b.nb?"":`<p class="free-note">Free to access: no subscription or account needed.</p>`}
    <h1 class="bk-title" id="bk-title">${esc(b.st)}</h1>
    <div class="bk-author">${esc(b.a)}</div>
    <a class="golink" href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="--kc:${K.col}">${esc(K.cta)} <span aria-hidden="true">↗</span></a>${b.yt?`<a class="golink" href="${esc(safeUrl(b.yt))}" target="_blank" rel="noopener noreferrer" style="--kc:#b3201b;margin-left:8px">Watch on YouTube <span aria-hidden="true">↗</span></a>`:""}
    <p class="url-line">${esc(hostOf(url))}${b.nb?" · opens with your Google account":""}${/substack\.com|oneusefulthing|dwarkesh\.com/.test(url)||b.kind==="substack"?" · opens the latest posts. If it asks you to subscribe, you are signed out of Substack in that browser: sign in once there":""}</p>
    <div class="src-acts">
      <button class="act primary ${onList?"onlist":""}" data-act="list">${onList?"On your list ✓":"Save to my reading list"}</button>
      ${b.nb?`<button class="act" data-act="nbedit">Edit</button><button class="act" data-act="nbremove">Remove</button>`:""}
      <button class="act" data-act="close">Put it back</button>
    </div>
    <span class="folio">i</span>
  </section>
  <section class="page right" data-p="1">
    ${b.nb?"":`<p class="bk-hook" style="margin-top:0">${esc(b.hook)}</p>`}
    <h2>${b.nb?"Your note":"What it is"}</h2><p class="dropcap">${esc(b.syn)}</p>
    <h2>${b.nb?"Why it's here":"Why follow it"}</h2><p>${esc(b.why)}</p>
    <h2>Where to start</h2><p>${esc(b.best)}</p>
    <span class="folio">ii</span>
  </section>`;
  applySpread();
}
function renderSeriesPages(b){
  const W=WINGS[b.w],onList=myList.includes(b.id),own=ownedVols(b),n=b.vols.length,sum=ownSummary(b);
  bookEl.style.setProperty("--book-col",b.col); bookEl.classList.toggle("golden",own.length===n);
  const row=v=>{ const o=ownedRaw(v.id),bk=BY_ID[v.id]; return `<li class="vol ${o?"own":""}"><span class="vn">${v.n}</span><span class="vt"><b>${esc(v.t)}</b><small>${esc(v.y)}${v.note?` · ${esc(v.note)}`:""}${bk?` · <button class="vlink" data-open="${bk.id}">more about it</button>`:""}</small></span><button class="vown ${o?"on":""}" data-vown="${v.id}" aria-pressed="${o}" aria-label="${o?"You own":"Mark as owned:"} ${esc(v.t)}">${o?"★ Mine":"☆ Own it?"}</button></li>`; };
  const half=n<=5?n:Math.ceil(n/2),A=b.vols.slice(0,half),B=b.vols.slice(half);
  pagesEl.innerHTML=`
  <section class="page left" data-p="0">
    <div><span class="wing-chip" style="--wc:${W.color}">${W.name} · Series</span></div>
    <div class="fresh-row"><span class="rank-badge">Series · ${n} books</span><span class="status-pill out">${esc(b.y)}</span></div>
    <h1 class="bk-title" id="bk-title">${esc(b.t)}</h1>
    <div class="bk-author">${esc(b.a)}</div>
    ${sum?`<p class="own-note">★ ${esc(sum)}${own.length<n?", on your shelves at home":""}.</p>`:`<div class="orn" aria-hidden="true">✦ ✦ ✦</div>`}
    <p class="bk-hook" style="margin-top:12px">${esc(b.hook)}</p>
    <dl class="meta"><div><dt>Books</dt><dd>${n}</dd></div><div><dt>Reading level</dt><dd>${b.lvl}</dd></div><div><dt>Commitment</dt><dd>A long series</dd></div></dl>
    <span class="folio">i</span>
  </section>
  <section class="page right" data-p="1">
    ${b.awards.length?`<p class="award-ribbon">🏅 ${b.awards.map(esc).join(" · ")}</p>`:""}
    <h2>About the series</h2><p class="dropcap">${esc(b.syn)}</p>
    <h2>Why read it</h2><p>${esc(b.why)}</p>
    <h2>Where to start</h2><p>${esc(b.best)}</p>
    <span class="folio">ii</span>
  </section>
  <section class="page left" data-p="2">
    <h2>Reading order</h2><ol class="vols">${A.map(row).join("")}</ol>
    <p class="hint">Tap “Own it?” for any book you have at home. It turns gold here and on the Series Book.</p>
    <span class="folio">iii</span>
  </section>
  <section class="page right" data-p="3">
    ${B.length?`<h2>Reading order, continued</h2><ol class="vols">${B.map(row).join("")}</ol>`:`<h2>Your copies</h2><p>${esc(sum||"You don't have any of these at home yet.")}</p>`}
    <div class="actions">
      <button class="act primary ${onList?"onlist":""}" data-act="list">${onList?"On your reading list ✓ (remove)":"Add the series to my reading list"}</button>
      <button class="act" data-act="close">Put it back on the shelf</button>
    </div>
    <span class="folio">iv</span>
  </section>`;
  applySpread();
}
function renderPages(b){
  if(b.source) return renderSourcePages(b);
  if(b.series) return renderSeriesPages(b);
  const W=WINGS[b.w], onList=myList.includes(b.id), own=isOwned(b.id);
  bookEl.style.setProperty("--book-col",b.col); bookEl.classList.toggle("golden",own);
  const rel=b.like.map(id=>BY_ID[id]).filter(Boolean).map(r=>`<li><button class="rel" data-open="${r.id}">${spineSwatch(r)}<span><b>${esc(r.st)}${isOwned(r.id)?" ★":""}</b><span>${esc(r.a)} · ${WINGS[r.w].name}</span></span></button></li>`).join("");
  pagesEl.innerHTML=`
  <section class="page left" data-p="0">
    <div><span class="wing-chip" style="--wc:${W.color}">${b.fresh?(b.start?(b.w==="ai"?`${W.name} · Multi-agent learning path`:`${W.name} · Start here`):b.w==="lead"?`${W.name} · Latest AI + DevOps`:`${W.name} · New &amp; coming soon`):`${W.name} shelf`}</span>${own?`<span class="gold-badge">★ Golden book</span>`:""}</div>
    ${b.fresh?`<div class="fresh-row"><span class="rank-badge">${b.start?(b.w==="ai"?`Step ${b.rank} of ${BOOKS.filter(x=>x.start&&x.w==="ai").length} on your multi-agent path`:`Read #${b.rank} in your first 90 days`):`#${b.rank} most exciting`}</span><span class="status-pill ${b.status}">${esc(b.when)}</span></div>`:""}
    <h1 class="bk-title" id="bk-title">${esc(b.st)}</h1>
    ${b.sub?`<p class="bk-sub">${esc(b.sub)}</p>`:""}
    <div class="bk-author">${esc(b.a)} <a class="cover-link" href="https://openlibrary.org/search?q=${encodeURIComponent(b.t.split(":")[0]+" "+b.a.split(/[&,(]/)[0])}" target="_blank" rel="noopener noreferrer">Real cover ↗</a></div>
    ${own?`<p class="own-note">You have this one on your shelf at home, so you can start reading it today.</p>`:`<div class="orn" aria-hidden="true">✦ ✦ ✦</div>`}
    <p class="bk-hook" style="margin-top:12px">${esc(b.hook)}</p>
    <dl class="meta">
      <div><dt>${b.fresh&&!b.start?(b.status==="coming"?"Release":"Released"):"First published"}</dt><dd>${b.fresh&&!b.start?esc(b.dateText||fmtDate(b.date)):esc(b.y)}</dd></div>
      <div><dt>Reading level</dt><dd>${b.lvl}</dd></div>
      <div><dt>Commitment</dt><dd>${LEN_TEXT[b.len]}</dd></div>
    </dl>
    <ul class="tags">${b.tags.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>
    <span class="folio">i</span>
  </section>
  <section class="page right" data-p="1">
    ${b.inSeries&&BY_ID[b.inSeries]?`<p class="series-note">Book ${b.serN} of <button class="vlink" data-open="${b.inSeries}">${esc(BY_ID[b.inSeries].t)}, a series of ${BY_ID[b.inSeries].vols.length} →</button></p>`:""}
    ${AWARDS[b.id]?`<p class="award-ribbon">🏅 Award winner · ${esc(AWARDS[b.id])}</p>`:""}
    <h2>About the book</h2>
    <p class="dropcap">${esc(b.syn)}</p>
    <span class="folio">ii</span>
  </section>
  <section class="page left" data-p="2">
    ${b.fresh?`<h2>${b.start?(b.w==="ai"?"Where it fits in the path":"Why read it now"):"Why it's exciting"}</h2><p>${esc(b.buzz)}</p>`:""}${b.note?`<h2>Your note</h2><p>${esc(b.note)}</p>`:""}<h2>Why read it</h2><p>${esc(b.why)}</p>
    <h2>Best for</h2><p>${esc(b.best)}</p>
    <h2>How it reads</h2><p><b>${b.lvl}.</b> ${LEVEL_TEXT[b.lvl]} Plan on ${LEN_TEXT[b.len].toLowerCase()}.</p>${b.fresh&&!b.start?`<p class="hint">Release dates were checked on 13 November 2026 and can still move.</p>`:""}
    <span class="folio">iii</span>
  </section>
  <section class="page right" data-p="3">
    <h2>Shelved nearby</h2>
    <p class="hint">If this one appeals, open one of these next.</p>
    <ul class="related">${rel}</ul>
    <div class="actions">
      <button class="act primary ${onList?"onlist":""}" data-act="list">${onList?"On your reading list ✓ (remove)":"Add to my reading list"}</button>
      <button class="act goldact ${own?"own":""}" data-act="own">${own?"★ I own a copy (tap to undo)":"☆ Mark as a book I own"}</button>
      <button class="act" data-act="close">Put it back on the shelf</button>
    </div>
    <span class="folio">iv</span>
  </section>`;
  applySpread();
}
function fmtDate(iso){ const d=new Date(iso+"T12:00:00Z"); return d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}); }
function maxSpread(){ return Math.max(0,Math.ceil(pagesEl.querySelectorAll(".page").length/2)-1); }
function applySpread(){
  const mx=maxSpread(); spread=Math.min(spread,mx);
  pagesEl.querySelectorAll(".page").forEach(p=>p.classList.toggle("off",Math.floor(+p.dataset.p/2)!==spread));
  prevBtn.disabled=spread===0; nextBtn.disabled=spread===mx;
  pagenoEl.textContent=mx===0?"Pages i–ii":spread===0?"Pages i–ii of iv":"Pages iii–iv of iv";
}
async function setSpread(n){
  if(flipping||n===spread||n<0||n>maxSpread()) return;
  if(reduceMotion||narrowMQ.matches){ spread=n; applySpread(); return; }
  flipping=true; const next=n>spread;
  const outP=pagesEl.querySelector(`.page[data-p="${next?spread*2+1:spread*2}"]`);
  try{ await outP.animate([{transform:"rotateY(0deg)"},{transform:`rotateY(${next?-90:90}deg)`}],{duration:240,easing:"ease-in"}).finished; }catch(e){}
  spread=n; applySpread();
  const inP=pagesEl.querySelector(`.page[data-p="${next?n*2:n*2+1}"]`);
  try{ await inP.animate([{transform:`rotateY(${next?90:-90}deg)`},{transform:"rotateY(0deg)"}],{duration:240,easing:"ease-out"}).finished; }catch(e){}
  flipping=false;
}
prevBtn.onclick=()=>setSpread(spread-1); nextBtn.onclick=()=>setSpread(spread+1);
let inkTimer=null;
function inkPages(){ if(!MAGIC.on||reduceMotion) return; bookEl.classList.remove("inking"); void bookEl.offsetWidth; bookEl.classList.add("inking"); clearTimeout(inkTimer); inkTimer=setTimeout(()=>bookEl.classList.remove("inking"),1800); }
function showReader(b){
  readingBook=b; spread=0; renderPages(b); readerEl.hidden=false; inkPages();
  bookEl.style.animation="none"; void bookEl.offsetWidth; bookEl.style.animation="";
  pagesEl.scrollTop=0; document.getElementById("closeBook").focus({preventScroll:true}); hideTip(); closeSortPop();
  Music.duck(true);
}
function hideReader(){ readerEl.hidden=true; readingBook=null; Music.duck(false); }
pagesEl.addEventListener("click",e=>{
  const o=e.target.closest("[data-open]"); if(o){ switchBook(BY_ID[o.dataset.open]); return; }
  const vo=e.target.closest("[data-vown]"); if(vo&&readingBook){ const id=vo.dataset.vown,v=!ownedRaw(id); setOwned(id,v); renderPages(readingBook); applySpread();
    const S=SERIES.find(x=>x.vols.some(q=>q.id===id)),vol=S&&S.vols.find(q=>q.id===id); toast(v?`★ ${vol?vol.t:"That book"} is now gold in your series`:`${vol?vol.t:"That book"} is no longer marked as yours`); return; }
  const a=e.target.closest("[data-act]"); if(!a||!readingBook) return;
  const act=a.dataset.act;
  if(act==="list"){ toggleList(readingBook.id); renderPages(readingBook); spread=readingBook.source?0:1; applySpread(); }
  if(act==="own"){ const v=!isOwned(readingBook.id); setOwned(readingBook.id,v); toast(v?`"${readingBook.st}" is now a golden book`:`"${readingBook.st}" is no longer marked as owned`); renderPages(readingBook); spread=1; applySpread(); }
  if(act==="close") putBack();
  if(act==="nbedit"){ const id=readingBook.nbId; putBack(); openNotebooks(null,id); }
  if(act==="nbremove"){ if(!a.dataset.armed){ a.dataset.armed="1"; a.textContent="Tap again to remove it"; a.classList.add("danger"); return; } const id=readingBook.nbId,t=readingBook.st; putBack().then(()=>removeNotebook(id,t)); }
});
document.getElementById("closeBook").onclick=()=>putBack();
readerEl.querySelector("[data-close]").onclick=()=>putBack();


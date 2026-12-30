
/* =====================================================================
   THE LIBRARIAN · TIME & MOOD · DAY & NIGHT · MONTHLY REFRESH
   ===================================================================== */
const libDrawer=document.getElementById("libDrawer"),guideBar=document.getElementById("guideBar");

/* ---------- time & mood: which books suit the moment ---------- */
const kindIsQuick=b=>b.source&&["youtube","podcast","newsletter","substack","notebook","magazine","site"].includes(b.kind);
const readable=b=>!(b.fresh&&!b.start&&b.status==="coming");
const tagText=b=>((b.tags||[]).join(" ")+" "+(b.hook||"")).toLowerCase();
const TIME_OPTS=[
  {k:"20m",l:"20 minutes",d:"a video, podcast, essay or a short book to dip into",f:b=>kindIsQuick(b)||(!b.series&&b.len==="Short"&&b.lvl==="Light")},
  {k:"evening",l:"An evening or two",d:"short books",f:b=>!b.source&&!b.series&&b.len==="Short"},
  {k:"flight",l:"A long flight",d:"gripping, not too heavy",f:b=>!b.source&&!b.series&&b.len!=="Long"&&b.lvl!=="Demanding"},
  {k:"commute",l:"A week of commutes",d:"medium-length books",f:b=>!b.source&&!b.series&&b.len==="Medium"},
  {k:"project",l:"A big project",d:"long books and whole series",f:b=>!b.source&&(b.len==="Long"||b.series)}];
const MOOD_OPTS=[
  {k:"light",l:"Something light",f:b=>b.lvl==="Light"||(b.source&&["youtube","podcast"].includes(b.kind))},
  {k:"think",l:"Make me think",f:b=>b.lvl==="Demanding"||(b.lvl==="Moderate"&&b.w!=="sf"&&!b.source)},
  {k:"escape",l:"Escape",f:b=>b.w==="sf"},
  {k:"wonder",l:"Wonder",f:b=>b.w==="sci"||(b.w==="sf"&&/space|cosmic|alien|contact|physics|time|universe|first/.test(tagText(b)))},
  {k:"lead",l:"Lead better",f:b=>b.w==="lead"||(b.w==="ai"&&/business|strategy|leader|work|organis|organiz|journalism|policy/.test(tagText(b)))},
  {k:"current",l:"Stay current",f:b=>(b.fresh&&!b.start)||(b.source&&!b.nb)}];
const MOOD={time:null,mood:null,own:false,ids:[],idx:-1};
function moodMatches(){
  const T=TIME_OPTS.find(x=>x.k===MOOD.time),M=MOOD_OPTS.find(x=>x.k===MOOD.mood);
  if(!T&&!M&&!MOOD.own) return null;
  return BOOKS.filter(b=>!b.inSeries&&(!T||(T.f(b)&&readable(b)))&&(!M||M.f(b))&&(!MOOD.own||ownTouch(b)));
}
function moodLabel(){ return [TIME_OPTS.find(x=>x.k===MOOD.time),MOOD_OPTS.find(x=>x.k===MOOD.mood)].filter(Boolean).map(x=>x.l).concat(MOOD.own?["Books I own"]:[]).join(" · "); }
function setMood(part,k){
  if(part==="own") MOOD.own=!MOOD.own; else MOOD[part]=MOOD[part]===k?null:k;
  const list=moodMatches();
  if(!list){ MOOD.ids=[]; MOOD.idx=-1; glowSet(null); renderMoodPanel(); renderGuide(); return; }
  // order: by bookcase, then the shelf's own order, so "Next" walks along the room
  const shelfIx=b=>{ if(!has3D) return 0; const o=books3d.find(x=>x.b===b); if(!o) return 999; const c=cases[o.caseKey],key=grpOf(b); return key?SPECIAL[o.caseKey].indexOf(key)*100+c.sp[key].order.indexOf(o):1000+c.order.indexOf(o); };
  const gi=g=>(GENRES.indexOf(g)-GENRES.indexOf(currentGenre())+GENRES.length)%GENRES.length;
  list.sort((a,b)=>gi(a.w)-gi(b.w)||shelfIx(a)-shelfIx(b));
  MOOD.ids=list.map(b=>b.id); MOOD.idx=-1;
  glowSet(new Set(MOOD.ids)); renderMoodPanel(); renderGuide();
}
function clearMood(){ MOOD.time=MOOD.mood=null; MOOD.own=false; MOOD.ids=[]; MOOD.idx=-1; glowSet(null); renderMoodPanel(); renderGuide(); }
function moodNext(dir=1){
  if(!MOOD.ids.length) return;
  MOOD.idx=(MOOD.idx+dir+MOOD.ids.length)%MOOD.ids.length;
  const b=BY_ID[MOOD.ids[MOOD.idx]]; renderGuide(); closeDrawers(); if(b) visitBook(b);
}
function renderMoodPanel(){
  const el=document.getElementById("moodBox"); if(!el) return;
  const chip=(part,o)=>`<button class="chip moodchip" data-mood="${part}:${o.k}" aria-pressed="${MOOD[part]===o.k}" ${o.d?`title="${esc(o.d)}"`:""}>${o.l}</button>`;
  let res="";
  if(MOOD.ids.length||moodMatches()){
    const by={}; MOOD.ids.forEach(id=>{ const w=BY_ID[id].w; by[w]=(by[w]||0)+1; });
    res=MOOD.ids.length?`<div class="mood-res"><p><b>${MOOD.ids.length}</b> ${MOOD.ids.length===1?"book is":"books are"} glowing on the shelves.</p><div class="mood-wings">${GENRES.filter(g=>by[g]).map(g=>`<button class="chip" data-mood-wing="${g}" style="--wc:${WINGS[g].color}"><span class="wdot"></span>${WINGS[g].short} · ${by[g]}</button>`).join("")}</div>
      <div class="mood-acts"><button class="tool-btn" data-mood-next>Show me the first ▸</button><button class="tool-btn ghost" data-mood-clear>Clear</button></div></div>`
      :`<div class="mood-res"><p>Nothing on the shelves fits all of that. Try loosening one choice.</p><div class="mood-acts"><button class="tool-btn ghost" data-mood-clear>Clear</button></div></div>`;
  }
  el.innerHTML=`<div class="mood-row"><span class="mood-h">I have</span>${TIME_OPTS.map(o=>chip("time",o)).join("")}</div>
    <div class="mood-row"><span class="mood-h">I'd like</span>${MOOD_OPTS.map(o=>chip("mood",o)).join("")}</div>
    <div class="mood-row"><button class="chip goldchip" data-mood="own:x" aria-pressed="${MOOD.own}">★ Only books I own</button></div>${res}`;
}
document.getElementById("moodBox").addEventListener("click",e=>{
  const c=e.target.closest("[data-mood]"); if(c){ const [p,k]=c.dataset.mood.split(":"); setMood(p,k); return; }
  if(e.target.closest("[data-mood-next]")){ moodNext(1); return; }
  if(e.target.closest("[data-mood-clear]")){ clearMood(); return; }
  const w=e.target.closest("[data-mood-wing]"); if(w){ const g=w.dataset.moodWing; closeDrawers(); if(has3D) jumpTo(g); else { catWing=g; renderCatalogue(); openDrawer(catDrawer); } }
});

/* ---------- glowing books on the shelf ---------- */
const GLOW={on:false,set:null,col:null,haloMat:null,haloGeo:null,dimPage:null};
function haloTex(){ return canvasTex(128,256,(g,W,H)=>{ const pad=26; g.clearRect(0,0,W,H);
  for(let i=pad;i>0;i--){ const a=Math.pow(1-i/pad,2)*.55; g.strokeStyle=`rgba(190,230,255,${a})`; g.lineWidth=2; g.beginPath(); g.roundRect?g.roundRect(pad-i,pad-i,W-2*(pad-i),H-2*(pad-i),8):g.rect(pad-i,pad-i,W-2*(pad-i),H-2*(pad-i)); g.stroke(); } }); }
function glowLook(o){
  const m=o.mesh.material; if(!m||!m[4]) return;
  const spine=m[4],back=m[1];
  if(!o._g) o._g={sc:spine.color.clone(),se:spine.emissive.clone(),si:spine.emissiveIntensity,sm:spine.emissiveMap,bc:back.color.clone(),pm:[m[2],m[3],m[5]]};
  const st=!GLOW.on?0:GLOW.set.has(o.b.id)?1:-1; o.glowState=st;
  spine.color.copy(o._g.sc); back.color.copy(o._g.bc); m[2]=o._g.pm[0]; m[3]=o._g.pm[1]; m[5]=o._g.pm[2];
  if(st===1){ if(!GLOW.col) GLOW.col=lin("#9fd8ff"); spine.emissive.copy(GLOW.col); if(spine.emissiveMap!==spine.map){ spine.emissiveMap=spine.map; spine.needsUpdate=true; } spine.emissiveIntensity=.55; }
  else { spine.emissive.copy(o._g.se); if(spine.emissiveMap!==o._g.sm){ spine.emissiveMap=o._g.sm; spine.needsUpdate=true; } spine.emissiveIntensity=o._g.si;
    if(st===-1){ spine.color.multiplyScalar(.2); back.color.multiplyScalar(.22);
      if(!GLOW.dimPage) GLOW.dimPage=new THREE.MeshStandardMaterial({color:lin("#3a3226"),roughness:.95}); m[2]=m[3]=m[5]=GLOW.dimPage; } }
  // a soft halo round the spine
  if(st===1&&!o.halo){ if(!GLOW.haloMat){ GLOW.haloMat=new THREE.MeshBasicMaterial({map:haloTex(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.9}); GLOW.haloGeo=new THREE.PlaneGeometry(1,1); }
    const h=new THREE.Mesh(GLOW.haloGeo,GLOW.haloMat); const pad=26/128; h.scale.set(o.th/(1-2*pad),o.h/(1-2*26/256),1); h.position.z=o.d/2+.003; h.renderOrder=2; o.mesh.add(h); o.halo=h; }
  if(st!==1&&o.halo){ o.mesh.remove(o.halo); o.halo=null; }
  o.glT=st===1?1:0; if(o.gl===undefined) o.gl=0;
}
function glowSet(set){
  GLOW.on=!!set; GLOW.set=set;
  if(!has3D||!scene) return;
  books3d.forEach(glowLook);
}
function updateGlow(){
  if(!GLOW.on) return;
  const k=reduceMotion?.6:.5+.32*Math.sin(elapsed*2.4);
  books3d.forEach(o=>{ if(o.glowState===1&&o.mesh.material[4]) o.mesh.material[4].emissiveIntensity=k; });
  if(GLOW.haloMat) GLOW.haloMat.opacity=reduceMotion?.8:.55+.4*Math.sin(elapsed*2.4);
}

/* ---------- the guide bar: librarian's picks or the mood glow ---------- */
let guideMode=null;
function renderGuide(){
  if(MOOD.ids.length){ guideMode="mood";
    guideBar.innerHTML=`<span class="gb-ic" aria-hidden="true">🕯</span><span class="gb-txt"><b>${esc(moodLabel())}</b> · ${MOOD.ids.length} glowing${MOOD.idx>=0?` · ${MOOD.idx+1} of ${MOOD.ids.length}`:""}</span>
      <button data-gb="prev" aria-label="Previous glowing book">◂</button><button data-gb="next">${MOOD.idx<0?"Show me":"Next"} ▸</button><button data-gb="mood">Change</button><button data-gb="clear" aria-label="Stop the glow">×</button>`;
  } else if(LIB.picks.length){ guideMode="lib";
    guideBar.innerHTML=`<span class="gb-ic" aria-hidden="true">🦉</span><span class="gb-txt">The librarian suggests</span>${LIB.picks.slice(0,3).map(id=>`<button data-gb-book="${id}">${esc(BY_ID[id].st)}</button>`).join("")}<button data-gb="lib">Ask again</button><button data-gb="dismiss" aria-label="Hide the suggestions">×</button>`;
  } else { guideMode=null; guideBar.innerHTML=""; }
  guideBar.hidden=!guideMode; document.body.classList.toggle("has-guide",!!guideMode);
}
guideBar.addEventListener("click",e=>{
  const bk=e.target.closest("[data-gb-book]"); if(bk){ const b=BY_ID[bk.dataset.gbBook]; if(b) visitBook(b); return; }
  const a=e.target.closest("[data-gb]"); if(!a) return; const k=a.dataset.gb;
  if(k==="next") moodNext(1); else if(k==="prev") moodNext(-1); else if(k==="clear") clearMood(); else if(k==="mood"||k==="lib") openLibrarian(k==="mood");
  else if(k==="dismiss"){ LIB.picks=[]; renderGuide(); }
});

/* ---------- the librarian ---------- */
const LIB={sample:null,dict:null,ready:false,turns:[],busy:false,ctrl:null,picks:[],listening:false,err:""};
const libLog=document.getElementById("libLog"),libInput=document.getElementById("libInput"),libMic=document.getElementById("libMic");
const LIB_STARTERS=["How do I get around the room?","I've got a week of commutes and want something like Murderbot","What should I read in my first month as a director?","Something quick I already own","A free podcast on AI agents for my drive","Hard science fiction that will blow my mind"];
async function initLibrarian(){
  try{ if(window.claude&&typeof window.claude.use==="function"){ const [s,d]=await Promise.all([window.claude.use("sample").catch(()=>null),window.claude.use("dictation").catch(()=>null)]); LIB.sample=s; LIB.dict=d; } }catch(e){}
  LIB.ready=true;
  if(LIB.dict){ libMic.hidden=false;
    try{ LIB.dict.onPartial(({text})=>{ libInput.value=(LIB.base?LIB.base+" ":"")+text; });
      LIB.dict.onFinal(({text})=>{ LIB.base=((LIB.base?LIB.base+" ":"")+text).trim(); libInput.value=LIB.base; });
      LIB.dict.onState(({state})=>{ LIB.listening=state==="listening"; libMic.classList.toggle("on",LIB.listening); libMic.setAttribute("aria-pressed",String(LIB.listening));
        if(!LIB.listening&&LIB.autoSend&&libInput.value.trim()){ LIB.autoSend=false; libAsk(libInput.value); } }); }catch(e){ libMic.hidden=true; } }
  renderLib();
}
libMic.onclick=()=>{ const d=LIB.dict; if(!d) return;
  if(LIB.listening){ LIB.autoSend=true; d.stop().catch(()=>{}); return; }
  LIB.base=libInput.value.trim(); LIB.autoSend=false;
  d.start().catch(e=>{ if(e&&e.code==="not_granted"){ libMic.hidden=true; toast("No problem, type your question instead."); } }); };
function openLibrarian(focusMood){ renderMoodPanel(); renderLib(); openDrawer(libDrawer);
  setTimeout(()=>{ if(focusMood){ const f=libDrawer.querySelector(".moodchip"); if(f) f.focus({preventScroll:true}); } else libInput.focus({preventScroll:true}); },320); }
document.getElementById("openLib").onclick=()=>libDrawer.classList.contains("open")?closeDrawers():openLibrarian(false);

function libCatalogue(){
  const cut=(s,n)=>{ s=String(s||"").replace(/\s+/g," ").trim(); return s.length>n?s.slice(0,n-1)+"…":s; };
  return BOOKS.filter(b=>!b.inSeries).map(b=>{
    const p=[b.id,cut(b.t,90),cut(b.a,50),WINGS[b.w].short];
    if(b.source) p.push(b.nb?"the reader's own NotebookLM notebook":`free ${KINDS[b.kind].label}`);
    else if(b.series) p.push(`series of ${b.vols.length}, ${b.y}`,b.lvl);
    else p.push(b.y,b.lvl,b.len==="Short"?"short":b.len==="Medium"?"medium length":"long");
    if(b.fresh&&!b.source) p.push(b.start?(b.w==="ai"?`multi-agent learning path step ${b.rank}`:`first-90-days pick #${b.rank}`):b.status==="coming"?`not out yet: ${b.when||b.dateText||b.date}`:`new: ${b.when||b.date||""}`);
    if(b.tags&&b.tags.length) p.push(b.tags.slice(0,5).join("/"));
    if(ownTouch(b)) p.push(isOwned(b.id)?"OWNED (on the reader's shelf at home)":"PARTLY OWNED: "+ownSummary(b));
    if(myList.includes(b.id)) p.push("on the reading list");
    p.push(cut(b.hook||b.syn,140));
    return p.filter(Boolean).join(" | ").replace(/\n/g," ");
  }).join("\n");
}
function libPreamble(){
  const today=new Date().toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});
  const where=has3D?(cam.mode==="shelf"?`standing at the ${WINGS[shelf.g].name} bookcase`:`in the middle of the room, facing the ${WINGS[currentGenre()].name} bookcase`):"browsing the catalogue";
  return `You are the Librarian of a private, slightly enchanted reading room: a round library with four bookcases (AI, Science Fiction, Science, Leadership & DevOps). Every bookcase has a top shelf of free links (videos, podcasts, newsletters, sites, plus the reader's own NotebookLM notebooks) and a shelf of new and upcoming books. The reader has just become a director in a DevOps organisation, leading AI work and managing teams. Today is ${today}. The reader is ${where}.

Help the reader choose what to read, watch or listen to next. Rules:
- Recommend ONLY items from the catalogue below. Never invent books.
- Refer to every item you recommend with its id in double square brackets, e.g. [[dune]]. The room turns these into buttons and flies the reader to the first one, so put your best pick first.
- Usually give 1 to 3 picks. Say in a sentence why each one fits what they asked (length, mood, difficulty, relevance to their new role).
- Use the length and difficulty data for time limits: short = a few evenings, medium = a week or two, long = a longer commitment. For 20 to 60 minutes, suggest links (videos, podcasts, essays) rather than books.
- Books marked OWNED are on the reader's shelf at home, so they can start tonight. Mention it when it helps. Books marked "not out yet" can't be read yet; say so if you mention one.
- Series are listed as one item; the reader opens it to see the reading order.
- Keep it short: under 120 words, warm and a little bookish, British English, plain text, no headings, no markdown lists.
- If the request is too vague to pick well, make your best guess and ask one short follow-up question at the end.

Catalogue (id | title | author | bookcase | details | summary):
${libCatalogue()}`;
}
function libInputMsgs(q){
  const t=LIB.turns.slice(-6),msgs=[];
  t.forEach((x,i)=>{ msgs.push({role:"user",content:i===0?libPreamble()+"\n\nThe reader asks: "+x.q:x.q}); msgs.push({role:"assistant",content:x.a||"(no answer)"}); });
  msgs.push({role:"user",content:t.length?q:libPreamble()+"\n\nThe reader asks: "+q});
  return msgs;
}
function libRich(text,done){
  // [[id]] → book buttons; hide a half-typed [[ at the end while streaming
  let s=String(text||""); if(!done) s=s.replace(/\[\[[^\]]*$/,"");
  const parts=s.split(/(\[\[[^\]]+\]\])/g);
  return parts.map(p=>{ const m=p.match(/^\[\[([^\]]+)\]\]$/); if(!m) return esc(p).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\n/g,"<br>");
    let b=BY_ID[m[1].trim()]; if(b&&b.inSeries&&BY_ID[b.inSeries]) b=BY_ID[b.inSeries]; if(!b) return "";
    return `<button class="lib-book" data-lib-go="${b.id}">${spineSwatch(b)}<span><b>${esc(b.st)}</b><small>${esc(b.series?b.a+" · series":b.source?KINDS[b.kind].label:b.a)}${isOwned(b.id)?" · ★ yours":""}</small></span></button>`; }).join("");
}
function picksOf(text){ const out=[]; String(text||"").replace(/\[\[([^\]]+)\]\]/g,(_,id)=>{ let b=BY_ID[id.trim()]; if(b&&b.inSeries&&BY_ID[b.inSeries]) b=BY_ID[b.inSeries]; if(b&&!out.includes(b.id)) out.push(b.id); }); return out; }
function renderLib(){
  const st=document.getElementById("libStatus");
  st.textContent=!LIB.ready?"Waking the librarian…":LIB.sample?"":"The librarian can't think aloud in this view, so answers come from a simple shelf search.";
  if(!LIB.turns.length){
    libLog.innerHTML=`<div class="lib-msg lib-a"><p>Good ${dayGreeting()}. Tell me how much time you have, what you're in the mood for, or a book you loved, and I'll find something on these shelves and take you to it.</p></div>
      <div class="lib-starters">${LIB_STARTERS.map(s=>`<button class="chip" data-lib-q="${esc(s)}">${esc(s)}</button>`).join("")}</div>`;
    return;
  }
  libLog.innerHTML=LIB.turns.map((t,i)=>`<div class="lib-msg lib-q"><p>${esc(t.q)}</p></div><div class="lib-msg lib-a${t.err?" err":""}">${t.a||t.live?`<p>${libRich(t.a||t.live,!!t.a)}</p>`:`<p class="thinking"><span></span><span></span><span></span> ${esc(t.status||"Looking along the shelves…")}</p>`}</div>`).join("");
  libLog.scrollTop=libLog.scrollHeight;
}
async function libAsk(q){
  q=String(q||"").trim(); if(!q||LIB.busy) return;
  libInput.value=""; LIB.base="";
  const turn={q,a:"",live:""}; LIB.turns.push(turn); renderLib();
  if(!LIB.ready) await new Promise(r=>{ const t=setInterval(()=>{ if(LIB.ready){ clearInterval(t); r(); } },100); setTimeout(()=>{ clearInterval(t); r(); },4000); });
  LIB.busy=true; document.getElementById("libSend").disabled=true;
  if(!LIB.sample){ turn.a=localLibrarian(q); }
  else {
    LIB.ctrl=new AbortController();
    try{
      const r=await LIB.sample(libInputMsgs(q),{signal:LIB.ctrl.signal,cache:false,modelTier:"complex",onText:({text})=>{ if(text&&text!=="Thinking..."){ turn.live=text; renderLib(); } else { turn.status="Thinking it over…"; renderLib(); } }});
      turn.a=(r&&r.text)||turn.live||"";
      if(!turn.a.trim()) turn.a=localLibrarian(q);
    }catch(e){
      if(e&&e.code==="not_granted"){ LIB.sample=null; turn.a=localLibrarian(q); }
      else if(e&&e.code==="rate_limited"){ turn.a="I've been asked a great deal in a short time. Give me a minute and ask again. Meanwhile, here's what a quick look along the shelves finds:\n"+localLibrarian(q,true); }
      else if(e&&e.name==="AbortError"){ turn.a=turn.live||"(stopped)"; }
      else { turn.a=(e&&e.text)||localLibrarian(q); }
    }
  }
  turn.live=""; LIB.busy=false; document.getElementById("libSend").disabled=false; renderLib();
  const picks=picksOf(turn.a);
  if(picks.length){ LIB.picks=picks; if(MOOD.ids.length) clearMood(); renderGuide();
    const first=BY_ID[picks[0]];
    /* v15: she no longer walks you to a pick unless you ask; the picks stay as buttons */ }
}
function libGo(id){ const b=BY_ID[id]; if(!b) return; closeDrawers(); closeSortPop(); visitBook(b); }
libLog.addEventListener("click",e=>{ const g=e.target.closest("[data-lib-go]"); if(g){ libGo(g.dataset.libGo); return; } const s=e.target.closest("[data-lib-q]"); if(s) libAsk(s.dataset.libQ); });
document.getElementById("libForm").onsubmit=e=>{ e.preventDefault(); if(LIB.listening&&LIB.dict){ LIB.autoSend=true; LIB.dict.stop().catch(()=>{}); return; } libAsk(libInput.value); };
document.getElementById("libClear").onclick=()=>{ if(LIB.ctrl) LIB.ctrl.abort(); LIB.turns=[]; LIB.picks=[]; renderGuide(); renderLib(); libInput.focus(); };

/* a simple fallback when Claude can't be asked from this view */
function localLibrarian(q,short){
  const t=q.toLowerCase(),words=t.match(/[a-z0-9']{3,}/g)||[],stop=new Set("the and for something want with that this like book books read reading have some what about into from your just more really good best give find need".split(" "));
  const kw=words.filter(w=>!stop.has(w));
  const time=/20 ?min|half an hour|quick|lunch|drive|walk/.test(t)?"20m":/evening|tonight|weekend/.test(t)?"evening":/flight|plane|holiday/.test(t)?"flight":/commut|week/.test(t)?"commute":/epic|big|month|series/.test(t)?"project":null;
  const mood=/light|fun|easy|cosy|cozy/.test(t)?"light":/think|deep|challeng|hard/.test(t)?"think":/escape|fiction|sci-?fi|space opera/.test(t)?"escape":/wonder|awe|universe|science/.test(t)?"wonder":/lead|team|director|manag|devops|work/.test(t)?"lead":/new|latest|current|news/.test(t)?"current":null;
  const T=TIME_OPTS.find(x=>x.k===time),M=MOOD_OPTS.find(x=>x.k===mood),own=/own|at home|i have/.test(t);
  const named=BOOKS.find(b=>{ if(b.inSeries||b.source) return false; const k=tkey(b),f=k.split(" ")[0]; return (k.length>3&&t.includes(k))||(f.length>=6&&new RegExp("\\b"+f.replace(/[^a-z0-9]/g,"")+"\\b").test(t)); });
  const scored=BOOKS.filter(b=>!b.inSeries&&b!==named&&(!T||(T.f(b)&&readable(b)))&&(!M||M.f(b))&&(!own||ownTouch(b))).map(b=>{
    const hay=(b.t+" "+b.a+" "+tagText(b)+" "+(b.syn||"")).toLowerCase(); let s=0; kw.forEach(w=>{ if(hay.includes(w)) s+=1; });
    if(named){ if(b.w===named.w) s+=1; if((named.like||[]).includes(b.id)||(b.like||[]).includes(named.id)) s+=4; }
    if(ownTouch(b)) s+=.3; return {b,s}; }).sort((x,y)=>y.s-x.s||x.b.pick-y.b.pick);
  const picks=scored.slice(0,3).map(x=>x.b);
  if(!picks.length) return "I couldn't find a good match for that on these shelves. Try telling me how long you have or what kind of mood you're in.";
  return (short?"":"A quick look along the shelves suggests ")+picks.map(b=>`[[${b.id}]]`).join(" ")+(short?"":(named?` (near ${named.st} on the shelves).`:"."));
}
function dayGreeting(){ const h=DAYN.hour; return h<5?"evening":h<12?"morning":h<18?"afternoon":"evening"; }

/* ---------- day & night ---------- */
const DAYN={over:null,hour:12,elev:30,day:1,dusk:0,month:new Date().getMonth(),date:new Date(),candle:1,fire:1,phase:"Day",tex:null,cv:null,parts:[],lastSky:0,lastDraw:0,winLights:[],sconces:[],ocTex:null,season:"autumn",moonPh:0,amb:null,hemi:null,cl:null};
const LONDON={lat:51.5074,lon:-.1278};
function sunElevation(d){
  const rad=Math.PI/180,day=(d-Date.UTC(d.getUTCFullYear(),0,1))/864e5,g=2*Math.PI/365*(day-1+(d.getUTCHours()-12)/24);
  const decl=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const eqt=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const tst=d.getUTCHours()*60+d.getUTCMinutes()+eqt+4*LONDON.lon,ha=(tst/4-180)*rad,lat=LONDON.lat*rad;
  const cz=Math.sin(lat)*Math.sin(decl)+Math.cos(lat)*Math.cos(decl)*Math.cos(ha);
  return {elev:90-Math.acos(Math.max(-1,Math.min(1,cz)))/rad,ha:tst/4-180};
}
function moonPhase(d){ const syn=29.530588853,ref=Date.UTC(2000,0,6,18,14); return (((d-ref)/864e5)%syn+syn)%syn/syn; }
function londonHour(d){ try{ const p=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",hour:"numeric",minute:"numeric",hour12:false}).formatToParts(d); const h=+p.find(x=>x.type==="hour").value%24,m=+p.find(x=>x.type==="minute").value; return h+m/60; }catch(e){ return d.getHours()+d.getMinutes()/60; } }
const PREVIEW=[null,{l:"Dawn",elev:-3,ha:-100,h:6.5},{l:"Day",elev:28,ha:-10,h:12},{l:"Dusk",elev:-4,ha:100,h:17.5},{l:"Night",elev:-35,ha:170,h:23}];
function computeDay(){
  const d=new Date(); DAYN.date=d; DAYN.month=d.getMonth(); DAYN.moonPh=moonPhase(d);
  let elev,ha,hour; const P=PREVIEW[DAYN.over||0];
  if(P){ elev=P.elev; ha=P.ha; hour=P.h; } else { const s=sunElevation(d); elev=s.elev; ha=s.ha; hour=londonHour(d); }
  DAYN.elev=elev; DAYN.ha=ha; DAYN.hour=hour;
  DAYN.day=smooth(-8,10,elev); DAYN.dusk=Math.max(0,1-Math.abs(elev+1)/9)*(1-smooth(4,12,elev));
  const m=DAYN.month; DAYN.season=m===11||m<=1?"winter":m<=4?"spring":m<=7?"summer":"autumn";
  const evening=hour>=16||hour<1; // candles brightest in the evening, a little lower in the small hours
  DAYN.candle=DAYN.day>.6?.62:evening?1.3:1.08; DAYN.fire=DAYN.day>.6?.75:evening?1.25:1.05;
  DAYN.phase=P?P.l+" (preview)":elev>8?"Day":elev>-8?(ha<0?"Dawn":"Dusk"):"Night";
}
const mixHex=(a,b,k)=>"#"+new THREE.Color(a).lerp(new THREE.Color(b),Math.max(0,Math.min(1,k))).getHexString();
function skyCols(){ const d=DAYN.day,u=DAYN.dusk;
  let top=mixHex("#060d24","#3d7fd0",d),bot=mixHex("#1d3256","#bfe0f5",d);
  if(u>0){ top=mixHex(top,DAYN.ha<0?"#3a3f7a":"#2b2a66",u*.8); bot=mixHex(bot,DAYN.ha<0?"#ffb07a":"#ff8a4b",u); }
  return [top,bot]; }
const PANE_W=256,PANE_H=512;
function initDayNight(){
  computeDay();
  DAYN.cv=document.createElement("canvas"); DAYN.cv.width=PANE_W*3; DAYN.cv.height=PANE_H;
  DAYN.tex=new THREE.CanvasTexture(DAYN.cv); DAYN.tex.encoding=THREE.sRGBEncoding;
  const r=rngFrom("city"); DAYN.city=[0,1,2].map(()=>{ const out=[]; for(let x=-6;x<PANE_W;x+=20+r()*16){ const w=22+r()*20,h=40+r()*90; out.push({x,w,h,roof:r(),win:Array.from({length:12},()=>r()),chim:r()>.6}); } return out; });
  DAYN.stars=Array.from({length:150},()=>({x:Math.random(),y:Math.random()*.75,a:Math.random(),s:Math.random()>.94?2:1}));
  const N=DAYN.season==="summer"?22:DAYN.season==="winter"?90:34;
  DAYN.parts=Array.from({length:N},()=>newPart(true));
  drawSky(0);
  DAYN.windows.forEach((w,i)=>{ const uv=w.geometry.attributes.uv; for(let k=0;k<uv.count;k++) uv.setX(k,(i+uv.getX(k))/3); uv.needsUpdate=true; w.material.map=DAYN.tex; w.material.needsUpdate=true; });
  applyDayLights(); renderDayChip();
  if(DAYN.month===11||(DAYN.month===0&&DAYN.date.getDate()<=6)) addGarland();
}
function newPart(anyY){ const s=DAYN.season; return {x:Math.random()*PANE_W*3,y:anyY?Math.random()*PANE_H:-10,vx:s==="winter"?(Math.random()-.5)*8:s==="autumn"?14+Math.random()*16:(Math.random()-.5)*10,vy:s==="winter"?14+Math.random()*16:s==="autumn"?18+Math.random()*16:s==="spring"?10+Math.random()*10:(Math.random()-.5)*6,
  r:s==="winter"?1+Math.random()*1.8:s==="autumn"?4+Math.random()*3:3+Math.random()*2,rot:Math.random()*6,vr:(Math.random()-.5)*3,hue:Math.random(),ph:Math.random()*6}; }
function drawSky(dt){
  const g=DAYN.cv.getContext("2d"),[top,bot]=skyCols(),d=DAYN.day,night=1-d,s=DAYN.season;
  const arch=(W,H)=>{ g.beginPath(); g.moveTo(14,H-6); g.lineTo(14,W/2); g.arc(W/2,W/2,W/2-14,Math.PI,0); g.lineTo(W-14,H-6); g.closePath(); };
  for(let i=0;i<3;i++){ const x0=i*PANE_W,W=PANE_W,H=PANE_H; g.save(); g.translate(x0,0);
    g.fillStyle="#1e1012"; g.fillRect(0,0,W,H);
    g.save(); arch(W,H); g.clip();
    const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,top); gr.addColorStop(.85,bot); g.fillStyle=gr; g.fillRect(0,0,W,H);
    if(night>.05){ DAYN.stars.forEach(st=>{ const sx=(st.x*3-i)*W; if(sx<0||sx>W) return; const tw=.6+.4*Math.sin(elapsed*1.3+st.a*20); g.fillStyle=`rgba(255,255,255,${st.a*night*tw})`; g.fillRect(sx,st.y*H,st.s,st.s); }); }
    // the sun travels across the three windows; the moon takes over at night
    const across=(DAYN.ha+90)/180,sx=across*3*W-i*W;
    if(DAYN.elev>-6&&sx>-120&&sx<W+120){ const sy=H*(.78-.62*smooth(-6,45,DAYN.elev)),rr=DAYN.elev<8?26:20,col=DAYN.elev<8?"#ffb35c":"#fff3c8";
      const sg=g.createRadialGradient(sx,sy,0,sx,sy,rr*3.4); sg.addColorStop(0,col); sg.addColorStop(.3,rgbaHex(col,.45)); sg.addColorStop(1,rgbaHex(col,0)); g.fillStyle=sg; g.fillRect(sx-rr*4,sy-rr*4,rr*8,rr*8); }
    if(night>.3&&i===1) drawMoon(g,W*.62,H*.2,20,night);
    if(d>.2){ g.fillStyle=`rgba(255,255,255,${.5*d})`; for(let c=0;c<3;c++){ const cx=((c*170+i*90+elapsed*4)%(W+140))-70,cy=H*(.16+c*.12); [0,18,36,-16].forEach((o,k)=>{ g.beginPath(); g.ellipse(cx+o,cy+(k%2)*6,24-k*2,11,0,0,7); g.fill(); }); } }
    // London rooftops, with lit windows after dark
    const roofCol=mixHex("#080a12","#4f5d74",d*.85);
    DAYN.city[i].forEach(b=>{ const by=H-b.h; g.fillStyle=roofCol; g.fillRect(b.x,by,b.w,b.h);
      if(b.roof>.55){ g.beginPath(); g.moveTo(b.x,by); g.lineTo(b.x+b.w/2,by-12); g.lineTo(b.x+b.w,by); g.fill(); }
      if(b.chim) g.fillRect(b.x+b.w*.7,by-14,5,14);
      if(night>.2) b.win.forEach((v,k)=>{ if(v>.62){ const wx=b.x+4+(k%3)*(b.w-10)/2.2,wy=by+8+Math.floor(k/3)*14; if(wy<H-8){ g.fillStyle=`rgba(255,206,120,${night*(.55+.4*v)})`; g.fillRect(wx,wy,4,6); } } });
      g.fillStyle=roofCol; });
    // the season drifting past
    DAYN.parts.forEach(p=>{ const px=p.x-i*W; if(px<-10||px>W+10) return;
      if(s==="winter"){ g.fillStyle="rgba(255,255,255,.85)"; g.beginPath(); g.arc(px,p.y,p.r,0,7); g.fill(); }
      else if(s==="autumn"){ g.save(); g.translate(px,p.y); g.rotate(p.rot); g.fillStyle=["#c4542a","#e08a2c","#9a3b1e","#d9a441"][Math.floor(p.hue*4)]; g.beginPath(); g.ellipse(0,0,p.r,p.r*.55,0,0,7); g.fill(); g.restore(); }
      else if(s==="spring"){ g.save(); g.translate(px,p.y); g.rotate(p.rot); g.fillStyle=p.hue>.5?"#ffd1dc":"#fff0f4"; g.beginPath(); g.ellipse(0,0,p.r,p.r*.6,0,0,7); g.fill(); g.restore(); }
      else if(night>.4){ const a=(.5+.5*Math.sin(elapsed*3+p.ph))*night; g.fillStyle=`rgba(220,255,120,${a})`; g.beginPath(); g.arc(px,p.y,2,0,7); g.fill(); }
      else if(p.hue>.7){ g.strokeStyle="rgba(30,30,40,.7)"; g.lineWidth=1.5; g.beginPath(); g.moveTo(px-5,p.y); g.quadraticCurveTo(px,p.y-4+2*Math.sin(elapsed*9+p.ph),px+5,p.y); g.stroke(); } });
    if(s==="winter"){ [[0,H],[W,H]].forEach(([fx,fy])=>{ const fr=g.createRadialGradient(fx,fy,0,fx,fy,W*.55); fr.addColorStop(0,"rgba(230,240,255,.5)"); fr.addColorStop(1,"rgba(230,240,255,0)"); g.fillStyle=fr; g.fillRect(0,0,W,H); }); }
    // glazing bars
    g.strokeStyle="#2a1a12"; g.lineWidth=9; g.beginPath(); g.moveTo(W/2,0); g.lineTo(W/2,H); g.moveTo(0,H*.45); g.lineTo(W,H*.45); g.moveTo(0,H*.72); g.lineTo(W,H*.72); g.stroke();
    if(s==="winter"){ g.fillStyle="#f4f8ff"; g.beginPath(); g.ellipse(W/2,H-6,W/2-16,7,0,Math.PI,0); g.fill(); }
    g.restore();
    g.strokeStyle="#5a3d1e"; g.lineWidth=10; arch(W,H); g.stroke();
    g.restore(); }
  DAYN.tex.needsUpdate=true;
}
function rgbaHex(hex,a){ const c=new THREE.Color(hex); return `rgba(${Math.round(c.r*255)},${Math.round(c.g*255)},${Math.round(c.b*255)},${a})`; }
function drawMoon(g,x,y,r,a){
  const p=DAYN.moonPh; g.save(); g.globalAlpha=a;
  const glow=g.createRadialGradient(x,y,0,x,y,r*3); glow.addColorStop(0,"rgba(244,236,210,.35)"); glow.addColorStop(1,"rgba(244,236,210,0)"); g.fillStyle=glow; g.fillRect(x-r*3,y-r*3,r*6,r*6);
  g.fillStyle="#f4ecd2"; g.beginPath(); g.arc(x,y,r,0,7); g.fill();
  // shade the unlit part: waxing lit on the right (northern hemisphere)
  const k=Math.cos(p*2*Math.PI); g.fillStyle="rgba(10,16,40,.92)"; g.beginPath();
  if(p<.5){ g.arc(x,y,r,Math.PI/2,Math.PI*1.5); g.ellipse(x,y,Math.abs(k)*r,r,0,Math.PI*1.5,Math.PI/2,k<0); }
  else { g.arc(x,y,r,-Math.PI/2,Math.PI/2); g.ellipse(x,y,Math.abs(k)*r,r,0,Math.PI/2,Math.PI*1.5,k<0); }
  g.fill(); g.restore();
}
function applyDayLights(){
  const d=DAYN.day,u=DAYN.dusk;
  DAYN.winLights.forEach(l=>{ l.color.set(mixHex(mixHex("#8fa8d8","#e8f2ff",d),"#ffb070",u*.8)); l.intensity=.25+.75*d+.25*u; });
  if(DAYN.amb) DAYN.amb.intensity=.24+.1*d; if(DAYN.hemi){ DAYN.hemi.intensity=.28+.12*d; DAYN.hemi.color.set(mixHex("#ffe2bd","#e9f1ff",d*.6)); }
  if(DAYN.cl) DAYN.cl.intensity=DAYN.candle;
  const fl=new THREE.Color(mixHex("#c99752","#ffe2a0",smooth(.6,1.3,DAYN.candle)));
  scene.traverse(m=>{ if(m.userData.flame) m.material.color.copy(fl); });
  DAYN.sconces.forEach(m=>m.material.color.set(mixHex("#a0784c","#ffe0a8",smooth(.6,1.3,DAYN.candle))));
  renderer.toneMappingExposure=1.16+.08*d;
  if(DAYN.ocul){ const [t,b]=skyCols(); const og=DAYN.ocCv.getContext("2d"),gr=og.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,b); gr.addColorStop(1,t); og.fillStyle=gr; og.fillRect(0,0,128,128);
    if(d<.6) for(let i=0;i<60;i++){ og.fillStyle=`rgba(255,255,255,${(1-d)*DAYN.ocStars[i]})`; og.fillRect(DAYN.ocStars[i+60]*128,DAYN.ocStars[i+120]*128,1.2,1.2); } DAYN.ocTex.needsUpdate=true; }
}
function updateDayNight(dt){
  if(!DAYN.tex) return;
  const now=performance.now();
  if(now-DAYN.lastSky>60000){ DAYN.lastSky=now; const was=DAYN.phase; computeDay(); applyDayLights(); renderDayChip(); }
  DAYN.parts.forEach(p=>{ p.x+=p.vx*dt; p.y+=p.vy*dt+(DAYN.season==="autumn"?Math.sin(elapsed*2+p.ph)*.4:0); p.rot+=p.vr*dt;
    if(DAYN.season==="summer"){ p.x+=Math.sin(elapsed+p.ph)*.3; p.y=(p.y+PANE_H)%PANE_H; }
    if(p.y>PANE_H+10||p.x>PANE_W*3+10||p.x<-10) Object.assign(p,newPart(false),DAYN.season==="autumn"?{x:-8+Math.random()*PANE_W*2}:{}); });
  const fps=MAGIC.on&&!reduceMotion?8:1/30;
  if(now-DAYN.lastDraw>1000/fps){ DAYN.lastDraw=now; drawSky(); }
}
function renderDayChip(){ const el=document.getElementById("dayChip"); if(!el) return;
  const ic=DAYN.phase.startsWith("Night")?"☾":DAYN.phase.startsWith("Day")?"☀":DAYN.phase.startsWith("Dawn")?"🌅":"🌇";
  const t=DAYN.over?"":` · ${String(Math.floor(DAYN.hour)).padStart(2,"0")}:${String(Math.floor(DAYN.hour%1*60)).padStart(2,"0")}`;
  el.textContent=`${ic} ${DAYN.phase}${t} · ${DAYN.season[0].toUpperCase()+DAYN.season.slice(1)}`;
  el.title=DAYN.over?"Previewing. Click to cycle through dawn, day, dusk and night, then back to London time.":"The sky follows the time in London. Click to preview dawn, day, dusk and night."; }
document.getElementById("dayChip").onclick=()=>{ if(!has3D||!DAYN.tex) return; DAYN.over=((DAYN.over||0)+1)%PREVIEW.length; computeDay(); applyDayLights(); drawSky(); renderDayChip(); toast(DAYN.over?`Previewing ${PREVIEW[DAYN.over].l.toLowerCase()}`:"Back to the real London sky"); };
function addGarland(){
  if(!DAYN.mantel) return; const {grp}=DAYN.mantel,green=mstd("#1f4a2a",{roughness:.8}),berry=new THREE.MeshBasicMaterial({color:"#c8202a"}),bulb=new THREE.MeshBasicMaterial({color:"#ffd27a"});
  for(let k=0;k<26;k++){ const x=-1+k*.08,y=1.5-.12*Math.sin(Math.PI*k/25*2)**2; const m=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),green); m.position.set(x,y,.22); grp.add(m);
    if(k%3===0){ const b=new THREE.Mesh(new THREE.SphereGeometry(.018,6,5),k%2?berry:bulb); b.position.set(x,y-.03,.27); grp.add(b); } }
}

/* ---------- monthly refresh: new shelves updated from the artifact's data ---------- */
const REFRESH={applied:{},docs:{},past:{},settled:false,seen:store.get("reading-room-refresh-seen",{})};
const clean=(s,n)=>String(s==null?"":s).replace(/[<>]/g,"").slice(0,n);
function sanitizeFresh(g,raw,i,id){
  if(!raw||typeof raw!=="object"||!raw.t||!raw.a) return null;
  const date=/^\d{4}-\d{2}-\d{2}$/.test(raw.date)?raw.date:new Date().toISOString().slice(0,10);
  const status=raw.status==="coming"?"coming":"out";
  const b={id,fresh:true,w:g,rank:Math.max(1,Math.min(99,parseInt(raw.rank,10)||i+1)),t:clean(raw.t,160),a:clean(raw.a,90),y:clean(raw.y||date.slice(0,4),9),date,status,
    band:status==="coming"?"COMING":"NEW",when:clean(raw.when||(status==="coming"?"Coming "+fmtDate(date):"Out now · "+fmtDate(date)),60),
    lvl:["Light","Moderate","Demanding"].includes(raw.lvl)?raw.lvl:"Moderate",len:["Short","Medium","Long"].includes(raw.len)?raw.len:"Medium",
    tags:(Array.isArray(raw.tags)?raw.tags:[]).slice(0,6).map(x=>clean(x,30)).filter(Boolean),
    hook:clean(raw.hook,240),syn:clean(raw.syn,1400),why:clean(raw.why,900),best:clean(raw.best,400),buzz:clean(raw.buzz,600),
    like:(Array.isArray(raw.like)?raw.like:[]).map(x=>String(x)).filter(x=>BY_ID[x]).slice(0,4)};
  if(raw.dateText) b.dateText=clean(raw.dateText,30);
  return b;
}
function applyRefresh(g,doc){
  if(typeof DIM!=="undefined"&&DIM!=="books") return;   /* these restocks are book shelves: never apply them in the Music, Screening or Games rooms */
  if(!GENRES.includes(g)||!doc||!Array.isArray(doc.books)) return;
  REFRESH.docs[g]=doc; if(REFRESH.settled&&(activeBook||readingBook)){ keptAgain(); return; }   /* wait until the open book is back on its shelf */
  const shelf=weeklyShelf(doc.books,g,keepState()); if(!shelf) return;
  const sig=String(doc.updated||"")+":"+shelf.map(x=>x.id).sort().join(); if(REFRESH.applied[g]===sig) return;
  const list=shelf.map((x,i)=>sanitizeFresh(g,x.raw,i,x.id)).filter(Boolean);
  REFRESH.applied[g]=sig; setTimeout(normaliseFresh,0);
  keepSweep();                                               /* save marked books before the shelf is cleared (REQ-200) */
  keptHide(b=>shelf.some(x=>x.id===b.id));                   /* back on the weekly list: it moves from Favourites to the new shelf */
  for(let i=BOOKS.length-1;i>=0;i--){ const b=BOOKS[i]; if(b.w===g&&weeklyBook(b)){ REFRESH.past[b.id]=b; BOOKS.splice(i,1); delete BY_ID[b.id]; } }
  list.forEach(b=>{ b.st=b.t.indexOf(": ")>0?b.t.slice(0,b.t.indexOf(": ")):b.t; b.sub=b.st===b.t?"":b.t.slice(b.st.length+2);
    b.col=FRESH_PAL[(b.rank*3+b.w.length)%FRESH_PAL.length]; b.pick=1000+b.rank; b.sur=b.a.split(/,| & | with /)[0].trim().split(" ").pop(); BOOKS.push(b); BY_ID[b.id]=b; });
  if(has3D&&scene&&cases[g]){
    books3d.filter(o=>o.caseKey===g&&grpOf(o.b)==="fresh"&&o!==activeBook).forEach(disposeBookObj);
    list.forEach(b=>{ const o=makeBookObj(cases[g],b); if(GLOW.on) glowLook(o); });
    sortSpecial(g,"fresh",cases[g].sp.fresh.mode,false);
  }
  if(catOpen()) renderCatalogue(); saveList();
  const upd=String(doc.updated||"");
  if(upd&&REFRESH.seen[g]!==upd){ REFRESH.seen[g]=upd; store.set("reading-room-refresh-seen",REFRESH.seen); REFRESH.fresh=(REFRESH.fresh||[]).concat(WINGS[g].short);
    clearTimeout(REFRESH.t); REFRESH.t=setTimeout(()=>{ toast(`✨ New shelves restocked: ${REFRESH.fresh.join(", ")}`); REFRESH.fresh=[]; },1500); }
}
async function initRefresh(){
  let db=null; try{ if(window.claude&&typeof window.claude.use==="function") db=await window.claude.use("db"); }catch(e){}
  if(!db){ keptSettle(); return; }
  setTimeout(keptSettle,8000);
  try{ db.collection("refresh").onSnapshot(snap=>{ snap.docs.forEach(d=>{ try{ applyRefresh(d.id,d.data()); }catch(e){ console.warn("refresh",d.id,e); } }); keptSettle(); },keptSettle); }catch(e){ keptSettle(); }
}

/* ---------- loop ---------- */
let elapsed=0,lastG=null;
function update(dt){
  elapsed+=dt;
  for(let i=tweens.length-1;i>=0;i--){ const t=tweens[i]; t.t+=dt; if(t.t<0) continue; const k=Math.min(1,t.t/t.dur); t.fn(k); if(k>=1){ tweens.splice(i,1); t.res(); } }
  if(!cam.moving){
    if(cam.mode==="hub"){ camera.position.copy(hubPos(view.yaw)); }
    else {
      const sl=((keys.ArrowRight||keys.KeyD||pad.r)?1:0)-((keys.ArrowLeft||keys.KeyA||pad.l)?1:0);
      if(sl&&bookState==="walk"){ const xr=shelfXRange(); shelf.x=Math.max(-xr,Math.min(xr,shelf.x+sl*.85*dt)); if(hovered) setHover(null); }
      if(!drag||!drag.moved) shelf.y+=(shelf.ty-shelf.y)*Math.min(1,dt*7);
      if(bookState==="walk"){ camera.position.copy(shelfPos(shelf.g,shelf.x,shelf.y)); view.pitch+=(-.2-view.pitch)*Math.min(1,dt*6); }
    }
  }
  camera.rotation.y=view.yaw; camera.rotation.x=view.pitch;
  const g=currentGenre(); if(g!==lastG){ lastG=g; renderDock(); }
  // ladders follow you
  GENRES.forEach(k=>{ const c=cases[k]; let tx=CASE_W/2+.3;
    if(cam.mode==="shelf"&&shelf.g===k){ tx=shelf.x-.85; if(tx<-CASE_W/2-.3) tx=shelf.x+.85; tx=Math.max(-CASE_W/2-.3,Math.min(CASE_W/2+.3,tx)); }
    c.ladderX+=(tx-c.ladderX)*Math.min(1,dt*4); c.ladder.position.x=c.ladderX;
    c.decor.forEach(d=>d.mesh.traverse(m=>{ if(m.userData.spin) m.rotation.y+=m.userData.spin*dt; }));
  });
  // hover nudge
  books3d.forEach(o=>{ if(o===activeBook||o.moving||!o.home) return; const target=o===hovered?1:0,glT=o.glT||0; if(o.hv===0&&target===0&&!o.gl&&!glT) return;
    o.hv+=(target-o.hv)*Math.min(1,dt*12); if(Math.abs(o.hv-target)<.002) o.hv=target;
    o.gl=(o.gl||0)+(glT-(o.gl||0))*Math.min(1,dt*4); if(Math.abs(o.gl-glT)<.002) o.gl=glT;
    o.mesh.position.copy(o.home.p).addScaledVector(o.n,.045*o.hv+(o.slot==="F"?0:.022*o.gl)); });
  if(sparkleMat) sparkleMat.uniforms.time.value=elapsed;
  fireParts.forEach(f=>{ const s=.75+.35*Math.abs(Math.sin(elapsed*7+f.userData.ph))+.15*Math.sin(elapsed*13+f.userData.ph*3); f.scale.set(1,s,1); f.position.y=.25+f.userData.base*s/2; });
  if(fireLight) fireLight.intensity=DAYN.fire*(1+.25*Math.sin(elapsed*9)+.15*Math.sin(elapsed*23));
  updateGlow(); updateDayNight(dt);
  updateMagic(dt);
}
function resize(){ const w=window.innerWidth,h=window.innerHeight; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
  const sc=h*renderer.getPixelRatio()/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))); if(sparkleMat) sparkleMat.uniforms.scale.value=sc; MAGIC.scaleU.value=sc; }
let last=performance.now();
const PERF={lastIn:performance.now(),drawn:0,skipped:0};
["pointerdown","pointermove","keydown","wheel","touchstart"].forEach(ev=>window.addEventListener(ev,()=>{ PERF.lastIn=performance.now(); },{passive:true,capture:true}));
// render on demand: full rate while you move, 30 a second when the room is only idling, 8 a second behind an open book, nothing in a hidden tab
function loop(now){ requestAnimationFrame(loop); if(document.hidden||window.__constOpen||window.__placeOpen){ last=now; return; } /* paused under the Constellation or a place */
  const settled=!cam.moving&&tweens.length===0, gap=(!readerEl.hidden&&settled)?125:(settled&&bookState==="walk"&&now-PERF.lastIn>5000)?33:0;
  if(gap&&now-last<gap-3){ PERF.skipped++; return; }
  const dt=Math.min((now-last)/1000,gap>100?.13:.05); last=now; PERF.drawn++; update(dt); renderer.render(scene,camera); }

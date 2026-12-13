{ const _atb=addToBook; addToBook=function(a){ const b=_atb(a); if(DIM==="music"&&!b.source){ b.album=true; b.amz=(a.t+" "+(a.a||"")).trim(); b.standout=[]; } return b; }; }
/* =====================================================================
   The Rotunda (16 Nov 2026): three rooms under one roof. A Rooms picker (since 13 Dec 2026 no longer
   reached from the app: the Atrium, 71-atrium.js, is the way to choose a room),
   Rotunda branding, the Curator as the one guide, and the Screening Room:
   films, series, documentaries and new forms, scored with audience
   opinion weighted 70/30 over critics. Switching rooms reloads.
   ===================================================================== */
/* Room colours: the same values as --room-* in styles.css. */
const ROOM_COL={books:"#ff8a5c",music:"#3fd0c0",screen:"#b08cff",games:"#7fd87a"};
const ROOMS={books:{name:"The Reading Room",icon:"📚",guide:"Librarian",gIcon:"🦉"},music:{name:"The Music Room",icon:"♫",guide:"Critic",gIcon:"🎧"},screen:{name:"The Screening Room",icon:"🎬",guide:"Film guide",gIcon:"🎬"}};
/* Where to watch: links come from watchLinks() in 06-watch.js. Your services first; a known title page plays from there, otherwise the service's search. */
function svcChips(b){ const L=watchLinks(b),mine=L.filter(l=>l.mine),other=L.filter(l=>!l.mine);
  if(!L.length) return `<p class="svc-line">On your services: <span class="svc-none">not listed, so check JustWatch</span></p>`;
  const a=l=>`<a class="svc-chip${l.mine?" mine":""}" data-svc="${esc(l.svc)}" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" title="${esc(l.how==="title"?"Opens this title on "+l.svc:l.how==="search"?"Searches "+l.svc+" for this title":"Opens "+l.svc+"; search there for this title")}">${l.mine?({title:"▶ Watch on ",search:"Find on ",home:"Open "})[l.how]:""}${esc(l.svc)} <span aria-hidden="true">↗</span></a>`;
  return (mine.length?`<p class="svc-line">On your services:</p><div class="svc-chips">${mine.map(a).join("")}</div>`:`<p class="svc-line">On your services: <span class="svc-none">not on yours</span></p>`)
    +(other.length?`<p class="svc-line">Also on:</p><div class="svc-chips">${other.map(a).join("")}</div>`:""); }
const SCREEN_SUB={ai:"CINEMA · CLASSICS · NEW RELEASES",sf:"BOX SETS WORTH YOUR TIME",sci:"DOCUMENTARIES & TRUE STORIES",lead:"NEW WAYS TO WATCH"};
function goRoom(r){ if(!ROOMS[r]||r===DIM){ closeRooms(); return; } store.set("reading-room-dimension",r); toast("Into "+ROOMS[r].name+"…"); setTimeout(()=>location.reload(),350); }
function closeRooms(){ const p=document.getElementById("roomsPop"); if(p) p.hidden=true; }
function openRooms(){ let p=document.getElementById("roomsPop");
  if(!p){ p=document.createElement("div"); p.id="roomsPop"; p.className="plate rooms-pop"; p.setAttribute("role","dialog"); p.setAttribute("aria-label","Choose a room"); document.body.appendChild(p);
    p.addEventListener("click",e=>{ const b=e.target.closest("[data-room]"); if(b) goRoom(b.dataset.room); else if(e.target.closest("[data-x]")) closeRooms(); }); }
  p.innerHTML=`<div class="rp-head"><span class="rp-kicker">THE ROTUNDA</span><b>Choose a room</b><button type="button" class="icon-btn" data-x aria-label="Close">×</button></div>`+
    Object.keys(ROOMS).map(k=>`<button type="button" class="rp-room ${k===DIM?"cur":""}" data-room="${k}" ${k===DIM?'aria-current="true"':""}><span class="rp-ic">${ROOMS[k].icon}</span><span><b>${ROOMS[k].name}</b><small>${k==="books"?"Books, links and notebooks · the Librarian":k==="music"?"Albums to work to, anthems, world and Celtic · the Critic":k==="screen"?"Films, series, documentaries and new forms · the Film guide":"Strategy, story worlds, unwind and new forms · the Games guide"}${k===DIM?" · you are here":""}</small></span></button>`).join("")+placesPickHTML();
  p.hidden=false; const f=p.querySelector(".rp-room:not(.cur)"); if(f) f.focus({preventScroll:true}); }
document.addEventListener("keydown",e=>{ if(e.key==="Escape") closeRooms(); });

if(DIM==="screen"||DIM==="games"){
  try{ WORLD.on=false; }catch(e){}
  LIB_STARTERS.length=0; LIB_STARTERS.push("Something gripping for tonight","A series the audience loves more than the critics","A documentary that will change how I see something","What's new in how people watch?","A film for the whole family","How do I get around the room?");
  try{ ADD_KINDS.book="Film or series"; }catch(e){}
  { const _sp=shelfPlan; shelfPlan=function(n){ const base=Math.floor(n/4),extra=n%4,plan=[]; for(let s=0;s<4;s++){ const cnt=base+(s<extra?1:0),items=Array(cnt).fill("S"); if(cnt>=1) items[s%2?cnt-1:0]="F"; if(cnt>=5) items[s%2?0:cnt-1]="F"; if(s===1||s===3) items.splice(Math.floor(items.length/2),0,"D"); plan.push(items); } return plan; }; }
  { rowName=function(g,key){ return key==="links"?"Channels, podcasts & guides":"New & trending"; }; rowBtn=function(g,key){ return key==="links"?["📺","Links"]:["🔥","Trending"]; }; }
  signTexture=function(w){ const W0=WINGS[w]; return canvasTex(1024,230,(g,W,H)=>{ const gr=g.createLinearGradient(0,0,W,0); gr.addColorStop(0,"#0c0a10"); gr.addColorStop(.5,"#1c1622"); gr.addColorStop(1,"#0c0a10"); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.fillStyle="rgba(255,255,255,.85)"; for(let x=24;x<W-24;x+=34){ g.beginPath(); g.arc(x,20,5,0,7); g.fill(); g.beginPath(); g.arc(x,H-20,5,0,7); g.fill(); }
    g.shadowColor=W0.color; g.shadowBlur=24; g.fillStyle="#fff6ee"; let fs=W0.name.length>16?62:84; g.font=`600 ${fs}px ${F_DISPLAY}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText(W0.name,W/2,H*.45);
    g.shadowBlur=0; g.font=`700 20px ${F_UI}`; g.fillStyle=W0.color; g.fillText("🎬  "+SCREEN_SUB[w]+"  🎬",W/2,H*.76); }); };
  crownLabelTexture=function(g){ return canvasTex(1024,48,(x,W,H)=>{ x.fillStyle="#0c0c14"; x.fillRect(0,0,W,H); x.fillStyle=WINGS[g].color; x.font=`700 24px ${F_UI}`; x.textAlign="center"; x.textBaseline="middle"; x.fillText("CHANNELS · PODCASTS · GUIDES, THEN NEW & TRENDING  ·  RANKED BY AUDIENCE-WEIGHTED SCORE",W/2,H/2+1); }); };
  { const _st=spineTexture,_ct=coverTexture; spineTexture=function(o,golden){ return o.b.screen?screenSpine(o,golden):_st(o,golden); }; coverTexture=function(o){ return o.b.screen?screenCover(o):_ct(o); }; }
  { const _an=applyNotebooks; applyNotebooks=function(){ const keep=nbList; nbList=[]; try{ _an(); }finally{ nbList=keep; } }; }
  { const _ub=updateBrand; updateBrand=function(){ _ub(); try{ const n=BOOKS.filter(b=>b.screen&&!b.fresh).length,f=BOOKS.filter(b=>b.fresh).length,l=BOOKS.filter(b=>b.source).length,own=BOOKS.filter(b=>!b.source&&isOwned(b.id)).length,seen=Object.keys(JR).filter(id=>BY_ID[id]&&JR[id].st==="done").length;
      document.getElementById("brandLine").innerHTML=`${n} films &amp; series + ${f} new &amp; trending · ${l} links · <b>★ ${own} in my collection</b>${seen?` · <b>${seen}</b> watched`:""}`; }catch(e){} }; }
  { const RX=[[/golden book/g,"in your collection"],[/reading list/g,"watchlist"],[/Reading "/g,'Watching "'],[/want to read/g,"want to watch"],[/Finished "/g,'Watched "'],[/Ask the 🦉 Librarian what to read next/g,"Ask the 🎬 Curator what to watch next"],[/bookcase/g,"section"]],fix=s=>RX.reduce((a,[r,t])=>a.replace(r,t),String(s));
    const _t=toast; toast=function(m){ return _t(fix(m)); };
    const _jh=journeyHTML; journeyHTML=function(b){ return _jh(b).replace("<h2>Your reading</h2>","<h2>Your viewing</h2>").replace(">Want to read<",">Want to watch<").replace(">Reading now<",">Watching<").replace(">Finished<",">Watched<").replace("Finished ","Watched ").replace("what you took from it, who to pass it on to","what stayed with you, who to recommend it to"); };
    const _js=journeySummary; journeySummary=function(){ return _js().replace("<b>Your reading</b>","<b>Your viewing</b>").replace(" in progress"," on the go").replace(" finished ("," watched (").replace(" want to read"," want to watch").replace(">Reading now<",">Watching now<").replace(">Finished<",">Watched<").replace(">On your list<",">On your watchlist<"); };
    const _hs=holoSay; holoSay=function(t,o){ return _hs(String(t||"").replace(/I am your librarian/g,"I'm the Curator, your film and TV guide").replace(/something to read/g,"something to watch").replace(/ask for a book/g,"ask for a film or series"),o); };
    voiceSample=function(){ try{ HOLO.hush=false; holoQuiet(); synthSpeak("Good evening. I'm the Curator, your film and TV guide. Shall I find you something to watch?"); }catch(e){} };
    const _rc=renderCatalogue; renderCatalogue=function(){ const svc=catLevel==="svc"; if(svc) catLevel="all"; try{ _rc(); }finally{ if(svc) catLevel="svc"; } try{ const lf=document.getElementById("levelFilters"); if(lf&&!lf.querySelector('[data-k="svc"]')) lf.insertAdjacentHTML("beforeend",`<button class="chip linkchip" data-k="svc" aria-pressed="${svc}">On my services</button>`);
      if(svc&&lf){ lf.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",String(c.dataset.k==="svc"))); const list=document.getElementById("catList"); list.querySelectorAll("[data-go-book]").forEach(r=>{ const b=BY_ID[r.dataset.goBook],ok=b&&onMyServices(b); const row=r.closest(".list-row")||r; if(!ok) row.remove(); }); list.querySelectorAll(".group-h").forEach(h=>{ let n=h.nextElementSibling,c=0; while(n&&!n.classList.contains("group-h")){ c++; n=n.nextElementSibling; } if(!c) h.remove(); }); if(!list.querySelector("[data-go-book]")) list.innerHTML=`<p class="empty">No titles here list one of your services yet.</p>`; } }catch(e){}
      try{ const M={"Reading now":"Watching","Finished":"Watched","Want to read":"Want to watch","Links & notebooks":"Links","★ Golden only":"★ In my collection","★ Yours":"★ Mine","New & latest":"New & trending"};
      document.querySelectorAll("#catDrawer .chip, #catList .lv").forEach(el=>{ const t=el.textContent.trim(); if(M[t]) el.textContent=M[t]; else if(/^Reading/.test(t)) el.textContent=t.replace(/^Reading( now)?/,"Watching"); else if(/^Finished/.test(t)) el.textContent=t.replace(/^Finished/,"Watched"); });
      document.querySelectorAll("#catList [data-go-book]").forEach(r=>{ const b=BY_ID[r.dataset.goBook],sc=b&&b.screen?b.score:null,sp=r.querySelector("span > span"); if(sc!=null&&sp&&!sp.dataset.sc){ sp.dataset.sc=1; sp.textContent+=` · ${b.form} · ${sc}/100`; } }); }catch(e){} }; }
  { const _rp=renderPages; renderPages=function(b){ if(!b||!b.screen) return _rp(b); renderScreenPages(b); try{ const fo=pagesEl.querySelector('.page[data-p="2"] .folio'); if(fo) fo.insertAdjacentHTML("beforebegin",journeyHTML(b));
      if(b.fresh&&b.status==="coming"&&b.date){ const p=pagesEl.querySelector(".status-pill.coming"),d=daysTo(b.date); if(p) p.textContent+=d>0?` · in ${d} day${d===1?"":"s"}`:" · out now"; } }catch(e){} }; }
  { const _hi=holoInsight; holoInsight=function(b,fallback){ return b&&b.screen?screenInsight(b):_hi(b,fallback); }; }
  { const _lp=libPreamble; libPreamble=function(){ let sc=""; try{ sc=BOOKS.filter(b=>b.screen).map(b=>`${b.id}: ${b.form}${b.cert?", "+b.cert:""}; our score ${b.score==null?"n/a":b.score}${b.aud?` (audience ${b.aud.score}, ${b.aud.src})`:""}${b.crit?` (critics ${b.crit.score}, ${b.crit.src})`:""}${Array.isArray(b.on)&&b.on.length?`; on ${b.on.join(", ")}`:""}`).join("\n"); }catch(e){}
      return SCREEN_PREAMBLE+(sc?`\nScores and formats on the shelves:\n${sc}\n\n`:"")+_lp(); }; }
  // sorting: the audience-weighted score is the default order and a named option
  SORTS[0][1]="Curator's picks (by our score)"; SORTS[0][2]="in the Curator's order, highest audience-weighted score first";
  SORTS.splice(1,0,["rated","★ Highest rated (audience-weighted)","by audience-weighted score, highest first","goldopt"]);
  { const g=SORTS.find(s=>s[0]==="golden"); if(g){ g[1]="★ My collection first"; g[2]="with your collection first"; } const l=SORTS.find(s=>s[0]==="list"); if(l){ l[1]="Watchlist first"; l[2]="with your watchlist first"; } }
  { const _so=sortedOrder; sortedOrder=function(list,key){ if(key!=="rated") return _so(list,key); return list.slice().sort((x,y)=>((y.b.score==null?-1:y.b.score)-(x.b.score==null?-1:x.b.score))||x.b.pick-y.b.pick); }; }
  { const _pr=parseRequest; parseRequest=function(q){ if(/rated|rating|score|best reviewed|audience|popular|top/i.test(q)) return {key:"rated",all:/\ball\b|every|whole|each shelf|entire|library|room/i.test(q)}; return _pr(q); }; }
}
const SCREEN_PREAMBLE=`IMPORTANT, THIS OVERRIDES EVERYTHING BELOW WHERE THEY DIFFER: the room is now the SCREENING ROOM, part of the Rotunda. The shelves hold films, series, documentaries and new forms of screen content, not books. The four sections are Films (key ai), Series (key sf), Documentaries & true stories (key sci) and New forms (key lead: YouTube series, video podcasts, micro-dramas, interactive and live formats, and other new ways people watch). You are the Curator in film-guide mode: a warm, well-informed film and TV guide. Wherever the instructions below say book, author, reading, reader, librarian, bookcase or shelf of books, read title, creator, watching, viewer, Curator, section and shelf of titles.
Weighting: lead with what audiences think, then critics. Each title has an audience score and a critics' score where known, and "our score" weights audience 70% and critics 30%. When audiences and critics disagree, say so and lean towards the audience view unless the viewer asks for the critics'.
You know how people watch now: streaming, short-form and vertical video, YouTube as a main screen, video podcasts, live and interactive formats, social discovery. Explain the trend a new-form title represents when it helps.
Accuracy rules: never invent cast, crew, episode or season counts, release dates, scores, awards or where it is streaming; use the scores listed below and say "I'm not certain" when unsure. Never give spoilers beyond the premise unless the viewer asks. The viewer subscribes to YouTube (Premium Lite), Apple TV+, Netflix, Amazon Prime Video and Disney+, and watches the UK broadcasters (BBC iPlayer, ITVX, Channel 4, 5, S4C). Name a service for a title only if it is listed for that title below ("on"); otherwise point to the Where to watch button. Prefer titles on the viewer's services when other things are equal.

`;
const SCREEN_ANGLES=["why audiences love it, or why they split on it, compared with what critics said","the craft: the writing, direction, performances or look, and what makes it work","the context and influences: what it grew out of and what it went on to shape","where to start: which film, season or episode to begin with and why","how best to watch it: binge, weekly, short sessions, big screen or phone, alone or with others","the trend it represents in how people discover and watch screen stories now","the one thing to notice while watching that makes it richer, without spoilers"];
async function screenInsight(b){ if(HOLO.mode==="off"||HOLO.hush||!b) return; const my=++insightSeq; try{ if(insightCtl) insightCtl.abort(); }catch(e){} insightCtl=null;
  const local=()=>{ const bits=[b.why,b.best,b.hook,b.buzz].filter(Boolean),mem=store.get(INSIGHT_KEY,{})||{},k=(mem["~"+b.id]|0); mem["~"+b.id]=k+1; store.set(INSIGHT_KEY,mem); holoSay(bits[k%bits.length]||b.hook,{long:true,more:LIB.sample?b:null}); };
  if(!LIB.sample){ local(); return; }
  const mem=store.get(INSIGHT_KEY,{})||{},key="scr_"+b.id,set=b.w==="lead"?SCREEN_ANGLES:SCREEN_ANGLES.slice(0,5).concat(SCREEN_ANGLES.slice(6)); let used=(mem[key]||[]).filter(i=>i<set.length); if(used.length>=set.length) used=used.slice(-1);
  const free=set.map((_,i)=>i).filter(i=>!used.includes(i)),pick=free[Math.floor(Math.random()*free.length)]; used.push(pick); mem[key]=used; store.set(INSIGHT_KEY,mem);
  const j=JR[b.id]||{},cut=(t,n)=>{ t=String(t||"").replace(/\s+/g," ").trim(); return t.length>n?t.slice(0,n-1)+"…":t; },rel=(b.like||[]).map(id=>BY_ID[id]).filter(Boolean).map(x=>x.t).join("; ");
  const prompt=`You are the Curator, a film and TV guide hosting a private screening room, speaking aloud to the viewer who has just picked up this title.
Give ONE insight, not a summary and not a recommendation. The angle for this visit: ${set[pick]}.${used.length>1?` Angles already covered on earlier visits, so do not repeat them: ${used.slice(0,-1).map(i=>set[i]).join("; ")}.`:""}
Rules: at most 85 words in three to five spoken sentences; British English; plain text with no lists or markdown; start straight in, no greeting. Lead with the audience view where relevant. No spoilers beyond the premise. Never invent cast, episode counts, scores, dates or awards; if unsure of a detail, leave it out.${b.fresh&&b.status==="coming"?" This title is not out yet, so reason only from the description and say it is a preview.":""}
Title: ${b.t} (${b.form}${b.y?", "+b.y:""}${b.cert?", "+b.cert:""}) by ${b.a||"unknown"}. Section: ${WINGS[b.w].name}.
Scores: ${b.aud?`audience ${b.aud.score}/100 (${b.aud.src})`:"no audience score"}; ${b.crit?`critics ${b.crit.score}/100 (${b.crit.src})`:"no critics' score"}; our audience-weighted score ${b.score==null?"n/a":b.score}.
Notes: ${cut(b.syn,700)} ${cut(b.why,300)}
${rel?`Related titles on the shelves: ${rel}.`:""}
The viewer ${j.st==="done"?"has watched it":j.st==="reading"?"is watching it now":"has not watched it yet"}${j.rate?`, rated it ${j.rate} out of 5`:""}${j.note?`, and wrote: "${cut(j.note,240)}"`:""}.`;
  HOLO.thinking=true; holoSay("Let me think about this one…",{silent:true}); const ctl=insightCtl=new AbortController();
  try{ const r=await LIB.sample(prompt,{signal:ctl.signal,cache:false,modelTier:"default"}); if(my!==insightSeq) return; const t=String((r&&r.text)||"").trim(); HOLO.thinking=false; if(t) holoSay(t,{long:true,more:b}); else local(); }
  catch(e){ if(my!==insightSeq||(e&&e.name==="AbortError")) return; HOLO.thinking=false; if(e&&e.code==="not_granted") LIB.sample=null; local(); } }
function screenSpine(o,golden){ const b=o.b,H=512,W=Math.max(40,Math.min(160,Math.round(512*o.th/o.h)));
  return canvasTex(W,H,g=>{ if(golden) goldFill(g,W,H,b.id); else { g.fillStyle=b.col; g.fillRect(0,0,W,H); const sh=g.createLinearGradient(0,0,W,0); sh.addColorStop(0,"rgba(0,0,0,.35)"); sh.addColorStop(.5,"rgba(255,255,255,.12)"); sh.addColorStop(1,"rgba(0,0,0,.4)"); g.fillStyle=sh; g.fillRect(0,0,W,H); }
    const acc=WINGS[b.w].color; g.fillStyle=acc; g.fillRect(0,0,W,30); g.fillStyle="#fff"; g.font=`800 ${Math.min(13,W*.3)}px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText((b.form||"").split(" ")[0].toUpperCase().slice(0,8),W/2,16);
    if(b.score!=null){ g.fillStyle="rgba(0,0,0,.45)"; g.fillRect(0,H-46,W,46); g.fillStyle="#fff"; g.font=`800 ${Math.min(20,W*.42)}px ${F_UI}`; g.fillText(String(b.score),W/2,H-24); }
    g.save(); g.translate(W/2,(H-16)/2+8); g.rotate(Math.PI/2); g.fillStyle=golden?"#3a2405":(lum(b.col)>.5?"#1b120c":"#fbf4e6"); let fs=Math.min(W*.55,30); const txt=b.st.toUpperCase(); g.font=`800 ${fs}px ${F_UI}`;
    while(g.measureText(txt).width>H-110&&fs>9){ fs--; g.font=`800 ${fs}px ${F_UI}`; } g.textAlign="center"; g.textBaseline="middle"; g.fillText(txt,0,0); g.restore(); }); }
// generated poster art: never a copy of a real poster, logo or still
function screenCover(o){ const b=o.b,golden=isOwned(b.id);
  return canvasTex(320,460,(g,W,H)=>{ const r=rngFrom(b.id+"poster"),acc=WINGS[b.w].color,base=b.col,style=Math.floor(r()*5);
    const bg=g.createLinearGradient(0,0,0,H); bg.addColorStop(0,base); bg.addColorStop(1,"#07060a"); g.fillStyle=bg; g.fillRect(0,0,W,H);
    const C=a=>{ const c=new THREE.Color(acc); return `rgba(${c.r*255|0},${c.g*255|0},${c.b*255|0},${a})`; };
    if(style===0){ const sy=H*(.32+r()*.12); const sun=g.createRadialGradient(W/2,sy,4,W/2,sy,110); sun.addColorStop(0,C(.95)); sun.addColorStop(1,C(0)); g.fillStyle=sun; g.fillRect(0,0,W,H); g.fillStyle="rgba(0,0,0,.75)"; g.beginPath(); g.moveTo(0,H*.58); for(let x=0;x<=W;x+=20) g.lineTo(x,H*.55-r()*40); g.lineTo(W,H); g.lineTo(0,H); g.fill(); }
    else if(style===1){ g.save(); g.translate(W/2,-20); for(let i=0;i<9;i++){ g.rotate((r()-.5)*.25); g.fillStyle=i%2?C(.16):"rgba(255,255,255,.05)"; g.beginPath(); g.moveTo(-6,0); g.lineTo(6,0); g.lineTo(60+r()*80,H*1.1); g.lineTo(-60-r()*80,H*1.1); g.fill(); } g.restore(); g.fillStyle="rgba(0,0,0,.8)"; g.beginPath(); g.ellipse(W/2,H*.62,26,60,0,0,7); g.fill(); g.beginPath(); g.arc(W/2,H*.5,16,0,7); g.fill(); }
    else if(style===2){ g.strokeStyle=C(.5); g.lineWidth=1.5; for(let y=H*.45;y<H;y+=14){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); } for(let x=-W;x<W*2;x+=28){ g.beginPath(); g.moveTo(W/2,H*.45); g.lineTo(x,H); g.stroke(); } const s=g.createRadialGradient(W/2,H*.4,2,W/2,H*.4,90); s.addColorStop(0,"rgba(255,255,255,.7)"); s.addColorStop(1,"rgba(255,255,255,0)"); g.fillStyle=s; g.fillRect(0,0,W,H); }
    else if(style===3){ for(let i=0;i<6;i++){ g.fillStyle=i%2?C(.7):`rgba(255,255,255,${.08+r()*.15})`; g.fillRect(r()*W*.7,r()*H*.6,40+r()*140,30+r()*120); } }
    else { for(let i=0;i<18;i++){ g.strokeStyle=i%3?"rgba(255,255,255,.1)":C(.8); g.lineWidth=2+r()*3; g.beginPath(); g.arc(W/2,H*.4,20+i*12,r()*6,r()*6+2); g.stroke(); } }
    const fade=g.createLinearGradient(0,H*.55,0,H); fade.addColorStop(0,"rgba(0,0,0,0)"); fade.addColorStop(1,"rgba(0,0,0,.85)"); g.fillStyle=fade; g.fillRect(0,0,W,H);
    g.fillStyle="rgba(255,255,255,.85)"; g.font=`700 12px ${F_UI}`; g.textAlign="left"; g.textBaseline="top"; g.fillText([(b.form||"").toUpperCase(),b.y,b.cert].filter(Boolean).join("  ·  "),18,18);
    if(b.score!=null){ g.fillStyle=acc; g.beginPath(); g.arc(W-36,40,24,0,7); g.fill(); g.fillStyle="#fff"; g.font=`800 18px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText(String(b.score),W-36,41); }
    g.fillStyle="#fff7ee"; g.textAlign="left"; g.textBaseline="alphabetic"; let fs=38; g.font=`700 ${fs}px ${F_DISPLAY}`; let lines=wrapLines(g,b.st.toUpperCase(),W-36); while(lines.length>3&&fs>20){ fs-=2; g.font=`700 ${fs}px ${F_DISPLAY}`; lines=wrapLines(g,b.st.toUpperCase(),W-36); }
    const top=H-46-(Math.min(3,lines.length)-1)*fs*1.02; lines.slice(0,3).forEach((l,i)=>g.fillText(l,18,top+i*fs*1.02));
    g.font=`600 13px ${F_UI}`; g.fillStyle="rgba(255,255,255,.8)"; g.fillText((b.a||"").slice(0,40),18,H-20);
    g.strokeStyle=golden?"#f2cf6b":"rgba(255,255,255,.15)"; g.lineWidth=golden?10:2; g.strokeRect(golden?5:1,golden?5:1,W-(golden?10:2),H-(golden?10:2)); }); }
function renderScreenPages(b){
  const W=WINGS[b.w],onList=myList.includes(b.id),own=isOwned(b.id); bookEl.style.setProperty("--book-col",b.col); bookEl.classList.toggle("golden",own);
  const jw="https://www.justwatch.com/uk/search?q="+encodeURIComponent(b.watch||b.t),yt=b.yt?"https://www.youtube.com/results?search_query="+encodeURIComponent(b.yt):"";
  const LV={Light:"Easy watching",Moderate:"Rewards attention",Demanding:"Demanding"},LN={Short:"One sitting or less",Medium:"A few evenings",Long:"A long commitment"};
  const bar=(lab,src,v,cls)=>`<div class="sbar ${cls||""}"><span>${lab}${src?`<small>${esc(src)}</small>`:""}</span><i><b style="width:${v==null?0:Math.max(2,Math.min(100,v))}%"></b></i><em>${v==null?"—":v}</em></div>`;
  const rel=(b.like||[]).map(id=>BY_ID[id]).filter(Boolean).map(r=>`<li><button class="rel" data-open="${r.id}">${spineSwatch(r)}<span><b>${esc(r.st)}${isOwned(r.id)?" ★":""}</b><span>${esc(r.form||"")}${r.score!=null?` · ${r.score}/100`:""} · ${esc(WINGS[r.w].name)}</span></span></button></li>`).join("");
  pagesEl.innerHTML=`
  <section class="page left" data-p="0">
    <div><span class="wing-chip" style="--wc:${W.color}">${esc(W.name)} · ${esc(b.form||"")}</span>${own?`<span class="gold-badge">★ In my collection</span>`:""}</div>
    ${b.fresh?`<div class="fresh-row"><span class="rank-badge">#${b.rank} trending</span><span class="status-pill ${esc(b.status||"out")}">${esc(b.when||"")}</span></div>`:""}
    <h1 class="bk-title" id="bk-title">${esc(b.st)}</h1>${b.sub?`<p class="bk-sub">${esc(b.sub)}</p>`:""}
    <div class="bk-author">${esc(b.a||"")}${b.cert?` <span class="cert-chip">${esc(b.cert)}</span>`:""}</div>
    <p class="bk-hook" style="margin-top:12px">${esc(b.hook||"")}</p>
    ${svcChips(b)}<div class="src-acts"><a class="golink" href="${esc(jw)}" target="_blank" rel="noopener noreferrer" style="--kc:#1f6f5c;margin-top:6px">${Array.isArray(b.on)&&b.on.length?"Find it elsewhere (JustWatch UK)":"Check JustWatch UK"} <span aria-hidden="true">↗</span></a>${yt?`<a class="golink" href="${esc(yt)}" target="_blank" rel="noopener noreferrer" style="--kc:#b3201b;margin-top:6px">Watch the trailer <span aria-hidden="true">↗</span></a>`:""}</div>
    <dl class="meta"><div><dt>${b.fresh&&b.status==="coming"?"Release":"Year"}</dt><dd>${esc(b.fresh&&b.status==="coming"?(b.when||b.y||""):(b.y||""))}</dd></div><div><dt>Watching</dt><dd>${LV[b.lvl]||""}</dd></div><div><dt>Commitment</dt><dd>${LN[b.len]||""}</dd></div></dl>
    <ul class="tags">${(b.tags||[]).map(t=>`<li>${esc(t)}</li>`).join("")}</ul>
    <span class="folio">i</span>
  </section>
  <section class="page right" data-p="1">
    <h2>What people think</h2>
    <div class="scorebars">${bar("Audience",b.aud&&b.aud.src,b.aud?+b.aud.score:null)}${bar("Critics",b.crit&&b.crit.src,b.crit?+b.crit.score:null)}${bar("Our score","",b.score,"ours")}</div>
    <p class="hint" style="margin-top:6px">Our score weights audience opinion 70% and critics 30%.</p>
    ${b.fresh&&b.buzz?`<h2>Why it's trending</h2><p>${esc(b.buzz)}</p>`:""}
    <h2>About it</h2><p class="dropcap">${esc(b.syn||"")}</p>
    <span class="folio">ii</span>
  </section>
  <section class="page left" data-p="2">
    <h2>Why watch</h2><p>${esc(b.why||"")}</p>
    <h2>Best for</h2><p>${esc(b.best||"")}</p>
    <span class="folio">iii</span>
  </section>
  <section class="page right" data-p="3">
    <h2>Shelved nearby</h2>${rel?`<p class="hint">If this one appeals, try one of these next.</p><ul class="related">${rel}</ul>`:`<p class="hint">Ask the Curator for something like it.</p>`}
    <div class="actions">
      <button class="act primary ${onList?"onlist":""}" data-act="list">${onList?"On your watchlist ✓ (remove)":"Add to my watchlist"}</button>
      <button class="act goldact ${own?"own":""}" data-act="own">${own?"★ In my collection (tap to undo)":"☆ Mark as in my collection"}</button>
      <button class="act" data-act="close">Put it back on the shelf</button>
    </div>
    <span class="folio">iv</span>
  </section>`;
  applySpread(); }
function screenUI(){
  const R=ROOMS[DIM]||ROOMS.books;
  // Rotunda branding: the building above, the room below, the Curator as the one guide
  const h1=document.querySelector(".brand h1"); if(h1){ if(!document.getElementById("rotKicker")){ const k=document.createElement("div"); k.id="rotKicker"; k.className="rot-kicker"; k.textContent="THE ROTUNDA"; h1.before(k); } h1.textContent=R.name; }
  document.title=R.name+" · The Rotunda";
  const set=(sel,t)=>{ const el=document.querySelector(sel); if(el) el.textContent=t; };
  set("#libDrawer h2",`${R.gIcon} The Curator · ${R.guide}`);
  const lb=document.getElementById("openLib"); if(lb) lb.textContent=`${R.gIcon} Ask the Curator`;
  const wk=document.getElementById("holoWake"); if(wk) wk.textContent="🤫 The Curator is quiet · tap to wake";
  const ph=document.getElementById("phLib"); if(ph){ ph.textContent=R.gIcon; ph.setAttribute("aria-label","Ask the Curator"); }
  /* REQ-171: the old Rooms button is now the way to the Atrium, the front door with the four room doors and the places.
     The places registry (62-places.js) opens it through data-place-open, and counts it as the menu's Atrium entry. */
  const db=document.getElementById("dimBtn"); if(db){ db.textContent="⌂ Atrium"; db.title="The Atrium: the four room doors and the places"; db.onclick=null; db.dataset.placeOpen="atrium"; }
  if(DIM!=="screen"&&DIM!=="games") return;
  document.body.classList.add("dim-screen");
  const root=document.documentElement.style; root.setProperty("--ai",WINGS.ai.color); root.setProperty("--sf",WINGS.sf.color); root.setProperty("--sci",WINGS.sci.color);
  document.querySelectorAll(".wing-btn[data-go]").forEach(x=>{ const g=x.dataset.go; if(WINGS[g]){ x.textContent=WINGS[g].name; x.style.setProperty("--wc",WINGS[g].color); } });
  set("#openCat","Find a title"); set("#catDrawer h2","Find a title"); set("#listDrawer h2","My watchlist");
  const ol=document.getElementById("openList"); if(ol&&ol.firstChild&&ol.firstChild.nodeType===3) ol.firstChild.textContent="Watchlist ";
  ["openNb","worldBtn"].forEach(id=>{ const el=document.getElementById(id); if(el) el.style.display="none"; });
  const li=document.getElementById("libInput"); if(li) li.placeholder="e.g. a series audiences love, or a film for tonight";
  const sc=document.getElementById("scene"); if(sc) sc.setAttribute("aria-label","The Screening Room: a round room with four sections of films, series, documentaries and new forms. Use the dock or arrow keys to turn and step up, then click a title to take it off the shelf. Find a title offers a keyboard-friendly list.");
  const hide=()=>{ if(!has3D) return; if(!cases.ai||!cases.ai.decor){ setTimeout(hide,300); return; } /* v42: rooms now have their own props, so they stay visible */ }; hide();
}
{ const _atb2=addToBook; addToBook=function(a){ const b=_atb2(a); if((DIM==="screen"||DIM==="games")&&!b.source){ b.screen=true; b.form="Added by you"; b.watch=(a.t+" "+(a.a||"")).trim(); b.score=null; } return b; }; }

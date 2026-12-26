/* =====================================================================
   The Atrium (13 Dec 2026, REQ-140 to REQ-149; design: docs/designs/atrium/). The arrival hall: a calm 2D page over
   the paused room, on the first open of each day (a day starts at 4 am). It shows what is on the go in all four rooms,
   what was lately finished, one line from the Curator, the four room doors and Explore (the Galaxy and the places). The rules are in 08b.
   ===================================================================== */
const ATR_COL={books:"var(--room-books,#ff8a5c)",music:"var(--room-music,#3fd0c0)",screen:"var(--room-screen,#b08cff)",games:"var(--room-games,#7fd87a)"};
const ATR_KEY={day:"rotunda-atrium-day",line:"rotunda-atrium-line",name:"rotunda-owner-name"};
function atrName(){ return atrCleanName(store.get(ATR_KEY.name,"")); }
function atrTitleHTML(h,name){ return esc(atrGreeting(h))+(name?`, <button type="button" class="atr-name" data-atr-name title="Change the name I use">${esc(name)}</button>`:""); }
const ATR_IC={books:'<path d="M3 5.5c3-1.2 6-1 9 1v13c-3-2-6-2.2-9-1z"/><path d="M21 5.5c-3-1.2-6-1-9 1v13c3-2 6-2.2 9-1z"/>',
  music:'<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  screen:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>',
  games:'<path d="M6.5 8h11a4.5 4.5 0 0 1 4.4 5.4l-.4 2a2.8 2.8 0 0 1-4.8 1.3L14.6 15H9.4l-2.1 1.7a2.8 2.8 0 0 1-4.8-1.3l-.4-2A4.5 4.5 0 0 1 6.5 8z"/><path d="M8 10.5v3M6.5 12h3"/>',
  arch:'<path d="M6 21V10a6 6 0 0 1 12 0v11"/><path d="M4 21h16"/>',dome:'<path d="M4 17a8 8 0 0 1 16 0"/><path d="M2.5 17h19"/><path d="M12 9v8M8 10.5l1 6.5M16 10.5l-1 6.5"/><path d="M12 9V6.5"/>',
  chev:'<path d="M9 6l6 6-6 6"/>'};
const atrIc=k=>`<svg class="atr-ic" viewBox="0 0 24 24" aria-hidden="true">${ATR_IC[k]||""}</svg>`;
const ATRIUM={el:null,auto:false,going:false,galaxy:store.get("rotunda-view-"+DIM,"room")==="galaxy",lineSeq:0};
const atrRoom=r=>ATR_WORDS[r].room;
/* The skylight: today's time of day, and the weather at the windows (31-…: WX). Offline it shows the time of day only. */
function atrWeather(){ try{ wxResolve(); return WX.kind; }catch(e){ return "clear"; } }
function atrMood(kind,h){ const night=h<6||h>=20; return kind==="rain"?"grey, with soft rain at the windows":kind==="snow"?"snow settling on the skylight":night?"a clear, dark sky":"dry, with a pale sky"; }
function atrSky(kind,h){ const sky=h<6||h>=21?["#141b2e","#0d1220","#120c09"]:h<9?["#c98a6a","#6d5a6a","#2a2224"]:h<17?(kind==="clear"?["#8fb3cf","#5c7a95","#2a2a2c"]:["#7d8c99","#4b5662","#2a2a2c"]):["#b0705a","#4d3b4a","#1d1418"];
  let fx=""; for(let i=0;i<40;i++){ const x=30+((i*53)%330),y=8+((i*37)%120); fx+=kind==="rain"?`<line x1="${x}" y1="${y}" x2="${x-4}" y2="${y+12}"/>`:kind==="snow"?`<circle cx="${x}" cy="${y}" r="1.4"/>`:(h<6||h>=21)&&i%3===0?`<circle cx="${x}" cy="${y%90}" r=".9"/>`:""; }
  return `<svg class="atr-sky" viewBox="0 0 390 150" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs><linearGradient id="atrSkyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".55" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>
    <clipPath id="atrDome"><path d="M30 150 A165 140 0 0 1 360 150 Z"/></clipPath><linearGradient id="atrFade" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#120c09" stop-opacity="0"/><stop offset="1" stop-color="#120c09" stop-opacity=".95"/></linearGradient></defs>
    <g clip-path="url(#atrDome)"><rect width="390" height="150" fill="url(#atrSkyG)"/>${kind!=="clear"?'<ellipse cx="120" cy="60" rx="90" ry="22" fill="#9aa6b0" opacity=".3"/><ellipse cx="270" cy="44" rx="110" ry="26" fill="#a7b2bb" opacity=".25"/>':""}
    <path d="M30 150 Q95 108 150 124 Q205 98 260 120 Q320 104 360 150Z" fill="#2c3531" opacity=".9"/><g class="atr-fx" stroke="#cfdbe6" fill="#e8eef4" stroke-width="1" opacity=".4">${fx}</g><rect width="390" height="150" fill="url(#atrFade)"/></g>
    <g stroke="#d1ab55" fill="none" opacity=".75"><path d="M30 150 A165 140 0 0 1 360 150" stroke-width="2.5"/><path d="M18 150 A177 150 0 0 1 372 150" stroke-width="1" opacity=".5"/><path d="M195 150 L195 10 M195 150 L104 34 M195 150 L286 34 M195 150 L52 86 M195 150 L338 86" stroke-width="1" opacity=".45"/></g></svg>`; }
function atrCover(x){ let h=0; for(const c of String(x.id)) h=(h*31+c.charCodeAt(0))>>>0; return `<span class="atr-cv atr-cv-${x.dim}" style="--c:hsl(${h%360} 38% 38%)" aria-hidden="true">${esc(atrShort(x.t))}</span>`; }
function atrRowHTML(r,now){ const x=r.item,here=r.dim===DIM;
  return `<li><button type="button" class="atr-row" data-atr-item="${esc(r.id)}" style="--rc:${ATR_COL[r.dim]}">${atrCover(x)}<span class="atr-tx"><span class="atr-t">${esc(atrShort(x.t))}</span><span class="atr-m">${esc(x.a||"")}</span><span class="atr-cue">${esc(atrCue(r.dim,r.since,now))}</span></span>
    <span class="atr-where${here?" here":""}">${here?atrIc(r.dim)+"Here":atrIc("arch")+esc(atrRoom(r.dim))}</span></button></li>`; }
function atrHTML(){ const now=Date.now(),d=new Date(now),h=d.getHours(),jr=(typeof JR==="object"&&JR)||{},offline=navigator.onLine===false,kind=offline?"clear":atrWeather();
  const og=atrOnGo(jr,catGet,now),lf=og.length?atrLately(jr,catGet,now,6):[],counts=atrRoomCounts(jr,catGet,now),back=atrRoom(DIM),explore=(CX.ok?[{galaxy:true,name:"The Galaxy",icon:"✦",blurb:"This room's shelves as stars"}]:[]).concat(PLACES.list.filter(p=>p.id!=="atrium"));
  const doors=ATR_DIMS.filter(r=>ROOMS[r]).map(r=>`<button type="button" class="atr-door${r===DIM?" cur":""}" data-atr-room="${r}" style="--rc:${ATR_COL[r]}"${r===DIM?' aria-current="true"':""}><span class="atr-arch">${atrIc(r)}</span><b>${esc(atrRoom(r))}</b><small>${r===DIM?"You were here":counts[r]?counts[r]+" on the go":"Nothing yet"}</small></button>`).join("");
  return `<div class="atr-in"><div class="atr-top"><span class="atr-kick">THE ROTUNDA<b> · ATRIUM</b></span><button type="button" class="atr-back" data-atr-back><span class="atr-ph">${esc(back)}</span><span class="atr-dk">Back to the ${esc(back)}</span>${atrIc("chev")}</button></div>
  ${atrSky(kind,h)}<div class="atr-greet"><h2 id="atrTitle">${atrTitleHTML(h,atrName())}</h2><p>${esc(atrDateLine(now))}${offline?"":` · <span class="atr-wx">${esc(atrMood(kind,h))}</span>`}</p>${offline?`<p><span class="atr-chip">Offline · everything on your shelves is still here</span></p>`:""}${atrName()?"":`<p class="atr-askp"><button type="button" class="atr-ask" data-atr-ask>What should I call you?</button></p>`}</div>
  <div class="atr-cur" id="atrCur" hidden><span class="atr-ava" aria-hidden="true"></span><div><span class="atr-k">THE CURATOR</span><q id="atrLine"></q></div></div>
  <div class="atr-grid"><div class="atr-col"><div class="atr-sh"><h3>On the go</h3>${og.length?`<small>${og.length} thing${og.length>1?"s":""} · newest first</small>`:""}</div>
    ${og.length?`<ul class="atr-og">${og.map(r=>atrRowHTML(r,now)).join("")}</ul>`:`<div class="atr-empty"><h4>Nothing on the go yet</h4><p>Start a book, an album, a film or a game in any room, and it will wait for you here.</p></div>`}
    ${lf.length?`<div class="atr-sh"><h3>Lately finished</h3><small>last two weeks</small></div><ul class="atr-lf">${lf.map(r=>`<li><button type="button" class="atr-fin" data-atr-item="${esc(r.id)}" style="--rc:${ATR_COL[r.dim]}">${atrCover(r.item)}<span class="atr-t">${esc(atrShort(r.item.t))}</span><span class="atr-d">${esc(atrDoneCue(r.dim,r.done))}</span></button></li>`).join("")}</ul>`:""}</div>
   <div class="atr-col"><div class="atr-sh"><h3>The rooms</h3></div><div class="atr-doors">${doors}</div>
    ${explore.length?`<button type="button" class="atr-place atr-explore" data-atr-explore aria-expanded="false" aria-controls="atrExplore"><span class="atr-tile" aria-hidden="true">🧭</span><span class="atr-tx"><span class="atr-t">Explore</span><span class="atr-m">${esc(explore.map(p=>p.name).join(" · "))}</span></span>${atrIc("chev")}</button>
    <ul class="atr-pl" id="atrExplore" hidden>${explore.map(p=>`<li><button type="button" class="atr-place" ${p.galaxy?"data-atr-galaxy":`data-place-open="${esc(p.id)}"`}><span class="atr-tile" aria-hidden="true">${esc(p.icon||"")}</span><span class="atr-tx"><span class="atr-t">${esc(p.name)}</span><span class="atr-m">${esc(p.blurb||"")}</span></span>${atrIc("chev")}</button></li>`).join("")}</ul>`:""}</div></div>
  ${ATRIUM.auto?`<p class="atr-foot">For the rest of today the Rotunda opens straight into your last room. Tomorrow you'll arrive here again.</p>`:""}</div>`; }
function atrOpen(){ const el=document.createElement("div"); el.id="atrium"; el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); el.setAttribute("aria-labelledby","atrTitle");
  el.innerHTML=atrHTML(); document.body.appendChild(el); ATRIUM.el=el; ATRIUM.going=false;
  el.addEventListener("click",atrClick); requestAnimationFrame(()=>el.classList.add("on"));
  const b=el.querySelector("[data-atr-back]"); if(b) b.focus({preventScroll:true}); atrLine(); atrNameFromAccount(); }
/* The name: asked once, saved in browser storage and the account (state/profile), so every device greets the same way. */
function atrShowName(name){ const el=ATRIUM.el; if(!el) return; const t=el.querySelector("#atrTitle"); if(t) t.innerHTML=atrTitleHTML(new Date().getHours(),name);
  const ask=el.querySelector(".atr-askp"); if(ask&&name) ask.remove(); const f=el.querySelector(".atr-nameform"); if(f) f.remove(); }
async function atrNameFromAccount(){ if(atrName()) return; try{ if(SYNC.db){ const d=await SYNC.db.collection("state").doc("profile").get(); const v=d&&d.exists?d.data():null; const n=atrCleanName(v&&v.name); if(n&&!atrName()){ store.set(ATR_KEY.name,n); atrShowName(n); } } }catch(e){} }
function atrSaveName(raw){ const n=atrCleanName(raw); store.set(ATR_KEY.name,n); try{ syncPush("state","profile",{name:n,upd:Date.now()}); }catch(e){} atrShowName(n);
  if(!n&&ATRIUM.el&&!ATRIUM.el.querySelector(".atr-askp")){ const g=ATRIUM.el.querySelector(".atr-greet"); if(g) g.insertAdjacentHTML("beforeend",`<p class="atr-askp"><button type="button" class="atr-ask" data-atr-ask>What should I call you?</button></p>`); } }
function atrAskName(){ const el=ATRIUM.el; if(!el||el.querySelector(".atr-nameform")) return; const g=el.querySelector(".atr-greet"); if(!g) return;
  const ask=g.querySelector(".atr-askp"); if(ask) ask.remove();
  g.insertAdjacentHTML("beforeend",`<form class="atr-nameform"><label for="atrNameIn">What should I call you?</label><input id="atrNameIn" maxlength="30" autocomplete="given-name" value="${esc(atrName())}"><button type="submit" class="atr-back">Save</button><button type="button" class="atr-back" data-atr-namex>Not now</button></form>`);
  const f=g.querySelector(".atr-nameform"),i=f.querySelector("input"); i.focus();
  f.addEventListener("submit",e=>{ e.preventDefault(); atrSaveName(i.value); });
  i.addEventListener("keydown",e=>{ if(e.key==="Escape"){ e.stopPropagation(); f.remove(); atrShowName(atrName()); if(!atrName()) atrSaveName(""); } }); }
function atrClose(){ const el=ATRIUM.el; ATRIUM.el=null; ATRIUM.lineSeq++; if(el) el.remove();
  const g=ATRIUM.galaxy&&!ATRIUM.going; ATRIUM.galaxy=false; ATRIUM.auto=false; if(g) setTimeout(()=>{ try{ constOpen(); }catch(e){} },60); }
function atrClick(e){ const t=e.target.closest("button,a"); if(!t) return;
  if(t.dataset.placeOpen){ ATRIUM.going=true; return; } /* the registry opens the place (62-places.js) */
  if(t.hasAttribute("data-atr-explore")){ const l=ATRIUM.el.querySelector("#atrExplore"); l.hidden=!l.hidden; t.setAttribute("aria-expanded",String(!l.hidden)); return; }
  if(t.hasAttribute("data-atr-galaxy")){ ATRIUM.going=true; placeClose(); constOpen(); return; }
  if(t.hasAttribute("data-atr-back")){ placeClose(); return; }
  if(t.hasAttribute("data-atr-ask")||t.hasAttribute("data-atr-name")){ atrAskName(); return; }
  if(t.hasAttribute("data-atr-namex")){ const f=t.closest(".atr-nameform"); if(f) f.remove(); if(!atrName()) atrSaveName(""); return; }
  const room=t.dataset.atrRoom; if(room){ ATRIUM.going=room!==DIM; placeClose(); if(room!==DIM) goRoom(room); return; }
  const id=t.dataset.atrItem; if(id){ ATRIUM.going=true; const away=catDim(id)!==DIM; t.classList.add("going"); if(away&&ATRIUM.el) ATRIUM.el.classList.add("leaving");
    setTimeout(()=>openItemAnywhere(id),reduceMotion?0:250); } }
/* The Curator's one line: made once a day, kept, and the same on every device (the account's state/atrium document).
   Offline, without Claude, or if the reply names anything not on the shelves, there is simply no line. */
function atrShowLine(parts){ const el=ATRIUM.el,q=el&&el.querySelector("#atrLine"); if(!q||!parts) return;
  q.innerHTML=parts.map(p=>p.id?`<button type="button" class="atr-title" data-atr-item="${esc(p.id)}">${esc(p.text)}</button>`:esc(p.text)).join(""); el.querySelector("#atrCur").hidden=false; }
function atrLinePrompt(now){ const jr=(typeof JR==="object"&&JR)||{},og=atrOnGo(jr,catGet,now),lf=atrLately(jr,catGet,now,4),seen=new Set(),pick=[];
  const add=(x,why)=>{ if(x&&!seen.has(x.id)&&pick.length<16){ seen.add(x.id); pick.push(`- [[${atrShort(x.t)}]] by ${x.a} (${ATR_WORDS[x.dim].room}; ${why})`); } };
  og.forEach(r=>add(r.item,"on the go")); lf.forEach(r=>add(r.item,"just finished"));
  Object.keys(jr).filter(id=>jr[id]&&jr[id].st==="want").sort((a,b)=>(+jr[b].upd||0)-(+jr[a].upd||0)).forEach(id=>add(catGet(id),"wants to start"));
  if(pick.length<6) catAll().filter(x=>!x.coming&&catStatus(x.id)==="owned").slice(0,8).forEach(x=>add(x,"on their shelves"));
  if(!pick.length) return "";
  return `You are the Curator of the Rotunda, a private home of four rooms (books, music, films and series, games) for one person. It is ${atrDateLine(now)}, ${atrMood(atrWeather(),new Date(now).getHours())}. Write ONE short, warm sentence (under 30 words) to greet them in the entrance hall, nudging them gently towards one or two of these:
${pick.join("\n")}
Rules: name only titles from this list, each written exactly as shown inside [[double brackets]]. No other titles. No counts, streaks or pressure. British English, plain text, no quotation marks.`; }
async function atrLine(){ if(navigator.onLine===false) return; const my=++ATRIUM.lineSeq,now=Date.now(),day=atrDayKey(now);
  const show=text=>{ const parts=atrParseLine(text,catAll()); if(my===ATRIUM.lineSeq) atrShowLine(parts); return !!parts; };
  const kept=store.get(ATR_KEY.line,null); if(kept&&kept.day===day&&kept.text){ show(kept.text); return; }
  try{ if(SYNC.db){ const d=await SYNC.db.collection("state").doc("atrium").get(); const v=d&&d.exists?d.data():null; if(v&&v.day===day&&v.text&&show(v.text)){ store.set(ATR_KEY.line,{day,text:v.text}); return; } } }catch(e){}
  let s=null; try{ s=LIB.sample||(window.claude&&typeof window.claude.use==="function"?await window.claude.use("sample"):null); }catch(e){} if(!s) return;
  const prompt=atrLinePrompt(now); if(!prompt) return; const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000);
  try{ const r=await s(prompt,{modelTier:"default",cache:false,signal:ctl.signal}),text=String((r&&r.text)||"").trim();
    if(atrParseLine(text,catAll())){ store.set(ATR_KEY.line,{day,text}); try{ syncPush("state","atrium",{day,text}); }catch(e){} show(text); } }
  catch(e){ /* quietly absent */ } finally{ clearTimeout(t); } }
placeRegister({id:"atrium",name:"The Atrium",icon:"⌂",blurb:"The arrival hall: what you're in the middle of, in every room",open:atrOpen,close:atrClose});
/* Getting back: the room plate's "THE ROTUNDA" becomes the Atrium button, and the Atrium leads the ⋯ More menu. */
function atrPlate(){ const k=document.getElementById("rotKicker"); if(!k||document.getElementById("atriumBtn")) return;
  k.textContent=""; const b=document.createElement("button"); b.type="button"; b.id="atriumBtn"; b.className="atr-pill"; b.title="The Atrium: what you're in the middle of, in every room"; b.dataset.placeOpen="atrium";
  b.innerHTML=atrIc("dome")+"<span>Atrium</span>"; k.appendChild(b); }
function atrMenuFirst(){ try{ placesMenus(); }catch(e){} const pop=document.getElementById("morePop"),b=pop&&pop.querySelector('[data-place-open="atrium"]'); if(b) pop.prepend(b); }
/* The front door (REQ-170): the Atrium on the first open of each day on this device, once the room has loaded. Later that
   day the Rotunda opens straight into the last room. The day is remembered in browser storage (rotunda-atrium-day), so the
   tests seed it to today (tests/helpers.js) to stay in the room, and leave it out to arrive here. */
function atrArrive(){ atrPlate(); atrMenuFirst();
  const now=Date.now(); if(PLACES.current||!atrShouldArrive(store.get(ATR_KEY.day,""),now,arrivingWithItem())) return;
  store.set(ATR_KEY.day,atrDayKey(now)); ATRIUM.auto=true; if(!placeOpen("atrium")) ATRIUM.auto=false; }
/* Wait for the room to finish loading, however long that takes (a slow phone can need well over 30 seconds). */
{ const w=()=>{ const ld=document.getElementById("loading"); if(ld&&!ld.classList.contains("done")){ setTimeout(w,100); return; } setTimeout(atrArrive,450); }; w(); }

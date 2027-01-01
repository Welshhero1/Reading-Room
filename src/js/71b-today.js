/* =====================================================================
   Today (1 Jan 2027, REQ-263 to REQ-268): what greets you on the first open of each day. It took this over from the Atrium.
   In space it is a panel over the universe: on a phone a short strip that pulls up, on a wide screen open at the side.
   In the library the same panel opens over the room, as a place (62-places.js), and waits folded at the side (todayDock, REQ-279).
   What it lists follows the Atrium's rules (08b-atrium-rules.js); the universe is drawn in 70-constellation.js.
   ===================================================================== */
const TODAY={el:null,fill:null,PEEK:104,dock:null,dockUp:false,wide:()=>innerWidth>=900};
const todayGreet=()=>atrGreetLine(new Date().getHours(),atrName());
/* Only the date: the room's weather is made up for the mood (31-journey-sync-ambience.js), so it is not given here as fact. */
const todayWhen=()=>atrDateLine(Date.now()).split(" · ")[0]+(navigator.onLine===false?" · offline, and everything on your shelves is still here":"");
const todayRow=(r,cue)=>`<li><button type="button" class="tdy-it" data-tdy-item="${esc(r.id)}" style="--rc:${ATR_COL[r.dim]}"><i class="tdy-dot"></i><span><b>${esc(atrShort(r.item.t))}</b><small>${esc(cue)}</small></span><em>${esc(atrRoom(r.dim).replace(/ Room$/,""))}</em></button></li>`;
function todayData(){ const now=Date.now(),jr=(typeof JR==="object"&&JR)||{},counts=atrRoomCounts(jr,catGet,now); let finds=[]; try{ finds=findsNow().show; }catch(e){}
  return {now,go:atrOnGo(jr,catGet,now),late:atrLately(jr,catGet,now,4),counts,n:ATR_DIMS.reduce((a,d)=>a+counts[d],0),finds}; }
function todayHTML(over){ const d=todayData(),first=d.go[0],name=atrName();
  return `<div class="tdy-top">${over?`<button type="button" class="tdy-x" aria-label="Close Today">×</button><h2 class="tdy-hi" id="tdyHi">${esc(todayGreet())}</h2><p class="tdy-when">${esc(todayWhen())}</p>`:""}
    ${over?`<h3 class="tdy-h">On the go</h3>`:`<button type="button" class="tdy-pull" aria-expanded="false" aria-controls="tdyBody"><b class="tdy-h">On the go</b> <span>${d.n?d.n+" across your rooms":"nothing yet"}</span></button>`}
    ${over||!first?"":`<button type="button" class="tdy-peek" data-tdy-item="${esc(first.id)}" style="--rc:${ATR_COL[first.dim]}"><i class="tdy-dot"></i><span>${esc(atrShort(first.item.t))}</span></button>`}</div>
  <div class="tdy-body" id="tdyBody">${d.go.length?`<ul>${d.go.map(r=>todayRow(r,atrCue(r.dim,r.since,d.now))).join("")}</ul>`:`<p>Start a book, an album, a film or a game in any room, and it will wait for you here.</p>`}
    ${d.late.length?`<h3>Lately finished</h3><ul>${d.late.map(r=>todayRow(r,atrDoneCue(r.dim,r.done))).join("")}</ul>`:""}
    <h3>New for you</h3>${d.finds.length?`<button type="button" class="tdy-new" data-tdy-new>${d.finds.length} to look at in the ${esc(atrRoom(DIM))}</button>`:`<p>${esc(findsEmpty)}</p>`}
    <h3>Rooms</h3><div class="tdy-rooms">${ATR_DIMS.filter(r=>ROOMS[r]).map(r=>`<button type="button" data-tdy-room="${r}" style="--rc:${ATR_COL[r]}"${r===DIM?' aria-current="true"':""}><i class="tdy-dot"></i>${esc(atrRoom(r))}<small>${r===DIM?"You were here":d.counts[r]?d.counts[r]+" on the go":"Nothing yet"}</small></button>`).join("")}</div>
    <form class="tdy-name" hidden><label for="tdyName">What should I call you?</label><input id="tdyName" maxlength="30" autocomplete="given-name" value="${esc(name)}"><button type="submit">Save</button></form>
    <button type="button" class="tdy-ask" data-tdy-ask>${name?"Change the name I use":"What should I call you?"}</button></div>`; }
/* One panel, in two places. go: {item(id), room(r), finds(), close(), changed(), named()}; over: it is over the library, always open. */
function todayMake(over,go){ const el=document.createElement("section"); el.className="tdy"+(over?" over up":""); if(!over) el.setAttribute("aria-label","Today"); let up=over,skip=false,drag=null,was=""; const peek=go.peek||TODAY.PEEK;
  const $=c=>el.querySelector(c),full=()=>Math.round(innerHeight*.72);
  const set=(v,focus,first)=>{ if(over) return; up=v; el.classList.toggle("up",v); el.style.height=""; const p=$(".tdy-pull"),b=$(".tdy-body"); p.setAttribute("aria-expanded",String(v)); b.inert=!v; if(focus) p.focus({preventScroll:true}); if(!first&&go.changed) go.changed(v); };
  const fill=()=>{ const h=todayHTML(over); if(h===was||$(".tdy-name:not([hidden])")) return; was=h; const b=$(".tdy-body"),y=b?b.scrollTop:0,f=el.contains(document.activeElement)&&document.activeElement,k=f&&["tdyItem","tdyRoom"].map(n=>f.dataset[n]?`[data-${n==="tdyItem"?"tdy-item":"tdy-room"}="${CSS.escape(f.dataset[n])}"]`:"").find(Boolean);
    el.innerHTML=h; if(!over){ $(".tdy-pull").setAttribute("aria-expanded",String(up)); $(".tdy-body").inert=!up; } $(".tdy-body").scrollTop=y; if(f){ const t=(k&&$(".tdy-body "+k))||$(".tdy-pull,.tdy-x"); if(t) t.focus({preventScroll:true}); } };
  el.addEventListener("click",e=>{ if(skip) return; const b=e.target.closest("button"); if(!b) return; const t=b.dataset;
    if(b.matches(".tdy-pull")) set(!up); else if(b.matches(".tdy-x")) go.close(); else if(t.tdyItem) go.item(t.tdyItem); else if(t.tdyRoom) go.room(t.tdyRoom); else if("tdyNew" in t) go.finds();
    else if("tdyAsk" in t){ b.hidden=true; $(".tdy-name").hidden=false; $("#tdyName").focus(); } });
  el.addEventListener("submit",e=>{ e.preventDefault(); atrSaveName($("#tdyName").value); $(".tdy-name").hidden=true; was=""; fill(); if(go.named) go.named(); const a=$(".tdy-ask"); if(a) a.focus({preventScroll:true}); });
  el.addEventListener("keydown",e=>{ if(e.key!=="Escape"||e.target.id!=="tdyName") return; e.stopPropagation(); $(".tdy-name").hidden=true; const a=$(".tdy-ask"); a.hidden=false; a.focus({preventScroll:true}); });
  /* On a phone the strip follows the finger, then settles open or shut. Followed on the window: a quick pull leaves the strip at once. */
  const move=e=>{ if(!drag||e.pointerId!==drag.id) return; drag.m=Math.max(drag.m,Math.abs(e.clientY-drag.y)); if(drag.m<7) return; el.classList.add("drag"); el.style.height=Math.max(peek,Math.min(full(),drag.h+drag.y-e.clientY))+"px"; };
  const drop=e=>{ if(!drag||e.pointerId!==drag.id) return; window.removeEventListener("pointermove",move); ["pointerup","pointercancel"].forEach(t=>window.removeEventListener(t,drop)); const m=drag.m,h=el.offsetHeight; drag=null; el.classList.remove("drag"); if(m<7) return; skip=true; setTimeout(()=>{ skip=false; },60); set(up?h>full()-60:h>peek+60); };
  el.addEventListener("pointerdown",e=>{ if(over||drag||TODAY.wide()||!e.target.closest(".tdy-top")) return; drag={id:e.pointerId,y:e.clientY,h:el.offsetHeight,m:0}; window.addEventListener("pointermove",move); ["pointerup","pointercancel"].forEach(t=>window.addEventListener(t,drop)); });
  fill(); return {el,fill,set,isUp:()=>up}; }
/* Over the library: a place like the others, so the room pauses, Escape closes it and focus goes back. */
function todayOver(){ const scrim=document.createElement("div"); scrim.id="today"; scrim.setAttribute("role","dialog"); scrim.setAttribute("aria-modal","true"); scrim.setAttribute("aria-labelledby","tdyHi");
  const p=todayMake(true,{item:id=>openItemAnywhere(id),room:r=>{ placeClose(r!==DIM); if(r!==DIM) goRoom(r,"library"); },finds:()=>{ placeClose(true); openFinds(); },close:()=>placeClose()});
  scrim.append(p.el); scrim.addEventListener("click",e=>{ if(e.target===scrim) placeClose(); }); document.body.append(scrim); TODAY.el=scrim; TODAY.fill=p.fill; requestAnimationFrame(()=>scrim.classList.add("on")); p.el.querySelector(".tdy-x").focus({preventScroll:true}); todayName(p.fill); }
/* The name given on another device. */
async function todayName(then){ if(atrName()) return; await atrNameFromAccount(); if(atrName()) then(); }
placeRegister({id:"today",name:"Today",icon:"☀",blurb:"What you're in the middle of, and what's new",open:todayOver,close:()=>{ if(TODAY.el) TODAY.el.remove(); TODAY.el=TODAY.fill=null; }});
/* Beside the room (REQ-279, REQ-280): folded to a small tab on a wide screen and a strip along the bottom on a narrow one. The room keeps
   going. It is made when the room is in view and taken away when a book, a place or space covers it, so only one Today exists at a time. */
function todayDock(){ const b=document.body.classList,on=has3D&&!CONST.open&&!PLACES.current&&!["reading","const-open","place-open"].some(c=>b.contains(c)); b.toggle("today-dock",on);
  if(!on){ if(TODAY.dock){ TODAY.dock.box.remove(); TODAY.dock=null; } return; } if(TODAY.dock) return;
  const box=document.createElement("div"),shut=()=>{ if(!TODAY.wide()) p.set(false); }; box.id="todayDock"; box.innerHTML=`<div class="tdy-away"></div>`;
  const p=todayMake(false,{peek:52,item:id=>{ shut(); openItemAnywhere(id); },room:r=>{ if(r===DIM) p.set(false,true); else goRoom(r,"library"); },finds:()=>{ shut(); openFinds(); },changed:v=>{ TODAY.dockUp=v; }});
  box.append(p.el); box.firstChild.onclick=()=>p.set(false); box.addEventListener("keydown",e=>{ if(e.key==="Escape"&&p.isUp()){ e.preventDefault(); p.set(false,true); } e.stopPropagation(); });
  p.set(TODAY.dockUp&&TODAY.wide(),false,true); document.body.append(box); TODAY.dock={box,fill:p.fill}; todayDockTop(); }
/* On a wide screen it hangs below the buttons at the top right, however many rows they take. */
function todayDockTop(){ const t=document.querySelector(".hud-top .tools"); if(TODAY.dock&&t) TODAY.dock.box.style.setProperty("--top",Math.round(t.getBoundingClientRect().bottom+10)+"px"); }
TODAY.refresh=()=>{ if(TODAY.fill) TODAY.fill(); if(TODAY.dock) TODAY.dock.fill(); };
window.addEventListener("bookstates",()=>TODAY.refresh());
/* The day's first open (a day starts at 4 am). In space, the universe; in the library, over the room. Without 3D the Atrium still
   does this, until it goes. Remembered in browser storage under the Atrium's own key, so only one of them ever opens by itself. */
function todayArrive(){ if(VIEW_FIRST.first!=="today") return; if(PLACES.current||CONST.open){ viewVeil(false); return; }
  store.set(ATR_KEY.day,atrDayKey(Date.now()));
  if(!has3D){ ATRIUM.auto=true; if(!placeOpen("atrium")) ATRIUM.auto=false; return; }
  if(VIEW_FIRST.view==="space"&&constOpen({at:{lv:"universe"}})) return;
  viewVeil(false); placeOpen("today"); }
{ const w=()=>{ const ld=document.getElementById("loading"); if(ld&&!ld.classList.contains("done")){ setTimeout(w,100); return; } setTimeout(()=>{ todayArrive(); todayDock(); new MutationObserver(todayDock).observe(document.body,{attributes:true,attributeFilter:["class"]}); const t=document.querySelector(".hud-top .tools"); if(t) new ResizeObserver(todayDockTop).observe(t); },450); }; w(); }

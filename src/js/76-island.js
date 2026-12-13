/* =====================================================================
   The Island, as the Harbour (13 Dec 2026, REQ-120 to REQ-139): the place itself.
   Registers with the places registry (62-places.js), so it appears in the ⋯ More menu and the hall of doors, and opens
   over the room (which pauses). Leave or Escape returns to the room, and the whole 3D scene is thrown away.
   Sailing: tap or click the water to sail there; on a keyboard ← → steer, ↑ sails on and ↓ eases off.
   The world draws only while something moves; with reduced motion there is no swell or camera drift, so it then rests.
   This slice: the sea, the islands and sailing. Lights, cards, the journal, the chart, finds and sound come later.
   ===================================================================== */
const ISLAND={world:null,el:null,boat:null,keys:{},raf:0,last:0,lastDraw:0,dirty:true,reduce:false,phone:false,where:"",left:null,offs:[]};
const ISLAND_WELCOME_KEY="rotunda-harbour-welcome-v1";

function islandOpen(){ const I=ISLAND;
  I.reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  I.phone=window.matchMedia("(pointer: coarse)").matches||innerWidth<700;
  const welcome=!store.get(ISLAND_WELCOME_KEY,false),act=I.phone?"Tap":"Click";
  const el=I.el=document.createElement("div"); el.id="island"; el.className="isl"+(I.phone?" isl-phone":"");
  el.setAttribute("role","dialog"); el.setAttribute("aria-label","The Harbour");
  el.innerHTML=`<canvas class="isl-cv" tabindex="0" aria-label="The sea. ${act} the water to sail there${I.phone?"":", or steer with the arrow keys"}."></canvas>
  <div class="isl-labels" aria-hidden="true"></div><div class="isl-ripples" aria-hidden="true"></div>
  <div class="isl-plate"><div class="isl-k">The Harbour</div><div class="isl-t" aria-live="polite">Leaving the Rotunda</div></div>
  <div class="isl-top"><button type="button" class="isl-btn isl-leave" title="Back to the room">Leave${I.phone?"":` <span class="isl-kbd">Esc</span>`}</button></div>
  <section class="isl-welcome" aria-labelledby="islWelcomeH"${welcome?"":" hidden"}><h2 id="islWelcomeH">Welcome to the Harbour</h2><ul>
    <li><i aria-hidden="true">⌖</i><span>${act} the water and the boat sails there.${I.phone?"":` Or steer with <span class="isl-kbd">←</span> <span class="isl-kbd">→</span> and sail on with <span class="isl-kbd">↑</span>.`}</span></li>
    <li><i aria-hidden="true">⚓</i><span>The boat can't tip over or run aground. It simply stops.</span></li></ul>
    <button type="button" class="isl-cast">Cast off</button></section>
  <div class="isl-no3d" hidden><p>The Harbour needs 3D graphics, which this browser can't show just now.</p></div>`;
  document.body.appendChild(el);
  const cv=el.querySelector(".isl-cv"),on=(t,k,f,opt)=>{ t.addEventListener(k,f,opt); I.offs.push(()=>t.removeEventListener(k,f,opt)); };
  el.querySelector(".isl-leave").onclick=()=>placeClose();
  el.querySelector(".isl-cast").onclick=islandCastOff;
  I.boat=Object.assign({v:0,target:null,turn:0,throttle:0},HARBOUR_START); I.keys={}; I.where=""; I.left=null;
  try{ if(typeof has3D!=="undefined"&&!has3D) throw new Error("no 3D"); I.world=harbourWorld(cv,{phone:I.phone,reduce:I.reduce}); }
  catch(e){ console.warn("harbour",e); I.world=null; el.querySelector(".isl-no3d").hidden=false; cv.hidden=true; el.querySelector(".isl-welcome").hidden=true; }
  if(I.world){ const fit=()=>{ I.world.setSize(el.clientWidth||innerWidth,el.clientHeight||innerHeight); I.dirty=true; islandWake(); }; fit();
    I.world.cam.x=I.boat.x; I.world.cam.z=I.boat.z-I.world.cam.lead;
    on(window,"resize",fit); on(window,"keyup",islandKeyUp,true); on(window,"blur",()=>{ I.keys={}; });
    let down=null;
    on(cv,"pointerdown",e=>{ down={x:e.clientX,y:e.clientY,t:performance.now()}; });
    on(cv,"pointerup",e=>{ const d=down; down=null; if(!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)>12||performance.now()-d.t>700) return;
      const p=I.world.seaAt(e.clientX,e.clientY); if(p){ islandSailTo(p.x,p.z); islandRipple(e.clientX,e.clientY); } }); }
  requestAnimationFrame(()=>el.classList.add("on"));
  const f=welcome&&I.world?el.querySelector(".isl-cast"):I.world?cv:el.querySelector(".isl-leave"); try{ f.focus({preventScroll:true}); }catch(e){}
  islandWake(); }

function islandClose(){ const I=ISLAND; if(I.raf) cancelAnimationFrame(I.raf); I.raf=0;
  I.offs.forEach(f=>f()); I.offs=[]; I.keys={};
  if(I.world){ try{ I.left=I.world.dispose(); }catch(e){ console.warn("harbour",e); } I.world=null; }
  if(I.el){ I.el.remove(); I.el=null; } }

function islandCastOff(){ const I=ISLAND; store.set(ISLAND_WELCOME_KEY,true); if(!I.el) return;
  I.el.querySelector(".isl-welcome").hidden=true; I.el.querySelector(".isl-labels").innerHTML="";
  try{ I.el.querySelector(".isl-cv").focus({preventScroll:true}); }catch(e){} I.dirty=true; islandWake(); }

/* Sail to a point on the sea (or the nearest open water to it). instant = be there now (for the tests). */
function islandSailTo(x,z,instant){ const I=ISLAND,t=harbourTarget(x,z); if(!I.boat) return null;
  if(instant){ Object.assign(I.boat,{x:t.x,z:t.z,v:0,target:null,throttle:0}); if(I.world){ I.world.cam.x=t.x; I.world.cam.z=t.z-I.world.cam.lead; } }
  else Object.assign(I.boat,{target:t,throttle:0});
  I.dirty=true; islandWake(); return t; }

/* Keys while the Harbour is open (62-places.js sends them here first). true = handled. */
function islandKey(e){ const I=ISLAND,b=I.boat,wel=I.el&&I.el.querySelector(".isl-welcome");
  if(e.key==="Escape"&&wel&&!wel.hidden&&I.world){ e.preventDefault(); islandCastOff(); return true; }
  if(!I.world||!b) return false;
  const field=/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||"");
  if(field) return false;
  if(e.key==="ArrowLeft"||e.key==="ArrowRight"){ e.preventDefault(); I.keys[e.key]=true; if(b.target){ b.target=null; b.throttle=Math.min(1,b.v/HARBOUR_BOAT.vmax); } islandWake(); return true; }
  if(e.key==="ArrowUp"){ e.preventDefault(); if(b.target){ b.target=null; b.throttle=Math.min(1,b.v/HARBOUR_BOAT.vmax); } b.throttle=Math.min(1,(b.throttle||0)+.5); islandWake(); return true; }
  if(e.key==="ArrowDown"){ e.preventDefault(); if(b.target){ b.target=null; b.throttle=Math.min(1,b.v/HARBOUR_BOAT.vmax); } b.throttle=Math.max(0,(b.throttle||0)-.5); islandWake(); return true; }
  return false; }
function islandKeyUp(e){ if(e.key==="ArrowLeft"||e.key==="ArrowRight") delete ISLAND.keys[e.key]; }

function islandRipple(x,y){ const I=ISLAND; if(!I.el||I.reduce) return; const r=document.createElement("span"); r.className="isl-ripple"; r.style.left=x+"px"; r.style.top=y+"px";
  I.el.querySelector(".isl-ripples").appendChild(r); setTimeout(()=>r.remove(),900); }

function islandWake(){ if(!ISLAND.raf&&ISLAND.world) ISLAND.raf=requestAnimationFrame(islandTick); }
/* One tick: sail, follow with the camera, and draw if anything moved. The swell (and rain) draw at a calm 20 a second;
   with reduced motion nothing moves when the boat is still, so the loop rests until the next tap or key. */
function islandTick(now){ const I=ISLAND,W=I.world; I.raf=0; if(!W) return;
  const dt=Math.min(.1,I.last?(now-I.last)/1000:.016); I.last=now; const b=I.boat;
  b.turn=(I.keys.ArrowRight?1:0)-(I.keys.ArrowLeft?1:0);
  const sailing=!!(b.target||b.v>0||b.turn||b.throttle>0); if(sailing) I.boat=sailStep(b,dt);
  const c=W.cam,fx=I.boat.x,fz=I.boat.z-W.cam.lead,k=Math.min(1,dt*2.2); c.x+=(fx-c.x)*k; c.z+=(fz-c.z)*k;
  const camMoving=Math.hypot(fx-c.x,fz-c.z)>.05,moving=sailing||camMoving,idle=!I.reduce;
  if(moving||I.dirty||(idle&&now-I.lastDraw>=48)){ W.frame(now,I.boat,I.reduce); I.lastDraw=now; I.dirty=false; islandHud(); }
  if(moving||idle) I.raf=requestAnimationFrame(islandTick); else I.last=0; }

/* The place plate says where you are; on the first visit the islands are named on the water. */
function islandHud(){ const I=ISLAND; if(!I.el) return; const n=harbourNear(I.boat.x,I.boat.z);
  const where=!n?"At sea":n.room==="home"?"Leaving the Rotunda":"Off "+n.name;
  if(where!==I.where){ I.where=where; I.el.querySelector(".isl-t").textContent=where; }
  const wel=I.el.querySelector(".isl-welcome"),lab=I.el.querySelector(".isl-labels");
  if(wel.hidden){ if(lab.firstChild) lab.innerHTML=""; return; }
  lab.innerHTML=HARBOUR_ISLES.map(s=>{ const p=I.world.toScreen(s.x,s.room==="books"?20:16,s.z); const w=I.el.clientWidth; return p.on?`<span class="isl-label" style="left:${Math.max(84,Math.min(w-84,p.x)).toFixed(0)}px;top:${p.y.toFixed(0)}px;--c:var(--room-${s.room},${HARBOUR_COL[s.room]})">${esc(s.name)}</span>`:""; }).join(""); }

placeRegister({id:"island",name:"The Harbour",icon:"⛵",blurb:"Sail out to four small islands, one for each room",open:islandOpen,close:islandClose,onKey:islandKey});

/* Test controls (tests/island.spec.js): sail anywhere at once, read the state, set the time of day and weather. */
window.__island={
  sailTo:(x,z,instant)=>islandSailTo(x,z,instant!==false),
  state:()=>{ const I=ISLAND,b=I.boat||{}; return {open:!!I.world,x:b.x,z:b.z,h:b.h,v:b.v,throttle:b.throttle,target:b.target||null,shore:b.shore||null,
    running:!!I.raf,frames:I.world?I.world.frames:0,where:I.where,reduce:I.reduce,phone:I.phone,ratio:I.world?I.world.ratio():0,left:I.left}; },
  sky:s=>{ if(ISLAND.world){ ISLAND.world.setSky(s); ISLAND.dirty=true; islandWake(); } } };

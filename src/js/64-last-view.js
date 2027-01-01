/* =====================================================================
   Space or Library (1 Jan 2027, REQ-255 to REQ-260): the app opens in the view this device used last.
   - One setting for all four rooms, in browser storage. Only the Space | Library switch changes it: closing the space view with Escape,
     opening a place, or going to one item never does. Nothing saved means the library.
   - Changing room reloads the page, so goRoom leaves a note of the view you were in, and you arrive in the same one.
   - VIEW_FIRST is the one decision about what shows first. Nothing else may open itself.
   ===================================================================== */
/* A note for the next page: open this item in that room's galaxy. Read once, and too old after 90 seconds. */
const CONST_GOTO_KEY="rotunda-galaxy-goto";
const CONST_GOTO=(()=>{ let v=null; try{ v=JSON.parse(localStorage.getItem(CONST_GOTO_KEY)); localStorage.removeItem(CONST_GOTO_KEY); }catch(e){} return v&&v.id&&Math.abs(Date.now()-(+v.at||0))<90000?String(v.id):""; })();
const VIEW_KEY="rotunda-last-view",VIEW_CARRY_KEY="rotunda-carry-view";
const viewLast=()=>store.get(VIEW_KEY,"library")==="space"?"space":"library";
function viewSave(v){ store.set(VIEW_KEY,v==="space"?"space":"library"); }
/* The view you are in, or the one you return to when the open place closes. */
const viewNow=()=>CONST.open||(PLACES.current&&PLACES.back)?"space":"library";
function viewCarry(v){ try{ sessionStorage.setItem(VIEW_CARRY_KEY,JSON.stringify({v,at:Date.now()})); }catch(e){} }
/* What shows first: one item asked for, Today on the day's first open, a planet found from another room, or the view itself. */
function viewFirst(s){ const view=s.goto?"space":s.carry||s.last; return {first:s.item?"item":s.today&&!s.goto?"today":view,view:s.item?"library":view}; }
const VIEW_FIRST=(()=>{ let c=null; try{ c=JSON.parse(sessionStorage.getItem(VIEW_CARRY_KEY)); sessionStorage.removeItem(VIEW_CARRY_KEY); }catch(e){}
  const carry=c&&Math.abs(Date.now()-(+c.at||0))<90000&&(c.v==="space"||c.v==="library")?c.v:"";
  return viewFirst({item:arrivingWithItem(),today:atrShouldArrive(store.get("rotunda-atrium-day",""),Date.now(),false),goto:CONST_GOTO,carry,last:viewLast()}); })();
/* While the room loads behind it, a dark veil stands in, so the room does not flash by first. It always lifts, even if something fails. */
function viewVeil(on){ let v=document.getElementById("spaceVeil"); if(!on){ if(v){ v.classList.add("off"); setTimeout(()=>v.remove(),500); } return; } if(v) return;
  v=document.createElement("div"); v.id="spaceVeil"; v.setAttribute("role","status"); v.textContent="Finding your galaxy…"; document.body.appendChild(v); setTimeout(()=>viewVeil(false),60000); }
if(VIEW_FIRST.first!=="item"&&VIEW_FIRST.view==="space"&&has3D) viewVeil(true);

/* ---------- the switch, the same in both views ---------- */
const viewSwitchHTML=cur=>[["space","Space"],["library","Library"]].map(([k,l])=>`<button type="button" data-view="${k}" aria-pressed="${k===cur}">${l}</button>`).join("");
function viewSwitch(cur){ const s=document.createElement("div"); s.className="view-switch"; s.setAttribute("role","group"); s.setAttribute("aria-label","View"); s.innerHTML=viewSwitchHTML(cur);
  s.addEventListener("click",e=>{ const b=e.target.closest("[data-view]"); if(b) viewGo(b.dataset.view); }); return s; }
/* Switching keeps your place: a planet and its book on the shelf, a sun and its bookcase, and back again. */
function viewGo(v){ if(v===(CONST.open?"space":"library")) return;
  if(v==="space"){ const L=CONST.left,w=currentGenre(),back=L&&L.w===w; if(constOpen(back?{at:L.at,id:L.id}:{arm:GENRES.indexOf(w)})) viewSave("space"); return; }
  viewSave("library"); const p=CONST.place(); constClose(); if(p.w) CONST.left.w=p.w; setTimeout(()=>viewShelf(p),450); const b=document.querySelector(".hud-top .view-switch [data-view=space]"); if(b) b.focus({preventScroll:true}); }
async function viewShelf(p){ try{ if(!has3D||CONST.open||PLACES.current||bookState!=="walk"||cam.moving) return; const o=p.id&&books3d.find(x=>x.b.id===p.id); if(o){ await goToShelf(o); return; }
  if(!p.w) return; if(cam.mode==="shelf"&&shelf.g!==p.w) await stepBack(); if(cam.mode==="hub"&&currentGenre()!==p.w) await turnTo(p.w); }catch(e){ console.warn("shelf",e); } }
/* In the library the switch sits with the room switcher; on a phone it goes under the Menu button, where the space view has it too. */
function viewUI(){ const bar=document.querySelector(".phone-bar"),strip=document.getElementById("roomStrip"); if(!bar||!strip) return; const s=viewSwitch("library");
  const put=()=>{ if(phoneMQ.matches) bar.appendChild(s); else strip.parentElement.insertBefore(s,strip); }; put(); try{ phoneMQ.addEventListener("change",put); }catch(e){ phoneMQ.addListener(put); }
  const w=()=>{ if(!document.getElementById("loading").classList.contains("done")){ setTimeout(w,200); return; } if(!has3D){ s.remove(); viewVeil(false); } }; w(); }

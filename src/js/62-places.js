/* =====================================================================
   Places (13 Dec 2026, REQ-111 and REQ-112): the Atrium, the Island, Threads and Exhibitions, beside the four rooms.
   A place opens over the room, full screen, like the space view (70-constellation.js). Each place registers itself once:
     placeRegister({id, name, icon, blurb, hidden, open(), close(), onKey(e)})   (hidden: kept, but in no menu)
   open() builds its own screen (and its own 3D scene, if any); close() takes it all down again.
   This file does the rest, the same for every place:
   - only one place (or the space view) is open at a time;
   - the room behind pauses: its 3D loop stops (30-librarian.js), the Curator's words hide, and keys stop reaching it;
   - Escape closes the place and focus returns to where it was;
   - the places appear in the ⋯ More menu (and the Atrium lists them: since 13 Dec 2026 it is the way to choose a room or place).
   ===================================================================== */
const PLACES={list:[],current:null,lastFocus:null,back:false}   // back: the space view was open underneath, and returns;
const placeById=id=>PLACES.list.find(p=>p.id===id)||null;
function placeRegister(p){ if(!p||!p.id||typeof p.open!=="function"||placeById(p.id)) return false; PLACES.list.push(p); placesMenus(); return true; }
function placeOpen(id){ const p=placeById(id); if(!p) return false; if(PLACES.current===id) return true;
  const back=CONST.open||PLACES.back; if(PLACES.current) placeClose(true);
  try{ if(CONST.open) constClose(); }catch(e){} PLACES.back=back;
  try{ closeDrawers(); }catch(e){}
  try{ if(readingBook) hideReader(); }catch(e){}
  PLACES.lastFocus=document.activeElement; PLACES.current=id; window.__placeOpen=id;
  document.body.classList.add("place-open"); document.body.dataset.place=id;
  try{ p.open(); }catch(e){ console.warn("place "+id,e); placeClose(); return false; }
  return true; }
/* going: true when something else opens next, so the space view stays closed. */
function placeClose(going){ const id=PLACES.current; if(!id) return; const back=PLACES.back&&going!==true; PLACES.back=false; const p=placeById(id); PLACES.current=null;
  try{ if(p&&typeof p.close==="function") p.close(); }catch(e){ console.warn("place "+id,e); }
  window.__placeOpen=null; document.body.classList.remove("place-open"); delete document.body.dataset.place;
  try{ PERF.lastIn=performance.now(); }catch(e){}
  const f=PLACES.lastFocus; PLACES.lastFocus=null; try{ if(f&&document.contains(f)) f.focus({preventScroll:true}); }catch(e){}
  if(back) setTimeout(()=>{ if(!PLACES.current) constOpen(CONST.left||{}); },60); }
/* While a place is open, keys go to the place, never to the room behind it. Typing in a field still works. */
window.addEventListener("keydown",e=>{ if(!PLACES.current) return; const p=placeById(PLACES.current);
  let done=false; try{ if(p&&typeof p.onKey==="function") done=p.onKey(e)===true; }catch(err){ console.warn(err); }
  if(!done&&e.key==="Escape"){ e.preventDefault(); placeClose(); }
  const field=/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||"")||(e.target&&e.target.isContentEditable);
  if(!field) e.stopPropagation(); },true);
/* The menus. Called when a place registers and once the page has loaded (the ⋯ More menu is made at start-up). */
function placesMenus(){ const btn=(p,cls)=>{ const b=document.createElement("button"); b.type="button"; b.className=cls; b.dataset.placeOpen=p.id; b.textContent=`${p.icon||""} ${p.name}`.trim(); if(p.blurb) b.title=p.blurb; return b; };
  const pop=document.getElementById("morePop");
  if(pop) PLACES.list.slice().reverse().forEach(p=>{ if(!p.hidden&&!pop.querySelector(`[data-place-open="${p.id}"]`)) pop.prepend(btn(p,"tool-btn")); }); }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-place-open]"); if(b){ e.preventDefault(); placeOpen(b.dataset.placeOpen); } });
{ let k=0; const w=()=>{ const ld=document.getElementById("loading"); if((ld&&ld.classList.contains("done"))||k++>300) placesMenus(); else setTimeout(w,100); }; w(); }

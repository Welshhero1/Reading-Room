/* =====================================================================
   Open anywhere (13 Dec 2026, REQ-113 and REQ-114): open any item from any place, whichever room it lives in.
   Each room has its own reader, so an item from another room is opened by going through that room's door (the page
   reloads, with the usual door animation) and opening it on arrival. The note left for the next page is read and
   deleted first thing, so a failed arrival can never loop, and it is ignored if it is more than 90 seconds old.
   ===================================================================== */
const OPEN_ON_ARRIVAL_KEY="rotunda-open-on-arrival";
const ARRIVAL=(()=>{ let v=null; try{ v=JSON.parse(localStorage.getItem(OPEN_ON_ARRIVAL_KEY)); localStorage.removeItem(OPEN_ON_ARRIVAL_KEY); }catch(e){}
  return v&&typeof v==="object"&&v.id&&Date.now()-(+v.at||0)<90000&&Date.now()>=(+v.at||0)-5000?{id:String(v.id)}:null; })();
/* True when this page was opened to show one item: a place that would open by itself (such as the Atrium) stays shut. */
const arrivingWithItem=()=>!!ARRIVAL;
function openItemAnywhere(id){ const dim=catDim(id);
  if(!dim){ toast("That one isn't in the Rotunda any more."); return false; }
  if(dim===DIM){ const b=BY_ID[id]; if(!b){ toast("That one isn't on these shelves any more."); return false; }
    try{ placeClose(); }catch(e){} try{ if(CONST.open) constClose(); }catch(e){} try{ closeDrawers(); }catch(e){}
    openFoundNow(b); return true; }
  store.set(OPEN_ON_ARRIVAL_KEY,{id,at:Date.now()}); store.set("rotunda-view-"+dim,"room"); /* arrive in the room, not its galaxy */
  try{ placeClose(); }catch(e){}
  goRoom(dim); return true; }
if(ARRIVAL){ let k=0; const w=()=>{ const ld=document.getElementById("loading");
    if(!(ld&&ld.classList.contains("done"))&&k++<300){ setTimeout(w,100); return; }
    /* a kept new book (31b) is only placed once the week's list has arrived */
    if(!BY_ID[ARRIVAL.id]&&KEPT[ARRIVAL.id]&&!REFRESH.settled&&k++<300){ setTimeout(w,100); return; }
    setTimeout(()=>{ const b=BY_ID[ARRIVAL.id]; if(b) openFoundNow(b); else toast("That one isn't on these shelves any more."); },400); }; w(); }

/* ==================================================================
   Book states: the rules, with no 3D and no page code, so they can be unit-tested (tests/book-state.spec.js).
   A journey entry: { st: "want"|"reading"|"done", since, done, rate, note, upd }.
   My list is not stored on its own: it is every item marked Want or Reading, in the order added (since).
   ================================================================== */
const LIST_STATES=["want","reading"];
const onListSt=st=>LIST_STATES.includes(st);

/* The entry after a change. upd stamps every change so the newest wins between devices.
   Returns null when nothing is left to keep (no status, rating or note). */
function nextJourney(old,patch,now,today){
  const j=Object.assign({},old,patch,{upd:now});
  if(!j.st) delete j.st;
  if(j.st==="done"){ if(!j.done) j.done=today; } else delete j.done;
  if(onListSt(j.st)){ j.since=old&&onListSt(old.st)&&old.since?old.since:(+(patch||{}).since||now); } else delete j.since;
  if(!j.rate) delete j.rate;
  if(!j.note) delete j.note;
  return (j.st||j.rate||j.note)?j:null; }

function listFromJourney(jr){
  return Object.keys(jr).filter(id=>jr[id]&&onListSt(jr[id].st)).sort((a,b)=>(+jr[a].since||+jr[a].upd||0)-(+jr[b].since||+jr[b].upd||0)); }

/* "My list" toggle: adding marks Want; removing clears the status (Want or Reading). */
function toggleListPatch(j){ return j&&onListSt(j.st)?{st:""}:{st:"want"}; }

/* One-off migration of the old stored list: items with no status become Want, keeping their order.
   Items already Want, Reading or Finished keep their status. Returns { id: patch }. */
function migrateList(ids,jr,now){ const out={},list=(Array.isArray(ids)?ids:[]).filter(id=>typeof id==="string"&&id&&id.length<64);
  list.forEach((id,i)=>{ const j=jr[id]; if(j&&j.st) return; out[id]={st:"want",since:now-list.length+i}; });
  return out; }

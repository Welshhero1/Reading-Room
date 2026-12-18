/* Sync rules for the reading journey (pure: no page, storage or database; unit-tested in tests/sync.spec.js).
   The journey is kept in the browser and in the account, one document per item.
   - A removal is written as a deletion marker { del:true, upd } rather than deleting the document, so a device that
     still holds an older copy can see the item was removed and does not bring it back (REQ-174).
   - A change waiting to be sent (queued, or in flight) counts as this device's latest word on that item: it is kept
     unless the account holds something newer, and then it is dropped so it never overwrites the newer change (REQ-175). */
const JOURNEY_STATES=["want","reading","done"];
function journeyTomb(upd){ return {del:true,upd:+upd||0}; }
const isTomb=x=>!!(x&&typeof x==="object"&&x.del);
/* An account document turned into a clean journey entry, or null when nothing is left to keep. */
function cleanJourney(a){ if(!a||typeof a!=="object"||a.del) return null;
  const j={st:JOURNEY_STATES.includes(a.st)?a.st:undefined,rate:Math.max(0,Math.min(5,+a.rate||0))||undefined,note:a.note?String(a.note).slice(0,1500):undefined,
    done:/^\d{4}-\d\d-\d\d$/.test(a.done||"")?a.done:undefined,since:+a.since||undefined,upd:+a.upd||0};
  Object.keys(j).forEach(k=>{ if(j[k]===undefined) delete j[k]; });
  return (j.st||j.rate||j.note)?j:null; }
/* Merge what the account holds into this device's journey.
   local:   { id: entry }            this device's journey
   remote:  { id: document }         the account's journey documents (entries or deletion markers)
   pending: { id: job }              changes waiting to be sent (an entry, or a deletion marker)
   first:   true on the first answer from the account in this visit
   Returns { jr, push, drop }: the new local journey, the ids to send, and the ids whose waiting change is now stale. */
function journeyMerge(local,remote,pending,first){
  const jr={},push=[],drop=[];
  const ids=new Set([...Object.keys(local||{}),...Object.keys(remote||{}),...Object.keys(pending||{})]);
  ids.forEach(id=>{ const l=local&&local[id],r=remote&&remote[id],q=pending?pending[id]:undefined;
    const rUpd=r?(+r.upd||0):-1;
    if(q!==undefined&&q!==null){ /* this device has a change on its way */
      if(r&&rUpd>(+q.upd||0)){ drop.push(id); const c=cleanJourney(r); if(c) jr[id]=c; }  /* the account is newer: take it */
      else if(l) jr[id]=l;                                                                  /* ours stands (absent if ours is a removal) */
      return; }
    if(isTomb(r)){ if(l&&(+l.upd||0)>rUpd){ jr[id]=l; push.push(id); } return; }          /* removed elsewhere, unless changed here since */
    if(r){ const c=cleanJourney(r);
      if(!l||rUpd>=(+l.upd||0)){ if(c) jr[id]=c; }
      else { jr[id]=l; push.push(id); }
      return; }
    if(l){ if(first){ jr[id]=l; push.push(id); } }                                          /* new on this device while away (REQ-063) */
  });
  return {jr,push,drop}; }
/* How long to wait before sending a failed change again: 2 s, 8 s, 30 s, then every minute. */
function syncRetryDelay(tries){ return [2000,8000,30000,60000][Math.max(0,Math.min(3,(tries|0)-1))]; }

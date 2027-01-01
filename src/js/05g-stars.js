/* =====================================================================
   Permanent stars, rules only (1 Jan 2027, REQ-269 to REQ-272). No 3D and no page code: unit-tested in tests/stars.spec.js.
   Every finished title lights a small star in its room's galaxy, and it stays: reading or playing something again deletes its
   finished date (05-book-state.js), so a star has a record of its own, in the account as state/star_<id>:
     {at, day, room, group, sure}   lit      sure: the group was worked out in the item's own room
     {at, off:true}                 put out: the title was not finished after all
   at is the time of the change in the journey, never "now", so every device works out the same record and the newest wins.
   ===================================================================== */
const STAR_PREFIX="star_",STAR_SLIP=10*60e3;   // changed back within ten minutes: a slip of the finger, not a second reading
const starLive=r=>!!(r&&+r.at>0&&!r.off);
const starWhole=r=>!!(r&&typeof r==="object"&&+r.at>0&&(r.off||["books","music","screen","games"].includes(r.room)));
/* What the journey now says about one title's star: {at,day} to light it, {at,off} to put it out, null to leave it alone.
   gone: when the title's journey entry was cleared away, if it was. */
function starNext(rec,j,gone){ const live=starLive(rec),at=rec?+rec.at||0:0,st=(j&&j.st)||"",u=+(j?j.upd:gone)||0;
  if(st==="done") return live||(rec&&u<=at)?null:{at:Math.max(u,1),day:/^\d{4}-\d\d-\d\d$/.test(j.done||"")?j.done:""};
  if(!live||u<=at||st&&u-at>STAR_SLIP) return null;
  return {at:u,off:true}; }
/* This device's records and the account's: the newest wins; of two alike, the one that is sure of its group. push: what the account lacks. */
function mergeStars(local,remote){ const stars={},push=[]; let changed=false;
  new Set([...Object.keys(local),...Object.keys(remote)]).forEach(id=>{ const l=starWhole(local[id])?local[id]:null,r=starWhole(remote[id])?remote[id]:null; if(!l&&!r) return;
    const mine=!!l&&(!r||+l.at>+r.at||+l.at===+r.at&&!!l.sure&&!r.sure); stars[id]=mine?l:r; if(mine) push.push(id); else if(!l||+l.at!==+r.at||!!l.sure!==!!r.sure) changed=true; });
  return {stars,push,changed}; }
/* Three numbers from 0 to 1 that never change for one title, so its star keeps its place for good. */
function starDice(id){ let h=2166136261; return [1,2,3].map(k=>{ for(const c of id+k) h=Math.imul(h^c.charCodeAt(0),16777619); h^=h>>>15; h=Math.imul(h,2246822507); h^=h>>>13; return (h>>>0)/4294967296; }); }

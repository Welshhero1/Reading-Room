/* ==================================================================
   To check (31 Dec 2026, REQ-231 to REQ-236): upkeep the Curator has found and only the owner may settle. Rules only: no 3D and no
   page code (tests/checks.spec.js), shared with the upkeep tool (tools/drive-export/upkeep.js).
   The upkeep job writes state/checks {at, list}. The owner's answers are the page's own: state/checks-said {said:{id:{on,at}}}.
   ================================================================== */
const CHECKS_MAX=5,CHECK_KINDS=["dup","old","gone","gap"],CHECK_GAPS={creator:"who made it",year:"the year",hook:"what it is",link:"a link"};
const checkId=v=>/^[A-Za-z0-9_-]{1,80}$/.test(String(v||""))?String(v):"";
/* A check with fixed fields, or null. item: what it is about; keep: the copy that stays (dup only). The words come from here, never from the document. */
function cleanCheck(d){ if(!d||typeof d!=="object"||!CHECK_KINDS.includes(d.kind)||!["books","music","screen","games"].includes(d.dim)) return null;
  const c={id:checkId(d.id),kind:d.kind,dim:d.dim,item:checkId(d.item)}; if(!c.id||!c.item) return null;
  if(c.kind==="dup"){ c.keep=checkId(d.keep); if(!c.keep||c.keep===c.item) return null; }
  if(c.kind==="old"){ c.month=/^20\d\d-(0[1-9]|1[0-2])$/.test(d.month||"")?d.month:""; if(!c.month) return null; }
  if(c.kind==="gap"){ c.gaps=(Array.isArray(d.gaps)?d.gaps:[]).filter(g=>Object.hasOwn(CHECK_GAPS,g)); if(!c.gaps.length) return null; }
  return c; }
/* What to show in one room. get(id): the item on the shelves now, or nothing. S: keepState() (05b). said: {id:{on,at}}. stay: what they chose to keep in Refresh the shelves.
   Something the owner has marked since the job looked is never offered for removal. */
function checksList(list,o){ const out=[];
  (Array.isArray(list)?list:[]).map(cleanCheck).forEach(c=>{ if(!c||c.dim!==o.dim||((o.said||{})[c.id]||{}).on||out.some(x=>x.item===c.item)) return;
    const b=o.get(c.item),k=c.kind==="dup"?o.get(c.keep):null; if(!b||(c.kind==="dup"&&!k)||(c.kind!=="gap"&&isMarked(c.item,o.S))||(c.kind==="old"&&((o.stay||{})[c.item]||{}).on)) return;
    out.push(Object.assign({b,k},c)); });
  return out.slice(0,CHECKS_MAX); }
const checkMonth=m=>["January","February","March","April","May","June","July","August","September","October","November","December"][+m.slice(5)-1]+" "+m.slice(0,4);
function checkReason(c,shelf){
  if(c.kind==="dup") return c.b.w===c.k.w?`There are two of these on ${shelf(c.b.w)}.`:`This is on ${shelf(c.k.w)} and on ${shelf(c.b.w)}.`;
  if(c.kind==="old") return `This link is about ${checkMonth(c.month)}, so it is out of date.`;
  if(c.kind==="gone") return "This link no longer works.";
  const g=c.gaps.map(x=>CHECK_GAPS[x]); return `I couldn't confirm ${g.length>1?g.slice(0,-1).join(", ")+" or "+g[g.length-1]:g[0]}, so I left it blank.`; }

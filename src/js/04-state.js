
/* Reading Room new & coming soon shelf, re-checked 16 Nov 2026 */
const FRESH_BOOKS_FIX=[
 {id:"f_hfdoubt",action:"remove",set:{}},
 {id:"f_merlin",action:"fix",set:{date:"2027-01-28",status:"coming",band:"28 JAN",when:"Coming 28 Jan 2027 (UK, Hachette)"}},
 {id:"f_agi",action:"keep",set:{}},{id:"f_coexist",action:"keep",set:{}},{id:"f_gebru",action:"keep",set:{}},
 {id:"f_lepore",action:"keep",set:{}},{id:"f_socher",action:"keep",set:{}},{id:"f_turkle",action:"keep",set:{}},
 {id:"f_rising",action:"keep",set:{}},{id:"f_bob6",action:"keep",set:{}},{id:"f_paradox",action:"keep",set:{}},
 {id:"f_scalzi",action:"keep",set:{}},{id:"f_roundabout",action:"keep",set:{}},{id:"f_mickey",action:"keep",set:{}},
 {id:"f_bigmath",action:"keep",set:{}},{id:"f_feast",action:"keep",set:{}},{id:"f_cocreation",action:"keep",set:{}},
 {id:"f_bohr",action:"keep",set:{}},{id:"f_end",action:"keep",set:{}},{id:"f_wireheads",action:"keep",set:{}}
];
const FRESH_BOOKS_ADD=[
 {id:"f_lead_goldman",fresh:true,rank:1,w:"lead",t:"Manage the Machine: How to Harness Human-AI Collaboration at Work",a:"Paula Goldman",y:"2026",date:"2026-09-15",status:"out",band:"NEW",when:"Out now · 15 Sep 2026",lvl:"Light",len:"Medium",tags:["AI at work","practical","leadership"],
  hook:`A practical guide to integrating AI into the workplace, by Salesforce's chief ethical and humane use officer.`,
  syn:`Goldman sets out how organisations can work with AI effectively and responsibly, drawing on her role leading ethical and humane use at Salesforce.`,
  buzz:`One of Next Big Idea Club's ten best business books of the fall.`,
  why:`Directly relevant to an AI lead running teams.`,best:`Leaders rolling AI out to their teams.`,like:["humanmachine","competingai","powerpred"]},
 {id:"f_lead_webb",fresh:true,rank:2,w:"lead",t:"Leadership Intelligence: Science-Backed Strategies for Mastering 21 Everyday Management Challenges",a:"Caroline Webb",y:"2026",date:"2026-09-08",status:"out",band:"NEW",when:"Out now · 8 Sep 2026",lvl:"Light",len:"Medium",tags:["management","behavioural science","practical"],
  hook:`A science-based playbook for 21 everyday management challenges.`,
  syn:`Webb offers strategies, grounded in behavioural science, for the situations managers meet at every level.`,
  buzz:`A Next Big Idea Club pick for fall 2026.`,
  why:`A practical reference for a new director with direct reports.`,best:`New and experienced managers.`,like:["highoutput","makingmgr","multipliers"]},
 {id:"f_lead_halevy",fresh:true,rank:3,w:"lead",t:"Level Up: Why Hierarchies Are Broken and How to Fix Them",a:"Nir Halevy",y:"2026",date:"2026-10-20",status:"out",band:"NEW",when:"Out now · 20 Oct 2026",lvl:"Light",len:"Medium",tags:["hierarchy","organisation design","management"],
  hook:`Why many workplace hierarchies are broken, and how people at any rank can fix them.`,
  syn:`Halevy argues that hierarchies often fail the people inside them and shows how people at any level can improve them.`,
  buzz:`A Next Big Idea Club pick for fall 2026.`,
  why:`Useful for anyone designing a DevOps organisation.`,best:`Leaders shaping team structures.`,like:["turnship","culturemap","fearless"]},
 {id:"f_lead_diamond",fresh:true,rank:4,w:"lead",t:"Profits, Prophets, Coaches, and Kings: (When) Do Leaders Matter?",a:"Jared Diamond",y:"2026",date:"2026-09-01",status:"out",band:"NEW",when:"Out now · 1 Sep 2026",lvl:"Moderate",len:"Medium",tags:["leadership","history","big ideas"],
  hook:`Jared Diamond asks when leaders matter across politics, religion, business and sport.`,
  syn:`A study of leadership in several fields, asking how and when leaders change outcomes.`,
  buzz:`A Next Big Idea Club pick for fall 2026.`,
  why:`A broad, thoughtful take on what leadership can and cannot do.`,best:`Readers who like big-picture history.`,like:["sevenhabits","mgmtmaster","drive"]},
 {id:"f_lead_martin",fresh:true,rank:5,w:"lead",t:"Collective Confidence: The Winning Formula of the World's Best Teams",a:"Andre Martin",y:"2026",date:"2026-09-08",status:"out",band:"NEW",when:"Out now · 8 Sep 2026",lvl:"Light",len:"Medium",tags:["teams","confidence","performance"],
  hook:`Shared confidence, not talent or resources, sets great teams apart.`,
  syn:`Martin argues that collective confidence is the common factor in extraordinary teams.`,
  buzz:`A Next Big Idea Club pick for fall 2026.`,
  why:`Relevant to building high-performing engineering teams.`,best:`Team leaders.`,like:["highperf","fearless","crucial"]}
];

;try{ const _dimNow=(()=>{ try{ const v=JSON.parse(localStorage.getItem("reading-room-dimension")); return v||"books"; }catch(e){ return "books"; } })(); if(_dimNow==="books"||!["music","screen","games"].includes(_dimNow)) FRESH_BOOKS_FIX.forEach(f=>{ const i=BOOKS.findIndex(b=>b.id===f.id); if(i<0) return; if(f.action==="remove") BOOKS.splice(i,1); else if(f.action==="fix"&&f.set) Object.assign(BOOKS[i],f.set); });
  if(_dimNow==="books"||!["music","screen","games"].includes(_dimNow)) FRESH_BOOKS_ADD.forEach(b=>{ if(b&&b.id&&!BOOKS.some(x=>x.id===b.id)) BOOKS.push(b); }); }catch(e){ console.warn("fresh books",e); }
(function prep(){
  const counters={ai:0,sf:0,sci:0,lead:0};
  BOOKS.forEach((b,i)=>{
    if(b.source){ prepSource(b); return; }
    if(b.st===undefined){ const k=b.t.indexOf(": "); b.st=k>0?b.t.slice(0,k):b.t; b.sub=k>0?b.t.slice(k+2):""; }
    if(b.fresh){ b.col=FRESH_PAL[(b.rank*3+b.w.length)%FRESH_PAL.length]; b.pick=1000+b.rank; } else { const pal=WINGS[b.w].palette; b.col=pal[(counters[b.w]*5)%pal.length]; b.pick=counters[b.w]++; }
    if(!b.sur){ b.sur=b.a.split(/,| & | with /)[0].trim().split(" ").pop(); }
    if(b.id==="threebody") b.sur="Liu";
    if(b.id==="lefthand") b.sur="Le Guin";
    BY_ID[b.id]=b;
  });
})();
function prepSource(b){ b.st=b.t; b.sub=""; b.col=KINDS[b.kind].col; b.pick=2000+(b.rank||0); b.sur=b.sur||b.a; b.y=b.y||""; b.like=b.like||[]; BY_ID[b.id]=b; }
function safeUrl(u){ try{ const x=new URL(u); return /^https?:$/.test(x.protocol)?x.href:"#"; }catch(e){ return "#"; } }
function hostOf(u){ try{ return new URL(u).host.replace(/^www\./,""); }catch(e){ return ""; } }
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};

/* owned (golden) state */
const ownOverrides=store.get("reading-room-owned-v1",{}),ownAt=store.get("reading-room-owned-at-v1",{})||{};   /* ownAt: when each was last changed, so the newest wins (REQ-202) */
const ownedRaw=id=>(id in ownOverrides)?ownOverrides[id]:OWNED_DEFAULT.includes(id);
// a series counts as fully golden only when you own every book; owning some of it is shown on the Series Book
const isOwned=id=>{ const S=SER_BY_ID[id]; return S?S.vols.every(v=>ownedRaw(v.id)):ownedRaw(id); };
const ownedVols=b=>b&&b.series?b.vols.filter(v=>ownedRaw(v.id)):[];
const ownTouch=b=>b.series?ownedVols(b).length>0:ownedRaw(b.id);
function ownSummary(b){ const v=ownedVols(b); if(!v.length) return ""; if(v.length===b.vols.length) return "You own the whole series";
  return v.length===1?`You own Book ${v[0].n}, ${v[0].t}`:`You own ${v.length} of the ${b.vols.length} books (${v.map(x=>"Book "+x.n).join(", ")})`; }
function setOwned(id,v){ ownOverrides[id]=v; ownAt[id]=nextTime(Date.now(),ownAt[id]); store.set("reading-room-owned-v1",ownOverrides); store.set("reading-room-owned-at-v1",ownAt); keepCheck(id); updateBrand(); refreshGolden(id);
  const S=SERIES.find(x=>x.vols.some(q=>q.id===id)); if(S) refreshGolden(S.id); if(catOpen()) renderCatalogue(); }
function updateBrand(){ const ids=new Set([...OWNED_DEFAULT,...Object.keys(ownOverrides)]), n=[...ids].filter(ownedRaw).length;
  const f=BOOKS.filter(b=>b.fresh&&!b.start).length, m=BOOKS.filter(b=>!b.source&&!b.inSeries&&(!b.fresh||b.start)).length, l=BOOKS.filter(b=>b.source&&!b.nb).length, nb=BOOKS.filter(b=>b.nb).length;
  document.getElementById("brandLine").innerHTML=`${m} favourites (${SERIES.length} as series) + ${f} new &amp; latest · ${l} links${nb?` · ${nb} notebook${nb>1?"s":""}`:""} · <b>★ ${n} golden</b> at home`;
  // Every change to a book's personal state (yours, list, journey) passes through here, from any surface or from sync.
  // Views that show those states, such as the galaxy, listen for this and refresh.
  try{ window.dispatchEvent(new Event("bookstates")); }catch(e){} }

/* reading list */
/* My list is not stored on its own any more: it is every item marked Want or Reading (05-book-state.js).
   myList is that view, recalculated by saveList() whenever the journey changes. The old stored list is migrated once (31-…). */
let myList=[];
function saveList(){ myList=listFromJourney(JR); document.getElementById("listCount").textContent=myList.filter(id=>BY_ID[id]||/^nb_/.test(id)).length; }
function toggleList(id){
  const was=(JR[id]||{}).st, name=BY_ID[id]?BY_ID[id].st:"it";
  setJourney(id,toggleListPatch(JR[id]));
  toast(onListSt(was)?(was==="reading"?`Removed "${name}" from your list, and stopped reading it`:`Removed "${name}" from your list`):`Added "${name}" to your list as want to read`);
  renderMyList(); if(catOpen()) renderCatalogue();
}
let toastTimer;
function toast(msg){ const t=document.getElementById("toast"); t.textContent=msg; t.classList.add("on"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove("on"),2600); }


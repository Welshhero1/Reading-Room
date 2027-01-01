/* =====================================================================
   The space view, rules only (31 Dec 2026, REQ-247 to REQ-254). No 3D and no page code: unit-tested in tests/space.spec.js.
   Universe = all four rooms. Galaxy = one room. Arm = one bookcase. Sun = a group (05f), or small groups sharing one.
   Planet = one item; a series is one planet and its books are moons. The Core = what is on the go.
   ===================================================================== */
const SPACE_MIN=3;                                   // a sun with fewer planets shares with a neighbour on its arm
const SPACE_R0=5.5,SPACE_R1=30,SPACE_B=Math.tan(22*Math.PI/180);   // logarithmic arms, opening at 22 degrees like a real spiral
/* The four bookcase colours of every room: the page only knows its own room's (WINGS). Checked against them by a test. */
const SPACE_ARMS={books:["#5fd3f0","#b994ff","#e0b765","#57d68d"],music:["#e8c46a","#ff6b57","#3fc9b4","#2e9e5b"],screen:["#e0414f","#3d8bff","#f2a33a","#e046c8"],games:["#2fbf71","#8b5cf6","#38bdf8","#ff6a1a"]};
/* A sun's colour is that of a real star at its temperature (Planck's law, turned into screen colour): a fuller group is a bigger,
   hotter, whiter sun, as on the main sequence. The list stops before the blue-white stars. No star looks green or violet, so the
   bookcase's colour is in the gas round it. [most items, kelvin, colour, radius (the spread is less than in real stars)] */
const SPACE_SUNS=[[4,3850,"#ffd19e",1],[7,4450,"#ffddba",1.1],[11,5772,"#fff1ea",1.25],[Infinity,6550,"#fff9ff",1.45]];
const spaceSun=n=>{ const [,k,colour,r]=SPACE_SUNS.find(x=>n<=x[0]); return {k,colour,r}; };
/* The small stars behind the planets: mostly soft white and gold, some orange, a few blue-white, as in a real sky.
   Chosen by number, not at random, because another random call would rearrange the deep field. */
const SPACE_STARS=[["#d9d3ca",9],["#d9c09c",5],["#d9a781",3],["#b0bbd9",3]].flatMap(([c,n])=>Array(n).fill(c));
const spaceStar=i=>SPACE_STARS[i*7%SPACE_STARS.length];
const spaceNames=L=>L.length<2?L.join(""):L.slice(0,-1).join(", ")+" & "+L[L.length-1];
/* items: [{id,g,st}], in the shelves' own order (strongest pick first); g is the group's key. Every item gets exactly one sun, on its own arm.
   Nearest the sun: what the owner wants next, then the strongest picks; finished ones are outermost. */
function spaceSuns(items,systems,arms){ const by={},out=[]; items.forEach(i=>(by[i.g]=by[i.g]||[]).push(i));
  arms.forEach((w,arm)=>{ const G=systems.filter(s=>s.arm===w&&by[s.key]).map(s=>({key:s.key,keys:[s.key],names:[s.chart],blurb:s.blurb,items:by[s.key].slice()}));
    const small=(a,b)=>a.items.length-b.items.length||(a.key<b.key?-1:1);
    while(G.length>1){ G.sort(small); if(G[0].items.length>=SPACE_MIN) break; const s=G.shift(),t=G[0]; t.names.push(...s.names); t.keys.push(...s.keys); t.items.push(...s.items); t.blurb=""; }
    G.sort((a,b)=>small(b,a)).forEach((g,k)=>out.push({key:g.key,keys:g.keys,w,arm,k,of:G.length,name:spaceNames(g.names),blurb:g.blurb,items:spaceOrder(g.items)})); });
  return out; }
function spaceOrder(items){ const o={want:0,done:2}; return items.map((x,i)=>[x,i]).sort((a,b)=>((o[a[0].st]??1)-(o[b[0].st]??1))||a[1]-b[1]).map(x=>x[0]); }
/* A point on an arm, r from the middle. Everything turns towards smaller angles, so the arms trail, as they do in the sky. */
function spaceArm(arm,r){ const t=arm*Math.PI/2+Math.log(r/SPACE_R0)/SPACE_B; return [Math.cos(t)*r,Math.sin(t)*r]; }
const spaceSunR=s=>9+(s.of>1?s.k/(s.of-1):.4)*18.5;
/* How far round something has moved after t seconds, r from what it circles: near things go faster, by Kepler's third law. */
const spaceTurn=(t,r)=>-2.2*t/Math.pow(r,1.5);
/* A series' state from its own and its books': on the go if any is, wanted if any is, finished only when all are. */
function spaceState(own,vols){ const all=[own].concat(vols); return all.includes("reading")?"reading":all.includes("want")?"want":vols.length&&vols.every(s=>s==="done")||own==="done"?"done":""; }
/* What a room other than this one holds, from the catalogue: [{id,t,a}], a series counted once, and so is one title kept twice. */
function spaceRoomItems(list,series,gone){ const of={},seen=new Set(),out=[],titles=new Set(),put=(id,t,a)=>{ const k=String(t).toLowerCase(); if(!titles.has(k)){ titles.add(k); out.push({id,t,a}); } }; (series||[]).forEach(S=>{ of[S.id]=S; S.vols.forEach(v=>{ if(v.id) of[v.id]=S; }); });
  list.forEach(b=>{ if(gone(b)) return; const S=of[b.id]; if(S){ if(gone(S)||seen.has(S.id)) return; seen.add(S.id); put(S.id,S.t,S.a||b.a); return; } put(b.id,b.t,b.a); }); return out; }

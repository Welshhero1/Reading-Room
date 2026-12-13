/* =====================================================================
   The Island, as the Harbour (13 Dec 2026, REQ-120 to REQ-139): pure rules, no DOM and no Three.js.
   You sail a small boat out of the Rotunda's harbour to four little islands, one for each room.
   Here: which week it is, where the islands sit, the shore the boat can't cross, and how the boat moves.
   Unit-tested in tests/island.spec.js. The 3D scene is 75-island-world.js; the place itself is 76-island.js.
   Ground plan in metres: x runs east, z runs south, so north is -z. Heading 0 is north, turning clockwise.
   ===================================================================== */
/* The four islands, one per room, around the Rotunda's harbour in the south. r = the island's radius at the waterline. */
const HARBOUR_ISLES=[
  {room:"books",name:"The Library Rock",x:-52,z:-38,r:17},
  {room:"music",name:"Song Holm",x:50,z:-44,r:16},
  {room:"screen",name:"Picture Pier",x:-58,z:14,r:14,pier:{x:-24,z:14,w:3}}, // the pier runs east to a little cinema
  {room:"games",name:"Arcade Isle",x:56,z:10,r:16}];
const HARBOUR_HOME={name:"the Rotunda",x:0,z:64,r:15};     // the Rotunda stands on a round headland
const HARBOUR_START={x:0,z:43,h:0};                         // the boat waits at the harbour mouth, facing north
const HARBOUR_SEA=112;                                      // open water ends here: the boat turns no further out
const HARBOUR_BOAT={vmax:5,accel:2,turn:.9,clear:3.5};      // top speed 5 m/s, gentle turns, keeps 3.5 m off any shore
const harbourIsle=room=>HARBOUR_ISLES.find(i=>i.room===room)||null;

/* The ISO week, e.g. "2026-W50": weeks start on Monday, so the lights change on Mondays. */
function isoWeek(d){ const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())),day=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-day);
  const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1)),wk=Math.ceil(((t-y0)/864e5+1)/7); return t.getUTCFullYear()+"-W"+String(wk).padStart(2,"0"); }

/* The shore limit: the nearest point of open water to (x,z). Inside an island (or too close), it is pushed out to the shore;
   beyond the open sea, it is drawn back in. hit = the shore it met (a room, "home" or "sea"), or null in open water. */
function harbourShore(x,z){ let hit=null; const clear=HARBOUR_BOAT.clear;
  for(let pass=0;pass<2;pass++){
    HARBOUR_ISLES.concat([Object.assign({room:"home"},HARBOUR_HOME)]).forEach(I=>{ const dx=x-I.x,dz=z-I.z,d=Math.hypot(dx,dz),R=I.r+clear;
      if(d<R){ const k=d>1e-6?R/d:0; x=d>1e-6?I.x+dx*k:I.x; z=d>1e-6?I.z+dz*k:I.z-R; hit=I.room; }
      if(I.pier){ const P=I.pier,sx=P.x-I.x,sz=P.z-I.z,t=Math.max(0,Math.min(1,((x-I.x)*sx+(z-I.z)*sz)/(sx*sx+sz*sz))),qx=I.x+sx*t,qz=I.z+sz*t,
          ex=x-qx,ez=z-qz,e=Math.hypot(ex,ez),W=P.w+clear; // the pier and its cinema are shore too
        if(e<W){ x=e>1e-6?qx+ex*W/e:qx; z=e>1e-6?qz+ez*W/e:qz-W; hit=I.room; } } });
    const d=Math.hypot(x,z); if(d>HARBOUR_SEA){ x*=HARBOUR_SEA/d; z*=HARBOUR_SEA/d; hit=hit||"sea"; } }
  return {x,z,hit}; }

/* Where a tap on (x,z) sends the boat: that spot, or the nearest open water to it. */
/* The camera's framing for a screen shape (width / height). A lower, ~40 degree view on a wide screen; on a tall
   phone a little steeper and further back, far enough that every island (and its edge) fits across the screen
   when the boat is at the harbour mouth. */
const HARBOUR_HALFWIDTH=Math.max(...HARBOUR_ISLES.map(I=>Math.abs(I.x)+I.r))+6;
function harbourCamera(aspect){ const a=Math.max(.3,Math.min(3,+aspect||1)), tall=a<1;
  const fov=tall?58:45, pitch=(tall?46:40)*Math.PI/180;
  const hHalf=Math.atan(Math.tan(fov*Math.PI/360)*a);
  return {fov,pitch,dist:Math.max(150,HARBOUR_HALFWIDTH/Math.tan(hHalf)),lead:tall?40:30}; }
const harbourTarget=(x,z)=>{ const s=harbourShore(x,z); return {x:s.x,z:s.z}; };

/* One step of sailing, dt seconds. b = {x,z,h,v,target,turn,throttle}:
   - with a target, the boat turns gently towards it, slows as it arrives and stops there;
   - without one, turn (-1 left .. 1 right) steers and throttle (0..1) sets the speed.
   It never crosses a shore: it slides along it, and when it can't get on it simply stops. Returns a new b. */
function sailStep(b,dt){ const B=HARBOUR_BOAT,o=Object.assign({},b); let vWant;
  if(o.target){ const dx=o.target.x-o.x,dz=o.target.z-o.z,dist=Math.hypot(dx,dz);
    if(dist<.6){ o.target=null; o.v=0; return o; }
    const want=Math.atan2(dx,-dz); let err=want-o.h; err=Math.atan2(Math.sin(err),Math.cos(err));
    o.h+=Math.max(-B.turn*dt,Math.min(B.turn*dt,err));
    vWant=Math.min(B.vmax,Math.sqrt(2*B.accel*dist))*Math.max(.25,Math.cos(Math.min(Math.abs(err),Math.PI/2)));
  } else { o.h+=(o.turn||0)*B.turn*dt; vWant=Math.max(0,Math.min(1,o.throttle||0))*B.vmax; }
  o.h=Math.atan2(Math.sin(o.h),Math.cos(o.h));
  const dv=vWant-(o.v||0); o.v=(o.v||0)+Math.max(-B.accel*1.5*dt,Math.min(B.accel*dt,dv));
  if(o.v<.01&&vWant===0) o.v=0;
  const step=o.v*dt,nx=o.x+Math.sin(o.h)*step,nz=o.z-Math.cos(o.h)*step,s=harbourShore(nx,nz);
  o.shore=s.hit;
  if(s.hit){ const moved=Math.hypot(s.x-o.x,s.z-o.z);
    if(step>1e-6&&moved<step*.35){ o.v=0; o.target=null; o.throttle=0; return o; } // head on: it simply stops
    o.v*=Math.max(.5,1-dt*1.5); }                                                   // sliding along: it slows a little
  o.x=s.x; o.z=s.z; return o; }

/* Which island (or the Rotunda) the boat is near, for the place plate; null at sea. */
function harbourNear(x,z){ let best=null;
  HARBOUR_ISLES.forEach(I=>{ const d=Math.hypot(x-I.x,z-I.z)-I.r; if(d<26&&(!best||d<best.d)) best={room:I.room,name:I.name,d}; });
  const h=Math.hypot(x-HARBOUR_HOME.x,z-HARBOUR_HOME.z)-HARBOUR_HOME.r; if(h<20&&(!best||h<best.d)) best={room:"home",name:HARBOUR_HOME.name,d:h};
  return best; }

/* ---------- This week's lights (REQ-129 and REQ-130) ---------- */
const HARBOUR_PER_ISLE=10;                                   // ten lights round each island
const HARBOUR_KINDS=["buoy","jetty","beach"];                // a buoy, a jetty lantern, a light washed up on the beach
/* A number in [0,1) from a string, the same every time: the week's draw is seeded by the week, so it lasts all week. */
function harbourHash(str){ let h=2166136261>>>0; for(let i=0;i<str.length;i++) h=Math.imul(h^str.charCodeAt(i),16777619)>>>0;
  h=Math.imul(h^h>>>15,h|1); h^=h+Math.imul(h^h>>>7,h|61); return ((h^h>>>14)>>>0)/4294967296; }
function harbourRng(str){ let s=Math.floor(harbourHash(str)*4294967296)>>>0;
  return ()=>{ s=(s+0x6D2B79F5)>>>0; let t=s; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; }
/* This week's lights: up to ten per room, drawn from the whole catalogue by the week. items = [{id,dim,t,mine,…}];
   o.status(id) says where you are with it (anything but "none" is already yours or passed, so it is left out);
   o.keep = ids answered this week, which stay out there (lit gold or put out) until Monday. Never pads a short room. */
function harbourPicks(items,week,o){ o=o||{}; const per=o.per||HARBOUR_PER_ISLE,status=o.status||(()=>"none"),keep=new Set(o.keep||[]),out=[];
  HARBOUR_ISLES.forEach(I=>{ (items||[]).filter(b=>b&&b.id&&b.t&&b.dim===I.room&&!b.mine&&(keep.has(b.id)||status(b.id)==="none"))
    .map(b=>({b,k:harbourHash(week+"|"+b.id)})).sort((x,y)=>x.k-y.k).slice(0,per).forEach(s=>out.push({id:s.b.id,room:I.room})); });
  return out; }
/* Where each light sits: round its island on open water, never on land, with room between lights.
   Returns the picks with {x,z,kind}. A beach light sits just off the sand, a jetty lantern a little out, a buoy further. */
function harbourPlace(picks,week){ const out=[];
  HARBOUR_ISLES.forEach(I=>{ const mine=picks.filter(p=>p.room===I.room),n=mine.length,rnd=harbourRng(week+"|place|"+I.room),a0=rnd()*Math.PI*2,c=HARBOUR_BOAT.clear;
    mine.forEach((p,k)=>{ const kind=HARBOUR_KINDS[(k+Math.floor(rnd()*3))%3],r=I.r+c+(kind==="beach"?1:kind==="jetty"?3:7+rnd()*5);
      let spot=null;
      for(let t=0;t<24&&!spot;t++){ const a=a0+(k+.5*(rnd()-.5))/Math.max(1,n)*Math.PI*2+t*.16*(t%2?1:-1),x=I.x+Math.cos(a)*r,z=I.z+Math.sin(a)*r;
        if(!harbourShore(x,z).hit&&out.every(q=>Math.hypot(q.x-x,q.z-z)>5)&&HARBOUR_ISLES.every(J=>J===I||Math.hypot(J.x-x,J.z-z)-J.r>Math.hypot(I.x-x,I.z-z)-I.r+4)) spot={x,z}; }
      if(!spot){ const a=a0+k/Math.max(1,n)*Math.PI*2; spot={x:I.x+Math.cos(a)*(r+10),z:I.z+Math.sin(a)*(r+10)}; const s=harbourShore(spot.x,spot.z); if(s.hit) return; }
      out.push(Object.assign({},p,spot,{kind})); }); });
  return out; }
/* The point beside a light where the boat comes alongside: 4 m off it on open water, on the side you come from,
   or else on the seaward side (away from its island). */
function harbourAlongside(L,from){ const I=harbourIsle(L.room)||{x:0,z:0},off=(x,z)=>{ const d=Math.hypot(x,z)||1; return {x:L.x+x/d*4,z:L.z+z/d*4}; };
  const c=[off(from.x-L.x,from.z-L.z),off(L.x-I.x,L.z-I.z)].find(p=>!harbourShore(p.x,p.z).hit); return c||harbourTarget(L.x,L.z); }

/* ---------- The nearest light and the week's log (REQ-137 and REQ-138) ---------- */
const HARBOUR_COMPASS=["north","north-east","east","south-east","south","south-west","west","north-west"];
/* The compass direction, in words, of a step (dx,dz): north is -z, east is +x. */
const harbourCompass=(dx,dz)=>HARBOUR_COMPASS[((Math.round(Math.atan2(dx,-dz)/(Math.PI/4))%8)+8)%8];
/* How far, in words: a short sail (under 40 m), a sail (under 90 m), or a long sail. */
const harbourFar=d=>d<40?"a short sail":d<90?"a sail":"a long sail";
/* The nearest light not yet found and not answered, from the boat at (x,z): {id,room,d,dir,far}, or null when every light is found.
   lights = [{id,room,x,z}], seen = ids found this week, state(id) = "lit" | "kept" | "out". */
function harbourNearest(lights,at,seen,state){ const s=new Set(seen||[]),st=state||(()=>"lit"); let best=null;
  (lights||[]).forEach(L=>{ if(s.has(L.id)||st(L.id)!=="lit") return; const d=Math.hypot(L.x-at.x,L.z-at.z); if(!best||d<best.d) best={id:L.id,room:L.room,d,L}; });
  if(!best) return null; const L=best.L; delete best.L;
  return Object.assign(best,{dir:harbourCompass(L.x-at.x,L.z-at.z),far:harbourFar(best.d)}); }
/* The week's dates, Monday to Sunday, in words: "7 to 13 December", "30 November to 6 December". */
const HARBOUR_MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
function harbourWeekRange(d){ const m=new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7)),s=new Date(m.getFullYear(),m.getMonth(),m.getDate()+6);
  return m.getMonth()===s.getMonth()?`${m.getDate()} to ${s.getDate()} ${HARBOUR_MONTHS[s.getMonth()]}`:`${m.getDate()} ${HARBOUR_MONTHS[m.getMonth()]} to ${s.getDate()} ${HARBOUR_MONTHS[s.getMonth()]}`; }
/* This week's log: the dates, found N of M, kept K, and per island its found lights as rows {id,kind,state}
   (state "want" = kept, "no" = not for me, "seen" = found but not decided). Lights not yet found are only counted, never listed. */
function harbourLog(lights,seen,state,now){ const s=new Set(seen||[]),st=state||(()=>"lit"),row=L=>({id:L.id,kind:L.kind,state:st(L.id)==="kept"?"want":st(L.id)==="out"?"no":"seen"});
  const isles=HARBOUR_ISLES.map(I=>{ const mine=(lights||[]).filter(L=>L.room===I.room),f=mine.filter(L=>s.has(L.id));
    return {room:I.room,name:I.name,found:f.length,total:mine.length,rows:f.map(row)}; });
  const found=isles.reduce((n,i)=>n+i.found,0),total=isles.reduce((n,i)=>n+i.total,0);
  return {range:harbourWeekRange(now||new Date()),found,total,kept:(lights||[]).filter(L=>st(L.id)==="kept").length,out:total-found,isles}; }

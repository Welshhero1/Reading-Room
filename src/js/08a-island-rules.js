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

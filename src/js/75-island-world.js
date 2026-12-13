/* =====================================================================
   The Harbour's 3D world (13 Dec 2026, REQ-121 to REQ-125). Three.js r128, its own renderer, made on open and
   thrown away on Leave (like the Constellation, 70-constellation.js). Low-poly, no shadows, a capped pixel ratio.
   harbourWorld(canvas, {phone, reduce, day, dusk, weather}) builds the sea, the Rotunda's harbour, the four islands
   with their landmarks in the room colours, and the boat. It draws only when asked (frame()); 76-island.js decides when.
   ===================================================================== */
const HARBOUR_COL={books:"#ff8a5c",music:"#3fd0c0",screen:"#b08cff",games:"#7fd87a",gold:"#ffd36e",brass:"#d1ab55"};
/* The room colours come from the app's ROOM_COL and the page's --room-* CSS variables when they are set, so one change recolours every place. */
function harbourColours(){ const out=Object.assign({},HARBOUR_COL); try{ if(typeof ROOM_COL==="object"&&ROOM_COL) Object.assign(out,ROOM_COL); }catch(e){} try{ const cs=getComputedStyle(document.documentElement);
  ["books","music","screen","games"].forEach(k=>{ const v=cs.getPropertyValue("--room-"+k).trim(); if(v) out[k]=v; }); }catch(e){} return out; }
/* Time of day and weather from the room's own clock and weather (30-librarian.js, 31-journey-sync-ambience.js). */
function harbourSkyNow(){ let day=1,dusk=0,weather="clear";
  try{ if(typeof DAYN==="object"){ day=+DAYN.day; dusk=+DAYN.dusk||0; } }catch(e){}
  try{ if(typeof WX==="object"&&WX.kind) weather=WX.kind; }catch(e){}
  return {day:isFinite(day)?Math.max(0,Math.min(1,day)):1,dusk:Math.max(0,Math.min(1,dusk)),weather}; }

function harbourWorld(canvas,o){
  const T=THREE,phone=!!o.phone,COL=harbourColours();
  const R=new T.WebGLRenderer({canvas,antialias:!phone,powerPreference:"low-power"});
  R.setPixelRatio(Math.min(devicePixelRatio||1,phone?1.5:2));
  const S=new T.Scene(),C=new T.PerspectiveCamera(45,1,.5,700);
  const hemi=new T.HemisphereLight(0xcfe6ff,0x3a2e22,.8),sun=new T.DirectionalLight(0xfff1d6,.9); sun.position.set(-60,90,40); S.add(hemi,sun);
  const rnd=(()=>{ let s=7; return ()=>(s=(s*16807)%2147483647)/2147483647; })();
  const mat=(c,x)=>new T.MeshPhongMaterial(Object.assign({color:c,flatShading:true,shininess:0},x||{}));
  const glowMats=[]; const glow=c=>{ const m=new T.MeshBasicMaterial({color:c}); m.userData.lit=new T.Color(c); glowMats.push(m); return m; };
  const add=(parent,geo,m,x,y,z)=>{ const me=new T.Mesh(geo,m); me.position.set(x||0,y||0,z||0); parent.add(me); return me; };
  /* a soft glow sprite, seen only at dusk and night */
  const gtex=(()=>{ const c=document.createElement("canvas"); c.width=c.height=64; const g=c.getContext("2d"),r=g.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0,"rgba(255,255,255,1)"); r.addColorStop(.35,"rgba(255,255,255,.35)"); r.addColorStop(1,"rgba(255,255,255,0)"); g.fillStyle=r; g.fillRect(0,0,64,64); return new T.CanvasTexture(c); })();
  const glows=[]; const halo=(parent,c,x,y,z,s)=>{ const sp=new T.Sprite(new T.SpriteMaterial({map:gtex,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0})); sp.position.set(x,y,z); sp.scale.set(s,s,1); parent.add(sp); glows.push(sp); return sp; };

  /* the sea: a low-poly sheet that swells gently (not with reduced motion) */
  const seaG=new T.PlaneGeometry(640,640,56,56); seaG.rotateX(-Math.PI/2);
  const seaM=mat(0x2f6f86,{shininess:40,specular:0x223a44}),sea=add(S,seaG,seaM); const seaBase=Float32Array.from(seaG.attributes.position.array);

  /* an island: a jittered low-poly drum of sand, then grass or rock on top. Returns the group and its top height. */
  function islandBase(I,top,rock){ const g=new T.Group(); g.position.set(I.x,0,I.z); S.add(g);
    const drum=(r0,r1,h,y,c)=>{ const geo=new T.CylinderGeometry(r0,r1,h,11,1); const p=geo.attributes.position;
      for(let i=0;i<p.count;i++){ const k=.88+rnd()*.2; p.setX(i,p.getX(i)*k); p.setZ(i,p.getZ(i)*k); } geo.computeVertexNormals(); return add(g,geo,mat(c),0,y,0); };
    drum(I.r-1,I.r+.6,1.6,-.2,0xd9c79a);                                  // the beach
    drum(I.r*(rock?.72:.82),I.r-1.2,top,top/2,rock?0x8a8378:0x6f9a54);   // the land
    return g; }
  const stripes=(g,x,z,h,r,c,n)=>{ for(let i=0;i<n;i++) add(g,new T.CylinderGeometry(r*(1-(i+.5)/n*.3),r*(1-(i+.5)/n*.3)+.02,h/n,10),mat(i%2?0xf1ebe0:c),x,h*(i+.5)/n,z); };
  const isle=room=>HARBOUR_ISLES.find(i=>i.room===room);
  const landmarks={};

  /* The Library Rock (books): a striped lighthouse and a roofless stone library */
  { const I=isle("books"),top=5,g=islandBase(I,top,true),y=top;
    const lh=new T.Group(); lh.position.set(5,y,-3); lh.scale.setScalar(1.5); g.add(lh); stripes(lh,0,0,11,1.6,COL.books,5);
    add(lh,new T.CylinderGeometry(1.4,1.4,.4,10),mat(0x3b2c22),0,11.2,0); const lamp=add(lh,new T.CylinderGeometry(.9,.9,1.4,8),glow(0xfff0c0),0,12.1,0); add(lh,new T.ConeGeometry(1.3,1.4,8),mat(0x3b2c22),0,13.5,0);
    halo(lh,0xfff0c0,0,12.1,0,9);
    const beam=new T.Mesh(new T.ConeGeometry(4,60,16,1,true),new T.MeshBasicMaterial({color:0xfff2c8,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
    beam.geometry.translate(0,-30,0); beam.rotation.z=Math.PI/2; const beamPivot=new T.Group(); beamPivot.position.set(0,12.1,0); beamPivot.add(beam); lh.add(beamPivot);
    const stone=mat(0x9c9488),lib=new T.Group(); lib.position.set(-6,y,3); lib.scale.setScalar(1.4); g.add(lib);
    [[0,-3,8,.8],[0,3,8,.8]].forEach(([x,z,w,d])=>add(lib,new T.BoxGeometry(w,3.4,d),stone,x,1.7,z));
    [[-4,0],[4,0]].forEach(([x,z])=>add(lib,new T.BoxGeometry(.8,2.6,5.2),stone,x,1.3,z));
    add(lib,new T.BoxGeometry(1.6,2.2,.9),mat(COL.books),0,1.1,3.05);
    landmarks.books={lamp,beam:beamPivot,beamMesh:beam}; }

  /* Song Holm (music): a bandstand, birches and standing stones */
  { const I=isle("music"),top=2,g=islandBase(I,top),y=top;
    const bs=new T.Group(); bs.position.set(-2,y,0); bs.scale.setScalar(1.5); g.add(bs); add(bs,new T.CylinderGeometry(3.4,3.6,.7,8),mat(0xd9d0bb),0,.35,0);
    for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; add(bs,new T.CylinderGeometry(.12,.12,3,5),mat(0xe8e2d2),Math.cos(a)*3,2.2,Math.sin(a)*3); }
    add(bs,new T.ConeGeometry(4,2.2,8),mat(COL.music),0,4.8,0); const bulb=add(bs,new T.SphereGeometry(.35,6,4),glow(0xfff0c0),0,3.4,0); halo(bs,COL.music,0,3,0,8);
    for(let i=0;i<7;i++){ const a=i/7*Math.PI*2; add(g,new T.BoxGeometry(.8,1.8+rnd()*.8,.6),mat(0x8f8a80),7+Math.cos(a)*3,y+.9,5+Math.sin(a)*3); }
    [[-8,-5],[-6,6],[5,-8],[9,-3],[-1,-9]].forEach(([x,z])=>{ add(g,new T.CylinderGeometry(.18,.22,4,5),mat(0xeeeeea),x,y+2,z); add(g,new T.IcosahedronGeometry(1.5,0),mat(0x7aa35a),x,y+4.6,z); });
    landmarks.music={lamp:bulb}; }

  /* Picture Pier (film and series): a long pier with a little cinema at the end, and beach huts */
  { const I=isle("screen"),top=2,g=islandBase(I,top),y=top,px=I.r-3,len=I.pier.x-I.x-px-2,wood=mat(0x9a7650);
    add(g,new T.BoxGeometry(len,.4,2.2),wood,px+len/2,1.4,0);
    for(let x=0;x<=len;x+=4) [-1,1].forEach(s=>add(g,new T.CylinderGeometry(.15,.15,2.4,5),mat(0x4b3826),px+x,.3,s));
    const cx=px+len+2,cin=new T.Group(); cin.position.set(cx,1.6,0); cin.scale.setScalar(1.3); g.add(cin);
    add(cin,new T.BoxGeometry(5,4,5),mat(0xefe6d6),0,2,0); add(cin,new T.ConeGeometry(4.2,2,4),mat(COL.screen),0,5,0).rotation.y=Math.PI/4;
    const scr=add(cin,new T.BoxGeometry(.2,2,3.4),glow(0xd6c2ff),-2.55,2.1,0); halo(cin,COL.screen,-3,2.2,0,7);
    ["#e86a5a","#f3d36b","#6fb3d8","#f2efe6"].forEach((c,i)=>{ const h=add(g,new T.BoxGeometry(1.6,1.8,1.6),mat(c),-7+i*2.4,y+.9,6); add(g,new T.ConeGeometry(1.3,1,4),mat(0x5a4636),-7+i*2.4,y+2.3,6).rotation.y=Math.PI/4; });
    landmarks.screen={lamp:scr}; }

  /* Arcade Isle (games): a helter-skelter and an arcade hut */
  { const I=isle("games"),top=2,g=islandBase(I,top),y=top;
    const hs=new T.Group(); hs.position.set(3,y,-2); hs.scale.setScalar(1.4); g.add(hs); stripes(hs,0,0,12,2,COL.games,6);
    add(hs,new T.ConeGeometry(2.6,3,10),mat(COL.games),0,13.5,0); add(hs,new T.CylinderGeometry(.08,.08,2,4),mat(0x3b2c22),0,15.8,0);
    const slide=new T.TorusGeometry(2.6,.35,4,24,Math.PI*1.6); for(let i=0;i<3;i++){ const s=add(hs,slide,mat(0xd9c79a),0,2.5+i*3.4,0); s.rotation.x=Math.PI/2; s.rotation.z=i*1.7; }
    const hut=new T.Group(); hut.position.set(-6,y,4); hut.scale.setScalar(1.3); g.add(hut); add(hut,new T.BoxGeometry(6,3,4),mat(0x5b4a6a),0,1.5,0); add(hut,new T.BoxGeometry(6.6,.4,4.6),mat(0x2e2433),0,3.2,0);
    const sign=add(hut,new T.BoxGeometry(4,.8,.2),glow(0xc8ffc0),0,2.4,2.1); halo(hut,COL.games,0,2.4,2.4,6);
    landmarks.games={lamp:sign}; }

  /* The Rotunda on its headland, with harbour walls and lit windows */
  { const H=HARBOUR_HOME,g=islandBase(Object.assign({},H),2.4,false); g.children[1].material.color.set(0x8a7a5c);
    const ro=new T.Group(); ro.position.set(0,2.4,2); g.add(ro); add(ro,new T.CylinderGeometry(6,6.4,6,16),mat(0xb59a6a),0,3,0);
    add(ro,new T.SphereGeometry(6,16,6,0,Math.PI*2,0,Math.PI/2),mat(COL.brass,{shininess:30}),0,6,0); add(ro,new T.CylinderGeometry(.6,.6,1.6,8),mat(COL.brass),0,12.4,0);
    const win=glow(0xffd99a); for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; const w=add(ro,new T.BoxGeometry(1,2.2,.2),win,Math.cos(a)*6.25,3.2,Math.sin(a)*6.25); w.rotation.y=-a+Math.PI/2; }
    halo(ro,0xffc98a,0,4,-6.5,10);
    const quay=mat(0x8d857a); [-1,1].forEach(side=>{ for(let k=0;k<6;k++){ const a=-Math.PI/2+side*(.42+k*.17),w=add(g,new T.BoxGeometry(2.4,1.6,1.4),quay,Math.cos(a)*(H.r+.6),.6,Math.sin(a)*(H.r+.6)); w.rotation.y=-a+Math.PI/2; } }); }

  /* the boat: hull, cabin, mast and sail, and a stern lantern */
  const boat=new T.Group(); boat.scale.setScalar(1.8); S.add(boat);
  { const hull=new T.Shape(); hull.moveTo(0,-2.2); hull.quadraticCurveTo(1.1,-1,1,1.6); hull.lineTo(-1,1.6); hull.quadraticCurveTo(-1.1,-1,0,-2.2);
    const hg=new T.ExtrudeGeometry(hull,{depth:.9,bevelEnabled:false}); hg.rotateX(Math.PI/2); hg.translate(0,.6,0);
    add(boat,hg,mat(0x7a4b2e),0,0,0); add(boat,new T.BoxGeometry(1.3,.7,1.1),mat(0xefe6d6),0,.95,.5);
    add(boat,new T.CylinderGeometry(.07,.07,4.2,5),mat(0x3b2c22),0,2.6,-.3);
    const sg=new T.BufferGeometry(); sg.setAttribute("position",new T.Float32BufferAttribute([0,1.1,-.2, 0,4.6,-.3, 0,1.1,1.5],3)); sg.computeVertexNormals();
    add(boat,sg,mat(0xf4ecd9,{side:T.DoubleSide}),0,0,0);
    const lan=add(boat,new T.SphereGeometry(.18,6,4),glow(0xffd36e),0,1.2,1.65); halo(boat,0xffc98a,0,1.2,1.7,3); boat.userData.lan=lan; }

  /* rain or snow: short streaks around the boat (with reduced motion, a still mist instead) */
  const wx=(()=>{ const N=phone?260:520,pos=new Float32Array(N*6),seed=new Float32Array(N); for(let i=0;i<N;i++){ seed[i]=rnd(); const x=(rnd()-.5)*120,z=(rnd()-.5)*120,y=rnd()*40; pos.set([x,y,z,x+.15,y-1.4,z],i*6); }
    const g=new T.BufferGeometry(); g.setAttribute("position",new T.BufferAttribute(pos,3)); const m=new T.LineBasicMaterial({color:0xcfdcf0,transparent:true,opacity:.35,depthWrite:false});
    const L=new T.LineSegments(g,m); L.frustumCulled=false; L.visible=false; S.add(L); return {L,pos,seed,N}; })();

  let sky={day:1,dusk:0,weather:"clear"},night=0;
  function setSky(s){ sky=Object.assign({},sky,s); const d=sky.day,u=sky.dusk,wet=sky.weather!=="clear"; night=1-d;
    const mix=(a,b,k)=>new T.Color(a).lerp(new T.Color(b),Math.max(0,Math.min(1,k)));
    let air=mix(0x101a30,0xa9cfe0,d).lerp(new T.Color(0xe7a27a),u*.55); if(wet) air.lerp(new T.Color(0x7d8a96),.45*d+.1);
    R.setClearColor(air,1); S.fog=new T.Fog(air,cam.dist+(o.reduce&&wet?-40:30),cam.dist+(o.reduce&&wet?140:330));
    seaM.color.copy(mix(0x16324c,0x2f7088,d).lerp(new T.Color(0x3b4b6a),u*.4)); if(wet) seaM.color.lerp(new T.Color(0x3c4a52),.35);
    hemi.intensity=.5+.35*d; hemi.color.copy(mix(0x8fa8e0,0xcfe6ff,d)); sun.intensity=.12+.85*d*(wet?.6:1); sun.color.copy(mix(0x8fa6d6,0xfff1d6,d).lerp(new T.Color(0xffb07a),u*.6));
    glowMats.forEach(m=>m.color.copy(m.userData.lit).multiplyScalar(.45+.55*Math.max(night,u)));
    glows.forEach(g=>g.material.opacity=Math.max(night,u*.7)*.85);
    const b=landmarks.books; b.beamMesh.material.opacity=night>.5?.09:0; b.beam.visible=night>.5;
    wx.L.visible=wet&&!o.reduce; wx.L.material.color.set(sky.weather==="snow"?0xffffff:0xcfdcf0); }

  /* This week's lights (REQ-131): a small lamp and a soft glow each, in the room's colour; gold once kept, out once
     passed. Shared geometry; one material per colour. lamp height by kind: a buoy, a jetty lantern on a post, a beach light. */
  const LH={buoy:2.4,jetty:3.6,beach:1};
  const lampG=new T.SphereGeometry(.75,8,6),buoyG=new T.ConeGeometry(1.1,2,8),postG=new T.CylinderGeometry(.18,.22,3.6,5),mats={},hmats={};
  const lampM=c=>mats[c]||(mats[c]=new T.MeshBasicMaterial({color:c}));
  const haloM=c=>hmats[c]||(hmats[c]=new T.SpriteMaterial({map:gtex,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.85}));
  const lights=new Map(),lightGroup=new T.Group(); S.add(lightGroup);
  function setLights(list){ list.forEach((L,i)=>{ const g=new T.Group(); g.position.set(L.x,0,L.z); g.userData.ph=i*1.7; lightGroup.add(g);
      if(L.kind==="buoy") add(g,buoyG,mat(COL[L.room]),0,.6,0); else if(L.kind==="jetty") add(g,postG,mat(0x5a4636),0,1.6,0);
      const lamp=add(g,lampG,lampM(COL[L.room]),0,LH[L.kind],0),h=new T.Sprite(haloM(COL[L.room])); h.position.set(0,LH[L.kind],0); h.scale.set(7,7,1); g.add(h);
      lights.set(L.id,{g,lamp,h,room:L.room}); }); }
  function lightState(id,st){ const o=lights.get(id); if(!o) return; const c=st==="kept"?COL.gold:st==="out"?"#3b4148":COL[o.room];
    o.lamp.material=lampM(c); o.h.material=haloM(c); o.h.visible=st!=="out"; }
  /* the camera: above and behind the boat, about 40 degrees down (46 on a phone), looking north over the islands */
  const cam=Object.assign({x:HARBOUR_START.x,z:HARBOUR_START.z-30},harbourCamera(1.6));
  function setSize(w,h){ R.setSize(w,h,false); const a=w/Math.max(1,h); C.aspect=a; const f=harbourCamera(a); C.fov=f.fov; Object.assign(cam,{dist:f.dist,pitch:f.pitch,lead:f.lead}); C.updateProjectionMatrix(); setSky({}); }
  setSky(Object.assign(harbourSkyNow(),o.sky||{}));
  function placeCamera(now,drift){ const sw=drift?Math.sin(now/5200)*1.6:0;
    C.position.set(cam.x+sw,Math.sin(cam.pitch)*cam.dist,cam.z+Math.cos(cam.pitch)*cam.dist); C.lookAt(cam.x+sw*.5,0,cam.z); }
  /* one frame: swell (unless still), the boat, the lighthouse beam, the rain; then draw */
  let frames=0,lastT=0;
  function frame(now,boatState,still){ const t=now/1000,dt=Math.min(.1,lastT?(now-lastT)/1000:.016); lastT=now;
    if(!still){ const p=seaG.attributes.position.array; for(let i=0;i<p.length;i+=3){ const x=seaBase[i],z=seaBase[i+2]; p[i+1]=Math.sin(x*.09+t*.9)*.28+Math.cos(z*.11+t*.7)*.22; } seaG.attributes.position.needsUpdate=true; seaG.computeVertexNormals(); }
    const bob=still?0:Math.sin(t*1.6)*.12; boat.position.set(boatState.x,bob,boatState.z); boat.rotation.set(still?0:Math.sin(t*1.1)*.03,-boatState.h,still?0:Math.sin(t*1.3)*.04);
    if(!still) lightGroup.children.forEach(g=>{ g.position.y=Math.sin(t*1.4+g.userData.ph)*.25; });
    if(landmarks.books.beam.visible&&!still) landmarks.books.beam.rotation.y=t*.5;
    if(wx.L.visible){ const p=wx.pos,fall=(sky.weather==="snow"?2:22)*dt; for(let i=0;i<wx.N;i++){ const j=i*6; let y=p[j+1]-fall*(.7+wx.seed[i]*.6); if(y<0) y+=40; p[j+1]=y; p[j+4]=y-(sky.weather==="snow"?.25:1.4); }
      wx.L.position.set(cam.x,0,cam.z); wx.L.geometry.attributes.position.needsUpdate=true; }
    placeCamera(now,!still); R.render(S,C); frames++; }
  /* where a point on the screen meets the sea (y = 0), or null */
  const ray=new T.Raycaster(),ndc=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3();
  function seaAt(px,py){ const r=canvas.getBoundingClientRect(); ndc.set((px-r.left)/r.width*2-1,-(py-r.top)/r.height*2+1); ray.setFromCamera(ndc,C);
    return ray.ray.intersectPlane(plane,hit)?{x:hit.x,z:hit.z}:null; }
  /* a world point on the screen, for labels: {x,y,on} in CSS pixels */
  const v=new T.Vector3(); function toScreen(x,y,z){ const r=canvas.getBoundingClientRect(); v.set(x,y,z).project(C); return {x:(v.x+1)/2*r.width,y:(1-v.y)/2*r.height,on:v.z<1}; }
  function dispose(){ const gs=new Set(),ms=new Set(),ts=new Set([gtex]);
    S.traverse(x=>{ if(x.geometry) gs.add(x.geometry); if(x.material){ ms.add(x.material); if(x.material.map) ts.add(x.material.map); } });
    gs.forEach(g=>g.dispose()); ms.forEach(m=>m.dispose()); ts.forEach(t=>t.dispose());
    const left={geometries:R.info.memory.geometries,textures:R.info.memory.textures}; R.dispose(); try{ R.forceContextLoss(); }catch(e){} return left; }
  return {cam,setSize,setSky,setLights,lightState,lightTop:L=>LH[L.kind]||2,frame,seaAt,toScreen,dispose,get frames(){ return frames; },get sky(){ return Object.assign({},sky); },info:()=>R.info,ratio:()=>R.getPixelRatio()};
}

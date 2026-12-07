/* ================================================================== */
/* Enchantment: the reading room comes to life                         */
/* ================================================================== */
// Everything here is cheap on purpose: a handful of meshes, three particle
// layers animated on the GPU, and one CPU particle pool of 260 points.
const MAGIC={on:store.get("reading-room-magic",reduceMotion?0:1)===1,level:2,built:false,flyers:[],toggles:[],motes:null,
  trail:null,packets:[],pipes:[],flames:[],stirT:1.2,perf:{t:0,n:0,slow:0},timeU:{value:0},scaleU:{value:600},blinkT:3,lampStage:-1,spriteTex:null};
const LAMP_ON=["#ff4a4a","#ffb627","#57ff9a"],LAMP_OFF=["#3a1010","#3a2a08","#0f3a22"];
function magicSprite(){ return MAGIC.spriteTex||(MAGIC.spriteTex=starSprite()); }
function twinkleMat(color,size,drift){
  return new THREE.ShaderMaterial({uniforms:{time:MAGIC.timeU,scale:MAGIC.scaleU,tex:{value:magicSprite()},color:{value:new THREE.Color(color)},size:{value:size}},
    vertexShader:`attribute float seed;uniform float time;uniform float scale;uniform float size;varying float vA;
      void main(){ vec3 p=position; ${drift?"p.x+=sin(time*.13+seed)*.28; p.z+=cos(time*.11+seed*1.3)*.28; p.y+=sin(time*.09+seed*.7)*.2;":""}
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=size*(.7+.6*fract(seed*.61))*scale/-mv.z;
        float tw=sin(time*(${drift?".6":"1.5"}+fract(seed*.37)*2.)+seed*6.283); vA=${drift?".25+.45*(tw*.5+.5)":"clamp(.12+.88*tw*tw*tw*tw,0.,1.)"};
        gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`uniform sampler2D tex;uniform vec3 color;varying float vA; void main(){ vec4 c=texture2D(tex,gl_PointCoord); gl_FragColor=vec4(color*c.rgb,c.a*vA); }`,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
}
function pointsOf(n,fn){ const pos=new Float32Array(n*3),seed=new Float32Array(n); for(let i=0;i<n;i++){ const p=fn(i); pos[i*3]=p[0]; pos[i*3+1]=p[1]; pos[i*3+2]=p[2]; seed[i]=Math.random()*100; }
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.BufferAttribute(pos,3)); g.setAttribute("seed",new THREE.BufferAttribute(seed,1)); return g; }

/* ---- sparkle pool for trails and bursts ---- */
function buildTrail(){
  const N=480,geo=new THREE.BufferGeometry(),pos=new Float32Array(N*3).fill(-99),col=new Float32Array(N*3);
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3)); geo.setAttribute("color",new THREE.BufferAttribute(col,3));
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:.055,map:magicSprite(),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));
  pts.frustumCulled=false; scene.add(pts);
  MAGIC.trail={N,geo,pos,col,vel:new Float32Array(N*3),life:new Float32Array(N),max:new Float32Array(N),base:new Float32Array(N*3),i:0,pts};
  MAGIC.toggles.push(pts);
}
function emitSpark(p,color,v,life){
  const T=MAGIC.trail; if(!T) return; const i=T.i=(T.i+1)%T.N, c=color.isColor?color:new THREE.Color(color);
  T.pos[i*3]=p.x; T.pos[i*3+1]=p.y; T.pos[i*3+2]=p.z; T.vel[i*3]=v[0]; T.vel[i*3+1]=v[1]; T.vel[i*3+2]=v[2];
  T.base[i*3]=c.r; T.base[i*3+1]=c.g; T.base[i*3+2]=c.b; T.life[i]=T.max[i]=life;
}
function burst(p,color,n){ if(!MAGIC.on) return; for(let k=0;k<n;k++){ const a=Math.random()*6.283,u=Math.random()*2-1,s=.25+Math.random()*.45,r=Math.sqrt(1-u*u);
  emitSpark(p,color,[Math.cos(a)*r*s,u*s+.15,Math.sin(a)*r*s],.7+Math.random()*.7); } }
function updateTrail(dt){
  const T=MAGIC.trail; if(!T) return;
  for(let i=0;i<T.N;i++){ if(T.life[i]<=0) continue; T.life[i]-=dt; const k=Math.max(0,T.life[i]/T.max[i]);
    T.vel[i*3+1]-=.12*dt; T.pos[i*3]+=T.vel[i*3]*dt; T.pos[i*3+1]+=T.vel[i*3+1]*dt; T.pos[i*3+2]+=T.vel[i*3+2]*dt;
    T.col[i*3]=T.base[i*3]*k; T.col[i*3+1]=T.base[i*3+1]*k; T.col[i*3+2]=T.base[i*3+2]*k;
    if(T.life[i]<=0){ T.pos[i*3+1]=-99; T.col[i*3]=T.col[i*3+1]=T.col[i*3+2]=0; } }
  T.geo.attributes.position.needsUpdate=true; T.geo.attributes.color.needsUpdate=true;
}

/* ---- enchanted books flying round the rotunda ---- */
let flyerPageMat=null;
function makeFlyer(g,i){
  const gold=g==="gold",col=gold?"#d8a93a":WINGS[g].palette[(i*5+2)%WINGS[g].palette.length],accent=gold?"#ffd86b":WINGS[g].color;
  const root=new THREE.Group(); scene.add(root);
  const cm=new THREE.MeshStandardMaterial({color:lin(col),roughness:gold?.3:.55,metalness:gold?.65:.1,emissive:lin(accent),emissiveIntensity:gold?.35:.14});
  flyerPageMat=flyerPageMat||new THREE.MeshStandardMaterial({color:lin("#f1e6cc"),roughness:.85,emissive:lin("#3a2a12"),emissiveIntensity:.25});
  const L=.21,W=.145;
  root.add(new THREE.Mesh(new THREE.BoxGeometry(.024,.014,L),cm));
  const wings=[-1,1].map(s=>{ const piv=new THREE.Group(); root.add(piv);
    const cv=new THREE.Mesh(new THREE.BoxGeometry(W,.005,L),cm); cv.position.x=s*W/2; piv.add(cv);
    const pg=new THREE.Mesh(new THREE.BoxGeometry(W*.95,.012,L*.93),flyerPageMat); pg.position.set(s*W*.49,-.009,0); piv.add(pg);
    piv.userData.s=s; return piv; });
  const hit=new THREE.Mesh(new THREE.SphereGeometry(.24,8,6),new THREE.MeshBasicMaterial({visible:false})); root.add(hit);
  const f={g,root,wings,hit,accent:new THREE.Color(accent),r:1.95+(i%3)*.34,h:2.3+(i%3)*.28,w:(.2+.035*i)*(i%2?1:-1),ph:i*1.37,emit:0};
  hit.userData.flyer=f; MAGIC.flyers.push(f); MAGIC.toggles.push(root); return f;
}
function flyerPos(f,t,out){ const a=t*f.w+f.ph, r=f.r+.28*Math.sin(t*.37+f.ph);
  return out.set(Math.cos(a)*r, f.h+.22*Math.sin(t*.8+f.ph)+.07*Math.sin(t*2.3+f.ph), Math.sin(a)*r); }
const _fp=new THREE.Vector3(),_fn=new THREE.Vector3();
function updateFlyers(dt){
  MAGIC.flyers.forEach(f=>{ if(!f.root.visible) return;
    flyerPos(f,elapsed,_fp); flyerPos(f,elapsed+.05,_fn); f.root.position.copy(_fp); f.root.lookAt(_fn); f.root.rotateZ(-Math.sign(f.w)*.28);
    const glide=.55+.45*Math.sin(elapsed*.45+f.ph), a=.3+.62*glide*Math.sin(elapsed*6.2+f.ph);
    f.wings.forEach(pv=>pv.rotation.z=pv.userData.s*a);
    f.emit-=dt; if(f.emit<=0){ f.emit=.055; emitSpark(_fp,f.accent,[(Math.random()-.5)*.05,-.03,(Math.random()-.5)*.05],.9+Math.random()*.4); }
  });
}
function flyerClick(f){
  const pool=f.g==="gold"?BOOKS.filter(b=>!b.source&&!b.inSeries&&ownTouch(b)&&b!==readingBook):BOOKS.filter(b=>b.w===f.g&&!b.source&&!b.inSeries&&!myList.includes(b.id)&&b!==readingBook);
  const b=pool[Math.floor(Math.random()*pool.length)]; if(!b) return;
  burst(f.root.position,f.accent,40);
  toast(f.g==="gold"?`The golden book flutters off to one of yours at home: ${b.st}`:`The book swoops away to show you ${b.st}`);
  visitBook(b);
}
function showFlyerTip(f,cx,cy){
  canvasEl.classList.add("pointing");
  tipEl.querySelector("b").textContent=f.g==="gold"?"A golden enchanted book":`An enchanted ${WINGS[f.g].name} book`;
  tipEl.querySelector("span").textContent="It's escaped from its shelf";
  tipEl.querySelector("strong").textContent="";
  tipEl.querySelector("em").textContent=f.g==="gold"?"Click it to find one of your own books":"Click it and it will lead you to a book worth reading";
  tipEl.classList.toggle("golden",f.g==="gold"); tipEl.style.left=cx+"px"; tipEl.style.top=cy+"px"; tipEl.classList.add("on");
}

/* ---- books stirring on the shelves ---- */
function stirSomething(){
  if(bookState!=="walk"||sorting||cam.moving) return;
  const g=currentGenre(),c=cases[g];
  let pool=books3d.filter(o=>o.caseKey===g&&!o.hidden&&!o.moving&&o!==hovered&&o!==activeBook&&o.home);
  if(cam.mode==="shelf") pool=pool.filter(o=>{ const l=c.grp.worldToLocal(o.home.p.clone()); return Math.abs(l.x-shelf.x)<1.0&&Math.abs(l.y-shelf.y)<.8; });
  if(pool.length) stir(pool[Math.floor(Math.random()*pool.length)],g);
}
function stir(o,g){
  const c=cases[o.caseKey],tok={},home=o.home,kind=ownTouch(o.b)?"gold":g,amp=cam.mode==="hub"?1.6:1;
  const right=new THREE.Vector3(1,0,0).applyQuaternion(c.grp.quaternion),e=new THREE.Euler(),q=new THREE.Quaternion();
  const dur={ai:650,sf:1700,sci:1500,lead:1150,gold:1500}[kind];
  o.moving=true; o.stirTok=tok; let burstDone=false;
  tween(dur,k=>{
    if(o.stirTok!==tok||o===activeBook||sorting) return;
    const s=Math.sin(Math.PI*k); let x=0,y=0,out=0,rx=0,ry=0,rz=0;
    if(kind==="ai"){ x=.006*Math.sin(k*70)*(1-k); out=.012*s; rz=.03*Math.sin(k*55)*(1-k); }
    else if(kind==="sf"){ y=.04*s; out=.025*s; ry=.3*Math.sin(2*Math.PI*k)*s; }
    else if(kind==="sci"){ rz=.07*Math.sin(3*Math.PI*k)*(1-k); out=.012*s; y=Math.abs(rz)*o.h*.5; }
    else if(kind==="lead"){ out=.06*s; rx=.1*s; y=.01*s; }
    else { out=.07*s; y=.035*s; ry=2*Math.PI*smooth(.15,.85,k); if(!burstDone&&k>.5){ burstDone=true; burst(o.mesh.position,"#ffd86b",18); } }
    o.mesh.position.copy(home.p).addScaledVector(o.n,out*amp).addScaledVector(right,x*amp); o.mesh.position.y+=y*amp;
    e.set(rx,ry,rz); o.mesh.quaternion.copy(home.q).multiply(q.setFromEuler(e));
  }).then(()=>{ if(o.stirTok!==tok) return; o.stirTok=null; if(o!==activeBook&&!sorting){ o.mesh.position.copy(o.home.p); o.mesh.quaternion.copy(o.home.q); } o.moving=false; });
}

/* ---- more life: greetings, wake-ups, drifting pages and a book that calls you ---- */
const LIFE={pages:null,pd:[],calling:null,callT:0,callEmit:0,idle:0,stop:false,start:null};
const lifeOn=()=>MAGIC.on&&MAGIC.built;
const lifeCol=o=>ownTouch(o.b)?"#ffd86b":WINGS[o.caseKey].color;
function waveRow(g,row,opt={}){
  if(!lifeOn()||sorting||!cases[g]) return;
  const c=cases[g],amp=opt.amp||1,d0=opt.delay||0;
  books3d.filter(o=>o.caseKey===g&&o.row===row&&!o.hidden&&o.home&&!o.moving&&o!==activeBook).forEach(o=>{
    const x=c.grp.worldToLocal(o.home.p.clone()).x,tok={},home=o.home,gold=ownTouch(o.b); let sp=false;
    o.stirTok=tok; o.moving=true;
    tween(560,k=>{ if(o.stirTok!==tok||o===activeBook||sorting) return; const s=Math.sin(Math.PI*k);
      o.mesh.position.copy(home.p).addScaledVector(o.n,.022*s*amp); o.mesh.position.y+=.032*s*amp; o.mesh.quaternion.copy(home.q);
      if(gold&&!sp&&k>.45){ sp=true; burst(o.mesh.position,"#ffd86b",8); } },d0+(x+CASE_W/2)*240)
    .then(()=>{ if(o.stirTok!==tok) return; o.stirTok=null; if(o!==activeBook&&!sorting){ o.mesh.position.copy(home.p); o.mesh.quaternion.copy(home.q); } o.moving=false; });
  });
}
// each bookcase wakes up in its own style when you face it
function caseFlourish(g){
  if(!lifeOn()||!cases[g]) return;
  const c=cases[g],H=c.G.H,W=CASE_W,col=new THREE.Color(WINGS[g].color),v=new THREE.Vector3(),z=D/2+.07;
  const path={
    ai:k=>[Math.sin(k*Math.PI*9)*W*.47, H*.96-(H*.9)*k],                                     // a scan line rastering down the case
    sf:k=>[-W*.62+W*1.24*k, H+.15-(H*.55)*k-.25*Math.sin(Math.PI*k)],                       // a comet crossing the top shelves
    sci:k=>{ const r=(1-k)*W*.5+.04,a=k*Math.PI*7; return [Math.cos(a)*r, H*.5+Math.sin(a)*r*.95]; }, // a spiral of discovery
    lead:k=>{ const t=k*Math.PI*4,d=1+Math.sin(t)**2; return [W*.48*Math.cos(t)/d, H*.55+W*.36*Math.sin(t)*Math.cos(t)/d]; } // the CI/CD infinity loop
  }[g];
  const tail=g==="sf"?5:3;
  tween(g==="lead"?1900:1500,k=>{ const [x,y]=path(k); v.set(x,y,z).applyMatrix4(c.grp.matrixWorld);
    for(let i=0;i<tail;i++) emitSpark(v,i===0&&g==="sf"?"#ffffff":col,[(Math.random()-.5)*.06,(Math.random()-.5)*.06+(g==="sf"?.02:0),(Math.random()-.5)*.06],.5+Math.random()*.6); });
  if(g==="lead"){ const lamp=c.decor[0].mesh; setTimeout(()=>{ if(lifeOn()) burst(lamp.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.3,0)),"#7dffb0",30); },1900); }
}
// a puff of old-library dust when a book lands back on its shelf
function dustPuff(p,o){ for(let i=0;i<16;i++){ const a=Math.random()*6.283; emitSpark(p.clone().add(new THREE.Vector3(0,-o.h*.45,0)),i%3?"#cdb88f":"#f3e2b8",[Math.cos(a)*.12,.05+Math.random()*.08,Math.sin(a)*.12],.6+Math.random()*.5); } }
// enchanted pages that drift down from the dome and dissolve into sparkles before they land
function buildPages(){
  const tex=canvasTex(96,128,(g,W,H)=>{ g.fillStyle="#f1e4c4"; g.fillRect(0,0,W,H); g.fillStyle="rgba(120,90,50,.18)"; g.fillRect(0,0,W,6);
    g.fillStyle="rgba(70,50,30,.42)"; for(let y=18;y<H-10;y+=8) g.fillRect(9,y,(W-18)*(y%24===18?.6:.9+Math.random()*.1-.1),2); });
  const mat=new THREE.MeshStandardMaterial({map:tex,side:THREE.DoubleSide,roughness:.9,emissive:lin("#6a4a1a"),emissiveIntensity:.22,transparent:true});
  const N=14,inst=new THREE.InstancedMesh(new THREE.PlaneGeometry(.11,.15),mat,N); inst.frustumCulled=false; scene.add(inst);
  for(let i=0;i<N;i++){ const p={pos:new THREE.Vector3(),ph:Math.random()*20,spin:(Math.random()<.5?-1:1)*(.4+Math.random()*.6),fall:.1+Math.random()*.06}; respawnPage(p,true); LIFE.pd.push(p); }
  LIFE.pages=inst; MAGIC.toggles.push(inst);
}
function respawnPage(p,init){ const a=Math.random()*6.283,r=1.25+Math.random()*1.9; p.pos.set(Math.cos(a)*r,init?1+Math.random()*4.4:4.7+Math.random()*1.2,Math.sin(a)*r); p.ry=Math.random()*6.283; }
const _d=new THREE.Object3D();
function updatePages(dt){
  if(!LIFE.pages||!LIFE.pages.visible) return;
  LIFE.pd.forEach((p,i)=>{ const t=elapsed+p.ph;
    p.pos.y-=p.fall*(1+.5*Math.sin(t*1.3))*dt; p.pos.x+=Math.sin(t*.9)*.16*dt; p.pos.z+=Math.cos(t*.7)*.16*dt; p.ry+=p.spin*dt;
    if(p.pos.y<.75){ burst(p.pos,"#f6e2a8",10); respawnPage(p,false); }
    _d.position.copy(p.pos); _d.rotation.set(.9*Math.sin(t*1.7),p.ry,.5*Math.sin(t*1.1+1)); _d.updateMatrix(); LIFE.pages.setMatrixAt(i,_d.matrix); });
  LIFE.pages.instanceMatrix.needsUpdate=true;
}
// if you go quiet, a book slides out and glows to get your attention
function resetIdle(){ LIFE.idle=0; }
function stopReq(){ LIFE.idle=0; if(LIFE.calling) LIFE.stop=true; }
document.addEventListener("pointerdown",resetIdle,true);
window.addEventListener("keydown",stopReq,true);
window.addEventListener("wheel",stopReq,{capture:true,passive:true});
function startCalling(){
  const g=currentGenre(),c=cases[g]; let pool=books3d.filter(o=>o.caseKey===g&&!o.hidden&&!o.moving&&o.home&&!o.b.source&&o!==activeBook);
  if(cam.mode==="shelf") pool=pool.filter(o=>{ const l=c.grp.worldToLocal(o.home.p.clone()); return o.row===shelf.row&&Math.abs(l.x-shelf.x)<.75; });
  else pool=pool.filter(o=>o.row>=GEO[g].k-1&&o.row<=GEO[g].k+2);
  const fav=pool.filter(o=>myList.includes(o.b.id)),from=fav.length?fav:pool,o=from[Math.floor(Math.random()*from.length)];
  if(!o){ LIFE.idle=0; return; }
  LIFE.calling=o; LIFE.callT=0; LIFE.stop=false; LIFE.start={mode:cam.mode,yaw:view.yaw,x:shelf.x,row:shelf.row}; o.moving=true; o.stirTok=null;
  toast(myList.includes(o.b.id)?`Psst… "${o.b.st}" from your reading list wants to be read.`:"Psst… a book is trying to get your attention.");
}
function stopCalling(o,keep){ const c=LIFE.calling; if(!c||(o&&o!==c)) return; LIFE.calling=null; LIFE.idle=0;
  if(!keep&&c!==activeBook){ c.mesh.position.copy(c.home.p); c.mesh.quaternion.copy(c.home.q); } c.moving=false; }
function updateCalling(dt){
  LIFE.idle+=dt;
  const o=LIFE.calling;
  if(!o){ if(LIFE.idle>22&&bookState==="walk"&&!cam.moving&&!sorting&&!readingBook) startCalling(); return; }
  const S=LIFE.start, moved=cam.mode!==S.mode||Math.abs(angleDiff(view.yaw,S.yaw))>.25||Math.abs(shelf.x-S.x)>.35||shelf.row!==S.row;
  LIFE.callT+=dt; if(LIFE.stop||moved||sorting||bookState!=="walk"||LIFE.callT>16){ stopCalling(); return; }
  const s=.5+.5*Math.sin(LIFE.callT*4.2),e=Math.min(1,LIFE.callT*2);
  o.mesh.position.copy(o.home.p).addScaledVector(o.n,(.05+.025*s)*e); o.mesh.position.y+=.012*s*e; o.mesh.quaternion.copy(o.home.q);
  LIFE.callEmit-=dt; if(LIFE.callEmit<=0){ LIFE.callEmit=.07; const p=o.mesh.position.clone(); p.y+=(Math.random()-.3)*o.h*.6;
    emitSpark(p,lifeCol(o),[(Math.random()-.5)*.08,.06+Math.random()*.06,(Math.random()-.5)*.08],.6+Math.random()*.5); }
}

/* ---- build and run ---- */
function buildMagic(){
  if(MAGIC.built||!scene) return; MAGIC.built=true;
  buildTrail();
  ["ai","sf","sci","lead","gold"].forEach((g,i)=>makeFlyer(g,i));
  buildPages();
  // drifting motes of dust in the lamplight
  MAGIC.motes=new THREE.Points(pointsOf(320,()=>{ const r=Math.sqrt(Math.random())*3.7,a=Math.random()*6.283; return [Math.cos(a)*r,.3+Math.random()*3.9,Math.sin(a)*r]; }),twinkleMat("#ffdca0",.02,true));
  MAGIC.motes.frustumCulled=false; scene.add(MAGIC.motes); MAGIC.toggles.push(MAGIC.motes);
  // embers rising from the fire
  const fp=fwd(3*Math.PI/4).multiplyScalar(R_ROOM-.42);
  const emb=new THREE.Points(pointsOf(46,()=>[(Math.random()-.5)*.6,0,(Math.random()-.5)*.25]),new THREE.ShaderMaterial({uniforms:{time:MAGIC.timeU,scale:MAGIC.scaleU,tex:{value:magicSprite()}},
    vertexShader:`attribute float seed;uniform float time;uniform float scale;varying float vA;void main(){ float life=fract(time*(.16+fract(seed*.13)*.12)+fract(seed*.71));
      vec3 p=position; p.y+=.22+life*1.0; p.x+=sin(seed*13.+time*1.7)*.07*life; p.z+=cos(seed*7.+time*1.3)*.05*life;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=.028*scale/-mv.z; vA=(1.-life)*smoothstep(0.,.08,life); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`uniform sampler2D tex;varying float vA;void main(){ vec4 c=texture2D(tex,gl_PointCoord); gl_FragColor=vec4(vec3(1.,.55,.18)*c.rgb*1.4,c.a*vA); }`,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  emb.position.set(fp.x,0,fp.z); emb.rotation.y=3*Math.PI/4; emb.frustumCulled=false; scene.add(emb); MAGIC.toggles.push(emb);
  // chandelier candles
  scene.traverse(m=>{ if(m.userData.flame) MAGIC.flames.push(m); });
  // genre life
  GENRES.forEach(g=>{ const c=cases[g],G=c.G;
    if(g==="sf"){ const st=new THREE.Points(pointsOf(90,()=>[(Math.random()-.5)*(CASE_W-.08),Math.random()*G.H,-D/2+.026]),twinkleMat("#e6dcff",.018,false)); c.grp.add(st); MAGIC.toggles.push(st); }
    if(g==="ai"){ for(let k=0;k<7;k++){ const m=new THREE.Mesh(new THREE.PlaneGeometry(.07,.006),new THREE.MeshBasicMaterial({color:"#8ff0ff",transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));
        m.position.z=-D/2+.024; c.grp.add(m); const p={m,c,v:.3+Math.random()*.35,dir:Math.random()<.5?1:-1}; respawnPacket(p,true); MAGIC.packets.push(p); MAGIC.toggles.push(m); } }
    if(g==="lead"){ for(let k=0;k<5;k++){ const m=new THREE.Mesh(new THREE.SphereGeometry(.009,10,8),new THREE.MeshBasicMaterial({color:"#7dffb0"}));
        c.grp.add(m); const p={m,c,v:.35+Math.random()*.3,dir:1}; respawnPipe(p,true); MAGIC.pipes.push(p); MAGIC.toggles.push(m); } }
  });
  applyMagic();
}
function respawnPacket(p,init){ const G=p.c.G,i=Math.floor(Math.random()*(G.boards.length-1)),lo=G.boards[i+1]+.04,hi=G.boards[i]-.04;
  p.m.position.y=lo+Math.random()*(hi-lo); p.dir=Math.random()<.5?1:-1; p.m.position.x=init?(Math.random()-.5)*CASE_W:-p.dir*CASE_W/2; }
function respawnPipe(p,init){ const G=p.c.G,b=G.boards[Math.floor(Math.random()*G.boards.length)];
  p.m.position.set(init?(Math.random()-.5)*CASE_W:-CASE_W/2,b+.002,D/2+.002); }
function applyMagic(){
  const on=MAGIC.on;
  MAGIC.toggles.forEach(o=>o.visible=on);
  if(MAGIC.motes) MAGIC.motes.visible=on&&MAGIC.level>1;
  if(LIFE.pages) LIFE.pages.visible=on&&MAGIC.level>1;
  if(!on&&LIFE.calling) stopCalling();
  MAGIC.flyers.forEach((f,i)=>f.root.visible=on&&(MAGIC.level>1||i<2));
  const b=document.getElementById("magicBtn"); if(b){ b.setAttribute("aria-pressed",String(on)); b.textContent=on?"✨ Magic on":"✨ Magic off"; }
}
function setMagic(on){ MAGIC.on=on; store.set("reading-room-magic",on?1:0); if(on&&!MAGIC.built) buildMagic(); applyMagic(); if(!on&&hovered===null) hideTip(); }
function updateMagic(dt){
  if(!MAGIC.built) return;
  MAGIC.timeU.value=elapsed;
  // keep it smooth: if this device is struggling, lighten the effects once
  const P=MAGIC.perf; P.t+=dt; P.n++;
  if(P.t>=3){ const avg=P.t/P.n; if(MAGIC.on&&MAGIC.level>1&&avg>1/34){ if(++P.slow>=2){ MAGIC.level=1; applyMagic(); toast("I lightened the magic a little to keep the room smooth on this device."); } } else P.slow=0; P.t=0; P.n=0; }
  MAGIC.flames.forEach((m,i)=>{ const s=.82+.22*Math.sin(elapsed*9+i*1.7)+.1*Math.sin(elapsed*23+i); m.scale.set(1,s,1); });
  if(!MAGIC.on){ updateTrail(dt); return; }
  updateFlyers(dt); updateTrail(dt); updatePages(dt); updateCalling(dt);
  MAGIC.packets.forEach(p=>{ p.m.position.x+=p.dir*p.v*dt; if(Math.abs(p.m.position.x)>CASE_W/2-.04) respawnPacket(p,false); });
  MAGIC.pipes.forEach(p=>{ p.m.position.x+=p.v*dt; if(p.m.position.x>CASE_W/2-.01) respawnPipe(p,false); });
  // shelf books stir now and then
  MAGIC.stirT-=dt; if(MAGIC.stirT<=0){ MAGIC.stirT=1+Math.random()*1.6; stirSomething(); }
  // the props on each case
  const ai=cases.ai,sf=cases.sf,ld=cases.lead;
  const robot=ai.decor[0].mesh.userData.life; if(robot){ const lp=ai.decor[0].mesh.worldToLocal(camera.position.clone()); const ty=Math.max(-.8,Math.min(.8,Math.atan2(lp.x,lp.z)));
    robot.rotation.y+=(ty-robot.rotation.y)*Math.min(1,dt*2.5);
    MAGIC.blinkT-=dt; const blink=MAGIC.blinkT<0; if(MAGIC.blinkT<-.13) MAGIC.blinkT=2.5+Math.random()*3; robot.traverse(m=>{ if(m.userData.eye) m.scale.y=blink?.12:1; }); }
  const rocket=sf.decor[0].mesh.userData.life; if(rocket){ rocket.position.y=.018+.016*Math.sin(elapsed*1.9); rocket.traverse(m=>{ if(m.userData.rflame) m.scale.set(1,1+.7*Math.abs(Math.sin(elapsed*17))+.3*Math.sin(elapsed*31),1); }); }
  const plant=ld.decor[1].mesh.userData.life; if(plant){ plant.rotation.z=.045*Math.sin(elapsed*1.1); plant.rotation.x=.025*Math.sin(elapsed*.8+1); }
  const lamp=ld.decor[0].mesh.userData.life; if(lamp){ const st=Math.min(2,Math.floor(elapsed/1.5)%4); if(st!==MAGIC.lampStage){ MAGIC.lampStage=st;
    lamp.traverse(m=>{ if(m.userData.lamp!==undefined) m.material.color.set(m.userData.lamp===st?LAMP_ON[st]:LAMP_OFF[m.userData.lamp]); }); } }
}
document.getElementById("magicBtn").onclick=()=>setMagic(!MAGIC.on);

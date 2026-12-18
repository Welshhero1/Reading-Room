
/* =====================================================================
   v3 layer (14 Nov 2026): the hologram librarian
   A floating head that keeps beside you, speaks the librarian's answers
   and offers remarks as you browse. Three draw calls, no extra lights.
   ===================================================================== */
const HOLO={root:null,u:{time:{value:0},amp:{value:0},mood:{value:0}},mode:store.get("reading-room-holo","voice"),tts:null,ttsOk:true,speaking:false,simUntil:0,thinking:false,
  last:"",offer:null,quietUntil:0,seen:{},idleAt:0,pos:null,sc:1,blink:2,bubbleUntil:0,eyes:null,ring:null,lastG:null,gAt:0,down:false};
// v4: the librarian is an original illustrated woman's face with glasses, drawn on a canvas (3 mouth shapes x eyes open/closed) and shown as a hologram portrait
function holoFace(g,ox,oy,mouth,closed,glasses){ g.save(); g.translate(ox,oy); g.lineCap="round"; g.lineJoin="round";
  const hairG=g.createLinearGradient(40,30,220,300); hairG.addColorStop(0,"#e0622c"); hairG.addColorStop(.5,"#b23c1a"); hairG.addColorStop(1,"#842814");
  // hair behind
  g.save(); g.shadowColor="rgba(120,230,255,.9)"; g.shadowBlur=14; g.fillStyle=hairG; g.beginPath(); g.arc(128,38,27,0,7); g.fill(); g.beginPath(); g.ellipse(128,114,59,68,0,0,7); g.fill(); g.shadowBlur=0; g.strokeStyle="rgba(255,196,140,.55)"; g.lineWidth=1.3; [[108,30,128,18,148,30],[106,42,128,30,150,42],[112,54,128,46,144,54]].forEach(a=>{ g.beginPath(); g.moveTo(a[0],a[1]); g.quadraticCurveTo(a[2],a[3],a[4],a[5]); g.stroke(); }); g.strokeStyle="#e8b93c"; g.lineWidth=4; g.beginPath(); g.moveTo(92,56); g.lineTo(168,14); g.stroke(); g.strokeStyle="#f3d9c2"; g.beginPath(); g.moveTo(168,14); g.lineTo(174,10.7); g.stroke(); g.strokeStyle="#d9607a"; g.beginPath(); g.moveTo(92,56); g.lineTo(87,58.8); g.stroke(); g.restore();
  // neck and shoulders
  const sk=g.createLinearGradient(0,70,0,300); sk.addColorStop(0,"#ffe6d6"); sk.addColorStop(1,"#f0bfa8");
  g.fillStyle="#e9b49c"; g.beginPath(); g.moveTo(108,214); g.lineTo(106,262); g.bezierCurveTo(90,276,60,280,46,300); g.lineTo(210,300); g.bezierCurveTo(196,280,166,276,150,262); g.lineTo(148,214); g.closePath(); g.fill();
  g.fillStyle="rgba(190,120,100,.35)"; g.beginPath(); g.ellipse(128,240,24,10,0,0,7); g.fill();
  // a fitted black V-neck top
  [1,-1].forEach(d=>{ const X=x=>128+d*(x-128); g.fillStyle="#1c1218"; g.beginPath(); g.moveTo(X(40),320); g.lineTo(X(52),296); g.quadraticCurveTo(X(76),280,X(98),284); g.lineTo(X(128),322); g.closePath(); g.fill(); g.strokeStyle="rgba(200,60,80,.7)"; g.lineWidth=1.4; g.beginPath(); g.moveTo(X(98),284); g.lineTo(X(127),320); g.stroke();
    g.strokeStyle="rgba(176,112,96,.4)"; g.lineWidth=1.3; g.beginPath(); g.moveTo(X(118),270); g.quadraticCurveTo(X(100),266,X(84),272); g.stroke(); });
  // a fine gold chain with a small pendant, a loose wave of hair, and ears
  g.strokeStyle="rgba(236,196,96,.9)"; g.lineWidth=1.1; g.beginPath(); g.moveTo(108,246); g.quadraticCurveTo(118,268,128,274); g.quadraticCurveTo(138,268,148,246); g.stroke(); g.fillStyle="#f4d27a"; g.beginPath(); g.arc(128,277,3,0,7); g.fill();
  g.fillStyle=hairG; g.beginPath(); g.moveTo(74,150); g.bezierCurveTo(60,180,74,206,62,232); g.bezierCurveTo(54,252,66,268,78,274); g.bezierCurveTo(72,256,84,240,86,220); g.bezierCurveTo(88,196,78,178,82,156); g.closePath(); g.fill();
  g.strokeStyle="rgba(255,196,140,.5)"; g.lineWidth=1.2; g.beginPath(); g.moveTo(76,162); g.bezierCurveTo(68,190,80,210,70,238); g.stroke();
  g.fillStyle="#f3c9b3"; g.beginPath(); g.ellipse(76,158,6,12,0,0,7); g.fill(); g.beginPath(); g.ellipse(180,158,6,12,0,0,7); g.fill(); g.fillStyle="#fffaf0"; g.beginPath(); g.arc(76,171,3,0,7); g.fill(); g.beginPath(); g.arc(180,171,3,0,7); g.fill();
  // face
  g.fillStyle=sk; g.beginPath(); g.moveTo(78,132); g.bezierCurveTo(76,74,180,74,178,132); g.bezierCurveTo(180,178,160,232,128,238); g.bezierCurveTo(96,232,76,178,78,132); g.fill();
  [[99,180],[157,180]].forEach(([x,y])=>{ const b=g.createRadialGradient(x,y,0,x,y,17); b.addColorStop(0,"rgba(255,140,150,.38)"); b.addColorStop(1,"rgba(255,140,150,0)"); g.fillStyle=b; g.beginPath(); g.arc(x,y,17,0,7); g.fill(); });
  // nose
  g.strokeStyle="rgba(176,112,96,.75)"; g.lineWidth=1.7; g.beginPath(); g.moveTo(123,177); g.quadraticCurveTo(128,182,133,177); g.stroke();
  g.strokeStyle="rgba(176,112,96,.3)"; g.lineWidth=1.3; g.beginPath(); g.moveTo(126,150); g.quadraticCurveTo(123,166,123,174); g.stroke();
  // brows
  g.strokeStyle="#8a3a1a"; g.lineWidth=2.4; g.beginPath(); g.moveTo(88,124); g.quadraticCurveTo(101,115,117,121); g.stroke(); g.beginPath(); g.moveTo(168,124); g.quadraticCurveTo(155,115,139,121); g.stroke();
  // eyes
  [[103,1],[153,-1]].forEach(([x,s])=>{ const y=147;
    if(closed){ g.strokeStyle="#12384d"; g.lineWidth=2.6; g.beginPath(); g.moveTo(x-11,y); g.quadraticCurveTo(x,y+6,x+11,y); g.stroke(); g.lineWidth=1.4; [-9,-4,1,6].forEach(d=>{ g.beginPath(); g.moveTo(x+d*s,y+3); g.lineTo(x+(d-2)*s,y+7); g.stroke(); }); return; }
    g.fillStyle="#fff"; g.beginPath(); g.moveTo(x-12,y+1); g.quadraticCurveTo(x,y-10,x+12,y+1); g.quadraticCurveTo(x,y+8,x-12,y+1); g.fill();
    g.save(); g.clip(); const ir=g.createRadialGradient(x,y,1,x,y,7); ir.addColorStop(0,"#2c7fa3"); ir.addColorStop(.7,"#3fb4d6"); ir.addColorStop(1,"#1c5b78"); g.fillStyle=ir; g.beginPath(); g.arc(x,y-.5,6.6,0,7); g.fill();
    g.fillStyle="#0c2633"; g.beginPath(); g.arc(x,y-.5,2.8,0,7); g.fill(); g.fillStyle="#fff"; g.beginPath(); g.arc(x+2.2,y-3,1.7,0,7); g.fill(); g.restore();
    g.strokeStyle="#12384d"; g.lineWidth=2.6; g.beginPath(); g.moveTo(x-12*s,y+1); g.quadraticCurveTo(x,y-11,x+12*s,y); g.lineTo(x+15.5*s,y-4); g.stroke();
    g.strokeStyle="rgba(120,70,60,.4)"; g.lineWidth=1; g.beginPath(); g.moveTo(x-10,y+3); g.quadraticCurveTo(x,y+8,x+10,y+3); g.stroke(); });
  // mouth
  g.fillStyle="#c9263f"; const my=203;
  if(mouth===0){ g.beginPath(); g.moveTo(112,my); g.quadraticCurveTo(121,my-6,128,my-3); g.quadraticCurveTo(135,my-6,144,my); g.quadraticCurveTo(128,my+11,112,my); g.fill(); g.strokeStyle="#8a1428"; g.lineWidth=1.3; g.beginPath(); g.moveTo(111,my-.5); g.quadraticCurveTo(128,my+4,145,my-.5); g.stroke(); }
  else { const o=mouth===1?5:10; g.beginPath(); g.moveTo(113,my); g.quadraticCurveTo(121,my-7,128,my-4); g.quadraticCurveTo(135,my-7,143,my); g.quadraticCurveTo(128,my+o+9,113,my); g.fill();
    g.fillStyle="#5a1a2c"; g.beginPath(); g.moveTo(117,my); g.quadraticCurveTo(128,my-2,139,my); g.quadraticCurveTo(128,my+o+2,117,my); g.fill(); g.fillStyle="#fff"; g.beginPath(); g.moveTo(119,my); g.quadraticCurveTo(128,my-1.5,137,my); g.quadraticCurveTo(128,my+2.5,119,my); g.fill(); }
  g.fillStyle="rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(128,my+4+(mouth?mouth*2:0),5,1.4,0,0,7); g.fill();
  // fringe, swept from a left parting
  g.fillStyle=hairG; g.beginPath(); g.moveTo(70,158); g.bezierCurveTo(58,84,96,40,134,42); g.bezierCurveTo(176,42,198,90,188,160); g.bezierCurveTo(184,128,176,108,160,92); g.bezierCurveTo(140,104,112,104,98,92); g.bezierCurveTo(84,108,74,130,70,158); g.fill();
  g.strokeStyle="rgba(255,196,140,.55)"; g.lineWidth=1.4; [[100,58,150,60,182,104],[92,70,120,84,150,86],[84,84,78,110,74,136]].forEach(a=>{ g.beginPath(); g.moveTo(a[0],a[1]); g.quadraticCurveTo(a[2],a[3],a[4],a[5]); g.stroke(); });
  // glasses on a chain (she takes them off to talk to you)
  if(glasses){ const lens=x=>{ g.beginPath(); g.moveTo(x+4,133); g.quadraticCurveTo(x+21,127,x+40,130); g.quadraticCurveTo(x+45,131,x+43,146); g.quadraticCurveTo(x+40,163,x+21,163); g.quadraticCurveTo(x+2,163,x,148); g.quadraticCurveTo(x-1,136,x+4,133); g.closePath(); };
    [82,132].forEach((x,k)=>{ g.save(); if(k===0){ g.translate(256,0); g.scale(-1,1); x=132; } lens(x); g.fillStyle="rgba(210,235,245,.14)"; g.fill(); g.save(); g.clip(); g.fillStyle="rgba(255,255,255,.2)"; g.beginPath(); g.moveTo(x+8,128); g.lineTo(x+17,128); g.lineTo(x+7,164); g.lineTo(x-2,164); g.fill(); g.restore(); lens(x); g.strokeStyle="#3a2014"; g.lineWidth=3.4; g.stroke(); g.strokeStyle="rgba(215,150,90,.8)"; g.lineWidth=1; g.stroke(); g.restore(); });
    g.strokeStyle="#3a2014"; g.lineWidth=3; g.beginPath(); g.moveTo(123,144); g.quadraticCurveTo(128,140,133,144); g.stroke(); g.beginPath(); g.moveTo(82,138); g.lineTo(73,136); g.moveTo(174,138); g.lineTo(183,136); g.stroke();
    g.strokeStyle="rgba(232,190,90,.85)"; g.lineWidth=1.2; g.setLineDash([2.5,2]); g.beginPath(); g.moveTo(73,137); g.quadraticCurveTo(58,210,92,268); g.moveTo(183,137); g.quadraticCurveTo(198,210,164,268); g.stroke(); g.setLineDash([]); }
  // fade out at the shoulders
  g.globalCompositeOperation="destination-out"; const fd=g.createLinearGradient(0,292,0,320); fd.addColorStop(0,"rgba(0,0,0,0)"); fd.addColorStop(1,"rgba(0,0,0,1)"); g.fillStyle=fd; g.fillRect(0,292,256,28);
  g.restore(); }
function holoBuild(){
  const U=HOLO.u,root=new THREE.Group(),add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
  const tex=canvasTex(1536,640,g=>{ for(let k=0;k<2;k++) for(let r=0;r<2;r++) for(let m=0;m<3;m++) holoFace(g,(k*3+m)*256,r*320,m,r===1,k===0); });
  U.tex={value:tex}; U.frame={value:new THREE.Vector2(0,0)};
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.5,.625),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:"uniform sampler2D tex;uniform float time;uniform float mood;uniform vec2 frame;varying vec2 vUv;void main(){vec3 col=mix(vec3(0.42,0.9,1.0),vec3(1.0,0.82,0.45),mood);vec2 u=vec2((vUv.x+frame.x)/6.0,(vUv.y+1.0-frame.y)/2.0);vec4 t=texture2D(tex,u);float sc=0.5+0.5*sin(vUv.y*230.0-time*5.0);float fl=0.94+0.06*sin(time*31.0)*sin(time*7.3);float band=smoothstep(0.035,0.0,abs(fract(time*0.19)-vUv.y));gl_FragColor=vec4(mix(t.rgb,col,0.1)+col*(0.03*sc+0.25*band),t.a*(0.9+0.06*sc)*fl);}"}));
  face.position.y=-.02; root.add(face);
  HOLO.ring=new THREE.Mesh(new THREE.TorusGeometry(.25,.004,6,56),new THREE.MeshBasicMaterial(Object.assign({color:0x6fe3ff,opacity:.7,fog:false},add))); HOLO.ring.rotation.x=Math.PI/2; HOLO.ring.position.y=-.33; root.add(HOLO.ring);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.25,.02,.3,28,1,true),new THREE.MeshBasicMaterial(Object.assign({color:0x6fe3ff,opacity:.07,side:THREE.DoubleSide,fog:false},add))); beam.position.y=-.48; root.add(beam);
  root.traverse(o=>{ o.renderOrder=8; }); root.visible=HOLO.mode!=="off"; scene.add(root); HOLO.root=root; HOLO.pos=new THREE.Vector3(0,CAM_H,-1.6);
}
function holoTarget(out){ const f=fwd(view.yaw),shelfM=cam.mode==="shelf",dist=shelfM?.62:1.7,half=Math.atan(Math.tan(Math.PI/6)*camera.aspect),ang=Math.min(shelfM?.6:.52,half*.6),side=Math.tan(ang)*dist;
  return out.set(camera.position.x+f.x*dist-f.z*-1*0+(-Math.cos(view.yaw))*side,camera.position.y+(shelfM?.03:.12),camera.position.z+f.z*dist+Math.sin(view.yaw)*side); }
{ const _upd=update,T=new THREE.Vector3(),P=new THREE.Vector3(); update=function(dt){ _upd(dt); const H=HOLO; if(!H.root||H.mode==="off") return; try{
    const now=performance.now(); H.u.time.value=elapsed;
    holoTarget(T); H.pos.lerp(T,1-Math.exp(-dt*(cam.moving?6:3.2))); const ts=cam.mode==="shelf"||phoneMQ.matches?0:1; H.sc+=(ts-H.sc)*Math.min(1,dt*5); H.root.visible=H.sc>.04; /* the head steps aside while you are up at a bookshelf */
    H.root.position.copy(H.pos); if(MAGIC.on&&!reduceMotion) H.root.position.y+=Math.sin(elapsed*1.3)*.012*H.sc; H.root.scale.setScalar(H.sc); H.root.lookAt(camera.position);
    const talking=H.speaking||now<H.simUntil, a=talking?.5+.5*Math.abs(Math.sin(elapsed*5.3)*Math.sin(elapsed*2.1+1.0)):0; H.u.amp.value+=(a-H.u.amp.value)*Math.min(1,dt*14);
    const busy=H.thinking||LIB.busy||LIB.listening; H.u.mood.value+=((busy?1:0)-H.u.mood.value)*Math.min(1,dt*4); H.ring.rotation.z+=dt*(busy?3.2:talking?1.2:.35);
    H.blink-=dt; if(H.blink<0) H.blink=2.5+Math.random()*4; { const av=H.u.amp.value; H.gl=(H.gl||0)+((talking?1:0)-(H.gl||0))*Math.min(1,dt*2.5); H.u.frame.value.set((av>.55?2:av>.2?1:0)+(H.gl>.5?3:0),H.blink<.12?1:0); }
    const bub=document.getElementById("holoSay"); if(bub&&!bub.hidden){ if((now>H.bubbleUntil&&!talking)||!readerEl.hidden) bub.hidden=true; /* never over an open book (REQ-176) */ else { P.copy(H.root.position); P.y+=.3*H.sc; P.project(camera);
        const w=bub.offsetWidth,vis=H.root.visible,x=vis?Math.max(8,Math.min(innerWidth-w-8,(P.x*.5+.5)*innerWidth-w*.3)):12,y=vis?Math.max(8,(-P.y*.5+.5)*innerHeight-bub.offsetHeight-6):innerHeight-bub.offsetHeight-96; bub.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`; } }
    // remarks as you browse: once per bookcase, and one suggestion after two quiet minutes
    const g=currentGenre(); if(g!==H.lastG){ H.lastG=g; H.gAt=now; } else if(!H.seen[g]&&now-H.gAt>1800&&H.greeted&&holoFree(now)){ H.seen[g]=1; const r=holoCaseRemark(g); if(r) holoSay(r[0],{offer:r[1]}); }
    if(H.greeted&&now-PERF.lastIn>120000&&now-H.idleAt>300000&&holoFree(now)){ H.idleAt=now; const pool=BOOKS.filter(b=>!b.source&&!b.inSeries&&!(JR[b.id]||{}).st),b=pool[Math.floor(Math.random()*pool.length)]; if(b) holoSay(`Still deciding? ${b.st} might suit you. ${b.hook}`,{offer:b}); }
  }catch(e){} }; }
const holoFree=now=>HOLO.mode!=="off"&&cam.mode!=="shelf"&&readerEl.hidden&&!LIB.busy&&!HOLO.speaking&&now>HOLO.simUntil&&now>HOLO.quietUntil&&!document.querySelector(".drawer.open");
function holoCaseRemark(g){ const bs=BOOKS.filter(b=>b.w===g&&!b.source&&!b.inSeries&&!b.series),st=id=>(JR[id]||{}).st,any=a=>a[Math.floor(Math.random()*a.length)];
  const noted=bs.filter(b=>(JR[b.id]||{}).note); if(noted.length&&Math.random()<.35){ const n=any(noted); return [`From your own notes on ${n.st}: ${JR[n.id].note.slice(0,260)}`,n]; }
  const rd=bs.find(b=>st(b.id)==="reading"); if(rd) return [`You are part-way through ${rd.st}. Shall I take you to it?`,rd];
  const soon=bs.filter(b=>b.fresh&&!b.start&&b.status==="coming"&&b.date).map(b=>[daysTo(b.date),b]).filter(x=>x[0]>=0&&x[0]<=21).sort((a,b)=>a[0]-b[0])[0]; if(soon&&Math.random()<.5) return [`${soon[1].st} comes out in ${soon[0]} day${soon[0]===1?"":"s"}.`,soon[1]];
  const own=bs.filter(b=>isOwned(b.id)&&!st(b.id)); if(own.length){ const p=any(own); return [`You own ${own.length} book${own.length>1?"s":""} on this bookcase that you have not marked as read. ${p.st} is one of them.`,p]; }
  const step=BOOKS.filter(b=>b.start&&b.w===g).sort((a,b)=>a.rank-b.rank).find(b=>st(b.id)!=="done"); if(step) return [`Next on your path here is step ${step.rank}: ${step.st}.`,step];
  const p=any(bs); return p?[`${WINGS[g].name}. If you would like a suggestion, ${p.st} is ${p.lvl==="Light"?"an easy read":p.lvl==="Demanding"?"a demanding one":"a solid choice"}. ${p.hook||""}`,p]:null; }
const holoClean=t=>String(t||"").replace(/\[\[([^\]]+)\]\]/g,(m,id)=>BY_ID[id.trim()]?BY_ID[id.trim()].st:"").replace(/\{\{[^}]*\}\}?/g,"").replace(/[*_#`>]/g,"").replace(/\s+/g," ").trim();
function holoSay(text,opt){ opt=opt||{}; const H=HOLO; if(H.mode==="off"||!H.root||H.hush) return; text=holoClean(text); if(!text) return; const now=performance.now();
  let spoken=text; if(spoken.length>620){ const cut=spoken.slice(0,620),k=Math.max(cut.lastIndexOf(". "),cut.lastIndexOf("? ")); spoken=k>200?cut.slice(0,k+1):cut+"…"; }
  H.last=spoken; H.offer=opt.offer||null; H.quietUntil=now+30000; H.thinking=false;
  const bub=document.getElementById("holoSay"); if(bub){ bub.querySelector("p").textContent=!opt.long&&spoken.length>300?spoken.slice(0,297)+"…":spoken; const b=bub.querySelector("button"); H.more=opt.more||null; b.hidden=!H.offer&&!H.more; b.textContent=H.more?"Another insight":"Take me to it →"; bub.hidden=!readerEl.hidden; H.bubbleUntil=now+Math.max(5000,Math.min(16000,spoken.length*70)); }
  if(opt.silent) return; const sim=()=>{ H.simUntil=performance.now()+Math.max(1800,Math.min(11000,spoken.length*55)); };
  if(H.mode==="voice"&&H.tts&&H.ttsOk&&!extQuiet()){ try{ H.tts.speak(spoken,{voice:"glassy"}).catch(e=>{ const c=e&&e.code; if(c==="not_granted"||c==="rate_limited") H.ttsOk=false; if(c!=="stopped") sim(); }); }catch(e){ sim(); } } else if(H.mode==="voice"&&synthOK()&&!extQuiet()){ if(!synthSpeak(spoken)) sim(); } else sim(); }
function holoStop(){ HOLO.convo=false; HOLO.convoWait=0; try{ if(HOLO.talk){ HOLO.talk=null; LIB.autoSend=false; if(LIB.listening&&LIB.dict) LIB.dict.stop().catch(()=>{}); } }catch(e){} try{ insightSeq++; if(insightCtl) insightCtl.abort(); insightCtl=null; }catch(e){} HOLO.thinking=false; HOLO.more=null; HOLO.offer=null; holoQuiet(); }
function holoQuiet(){ const H=HOLO; H.simUntil=0; try{ if(SYN.q){ SYN.q=0; SYN.seq++; speechSynthesis.cancel(); H.speaking=false; } }catch(e){} try{ if(H.tts&&H.speaking) H.tts.stop(); }catch(e){} const bub=document.getElementById("holoSay"); if(bub) bub.hidden=true; }
function holoHit(e){ if(!HOLO.root||!HOLO.root.visible||!has3D||e.target!==canvasEl) return false; const r=canvasEl.getBoundingClientRect(); ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1); ray.setFromCamera(ndc,camera); return ray.ray.distanceToPoint(HOLO.root.position)<.27*HOLO.sc; }
function holoClick(){ const H=HOLO; H.greeted=true; H.hush=false; if(H.speaking||performance.now()<H.simUntil){ holoQuiet(); return; }
  if(H.offer&&performance.now()<H.bubbleUntil+20000){ const b=H.offer; H.offer=null; holoQuiet(); visitBook(b); return; }
  if(LIB.dict){ holoTalk(); return; }
  openDrawer(document.getElementById("libDrawer")); setTimeout(()=>{ const i=document.getElementById("libInput"); if(i) i.focus({preventScroll:true}); },320); holoSay(any3(["What are you in the mood for?","Tell me how long you have and what you feel like.","Ask me anything about these shelves."])); }
const any3=a=>a[Math.floor(Math.random()*a.length)];
window.addEventListener("pointerdown",e=>{ HOLO.down=holoHit(e); if(HOLO.down){ e.stopPropagation(); e.preventDefault(); } },true);
window.addEventListener("pointerup",e=>{ if(HOLO.down&&e.target===canvasEl) e.stopPropagation(); },true);
window.addEventListener("click",e=>{ if(HOLO.down){ HOLO.down=false; e.stopPropagation(); holoClick(); } },true);
window.addEventListener("pointermove",e=>{ if(e.target===canvasEl&&HOLO.root&&HOLO.root.visible&&!e.buttons&&holoHit(e)){ canvasEl.style.cursor="pointer"; HOLO.hov=true; } else if(HOLO.hov){ HOLO.hov=false; canvasEl.style.cursor=""; } },{passive:true});
{ const _la=libAsk; libAsk=async function(q){ HOLO.hush=false; HOLO.thinking=true; holoQuiet(); let r; try{ r=await _la(q); }finally{ HOLO.thinking=false; } try{ const t=LIB.turns[LIB.turns.length-1]; if(t&&t.a) holoSay(t.a); }catch(e){} return r; }; }
{ const _sr=showReader; showReader=function(b){ _sr(b); try{ if(HOLO.mode==="off"||LIB.busy) return; HOLO.greeted=true; const j=JR[b.id]||{};
    const line=b.source?"":j.note?`Your note on this one says: ${j.note.slice(0,260)}`:j.st==="done"?`You finished this one${j.rate?` and gave it ${j.rate} star${j.rate>1?"s":""}`:""}.`:j.st==="reading"?"You are reading this one now.":isOwned(b.id)?"You have this at home, so you could start tonight.":b.series?`A series of ${b.vols.length}. The reading order is on the next pages.`:`${b.lvl==="Light"?"An easy read":b.lvl==="Demanding"?"A demanding read":"A moderate read"}, and ${b.len==="Short"?"short":b.len==="Long"?"long":"of medium length"}.`;
    holoInsight(b,line); }catch(e){} }; }
{ const _sj=setJourney; setJourney=function(id,patch){ const was=(JR[id]||{}).st; _sj(id,patch); try{ if(patch.st==="done"&&was!=="done") holoSay("Well done. When you are ready, ask me what to read next."); }catch(e){} }; }
{ const _li2=libInputMsgs; libInputMsgs=function(q){ const m=_li2(q); try{ const notes=Object.keys(JR).filter(id=>BY_ID[id]&&JR[id].note).slice(0,10).map(id=>`${BY_ID[id].st}: "${JR[id].note.slice(0,200)}"`).join(" | ");
    const rule=`\n\nYou speak aloud as a hologram librarian, so keep to five short spoken sentences at most. Never quote or recite passages from the books themselves; describe them in your own words. You may quote the reader's own notes word for word${notes?`: ${notes}`:" when they have some (none yet)"}.`;
    if(Array.isArray(m)&&m.length&&typeof m[m.length-1].content==="string") m[m.length-1].content+=rule; else if(typeof m==="string") return m+rule; }catch(e){} return m; }; }
async function holoUI(){
  const bub=document.createElement("div"); bub.id="holoSay"; bub.className="holo-say"; bub.hidden=true; bub.setAttribute("role","status"); bub.setAttribute("aria-live","polite"); bub.innerHTML=`<p></p><button type="button" hidden></button><div class="hs-ctl"><button type="button" data-h="stop" title="Stop her speaking now (or press Q)">■ Stop</button><button type="button" data-h="hush" title="No more remarks or insights until you ask her something">Stay quiet</button></div>`; document.body.appendChild(bub);
  { const wk=document.createElement("button"); wk.type="button"; wk.id="holoWake"; wk.className="tool-btn plate lib-btn"; wk.hidden=true; wk.textContent="🤫 Librarian is quiet · tap to wake"; wk.style.cssText="position:fixed;left:12px;bottom:14px;z-index:16"; document.body.appendChild(wk);
    wk.onclick=()=>{ HOLO.hush=false; wk.hidden=true; holoSay("I am listening again."); }; setInterval(()=>{ const want=!!HOLO.hush&&HOLO.mode!=="off"; if(wk.hidden===want) wk.hidden=!want; },400); }
  bub.querySelector(".hs-ctl").onclick=e=>{ const k=e.target.dataset.h; if(!k) return; e.stopPropagation(); holoStop(); if(k==="hush"){ HOLO.hush=true; toast("The librarian will stay quiet until you ask her something or press the Hologram button"); } };
  window.addEventListener("keydown",e=>{ if(e.code==="KeyQ"&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||"")){ const b=document.getElementById("holoSay"); if(HOLO.speaking||HOLO.thinking||performance.now()<HOLO.simUntil||(b&&!b.hidden)) holoStop(); } });
  bub.querySelector("button").onclick=()=>{ if(HOLO.more){ const m=HOLO.more; holoQuiet(); holoInsight(m,""); return; } const b=HOLO.offer; HOLO.offer=null; holoQuiet(); if(b) visitBook(b); };
  const hb=document.createElement("button"); hb.type="button"; hb.className="tool-btn lib-btn"; hb.id="holoBtn"; hb.title="The hologram librarian: spoken, text only, or hidden"; document.getElementById("openLib").after(hb);
  const label=()=>{ hb.textContent=HOLO.mode==="voice"?"◉ Hologram: voice":HOLO.mode==="text"?"◉ Hologram: text":"○ Hologram: off"; hb.setAttribute("aria-pressed",String(HOLO.mode!=="off")); if(HOLO.root&&HOLO.mode==="off") HOLO.root.visible=false; };
  hb.onclick=()=>{ const o=["voice","text","off"]; HOLO.mode=o[(o.indexOf(HOLO.mode)+1)%3]; store.set("reading-room-holo",HOLO.mode); holoQuiet(); label(); HOLO.greeted=true; HOLO.ttsOk=true; HOLO.hush=false;
    if(HOLO.mode==="voice") holoSay(HOLO.tts||synthOK()?"Voice on. I will speak my answers.":"I cannot speak in this browser, so I will show my words instead."); else if(HOLO.mode==="text") holoSay("Text only. I will stay quiet and show my words."); };
  label();
  const greet=()=>{ if(HOLO.greeted) return; HOLO.greeted=true; if(HOLO.mode==="off"||!HOLO.root) return; const h=new Date().getHours(); setTimeout(()=>{ if(holoFree(performance.now())) holoSay(`Good ${h<12?"morning":h<18?"afternoon":"evening"}. I am your librarian. Click me to ask for a book, or just browse and I will point things out.`); },900); };
  ["pointerup","keyup"].forEach(ev=>window.addEventListener(ev,greet,{capture:true,once:true}));
  try{ if(window.claude&&typeof window.claude.use==="function"){ const t=await window.claude.use("tts"); if(t){ HOLO.tts=t; try{ t.onState(({state})=>{ const was=HOLO.speaking; HOLO.speaking=state==="speaking"||state==="starting"; if(was&&!HOLO.speaking) setTimeout(audioRevive,400); }); }catch(e){} } } }catch(e){}
}


/* ---------- v7: a better-briefed librarian, and a wish list for gaps on the shelves ---------- */
const WISH_KEY="reading-room-wishes-v1"; let WISHES=store.get(WISH_KEY,[])||[];
{ const _lp=libPreamble; libPreamble=function(){ let extra=""; try{ const cut=(t,n)=>{ t=String(t||"").replace(/\s+/g," ").trim(); return t.length>n?t.slice(0,n-1)+"…":t; };
    const more=BOOKS.filter(b=>!b.inSeries).map(b=>`${b.id}: ${(b.tags||[]).slice(0,5).join(", ")}${AWARDS[b.id]?"; award winner":""}${b.fresh&&!b.start&&b.rank?`; excitement rank ${b.rank}`:""}; best for ${cut(b.best,110)}`).join("\n");
    const said=[...new Set(LIB.turns.map(t=>(String(t.a||"").match(/\[\[([^\]]+)\]\]/g)||[]).join(" ")).join(" ").match(/\[\[([^\]]+)\]\]/g)||[])].slice(-12).join(" ");
    extra=`\n\nMore about each item (id: themes; who it suits):\n${more}\n\nHow to choose well (these rules take priority over the earlier ones where they differ):
- First work out what the reader actually wants: subject, mood, time available, difficulty, and whether they want to learn, be entertained or be challenged. Match on themes and "best for", not on title words.
- Search the WHOLE catalogue every time: all four bookcases and every kind of item (books, series, new and coming-soon titles, newsletters, YouTube channels, podcasts, sites and the reader's own notebooks). Do not default to one bookcase or to the famous titles.
- Unless the reader asks for one kind only, give 2 to 4 picks that differ from each other: where it fits, include at least one free link (something to watch, hear or read today) alongside the books, and one pick from a bookcase they did not mention if it honestly connects.
- Put the single best fit first and say plainly why it beats the others for this request. Prefer a precise fit over a prestigious book.
- Do not repeat picks you already made in this conversation unless asked${said?` (already suggested: ${said})`:""}.
- Be honest about gaps. If nothing in the catalogue fits well, say so, give the nearest item, and end your answer with a note in exactly this form so the shelf can be restocked: {{gap: a short description of the book or source that is missing}}. Use it only for real gaps.`; }catch(e){} return _lp()+extra; }; }
{ const _la2=libAsk; libAsk=async function(q){ const r=await _la2(q); try{ const t=LIB.turns[LIB.turns.length-1],m=t&&String(t.a||"").match(/\{\{gap:\s*([^}]{3,200})\}\}?/i); const act=t&&String(t.a||"").match(/\{\{do:\s*([a-z]+)[\s:]*([\w-]*)\s*\}\}?/i); if(act) setTimeout(()=>{ holoAct(act[1].toLowerCase(),act[2]||""); },700); if(t&&HOLO.convo){ HOLO.convoWait=performance.now(); }
    if(t&&/\{\{/.test(t.a||"")){ t.a=t.a.replace(/\{\{[^}]*\}\}?/g,"").trim(); renderLib(); }
    if(m){ const w={q:String(q).slice(0,200),gap:m[1].trim(),at:Date.now()}; WISHES=WISHES.concat([w]).slice(-40); store.set(WISH_KEY,WISHES); syncPush("wishes","w"+w.at.toString(36),w); toast("Noted for the next shelf restock: "+w.gap.slice(0,70)); }
  }catch(e){} return r; }; }

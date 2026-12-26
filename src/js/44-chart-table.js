
/* =====================================================================
   v24 centrepiece (15 Nov 2026): the ship's chart table on the bridge.
   A brass-and-teak console beside the Leadership & DevOps bookcase whose
   dials show your reading log. Tap it for your reading list.
   Two draw calls, no lights; only shown while the bridge world is showing.
   ===================================================================== */
const CENTRE={grp:null,body:null,face:null,tex:null,sig:"",chk:0,down:false,hov:false,stats:null};
function centreStats(){ const yr=String(new Date().getFullYear()),ids=Object.keys(JR).filter(id=>BY_ID[id]);
  const done=ids.filter(id=>JR[id].st==="done"),reading=ids.filter(id=>JR[id].st==="reading");
  const path=g=>{ const steps=BOOKS.filter(b=>b.start&&b.w===g).sort((a,b)=>a.rank-b.rank),n=steps.filter(b=>(JR[b.id]||{}).st==="done").length,next=steps.find(b=>(JR[b.id]||{}).st!=="done"); return {n,of:steps.length,next:next?next.st:""}; };
  return {yr,year:done.filter(id=>String(JR[id].done||"").startsWith(yr)).length,reading:reading.length,readingTitle:reading.length?BY_ID[reading[0]].st:"",p90:path("lead"),agent:path("ai")}; }
function centreDraw(g,W,H,s){
  const bg=g.createLinearGradient(0,0,0,H); bg.addColorStop(0,"#0f1d26"); bg.addColorStop(1,"#08121a"); g.fillStyle=bg; g.fillRect(0,0,W,H);
  g.strokeStyle="#c9a24a"; g.lineWidth=10; g.strokeRect(5,5,W-10,H-10); g.strokeStyle="rgba(201,162,74,.45)"; g.lineWidth=2; g.strokeRect(20,20,W-40,H-40);
  [[34,34],[W-34,34],[34,H-34],[W-34,H-34]].forEach(([x,y])=>{ g.fillStyle="#e2c27a"; g.beginPath(); g.arc(x,y,7,0,7); g.fill(); g.fillStyle="#7a5a1e"; g.fillRect(x-5,y-1,10,2); });
  g.fillStyle="#e8d2a0"; g.font=`700 30px ${F_UI}`; g.textAlign="left"; g.textBaseline="alphabetic"; g.fillText("SHIP'S LOG  ·  READING",56,78);
  g.textAlign="right"; g.font=`600 22px ${F_UI}`; g.fillStyle="rgba(232,210,160,.7)"; g.fillText("Tap for your reading list ›",W-56,78);
  const dial=(cx,cy,r,frac,big,label,sub)=>{
    const bz=g.createRadialGradient(cx-r*.3,cy-r*.3,r*.2,cx,cy,r*1.12); bz.addColorStop(0,"#f6dc93"); bz.addColorStop(.6,"#c9a24a"); bz.addColorStop(1,"#6b4a16");
    g.fillStyle=bz; g.beginPath(); g.arc(cx,cy,r*1.12,0,7); g.fill();
    const fc=g.createRadialGradient(cx,cy-r*.3,r*.1,cx,cy,r); fc.addColorStop(0,"#fbf3dc"); fc.addColorStop(1,"#e4d3a8"); g.fillStyle=fc; g.beginPath(); g.arc(cx,cy,r,0,7); g.fill();
    const a0=Math.PI*.75,sw=Math.PI*1.5; g.lineCap="round";
    g.strokeStyle="rgba(60,40,20,.18)"; g.lineWidth=r*.12; g.beginPath(); g.arc(cx,cy,r*.78,a0,a0+sw); g.stroke();
    if(frac>0){ g.strokeStyle="#2f7a4c"; g.beginPath(); g.arc(cx,cy,r*.78,a0,a0+sw*Math.min(1,frac)); g.stroke(); }
    g.strokeStyle="#3a2a18"; for(let i=0;i<=10;i++){ const a=a0+sw*i/10,r1=r*(i%5?.9:.86); g.lineWidth=i%5?2:4; g.beginPath(); g.moveTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1); g.lineTo(cx+Math.cos(a)*r*.97,cy+Math.sin(a)*r*.97); g.stroke(); }
    const na=a0+sw*Math.min(1,Math.max(0,frac)); g.strokeStyle="#a3241c"; g.lineWidth=5; g.beginPath(); g.moveTo(cx-Math.cos(na)*r*.15,cy-Math.sin(na)*r*.15); g.lineTo(cx+Math.cos(na)*r*.8,cy+Math.sin(na)*r*.8); g.stroke();
    g.fillStyle="#3a2a18"; g.beginPath(); g.arc(cx,cy,r*.09,0,7); g.fill();
    g.fillStyle="#2b1d12"; g.textAlign="center"; g.font=`700 ${Math.round(r*.42)}px ${F_DISPLAY}`; g.fillText(big,cx,cy+r*.62);
    g.fillStyle="#e8d2a0"; g.font=`700 22px ${F_UI}`; g.fillText(label,cx,cy+r*1.12+34); g.fillStyle="rgba(232,210,160,.7)"; g.font=`500 18px ${F_UI}`; g.fillText(sub,cx,cy+r*1.12+58); };
  const r=92,y=232,xs=[150,393,636,879];
  dial(xs[0],y,r,s.year/Math.max(12,s.year),String(s.year),`Finished in ${s.yr}`,s.year===1?"1 book":`${s.year} books`);
  dial(xs[1],y,r,s.reading/Math.max(5,s.reading),String(s.reading),"Reading now",s.readingTitle?cut2(s.readingTitle,22):"none open");
  dial(xs[2],y,r,s.p90.of?s.p90.n/s.p90.of:0,`${s.p90.n}/${s.p90.of}`,"First 90 days","steps finished");
  dial(xs[3],y,r,s.agent.of?s.agent.n/s.agent.of:0,`${s.agent.n}/${s.agent.of}`,"Multi-agent path","steps finished");
  g.fillStyle="rgba(201,162,74,.18)"; g.fillRect(40,H-150,W-80,104); g.strokeStyle="rgba(201,162,74,.6)"; g.lineWidth=2; g.strokeRect(40,H-150,W-80,104);
  g.textAlign="left"; g.font=`600 19px ${F_UI}`; g.fillStyle="rgba(232,210,160,.75)"; g.fillText("NEXT ON YOUR FIRST 90 DAYS",62,H-118); g.fillText("NEXT MULTI-AGENT STEP",W/2+20,H-118);
  g.fillStyle="#fbeec9"; g.font=`600 30px ${F_DISPLAY}`; g.fillText(cut2(s.p90.next||"All steps finished",30),62,H-76); g.fillText(cut2(s.agent.next||"All steps finished",30),W/2+20,H-76); }
const cut2=(t,n)=>{ t=String(t||""); return t.length>n?t.slice(0,n-1)+"…":t; };
function centreMerge(parts){ const pos=[],nor=[],col=[];
  parts.forEach(([geo,m,hex])=>{ const g=geo.toNonIndexed(); g.applyMatrix4(m); const p=g.attributes.position.array,n=g.attributes.normal.array,c=lin(hex); for(let i=0;i<p.length;i++){ pos.push(p[i]); nor.push(n[i]); } for(let i=0;i<p.length/3;i++) col.push(c.r,c.g,c.b); });
  const out=new THREE.BufferGeometry(); out.setAttribute("position",new THREE.Float32BufferAttribute(pos,3)); out.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3)); out.setAttribute("color",new THREE.Float32BufferAttribute(col,3)); return out; }
function centreBuild(){
  // a helm console on a pedestal, its dial face tilted up towards you; the librarian's hologram floats just above it
  const T=.75,FY=1.2,M=(x,y,z,rx)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,0,0)),new THREE.Vector3(1,1,1));
  const teak="#5b3a22",dark="#2a1a0e",brass="#c9a24a",fy=(d)=>FY+Math.sin(T)*d,fz=(d)=>-Math.cos(T)*d;
  const geo=centreMerge([
    [new THREE.CylinderGeometry(.34,.38,.06,24),M(0,.03,0),dark],
    [new THREE.CylinderGeometry(.33,.33,.025,24),M(0,.075,0),brass],
    [new THREE.BoxGeometry(.32,.92,.26),M(0,.54,-.04),teak],
    [new THREE.BoxGeometry(.035,.92,.035),M(-.16,.54,.09),brass],[new THREE.BoxGeometry(.035,.92,.035),M(.16,.54,.09),brass],
    [new THREE.BoxGeometry(.86,.1,.56),M(0,FY-.07,-.02,T),teak],
    [new THREE.BoxGeometry(.9,.03,.03),M(0,fy(-.29)-.03,fz(-.29)),brass],
    [new THREE.BoxGeometry(.9,.03,.03),M(0,fy(.29)-.03,fz(.29)),brass],
    [new THREE.BoxGeometry(.03,.03,.6),M(-.44,FY-.03,0,T),brass],[new THREE.BoxGeometry(.03,.03,.6),M(.44,FY-.03,0,T),brass] ]);
  geo.computeBoundingSphere();
  const body=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.35,transparent:true,opacity:0}));
  const s=CENTRE.stats=centreStats(); CENTRE.sig=JSON.stringify(s);
  const tex=CENTRE.tex=canvasTex(1024,640,(g,W,H)=>centreDraw(g,W,H,s));
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.8,.5),new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:0}));
  face.rotation.x=-Math.PI/2+T; face.position.set(0,FY-.07+.052*Math.cos(T),-.02+.052*Math.sin(T));
  const grp=new THREE.Group(); grp.add(body,face);
  const f=fwd(GENRE_YAW.lead),right=new THREE.Vector3().crossVectors(f,new THREE.Vector3(0,1,0)).normalize();
  grp.position.copy(f.clone().multiplyScalar(2.0).add(right.multiplyScalar(-0.8))); grp.lookAt(0,0,0); grp.visible=false; scene.add(grp);
  Object.assign(CENTRE,{grp,body,face});
  const tip=document.createElement("div"); tip.className="centre-tip"; tip.id="centreTip"; tip.textContent="Ship's log · tap for your reading list"; document.body.appendChild(tip);
}
function centreRedraw(){ const s=centreStats(),sig=JSON.stringify(s); if(sig===CENTRE.sig) return; CENTRE.sig=sig; CENTRE.stats=s;
  const c=CENTRE.tex.image,g=c.getContext("2d"); g.clearRect(0,0,c.width,c.height); centreDraw(g,c.width,c.height,s); CENTRE.tex.needsUpdate=true; }
{ const _upd=update; update=function(dt){ _upd(dt); try{ if(!CENTRE.grp) return;
    const phone=typeof phoneMQ!=="undefined"&&phoneMQ.matches,a=phone?0:((typeof WL!=="undefined"&&WL.alpha)?WL.alpha.lead:0);
    CENTRE.body.material.opacity=a; CENTRE.face.material.opacity=a; CENTRE.grp.visible=a>.01;
    if(CENTRE.grp.visible&&(CENTRE.chk+=dt)>.8){ CENTRE.chk=0; centreRedraw(); }
  }catch(e){} }; }
function centreHit(e){ if(!CENTRE.grp||!CENTRE.grp.visible||CENTRE.body.material.opacity<.5||!has3D||e.target!==canvasEl) return false;
  const r=canvasEl.getBoundingClientRect(); ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1); ray.setFromCamera(ndc,camera);
  return ray.intersectObjects([CENTRE.body,CENTRE.face],false).length>0; }
function centreOpen(){ try{ renderMyList(); openDrawer(listDrawer); }catch(e){}
  try{ const s=CENTRE.stats||centreStats(); if(typeof holoSay==="function"&&HOLO.mode!=="off"){ const bits=[`You have finished ${s.year===0?"no books":s.year===1?"one book":s.year+" books"} so far in ${s.yr}`];
      if(s.reading) bits.push(`and ${s.reading===1?"one is":s.reading+" are"} open`); let line=bits.join(" ")+".";
      if(s.p90.next) line+=` Next on your first 90 days: ${s.p90.next}.`; holoSay(line,{silent:true}); } }catch(e){} }
window.addEventListener("pointerdown",e=>{ CENTRE.down=centreHit(e); if(CENTRE.down){ e.stopPropagation(); e.preventDefault(); } },true);
window.addEventListener("pointerup",e=>{ if(CENTRE.down&&e.target===canvasEl) e.stopPropagation(); },true);
window.addEventListener("click",e=>{ if(CENTRE.down){ CENTRE.down=false; e.stopPropagation(); centreOpen(); } },true);
window.addEventListener("pointermove",e=>{ const tip=document.getElementById("centreTip"); if(!tip) return;
  if(!e.buttons&&centreHit(e)){ CENTRE.hov=true; canvasEl.style.cursor="pointer"; tip.style.transform=`translate(${e.clientX+14}px,${e.clientY+14}px)`; tip.classList.add("on"); }
  else if(CENTRE.hov){ CENTRE.hov=false; canvasEl.style.cursor=""; tip.classList.remove("on"); } },{passive:true});

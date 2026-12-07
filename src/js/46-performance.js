
/* =====================================================================
   v25 (15 Nov 2026): faster rendering.
   - Books resting on the shelves are drawn as instanced batches per bookcase
     (plain, golden, and face-out covers), with every spine packed into one
     texture per bookcase and every face-out cover into a second one.
   - A book turns back into its own object the moment it is hovered, taken,
     moved, sorted, stirred or glowing, so everything that touches a book
     keeps working on the real object. Its own mesh stays pickable.
   - Static bookcase parts that share a material (frame, shelves, trim, ladder)
     are merged into one mesh per material.
   ===================================================================== */
const ATLAS={on:true,ready:false,layer:5,W:2048,H:1024,slotH:320,pad:4,cW:320,cH:460,cases:{},_m:new THREE.Matrix4(),_s:new THREE.Vector3(),_c:new THREE.Color(),_t:new THREE.Matrix4()};
ray.layers.enable(ATLAS.layer);   // resting books stay pickable for hover and click
function atlasEligible(o){ const b=o.b; return !b.mine&&!b.nb&&(isOwned(b.id)||!ownTouch(b)); }   // part-owned series keep their own look
function atlasSpineW(o){ const w=Math.round(512*o.th/o.h); return o.b.source?Math.max(56,Math.min(192,w)):Math.max(56,Math.min(220,w)); }
function atlasGeo(order){ const box=new THREE.BoxGeometry(1,1,1),ix=box.index.array,out=[]; order.forEach(s=>{ for(let i=0;i<6;i++) out.push(ix[s+i]); }); box.setIndex(out); box.clearGroups(); return box; }
function atlasUV(mat,attr){ mat.onBeforeCompile=sh=>{ sh.vertexShader="attribute vec4 "+attr+";\n"+sh.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n#ifdef USE_INSTANCING\n vUv = "+attr+".xy + vUv * "+attr+".zw;\n#endif"); }; mat.customProgramCacheKey=()=>"atlas-"+attr; return mat; }
function atlasBatch(kind,tex,cap,bs){
  const geoA=atlasGeo([0,6]); geoA.addGroup(0,12,0); const geoB=atlasGeo([24,12,18,30]); geoB.addGroup(0,6,0); geoB.addGroup(6,18,1); geoA.boundingSphere=bs.clone(); geoB.boundingSphere=bs.clone();
  const rect=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4); rect.setUsage(THREE.DynamicDrawUsage); geoB.setAttribute("spineRect",rect);
  const gold=kind==="g";
  const coverMat=gold?new THREE.MeshStandardMaterial({color:lin("#d9ac45"),metalness:.5,roughness:.3,emissive:lin("#5a3a08"),emissiveIntensity:.5}):new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6});
  const spineMat=atlasUV(gold?new THREE.MeshStandardMaterial({map:tex,metalness:.35,roughness:.28,emissive:lin("#ffcf6b"),emissiveMap:tex,emissiveIntensity:.32}):new THREE.MeshStandardMaterial({map:tex,roughness:.5}),"spineRect");
  const A=new THREE.InstancedMesh(geoA,[coverMat],cap),B=new THREE.InstancedMesh(geoB,[spineMat,gold?goldPageMat:pageMat],cap);
  if(!gold) A.setColorAt(0,ATLAS._c.set(0xffffff));
  [A,B].forEach(m=>{ m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count=0; scene.add(m); });
  return {A,B,rect,cap,ids:new Array(cap).fill(null),n:0,mch:false,ich:false,gold}; }
function atlasMergeLeaves(N,skip){
  const groups=new Map();
  N.children.forEach(m=>{ if(!m.isMesh||skip.has(m)||m.children.length||Array.isArray(m.material)||!m.visible||m.material.transparent||m.material.visible===false||Object.keys(m.userData).length||m.isInstancedMesh) return;
    const k=m.material; if(!groups.has(k)) groups.set(k,[]); groups.get(k).push(m); });
  groups.forEach((list,mat)=>{ if(list.length<2) return; const pos=[],nor=[],uv=[];
    list.forEach(m=>{ m.updateMatrix(); let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone(); g.applyMatrix4(m.matrix);
      const P=g.attributes.position,Nn=g.attributes.normal,U=g.attributes.uv; for(let i=0;i<P.count;i++){ pos.push(P.getX(i),P.getY(i),P.getZ(i)); if(Nn) nor.push(Nn.getX(i),Nn.getY(i),Nn.getZ(i)); else nor.push(0,1,0); if(U) uv.push(U.getX(i),U.getY(i)); else uv.push(0,0); } g.dispose(); });
    const geo=new THREE.BufferGeometry(); geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3)); geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2)); geo.computeBoundingSphere();
    const mm=new THREE.Mesh(geo,mat); mm.renderOrder=list[0].renderOrder; list.forEach(m=>N.remove(m)); N.add(mm); });
}
function atlasCase(g){
  const c=cases[g]; if(!c) return null;
  const tex=canvasTex(ATLAS.W,ATLAS.H,(x,W,H)=>{ x.fillStyle="#2a1d14"; x.fillRect(0,0,W,H); });
  const ctex=canvasTex(2048,1024,(x,W,H)=>{ x.fillStyle="#2a1d14"; x.fillRect(0,0,W,H); });
  const cap=books3d.filter(o=>o.caseKey===g).length+24;
  const ctr=new THREE.Vector3(); c.grp.getWorldPosition(ctr); ctr.y+=1.6; const bs=new THREE.Sphere(ctr,3.2);
  // face-out covers: a thin front face drawn just over the book's own front cover
  const geoD=atlasGeo([0]); geoD.addGroup(0,6,0); geoD.boundingSphere=bs.clone(); const crect=new THREE.InstancedBufferAttribute(new Float32Array(32*4),4); crect.setUsage(THREE.DynamicDrawUsage); geoD.setAttribute("coverRect",crect);
  const cmat=atlasUV(new THREE.MeshStandardMaterial({map:ctex,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),"coverRect");
  const D=new THREE.InstancedMesh(geoD,[cmat],32); D.instanceMatrix.setUsage(THREE.DynamicDrawUsage); D.count=0; scene.add(D);
  const C={g,tex,ctx:tex.image.getContext("2d"),ctex,cctx:ctex.image.getContext("2d"),bat:{n:atlasBatch("n",tex,cap,bs),g:atlasBatch("g",tex,cap,bs)},D:{mesh:D,rect:crect,cap:32,ids:new Array(32).fill(null),n:0},x:0,row:0,cn:0,dirty:false,cdirty:false};
  ATLAS.cases[g]=C;
  // merge the static frame, shelves, trim and ladder parts that share a material
  try{ const skip=new Set([c.hit]); c.decor.forEach(d=>skip.add(d.mesh)); Object.values(c.sp).forEach(s=>(s.plates||[]).forEach(p=>skip.add(p)));
    atlasMergeLeaves(c.grp,skip); c.ladder.traverse(n=>{ if(n.children&&n.children.length) atlasMergeLeaves(n,skip); }); }catch(e){ console.warn("merge",e); }
  return C; }
function atlasSlot(C,o){ if(o._slot) return o._slot; const sc=ATLAS.slotH/512,w=Math.round(atlasSpineW(o)*sc),p=ATLAS.pad,rowH=ATLAS.slotH+2*p;
  if(C.x+w+2*p>ATLAS.W){ C.row++; C.x=0; } if((C.row+1)*rowH>ATLAS.H) return null;
  const x=C.x+p,y=C.row*rowH+p; C.x+=w+2*p;
  o._slot={x,y,w,h:ATLAS.slotH,r:[x/ATLAS.W,1-(y+ATLAS.slotH)/ATLAS.H,w/ATLAS.W,ATLAS.slotH/ATLAS.H]}; return o._slot; }
function atlasFlush(C,key){ const f=key==="c"?"cdirty":"dirty"; if(C[f]) return; C[f]=true; setTimeout(()=>{ C[f]=false; (key==="c"?C.ctex:C.tex).needsUpdate=true; },250); }
function atlasPaint(o){ const C=ATLAS.cases[o.caseKey]; if(!C) return; const s=atlasSlot(C,o); if(!s){ o._ae=false; return; }
  const m=o.mesh.material,img=m&&m[4]&&m[4].map&&m[4].map.image,x=C.ctx,p=ATLAS.pad;
  if(img){ x.drawImage(img,s.x-p,s.y,s.w+2*p,s.h); x.drawImage(img,s.x,s.y-p,s.w,s.h+2*p); x.drawImage(img,s.x,s.y,s.w,s.h); }   // edge bleed stops neighbours leaking in at low mip levels
  else { x.fillStyle=o.b.col||"#554433"; x.fillRect(s.x-p,s.y-p,s.w+2*p,s.h+2*p); }
  o._cslot=null; atlasFlush(C,"s"); }
function atlasCover(C,o){ if(o._cslot) return o._cslot; const m=o.mesh.material,img=m&&m[0]&&m[0].map&&m[0].map.image; if(!img) return null;
  const i=C.cn; if(i>=12) return null; C.cn++; const col=i%6,row=Math.floor(i/6),p=4,x=col*(ATLAS.cW+2*p)+p,y=row*(ATLAS.cH+2*p)+p;
  C.cctx.drawImage(img,x-p,y-p,ATLAS.cW+2*p,ATLAS.cH+2*p); C.cctx.drawImage(img,x,y,ATLAS.cW,ATLAS.cH); atlasFlush(C,"c");
  o._cslot=[x/2048,1-(y+ATLAS.cH)/1024,ATLAS.cW/2048,ATLAS.cH/1024]; return o._cslot; }
function atlasInit(){ if(ATLAS.ready||!has3D||!scene||!cases.ai||!pageMat||!goldPageMat) return; GENRES.forEach(atlasCase);
  books3d.forEach(o=>{ o._ae=atlasEligible(o); if(o._ae) atlasPaint(o); }); ATLAS.ready=true; }
{ const _abl=applyBookLook; applyBookLook=function(o){ _abl(o); try{ o._ae=atlasEligible(o); if(ATLAS.ready&&o._ae) atlasPaint(o); }catch(e){ o._ae=false; } }; }
{ const _ec2=ensureCover; ensureCover=function(o){ const was=o.cover; _ec2(o); if(!was) o._cslot=null; }; }
function atlasPut(Bt,i,o,e){ const a=Bt.A.instanceMatrix.array,b=Bt.B.instanceMatrix.array,off=i*16;
  for(let j=0;j<16;j++){ if(a[off+j]!==e[j]){ a[off+j]=e[j]; b[off+j]=e[j]; Bt.mch=true; } }
  if(Bt.ids[i]!==o){ Bt.ids[i]=o; if(!Bt.gold) Bt.A.setColorAt(i,ATLAS._c.copy(lin(o.b.col||"#554433"))); Bt.rect.array.set(o._slot.r,i*4); Bt.ich=true; } }
function atlasFrame(){
  if(!ATLAS.ready){ atlasInit(); if(!ATLAS.ready) return; }
  const allow=ATLAS.on&&!GLOW.on,L=ATLAS.layer,mk=1<<L,_m=ATLAS._m,_s=ATLAS._s,cs=ATLAS.cases;
  for(const g in cs){ const C=cs[g]; for(const k in C.bat){ const Bt=C.bat[k]; Bt.n=0; Bt.mch=false; Bt.ich=false; } C.D.n=0; C.D.mch=false; C.D.ich=false; }
  for(let k=0;k<books3d.length;k++){ const o=books3d[k],C=cs[o.caseKey]; let inst=false;
    if(allow&&C&&o._ae&&o._slot&&!o.hidden&&o.mesh.visible&&o.home&&o!==hovered&&o!==activeBook&&!o.moving&&!o.hv&&!o.gl&&o.mesh.parent===scene){
      const gold=isOwned(o.b.id),Bt=C.bat[gold?"g":"n"],face=o.slot==="F";
      let cs2=null; if(face&&!gold&&o.cover) cs2=atlasCover(C,o);
      if(Bt.n<Bt.cap&&(!face||(cs2&&C.D.n<C.D.cap))){ inst=true; const sc=o.mesh.scale; _m.compose(o.mesh.position,o.mesh.quaternion,_s.set(o.th*sc.x,o.h*sc.y,o.d*sc.z)); const e=_m.elements;
        atlasPut(Bt,Bt.n++,o,e);
        if(face){ const Dd=C.D,i=Dd.n++,a=Dd.mesh.instanceMatrix.array,off=i*16; for(let j=0;j<16;j++){ if(a[off+j]!==e[j]){ a[off+j]=e[j]; Dd.mch=true; } } if(Dd.ids[i]!==o||Dd.r!==cs2){ Dd.ids[i]=o; Dd.rect.array.set(cs2,i*4); Dd.ich=true; } } } }
    if(inst){ if(o.mesh.layers.mask!==mk) o.mesh.layers.set(L); } else if(o.mesh.layers.mask===mk) o.mesh.layers.set(0); }
  for(const g in cs){ const C=cs[g];
    for(const k in C.bat){ const Bt=C.bat[k]; if(Bt.A.count!==Bt.n){ Bt.A.count=Bt.B.count=Bt.n; Bt.mch=true; } if(Bt.mch){ Bt.A.instanceMatrix.needsUpdate=true; Bt.B.instanceMatrix.needsUpdate=true; } if(Bt.ich){ if(Bt.A.instanceColor) Bt.A.instanceColor.needsUpdate=true; Bt.rect.needsUpdate=true; } }
    const Dd=C.D; if(Dd.mesh.count!==Dd.n){ Dd.mesh.count=Dd.n; Dd.mch=true; } if(Dd.mch) Dd.mesh.instanceMatrix.needsUpdate=true; if(Dd.ich) Dd.rect.needsUpdate=true; } }
{ const _upd=update; update=function(dt){ _upd(dt); try{ atlasFrame(); }catch(e){ console.warn("atlas",e); ATLAS.on=false; books3d.forEach(o=>o.mesh.layers.set(0)); } }; }

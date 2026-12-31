/* v54: The Constellation (books-only proof of concept). Your whole Reading Room as a galaxy of light.
   Stars cluster by shared theme, golden books burn gold, new arrivals flare, threads link related books.
   Drag to drift, pinch or scroll to zoom, tap a star and it gathers into its cover. */

const CONST={open:false};
/* v66: the Constellation in every room. Each room has its own moods and verbs. Its groups are in 03c-groups-data.js, one arm per bookcase. */
const CX=(()=>{ const V={books:{ing:"reading",Ing:"Reading",start:"Start reading",more:"Read more",noun:"book",nouns:"books",who:"author",moods:["playful","gripping","thoughtful","challenging","inspiring","practical"],lens:["one sitting","a week","a project"],lenLab:"Length",arms:["SCI-FI","AI","LEADERSHIP","SCIENCE"]},
  music:{ing:"listening",Ing:"Listening",start:"Start listening",more:"Album notes",noun:"album",nouns:"albums",who:"artist",moods:["calm","uplifting","energetic","melancholy","epic","intimate"],lens:["a few tracks","an album","a deep dive"],lenLab:"Time",arms:["FOCUS","ANTHEMS","WORLD","CELTIC"],chips:["Focus","Anthems","World","Celtic"]},
  screen:{ing:"watching",Ing:"Watching",start:"Start watching",more:"Details",noun:"title",nouns:"films and series",who:"maker",moods:["gripping","thoughtful","uplifting","dark","playful","awe"],lens:["a film night","a weekend","a long series"],lenLab:"Time",arms:["FILMS","SERIES","DOCUMENTARIES","NEW FORMS"],chips:["Films","Series","Docs","New forms"]},
  games:{ing:"playing",Ing:"Playing",start:"Start playing",more:"Details",noun:"game",nouns:"games",who:"studio",moods:["relaxing","tense","thoughtful","thrilling","playful","epic"],lens:["short sessions","a weekend","a long campaign"],lenLab:"Time",arms:["STRATEGY","STORY","UNWIND","NEW FORMS"],chips:["Strategy","Story","Unwind","New forms"]}}[DIM]||{};
  const T=GROUPS_DATA[DIM],ORDER=DIM==="books"?["sf","ai","lead","sci"]:GENRES,CHART={}; if(!T) return {V,ok:false,SYS:[],TAGS:{},CHART,armOf:()=>0,armCol:[],viewKey:"rotunda-view-"+DIM};
  T.systems.forEach(x=>CHART[x.key]=x.chart);
  return {V,SYS:T.systems,TAGS:T.tags,CHART,armOf:k=>Math.max(0,ORDER.indexOf((T.systems.find(y=>y.key===k)||{}).arm)),armCol:ORDER.map(g=>(WINGS[g]&&WINGS[g].color)||"#ffffff"),viewKey:DIM==="books"?"reading-room-view":"rotunda-view-"+DIM,ok:true}; })();
const CONST_THEMES=CX.SYS.map(x=>[x.name,null,x]);
/* The item's group, then related ones, as places in CX.SYS (REQ-242, REQ-243). */
const constThemes=b=>groupKeys(b).map(k=>CX.SYS.findIndex(x=>x.key===k)).filter(i=>i>=0);
function constOpen(view){ if(CONST.open||!CX.ok||!has3D) return; try{ placeClose(); }catch(e){} CONST.open=true; window.__constOpen=true; document.body.classList.add("const-open"); store.set(CX.viewKey,"galaxy");
  const SECT=DIM==="books"?[["all","All"],["ai","AI"],["sf","Sci-Fi"],["sci","Science"],["lead","Leadership"]]:[["all","All"]].concat(GENRES.map((g,i)=>[g,CX.V.chips[i]]));
  const el=document.createElement("div"); el.id="constel";
  el.innerHTML=`<canvas aria-hidden="true"></canvas><div class="cst-scrim" aria-hidden="true"></div><svg class="cst-chart" aria-hidden="true"></svg><div class="cst-titles"></div><div class="cst-rail" role="group" aria-label="Star systems in view"></div>
  <div class="cst-top"><span class="cst-kick">THE CONSTELLATION</span><button type="button" class="cst-room" title="Back to ${ROOMS[DIM].name}">▦ Room</button><button type="button" class="cst-x" aria-label="Close the Constellation">×</button></div>
  <div class="cst-bar"><div class="cst-find"><input type="search" class="cst-q" placeholder="⌖  Find a star — title or ${CX.V.who}" aria-label="Find a ${CX.V.noun} or ${CX.V.who}" autocomplete="off"><div class="cst-res" role="listbox" hidden></div></div>
    <div class="cst-chips" role="group" aria-label="Filters">${SECT.map(([k,l])=>`<button type="button" class="cst-chip${k==="all"?" on":""}" data-sec="${k}" aria-pressed="${k==="all"}">${l}</button>`).join("")}<button type="button" class="cst-chip" data-f="own" aria-pressed="false">★ Yours</button><button type="button" class="cst-chip" data-f="new" aria-pressed="false">New</button><button type="button" class="cst-chip" data-f="reading" aria-pressed="false">${CX.V.Ing}</button><button type="button" class="cst-chip" data-f="list" aria-pressed="false">My list</button><select class="cst-theme" aria-label="Star system"><option value="-1">All systems</option></select><select class="cst-mood-sel" aria-label="Mood or time"><option value="">Any mood or ${CX.V.lenLab.toLowerCase()}</option><optgroup label="Mood">${CX.V.moods.map(x=>`<option>${x}</option>`).join("")}</optgroup><optgroup label="${CX.V.lenLab}">${CX.V.lens.map(x=>`<option>${x}</option>`).join("")}</optgroup></select></div>
    <div class="cst-nav"><button type="button" class="cst-back" hidden>‹ Back</button><button type="button" class="cst-fit" title="See the whole galaxy">⤢ Fit</button><span class="cst-count"></span></div></div>
  <div class="cst-hint">Brighter = stronger pick · ring = yours · <span class="h-touch">flick to turn · two fingers to move · twist or pinch</span><span class="h-mouse">drag to turn · right-drag or shift-drag to move · WASD</span> · tap a star</div><div class="cst-card" hidden></div>`;
  document.body.appendChild(el); requestAnimationFrame(()=>el.classList.add("on"));
  const cv=el.querySelector("canvas"),R2=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"}); R2.setPixelRatio(Math.min(devicePixelRatio||1,2)); R2.setSize(innerWidth,innerHeight,false); R2.setClearColor(0x05040a,1);
  const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,400); S.fog=new THREE.FogExp2(0x05040a,.006);
  // one star per book: series collections are left out because their first volumes are already stars
  const items=BOOKS.filter(b=>!b.source&&!b.series&&!b.nb),n=items.length,TH=CONST_THEMES.length,Rad=24;
  const armOf=k=>CX.armOf(k),armIdx={},armN=[0,0,0,0]; CX.SYS.forEach(x=>{ const a=armOf(x.key); armIdx[x.key]=armN[a]++; });
  const centres=CX.SYS.map(x=>{ const a=armOf(x.key),k=armIdx[x.key],m=armN[a],ang=a*Math.PI/2+.35+(k-(m-1)/2)*.42+k*.05,r=13+k*5.5; return new THREE.Vector3(Math.cos(ang)*r,(k%2?1.6:-1.6)+(a-1.5)*.6,Math.sin(ang)*r); });
  const rnd=rngFrom("constellation"),gauss=()=>{ let u=0; for(let i=0;i<3;i++) u+=rnd(); return (u/3-.5)*2; };
  const pos=new Float32Array(n*3),col=new Float32Array(n*3),size=new Float32Array(n),ph=new Float32Array(n),dimA=new Float32Array(n).fill(1),meta=[],themeCount=new Array(TH).fill(0);
  const colourFor=m=>{ const k=new THREE.Color(m.own?"#ffd36e":(WINGS[m.b.w]?WINGS[m.b.w].color:"#ffffff")); if(!m.own) k.lerp(new THREE.Color("#ffffff"),.25); return k; };
  items.forEach((b,i)=>{ const th=constThemes(b); themeCount[th[0]]++; const c=centres[th[0]].clone(); const rr=1.2+rnd()*2.4,aa=rnd()*6.283; c.x+=Math.cos(aa)*rr; c.y+=gauss()*.3; c.z+=Math.sin(aa)*rr; pos.set([c.x,c.y,c.z],i*3);
    const m={b,th,own:isOwned(b.id),fresh:!!b.fresh,p:c.clone(),home:c.clone(),reading:(JR[b.id]||{}).st==="reading"}; meta.push(m); const k=colourFor(m); col.set([k.r,k.g,k.b],i*3); ph[i]=rnd()*6.283; });
  { const rankIn={}; meta.forEach((m,i)=>{ const k=m.th[0]; (rankIn[k]=rankIn[k]||[]).push(i); }); Object.values(rankIn).forEach(list=>list.forEach((i,r)=>{ const f=list.length>1?1-r/(list.length-1):1; size[i]=1.0+f*.9+(meta[i].own?.45:0)+(meta[i].fresh?.2:0); })); }
  // the ${CX.V.nouns} you are ${CX.V.ing} now leave their systems and orbit the Core on its glowing disc
  { const rd=meta.map((m,i)=>i).filter(i=>meta[i].reading); rd.forEach((i,k)=>{ const a=k/Math.max(1,rd.length)*6.283+.4,R=Math.min(6.4,3.4+.9*k); meta[i].p.set(Math.cos(a)*R,0,Math.sin(a)*R); pos.set([meta[i].p.x,0,meta[i].p.z],i*3); size[i]=Math.max(size[i],2.2); }); }
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.BufferAttribute(pos,3)); g.setAttribute("color",new THREE.BufferAttribute(col,3)); g.setAttribute("size",new THREE.BufferAttribute(size,1)); g.setAttribute("ph",new THREE.BufferAttribute(ph,1)); g.setAttribute("dim",new THREE.BufferAttribute(dimA,1)); g.setAttribute("flag",new THREE.BufferAttribute(new Float32Array(n).map((_,i)=>meta[i].own?1:meta[i].fresh?2:0),1)); g.setAttribute("idx",new THREE.BufferAttribute(new Float32Array(n).map((_,i)=>i),1));
  const U={time:{value:0},scale:{value:innerHeight*R2.getPixelRatio()*.5},sel:{value:-1},planet:{value:0}};
  const star=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:"attribute float size;attribute float ph;attribute float idx;attribute float dim;attribute float flag;attribute vec3 color;uniform float time;uniform float scale;uniform float sel;uniform float planet;varying vec3 vC;varying float vT;varying float vF;void main(){vC=color*mix(0.18,1.0,dim);vF=flag;float tw=0.85+0.15*sin(time*1.7+ph);float s=size*mix(0.7,1.0,dim)*(1.0+planet*0.8);if(abs(idx-sel)<0.5)s*=2.0;vec4 mv=modelViewMatrix*vec4(position,1.0);float mn=(flag>0.5&&flag<1.5?7.0:4.5)*mix(0.6,1.0,dim);gl_PointSize=max(mn,s*tw*scale*0.2/-mv.z);vT=tw;gl_Position=projectionMatrix*mv;}",
    fragmentShader:"uniform float time;uniform float planet;varying vec3 vC;varying float vT;varying float vF;void main(){vec2 d=gl_PointCoord-0.5;float r=length(d);float core=smoothstep(0.2,0.0,r);float halo=smoothstep(0.5,0.0,r)*0.45;float spike=0.0;vec3 c=vC;if(vF>0.5&&vF<1.5){halo+=smoothstep(0.03,0.0,abs(r-0.4))*0.9;}if(vF>1.5){c=mix(c,vec3(0.78,0.96,1.0),0.6);}vec3 star=c*(core*2.2+halo*1.3+spike)*vT;if(vF>0.5&&vF<1.5){star+=vec3(1.0,0.83,0.43)*smoothstep(0.03,0.0,abs(r-0.4))*0.9;}if(planet>0.01&&r<0.32){vec3 nn=vec3(d*3.1,sqrt(max(0.0,1.0-9.6*r*r)));float l=max(0.0,dot(nn,normalize(vec3(-0.6,0.5,0.6))));vec3 pl=c*(0.12+l*1.1)+vec3(0.9,0.95,1.0)*pow(1.0-nn.z,3.0)*0.35;star=mix(star,pl,planet);}gl_FragColor=vec4(star,1.0);}"});
  const P=new THREE.Points(g,star); S.add(P);
  { const m=2200,dp=new Float32Array(m*3); for(let i=0;i<m;i++){ const v=new THREE.Vector3(gauss(),gauss()*.5,gauss()).normalize().multiplyScalar(60+rnd()*120); dp.set([v.x,v.y,v.z],i*3); } const dg=new THREE.BufferGeometry(); dg.setAttribute("position",new THREE.BufferAttribute(dp,3)); S.add(new THREE.Points(dg,new THREE.PointsMaterial({color:0x9aa6d8,size:.35,transparent:true,opacity:.55,depthWrite:false}))); }
  const neb=canvasTex(128,128,(x,W,H)=>{ const q=x.createRadialGradient(W/2,H/2,2,W/2,H/2,W/2); q.addColorStop(0,"rgba(255,255,255,.55)"); q.addColorStop(.4,"rgba(255,255,255,.14)"); q.addColorStop(1,"rgba(255,255,255,0)"); x.fillStyle=q; x.fillRect(0,0,W,H); });
  const labels=[],thSel=el.querySelector(".cst-theme");
  CONST_THEMES.forEach((th,i)=>{ if(!themeCount[i]) return; thSel.insertAdjacentHTML("beforeend",`<option value="${i}">${esc(th[0])} (${themeCount[i]})</option>`);
    const ws={}; meta.forEach(m=>{ if(m.th[0]===i) ws[m.b.w]=(ws[m.b.w]||0)+1; }); const w=Object.keys(ws).sort((a,b)=>ws[b]-ws[a])[0];
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:neb,color:new THREE.Color(WINGS[w]?WINGS[w].color:"#8899ff"),transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending})); sp.position.copy(centres[i]); const s=8+Math.sqrt(themeCount[i])*2.6; sp.scale.set(s,s,1); S.add(sp);
    const lt=canvasTex(768,96,(x,W,H)=>{ let fs=40; x.font=`600 ${fs}px ${F_DISPLAY}`; while(x.measureText(th[0]).width>W-30&&fs>22){ fs--; x.font=`600 ${fs}px ${F_DISPLAY}`; } x.textAlign="center"; x.textBaseline="middle"; x.shadowColor="rgba(0,0,0,.9)"; x.shadowBlur=12; x.fillStyle="#f1e2bd"; x.fillText(th[0],W/2,H/2-6); x.font=`600 20px ${F_UI}`; x.fillStyle="rgba(241,226,189,.7)"; x.fillText(themeCount[i]+" books",W/2,H-14); });
    const ls=new THREE.Sprite(new THREE.SpriteMaterial({map:lt,transparent:true,depthWrite:false,opacity:0})); ls.visible=false; ls.position.copy(centres[i]).add(new THREE.Vector3(0,3.2,0)); ls.scale.set(8,1.5,1); ls.userData.th=i; S.add(ls); labels.push(ls); });
  /* v58: the sky as a star chart. Milky Way, a spiral galaxy, system suns, constellation figures, comets and shooting stars. */
  const ARMCOL=CX.armCol,ARMNAME=CX.V.arms,sysArm=CX.SYS.map(x=>armOf(x.key));
  // Milky Way sky, always infinitely far away
  const skyTex=canvasTex(2048,1024,(x,W,H)=>{ x.fillStyle="#04030a"; x.fillRect(0,0,W,H);
    for(let i=0;i<0;i++){ const u=rnd()*W,band=H*.5+Math.sin(u/W*Math.PI*2)*H*.18,v=band+gauss()*H*.07,r=4+rnd()*26,warm=Math.abs(u/W-.5)<.15; const q=x.createRadialGradient(u,v,0,u,v,r); q.addColorStop(0,warm?"rgba(255,220,180,.06)":"rgba(185,196,255,.05)"); q.addColorStop(1,"rgba(0,0,0,0)"); x.fillStyle=q; x.fillRect(u-r,v-r,r*2,r*2); }
    x.globalCompositeOperation="destination-out"; for(let k=0;k<0;k++) for(let i=0;i<140;i++){ const u=rnd()*W,v=H*.5+Math.sin(u/W*Math.PI*2)*H*.18+(k?8:-10)+gauss()*10,r=6+rnd()*14; const q=x.createRadialGradient(u,v,0,u,v,r); q.addColorStop(0,"rgba(0,0,0,.25)"); q.addColorStop(1,"rgba(0,0,0,0)"); x.fillStyle=q; x.fillRect(u-r,v-r,r*2,r*2); }
    x.globalCompositeOperation="source-over"; for(let i=0;i<4000;i++){ const b=rnd(); x.fillStyle=`rgba(255,255,255,${.15+b*.6})`; x.fillRect(rnd()*W,rnd()*H,b>.97?2:1,b>.97?2:1); } });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide,fog:false,depthWrite:false})); sky.rotation.z=.35; sky.renderOrder=-10; S.add(sky);
  // the galaxy disc: a glowing core and four arms through the systems, with dust lanes
  const discTex=canvasTex(1024,1024,(x,W,H)=>{ const toC=(X,Z)=>[(X+40)/80*W,(Z+40)/80*H];
    let q=x.createRadialGradient(W/2,H/2,0,W/2,H/2,W*.18); q.addColorStop(0,"rgba(255,226,176,.55)"); q.addColorStop(1,"rgba(255,226,176,0)"); x.fillStyle=q; x.fillRect(0,0,W,H);
    for(let a=0;a<4;a++){ const col=new THREE.Color(ARMCOL[a]).lerp(new THREE.Color("#ffffff"),.3),cs=`${Math.round(col.r*255)},${Math.round(col.g*255)},${Math.round(col.b*255)}`;
      for(let i=0;i<650;i++){ const t=rnd(),r=4+t*32,ang=a*Math.PI/2+.35+(t-.45)*1.9+gauss()*.16,[cx,cy]=toC(Math.cos(ang)*r,Math.sin(ang)*r),rad=2+rnd()*9; q=x.createRadialGradient(cx,cy,0,cx,cy,rad*1.6); q.addColorStop(0,`rgba(${cs},${.03+rnd()*.05})`); q.addColorStop(1,`rgba(${cs},0)`); x.fillStyle=q; x.fillRect(cx-rad*2,cy-rad*2,rad*4,rad*4); }
      x.globalCompositeOperation="destination-out"; for(let i=0;i<220;i++){ const t=rnd(),r=6+t*28,ang=a*Math.PI/2+.35+(t-.45)*1.9+.12,[cx,cy]=toC(Math.cos(ang)*r,Math.sin(ang)*r),rad=3+rnd()*6; q=x.createRadialGradient(cx,cy,0,cx,cy,rad); q.addColorStop(0,"rgba(0,0,0,.05)"); q.addColorStop(1,"rgba(0,0,0,0)"); x.fillStyle=q; x.fillRect(cx-rad,cy-rad,rad*2,rad*2); } x.globalCompositeOperation="source-over"; } });
  const disc=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshBasicMaterial({map:discTex,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); disc.rotation.x=-Math.PI/2; disc.position.y=-.5; S.add(disc);
  const coreSp=new THREE.Sprite(new THREE.SpriteMaterial({map:neb,color:new THREE.Color("#fff0d0"),transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); coreSp.scale.set(14,14,1); S.add(coreSp);
  // system suns with a corona and an anamorphic streak
  const sunPos=new Float32Array(TH*3),sunCol=new Float32Array(TH*3),sunSize=new Float32Array(TH),sunGold=new Float32Array(TH);
  for(let i=0;i<TH;i++){ const c=centres[i]; sunPos.set([c.x,c.y,c.z],i*3); const ys=meta.filter(m=>m.th[0]===i).map(m=>parseInt(m.b.y,10)).filter(isFinite),yr=ys.length?ys.reduce((a,b)=>a+b,0)/ys.length:2000,t=Math.max(0,Math.min(1,(yr-1960)/62)); const k=t<.5?new THREE.Color("#ffb070").lerp(new THREE.Color("#fff1d6"),t*2):new THREE.Color("#fff1d6").lerp(new THREE.Color("#cfe0ff"),(t-.5)*2); sunCol.set([k.r,k.g,k.b],i*3); sunSize[i]=Math.sqrt(Math.max(1,themeCount[i])); sunGold[i]=meta.some(m=>m.th[0]===i&&m.own)?1:0; }
  const sg=new THREE.BufferGeometry(); sg.setAttribute("position",new THREE.BufferAttribute(sunPos,3)); sg.setAttribute("color",new THREE.BufferAttribute(sunCol,3)); sg.setAttribute("size",new THREE.BufferAttribute(sunSize,1)); sg.setAttribute("gold",new THREE.BufferAttribute(sunGold,1));
  const sunM=new THREE.ShaderMaterial({uniforms:{time:U.time,scale:U.scale},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:"attribute float size;attribute float gold;attribute vec3 color;uniform float scale;varying vec3 vC;varying float vG;void main(){vC=color;vG=gold;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=clamp(size*10.0*scale*0.11/-mv.z,14.0,95.0);gl_Position=projectionMatrix*mv;}",
    fragmentShader:"uniform float time;varying vec3 vC;varying float vG;void main(){vec2 d=gl_PointCoord-0.5;float r=length(d);float a=atan(d.y,d.x);float core=smoothstep(0.09,0.0,r)*3.0;float cor=smoothstep(0.5,0.05,r)*(0.55+0.25*sin(a*7.0+time*0.4)*sin(a*3.0-time*0.3));float streak=(smoothstep(0.012,0.0,abs(d.y))+smoothstep(0.012,0.0,abs(d.x)))*smoothstep(0.32,0.0,r)*0.5;float ring=vG*smoothstep(0.015,0.0,abs(r-0.42))*0.6;vec3 c=mix(vC,vec3(1.0),core*0.6)*(core+cor*0.7+streak)+vec3(1.0,0.83,0.43)*ring;gl_FragColor=vec4(c,1.0);}"});
  const suns=new THREE.Points(sg,sunM); suns.renderOrder=2; S.add(suns);
  // comets: new books trail light away from the core
  { const cp=[],cc=[]; meta.forEach(m=>{ if(!m.fresh) return; if(m.reading) return; const p=m.p,cs=centres[m.th[0]],dir=new THREE.Vector3(p.x-cs.x,0,p.z-cs.z).normalize(); for(let k=-1;k<=1;k++){ const d=dir.clone().applyAxisAngle(new THREE.Vector3(0,1,0),k*.07).multiplyScalar(1.1); cp.push(p.x,p.y,p.z,p.x+d.x,p.y+d.y,p.z+d.z); cc.push(.78,.96,1, 0,0,0); } });
    if(cp.length){ const cg=new THREE.BufferGeometry(); cg.setAttribute("position",new THREE.Float32BufferAttribute(cp,3)); cg.setAttribute("color",new THREE.Float32BufferAttribute(cc,3)); S.add(new THREE.LineSegments(cg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.45,blending:THREE.AdditiveBlending,depthWrite:false}))); } }
  // a shooting star now and then
  const shoot={line:null,t:-1,next:Infinity,a:new THREE.Vector3(),b:new THREE.Vector3()};
  { const sgm=new THREE.BufferGeometry(); sgm.setAttribute("position",new THREE.Float32BufferAttribute([0,0,0,0,0,0],3)); sgm.setAttribute("color",new THREE.Float32BufferAttribute([1,1,1,0,0,0],3)); shoot.line=new THREE.Line(sgm,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); shoot.line.frustumCulled=false; S.add(shoot.line); }
  // constellation figures: the brightest books in each system, joined by a minimum spanning tree
  const FIG=[]; for(let i=0;i<TH;i++){ const mem=meta.map((m,j)=>({m,j})).filter(o=>o.m.th[0]===i).sort((a,b)=>(b.m.own-a.m.own)||(b.m.fresh-a.m.fresh)||(a.j-b.j)).slice(0,6).map(o=>o.j); if(mem.length<2) continue;
    const inT=[mem[0]],edges=[]; while(inT.length<mem.length){ let best=null; inT.forEach(a=>mem.forEach(b=>{ if(inT.includes(b)) return; const d=meta[a].p.distanceTo(meta[b].p); if(!best||d<best.d) best={a,b,d}; })); edges.push([best.a,best.b]); inT.push(best.b); } FIG.push({i,edges,stars:mem}); }
  /* v59: The Core. A quiet supermassive black hole: a dark shadow, a thin photon ring, and a warm accretion disc that is brighter
     on the side turning towards you. The ${CX.V.nouns} you are ${CX.V.ing} now orbit on that disc. */
  const coreG=new THREE.Group(); S.add(coreG);
  /* v61: the disc is a shader. Gas streaks shear as they orbit (inner gas laps the outer), the side coming towards you is brighter
     and bluer (Doppler beaming, fixed to your view, not to the gas), a rare hot spot circles the inner edge, and flares brighten it. */
  const DU={uT:{value:0},camP:{value:new THREE.Vector3()},fl:{value:0},flC:{value:new THREE.Color(1,1,1)},op:{value:1},hsA:{value:0},hsI:{value:0}};
  const accr=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.ShaderMaterial({uniforms:DU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:"varying vec2 vP;varying vec3 vW;void main(){vP=position.xy;vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:"uniform float uT;uniform vec3 camP;uniform float fl;uniform vec3 flC;uniform float op;uniform float hsA;uniform float hsI;varying vec2 vP;varying vec3 vW;\
      float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}\
      float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\
      float streak(float r,float th){vec3 q=vec3(r*2.6,cos(th)*2.2,sin(th)*2.2);return .65*n3(q)+.35*n3(q*2.3+7.1);}\
      void main(){ float r=length(vP); if(r>7.||r<1.9) discard; float th=atan(vP.y,vP.x); float om=.07*min(5.,pow(7./r,1.5));\
        float T=36.,t1=mod(uT,T),t2=mod(uT+T*.5,T),w=abs(1.-2.*t1/T);\
        float n=mix(streak(r,th-om*t1),streak(r,th-om*t2),w);\
        float rin=2.1; float I=smoothstep(1.95,rin+.35,r)*pow(rin/max(r,rin),1.7)*smoothstep(7.,5.,r);\
        I*=.72+.6*n;\
        vec3 P=vec3(vW.x,0.,vW.z); vec3 v=normalize(vec3(P.z,0.,-P.x)); float mu=dot(v,normalize(camP-vW)); float D=pow(1.+.42*mu,3.);\
        float tin=clamp((r-rin)/4.5,0.,1.); vec3 col=mix(vec3(1.,.93,.80),vec3(1.,.62,.32),tin);\
        col=mix(col,col*vec3(.86,.94,1.12),max(mu,0.)*.6); col=mix(col,col*vec3(1.08,.82,.66),max(-mu,0.)*.6);\
        vec2 hs=vec2(cos(hsA),sin(hsA))*2.6; float hsp=hsI*exp(-dot(vP-hs,vP-hs)*3.);\
        vec3 c=col*I*D*.62+vec3(1.,.9,.75)*hsp*D*.9; c*=1.+fl*1.1; c=mix(c,c*flC,fl*.5);\
        gl_FragColor=vec4(c*op,1.); }"}));
  accr.rotation.x=-Math.PI/2; coreG.add(accr);
  const shadowT=canvasTex(128,128,(x,W,H)=>{ const q=x.createRadialGradient(W/2,H/2,0,W/2,H/2,W/2); q.addColorStop(0,"rgba(0,0,0,1)"); q.addColorStop(.6,"rgba(0,0,0,1)"); q.addColorStop(.66,"rgba(0,0,0,0)"); x.fillStyle=q; x.fillRect(0,0,W,H); });
  const shadow=new THREE.Sprite(new THREE.SpriteMaterial({map:shadowT,transparent:true,depthWrite:false,fog:false})); shadow.scale.set(3.6,3.6,1); shadow.renderOrder=3; coreG.add(shadow);
  const ringT=canvasTex(128,128,(x,W,H)=>{ x.strokeStyle="rgba(255,214,140,.95)"; x.lineWidth=3; x.shadowColor="#ffc870"; x.shadowBlur=10; x.beginPath(); x.arc(W/2,H/2,W*.3,0,7); x.stroke(); });
  const photon=new THREE.Sprite(new THREE.SpriteMaterial({map:ringT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); photon.scale.set(3.8,3.8,1); photon.renderOrder=4; coreG.add(photon);
  /* v60: an occasional flare (a brief brightening of the disc and a soft glow), and gravitational lensing: a small patch around
     the shadow that bends the starry sky behind it, so the background stars smear into an Einstein ring as you zoom in. */
  const glowT=canvasTex(256,256,(x,W,H)=>{ const q=x.createRadialGradient(W/2,H/2,0,W/2,H/2,W/2); q.addColorStop(0,"rgba(255,226,170,.9)"); q.addColorStop(.25,"rgba(255,190,120,.35)"); q.addColorStop(1,"rgba(255,160,90,0)"); x.fillStyle=q; x.fillRect(0,0,W,H); });
  const flareGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); flareGlow.scale.set(18,18,1); flareGlow.renderOrder=2; coreG.add(flareGlow);
  const FL={t:-1,dur:1.6,amp:1,warm:true}, HS={t:-1,next:performance.now()+15000+Math.random()*15000,a:0}, LIVE={k:0,lastIn:performance.now(),T:0,last:0};
  const flWarm=new THREE.Color(1,.86,.62),flCyan=new THREE.Color(.55,.95,1.15);
  function coreFlare(kind){ const big=kind==="done",cur=kind==="curator"; if(FL.t>=0&&FL.t<.6) return; FL.t=0; FL.dur=reduce?.3:big?2.4:1.6; FL.amp=cur?.3:big?1.4:1; FL.warm=!cur; DU.flC.value.copy(cur?flCyan:flWarm); flareGlow.material.color.copy(cur?flCyan:flWarm); O.dirty=true; }
  ["pointerdown","wheel","keydown","touchstart"].forEach(ev=>el.addEventListener(ev,()=>{ LIVE.lastIn=performance.now(); },{passive:true,capture:true}));
  const LU={sky:{value:skyTex},skyInv:{value:new THREE.Matrix3()},camP:{value:new THREE.Vector3()},A:{value:0},R:{value:6},bE:{value:1.65},drift:{value:0}};
  const lens=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:LU,depthWrite:false,depthTest:false,transparent:true,
    vertexShader:"varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:"uniform sampler2D sky;uniform mat3 skyInv;uniform vec3 camP;uniform float A;uniform float R;uniform float bE;uniform float drift;varying vec3 vW;\
      void main(){ float b=length(vW); if(b>R) discard; vec3 r=normalize(vW-camP); vec3 bh=vW/max(b,1e-4); float fade=smoothstep(R,R*.55,b);\
        vec3 d=normalize(r-bh*(A/max(b,.05))*fade); float ca=cos(drift*fade),sa=sin(drift*fade); d=vec3(ca*d.x+sa*d.z,d.y,-sa*d.x+ca*d.z); d=skyInv*d; float th=acos(clamp(d.y,-1.,1.)); float ph=atan(d.z,-d.x); if(ph<0.) ph+=6.2831853;\
        vec3 c=texture2D(sky,vec2(ph/6.2831853,1.-th/3.1415927)).rgb; float x=(b-bE)/(.28*bE); c*=1.+1.4*exp(-x*x)*fade; gl_FragColor=vec4(c,smoothstep(R,R*.8,b)); }"}));
  lens.renderOrder=-9; lens.frustumCulled=false; lens.visible=false; S.add(lens);
  const PERF2={ema:1,n:0,lensOff:false,dprCut:false};
  const readingIx=meta.map((m,i)=>i).filter(i=>meta[i].reading);

  /* the other rooms as distant galaxies; tap one to travel there */
  const farTex=(c)=>canvasTex(256,256,(x,W,H)=>{ const r0=rngFrom("far"+c); let q=x.createRadialGradient(W/2,H/2,0,W/2,H/2,W*.2); q.addColorStop(0,"rgba(255,240,210,.9)"); q.addColorStop(1,"rgba(255,240,210,0)"); x.fillStyle=q; x.fillRect(0,0,W,H);
    for(let a=0;a<2;a++) for(let i=0;i<260;i++){ const t=r0(),r=8+t*100,ang=a*Math.PI+t*3.2+(r0()-.5)*.35,px=W/2+Math.cos(ang)*r,py=H/2+Math.sin(ang)*r*.55,rad=2+r0()*6; q=x.createRadialGradient(px,py,0,px,py,rad); q.addColorStop(0,c); q.addColorStop(1,"rgba(0,0,0,0)"); x.globalAlpha=.25; x.fillStyle=q; x.fillRect(px-rad,py-rad,rad*2,rad*2); } x.globalAlpha=1; });
  const FARP=[new THREE.Vector3(-60,-6,-10),new THREE.Vector3(40,-6,-40),new THREE.Vector3(42,-6,4)],FARC=ROOM_COL;
  const FAR=["books","music","screen","games"].filter(r=>r!==DIM&&ROOMS[r]).slice(0,3).map((r,i)=>[r,FARC[r],FARP[i]]).map(([r,c,p])=>{ const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:farTex(c),transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})); sp.position.copy(p); sp.scale.set(14,14,1); S.add(sp); return {r,p}; });
  const idx={}; meta.forEach((m,i)=>idx[m.b.id]=i);
  const hiG=new THREE.BufferGeometry(); hiG.setAttribute("position",new THREE.Float32BufferAttribute([],3)); const hiL=new THREE.LineSegments(hiG,new THREE.LineBasicMaterial({color:0xffe2a0,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false})); S.add(hiL);
  const GN=160,gp=new Float32Array(GN*3),gg=new THREE.BufferGeometry(); gg.setAttribute("position",new THREE.BufferAttribute(gp,3)); const gm=new THREE.PointsMaterial({color:0xffe6b0,size:.25,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}); const G=new THREE.Points(gg,gm); G.frustumCulled=false; S.add(G);
  const FITD=()=>Math.min(100,66*Math.max(1,.95/(innerWidth/innerHeight))); const O={yaw:.4,pitch:.95,dist:95,tDist:FITD(),target:new THREE.Vector3(),tTarget:new THREE.Vector3(),vy:0,vp:0,gather:null,dirty:true,still:0,lastDraw:0};
  if(view){ ["yaw","pitch","dist","tDist"].forEach(k=>O[k]=view[k]); O.target.copy(view.target); O.tTarget.copy(view.tTarget); } CONST.view=()=>O;
  const VEL={vy:0,vp:0,t:0},TW={a:0,my:0,mx:0},PAN={x:0,z:0,vx:0,vz:0,t:0,mouse:false};
  /* v65: move across the galaxy. Screen movement becomes movement over the galactic plane, whichever way you are facing. */
  function panBy(dx,dy){ const sc=O.dist*1.04/Math.max(320,innerHeight),sy=sc/Math.max(.45,Math.sin(Math.abs(O.pitch))),cy=Math.cos(O.yaw),sn=Math.sin(O.yaw);
    const mx=-dx*sc*cy-dy*sy*sn, mz=dx*sc*sn-dy*sy*cy; moveTarget(mx,mz); return [mx,mz]; }
  function moveTarget(mx,mz){ const t=O.tTarget; t.x+=mx; t.z+=mz; const r=Math.hypot(t.x,t.z); if(r>62){ t.x*=62/r; t.z*=62/r; } O.target.x+=mx; O.target.z+=mz; O.dirty=true; }
  const pts=new Map(); let down=null,pinch0=0,dist0=0,wasPinch=false,lastTap={t:0,x:0,y:0}; const card=el.querySelector(".cst-card"),reduce=reduceMotion,trail=[];
  const F={sec:"all",own:false,new:false,list:false,th:-1,q:"",mood:""},titles=el.querySelector(".cst-titles"),tpool=[];
  for(let i=0;i<16;i++){ const d=document.createElement("span"); d.className="cst-tl"; d.hidden=true; titles.appendChild(d); tpool.push(d); }
  const coreEl=document.createElement("button"); coreEl.type="button"; coreEl.className="cst-sys cst-core"; coreEl.innerHTML=`<b>The Core</b><small>${readingIx.length?readingIx.length+" "+CX.V.ing+" now":"nothing in orbit · pick a star"}</small>`; coreEl.setAttribute("aria-label",`The Core: ${readingIx.length} ${CX.V.nouns} you are ${CX.V.ing} now`); coreEl.onclick=()=>{ closeCard(); O.tTarget.set(0,0,0); O.tDist=16; wake(); }; titles.appendChild(coreEl);
  const farEls=FAR.map(f=>{ const b=document.createElement("button"); b.type="button"; b.className="cst-far"; b.textContent=(ROOMS[f.r].name||f.r).toUpperCase(); b.title="Travel to "+ROOMS[f.r].name; b.onclick=()=>{ constClose(); setTimeout(()=>goRoom(f.r),350); }; titles.appendChild(b); return b; });
  const sysEls=CONST_THEMES.map((th,i)=>{ if(!themeCount[i]) return null; const b=document.createElement("button"); b.type="button"; b.className="cst-sys"; const key=th[2]&&th[2].key,chart=CX.CHART[key]||th[0],gold=meta.filter(m=>m.th[0]===i&&m.own).length; b.innerHTML=`<b>${esc(chart)}</b><small>${themeCount[i]} ✦${gold?` · ${gold} ★`:""}</small><i class="cst-num">${i+1}</i>`; b.setAttribute("aria-label",th[0]+", "+themeCount[i]+" "+CX.V.nouns); b.title=th[0]+(th[2]&&th[2].blurb?" — "+th[2].blurb:""); b.dataset.i=i; b.onclick=()=>{ closeCard(); O.tTarget.copy(centres[i]); O.tDist=20; wake(); }; titles.appendChild(b); return b; });
  const wake=()=>{ O.dirty=true; O.still=0; };
  /* filters and search */
  const qn=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
  function matches(m){ if(F.sec!=="all"&&m.b.w!==F.sec) return false; if(F.own&&!m.own) return false; if(F.new&&!m.fresh) return false; if(F.list&&!myList.includes(m.b.id)) return false; if(F.reading&&!m.reading) return false; if(F.th>=0&&m.th[0]!==F.th) return false; if(F.mood){ const T=CX.TAGS[m.b.id]; if(!T||(T.mood!==F.mood&&T.commit!==F.mood)) return false; }
    if(F.q){ const h=qn(m.b.t+" "+(m.b.a||"")+" "+(m.b.tags||[]).join(" ")+" "+CX.SYS[m.th[0]].name); if(!F.q.split(/\s+/).every(w=>h.includes(w))) return false; } return true; }
  function applyFilter(){ let c=0; meta.forEach((m,i)=>{ const ok=matches(m); dimA[i]=ok?1:0; if(ok) c++; }); g.attributes.dim.needsUpdate=true;
    const any=F.sec!=="all"||F.own||F.new||F.list||F.reading||F.th>=0||F.q||F.mood; const ow=meta.filter((m,i)=>dimA[i]&&m.own).length,nw=meta.filter((m,i)=>dimA[i]&&m.fresh).length; el.querySelector(".cst-count").textContent=`${any?c+" / ":""}${n} ✦ · ${ow} ★ · ${nw} NEW · ${readingIx.length} IN ORBIT`;
    labels.forEach(l=>{ l.userData.lit=!any||meta.some((m,i)=>dimA[i]&&m.th[0]===l.userData.th); }); wake(); }
  el.querySelectorAll(".cst-chip").forEach(b=>b.onclick=()=>{ if(b.dataset.sec){ F.sec=b.dataset.sec; el.querySelectorAll("[data-sec]").forEach(x=>{ x.classList.toggle("on",x===b); x.setAttribute("aria-pressed",String(x===b)); }); }
    else { F[b.dataset.f]=!F[b.dataset.f]; b.classList.toggle("on",F[b.dataset.f]); b.setAttribute("aria-pressed",String(F[b.dataset.f])); } applyFilter(); });
  el.querySelector(".cst-mood-sel").onchange=e=>{ F.mood=e.target.value; applyFilter(); };
  thSel.onchange=()=>{ F.th=+thSel.value; applyFilter(); if(F.th>=0){ O.tTarget.copy(centres[F.th]); O.tDist=26; wake(); } };
  const qi=el.querySelector(".cst-q"),res=el.querySelector(".cst-res");
  qi.addEventListener("input",()=>{ F.q=qn(qi.value.trim()); applyFilter(); const hits=F.q?meta.map((m,i)=>i).filter(i=>dimA[i]).slice(0,7):[];
    res.innerHTML=hits.map(i=>`<button type="button" role="option" data-cst="${i}">${meta[i].own?"★ ":""}<b>${esc(meta[i].b.st||meta[i].b.t)}</b> <span>${esc(meta[i].b.a||"")}</span></button>`).join(""); res.hidden=!hits.length; });
  qi.addEventListener("keydown",e=>{ if(e.key==="Enter"){ const f=res.querySelector("[data-cst]"); if(f) f.click(); } if(e.key==="Escape"){ e.stopPropagation(); qi.value=""; qi.dispatchEvent(new Event("input")); qi.blur(); } });
  res.addEventListener("click",e=>{ const b=e.target.closest("[data-cst]"); if(!b) return; res.hidden=true; qi.blur(); select(+b.dataset.cst); });
  /* selection, trail and the card */
  function nearest(i,k){ const me=meta[i],likes=new Set(me.b.like||[]),seen=new Set([String(me.b.st||me.b.t).toLowerCase()]);
    return meta.map((m,j)=>{ if(j===i) return {j,d:1e9}; const shared=m.th.filter(t=>me.th.includes(t)).length+(m.th[0]===me.th[0]?2:0),linked=likes.has(m.b.id)||(m.b.like||[]).includes(me.b.id),Tm=CX.TAGS[m.b.id],Te=CX.TAGS[me.b.id],sameMood=Tm&&Te&&Tm.mood===Te.mood;
      return {j,d:m.p.distanceTo(me.p)-shared*5-(linked?14:0)-(sameMood?3:0),why:linked?"recommended together":shared?"shared theme":"nearby"}; }).sort((a,b)=>a.d-b.d).filter(o=>{ const t=String(meta[o.j].b.st||meta[o.j].b.t).toLowerCase(); if(seen.has(t)) return false; seen.add(t); return true; }).slice(0,k); }
  function select(i,fromTrail){ if(!fromTrail&&U.sel.value>=0&&U.sel.value!==i) trail.push(U.sel.value); el.querySelector(".cst-back").hidden=!trail.length&&U.sel.value<0&&false;
    U.sel.value=i; const m=meta[i]; O.tTarget.copy(m.p); O.tDist=11;
    const near=nearest(i,5),seg=[]; near.forEach(o=>seg.push(...pos.slice(i*3,i*3+3),...pos.slice(o.j*3,o.j*3+3))); hiG.setAttribute("position",new THREE.Float32BufferAttribute(seg,3));
    for(let q=0;q<GN;q++){ const v=new THREE.Vector3(gauss(),gauss(),gauss()).normalize().multiplyScalar(4+rnd()*8).add(m.p); gp.set([v.x,v.y,v.z],q*3); } gg.attributes.position.needsUpdate=true; O.gather={i,t:0,from:gp.slice()};
    card.hidden=true; el.querySelector(".cst-back").hidden=false; wake(); setTimeout(()=>{ if(U.sel.value===i) showCard(i,near); },reduce?0:650); }
  function coverURL(b){ try{ const o=books3d.find(x=>x.b.id===b.id); if(!o) return ""; const t=coverTexture(o),c=t.image; const u=c.toDataURL?c.toDataURL("image/jpeg",.85):""; t.dispose(); return u; }catch(e){ return ""; } }
  /* Screening Room: "Start watching" marks the title Watching and opens it on your service (its app, on a phone or tablet).
     A real link, not a script, so phones and pop-up blockers treat it as the tap that opens the service. */
  function svcTip(w){ return w.how==="title"?`Opens it on ${w.svc}`:w.how==="search"?`Searches ${w.svc} for it`:`Opens ${w.svc}; its page for this title is not known`; }
  function startBtn(b){ const w=DIM==="screen"&&typeof startWatchLink==="function"?startWatchLink(b):null;
    return w?`<a class="tool-btn cst-primary cst-watch" data-start="1" data-svc="${esc(w.svc)}" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer" title="${esc(svcTip(w))}">▶ ${CX.V.start} on ${esc(w.svc)}</a>`
      :`<button type="button" class="tool-btn" data-start="1">◎ ${CX.V.start}</button>`; }
  function watchBtn(b){ const w=DIM==="screen"&&typeof startWatchLink==="function"?startWatchLink(b):null;
    return w?`<a class="tool-btn cst-watch" data-watch="1" data-svc="${esc(w.svc)}" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer" title="${esc(svcTip(w))}">▶ Watch on ${esc(w.svc)}</a>`:""; }
  function showCard(i,near){ const m=meta[i],b=m.b,img=coverURL(b),onList=myList.includes(b.id);
    const cat=`${esc((CX.CHART[(CONST_THEMES[m.th[0]][2]||{}).key]||"").toUpperCase())} · ${String(i+1).padStart(3,"0")}${m.own?" · ★ YOURS":""}${m.fresh?" · NEW":""}`; card.innerHTML=`<span class="cst-cat">${cat}</span><div class="cst-cv">${img?`<img src="${img}" alt="">`:`<div class="cst-cvph" style="--c:${WINGS[b.w]?WINGS[b.w].color:"#888"}">${esc(b.st||b.t)}</div>`}</div><div class="cst-meta"><span class="cst-th">${esc(CONST_THEMES[m.th[0]][0])}${m.th.length>1?` <span class="cst-also">· also ${m.th.slice(1).map(t=>esc(CONST_THEMES[t][0])).join(", ")}</span>`:""}</span>${CX.TAGS[b.id]?`<span class="cst-mood">${[CX.TAGS[b.id].mood,CX.TAGS[b.id].commit,CX.TAGS[b.id].kind].filter(Boolean).map(esc).join(" · ")}</span>`:""}<h3>${esc(b.t)}${m.own?' <span class="cst-gold">★ yours</span>':""}${m.fresh?' <span class="cst-new">new</span>':""}</h3><p class="cst-a">${esc(b.a||"")}${b.y?" · "+esc(String(b.y)):""}</p><p>${esc(b.hook||b.why||"")}</p>
      <div class="cst-acts">${m.reading?`<button type="button" class="tool-btn cst-primary" data-read="1">${DIM==="music"?"Album notes":"▶ Resume"}</button>${DIM==="music"?albumPlayLinks(b,"tool-btn cst-play"):watchBtn(b)}<button type="button" class="tool-btn" data-done="1">✓ Finished</button>`:`${DIM==="music"?albumPlayLinks(b,"tool-btn cst-play")+`<button type="button" class="tool-btn" data-read="1">${CX.V.more}</button>`:`<button type="button" class="tool-btn cst-primary" data-read="1">${CX.V.more}</button>`}${startBtn(b)}`}<button type="button" class="tool-btn" data-list="1" aria-pressed="${onList}">${onList?"✓ On my list":"＋ My list"}</button><button type="button" class="tool-btn" data-own="1" aria-pressed="${m.own}">${m.own?"★ Yours":"☆ Mark as mine"}</button><button type="button" class="tool-btn" data-go="1" title="Fly to it on its shelf in the Reading Room">On the shelf</button></div>
      <p class="cst-nlab">Nearest stars</p><ul>${near.map(o=>`<li><button type="button" data-cst="${o.j}" title="${o.why}">${meta[o.j].own?"★ ":""}${esc(meta[o.j].b.st||meta[o.j].b.t)}</button></li>`).join("")}</ul></div>`;
    card.dataset.i=i; card.hidden=false; card.classList.remove("in"); requestAnimationFrame(()=>card.classList.add("in")); }
  function recolour(i){ const k=colourFor(meta[i]); col.set([k.r,k.g,k.b],i*3); size[i]=meta[i].own?2.6:meta[i].fresh?2.0:1.3; g.attributes.color.needsUpdate=true; g.attributes.size.needsUpdate=true; wake(); }
  function closeCard(){ card.hidden=true; card.classList.remove("in"); U.sel.value=-1; hiG.setAttribute("position",new THREE.Float32BufferAttribute([],3)); O.tDist=Math.max(O.tDist,32); wake(); }
  card.addEventListener("click",e=>{ const i=+card.dataset.i,m=meta[i],b=m.b,t=e.target.closest("button,a[data-start],a[data-watch]"); if(!t||t.dataset.watch) return;
    if(t.dataset.cst) select(+t.dataset.cst);
    else if(t.dataset.read){ try{ showReader(b); }catch(err){ console.warn(err); } }
    else if(t.dataset.done||t.dataset.start){ const start=!!t.dataset.start,go=()=>{ try{ setJourney(b.id,start?{st:"reading",done:""}:{st:"done",done:(JR[b.id]||{}).done||todayISO()}); }catch(err){} };
      /* a precaution: the card may be redrawn when the status changes, so do that just after the browser has taken the link (Chromium follows it either way) */
      if(t.tagName==="A") setTimeout(go,0); else go(); }
    else if(t.dataset.list){ try{ toggleList(b.id); }catch(err){} const on=myList.includes(b.id); t.textContent=on?"✓ On my list":"＋ My list"; t.setAttribute("aria-pressed",String(on)); if(F.list) applyFilter(); }
    else if(t.dataset.own){ m.own=!m.own; try{ setOwned(b.id,m.own); }catch(err){} recolour(i); showCard(i,nearest(i,5)); }
    else if(t.dataset.go){ store.set(CX.viewKey,"room"); constClose(); setTimeout(()=>{ try{ const o=books3d.find(x=>x.b.id===b.id); if(o) goToBook(o); }catch(err){} },450); } });
  const backBtn=el.querySelector(".cst-back"); backBtn.onclick=()=>{ if(trail.length) select(trail.pop(),true); else { closeCard(); backBtn.hidden=true; } };
  el.querySelector(".cst-fit").onclick=()=>{ closeCard(); trail.length=0; backBtn.hidden=true; O.tTarget.set(0,0,0); O.tDist=FITD(); O.pitch=Math.max(O.pitch,.8); wake(); };
  /* picking by on-screen distance: the star nearest your finger, or zoom into a crowd */
  const v3=new THREE.Vector3();
  function pickAtScreen(x,y){ const r=cv.getBoundingClientRect(),cand=[]; for(let i=0;i<n;i++){ if(!dimA[i]) continue; v3.fromArray(pos,i*3).project(C); if(v3.z>1) continue; const sx=(v3.x+1)/2*r.width+r.left,sy=(1-v3.y)/2*r.height+r.top,d=Math.hypot(sx-x,sy-y); if(d<28) cand.push({i,d}); }
    cand.sort((a,b)=>a.d-b.d); if(!cand.length) return null; if(cand.length>2&&O.dist>30&&cand[1].d-cand[0].d<8){ const c=new THREE.Vector3(); cand.slice(0,6).forEach(o=>c.add(v3.fromArray(pos,o.i*3))); c.multiplyScalar(1/Math.min(6,cand.length)); O.tTarget.copy(c); O.tDist=Math.max(14,O.tDist*.45); wake(); return -1; } return cand[0].i; }
  cv.addEventListener("pointerdown",e=>{ cv.setPointerCapture(e.pointerId); pts.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(pts.size===1){ down={x:e.clientX,y:e.clientY,t:performance.now(),caught:Math.abs(O.vy)>.25}; wasPinch=false; } if(pts.size===2){ const [a,b]=[...pts.values()]; pinch0=Math.hypot(a.x-b.x,a.y-b.y); dist0=O.tDist; wasPinch=true; TW.a=Math.atan2(b.y-a.y,b.x-a.x); TW.my=(a.y+b.y)/2; TW.mx=(a.x+b.x)/2; } O.vy=O.vp=0; PAN.x=PAN.z=0; VEL.vy=VEL.vp=0; VEL.t=performance.now(); PAN.vx=PAN.vz=0; PAN.t=VEL.t; PAN.mouse=pts.size===1&&e.pointerType==='mouse'&&(e.button===2||e.button===1||e.shiftKey); res.hidden=true; wake(); });
  cv.addEventListener("pointermove",e=>{ if(!pts.has(e.pointerId)) return; const p0=pts.get(e.pointerId),dx=e.clientX-p0.x,dy=e.clientY-p0.y; pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pts.size===2){ const [a,b]=[...pts.values()]; O.tDist=Math.max(6,Math.min(95,dist0*pinch0/Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))));
      /* twist two fingers to turn the galaxy; slide them up or down together to tilt it */
      const an=Math.atan2(b.y-a.y,b.x-a.x),my=(a.y+b.y)/2; let da=an-TW.a; if(da>Math.PI) da-=2*Math.PI; if(da<-Math.PI) da+=2*Math.PI; O.yaw+=da; const mx=(a.x+b.x)/2,now2=performance.now(),dts2=Math.max(.008,(now2-PAN.t)/1000),[px,pz]=panBy(mx-TW.mx,my-TW.my); PAN.vx+=(px/dts2-PAN.vx)*.5; PAN.vz+=(pz/dts2-PAN.vz)*.5; PAN.t=now2; TW.a=an; TW.my=my; TW.mx=mx; }
    else if(PAN.mouse){ const now2=performance.now(),dts2=Math.max(.008,(now2-PAN.t)/1000),[px,pz]=panBy(dx,dy); PAN.vx+=(px/dts2-PAN.vx)*.5; PAN.vz+=(pz/dts2-PAN.vz)*.5; PAN.t=now2; }
    else if(!PAN.mouse){ const k=Math.min(1.2,O.dist/52)*.0055,now=performance.now(),dts=Math.max(.008,(now-VEL.t)/1000); VEL.t=now; O.yaw-=dx*k; O.pitch=Math.max(-1.2,Math.min(1.2,O.pitch+dy*k*.8));
      const iy=-dx*k/dts,ip=dy*k*.8/dts; VEL.vy+=(iy-VEL.vy)*.5; VEL.vp+=(ip-VEL.vp)*.5; } wake(); });
  const up=e=>{ const wasTwo=pts.size===2; pts.delete(e.pointerId); if(wasTwo||(PAN.mouse&&!pts.size)){ const gap=performance.now()-PAN.t; if(!reduce&&gap<200){ const f=Math.exp(-Math.max(0,gap-40)/110),lim=O.dist*1.5; PAN.x=Math.max(-lim,Math.min(lim,PAN.vx*f)); PAN.z=Math.max(-lim,Math.min(lim,PAN.vz*f)); } PAN.vx=PAN.vz=0; if(PAN.mouse){ PAN.mouse=false; down=null; return; } }
    if(pts.size) return;
    { const gap=performance.now()-VEL.t; if(!reduce&&!wasPinch&&gap<300){ const fade=Math.exp(-Math.max(0,gap-40)/110),c=(v,m)=>Math.max(-m,Math.min(m,v*fade)); O.vy=c(VEL.vy*1.25,5.5); O.vp=c(VEL.vp,2)*.5; wake(); } }
    const tap=down&&!wasPinch&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<8&&performance.now()-down.t<450; const caught=down&&down.caught; down=null; if(!tap||caught) return;
    const now=performance.now(),dbl=now-lastTap.t<320&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<30; lastTap={t:now,x:e.clientX,y:e.clientY}; O.vy=O.vp=0;
    const hit=pickAtScreen(e.clientX,e.clientY); if(hit>=0&&hit!==null) select(hit); else if(hit===null&&dbl){ O.tDist=Math.max(8,O.tDist*.6); wake(); } };
  cv.addEventListener("pointerup",up); cv.addEventListener("contextmenu",e=>e.preventDefault()); cv.addEventListener("pointercancel",e=>{ pts.delete(e.pointerId); down=null; });
  cv.addEventListener("wheel",e=>{ e.preventDefault(); O.tDist=Math.max(6,Math.min(95,O.tDist*Math.exp(e.deltaY*.0015))); wake(); },{passive:false});
  ["gesturestart","gesturechange"].forEach(t=>cv.addEventListener(t,e=>e.preventDefault(),{passive:false}));
  const onArrow=e=>{ if(!CONST.open||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||"")||!readerEl.hidden) return; const K={ArrowLeft:[2.2,0],ArrowRight:[-2.2,0],ArrowUp:[0,-.9],ArrowDown:[0,.9]}[e.key];
    if(K){ e.preventDefault(); O.vy=reduce?0:K[0]; O.vp=reduce?0:K[1]; if(reduce){ O.yaw+=K[0]*.15; O.pitch=Math.max(-1.2,Math.min(1.2,O.pitch+K[1]*.15)); } wake(); }
    else if(/^[wasdWASD]$/.test(e.key)&&!e.metaKey&&!e.ctrlKey){ e.preventDefault(); const k=e.key.toLowerCase(),sp=O.dist*.35,dx=k==="a"?-1:k==="d"?1:0,dy=k==="w"?-1:k==="s"?1:0,cy=Math.cos(O.yaw),sn=Math.sin(O.yaw);
      const vx=(dx*cy+dy*sn)*sp, vz=(-dx*sn+dy*cy)*sp; if(reduce) moveTarget(vx*.25,vz*.25); else { PAN.x=vx; PAN.z=vz; } wake(); }
    else if(e.key==="+"||e.key==="="){ O.tDist=Math.max(6,O.tDist*.8); wake(); } else if(e.key==="-"){ O.tDist=Math.min(95,O.tDist*1.25); wake(); } };
  window.addEventListener("keydown",onArrow);
  const onKey=e=>{ if(e.key!=="Escape") return; if(!readerEl.hidden) return; e.stopPropagation(); if(!card.hidden) closeCard(); else constClose(); }; window.addEventListener("keydown",onKey,true);
  const onResize=()=>{ R2.setSize(innerWidth,innerHeight,false); C.aspect=innerWidth/innerHeight; C.updateProjectionMatrix(); U.scale.value=innerHeight*R2.getPixelRatio()*.5; wake(); }; window.addEventListener("resize",onResize);
  el.querySelector(".cst-x").onclick=()=>constClose(); el.querySelector(".cst-room").onclick=()=>{ store.set(CX.viewKey,"room"); constClose(); };
  /* titles for the stars nearest the middle of the view, and for your golden ones */
  function placeCore(W,H){ v3.set(0,0,0).project(C); const x=(v3.x+1)/2*W,y=(1-v3.y)/2*H; coreEl.hidden=v3.z>1; const up=new THREE.Vector3(0,1,0).applyQuaternion(C.quaternion).multiplyScalar(O.dist<40?3.6:1.6); v3.copy(up).project(C); const yT=Math.max(Math.min(y-24,(1-v3.y)/2*H),Math.min(y-24,212)); coreEl.style.transform=`translate(${Math.round(x)}px,${Math.round(yT)}px) translate(-50%,-100%)`; coreEl.style.setProperty("--lead","0px");
    FAR.forEach((f,i)=>{ v3.copy(f.p).project(C); const e=farEls[i],off=v3.z>1||Math.abs(v3.x)>.95||Math.abs(v3.y)>.85; e.hidden=off; if(!off) e.style.transform=`translate(${Math.round((v3.x+1)/2*W)}px,${Math.round((1-v3.y)/2*H+22)}px) translate(-50%,0)`; }); }
  function placeSystems(){ const r=cv.getBoundingClientRect(),W=r.width,H=r.height,phone=W<640,placed=[],cardOpen=!card.hidden,zoom=O.dist>60?0:O.dist>26?1:2;
    let focus=-1; if(zoom===2){ let bd=1e9; centres.forEach((c,i)=>{ const d=c.distanceTo(O.target); if(d<bd){ bd=d; focus=i; } }); }
    el.classList.toggle("z0",zoom===0); el.classList.toggle("z1",zoom===1); el.classList.toggle("z2",zoom===2); el.classList.toggle("ph",phone); el.classList.toggle("cardopen",cardOpen);
    const order=sysEls.map((e,i)=>({el:e,i})).filter(o=>o.el); order.forEach(o=>{ v3.copy(centres[o.i]).project(C); o.z=v3.z; o.sx=(v3.x+1)/2*W; o.sy=(1-v3.y)/2*H; });
    placeCore(W,H); const rail=[]; let shown=0;
    order.sort((a,b)=>themeCount[b.i]-themeCount[a.i]).forEach(o=>{ const e=o.el,off=o.z>1||o.sx<0||o.sx>W||o.sy<185||o.sy>H-40;
      if(!off) rail.push(o.i);
      const numeral=phone&&zoom===0; e.classList.toggle("num",numeral);
      if(off||(zoom===2&&o.i!==focus)||(phone&&zoom===1&&shown>=5)){ e.hidden=true; return; }
      const w=(e.offsetWidth||90),h=numeral?22:34; let x=o.sx,y=o.sy-(numeral?0:18),ok=numeral;
      if(!numeral){ for(const [dx,dy] of [[0,0],[0,-26],[w*.6,-8],[-w*.6,-8],[0,30]]){ const bx=o.sx+dx,by=o.sy-18+dy; if(by>=200&&!placed.some(p=>Math.abs(p.x-bx)<(p.w+w)/2+6&&Math.abs(p.y-by)<h)){ x=bx; y=by; ok=true; break; } } }
      if(!ok){ e.hidden=true; return; } placed.push({x,y,w}); shown++;
      e.hidden=false; e.classList.toggle("dim",cardOpen||(labels.find(l=>l.userData.th===o.i)||{userData:{}}).userData.lit===false); e.classList.toggle("focus",o.i===focus);
      e.style.transform=`translate(${Math.round(Math.max(w/2+4,Math.min(W-w/2-4,x)))}px,${Math.round(y)}px) translate(-50%,${numeral?"-50%":"-100%"})`;
      e.style.setProperty("--lead",numeral?"0px":Math.max(8,Math.round(o.sy-y))+"px"); });
    // chart key rail (phone, overview)
    const railEl=el.querySelector(".cst-rail"); if(phone&&zoom===0){ const key=rail.sort((a,b)=>a-b).join(","); if(railEl.dataset.k!==key){ railEl.dataset.k=key; railEl.innerHTML=rail.map(i=>`<button type="button" data-sys="${i}"><i>${i+1}</i>${esc(CX.CHART[CONST_THEMES[i][2].key]||CONST_THEMES[i][0])}</button>`).join(""); } railEl.hidden=false; } else railEl.hidden=true;
    // SVG layer: constellation figures, arm names, selection reticle
    const svg=el.querySelector(".cst-chart"); svg.setAttribute("viewBox",`0 0 ${W} ${H}`); let out="";
    const pr=(p)=>{ v3.copy(p).project(C); return v3.z>1?null:[(v3.x+1)/2*W,(1-v3.y)/2*H]; };
    const figOp=zoom===0?.3:zoom===1?.45:.55;
    FIG.forEach(f=>{ const col=ARMCOL[sysArm[f.i]],lit=(labels.find(l=>l.userData.th===f.i)||{userData:{}}).userData.lit!==false,op=(zoom===2&&f.i!==focus?.08:figOp)*(lit?1:.3);
      f.edges.forEach(([a,b])=>{ const A=pr(meta[a].p),B=pr(meta[b].p); if(!A||!B) return; const dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy); if(L<8) return; const ux=dx/L*4,uy=dy/L*4;
        out+=`<line x1="${(A[0]+ux).toFixed(1)}" y1="${(A[1]+uy).toFixed(1)}" x2="${(B[0]-ux).toFixed(1)}" y2="${(B[1]-uy).toFixed(1)}" stroke="${col}" stroke-opacity="${op}" stroke-width=".8"/>`; }); });
    if(zoom<2){ for(let a=0;a<4;a++){ const ids=centres.map((c,i)=>i).filter(i=>sysArm[i]===a); if(!ids.length) continue; const far=ids.reduce((m,i)=>centres[i].length()>centres[m].length()?i:m,ids[0]),P2=pr(centres[far].clone().multiplyScalar(1.28)),P1=pr(centres[far]); if(!P2||!P1) continue;
        let ang=Math.atan2(P2[1]-P1[1],P2[0]-P1[0])*180/Math.PI+90; if(ang>90) ang-=180; if(ang<-90) ang+=180;
        out+=`<text x="${P2[0].toFixed(0)}" y="${P2[1].toFixed(0)}" transform="rotate(${ang.toFixed(0)} ${P2[0].toFixed(0)} ${P2[1].toFixed(0)})" class="cst-arm" fill="${ARMCOL[a]}">${ARMNAME[a]}</text>`; } }
    const drawPath=(ids,cls,name)=>{ const P2=ids.map(i=>pr(meta[i].p)).filter(Boolean); if(P2.length<1) return; for(let k=1;k<P2.length;k++) out+=`<line class="${cls}" x1="${P2[k-1][0].toFixed(1)}" y1="${P2[k-1][1].toFixed(1)}" x2="${P2[k][0].toFixed(1)}" y2="${P2[k][1].toFixed(1)}"/>`;
      if(cls==="cur-l") P2.forEach(p=>out+=`<circle class="cur-c" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="10"/>`); const cx=P2.reduce((a,p)=>a+p[0],0)/P2.length,cy=Math.min(...P2.map(p=>p[1]))-16; if(name) out+=`<text class="${cls}-t" x="${cx.toFixed(0)}" y="${cy.toFixed(0)}">${esc(name)}</text>`; };
    savedPaths().forEach(sp=>{ const ids=sp.ids.map(id=>idx[id]).filter(v=>v!=null); if(ids.length) drawPath(ids,"kept-l",zoom<2?sp.name:""); });
    if(CUR.picks.length) drawPath(CUR.picks,"cur-l",CUR.name);
    if(U.sel.value>=0){ const A=pr(meta[U.sel.value].p); if(A) out+=`<g class="cst-ret" transform="translate(${A[0].toFixed(1)} ${A[1].toFixed(1)})"><g><circle r="18"/><path d="M0 -24V-20M0 20V24M-24 0H-20M20 0H24"/></g></g>`; }
    svg.innerHTML=out; }
  el.querySelector(".cst-rail").addEventListener("click",e=>{ const b=e.target.closest("[data-sys]"); if(!b) return; const i=+b.dataset.sys; closeCard(); O.tTarget.copy(centres[i]); O.tDist=34; wake(); });
  function placeTitles(){ placeSystems(); const r=cv.getBoundingClientRect(),cx=r.width/2,cy=r.height/2,list=[];
    if(O.dist<60){ for(let i=0;i<n;i++){ if(!dimA[i]) continue; v3.fromArray(pos,i*3).project(C); if(v3.z>1||Math.abs(v3.x)>.95||Math.abs(v3.y)>.9) continue; const sx=(v3.x+1)/2*r.width,sy=(1-v3.y)/2*r.height; if(sy<185) continue; list.push({i,sx,sy,d:Math.hypot(sx-cx,sy-cy)-(meta[i].own?120:0)-(i===U.sel.value?999:0)}); } }
    list.sort((a,b)=>a.d-b.d); const placed=[]; let k=0;
    const cap=O.dist<26?12:8; for(const o of list){ if(k>=cap) break; if(placed.some(p=>Math.abs(p.sy-o.sy)<18&&Math.abs(p.sx-o.sx)<120)) continue; const d=tpool[k++]; d.hidden=false; d.textContent=(meta[o.i].own?"★ ":"")+(meta[o.i].b.st||meta[o.i].b.t); d.classList.toggle("gold",meta[o.i].own); d.style.transform=`translate(${Math.round(o.sx+8)}px,${Math.round(o.sy-8)}px)`; placed.push(o); }
    for(;k<tpool.length;k++) tpool[k].hidden=true; }
  /* v59: the Curator as navigator. Ask her anything; she lights her picks, draws them as a named constellation,
     flies you there and can tour them star by star. Constellations you keep stay in the sky. */
  const CUR_NAME=DIM==="books"?"Curator":(ROOMS[DIM].guide||"Curator"),CUR_HINT={books:"Ask me for anything: “something short and playful for tonight”, “what should an AI lead read first?”, “tour the Agents system”.",music:"Ask me for anything: “something calm for deep work”, “a Welsh evening”, “tour the Stadium system”.",screen:"Ask me for anything: “a gripping film for tonight”, “something about endurance”, “a series to binge this weekend”.",games:"Ask me for anything: “something relaxing after work”, “a long campaign for the holidays”, “tour the roguelites”."}[DIM]||"Ask me for anything.";
  const CUR={picks:[],name:"",tour:null},PATHS_KEY=DIM==="books"?"rotunda-constellations":"rotunda-constellations-"+DIM;
  const savedPaths=()=>{ try{ return JSON.parse(localStorage.getItem(PATHS_KEY)||"[]"); }catch(e){ return []; } };
  const cw=document.createElement("div"); cw.className="cst-cur"; cw.innerHTML=`<button type="button" class="cst-cur-btn" aria-label="Ask the ${CUR_NAME}" aria-expanded="false"><span class="cst-cur-face" aria-hidden="true"></span><span class="cst-cur-lab">${CUR_NAME}</span></button>
    <div class="cst-cur-panel" hidden><p class="cst-cur-say">${CUR_HINT}</p>
    <form class="cst-cur-form"><input type="text" aria-label="Ask the ${CUR_NAME}" placeholder="Ask the ${CUR_NAME}…" autocomplete="off"><button type="submit" class="tool-btn">Ask</button></form>
    <div class="cst-cur-acts" hidden><button type="button" class="tool-btn" data-tour="1">▶ Tour</button><button type="button" class="tool-btn" data-keep="1">☆ Keep this constellation</button><button type="button" class="tool-btn" data-clear="1">Clear</button></div></div>`;
  el.appendChild(cw); const curBtn=cw.querySelector(".cst-cur-btn"),curPanel=cw.querySelector(".cst-cur-panel"),curSay=cw.querySelector(".cst-cur-say"),curActs=cw.querySelector(".cst-cur-acts"),curIn=cw.querySelector("input");
  curBtn.onclick=()=>{ if(CUR.tour){ stopTour(); curPanel.hidden=false; return; } curPanel.hidden=!curPanel.hidden; curBtn.setAttribute("aria-expanded",String(!curPanel.hidden)); if(!curPanel.hidden) setTimeout(()=>curIn.focus(),50); };
  const sayOut=t=>{ curSay.textContent=t; try{ holoSay(t,{long:true}); }catch(e){} };
  function stopTour(){ if(CUR.tour){ clearTimeout(CUR.tour); CUR.tour=null; } el.classList.remove("touring"); cw.querySelector(".cst-cur-lab").textContent="Curator"; }
  cv.addEventListener("pointerdown",stopTour);
  function showPicks(){ if(!CUR.picks.length) return; const c=new THREE.Vector3(); CUR.picks.forEach(i=>c.add(meta[i].p)); c.multiplyScalar(1/CUR.picks.length); let R=0; CUR.picks.forEach(i=>R=Math.max(R,meta[i].p.distanceTo(c)));
    closeCard(); coreFlare("curator"); O.tTarget.copy(c); O.tDist=Math.max(14,Math.min(90,(R*2.6+10)*Math.max(1,.95/(innerWidth/innerHeight)))); curActs.hidden=false; wake(); }
  cw.querySelector(".cst-cur-form").addEventListener("submit",async e=>{ e.preventDefault(); const q=curIn.value.trim(); if(!q) return; stopTour();
    if(!LIB.sample){ sayOut("I can't reach my notes from here just now. Try again in a moment, or use search and the filters."); return; }
    curSay.textContent="Charting a course…"; curSay.classList.add("busy");
    const lines=meta.map((m,i)=>{ const T=CX.TAGS[m.b.id]||{}; return `${i}|${m.b.t}|${m.b.a||""}|${CX.CHART[(CONST_THEMES[m.th[0]][2]||{}).key]||""}|${T.mood||""}|${T.commit||""}${m.own?"|his":""}${m.reading?"|${CX.V.ing} now":""}${m.fresh?"|new":""}`; }).join("\n");
    const prompt=`You are the ${CUR_NAME} of Chris's ${ROOMS[DIM].name}, guiding him through it as a galaxy of ${CX.V.nouns}. Chris is a new director in a DevOps organisation and an AI lead in Wales; he loves AI, science fiction, science, leadership and running. Items marked "his" are ones he owns.\n\nHis request: "${q}"\n\n${CX.V.nouns[0].toUpperCase()+CX.V.nouns.slice(1)} (index|title|${CX.V.who}|system|mood|time|flags):\n${lines}\n\nChoose 1 to 6 ${CX.V.nouns} that best answer him, in a sensible order to enjoy or explore. Reply with JSON only: {"name":"a short evocative constellation name, 2-4 words","say":"what you tell him, at most 60 words, warm and specific, British spelling","picks":[indices],"view":{"sec":"all|ai|sf|sci|lead","own":false,"new":false}}. Only include "view" if he asked to see a section, his own books or new books.`;
    try{ const r=await LIB.sample(prompt,{cache:false,modelTier:"default"}); const txt=String(r&&r.text||""),js=JSON.parse(txt.slice(txt.indexOf("{"),txt.lastIndexOf("}")+1));
      CUR.picks=(js.picks||[]).map(Number).filter(i=>i>=0&&i<n).slice(0,6); CUR.name=String(js.name||"Your constellation").slice(0,40); curSay.classList.remove("busy");
      if(js.view){ if(js.view.sec&&js.view.sec!=="all"){ F.sec=js.view.sec; el.querySelectorAll("[data-sec]").forEach(x=>{ const on=x.dataset.sec===F.sec; x.classList.toggle("on",on); x.setAttribute("aria-pressed",String(on)); }); } ["own","new"].forEach(k=>{ if(js.view[k]){ F[k]=true; const b=el.querySelector(`[data-f="${k}"]`); if(b){ b.classList.add("on"); b.setAttribute("aria-pressed","true"); } } }); applyFilter(); }
      sayOut(String(js.say||"Here's what I'd look at.")); showPicks(); }
    catch(err){ curSay.classList.remove("busy"); sayOut("I lost the thread there. Could you ask me again?"); } });
  curActs.addEventListener("click",e=>{ const t=e.target.closest("button"); if(!t) return;
    if(t.dataset.clear){ stopTour(); CUR.picks=[]; curActs.hidden=true; wake(); }
    else if(t.dataset.keep){ const list=savedPaths(); list.push({name:CUR.name,ids:CUR.picks.map(i=>meta[i].b.id),at:Date.now()}); try{ localStorage.setItem(PATHS_KEY,JSON.stringify(list.slice(-12))); }catch(err){} t.textContent="★ Kept in your sky"; wake(); }
    else if(t.dataset.tour){ stopTour(); let k=0; el.classList.add("touring"); cw.querySelector(".cst-cur-lab").textContent="■ Stop tour"; if(innerWidth<640) curPanel.hidden=true; const step=()=>{ if(k>=CUR.picks.length){ stopTour(); curPanel.hidden=false; sayOut("That's the tour. Tap any star to open it."); return; } const i=CUR.picks[k++]; select(i); const b=meta[i].b; curSay.textContent=`${k}. ${b.t} — ${b.hook||b.why||""}`; try{ holoSay(`${b.t}. ${b.hook||""}`,{}); }catch(err){} CUR.tour=setTimeout(step,reduce?9000:7500); }; step(); } });
  /* orbit rings around the focused system's sun */
  let orbitFor=-1; const orbitL=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xe8c870,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false})); S.add(orbitL);
  function orbits(){ const near=O.dist<24; let f=-1; if(near){ let bd=1e9; centres.forEach((c,i)=>{ const d=c.distanceTo(O.target); if(d<bd){ bd=d; f=i; } }); }
    if(f!==orbitFor){ orbitFor=f; const v=[]; if(f>=0){ const c=centres[f]; meta.forEach(m=>{ if(m.th[0]!==f||m.reading) return; const rr=Math.hypot(m.p.x-c.x,m.p.z-c.z); for(let k=0;k<48;k++){ const a0=k/48*6.283,a1=(k+1)/48*6.283; v.push(c.x+Math.cos(a0)*rr,c.y,c.z+Math.sin(a0)*rr,c.x+Math.cos(a1)*rr,c.y,c.z+Math.sin(a1)*rr); } }); }
      orbitL.geometry.dispose(); orbitL.geometry=new THREE.BufferGeometry(); orbitL.geometry.setAttribute("position",new THREE.Float32BufferAttribute(v,3)); }
    orbitL.material.opacity=near?Math.min(.14,(24-O.dist)/40):0; }
  /* draw only when something changes; a slow shimmer when the sky is still */
  let lastT=performance.now(),raf=0;
  const tick=now=>{ raf=requestAnimationFrame(tick); const dt=Math.min(.05,(now-lastT)/1000); lastT=now;
    if(!pts.size&&(Math.abs(O.vy)>1e-4||Math.abs(O.vp)>1e-4)){ O.yaw+=O.vy*dt; O.pitch=Math.max(-1.2,Math.min(1.2,O.pitch+O.vp*dt)); const sv=Math.sign(O.vy),dv=(.1+.22*Math.abs(O.vy))*dt; O.vy=Math.abs(O.vy)<=dv?0:O.vy-sv*dv; O.vp*=Math.pow(.2,dt); O.dirty=true; }
    if(!pts.size&&(Math.abs(PAN.x)>1e-3||Math.abs(PAN.z)>1e-3)){ moveTarget(PAN.x*dt,PAN.z*dt); const f=Math.pow(.08,dt); PAN.x*=f; PAN.z*=f; }
    if(Math.abs(O.tDist-O.dist)>.01){ O.dist+=(O.tDist-O.dist)*Math.min(1,dt*4); O.dirty=true; }
    if(O.target.distanceToSquared(O.tTarget)>1e-4){ O.target.lerp(O.tTarget,Math.min(1,dt*3)); O.dirty=true; }
    if(O.move){ const q=O.move; q.t+=dt/(reduce?.01:(q.dur||1.1)); const k=Math.min(1,q.t),e=k*k*(3-2*k),p=q.from.clone().lerp(q.to,e); p.y+=Math.sin(k*Math.PI)*2; meta[q.i].p.copy(p); pos.set([p.x,p.y,p.z],q.i*3); g.attributes.position.needsUpdate=true; O.tTarget.copy(p); if(k>=1){ meta[q.i].p.copy(q.to); O.move=null; if(q.flare) coreFlare(q.flare); } O.dirty=true; }
    if(O.gather){ const q=O.gather; q.t+=dt/(reduce?.01:.7); const k=Math.min(1,q.t),e2=k*k*(3-2*k),p=meta[q.i].p; for(let j=0;j<GN;j++){ gp[j*3]=q.from[j*3]+(p.x-q.from[j*3])*e2; gp[j*3+1]=q.from[j*3+1]+(p.y-q.from[j*3+1])*e2; gp[j*3+2]=q.from[j*3+2]+(p.z-q.from[j*3+2])*e2; } gg.attributes.position.needsUpdate=true; gm.opacity=k<1?.9*(1-k*.6):0; if(k>=1) O.gather=null; O.dirty=true; }
    if(LIVE.k>0&&!pts.size&&now-O.lastDraw<31&&Math.abs(O.vy)<1e-4&&Math.abs(O.vp)<1e-4&&Math.abs(O.tDist-O.dist)<.01&&!O.move&&!O.gather) return;
    if(!O.dirty&&LIVE.k<=0){ O.still+=dt; if(reduce||O.still>20||now-O.lastDraw<250) return; }
    O.dirty=false; O.lastDraw=now; U.time.value+=Math.max(dt,(now-(O.prevDraw||now))/1000); O.prevDraw=now;
    C.position.set(Math.cos(O.pitch)*Math.sin(O.yaw),Math.sin(O.pitch),Math.cos(O.pitch)*Math.cos(O.yaw)).multiplyScalar(O.dist).add(O.target); C.lookAt(O.target); sky.position.copy(C.position);
    U.planet.value=Math.max(0,Math.min(1,(22-O.dist)/10)); coreSp.material.opacity=.7+.06*Math.sin(U.time.value*.8); disc.material.opacity=.6*Math.min(1,O.dist/30);
    orbits(); if(!reduce){ if(shoot.t<0&&now>shoot.next){ shoot.t=0; const u=new THREE.Vector3(gauss(),Math.abs(gauss())+.2,gauss()).normalize(); shoot.a.copy(u).multiplyScalar(150).add(C.position); shoot.b.copy(u.clone().applyAxisAngle(new THREE.Vector3(gauss(),1,gauss()).normalize(),.5)).multiplyScalar(150).add(C.position); }
      if(shoot.t>=0){ shoot.t+=dt/.7; const k=Math.min(1,shoot.t),head=shoot.a.clone().lerp(shoot.b,k),tail=shoot.a.clone().lerp(shoot.b,Math.max(0,k-.25)); const pa=shoot.line.geometry.attributes.position; pa.setXYZ(0,head.x,head.y,head.z); pa.setXYZ(1,tail.x,tail.y,tail.z); pa.needsUpdate=true; shoot.line.material.opacity=Math.sin(k*Math.PI)*.9; O.dirty=true; if(k>=1){ shoot.t=-1; shoot.line.material.opacity=0; shoot.next=now+9000+rnd()*16000; } } }
    labels.forEach(l=>{ const d=l.position.distanceTo(C.position); l.material.opacity=Math.max(0,Math.min(.9,(d-6)/14))*(card.hidden?1:.25)*(l.userData.lit===false?.2:1); const s=Math.max(5,Math.min(22,d*.3)); l.scale.set(s,s*.125,1); });
    { v3.set(0,0,0).project(C); const coreOn=v3.z<1&&Math.abs(v3.x)<1.1&&Math.abs(v3.y)<1.1;
      const idle=(now-LIVE.lastIn)/1000, want=!reduce&&coreOn&&O.dist<32&&!document.hidden;
      LIVE.k=want?(idle<45?Math.min(1,LIVE.k+dt*1.5):Math.max(0,1-(idle-45)/3)):Math.max(0,LIVE.k-dt*2);
      const step=dt*LIVE.k*LIVE.k*(3-2*LIVE.k); LIVE.T+=step; DU.uT.value=LIVE.T; DU.camP.value.copy(C.position);
      DU.op.value=Math.min(1,.6+O.dist/55)*(innerWidth<640?.82:1);
      photon.material.opacity=reduce?1:.96+.04*Math.sin(LIVE.T*1.05);
      if(step>0&&card.hidden&&!O.move&&readingIx.length){ readingIx.forEach(i=>{ const p=meta[i].p,r=Math.hypot(p.x,p.z)||1,w=.08*Math.min(5,Math.pow(7/r,1.5)),a=Math.atan2(p.z,p.x)-w*step; p.set(Math.cos(a)*r,p.y,Math.sin(a)*r); pos.set([p.x,p.y,p.z],i*3); }); g.attributes.position.needsUpdate=true; }
      if(LIVE.k>0&&HS.t<0&&now>HS.next) HS.t=0;
      if(HS.t>=0){ HS.t+=step; HS.a+=step*.9; const L=20,k=HS.t/L; DU.hsI.value=Math.min(1,HS.t/4,(L-HS.t)/4)*1.1; DU.hsA.value=HS.a; if(k>=1){ HS.t=-1; DU.hsI.value=0; HS.next=now+60000+Math.random()*60000; } }
      if(FL.t>=0){ FL.t+=dt/FL.dur; const k=Math.min(1,FL.t),f=(k<.15?k/.15:Math.pow(1-(k-.15)/.85,2))*FL.amp; DU.fl.value=f; photon.material.color.setScalar(1+.6*f); flareGlow.material.opacity=.45*f; O.dirty=true;
        if(k>=1){ FL.t=-1; DU.fl.value=0; photon.material.color.setScalar(1); flareGlow.material.opacity=0; } }
      const camD=C.position.length(); lens.visible=coreOn&&!PERF2.lensOff&&O.dist<32;
      if(lens.visible){ const bE=LU.bE.value; LU.A.value=bE*bE/camD; LU.R.value=bE*4; LU.drift.value=.05*Math.sin(LIVE.T*.09); lens.scale.set(LU.R.value*2,LU.R.value*2,1); lens.position.set(0,0,0); lens.quaternion.copy(C.quaternion); LU.camP.value.copy(C.position); sky.updateMatrixWorld(); LU.skyInv.value.setFromMatrix4(sky.matrixWorld).invert(); }
      if(LIVE.k>0) O.dirty=true; }
    { const gap=now-(O.prevFrame||0),exp=LIVE.k>0?33.3:16.7; O.prevFrame=now; if(gap<exp*2.5){ PERF2.ema+=(gap/exp-PERF2.ema)*.08; if(PERF2.ema>1.35&&++PERF2.n>40){ PERF2.n=0; PERF2.ema=1; if(!PERF2.lensOff) PERF2.lensOff=true; else if(!PERF2.dprCut){ PERF2.dprCut=true; R2.setPixelRatio(Math.max(1,R2.getPixelRatio()-.5)); R2.setSize(innerWidth,innerHeight,false); } } else if(PERF2.ema<=1.35) PERF2.n=0; } }
    R2.render(S,C); placeTitles(); };
  /* Keep the sky in step with the book states, however they change: this card, the reader, the shelf, or sync from another device. */
  function moveReading(i,start){ const m=meta[i]; m.reading=start;
    if(O.move){ const q=O.move; meta[q.i].p.copy(q.to); pos.set([q.to.x,q.to.y,q.to.z],q.i*3); O.move=null; }
    const from=m.p.clone(),to=start?(()=>{ const k=readingIx.length,a=k*1.3+.4,R=Math.min(6.4,3.4+.9*k); return new THREE.Vector3(Math.cos(a)*R,0,Math.sin(a)*R); })():m.home.clone(); if(start) readingIx.push(i); else readingIx.splice(readingIx.indexOf(i),1);
    O.move={i,from,to,t:0,flare:start?"start":"done",dur:start?1.1:2.2}; coreEl.querySelector("small").textContent=readingIx.length?readingIx.length+" "+CX.V.ing+" now":"nothing in orbit · pick a star"; }
  function syncStates(){ let changed=false;
    meta.forEach((m,i)=>{ const own=isOwned(m.b.id),rd=(JR[m.b.id]||{}).st==="reading"; if(own!==m.own){ m.own=own; recolour(i); changed=true; } if(rd!==m.reading){ moveReading(i,rd); changed=true; } });
    if(!changed) return; applyFilter(); if(!card.hidden){ const i=+card.dataset.i; showCard(i,nearest(i,5)); } wake(); }
  window.addEventListener("bookstates",syncStates);
  /* A read-only view for the automated tests (tests/galaxy-states.spec.js), plus selecting a star by id. */
  CONST.test={ snapshot:()=>({ orbiting:readingIx.map(i=>meta[i].b.id), golden:meta.filter(m=>m.own).map(m=>m.b.id) }),
    select:id=>{ const i=meta.findIndex(m=>m.b.id===id); if(i>=0) select(i); return i; } };
  applyFilter(); raf=requestAnimationFrame(tick);
  CONST.close=()=>{ cancelAnimationFrame(raf); window.removeEventListener("bookstates",syncStates); CONST.test=null; window.removeEventListener("keydown",onKey,true); window.removeEventListener("keydown",onArrow); window.removeEventListener("resize",onResize); el.classList.remove("on"); document.body.classList.remove("const-open");
    setTimeout(()=>{ try{ S.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); R2.dispose(); R2.forceContextLoss(); }catch(e){} el.remove(); },420); }; }
function constClose(){ if(!CONST.open) return; CONST.open=false; window.__constOpen=false; store.set(CX.viewKey,"room"); try{ if(!readerEl.hidden) hideReader(); }catch(e){} try{ CONST.close(); }catch(e){} PERF.lastIn=performance.now(); }
/* Something left or joined the shelves while the galaxy is open: draw it again from the same viewpoint (REQ-245). */
let constTimer; function constChanged(){ clearTimeout(constTimer); if(CONST.open) constTimer=setTimeout(()=>{ if(!CONST.open) return; if(!readerEl.hidden) return constChanged(); const v=CONST.view(); constClose(); constOpen(v); },300); }
function constUI(){ if(!CX.ok) return; try{ const strip=document.getElementById("roomStrip"); if(strip){ const gb=document.createElement("button"); gb.type="button"; gb.className="view-galaxy"; gb.textContent="✦"; gb.title="Galaxy view: your "+ROOMS[DIM].name.replace(/^The /,"")+" as a constellation"; gb.setAttribute("aria-label","Galaxy view"); gb.onclick=()=>constOpen(); strip.parentElement.insertBefore(gb,strip); } }catch(e){}
  if(store.get(CX.viewKey,"room")==="galaxy"){ const ld=document.getElementById("loading"); let k=0; const w=()=>{ if((ld&&ld.classList.contains("done"))||k++>200) setTimeout(()=>constOpen(),300); else setTimeout(w,100); }; w(); }
  const pop=document.getElementById("morePop"); if(pop){ const b=document.createElement("button"); b.type="button"; b.className="tool-btn"; b.textContent="✦ Constellation"; b.title="See your whole "+ROOMS[DIM].name.replace(/^The /,"")+" as a galaxy of light"; b.onclick=()=>constOpen(); pop.prepend(b); } }


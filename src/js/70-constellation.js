/* =====================================================================
   The space view (31 Dec 2026, REQ-247 to REQ-254; it replaces the Constellation of v54 to v66). Four levels, one way in and out:
   universe (all four rooms) → galaxy (this room; an arm is a bookcase) → sun (a group) or the Core (what is on the go) → planet (one item,
   with its moons). The rules are in 69-galaxy-rules.js, the drawing in 69b-galaxy-art.js. The page holds one room at a time, so going into
   another room's galaxy goes through that room's door and opens its galaxy on arrival.
   ===================================================================== */
const CONST={open:false};
/* Each room's own words. */
const CX=(()=>{ const V={books:{ing:"reading",Ing:"Reading",start:"Start reading",more:"Read more",noun:"book",nouns:"books",who:"author",moods:["playful","gripping","thoughtful","challenging","inspiring","practical"],lens:["one sitting","a week","a project"],lenLab:"Length"},
  music:{ing:"listening",Ing:"Listening",start:"Start listening",more:"Album notes",noun:"album",nouns:"albums",who:"artist",moods:["calm","uplifting","energetic","melancholy","epic","intimate"],lens:["a few tracks","an album","a deep dive"],lenLab:"Time"},
  screen:{ing:"watching",Ing:"Watching",start:"Start watching",more:"Details",noun:"title",nouns:"titles",who:"maker",moods:["gripping","thoughtful","uplifting","dark","playful","awe"],lens:["a film night","a weekend","a long series"],lenLab:"Time"},
  games:{ing:"playing",Ing:"Playing",start:"Start playing",more:"Details",noun:"game",nouns:"games",who:"studio",moods:["relaxing","tense","thoughtful","thrilling","playful","epic"],lens:["short sessions","a weekend","a long campaign"],lenLab:"Time"}}[DIM]||{};
  const T=GROUPS_DATA[DIM]; return {V,ok:!!T,SYS:T?T.systems:[],TAGS:T?T.tags:{}}; })();
const CONST_NOUN={books:["book","books"],music:["album","albums"],screen:["title","titles"],games:["game","games"]};
/* The item's group, then related ones, as places in CX.SYS (REQ-242, REQ-243). */
const constThemes=b=>groupKeys(b).map(k=>CX.SYS.findIndex(x=>x.key===k)).filter(i=>i>=0);
const constShort=t=>{ const h=String(t).split(": ")[0]; return h.length>3?h:String(t); };
const constRoom=d=>ROOMS[d].name.replace(/^The /,"");

/* What the view shows: this room in full, and how much each other room holds. Built again whenever something changes. */
function constData(){
  const st=id=>(JR[id]||{}).st||"",items=BOOKS.filter(b=>!b.source&&!b.nb&&!(b.inSeries&&BY_ID[b.inSeries])).map(b=>{ const vols=b.series?b.vols:[],g=groupHome(b);
    return {id:b.id,b,t:b.t,a:b.a||"",g:g?g.key:"",own:b.series?ownTouch(b):isOwned(b.id),st:spaceState(st(b.id),vols.map(v=>st(v.id))),
      moons:b.series?vols.map(v=>({id:v.id,t:v.t,own:isOwned(v.id),st:st(v.id)})):(b.standout||[]).slice(0,5).map(t=>({t:String(t)}))}; }).filter(i=>i.g);
  const suns=spaceSuns(items,CX.SYS,GENRES); suns.forEach(s=>s.items.forEach(i=>{ i.sun=s; })); const by={}; items.forEach(i=>{ by[i.id]=i; if(i.b.series) i.moons.forEach(m=>{ by[m.id]=i; }); });
  const links=GENRES.map(w=>({w,name:WINGS[w].name,items:BOOKS.filter(b=>b.source&&b.w===w)}));
  return {items,suns,by,now:items.filter(i=>i.st==="reading"),links}; }
const constGone=id=>HIDDEN.includes(id)||TASTE.dislike.some(x=>x&&x.id===id);
function constOther(d){ const list=catByDim(d).filter(b=>!(d==="books"&&b.fresh&&!b.mine&&!(BOOKS_ALL.find(x=>x.id===b.id)||{}).start&&!keepLive((KEPT||{})[b.id]))); return spaceRoomItems(list,d==="books"?BOOKS_ALL.filter(b=>b.series):[],b=>constGone(b.id)&&!isOwned(b.id)); }

/* Opens the view and says whether it worked. If this device cannot draw it, everything is put back and the library stays: a failure
   must never leave a dead screen over the room, nor come back on the next visit (REQ-258).
   o: {at,id} to return to a place, {arm} to start facing one bookcase's arm. */
function constOpen(o){ if(CONST.open) return true; if(!CX.ok||!has3D) return false; placeClose(true); CONST.open=true; window.__constOpen=true; document.body.classList.add("const-open");
  try{ constBuild(o||{}); return true; }catch(e){ console.warn("space view",e); constFail(); viewSave("library"); return false; }finally{ viewVeil(false); } }
function constFail(){ try{ constClose(); }catch(e){ console.warn(e); } const el=document.getElementById("constel"); if(el) el.remove(); document.body.classList.remove("const-open"); constInert(false); toast("The space view couldn't start here, so this is the library"); }
/* Keys and screen readers stay out of the room behind. The side panels and the reader still open on top. */
function constInert(on){ [...document.body.children].forEach(e=>{ if(on?!e.matches("#constel,#reader,#toast,.drawer,#spaceVeil,#doorVeil,script,style"):e.dataset.cstInert){ e.inert=on; if(on) e.dataset.cstInert="1"; else delete e.dataset.cstInert; } }); }
function constBuild(o){
  const still=reduceMotion,back=document.activeElement,CUR_NAME=DIM==="books"?"Curator":(ROOMS[DIM].guide||"Curator");
  const el=document.createElement("div"); el.id="constel"; el.setAttribute("role","dialog"); el.setAttribute("aria-label","Space view");
  el.innerHTML=`<canvas aria-hidden="true"></canvas><div class="cst-labels"></div><div class="cst-veil"></div>
  <header class="cst-top"><div class="cst-nav"><button type="button" class="cst-b cst-back" aria-label="Back" hidden>‹<span> Back</span></button><input type="search" class="cst-q" placeholder="Find anything" aria-label="Find anything in all four rooms" autocomplete="off">
    <button type="button" class="cst-b cst-filter" aria-expanded="false">Filter</button><button type="button" class="cst-b cst-key" aria-expanded="false">Key</button><button type="button" class="cst-b cst-menu" aria-expanded="false">☰ Menu</button></div>
    <h2 class="cst-h" tabindex="-1"></h2><p class="cst-sub"></p><nav class="cst-crumb" aria-label="Where you are"></nav></header>
  <div class="cst-res" hidden></div><div class="cst-row" role="group" aria-label="Go to"></div><button type="button" class="cst-b cst-fit" hidden>⤢ Fit</button><section class="cst-card" aria-label="Details" hidden></section>
  <aside class="cst-panel cst-filters" aria-label="Filter" hidden><button type="button" class="cst-close" aria-label="Close the filter">×</button><h3>Show only</h3><div class="cst-chips">${[["own","★ Yours"],["new","New"],["reading",CX.V.Ing],["list","My list"]].map(([k,l])=>`<button type="button" class="cst-chip" data-f="${k}" aria-pressed="false">${l}</button>`).join("")}</div>
    <select class="cst-mood-sel" aria-label="Mood or ${CX.V.lenLab.toLowerCase()}"><option value="">Any mood or ${CX.V.lenLab.toLowerCase()}</option><optgroup label="Mood">${CX.V.moods.map(x=>`<option>${x}</option>`).join("")}</optgroup><optgroup label="${CX.V.lenLab}">${CX.V.lens.map(x=>`<option>${x}</option>`).join("")}</optgroup></select><p class="cst-count" role="status"></p><button type="button" class="tool-btn cst-clear">Show everything</button></aside>
  <aside class="cst-panel cst-list" aria-label="Menu" hidden><button type="button" class="cst-close" aria-label="Close the menu">×</button><h3>Menu</h3>${constMenu().map(([l],i)=>`<button type="button" class="tool-btn" data-menu="${i}">${esc(l)}</button>`).join("")}</aside>
  <aside class="cst-panel cst-legend" aria-label="Key" hidden><button type="button" class="cst-close" aria-label="Close the key">×</button><h3>What everything means</h3><ul>
    <li><b>Galaxy</b>: one room. A fuller room is bigger.</li><li><b>Spiral arm</b>: one bookcase.</li><li><b>Sun</b>: a group in that bookcase. Coloured as a real star is: a small group is a cooler, orange sun, and a full one is bigger, hotter and whiter. The glow round it is the bookcase's colour. Small groups share one.</li><li><b>Planet</b>: one ${CX.V.noun}. Bigger when it takes longer.${DIM==="books"?" A series is one planet.":""}</li><li><b>Gold ring</b>: it's yours.</li><li><b>Green band</b>: the ones you want next, closest to the sun. After them, stronger picks are nearer.</li><li><b>Dim, outermost</b>: finished.</li><li><b>Pale glow</b>: new.</li>
    ${DIM==="books"?"<li><b>Moon</b>: a book in the series. Gold when you own it.</li>":DIM==="music"?"<li><b>Moon</b>: a standout track.</li>":""}<li><b>The Core</b>: what you have on the go now.</li><li><b>Comet</b>: a suggestion passing through. Keep it and it becomes a planet.</li><li><b>Space station</b>: podcasts, channels and sites.</li></ul><p>Drag to turn, pinch or scroll to go in and out, tap to open.</p></aside>`;
  document.body.appendChild(el); requestAnimationFrame(()=>el.classList.add("on")); el.querySelector(".cst-back").after(viewSwitch("space")); const $=c=>el.querySelector(c),cv=$("canvas"),labelBox=$(".cst-labels"),cardEl=$(".cst-card"),res=$(".cst-res"),qi=$(".cst-q"),phone=()=>innerWidth<700;
  const rd=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"}); rd.setPixelRatio(Math.min(devicePixelRatio||1,2)); rd.setClearColor(0x05040c);
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.05,900),A=galaxyArt(rd),{V,spr}=A; sc.add(A.plain,A.deep); const field=A.deep.children[0],lens=field.userData.lens;
  let D=constData(),G=null,L=[],picks=[],ticks=[],planets={},at=o.at||{lv:"galaxy"},busy=false,follow=null,cardIt=null,arrive=0,T=0,last=performance.now(),dirty=true,drag=null,pinch=0,bars={top:0,bottom:0,card:null},near=null; const baked={},P=new Map();
  const O={yaw:.5,pitch:.95,dist:90,to:90,home:90,homePitch:.95,tg:V(0,0,0),tt:V(0,0,0),min:10,max:120,vy:0},F={own:false,new:false,reading:false,list:false,mood:""},CUR={picks:[],name:"",tour:null};
  const wide=()=>innerWidth/innerHeight,fit=r=>r/(Math.tan(25*Math.PI/180)*Math.min(1,wide())),wake=()=>{ dirty=true; },plural=(n,d)=>n+" "+CONST_NOUN[d||DIM][n===1?0:1];
  const armColour=i=>SPACE_ARMS[DIM][i],armPos=(a,r,y)=>{ const [x,z]=spaceArm(a,r); return V(x,y||0,z); },sunOf=k=>D.suns.find(s=>s.key===k||s.keys.includes(k));
  /* ---------- filters ---------- */
  const filtering=()=>F.own||F.new||F.reading||F.list||!!F.mood;
  function matches(it){ if(F.own&&!it.own) return false; if(F.new&&!it.b.fresh) return false; if(F.reading&&it.st!=="reading") return false; if(F.list&&it.st!=="want"&&!myList.includes(it.id)) return false;
    if(F.mood){ const g=CX.TAGS[it.id]||CX.TAGS[(it.moons[0]||{}).id]||{},len=CX.V.lens[["Short","Medium","Long"].indexOf(it.b.len)]; if(g.mood!==F.mood&&(g.commit||len)!==F.mood) return false; } return true; }
  const lit=it=>!filtering()||matches(it);
  function applyFilter(){ el.querySelectorAll(".cst-chip").forEach(b=>{ b.classList.toggle("on",F[b.dataset.f]); b.setAttribute("aria-pressed",String(F[b.dataset.f])); }); $(".cst-mood-sel").value=F.mood;
    const n=D.items.filter(lit).length; $(".cst-count").textContent=`${n} of ${plural(D.items.length)}${filtering()?n===1?" matches":" match":""}`; $(".cst-filter").textContent=filtering()?"Filter ●":"Filter"; $(".cst-filter").classList.toggle("on",filtering()); redraw(); }
  $(".cst-filters").addEventListener("click",e=>{ const b=e.target.closest(".cst-chip"); if(b){ F[b.dataset.f]=!F[b.dataset.f]; applyFilter(); } else if(e.target.closest(".cst-clear")){ Object.assign(F,{own:false,new:false,reading:false,list:false,mood:""}); applyFilter(); } });
  $(".cst-mood-sel").onchange=e=>{ F.mood=e.target.value; applyFilter(); };
  const PANELS=[[".cst-filters",".cst-filter"],[".cst-legend",".cst-key"],[".cst-list",".cst-menu"]],panelOpen=()=>PANELS.find(([p])=>!$(p).hidden);
  function panel(c,on){ PANELS.forEach(([p,b])=>{ $(p).hidden=p!==c||!on; $(b).setAttribute("aria-expanded",String(!$(p).hidden)); }); if(on&&phone()) curatorPanel(false); }
  PANELS.forEach(([p,b])=>{ $(b).onclick=()=>panel(p,$(p).hidden); }); const panelShut=()=>{ const b=$(panelOpen()[1]); panel("",false); (b.offsetParent?b:$(".cst-menu")).focus(); }; el.querySelectorAll(".cst-panel .cst-close").forEach(b=>b.onclick=panelShut);
  $(".cst-list").addEventListener("click",e=>{ const b=e.target.closest("[data-menu]"); if(!b) return; const f=constMenu()[+b.dataset.menu][1]; panel("",false); if(f==="key") panel(".cst-legend",true); else f(); });
  /* a side panel opened from the Menu gives focus back to the Menu */
  const shut=e=>{ if(e.target.closest&&e.target.closest("[data-closedrawer]")) $(".cst-menu").focus({preventScroll:true}); }; document.addEventListener("click",shut);
  /* ---------- putting a level together ---------- */
  function label(text,small,pos,act,pri,cls,gap,dim){ const e=document.createElement(act?"button":"span"); if(act) e.type="button"; e.className="cst-l "+(cls||"")+(dim?" dim":""); e.innerHTML=esc(text)+(small?`<small>${esc(small)}</small>`:""); if(act) e.onclick=act; labelBox.appendChild(e); const o={e,pos,act,pri:pri-(dim?20:0),gap:gap==null?14:gap,w:0,h:0}; L.push(o); if(act) picks.push({pos,act}); return o; }
  const where=o=>()=>o.getWorldPosition(V());
  function wipe(){ if(G){ sc.remove(G); G.traverse(o=>{ if(o.geometry&&!o.isSprite) o.geometry.dispose(); if(o.material) o.material.dispose(); }); } G=new THREE.Group(); sc.add(G); L=[]; picks=[]; ticks=[]; planets={}; labelBox.innerHTML=""; }
  function camera(r,pitch,keep){ const d=fit(r); O.home=d; O.homePitch=pitch; O.min=d*.25; O.max=d*1.35; if(keep) return; O.dist=still?d:d*1.5; O.to=d; O.pitch=pitch; O.tg.set(0,0,0); O.tt.set(0,0,0); }
  const circle=(r,c,o)=>{ const p=[]; for(let i=0;i<=128;i++){ const a=i/128*Math.PI*2; p.push(V(Math.cos(a)*r,0,Math.sin(a)*r)); } G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p),new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o}))); };
  const thread=(pts,c,o)=>G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false})));
  const picture=(d,size,tint)=>A.bake(d,size,tint);
  /* All four rooms, scattered as in a real field, never in a row. */
  function universe(keep){ const n=CAT_DIMS.map(d=>d===DIM?D.items.length:constOther(d).length),max=Math.max(1,...n),tall=wide()<1;
    CAT_DIMS.forEach((d,i)=>{ const k=(.2+.24*Math.sqrt(n[i]/max))*(tall?.8:1),g=new THREE.Group(),t=[[.12,.22],[.75,-.5],[-.42,-.34],[.2,.6]][i]; g.position.set(...(tall?[[-7,2,-17],[14,-9,-36],[10,0,9],[-13,-10,29]]:[[-17,3,-3],[22,-12,-23],[13,2,12],[40,-13,1]])[i]); g.rotation.set(t[0],i,t[1]);
      baked[d]=baked[d]||picture(d,phone()?768:1024,.3); g.add(A.disc(baked[d].texture,k)); g.add(spr(A.glow,"#ffe6c0",k*9,.45)); G.add(g); ticks.push(t2=>{ g.rotation.y=i+t2*.012; });
      label(constRoom(d),plural(n[i],d),where(g),()=>d===DIM?go({lv:"galaxy"},g):travel(d,"",g),5,"big",tall?58:96); });
    if(!keep) O.yaw=0; camera(tall?26:32,1.02,keep); return n; }
  function galaxy(keep){ near=near||picture(DIM,phone()?1024:2048,.55); G.add(A.disc(near.texture,1)); const h=A.hole(1.5); G.add(h); G.add(spr(A.glow,"#ffdca0",11,.3)); ticks.push(h.tick);
    label("The Core",D.now.length?plural(D.now.length)+" on the go":"nothing on the go",()=>V(0,0,0),()=>go({lv:"core"},h),9,"",30,filtering()&&!D.now.some(lit));
    D.now.forEach((it,i)=>{ const s=spr(A.glow,it.own?"#ffd36e":"#ffffff",1.5,lit(it)?1:.2),r=3.2+(i%5)*.75; G.add(s); ticks.push(t=>{ const a=i*2.4+spaceTurn(t,r*1.35); s.position.set(Math.cos(a)*r*1.35,0,Math.sin(a)*r*1.35); }); });
    GENRES.forEach((w,a)=>{ const m=armPos(a,SPACE_R1+3.5); label(WINGS[w].name,"",()=>m,null,1,"arm",0).e.style.color=armColour(a); });
    D.suns.forEach(s=>{ const p=armPos(s.arm,spaceSunR(s),s.k%2?.8:-.6),n=s.items.length,m=s.items.filter(lit).length,own=s.items.filter(i=>i.own).length,b=spr(A.spike,spaceSun(n).colour,5+Math.sqrt(n)*2.1,m?1:.2); b.position.copy(p); G.add(b); s.pos=p;
      label(s.name,filtering()?`${m} of ${n}`:n+(own?` · ${own} yours`:""),()=>p,()=>go({lv:"sun",key:s.key},b),6+n/40,"",18,!m).e.style.color="#"+new THREE.Color(armColour(s.arm)).lerp(new THREE.Color("#fff"),.5).getHexString(); });
    D.links.forEach((l,a)=>{ if(!l.items.length) return; const g=A.station(),p=armPos(a,(SPACE_R1-.5)*1.06,3); g.position.copy(p); g.scale.setScalar(.75); G.add(g); ticks.push(t=>{ g.rotation.y=t*.25+a; }); label("Station",l.items.length+(l.items.length===1?" link":" links"),()=>p,()=>station(l),3,"",16); });
    G.add(new THREE.AmbientLight(0xffffff,.8)); comets(); paths(); if(!keep) O.yaw=.5; camera(wide()<1?37:36,.98,keep); }
  /* The Curator's suggestions, passing through. The tail always points away from the Core, as a comet's does from its sun. */
  function comets(){ constFinds().forEach((f,j)=>{ const h=spr(A.glow,"#c8f5ff",2.2),g=new THREE.BufferGeometry(),n=26,pa=new Float32Array(n*3),ca=new Float32Array(n*3); for(let i=0;i<n;i++){ const k=Math.pow(1-i/n,2); ca.set([.6*k,.9*k,k],i*3); }
      g.setAttribute("position",new THREE.BufferAttribute(pa,3)); g.setAttribute("color",new THREE.BufferAttribute(ca,3)); const l=new THREE.Points(g,new THREE.PointsMaterial({size:1.5,map:A.soft,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})); l.frustumCulled=false; G.add(h,l);
      const turn=.7+j*2.4; ticks.push(t=>{ const a=-t*.05-1-j*1.7,e=.55,r=24*(1-e*e)/(1+e*Math.cos(a))*.8+4,p=h.position; p.set(Math.cos(a+turn)*r,4+Math.sin(a)*3,Math.sin(a+turn)*r); const d=p.clone().normalize(); for(let i=0;i<n;i++) pa.set([p.x+d.x*i*.24,p.y+d.y*i*.24,p.z+d.z*i*.24],i*3); g.attributes.position.needsUpdate=true; });
      label(constShort(f.t),"suggested",where(h),()=>suggestion(f),2-j/10,"",12); }); }
  /* A sun, or the Core, with everything round it. */
  function system(items,color,core,keep){ const n=items.length,step=n>12?1.45:1.9,r0=core?6.2:4,out=r0+Math.max(0,n-1)*step; let want=-1;
    if(core){ const h=A.hole(1.7); G.add(h); G.add(spr(A.glow,"#ffdca0",12,.35)); ticks.push(h.tick); } else { const ball=new THREE.Mesh(new THREE.SphereGeometry(spaceSun(n).r,40,28),new THREE.MeshBasicMaterial({color:spaceSun(n).colour})),halo=spr(A.glow,new THREE.Color(color).lerp(new THREE.Color("#fff"),.15),9,.95); ball.name="sun"; halo.name="sunGlow"; G.add(ball,halo); }
    G.add(new THREE.PointLight(0xfff4e0,1.5,0,0),new THREE.AmbientLight(0x8890c0,.16));
    items.forEach((it,i)=>{ const r=r0+i*step,a0=i*2.399,on=lit(it); circle(r,0xe8d9b0,on?.16:.06); if(!core&&it.st==="want") want=i;
      if(!core&&it.st==="reading"){ const p=V(Math.cos(a0)*r,0,Math.sin(a0)*r),q=new THREE.Mesh(new THREE.SphereGeometry(.5,20,14),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.16})); q.position.copy(p); G.add(q); label(constShort(it.t),"now at the Core",()=>p,()=>show(it),2,"p",14,!on); return; }
      const g=A.planet(it,core?armColour(it.sun.arm):color,ticks); if(!on) g.traverse(o=>{ if(o.material&&o.material.color) o.material.color.multiplyScalar(.22); }); planets[it.id]=g; ticks.push(t=>{ const a=a0+spaceTurn(t,r); g.position.set(Math.cos(a)*r,0,Math.sin(a)*r); }); G.add(g);
      label(constShort(it.t),it.st==="want"?"want next":it.st==="done"?"finished":it.b.fresh?"new":"",where(g),()=>show(it),(it.st==="want"?9:5)-i/50+(it.own?1:0),"p"+(it.own?" own":""),12+g.size*10,!on).g=g; });
    if(want>=0){ const w=new THREE.Mesh(new THREE.RingGeometry(r0-step*.5,r0+(want+.5)*step,96),new THREE.MeshBasicMaterial({color:0x4fd68a,transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false})); w.rotation.x=-Math.PI/2; G.add(w); }
    camera(Math.max(8,out+1.5),.72,keep); }
  /* The Curator's constellation (cyan) and the ones you kept (gold), drawn between the suns their picks belong to. */
  const savedPaths=()=>{ try{ return JSON.parse(localStorage.getItem(PATHS_KEY)||"[]"); }catch(e){ return []; } },PATHS_KEY=DIM==="books"?"rotunda-constellations":"rotunda-constellations-"+DIM;
  function paths(){ const spot=(it,k)=>{ const c=it.st==="reading"||!it.sun.pos?V(0,1.5,0):it.sun.pos.clone(),a=k*2.4; return c.add(V(Math.cos(a)*2.4,1.6,Math.sin(a)*2.4)); };
    savedPaths().forEach(p=>{ const its=(p.ids||[]).map(id=>D.by[id]).filter(Boolean),pts=its.map(spot); if(pts.length<2) return; thread(pts,0xe8c870,.4); const m=pts[0]; label(p.name,"kept",()=>m,null,0,"kept",12); });
    if(CUR.picks.length&&!CUR.tour){ const its=CUR.picks.map(id=>D.by[id]).filter(Boolean),pts=its.map(spot); if(pts.length>1) thread(pts,0x7fe8ff,.85); its.forEach((it,k)=>{ const s=spr(A.spike,"#7fe8ff",3.4); s.position.copy(pts[k]); G.add(s); label(constShort(it.t),"",()=>pts[k],()=>show(it),12-k/10,"cur",10); }); } }
  /* ---------- where we are ---------- */
  function draw(keep){ wipe(); const lv=at.lv; if(lv==="sun"&&!sunOf(at.key)) at={lv:"galaxy"}; const s=at.lv==="sun"?sunOf(at.key):null,solar=at.lv==="sun"||at.lv==="core"; if(at.lv!==lv) keep=false;
    A.plain.visible=solar; A.deep.visible=!solar; field.material.uniforms.k.value=at.lv==="universe"?1.25:.5; field.geometry.setDrawRange(0,at.lv==="universe"?Infinity:lens);
    let h,sub; if(at.lv==="universe"){ const n=universe(keep); h="Your universe"; sub=`${n.reduce((a,b)=>a+b,0)} planets in four galaxies. Tap one to go in.`; }
    else if(at.lv==="galaxy"){ galaxy(keep); h=constRoom(DIM); sub=`${D.suns.length} suns on ${GENRES.length} arms, ${plural(D.items.length)}. Each arm is a bookcase.`; }
    else if(at.lv==="core"){ system(D.now,"#ffd9a0",true,keep); h="The Core"; sub=D.now.length?`${plural(D.now.length)} you have on the go.`:`Nothing on the go. Start one and it comes here.`; }
    else { system(s.items,armColour(s.arm),false,keep); h=s.name; sub=`${plural(s.items.length)} on the ${WINGS[s.w].name} arm. ${s.blurb||"Small groups, sharing one sun."}`; }
    if($(".cst-h").textContent!==h) $(".cst-h").textContent=h; $(".cst-sub").textContent=filtering()&&at.lv!=="universe"?`${(at.lv==="galaxy"?D.items:at.lv==="core"?D.now:s.items).filter(lit).length} match your filter. `+sub:sub;
    const c=[["All rooms",{lv:"universe"}]]; if(at.lv!=="universe") c.push([constRoom(DIM),{lv:"galaxy"}]); if(solar) c.push([h,null]);
    const cr=$(".cst-crumb"); cr.innerHTML=""; if(c.length>1) c.forEach(([t,x],i)=>{ if(i) cr.append(" › "); const end=i===c.length-1,b=document.createElement(end?"span":"button"); b.textContent=t; if(end) b.setAttribute("aria-current","page"); else { b.type="button"; b.onclick=()=>go(x); } cr.append(b); });
    $(".cst-back").hidden=at.lv==="universe"; row(s); size(); ticks.forEach(f=>f(T)); wake(); }
  /* Everything at this level is also in the row along the bottom, so nothing depends on hitting a small target. */
  function row(s){ const f=x=>filtering()?x.filter(lit):x,R=at.lv==="universe"?CAT_DIMS.map(d=>[constRoom(d),"",ROOM_COL[d],()=>d===DIM?go({lv:"galaxy"}):travel(d)])
      :at.lv==="galaxy"?[["The Core",f(D.now).length,"#ffd36e",()=>go({lv:"core"})]].concat(constFinds().map(x=>["☄ "+constShort(x.t),"","#c8f5ff",()=>suggestion(x)]),D.suns.filter(x=>f(x.items).length).map(x=>[x.name,f(x.items).length,armColour(x.arm),()=>go({lv:"sun",key:x.key})]),D.links.filter(l=>l.items.length).map(l=>[l.name+" station",l.items.length,"#cfd6e6",()=>station(l)]))
      :f(at.lv==="core"?D.now:s.items).map(i=>[constShort(i.t),"",i.own?"#f2cf6b":armColour(i.sun.arm),()=>show(i)]);
    const box=$(".cst-row"),x=box.scrollLeft,same=box.dataset.k===at.lv+(at.key||""); box.dataset.k=at.lv+(at.key||""); box.innerHTML=""; R.forEach(([t,n,c,go2])=>{ const b=document.createElement("button"); b.type="button"; b.style.setProperty("--c",c); b.append(t); if(n!==""){ const i=document.createElement("i"); i.textContent=" "+n; b.append(i); } b.onclick=go2; box.append(b); }); box.scrollLeft=same?x:0; }
  function redraw(){ const id=cardIt&&cardIt.id; draw(true); follow=null; if(id&&D.by[id]&&!cardEl.hidden){ cardIt=D.by[id]; renderCard(cardIt); follow=planets[cardIt.id]||null; if(!follow){ O.tt.set(0,0,0); O.to=O.home; } } else if(id) closeCard(); }
  const fade=(f,t,ms)=>$(".cst-veil").animate(f,{duration:ms,fill:"forwards"});
  function leave(obj,done){ busy=true; closeCard(); if(obj){ O.tt.copy(obj.getWorldPosition(V())); O.to=Math.max(4,O.dist*.3); } else O.to=O.dist*1.3; wake(); fade([{opacity:0},{opacity:0,offset:.35},{opacity:1}],0,520).onfinish=done; }
  function go(to,obj,then){ if(busy||!CONST.open) return; panel("",false); const swap=()=>{ if(!CONST.open) return; at=to; draw(); if(then) then(); }; if(still){ closeCard(); swap(); return; }
    leave(obj,()=>{ swap(); busy=false; fade([{opacity:1},{opacity:0}],0,420); }); }
  /* Into another room's galaxy: the page reloads as that room, and its galaxy opens on arrival. */
  function travel(d,id,obj){ if(busy) return; const off=()=>{ if(id) store.set(CONST_GOTO_KEY,{id,at:Date.now()}); viewCarry("space"); store.set("reading-room-dimension",d); location.reload(); }; if(still) off(); else leave(obj,off); }
  const up=()=>{ if(!cardEl.hidden) closeCard(); else if(at.lv==="galaxy") go({lv:"universe"}); else if(at.lv!=="universe") go({lv:"galaxy"}); };
  /* ---------- the card ---------- */
  function show(it){ if(!it) return; const core=it.st==="reading",right=core?at.lv==="core":at.lv==="sun"&&sunOf(at.key)===it.sun; clearTimeout(arrive);
    if(!right) return go(core?{lv:"core"}:{lv:"sun",key:it.sun.key},null,()=>{ const s=()=>{ if(CONST.open&&D.by[it.id]) show(D.by[it.id]); }; if(still) s(); else arrive=setTimeout(s,500); });
    cardIt=it; renderCard(it); follow=planets[it.id]||null; if(follow) O.to=follow.size*(it.moons.length?12:9); wake(); }
  function coverURL(b){ try{ const o=books3d.find(x=>x.b.id===b.id); if(!o) return ""; const t=coverTexture(o),c=t.image,u=c.toDataURL?c.toDataURL("image/jpeg",.85):""; t.dispose(); return u; }catch(e){ return ""; } }
  function nearest(it){ const Ts=CX.TAGS[it.id]||{},mine=new Set(constThemes(it.b)); return D.items.filter(o=>o!==it).map((o,i)=>{ const linked=(it.b.like||[]).includes(o.id)||(o.b.like||[]).includes(it.id),shared=constThemes(o.b).filter(t=>mine.has(t)).length,mood=Ts.mood&&(CX.TAGS[o.id]||{}).mood===Ts.mood; return {o,s:(linked?14:0)+(o.sun===it.sun?6:0)+shared*4+(mood?3:0)-i/1000,why:linked?"recommended together":shared?"shared theme":"nearby"}; }).filter(x=>x.s>3).sort((a,b)=>b.s-a.s).slice(0,5); }
  /* Screening Room: "Start watching" marks the title Watching and opens it on your service (its app, on a phone or tablet).
     A real link, not a script, so phones and pop-up blockers treat it as the tap that opens the service. */
  const svcTip=w=>w.how==="title"?`Opens it on ${w.svc}`:w.how==="search"?`Searches ${w.svc} for it`:`Opens ${w.svc}; its page for this title is not known`;
  function svcBtn(b,start){ const w=DIM==="screen"&&typeof startWatchLink==="function"?startWatchLink(b):null; if(!w) return start?`<button type="button" class="tool-btn" data-start="1">◎ ${CX.V.start}</button>`:"";
    return `<a class="tool-btn cst-watch${start?" cst-primary":""}" data-${start?"start":"watch"}="1" data-svc="${esc(w.svc)}" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer" title="${esc(svcTip(w))}">▶ ${start?CX.V.start:"Watch"} on ${esc(w.svc)}</a>`; }
  const ST={reading:"On the go now",want:"Want next",done:"Finished"},plate=h=>{ cardEl.innerHTML=`<button type="button" class="cst-close" aria-label="Close">×</button>`+h; cardEl.hidden=false; el.classList.add("cardopen"); panel("",false); size(); wake(); };
  function renderCard(it){ const b=it.b,ser=!!b.series,img=coverURL(b),onList=myList.includes(b.id),reading=it.st==="reading",also=constThemes(b).slice(1).map(t=>CX.SYS[t].name),home=groupHome(b),g=CX.TAGS[b.id]||{},top=cardEl.dataset.id===b.id?cardEl.scrollTop:0,focus=cardEl.contains(document.activeElement)&&document.activeElement.dataset;
    const more=`<button type="button" class="tool-btn cst-primary" data-read="1">${reading&&DIM!=="music"&&!ser?"▶ Resume":ser?"Open the series":CX.V.more}</button>`,play=DIM==="music"?albumPlayLinks(b,"tool-btn cst-play"):"";
    plate(`<div class="cst-cv">${img?`<img src="${img}" alt="">`:`<div class="cst-cvph" style="--c:${WINGS[b.w].color}">${esc(b.st||b.t)}</div>`}</div><div class="cst-meta"><h3>${esc(b.t)}</h3><p class="cst-a">${esc([b.a,b.y].filter(Boolean).join(" · "))}</p><p class="cst-st">${[it.own?`<b class="cst-gold">★ ${ser?"Some yours":"Yours"}</b>`:"",ST[it.st]||"Not started",b.fresh?`<b class="cst-new">New</b>`:"",esc([g.mood,g.commit].filter(Boolean).join(" · "))].filter(Boolean).join(" · ")}</p><p>${esc(b.hook||b.why||"")}</p>
      <div class="cst-acts">${play}${more}${ser?"":reading?svcBtn(b,false)+`<button type="button" class="tool-btn" data-done="1">✓ Finished</button>`:svcBtn(b,true)}<button type="button" class="tool-btn" data-list="1" aria-pressed="${onList}">${onList?"✓ On my list":"＋ My list"}</button>${ser?"":`<button type="button" class="tool-btn" data-own="1" aria-pressed="${it.own}">${it.own?"★ Yours":"☆ Mark as mine"}</button>`}<button type="button" class="tool-btn" data-go="1">On the shelf</button></div>
      <p class="cst-a">${esc(home.name)}${also.length?`, also ${esc(also.join(", "))}`:""}</p>
      ${it.moons.length?`<h4>${ser?"Its moons: the books in this series":"Its moons: standout tracks"}</h4><ul class="cst-moons">${it.moons.map(m=>`<li>${m.id&&BY_ID[m.id]?`<button type="button" data-vol="${esc(m.id)}">${esc(m.t)}</button>`:esc(m.t)}${m.own?` <b class="cst-gold">★ yours</b>`:""}${ST[m.st]?` <span>${ST[m.st].toLowerCase()}</span>`:""}</li>`).join("")}</ul>`:""}
      <h4>Close to it</h4><ul class="cst-near">${nearest(it).map(x=>`<li><button type="button" data-cst="${esc(x.o.id)}" title="${x.why}">${x.o.own?"★ ":""}${esc(constShort(x.o.t))}</button></li>`).join("")}</ul></div>`);
    cardEl.dataset.id=b.id; cardEl.scrollTop=top; if(focus){ const k=Object.keys(focus)[0],f=k&&cardEl.querySelector(`[data-${k}]`)||cardEl.querySelector(".cst-close"); if(f) f.focus({preventScroll:true}); } }
  function station(l){ cardIt=null; follow=null; plate(`<div class="cst-meta"><h3>${esc(l.name)} station</h3><p class="cst-a">Podcasts, channels, newsletters and sites</p><ul class="cst-moons">${l.items.map(b=>`<li><button type="button" data-vol="${esc(b.id)}">${esc(b.st||b.t)}</button> <span>${esc((KINDS[b.kind]||{}).label||"")}</span></li>`).join("")}</ul></div>`); cardEl.dataset.id=""; cardEl.scrollTop=0; }
  function suggestion(f){ cardIt=null; follow=null; plate(`<div class="cst-meta"><h3>${esc(f.t)}</h3><p class="cst-a">${esc([f.a,f.y].filter(Boolean).join(" · "))}</p><p>${esc(findReason(f)||f.hook||"")}</p><div class="cst-acts"><button type="button" class="tool-btn cst-primary" data-fkeep="${esc(f.id)}">Keep</button><button type="button" class="tool-btn" data-flater="${esc(f.id)}">Later</button><button type="button" class="tool-btn" data-fno="${esc(f.id)}">Not for me</button></div><p class="cst-a">A suggestion from the Curator. Keep it and it joins your shelves as a planet.</p></div>`); cardEl.dataset.id=""; cardEl.scrollTop=0; }
  function closeCard(){ clearTimeout(arrive); if(cardEl.hidden) return; const had=cardEl.contains(document.activeElement); cardEl.hidden=true; cardIt=null; el.classList.remove("cardopen"); if(follow){ follow=null; O.tt.set(0,0,0); O.to=O.home; } if(had) $(".cst-h").focus({preventScroll:true}); size(); wake(); }
  cardEl.addEventListener("click",e=>{ const t=e.target.closest("button,a[data-start],a[data-watch]"); if(!t||t.dataset.watch||t.dataset.np) return; if(t.classList.contains("cst-close")){ closeCard(); return; }
    const d=t.dataset; if(d.vol){ const b=BY_ID[d.vol]; if(b) showReader(b); return; } if(d.cst){ show(D.by[d.cst]); return; }
    const fid=d.fkeep||d.flater||d.fno; if(fid){ const f=findsNow().show.find(x=>x.id===fid); if(f){ if(d.fkeep) toast(findsKeep(f)?`Kept "${f.t}"`:`"${f.t}" couldn't be kept. Try again.`); else if(d.flater){ findsSetLater(f,Date.now()+LATER_DAYS*864e5); toast(`"${f.t}" is set aside for four weeks`); } else { findsNotForMe(f); toast(`"${f.t}" won't be offered again`); } findsChanged(); } closeCard(); refresh(); return; }
    const it=cardIt,b=it&&it.b; if(!b) return;
    if(d.read) showReader(b);
    else if(d.done||d.start){ const go2=()=>setJourney(b.id,d.start?{st:"reading",done:""}:{st:"done",done:(JR[b.id]||{}).done||todayISO()});
      /* a precaution: the card is redrawn when the status changes, so do that just after the browser has taken the link (Chromium follows it either way) */
      if(t.tagName==="A") setTimeout(go2,0); else go2(); }
    else if(d.list){ toggleList(b.id); refresh(); }
    else if(d.own){ setOwned(b.id,!it.own); refresh(); }
    else if(d.go) { constClose(); setTimeout(()=>{ try{ const o=books3d.find(x=>x.b.id===b.id); if(o) goToBook(o); }catch(err){} },450); } });
  /* ---------- search: groups and items here, then the other rooms ---------- */
  const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  function find(q){ const w=norm(q).split(/\s+/).filter(Boolean),has=s=>w.every(x=>s.includes(x)),H=[]; if(!w.length||q.trim().length<2) return null;
    D.suns.forEach(s=>{ const names=s.keys.map(k=>CX.SYS.find(x=>x.key===k).name); if(has(norm(s.name+" "+names.join(" ")))) H.push([s.name,"A sun in "+constRoom(DIM),()=>go({lv:"sun",key:s.key})]); });
    const hit=[],rest=[]; D.items.forEach(i=>{ if(has(norm(i.t+" "+i.a+" "+i.moons.map(m=>m.t).join(" ")))) hit.push(i); else if(has(norm([i.t,i.a,(i.b.tags||[]).join(" "),(groupHome(i.b)||{}).name].join(" ")))) rest.push(i); });
    hit.concat(rest).forEach(i=>H.push([(i.own?"★ ":"")+i.t,[i.a,constRoom(DIM)].filter(Boolean).join(" · "),()=>show(i)]));
    CAT_DIMS.filter(d=>d!==DIM).forEach(d=>constOther(d).forEach(i=>{ if(has(norm(i.t+" "+i.a))) H.push([i.t,[i.a,constRoom(d)].filter(Boolean).join(" · "),()=>travel(d,i.id)]); })); return H; }
  qi.addEventListener("input",()=>{ const H=find(qi.value); if(!H){ res.hidden=true; return; } res.innerHTML=H.length?"":`<p role="status">Nothing in your rooms matches that.</p>`;
    H.slice(0,8).forEach(([t,s,f])=>{ const b=document.createElement("button"); b.type="button"; b.innerHTML=`${esc(t)}<small>${esc(s)}</small>`; b.onclick=()=>{ res.hidden=true; qi.value=""; f(); }; res.append(b); }); if(H.length>8){ const p=document.createElement("p"); p.textContent=`and ${H.length-8} more`; res.append(p); } res.hidden=false; });
  qi.addEventListener("keydown",e=>{ if(e.key==="Enter"){ const f=res.querySelector("button"); if(f&&!res.hidden) f.click(); } if(e.key==="Escape"){ e.stopPropagation(); res.hidden=true; qi.value=""; qi.blur(); } });
  /* ---------- drawing ---------- */
  function size(){ const w=innerWidth,h=innerHeight,r=x=>x.getBoundingClientRect(); bars={top:r($(".cst-top")).height-34,bottom:h-72,card:cardEl.hidden?null:r(cardEl)}; if(cv.dataset.s!==w+"x"+h){ cv.dataset.s=w+"x"+h; rd.setSize(w,h,false); L.forEach(o=>{ o.w=0; }); } cam.aspect=w/h; const t=w<900?Math.min(bars.top,h*.3):90; cam.setViewOffset(w,h,0,-(t-74)/2,w,h); }
  function place(){ const W=innerWidth,H=innerHeight,done=bars.card?[[bars.card.left,bars.card.top,bars.card.right,bars.card.bottom]]:[],near2=O.home/O.dist; L.sort((a,b)=>b.pri-a.pri).forEach(o=>{ if(!o.w){ o.w=o.e.offsetWidth; o.h=o.e.offsetHeight; } const p=o.pos().clone().project(cam); if(p.z>1||(follow&&o.g===follow)){ o.e.style.visibility="hidden"; return; }
      const x=(p.x+1)/2*W,y=(1-p.y)/2*H,g=o.gap*Math.min(2.4,Math.max(.8,near2)); let ok=null; for(const [dx,dy] of [[0,g],[0,-g-o.h],[o.w/2+12,-o.h/2],[-o.w/2-12,-o.h/2]]){ let l=x-o.w/2+dx,t=y+dy; if(l<6&&l>-o.w*.45) l=6; if(l+o.w>W-6&&l<W-o.w*.55) l=W-6-o.w; const r=[l,t,l+o.w,t+o.h]; if(l<0||r[2]>W||t<bars.top||r[3]>bars.bottom||done.some(d=>r[0]<d[2]&&r[2]>d[0]&&r[1]<d[3]&&r[3]>d[1])) continue; ok=r; break; }
      if(!ok){ o.e.style.visibility="hidden"; return; } done.push(ok); o.e.style.visibility=""; o.e.style.transform=`translate(${ok[0].toFixed(1)}px,${ok[1].toFixed(1)}px)`; }); }
  function render(dt){ T+=still?0:dt; ticks.forEach(f=>f(T)); if(follow) O.tt.copy(follow.position); const k=still?1:1-Math.exp(-dt*5); O.tg.lerp(O.tt,follow?Math.min(1,k*1.6):k); O.dist+=(O.to-O.dist)*k; if(!drag){ O.yaw+=O.vy*dt; O.vy*=Math.exp(-dt*2.2); if(Math.abs(O.vy)<.002) O.vy=0; }
    const cp=Math.cos(O.pitch),lift=innerWidth<900&&!cardEl.hidden&&follow?O.dist*.2:0; cam.position.set(O.tg.x+Math.sin(O.yaw)*cp*O.dist,O.tg.y+Math.sin(O.pitch)*O.dist,O.tg.z+Math.cos(O.yaw)*cp*O.dist); cam.lookAt(O.tg.x,O.tg.y-lift,O.tg.z); cam.updateMatrixWorld(); rd.render(sc,cam); place();
    $(".cst-fit").hidden=!!follow||!cardEl.hidden||(Math.abs(O.to-O.home)<O.home*.08&&Math.abs(O.pitch-O.homePitch)<.12); }
  /* Full speed while you are using it, slower after a minute, and only on a change when motion is reduced or a reader is open on top.
     If the device struggles, the picture gets a little softer instead of jerky. */
  let raf=0,ema=16,slow=0; const moving=()=>drag||busy||Math.abs(O.to-O.dist)>O.home*.002||O.tg.distanceToSquared(O.tt)>1e-4||O.vy;
  function loop(now){ raf=requestAnimationFrame(loop); const gap=now-last; if(!readerEl.hidden){ last=now; return; } if(!dirty&&!moving()){ if(still){ last=now; return; } if(now-woke>60000&&gap<90) return; }
    last=now; dirty=false; if(gap<200&&now-woke<60000){ ema+=(gap-ema)*.05; if(ema>30&&++slow>60&&rd.getPixelRatio()>1){ slow=0; ema=16; rd.setPixelRatio(Math.max(1,rd.getPixelRatio()-.5)); cv.dataset.s=""; size(); } } render(Math.min(.05,gap/1000)); }
  let woke=performance.now(); ["pointerdown","pointermove","wheel","keydown"].forEach(t=>el.addEventListener(t,()=>{ woke=performance.now(); dirty=true; },{passive:true,capture:true}));
  /* ---------- touch, mouse and keys ---------- */
  function zoom(f,cx,cy){ if(busy) return; wake(); const n=O.to*f,ax=(cx==null?innerWidth/2:cx)/innerWidth*2-1,ay=1-(cy==null?innerHeight/2:cy)/innerHeight*2; if(follow){ if(f>1&&n>O.home*.6) closeCard(); else O.to=Math.max(follow.size*4,n); return; }
    if(n>O.max&&f>1){ if(at.lv!=="universe"&&cardEl.hidden) up(); else O.to=O.max; return; }
    if(n<O.min&&f<1&&(at.lv==="universe"||at.lv==="galaxy")){ const v=picks.map(p=>{ const q=p.pos().clone().project(cam); return [Math.hypot(q.x-ax,q.y-ay),p]; }).filter(x=>x[0]<(at.lv==="universe"?2:.6)).sort((a,b)=>a[0]-b[0])[0]; if(v){ v[1].act(); return; } } O.to=Math.max(O.min,n); }
  cv.addEventListener("pointerdown",e=>{ try{ cv.setPointerCapture(e.pointerId); }catch(x){} P.set(e.pointerId,[e.clientX,e.clientY]); drag={x:e.clientX,y:e.clientY,m:0}; O.vy=0; pinch=0; res.hidden=true; panel("",false); stopTour(); });
  cv.addEventListener("pointermove",e=>{ if(!P.has(e.pointerId)||!drag) return; const o=P.get(e.pointerId),dx=e.clientX-o[0],dy=e.clientY-o[1]; P.set(e.pointerId,[e.clientX,e.clientY]); if(P.size===2){ const [a,b]=[...P.values()],d=Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])); if(pinch) zoom(pinch/d,(a[0]+b[0])/2,(a[1]+b[1])/2); pinch=d; if(drag) drag.m=99; return; }
    drag.m+=Math.abs(dx)+Math.abs(dy); O.yaw-=dx*.006; O.vy=still?0:-dx*.12; O.pitch=Math.max(.08,Math.min(1.5,O.pitch+dy*.005)); });
  const end=e=>{ const tap=drag&&drag.m<8&&P.size===1&&e.type==="pointerup"; P.delete(e.pointerId); if(!P.size) drag=null; pinch=0; if(!tap||busy) return; const x=e.clientX,y=e.clientY;
    const hit=L.find(o=>{ if(!o.act||o.e.style.visibility==="hidden") return false; const b=o.e.getBoundingClientRect(); return x>b.left-4&&x<b.right+4&&y>b.top-4&&y<b.bottom+4; }); if(hit){ hit.act(); return; }
    const n=picks.map(p=>{ const q=p.pos().clone().project(cam); return [q.z>1?1e9:Math.hypot((q.x+1)/2*innerWidth-x,(1-q.y)/2*innerHeight-y),p]; }).sort((a,b)=>a[0]-b[0])[0]; if(n&&n[0]<34) n[1].act(); else closeCard(); };
  cv.addEventListener("pointerup",end); cv.addEventListener("pointercancel",end); cv.addEventListener("wheel",e=>{ e.preventDefault(); zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.003),e.clientX,e.clientY); },{passive:false}); ["gesturestart","gesturechange"].forEach(t=>cv.addEventListener(t,e=>e.preventDefault(),{passive:false}));
  /* Keys belong to this view while it is open, never to the room behind it. Typing in a field still works. */
  const onKey=e=>{ if(!readerEl.hidden) return; if(DRAWERS().some(d=>d.classList.contains("open"))){ if(e.key==="Escape"&&!e.defaultPrevented&&!(e.target.id==="catSearch"&&e.target.value)){ e.preventDefault(); e.stopPropagation(); closeDrawers(); $(".cst-menu").focus({preventScroll:true}); } return; } const field=/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||""); if(e.key==="Escape"){ if(field&&e.target===qi) return; e.preventDefault(); e.stopPropagation(); if(panelOpen()) panelShut(); else if(!curPanel.hidden) curatorPanel(false); else if(!cardEl.hidden) closeCard(); else if(at.lv==="sun"||at.lv==="core") up(); else constClose(); return; }
    if(field) return; e.stopPropagation(); if(e.metaKey||e.ctrlKey||e.altKey) return; const k={ArrowLeft:()=>{ O.yaw-=.15; },ArrowRight:()=>{ O.yaw+=.15; },ArrowUp:()=>{ O.pitch=Math.min(1.5,O.pitch+.08); },ArrowDown:()=>{ O.pitch=Math.max(.08,O.pitch-.08); },"+":()=>zoom(.8),"=":()=>zoom(.8),"-":()=>zoom(1.25)}[e.key]; if(k){ e.preventDefault(); k(); wake(); } };
  window.addEventListener("keydown",onKey,true); let was=wide()<1; const onResize=()=>{ size(); if(was!==wide()<1){ was=wide()<1; draw(); } wake(); }; window.addEventListener("resize",onResize);
  $(".cst-back").onclick=up; $(".cst-fit").onclick=()=>{ O.to=O.home; O.pitch=O.homePitch; O.vy=0; wake(); };
  /* ---------- the Curator as navigator: ask, and the picks become a constellation you can tour or keep ---------- */
  const CUR_HINT={books:"Ask me for anything: “something short and playful for tonight”, “what should an AI lead read first?”.",music:"Ask me for anything: “something calm for deep work”, “a Welsh evening”.",screen:"Ask me for anything: “a gripping film for tonight”, “something about endurance”, “a series to binge this weekend”.",games:"Ask me for anything: “something relaxing after work”, “a long campaign for the holidays”."}[DIM]||"Ask me for anything.";
  const cw=document.createElement("div"); cw.className="cst-cur"; cw.innerHTML=`<button type="button" class="cst-cur-btn" aria-label="Ask the ${CUR_NAME}" aria-expanded="false"><span class="cst-cur-face" aria-hidden="true"></span><span class="cst-cur-lab">${CUR_NAME}</span></button>
    <div class="cst-cur-panel" hidden><p class="cst-cur-say" role="status">${CUR_HINT}</p><form class="cst-cur-form"><input type="text" aria-label="Ask the ${CUR_NAME}" placeholder="Ask the ${CUR_NAME}…" autocomplete="off"><button type="submit" class="tool-btn">Ask</button></form>
    <div class="cst-cur-acts" hidden><button type="button" class="tool-btn" data-tour="1">▶ Tour</button><button type="button" class="tool-btn" data-keep="1">☆ Keep this constellation</button><button type="button" class="tool-btn" data-clear="1">Clear</button></div></div>`; el.appendChild(cw);
  const curBtn=cw.querySelector(".cst-cur-btn"),curPanel=cw.querySelector(".cst-cur-panel"),curSay=cw.querySelector(".cst-cur-say"),curActs=cw.querySelector(".cst-cur-acts"),curIn=cw.querySelector("input"),curLab=cw.querySelector(".cst-cur-lab"),say=t=>{ curSay.textContent=t; };
  function curatorPanel(on){ curPanel.hidden=!on; curBtn.setAttribute("aria-expanded",String(on)); }
  curBtn.onclick=()=>{ if(CUR.tour){ stopTour(); curatorPanel(true); return; } curatorPanel(curPanel.hidden); if(!curPanel.hidden){ panel("",false); setTimeout(()=>curIn.focus(),50); } };
  function stopTour(){ if(!CUR.tour) return; clearTimeout(CUR.tour); CUR.tour=null; el.classList.remove("touring"); curLab.textContent=CUR_NAME; curBtn.setAttribute("aria-label","Ask the "+CUR_NAME); }
  cw.querySelector(".cst-cur-form").addEventListener("submit",async e=>{ e.preventDefault(); const q=curIn.value.trim(); if(!q) return; stopTour(); if(!LIB.sample){ say("I can't reach my notes from here just now. Try again in a moment, or use search and the filters."); return; }
    say("Charting a course…"); const list=D.items.slice(),lines=list.map((it,i)=>{ const g=CX.TAGS[it.id]||{}; return `${i}|${it.t}|${it.a}|${(groupHome(it.b)||{}).chart||""}|${g.mood||""}|${g.commit||""}${it.own?"|his":""}${it.st==="reading"?`|${CX.V.ing} now`:""}${it.b.fresh?"|new":""}`; }).join("\n");
    const prompt=`You are the ${CUR_NAME} of Chris's ${ROOMS[DIM].name}, guiding him through it as a galaxy of ${CX.V.nouns}. Chris is a new director in a DevOps organisation and an AI lead in Wales; he loves AI, science fiction, science, leadership and running. Items marked "his" are ones he owns.\n\nHis request: "${q}"\n\n${CX.V.nouns[0].toUpperCase()+CX.V.nouns.slice(1)} (index|title|${CX.V.who}|group|mood|time|flags):\n${lines}\n\nChoose 1 to 6 ${CX.V.nouns} that best answer him, in a sensible order to enjoy or explore. Reply with JSON only: {"name":"a short evocative constellation name, 2-4 words","say":"what you tell him, at most 60 words, warm and specific, British spelling","picks":[indices]}.`;
    try{ const r=await LIB.sample(prompt,{cache:false,modelTier:"default"}); if(!CONST.open) return; const txt=String(r&&r.text||""),js=JSON.parse(txt.slice(txt.indexOf("{"),txt.lastIndexOf("}")+1)); CUR.picks=(js.picks||[]).map(Number).filter(i=>i>=0&&i<list.length).slice(0,6).map(i=>list[i].id); CUR.name=String(js.name||"Your constellation").slice(0,40);
      say(String(js.say||"Here's what I'd look at.")); curActs.hidden=!CUR.picks.length; curActs.querySelector("[data-keep]").textContent="☆ Keep this constellation"; if(CUR.picks.length){ if(at.lv==="galaxy"){ closeCard(); redraw(); } else go({lv:"galaxy"}); } }
    catch(err){ if(CONST.open) say("I lost the thread there. Could you ask me again?"); } });
  curActs.addEventListener("click",e=>{ const t=e.target.closest("button"); if(!t) return; if(t.dataset.clear){ stopTour(); CUR.picks=[]; curActs.hidden=true; redraw(); }
    else if(t.dataset.keep){ const all=savedPaths(); if(!all.some(p=>p.name===CUR.name&&String(p.ids)===String(CUR.picks))) all.push({name:CUR.name,ids:CUR.picks,at:Date.now()}); try{ localStorage.setItem(PATHS_KEY,JSON.stringify(all.slice(-12))); }catch(err){} t.textContent="★ Kept in your sky"; redraw(); }
    else if(t.dataset.tour){ stopTour(); let k=0; el.classList.add("touring"); curLab.textContent="■ Stop tour"; curBtn.setAttribute("aria-label","Stop the tour"); if(phone()) curatorPanel(false); const step=()=>{ const it=D.by[CUR.picks[k++]]; if(!it){ stopTour(); curatorPanel(true); say("That's the tour. Tap any planet to open it."); return; } CUR.tour=setTimeout(step,still?9000:8000); say(`${k}. ${it.t}. ${it.b.hook||it.b.why||""}`); show(it); }; step(); } });
  /* ---------- in step with the shelves, whatever changed them: this card, the reader, the room, Jarvis or another device ---------- */
  const sign=()=>D.items.map(i=>i.id+i.st+(i.own?1:0)+i.g+i.moons.map(m=>(m.own?1:0)+(m.st||"")).join("")).join("|")+D.links.map(l=>l.items.length)+myList.length; let was2=sign();
  function refresh(force){ D=constData(); const s=sign(); if(s===was2&&!force){ redraw(); return; } was2=s; applyFilter(); }
  const onStates=()=>{ const before=was2; D=constData(); was2=sign(); if(was2!==before) applyFilter(); };
  window.addEventListener("bookstates",onStates); CONST.refresh=()=>refresh(true);
  /* Where you are: for the way back, and for the shelf that matches. */
  CONST.place=()=>{ const it=cardEl.hidden?null:cardIt,s=at.lv==="sun"?sunOf(at.key):null; return {at:Object.assign({},at),id:it?it.id:"",w:it?it.b.w:s?s.w:""}; };
  CONST.show=id=>{ if(!D.by[id]) D=constData(); const it=D.by[id]; if(it) show(it); return !!it; };
  /* A phone may take the graphics back while the app is in the background: draw again from the same place. Twice in a minute, and it gives up. */
  cv.addEventListener("webglcontextlost",e=>{ e.preventDefault(); if(!CONST.open||!el.isConnected) return; const p=CONST.place(),t=Date.now(),again=t-(CONST.lost||0)>60000; CONST.lost=t; if(!again){ constFail(); return; } constClose();
    const w=()=>{ if(document.hidden){ document.addEventListener("visibilitychange",w,{once:true}); return; } setTimeout(()=>{ if(!PLACES.current) constOpen(p); },500); }; w(); });
  /* A read-only view for the automated tests, plus showing an item by its id. */
  CONST.test={ sunColours:()=>["sun","sunGlow"].map(n=>"#"+G.getObjectByName(n).material.color.getHexString()), snapshot:()=>({ orbiting:BOOKS.filter(b=>!b.series&&D.by[b.id]&&(D.by[b.id].moons.find(m=>m.id===b.id)||D.by[b.id]).st==="reading").map(b=>b.id), golden:BOOKS.filter(b=>!b.series&&D.by[b.id]&&(D.by[b.id].moons.find(m=>m.id===b.id)||D.by[b.id]).own).map(b=>b.id) }),
    select:id=>{ const it=D.by[id]; if(it) show(it); return it?D.items.indexOf(it):-1; }, at:()=>Object.assign({busy,follow:!!follow},at), data:()=>D, view:()=>({yaw:O.yaw,pitch:O.pitch,to:O.to,home:O.home}), go, planets:()=>Object.keys(planets), counts:()=>CAT_DIMS.map(d=>d===DIM?D.items.length:constOther(d).length) };
  CONST.close=()=>{ stopTour(); clearTimeout(arrive); cancelAnimationFrame(raf); constInert(false); document.removeEventListener("click",shut); window.removeEventListener("bookstates",onStates); window.removeEventListener("keydown",onKey,true); window.removeEventListener("resize",onResize); CONST.test=CONST.refresh=CONST.close=null; el.classList.remove("on"); document.body.classList.remove("const-open"); try{ if(back&&document.contains(back)) back.focus({preventScroll:true}); }catch(e){}
    setTimeout(()=>{ try{ wipe(); Object.values(baked).concat(near||[]).forEach(t=>t.dispose()); sc.traverse(o=>{ if(o.geometry&&!o.isSprite) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); rd.dispose(); rd.forceContextLoss(); }catch(e){} el.remove(); },420); };
  const first=constGoto||o.id; constGoto=""; draw(); applyFilter(); if(o.arm>=0){ const p=armPos(o.arm,18); O.yaw=Math.atan2(p.x,p.z); } render(0); constInert(true); raf=requestAnimationFrame(loop); $(".cst-h").focus({preventScroll:true}); if(first&&D.by[first]) show(D.by[first]); }
let constGoto=CONST_GOTO;
function constClose(){ if(!CONST.open) return; try{ CONST.left=Object.assign(CONST.place(),{w:currentGenre()}); }catch(e){} CONST.open=false; window.__constOpen=false; try{ if(!readerEl.hidden) hideReader(); }catch(e){} try{ if(CONST.close) CONST.close(); }catch(e){ console.warn(e); } PERF.lastIn=performance.now(); }
/* Something left or joined the shelves while the view is open: it is drawn again from the same viewpoint (REQ-245). */
let constTimer; function constChanged(){ clearTimeout(constTimer); if(CONST.open) constTimer=setTimeout(()=>{ if(!CONST.open) return; if(!readerEl.hidden) return constChanged(); try{ CONST.refresh(); }catch(e){ console.warn(e); } },300); }
const constFinds=()=>{ try{ return findsNow().show; }catch(e){ return []; } };
/* The everyday jobs, over the space view: the library's own panels, so there is one of each (REQ-257). */
function constMenu(){ const tap=id=>()=>document.getElementById(id).click(),L=[["New for you",openFinds],["＋ Add to shelves",tap("openAdd")],["My list",tap("openList")],["Every "+CX.V.noun+", as a list",tap("openCat")],["Refresh the shelves",openShelves]];
  if(DIM==="books") L.push(["📓 My notebooks",tap("openNb")]); PLACES.list.filter(p=>!p.hidden).forEach(p=>L.push([(p.icon||"")+" "+p.name,()=>placeOpen(p.id)]));
  [["musicBtn","♪ Music"],["ambBtn","🔥 Room sounds"]].forEach(([id,l])=>{ if(document.getElementById(id)) L.push([l,tap(id)]); }); L.push(["What everything means","key"]); return L; }
function constUI(){ if(!CX.ok) return; try{ viewUI(); }catch(e){ console.warn("switch",e); }
  if(VIEW_FIRST.first==="space"){ const w=()=>{ if(!document.getElementById("loading").classList.contains("done")){ setTimeout(w,100); return; } setTimeout(()=>{ if(PLACES.current||!constOpen()) viewVeil(false); },60); }; w(); } }

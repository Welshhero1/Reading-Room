
/* =====================================================================
   v2 layer (14 Nov 2026): reading journey, account sync, ambience
   ===================================================================== */
{ const _ec=ensureCover; ensureCover=function(o){ const was=o.cover; _ec(o); if(!was) bookGroups(o); }; }
function runLazy(){ const todo=books3d.filter(o=>o.lazy); if(!todo.length) return; const g=currentGenre(); todo.sort((a,b)=>(a.caseKey===g?0:1)-(b.caseKey===g?0:1));
  const t0=performance.now(); let i=0; while(i<todo.length&&performance.now()-t0<8){ const o=todo[i++]; o.lazy=false; try{ applyBookLook(o); }catch(e){} } setTimeout(runLazy,40); }

/* ---------- reading journey ---------- */
const JR_KEY="reading-room-journey-v1";
let JR=store.get(JR_KEY,{})||{};
/* One-off migration: the old stored reading list becomes Want (REQ-089). Then the list is always the journey's view. */
{ const legacy=store.get("reading-room-list-v1",null);
  if(Array.isArray(legacy)&&legacy.length){ const now=Date.now(),P=migrateList(legacy,JR,now); Object.keys(P).forEach(id=>{ JR[id]=nextJourney(JR[id],P[id],now,new Date().toISOString().slice(0,10)); }); store.set(JR_KEY,JR); }
  if(legacy!==null&&!(Array.isArray(legacy)&&!legacy.length)) store.set("reading-room-list-v1",[]); }
myList=listFromJourney(JR);
const todayISO=()=>new Date().toISOString().slice(0,10);
const daysTo=iso=>Math.ceil((new Date(iso+"T00:00:00")-Date.now())/864e5);
function setJourney(id,patch){ const now=Date.now(),j=nextJourney(JR[id],patch,now,todayISO());
  /* a removal is sent as a deletion marker, so a device holding an older copy cannot bring it back (REQ-174) */
  if(!j){ delete JR[id]; syncPush("journey",id,journeyTomb(now)); } else { JR[id]=j; syncPush("journey",id,j); }
  store.set(JR_KEY,JR); saveList(); try{ if(has3D&&scene) refreshRibbons(); }catch(e){} updateBrand(); if(listDrawer.classList.contains("open")) renderMyList(); }
/* Take an item off the list when it is removed from the shelves (hidden, deleted notebook or addition). */
function leaveList(id){ if(JR[id]&&onListSt(JR[id].st)) setJourney(id,{st:""}); }
function journeyHTML(b){ const j=JR[b.id]||{},st=j.st||"";
  const btn=(k,l)=>`<button type="button" class="jst ${st===k?"on":""}" data-jst="${k}" aria-pressed="${st===k}">${l}</button>`;
  return `<div class="journey"><h2>Your reading</h2><div class="jrow">${btn("want","Want to read")}${btn("reading","Reading now")}${btn("done","Finished")}</div>
  <div class="jstars" role="group" aria-label="Your rating">${[1,2,3,4,5].map(n=>`<button type="button" data-jrate="${n}" aria-label="${n} star${n>1?"s":""}" class="${(j.rate||0)>=n?"on":""}">★</button>`).join("")}${j.done?`<span class="jdone">Finished ${esc(fmtDate(j.done))}</span>`:""}</div>
  <label class="sr" for="jnote">Your note</label><textarea id="jnote" class="jnote" maxlength="1500" rows="2" placeholder="Your note: what you took from it, who to pass it on to">${esc(j.note||"")}</textarea></div>`; }
{ const _rp=renderPages; renderPages=function(b){ _rp(b); try{
    /* tracking sits on the first spread, under the author, so it is one tap from an open book, and on a phone it is in view without scrolling (REQ-176) */
    if(!b.source){ const au=pagesEl.querySelector('.page[data-p="0"] .bk-author'),act=pagesEl.querySelector(".actions"),h=journeyHTML(b)+shelfLinkHTML(b);
      if(au) au.insertAdjacentHTML("afterend",h); else if(act) act.insertAdjacentHTML("beforebegin",h); }
    if(b.fresh&&!b.start&&b.status==="coming"&&b.date){ const p=pagesEl.querySelector(".status-pill.coming"),d=daysTo(b.date); if(p) p.textContent+=d>0?` · in ${d} day${d===1?"":"s"}`:" · out now"; }
  }catch(e){} }; }
/* Opened straight from Find or My list rather than taken from a shelf: offer to show where it lives (REQ-177). */
function shelfLinkHTML(b){ return has3D&&!activeBook&&books3d.some(x=>x.b===b||(b.inSeries&&x.b===BY_ID[b.inSeries]))?`<p class="shelf-link"><button type="button" class="vlink" data-showshelf>Show it on the shelf →</button></p>`:""; }
pagesEl.addEventListener("click",async e=>{ if(!e.target.closest("[data-showshelf]")||!readingBook) return; const b=readingBook; await putBack(); visitBook(b); });
pagesEl.addEventListener("click",e=>{ if(!readingBook) return; const b=readingBook,j=JR[b.id]||{};
  const s=e.target.closest("[data-jst]"),r=e.target.closest("[data-jrate]"); if(!s&&!r) return;
  if(s){ const k=s.dataset.jst,off=j.st===k; setJourney(b.id,{st:off?"":k,done:!off&&k==="done"?(j.done||todayISO()):""});
    toast(off?`Cleared your status for "${b.st}"`:k==="done"?`Finished "${b.st}". Ask the 🦉 Librarian what to read next`:k==="reading"?`Reading "${b.st}" now`:`"${b.st}" marked as want to read`); }
  else { const n=+r.dataset.jrate; setJourney(b.id,{rate:j.rate===n?0:n}); }
  const sp=spread; renderPages(b); spread=sp; applySpread(); });
pagesEl.addEventListener("change",e=>{ if(e.target.id==="jnote"&&readingBook){ setJourney(readingBook.id,{note:e.target.value.trim().slice(0,1500)}); toast("Note saved"); } });
function journeySummary(){ const ids=Object.keys(JR).filter(id=>BY_ID[id]),by=k=>ids.filter(id=>JR[id].st===k),yr=String(new Date().getFullYear());
  const now=by("reading"),done=by("done"),thisYr=done.filter(id=>(JR[id].done||"").startsWith(yr));
  let h=`<div class="jsum"><b>Your reading</b><br>${now.length} in progress · ${done.length} finished (${thisYr.length} in ${yr}) · ${by("want").length} want to read`;
  [["ai","Multi-agent path"],["lead","First 90 days"]].forEach(([g,name])=>{ const steps=BOOKS.filter(b=>b.start&&b.w===g); if(!steps.length) return; const n=steps.filter(b=>JR[b.id]&&JR[b.id].st==="done").length;
    h+=`<br>${name}: ${n} of ${steps.length} finished<div class="jbar"><i style="width:${Math.round(100*n/steps.length)}%"></i></div>`; });
  h+=`</div>`;
  const row=(id,tag)=>{ const b=BY_ID[id],j=JR[id]; return `<button class="cat-row" data-go-book="${b.id}">${spineSwatch(b)}<span><b>${esc(b.st)}</b><span>${esc(b.a)}${j.rate?" · "+"★".repeat(j.rate):""}</span></span><span class="lv">${tag}</span></button>`; };
  if(now.length) h+=`<div class="group-h" style="--wc:var(--brass)">Reading now</div>`+now.map(id=>row(id,"Reading")).join("");
  if(done.length) h+=`<div class="group-h" style="--wc:#4f9e66">Finished</div>`+done.sort((a,b)=>(JR[b].done||"").localeCompare(JR[a].done||"")).slice(0,12).map(id=>row(id,JR[id].done?fmtDate(JR[id].done).replace(/ \d{4}$/,""):"Done")).join("");
  if(by("want").length) h+=`<div class="group-h" style="--wc:#b3122a">Want to read</div>`;
  return h; }
{ const _rm=renderMyList; renderMyList=function(){ _rm(); try{ const el=document.getElementById("myList"); if(Object.keys(JR).length||myList.length) el.insertAdjacentHTML("afterbegin",journeySummary()); }catch(e){} }; }
{ const _ub=updateBrand; updateBrand=function(){ _ub(); try{ const n=Object.keys(JR).filter(id=>JR[id].st==="done").length; if(n) document.getElementById("brandLine").insertAdjacentHTML("beforeend",` · <b>${n}</b> finished`); }catch(e){} }; }
{ const _li=libInputMsgs; libInputMsgs=function(q){ const m=_li(q); try{ const t=k=>Object.keys(JR).filter(id=>BY_ID[id]&&JR[id].st===k).slice(0,30).map(id=>BY_ID[id].st+(JR[id].rate?` (${JR[id].rate}/5)`:"")).join("; ");
    const note=`\n\nReader's history, from their own records. Finished: ${t("done")||"none yet"}. Reading now: ${t("reading")||"none"}. Wants to read: ${t("want")||"none"}. Do not recommend finished books unless asked to re-read; treat high ratings as taste.`;
    if(Array.isArray(m)&&m.length&&typeof m[m.length-1].content==="string") m[m.length-1].content+=note; else if(typeof m==="string") return m+note; }catch(e){} return m; }; }

/* ---------- sync: reading list, golden books and journey follow your account ---------- */
/* Changes wait in SYNC.q until sent. A failed send is kept and tried again (REQ-173); the queue is saved in the browser,
   so a change still waiting survives a reload or a visit without the account (REQ-175). */
const SYNC_Q_KEY="reading-room-sync-queue-v1";
const SYNC={db:null,ready:false,jready:false,live:false,mute:false,dirtyList:false,dirtyOwned:false,q:{},busy:{},fly:{},tries:{},timers:{},failing:false};
/* Only journey changes are saved across visits: each carries its time (upd), so a stale one can be recognised and dropped. */
const syncKeep=k=>k.indexOf("journey/")===0;
{ const saved=store.get(SYNC_Q_KEY,null); if(saved&&typeof saved==="object") Object.keys(saved).forEach(k=>{ const v=saved[k]; if(syncKeep(k)&&/^journey\/[\w.-]+$/.test(k)&&v&&typeof v==="object") SYNC.q[k]=v; }); }
function syncSave(){ const all={}; [SYNC.fly,SYNC.q].forEach(src=>Object.keys(src).forEach(k=>{ if(syncKeep(k)&&src[k]) all[k]=src[k]; })); store.set(SYNC_Q_KEY,all); }
["pointerdown","keydown"].forEach(ev=>window.addEventListener(ev,()=>{ SYNC.live=true; },{capture:true,once:true}));
function syncFlush(key){ if(!SYNC.db||SYNC.busy[key]||!(key in SYNC.q)) return;
  if(key.indexOf("journey/")===0&&!SYNC.jready) return; /* wait for the account's first answer, so a saved change cannot overwrite a newer one */
  const job=SYNC.q[key]; delete SYNC.q[key]; SYNC.busy[key]=true; SYNC.fly[key]=job;
  const [col,id]=key.split("/"),ref=SYNC.db.collection(col).doc(id);
  Promise.resolve().then(()=>job===null?ref.delete():ref.set(job)).then(()=>{ SYNC.tries[key]=0; syncSettled(); },
    err=>{ if(!(key in SYNC.q)) SYNC.q[key]=job; /* keep it, unless a newer change has replaced it */ syncFailed(key,err); })
  .then(()=>{ SYNC.busy[key]=false; delete SYNC.fly[key]; syncSave(); if(!SYNC.tries[key]) syncFlush(key); }); }
function syncFailed(key,err){ const n=SYNC.tries[key]=(SYNC.tries[key]||0)+1; clearTimeout(SYNC.timers[key]);
  SYNC.timers[key]=setTimeout(()=>syncFlush(key),syncRetryDelay(n));
  if(n===2&&!SYNC.failing){ SYNC.failing=true; try{ toast("Couldn't save to your account just now. Your change is kept on this device and will be sent again."); }catch(e){} }
  try{ console.warn("Account save failed, will retry:",key,err&&(err.code||err.message)); }catch(e){} }
function syncSettled(){ if(SYNC.failing&&!Object.keys(SYNC.tries).some(k=>SYNC.tries[k])){ SYNC.failing=false; try{ toast("Saved to your account."); }catch(e){} } }
function syncFlushAll(prefix){ Object.keys(SYNC.q).forEach(k=>{ if(!prefix||k.indexOf(prefix)===0){ clearTimeout(SYNC.timers[k]); syncFlush(k); } }); }
function syncPush(col,id,data){ if(!SYNC.db&&col!=="journey") return; const k=col+"/"+id; SYNC.q[k]=JSON.parse(JSON.stringify(data)); syncSave(); setTimeout(()=>syncFlush(k),500); }
function syncDel(col,id){ if(!SYNC.db&&col!=="journey") return; const k=col+"/"+id; SYNC.q[k]=null; syncSave(); setTimeout(()=>syncFlush(k),500); }
/* try again straight away when the connection comes back or the page is shown again */
window.addEventListener("online",()=>syncFlushAll());
document.addEventListener("visibilitychange",()=>{ if(!document.hidden) syncFlushAll(); });
{ const _so=setOwned; setOwned=function(id,v){ _so(id,v); SYNC.dirtyOwned=true; if(SYNC.ready) syncPush("state","owned",{map:ownOverrides}); }; }
async function initSync(){
  let db=null; try{ if(window.claude&&typeof window.claude.use==="function") db=await window.claude.use("db"); }catch(e){} if(!db) return; SYNC.db=db; setTimeout(()=>syncFlushAll(),0);
  try{ db.collection("state").onSnapshot(snap=>{ if(snap.metadata.fromCache) return; const d={}; snap.docs.forEach(x=>d[x.id]=x.data()); const first=!SYNC.ready; SYNC.ready=true;
    const rl=d.list&&Array.isArray(d.list.ids)?d.list.ids.filter(id=>typeof id==="string"&&id.length<64):null;
    // The account's old stored list (from before 12 Dec 2026): migrate it into the journey once, then delete it,
    // so a stale copy can never bring back items removed since (REQ-089).
    if(rl){ const P=migrateList(rl,JR,Date.now()); Object.keys(P).forEach(id=>setJourney(id,P[id])); syncDel("state","list"); }
    const ro=d.owned&&d.owned.map&&typeof d.owned.map==="object"?d.owned.map:null;
    if(first&&(SYNC.dirtyOwned||(!ro&&Object.keys(ownOverrides).length))) syncPush("state","owned",{map:ownOverrides});
    else if(ro){ const ids=new Set([...Object.keys(ro),...Object.keys(ownOverrides)]),ch=[]; ids.forEach(id=>{ const a=id in ro?!!ro[id]:undefined,b=id in ownOverrides?!!ownOverrides[id]:undefined; if(a!==b){ if(a===undefined) delete ownOverrides[id]; else ownOverrides[id]=a; ch.push(id); } });
      if(ch.length){ store.set("reading-room-owned-v1",ownOverrides); updateBrand(); ch.forEach(id=>{ refreshGolden(id); const S=SERIES.find(x=>x.vols.some(q=>q.id===id)); if(S) refreshGolden(S.id); }); if(catOpen()) renderCatalogue(); } }
  },()=>{}); }catch(e){}
  try{ db.collection("journey").onSnapshot(snap=>{ if(snap.metadata.fromCache) return; const r={}; snap.docs.forEach(x=>r[x.id]=x.data()); const first=!SYNC.jready; SYNC.jready=true;
    /* changes still on their way count as this device's latest word (REQ-173, REQ-175); deletion markers keep removals removed (REQ-174) */
    const pend={}; [SYNC.fly,SYNC.q].forEach(src=>Object.keys(src).forEach(k=>{ if(k.indexOf("journey/")===0) pend[k.slice(8)]=src[k]; }));
    const M=journeyMerge(JR,r,pend,first);
    Object.keys(JR).forEach(id=>{ if(!(id in M.jr)) delete JR[id]; }); Object.assign(JR,M.jr);
    M.drop.forEach(id=>{ delete SYNC.q["journey/"+id]; SYNC.tries["journey/"+id]=0; clearTimeout(SYNC.timers["journey/"+id]); });
    M.push.forEach(id=>{ if(!(("journey/"+id) in SYNC.q)) syncPush("journey",id,JR[id]); });
    syncSave(); syncFlushAll("journey/");
    store.set(JR_KEY,JR); saveList(); try{ if(has3D&&scene) refreshRibbons(); }catch(e){} updateBrand(); if(listDrawer.classList.contains("open")) renderMyList();
  },()=>{}); }catch(e){}
}

/* ---------- ambience: weather, room sounds, light ---------- */
const WX={mode:store.get("reading-room-wx","auto"),kind:"clear",pts:null,u:{time:{value:0},kind:{value:0},alpha:{value:0}}};
function wxResolve(){ if(WX.mode!=="auto"){ WX.kind=WX.mode; return; } const d=new Date(),r=rngFrom("wx"+d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate())(),s=DAYN.season;
  WX.kind=s==="winter"?(r<.2?"snow":r<.55?"rain":"clear"):s==="autumn"?(r<.5?"rain":"clear"):s==="spring"?(r<.35?"rain":"clear"):(r<.2?"rain":"clear"); }
function wxApply(){ wxResolve(); const c=document.getElementById("wxChip"); if(c) c.textContent=(WX.kind==="rain"?"☂ Rain":WX.kind==="snow"?"❄ Snow":"○ Dry")+(WX.mode==="auto"?" · auto":""); if(WX.pts) WX.pts.visible=WX.kind!=="clear"; WX.u.kind.value=WX.kind==="snow"?1:0; AMB.rain(); }
const AMB={ctx:null,on:false,g:null,rainG:null,timer:null,n:0,
  start(){ const AC=window.AudioContext||window.webkitAudioContext; if(!AC) throw new Error("no audio");
    if(!this.ctx){ const c=this.ctx=new AC(); this.g=c.createGain(); this.g.gain.value=0; const mk2=c.createGain(); mk2.gain.value=2.4; const cp=c.createDynamicsCompressor(); cp.threshold.value=-12; cp.ratio.value=4; cp.attack.value=.005; cp.release.value=.2; this.g.connect(mk2); mk2.connect(cp); cp.connect(c.destination);
      const nb=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=nb.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; this.noise=nb;
      const mk=(type,f,q,v)=>{ const s=c.createBufferSource(); s.buffer=nb; s.loop=true; const fl=c.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q; const g=c.createGain(); g.gain.value=v; s.connect(fl); fl.connect(g); g.connect(this.g); s.start(0,Math.random()*2); return g; };
      this.fireG=mk("lowpass",340,.5,.07); this.rainG=mk("bandpass",1500,.9,0); }
    this.ctx.resume(); this.on=true; const t=this.ctx.currentTime; this.g.gain.cancelScheduledValues(t); this.g.gain.setValueAtTime(this.g.gain.value,t); this.g.gain.linearRampToValueAtTime(AMB.vol,t+1.2); this.rain();
    if(!this.timer) this.timer=setInterval(()=>this.tick(),125); },
  stop(){ if(!this.ctx) return; this.on=false; const t=this.ctx.currentTime; this.g.gain.cancelScheduledValues(t); this.g.gain.setValueAtTime(this.g.gain.value,t); this.g.gain.linearRampToValueAtTime(0,t+.5); clearInterval(this.timer); this.timer=null; setTimeout(()=>{ if(!this.on) this.ctx.suspend().catch(()=>{}); },700); },
  rain(){ if(this.ctx&&this.rainG) this.rainG.gain.setTargetAtTime(soundRainOn()?.06:0,this.ctx.currentTime,.8); },
  burst(type,f,q,vol,a,dur,f2){ const c=this.ctx,t=c.currentTime+.01,s=c.createBufferSource(); s.buffer=this.noise; const fl=c.createBiquadFilter(); fl.type=type; fl.Q.value=q; fl.frequency.setValueAtTime(f,t); if(f2) fl.frequency.exponentialRampToValueAtTime(f2,t+dur);
    const g=c.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+a); g.gain.exponentialRampToValueAtTime(.0001,t+dur); s.connect(fl); fl.connect(g); g.connect(this.g); s.start(t,Math.random()*2); s.stop(t+dur+.05); },
  tick(){ if(!this.on||document.hidden||this.ctx.state!=="running") return; this.n++; try{ soundTick(); }catch(e){} if(!soundClassic()) return;
    if(Math.random()<.3*Math.min(1,DAYN.fire||1)) this.burst("bandpass",900+Math.random()*2600,2.5,.05+Math.random()*.1,.002,.03+Math.random()*.05);
    if(this.n%8===0) this.burst("bandpass",this.n%16?2300:1800,9,.035,.001,.035); },
  fx(k){ if(!this.on||!this.ctx||this.ctx.state!=="running") return;
    if(k==="page") this.burst("highpass",1800,.5,.12,.04,.3,5200);
    else { this.burst("lowpass",420,.7,.3,.004,.16,120); const c=this.ctx,t=c.currentTime+.01,o=c.createOscillator(),g=c.createGain(); o.frequency.setValueAtTime(110,t); o.frequency.exponentialRampToValueAtTime(55,t+.14); g.gain.setValueAtTime(.18,t); g.gain.exponentialRampToValueAtTime(.0001,t+.2); o.connect(g); g.connect(this.g); o.start(t); o.stop(t+.25); } } };
document.addEventListener("visibilitychange",()=>{ if(!AMB.ctx||!AMB.on) return; if(document.hidden) AMB.ctx.suspend().catch(()=>{}); else AMB.ctx.resume().catch(()=>{}); });
{ const _ss=setSpread; setSpread=function(n){ if(!flipping&&n!==spread&&n>=0&&n<=maxSpread()){ AMB.fx("page"); if(!reduceMotion){ pagesEl.classList.add("turning"); setTimeout(()=>pagesEl.classList.remove("turning"),520); } } return _ss(n); }; }
{ const _sr=showReader; showReader=function(b){ _sr(b); document.body.classList.add("reading"); AMB.fx("thunk"); }; }
{ const _hr=hideReader; hideReader=function(){ _hr(); document.body.classList.remove("reading"); }; }

const ENH={shaftU:{color:{value:null},k:{value:0},time:{value:0}},fireGlow:null,lampGlow:null};
function enhanceScene(){
  ENH.shaftU.color.value=new THREE.Color("#ffe2b0");
  try{ scene.fog=new THREE.FogExp2(0x0d0806,.045); }catch(e){}
  try{ // window light shafts: one merged mesh, strength and colour follow the window lights of the day/night cycle
    const pos=[],uv=[],idx=[]; DAYN.winLights.forEach((L,i)=>{ const n=new THREE.Vector3(L.position.x,0,L.position.z).normalize(),t=new THREE.Vector3(-n.z,0,n.x),w=n.clone().multiplyScalar(R_ROOM-.25),f=n.clone().multiplyScalar(R_ROOM-2.9);
      [[w,t,.5,3.25],[w,t,-.5,3.25],[f,t,-1.0,.03],[f,t,1.0,.03]].forEach(([c,tt,s,y])=>pos.push(c.x+tt.x*s,y,c.z+tt.z*s)); uv.push(0,0,1,0,1,1,0,1); idx.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3); });
    if(pos.length){ const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3)); g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx);
      const m=new THREE.ShaderMaterial({uniforms:ENH.shaftU,vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
        fragmentShader:"uniform vec3 color;uniform float k;uniform float time;varying vec2 vUv;void main(){float e=smoothstep(0.0,0.3,vUv.x)*smoothstep(1.0,0.7,vUv.x);float f=pow(1.0-vUv.y,1.3);float d=0.8+0.2*sin(vUv.x*37.0+time*0.25)*sin(vUv.y*9.0-time*0.1);gl_FragColor=vec4(color,e*f*d*k);}",
        transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}); const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; mesh.renderOrder=5; scene.add(mesh); ENH.shafts=mesh; } }catch(e){ console.warn("shafts",e); }
  try{ // soft glow sprites stand in for bloom at the fire and the chandelier
    const gt=canvasTex(64,64,(g,W,H)=>{ const r=g.createRadialGradient(W/2,H/2,0,W/2,H/2,W/2); r.addColorStop(0,"rgba(255,255,255,1)"); r.addColorStop(.35,"rgba(255,255,255,.35)"); r.addColorStop(1,"rgba(255,255,255,0)"); g.fillStyle=r; g.fillRect(0,0,W,H); });
    const sp=(col,p,s)=>{ const x=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,opacity:.5})); x.position.copy(p); x.scale.set(s,s,1); scene.add(x); return x; };
    if(fireLight) ENH.fireGlow=sp("#ff8a3a",fireLight.position.clone().setY(.5),1.5); if(DAYN.cl) ENH.lampGlow=sp("#ffc98a",DAYN.cl.position,1.7); }catch(e){ console.warn("glow",e); }
  try{ // rain or snow in front of each window pane, one particle batch
    const N=110,W=DAYN.winLights,pos=new Float32Array(W.length*N*3),seed=new Float32Array(W.length*N); W.forEach((L,i)=>{ const n=new THREE.Vector3(L.position.x,0,L.position.z).normalize(),t=new THREE.Vector3(-n.z,0,n.x),c=n.clone().multiplyScalar(R_ROOM-.14);
      for(let k=0;k<N;k++){ const j=(i*N+k)*3,s=(Math.random()-.5)*1.25; pos[j]=c.x+t.x*s; pos[j+1]=1.15+Math.random()*2.4; pos[j+2]=c.z+t.z*s; seed[i*N+k]=Math.random()*100; } });
    if(W.length){ const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.BufferAttribute(pos,3)); g.setAttribute("seed",new THREE.BufferAttribute(seed,1));
      WX.u.scale=MAGIC.scaleU; WX.pts=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:WX.u,
        vertexShader:"attribute float seed;uniform float time;uniform float scale;uniform float kind;varying float vK;void main(){vec3 p=position;float sp=kind>0.5?0.22:2.6;p.y=1.15+mod(position.y-1.15-time*sp*(0.7+0.6*fract(seed*0.37)),2.4);if(kind>0.5){p.x+=sin(time*0.7+seed)*0.04;p.z+=cos(time*0.6+seed*1.7)*0.04;}vec4 mv=modelViewMatrix*vec4(p,1.0);gl_PointSize=(kind>0.5?0.03:0.075)*scale/-mv.z;vK=kind;gl_Position=projectionMatrix*mv;}",
        fragmentShader:"uniform float alpha;varying float vK;void main(){vec2 c=gl_PointCoord-0.5;float a=vK>0.5?smoothstep(0.5,0.1,length(c)):smoothstep(0.07,0.0,abs(c.x))*smoothstep(0.5,0.2,abs(c.y));gl_FragColor=vec4(0.8,0.88,1.0,a*alpha);}",
        transparent:true,depthWrite:false})); WX.pts.frustumCulled=false; scene.add(WX.pts); } }catch(e){ console.warn("weather",e); }
  wxApply(); setTimeout(runLazy,300);
}
{ const _upd=update; update=function(dt){ _upd(dt); try{
    WX.u.time.value=ENH.shaftU.time.value=elapsed; WX.u.alpha.value=WX.kind==="snow"?.85:.5;
    const L=DAYN.winLights[0]; if(L&&ENH.shafts){ ENH.shaftU.color.value.copy(L.color); ENH.shaftU.k.value=MAGIC.on?Math.max(0,Math.min(.2,L.intensity*.14)):0; }
    if(ENH.fireGlow&&fireLight){ const f=fireLight.intensity; ENH.fireGlow.material.opacity=Math.min(.6,.3*f); const s=1.35+.12*f; ENH.fireGlow.scale.set(s,s,1); }
    if(ENH.lampGlow&&DAYN.cl) ENH.lampGlow.material.opacity=Math.min(.5,.22*DAYN.cl.intensity);
    if(MAGIC.on&&!reduceMotion&&!cam.moving&&bookState==="walk"){ camera.position.y+=Math.sin(elapsed*.9)*.004; camera.rotation.z=cam.mode==="shelf"?Math.sin(elapsed*.6)*.0035:0; } else camera.rotation.z=0;
  }catch(e){} }; }

function initEnhanceUI(){
  const vg=document.createElement("div"); vg.id="vig"; vg.setAttribute("aria-hidden","true"); document.body.appendChild(vg);
  const ab=document.createElement("button"); ab.className="tool-btn"; ab.id="ambBtn"; ab.type="button"; ab.setAttribute("aria-pressed","false"); ab.title="Fire, clock, rain and page sounds, made live in your browser"; ab.textContent="🔥 Room sounds";
  document.getElementById("openLib").before(ab);
  ab.onclick=()=>{ try{ if(AMB.on){ AMB.stop(); ab.setAttribute("aria-pressed","false"); ab.textContent="🔥 Room sounds"; } else { AMB.start(); ab.setAttribute("aria-pressed","true"); ab.textContent="🔥 Sounds on"; } }catch(e){ toast("Your browser blocked audio here. Try again, or open the page in its own tab."); } };
  const wc=document.createElement("button"); wc.type="button"; wc.className="day-chip"; wc.id="wxChip"; wc.title="Weather at the windows. Auto picks by season and date; it is not a live forecast. Click to change"; { const dc=document.getElementById("dayChip"),row=document.createElement("div"); row.style.cssText="display:flex;gap:6px;flex-wrap:wrap;align-items:center"; dc.before(row); row.append(dc,wc); wc.style.marginTop="6px"; }
  wc.onclick=()=>{ const o=["auto","rain","snow","clear"]; WX.mode=o[(o.indexOf(WX.mode)+1)%o.length]; store.set("reading-room-wx",WX.mode); wxApply(); };
  wxApply();
  if(false){ /* v19: welcome card retired; help lives with the librarian */ const w=document.createElement("div"); w.className="plate welcome"; w.id="welcome";
    w.innerHTML=`<h2>Welcome in</h2><ol><li><b>Turn</b> with ← → or drag to face a bookcase.</li><li><b>Step up</b> with ↑ or a click, then click any book to open it.</li><li><b>Mark it</b> as want, reading or finished on the book's last page.</li></ol><button type="button" id="welcomeOk">Start browsing</button>`;
    document.body.appendChild(w); document.getElementById("welcomeOk").onclick=()=>{ w.remove(); store.set("reading-room-welcome",1); }; }
  try{ const soon=BOOKS.filter(b=>b.fresh&&!b.start&&b.status==="coming"&&b.date).map(b=>[daysTo(b.date),b]).filter(x=>x[0]>=0&&x[0]<=7).sort((a,b)=>a[0]-b[0]);
    if(soon.length) setTimeout(()=>toast(`Out this week: ${soon.slice(0,2).map(x=>x[1].st).join(" and ")}`),3500); }catch(e){}
}

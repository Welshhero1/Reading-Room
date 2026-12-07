
/* =====================================================================
   v24: richer soundscapes. Each world gets occasional events (stereo,
   cross-fading with its bed), classic sounds only where they belong,
   and a volume slider for Room sounds. One 125 ms scheduler.
   ===================================================================== */
AMB.vol=(()=>{ const v=+store.get("reading-room-amb-vol",.8); return isFinite(v)?Math.max(0,Math.min(1,v)):.8; })();
const SND={ends:[],cap:24,last:"",extra:false};
function sndG(){ return currentGenre(); }
function soundClassic(){ return !WORLD.on||sndG()==="sci"; }
function soundRainOn(){ return WX.kind==="rain"&&(!WORLD.on||sndG()==="lead"); }
function sndBusy(n){ const t=AMB.ctx.currentTime; if(SND.ends.length>40) SND.ends=SND.ends.filter(e=>e>t); return SND.ends.filter(e=>e>t).length+n>SND.cap; }
function sndOut(g,pan){ const c=AMB.ctx,dest=WORLD.beds&&WORLD.beds[g]; if(!dest) return null; if(!c.createStereoPanner) return dest; const p=c.createStereoPanner(); p.pan.value=Math.max(-1,Math.min(1,pan)); p.connect(dest); return p; }
const rp=()=>Math.random()*1.6-.8;
function sndTone(g,type,f0,f1,at,dur,vol,pan,a){ if(sndBusy(1)) return; const c=AMB.ctx,out=sndOut(g,pan); if(!out) return; const t=c.currentTime+.02+(at||0),o=c.createOscillator(),v=c.createGain();
  o.type=type; o.frequency.setValueAtTime(f0,t); if(f1&&f1!==f0) o.frequency.exponentialRampToValueAtTime(f1,t+dur); v.gain.setValueAtTime(0,t); v.gain.linearRampToValueAtTime(vol,t+(a||.01)); v.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(v); v.connect(out); o.start(t); o.stop(t+dur+.05); SND.ends.push(t+dur+.05); }
function sndNoise(g,type,f0,f1,q,at,a,dur,vol,pan){ if(sndBusy(1)) return; const c=AMB.ctx,out=sndOut(g,pan); if(!out) return; const t=c.currentTime+.02+(at||0),s=c.createBufferSource(); s.buffer=AMB.noise;
  const fl=c.createBiquadFilter(); fl.type=type; fl.Q.value=q; fl.frequency.setValueAtTime(f0,t); if(f1&&f1!==f0) fl.frequency.exponentialRampToValueAtTime(f1,t+dur);
  const v=c.createGain(); v.gain.setValueAtTime(0,t); v.gain.linearRampToValueAtTime(vol,t+a); v.gain.linearRampToValueAtTime(0,t+dur); s.connect(fl); fl.connect(v); v.connect(out); s.start(t,Math.random()*2); s.stop(t+dur+.05); SND.ends.push(t+dur+.05); }
const SND_EVENTS={
  ai(){ const r=Math.random();
    if(r<.06){ const p=rp(),n=3+Math.floor(Math.random()*4); for(let i=0;i<n;i++) sndNoise("ai","bandpass",2200+Math.random()*2500,0,6,i*(.04+Math.random()*.05),.001,.03,.5,p); }   // disk and relay chatter
    else if(r<.095){ const p=rp(),f=1200+Math.random()*1200; sndTone("ai","sine",f,f,0,.08,.05,p); sndTone("ai","sine",f*1.5,f*1.5,.1,.08,.04,p); } },   // soft data chirps
  sf(){ const r=Math.random();
    if(r<.03){ const p=rp(); sndTone("sf","sine",880,880,0,.1,.07,p,.005); sndTone("sf","sine",1320,1320,.12,.1,.06,p,.005); }   // console beeps
    else if(r<.04){ sndTone("sf","sawtooth",62,44,0,1.2,.07,rp(),.25); sndNoise("sf","bandpass",300,180,1.2,0,.3,1.2,.25,rp()); } },   // hull creak
  sci(){ const r=Math.random(),night=WL.u.day.value<.3;
    if(night&&r<.012){ const p=rp(); [[392,0,.42],[330,.55,.3],[330,.95,.55]].forEach(([f,at,d])=>sndTone("sci","sine",f,f*.94,at,d,.09,p,.06)); }   // tawny owl
    else if(r<.02){ sndTone("sci","sawtooth",48,58,0,1.6,.06,rp(),.4); sndNoise("sci","bandpass",420,260,2,0,.5,1.6,.2,rp()); } },   // the dome turning
  lead(){ const r=Math.random(),light=Math.max(WL.u.day.value,WL.u.dusk.value);
    if(r<.03) sndNoise("lead","lowpass",450,1100,.6,0,1.2+Math.random()*.6,3.4,.2,rp());   // a wave washing past
    else if(light>.35&&r<.045){ const p=rp(),n=2+Math.floor(Math.random()*2); for(let i=0;i<n;i++){ const f=1700+Math.random()*500; sndTone("lead","sine",f,f*.62,i*.32,.26,.05,p,.02); sndTone("lead","triangle",f*2,f*1.24,i*.32,.2,.015,p,.02); } }   // gulls
    else if(r<.05){ const p=rp()*.5; for(let i=0;i<2;i++){ [[1,0.09,2.6],[2.76,0.035,1.1],[5.4,0.018,.6]].forEach(([m,v,d])=>sndTone("lead","sine",660*m,660*m,i*.55,d,v,p,.003)); } } }   // ship's bell, two strikes
};
function sndExtraBeds(){ if(SND.extra||!WORLD.beds||!AMB.ctx) return; SND.extra=true; const c=AMB.ctx;
  const loop=(dest,type,f,q,v)=>{ const s=c.createBufferSource(); s.buffer=AMB.noise; s.loop=true; const fl=c.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q; const g=c.createGain(); g.gain.value=v; s.connect(fl); fl.connect(g); g.connect(dest); s.start(0,Math.random()*2); return {fl,g}; };
  // starship: a slow engine throb (LFO on a low rumble) and a vent hiss
  const th=loop(WORLD.beds.sf,"lowpass",140,.9,.18),l=c.createOscillator(),lg=c.createGain(); l.frequency.value=.32; lg.gain.value=60; l.connect(lg); lg.connect(th.fl.frequency); l.start();
  const lg2=c.createGain(); lg2.gain.value=.08; l.connect(lg2); lg2.connect(th.g.gain);
  loop(WORLD.beds.sf,"bandpass",1800,1.5,.004);
  // data core: a fan swell
  const fan=loop(WORLD.beds.ai,"lowpass",500,.5,.02),l3=c.createOscillator(),lg3=c.createGain(); l3.frequency.value=.05; lg3.gain.value=.008; l3.connect(lg3); lg3.connect(fan.g.gain); l3.start();
  // bridge: rain drumming on the glass when it is raining
  SND.glass=loop(WORLD.beds.lead,"bandpass",3200,.7,0); }
function soundTick(){ if(!AMB.ctx||!AMB.on) return; const g=sndG(),t=AMB.ctx.currentTime,key=g+(WORLD.on?1:0)+WX.kind;
  if(key!==SND.last){ SND.last=key; try{ AMB.fireG.gain.setTargetAtTime(soundClassic()?.07:0,t,.6); AMB.rain(); if(SND.glass) SND.glass.g.gain.setTargetAtTime(WX.kind==="rain"?.03:0,t,.8); }catch(e){} }
  if(!WORLD.on||!WORLD.beds) return; sndExtraBeds(); const ev=SND_EVENTS[g]; if(ev) try{ ev(); }catch(e){} }
function soundUI(){ const ab=document.getElementById("ambBtn"); if(!ab) return; const w=document.createElement("label"); w.className="amb-vol"; w.hidden=true;
  w.innerHTML=`<span class="sr">Room sounds volume</span><input type="range" id="ambVol" min="0" max="1" step="0.05" value="${AMB.vol}">`; ab.after(w);
  const sl=w.querySelector("input"); sl.oninput=()=>{ AMB.vol=+sl.value; store.set("reading-room-amb-vol",AMB.vol); if(AMB.on&&AMB.ctx){ const t=AMB.ctx.currentTime; AMB.g.gain.cancelScheduledValues(t); AMB.g.gain.setTargetAtTime(AMB.vol,t,.08); } };
  setInterval(()=>{ const on=!!AMB.on; if(w.hidden===on) w.hidden=!on; },400); }


/* ---------- v24: reading progress on the shelves. Reading = amber bookmark, finished = green band on the spine, want to read = blue tag ---------- */
const PROG={geo:null,mats:null,label:{reading:"Reading now",done:"Finished",want:"Want to read"}};
function progMats(){ if(PROG.mats) return PROG.mats; PROG.geo=new THREE.BoxGeometry(1,1,1);
  const m=(c,e)=>new THREE.MeshStandardMaterial({color:lin(c),roughness:.45,emissive:lin(c),emissiveIntensity:e});
  return PROG.mats={reading:m("#ffb020",.55),done:m("#3ccb6e",.6),want:m("#4a8cff",.45)}; }
function progMark(o){ try{ if(!o||!o.mesh||!o.b||o.b.source||typeof THREE==="undefined") return; const st=(JR[o.b.id]||{}).st||""; if(o._pst===st) return; o._pst=st;
    if(o._pm){ o.mesh.remove(o._pm); o._pm=null; } if(!st) return; const M=progMats(),th=o.th||.06,h=o.h||.34,d=o.d||.23,mk=new THREE.Mesh(PROG.geo,M[st]);
    if(st==="reading"){ mk.scale.set(Math.min(.02,th*.4),.11,.004); mk.position.set(th*.18,h/2+.035,d/2-.07); }       // a tall amber bookmark rising from the pages
    else if(st==="done"){ mk.scale.set(th+.003,.02,.004); mk.position.set(0,-h/2+.045,d/2+.0015); }                    // a green band low on the spine
    else { mk.scale.set(Math.min(.012,th*.28),.045,.004); mk.position.set(-th*.22,h/2+.01,d/2-.05); }                  // a short blue tag
    mk.renderOrder=1; o.mesh.add(mk); o._pm=mk; }catch(e){} }
function refreshProgress(){ try{ if(typeof books3d!=="undefined") books3d.forEach(progMark); }catch(e){} }
{ const _mb=makeBookObj; makeBookObj=function(c,b){ const o=_mb(c,b); progMark(o); return o; }; }
{ const _sj=setJourney; setJourney=function(id,patch){ _sj(id,patch); refreshProgress(); }; }
{ const _ub=updateBrand; updateBrand=function(){ _ub(); refreshProgress(); }; }        // the journey sync path calls updateBrand after remote changes
function progTag(id){ const j=JR[id]; if(!j||!j.st) return ""; return `<span class="jtag ${j.st}">${PROG.label[j.st]}${j.rate?" "+"★".repeat(j.rate):""}</span>`; }
{ const _rc=renderCatalogue; renderCatalogue=function(){ _rc(); try{ document.querySelectorAll("#catList .cat-row[data-go-book]").forEach(r=>{ const t=progTag(r.dataset.goBook),b=r.querySelector("b"); if(t&&b&&!b.querySelector(".jtag")) b.insertAdjacentHTML("beforeend",t); }); }catch(e){} }; }
function progressUI(){ refreshProgress(); }

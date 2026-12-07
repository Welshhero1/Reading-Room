/* ================================================================== */
/* Genre music (generated live with Web Audio)                        */
/* ================================================================== */
/* ================================================================== */
/* Music, rebuilt for clean playback.                                  */
/* Rules: nothing is scheduled in the past (a stalled page skips notes */
/* silently), every sound fades in and out with no hard edges, the     */
/* number of sounding voices is capped, and music pauses while the tab */
/* is hidden.                                                          */
/* ================================================================== */
const mtof=m=>440*Math.pow(2,(m-69)/12);
const SCALES={minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],major:[0,2,4,5,7,9,11],lydian:[0,2,4,6,7,9,11],pentMin:[0,3,5,7,10],pentMaj:[0,2,4,7,9]};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const chance=p=>Math.random()<p;
function degMidi(root,sc,d){ const n=sc.length,o=Math.floor(d/n),i=((d%n)+n)%n; return root+o*12+sc[i]; }
// a melody that wanders the scale, lands on chord tones on strong beats and returns to its own motifs with small changes
function Melody(root,sc,lo,hi){ return {root,sc,lo,hi,d:Math.round((lo+hi)/2),motif:null,
  clamp(d){ return Math.max(this.lo,Math.min(this.hi,d)); },
  toMidi(d){ return degMidi(this.root,this.sc,d); },
  snap(d,ch){ if(!ch) return d; let best=d,bd=99; for(let k=d-2;k<=d+2;k++){ const m=((this.toMidi(k)%12)+12)%12; if(ch.some(c=>((c%12)+12)%12===m)&&Math.abs(k-d)<bd){ bd=Math.abs(k-d); best=k; } } return this.clamp(best); },
  step(){ return this.clamp(this.d+pick([-2,-1,-1,0,1,1,2,3,-3])); },
  next(ch,strong){ let d=this.step(); if(strong) d=this.snap(d,ch); this.d=d; return this.toMidi(d); },
  phrase(len,ch){
    if(this.motif&&this.motif.length===len&&chance(.55)){ const sh=pick([0,0,1,-1,2,-2]); this.motif=this.motif.map(d=>d===null?null:this.clamp(d+sh)); }
    else { const m=[]; for(let i=0;i<len;i++){ if(chance(i%2?.42:.8)){ let d=this.step(); if(i%4===0) d=this.snap(d,ch); this.d=d; m.push(d); } else m.push(null); } this.motif=m; }
    return this.motif.map(d=>d===null?0:this.toMidi(d)); } }; }

const AUD={look:.6,baseLook:.6,maxNodes:140};
let LATE=false;   // true while the scheduler catches up after a stall: notes are skipped, never played late

const Music={
  ctx:null,on:false,vol:.6,ducked:false,genre:null,bands:{},timer:null,ends:[],hiddenPause:false,needTap:false,lastTick:0,wd:null,
  init(){
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC) throw new Error("Web Audio unavailable");
    let ctx; try{ ctx=new AC({latencyHint:"playback"}); }catch(e){ ctx=new AC(); }   // a larger buffer is far less likely to crackle
    this.ctx=ctx; this.ends=[];
    try{ if(navigator.audioSession) navigator.audioSession.type="playback"; }catch(e){}   // iPad: behave like media playback
    ctx.onstatechange=()=>{ if(this.ctx===ctx&&this.on&&!document.hidden&&ctx.state!=="running") this.revive(); };
    this.master=ctx.createGain(); this.master.gain.value=0;
    const comp=ctx.createDynamicsCompressor(); comp.threshold.value=-14; comp.knee.value=10; comp.ratio.value=4; comp.attack.value=.01; comp.release.value=.25;
    this.master.connect(comp); comp.connect(ctx.destination);
    this.verb=ctx.createConvolver(); this.verb.buffer=impulse(ctx,2.2,2.6); this.verb.connect(this.master);
    const nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),nd=nb.getChannelData(0); for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1; this.noise=nb;
    this.bands={}; for(const g in STATIONS) this.bands[g]=makeStation(this,g);
  },
  level(){ return this.vol*(this.ducked?.45:1); },
  async start(){
    if(this.ctx&&this.ctx.state==="closed"){ this.ctx=null; this.bands={}; }
    if(!this.ctx) this.init();
    this.unlock();
    await this.ctx.resume(); this.on=true; this.hiddenPause=false; this.needTap=false; this.wd=null;
    const t=this.ctx.currentTime; this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(this.master.gain.value,t); this.master.gain.linearRampToValueAtTime(this.level(),t+.8);
    this.genre=null; this.setGenre(currentGenre());
    if(!this.timer) this.timer=setInterval(()=>this.tick(),40);
  },
  stop(){
    if(!this.ctx) return; this.on=false;
    const t=this.ctx.currentTime; this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(this.master.gain.value,t); this.master.gain.linearRampToValueAtTime(0,t+.4);
    clearInterval(this.timer); this.timer=null;
    setTimeout(()=>{ if(!this.on) this.ctx.suspend().catch(()=>{}); },600);
  },
  ramp(v,sec){ const t=this.ctx.currentTime,p=this.master.gain; p.cancelScheduledValues(t); p.setValueAtTime(p.value,t); p.linearRampToValueAtTime(v,t+sec); },
  setVolume(v){ this.vol=v; if(this.on) this.ramp(this.level(),.15); },
  duck(d){ this.ducked=d; if(this.on) this.ramp(this.level(),.5); },
  setGenre(g){
    if(!this.on||g===this.genre) return; this.genre=g;
    const t=this.ctx.currentTime;
    for(const k in this.bands){ const b=this.bands[k];
      [b.out,b.wet].forEach(n=>{ n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(n.gain.value,t); n.gain.linearRampToValueAtTime(k===g?1:0,t+1.5); });
      if(k===g){ if(!b.active){ b.active=true; b.begin(t); } b.until=Infinity; } else if(b.active) b.until=t+4;
    }
    this.label();
  },
  next(){ if(!this.on||!this.genre) return; this.bands[this.genre].nextTrack(this.ctx.currentTime); this.label(); },
  label(){ const b=this.bands[this.genre],tr=b&&b.cur,el=document.getElementById("nowPlaying");
    el.textContent=tr?`${STATIONS[this.genre].label}: ${tr.name} (${tr.n}/${tr.of})`:STATIONS[this.genre].label; el.title=tr?tr.style:""; },
  unlock(){ try{ const b=this.ctx.createBuffer(1,1,this.ctx.sampleRate),s=this.ctx.createBufferSource(); s.buffer=b; s.connect(this.ctx.destination); s.start(0); }catch(e){} },
  // Safari on iPad stops web audio after interruptions (notifications, Siri, calls, sleep, AirPods) and only restarts it from a tap
  revive(){
    const ctx=this.ctx; if(!ctx||!this.on||document.hidden) return;
    if(ctx.state==="closed"){ this.waitForTap(); return; }
    if(ctx.state==="running"){ this.healthy(); return; }
    let done=false;
    try{ ctx.resume().then(()=>{ done=true; if(ctx.state==="running") this.healthy(); else this.waitForTap(); }).catch(()=>{ done=true; this.waitForTap(); }); }catch(e){ done=true; this.waitForTap(); }
    setTimeout(()=>{ if(!done||ctx.state!=="running") this.waitForTap(); },800);
  },
  healthy(){ const was=this.needTap||this.hiddenPause; this.hiddenPause=false; this.needTap=false; this.wd=null; if(was) this.ramp(this.level(),.8); musicUI(); },
  waitForTap(){
    if(this.needTap||!this.on) return; this.needTap=true; musicUI();
    const evs=["pointerdown","touchend","keydown","click"];
    const go=()=>{ evs.forEach(e=>document.removeEventListener(e,go,true)); if(!this.needTap||!this.on) return;
      this.revivedAt=performance.now();
      if(!this.ctx||this.ctx.state==="closed"||this.frozen){ this.rebuild(); return; }   // a broken context gets a fresh one
      this.unlock(); this.ctx.resume().then(()=>{ if(this.ctx.state==="running") this.healthy(); else { this.needTap=false; this.waitForTap(); } }).catch(()=>{ this.needTap=false; this.waitForTap(); }); };
    evs.forEach(e=>document.addEventListener(e,go,true));
  },
  rebuild(){
    const old=this.ctx; this.frozen=false; try{ old&&old.close(); }catch(e){}
    this.ctx=null; this.bands={}; this.on=false; this.needTap=false; this.genre=null;
    this.start().then(()=>musicUI()).catch(()=>{ this.on=true; this.waitForTap(); });
  },
  tick(){
    if(!this.on||!this.ctx) return;
    const now=performance.now(),gap=this.lastTick?now-this.lastTick:40; this.lastTick=now;
    // iPad Low Power Mode and busy frames slow timers: schedule further ahead when ticks arrive late, then ease back
    AUD.look=Math.max(AUD.baseLook,Math.min(2.5,gap>250?gap/1000*1.8:AUD.look*.995));
    if(this.hiddenPause||this.needTap) return;
    const t=this.ctx.currentTime;
    if(this.ends.length>40||(this.ends.length&&now%1000<45)) this.ends=this.ends.filter(e=>e>t);
    // watchdog: a "running" clock that has stopped moving (seen on iPad after audio route changes)
    if(this.ctx.state==="running"){ if(!this.wd) this.wd={w:now,c:t}; else if(now-this.wd.w>2500){ if(t-this.wd.c<.25&&!document.hidden){ this.frozen=true; this.waitForTap(); } this.wd={w:now,c:t}; } }
    else { this.revive(); return; }
    for(const k in this.bands){ const b=this.bands[k]; if(!b.active) continue;
      if(t>b.until){ b.active=false; b.halt(t); continue; }
      b.pump(t); }
  }
};
// browsers slow timers in background tabs, so fade out while hidden and come back when visible
document.addEventListener("visibilitychange",()=>{
  if(!Music.ctx||!Music.on) return;
  if(document.hidden){ Music.hiddenPause=true; Music.ramp(0,.3); setTimeout(()=>{ if(document.hidden) Music.ctx.suspend().catch(()=>{}); },400); }
  else { Music.wd=null; Music.lastTick=0; Music.revive(); }
});
window.addEventListener("pageshow",e=>{ if(e.persisted&&Music.on) Music.revive(); });
function impulse(ctx,sec,decay){ const len=Math.floor(ctx.sampleRate*sec),buf=ctx.createBuffer(2,len,ctx.sampleRate);
  for(let c=0;c<2;c++){ const d=buf.getChannelData(c); for(let i=0;i<len;i++){ const fade=Math.min(1,i/(ctx.sampleRate*.004)); d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay)*fade; } } return buf; }

/* ---- building blocks: every voice fades in from 0 and back to 0 before it stops ---- */
function osc(M,type,f,t,end,det){ const o=M.ctx.createOscillator(); o.type=type; o.frequency.value=f; if(det) o.detune.value=det; o.start(t); o.stop(end); M.ends.push(end); return o; }
// voices are counted by when they end, not by "ended" events: Safari on iPad doesn't always send those, and a drifting count used to silence the music
const busy=(M,n)=>M.ends.length+n>AUD.maxNodes;
function envG(ctx,t,a,peak,dur){ const g=ctx.createGain(),p=g.gain; p.value=0; p.setValueAtTime(0,t); p.linearRampToValueAtTime(peak,t+a);
  p.exponentialRampToValueAtTime(Math.max(peak*.015,1e-5),t+Math.max(a+.01,dur*.88)); p.linearRampToValueAtTime(0,t+dur); return g; }
function keysV(M,dest,f,t,dur,vol){ if(LATE||busy(M,2)) return; const ctx=M.ctx,g=envG(ctx,t,.006,vol,dur),lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=Math.min(5200,f*6); lp.Q.value=.3;
  const bg=ctx.createGain(); bg.gain.value=.16; osc(M,"sine",f,t,t+dur+.02).connect(lp); osc(M,"triangle",f*2,t,t+dur+.02).connect(bg); bg.connect(lp); lp.connect(g); g.connect(dest); }
function pluckV(M,dest,f,t,dur,vol,type,cut,cutEnd){ if(LATE||busy(M,1)) return; const ctx=M.ctx,g=envG(ctx,t,.004,vol,dur),lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.Q.value=.7;
  lp.frequency.setValueAtTime(cut||3000,t); lp.frequency.exponentialRampToValueAtTime(Math.max(120,cutEnd||600),t+dur); osc(M,type||"sawtooth",f,t,t+dur+.02).connect(lp); lp.connect(g); g.connect(dest); }
function bellV(M,dest,f,t,dur,vol){ if(LATE||busy(M,2)) return; const ctx=M.ctx,g=envG(ctx,t,.004,vol,dur),g2=envG(ctx,t,.004,vol*.3,dur*.45);
  osc(M,"sine",f,t,t+dur+.02).connect(g); osc(M,"sine",f*2.76,t,t+dur*.45+.02).connect(g2); g.connect(dest); g2.connect(dest); }
function padV(M,dest,freqs,t,dur,vol,cut){ if(LATE||busy(M,freqs.length*2)) return; const ctx=M.ctx,lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=cut||1200; lp.Q.value=.4;
  const g=ctx.createGain(),p=g.gain; p.value=0; p.setValueAtTime(0,t); p.linearRampToValueAtTime(vol,t+dur*.3); p.setValueAtTime(vol,t+dur*.65); p.linearRampToValueAtTime(0,t+dur);
  freqs.forEach(f=>[-7,7].forEach(d=>osc(M,"sawtooth",f,t,t+dur+.02,d).connect(lp))); lp.connect(g); g.connect(dest); }
function bassV(M,dest,f,t,dur,vol){ if(LATE||busy(M,1)) return; const ctx=M.ctx,g=envG(ctx,t,.008,vol,dur),lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=650;
  osc(M,"triangle",f,t,t+dur+.02).connect(lp); lp.connect(g); g.connect(dest); }
function kickV(M,dest,t,vol){ if(LATE) return; const o=osc(M,"sine",120,t,t+.42),g=envG(M.ctx,t,.005,vol,.4); o.frequency.setValueAtTime(120,t); o.frequency.exponentialRampToValueAtTime(45,t+.12); o.connect(g); g.connect(dest); }
function noiseV(M,dest,t,vol,type,freq,q,a,dur){ if(LATE||busy(M,1)) return; const ctx=M.ctx,s=ctx.createBufferSource(); s.buffer=M.noise; const f=ctx.createBiquadFilter(); f.type=type; f.frequency.value=freq; f.Q.value=q;
  const g=envG(ctx,t,a,vol,dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t,Math.random()*1.2); s.stop(t+dur+.02); M.ends.push(t+dur+.02); }
const hatV=(M,d,t,v)=>noiseV(M,d,t,v,"highpass",7000,.7,.002,.06);
const rimV=(M,d,t,v)=>noiseV(M,d,t,v,"bandpass",3000,4,.002,.05);
const brushV=(M,d,t,v)=>noiseV(M,d,t,v,"bandpass",4200,.6,.025,.25);
function snareV(M,d,t,v){ noiseV(M,d,t,v,"bandpass",1900,.8,.002,.2); if(LATE||busy(M,1)) return; const o=osc(M,"triangle",190,t,t+.14),g=envG(M.ctx,t,.003,v*.6,.12); o.connect(g); g.connect(d); }
// a seamless rain loop: the end is crossfaded into the start so the loop point can't click
function rainBed(M,dest,vol){ const ctx=M.ctx,sr=ctx.sampleRate,len=sr*6,F=Math.floor(sr*.5),raw=new Float32Array(len+F); let b=0;
  for(let i=0;i<raw.length;i++){ b=.97*b+.03*(Math.random()*2-1); raw[i]=b*1.6+(Math.random()*2-1)*.04; }
  const buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0); for(let i=0;i<len;i++) d[i]=raw[i]; for(let i=0;i<F;i++){ const k=i/F; d[i]=raw[i]*k+raw[len+i]*(1-k); }
  const s=ctx.createBufferSource(); s.buffer=buf; s.loop=true; const lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=2800; const hp=ctx.createBiquadFilter(); hp.type="highpass"; hp.frequency.value=250;
  const g=ctx.createGain(),t=ctx.currentTime; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+3); s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(dest); s.start(t);
  return tt=>{ try{ g.gain.cancelScheduledValues(tt); g.gain.setValueAtTime(g.gain.value,tt); g.gain.linearRampToValueAtTime(0,tt+.5); s.stop(tt+.6); }catch(e){} }; }
// a held voice (theremin, drone) that only ever glides, so it can't click
function heldVoice(M,dest,type,f){ const ctx=M.ctx,o=ctx.createOscillator(); o.type=type; o.frequency.value=f; const g=ctx.createGain(); g.gain.value=0; o.connect(g); g.connect(dest); o.start();
  return {o,g,glide(f2,t,tc){ if(!LATE) o.frequency.setTargetAtTime(f2,t,tc||.08); },level(v,t,tc){ if(!LATE) g.gain.setTargetAtTime(v,t,tc||.3); },
    stop(t){ try{ g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0,t,.15); o.stop(t+1); }catch(e){} }}; }
function trackBus(M,st,wet){ const ctx=M.ctx,out=ctx.createGain(); out.gain.value=0; const send=ctx.createGain(); send.gain.value=wet; out.connect(st.out); out.connect(send); send.connect(st.wet);
  const side=v=>{ if(!ctx.createStereoPanner) return out; const p=ctx.createStereoPanner(); p.pan.value=v; p.connect(out); const g=ctx.createGain(); g.connect(p); return g; };
  return {out,C:out,L:side(-.45),R:side(.45)}; }
const FORM8=["intro","A","A","B","A","B","break","B"];
const secOf=bar=>FORM8[Math.floor(bar/4)%FORM8.length];

/* ---- AI: electronica ---- */
function tNeuralDrift(M,st){ const ctx=M.ctx,B=trackBus(M,st,.22),arp=ctx.createGain(); arp.connect(B.L);
  const dl=ctx.createDelay(1); dl.delayTime.value=.45; const fb=ctx.createGain(); fb.gain.value=.28; const dg=ctx.createGain(); dg.gain.value=.5; arp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(dg); dg.connect(B.R);
  const A=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],Bp=[[53,57,60],[55,59,62],[52,55,59],[57,60,64]];
  const pats=[[0,2,1,3,2,4,3,5,4,3,2,4,1,3,0,2],[0,1,2,3,4,5,4,3,2,3,4,5,3,2,1,0],[0,3,1,4,2,5,1,4,0,3,2,5,1,4,2,3]];
  const mel=Melody(57,SCALES.minor,7,15); let pat=pats[0],ph=[];
  return {name:"Neural Drift",style:"synthwave",out:B.out,dt:.15,len:190,i:0,
    step(t){ const s=this.i%16,bar=Math.floor(this.i/16),sec=secOf(bar),ch=(sec==="B"?Bp:A)[bar%4];
      if(s===0&&bar%4===0) pat=pick(pats);
      const tones=[ch[0]+12,ch[1]+12,ch[2]+12,ch[0]+24,ch[1]+24,ch[2]+24];
      if(sec!=="intro"||s%2===0) pluckV(M,arp,mtof(tones[pat[s]]),t,.2,sec==="break"?.02:.028,"square",4200,1400);
      if(s===0) padV(M,B.C,ch.map(mtof),t,16*this.dt+.3,.009,1500);
      if(sec==="A"||sec==="B"){ if(s%4===0) kickV(M,B.C,t,.24); if(s%4===2) hatV(M,B.R,t,.02); if(s===4||s===12) snareV(M,B.C,t,.03);
        if([0,3,6,8,11,14].includes(s)) pluckV(M,B.C,mtof(ch[0]-12),t,.24,.06,"sawtooth",700,180); }
      if(sec==="B"){ if(s===0) ph=mel.phrase(8,ch); const n=ph[s>>1]; if(s%2===0&&n) pluckV(M,B.C,mtof(n+12),t,.34,.022,"sawtooth",3000,900); }
      this.i++; }}; }
function tLatentSpace(M,st){ const B=trackBus(M,st,.45);
  const prog=[[50,53,57,60],[55,59,62,65],[46,50,53,57],[48,52,55,59]],mel=Melody(62,SCALES.dorian,0,9); let ph=[];
  return {name:"Latent Space",style:"downtempo electronica",out:B.out,dt:60/84/4,len:200,i:0,
    step(t){ const s=this.i%16,bar=Math.floor(this.i/16),sec=secOf(bar),ch=prog[bar%4];
      if(s===0) ch.forEach((n,k)=>keysV(M,k%2?B.L:B.R,mtof(n),t+k*.012,3,.03));
      if(sec!=="intro"&&sec!=="break"){ if(s===0||s===10) kickV(M,B.C,t,.22); if(s===8) rimV(M,B.C,t,.05); if(s%2===1&&chance(.35)) hatV(M,B.R,t,.012);
        if(s===0||s===7||s===10) bassV(M,B.C,mtof(ch[0]-12),t,.6,.12);
        if(chance(.06)) pluckV(M,B.L,mtof(pick(ch)+36),t,.08,.012,"sine",8000,4000); }
      if(sec==="B"||sec==="break"){ if(s===0) ph=mel.phrase(8,ch); const n=ph[s>>1]; if(s%2===0&&n) bellV(M,chance(.5)?B.L:B.R,mtof(n+12),t,1.6,.022); }
      else if(chance(.05)) bellV(M,B.R,mtof(pick(ch)+24),t,2.2,.014);
      this.i++; }}; }
function tGradient(M,st){ const ctx=M.ctx,B=trackBus(M,st,.2),lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.Q.value=7; lp.frequency.value=320; lp.connect(B.C);
  let seq=[0,0,12,0,7,0,10,0,0,12,0,7,0,3,0,5]; const roots=[40,36,38,40],thirds=[3,4,4,3];
  return {name:"Gradient Descent",style:"minimal techno pulse",out:B.out,dt:60/116/4,len:180,i:0,
    step(t){ const s=this.i%16,bar=Math.floor(this.i/16),sec=secOf(bar),root=roots[bar%4];
      if(s===0&&!LATE) lp.frequency.setTargetAtTime(320+2000*Math.sin(Math.PI*((bar%32)/32)),t,.6);   // the filter opens and settles like a loss curve
      if(s===0&&bar%8===0&&chance(.6)){ seq=seq.slice(); seq[Math.floor(Math.random()*16)]=pick([0,3,5,7,10,12]); }
      pluckV(M,lp,mtof(root+seq[s]),t,.14,sec==="break"?.03:.045,"sawtooth",4000,800);
      if(sec!=="intro"&&sec!=="break"){ if(s%4===0) kickV(M,B.C,t,.24); if(s%4===2) hatV(M,B.R,t,.02); if(sec==="B"&&(s===4||s===12)) snareV(M,B.L,t,.025); }
      if(s===0&&(sec==="B"||sec==="break")) padV(M,B.C,[root+24,root+24+thirds[bar%4],root+31].map(mtof),t,16*this.dt,.008,1300);
      if(sec==="B"&&s===8&&chance(.4)) bellV(M,B.R,mtof(root+36+pick([0,7,12])),t,1.2,.015);
      this.i++; }}; }

/* ---- Science fiction: cosmic ---- */
function tEventHorizon(M,st){ const ctx=M.ctx,B=trackBus(M,st,.6);
  const th=heldVoice(M,B.C,"sine",mtof(69)),vib=ctx.createOscillator(),vg=ctx.createGain(); vib.frequency.value=5.2; vg.gain.value=4; vib.connect(vg); vg.connect(th.o.frequency); vib.start();
  const drone=heldVoice(M,B.C,"sine",mtof(38));
  const A=[[50,57,64,65],[46,53,57,62],[43,50,58,57],[45,52,57,61]],Bp=[[46,53,58,62],[48,55,60,64],[50,57,62,65],[45,52,57,61]];
  const mel=Melody(50,SCALES.minor,7,14),bells=[74,76,77,81,84,86];
  return {name:"Event Horizon",style:"theremin and starlight",out:B.out,dt:1,len:200,i:0,ml:0,
    dispose(t){ th.stop(t); drone.stop(t); try{ vib.stop(t+1); }catch(e){} },
    step(t){ const bar=Math.floor(this.i/8),ch=(Math.floor(bar/2)%2?Bp:A)[bar%4];
      if(this.i===0) drone.level(.035,t,2);
      if(this.i%8===0) padV(M,B.C,ch.map(mtof),t,8.6,.014,1100);
      if(this.ml<=0){ if(chance(.82)){ const len=pick([2,2,3,4,4,6]); th.glide(mtof(mel.next(ch,true)),t,.08); th.level(.045,t,.25); th.level(.015,t+len-.6,.3); this.ml=len; }
        else { th.level(0,t,.4); this.ml=pick([2,4]); } }
      this.ml--;
      if(chance(.3)) bellV(M,chance(.5)?B.L:B.R,mtof(pick(bells)+12),t+Math.random()*.4,2.4,.016);
      this.i++; }}; }
function tOrbital(M,st){ const ctx=M.ctx,B=trackBus(M,st,.5),lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.Q.value=5; lp.frequency.value=900;
  const lfo=ctx.createOscillator(),lg=ctx.createGain(); lfo.frequency.value=.03; lg.gain.value=650; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
  const dl=ctx.createDelay(1); dl.delayTime.value=60/112*.75; const fb=ctx.createGain(); fb.gain.value=.35; lp.connect(B.L); lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(B.R);
  const drone=heldVoice(M,B.C,"triangle",mtof(36)); let seq=[0,7,12,15,12,7,3,7,0,7,12,19,15,12,10,7]; const roots=[48,44,46,43];
  return {name:"Orbital Sequencer",style:"Berlin-school synth",out:B.out,dt:60/112/4,len:200,i:0,
    dispose(t){ drone.stop(t); try{ lfo.stop(t+1); }catch(e){} },
    step(t){ const s=this.i%16,bar=Math.floor(this.i/16),sec=secOf(bar),root=roots[bar%4];
      if(this.i===0) drone.level(.05,t,3); if(s===0) drone.glide(mtof(root-12),t,.4);
      if(s===0&&bar%4===0&&chance(.6)){ seq=seq.slice(); seq[Math.floor(Math.random()*16)]=pick([0,3,7,10,12,15,19]); }
      if(sec!=="intro"||s%2===0) pluckV(M,lp,mtof(root+seq[s]),t,.2,.028,"sawtooth",3000,600);
      if(s===0&&bar%2===0) padV(M,B.C,[root+12,root+19,root+24].map(mtof),t,32*this.dt,.012,900);
      if(sec==="B"&&s%4===0) bassV(M,B.C,mtof(root-12),t,.3,.09);
      if(chance(.03)) bellV(M,B.R,mtof(root+36+pick([0,7,12])),t,2.6,.012);
      this.i++; }}; }
function tLullaby(M,st){ const B=trackBus(M,st,.65),prog=[[51,58,62,67],[53,57,60,65],[48,55,58,63],[46,53,58,62]],mel=Melody(51,SCALES.lydian,9,16); let ml=0;
  return {name:"Starship Lullaby",style:"slow cosmic pads",out:B.out,dt:60/66,len:200,i:0,
    step(t){ const beat=this.i%4,bar=Math.floor(this.i/4),ch=prog[Math.floor(bar/2)%4];
      if(beat===0&&bar%2===0){ padV(M,B.C,ch.map(mtof),t,8*this.dt+.6,.012,900); bassV(M,B.C,mtof(ch[0]-12),t,6,.08); }
      if(ml<=0&&chance(.8)){ const len=pick([1,2,2,3]); bellV(M,chance(.5)?B.L:B.R,mtof(mel.next(ch,beat===0)),t,len*this.dt+1.4,.022); ml=len; }
      ml--; if(bar%8===0&&beat===0) kickV(M,B.C,t,.09);
      this.i++; }}; }

/* ---- Science: curious classical ---- */
const BACH_BARS=[[60,64,67,72,76],[60,62,69,74,77],[59,62,67,74,77],[60,64,67,72,76],[60,64,69,76,81],[60,62,66,69,74],[59,62,67,74,79],[59,60,64,67,72],[57,60,64,67,72],[50,57,62,66,72],[55,59,62,67,71],[55,58,64,67,73],[53,57,62,69,74],[53,56,62,65,71],[52,55,60,67,72],[52,53,57,60,65],[50,53,57,60,65],[43,50,55,59,65],[48,52,55,60,64]];
function tBach(M,st){ const B=trackBus(M,st,.3),firstPiano=chance(.5);
  return {name:"Prelude in C, BWV 846",style:"J. S. Bach: harpsichord, then piano",out:B.out,dt:.2,len:BACH_BARS.length*16*.215*2+1,i:0,
    step(t){ const s=this.i%16,bi=Math.floor(this.i/16),pass=Math.floor(bi/BACH_BARS.length),n=BACH_BARS[bi%BACH_BARS.length],pat=[0,1,2,3,4,2,3,4],k=pat[s%8];
      const piano=(pass%2===0)===firstPiano; this.dt=piano?.23:.2; const side=k<2?B.L:k>2?B.R:B.C;
      if(piano){ keysV(M,side,mtof(n[k]),t,1.3,.034); if(s===0||s===8) keysV(M,B.L,mtof(n[0]),t,2.8,.05); if(s===1||s===9) keysV(M,B.L,mtof(n[1]),t,2.4,.034); }
      else { pluckV(M,side,mtof(n[k]),t,.75,.032,"sawtooth",3200,800); if(s===0||s===8) pluckV(M,B.L,mtof(n[0]),t,1.5,.038,"sawtooth",2200,450); if(s===1||s===9) pluckV(M,B.L,mtof(n[1]),t,1.3,.028,"sawtooth",2500,500); }
      this.i++; }}; }
function tWaltz(M,st){ const B=trackBus(M,st,.45),A=[[43,59,62,66],[38,57,61,66]],Bp=[[40,55,59,62],[47,57,62,66],[45,55,60,64],[50,57,60,66]],mel=Melody(62,SCALES.major,7,13); let left=0;
  return {name:"Laboratory Waltz",style:"slow piano in three",out:B.out,dt:60/72/2,len:190,i:0,
    step(t){ const s=this.i%6,bar=Math.floor(this.i/6),ch=Math.floor(bar/8)%2?Bp[bar%4]:A[bar%2];
      if(s===0) keysV(M,B.L,mtof(ch[0]),t,2.6,.07);
      if(s===2) ch.slice(1).forEach((n,k)=>keysV(M,B.C,mtof(n),t+k*.01,1.9,.03));
      if(bar>=4&&left<=0&&(s===0||s===3)&&chance(.7)){ const len=pick([3,3,6,6,9]); keysV(M,B.R,mtof(mel.next(ch,s===0)),t,len*this.dt+1,.055); left=len; }
      left--; this.i++; }}; }
function tHarmonics(M,st){ const B=trackBus(M,st,.55),F=55,drone=heldVoice(M,B.C,"sine",F); let p=2;
  return {name:"Harmonic Series",style:"the overtones of one 55 Hz string",out:B.out,dt:1,len:170,i:0,dispose(t){ drone.stop(t); },
    step(t){ if(this.i===0) drone.level(.05,t,3);
      if(this.i%3===0){ const n=p; p=p>=16?2:p+1; padV(M,n%2?B.L:B.R,[F*n],t,9,.022/Math.sqrt(n),6000); bellV(M,n%2?B.L:B.R,F*n*2,t,2.8,.012); }
      if(this.i%16===8) [8,9,10,12,16,12,10,9].forEach((n,k)=>pluckV(M,k%2?B.L:B.R,F*n,t+k*.18,1.1,.018,"sine",6000,2000));
      this.i++; }}; }

/* ---- Leadership & DevOps: focus ---- */
function tDeployFriday(M,st){ const ctx=M.ctx,B=trackBus(M,st,.3),warm=ctx.createBiquadFilter(); warm.type="lowpass"; warm.frequency.value=2200; warm.connect(B.C);
  const A=[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]],Bp=[[50,53,57,60],[55,59,62,65],[48,52,55,59],[57,60,64,67]],mel=Melody(60,SCALES.pentMaj,5,11); let ph=[];
  return {name:"Deploy Friday",style:"lo-fi beats",out:B.out,dt:60/78/4,len:190,i:0,
    step(t){ const s=this.i%16,bar=Math.floor(this.i/16),sec=secOf(bar),ch=(sec==="B"?Bp:A)[bar%4],tt=t+(s%2?.05:0);
      if(s===0||s===5||(s===10&&chance(.3))) ch.forEach((n,k)=>keysV(M,k%2?B.L:B.R,mtof(n),tt+k*.014,s===0?2.4:1.4,.028));
      if(sec!=="intro"&&sec!=="break"){
        if(s===0||s===8||(s===10&&chance(.4))) kickV(M,B.C,tt,.26); if(s===4||s===12) snareV(M,B.C,tt,.04); if((s===7||s===15)&&chance(.25)) snareV(M,B.C,tt,.01);
        hatV(M,B.R,tt,s%2?.007:.012); if(bar%4===3&&s>=13&&chance(.5)) snareV(M,B.C,tt,.018);
        if(s===0||s===8||(s===14&&chance(.5))) bassV(M,B.C,mtof(ch[0]-12+(s===14?7:0)),tt,.8,.11); }
      if(sec==="B"||(sec==="A"&&bar%8>=4)){ if(s===0) ph=mel.phrase(8,ch); const n=ph[s>>1]; if(s%2===0&&n) keysV(M,warm,mtof(n+12),tt,1.1,.03); }
      this.i++; }}; }
function tStandup(M,st){ const ctx=M.ctx,B=trackBus(M,st,.35),vib=ctx.createGain(); vib.gain.value=.75; const trem=ctx.createOscillator(),tg=ctx.createGain(); trem.frequency.value=5.5; tg.gain.value=.25; trem.connect(tg); tg.connect(vib.gain); trem.start(); vib.connect(B.R);
  const prog=[[53,56,60,63,67],[46,50,56,60,67],[51,55,58,62,65],[48,51,55,58,62]],mel=Melody(63,SCALES.major,5,12); let ph=[];
  return {name:"Stand-up",style:"chillhop jazz",out:B.out,dt:60/88/2,len:190,i:0,dispose(t){ try{ trem.stop(t+1); }catch(e){} },
    step(t){ const s=this.i%8,bar=Math.floor(this.i/8),ch=prog[bar%4],nx=prog[(bar+1)%4],tt=t+(s%2?.06:0),sec=Math.floor(bar/4)%4;
      if(s===0||(s===3&&chance(.5))) ch.slice(1).forEach((n,k)=>keysV(M,k%2?B.L:B.R,mtof(n),tt+k*.012,1.8,.022));
      if(s%2===0){ const q=s/2,bn=q===0?ch[0]:q===3?nx[0]-1:pick([ch[0]+7,ch[2]-12,ch[0]+12,ch[1]-12]); bassV(M,B.C,mtof(bn-12),tt,.5,.1); }
      if(sec===1||sec===2){ if(s===0||s===5) kickV(M,B.C,tt,.18); if(s===2||s===6){ brushV(M,B.L,tt,.03); rimV(M,B.C,tt,.02); } if(s%2===1) hatV(M,B.R,tt,.006);
        if(s===0) ph=mel.phrase(8,ch); const n=ph[s]; if(n&&(s%2===0||chance(.5))) bellV(M,vib,mtof(n+12),tt,1.3,.03); }
      else if(s===2||s===6) brushV(M,B.L,tt,.02);
      this.i++; }}; }
function tDeepWork(M,st){ const B=trackBus(M,st,.5),stopR=rainBed(M,B.C,.05),prog=[[57,61,64,68,71],[54,57,61,64,68],[50,54,57,61,64],[52,56,59,61,66]],mel=Melody(57,SCALES.pentMaj,5,11);
  return {name:"Deep Work",style:"rain and slow keys, no drums",out:B.out,dt:1,len:200,i:0,dispose(t){ stopR(t); },
    step(t){ const bar=Math.floor(this.i/4),beat=this.i%4,ch=prog[Math.floor(bar/2)%4];
      if(beat===0&&bar%2===0){ ch.forEach((n,k)=>keysV(M,k%2?B.L:B.R,mtof(n),t+k*.05,7,.022)); bassV(M,B.C,mtof(ch[0]-24),t,7,.07); }
      if(chance(.28)) keysV(M,chance(.5)?B.L:B.R,mtof(mel.next(ch,beat===0)+12),t+Math.random()*.3,3.2,.03);
      this.i++; }}; }

// level trims, measured from offline renders, so every track sits at a similar loudness
const TRIM={"Neural Drift":.65,"Latent Space":.93,"Gradient Descent":.6,"Event Horizon":.65,"Orbital Sequencer":.89,"Starship Lullaby":1.38,
  "Prelude in C, BWV 846":2.4,"Laboratory Waltz":1.5,"Harmonic Series":.82,"Deploy Friday":.83,"Stand-up":1.06,"Deep Work":1.5};
const STATIONS={
  ai:{label:"Electronica",tracks:[tNeuralDrift,tLatentSpace,tGradient]},
  sf:{label:"Cosmic ambient",tracks:[tEventHorizon,tOrbital,tLullaby]},
  sci:{label:"Curious classical",tracks:[tBach,tWaltz,tHarmonics]},
  lead:{label:"Focus music",tracks:[tDeployFriday,tStandup,tDeepWork]}
};
function makeStation(M,g){
  const ctx=M.ctx,S=STATIONS[g],out=ctx.createGain(),wet=ctx.createGain(); out.gain.value=0; wet.gain.value=0; out.connect(M.master); wet.connect(M.verb);
  const fade=(p,to,t,sec)=>{ p.cancelScheduledValues(t); p.setValueAtTime(p.value,t); p.linearRampToValueAtTime(to,t+sec); };
  return {g,out,wet,idx:-1,cur:null,playing:[],active:false,until:0,
    begin(t){ this.play((this.idx+1)%S.tracks.length,t); },   // coming back to a bookcase starts its next track
    play(i,t){ this.idx=i; const tr=S.tracks[i](M,this); tr.n=i+1; tr.of=S.tracks.length; tr.next=t+.1; tr.t0=t;
      tr.out.gain.setValueAtTime(0,t); tr.out.gain.linearRampToValueAtTime(TRIM[tr.name]||1,t+2.5); this.playing.push(tr); this.cur=tr; },
    nextTrack(t){ if(this.cur){ fade(this.cur.out.gain,0,t,3); this.cur.endAt=t+3.2; } this.play((this.idx+1)%S.tracks.length,t); },
    pump(now){
      for(const tr of this.playing){ if(tr.endAt&&now>tr.endAt) continue;
        if(tr.next<now+.03){                       // late after a stall: skip ahead silently instead of playing notes late
          const behind=now+.03-tr.next;
          if(behind>2){ const n=Math.ceil(behind/tr.dt); tr.i+=n; tr.next+=n*tr.dt; }
          LATE=true; try{ while(tr.next<now+.03){ tr.step(tr.next); tr.next+=tr.dt; } } finally{ LATE=false; } }
        while(tr.next<now+AUD.look){ tr.step(tr.next); tr.next+=tr.dt; } }
      this.playing=this.playing.filter(tr=>{ if(tr.endAt&&now>tr.endAt){ try{ tr.dispose&&tr.dispose(now); setTimeout(()=>{ try{ tr.out.disconnect(); }catch(e){} },1500); }catch(e){} return false; } return true; });
      if(this.cur&&now-this.cur.t0>this.cur.len){ this.nextTrack(now); if(M.genre===g) M.label(); } },
    halt(t){ this.playing.forEach(tr=>{ try{ fade(tr.out.gain,0,t,.3); tr.dispose&&tr.dispose(t+.3); setTimeout(()=>{ try{ tr.out.disconnect(); }catch(e){} },1500); }catch(e){} }); this.playing=[]; this.cur=null; }
  };
}

const musicBtn=document.getElementById("musicBtn"),musicRow=document.getElementById("musicRow");
function musicUI(){ if(!Music.on){ musicBtn.textContent="♪ Play music"; musicBtn.classList.remove("needtap"); return; }
  musicBtn.textContent=Music.needTap?"♪ Tap to resume music":"♪ Pause music"; musicBtn.classList.toggle("needtap",Music.needTap); }
musicBtn.onclick=async()=>{
  if(Music.revivedAt&&performance.now()-Music.revivedAt<700) return;   // this tap just brought the music back
  try{
    if(Music.on){ Music.stop(); musicBtn.textContent="♪ Play music"; musicBtn.setAttribute("aria-pressed","false"); musicRow.hidden=true; }
    else { await Music.start(); musicBtn.textContent="♪ Pause music"; musicBtn.setAttribute("aria-pressed","true"); musicRow.hidden=false; }
  }catch(e){ toast("Your browser blocked audio here. Try again, or open the page in its own tab."); }
};
document.getElementById("vol").oninput=e=>Music.setVolume(+e.target.value);
document.getElementById("nextTrack").onclick=()=>Music.next();


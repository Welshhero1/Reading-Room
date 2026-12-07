}
/* =====================================================================
   v20 (15 Nov 2026): each world gets its own light fitting, the bridge and
   observatory follow the real sky, and every world has its own way in.
   ===================================================================== */
const WL={fx:{},chand:[],base:null,u:{day:{value:1},dusk:{value:0},rain:{value:0},snow:{value:0},moon:{value:.15}},alpha:{ai:0,sf:0,sci:0,lead:0},trans:null};
WL.light={ai:{c:"#7fe0ff",k:.85},sf:{c:"#d2c4ff",k:.9},sci:null,lead:{c:"#ffc27a",k:1.05}};
function wlBuild(){
  // the classic chandelier: everything hanging at the centre of the dome
  const B=new THREE.Box3(),C=new THREE.Vector3(),S=new THREE.Vector3(),skip=new Set([HOLO.root,WX.pts,ENH.shafts,ENH.lampGlow,ENH.fireGlow,MAGIC.motes].concat(WORLD.parts));
  scene.children.forEach(o=>{ if(skip.has(o)||o.isLight||o.isSprite) return; B.setFromObject(o); if(B.isEmpty()) return; B.getCenter(C); B.getSize(S); if(Math.hypot(C.x,C.z)<.75&&C.y>3.3&&C.y<5.6&&Math.max(S.x,S.z)<1.8) WL.chand.push(o); });
  WL.base=DAYN.cl?DAYN.cl.color.clone():new THREE.Color("#ffc98a");
  const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,fog:false};
  // data core: two counter-rotating rings of light
  { const g=new THREE.Group(),r1=new THREE.Mesh(new THREE.TorusGeometry(2.05,.03,8,120),new THREE.MeshBasicMaterial(Object.assign({color:0x6fe3ff},add))),r2=new THREE.Mesh(new THREE.TorusGeometry(1.75,.014,8,110),new THREE.MeshBasicMaterial(Object.assign({color:0xb8f4ff},add)));
    r1.rotation.x=Math.PI/2; r2.rotation.x=Math.PI/2; g.add(r1,r2); g.position.y=3.45; scene.add(g); WL.fx.ai={g,mats:[r1.material,r2.material],spin:t=>{ r1.rotation.z=t*.25; r2.rotation.z=-t*.4; r2.position.y=Math.sin(t*.7)*.06; }}; }
  // starship: a ring of ceiling light panels
  { const n=8,im=new THREE.InstancedMesh(new THREE.BoxGeometry(1.2,.03,.2),new THREE.MeshBasicMaterial(Object.assign({color:0xe2d8ff},add)),n),m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),sc=new THREE.Vector3(1,1,1);
    for(let i=0;i<n;i++){ const a=i/n*Math.PI*2; p.set(Math.cos(a)*2.15,3.75,Math.sin(a)*2.15); q.setFromAxisAngle(new THREE.Vector3(0,1,0),-a+Math.PI/2); m.compose(p,q,sc); im.setMatrixAt(i,m); }
    im.frustumCulled=false; scene.add(im); WL.fx.sf={g:im,mats:[im.material],spin:t=>{ im.material.color.setHSL(.72,.6,.86+.04*Math.sin(t*1.3)); }}; }
  // ship's bridge: four brass lanterns on chains
  { const n=4,mk=(geo,mat)=>{ const im=new THREE.InstancedMesh(geo,mat,n); im.frustumCulled=false; scene.add(im); return im; },m=new THREE.Matrix4(),q=new THREE.Quaternion(),one=new THREE.Vector3(1,1,1);
    const brass=new THREE.MeshStandardMaterial({color:lin("#c9a24a"),metalness:.8,roughness:.35,transparent:true,opacity:0}),glow=new THREE.MeshBasicMaterial(Object.assign({color:0xffc070},add)),chainM=new THREE.MeshBasicMaterial({color:0x2a1c10,transparent:true,opacity:0});
    const frame=mk(new THREE.CylinderGeometry(.075,.06,.2,6,1,true),brass),cap=mk(new THREE.ConeGeometry(.09,.08,6),brass),bulb=mk(new THREE.SphereGeometry(.05,10,8),glow),chain=mk(new THREE.CylinderGeometry(.006,.006,1,4),chainM);
    for(let i=0;i<n;i++){ const a=Math.PI/4+i*Math.PI/2,x=Math.cos(a)*2.0,z=Math.sin(a)*2.0;
      [[frame,3.15],[cap,3.29],[bulb,3.15]].forEach(([im,y])=>{ m.compose(new THREE.Vector3(x,y,z),q,one); im.setMatrixAt(i,m); });
      m.compose(new THREE.Vector3(x,4.0,z),q,new THREE.Vector3(1,1.4,1)); chain.setMatrixAt(i,m); }
    WL.fx.lead={g:null,ims:[frame,cap,bulb,chain],mats:[brass,glow,chainM],spin:t=>{ glow.color.setRGB(1,.72+.05*Math.sin(t*7.1)*Math.sin(t*3.3),.42); }}; }
}
function wlSky(){ if(typeof DAYN.moonPh==="number") WL.u.moon.value=DAYN.moonPh; WL.u.day.value=DAYN.day; WL.u.dusk.value=DAYN.dusk; WL.u.rain.value+=((WX.kind==="rain"?1:0)-WL.u.rain.value)*.03; WL.u.snow.value+=((WX.kind==="snow"?1:0)-WL.u.snow.value)*.03; }
// the moon in the observatory window shows tonight's real phase
function wlMoon(g,x,y,r,ph){ g.save(); g.beginPath(); g.arc(x,y,r,0,7); g.clip(); g.fillStyle="#0b1330"; g.fillRect(x-r,y-r,r*2,r*2);
  g.shadowColor="#fff6d8"; g.shadowBlur=22; const lit="#fff3cc",waxing=ph<.5,k=Math.cos(ph*2*Math.PI);
  g.fillStyle=lit; g.beginPath(); g.arc(x,y,r,-Math.PI/2,Math.PI/2,!waxing); g.closePath(); g.fill(); g.shadowBlur=0;
  g.fillStyle=k>0?"#0b1330":lit; g.beginPath(); g.ellipse(x,y,Math.abs(k)*r,r,0,0,7); g.fill(); g.restore(); }
// signature transitions, drawn on a light 2D layer above the room for under a second
function wlTransition(g){ if(!MAGIC.on||reduceMotion) return; let cv=document.getElementById("wlFx"); if(!cv){ cv=document.createElement("canvas"); cv.id="wlFx"; cv.setAttribute("aria-hidden","true"); cv.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2"; document.body.appendChild(cv); }
  const W=cv.width=Math.round(innerWidth*Math.min(devicePixelRatio||1,1.5)),H=cv.height=Math.round(innerHeight*Math.min(devicePixelRatio||1,1.5)),x=cv.getContext("2d"),t0=performance.now(),dur=g==="lead"?1400:950,my=WL.trans={};
  const pts=Array.from({length:g==="sf"?160:g==="sci"?220:0},()=>({a:Math.random()*Math.PI*2,r:Math.random(),s:.5+Math.random()}));
  const step=now=>{ if(WL.trans!==my) return; const k=Math.min(1,(now-t0)/dur),e=Math.sin(k*Math.PI); x.clearRect(0,0,W,H);
    if(g==="sf"){ x.lineCap="round"; pts.forEach(p=>{ const r0=(p.r*.15+k*1.1*p.s)*Math.hypot(W,H)*.5,r1=r0*(1-.25*e); x.strokeStyle=`rgba(${200+p.s*50|0},${190+p.s*40|0},255,${.9*e})`; x.lineWidth=1+p.s*1.5; x.beginPath(); x.moveTo(W/2+Math.cos(p.a)*r1*.6,H/2+Math.sin(p.a)*r1*.6); x.lineTo(W/2+Math.cos(p.a)*r0,H/2+Math.sin(p.a)*r0); x.stroke(); }); }
    else if(g==="ai"){ const pos=k*1.3*W-.15*W; x.strokeStyle=`rgba(111,227,255,${.55*e})`; x.lineWidth=1; for(let i=0;i<=W;i+=36){ const d=Math.abs(i-pos); if(d<W*.18){ x.globalAlpha=1-d/(W*.18); x.beginPath(); x.moveTo(i,0); x.lineTo(i,H); x.stroke(); } } x.globalAlpha=1; for(let j=0;j<=H;j+=36){ x.strokeStyle=`rgba(111,227,255,${.22*e})`; x.beginPath(); x.moveTo(Math.max(0,pos-W*.18),j); x.lineTo(Math.min(W,pos+W*.18),j); x.stroke(); } const gr=x.createLinearGradient(pos-40,0,pos+40,0); gr.addColorStop(0,"rgba(111,227,255,0)"); gr.addColorStop(.5,`rgba(190,245,255,${.5*e})`); gr.addColorStop(1,"rgba(111,227,255,0)"); x.fillStyle=gr; x.fillRect(pos-40,0,80,H); }
    else if(g==="sci"){ const R=Math.hypot(W,H)*.55; pts.forEach(p=>{ const a=p.a+k*1.6*p.s*(p.r<.5?1:-.6),r=(.1+p.r*.9)*R; x.fillStyle=`rgba(255,240,200,${e*(.4+.6*p.s)})`; x.beginPath(); x.arc(W/2+Math.cos(a)*r,H/2+Math.sin(a)*r,.8+p.s*1.6,0,7); x.fill(); }); }
    else { for(let i=0;i<6;i++){ const cx=(i/5)*W+(k-.5)*W*.5*(i%2?1:-1),gr=x.createRadialGradient(cx,H*(.35+.1*i%3),0,cx,H*.45,W*.45); gr.addColorStop(0,`rgba(230,238,240,${.32*e})`); gr.addColorStop(1,"rgba(230,238,240,0)"); x.fillStyle=gr; x.fillRect(0,0,W,H); } }
    if(k<1) requestAnimationFrame(step); else x.clearRect(0,0,W,H); };
  requestAnimationFrame(step); }
{ const _upd=update; update=function(dt){ _upd(dt); try{ if(!WL.base) return; wlSky(); const g=currentGenre(),on=WORLD.on,k=Math.min(1,dt*2.6);
    let showChand=0,col=new THREE.Color(0,0,0),ks=0;
    GENRES.forEach(w=>{ const tgt=on&&w===g?1:0; WL.alpha[w]+=(tgt-WL.alpha[w])*k; if(Math.abs(tgt-WL.alpha[w])<.004) WL.alpha[w]=tgt; const a=WL.alpha[w],F=WL.fx[w];
      if(F){ F.mats.forEach(m=>{ m.opacity=a*(m.blending===THREE.AdditiveBlending?1:1); }); (F.ims||[F.g]).forEach(o=>{ if(o) o.visible=a>.01; }); if(a>.01) F.spin(elapsed); }
      const L=WL.light[w]; if(L){ col.add(new THREE.Color(L.c).multiplyScalar(a*L.k)); ks+=a; } else if(on&&w===g) showChand=1; });
    const classic=on?Math.max(0,1-ks):1; WL.chand.forEach(o=>{ o.visible=!on||showChand||classic>.6; });
    if(DAYN.cl){ col.add(WL.base.clone().multiplyScalar(classic)); DAYN.cl.color.copy(col); }
    if(ENH.lampGlow) ENH.lampGlow.material.color.copy(col.r+col.g+col.b>0?col:WL.base);
    if(on&&g!==WL.lastG&&WL.lastG) wlTransition(g); WL.lastG=g;
  }catch(e){} }; }

function worldsUI(){ const gd=document.createElement("div"); gd.id="worldGrade"; gd.setAttribute("aria-hidden","true"); gd.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:1;mix-blend-mode:soft-light;opacity:0;transition:opacity 1.2s,background 1.2s"; document.body.appendChild(gd);
  const b=document.createElement("button"); b.type="button"; b.className="tool-btn"; b.id="worldBtn"; b.title="Each bookcase in its own world: data core, starship, observatory, ship's bridge. Off returns the classic rotunda"; document.getElementById("surprise").before(b);
  const label=()=>{ b.textContent=WORLD.on?"◈ Worlds on":"◇ Worlds off"; b.setAttribute("aria-pressed",String(WORLD.on)); };
  b.onclick=()=>{ WORLD.on=!WORLD.on; store.set("reading-room-worlds",WORLD.on?1:0); WORLD.lastKey=""; label(); toast(WORLD.on?`Worlds on. You are in the ${WORLD.names[currentGenre()].toLowerCase()}`:"Worlds off. Back to the classic rotunda"); }; label(); }


/* ---------- v10: keep sound alive. The librarian's voice (and calls, alerts, headphones) can interrupt web audio, most of all on iPad and iPhone; bring room sounds and music back afterwards ---------- */
function audioRevive(){ try{ if(AMB.on&&AMB.ctx&&AMB.ctx.state!=="running"&&!document.hidden) AMB.ctx.resume().then(()=>{ const t=AMB.ctx.currentTime; AMB.g.gain.cancelScheduledValues(t); AMB.g.gain.setTargetAtTime(AMB.vol,t,.3); AMB.rain(); WORLD.lastKey=""; }).catch(()=>{}); }catch(e){}
  try{ if(Music.on&&Music.ctx&&Music.ctx.state!=="running"&&!document.hidden) Music.revive(); }catch(e){} }
["pointerdown","touchend","keydown"].forEach(ev=>window.addEventListener(ev,audioRevive,{capture:true,passive:true}));
setInterval(()=>{ if((AMB.on||Music.on)&&!HOLO.speaking) audioRevive(); },2500);
{ const _as=AMB.start.bind(AMB); AMB.start=function(){ _as(); try{ if(!AMB._sc){ AMB._sc=1; AMB.ctx.onstatechange=()=>{ if(AMB.on&&AMB.ctx.state!=="running"&&!document.hidden&&!HOLO.speaking) setTimeout(audioRevive,300); }; } }catch(e){} }; }


/* ---------- v11: a deep insight each time a book is opened, from a different angle every visit ---------- */
const INSIGHT_KEY="reading-room-insight-angles-v1";
const ANGLES={
  nonfic:["its central argument and the strongest evidence behind it","the most serious criticism of it, and who makes that criticism","one idea from it the reader could put to work this month while leading technology teams","how it agrees or clashes with another item on these shelves","what it was reacting against when it was written, and why that mattered","a question worth holding in mind while reading it","what in it has aged well and what has not","its most surprising or counter-intuitive claim, and whether it holds up","the assumption underneath it that the author never quite states","what a sceptical expert in the field would say after finishing it"],
  fiction:["the idea underneath the plot that the story is really testing","the scientific or technological premise it plays with, and how plausible that is","how it is built: structure, voice and pacing, and why that suits the story","what it says about our own present rather than its imagined future","how it sits in the history of its genre: what it inherited and what it changed","what kind of reader loves it and what kind bounces off, and why","a question to carry into it that will sharpen the reading","how it speaks to another item on these shelves"],
  link:["what this source does better than books on the same subject","how to get the most from it in twenty minutes","its point of view and blind spots, so the reader can weigh it","which item on these shelves it pairs with best, and why"]};
let insightCtl=null,insightSeq=0;
function insightAngle(b){ const set=b.source?ANGLES.link:b.w==="sf"?ANGLES.fiction:ANGLES.nonfic,mem=store.get(INSIGHT_KEY,{})||{}; let used=(mem[b.id]||[]).filter(i=>i<set.length); if(used.length>=set.length) used=used.slice(-1);
  const free=set.map((_,i)=>i).filter(i=>!used.includes(i)),pick=free[Math.floor(Math.random()*free.length)]; used.push(pick); mem[b.id]=used; const ks=Object.keys(mem); if(ks.length>300) delete mem[ks[0]]; store.set(INSIGHT_KEY,mem);
  return {text:set[pick],before:used.slice(0,-1).map(i=>set[i])}; }
async function holoInsight(b,fallback){ if(HOLO.mode==="off"||HOLO.hush||!b||b.nb) return; const my=++insightSeq; try{ if(insightCtl) insightCtl.abort(); }catch(e){} insightCtl=null;
  const local=()=>{ const bits=[b.why,b.best,b.hook,b.buzz].filter(Boolean),mem=store.get(INSIGHT_KEY,{})||{},k=(mem["~"+b.id]|0); mem["~"+b.id]=k+1; store.set(INSIGHT_KEY,mem); holoSay([fallback,bits[k%bits.length]].filter((x,i,a)=>x&&a.indexOf(x)===i).join(" "),{long:true,more:LIB.sample?b:null}); };
  if(!LIB.sample){ local(); return; }
  const A=insightAngle(b),j=JR[b.id]||{},cut=(t,n)=>{ t=String(t||"").replace(/\s+/g," ").trim(); return t.length>n?t.slice(0,n-1)+"…":t; },rel=(b.like||[]).map(id=>BY_ID[id]).filter(Boolean).map(x=>x.t+" by "+x.a).join("; ");
  const prompt=`You are the librarian of a private reading room, speaking aloud to the reader who has just taken this ${b.source?"source":b.series?"series":"book"} off the shelf.
Give ONE deep insight, not a summary and not a recommendation. The angle for this visit: ${A.text}.${A.before.length?` Angles already covered on earlier visits, so do not repeat them: ${A.before.join("; ")}.`:""}
Rules: at most 85 words in three to five spoken sentences; British English; plain text with no lists, headings or markdown; start straight in with the insight, no greeting and no "this book". Draw on what you reliably know about the work as well as the notes below. Be specific and substantive: name the actual idea, argument or technique. Do not quote passages from the work, and do not invent facts, names, studies or figures; if you are unsure of a detail, leave it out.${b.fresh&&b.status==="coming"?" This title is not published yet, so reason only from the description and say that this is a preview of what to expect.":""}${b.w==="sf"&&!b.source?" No spoilers beyond the premise.":""}
Work: ${b.t} by ${b.a}${b.y?` (${b.y})`:""}. ${b.source?"A free "+(KINDS[b.kind]?KINDS[b.kind].label:"source")+".":""}
Shelf notes: ${cut(b.syn,700)} ${cut(b.why,300)}
${rel?`Related items on the shelves: ${rel}.`:""}
The reader: ${j.st==="done"?"has finished it":j.st==="reading"?"is reading it now":"has not read it yet"}${j.rate?`, rated it ${j.rate} out of 5`:""}${j.note?`, and wrote this note: "${cut(j.note,240)}"`:""}${isOwned(b.id)?"; owns a copy":""}.`;
  HOLO.thinking=true; holoSay("Let me think about this one…",{silent:true}); const ctl=insightCtl=new AbortController();
  try{ const r=await LIB.sample(prompt,{signal:ctl.signal,cache:false,modelTier:"default"}); if(my!==insightSeq) return; const t=String((r&&r.text)||"").trim(); HOLO.thinking=false; if(t) holoSay(t,{long:true,more:b}); else local(); }
  catch(e){ if(my!==insightSeq||(e&&e.name==="AbortError")) return; HOLO.thinking=false; if(e&&e.code==="not_granted") LIB.sample=null; local(); } }
{ const _hr2=hideReader; hideReader=function(){ _hr2(); try{ insightSeq++; if(insightCtl) insightCtl.abort(); insightCtl=null; HOLO.thinking=false; HOLO.more=null; const bub=document.getElementById("holoSay"); if(bub&&/Let me think/.test(bub.textContent)) bub.hidden=true; }catch(e){} }; }


/* ---------- v14: talk to the librarian. Click her, press T or use the Talk button, speak, and she answers aloud ---------- */
function holoTalk(){ const d=LIB.dict;
  if(!d){ openDrawer(document.getElementById("libDrawer")); setTimeout(()=>{ libInput.focus({preventScroll:true}); },320); toast("Speaking is not available in this browser, so type your question instead"); return; }
  if(LIB.listening){ LIB.autoSend=true; d.stop().catch(()=>{}); return; }          // a second press sends what you have said
  holoStop(); HOLO.hush=false; HOLO.greeted=true; HOLO.convo=true; HOLO.convoWait=0; libInput.value=""; LIB.base=""; LIB.autoSend=true;
  libMic.click();                                                                   // starts the microphone inside this click or key press
  LIB.autoSend=true;
  HOLO.talk={t0:performance.now(),last:"",lastAt:performance.now()}; holoSay("Listening… ask me for a book, or about one.",{silent:true}); HOLO.bubbleUntil=performance.now()+60000; }
setInterval(()=>{ const T=HOLO.talk; if(!T) return; const now=performance.now(),v=libInput.value.trim(),bub=document.getElementById("holoSay");
  if(LIB.listening) T.heard=true;
  if(T.heard?!LIB.listening:now-T.t0>15000){ HOLO.talk=null; if(!v&&!T.last){ LIB.autoSend=false; if(bub&&/^Listening/.test(bub.textContent)) bub.hidden=true; if(!T.heard){ if(T.auto){ HOLO.noAuto=true; holoSay("Press T or tap Talk when you want to reply.",{silent:true}); } else toast("The microphone did not start. Allow it when asked, or type your question"); } else if(T.auto) HOLO.convo=false; } return; }
  if(v!==T.last){ T.last=v; T.lastAt=now; if(bub){ bub.hidden=false; bub.querySelector("p").textContent="“"+v+"”"; HOLO.bubbleUntil=now+60000; } }
  if(LIB.listening&&((v&&now-T.lastAt>2200)||(!v&&now-T.t0>10000))){ LIB.autoSend=!!v; LIB.dict.stop().catch(()=>{}); } },200);
window.addEventListener("keydown",e=>{ if(e.code==="KeyT"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||"")&&LIB.dict) holoTalk(); });
function talkUI(){ const b=document.createElement("button"); b.type="button"; b.className="tool-btn lib-btn"; b.id="talkBtn"; b.hidden=true; b.title="Speak to the librarian (or press T, or click her). Press again to send"; b.textContent="🎙 Talk"; document.getElementById("openLib").after(b); b.onclick=holoTalk;
  setInterval(()=>{ const ok=!!LIB.dict; if(b.hidden===ok) b.hidden=!ok; const on=!!LIB.listening&&!!HOLO.talk; b.textContent=on?"🎙 Listening · tap to send":"🎙 Talk"; b.classList.toggle("needtap",on); },300); }


/* ---------- v15: a real conversation. She talks with you and only moves you when you ask her to ---------- */
async function holoAct(verb,arg){ try{ const wait=async()=>{ for(let i=0;i<60&&cam.moving;i++) await new Promise(r=>setTimeout(r,100)); }; await wait();
    const g=GENRES.includes(arg)?arg:null,b=BY_ID[arg];
    if((verb==="go"||verb==="open")&&b){ libGo(b.id); }
    else if(verb==="face"&&g){ if(!readerEl.hidden) await putBack(); await wait(); if(cam.mode==="shelf") await stepBack(); await wait(); await turnTo(g); }
    else if(verb==="up"){ const k=g||currentGenre(); if(!readerEl.hidden) await putBack(); await wait(); if(cam.mode==="shelf"&&shelf.g===k) return; if(cam.mode==="shelf") await stepBack(); await wait(); await turnTo(k); await wait(); await stepUp(k); }
    else if(verb==="back"){ if(!readerEl.hidden) await putBack(); else if(cam.mode==="shelf") await stepBack(); }
    else if(verb==="list"&&b){ if(!myList.includes(b.id)) toggleList(b.id); }
    else if(verb==="bye"){ HOLO.convo=false; HOLO.convoWait=0; }
  }catch(e){ console.warn("act",e); } }
{ const _lp3=libPreamble; libPreamble=function(){ return _lp3()+`\n\nConversation and actions (these rules override anything above about flying the reader to a pick):
- This is a spoken, back-and-forth conversation. Talk like a knowledgeable librarian: answer what was asked, discuss books and ideas, give opinions and comparisons, and ask a short follow-up when it helps. Two to four sentences is usual.
- Naming or recommending an item does NOT move the reader. Keep marking items you mention with [[id]] so they appear as buttons, but stay where you are.
- Take an action ONLY when the reader clearly asks you to go somewhere or do something, for example "take me to it", "show me that one", "go to the science bookcase", "step up", "open it", "put it back", "step back", "add it to my list". Then end your reply with exactly one tag from this list:
  {{do: go ID}} walk to that item and take it off the shelf (also for "open it" and "show me")
  {{do: face ai}} or sf, sci, lead: turn to that bookcase from the centre of the room
  {{do: up ai}} or sf, sci, lead: go to that bookcase and step up to its shelves
  {{do: back}} put the open book back, or step back from the shelves
  {{do: list ID}} add that item to the reading list
  {{do: bye}} when the reader says goodbye, thanks you and is finished, or asks you to stop listening
- If the request is ambiguous ("that one" with nothing recently discussed), ask which they mean instead of acting. Never add a tag just because you made a suggestion.`; }; }
{ const _li3=libInputMsgs; libInputMsgs=function(q){ const m=_li3(q); try{ const rb=typeof readingBook!=="undefined"&&readingBook; const where=`\n\n[Right now: the reader is ${cam.mode==="shelf"?"up at the shelves of":"in the centre of the room facing"} the ${WINGS[currentGenre()].name} bookcase (${currentGenre()}). ${rb?`The open book is ${rb.t} (${rb.id}).`:"No book is open."}]`;
    if(Array.isArray(m)&&m.length&&typeof m[m.length-1].content==="string") m[m.length-1].content+=where; }catch(e){} return m; }; }
// hands-free: once you have spoken to her, she listens again when she finishes each answer
setInterval(()=>{ const H=HOLO,now=performance.now(); if(!H.convo||!H.convoWait||H.noAuto||H.talk||H.hush||H.mode==="off"||!LIB.dict||LIB.busy||LIB.listening||H.speaking||now<H.simUntil+400||now-H.convoWait<2600||document.hidden) return;
  H.convoWait=0; try{ libInput.value=""; LIB.base=""; libMic.click(); LIB.autoSend=true; H.talk={t0:now,last:"",lastAt:now,auto:true}; H.bubbleUntil=now+60000; const bub=document.getElementById("holoSay"); if(bub){ const p=bub.querySelector("p"); if(bub.hidden||!p.textContent){ p.textContent="Listening…"; bub.hidden=false; } } }catch(e){ H.noAuto=true; } },300);


/* ---------- v16: a second voice. Where the Claude voice is not offered (iPad, iPhone, Safari, Firefox) she speaks with the device's own built-in speech ---------- */
const SYN={voice:null,q:0,seq:0,unlocked:false};
const synthOK=()=>{ try{ return typeof speechSynthesis!=="undefined"&&typeof SpeechSynthesisUtterance!=="undefined"; }catch(e){ return false; } };
function synthPick(){ try{ const vs=speechSynthesis.getVoices()||[]; if(!vs.length) return; const en=vs.filter(v=>/^en/i.test(v.lang)),gb=en.filter(v=>/en[-_]GB/i.test(v.lang)),want=/serena|kate|martha|stephanie|sonia|libby|hazel|susan|female|samantha|karen|moira|tessa|fiona|victoria|ava|allison|zira|jenny|aria/i;
    // quality first (Premium, then Enhanced, then standard), then a British female voice, then any English female voice, then any English voice
    const q=v=>/premium/i.test(v.name+" "+(v.voiceURI||""))?2:/enhanced/i.test(v.name+" "+(v.voiceURI||""))?1:0,score=v=>q(v)*100+(/en[-_]GB/i.test(v.lang)?20:0)+(want.test(v.name)?40:0)+(v.localService===false?-5:0);
    SYN.ranked=en.slice().sort((a,b)=>score(b)-score(a)); SYN.qual=q; SYN.auto=SYN.ranked[0]||null;
    const saved=store.get("reading-room-voice","auto"),mine=saved!=="auto"?vs.find(v=>v.voiceURI===saved||v.name===saved):null;
    SYN.missing=saved!=="auto"&&!mine; SYN.voice=mine||SYN.auto; if(typeof voiceRender==="function") voiceRender(); }catch(e){} }
if(synthOK()){ synthPick(); try{ speechSynthesis.addEventListener("voiceschanged",synthPick); }catch(e){}
  // iPad and iPhone only allow speech that begins from a tap, so the first tap or key press unlocks it with a silent word
  const unlock=()=>{ if(SYN.unlocked||HOLO.tts) return; SYN.unlocked=true; try{ const u=new SpeechSynthesisUtterance(" "); u.volume=0; speechSynthesis.speak(u); }catch(e){} };
  ["pointerup","touchend","keydown","click"].forEach(ev=>window.addEventListener(ev,unlock,{capture:true,passive:true})); }
function synthSpeak(text){ try{ if(!SYN.voice) synthPick(); speechSynthesis.cancel(); const parts=(text.match(/[^.!?…]+[.!?…]*\s*/g)||[text]).map(x=>x.trim()).filter(Boolean),my=++SYN.seq; SYN.q=parts.length; let started=false;
    const done=()=>{ if(my!==SYN.seq) return; if(--SYN.q<=0){ SYN.q=0; HOLO.speaking=false; setTimeout(audioRevive,400); } };
    parts.forEach(t=>{ const u=new SpeechSynthesisUtterance(t); if(SYN.voice){ u.voice=SYN.voice; u.lang=SYN.voice.lang; } else u.lang="en-GB"; u.rate=1; u.pitch=1.05;
      u.onstart=()=>{ if(my===SYN.seq){ started=true; HOLO.speaking=true; } }; u.onend=done; u.onerror=done; speechSynthesis.speak(u); });
    // if the device stays silent (speech blocked or no voice installed), move her lips for the length of the text and release the flag
    setTimeout(()=>{ if(my===SYN.seq&&!started){ HOLO.simUntil=performance.now()+Math.max(1800,Math.min(11000,text.length*55)); } },1500);
    setTimeout(()=>{ if(my===SYN.seq&&SYN.q>0){ SYN.q=0; HOLO.speaking=false; } },Math.max(8000,text.length*95+4000));
    return true; }catch(e){ return false; } }


/* ---------- v18: choose the librarian's device voice. Saved in this browser, so the iPad keeps its own choice ---------- */
function voiceUI(){ if(!synthOK()) return; const hd=document.querySelector("#libDrawer header"); if(!hd) return;
  const box=document.createElement("div"); box.className="voice-row"; box.id="voiceRow";
  box.innerHTML=`<label for="voiceSel">Librarian's voice on this device</label><div><select id="voiceSel"></select><button type="button" class="chip" id="voiceTry">▶ Try</button></div><small id="voiceNote"></small>`;
  hd.appendChild(box);
  document.getElementById("voiceSel").onchange=e=>{ store.set("reading-room-voice",e.target.value); synthPick(); const v=SYN.voice; toast(v?`The librarian will speak as ${v.name} on this device`:"Voice saved"); voiceSample(); };
  document.getElementById("voiceTry").onclick=voiceSample;
  synthPick(); voiceRender(); }
function voiceSample(){ try{ HOLO.hush=false; holoQuiet(); synthSpeak("Good evening. I am your librarian. Shall I find you something to read?"); }catch(e){} }
function voiceRender(){ const sel=document.getElementById("voiceSel"),note=document.getElementById("voiceNote"); if(!sel) return;
  const saved=store.get("reading-room-voice","auto"),list=SYN.ranked||[],ql=v=>["","Enhanced","Premium"][SYN.qual?SYN.qual(v):0];
  sel.innerHTML=""; const a=document.createElement("option"); a.value="auto"; a.textContent="Automatic"+(SYN.auto?` (${SYN.auto.name})`:""); sel.appendChild(a);
  list.forEach(v=>{ const o=document.createElement("option"); o.value=v.voiceURI||v.name; const t=ql(v); o.textContent=`${v.name}${t?" · "+t:""} · ${v.lang}`; sel.appendChild(o); });
  sel.value=SYN.missing?"auto":saved; if(sel.value!==saved&&!SYN.missing) sel.value="auto";
  note.textContent=HOLO.tts?"This browser has the natural Claude voice, which the librarian uses first. This setting applies where that voice is not available.":SYN.missing?"Your saved voice is not offered by this browser right now, so she is using the automatic choice.":!list.length?"No English voices are offered yet. Reopen this drawer in a moment.":""; }


/* ---------- v19: no welcome card. Help is in the librarian's drawer, and she answers "how do I…" questions ---------- */
function helpUI(){ const hd=document.querySelector("#libDrawer header .row"); if(!hd) return; const b=document.createElement("button"); b.type="button"; b.className="chip"; b.textContent="How to get around"; b.style.marginLeft="auto"; b.style.marginRight="8px";
  hd.insertBefore(b,hd.lastElementChild); b.onclick=()=>{ closeDrawers(); help.classList.remove("hidden"); document.getElementById("hideHelp").focus({preventScroll:true}); }; }
{ const _lp4=libPreamble; libPreamble=function(){ return _lp4()+`\n\nHelping the reader get around (answer briefly and practically when asked how to do something; offer to do it for them with an action tag if they want):
- Turn between bookcases: left and right arrow keys, drag, or the arrows on the dock at the bottom. Step up to a bookcase: up arrow, click it, or the dock's middle button. On the ladder: left and right slide, up and down or drag to climb. Escape steps back.
- Zoom is how you move in and out: pinch out on iPad or iPhone, or scroll up with a mouse or trackpad (or press +), to zoom in from the middle of the room; keep going and you glide up to the shelf under your fingers or pointer. Pinch in or scroll down (or press -) to step back to the middle, then zoom out. At a shelf, drag up and down or use the arrow keys to climb. The Step up button and Escape still work.
- Take a book: click it. Put it back: the cross on the book, or Escape. Its last page has Want to read, Reading now, Finished, stars and a note.
- Top shelf of every bookcase: free links and the reader's NotebookLM notebooks (L jumps there). Next shelf: new and coming soon (N hops between top shelves). Series sit as one box set.
- Top-right buttons: Magic (animation on or off), Play music, Room sounds, Ask the Librarian, Talk, Hologram (voice, text or off), Worlds (themed bookcases on or off), Surprise me, Find a book (a searchable list of everything), My notebooks, Reading list (with reading progress).
- Talking: click the librarian, press T or Talk. Stop or Q silences her; Stay quiet keeps her silent until woken. The voice setting is in this drawer.
- Sort a shelf: the Sort button on the dock. Golden books are ones the reader owns.`; }; }

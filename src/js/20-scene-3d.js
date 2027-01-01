/* ================================================================== */
/* 3D reading room                                                     */
/* ================================================================== */
const canvasEl=document.getElementById("scene");
let has3D=typeof THREE!=="undefined";
let renderer,scene,camera;
try{ if(has3D) renderer=new THREE.WebGLRenderer({canvas:canvasEl,antialias:true}); }catch(e){ has3D=false; }

const F_DISPLAY='"Cormorant Garamond", Georgia, serif',F_UI='Figtree, system-ui, sans-serif',F_MONO='"JetBrains Mono", ui-monospace, monospace',F_ORB='Orbitron, Figtree, sans-serif';
const BRASS="#d1ab55";
const R_ROOM=4.4,D=.36,CASE_W=2.0,CASE_DIST=R_ROOM-D/2-.06,HUB_OFF=.1,CAM_H=2.05,SHELF_DIST=.95;
// special shelves sit above the four main shelves; the top one is always Links & notebooks
const SPECIAL=DIM!=="books"?{ai:["links","fresh"],sf:["links","fresh"],sci:["links","fresh"],lead:["links","fresh"]}:{ai:["links","fresh","start"],sf:["links","fresh"],sci:["links","fresh"],lead:["links","fresh","start"]};
const GEO={};
Object.keys(SPECIAL).forEach(g=>{ const k=SPECIAL[g].length,top=[]; for(let i=k-1;i>=0;i--) top.push(+(2.32+.54*i).toFixed(2));
  const boards=top.concat([1.70,1.15,.60,.08]),H=+(2.32+.54*k).toFixed(2); GEO[g]={k,boards,H,rail:H+.07,rowY:boards.map(b=>b+.40)}; });
const RY=g=>GEO[g].rowY;
const STRIP={links:"#4fd1c5",fresh:"#ff8a65",start:"#f2cf6b"};
function rowName(g,key){ return key==="links"?"Links & notebooks":key==="start"?(g==="ai"?"Learn · multi-agent systems":"Start here · your first 90 days"):g==="lead"?"Latest · AI + DevOps":"New & coming soon"; }
function rowBtn(g,key){ return key==="links"?["🔗","Links"]:key==="start"?(g==="ai"?["🤖","Learn"]:["★","Start here"]):g==="lead"?["⚡","Latest"]:["★","New"]; }
const GENRE_YAW={ai:0,sf:-Math.PI/2,sci:Math.PI,lead:Math.PI/2};
const hubPitch=g=>Math.atan(((GEO[g].H+.62)/2-CAM_H)/(CASE_DIST-HUB_OFF));
const view={yaw:0,pitch:hubPitch("ai")};
const cam={mode:"hub",moving:false};
const shelf={g:"ai",x:0,y:RY("ai")[2],ty:RY("ai")[2],row:2};
let bookState="walk",activeBook=null,hovered=null,sorting=0;
const keys={},pad={};
const books3d=[];const cases={};const tweens=[];
let sparkleMat=null,goldPageMat=null,pageMat=null,ribbonMat=null;
// v2: spines for the three bookcases you are not facing are painted after the first frame
const LAZY={on:true,first:"ai"};
// v2: each book draws in 3 batches instead of 6 (covers, spine, page edges)
function bookGroups(o){ const g=o.mesh.geometry; if(!o._ri){ const ix=g.index.array,n=new Uint16Array(36); [0,6,24,12,18,30].forEach((s,k)=>{ for(let i=0;i<6;i++) n[k*6+i]=ix[s+i]; }); g.setIndex(new THREE.BufferAttribute(n,1)); o._ri=1; }
  g.clearGroups(); if(o.cover){ g.addGroup(0,6,0); g.addGroup(6,6,1); } else g.addGroup(0,12,1); g.addGroup(12,6,4); g.addGroup(18,18,2); }

function rngFrom(str){let h=1779033703^str.length;for(let i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=h<<13|h>>>19;}let a=h>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const angleDiff=(a,b)=>((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
const fwd=y=>new THREE.Vector3(-Math.sin(y),0,-Math.cos(y));
function tween(dur,fn,delay=0){ if(reduceMotion){dur=Math.min(dur,150);delay=0;} return new Promise(res=>tweens.push({t:-delay/1000,dur:dur/1000,fn,res})); }
function canvasTex(w,h,draw){ const c=document.createElement("canvas"); c.width=w; c.height=h; const g=c.getContext("2d"); draw(g,w,h); const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); return t; }
const lin=hex=>new THREE.Color(hex).convertSRGBToLinear();
function wrapLines(g,text,maxW){ const words=text.split(" "),lines=[]; let cur=""; words.forEach(w=>{const t=cur?cur+" "+w:w; if(g.measureText(t).width>maxW&&cur){lines.push(cur);cur=w;} else cur=t;}); if(cur) lines.push(cur); return lines; }
function splitTwo(s){ const mid=s.length/2; let best=-1,bd=1e9; for(let i=0;i<s.length;i++) if(s[i]===" "&&Math.abs(i-mid)<bd){bd=Math.abs(i-mid);best=i;} return best<0?[s]:[s.slice(0,best),s.slice(best+1)]; }
function lum(hex){ const c=new THREE.Color(hex); return .2126*c.r+.7152*c.g+.0722*c.b; }

/* ---------- textures ---------- */
function goldFill(g,W,H,seed){
  const gr=g.createLinearGradient(0,0,W,0);
  gr.addColorStop(0,"#7a5212"); gr.addColorStop(.18,"#d9ac45"); gr.addColorStop(.45,"#fbe39a"); gr.addColorStop(.62,"#e2b553"); gr.addColorStop(1,"#80570f");
  g.fillStyle=gr; g.fillRect(0,0,W,H);
  const r=rngFrom(seed); for(let i=0;i<W*H/60;i++){ g.fillStyle=r()>.5?`rgba(255,250,220,${r()*.35})`:`rgba(90,55,5,${r()*.18})`; g.fillRect(r()*W,r()*H,1,1+r()*2); }
}
function drawKindIcon(g,kind,cx,cy,s,fg,bg){
  g.save(); g.translate(cx,cy); g.fillStyle=fg; g.strokeStyle=fg; g.lineWidth=Math.max(2,s*.09); g.lineJoin="round"; g.lineCap="round";
  const rr=(x,y,w,h,r)=>{ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); };
  if(kind==="youtube"){ rr(-s*.7,-s*.48,s*1.4,s*.96,s*.26); g.fill(); g.fillStyle=bg; g.beginPath(); g.moveTo(-s*.2,-s*.26); g.lineTo(s*.32,0); g.lineTo(-s*.2,s*.26); g.closePath(); g.fill(); }
  else if(kind==="podcast"){ rr(-s*.2,-s*.62,s*.4,s*.74,s*.2); g.fill(); g.beginPath(); g.arc(0,-s*.12,s*.4,.15,Math.PI-.15); g.stroke(); g.beginPath(); g.moveTo(0,s*.28); g.lineTo(0,s*.55); g.moveTo(-s*.24,s*.56); g.lineTo(s*.24,s*.56); g.stroke(); }
  else if(kind==="substack"||kind==="newsletter"){ g.fillRect(-s*.5,-s*.55,s,s*.14); g.fillRect(-s*.5,-s*.3,s,s*.14); g.beginPath(); g.moveTo(-s*.5,-s*.05); g.lineTo(s*.5,-s*.05); g.lineTo(s*.5,s*.6); g.lineTo(0,s*.32); g.lineTo(-s*.5,s*.6); g.closePath(); g.fill(); }
  else if(kind==="magazine"){ g.beginPath(); g.moveTo(0,-s*.4); g.quadraticCurveTo(-s*.35,-s*.55,-s*.68,-s*.42); g.lineTo(-s*.68,s*.48); g.quadraticCurveTo(-s*.35,s*.36,0,s*.5); g.quadraticCurveTo(s*.35,s*.36,s*.68,s*.48); g.lineTo(s*.68,-s*.42); g.quadraticCurveTo(s*.35,-s*.55,0,-s*.4); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(0,-s*.4); g.lineTo(0,s*.5); g.stroke(); }
  else if(kind==="site"){ g.beginPath(); g.arc(0,0,s*.55,0,7); g.stroke(); g.beginPath(); g.ellipse(0,0,s*.24,s*.55,0,0,7); g.stroke(); g.beginPath(); g.moveTo(-s*.55,0); g.lineTo(s*.55,0); g.moveTo(-s*.47,-s*.28); g.lineTo(s*.47,-s*.28); g.moveTo(-s*.47,s*.28); g.lineTo(s*.47,s*.28); g.stroke(); }
  else { rr(-s*.46,-s*.6,s*.92,s*1.2,s*.08); g.stroke(); for(let i=-2;i<=2;i++){ g.beginPath(); g.arc(-s*.46,i*s*.22,s*.07,0,7); g.fill(); }
    const st=(x,y,r)=>{ g.beginPath(); g.moveTo(x,y-r); g.quadraticCurveTo(x,y,x+r,y); g.quadraticCurveTo(x,y,x,y+r); g.quadraticCurveTo(x,y,x-r,y); g.quadraticCurveTo(x,y,x,y-r); g.fill(); };
    st(s*.06,-s*.08,s*.3); st(s*.27,s*.3,s*.13); }
  g.restore();
}
function sourceSpine(o){
  const b=o.b,K=KINDS[b.kind],H=512,W=Math.max(56,Math.min(192,Math.round(512*o.th/o.h)));
  return canvasTex(W,H,(g)=>{
    g.fillStyle=b.col; g.fillRect(0,0,W,H);
    if(b.nb){ const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,"#2b5fd9"); gr.addColorStop(.55,"#1b3f8f"); gr.addColorStop(1,"#4b2a8a"); g.fillStyle=gr; g.fillRect(0,0,W,H); }
    const sh=g.createLinearGradient(0,0,W,0); sh.addColorStop(0,"rgba(0,0,0,.35)"); sh.addColorStop(.3,"rgba(255,255,255,.12)"); sh.addColorStop(.6,"rgba(255,255,255,0)"); sh.addColorStop(1,"rgba(0,0,0,.4)"); g.fillStyle=sh; g.fillRect(0,0,W,H);
    const acc=WINGS[b.w].color; g.fillStyle=acc; g.fillRect(0,0,W,6); g.fillRect(0,H-6,W,6);
    g.fillStyle="rgba(255,255,255,.92)"; g.beginPath(); g.arc(W/2,62,Math.min(W*.4,40),0,7); g.fill();
    drawKindIcon(g,b.kind,W/2,62,Math.min(W*.42,40),b.nb?"#1b3f8f":b.col,"#fff");
    const title=b.st.toUpperCase(), L1=H-210; let size=Math.min(30,W*.42); const setF=z=>g.font=`800 ${z}px ${F_UI}`; setF(size);
    while(g.measureText(title).width>L1&&size>12){size--;setF(size);}
    let lines=[title];
    if(size<W*.3&&title.includes(" ")){ const two=splitTwo(title); let s2=Math.min(28,W*.3); setF(s2); while(Math.max(...two.map(l=>g.measureText(l).width))>L1&&s2>11){s2--;setF(s2);} if(s2>size){lines=two;size=s2;} }
    setF(size); g.save(); g.translate(W/2,118+L1/2); g.rotate(Math.PI/2); g.fillStyle="#fff"; g.textAlign="center"; g.textBaseline="middle";
    lines.forEach((l,i)=>g.fillText(l,0,(i-(lines.length-1)/2)*size*1.05)); g.restore();
    g.fillStyle="rgba(0,0,0,.28)"; g.fillRect(0,H-74,W,52); g.fillStyle="#fff"; let fs=Math.min(18,W*.2); g.font=`800 ${fs}px ${F_UI}`; while(g.measureText(K.short).width>W-8&&fs>8){fs--; g.font=`800 ${fs}px ${F_UI}`;}
    g.textAlign="center"; g.textBaseline="middle"; g.fillText(K.short,W/2,H-56); g.font=`700 ${Math.min(15,W*.17)}px ${F_UI}`; g.fillStyle="rgba(255,255,255,.8)"; g.fillText("↗",W/2,H-34);
  });
}
function sourceCover(o){
  const b=o.b,K=KINDS[b.kind];
  return canvasTex(320,460,(g,W,H)=>{
    const gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,b.nb?"#2b5fd9":b.col); gr.addColorStop(1,b.nb?"#4b2a8a":"#120c0a"); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.fillStyle="rgba(255,255,255,.06)"; for(let i=0;i<9;i++){ g.beginPath(); g.arc(W*.8,H*.18,40+i*28,0,7); g.lineWidth=1; g.strokeStyle="rgba(255,255,255,.07)"; g.stroke(); }
    g.fillStyle="rgba(255,255,255,.95)"; g.beginPath(); g.arc(W/2,120,62,0,7); g.fill();
    drawKindIcon(g,b.kind,W/2,120,64,b.nb?"#1b3f8f":b.col,"#fff");
    g.fillStyle="#fff"; g.textAlign="center"; g.textBaseline="alphabetic";
    let fs=40; g.font=`800 ${fs}px ${F_UI}`; let lines=wrapLines(g,b.st,W-44); while(lines.length>3&&fs>20){fs-=2; g.font=`800 ${fs}px ${F_UI}`; lines=wrapLines(g,b.st,W-44);}
    lines.slice(0,3).forEach((l,i)=>g.fillText(l,W/2,236+i*fs*1.08));
    g.font=`600 17px ${F_UI}`; g.fillStyle="rgba(255,255,255,.82)"; wrapLines(g,b.a,W-50).slice(0,2).forEach((l,i)=>g.fillText(l,W/2,236+Math.min(3,lines.length)*fs*1.08+14+i*21));
    g.fillStyle="rgba(0,0,0,.35)"; g.fillRect(0,H-62,W,62); g.fillStyle=WINGS[b.w].color; g.fillRect(0,H-62,W,3);
    g.fillStyle="#fff"; g.font=`800 17px ${F_UI}`; g.textBaseline="middle"; g.fillText(`${K.short} · OPEN LINK ↗`,W/2,H-30);
  });
}
const GENRE_ACCENT={ai:"#5fd3f0",sf:"#ffb347",lead:"#57d68d",sci:"#d1ab55"};
function rgba(hex,a){ const c=new THREE.Color(hex); return `rgba(${Math.round(c.r*255)},${Math.round(c.g*255)},${Math.round(c.b*255)},${a})`; }
function spineTexture(o,golden){
  if(o.b.source) return sourceSpine(o);
  const b=o.b,H=512,W=Math.max(56,Math.min(220,Math.round(512*o.th/o.h))),own=b.series?ownedVols(b):[],part=!golden&&own.length>0;
  return canvasTex(W,H,(g)=>{
    const r=rngFrom(b.id+"s");
    if(golden) goldFill(g,W,H,b.id);
    else {
      g.fillStyle=b.col; g.fillRect(0,0,W,H);
      for(let i=0;i<W*H/80;i++){ g.fillStyle=`rgba(255,255,255,${r()*.035})`; g.fillRect(r()*W,r()*H,1,1+r()*3); }
      const gr=g.createLinearGradient(0,0,W,0); gr.addColorStop(0,"rgba(0,0,0,.38)"); gr.addColorStop(.25,"rgba(255,255,255,.08)"); gr.addColorStop(.55,"rgba(255,255,255,0)"); gr.addColorStop(1,"rgba(0,0,0,.42)");
      g.fillStyle=gr; g.fillRect(0,0,W,H);
    }
    const light=lum(b.col)<.45, ink=golden?"#3a2405":(light?"#f6ecd2":"#1d1712"), accent=golden?"#5a3a08":GENRE_ACCENT[b.w];
    // genre trim, top and bottom
    g.fillStyle=accent;
    if(b.w==="sf"){ g.fillRect(0,0,W,8); g.fillRect(0,H-8,W,8); } else if(b.w==="lead"){ g.fillRect(0,0,W,7); g.fillRect(0,H-7,W,7); }
    else if(b.w==="ai"){ g.fillRect(0,5,W,2); g.fillRect(0,H-7,W,2); } else { g.fillRect(0,6,W,3); g.fillRect(0,12,W,1); g.fillRect(0,H-13,W,1); g.fillRect(0,H-9,W,3); }
    // a Series Book looks like a slipcase
    if(b.series){ g.fillStyle=golden?"rgba(90,58,8,.55)":rgba(accent,.6); g.fillRect(5,14,2,H-28); g.fillRect(W-7,14,2,H-28); }
    // topic icon
    const R=Math.min(W*.36,27),iy=20+R;
    g.fillStyle=accent; g.beginPath(); g.arc(W/2,iy,R,0,7); g.fill();
    drawTopic(g,topicOf(b),W/2,iy,R*.6,golden?"#f6d77d":(lum(accent)>.45?"#15110d":"#ffffff"));
    let top=iy+R+10;
    if(b.series){ g.fillStyle=ink; g.font=`800 ${Math.min(14,W*.15)}px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText("SERIES",W/2,top+7); top+=20; }
    const band=b.fresh||b.series, bot=H-(band?182:130);
    // bold title along the spine
    const font=b.w==="ai"?`700 SIZEpx ${F_MONO}`:b.w==="sf"?`700 SIZEpx ${F_ORB}`:b.w==="lead"?`800 SIZEpx ${F_UI}`:`700 SIZEpx ${F_DISPLAY}`;
    const title=(b.w==="sf"||b.w==="lead")?b.st.toUpperCase():b.st;
    const setF=z=>g.font=font.replace("SIZE",z);
    const L1=bot-top; let size=Math.min(b.w==="sf"||b.w==="lead"?40:50,W*.62); setF(size);
    while(g.measureText(title).width>L1&&size>13){size--;setF(size);}
    let lines=[title];
    if(size<W*.4&&title.includes(" ")){ const two=splitTwo(title); let s2=Math.min(b.w==="sf"?34:44,W*.36); setF(s2); while(Math.max(...two.map(l=>g.measureText(l).width))>L1&&s2>11){s2--;setF(s2);} if(s2>size){lines=two;size=s2;} }
    setF(size);
    g.save(); g.translate(W/2,top+L1/2); g.rotate(Math.PI/2);
    if(!golden){ g.shadowColor=light?"rgba(0,0,0,.55)":"rgba(255,255,255,.35)"; g.shadowBlur=3; }
    g.fillStyle=ink; g.textAlign="center"; g.textBaseline="middle";
    lines.forEach((l,i)=>g.fillText(l,0,(i-(lines.length-1)/2)*size*1.02));
    g.restore();
    // series band: number of books, or which ones you own
    if(b.series){ const by=H-172;
      if(part){ const gb=g.createLinearGradient(0,by,0,by+42); gb.addColorStop(0,"#f7dc8a"); gb.addColorStop(1,"#c99a2e"); g.fillStyle=gb; g.fillRect(0,by,W,42); g.fillStyle="#3a2405";
        const txt=own.length===1?`★ BOOK ${own[0].n}`:`★ ${own.length} OF ${b.vols.length}`; let fs=Math.min(18,W*.2); g.font=`800 ${fs}px ${F_UI}`; while(g.measureText(txt).width>W-8&&fs>8){fs--; g.font=`800 ${fs}px ${F_UI}`;} g.textAlign="center"; g.textBaseline="middle"; g.fillText(txt,W/2,by+21); }
      else { g.fillStyle=golden?"rgba(90,58,8,.25)":"rgba(0,0,0,.38)"; g.fillRect(0,by,W,42); g.fillStyle=golden?"#3a2405":accent; let fs=Math.min(18,W*.2); const txt=`${b.vols.length} BOOKS`; g.font=`800 ${fs}px ${F_UI}`; while(g.measureText(txt).width>W-8&&fs>8){fs--; g.font=`800 ${fs}px ${F_UI}`;} g.textAlign="center"; g.textBaseline="middle"; g.fillText(txt,W/2,by+21); } }
    if(b.fresh){ const by=H-172; g.fillStyle=b.start?"#c99a2e":b.status==="coming"?"#e0704f":"#3f9e5e"; g.fillRect(0,by,W,40); g.fillStyle="#fff"; let fs=Math.min(20,W*.3); g.font=`800 ${fs}px ${F_UI}`; while(g.measureText(b.band).width>W-6&&fs>8){fs--; g.font=`800 ${fs}px ${F_UI}`;} g.textAlign="center"; g.textBaseline="middle"; g.fillText(b.band,W/2,by+20); }
    // author surname
    let as=Math.min(22,W*.36); const sur=(b.sur||"").toUpperCase(); g.font=`700 ${as}px ${F_UI}`;
    while(g.measureText(sur).width>84&&as>9){as--; g.font=`700 ${as}px ${F_UI}`;}
    g.save(); g.translate(W/2,H-100); g.rotate(Math.PI/2); g.fillStyle=golden?"#4a3006":(light?"rgba(246,236,210,.85)":"rgba(29,23,18,.85)"); g.textAlign="center"; g.textBaseline="middle"; g.fillText(sur,0,0); g.restore();
    // bottom mark: a golden star if you own it, otherwise an award rosette
    if(golden){ g.font=`700 ${Math.min(26,W*.42)}px ${F_UI}`; g.fillStyle="#5a3a08"; g.textAlign="center"; g.textBaseline="middle"; g.fillText("★",W/2,H-46); }
    else if(AWARDS[b.id]||(b.awards&&b.awards.length)) drawRosette(g,W/2,H-50,Math.min(W*.24,15));
  });
}
function drawRosette(g,cx,cy,r){
  g.save(); g.translate(cx,cy);
  g.fillStyle="#9e2b2b"; [[-1,1],[1,1]].forEach(([sx])=>{ g.beginPath(); g.moveTo(sx*r*.25,r*.4); g.lineTo(sx*r*.85,r*1.9); g.lineTo(sx*r*.35,r*1.55); g.lineTo(0,r*1.9); g.closePath(); g.fill(); });
  const gr=g.createRadialGradient(-r*.3,-r*.3,r*.1,0,0,r); gr.addColorStop(0,"#fff1b8"); gr.addColorStop(.6,"#e2b44a"); gr.addColorStop(1,"#a8771f");
  g.fillStyle=gr; g.beginPath(); for(let i=0;i<24;i++){ const a=i/24*Math.PI*2,rr=i%2?r*.86:r; g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr); } g.closePath(); g.fill();
  g.fillStyle="#6a4410"; g.font=`800 ${r*1.1}px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText("★",0,r*.05);
  g.restore();
}
/* topic icons: each book gets a symbol for what it's about */
const TOPIC_RULES=[
 ["robot",/multi-agent|agentic|\bmcp\b|\ba2a\b/],
 ["infinity",/devops|continuous|delivery|ci\/cd|\bsre\b|reliab|platform|operations|\blean\b|agile|\bflow\b/],
 ["shield",/safety|alignment|\brisk|control|trust|existential|threat/],
 ["chip",/nvidia|\bchip|hardware|semiconductor|compute/],
 ["people",/\bteam|leader|manag|culture|organi[sz]|people|psychological|collaborat|executive|boss/],
 ["speech",/conversation|persuasion|influenc|candou?r|communicat|feedback|negotiat/],
 ["compass",/habit|career|performance|productiv|motivat|success|effective|decision|nudge|running/],
 ["chart",/econom|strateg|business|market|prediction|startup|inequality/],
 ["robot",/robot|android|murderbot|sentient ship/],
 ["eye",/surveillance|dystopia|senses|perception|privacy/],
 ["bolt",/cyberpunk|hacking|metaverse/],
 ["skull",/horror|apocalyp|gothic|extinction/],
 ["sword",/military|\bwar\b|litrpg|battle/],
 ["mask",/comedy|humou?r|satire|\bfun\b/],
 ["rocket",/space opera|\bspace\b|rocket|solar system|\bmars\b|astronaut/],
 ["planet",/first contact|alien|cosmos|universe|astro|cosmolog|\bstars?\b/],
 ["crown",/empire|politic|revolution|\bepic\b/],
 ["atom",/physics|quantum|string|relativity|element|chemistr|\bmath/],
 ["dna",/\bgene|\bdna\b|biolog|evolution|crispr|\bcells?\b|uplift|medic/],
 ["leaf",/ecolog|fung|nature|environment|animal|climate/],
 ["brain",/conscious|\bminds?\b|brain|intelligen|psycholog|thinking|behavio|sleep|neuro|\bai\b/],
 ["code",/engineer|software|\bcode|coding|program|\brag\b|\bdata\b|algorithm|computer|deep learning|machine learning|learning/],
 ["hourglass",/history|\btime\b|classic|longitude/],
 ["heart",/family|love|empathy|literary|faith/],
 ["book",/stories|novel|fiction/]
];
function topicOf(b){ const t=((b.tags||[]).join(" ")+" "+b.st).toLowerCase(); for(const [k,re] of TOPIC_RULES) if(re.test(t)) return k; return {ai:"brain",sf:"rocket",sci:"atom",lead:"people"}[b.w]; }
function drawTopic(g,k,cx,cy,s,col){
  g.save(); g.translate(cx,cy); g.strokeStyle=col; g.fillStyle=col; g.lineWidth=Math.max(1.6,s*.17); g.lineCap="round"; g.lineJoin="round";
  const L=(pts,close)=>{ g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x*s,y*s):g.moveTo(x*s,y*s)); if(close) g.closePath(); g.stroke(); };
  const F=pts=>{ g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x*s,y*s):g.moveTo(x*s,y*s)); g.closePath(); g.fill(); };
  const C=(x,y,r,fill)=>{ g.beginPath(); g.arc(x*s,y*s,r*s,0,7); fill?g.fill():g.stroke(); };
  switch(k){
    case "infinity": g.beginPath(); for(let i=0;i<=64;i++){ const t=i/64*6.283,d=1+Math.sin(t)**2; const x=Math.cos(t)/d*1.05,y=Math.sin(t)*Math.cos(t)/d*1.2; i?g.lineTo(x*s,y*s):g.moveTo(x*s,y*s);} g.stroke(); break;
    case "shield": L([[0,-1],[.85,-.62],[.75,.3],[0,1],[-.75,.3],[-.85,-.62]],true); L([[-.35,0],[-.06,.3],[.4,-.32]]); break;
    case "chip": g.strokeRect(-.6*s,-.6*s,1.2*s,1.2*s); g.fillRect(-.24*s,-.24*s,.48*s,.48*s); [-.3,.3].forEach(t=>{ L([[t,-.62],[t,-.95]]); L([[t,.62],[t,.95]]); L([[-.62,t],[-.95,t]]); L([[.62,t],[.95,t]]); }); break;
    case "people": C(-.45,-.38,.24,1); C(.45,-.38,.24,1); C(0,-.2,.3,1); g.beginPath(); g.arc(0,.85*s,.6*s,Math.PI,0); g.fill(); g.beginPath(); g.arc(-.55,.6,.42,0,0); g.beginPath(); g.arc(-.6*s,.65*s,.42*s,Math.PI,0); g.fill(); g.beginPath(); g.arc(.6*s,.65*s,.42*s,Math.PI,0); g.fill(); break;
    case "speech": L([[-.9,-.75],[.9,-.75],[.9,.4],[.05,.4],[-.45,.9],[-.35,.4],[-.9,.4]],true); C(-.4,-.18,.1,1); C(0,-.18,.1,1); C(.4,-.18,.1,1); break;
    case "compass": C(0,0,.92); F([[0,-.72],[.22,0],[0,.72],[-.22,0]]); break;
    case "chart": L([[-.9,-.95],[-.9,.9],[.95,.9]]); L([[-.6,.45],[-.15,-.05],[.15,.2],[.75,-.6]]); L([[.4,-.6],[.75,-.6],[.75,-.25]]); break;
    case "eye": g.beginPath(); g.moveTo(-s,0); g.quadraticCurveTo(0,-.95*s,s,0); g.quadraticCurveTo(0,.95*s,-s,0); g.stroke(); C(0,0,.3,1); break;
    case "robot": g.strokeRect(-.68*s,-.45*s,1.36*s,1.1*s); C(-.3,.05,.15,1); C(.3,.05,.15,1); L([[0,-.45],[0,-.82]]); C(0,-.9,.11,1); L([[-.3,.4],[.3,.4]]); break;
    case "bolt": F([[.18,-1],[-.58,.15],[-.06,.15],[-.22,1],[.58,-.2],[.06,-.2]]); break;
    case "skull": g.beginPath(); g.arc(0,-.15*s,.72*s,Math.PI*.8,Math.PI*.2); g.lineTo(.35*s,.85*s); g.lineTo(-.35*s,.85*s); g.closePath(); g.stroke(); C(-.28,-.1,.16,1); C(.28,-.1,.16,1); break;
    case "sword": L([[-.72,.72],[.72,-.72]]); L([[.55,-.88],[.88,-.88],[.88,-.55]]); L([[-.62,.18],[-.18,.62]]); C(-.82,.82,.12,1); break;
    case "mask": C(0,0,.88); C(-.32,-.22,.12,1); C(.32,-.22,.12,1); g.beginPath(); g.arc(0,.02*s,.48*s,.25,Math.PI-.25); g.stroke(); break;
    case "rocket": L([[0,-1],[.32,-.45],[.32,.45],[-.32,.45],[-.32,-.45]],true); L([[-.32,.1],[-.62,.62],[-.32,.45]]); L([[.32,.1],[.62,.62],[.32,.45]]); C(0,-.2,.13,1); L([[-.12,.62],[0,.95],[.12,.62]]); break;
    case "planet": C(0,0,.52,1); g.beginPath(); g.ellipse(0,0,1*s,.3*s,-.4,0,7); g.stroke(); break;
    case "crown": L([[-.88,.55],[-.88,-.5],[-.42,0],[0,-.75],[.42,0],[.88,-.5],[.88,.55]],true); L([[-.88,.8],[.88,.8]]); break;
    case "atom": [0,1.05,-1.05].forEach(a=>{ g.beginPath(); g.ellipse(0,0,.95*s,.36*s,a,0,7); g.stroke(); }); C(0,0,.16,1); break;
    case "dna": { const A=[],B=[]; for(let i=0;i<=24;i++){ const t=-1+i/12, x=.48*Math.sin(t*Math.PI*1.1); A.push([x,t]); B.push([-x,t]); } L(A); L(B); for(let i=2;i<24;i+=4){ L([A[i],B[i]]); } break; }
    case "leaf": g.beginPath(); g.moveTo(-.82*s,.82*s); g.quadraticCurveTo(-.85*s,-.85*s,.85*s,-.85*s); g.quadraticCurveTo(.85*s,.85*s,-.82*s,.82*s); g.stroke(); L([[-.82,.82],[.35,-.35]]); break;
    case "brain": [[-.45,-.25,.42],[0,-.48,.42],[.45,-.25,.42],[.38,.3,.4],[-.38,.3,.4]].forEach(([x,y,r])=>C(x,y,r)); L([[0,-.5],[0,.65]]); break;
    case "code": L([[-.42,-.58],[-.95,0],[-.42,.58]]); L([[.42,-.58],[.95,0],[.42,.58]]); L([[.2,-.85],[-.2,.85]]); break;
    case "hourglass": L([[-.62,-.92],[.62,-.92],[-.62,.92],[.62,.92]],true); F([[-.3,.72],[.3,.72],[0,.35]]); break;
    case "heart": g.beginPath(); g.moveTo(0,.88*s); g.bezierCurveTo(-1.25*s,-.1*s,-.5*s,-1.05*s,0,-.38*s); g.bezierCurveTo(.5*s,-1.05*s,1.25*s,-.1*s,0,.88*s); g.fill(); break;
    default: L([[0,-.55],[-.92,-.78],[-.92,.65],[0,.88],[.92,.65],[.92,-.78]],true); L([[0,-.55],[0,.88]]);
  }
  g.restore();
}
function seriesStack(g,b,W,r){
  const n=b.vols.length,gap=4,bw=Math.min(30,(W-76-(n-1)*gap)/n),tot=n*bw+(n-1)*gap,pal=WINGS[b.w].palette; let x=W/2-tot/2;
  b.vols.forEach((v,i)=>{ const h=140+r()*80,y=242-h,own=ownedRaw(v.id);
    if(own){ const gr=g.createLinearGradient(x,0,x+bw,0); gr.addColorStop(0,"#b8862b"); gr.addColorStop(.5,"#f7dc8a"); gr.addColorStop(1,"#a8771f"); g.fillStyle=gr; } else g.fillStyle=pal[(i*5+3)%pal.length];
    g.fillRect(x,y,bw,h); g.fillStyle="rgba(0,0,0,.28)"; g.fillRect(x+bw-3,y,3,h);
    g.fillStyle=own?"#5a3a08":"rgba(255,255,255,.55)"; g.fillRect(x+3,y+10,bw-6,2); g.fillRect(x+3,y+h-14,bw-6,2);
    g.font=`800 ${Math.max(9,Math.min(15,bw*.62))}px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle"; g.fillStyle=own?"#3a2405":"rgba(255,255,255,.9)"; g.fillText(own?"★":String(i+1),x+bw/2,y+h-32);
    x+=bw+gap; });
  g.fillStyle=BRASS; g.fillRect(28,242,W-56,3);
}
function coverTexture(o){
  if(o.b.source) return sourceCover(o);
  const b=o.b,golden=isOwned(b.id);
  return canvasTex(320,460,(g,W,H)=>{
    if(golden) goldFill(g,W,H,b.id+"cv"); else { g.fillStyle=b.col; g.fillRect(0,0,W,H); }
    const r=rngFrom(b.id+"c");
    const vg=g.createRadialGradient(W*.5,H*.35,30,W*.5,H*.5,H*.75); vg.addColorStop(0,"rgba(255,255,255,.1)"); vg.addColorStop(1,"rgba(0,0,0,.38)"); g.fillStyle=vg; g.fillRect(0,0,W,H);
    g.save(); g.beginPath(); g.rect(20,20,W-40,230); g.clip();
    if(b.series) seriesStack(g,b,W,r);
    else if(b.w==="ai"){ const pts=[]; for(let i=0;i<20;i++) pts.push([30+r()*(W-60),30+r()*215]);
      g.strokeStyle="rgba(95,211,240,.45)"; g.lineWidth=1.2; pts.forEach((p,i)=>pts.forEach((q,j)=>{ if(j>i&&Math.hypot(p[0]-q[0],p[1]-q[1])<90){g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();} }));
      pts.forEach(p=>{ g.fillStyle=r()>.7?"#bff3ff":"rgba(95,211,240,.9)"; g.beginPath(); g.arc(p[0],p[1],2+r()*3,0,7); g.fill(); });
    } else if(b.w==="sf"){ for(let i=0;i<150;i++){ g.fillStyle=`rgba(255,248,230,${.2+r()*.7})`; g.fillRect(20+r()*(W-40),20+r()*230,r()>.93?2:1,r()>.93?2:1); }
      const cx=60+r()*(W-120),cy=150+r()*70,rad=60+r()*50; const pg=g.createRadialGradient(cx-rad*.4,cy-rad*.4,rad*.1,cx,cy,rad);
      pg.addColorStop(0,"rgba(255,226,170,.8)"); pg.addColorStop(.6,"rgba(170,110,200,.45)"); pg.addColorStop(1,"rgba(20,10,30,.2)"); g.fillStyle=pg; g.beginPath(); g.arc(cx,cy,rad,0,7); g.fill();
      g.strokeStyle="rgba(255,179,71,.75)"; g.lineWidth=2; g.beginPath(); g.ellipse(cx,cy,rad*1.6,rad*.28,-.3,0,7); g.stroke();
    } else if(b.w==="lead"){ infinityLoop(g,W/2,135,118,golden?"#5a3a08":"rgba(87,214,141,.9)",golden?"#3a2405":"#e9fff1",r);
    } else { const cx=W/2+(r()-.5)*50,cy=130; g.strokeStyle="rgba(209,171,85,.6)"; g.lineWidth=1.4;
      for(let i=0;i<4;i++){ const a=r()*Math.PI; g.beginPath(); g.ellipse(cx,cy,105,34+i*6,a,0,7); g.stroke(); }
      g.fillStyle="rgba(241,213,142,.9)"; g.beginPath(); g.arc(cx,cy,8,0,7); g.fill(); }
    g.restore();
    g.strokeStyle=golden?"#7a5212":BRASS; g.lineWidth=golden?4:2; g.strokeRect(12,12,W-24,H-24); g.lineWidth=1; g.strokeRect(20,20,W-40,H-40);
    { const ac=golden?"#5a3a08":GENRE_ACCENT[b.w]; g.fillStyle=ac; g.beginPath(); g.arc(46,46,20,0,7); g.fill(); drawTopic(g,topicOf(b),46,46,12,golden?"#f6d77d":(lum(ac)>.45?"#15110d":"#ffffff")); }
    const maxL=b.series?2:3;
    let size=40; g.font=`600 ${size}px ${F_DISPLAY}`; let lines=wrapLines(g,b.st,W-60);
    while((lines.length>maxL||lines.some(l=>g.measureText(l).width>W-60))&&size>20){ size-=2; g.font=`600 ${size}px ${F_DISPLAY}`; lines=wrapLines(g,b.st,W-60); }
    const paleCover=!golden&&lum(b.col)>.55;
    g.fillStyle=golden?"#3a2405":paleCover?"#1d1712":"#f8ebc8"; g.textAlign="center"; g.textBaseline="alphabetic";
    const ty0=b.series?284:268;
    if(b.series){ g.save(); g.font=`800 12px ${F_UI}`; g.fillStyle=golden?"#5a3a08":BRASS; g.fillText(`SERIES · ${b.vols.length} BOOKS`,W/2,268); g.restore(); }
    lines.forEach((l,i)=>g.fillText(l,W/2,ty0+size+i*size*1.05));
    g.font=`600 13px ${F_UI}`; g.fillStyle=golden?"#5a3a08":paleCover?"#5a3d22":BRASS; g.fillText(b.a.split(",")[0].toUpperCase().slice(0,40),W/2,H-36);
    { const aw=b.series?(b.awards&&b.awards.length?"AWARD-WINNING SERIES":""):(AWARDS[b.id]?AWARDS[b.id].toUpperCase():""); if(aw){ g.font=`700 11px ${F_UI}`; g.fillStyle=golden?"#5a3a08":"#f1d58e"; g.fillText("✦ "+aw+" ✦",W/2,H-56); } }
    if(!golden&&b.series&&ownedVols(b).length){ const ov=ownedVols(b),txt=ov.length===1?`★ BOOK ${ov[0].n} IS YOURS`:`★ ${ov.length} OF ${b.vols.length} ARE YOURS`; g.fillStyle="#3a2405"; g.fillRect(W-182,30,162,24); g.fillStyle="#f6d77d"; g.font=`800 12px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText(txt,W-101,43); g.textBaseline="alphabetic"; }
    if(b.fresh){ g.save(); g.translate(W-64,64); g.rotate(Math.PI/4); g.fillStyle=b.start?"#c99a2e":b.status==="coming"?"#e0704f":"#3f9e5e"; g.fillRect(-90,-16,180,32); g.fillStyle="#fff"; g.font=`800 15px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText(b.start?(b.w==="ai"?"LEARN · STEP "+b.rank:"START HERE"):b.status==="coming"?"COMING "+b.band:"NEW",0,1); g.restore(); g.textAlign="center"; g.textBaseline="alphabetic"; }
    if(golden){ g.fillStyle="#3a2405"; g.fillRect(W-110,30,90,22); g.fillStyle="#f6d77d"; g.font=`700 11px ${F_UI}`; g.fillText("★ YOURS",W-65,46); }
  });
}
function infinityLoop(g,cx,cy,a,col,txt,r){
  g.strokeStyle=col; g.lineWidth=7; g.lineCap="round"; g.beginPath();
  for(let k=0;k<=200;k++){ const t=k/200*Math.PI*2, d=1+Math.sin(t)**2, x=cx+a*Math.cos(t)/d, y=cy+a*Math.sin(t)*Math.cos(t)/d*1.25; k?g.lineTo(x,y):g.moveTo(x,y); } g.stroke();
  const st=["PLAN","CODE","BUILD","TEST","RELEASE","DEPLOY","OPERATE","MONITOR"];
  g.font=`700 ${Math.max(9,a*.1)}px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle";
  st.forEach((s,k)=>{ const t=Math.PI-(k+.5)/8*Math.PI*2, d=1+Math.sin(t)**2, x=cx+a*Math.cos(t)/d, y=cy+a*Math.sin(t)*Math.cos(t)/d*1.25; g.fillStyle=col; g.beginPath(); g.arc(x,y,a*.05,0,7); g.fill(); g.fillStyle=txt; g.fillText(s,x,y+(Math.sin(t)*Math.cos(t)>=0?a*.14:-a*.14)); });
}
function pipelineTexture(){ return canvasTex(512,720,(g,W,H)=>{
  // calm backdrop: no words behind the books, just a faint grid, two quiet infinity loops and a commit graph down the edges
  const bg=g.createLinearGradient(0,0,0,H); bg.addColorStop(0,"#0f1814"); bg.addColorStop(.5,"#0c1411"); bg.addColorStop(1,"#0a110e"); g.fillStyle=bg; g.fillRect(0,0,W,H);
  g.strokeStyle="rgba(87,214,141,.045)"; g.lineWidth=1; for(let x=0;x<=W;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();} for(let y=0;y<=H;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
  [180,540].forEach(cy=>{ g.strokeStyle="rgba(87,214,141,.11)"; g.lineWidth=6; g.lineCap="round"; g.beginPath();
    for(let k=0;k<=200;k++){ const t=k/200*Math.PI*2,d=1+Math.sin(t)**2,x=W/2+200*Math.cos(t)/d,y=cy+200*Math.sin(t)*Math.cos(t)/d*1.2; k?g.lineTo(x,y):g.moveTo(x,y); } g.stroke(); });
  const r=rngFrom("pipe");
  [16,W-16].forEach(x=>{ g.strokeStyle="rgba(87,214,141,.22)"; g.lineWidth=2; g.beginPath(); g.moveTo(x,0); g.lineTo(x,H); g.stroke();
    for(let y=20;y<H;y+=36+r()*30){ g.fillStyle=r()>.12?"rgba(87,214,141,.45)":"rgba(255,140,100,.45)"; g.beginPath(); g.arc(x,y,4,0,7); g.fill();
      if(r()>.7){ const bx=x+(x<W/2?14:-14); g.strokeStyle="rgba(87,214,141,.16)"; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(bx,y+10,bx,y+30); g.lineTo(bx,y+50); g.quadraticCurveTo(bx,y+70,x,y+80); g.stroke(); } } });
}); }
function circuitTexture(){ return canvasTex(512,512,(g,W,H)=>{ g.fillStyle="#06121a"; g.fillRect(0,0,W,H); const r=rngFrom("circuit");
  for(let i=0;i<70;i++){ let x=Math.floor(r()*16)*32,y=Math.floor(r()*16)*32; g.strokeStyle=`rgba(63,216,255,${.25+r()*.45})`; g.lineWidth=2; g.beginPath(); g.moveTo(x,y);
    for(let k=0;k<4;k++){ if(r()>.5) x+=(r()>.5?1:-1)*32*(1+Math.floor(r()*3)); else y+=(r()>.5?1:-1)*32*(1+Math.floor(r()*3)); g.lineTo(x,y);} g.stroke(); g.fillStyle="#7fe8ff"; g.beginPath(); g.arc(x,y,3.5,0,7); g.fill(); }
  for(let i=0;i<10;i++){ g.strokeStyle="rgba(63,216,255,.5)"; g.strokeRect(Math.floor(r()*14)*32+4,Math.floor(r()*14)*32+4,40,24); } }); }
function nebulaTexture(){ return canvasTex(512,512,(g,W,H)=>{ g.fillStyle="#05030d"; g.fillRect(0,0,W,H); const r=rngFrom("nebula");
  [["#6b2fd6",.35],["#d23f8a",.22],["#2a6bd6",.25],["#ff9a3c",.08]].forEach(([c,a])=>{ for(let i=0;i<4;i++){ const x=r()*W,y=r()*H,rad=80+r()*160; const gr=g.createRadialGradient(x,y,0,x,y,rad); gr.addColorStop(0,c); gr.addColorStop(1,"rgba(0,0,0,0)"); g.globalAlpha=a; g.fillStyle=gr; g.fillRect(0,0,W,H);} });
  g.globalAlpha=1; for(let i=0;i<500;i++){ g.fillStyle=`rgba(255,255,255,${r()*.9})`; const s=r()>.97?2:1; g.fillRect(r()*W,r()*H,s,s); } }); }
function periodicTexture(){ return canvasTex(1024,512,(g,W,H)=>{ g.fillStyle="#efe3c4"; g.fillRect(0,0,W,H); const r=rngFrom("paper");
  for(let i=0;i<4000;i++){ g.fillStyle=`rgba(120,90,40,${r()*.06})`; g.fillRect(r()*W,r()*H,2,2); }
  const rows=[[[1,"H"],[18,"He"]],[[1,"Li"],[2,"Be"],[13,"B"],[14,"C"],[15,"N"],[16,"O"],[17,"F"],[18,"Ne"]],[[1,"Na"],[2,"Mg"],[13,"Al"],[14,"Si"],[15,"P"],[16,"S"],[17,"Cl"],[18,"Ar"]],
    [[1,"K"],[2,"Ca"],[3,"Sc"],[4,"Ti"],[5,"V"],[6,"Cr"],[7,"Mn"],[8,"Fe"],[9,"Co"],[10,"Ni"],[11,"Cu"],[12,"Zn"],[13,"Ga"],[14,"Ge"],[15,"As"],[16,"Se"],[17,"Br"],[18,"Kr"]]];
  const cw=50,ch=56,ox=(W-18*cw)/2,oy=120; let n=1;
  g.font=`600 30px ${F_DISPLAY}`; g.fillStyle="#6b4a1e"; g.textAlign="center"; g.fillText("Tabula Elementorum",W/2,70);
  rows.forEach((row,ri)=>row.forEach(([col,sym])=>{ const x=ox+(col-1)*cw,y=oy+ri*ch; g.strokeStyle="rgba(107,74,30,.55)"; g.lineWidth=1.5; g.strokeRect(x+2,y+2,cw-4,ch-4);
    g.fillStyle="#5a3d18"; g.font=`600 22px ${F_DISPLAY}`; g.textAlign="center"; g.fillText(sym,x+cw/2,y+ch/2+10); g.font=`500 10px ${F_UI}`; g.fillText(String(n++),x+12,y+15); }));
  g.strokeStyle="rgba(107,74,30,.4)"; g.lineWidth=1; for(let i=0;i<5;i++){ g.beginPath(); g.ellipse(W/2,400,120+i*40,20+i*8,0,0,7); g.stroke(); } }); }
function signTexture(g_){ const w=g_;
  return canvasTex(1024,230,(g,W,H)=>{
    if(w==="ai"){ g.fillStyle="#04131a"; g.fillRect(0,0,W,H); g.strokeStyle="#5fd3f0"; g.lineWidth=3; g.strokeRect(10,10,W-20,H-20);
      g.shadowColor="#5fd3f0"; g.shadowBlur=24; g.fillStyle="#cff6ff"; g.font=`600 62px ${F_MONO}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText("ARTIFICIAL_INTELLIGENCE",W/2,H*.45);
      g.shadowBlur=0; g.font=`500 22px ${F_MONO}`; g.fillStyle="#5fd3f0"; g.fillText("> minds we are building_",W/2,H*.78); }
    else if(w==="sf"){ const gr=g.createLinearGradient(0,0,W,0); gr.addColorStop(0,"#120626"); gr.addColorStop(.5,"#25104a"); gr.addColorStop(1,"#120626"); g.fillStyle=gr; g.fillRect(0,0,W,H);
      const r=rngFrom("signsf"); for(let i=0;i<160;i++){ g.fillStyle=`rgba(255,255,255,${r()*.8})`; g.fillRect(r()*W,r()*H,1.5,1.5); }
      g.strokeStyle="#b994ff"; g.lineWidth=3; g.strokeRect(10,10,W-20,H-20); g.shadowColor="#b994ff"; g.shadowBlur=26; g.fillStyle="#efe4ff"; g.font=`700 70px ${F_ORB}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText("SCIENCE FICTION",W/2,H*.45);
      g.shadowBlur=0; g.font=`600 20px ${F_ORB}`; g.fillStyle="#ffb347"; g.fillText("FUTURES IMAGINED",W/2,H*.8); }
    else if(w==="lead"){ g.fillStyle="#141a17"; g.fillRect(0,0,W,H); g.strokeStyle="#57d68d"; g.lineWidth=3; g.strokeRect(10,10,W-20,H-20);
      g.fillStyle="#f2fff6"; g.font=`800 64px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText("LEADERSHIP & DEVOPS",W/2,H*.43);
      g.font=`700 20px ${F_UI}`; g.fillStyle="#57d68d"; g.fillText("PLAN · BUILD · TEST · RELEASE · OPERATE · LEAD",W/2,H*.8); }
    else { g.fillStyle="#2a1a0e"; g.fillRect(0,0,W,H); const r=rngFrom("signsci"); for(let i=0;i<60;i++){ g.strokeStyle=`rgba(0,0,0,${.1+r()*.2})`; g.beginPath(); const y=r()*H; g.moveTo(0,y); g.bezierCurveTo(W*.3,y+(r()-.5)*10,W*.7,y+(r()-.5)*10,W,y); g.stroke(); }
      g.strokeStyle=BRASS; g.lineWidth=6; g.strokeRect(10,10,W-20,H-20); g.lineWidth=1.5; g.strokeRect(24,24,W-48,H-48);
      g.fillStyle="#f1d58e"; g.font=`700 92px ${F_DISPLAY}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText("Science",W/2,H*.44);
      g.font=`600 20px ${F_UI}`; g.fillStyle="#d1ab55"; g.fillText("HOW THE WORLD WORKS",W/2,H*.8); }
  });
}
function floorTexture(){ return canvasTex(1024,1024,(g,W,H)=>{ const cx=W/2,cy=H/2;
  const gr=g.createRadialGradient(cx,cy,0,cx,cy,W/2); gr.addColorStop(0,"#3a2a1e"); gr.addColorStop(1,"#1c130d"); g.fillStyle=gr; g.fillRect(0,0,W,H);
  const r=rngFrom("floor"); for(let i=0;i<16000;i++){ g.fillStyle=`rgba(${r()>.5?"255,240,210":"0,0,0"},${r()*.05})`; g.fillRect(r()*W,r()*H,2,2); }
  // radial wooden segments
  for(let k=0;k<48;k++){ const a=k/48*Math.PI*2; g.strokeStyle="rgba(0,0,0,.25)"; g.lineWidth=2; g.beginPath(); g.moveTo(cx+Math.cos(a)*170,cy+Math.sin(a)*170); g.lineTo(cx+Math.cos(a)*510,cy+Math.sin(a)*510); g.stroke(); }
  [500,470,175,160].forEach((rad,i)=>{ g.strokeStyle=i%2?"rgba(209,171,85,.45)":"#c79a4a"; g.lineWidth=i%2?2:6; g.beginPath(); g.arc(cx,cy,rad,0,7); g.stroke(); });
  const dir=y=>[-Math.sin(y),-Math.cos(y)];
  const star=(y,len,col,w)=>{ const [dx,dz]=dir(y),px=-dz,pz=dx; g.fillStyle=col; g.beginPath(); g.moveTo(cx+dx*len,cy+dz*len); g.lineTo(cx+px*w,cy+pz*w); g.lineTo(cx-dx*20,cy-dz*20); g.lineTo(cx-px*w,cy-pz*w); g.closePath(); g.fill(); };
  [Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4].forEach(y=>star(y,110,"#6b5530",16));
  GENRES.forEach(k=>star(GENRE_YAW[k],155,WINGS[k].color,26));
  g.fillStyle="#d1ab55"; g.beginPath(); g.arc(cx,cy,16,0,7); g.fill();
  GENRES.forEach(k=>{ const y=GENRE_YAW[k],[dx,dz]=dir(y); g.save(); g.translate(cx+dx*485,cy+dz*485); g.rotate(Math.atan2(dz,dx)+Math.PI/2); g.fillStyle=WINGS[k].color; g.font=`700 22px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText(WINGS[k].name.toUpperCase(),0,0); g.restore(); });
}); }
function wallTexture(){ return canvasTex(512,512,(g,W,H)=>{ const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,"#1e1012"); gr.addColorStop(.7,"#341a1d"); g.fillStyle=gr; g.fillRect(0,0,W,H);
  const r=rngFrom("wall"); for(let x=0;x<W;x+=32) for(let y=0;y<H*.72;y+=32){ g.fillStyle=`rgba(209,171,85,${.025+r()*.025})`; g.beginPath(); g.arc(x+16,y+16,3,0,7); g.fill(); }
  const wy=H*.76; g.fillStyle="#23150d"; g.fillRect(0,wy,W,H-wy); g.fillStyle="#6b5124"; g.fillRect(0,wy-5,W,5);
  g.strokeStyle="rgba(0,0,0,.45)"; g.lineWidth=2; for(let x=8;x<W;x+=128) g.strokeRect(x,wy+12,112,H-wy-24); }); }
function windowTexture(){ return canvasTex(384,768,(g,W,H)=>{ g.fillStyle="#1e1012"; g.fillRect(0,0,W,H);
  g.save(); g.beginPath(); g.moveTo(20,H-10); g.lineTo(20,W/2); g.arc(W/2,W/2,W/2-20,Math.PI,0); g.lineTo(W-20,H-10); g.closePath(); g.clip();
  const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,"#081430"); gr.addColorStop(1,"#26406a"); g.fillStyle=gr; g.fillRect(0,0,W,H);
  const r=rngFrom("sky"+Math.random()); for(let i=0;i<200;i++){ g.fillStyle=`rgba(255,255,255,${r()*.8})`; g.fillRect(r()*W,r()*H*.8,r()>.95?2:1,r()>.95?2:1); }
  g.fillStyle="#f4ecd2"; g.beginPath(); g.arc(W*.66,H*.22,26,0,7); g.fill();
  g.fillStyle="#090b12"; for(let x=0;x<W;x+=34){ const h=50+r()*110; g.fillRect(x,H-h,36,h); }
  g.strokeStyle="#2a1a12"; g.lineWidth=12; g.beginPath(); g.moveTo(W/2,0); g.lineTo(W/2,H); g.moveTo(0,H*.45); g.lineTo(W,H*.45); g.moveTo(0,H*.72); g.lineTo(W,H*.72); g.stroke(); g.restore();
  g.strokeStyle="#5a3d1e"; g.lineWidth=14; g.beginPath(); g.moveTo(20,H-10); g.lineTo(20,W/2); g.arc(W/2,W/2,W/2-20,Math.PI,0); g.lineTo(W-20,H-10); g.closePath(); g.stroke(); }); }
function starSprite(){ return canvasTex(64,64,(g,W,H)=>{ const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,"rgba(255,255,255,1)"); gr.addColorStop(.18,"rgba(255,235,170,.9)"); gr.addColorStop(.5,"rgba(255,200,90,.15)"); gr.addColorStop(1,"rgba(0,0,0,0)"); g.fillStyle=gr; g.fillRect(0,0,W,H);
  g.strokeStyle="rgba(255,245,210,.9)"; g.lineWidth=1.5; g.beginPath(); g.moveTo(32,4); g.lineTo(32,60); g.moveTo(4,32); g.lineTo(60,32); g.stroke(); }); }

/* ---------- decor ---------- */
function mstd(color,o){ return new THREE.MeshStandardMaterial(Object.assign({color:lin(color),roughness:.5},o||{})); }
function decorFor(g,i){
  const grp=new THREE.Group(),life=new THREE.Group(); grp.add(life); grp.userData.life=life;
  const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);life.add(m);return m;};
  if(g==="ai"&&i===0){ // small robot
    const metal=mstd("#9aa7b0",{metalness:.7,roughness:.3}),eye=new THREE.MeshBasicMaterial({color:"#7fe8ff"});
    add(new THREE.BoxGeometry(.03,.07,.03),metal,-.03,.035,0); add(new THREE.BoxGeometry(.03,.07,.03),metal,.03,.035,0);
    add(new THREE.BoxGeometry(.12,.12,.08),metal,0,.13,0); add(new THREE.BoxGeometry(.1,.08,.08),metal,0,.24,0);
    add(new THREE.SphereGeometry(.012,10,8),eye,-.022,.245,.041).userData.eye=1; add(new THREE.SphereGeometry(.012,10,8),eye,.022,.245,.041).userData.eye=1;
    add(new THREE.CylinderGeometry(.004,.004,.05,6),metal,0,.3,0); add(new THREE.SphereGeometry(.012,10,8),new THREE.MeshBasicMaterial({color:"#ff5a5a"}),0,.33,0);
    const a1=add(new THREE.BoxGeometry(.025,.09,.025),metal,-.08,.13,0); a1.rotation.z=.3; const a2=add(new THREE.BoxGeometry(.025,.09,.025),metal,.08,.13,0); a2.rotation.z=-.3;
    add(new THREE.BoxGeometry(.05,.03,.005),new THREE.MeshBasicMaterial({color:"#5fd3f0"}),0,.14,.041);
  } else if(g==="ai"){ // glowing neural sphere
    add(new THREE.CylinderGeometry(.06,.07,.03,24),mstd("#1d252c",{metalness:.6}),0,.015,0);
    const ico=add(new THREE.IcosahedronGeometry(.11,1),new THREE.MeshBasicMaterial({color:"#5fd3f0",wireframe:true,transparent:true,opacity:.8}),0,.16,0); ico.userData.spin=.4;
    add(new THREE.SphereGeometry(.035,16,12),new THREE.MeshBasicMaterial({color:"#bff3ff"}),0,.16,0);
  } else if(g==="sf"&&i===0){ // retro rocket
    const white=mstd("#e9e4dc",{metalness:.3,roughness:.35}),red=mstd("#c4372b",{roughness:.4});
    add(new THREE.CylinderGeometry(.035,.04,.2,20),white,0,.13,0); add(new THREE.ConeGeometry(.035,.08,20),red,0,.27,0);
    for(let k=0;k<3;k++){ const f=add(new THREE.BoxGeometry(.005,.07,.05),red,Math.sin(k*2.094)*.04,.06,Math.cos(k*2.094)*.04); f.rotation.y=k*2.094; }
    add(new THREE.SphereGeometry(.013,12,8),new THREE.MeshBasicMaterial({color:"#7fd6ff"}),0,.17,.037);
    { const fl=add(new THREE.ConeGeometry(.028,.05,16),new THREE.MeshBasicMaterial({color:"#ffb347"}),0,.012,0); fl.rotation.x=Math.PI; fl.userData.rflame=1; }
  } else if(g==="sf"){ // ringed planet
    add(new THREE.CylinderGeometry(.05,.06,.02,24),mstd("#2a2440",{metalness:.6}),0,.01,0); add(new THREE.CylinderGeometry(.005,.005,.08,8),mstd("#c8cbd6",{metalness:.9,roughness:.2}),0,.06,0);
    const pl=add(new THREE.SphereGeometry(.075,32,20),new THREE.MeshStandardMaterial({map:canvasTex(256,128,(g,W,H)=>{for(let y=0;y<H;y+=6){g.fillStyle=`hsl(${25+Math.sin(y*.3)*15},60%,${45+Math.sin(y*.17)*15}%)`;g.fillRect(0,y,W,6);}}),roughness:.6}),0,.17,0); pl.userData.spin=.3;
    { const mp=new THREE.Group(); mp.position.set(0,.17,0); mp.userData.spin=1.1; life.add(mp); const moon=new THREE.Mesh(new THREE.SphereGeometry(.014,12,8),new THREE.MeshBasicMaterial({color:"#dfe6ff"})); moon.position.set(.2,.03,0); mp.add(moon); }
    const ring=add(new THREE.RingGeometry(.1,.15,48),new THREE.MeshBasicMaterial({color:"#e6c38a",side:THREE.DoubleSide,transparent:true,opacity:.7}),0,.17,0); ring.rotation.x=-1.2;
  } else if(g==="sci"&&i===0){ // globe
    const brass=mstd("#c9a24a",{metalness:.8,roughness:.3});
    add(new THREE.CylinderGeometry(.05,.065,.02,24),mstd("#3d2a1a"),0,.01,0); add(new THREE.CylinderGeometry(.006,.006,.06,8),brass,0,.05,0);
    const globe=add(new THREE.SphereGeometry(.085,32,20),new THREE.MeshStandardMaterial({map:canvasTex(256,128,(g,W,H)=>{g.fillStyle="#2b5f7a";g.fillRect(0,0,W,H);const r=rngFrom("globe");g.fillStyle="#c9b07a";for(let i=0;i<14;i++){g.beginPath();g.ellipse(r()*W,20+r()*(H-40),10+r()*28,6+r()*18,r()*3,0,7);g.fill();}g.strokeStyle="rgba(255,255,255,.2)";for(let x=0;x<W;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}}),roughness:.5}),0,.17,0); globe.userData.spin=.25; globe.rotation.z=.4;
    globe.userData.spin=.25;
    [[.14,.85,"#c9a24a",.012],[.18,-.5,"#9fd0ff",.009]].forEach(([r,sp,c,sz])=>{ const pv=new THREE.Group(); pv.position.set(0,.17,0); pv.userData.spin=sp; life.add(pv); const m=new THREE.Mesh(new THREE.SphereGeometry(sz,10,8),new THREE.MeshBasicMaterial({color:c})); m.position.x=r; pv.add(m); });
    const mer=add(new THREE.TorusGeometry(.097,.004,8,48),brass,0,.17,0); mer.rotation.y=Math.PI/2; mer.rotation.x=.4;
  } else if(g==="lead"&&i===0){ // build-status lamp: all green
    const body=mstd("#22282a",{metalness:.5,roughness:.4});
    add(new THREE.CylinderGeometry(.05,.06,.02,20),body,0,.01,0); add(new THREE.BoxGeometry(.07,.2,.06),body,0,.12,0);
    [.18,.12,.06].forEach((y,k)=>{ const m=add(new THREE.SphereGeometry(.022,14,10),new THREE.MeshBasicMaterial({color:["#3a1010","#3a2a08","#57ff9a"][k]}),0,y+.005,.031); m.userData.lamp=k; });
    add(new THREE.BoxGeometry(.1,.025,.004),new THREE.MeshBasicMaterial({map:canvasTex(128,32,(x,W,H)=>{x.fillStyle="#0c1a12";x.fillRect(0,0,W,H);x.fillStyle="#57ff9a";x.font=`700 18px ${F_MONO}`;x.textAlign="center";x.textBaseline="middle";x.fillText("BUILD ✓",W/2,H/2+1);})}),0,.25,.031);
  } else if(g==="lead"){ // desk plant
    add(new THREE.CylinderGeometry(.055,.045,.08,20),mstd("#d9d4c7",{roughness:.6}),0,.04,0);
    const leaf=mstd("#2f8a4f",{roughness:.6});
    for(let k=0;k<9;k++){ const a=k/9*Math.PI*2,l=add(new THREE.ConeGeometry(.018,.16+((k*7)%3)*.03,8),leaf,Math.cos(a)*.02,.15,Math.sin(a)*.02); l.rotation.z=Math.cos(a)*.45; l.rotation.x=Math.sin(a)*.45; }
  } else { // DNA helix
    add(new THREE.CylinderGeometry(.06,.07,.02,24),mstd("#3d2a1a"),0,.01,0);
    const hel=new THREE.Group(); hel.position.y=.02; life.add(hel); hel.userData.spin=.5;
    const ma=new THREE.MeshStandardMaterial({color:lin("#5fb0e0"),emissive:lin("#1a3a50")}),mb=new THREE.MeshStandardMaterial({color:lin("#e0805f"),emissive:lin("#502010")}),rung=mstd("#e8dcc0");
    for(let k=0;k<16;k++){ const a=k*.55,y=.01+k*.017,x=Math.cos(a)*.045,z=Math.sin(a)*.045;
      const s1=new THREE.Mesh(new THREE.SphereGeometry(.009,8,6),ma); s1.position.set(x,y,z); hel.add(s1);
      const s2=new THREE.Mesh(new THREE.SphereGeometry(.009,8,6),mb); s2.position.set(-x,y,-z); hel.add(s2);
      const rg=new THREE.Mesh(new THREE.CylinderGeometry(.003,.003,.09,6),rung); rg.position.set(0,y,0); rg.rotation.z=Math.PI/2; rg.rotation.y=-a; hel.add(rg); }
  }
  return grp;
}

/* ---------- build ---------- */
const THEMES={
  ai:{frame:"#1b2229",metal:.55,rough:.35,trim:"#3fd8ff",trimGlow:1.6,back:()=>{const t=circuitTexture();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2.2);return new THREE.MeshStandardMaterial({map:t,emissive:"#ffffff",emissiveMap:t,emissiveIntensity:.55,roughness:.6});},spot:"#d8f6ff",glow:"#3fd8ff"},
  sf:{frame:"#1c1430",metal:.35,rough:.28,trim:"#b07cff",trimGlow:1.5,back:()=>new THREE.MeshBasicMaterial({map:nebulaTexture()}),spot:"#ece0ff",glow:"#a06bff"},
  lead:{frame:"#2a302d",metal:.3,rough:.45,trim:"#57d68d",trimGlow:1.3,back:()=>{const t=pipelineTexture();return new THREE.MeshStandardMaterial({map:t,emissive:"#ffffff",emissiveMap:t,emissiveIntensity:.3,roughness:.7});},spot:"#ecfff3",glow:"#3fbf74"},
  sci:{frame:"#5b3a1f",metal:.05,rough:.6,trim:"#c9a24a",trimGlow:0,back:()=>new THREE.MeshStandardMaterial({map:periodicTexture(),color:lin("#bfb291"),roughness:.9}),spot:"#ffe6bb",glow:"#ffc070"}
};
function buildScene(){
  scene=new THREE.Scene(); scene.background=new THREE.Color("#0d0806");
  camera=new THREE.PerspectiveCamera(60,1,.03,60); camera.rotation.order="YXZ";
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2)); renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.2;
  const woodDark=mstd("#2a180e",{roughness:.7}),brass=mstd("#c9a24a",{metalness:.8,roughness:.32,emissive:lin("#2a1e06")});

  // room shell
  const floor=new THREE.Mesh(new THREE.CircleGeometry(R_ROOM,72),new THREE.MeshStandardMaterial({map:floorTexture(),roughness:.6})); floor.rotation.x=-Math.PI/2; scene.add(floor);
  const wt=wallTexture(); wt.wrapS=THREE.RepeatWrapping; wt.repeat.set(10,1);
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(R_ROOM,R_ROOM,4.6,72,1,true),new THREE.MeshStandardMaterial({map:wt,side:THREE.BackSide,roughness:.9})); wall.position.y=2.3; scene.add(wall);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(R_ROOM,48,16,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:lin("#1a110b"),side:THREE.BackSide,roughness:1})); dome.scale.y=.5; dome.position.y=4.6; scene.add(dome);
  for(let k=0;k<12;k++){ const rib=new THREE.Mesh(new THREE.TorusGeometry(R_ROOM-.02,.03,6,40,Math.PI/2),brass); rib.scale.y=.5; rib.position.y=4.6; rib.rotation.y=k*Math.PI/6; scene.add(rib); }
  const cornice=new THREE.Mesh(new THREE.TorusGeometry(R_ROOM-.04,.06,8,96),woodDark); cornice.rotation.x=Math.PI/2; cornice.position.y=4.6; scene.add(cornice);
  const ocul=new THREE.Mesh(new THREE.CircleGeometry(.75,40),new THREE.MeshBasicMaterial({map:canvasTex(256,256,(g,W,H)=>{g.fillStyle="#0a1530";g.fillRect(0,0,W,H);for(let i=0;i<120;i++){g.fillStyle=`rgba(255,255,255,${Math.random()})`;g.fillRect(Math.random()*W,Math.random()*H,1.5,1.5);}})}));
  DAYN.ocCv=document.createElement("canvas"); DAYN.ocCv.width=DAYN.ocCv.height=128; DAYN.ocTex=new THREE.CanvasTexture(DAYN.ocCv); DAYN.ocTex.encoding=THREE.sRGBEncoding; DAYN.ocStars=Array.from({length:180},()=>Math.random());
  ocul.material.map.dispose(); ocul.material.map=DAYN.ocTex; DAYN.ocul=ocul;
  ocul.rotation.x=Math.PI/2; ocul.position.y=4.6+R_ROOM*.5-.02; scene.add(ocul);
  const oring=new THREE.Mesh(new THREE.TorusGeometry(.78,.05,8,40),brass); oring.rotation.x=Math.PI/2; oring.position.y=ocul.position.y-.01; scene.add(oring);

  // chandelier
  const chainM=mstd("#3a2c18",{metalness:.6});
  const chain=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,2.6,6),chainM); chain.position.y=4.95; scene.add(chain);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.6,.025,8,48),brass); ring.rotation.x=Math.PI/2; ring.position.y=3.65; scene.add(ring);
  for(let k=0;k<10;k++){ const a=k/10*Math.PI*2; const c=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.1,8),mstd("#efe4cc")); c.position.set(Math.cos(a)*.6,3.72,Math.sin(a)*.6); scene.add(c);
    const fl=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),new THREE.MeshBasicMaterial({color:"#ffd27a"})); fl.position.set(Math.cos(a)*.6,3.79,Math.sin(a)*.6); fl.userData.flame=true; scene.add(fl); }
  const cl=new THREE.PointLight("#ffc98a",1.0,9,1.3); cl.position.set(0,3.6,0); scene.add(cl); DAYN.cl=cl;
  DAYN.amb=new THREE.AmbientLight("#ffd9ae",.26); scene.add(DAYN.amb); DAYN.hemi=new THREE.HemisphereLight("#ffe2bd","#2a160d",.3); scene.add(DAYN.hemi);
  DAYN.windows=[]; DAYN.winLights=[]; DAYN.sconces=[];

  // between the bookcases: windows and a fireplace, flanked by columns
  const colM=mstd("#3a2618",{roughness:.55});
  [Math.PI/4,-Math.PI/4,-3*Math.PI/4,3*Math.PI/4].forEach(y=>{
    [-.33,.33].forEach(o=>{ const p=fwd(y+o).multiplyScalar(R_ROOM-.22); const c=new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,4.6,20),colM); c.position.set(p.x,2.3,p.z); scene.add(c);
      const cap=new THREE.Mesh(new THREE.BoxGeometry(.38,.14,.38),brass); cap.position.set(p.x,4.4,p.z); scene.add(cap); const base=new THREE.Mesh(new THREE.BoxGeometry(.38,.2,.38),woodDark); base.position.set(p.x,.1,p.z); scene.add(base);
      const sc=new THREE.Mesh(new THREE.SphereGeometry(.05,12,8),new THREE.MeshBasicMaterial({color:"#ffd9a0"})); const sp=fwd(y+o).multiplyScalar(R_ROOM-.42); sc.position.set(sp.x,2.6,sp.z); scene.add(sc); DAYN.sconces.push(sc); });
    if(y!==3*Math.PI/4){ const w=new THREE.Mesh(new THREE.PlaneGeometry(1.25,2.5),new THREE.MeshBasicMaterial({map:null,color:"#ffffff"})); DAYN.windows.push(w); const p=fwd(y).multiplyScalar(R_ROOM-.05); w.position.set(p.x,2.35,p.z); w.rotation.y=y; scene.add(w);
      const sill=new THREE.Mesh(new THREE.BoxGeometry(1.4,.07,.25),woodDark); const sp=fwd(y).multiplyScalar(R_ROOM-.15); sill.position.set(sp.x,1.08,sp.z); sill.rotation.y=y; scene.add(sill);
      const ml=new THREE.PointLight("#8fa8d8",.25,4); const mp=fwd(y).multiplyScalar(R_ROOM-.8); ml.position.set(mp.x,2.3,mp.z); scene.add(ml); DAYN.winLights.push(ml); }
  });
  buildFireplace(3*Math.PI/4,woodDark,brass);

  // the four themed bookcases
  GENRES.forEach(g=>buildCase(g));
  // round rug
  const rug=new THREE.Mesh(new THREE.CircleGeometry(1.5,64),new THREE.MeshStandardMaterial({map:canvasTex(512,512,(g,W,H)=>{g.fillStyle="#4c1a19";g.beginPath();g.arc(W/2,H/2,W/2,0,7);g.fill();[240,220,150,140,60].forEach((r,i)=>{g.strokeStyle=i%2?"#1d2a3a":"#c79a4a";g.lineWidth=i%2?12:4;g.beginPath();g.arc(W/2,H/2,r,0,7);g.stroke();});}),roughness:1,transparent:true}));
  rug.rotation.x=-Math.PI/2; rug.position.y=.006; scene.add(rug);
}
let fireParts=[],fireLight=null;
function buildFireplace(y,woodDark,brass){
  const grp=new THREE.Group(); const p=fwd(y).multiplyScalar(R_ROOM-.3); grp.position.set(p.x,0,p.z); grp.rotation.y=y; scene.add(grp); DAYN.mantel={grp};
  const stone=mstd("#5a4b40",{roughness:.85}),soot=new THREE.MeshBasicMaterial({color:"#0b0705"});
  const add=(geo,mat,x,yy,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,yy,z);grp.add(m);return m;};
  add(new THREE.BoxGeometry(.3,1.2,.45),stone,-.75,.6,0); add(new THREE.BoxGeometry(.3,1.2,.45),stone,.75,.6,0);
  add(new THREE.BoxGeometry(1.8,.3,.45),stone,0,1.35,0); add(new THREE.BoxGeometry(2.1,.08,.55),woodDark,0,1.54,.03);
  add(new THREE.BoxGeometry(1.2,1.2,.1),soot,0,.6,-.18); add(new THREE.BoxGeometry(2.0,.08,.75),stone,0,.04,.12);
  for(let k=0;k<3;k++){ const l=add(new THREE.CylinderGeometry(.06,.06,.7,10),mstd("#3a2416"),0,.16+k*.05,-.02+k*.03); l.rotation.z=Math.PI/2; l.rotation.y=(k-1)*.35; }
  const fm=[["#ff7a1a",.32],["#ffb347",.24],["#ffe08a",.15]];
  for(let k=0;k<7;k++){ const [c,h]=fm[k%3]; const f=add(new THREE.ConeGeometry(.06+Math.random()*.04,h,10),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.85}),(k-3)*.08,.25+h/2,0); f.userData.base=h; f.userData.ph=Math.random()*10; fireParts.push(f); }
  fireLight=new THREE.PointLight("#ff8a3a",1.1,5,1.5); fireLight.position.set(p.x*.92,.6,p.z*.92); scene.add(fireLight);
  // a painting above the mantel
  const art=add(new THREE.PlaneGeometry(1.1,.75),new THREE.MeshStandardMaterial({map:canvasTex(440,300,(g,W,H)=>{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,"#1c2b4a");gr.addColorStop(.6,"#c98a4a");gr.addColorStop(1,"#2a1a12");g.fillStyle=gr;g.fillRect(0,0,W,H);g.fillStyle="#f6e0a0";g.beginPath();g.arc(W*.7,H*.55,30,0,7);g.fill();g.fillStyle="#120c0a";g.beginPath();g.moveTo(0,H);g.lineTo(W*.3,H*.55);g.lineTo(W*.55,H*.8);g.lineTo(W*.8,H*.5);g.lineTo(W,H*.75);g.lineTo(W,H);g.fill();g.strokeStyle="#c9a24a";g.lineWidth=16;g.strokeRect(0,0,W,H);}),roughness:.7}),0,2.2,-.15);
}
function buildCase(g){
  const T=THEMES[g],yaw=GENRE_YAW[g],G=GEO[g],CH=G.H,RAIL=G.rail;
  const grp=new THREE.Group(); const p=fwd(yaw).multiplyScalar(CASE_DIST); grp.position.set(p.x,0,p.z); grp.rotation.y=yaw; scene.add(grp);
  const frame=mstd(T.frame,{metalness:T.metal,roughness:T.rough});
  const trim=g==="sci"?mstd(T.trim,{metalness:.8,roughness:.3,emissive:lin("#2a1e06")}):new THREE.MeshStandardMaterial({color:lin(T.trim),emissive:lin(T.trim),emissiveIntensity:T.trimGlow});
  const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);grp.add(m);return m;};
  add(new THREE.BoxGeometry(CASE_W,CH,.02),T.back(),0,CH/2,-D/2+.01);
  add(new THREE.BoxGeometry(.06,CH,D),frame,-CASE_W/2-.03,CH/2,0); add(new THREE.BoxGeometry(.06,CH,D),frame,CASE_W/2+.03,CH/2,0);
  add(new THREE.BoxGeometry(CASE_W+.2,.1,D+.08),frame,0,CH+.05,.02); add(new THREE.BoxGeometry(CASE_W+.06,.08,D),frame,0,.04,0);
  G.boards.forEach(y=>{ add(new THREE.BoxGeometry(CASE_W,.025,D-.02),frame,0,y,0); add(new THREE.BoxGeometry(CASE_W,.012,.008),trim,0,y,D/2-.006); });
  if(g==="ai"){ [-1,1].forEach(s=>add(new THREE.BoxGeometry(.008,CH,.008),trim,s*(CASE_W/2+.062),CH/2,D/2)); add(new THREE.BoxGeometry(CASE_W+.2,.01,.01),trim,0,CH+.1,D/2+.06); }
  if(g==="sf"){ const chrome=mstd("#c8cbd6",{metalness:1,roughness:.18}); [-1,1].forEach(s=>add(new THREE.CylinderGeometry(.02,.02,CH,12),chrome,s*(CASE_W/2+.06),CH/2,D/2));
    add(new THREE.TorusGeometry(1.05,.02,8,64,Math.PI),trim,0,CH+.1,-D/2+.05); }
  if(g==="sci"){ [-1,1].forEach(s=>{ add(new THREE.SphereGeometry(.06,16,12),trim,s*(CASE_W/2+.03),CH+.16,.02); add(new THREE.BoxGeometry(.04,CH,.02),trim,s*(CASE_W/2+.03),CH/2,D/2+.005); }); }
  // sign
  const st=signTexture(g);
  add(new THREE.PlaneGeometry(1.95,.44),new THREE.MeshStandardMaterial({map:st,emissive:"#ffffff",emissiveMap:st,emissiveIntensity:g==="sci"?.35:.85,roughness:.5}),0,CH+.42,D/2-.08);
  // lights
  grp.updateMatrixWorld(true);
  const n=new THREE.Vector3(0,0,1).applyQuaternion(grp.quaternion);
  const sp=new THREE.SpotLight(T.spot,1.85,8.5,.7,.7,1.1); sp.position.copy(new THREE.Vector3(0,CH+1.1,D/2+1.9).applyMatrix4(grp.matrixWorld)); sp.target.position.copy(new THREE.Vector3(0,CH*.48,0).applyMatrix4(grp.matrixWorld)); scene.add(sp); scene.add(sp.target);
  const gl=new THREE.PointLight(T.glow,.55,2.6,1.4); gl.position.copy(new THREE.Vector3(0,.25,D/2+.45).applyMatrix4(grp.matrixWorld)); /* v2: glow light baked out */
  const tl=new THREE.PointLight("#bfe9ff",.35,2.4,1.6); tl.position.copy(new THREE.Vector3(0,G.boards[0]+.3,D/2+.6).applyMatrix4(grp.matrixWorld)); /* v2: top light baked out */
  // brass rail and rolling ladder
  add(new THREE.CylinderGeometry(.014,.014,CASE_W+1.0,10),brass(),0,RAIL,D/2+.06).rotation.z=Math.PI/2;
  const ladder=new THREE.Group(); grp.add(ladder);
  const tilt=new THREE.Group(); const L=Math.hypot(.8,RAIL); tilt.rotation.x=-Math.atan(.8/RAIL); tilt.position.set(0,RAIL/2,D/2+.47); ladder.add(tilt);
  const lw=mstd("#6a4526",{roughness:.55});
  [-.2,.2].forEach(x=>{ const r=new THREE.Mesh(new THREE.BoxGeometry(.035,L,.035),lw); r.position.x=x; tilt.add(r); });
  for(let y=-L/2+.3;y<L/2-.1;y+=.3){ const r=new THREE.Mesh(new THREE.BoxGeometry(.4,.022,.05),lw); r.position.y=y; tilt.add(r); }
  [-.2,.2].forEach(x=>{ const w=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.025,14),brass()); w.rotation.z=Math.PI/2; w.position.set(x,.03,D/2+.87); ladder.add(w);
    const h=new THREE.Mesh(new THREE.TorusGeometry(.025,.006,6,12,Math.PI),brass()); h.position.set(x,RAIL+.01,D/2+.07); ladder.add(h); });
  ladder.position.x=CASE_W/2+.3;
  // crown label, a glow strip and a small title above each special shelf
  const ft=crownLabelTexture(g);
  add(new THREE.PlaneGeometry(CASE_W,.09),new THREE.MeshStandardMaterial({map:ft,emissive:"#ffffff",emissiveMap:ft,emissiveIntensity:.9}),0,CH+.05,D/2+.061);
  SPECIAL[g].forEach((key,i)=>{ const by=G.boards[i];
    add(new THREE.BoxGeometry(CASE_W,.008,.01),new THREE.MeshBasicMaterial({color:STRIP[key]}),0,by-.016,D/2-.004);
    const lt=edgeLabelTex(rowName(g,key),STRIP[key]); add(new THREE.PlaneGeometry(EDGE.w,EDGE.h),edgeMat(lt),0,by-EDGE.dy,D/2+.006); });
  // invisible backing for clicks
  const hit=new THREE.Mesh(new THREE.PlaneGeometry(CASE_W,CH),new THREE.MeshBasicMaterial({visible:false})); hit.position.set(0,CH/2,-D/2+.03); grp.add(hit); hit.userData.caseKey=g;
  const c=cases[g]={g,G,grp,n,yaw,ladder,ladderX:CASE_W/2+.3,hit,decor:[decorFor(g,0),decorFor(g,1)].map(m=>{grp.add(m); return {kind:"decor",mesh:m,home:null};}),books:[],order:[],sp:{}};
  SPECIAL[g].forEach(key=>c.sp[key]={key,items:[],order:[],plates:[],mode:key==="links"?"pick":"excite"});
  function brass(){ return mstd("#c9a24a",{metalness:.8,roughness:.32,emissive:lin("#2a1e06")}); }
  BOOKS.filter(b=>b.w===g&&!b.inSeries).forEach(b=>makeBookObj(c,b));
  c.order=c.books.slice();
  SPECIAL[g].forEach(key=>{ const s=c.sp[key]; s.order=s.items.slice().sort(specialCmp(key,s.mode)); });
  layoutCase(c,true); SPECIAL[g].forEach(key=>layoutSpecial(c,key,true));
}
const grpOf=b=>b.source?"links":b.start?"start":b.fresh?"fresh":null;
function makeBookObj(c,b){
  const r=rngFrom(b.id);
  let th=b.game?.07+r()*.01:b.screen?.05+r()*.008:b.album?.026+r()*.016:b.series?Math.min(.17,.1+.007*b.vols.length):b.source?.07+r()*.012:b.len==="Short"?.05+r()*.015:b.len==="Medium"?.068+r()*.018:.09+r()*.025;
  let h=b.game?.37:b.screen?.36:b.album?.315:b.series?.37+r()*.015:b.source?.34+r()*.025:.32+r()*.07,d=b.game?.29:b.screen?.25:b.album?.315:.23;
  /* v36: bigger items that fill the shelves, so spines read from the middle of the room */
  { const sp=!!(b.source||b.fresh||b.start),k=b.game?[1.55,1.24,1.15]:b.screen?[1.6,1.27,1.27]:b.album?[1.7,1.05,1.05]:[1.35,1.18,1.18];
    th*=sp?(b.source?1:1.2):k[0]; h=Math.min(.46,h*k[1]); d=Math.min(.335,d*k[2]); }
  const o={b,th,h,d,kind:"book",caseKey:c.g,n:c.n,hv:0,moving:false,home:null,row:0,slot:"S",cover:false}; o.lazy=LAZY.on&&c.g!==LAZY.first;
  o.mesh=new THREE.Mesh(new THREE.BoxGeometry(th,h,d),[]);
  o.mesh.userData.book=o; bookGroups(o);
  c.grp.add(o.mesh); scene.attach(o.mesh);
  applyBookLook(o);
  const rb=new THREE.Mesh(new THREE.BoxGeometry(Math.min(.014,th*.3),.07,.004),ribbonMat||(ribbonMat=new THREE.MeshStandardMaterial({color:lin("#b3122a"),roughness:.5})));
  rb.position.set(0,h/2+.015,d/2-.03); o.mesh.add(rb); o.ribbon=rb; rb.visible=myList.includes(b.id);
  const key=grpOf(b); (key?c.sp[key].items:c.books).push(o); books3d.push(o);
  return o;
}
function disposeBookObj(o){
  const c=cases[o.caseKey],key=grpOf(o.b);
  if(key){ const s=c.sp[key]; s.items=s.items.filter(x=>x!==o); s.order=s.order.filter(x=>x!==o); }
  const i=books3d.indexOf(o); if(i>=0) books3d.splice(i,1);
  if(hovered===o) setHover(null);
  scene.remove(o.mesh); o.mesh.geometry.dispose(); (o.mesh.material||[]).forEach(m=>{ if(m&&m!==pageMat&&m!==goldPageMat&&m!==GLOW.dimPage){ if(m.map) m.map.dispose(); m.dispose(); } });
}
function applyBookLook(o){
  o._g=null;
  const golden=isOwned(o.b.id),part=!golden&&ownTouch(o.b);
  (o.mesh.material||[]).forEach(m=>{ if(m&&m!==pageMat&&m!==goldPageMat&&m!==GLOW.dimPage){ if(m.map) m.map.dispose(); m.dispose(); } });
  if(!pageMat) pageMat=new THREE.MeshStandardMaterial({map:canvasTex(64,64,(g,W,H)=>{g.fillStyle="#e9dcbc";g.fillRect(0,0,W,H);for(let y=0;y<H;y+=2){g.fillStyle=`rgba(120,90,50,${.08+Math.random()*.1})`;g.fillRect(0,y,W,1);}}),roughness:.95});
  if(!goldPageMat) goldPageMat=new THREE.MeshStandardMaterial({color:lin("#f2c45a"),metalness:.6,roughness:.25,emissive:lin("#7a5512"),emissiveIntensity:.6});
  const spineT=o.lazy?null:spineTexture(o,golden);
  const spine=golden?new THREE.MeshStandardMaterial({map:spineT,metalness:.35,roughness:.28,emissive:lin("#ffcf6b"),emissiveMap:spineT,emissiveIntensity:.32})
                    :part?new THREE.MeshStandardMaterial({map:spineT,roughness:.45,emissive:lin("#ffcf6b"),emissiveMap:spineT,emissiveIntensity:.08})
                    :new THREE.MeshStandardMaterial({map:spineT,roughness:.5});
  const back=golden?new THREE.MeshStandardMaterial({color:lin("#d9ac45"),metalness:.5,roughness:.3,emissive:lin("#5a3a08"),emissiveIntensity:.5}):new THREE.MeshStandardMaterial({color:lin(o.b.col),roughness:.6});
  const front=o.cover?new THREE.MeshStandardMaterial({map:coverTexture(o),roughness:.5,emissive:golden?lin("#3a2a08"):lin("#000000")}):back;
  const pm=golden?goldPageMat:pageMat;
  o.mesh.material=[front,back,pm,pm,spine,pm]; if(o.lazy) spine.color.copy(lin(o.b.col||"#554433"));
  if(o.sparkles){ o.mesh.remove(o.sparkles); o.sparkles.geometry.dispose(); o.sparkles=null; }
  if(golden||part) addSparkles(o);
  if(GLOW.on) glowLook(o);
}
function ensureCover(o){ if(o.cover) return; o.cover=true; const golden=isOwned(o.b.id); o.mesh.material[0]=new THREE.MeshStandardMaterial({map:coverTexture(o),roughness:.5,emissive:golden?lin("#3a2a08"):lin("#000000")}); }
function addSparkles(o){
  if(!sparkleMat){
    sparkleMat=new THREE.ShaderMaterial({uniforms:{time:{value:0},tex:{value:starSprite()},scale:{value:600}},
      vertexShader:"attribute float phase;uniform float time;uniform float scale;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);float tw=0.5+0.5*sin(time*(1.6+fract(phase*7.0)*2.2)+phase*6.2831);tw=pow(tw,4.0);vA=tw;gl_PointSize=(0.03*scale/-mv.z)*(0.35+tw);gl_Position=projectionMatrix*mv;}",
      fragmentShader:"uniform sampler2D tex;varying float vA;void main(){vec4 c=texture2D(tex,gl_PointCoord);gl_FragColor=vec4(1.0,0.88,0.55,1.0)*c.a*vA;}",
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  }
  const N=18,pos=new Float32Array(N*3),ph=new Float32Array(N),r=rngFrom(o.b.id+"sp");
  for(let i=0;i<N;i++){ const top=i<5;
    pos[i*3]=(r()-.5)*(o.th+.03); pos[i*3+1]=top?o.h/2+.005+r()*.03:(r()-.5)*o.h*1.05; pos[i*3+2]=top?(r()-.5)*o.d:o.d/2+.004+r()*.025; ph[i]=r(); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute("position",new THREE.BufferAttribute(pos,3)); geo.setAttribute("phase",new THREE.BufferAttribute(ph,1));
  geo.computeBoundingSphere(); const pts=new THREE.Points(geo,sparkleMat); o.mesh.add(pts); o.sparkles=pts;
}
function refreshGolden(id){ if(!has3D||!scene) return; const o=books3d.find(x=>x.b.id===id); if(o) applyBookLook(o); }
function refreshRibbons(){ books3d.forEach(o=>{ if(o.ribbon) o.ribbon.visible=myList.includes(o.b.id); }); }

/* ---------- shelf layout ---------- */
function shelfPlan(n){
  const base=Math.floor(n/4),extra=n%4,plan=[];
  for(let s=0;s<4;s++){ const cnt=base+(s<extra?1:0); const items=Array(cnt-1).fill("S"); if(s%2===0) items.unshift("F"); else items.push("F");
    if(s===1||s===3) items.splice(Math.floor(items.length/2),0,"D"); plan.push(items); }
  return plan;
}
function layoutCase(c,instant){
  const plan=shelfPlan(c.order.length); let bi=0,di=0;
  const qFace=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.1,-Math.PI/2,0,"XYZ"));
  plan.forEach((items,s)=>{
    const board=c.G.boards[c.G.k+s]; const assigned=items.map(t=>t==="D"?{t,it:c.decor[di++]}:{t,it:c.order[bi++]});
    const wOf=()=>assigned.map(a=>a.t==="S"?a.it.th+.004:a.t==="F"?a.it.d+.05:.3);
    let widths=wOf(),total=widths.reduce((a,b)=>a+b,0);
    if(total>CASE_W-.04){ assigned.forEach(a=>{ if(a.t==="F") a.t="S"; }); widths=wOf(); total=widths.reduce((a,b)=>a+b,0); } // never let a shelf overflow
    else { /* v36: spare room on the shelf? turn more items face-out so their covers fill it */ for(const a of assigned){ if(a.t!=="S") continue; const gain=a.it.d+.05-(a.it.th+.004); if(total+gain>CASE_W-.08) break; a.t="F"; total+=gain; } widths=wOf(); total=widths.reduce((a,b)=>a+b,0); }
    let x=-total/2;
    assigned.forEach((a,k)=>{ const w=widths[k],cx=x+w/2; x+=w; const it=a.it; let lp,lq;
      if(a.t==="S"){ lp=new THREE.Vector3(cx,board+.0125+it.h/2,D/2-it.d/2-.012); lq=new THREE.Quaternion(); }
      else if(a.t==="F"){ lp=new THREE.Vector3(cx,board+.0125+it.h/2*Math.cos(.1)+.004,-D/2+.045+it.th/2); lq=qFace.clone(); }
      else { lp=new THREE.Vector3(cx,board+.0125,0); lq=new THREE.Quaternion(); }
      if(it.kind==="decor"){ it.local={p:lp,q:lq}; }
      else { it.home={p:lp.clone().applyMatrix4(c.grp.matrixWorld),q:c.grp.quaternion.clone().multiply(lq)}; it.row=c.G.k+s; it.slot=a.t; if(a.t==="F") ensureCover(it); }
    });
  });
  if(instant){ c.books.forEach(o=>{ o.mesh.position.copy(o.home.p); o.mesh.quaternion.copy(o.home.q); }); c.decor.forEach(d=>{ d.mesh.position.copy(d.local.p); d.mesh.quaternion.copy(d.local.q); }); }
}

function linkRank(o){ return o.b.nb?-100-(o.b.added||0)/1e13:o.b.rank; }
function specialCmp(key,mode){
  if(key==="links") return mode==="type"?(x,y)=>KIND_ORDER.indexOf(x.b.kind)-KIND_ORDER.indexOf(y.b.kind)||linkRank(x)-linkRank(y):(x,y)=>linkRank(x)-linkRank(y);
  if(mode==="date") return (x,y)=>x.b.date.localeCompare(y.b.date)||x.b.rank-y.b.rank;
  return (x,y)=>x.b.rank-y.b.rank;
}
function plateFor(key,mode,b){
  if(key==="links") return [KINDS[b.kind].short,b.nb?"nb":"links"];
  return [mode==="date"?shortDate(b):"#"+b.rank,b.status];
}
function layoutSpecial(c,key,instant){
  const s=c.sp[key],row=SPECIAL[c.g].indexOf(key),board=c.G.boards[row],list=s.order;
  const qFace=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.1,-Math.PI/2,0,"XYZ"));
  const maxW=CASE_W-.06; let nFace=Math.min(2,list.length),gap=.03,widths=[];
  const calc=()=>{ widths=list.map((o,i)=>i<nFace?o.d+.06:o.th+gap); return widths.reduce((a,b)=>a+b,0); };
  let total=calc();
  if(total>maxW){ nFace=1; total=calc(); } if(total>maxW){ nFace=0; total=calc(); } if(total>maxW){ gap=.006; total=calc(); }
  let shown=list.length; while(total>maxW&&shown>0){ shown--; total-=widths[shown]; }
  while(s.plates.length<list.length){ const pm=new THREE.Mesh(new THREE.PlaneGeometry(key==="links"?.07:.05,.026),new THREE.MeshBasicMaterial({map:null,transparent:true})); c.grp.add(pm); s.plates.push(pm); }
  s.plates.forEach((p,i)=>p.visible=i<shown);
  let x=-total/2;
  list.forEach((o,i)=>{ o.row=row;
    if(i>=shown){ o.hidden=true; o.mesh.visible=false; o.home={p:o.mesh.position.clone(),q:o.mesh.quaternion.clone()}; return; }
    o.hidden=false; o.mesh.visible=true;
    const w=widths[i],cx=x+w/2; x+=w; let lp,lq; const face=i<nFace;
    if(!face){ lp=new THREE.Vector3(cx,board+.0125+o.h/2,D/2-o.d/2-.012); lq=new THREE.Quaternion(); }
    else { lp=new THREE.Vector3(cx,board+.0125+o.h/2*Math.cos(.1)+.004,-D/2+.045+o.th/2); lq=qFace.clone(); ensureCover(o); }
    o.home={p:lp.applyMatrix4(c.grp.matrixWorld),q:c.grp.quaternion.clone().multiply(lq)}; o.slot=face?"F":"S";
    const pl=s.plates[i]; pl.position.set(cx,board-.006,D/2+.004);
    const [txt,st]=plateFor(key,s.mode,o.b);
    if(pl.userData.k!==txt+st){ pl.userData.k=txt+st; if(pl.material.map) pl.material.map.dispose(); pl.material.map=rankPlateTexture(txt,st); pl.material.needsUpdate=true; }
  });
  if(instant) list.forEach(o=>{ if(!o.hidden){ o.mesh.position.copy(o.home.p); o.mesh.quaternion.copy(o.home.q); } });
}
function shortDate(b){ return b.start?String(b.y).slice(0,4):b.status==="out"?"OUT":(b.dateText||fmtDate(b.date)).replace(/ \d{4}$/,"").replace(/^\d+ /,"").toUpperCase(); }
async function sortSpecial(g,key,mode,animate=true){
  const c=cases[g],s=c.sp[key]; if(!s) return; s.mode=mode;
  const from=new Map(); s.items.forEach(o=>from.set(o,{p:o.mesh.position.clone(),q:o.mesh.quaternion.clone()}));
  s.order=s.items.slice().sort(specialCmp(key,mode));
  layoutSpecial(c,key,!animate);
  if(!animate) return;
  sorting++;
  await Promise.all(s.order.filter(o=>!o.hidden).map((o,i)=>{ const a=from.get(o),b=o.home; o.moving=true; o.hv=0;
    return tween(1000,k=>{ const m=smooth(.22,.78,k),out=Math.sin(Math.PI*k)*.24; o.mesh.position.lerpVectors(a.p,b.p,m).addScaledVector(c.n,out); o.mesh.position.y+=Math.sin(Math.PI*k)*.05; o.mesh.quaternion.copy(a.q).slerp(b.q,m); },i*40).then(()=>{o.moving=false;}); }));
  sorting--;
}
function crownLabelTexture(g){ return canvasTex(1024,48,(x,W,H)=>{ x.fillStyle="#0c1416"; x.fillRect(0,0,W,H); x.fillStyle="#8fe8de"; x.font=`700 24px ${F_UI}`; x.textAlign="center"; x.textBaseline="middle";
  x.fillText(g==="lead"?"★  WATCH · LISTEN · READ — LINKS, NOTEBOOKS, LATEST AI + DEVOPS, START HERE  ★":"★  WATCH · LISTEN · READ — LINKS & NOTEBOOKS, THEN NEW & COMING SOON  ★",W/2,H/2+1); }); }
function rowLabelTexture(g,key){ return canvasTex(512,40,(x,W,H)=>{ x.fillStyle="rgba(10,8,6,.78)"; x.beginPath(); x.roundRect?x.roundRect(0,0,W,H,12):x.rect(0,0,W,H); x.fill();
  x.fillStyle=STRIP[key]; x.font=`800 22px ${F_UI}`; x.textAlign="center"; x.textBaseline="middle"; x.fillText(rowName(g,key).toUpperCase(),W/2,H/2+1); }); }
function rankPlateTexture(text,status){ return canvasTex(128,64,(x,W,H)=>{ x.fillStyle=status==="start"?"#c99a2e":status==="coming"?"#e0704f":status==="links"?"#1f7f7a":status==="nb"?"#2b5fd9":"#3f9e5e"; x.beginPath(); x.roundRect?x.roundRect(2,2,W-4,H-4,10):x.rect(2,2,W-4,H-4); x.fill(); x.fillStyle="#fff"; let fs=34; x.font=`800 ${fs}px ${F_UI}`; while(x.measureText(text).width>W-16&&fs>14){fs--; x.font=`800 ${fs}px ${F_UI}`;} x.textAlign="center"; x.textBaseline="middle"; x.fillText(text,W/2,H/2+2); }); }

/* ---------- sorting ---------- */
const SORTS=[
  ["picks","Library picks","in library-pick order"],
  ["golden","★ Golden books first","with your golden books first","goldopt"],
  ["title","Title A–Z","by title, A to Z"],
  ["author","Author A–Z","by author surname"],
  ["oldest","Oldest first","by year, oldest first"],
  ["newest","Newest first","by year, newest first"],
  ["shortest","Shortest first","from the quickest reads to the longest"],
  ["longest","Longest first","from the biggest books to the shortest"],
  ["easiest","Easiest first","from easy-going to demanding"],
  ["hardest","Most demanding first","from demanding to easy-going"],
  ["list","Reading list first","with your reading list first"],
  ["colour","By colour","by spine colour"],
  ["shuffle","Shuffle","into a random order"]
];
const currentSort={ai:"picks",sf:"picks",sci:"picks",lead:"picks"};
const yr=b=>parseInt(b.y,10)||0, LENR={Short:0,Medium:1,Long:2}, LVLR={Light:0,Moderate:1,Demanding:2};
const tkey=b=>b.st.replace(/^(the|a|an)\s+/i,"").toLowerCase();
function sortedOrder(list,key){
  const a=list.slice(), by=(f)=>a.sort((x,y)=>{const p=f(x),q=f(y);return p<q?-1:p>q?1:x.b.pick-y.b.pick;});
  switch(key){
    case "golden": return by(o=>(isOwned(o.b.id)?0:ownTouch(o.b)?1:2)*1000+o.b.pick);
    case "title": return a.sort((x,y)=>tkey(x.b).localeCompare(tkey(y.b)));
    case "author": return a.sort((x,y)=>x.b.sur.localeCompare(y.b.sur)||tkey(x.b).localeCompare(tkey(y.b)));
    case "oldest": return by(o=>yr(o.b));
    case "newest": return by(o=>-yr(o.b));
    case "shortest": return by(o=>LENR[o.b.len]*10+o.th);
    case "longest": return by(o=>-(LENR[o.b.len]*10+o.th));
    case "easiest": return by(o=>LVLR[o.b.lvl]);
    case "hardest": return by(o=>-LVLR[o.b.lvl]);
    case "list": return by(o=>myList.includes(o.b.id)?myList.indexOf(o.b.id):1000+o.b.pick);
    case "colour": return by(o=>{const h={};new THREE.Color(o.b.col).getHSL(h);return (h.s<.12?1:0)*10+h.h;});
    case "shuffle": for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a;
    default: return by(o=>o.b.pick);
  }
}
async function sortCase(g,key){
  const c=cases[g]; currentSort[g]=key;
  const from=new Map(); c.books.forEach(o=>from.set(o,{p:o.mesh.position.clone(),q:o.mesh.quaternion.clone()})); c.decor.forEach(d=>from.set(d,{p:d.mesh.position.clone(),q:d.mesh.quaternion.clone()}));
  c.order=sortedOrder(c.books,key); layoutCase(c,false);
  const lift=c.n.clone();
  sorting++;
  const jobs=c.order.map((o,i)=>{ const a=from.get(o),b=o.home; o.moving=true; o.hv=0;
    return tween(1100,k=>{ const m=smooth(.22,.78,k),out=Math.sin(Math.PI*Math.min(1,k))*.24;
      o.mesh.position.lerpVectors(a.p,b.p,m).addScaledVector(lift,out); o.mesh.position.y+=Math.sin(Math.PI*k)*.05; o.mesh.quaternion.copy(a.q).slerp(b.q,m); },i*28).then(()=>{o.moving=false;}); });
  c.decor.forEach(d=>{ const a=from.get(d); jobs.push(tween(900,k=>{ const m=ease(k); d.mesh.position.lerpVectors(a.p,d.local.p,m); },200)); });
  await Promise.all(jobs); sorting--;
}
const SPECIAL_SORT_TEXT={"links:pick":"Links & notebooks shelf in recommended order (your notebooks first)","links:type":"Links & notebooks shelf grouped by type: notebooks, videos, podcasts, newsletters, magazines, websites","fresh:excite":"new & latest shelf by excitement, most exciting first","fresh:date":"new & latest shelf by release date","start:excite":"Start here / Learn shelf in reading order","start:date":"Start here shelf by year published"};
async function doSort(key,all){
  if(key.includes(":")){
    if(!has3D||bookState!=="walk"||sorting) return;
    const [grp,mode]=key.split(":"), targets=(all?GENRES:[currentGenre()]).filter(g=>SPECIAL[g].includes(grp));
    if(!targets.length){ toast("This bookcase doesn't have that shelf."); return; }
    toast(`The librarian arranged the ${SPECIAL_SORT_TEXT[key]}${all&&targets.length>1?" on every bookcase":""}.`);
    await Promise.all(targets.map(g=>sortSpecial(g,grp,mode))); renderSortGrid(); return;
  }
  if(!has3D){ toast("Sorting needs the 3D room, which your browser couldn't start."); return; }
  if(bookState!=="walk"||sorting) return;
  const label=SORTS.find(s=>s[0]===key);
  const targets=all?GENRES:[currentGenre()];
  if(key==="list"&&!myList.length) toast("Your reading list is empty, so the librarian kept the shelf in library-pick order.");
  else toast(all?`The librarian sorted every shelf ${label[2]}.`:`The librarian sorted the ${WINGS[targets[0]].name} shelf ${label[2]}.`);
  await Promise.all(targets.map(g=>sortCase(g,key)));
  renderSortGrid();
}
function parseRequest(q){
  q=q.toLowerCase();
  const tests=[["links:type",/by type|by format|group.*(link|video|podcast)|videos first|podcasts first|by kind|by medium/],["links:pick",/links?.*(recommend|default|reset)|notebooks first/],["fresh:date",/release date|release order|coming soonest|soonest|out first|by release/],["fresh:excite",/excit|hype|anticipat|most wanted/],["start:excite",/reading order|first 90|start here/],["golden",/gold|\bown|physical|i have|at home|my books|my copies/],["list",/reading list|\blist|saved|bookmark/],["title",/title|alphabet|a-z|a to z|a–z/],["author",/author|writer|surname|by name/],
    ["newest",/newest|\bnew|recent|latest|modern/],["oldest",/\bold|classic|earliest|year|date|chronolog/],["shortest",/short|quick|thin|small|fast read/],["longest",/long|thick|epic|big|chunky/],
    ["easiest",/easy|easi|light|beginner|simple|gentle|accessible/],["hardest",/hard|demanding|challeng|difficult|dense|deep|technical/],["colour",/colou?r|rainbow|hue/],["shuffle",/shuffle|random|mix|surprise/],["picks",/pick|default|reset|recommend|best|original|curat/]];
  const hit=tests.find(([,re])=>re.test(q));
  return hit?{key:hit[0],all:/\ball\b|every|whole|each shelf|entire|library/.test(q)}:null;
}

/* ---------- sort popover ---------- */
const sortPop=document.getElementById("sortPop"); let sortAll=false;
function renderSortGrid(){
  const g=currentGenre();
  document.getElementById("sortTitle").textContent=sortAll?"Sort every shelf":`Sort the ${WINGS[g].name} shelf`;
  const md=key=>has3D&&cases[g]&&cases[g].sp[key]?cases[g].sp[key].mode:(key==="links"?"pick":"excite");
  const opts={links:[["pick","Recommended order"],["type","Group by type"]],fresh:[["excite","Most exciting first"],["date","By release date"]],start:[["excite","Reading order"],["date","By year published"]]};
  document.getElementById("sortGrid").innerHTML=SPECIAL[g].map((key,i)=>`<div class="sort-sub" style="grid-column:1/-1;${i?"":"margin-top:0"}">${rowName(g,key)}</div>`+opts[key].map(([m,l])=>`<button data-sort="${key}:${m}" class="${md(key)===m?"cur":""}">${l}</button>`).join("")).join("")+`<div class="sort-sub" style="grid-column:1/-1">The four main shelves</div>`+SORTS.map(([k,l,,cls])=>`<button data-sort="${k}" class="${cls||""} ${!sortAll&&currentSort[g]===k?"cur":""}">${l}</button>`).join("");
  document.getElementById("scopeOne").setAttribute("aria-pressed",String(!sortAll)); document.getElementById("scopeAll").setAttribute("aria-pressed",String(sortAll));
}
function openSortPop(){ closeDrawers(); renderSortGrid(); sortPop.classList.add("open"); document.getElementById("askInput").focus({preventScroll:true}); }
function closeSortPop(){ sortPop.classList.remove("open"); }
document.getElementById("sortGrid").onclick=e=>{ const b=e.target.closest("[data-sort]"); if(b){ closeSortPop(); doSort(b.dataset.sort,sortAll); } };
document.getElementById("scopeOne").onclick=()=>{ sortAll=false; renderSortGrid(); };
document.getElementById("scopeAll").onclick=()=>{ sortAll=true; renderSortGrid(); };
document.getElementById("askForm").onsubmit=e=>{ e.preventDefault(); const inp=document.getElementById("askInput"); const r=parseRequest(inp.value);
  if(!r){ const q=inp.value.trim(); if(!q) return; toast("That isn't a sort I know. Try \"by author\" or \"oldest first\"."); return; }
  inp.value=""; closeSortPop(); doSort(r.key,r.all||sortAll); };
document.addEventListener("pointerdown",e=>{ if(sortPop.classList.contains("open")&&!sortPop.contains(e.target)&&!e.target.closest("[data-opensort]")) closeSortPop(); });

/* ---------- navigation ---------- */
function currentGenre(){ if(cam.mode==="shelf") return shelf.g; let best="ai",bd=9; GENRES.forEach(g=>{ const d=Math.abs(angleDiff(view.yaw,GENRE_YAW[g])); if(d<bd){bd=d;best=g;} }); return best; }
const hubPos=y=>fwd(y).multiplyScalar(HUB_OFF).setY(CAM_H);
function shelfPos(g,x,y){ return new THREE.Vector3(x,y,D/2+SHELF_DIST).applyMatrix4(cases[g].grp.matrixWorld); }
function shelfXRange(){ const half=SHELF_DIST*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect; return Math.max(.12,CASE_W/2-half*.85); }
async function camTo(p,yaw,pitch,dur){
  cam.moving=true; const p0=camera.position.clone(),y0=view.yaw,pi0=view.pitch,dy=angleDiff(y0,yaw);
  await tween(dur,k=>{ const e=ease(k); camera.position.lerpVectors(p0,p,e); view.yaw=y0+dy*e; view.pitch=pi0+(pitch-pi0)*e; });
  view.yaw=yaw; cam.moving=false;
}
async function turnTo(g){
  if(cam.moving) return;
  cam.moving=true; const y0=view.yaw,dy=angleDiff(y0,GENRE_YAW[g]),pi0=view.pitch;
  const tp=hubPitch(g); await tween(850,k=>{ const e=ease(k); view.yaw=y0+dy*e; view.pitch=pi0+(tp-pi0)*e; camera.position.copy(hubPos(view.yaw)); });
  view.yaw=GENRE_YAW[g]; cam.moving=false; renderDock();
  caseFlourish(g); GEO[g].boards.slice(0,2).forEach((_,r)=>waveRow(g,r,{amp:1.6,delay:350+r*180}));
}
function turn(dir){ const i=GENRES.indexOf(currentGenre()); turnTo(GENRES[(i+(dir>0?1:GENRES.length-1))%GENRES.length]); }
async function stepUp(g,x=0,row=null){
  if(cam.moving||bookState!=="walk") return;
  if(row===null) row=GEO[g].k;
  closeSortPop(); shelf.g=g;
  const xr=shelfXRange(); x=Math.max(-xr,Math.min(xr,x)); const y=RY(g)[row];
  await camTo(shelfPos(g,x,y),GENRE_YAW[g],-.2,1000);
  Object.assign(shelf,{g,x,y,ty:y,row}); cam.mode="shelf"; renderDock();
  waveRow(g,row);
}
async function stepBack(){
  if(cam.mode!=="shelf"||cam.moving||bookState!=="walk") return;
  const g=shelf.g; cam.mode="hub"; renderDock();
  await camTo(hubPos(GENRE_YAW[g]),GENRE_YAW[g],hubPitch(g),900); renderDock();
}
function climb(d){ if(cam.mode!=="shelf"||cam.moving) return; const ry=RY(shelf.g),was=shelf.row; shelf.row=Math.max(0,Math.min(ry.length-1,shelf.row+d)); shelf.ty=ry[shelf.row]; renderDock();
  if(shelf.row!==was) waveRow(shelf.g,shelf.row,{amp:.8,delay:220}); }
async function goSpecial(key){
  if(!has3D){ catLevel=key==="links"?"links":"fresh"; renderCatalogue(); openDrawer(catDrawer); return; }
  if(bookState==="read") await putBack();
  if(bookState!=="walk"||cam.moving) return;
  const g=currentGenre(); let row=SPECIAL[g].indexOf(key); if(row<0) row=0;
  if(cam.mode==="hub") await stepUp(g,0,row);
  else { shelf.row=row; shelf.ty=RY(g)[row]; renderDock(); }
}
function cycleSpecial(){ const g=currentGenre(),k=GEO[g].k; const next=cam.mode==="shelf"&&shelf.row<k?(shelf.row+1)%k:0; goSpecial(SPECIAL[g][next]); }
async function jumpTo(g){
  if(bookState==="read") await putBack();
  if(bookState!=="walk"||cam.moving) return;
  if(cam.mode==="shelf"){ if(shelf.g===g) return; await stepBack(); }
  await turnTo(g);
}

/* ---------- taking books ---------- */
function readPose(){
  const dir=new THREE.Vector3(); camera.getWorldDirection(dir);
  const p=camera.position.clone().addScaledVector(dir,.58);
  const x=dir.clone().negate(), up=new THREE.Vector3(0,1,0), y=up.sub(x.clone().multiplyScalar(x.dot(up))).normalize(), z=new THREE.Vector3().crossVectors(x,y);
  return {p,q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))};
}
function setPose(m,a,b,k){ m.position.lerpVectors(a.p,b.p,k); m.quaternion.copy(a.q).slerp(b.q,k); }
async function takeBook(o){
  if(bookState!=="walk"||sorting) return;
  const from=LIFE.calling===o?{p:o.mesh.position.clone(),q:o.mesh.quaternion.clone()}:o.home; stopCalling(o,true);
  bookState="anim"; activeBook=o; setHover(null); ensureCover(o); o.stirTok=null; o.moving=false; const col=lifeCol(o),alive=lifeOn(); burst(o.mesh.position,col,alive?40:26);
  const home=o.home,out={p:home.p.clone().addScaledVector(o.n,.24),q:home.q.clone()};
  await tween(300,k=>{ setPose(o.mesh,from,out,ease(k)); if(alive) o.mesh.position.y+=.06*Math.sin(Math.PI*k); });
  const rp=readPose(), mid={p:out.p.clone().lerp(rp.p,.5).add(new THREE.Vector3(0,alive?.16:.08,0)),q:out.q.clone().slerp(rp.q,.5)};
  const flap=k=>{ if(!alive) return; const f=Math.sin(k*Math.PI*5)*(1-k); o.mesh.rotateY(.42*f); o.mesh.rotateZ(.16*f); if(Math.random()<.7) emitSpark(o.mesh.position,col,[(Math.random()-.5)*.1,-.04,(Math.random()-.5)*.1],.5+Math.random()*.5); };
  await tween(alive?380:330,k=>{ setPose(o.mesh,out,mid,k); flap(k*.5); }); await tween(alive?420:360,k=>{ setPose(o.mesh,mid,rp,ease(k)); flap(.5+k*.5); });
  o.readPose=rp; bookState="read"; showReader(o.b);
}
async function putBack(){
  if(!readingBook) return;
  hideReader();
  if(!has3D||!activeBook){ bookState="walk"; activeBook=null; return; }
  const o=activeBook; bookState="anim";
  const rp=o.readPose||readPose(),home=o.home,out={p:home.p.clone().addScaledVector(o.n,.24),q:home.q.clone()};
  const alive=lifeOn(),col=lifeCol(o);
  await tween(alive?640:520,k=>{ setPose(o.mesh,rp,out,ease(k)); if(alive){ o.mesh.position.y+=.1*Math.sin(Math.PI*k); o.mesh.rotateX(2*Math.PI*smooth(.18,.82,k)); if(Math.random()<.6) emitSpark(o.mesh.position,col,[(Math.random()-.5)*.08,-.03,(Math.random()-.5)*.08],.5+Math.random()*.4); } });
  await tween(280,k=>setPose(o.mesh,out,home,ease(k)));
  if(alive){ dustPuff(home.p,o); await tween(300,k=>{ o.mesh.position.copy(home.p); o.mesh.position.y+=.014*Math.abs(Math.sin(2*Math.PI*k))*(1-k); }); }
  o.mesh.position.copy(home.p); o.mesh.quaternion.copy(home.q); activeBook=null; bookState="walk"; canvasEl.focus({preventScroll:true});
  if(o.b.nb&&BY_ID[o.b.id]!==o.b) syncNotebooks3D();
}
function switchBook(b){
  const o3=has3D?books3d.find(x=>x.b===b):null;
  if(has3D&&activeBook&&o3&&!o3.hidden){ const prev=activeBook; prev.mesh.position.copy(prev.home.p); prev.mesh.quaternion.copy(prev.home.q);
    const o=o3; ensureCover(o); const rp=prev.readPose||readPose(); o.mesh.position.copy(rp.p); o.mesh.quaternion.copy(rp.q); o.readPose=rp; activeBook=o; }
  readingBook=b; spread=0; renderPages(b); pagesEl.scrollTop=0; inkPages();
}
/* Step up to the shelf an item stands on, without taking it down. */
async function goToShelf(o){
  const g=o.caseKey,c=cases[g]; const loc=c.grp.worldToLocal(o.home.p.clone());
  if(cam.mode==="shelf"&&shelf.g!==g) await stepBack();
  if(cam.mode==="hub"){ if(currentGenre()!==g) await turnTo(g); await stepUp(g,loc.x,o.row); }
  else { const xr=shelfXRange(),x=Math.max(-xr,Math.min(xr,loc.x)),y=RY(g)[o.row]; await camTo(shelfPos(g,x,y),GENRE_YAW[g],-.2,650); Object.assign(shelf,{x,y,ty:y,row:o.row}); renderDock(); }
}
async function goToBook(o){ await goToShelf(o);
  if(o.hidden){ bookState="read"; activeBook=null; showReader(o.b); return; }
  await takeBook(o);
}
async function visitBook(b){
  if(CONST.open){ if(b&&!CONST.show(b.id)) showReader(b); return; }   // from a panel over the space view: stay there
  if(b&&b.inSeries&&has3D&&BY_ID[b.inSeries]) b=BY_ID[b.inSeries];
  if(!has3D){ readingBook?switchBook(b):showReader(b); return; }
  if(bookState==="read") await putBack();
  if(!books3d.find(x=>x.b===b)) return;
  if(bookState!=="walk"||cam.moving||sorting) return;
  await goToBook(books3d.find(x=>x.b===b));
}

/* ---------- dock & HUD ---------- */
const dock=document.getElementById("dock"),padC=document.getElementById("padC");
let dockKey="";
function jumpBtn(g,k){ const [ic,l]=rowBtn(g,k); return `<button class="jump ${k}" data-act="go-${k}" title="${rowName(g,k)}"><span aria-hidden="true">${ic}</span> <span class="lbl">${l}</span></button>`; }
function renderDock(){
  const g=currentGenre(),W=WINGS[g],key=cam.mode+g+shelf.row;
  document.querySelectorAll("#wingBtns .wing-btn").forEach(b=>b.setAttribute("aria-current",String(b.dataset.go===g)));
  if(key===dockKey) return; dockKey=key;
  if(cam.mode==="hub"){
    dock.innerHTML=`<button class="arrow" data-act="tl" aria-label="Turn to the previous bookcase">◀</button>
      <button class="main" data-act="up" style="--wc:${W.color}"><span class="dot"></span><span><b>${W.name}</b><small>Step up to the shelf</small></span></button>
      <button class="arrow" data-act="tr" aria-label="Turn to the next bookcase">▶</button>
      ${SPECIAL[g].map(k=>jumpBtn(g,k)).join("")}
      <button class="sortb" data-act="sort" data-opensort>Sort ▾</button>`;
    padC.textContent="Step up";
  } else {
    dock.innerHTML=`<button data-act="back">↩ Step back</button>
      <button class="main" data-act="none" style="--wc:${W.color}" tabindex="-1"><span class="dot"></span><span><b>${W.name}</b><small>${shelf.row<GEO[g].k?(shelf.row===0?"Top shelf · ":"")+rowName(g,SPECIAL[g][shelf.row]):`On the ladder · shelf ${shelf.row-GEO[g].k+1} of 4`}</small></span></button>
      ${SPECIAL[g].filter((k,i)=>i!==shelf.row).map(k=>jumpBtn(g,k)).join("")}
      ${shelf.row===0?`<button class="nbb" data-act="addnb" title="Add one of your NotebookLM notebooks to this shelf">＋ <span class="lbl">Notebook</span></button>`:""}
      <button class="sortb" data-act="sort" data-opensort>Sort ▾</button>`;
    padC.textContent="Back";
  }
  if(Music.on) Music.setGenre(g);
}
dock.addEventListener("click",e=>{ const b=e.target.closest("[data-act]"); if(!b) return; const a=b.dataset.act;
  if(a==="tl") turn(-1); else if(a==="tr") turn(1); else if(a==="up") stepUp(currentGenre()); else if(a==="back") stepBack(); else if(a.startsWith("go-")) goSpecial(a.slice(3)); else if(a==="addnb") openNotebooks(currentGenre()); else if(a==="sort") sortPop.classList.contains("open")?closeSortPop():openSortPop(); });
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{ if(!has3D){ catWing=b.dataset.go; renderCatalogue(); openDrawer(catDrawer); return; } jumpTo(b.dataset.go); });

/* ---------- pointer input ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),tipEl=document.getElementById("tip");
function pickAt(cx,cy){
  const r=canvasEl.getBoundingClientRect(); ndc.set(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1); ray.setFromCamera(ndc,camera);
  const objs=books3d.filter(o=>!o.hidden&&(cam.mode!=="shelf"||o.caseKey===shelf.g||o===activeBook||o.moving)).map(o=>o.mesh).concat(GENRES.map(g=>cases[g].hit));
  if(MAGIC.on) MAGIC.flyers.forEach(f=>{ if(f.root.visible) objs.push(f.hit); });
  const hit=ray.intersectObjects(objs,false)[0];
  if(!hit) return null;
  if(hit.object.userData.flyer) return {flyer:hit.object.userData.flyer,point:hit.point};
  if(hit.object.userData.book) return {book:hit.object.userData.book,point:hit.point};
  return {caseKey:hit.object.userData.caseKey,point:hit.point};
}
function setHover(o,cx,cy){
  hovered=o; canvasEl.classList.toggle("pointing",!!o);
  if(!o){ hideTip(); return; }
  const own=ownTouch(o.b);
  tipEl.querySelector("b").textContent=o.b.st; tipEl.querySelector("span").textContent=o.b.series?`${o.b.a} · series of ${o.b.vols.length}`:o.b.a;
  tipEl.querySelector("strong").textContent=o.b.series?(own?"★ "+ownSummary(o.b):`Series Book · ${o.b.vols.length} books inside`):o.b.source?(o.b.nb?"Your NotebookLM notebook · opens it":`${KINDS[o.b.kind].label} · opens a link`):own?"★ Golden book: on your shelf at home":o.b.fresh?(o.b.start?(o.b.w==="ai"?`Multi-agent path · step ${o.b.rank}`:`Start here · read #${o.b.rank}`):`#${o.b.rank} most exciting · ${o.b.when}`):"";
  tipEl.querySelector("em").textContent=(()=>{ const j=!o.b.source&&JR[o.b.id]; return j&&j.st?`${PROG.label[j.st]}${j.rate?" · "+"★".repeat(j.rate):""} · `:""; })()+(cam.mode==="hub"?"Click to go to it":"Click to take it off the shelf");
  tipEl.classList.toggle("golden",own); tipEl.style.left=cx+"px"; tipEl.style.top=cy+"px"; tipEl.classList.add("on");
}
function hideTip(){ tipEl.classList.remove("on"); }
let drag=null;
canvasEl.addEventListener("pointerdown",e=>{ if(!has3D) return; canvasEl.focus({preventScroll:true}); closeSortPop(); drag={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:false,id:e.pointerId}; try{canvasEl.setPointerCapture(e.pointerId);}catch(_){} });
canvasEl.addEventListener("pointermove",e=>{
  if(!has3D) return;
  if(drag&&drag.id===e.pointerId){
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){ drag.moved=true; canvasEl.classList.add("dragging"); setHover(null); }
    if(drag.moved&&bookState==="walk"&&!cam.moving){
      const dx=e.clientX-drag.lx,dy=e.clientY-drag.ly;
      if(cam.mode==="hub"){ const zf=camera.fov/60,s=(e.pointerType==="touch"?.006:.0045)*zf,pr=.35+.25*(1-zf); view.yaw+=dx*s; view.pitch=Math.max(-pr,Math.min(pr,view.pitch+dy*s*.6)); renderDock(); }
      else { const xr=shelfXRange(); shelf.x=Math.max(-xr,Math.min(xr,shelf.x-dx*.0028)); const ry=RY(shelf.g); shelf.y=Math.max(ry[ry.length-1],Math.min(ry[0],shelf.y+dy*.004)); shelf.ty=shelf.y; }
    }
    drag.lx=e.clientX; drag.ly=e.clientY; return;
  }
  if(e.pointerType==="mouse"&&bookState==="walk"&&!cam.moving&&!sorting){ const p=pickAt(e.clientX,e.clientY); if(p&&p.flyer){ setHover(null); showFlyerTip(p.flyer,e.clientX,e.clientY); } else setHover(p&&p.book?p.book:null,e.clientX,e.clientY); }
});
function endDrag(e){
  if(!drag||drag.id!==e.pointerId) return;
  const wasClick=!drag.moved; drag=null; canvasEl.classList.remove("dragging");
  if(cam.mode==="shelf"&&!wasClick){ const ry=RY(shelf.g); let best=0; ry.forEach((y,i)=>{ if(Math.abs(y-shelf.y)<Math.abs(ry[best]-shelf.y)) best=i; }); shelf.row=best; shelf.ty=ry[best]; renderDock(); }
  if(!wasClick||e.type!=="pointerup"||bookState!=="walk"||cam.moving||sorting) return;
  const p=pickAt(e.clientX,e.clientY); if(!p) return;
  if(p.flyer){ hideTip(); canvasEl.classList.remove("pointing"); flyerClick(p.flyer); return; }
  if(p.book){ if(cam.mode==="shelf"&&shelf.g===p.book.caseKey) takeBook(p.book); else goToBook(p.book); }
  else if(p.caseKey&&cam.mode==="hub"){ const loc=cases[p.caseKey].grp.worldToLocal(p.point.clone()); const bd=GEO[p.caseKey].boards; let row=bd.findIndex(b=>loc.y>=b); if(row<0) row=bd.length-1;
    if(currentGenre()!==p.caseKey) turnTo(p.caseKey).then(()=>stepUp(p.caseKey,loc.x,row)); else stepUp(p.caseKey,loc.x,row); }
}
canvasEl.addEventListener("pointerup",endDrag); canvasEl.addEventListener("pointercancel",endDrag);
canvasEl.addEventListener("pointerleave",()=>{ if(!drag) setHover(null); });
let wheelLock=0;
canvasEl.addEventListener("wheel",e=>{ if(!has3D||bookState!=="walk") return; e.preventDefault(); const now=performance.now();
  if(cam.mode==="shelf"){ if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){ const xr=shelfXRange(); shelf.x=Math.max(-xr,Math.min(xr,shelf.x+e.deltaX*.002)); } else if(now>wheelLock&&Math.abs(e.deltaY)>4){ climb(e.deltaY>0?1:-1); wheelLock=now+260; } }
  else if(now>wheelLock&&Math.abs(e.deltaY)>4){ if(e.deltaY<0) stepUp(currentGenre()); else turn(e.deltaY>0?1:-1); wheelLock=now+700; }
},{passive:false});

/* ---------- keyboard + pad ---------- */
const typing=()=>{ const a=document.activeElement; return a&&(a.tagName==="INPUT"||a.tagName==="TEXTAREA"); };
let climbLock=0;
window.addEventListener("keydown",e=>{
  if(e.key==="Escape"){ if(readingBook) putBack(); else if(sortPop.classList.contains("open")) closeSortPop(); else if(DRAWERS().some(x=>x.classList.contains("open"))) closeDrawers(); else stepBack(); return; }
  if(readingBook){ if(e.key==="ArrowRight"){setSpread(spread+1);e.preventDefault();} if(e.key==="ArrowLeft"){setSpread(spread-1);e.preventDefault();} return; }
  if(typing()||!has3D) return;
  if(document.activeElement&&document.activeElement.tagName==="BUTTON"&&e.key.startsWith("Arrow")) return;
  const k=e.code;
  if(k==="KeyN"){ cycleSpecial(); e.preventDefault(); return; }
  if(k==="KeyL"){ goSpecial("links"); e.preventDefault(); return; }
  if(cam.mode==="hub"){
    if(k==="ArrowLeft"||k==="KeyA"){ turn(-1); e.preventDefault(); }
    else if(k==="ArrowRight"||k==="KeyD"){ turn(1); e.preventDefault(); }
    else if(k==="ArrowUp"||k==="KeyW"||k==="Enter"){ if(document.activeElement===canvasEl||k!=="Enter"){ stepUp(currentGenre()); e.preventDefault(); } }
  } else {
    if(["ArrowLeft","KeyA","ArrowRight","KeyD"].includes(k)){ keys[k]=true; e.preventDefault(); }
    else if((k==="ArrowUp"||k==="KeyW")&&performance.now()>climbLock){ climb(-1); climbLock=performance.now()+220; e.preventDefault(); }
    else if((k==="ArrowDown"||k==="KeyS")&&performance.now()>climbLock){ climb(1); climbLock=performance.now()+220; e.preventDefault(); }
    else if(k==="Backspace"){ stepBack(); e.preventDefault(); }
  }
});
window.addEventListener("keyup",e=>{ keys[e.code]=false; });
window.addEventListener("blur",()=>{ for(const k in keys) keys[k]=false; for(const k in pad) pad[k]=false; });
document.querySelectorAll(".dpad button").forEach(btn=>{
  const d=btn.dataset.dir;
  btn.addEventListener("pointerdown",e=>{ e.preventDefault(); btn.classList.add("on"); try{btn.setPointerCapture(e.pointerId);}catch(_){}
    if(cam.mode==="hub"){ if(d==="l") turn(-1); else if(d==="r") turn(1); else if(d==="u"||d==="c") stepUp(currentGenre()); }
    else { if(d==="l"||d==="r") pad[d]=true; else if(d==="u") climb(-1); else if(d==="d") climb(1); else if(d==="c") stepBack(); } });
  const off=()=>{ pad[d]=false; btn.classList.remove("on"); };
  btn.addEventListener("pointerup",off); btn.addEventListener("pointercancel",off); btn.addEventListener("lostpointercapture",off);
  btn.addEventListener("keydown",e=>{ if(e.key===" "||e.key==="Enter"){ e.preventDefault(); btn.dispatchEvent(new PointerEvent("pointerdown",{pointerId:1})); setTimeout(off,250); } });
});



/* =====================================================================
   v25 (15 Nov 2026): unique walls. Each world's wall is four different
   panels (one per quarter of the room). The panel behind the world's own
   bookcase is the original painting; the other three show other parts of
   the place. One canvas per world: 4096x900 on desktop, 2048x450 on phones
   or small GPUs, painted home panel first and the rest a moment later.
   ===================================================================== */
const WALLS={home:{ai:2,sf:3,sci:0,lead:1}};
function wallsTex(k){
  const small=(typeof phoneMQ!=="undefined"&&phoneMQ.matches)||(renderer.capabilities.maxTextureSize||4096)<4096||matchMedia("(hover:none) and (pointer:coarse)").matches,sc=small?.5:1,PW=1024*sc,PH=900*sc,home=WALLS.home[k];
  const panel=(g,i)=>{ g.save(); g.translate(i*PW,0); g.scale(sc,sc); g.beginPath(); g.rect(0,0,1024,900); g.clip();
    try{ if(i===home) worldPaint(k,g,1024,900); else wallsPaint(k,(i-home+4)%4,g,1024,900); }catch(e){ console.warn("wall",k,i,e); } g.restore(); };
  let cv=null; const t=canvasTex(PW*4,PH,(g)=>{ cv=g; panel(g,home); });
  setTimeout(()=>{ for(let i=0;i<4;i++) if(i!==home) panel(cv,i); t.needsUpdate=true; t.onUpdate=()=>{ t.onUpdate=null; setTimeout(()=>{ try{ cv.canvas.width=1; cv.canvas.height=1; }catch(e){} },0); }; },900);
  return t; }
function wallsPaint(k,v,g,W,H){ const r=rngFrom("wall-"+k+v),R=(a,b)=>a+r()*(b-a),glow=(c,b)=>{ g.shadowColor=c; g.shadowBlur=b; },noGlow=()=>{ g.shadowBlur=0; };
  const rr=(x,y,w,h,q)=>{ g.beginPath(); g.moveTo(x+q,y); g.arcTo(x+w,y,x+w,y+h,q); g.arcTo(x+w,y+h,x,y+h,q); g.arcTo(x,y+h,x,y,q); g.arcTo(x,y,x+w,y,q); g.closePath(); };
  const open=(fn)=>{ g.save(); g.globalCompositeOperation="destination-out"; g.beginPath(); fn(); g.fill(); g.restore(); };
  g.lineCap="round"; g.lineJoin="round";
  if(k==="ai"){ let b=g.createLinearGradient(0,0,0,H); b.addColorStop(0,"#04080c"); b.addColorStop(1,"#0a1822"); g.fillStyle=b; g.fillRect(0,0,W,H);
    const rack=(x,y,w,h)=>{ g.fillStyle="#0a131b"; g.strokeStyle="#173546"; g.lineWidth=2; rr(x,y,w,h,6); g.fill(); g.stroke(); for(let yy=y+14;yy<y+h-12;yy+=13){ for(let i=0;i<Math.floor((w-12)/10.5);i++){ if(r()<.6){ const q=r(); g.fillStyle=q<.6?"#39d6ff":q<.85?"#58ffa0":q<.95?"#ffc14a":"#ff5a5a"; g.fillRect(x+8+i*10.5,yy,6,3); } } } };
    if(v===1){ // network spine: switches and patch cables
      rack(22,96,66,H-210); rack(W-88,96,66,H-210);
      for(let y=130,i=0;y<560;y+=62,i++){ g.fillStyle="#0c1820"; g.strokeStyle="#1d4458"; g.lineWidth=2; rr(120,y,W-240,44,5); g.fill(); g.stroke();
        for(let p=0;p<24;p++){ const x=140+p*31; g.fillStyle="#050b10"; g.fillRect(x,y+12,22,16); g.fillStyle=r()<.8?"#58ffa0":"#ffc14a"; g.fillRect(x+3,y+31,5,3); g.fillStyle=r()<.5?"#39d6ff":"#0d2a38"; g.fillRect(x+13,y+31,5,3); }
        g.fillStyle="rgba(120,220,255,.7)"; g.font=`600 12px ${F_MONO}`; g.fillText(`SPINE-0${i+1} · 400G`,128,y+10); }
      const cols=["#39d6ff","#ffc14a","#ff5a8a","#58ffa0","#b48cff"]; g.lineWidth=3.5;
      for(let c=0;c<26;c++){ const x1=151+Math.floor(R(0,24))*31,y1=150+Math.floor(R(0,7))*62,x2=151+Math.floor(R(0,24))*31,y2=150+Math.floor(R(0,7))*62,sag=R(40,140); g.strokeStyle=cols[c%cols.length]; g.globalAlpha=.75; g.beginPath(); g.moveTo(x1,y1+20); g.bezierCurveTo(x1,y1+20+sag,x2,y2+20+sag,x2,y2+20); g.stroke(); }
      g.globalAlpha=1; g.fillStyle="#08121a"; g.strokeStyle="#1d4458"; rr(300,610,W-600,150,8); g.fill(); g.stroke(); g.fillStyle="rgba(120,220,255,.8)"; g.font=`600 15px ${F_MONO}`; ["FABRIC · HEALTHY","LINKS 1,536 / 1,536","LATENCY 0.8 µs"].forEach((t,i)=>g.fillText(t,322,646+i*30)); }
    else if(v===2){ // cooling loop
      rack(22,96,66,H-210); rack(W-88,96,66,H-210);
      const pipe=(x1,y1,x2,y2,w)=>{ const gr=x1===x2?g.createLinearGradient(x1-w/2,0,x1+w/2,0):g.createLinearGradient(0,y1-w/2,0,y1+w/2); gr.addColorStop(0,"#0d2633"); gr.addColorStop(.45,"#5fb8d8"); gr.addColorStop(.6,"#bfeaff"); gr.addColorStop(1,"#0b1e28"); g.strokeStyle=gr; g.lineWidth=w; g.lineCap="butt"; g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); };
      [200,330,690,820].forEach(x=>pipe(x,96,x,800,46)); [250,560].forEach(y=>pipe(120,y,W-120,y,40));
      g.fillStyle="#0a1822"; rr(420,330,184,210,14); g.fill(); g.strokeStyle="#39d6ff"; g.lineWidth=3; rr(420,330,184,210,14); g.stroke(); g.lineWidth=2; for(let y=350;y<525;y+=12){ g.beginPath(); g.moveTo(436,y); g.lineTo(588,y); g.stroke(); }
      [[200,250],[690,560],[820,250]].forEach(([x,y])=>{ g.fillStyle="#c03030"; g.beginPath(); g.arc(x,y,22,0,7); g.fill(); g.strokeStyle="#ffd0d0"; g.lineWidth=3; g.beginPath(); g.moveTo(x-14,y); g.lineTo(x+14,y); g.moveTo(x,y-14); g.lineTo(x,y+14); g.stroke(); });
      g.fillStyle="#061018"; g.beginPath(); g.arc(512,700,58,0,7); g.fill(); g.strokeStyle="#39d6ff"; g.lineWidth=4; g.beginPath(); g.arc(512,700,58,Math.PI*.8,Math.PI*2.2); g.stroke(); g.strokeStyle="#ffc14a"; g.lineWidth=4; g.beginPath(); g.moveTo(512,700); g.lineTo(512+Math.cos(-.6)*44,700+Math.sin(-.6)*44); g.stroke();
      g.fillStyle="rgba(120,220,255,.8)"; g.font=`600 17px ${F_MONO}`; g.fillText("COOLANT LOOP B · 18°C",40,40); g.fillText("FLOW 2,400 L/MIN",W-260,40); }
    else { // operator console with three screens
      rack(22,96,66,H-210); rack(W-88,96,66,H-210);
      [[120,150],[400,120],[680,150]].forEach(([x,y],i)=>{ g.fillStyle="#061018"; g.strokeStyle="#1d4458"; g.lineWidth=3; rr(x,y,240,170,8); g.fill(); g.stroke(); glow("#39d6ff",10); g.strokeStyle=["#39d6ff","#58ffa0","#ffc14a"][i]; g.lineWidth=2.5; g.beginPath();
        if(i===0){ for(let t=0;t<=1;t+=.02){ const yy=y+150-120*Math.exp(-t*3.2)-R(0,6)*(1-t); t?g.lineTo(x+15+t*210,yy):g.moveTo(x+15,yy); } g.stroke(); }
        else if(i===1){ g.stroke(); noGlow(); for(let b=0;b<14;b++){ const hh=R(30,130); g.fillStyle="rgba(88,255,160,.75)"; g.fillRect(x+18+b*15,y+155-hh,10,hh); } }
        else { for(let t=0;t<=1;t+=.02){ const yy=y+85+40*Math.sin(t*12)*Math.exp(-t*2); t?g.lineTo(x+15+t*210,yy):g.moveTo(x+15,yy); } g.stroke(); }
        noGlow(); g.fillStyle="rgba(170,230,255,.75)"; g.font=`600 12px ${F_MONO}`; g.fillText(["TRAINING LOSS","TOKENS / SEC","EVAL DRIFT"][i],x+12,y+18); });
      glow("#39d6ff",18); g.strokeStyle="#39d6ff"; g.lineWidth=3; [58,H-84].forEach(y=>{ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); }); noGlow();
      g.fillStyle="#0b1720"; g.beginPath(); g.moveTo(90,600); g.lineTo(W-90,600); g.lineTo(W-40,760); g.lineTo(40,760); g.closePath(); g.fill(); g.strokeStyle="#1d4458"; g.lineWidth=2; g.stroke();
      for(let i=0;i<3;i++){ g.fillStyle="#122633"; rr(200+i*230,640,170,46,6); g.fill(); for(let k2=0;k2<36;k2++){ g.fillStyle="rgba(120,220,255,.35)"; g.fillRect(208+i*230+(k2%12)*13,648+Math.floor(k2/12)*12,9,8); } }
      g.fillStyle="rgba(120,220,255,.75)"; g.font=`600 17px ${F_MONO}`; g.fillText("OPS DESK  ·  ON CALL",40,40); }
    if(v!==3){ glow("#39d6ff",18); g.strokeStyle="#39d6ff"; g.lineWidth=3; [58,H-84].forEach(y=>{ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); }); noGlow(); } }
  else if(k==="sf"){ let b=g.createLinearGradient(0,0,0,H); b.addColorStop(0,"#15122a"); b.addColorStop(.5,"#231f40"); b.addColorStop(1,"#12101f"); g.fillStyle=b; g.fillRect(0,0,W,H);
    g.strokeStyle="rgba(0,0,0,.45)"; g.lineWidth=3; for(let x=0;x<W;x+=128){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,H); g.stroke(); } [120,620].forEach(y=>{ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); });
    g.fillStyle="rgba(190,180,255,.25)"; for(let x=14;x<W;x+=128) for(let y=20;y<H;y+=50){ g.beginPath(); g.arc(x,y,2,0,7); g.fill(); }
    if(v===1){ // engine bay with reactor
      const cx=512,cy=380; g.fillStyle="#0b0918"; g.beginPath(); g.arc(cx,cy,230,0,7); g.fill(); g.strokeStyle="#4b3f8a"; g.lineWidth=14; g.beginPath(); g.arc(cx,cy,230,0,7); g.stroke();
      for(let i=0;i<12;i++){ const a=i*Math.PI/6; g.fillStyle="#2a2350"; g.save(); g.translate(cx+Math.cos(a)*230,cy+Math.sin(a)*230); g.rotate(a); g.fillRect(-10,-22,20,44); g.restore(); }
      const core=g.createRadialGradient(cx,cy,10,cx,cy,170); core.addColorStop(0,"#ffffff"); core.addColorStop(.18,"#b8f4ff"); core.addColorStop(.45,"#7a5cff"); core.addColorStop(.8,"rgba(60,30,160,.5)"); core.addColorStop(1,"rgba(20,10,60,0)"); g.fillStyle=core; g.beginPath(); g.arc(cx,cy,190,0,7); g.fill();
      glow("#9fe8ff",20); g.strokeStyle="rgba(190,240,255,.85)"; g.lineWidth=3; [70,110,150].forEach((q,i)=>{ g.beginPath(); g.ellipse(cx,cy,q,q*.35,i*1.05,0,7); g.stroke(); }); noGlow();
      [[60,180],[60,560],[W-60,180],[W-60,560]].forEach(([x,y])=>{ g.strokeStyle="#3b3270"; g.lineWidth=26; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(cx+(x<cx?-250:250),cy,cx+(x<cx?-232:232),cy+(y<cy?-60:60)); g.stroke(); });
      for(let x=0;x<W;x+=40){ g.fillStyle=(x/40)%2?"#ffcf3a":"#1a1426"; g.beginPath(); g.moveTo(x,660); g.lineTo(x+40,660); g.lineTo(x+20,690); g.lineTo(x-20,690); g.fill(); }
      g.fillStyle="rgba(210,200,255,.75)"; g.font=`700 16px ${F_ORB}`; g.fillText("REACTOR CORE · 98%",40,60); g.fillText("ENGINEERING",W-220,60); }
    else if(v===2){ // airlock
      g.fillStyle="#1c1834"; rr(292,150,440,520,40); g.fill(); g.strokeStyle="#6f5fc0"; g.lineWidth=10; rr(292,150,440,520,40); g.stroke();
      g.fillStyle="#2a2450"; g.fillRect(330,190,180,440); g.fillRect(514,190,180,440); g.strokeStyle="#120f22"; g.lineWidth=6; g.beginPath(); g.moveTo(512,190); g.lineTo(512,630); g.stroke();
      for(let y=200;y<630;y+=36){ g.fillStyle=(y/36)%2?"#ffcf3a":"#221b3a"; g.fillRect(330,y,24,18); g.fillRect(670,y,24,18); }
      open(()=>{ g.arc(420,300,46,0,7); g.moveTo(650,300); g.arc(604,300,46,0,7); }); g.strokeStyle="#8a7ad8"; g.lineWidth=7; [420,604].forEach(x=>{ g.beginPath(); g.arc(x,300,48,0,7); g.stroke(); });
      g.fillStyle="#0e0b1c"; rr(770,340,110,170,10); g.fill(); [[790,370,"#ff5a5a"],[790,410,"#58ffa0"],[790,450,"#ffc14a"]].forEach(([x,y,c])=>{ glow(c,10); g.fillStyle=c; g.beginPath(); g.arc(x,y,7,0,7); g.fill(); noGlow(); g.fillStyle="rgba(210,200,255,.7)"; g.font=`600 12px ${F_ORB}`; g.fillText(["SEAL","PRESS","CYCLE"][(y-370)/40],806,y+4); });
      g.fillStyle="rgba(210,200,255,.8)"; g.font=`700 22px ${F_ORB}`; g.fillText("AIRLOCK 3",420,130); }
    else { // star-map console with a narrow viewport
      open(()=>{ rr(W-230,170,150,470,40); }); glow("#a98bff",16); g.strokeStyle="#6f5fc0"; g.lineWidth=10; rr(W-230,170,150,470,40); g.stroke(); noGlow();
      const cx=380,cy=330; const hg=g.createRadialGradient(cx,cy,10,cx,cy,230); hg.addColorStop(0,"rgba(150,120,255,.35)"); hg.addColorStop(1,"rgba(60,40,140,0)"); g.fillStyle=hg; g.beginPath(); g.arc(cx,cy,230,0,7); g.fill();
      for(let i=0;i<900;i++){ const arm=i%3,t=r(),a=arm*2.094+t*5.2+R(-.25,.25),rad=10+t*200; g.fillStyle=`rgba(${200+r()*55|0},${190+r()*50|0},255,${.4+r()*.5})`; g.fillRect(cx+Math.cos(a)*rad,cy+Math.sin(a)*rad*.62,1.6,1.6); }
      glow("#ffd27a",14); g.fillStyle="#ffd27a"; g.beginPath(); g.arc(cx+70,cy-40,6,0,7); g.fill(); noGlow(); g.strokeStyle="rgba(255,210,122,.7)"; g.lineWidth=1.5; g.setLineDash([5,5]); g.beginPath(); g.moveTo(cx+70,cy-40); g.quadraticCurveTo(cx+160,cy-120,cx+210,cy-60); g.stroke(); g.setLineDash([]);
      g.fillStyle="#1a1530"; g.beginPath(); g.moveTo(120,600); g.lineTo(640,600); g.lineTo(680,700); g.lineTo(80,700); g.closePath(); g.fill(); for(let i=0;i<22;i++){ g.fillStyle=["#ff5a8a","#58ffa0","#7ac8ff","#ffc14a"][i%4]; g.globalAlpha=.85; g.fillRect(150+i*21,625,12,8); g.fillRect(150+i*21,650,12,8); } g.globalAlpha=1;
      g.fillStyle="rgba(210,200,255,.75)"; g.font=`700 16px ${F_ORB}`; g.fillText("NAVIGATION · COURSE PLOTTED",40,60); }
    glow("#b594ff",18); g.fillStyle="#c9b4ff"; g.fillRect(0,96,W,7); g.fillRect(0,650,W,7); noGlow(); }
  else if(k==="sci"){ let b=g.createLinearGradient(0,0,0,H); b.addColorStop(0,"#33241a"); b.addColorStop(1,"#1c130c"); g.fillStyle=b; g.fillRect(0,0,W,H);
    g.strokeStyle="rgba(0,0,0,.35)"; g.lineWidth=3; for(let x=0;x<W;x+=102){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,H); g.stroke(); } g.fillStyle="#170f09"; g.fillRect(0,650,W,H-650); g.fillStyle="#c9a24a"; g.fillRect(0,644,W,5); g.fillRect(0,84,W,4);
    const brass="#c9a24a";
    if(v===1){ // instrument cabinet and orrery painting
      g.fillStyle="#2a1a10"; g.fillRect(80,160,380,480); g.strokeStyle="#5a3a20"; g.lineWidth=10; g.strokeRect(80,160,380,480); [280,400,520].forEach(y=>{ g.fillStyle="#5a3a20"; g.fillRect(85,y,370,8); });
      g.fillStyle="#2f5a7a"; g.beginPath(); g.arc(170,235,38,0,7); g.fill(); g.strokeStyle=brass; g.lineWidth=4; g.beginPath(); g.arc(170,235,44,Math.PI*.9,Math.PI*2.1); g.stroke(); g.fillStyle=brass; g.fillRect(166,278,8,2);
      g.strokeStyle=brass; g.lineWidth=3; g.beginPath(); g.arc(340,245,34,0,7); g.stroke(); g.beginPath(); g.ellipse(340,245,34,12,.4,0,7); g.stroke(); g.beginPath(); g.ellipse(340,245,12,34,.4,0,7); g.stroke();
      g.beginPath(); g.moveTo(130,390); g.arc(180,390,50,Math.PI,Math.PI*1.5); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(130,390); g.lineTo(200,345); g.stroke();
      g.beginPath(); g.arc(360,350,40,0,7); g.stroke(); for(let a=0;a<24;a++){ g.beginPath(); g.moveTo(360+Math.cos(a*.26)*33,350+Math.sin(a*.26)*33); g.lineTo(360+Math.cos(a*.26)*40,350+Math.sin(a*.26)*40); g.stroke(); }
      g.fillStyle="#6b4a2a"; [[120,470],[250,480],[360,470]].forEach(([x,y],i)=>{ g.fillRect(x,y,80,40-i*6); }); g.fillStyle="#b88a4a"; g.fillRect(150,590,240,20);
      g.fillStyle="#1a1209"; g.fillRect(560,170,380,440); g.strokeStyle=brass; g.lineWidth=12; g.strokeRect(560,170,380,440); g.fillStyle="#efe0bd"; g.fillRect(580,190,340,400);
      const ox=750,oy=390; g.strokeStyle="rgba(90,60,30,.6)"; g.lineWidth=1.5; [40,75,110,150].forEach(q=>{ g.beginPath(); g.ellipse(ox,oy,q,q*.45,0,0,7); g.stroke(); });
      g.fillStyle="#d79a2a"; g.beginPath(); g.arc(ox,oy,16,0,7); g.fill(); [[40,.5,"#7a6a5a",5],[75,2.2,"#c27a3a",7],[110,4,"#3a6aa0",8],[150,5.6,"#b04a2a",6]].forEach(([q,a,c,s])=>{ g.fillStyle=c; g.beginPath(); g.arc(ox+Math.cos(a)*q,oy+Math.sin(a)*q*.45,s,0,7); g.fill(); });
      g.fillStyle="#5a3a1a"; g.font=`italic 600 20px ${F_DISPLAY}`; g.fillText("Systema Solare",680,560); }
    else if(v===2){ // bookshelves and a desk with a lamp
      for(let s=0;s<4;s++){ const y=170+s*115; g.fillStyle="#2a1a10"; g.fillRect(70,y,880,105); let x=80; while(x<930){ const w=R(12,26),h=R(62,96); g.fillStyle=`hsl(${R(0,360)},${R(25,50)}%,${R(22,38)}%)`; g.fillRect(x,y+100-h,w,h); g.fillStyle="rgba(201,162,74,.6)"; g.fillRect(x+2,y+100-h+8,w-4,2); x+=w+R(1,4); } g.fillStyle="#5a3a20"; g.fillRect(70,y+100,880,10); }
      g.strokeStyle="#5a3a20"; g.lineWidth=12; g.strokeRect(64,164,892,470);
      g.fillStyle="#3a2414"; g.fillRect(560,560,330,40); g.fillRect(575,600,16,48); g.fillRect(860,600,16,48);
      const lg=g.createRadialGradient(660,520,10,660,560,190); lg.addColorStop(0,"rgba(255,230,160,.55)"); lg.addColorStop(1,"rgba(255,230,160,0)"); g.fillStyle=lg; g.fillRect(470,380,380,260);
      g.fillStyle="#1f5a3a"; g.beginPath(); g.moveTo(610,495); g.lineTo(710,495); g.lineTo(690,470); g.lineTo(630,470); g.closePath(); g.fill(); g.fillStyle=brass; g.fillRect(656,495,8,62); g.fillRect(630,555,60,6);
      g.fillStyle="#efe0bd"; g.beginPath(); g.moveTo(740,550); g.lineTo(800,540); g.lineTo(860,550); g.lineTo(860,560); g.lineTo(740,560); g.closePath(); g.fill(); }
    else { // second arched window and a planisphere
      const wx=600; open(()=>{ g.moveTo(wx,560); g.lineTo(wx,280); g.arc(wx+150,280,150,Math.PI,0); g.lineTo(wx+300,560); g.closePath(); });
      g.strokeStyle=brass; g.lineWidth=10; g.beginPath(); g.moveTo(wx,560); g.lineTo(wx,280); g.arc(wx+150,280,150,Math.PI,0); g.lineTo(wx+300,560); g.closePath(); g.stroke(); g.lineWidth=4; g.beginPath(); g.moveTo(wx+150,130); g.lineTo(wx+150,560); g.moveTo(wx,380); g.lineTo(wx+300,380); g.moveTo(wx,470); g.lineTo(wx+300,470); g.stroke();
      g.fillStyle="#2a1a10"; g.fillRect(wx-20,560,340,22);
      const cx=250,cy=360; g.fillStyle="#1a2440"; g.beginPath(); g.arc(cx,cy,150,0,7); g.fill(); g.strokeStyle=brass; g.lineWidth=8; g.beginPath(); g.arc(cx,cy,150,0,7); g.stroke();
      g.fillStyle="#e7d6a8"; g.beginPath(); g.arc(cx,cy,150,0,7); g.arc(cx,cy-20,108,0,7,true); g.fill("evenodd"); for(let i=0;i<120;i++){ const a=r()*7,q=r()*100; g.fillStyle="rgba(255,245,220,.9)"; g.fillRect(cx+Math.cos(a)*q,cy-20+Math.sin(a)*q,1.8,1.8); }
      g.fillStyle="#5a3a1a"; g.font=`600 13px ${F_DISPLAY}`; ["JAN","APR","JUL","OCT"].forEach((t,i)=>{ const a=i*Math.PI/2-Math.PI/2; g.fillText(t,cx+Math.cos(a)*132-12,cy+Math.sin(a)*132+5); });
      g.fillStyle="#3a2414"; g.fillRect(140,560,230,26); g.fillStyle="#efe0bd"; g.fillRect(180,548,70,12); g.fillStyle="#1b1b1b"; g.beginPath(); g.moveTo(290,560); g.lineTo(330,520); g.lineTo(334,524); g.lineTo(296,560); g.fill(); } }
  else { g.fillStyle="#1d2c35"; g.fillRect(0,0,W,H); const wood="#141f26",brass="#c9a24a";
    const windows=(x0,x1,y0,y1,n)=>{ open(()=>{ g.rect(x0,y0,x1-x0,y1-y0); }); g.strokeStyle="#0d181e"; g.lineWidth=14; g.strokeRect(x0,y0,x1-x0,y1-y0); g.lineWidth=10; for(let i=1;i<n;i++){ const x=x0+(x1-x0)*i/n; g.beginPath(); g.moveTo(x,y0); g.lineTo(x,y1); g.stroke(); } };
    const console_=()=>{ g.fillStyle=wood; g.fillRect(0,520,W,190); g.fillStyle=brass; g.fillRect(0,516,W,4); g.fillStyle="#0e161b"; g.fillRect(0,710,W,H-710); };
    if(v===1){ windows(30,W-30,150,470,4); console_();
      const cx=512,cy=640; g.strokeStyle="#6b4424"; g.lineWidth=16; g.beginPath(); g.arc(cx,cy,92,0,7); g.stroke(); g.lineWidth=11; for(let i=0;i<8;i++){ const a=i*Math.PI/4; g.beginPath(); g.moveTo(cx+Math.cos(a)*20,cy+Math.sin(a)*20); g.lineTo(cx+Math.cos(a)*128,cy+Math.sin(a)*128); g.stroke(); }
      g.fillStyle=brass; g.beginPath(); g.arc(cx,cy,24,0,7); g.fill(); g.fillStyle="#8a5a2a"; for(let i=0;i<8;i++){ const a=i*Math.PI/4; g.beginPath(); g.arc(cx+Math.cos(a)*128,cy+Math.sin(a)*128,9,0,7); g.fill(); } }
    else if(v===2){ console_(); // chart room
      g.fillStyle="#e8d6a8"; g.fillRect(120,140,560,340); g.strokeStyle="#5a3a1a"; g.lineWidth=10; g.strokeRect(120,140,560,340);
      g.fillStyle="#cdb98a"; g.beginPath(); g.moveTo(130,300); for(let x=130;x<=430;x+=12) g.lineTo(x,300-50*Math.sin(x*.02)-R(0,22)); g.lineTo(430,470); g.lineTo(130,470); g.closePath(); g.fill(); g.strokeStyle="#7a5a2a"; g.lineWidth=2; g.stroke();
      g.strokeStyle="rgba(120,80,40,.45)"; g.lineWidth=1; for(let a=0;a<16;a++){ g.beginPath(); g.moveTo(520,300); g.lineTo(520+Math.cos(a*Math.PI/8)*300,300+Math.sin(a*Math.PI/8)*300); g.stroke(); }
      g.fillStyle="#7a2a1a"; for(let a=0;a<4;a++){ g.beginPath(); g.moveTo(520,300); g.lineTo(520+Math.cos(a*Math.PI/2+.2)*14,300+Math.sin(a*Math.PI/2+.2)*14); g.lineTo(520+Math.cos(a*Math.PI/2)*70,300+Math.sin(a*Math.PI/2)*70); g.lineTo(520+Math.cos(a*Math.PI/2-.2)*14,300+Math.sin(a*Math.PI/2-.2)*14); g.fill(); }
      g.fillStyle="#5a3a1a"; g.font=`italic 600 22px ${F_DISPLAY}`; g.fillText("Bristol Channel",440,190); g.setLineDash([6,6]); g.strokeStyle="#7a2a1a"; g.lineWidth=2; g.beginPath(); g.moveTo(300,420); g.lineTo(620,250); g.stroke(); g.setLineDash([]);
      [[810,250,"BAROMETER"],[810,420,"SHIP'S CLOCK"]].forEach(([x,y,t],i)=>{ g.fillStyle="#0b1216"; g.beginPath(); g.arc(x,y,62,0,7); g.fill(); g.strokeStyle=brass; g.lineWidth=7; g.stroke(); g.lineWidth=1.5; for(let a=0;a<12;a++){ g.beginPath(); g.moveTo(x+Math.cos(a*.524)*48,y+Math.sin(a*.524)*48); g.lineTo(x+Math.cos(a*.524)*56,y+Math.sin(a*.524)*56); g.stroke(); } g.strokeStyle=i?"#e8e0c8":"#ff7a5a"; g.lineWidth=3; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(4.2+i)*44,y+Math.sin(4.2+i)*44); g.stroke(); if(i){ g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(5.6)*30,y+Math.sin(5.6)*30); g.stroke(); } g.fillStyle="rgba(190,230,220,.75)"; g.font=`700 12px ${F_MONO}`; g.fillText(t,x-44,y+86); }); }
    else { console_(); // radio room and telegraph, with a porthole
      g.fillStyle="#2a2014"; rr(80,170,420,300,10); g.fill(); g.strokeStyle="#5a4428"; g.lineWidth=6; rr(80,170,420,300,10); g.stroke();
      glow("#ffb347",14); g.fillStyle="#3a2208"; g.fillRect(110,200,360,70); g.fillStyle="#ffb347"; g.font=`700 30px ${F_MONO}`; g.fillText("2182 kHz",170,248); noGlow();
      g.strokeStyle="rgba(255,179,71,.6)"; g.lineWidth=1.5; for(let x=120;x<460;x+=8){ g.beginPath(); g.moveTo(x,262); g.lineTo(x,(x/8)%5?266:270); g.stroke(); }
      [[150,350],[250,350],[350,350],[430,400]].forEach(([x,y])=>{ g.fillStyle="#1a140c"; g.beginPath(); g.arc(x,y,30,0,7); g.fill(); g.strokeStyle="#c9b07a"; g.lineWidth=4; g.stroke(); g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(R(3.5,6))*22,y+Math.sin(R(3.5,6))*22); g.stroke(); });
      g.strokeStyle="#5a4428"; g.lineWidth=5; g.beginPath(); g.moveTo(140,420); g.quadraticCurveTo(200,500,260,440); g.stroke();
      const tx=700,ty=330; g.fillStyle="#0b1216"; g.beginPath(); g.arc(tx,ty,120,0,7); g.fill(); g.strokeStyle=brass; g.lineWidth=12; g.stroke();
      const lbl=["FULL","HALF","SLOW","STOP","SLOW","HALF","FULL"]; lbl.forEach((t,i)=>{ const a=Math.PI*(1.1+i*.8/6)+0; const x=tx+Math.cos(Math.PI+i*Math.PI/6)*82,y=ty+Math.sin(Math.PI+i*Math.PI/6)*82; g.fillStyle=i<3?"#ff7a5a":i===3?"#e8e0c8":"#57ff9a"; g.font=`700 13px ${F_MONO}`; g.save(); g.translate(x,y); g.fillText(t,-16,5); g.restore(); });
      g.strokeStyle=brass; g.lineWidth=6; g.beginPath(); g.moveTo(tx,ty); g.lineTo(tx+Math.cos(Math.PI*1.33)*96,ty+Math.sin(Math.PI*1.33)*96); g.stroke(); g.fillStyle=brass; g.beginPath(); g.arc(tx,ty,14,0,7); g.fill();
      g.fillStyle="rgba(190,230,220,.8)"; g.font=`700 13px ${F_MONO}`; g.fillText("ENGINE ORDER",tx-48,ty+150);
      open(()=>{ g.arc(900,250,52,0,7); }); g.strokeStyle=brass; g.lineWidth=12; g.beginPath(); g.arc(900,250,56,0,7); g.stroke(); for(let a=0;a<8;a++){ g.fillStyle="#8a6a2a"; g.beginPath(); g.arc(900+Math.cos(a*.785)*66,250+Math.sin(a*.785)*66,4,0,7); g.fill(); } }
    g.font=`700 14px ${F_MONO}`; ["BUILD","TEST","DEPLOY","MONITOR"].forEach((t,i)=>{ if(v===2) return; [W-190].forEach(x=>{ g.fillStyle="rgba(190,230,220,.8)"; g.fillText(t,x+22,60+i*20); glow("#57ff9a",8); g.fillStyle="#57ff9a"; g.beginPath(); g.arc(x+8,55+i*20,5,0,7); g.fill(); noGlow(); }); }); } }

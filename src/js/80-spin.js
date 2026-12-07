/* v64: wheel-of-fortune spin in every room. Flick the rotunda and it keeps turning, coasts down like a wheel,
   then settles on the nearest bookcase. Touch to catch it. Same feel as the galaxy. */
const SPIN={v:0,vel:0,ly:0,lt:0,track:false,settle:null};
canvasEl.addEventListener("pointerdown",e=>{ if(!has3D) return; SPIN.track=false; SPIN.vel=0; SPIN.ly=view.yaw; SPIN.lt=performance.now();
  if(Math.abs(SPIN.v)>.25||SPIN.settle!==null){ SPIN.v=0; SPIN.settle=null; if(drag) drag.moved=true; } });
canvasEl.addEventListener("pointermove",e=>{ if(!drag||drag.id!==e.pointerId||!drag.moved||cam.mode!=="hub"||ZOOM.pts.size>1) return;
  const now=performance.now(),dts=Math.max(.008,(now-SPIN.lt)/1000),dy=angleDiff(SPIN.ly,view.yaw); SPIN.vel+=(dy/dts-SPIN.vel)*.5; SPIN.ly=view.yaw; SPIN.lt=now; SPIN.track=true; });
canvasEl.addEventListener("pointerup",e=>{ if(!SPIN.track||reduceMotion||cam.mode!=="hub"||ZOOM.pts.size>0) { SPIN.track=false; return; } SPIN.track=false;
  const gap=performance.now()-SPIN.lt,fade=Math.exp(-Math.max(0,gap-40)/110),v=Math.max(-6,Math.min(6,SPIN.vel*1.25*fade));
  if(gap<300&&Math.abs(v)>.6){ SPIN.v=v; PERF.lastIn=performance.now(); } });
{ const _u=update; update=function(dt){ _u(dt);
  if((SPIN.v||SPIN.settle!==null)&&(cam.mode!=="hub"||cam.moving||bookState!=="walk"||drag)){ SPIN.v=0; SPIN.settle=null; }
  if(SPIN.v){ const g0=currentGenre(); view.yaw+=SPIN.v*dt; const dv=(.1+.22*Math.abs(SPIN.v))*dt; SPIN.v=Math.abs(SPIN.v)<=dv?0:SPIN.v-Math.sign(SPIN.v)*dv;
    if(Math.abs(SPIN.v)<.45){ SPIN.v=0; SPIN.settle=GENRE_YAW[currentGenre()]; } if(currentGenre()!==g0) renderDock(); PERF.lastIn=performance.now(); }
  else if(SPIN.settle!==null){ const d=angleDiff(view.yaw,SPIN.settle); view.yaw+=d*Math.min(1,dt*3.2); PERF.lastIn=performance.now();
    if(Math.abs(d)<.002){ view.yaw=SPIN.settle; SPIN.settle=null; renderDock(); } } }; }


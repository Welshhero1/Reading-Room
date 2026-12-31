async function start(){
  saveList(); updateBrand(); initNotebooks(); initAdditions(); initHidden(); normaliseFresh(); computeDay(); renderDayChip(); renderMoodPanel(); renderLib(); initLibrarian(); initEnhanceUI(); initSync(); holoUI(); worldsUI(); talkUI(); voiceUI(); helpUI(); addUI(); phoneUI(); try{ zoomUI(); }catch(e){} musicUI(); screenUI(); gamesUI(); try{ roomStrip(); }catch(e){} try{ moreMenu(); }catch(e){ console.warn('more',e); } try{ constUI(); }catch(e){ console.warn('const',e); } try{ npUI(); }catch(e){} progressUI(); soundUI(); setTimeout(()=>{ try{ voiceRender(); }catch(e){} },11000);
  if(!has3D){ document.getElementById("loading").classList.add("done"); document.getElementById("nogl").hidden=false; document.getElementById("dpad").style.display="none"; dock.style.display="none"; keptSettle(); return; }
  try{ await Promise.race([Promise.all([`600 40px "Cormorant Garamond"`,`700 16px Figtree`,`600 16px "JetBrains Mono"`,`700 16px Orbitron`].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,window.__arriving?700:2500))]); }catch(e){} dvP(65);
  try{
    try{ if(DIM!=="books") planWithDecor(); }catch(e){} buildScene(); LAZY.on=false; enhanceScene(); try{ stationsInit(); }catch(e){ console.warn(e); } try{ holoBuild(); }catch(e){ console.warn('holo',e); } try{ worldsBuild(); }catch(e){ console.warn('worlds',e); } try{ wlBuild(); }catch(e){ console.warn('wl',e); } try{ rwPost(); }catch(e){ console.warn('rw',e); } try{ atmoBuild(); }catch(e){ console.warn('atmo',e); } try{ doorsBuild(); doorsUI(); doorArrive(); }catch(e){ console.warn('doors',e); } try{ stageBuild(); renderer.domElement.addEventListener('webglcontextrestored',()=>location.reload()); }catch(e){ console.warn('stage',e); } try{ centreBuild(); }catch(e){ console.warn('centre',e); } camera.position.copy(hubPos(0)); refreshRibbons(); resize(); syncNotebooks3D(); initDayNight(); if(MAGIC.on) buildMagic(); applyMagic(); window.addEventListener("resize",resize); renderDock();
    requestAnimationFrame(t=>{ last=t; loop(t); });
  }catch(err){ console.error(err); has3D=false; document.getElementById("nogl").hidden=false; document.getElementById("dpad").style.display="none"; dock.style.display="none"; }
  document.getElementById("loading").classList.add("done");
  initRefresh();
}
start();

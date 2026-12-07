
/* =====================================================================
   The Games Room (16 Nov 2026): the fourth room of the Rotunda. It rides
   on the Screening Room's code (b.screen) and swaps in game boxes, player
   reviews weighted 70/30 over critics, PC and PS5 stores, and the Curator
   as a games guide. Switching rooms reloads.
   ===================================================================== */
ROOMS.games={name:"The Games Room",icon:"🎮",guide:"Games guide",gIcon:"🎮"};
const GAME_SUB={ai:"STRATEGY · SIMULATION · SYSTEMS",sf:"STORIES AND WORLDS TO GET LOST IN",sci:"COSY, PUZZLE AND SHORT-EVENING GAMES",lead:"NEW WAYS TO PLAY"};
const GSVC={"Steam":"https://store.steampowered.com/search/?term=","Game Pass":"https://www.xbox.com/en-GB/search?q=","PC Game Pass":"https://www.xbox.com/en-GB/search?q=","Epic":"https://store.epicgames.com/en-GB/browse?q=","Epic Games Store":"https://store.epicgames.com/en-GB/browse?q=","GOG":"https://www.gog.com/en/games?query="};
const PSPLUS_URL="https://www.playstation.com/en-gb/ps-plus/games/";
const steamUrl=b=>"https://store.steampowered.com/search/?term="+encodeURIComponent(b.store||b.t);
const psUrl=b=>"https://store.playstation.com/en-gb/search/"+encodeURIComponent(b.psstore||b.t);
const pfOrder=a=>(a||[]).map(String).sort((x,y)=>(/^PS5/i.test(y)?1:0)-(/^PS5/i.test(x)?1:0));
function gameSvcChips(b){ const on=Array.isArray(b.on)?b.on.filter(Boolean):[];
  if(!on.length) return `<p class="svc-line">On your services: <span class="svc-none">not listed, so check the stores below</span></p>`;
  return `<p class="svc-line">On your services:</p><div class="svc-chips">`+on.map(n=>{ const q=b.psstore||b.store||b.t;
    if(/^PS Plus/i.test(n)) return `<a class="svc-chip" href="${esc(PSPLUS_URL)}" target="_blank" rel="noopener noreferrer">${esc(n)} ↗</a>`;
    const u=GSVC[n]; return u?`<a class="svc-chip" href="${esc(u+encodeURIComponent(q))}" target="_blank" rel="noopener noreferrer">${esc(n)} ↗</a>`:`<span class="svc-chip plain">${esc(n)}</span>`; }).join("")+`</div>`; }

const GAMES_PREAMBLE=`IMPORTANT, THIS OVERRIDES EVERYTHING BELOW WHERE THEY DIFFER: the room is now the GAMES ROOM, part of the Rotunda. The shelves hold computer and console games, not films or books. The four sections are Strategy & systems (key ai), Story worlds (key sf), Unwind & puzzle (key sci) and New forms (key lead: live-service platforms, creator worlds, co-op and social games, cloud and subscription play, and other new ways people play). You are the Curator in games-guide mode: a warm, well-informed games guide. Wherever the instructions below say film, series, title, viewer, watching or Film guide, read game, player, playing and Games guide.
Weighting: lead with what players think (player reviews such as Steam's percentage positive), then critics (OpenCritic or Metacritic). "Our score" weights players 70% and critics 30%. When they disagree, say so and lean to the players unless asked for the critics' view.
Be practical: how much time a game asks, the learning curve, whether it suits short evenings, and whether it has co-op to play with family. The player plays mainly on PS5: assume PS5 when advising (the DualSense controller, PS Plus, trophies, the PlayStation Store), and mention PC only when a game is PC-only. Explain gaming trends when it helps.
Accuracy rules: never invent scores, play hours, prices, platforms, release dates or which subscription a game is on; use the details listed below and say "I'm not certain" when unsure. No spoilers beyond the premise unless asked. Name a service for a game only if it is listed for that game below ("on"); otherwise point to the store buttons.

`;
const GAME_ANGLES=["why players love it, or why they split on it, compared with what critics said","what you actually do minute to minute, and how it feels to play","depth and mastery: what opens up after the first few hours","how much time it asks, and whether it suits short evenings or long sessions","where to start: difficulty, mode or first goals, and what to ignore at first","whether it works with others: co-op, family play or online, and on which platform it plays best","the trend it represents in how people play now"];

if(DIM==="games"){
  LIB_STARTERS.length=0; LIB_STARTERS.push("Something for a short evening","A game players love more than critics","A co-op game to play with the family","Something deep I can sink weeks into","What's new in how people play?","How do I get around the room?");
  try{ ADD_KINDS.book="Game"; }catch(e){}
  rowName=function(g,key){ return key==="links"?"Channels, podcasts & guides":"New & upcoming"; };
  rowBtn=function(g,key){ return key==="links"?["📺","Links"]:["🆕","New"]; };
  signTexture=function(w){ const W0=WINGS[w]; return canvasTex(1024,230,(g,W,H)=>{ const gr=g.createLinearGradient(0,0,W,0); gr.addColorStop(0,"#0a0c10"); gr.addColorStop(.5,"#161a24"); gr.addColorStop(1,"#0a0c10"); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.strokeStyle=W0.color; g.lineWidth=3; g.strokeRect(14,14,W-28,H-28); g.globalAlpha=.25; for(let x=30;x<W-30;x+=22){ g.fillStyle=W0.color; g.fillRect(x,22,10,4); g.fillRect(x,H-26,10,4); } g.globalAlpha=1;
    g.shadowColor=W0.color; g.shadowBlur=24; g.fillStyle="#f4f8ff"; let fs=W0.name.length>16?62:84; g.font=`700 ${fs}px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText(W0.name,W/2,H*.45);
    g.shadowBlur=0; g.font=`700 20px ${F_UI}`; g.fillStyle=W0.color; g.fillText("🎮  "+GAME_SUB[w]+"  🎮",W/2,H*.76); }); };
  crownLabelTexture=function(g){ return canvasTex(1024,48,(x,W,H)=>{ x.fillStyle="#0a0c12"; x.fillRect(0,0,W,H); x.fillStyle=WINGS[g].color; x.font=`700 24px ${F_UI}`; x.textAlign="center"; x.textBaseline="middle"; x.fillText("CHANNELS · PODCASTS · GUIDES, THEN NEW & UPCOMING  ·  RANKED BY PLAYER-WEIGHTED SCORE",W/2,H/2+1); }); };
  { const _ub=updateBrand; updateBrand=function(){ _ub(); try{ const n=BOOKS.filter(b=>b.game&&!b.fresh).length,f=BOOKS.filter(b=>b.fresh).length,l=BOOKS.filter(b=>b.source).length,own=BOOKS.filter(b=>!b.source&&isOwned(b.id)).length,done=Object.keys(JR).filter(id=>BY_ID[id]&&JR[id].st==="done").length;
      document.getElementById("brandLine").innerHTML=`${n} games + ${f} new &amp; upcoming · ${l} links · <b>★ ${own} in my collection</b>${done?` · <b>${done}</b> played`:""}`; }catch(e){} }; }
  { const RX=[[/watchlist/g,"play list"],[/Watching "/g,'Playing "'],[/want to watch/g,"want to play"],[/Watched "/g,'Played "'],[/🎬 Curator what to watch next/g,"🎮 Curator what to play next"]],fix=s=>RX.reduce((a,[r,t])=>a.replace(r,t),String(s));
    const _t=toast; toast=function(m){ return _t(fix(m)); };
    const _jh=journeyHTML; journeyHTML=function(b){ return _jh(b).replace("<h2>Your viewing</h2>","<h2>Your playing</h2>").replace(">Want to watch<",">Want to play<").replace(">Watching<",">Playing<").replace(">Watched<",">Played<").replace("Watched ","Played ").replace("what stayed with you, who to recommend it to","what you loved, who to play it with"); };
    const _js=journeySummary; journeySummary=function(){ return _js().replace("<b>Your viewing</b>","<b>Your playing</b>").replace(" watched ("," played (").replace(" want to watch"," want to play").replace(">Watching now<",">Playing now<").replace(">Watched<",">Played<").replace(">On your watchlist<",">On your play list<"); };
    const _hs=holoSay; holoSay=function(t,o){ return _hs(String(t||"").replace(/your film and TV guide/g,"your games guide").replace(/something to watch/g,"something to play").replace(/a film or series/g,"a game"),o); };
    voiceSample=function(){ try{ HOLO.hush=false; holoQuiet(); synthSpeak("Good evening. I'm the Curator, your games guide. Shall I find you something to play?"); }catch(e){} };
    // Find a game: platform chips, and the screen room's wording turned to games
    const _rc=renderCatalogue; renderCatalogue=function(){ const pf=catLevel==="pc"?"PC":catLevel==="ps5"?"PS5":null; if(pf) catLevel="all"; try{ _rc(); }finally{ if(pf) catLevel=pf==="PC"?"pc":"ps5"; }
      try{ const lf=document.getElementById("levelFilters"); if(lf&&!lf.querySelector('[data-k="pc"]')) lf.insertAdjacentHTML("beforeend",`<button class="chip" data-k="ps5" aria-pressed="${pf==="PS5"}">PS5</button><button class="chip" data-k="pc" aria-pressed="${pf==="PC"}">PC</button>`);
        if(pf&&lf){ lf.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",String(c.dataset.k===catLevel))); const list=document.getElementById("catList"); list.querySelectorAll("[data-go-book]").forEach(r=>{ const b=BY_ID[r.dataset.goBook],ok=b&&Array.isArray(b.platforms)&&b.platforms.some(p=>String(p).toUpperCase().replace(/\s/g,"").startsWith(pf==="PC"?"PC":"PS5")); const row=r.closest(".list-row")||r; if(!ok) row.remove(); });
          list.querySelectorAll(".group-h").forEach(h=>{ let n=h.nextElementSibling,c=0; while(n&&!n.classList.contains("group-h")){ c++; n=n.nextElementSibling; } if(!c) h.remove(); }); if(!list.querySelector("[data-go-book]")) list.innerHTML=`<p class="empty">No games here list ${pf} yet.</p>`; }
        const M={"Watching":"Playing","Watched":"Played","Want to watch":"Want to play","New & trending":"New & upcoming"};
        document.querySelectorAll("#catDrawer .chip, #catList .lv").forEach(el=>{ const t=el.textContent.trim(); if(M[t]) el.textContent=M[t]; else if(/^Watching/.test(t)) el.textContent=t.replace(/^Watching/,"Playing"); else if(/^Watched/.test(t)) el.textContent=t.replace(/^Watched/,"Played"); }); }catch(e){} }; }
  { const _lp=libPreamble; libPreamble=function(){ let r=_lp(); if(r.startsWith(SCREEN_PREAMBLE)) r=r.slice(SCREEN_PREAMBLE.length); let gx=""; try{ gx=BOOKS.filter(b=>b.game).map(b=>`${b.id}: ${[b.hours,pfOrder(b.platforms).join("/"),(b.modes||[]).join("/")].filter(Boolean).join("; ")}`).join("\n"); }catch(e){}
      return GAMES_PREAMBLE+(gx?`Play time, platforms and modes on the shelves:\n${gx}\n\n`:"")+r; }; }
  { const l=SORTS.find(s=>s[0]==="list"); if(l){ l[1]="Play list first"; l[2]="with your play list first"; } const r=SORTS.find(s=>s[0]==="rated"); if(r){ r[1]="★ Highest rated (player-weighted)"; r[2]="by player-weighted score, highest first"; } SORTS[0][2]="in the Curator's order, highest player-weighted score first"; }
}
{ const _rsp=renderScreenPages; renderScreenPages=function(b){ return b&&b.game?renderGamePages(b):_rsp(b); }; }
{ const _si=screenInsight; screenInsight=function(b){ return b&&b.game?gameInsight(b):_si(b); }; }
{ const _sc=screenCover; screenCover=function(o){ return o&&o.b&&o.b.game?gameCover(o):_sc(o); }; }
{ const _atb3=addToBook; addToBook=function(a){ const b=_atb3(a); if(DIM==="games"&&!b.source){ b.game=true; b.form="Added by you"; b.store=b.watch; b.modes=[]; b.platforms=[]; } return b; }; }

// generated box art: never a copy of real box art or a logo
function gameCover(o){ const b=o.b,golden=isOwned(b.id);
  return canvasTex(320,440,(g,W,H)=>{ const r=rngFrom(b.id+"box"),acc=WINGS[b.w].color,base=b.col,style=Math.floor(r()*4);
    const C=a=>{ const c=new THREE.Color(acc); return `rgba(${c.r*255|0},${c.g*255|0},${c.b*255|0},${a})`; };
    const bg=g.createLinearGradient(0,0,W,H); bg.addColorStop(0,base); bg.addColorStop(1,"#06070b"); g.fillStyle=bg; g.fillRect(0,0,W,H);
    if(style===0){ const cs=16+Math.floor(r()*10); for(let y=60;y<H-80;y+=cs) for(let x=0;x<W;x+=cs) if(r()<.35){ g.fillStyle=r()<.5?C(.55):"rgba(255,255,255,.08)"; g.fillRect(x+1,y+1,cs-2,cs-2); } }
    else if(style===1){ g.strokeStyle=C(.6); g.lineWidth=2; for(let i=0;i<7;i++){ const s=30+i*26; g.save(); g.translate(W/2,H*.42); g.rotate(i*.18+r()); g.strokeRect(-s/2,-s/2,s,s); g.restore(); } }
    else if(style===2){ g.fillStyle="rgba(0,0,0,.55)"; g.beginPath(); g.moveTo(0,H*.62); for(let x=0;x<=W;x+=16) g.lineTo(x,H*.5-r()*70); g.lineTo(W,H); g.lineTo(0,H); g.fill(); const m=g.createRadialGradient(W*.7,H*.25,2,W*.7,H*.25,70); m.addColorStop(0,C(.95)); m.addColorStop(1,C(0)); g.fillStyle=m; g.fillRect(0,0,W,H); }
    else { for(let i=0;i<14;i++){ g.fillStyle=i%3?"rgba(255,255,255,.06)":C(.5); g.beginPath(); g.arc(r()*W,60+r()*(H-160),6+r()*34,0,7); g.fill(); } }
    g.fillStyle=acc; g.fillRect(0,0,W,40); g.fillStyle="#08090c"; g.font=`800 13px ${F_UI}`; g.textAlign="left"; g.textBaseline="middle"; g.fillText((b.platforms&&b.platforms.length?pfOrder(b.platforms).join(" · "):(b.form||"GAME")).toUpperCase().slice(0,30),14,21);
    if(b.cert){ g.textAlign="right"; g.fillText(String(b.cert).toUpperCase(),W-14,21); }
    const fade=g.createLinearGradient(0,H*.5,0,H); fade.addColorStop(0,"rgba(0,0,0,0)"); fade.addColorStop(1,"rgba(0,0,0,.88)"); g.fillStyle=fade; g.fillRect(0,0,W,H);
    if(b.score!=null){ g.fillStyle=acc; g.beginPath(); g.arc(W-34,74,24,0,7); g.fill(); g.fillStyle="#fff"; g.font=`800 18px ${F_UI}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText(String(b.score),W-34,75); }
    g.fillStyle="#f6f8ff"; g.textAlign="left"; g.textBaseline="alphabetic"; let fs=36; g.font=`800 ${fs}px ${F_UI}`; let lines=wrapLines(g,b.st.toUpperCase(),W-36); while(lines.length>3&&fs>18){ fs-=2; g.font=`800 ${fs}px ${F_UI}`; lines=wrapLines(g,b.st.toUpperCase(),W-36); }
    const top=H-44-(Math.min(3,lines.length)-1)*fs*1.02; lines.slice(0,3).forEach((l,i)=>g.fillText(l,18,top+i*fs*1.02));
    g.font=`600 13px ${F_UI}`; g.fillStyle="rgba(255,255,255,.8)"; g.fillText((b.a||"").slice(0,40),18,H-18);
    g.strokeStyle=golden?"#f2cf6b":"rgba(255,255,255,.18)"; g.lineWidth=golden?10:2; g.strokeRect(golden?5:1,golden?5:1,W-(golden?10:2),H-(golden?10:2)); }); }

function renderGamePages(b){
  const W=WINGS[b.w],onList=myList.includes(b.id),own=isOwned(b.id); bookEl.style.setProperty("--book-col",b.col); bookEl.classList.toggle("golden",own);
  const yt=b.yt?"https://www.youtube.com/results?search_query="+encodeURIComponent(b.yt):"",pfs=pfOrder(b.platforms),hasPC=pfs.some(p=>/^PC/i.test(p)),hasPS=!!b.psstore||pfs.some(p=>/^PS5/i.test(p));
  const LV={Light:"Easy to pick up",Moderate:"Some learning",Demanding:"Deep and demanding"},LN={Short:"A few evenings",Medium:"A few weeks",Long:"A long commitment"};
  const bar=(lab,src,v,cls)=>`<div class="sbar ${cls||""}"><span>${lab}${src?`<small>${esc(src)}</small>`:""}</span><i><b style="width:${v==null?0:Math.max(2,Math.min(100,v))}%"></b></i><em>${v==null?"—":v}</em></div>`;
  const rel=(b.like||[]).map(id=>BY_ID[id]).filter(Boolean).map(r=>`<li><button class="rel" data-open="${r.id}">${spineSwatch(r)}<span><b>${esc(r.st)}${isOwned(r.id)?" ★":""}</b><span>${esc(pfOrder(r.platforms).join(" · ")||r.form||"")}${r.score!=null?` · ${r.score}/100`:""} · ${esc(WINGS[r.w].name)}</span></span></button></li>`).join("");
  const btns=[hasPS?`<a class="golink" href="${esc(psUrl(b))}" target="_blank" rel="noopener noreferrer" style="--kc:#0b4fbf;margin-top:6px">Find on PlayStation Store <span aria-hidden="true">↗</span></a>`:"",
    hasPC&&!hasPS?`<a class="golink golink-ghost" href="${esc(steamUrl(b))}" target="_blank" rel="noopener noreferrer" style="--kc:#1b2838;margin-top:6px">Find on Steam <span aria-hidden="true">↗</span></a>`:"",
    yt?`<a class="golink" href="${esc(yt)}" target="_blank" rel="noopener noreferrer" style="--kc:#b3201b;margin-top:6px">Watch the trailer <span aria-hidden="true">↗</span></a>`:""].join("");
  pagesEl.innerHTML=`
  <section class="page left" data-p="0">
    <div><span class="wing-chip" style="--wc:${W.color}">${esc(W.name)} · ${esc(b.form||"Game")}</span>${own?`<span class="gold-badge">★ In my collection</span>`:""}</div>
    ${b.fresh?`<div class="fresh-row"><span class="rank-badge">#${b.rank} most anticipated</span><span class="status-pill ${esc(b.status||"out")}">${esc(b.when||"")}</span></div>`:""}
    <h1 class="bk-title" id="bk-title">${esc(b.st)}</h1>${b.sub?`<p class="bk-sub">${esc(b.sub)}</p>`:""}
    <div class="bk-author">${esc(b.a||"")}${b.cert?` <span class="cert-chip">${esc(b.cert)}</span>`:""}</div>
    <div class="gmeta">${pfs.map(p=>`<span class="pf">${esc(p)}</span>`).join("")}${(b.modes||[]).map(m=>`<span>${esc(m)}</span>`).join("")}${b.hours?`<span class="hrs">⏱ ${esc(b.hours)}</span>`:""}</div>
    <p class="bk-hook" style="margin-top:10px">${esc(b.hook||"")}</p>
    ${gameSvcChips(b)}<div class="src-acts">${btns}</div>
    <dl class="meta"><div><dt>${b.fresh&&b.status==="coming"?"Release":"Year"}</dt><dd>${esc(b.fresh&&b.status==="coming"?(b.when||b.y||""):(b.y||""))}</dd></div><div><dt>Learning curve</dt><dd>${LV[b.lvl]||""}</dd></div><div><dt>Commitment</dt><dd>${LN[b.len]||""}</dd></div></dl>
    <ul class="tags">${(b.tags||[]).map(t=>`<li>${esc(t)}</li>`).join("")}</ul>
    <span class="folio">i</span>
  </section>
  <section class="page right" data-p="1">
    <h2>What players think</h2>
    <div class="scorebars">${bar("Players",b.aud&&b.aud.src,b.aud?+b.aud.score:null)}${bar("Critics",b.crit&&b.crit.src,b.crit?+b.crit.score:null)}${bar("Our score","",b.score,"ours")}</div>
    <p class="hint" style="margin-top:6px">Our score weights player reviews 70% and critics 30%.</p>
    ${b.fresh&&b.buzz?`<h2>Why people are excited</h2><p>${esc(b.buzz)}</p>`:""}
    <h2>About it</h2><p class="dropcap">${esc(b.syn||"")}</p>
    <span class="folio">ii</span>
  </section>
  <section class="page left" data-p="2">
    <h2>Why play</h2><p>${esc(b.why||"")}</p>
    <h2>Best for</h2><p>${esc(b.best||"")}</p>
    <span class="folio">iii</span>
  </section>
  <section class="page right" data-p="3">
    <h2>Shelved nearby</h2>${rel?`<p class="hint">If this one appeals, try one of these next.</p><ul class="related">${rel}</ul>`:`<p class="hint">Ask the Curator for something like it.</p>`}
    <div class="actions">
      <button class="act primary ${onList?"onlist":""}" data-act="list">${onList?"On your play list ✓ (remove)":"Add to my play list"}</button>
      <button class="act goldact ${own?"own":""}" data-act="own">${own?"★ In my collection (tap to undo)":"☆ Mark as in my collection"}</button>
      <button class="act" data-act="close">Put it back on the shelf</button>
    </div>
    <span class="folio">iv</span>
  </section>`;
  applySpread(); }

async function gameInsight(b){ if(HOLO.mode==="off"||HOLO.hush||!b) return; const my=++insightSeq; try{ if(insightCtl) insightCtl.abort(); }catch(e){} insightCtl=null;
  const local=()=>{ const bits=[b.why,b.best,b.hook,b.buzz].filter(Boolean),mem=store.get(INSIGHT_KEY,{})||{},k=(mem["~"+b.id]|0); mem["~"+b.id]=k+1; store.set(INSIGHT_KEY,mem); holoSay(bits[k%bits.length]||b.hook,{long:true,more:LIB.sample?b:null}); };
  if(!LIB.sample){ local(); return; }
  const mem=store.get(INSIGHT_KEY,{})||{},key="gam_"+b.id,set=b.w==="lead"?GAME_ANGLES:GAME_ANGLES.slice(0,6); let used=(mem[key]||[]).filter(i=>i<set.length); if(used.length>=set.length) used=used.slice(-1);
  const free=set.map((_,i)=>i).filter(i=>!used.includes(i)),pick=free[Math.floor(Math.random()*free.length)]; used.push(pick); mem[key]=used; store.set(INSIGHT_KEY,mem);
  const j=JR[b.id]||{},cut=(t,n)=>{ t=String(t||"").replace(/\s+/g," ").trim(); return t.length>n?t.slice(0,n-1)+"…":t; },rel=(b.like||[]).map(id=>BY_ID[id]).filter(Boolean).map(x=>x.t).join("; ");
  const prompt=`You are the Curator, a games guide hosting a private games room, speaking aloud to the player who has just picked up this game.
Give ONE insight, not a summary and not a recommendation. The angle for this visit: ${set[pick]}.${used.length>1?` Angles already covered on earlier visits, so do not repeat them: ${used.slice(0,-1).map(i=>set[i]).join("; ")}.`:""}
Rules: at most 85 words in three to five spoken sentences; British English; plain text with no lists or markdown; start straight in, no greeting. Lead with the players' view where relevant. No spoilers beyond the premise. Never invent scores, play hours, prices, platforms, dates or awards; if unsure of a detail, leave it out.${b.fresh&&b.status==="coming"?" This game is not out yet, so reason only from the description and say it is a preview.":""}
Game: ${b.t} (${[b.y,b.cert].filter(Boolean).join(", ")}) by ${b.a||"unknown"}. Section: ${WINGS[b.w].name}. Platforms: ${pfOrder(b.platforms).join(", ")||"not listed"}. Modes: ${(b.modes||[]).join(", ")||"not listed"}.${b.hours?` Typical play time: ${b.hours}.`:""}
Scores: ${b.aud?`players ${b.aud.score}/100 (${b.aud.src})`:"no player score"}; ${b.crit?`critics ${b.crit.score}/100 (${b.crit.src})`:"no critics' score"}; our player-weighted score ${b.score==null?"n/a":b.score}.
Notes: ${cut(b.syn,700)} ${cut(b.why,300)}
${rel?`Related games on the shelves: ${rel}.`:""}
The player plays mainly on PS5 (assume PS5 and mention PC only if the game is PC-only), and ${j.st==="done"?"has played it":j.st==="reading"?"is playing it now":"has not played it yet"}${j.rate?`, rated it ${j.rate} out of 5`:""}${j.note?`, and wrote: "${cut(j.note,240)}"`:""}.`;
  HOLO.thinking=true; holoSay("Let me think about this one…",{silent:true}); const ctl=insightCtl=new AbortController();
  try{ const r=await LIB.sample(prompt,{signal:ctl.signal,cache:false,modelTier:"default"}); if(my!==insightSeq) return; const t=String((r&&r.text)||"").trim(); HOLO.thinking=false; if(t) holoSay(t,{long:true,more:b}); else local(); }
  catch(e){ if(my!==insightSeq||(e&&e.name==="AbortError")) return; HOLO.thinking=false; if(e&&e.code==="not_granted") LIB.sample=null; local(); } }

function gamesUI(){
  const db=document.getElementById("dimBtn"); if(db) db.title="Choose a room: Reading, Music, Screening or Games";
  if(DIM!=="games") return;
  document.body.classList.add("dim-games");
  const set=(sel,t)=>{ const el=document.querySelector(sel); if(el) el.textContent=t; };
  set("#openCat","Find a game"); set("#catDrawer h2","Find a game"); set("#listDrawer h2","My play list");
  const ol=document.getElementById("openList"); if(ol&&ol.firstChild&&ol.firstChild.nodeType===3) ol.firstChild.textContent="Play list ";
  const li=document.getElementById("libInput"); if(li) li.placeholder="e.g. a co-op game for the family, or something for a short evening";
  const sc=document.getElementById("scene"); if(sc) sc.setAttribute("aria-label","The Games Room: a round room with four sections of games: strategy and systems, story worlds, unwind and puzzle, and new forms. Use the dock or arrow keys to turn and step up, then click a game to take it off the shelf. Find a game offers a keyboard-friendly list.");
}

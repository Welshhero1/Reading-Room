
/* =====================================================================
   Music Room (15 Nov 2026): another dimension of the Reading Room.
   The same room, controls, lists, journey, hologram and voice; the shelves
   hold albums and the librarian becomes The Critic. Switching reloads.
   ===================================================================== */
const MUSIC_SUB={ai:"MODERN CLASSICAL · AMBIENT · FILM SCORES",sf:"SING IT LOUD",sci:"SOUNDS FROM EVERYWHERE",lead:"TUNES FROM THE SESSION"};
function dimSwitch(){ store.set("reading-room-dimension",DIM==="music"?"books":"music"); toast(DIM==="music"?"Back to the Reading Room…":"Into the Music Room…"); setTimeout(()=>location.reload(),350); }
if(DIM==="music"){
  try{ WORLD.on=false; }catch(e){}
  LIB_STARTERS.length=0; LIB_STARTERS.push("Something to focus to for the next hour","I love Ludovico Einaudi. What should I try next?","Take me somewhere new: an album from West Africa","Big singalong anthems like Keane","A proper pub session from Ireland or Wales","How do I get around the room?");
  try{ ADD_KINDS.book="Album"; }catch(e){}
  { const _sp=shelfPlan; shelfPlan=function(n){ const base=Math.floor(n/4),extra=n%4,plan=[]; for(let s=0;s<4;s++){ const cnt=base+(s<extra?1:0),items=Array(cnt).fill("S"); if(cnt>=1) items[s%2?cnt-1:0]="F"; if(cnt>=4) items[s%2?0:cnt-1]="F"; if(s===1||s===3) items.splice(Math.floor(items.length/2),0,"D"); plan.push(items); } return plan; }; }
  { const _rn=rowName,_rb=rowBtn; rowName=function(g,key){ return key==="links"?"Radio, channels & links":"New & upcoming"; }; rowBtn=function(g,key){ return key==="links"?["📻","Links"]:["★","New"]; }; }
  signTexture=function(w){ const W0=WINGS[w]; return canvasTex(1024,230,(g,W,H)=>{ const gr=g.createLinearGradient(0,0,W,0); gr.addColorStop(0,"#120c0a"); gr.addColorStop(.5,"#231710"); gr.addColorStop(1,"#120c0a"); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.strokeStyle=W0.color; g.lineWidth=3; g.strokeRect(10,10,W-20,H-20); g.shadowColor=W0.color; g.shadowBlur=22; g.fillStyle="#fff4e0"; g.font=`italic 600 84px ${F_DISPLAY}`; g.textAlign="center"; g.textBaseline="middle"; g.fillText(W0.name,W/2,H*.44);
    g.shadowBlur=0; g.font=`700 20px ${F_UI}`; g.fillStyle=W0.color; g.fillText("♫  "+MUSIC_SUB[w]+"  ♫",W/2,H*.8); }); };
  crownLabelTexture=function(g){ return canvasTex(1024,48,(x,W,H)=>{ x.fillStyle="#0c1416"; x.fillRect(0,0,W,H); x.fillStyle=WINGS[g].color; x.font=`700 24px ${F_UI}`; x.textAlign="center"; x.textBaseline="middle"; x.fillText("♫  RADIO · CHANNELS · LINKS, THEN NEW & UPCOMING ALBUMS  ♫",W/2,H/2+1); }); };
  { const _st=spineTexture,_ct=coverTexture; spineTexture=function(o,golden){ return o.b.album?albumSpine(o,golden):_st(o,golden); }; coverTexture=function(o){ return o.b.album?albumCover(o):_ct(o); }; }
  { const _an=applyNotebooks; applyNotebooks=function(){ const keep=nbList; nbList=[]; try{ _an(); }finally{ nbList=keep; } }; }
  { const _ub=updateBrand; updateBrand=function(){ _ub(); try{ const al=BOOKS.filter(b=>b.album&&!b.fresh).length,f=BOOKS.filter(b=>b.fresh).length,l=BOOKS.filter(b=>b.source).length,own=BOOKS.filter(b=>!b.source&&isOwned(b.id)).length,heard=Object.keys(JR).filter(id=>BY_ID[id]&&JR[id].st==="done").length;
      document.getElementById("brandLine").innerHTML=`${al} albums + ${f} new &amp; upcoming · ${l} links · <b>★ ${own} in my collection</b>${heard?` · <b>${heard}</b> heard`:""}`; }catch(e){} }; }
  { const RX=[[/golden book/g,"in your collection"],[/reading list/g,"listening list"],[/Reading "/g,'Listening to "'],[/want to read/g,"want to hear"],[/Finished "/g,'Heard "'],[/Ask the 🦉 Librarian what to read next/g,"Ask the 🎧 Critic what to hear next"],[/bookcase/g,"section"]],fix=s=>RX.reduce((a,[r,t])=>a.replace(r,t),String(s));
    const _t=toast; toast=function(m){ return _t(fix(m)); };
    const _jh=journeyHTML; journeyHTML=function(b){ return _jh(b).replace("<h2>Your reading</h2>","<h2>Your listening</h2>").replace(">Want to read<",">Want to hear<").replace(">Reading now<",">Listening<").replace(">Finished<",">Heard<").replace("Finished ","Heard ").replace("what you took from it, who to pass it on to","what stayed with you, which tracks to go back to"); };
    const _js=journeySummary; journeySummary=function(){ return _js().replace("<b>Your reading</b>","<b>Your listening</b>").replace(" in progress"," on the go").replace(" finished ("," heard (").replace(" want to read"," want to hear").replace(">Reading now<",">Listening now<").replace(">Finished<",">Heard<").replace(">On your list<",">On your listening list<"); };
    const _hs=holoSay; holoSay=function(t,o){ return _hs(String(t||"").replace(/I am your librarian/g,"I'm your music critic").replace(/something to read/g,"something to listen to").replace(/ask for a book/g,"ask for an album"),o); };
    voiceSample=function(){ try{ HOLO.hush=false; holoQuiet(); synthSpeak("Good evening. I'm your music critic. Shall I find you something to listen to?"); }catch(e){} };
    const _rc=renderCatalogue; renderCatalogue=function(){ _rc(); try{ const M={"Reading now":"Listening","Finished":"Heard","Want to read":"Want to hear","Links & notebooks":"Links","★ Golden only":"★ In my collection","★ Yours":"★ Mine","New & latest":"New & upcoming"};
      document.querySelectorAll("#catDrawer .chip, #catList .lv").forEach(el=>{ const t=el.textContent.trim(); if(M[t]) el.textContent=M[t]; else if(/^Reading/.test(t)) el.textContent=t.replace(/^Reading( now)?/,"Listening"); else if(/^Finished/.test(t)) el.textContent=t.replace(/^Finished/,"Heard"); }); }catch(e){} }; }
  { const _rp=renderPages; renderPages=function(b){ if(!b||!b.album) return _rp(b); renderAlbumPages(b); try{ const fo=pagesEl.querySelector('.page[data-p="2"] .folio'); if(fo) fo.insertAdjacentHTML("beforebegin",journeyHTML(b));
      if(b.fresh&&b.status==="coming"&&b.date){ const p=pagesEl.querySelector(".status-pill.coming"),d=daysTo(b.date); if(p) p.textContent+=d>0?` · in ${d} day${d===1?"":"s"}`:" · out now"; } }catch(e){} }; }
  { const _hi=holoInsight; holoInsight=function(b,fallback){ return b&&b.album?musicInsight(b):_hi(b,fallback); }; }
  { const _lp=libPreamble; libPreamble=function(){ return MUSIC_PREAMBLE+_lp(); }; }
}
const MUSIC_PREAMBLE=`IMPORTANT, THIS OVERRIDES EVERYTHING BELOW WHERE THEY DIFFER: the room is now the MUSIC ROOM, another dimension of the Reading Room. The shelves hold albums, not books. The four sections are Focus & work (key ai: Einaudi, modern classical, ambient and film and TV scores, tagged "film score": calm, mostly instrumental music to work and think to), Anthems (key sf: big melodic British and international rock and pop, in the spirit of Keane and Coldplay), Around the world (key sci: music from every continent, to explore) and Celtic sessions (key lead: traditional pub-session music from Ireland, Wales and Scotland, from reels and jigs to slow airs and Welsh and Gaelic song). You are The Critic: a warm, knowledgeable music critic and guide. Wherever the instructions below say book, author, reading, reader, librarian, bookcase or shelf of books, read album, artist, listening, listener, critic, section and shelf of albums.
The listener loves Ludovico Einaudi and needs music to work to, likes Keane and Coldplay, and wants to experience international music.
When you recommend or discuss an album, draw on: production and studio; influences and lineage; context and reception; standout tracks and why; where to start in an artist's records; and how to listen (headphones or speakers, background focus or full attention).
Accuracy rules: never invent track titles, tracklists, personnel, release dates, labels or chart positions; name a track only if it is listed in the catalogue notes or you are certain it is on that album; never quote lyrics; separate fact from opinion; say "I'm not certain" when unsure; mention HD or Dolby Atmos only if the catalogue says so. Every album has a Listen on Amazon Music button; YouTube Premium Lite does not cover music, so YouTube may show ads.

`;
const MUSIC_ANGLES=["the production: how it was made and how that shapes the sound","its influences and lineage: what it drew on and what it went on to shape","the context: the scene and moment it came from, and how it was received then and now","two or three standout tracks and what makes each one work (only tracks you are certain are on it)","where to start with this artist's records, and what to try next","how to listen: headphones or speakers, background focus or full attention, and whether it suits a working session","what is distinctive in the arrangement and the instruments","one detail to listen out for that most people miss"];
async function musicInsight(b){ if(HOLO.mode==="off"||HOLO.hush||!b) return; const my=++insightSeq; try{ if(insightCtl) insightCtl.abort(); }catch(e){} insightCtl=null;
  const local=()=>{ const bits=[b.why,b.best,b.hook,b.buzz].filter(Boolean),mem=store.get(INSIGHT_KEY,{})||{},k=(mem["~"+b.id]|0); mem["~"+b.id]=k+1; store.set(INSIGHT_KEY,mem); holoSay(bits[k%bits.length]||b.hook,{long:true,more:LIB.sample?b:null}); };
  if(!LIB.sample){ local(); return; }
  const mem=store.get(INSIGHT_KEY,{})||{},key="mus_"+b.id; let used=(mem[key]||[]).filter(i=>i<MUSIC_ANGLES.length); if(used.length>=MUSIC_ANGLES.length) used=used.slice(-1);
  const free=MUSIC_ANGLES.map((_,i)=>i).filter(i=>!used.includes(i)),pick=free[Math.floor(Math.random()*free.length)]; used.push(pick); mem[key]=used; store.set(INSIGHT_KEY,mem);
  const j=JR[b.id]||{},cut=(t,n)=>{ t=String(t||"").replace(/\s+/g," ").trim(); return t.length>n?t.slice(0,n-1)+"…":t; },rel=(b.like||[]).map(id=>BY_ID[id]).filter(Boolean).map(x=>x.t+" by "+x.a).join("; ");
  const prompt=`You are The Critic, a music critic hosting a private music room, speaking aloud to the listener who has just taken this album off the shelf.
Give ONE insight, not a summary and not a recommendation. The angle for this visit: ${MUSIC_ANGLES[pick]}.${used.length>1?` Angles already covered on earlier visits, so do not repeat them: ${used.slice(0,-1).map(i=>MUSIC_ANGLES[i]).join("; ")}.`:""}
Rules: at most 85 words in three to five spoken sentences; British English; plain text with no lists or markdown; start straight in, no greeting and no "this album". Be specific: name the actual sound, technique, place or idea. Never invent track titles, personnel, dates, labels or chart facts; name a track only if it is in the notes below or you are certain it is on this album; never quote lyrics; if unsure of a detail, leave it out.${b.fresh&&b.status==="coming"?" This album is not released yet, so reason only from the description and say this is a preview.":""}
Album: ${b.t} by ${b.a}${b.y?` (${b.y})`:""}. Section: ${WINGS[b.w].name}.
Notes: ${cut(b.syn,700)} ${cut(b.why,300)}${b.standout&&b.standout.length?` Standout tracks listed: ${b.standout.join(", ")}.`:""}
${rel?`Related albums on the shelves: ${rel}.`:""}
The listener loves Ludovico Einaudi, likes Keane and Coldplay, and wants to explore music from around the world. They ${j.st==="done"?"have heard it":j.st==="reading"?"are listening to it now":"have not heard it yet"}${j.rate?`, rated it ${j.rate} out of 5`:""}${j.note?`, and wrote: "${cut(j.note,240)}"`:""}${isOwned(b.id)?"; it is in their collection":""}.`;
  HOLO.thinking=true; holoSay("Let me put this one on…",{silent:true}); const ctl=insightCtl=new AbortController();
  try{ const r=await LIB.sample(prompt,{signal:ctl.signal,cache:false,modelTier:"default"}); if(my!==insightSeq) return; const t=String((r&&r.text)||"").trim(); HOLO.thinking=false; if(t) holoSay(t,{long:true,more:b}); else local(); }
  catch(e){ if(my!==insightSeq||(e&&e.name==="AbortError")) return; HOLO.thinking=false; if(e&&e.code==="not_granted") LIB.sample=null; local(); } }
function albumSpine(o,golden){ const b=o.b,H=512,W=Math.max(36,Math.min(160,Math.round(512*o.th/o.h)));
  return canvasTex(W,H,g=>{ if(golden) goldFill(g,W,H,b.id); else { g.fillStyle=b.col; g.fillRect(0,0,W,H); const sh=g.createLinearGradient(0,0,W,0); sh.addColorStop(0,"rgba(0,0,0,.3)"); sh.addColorStop(.5,"rgba(255,255,255,.1)"); sh.addColorStop(1,"rgba(0,0,0,.35)"); g.fillStyle=sh; g.fillRect(0,0,W,H); }
    g.fillStyle=WINGS[b.w].color; g.fillRect(0,0,W,5); g.fillRect(0,H-5,W,5);
    g.save(); g.translate(W/2,H/2); g.rotate(Math.PI/2); g.fillStyle=golden?"#3a2405":(lum(b.col)>.5?"#1b120c":"#fbf4e6"); let fs=Math.min(W*.5,24); const txt=(b.a+"  ·  "+b.st).toUpperCase(); g.font=`700 ${fs}px ${F_UI}`;
    while(g.measureText(txt).width>H-36&&fs>8){ fs--; g.font=`700 ${fs}px ${F_UI}`; } g.textAlign="center"; g.textBaseline="middle"; g.fillText(txt,0,0); g.restore(); }); }
// abstract, generated sleeve art: never a copy of the real artwork
function albumCover(o){ const b=o.b,golden=isOwned(b.id);
  return canvasTex(400,400,(g,W,H)=>{ const r=rngFrom(b.id+"sleeve"),acc=WINGS[b.w].color,base=b.col,style=Math.floor(r()*5),ink=lum(base)>.5?"#1b120c":"#fbf4e6";
    g.fillStyle=base; g.fillRect(0,0,W,H);
    const C=a=>{ const c=new THREE.Color(acc); return `rgba(${c.r*255|0},${c.g*255|0},${c.b*255|0},${a})`; };
    if(style===0){ const cx=W*(.3+r()*.4),cy=H*(.3+r()*.3); for(let i=14;i>0;i--){ g.fillStyle=i%2?C(.12+.05*i/14):"rgba(0,0,0,.18)"; g.beginPath(); g.arc(cx,cy,i*16,0,7); g.fill(); } }
    else if(style===1){ g.save(); g.translate(W/2,H/2); g.rotate((r()-.5)*1.2); for(let i=-8;i<8;i++){ g.fillStyle=i%2?C(.55):"rgba(255,255,255,.08)"; g.fillRect(i*30,-W,14+r()*10,W*2); } g.restore(); }
    else if(style===2){ for(let y=0;y<5;y++) for(let x=0;x<5;x++){ const rr=8+r()*28; g.fillStyle=r()<.3?C(.9):`rgba(255,255,255,${.06+r()*.12})`; g.beginPath(); g.arc(40+x*80,40+y*80,rr,0,7); g.fill(); } }
    else if(style===3){ g.lineWidth=3; for(let k=0;k<16;k++){ g.strokeStyle=k%3?"rgba(255,255,255,.12)":C(.8); g.beginPath(); for(let x=0;x<=W;x+=8){ const y=H*.2+k*16+Math.sin(x*.025+k*.6+r()*.3)*18; x?g.lineTo(x,y):g.moveTo(x,y); } g.stroke(); } }
    else { for(let i=0;i<7;i++){ g.fillStyle=i%2?C(.75):`rgba(${r()<.5?"255,255,255":"0,0,0"},${.1+r()*.2})`; g.fillRect(r()*W*.7,r()*H*.7,60+r()*160,40+r()*140); } }
    const fade=g.createLinearGradient(0,H*.62,0,H); fade.addColorStop(0,"rgba(0,0,0,0)"); fade.addColorStop(1,"rgba(0,0,0,.55)"); g.fillStyle=fade; g.fillRect(0,0,W,H);
    g.fillStyle="#fbf4e6"; g.textAlign="left"; g.textBaseline="alphabetic"; g.font=`700 17px ${F_UI}`; g.fillText(b.a.toUpperCase().slice(0,34),22,H-70);
    let fs=34; g.font=`italic 600 ${fs}px ${F_DISPLAY}`; let lines=wrapLines(g,b.st,W-44); while(lines.length>2&&fs>20){ fs-=2; g.font=`italic 600 ${fs}px ${F_DISPLAY}`; lines=wrapLines(g,b.st,W-44); }
    lines.slice(0,2).forEach((l,i)=>g.fillText(l,22,H-38+i*fs*1.0-(lines.length>1?fs*.9:0)));
    g.strokeStyle=golden?"#f2cf6b":"rgba(255,255,255,.18)"; g.lineWidth=golden?10:2; g.strokeRect(golden?5:1,golden?5:1,W-(golden?10:2),H-(golden?10:2)); }); }
/* v67: Play buttons that open the album itself in Amazon Music or YouTube Music and start it. Exact links where we have them,
   otherwise a search in Amazon Music. The link is a real tap on a real link, so iPad opens the app. */
const ALBUM_LINKS={"m_ein_div":{"amz":"https://music.amazon.co.uk/albums/B073LLBTM1"},"m_ein_mat":{"amz":"https://music.amazon.co.uk/albums/B073LTCJ7B","ytm":"OLAK5uy_kcj2L39hPXD0vKS3s76T-UmPOJRHtADK8"},"m_ein_tl":{"amz":"https://music.amazon.co.uk/albums/B00AXFXZCM","ytm":"OLAK5uy_lwDaLqOdUwvUIyVint_BMMGftdS17g-lk"},"m_ein_sp":{"amz":"https://music.amazon.co.uk/albums/B0DHVZXB2Q"},"m_ric_bn":{"amz":"https://music.amazon.co.uk/albums/B07CBB7XY8","ytm":"OLAK5uy_mTF0e2t9IXGn-SzHAQH2l9aLpWiUOrF3c"},"m_zim_in":{"amz":"https://music.amazon.co.uk/albums/B08KBXTZ7X"},"m_joh_te":{"amz":"https://music.amazon.co.uk/albums/B08577LJZ8"},"m_his_sa":{"amz":"https://music.amazon.co.uk/albums/B0855MTG92"},"m_san_tlou":{"amz":"https://music.amazon.co.uk/albums/B073J9YC2Y"},"m_eno_ap":{"amz":"https://music.amazon.co.uk/albums/B001I3DUQO"},"m_ric_fs":{"amz":"https://music.amazon.co.uk/albums/B011DC1XKY"},"m_tyc_dv":{"amz":"https://music.amazon.co.uk/albums/B00NYI9Z1K"},"m_eits_te":{"amz":"https://music.amazon.co.uk/albums/B002JWFE1M"},"m_tou_nas":{"amz":"https://music.amazon.co.uk/albums/B0B3SHKP1M"},"m_sak_pp":{"amz":"https://music.amazon.co.uk/albums/B09CLKR7FZ"},"m_rg_rg":{"amz":"https://music.amazon.co.uk/albums/B000W1878Y"},"m_ggp_v2":{"amz":"https://music.amazon.co.uk/albums/B09BKF9KHP"},"m_kea_hf":{"amz":"https://music.amazon.co.uk/albums/B001LZ5B9I","ytm":"OLAK5uy_lRTiLrTMp1vmDErQNz1Q0Jx2naV2QyR7s"},"m_kea_is":{"amz":"https://music.amazon.co.uk/albums/B089T5RFSD","ytm":"OLAK5uy_kiOFHs9mMOFoDThSVSYKBzOzmeGi4jVdE"},"m_kea_st":{"amz":"https://music.amazon.co.uk/albums/B007W5WRM0"},"m_col_pa":{"amz":"https://music.amazon.co.uk/albums/B00KHZ15RK"},"m_col_rb":{"amz":"https://music.amazon.co.uk/albums/B00KHPBH0U"},"m_col_xy":{"amz":"https://music.amazon.co.uk/albums/B07VW6NN5T","ytm":"OLAK5uy_keCXNLV07ZwL19mpKynR-i8jUDdr_8H2s"},"m_col_vl":{"amz":"https://music.amazon.co.uk/albums/B07VWBGL5Q"},"m_sno_eo":{"amz":"https://music.amazon.co.uk/albums/B00KM9F4HS"},"m_elb_sk":{"amz":"https://music.amazon.co.uk/albums/B007YQCU8S"},"m_tra_tm":{"amz":"https://music.amazon.co.uk/albums/B07Q4FVHDM","ytm":"OLAK5uy_kRLVufSy1X74ddELs8R9uue7gDJSuYqJs"},"m_dov_lb":{"amz":"https://music.amazon.co.uk/albums/B001J78MHG"},"m_ver_uh":{"amz":"https://music.amazon.co.uk/albums/B073GFX1G6"},"m_u2_jt":{"amz":"https://music.amazon.co.uk/albums/B001KGP2SS","ytm":"OLAK5uy_kf9kEBRSD23_01-Gn1vOPOLP2N1xle_f4"},"m_kil_hf":{"amz":"https://music.amazon.co.uk/albums/B001XQG9JQ"},"m_w_tt":{"amz":"https://music.amazon.co.uk/albums/B07SYWT72B"},"m_w_amd":{"ytm":"OLAK5uy_mZRY-bNBCt0saYogYJLuCQiawlQFhuLSM"},"m_w_fela":{"amz":"https://music.amazon.co.uk/albums/B08TFSMG56"},"m_w_gg":{"amz":"https://music.amazon.co.uk/albums/B08MVK1NCY","ytm":"OLAK5uy_lxO9Tj-zAD9jSK34Y4kf9SNKksbVlxMDE"},"m_w_ces":{"amz":"https://music.amazon.co.uk/albums/B009Y1L6RC"},"m_w_mar":{"amz":"https://music.amazon.co.uk/albums/B01HO1ADMM"},"m_w_rs":{"amz":"https://music.amazon.co.uk/albums/B082YKBR6H"},"m_w_ymo":{"amz":"https://music.amazon.co.uk/albums/B07RRDKXY5","ytm":"OLAK5uy_n-5DGlBFDq3baxVAH8Ly6GhO9rpFGqYLE"},"m_w_iu":{"amz":"https://music.amazon.co.uk/albums/B074DXX83C"},"m_w_rt":{"amz":"https://music.amazon.co.uk/albums/B00FZE4LVU"},"m_w_nus":{"amz":"https://music.amazon.co.uk/albums/B06XXNKWTV"},"m_w_gra":{"amz":"https://music.amazon.co.uk/albums/B0085EDJTC","ytm":"OLAK5uy_kmvJhWei106Zq6UVDMfOHfNdk4oAHyP50"},"m_w_pia":{"amz":"https://music.amazon.co.uk/albums/B00122G0FO"},"m_c_chief":{"amz":"https://music.amazon.co.uk/albums/B097NP8D9G"},"m_c_plan":{"amz":"https://music.amazon.co.uk/albums/B093L2X84N"},"m_c_both":{"amz":"https://music.amazon.co.uk/albums/B074R7K2PZ"},"m_c_alt":{"amz":"https://music.amazon.co.uk/albums/B087LXZBH2"},"m_c_lun":{"amz":"https://music.amazon.co.uk/albums/B001EDEDLE"},"m_c_hayes":{"amz":"https://music.amazon.co.uk/albums/B0029C5LUQ"},"m_c_glo":{"amz":"https://music.amazon.co.uk/albums/B00WO9ZA5U"},"m_c_lan":{"amz":"https://music.amazon.co.uk/albums/B0BS1XJKYL"},"m_c_cap":{"amz":"https://music.amazon.co.uk/albums/B01G2UUR90"},"m_c_kin":{"amz":"https://music.amazon.co.uk/albums/B07HCWSWHN"},"m_c_bre":{"amz":"https://music.amazon.co.uk/albums/B09WJ8J8X4"},"m_c_cal":{"amz":"https://music.amazon.co.uk/albums/B06Y4FJ9YS"},"m_c_fin":{"amz":"https://music.amazon.co.uk/albums/B00F0XEY7C"},"m_c_geo":{"amz":"https://music.amazon.co.uk/albums/B00CF517TG"},"m_col_mx":{"amz":"https://music.amazon.co.uk/albums/B005XLQEX8"},"mf_ric_flood":{"amz":"https://music.amazon.co.uk/albums/B0HJY7LXDT"},"mf_obel":{"amz":"https://music.amazon.co.uk/albums/B0HC814S8X"},"mf_fp":{"amz":"https://music.amazon.co.uk/albums/B0H2HVJTSP"},"mf_bonobo":{"amz":"https://music.amazon.co.uk/albums/B0H4NGL8JW"},"mf_bloc_abr":{"amz":"https://music.amazon.co.uk/albums/B0GYG61XNM"},"mf_kas_a3":{"amz":"https://music.amazon.co.uk/albums/B0GTRL1GDD"},"mf_bf_th":{"amz":"https://music.amazon.co.uk/albums/B0H5P57WJM"},"mf_kodaline":{"amz":"https://music.amazon.co.uk/albums/B0H2K95LL9"},"mf_editors":{"amz":"https://music.amazon.co.uk/albums/B0H34YH7VL"},"mf_rg_oh":{"amz":"https://music.amazon.co.uk/albums/B0H1Q5YSDK"},"mf_snz":{"amz":"https://music.amazon.co.uk/albums/B0HDQZMSVN"},"mf_dav_or":{"amz":"https://music.amazon.co.uk/albums/B0H6MRFPFP"},"mf_karolg":{"amz":"https://music.amazon.co.uk/albums/B0HCG2S4T5"},"mf_ayra":{"amz":"https://music.amazon.co.uk/albums/B0HCB69MZC"},"mf_dkm":{"amz":"https://music.amazon.co.uk/albums/B0GYZR5Q8N"},"mf_mw_pad":{"amz":"https://music.amazon.co.uk/albums/B0HBYT17RB"}};
function albumPlay(b){ const L=ALBUM_LINKS[b.id]||{},out=[];
  if(L.amz) out.push({svc:"Amazon Music",href:L.amz.replace(/[?#].*$/,"")+"?do=play",label:"▶ Play on Amazon Music",exact:true});
  if(L.ytm) out.push({svc:"YouTube Music",href:"https://music.youtube.com/watch?list="+encodeURIComponent(L.ytm),label:"▶ Play on YouTube Music",exact:true});
  if(!out.length) out.push({svc:"Amazon Music",href:"https://music.amazon.co.uk/search/"+encodeURIComponent(b.amz||(b.t+" "+b.a)),label:"🎧 Find on Amazon Music",exact:false});
  return out; }
function albumSearchLink(b){ return (ALBUM_LINKS[b.id]||{}).amz?`<a class="np-alt" data-np="Amazon Music" data-npid="${esc(b.id)}" href="${esc("https://music.amazon.co.uk/search/"+encodeURIComponent(b.amz||(b.t+" "+b.a)))}" target="_blank" rel="noopener noreferrer">Not opening? Search Amazon Music ↗</a>`:""; }
function albumPlayLinks(b,cls,style){ return albumPlay(b).map((x,i)=>`<a class="${cls}${i===0&&x.exact?" play-main":""}" data-np="${esc(x.svc)}" data-npid="${esc(b.id)}" href="${esc(x.href)}" target="_blank" rel="noopener noreferrer"${style?` style="${style(x)}"`:""}>${esc(x.label)}${cls==="golink"?' <span aria-hidden="true">↗</span>':""}</a>`).join(""); }
function renderAlbumPages(b){
  const W=WINGS[b.w],onList=myList.includes(b.id),own=isOwned(b.id); bookEl.style.setProperty("--book-col",b.col); bookEl.classList.toggle("golden",own);
  const amz="https://music.amazon.co.uk/search/"+encodeURIComponent(b.amz||(b.t+" "+b.a)),yt=b.yt?"https://www.youtube.com/results?search_query="+encodeURIComponent(b.yt):"";
  const LV={Light:"Easy listening",Moderate:"Rewards attention",Demanding:"Deep listening"},LN={Short:"A short listen",Medium:"Album length",Long:"A long listen"};
  const rel=(b.like||[]).map(id=>BY_ID[id]).filter(Boolean).map(r=>`<li><button class="rel" data-open="${r.id}">${spineSwatch(r)}<span><b>${esc(r.st)}${isOwned(r.id)?" ★":""}</b><span>${esc(r.a)} · ${esc(WINGS[r.w].name)}</span></span></button></li>`).join("");
  pagesEl.innerHTML=`
  <section class="page left" data-p="0">
    <div><span class="wing-chip" style="--wc:${W.color}">${esc(W.name)} · ${b.fresh?"New &amp; upcoming":"Album"}</span>${own?`<span class="gold-badge">★ In my collection</span>`:""}</div>
    ${b.fresh?`<div class="fresh-row"><span class="rank-badge">#${b.rank} most anticipated</span><span class="status-pill ${esc(b.status||"out")}">${esc(b.when||"")}</span></div>`:""}
    <h1 class="bk-title" id="bk-title">${esc(b.st)}</h1>${b.sub?`<p class="bk-sub">${esc(b.sub)}</p>`:""}
    <div class="bk-author">${esc(b.a)}</div>
    <p class="bk-hook" style="margin-top:12px">${esc(b.hook)}</p>
    <div class="src-acts">${albumPlayLinks(b,"golink",x=>`--kc:${x.svc==="YouTube Music"?"#b3201b":"#0b7f86"};margin-top:6px`)}${yt&&!(ALBUM_LINKS[b.id]||{}).ytm?`<a class="golink" data-np="YouTube" data-npid="${esc(b.id)}" href="${esc(yt)}" target="_blank" rel="noopener noreferrer" style="--kc:#b3201b;margin-top:6px">🎧 Find on YouTube <span aria-hidden="true">↗</span></a>`:""}${albumSearchLink(b)}</div><p class="np-hint">Keeps playing while you browse every room. The room's own music pauses so the two don't clash.</p>
    ${yt?`<p class="url-line">YouTube Premium Lite does not cover music, so ads may play on YouTube.</p>`:""}
    <dl class="meta"><div><dt>${b.fresh&&b.status==="coming"?"Release":"Released"}</dt><dd>${esc(b.fresh&&b.when&&b.status==="coming"?(b.dateText||b.y||""):(b.y||""))}</dd></div><div><dt>Listening</dt><dd>${LV[b.lvl]||""}</dd></div><div><dt>Length</dt><dd>${LN[b.len]||""}</dd></div></dl>
    <ul class="tags">${(b.tags||[]).map(t=>`<li>${esc(t)}</li>`).join("")}</ul>
    <span class="folio">i</span>
  </section>
  <section class="page right" data-p="1">
    ${b.fresh&&b.buzz?`<h2>Why it's exciting</h2><p>${esc(b.buzz)}</p>`:""}
    <h2>About the album</h2><p class="dropcap">${esc(b.syn)}</p>
    <h2>Why listen</h2><p>${esc(b.why)}</p>
    <span class="folio">ii</span>
  </section>
  <section class="page left" data-p="2">
    ${b.standout.length?`<h2>Standout tracks</h2><ol class="vols">${b.standout.map((t,i)=>`<li class="vol"><span class="vn">${i+1}</span><span class="vt"><b>${esc(t)}</b></span><span></span></li>`).join("")}</ol>`:""}
    <h2>Best for</h2><p>${esc(b.best)}</p>
    <span class="folio">iii</span>
  </section>
  <section class="page right" data-p="3">
    <h2>Shelved nearby</h2>${rel?`<p class="hint">If this one appeals, try one of these next.</p><ul class="related">${rel}</ul>`:`<p class="hint">Ask the Critic for something like it.</p>`}
    <div class="actions">
      <button class="act primary ${onList?"onlist":""}" data-act="list">${onList?"On your listening list ✓ (remove)":"Add to my listening list"}</button>
      <button class="act goldact ${own?"own":""}" data-act="own">${own?"★ In my collection (tap to undo)":"☆ Mark as in my collection"}</button>
      <button class="act" data-act="close">Put it back on the shelf</button>
    </div>
    <span class="folio">iv</span>
  </section>`;
  applySpread(); }
function musicUI(){
  const tools=document.querySelector(".tools"),b=document.createElement("button"); b.type="button"; b.className="tool-btn"; b.id="dimBtn"; b.textContent=DIM==="music"?"📚 Reading Room":"♫ Music Room"; b.title=DIM==="music"?"Back to the Reading Room":"Step into the Music Room: albums, and the librarian becomes a music critic"; b.onclick=dimSwitch;
  const first=document.getElementById("magicBtn"); if(tools&&first) tools.insertBefore(b,first);
  if(DIM!=="music") return;
  document.body.classList.add("dim-music"); document.title="The Music Room";
  const h1=document.querySelector(".brand h1"); if(h1) h1.textContent="The Music Room";
  const root=document.documentElement.style; root.setProperty("--ai",WINGS.ai.color); root.setProperty("--sf",WINGS.sf.color); root.setProperty("--sci",WINGS.sci.color);
  document.querySelectorAll(".wing-btn[data-go]").forEach(x=>{ const g=x.dataset.go; if(WINGS[g]){ x.textContent=WINGS[g].name; x.style.setProperty("--wc",WINGS[g].color); } });
  const set=(sel,t)=>{ const el=document.querySelector(sel); if(el) el.textContent=t; };
  set("#openCat","Find an album"); set("#catDrawer h2","Find an album"); set("#listDrawer h2","My listening list"); set("#libDrawer h2","🎧 The Critic"); set("#phLib","🎧");
  const ol=document.getElementById("openList"); if(ol&&ol.firstChild&&ol.firstChild.nodeType===3) ol.firstChild.textContent="Listening list ";
  const lb=document.getElementById("openLib"); if(lb) lb.textContent="🎧 Ask the Critic";
  const wk=document.getElementById("holoWake"); if(wk) wk.textContent="🤫 The Critic is quiet · tap to wake";
  ["openNb","worldBtn"].forEach(id=>{ const el=document.getElementById(id); if(el) el.style.display="none"; });
  const li=document.getElementById("libInput"); if(li) li.placeholder="e.g. something to focus to, or an album like Keane";
  const sc=document.getElementById("scene"); if(sc) sc.setAttribute("aria-label","The Music Room: a round room with four sections of albums. Use the dock or arrow keys to turn and step up, then click an album to take it off the shelf. Find an album offers a keyboard-friendly list.");
  const hide=()=>{ if(!has3D) return; if(!cases.ai||!cases.ai.decor){ setTimeout(hide,300); return; } /* v42: rooms now have their own props, so they stay visible */ }; hide();
}

/* Search, then fetch (12 Dec 2026): when a search in Find an album finds nothing (or not the one), the Curator can fetch
   the album asked for. It names one real album it is sure of, never a guess. The album is shelved as a Curator addition
   (saved to the account like Add your own), then opened, so Play is one tap away. */
function catSearchExtra(q,n){ if(DIM!=="music"||normQ(q).length<2) return "";
  return `<div class="cat-fetch">${n?`<p class="hint">Not the one you wanted?</p>`:`<p class="empty">“${esc(q)}” isn't in your library yet.</p>`}<button type="button" class="tool-btn cst-primary" data-fetch="1">🎧 Ask the Curator to find “${esc(q)}”</button><p class="cat-fetch-msg" role="status" aria-live="polite"></p></div>`; }
let criticBusy=false;
/* Open an album for sure. The room ignores "go to it" while its camera moves or a shelf re-sorts (as it does just after an
   album is added), so wait for it to settle; if it stays busy, open the album's pages directly, as for an album off the shelves. */
async function openAlbumNow(b){ if(!b) return; const idle=()=>!has3D||(bookState==="walk"&&!cam.moving&&!sorting)||bookState==="read";
  for(let k=0;k<20&&!idle();k++) await new Promise(r=>setTimeout(r,200));
  try{ await visitBook(b); }catch(e){ console.warn("open album",e); }
  if(readingBook!==b){ if(has3D&&bookState!=="read"){ bookState="read"; activeBook=null; } readingBook?switchBook(b):showReader(b); } }
async function criticFetch(q,btn){ if(criticBusy) return; const msg=btn&&btn.parentNode.querySelector(".cat-fetch-msg"),say=t=>{ if(msg) msg.textContent=t; };
  if(!LIB.sample){ say("The Curator can't reach Claude from here, so it can't fetch albums. Open the Music Room on claude.ai, or use Add your own."); return; }
  criticBusy=true; if(btn) btn.disabled=true; say(`The Curator is looking for “${q}”…`); HOLO.thinking=true;
  const secs=GENRES.map(g=>`${g} = ${WINGS[g].name} (${MUSIC_SUB[g].toLowerCase()})`).join("; ");
  const prompt=`You are the Curator, the music guide who keeps a private record collection. The listener searched their shelves for "${q}" and it is not there. Find the ONE real album that best answers that search, so it can be added to their library.
The search may name an album, an artist, a song or a style. For a song, choose the album it first appeared on. For an artist, choose their most acclaimed album unless the search says which.
Rules: only an album you are certain exists and is already released, with its correct artist and year. Never guess or invent. If you are not sure what they mean, or not sure the album exists, reply {"found":false,"reason":"one short sentence"} instead. Never invent track titles and never quote lyrics. British English, plain text.
Their taste, for the "why": ${(typeof ROOM_TASTE==="object"&&ROOM_TASTE.music)||"modern classical, British anthems and international music"}.
Sections, choose the best fit: ${secs}.
Reply with JSON only: {"found":true,"title":"","artist":"","year":"","section":"ai|sf|sci|lead","hook":"one sentence","syn":"2 to 3 sentences on the album","why":"1 to 2 sentences on why it suits them","best":"who or when it suits","lvl":"Light|Moderate|Demanding","len":"Short|Medium|Long","tags":["",""]}`;
  let v=null,failed=false;
  try{ const s=LIB.sample; v=typeof s.json==="function"?await s.json(prompt,{modelTier:"default",cache:false}):JSON.parse(String((await s(prompt,{modelTier:"default",cache:false})).text||"").replace(/^[^{]*/,"").replace(/[^}]*$/,"")); }
  catch(e){ failed=true; if(e&&e.code==="not_granted") LIB.sample=null; console.warn("critic fetch",e); }
  HOLO.thinking=false; criticBusy=false; if(btn) btn.disabled=false;
  const f=foundAlbum(v,GENRES,"sf");
  if(!f){ say(failed?"The Curator couldn't be reached just now. Try again in a moment.":`The Curator couldn't find an album it is sure matches “${q}”${v&&v.reason?`: ${String(v.reason).slice(0,160)}`:"."} Try the artist and the album's name.`); return; }
  const have=BOOKS.find(b=>b.album&&sameAlbum(b,f.t,f.a));
  if(have){ toast(`"${have.st||have.t}" is already on your shelves`); closeDrawers(); await openAlbumNow(have); return; }
  const a=cleanAdd(Object.assign({id:"a"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind:"book",note:`Found by the Curator for your search “${q}”.`,by:"librarian",dim:"music",added:Date.now()},f));
  if(!a){ say("The Curator found it but couldn't shelve it. Try again."); return; }
  await addSave(a); const nb=BY_ID["u_"+a.id];
  toast(`Added to your library: "${a.t}" by ${a.a}`); closeDrawers();
  if(nb){ await openAlbumNow(nb); try{ holoSay(`I've fetched ${a.t} by ${a.a} for you. ${f.why||""}`,{long:true}); }catch(e){} } }
document.getElementById("catList").addEventListener("click",e=>{ const b=e.target.closest("[data-fetch]"); if(b) criticFetch(catQ,b); });

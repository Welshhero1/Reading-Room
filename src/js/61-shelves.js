/* =====================================================================
   Refresh the shelves (31 Dec 2026, REQ-221 to REQ-225), opened from New for you. The rules are in 05d-shelves.js.
   Removing uses the same record as Not for me (TASTE.dislike and HIDDEN, 60-likes-and-later.js), so Jarvis and every device see
   it; "cleared" marks the ones taken off here, so the Curator does not read them as dislikes. Stay: state/shelves {stay}.
   ===================================================================== */
const SHELF_KEY="rotunda-shelves-stay-v1",SHELF={stay:store.get(SHELF_KEY,{})||{},ready:false,pick:new Set(),said:null,open:null,was:""};
const SHELF_NOUN={books:["book","books"],music:["album","albums"],screen:["title","titles"],games:["game","games"]}[DIM];
/* "3 albums", "2 links", or "5 items" when it is some of each. */
const shelfCount=list=>{ const n=list.length,links=list.filter(b=>b.source).length,noun=!links?SHELF_NOUN:links===n?["link","links"]:["item","items"]; return n+" "+noun[n===1?0:1]; };
const shelfName=g=>g==="links"?"Top shelf: podcasts, channels and sites":WINGS[g].name;
function shelfStay(ids,on){ ids.forEach(id=>{ SHELF.stay[id]={on,at:nextTime(Date.now(),(SHELF.stay[id]||{}).at)}; }); store.set(SHELF_KEY,SHELF.stay); if(SHELF.ready) syncPush("state","shelves",{stay:SHELF.stay}); }
/* Called with the account's state (31-journey-sync-ambience.js). */
function shelfFromAccount(state){ const M=mergeStay(SHELF.stay,(state.shelves||{}).stay); SHELF.stay=M.stay; SHELF.ready=true; store.set(SHELF_KEY,SHELF.stay); if(M.push) syncPush("state","shelves",{stay:SHELF.stay}); shelfChanged(); }
const shelfNow=()=>shelfCandidates(BOOKS,keepState(),SHELF.stay);
/* Off the shelves in this room and able to come back: newest first. */
const shelfGone=()=>HIDDEN.filter(id=>OFFSHELF[id]&&!BY_ID[id]).map(id=>OFFSHELF[id]).filter(b=>!weeklyBook(b)&&!b.mine).sort((a,b)=>(+tasteAt[b.id]||0)-(+tasteAt[a.id]||0));
async function shelfRemove(ids){ const S=keepState(),list=ids.map(id=>BY_ID[id]).filter(b=>b&&!shelfTouched(b,S)); if(!list.length) return [];
  if(readingBook&&list.includes(readingBook)) try{ await putBack(); }catch(e){}
  const gone=new Set(list.map(b=>b.id)); TASTE.dislike=TASTE.dislike.filter(d=>!(d&&gone.has(d.id))).concat(list.map(b=>({id:b.id,t:b.t,a:b.a||"",y:String(b.y||""),w:b.w,dim:DIM,cleared:true})));
  HIDDEN=HIDDEN.filter(id=>!gone.has(id)).concat([...gone]); tasteSave(); hideMany([...gone]); return [...gone]; }
function shelfRestore(ids){ const back=new Set(ids); TASTE.dislike=TASTE.dislike.filter(d=>!(d&&back.has(d.id))); HIDDEN=HIDDEN.filter(id=>!back.has(id)); tasteSave(); showMany(ids); }
/* ---------- the panel ---------- */
const shelfDrawer=(()=>{ const d=document.createElement("aside"); d.className="drawer fd-drawer"; d.id="shelfDrawer"; d.setAttribute("aria-label","Refresh the shelves");
  d.innerHTML=`<header><div class="row"><h2>Refresh the shelves</h2><button type="button" class="icon-btn" data-closedrawer aria-label="Close Refresh the shelves">×</button></div><p class="fd-sync" id="shelfIntro"></p></header>
  <div class="fd-said" tabindex="-1"><span id="shelfSaid" role="status"></span><button type="button" class="tool-btn" data-sh="undo" hidden>Undo</button></div>
  <div class="list" id="shelfBody"></div><footer><button type="button" class="tool-btn primary" data-sh="remove" disabled>Choose what to remove</button><button type="button" class="tool-btn" data-sh="finds">New for you</button></footer>`;
  document.body.appendChild(d); return d; })();
{ const _dr=DRAWERS; DRAWERS=()=>_dr().concat(shelfDrawer); }
function shelfRow(b){ const on=SHELF.pick.has(b.id),by=(b.source?[(KINDS[b.kind]||{}).label,b.a===b.t?"":b.a,WINGS[b.w].name]:[b.a,b.y]).filter(Boolean).join(" · ");
  return `<li class="sh-row${on?" on":""}"><div class="sh-what"><h4>${esc(b.t)}</h4>${by?`<p class="fd-by">${esc(by)}</p>`:""}</div>
    <button type="button" class="tool-btn" data-sh="stay" data-id="${esc(b.id)}" aria-label="Stay: ${esc(b.t)}">Stay</button><button type="button" class="tool-btn sh-pick" data-sh="pick" data-id="${esc(b.id)}" aria-pressed="${on}" aria-label="Remove: ${esc(b.t)}">${on?"✓ Remove":"Remove"}</button></li>`; }
function renderShelves(force){ const list=shelfNow(),have=new Set(list.map(b=>b.id)),gone=shelfGone(); SHELF.pick.forEach(id=>{ if(!have.has(id)) SHELF.pick.delete(id); });
  const by=GENRES.map(g=>[g,list.filter(b=>b.w===g&&!b.source)]).concat([["links",list.filter(b=>b.source)]]).filter(x=>x[1].length); if(SHELF.open===null||(SHELF.open!=="gone"&&SHELF.open&&!by.some(x=>x[0]===SHELF.open))) SHELF.open=by.length?by[0][0]:"";
  document.getElementById("shelfIntro").textContent=list.length?`${shelfCount(list)} you don't own and haven't marked, rated or liked. Nothing goes unless you choose it.`:"";
  const S=SHELF.said,said=document.getElementById("shelfSaid"),un=shelfDrawer.querySelector('[data-sh="undo"]'),text=S?S.text:""; if(said.textContent!==text) said.textContent=text; un.hidden=!(S&&S.undo); un.setAttribute("aria-label",S&&S.undo?"Undo: "+S.text:"Undo");
  const n=SHELF.pick.size,go=shelfDrawer.querySelector('[data-sh="remove"]'); go.disabled=!n; go.textContent=n?`Remove ${shelfCount([...SHELF.pick].map(id=>BY_ID[id]))}`:"Choose what to remove";
  const html=(by.length?by.map(([g,L])=>`<details class="fd-later" data-shelf="${g}"${SHELF.open===g?" open":""}><summary>${esc(shelfName(g))} <span class="sh-n">${L.length}</span></summary><ul class="fd-list">${L.map(shelfRow).join("")}</ul></details>`).join(""):`<p class="empty">Everything on these shelves is something you own, marked or chose to keep.</p>`)
    +(gone.length?`<details class="fd-later" data-shelf="gone"${SHELF.open==="gone"?" open":""}><summary>Removed <span class="sh-n">${gone.length}</span></summary><ul class="fd-list">${gone.map(b=>`<li class="sh-row"><div class="sh-what"><h4>${esc(b.t)}</h4>${b.a?`<p class="fd-by">${esc(b.a)}</p>`:""}</div><button type="button" class="tool-btn" data-sh="back" data-id="${esc(b.id)}" aria-label="Put back: ${esc(b.t)}">Put back</button></li>`).join("")}</ul></details>`:"");
  if(!force&&html===SHELF.was) return; SHELF.was=html; const body=document.getElementById("shelfBody"),a=body.contains(document.activeElement)?document.activeElement:null,at=a&&a.dataset.sh?`[data-sh="${a.dataset.sh}"][data-id="${CSS.escape(a.dataset.id)}"]`:"",top=body.scrollTop;
  body.innerHTML=html; body.scrollTop=top; if(at) shelfFocus(at); }
function shelfFocus(sel){ const el=shelfDrawer.querySelector(sel)||shelfDrawer.querySelector(".fd-said"); el.focus({preventScroll:el.classList.contains("fd-said")}); }
let shelfTimer; function shelfChanged(){ clearTimeout(shelfTimer); shelfTimer=setTimeout(()=>{ if(shelfDrawer.classList.contains("open")) renderShelves(); },50); }
window.addEventListener("bookstates",shelfChanged);
function openShelves(){ SHELF.said=null; SHELF.pick.clear(); SHELF.open=null; renderShelves(true); shelfDrawer.querySelector("#shelfBody").scrollTop=0; openDrawer(shelfDrawer); }
shelfDrawer.addEventListener("click",async e=>{
  if(e.target.closest("[data-closedrawer]")){ const inside=shelfDrawer.contains(document.activeElement); closeDrawers(); if(inside){ const o=[document.getElementById("phLib"),document.getElementById("openLib")].find(x=>x&&x.offsetParent); if(o) o.focus({preventScroll:true}); } return; }
  const sum=e.target.closest("summary"); if(sum){ e.preventDefault(); const g=sum.parentNode.dataset.shelf; SHELF.open=SHELF.open===g?"":g; renderShelves(true); shelfFocus(`[data-shelf="${g}"] summary`); return; }
  const t=e.target.closest("[data-sh]"); if(!t||e.detail>1&&t.dataset.sh!=="pick") return; const k=t.dataset.sh,id=t.dataset.id,b=id&&(BY_ID[id]||OFFSHELF[id]);
  if(k==="finds"){ openFinds(); return; }
  if(k==="undo"){ const S=SHELF.said; SHELF.said=null; if(S&&S.undo) S.undo(); renderShelves(true); shelfFocus(".fd-said"); return; }
  if(k==="pick"){ if(!SHELF.pick.delete(id)) SHELF.pick.add(id); renderShelves(true); shelfFocus(`[data-sh="pick"][data-id="${CSS.escape(id)}"]`); return; }
  if(k==="stay"){ const row=t.closest("li"),near=row.nextElementSibling||row.previousElementSibling,next=near&&near.querySelector('[data-sh="stay"]').dataset.id; SHELF.pick.delete(id); shelfStay([id],true);
    SHELF.said={text:`"${b.t}" stays. It won't be listed here again.`,undo:()=>shelfStay([id],false)}; renderShelves(true); shelfFocus(next?`[data-sh="stay"][data-id="${CSS.escape(next)}"]`:".fd-said"); return; }
  if(k==="back"){ shelfRestore([id]); shelfStay([id],true); SHELF.said={text:`"${b.t}" is back on its shelf.`}; renderShelves(true); shelfFocus(".fd-said"); return; }
  if(k==="remove"){ const ids=await shelfRemove([...SHELF.pick]),gone=ids.map(x=>OFFSHELF[x]||{}); SHELF.pick.clear(); SHELF.said=ids.length?{text:`Removed ${shelfCount(gone)}. You can put anything back from Removed.`,undo:()=>shelfRestore(ids)}:null; renderShelves(true); shelfFocus('[data-sh="undo"]'); } });
{ const b=document.createElement("button"); b.type="button"; b.className="tool-btn"; b.dataset.fdShelves=""; b.textContent="Refresh the shelves"; b.onclick=e=>{ e.stopPropagation(); openShelves(); }; findsDrawer.querySelector("footer").appendChild(b); }

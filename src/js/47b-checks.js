/* =====================================================================
   To check, at the foot of New for you (31 Dec 2026, REQ-231 to REQ-236). The rules are in 05e-checks.js.
   Removing goes the same way as Refresh the shelves (61-shelves.js), or takes one of the owner's own additions out; both have Undo.
   ===================================================================== */
const CHECKS_KEY="rotunda-checks-said-v1",CHECKS={list:[],said:store.get(CHECKS_KEY,{})||{},ready:false,open:false};
function checksFromAccount(state){ const M=mergeStay(CHECKS.said,(state["checks-said"]||{}).said); CHECKS.said=M.stay; CHECKS.ready=true; CHECKS.list=(state.checks||{}).list; store.set(CHECKS_KEY,CHECKS.said); if(M.push) checksPush(); findsChanged(); }
function checksPush(){ syncPush("state","checks-said",{said:CHECKS.said}); }
function checksSay(id,on){ CHECKS.said[id]={on,at:nextTime(Date.now(),(CHECKS.said[id]||{}).at)}; store.set(CHECKS_KEY,CHECKS.said); if(CHECKS.ready) checksPush(); }
const checksNow=()=>checksList(CHECKS.list,{dim:DIM,get:id=>BY_ID[id],S:keepState(),said:CHECKS.said,stay:SHELF.stay});
/* was: the section as it is on the page now. It stays open or shut as the owner left it, even when it empties and Undo refills it. */
function checksHTML(was){ if(was) CHECKS.open=was.open; const L=checksNow(); if(!L.length) return "";
  const b=(k,l,c,aria)=>`<button type="button" class="tool-btn" data-fd="${k}" data-id="${esc(c.id)}" aria-label="${esc(aria+": "+c.b.t)}">${l}</button>`;
  return `<details class="fd-later" data-fold="checks"${CHECKS.open?" open":""}><summary>To check</summary><ul class="fd-list">${L.map(c=>`<li class="fd-row" data-check="${esc(c.id)}"><h3>${esc(c.b.t)}</h3>${c.b.a?`<p class="fd-by">${esc(c.b.a)}</p>`:""}<p class="fd-why">${esc(checkReason(c,w=>WINGS[w].name))}</p>
    ${c.b.url&&c.kind!=="dup"?`<a class="fd-src" href="${esc(safeUrl(c.b.url))}" target="_blank" rel="noopener noreferrer">Look at it <span aria-hidden="true">↗</span></a>`:""}
    <div class="fd-acts">${c.kind==="gap"?b("ckleave","OK",c,"OK"):b("ckdrop",c.kind==="dup"?(c.b.w===c.k.w?"Remove one":`Remove from ${esc(WINGS[c.b.w].name)}`):"Remove",c,"Remove")+b("ckleave","Leave it",c,"Leave it")}</div></li>`).join("")}</ul></details>`; }
/* Returns what the panel says next: {text, undo}. */
async function checksAct(k,id){ const c=checksNow().find(x=>x.id===id); if(!c) return null; const t=c.b.t;
  if(k==="ckleave"){ checksSay(id,true); return {text:c.kind==="gap"?`"${t}" stays as it is.`:`"${t}" stays.`,undo:()=>checksSay(id,false),id}; }
  if(c.b.mine){ const aid=c.item.slice(2),a=addList.find(x=>x.id===aid); if(!a) return null; if(readingBook===c.b) try{ await putBack(); }catch(e){}
    const was=HIDDEN.includes(aid); await addRemove(aid);
    return {text:`Removed "${t}".`,undo:()=>{ if(!was&&HIDDEN.includes(aid)){ HIDDEN=HIDDEN.filter(x=>x!==aid); tasteSave(); } addSave(a).catch(e=>console.warn("checks",e)); },id}; }
  const ids=await shelfRemove([c.item]); return ids.length?{text:`Removed "${t}".`,undo:()=>shelfRestore(ids),id}:null; }

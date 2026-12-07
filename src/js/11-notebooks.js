/* ================================================================== */
/* NotebookLM notebooks                                                */
/* ================================================================== */
// NotebookLM has no public API for personal notebooks, so you shelve them by link.
// They are saved to your account through the page's private data store when it is
// available (so they follow you between devices), and in this browser otherwise.
const NB_KEY="reading-room-notebooks-v1";
let nbList=[],nbDb=null,nbMigrated=false,nbEditing=null,nbStatusMsg="";
const nbStatusEl=()=>document.getElementById("nbStatus");
// NotebookLM was renamed Gemini Notebook in July 2026; old notebooklm links still work, and notebooks also open in the Gemini app.
// accepts notebook.google.com, notebooklm.google.com, notebooklm.cloud.google.com (Enterprise) and gemini.google.com
function validNbUrl(u){ try{ const x=new URL(String(u).trim()),h=x.hostname.toLowerCase(); return x.protocol==="https:"&&((/notebook/.test(h)&&/(^|\.)google(\.com)?$/.test(h))||h==="gemini.google.com"); }catch(e){ return false; } }
function cleanNb(n){ if(!n||typeof n!=="object"||!n.id||!validNbUrl(n.url)) return null;
  return {id:String(n.id),title:String(n.title||"Untitled notebook").slice(0,120),url:String(n.url).trim(),w:GENRES.includes(n.w)?n.w:"ai",note:String(n.note||"").slice(0,1200),added:+n.added||0}; }
function nbToBook(n){
  const b={id:"nb_"+n.id,nbId:n.id,nb:true,source:true,kind:"notebook",w:n.w,t:n.title,a:"Your notebook · NotebookLM",url:n.url,cad:"Your research notebook",added:n.added,rank:0,_sig:JSON.stringify(n),
    hook:n.note?(n.note.length>220?n.note.slice(0,217)+"…":n.note):"One of your NotebookLM notebooks, shelved with the books it belongs to.",
    syn:n.note||"No note yet. Choose “Edit this notebook” to record what's in it and why you made it.",
    why:"It's your own research on this subject: the sources you gathered, the questions you asked and any Audio or Video Overviews you made.",
    best:"Open it in NotebookLM (now called Gemini Notebook) to chat with its sources, review your notes or play its Audio Overview."};
  prepSource(b); return b;
}
function newNbId(){ return "n"+Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
function applyNotebooks(){
  const want=new Map(nbList.map(n=>["nb_"+n.id,n]));
  for(let i=BOOKS.length-1;i>=0;i--){ const b=BOOKS[i]; if(!b.nb) continue; const n=want.get(b.id); if(!n||JSON.stringify(n)!==b._sig){ BOOKS.splice(i,1); delete BY_ID[b.id]; } }
  nbList.forEach(n=>{ if(!BY_ID["nb_"+n.id]) BOOKS.push(nbToBook(n)); });
  document.getElementById("nbCount").textContent=nbList.length;
  updateBrand(); if(catOpen()) renderCatalogue(); if(listDrawer.classList.contains("open")) renderMyList(); renderNbDrawer();
  syncNotebooks3D();
}
function syncNotebooks3D(){
  if(!has3D||!scene||!cases.ai) return;
  const touched=new Set();
  books3d.filter(o=>o.b.nb&&BY_ID[o.b.id]!==o.b&&o!==activeBook).forEach(o=>{ touched.add(o.caseKey); disposeBookObj(o); });
  BOOKS.filter(b=>b.nb&&!books3d.some(o=>o.b===b)).forEach(b=>{ makeBookObj(cases[b.w],b); touched.add(b.w); });
  touched.forEach(g=>sortSpecial(g,"links",cases[g].sp.links.mode,false));
}
function saveNbLocal(){ store.set(NB_KEY,nbList); }
async function nbCall(fn){ try{ await fn(); return true; }catch(e){
    if(e&&e.code==="unavailable"){ await new Promise(r=>setTimeout(r,400+Math.random()*600)); try{ await fn(); return true; }catch(e2){ e=e2; } }
    if(e&&e.code==="quota_exceeded"){ nbStatusMsg="Your notebook shelf is full, so this one is only saved in this browser."; }
    else { nbStatusMsg="Notebooks can't be saved to your account from this view, so they're kept in this browser."; nbDb=null; }
    renderNbStatus(); return false; } }
async function nbSave(n){ nbList=nbList.filter(x=>x.id!==n.id).concat([n]); saveNbLocal(); applyNotebooks();
  if(nbDb) await nbCall(()=>nbDb.collection("notebooks").doc(n.id).set({title:n.title,url:n.url,w:n.w,note:n.note,added:n.added})); }
async function removeNotebook(id,title){
  nbList=nbList.filter(x=>x.id!==id); saveNbLocal(); myList=myList.filter(x=>x!=="nb_"+id); saveList(); applyNotebooks();
  toast(`Removed "${title||"notebook"}" from your reading room. It's still safe in NotebookLM.`);
  if(nbDb) await nbCall(()=>nbDb.collection("notebooks").doc(id).delete());
}
async function initNotebooks(){
  nbList=(store.get(NB_KEY,[])||[]).map(cleanNb).filter(Boolean);
  applyNotebooks();
  let db=null;
  try{ if(window.claude&&typeof window.claude.use==="function") db=await window.claude.use("db"); }catch(e){ db=null; }
  if(!db){ nbStatusMsg=""; renderNbStatus(); return; }
  nbDb=db; let settled=false;
  const timer=setTimeout(()=>{ if(!settled){ nbStatusMsg="Your saved notebooks can't be reached yet. Showing the ones saved in this browser."; renderNbStatus(); } },10000);
  try{
    db.collection("notebooks").onSnapshot(snap=>{
      if(!snap.metadata.fromCache&&!settled){ settled=true; clearTimeout(timer); nbStatusMsg=""; renderNbStatus(); }
      const remote=snap.docs.map(d=>cleanNb(Object.assign({},d.data(),{id:d.id}))).filter(Boolean);
      if(!snap.metadata.fromCache&&!nbMigrated){ nbMigrated=true; const ids=new Set(remote.map(n=>n.id)); const localOnly=nbList.filter(n=>!ids.has(n.id));
        if(localOnly.length){ (async()=>{ for(const n of localOnly){ if(!nbDb) break; await nbCall(()=>nbDb.collection("notebooks").doc(n.id).set({title:n.title,url:n.url,w:n.w,note:n.note,added:n.added})); } })(); remote.push(...localOnly); } }
      if(snap.metadata.fromCache&&!remote.length&&nbList.length) return;
      nbList=remote; saveNbLocal(); applyNotebooks();
    },err=>{ settled=true; clearTimeout(timer); nbDb=null; nbStatusMsg="Notebooks are being kept in this browser for now."; renderNbStatus(); });
  }catch(e){ clearTimeout(timer); nbDb=null; }
}
function renderNbStatus(){ const el=nbStatusEl(); if(el) el.textContent=nbStatusMsg; }
function renderNbDrawer(){
  const el=document.getElementById("nbItems"); if(!el) return;
  renderNbStatus();
  if(!nbList.length){ el.innerHTML=`<p class="empty">No notebooks yet. Paste a NotebookLM link above. It will appear on the top shelf of the bookcase you choose, as a blue notebook with a sparkle.</p>`; return; }
  const sorted=nbList.slice().sort((a,b)=>GENRES.indexOf(a.w)-GENRES.indexOf(b.w)||b.added-a.added);
  el.innerHTML=`<div class="nb-sub">On your shelves · ${nbList.length}</div>`+sorted.map(n=>`<div class="nb-item"><b>${esc(n.title)}</b><small>${esc(WINGS[n.w].name)} bookcase · ${esc(hostOf(n.url))}</small>
    <div class="row"><button data-nbgo="${esc(n.id)}">Show on the shelf</button><a href="${esc(safeUrl(n.url))}" target="_blank" rel="noopener noreferrer">Open notebook ↗</a><button data-nbedit="${esc(n.id)}">Edit</button><button data-nbrm="${esc(n.id)}">Remove</button></div></div>`).join("");
}
function fillNbForm(n,wing){
  nbEditing=n?n.id:null;
  document.getElementById("nbFormTitle").textContent=n?"Edit notebook":"Add a notebook";
  document.getElementById("nbSubmit").textContent=n?"Save changes":"Add to my reading room";
  document.getElementById("nbCancel").hidden=!n;
  document.getElementById("nbUrl").value=n?n.url:""; document.getElementById("nbTitle").value=n?n.title:""; document.getElementById("nbNote").value=n?n.note:"";
  document.getElementById("nbWing").value=n?n.w:(wing||(has3D&&cases.ai?currentGenre():"ai"));
}
function openNotebooks(wing,editId){
  const n=editId?nbList.find(x=>x.id===editId):null;
  fillNbForm(n,wing); renderNbDrawer(); openDrawer(nbDrawer);
  setTimeout(()=>document.getElementById(n?"nbTitle":"nbUrl").focus({preventScroll:true}),320);
}
document.getElementById("openNb").onclick=()=>openNotebooks();
document.getElementById("nbCancel").onclick=()=>fillNbForm(null);
document.getElementById("nbForm").onsubmit=async e=>{
  e.preventDefault();
  const url=document.getElementById("nbUrl").value.trim(),title=document.getElementById("nbTitle").value.trim(),w=document.getElementById("nbWing").value,note=document.getElementById("nbNote").value.trim();
  if(!validNbUrl(url)){ nbStatusMsg="That doesn't look like a notebook link. Use the address of a notebook from NotebookLM or Gemini Notebook, for example https://notebook.google.com/notebook/…"; renderNbStatus(); document.getElementById("nbUrl").focus(); return; }
  if(!title){ nbStatusMsg="Give the notebook a title so you can spot it on the shelf."; renderNbStatus(); document.getElementById("nbTitle").focus(); return; }
  const old=nbEditing?nbList.find(x=>x.id===nbEditing):null;
  if(!old&&nbList.some(x=>x.url===url)){ nbStatusMsg="That notebook is already on your shelves."; renderNbStatus(); return; }
  const n=cleanNb({id:old?old.id:newNbId(),title,url,w,note,added:old?old.added:Date.now()});
  nbStatusMsg=""; fillNbForm(null,w);
  await nbSave(n);
  toast(old?`Updated "${n.title}"`:`"${n.title}" is now on the Links & notebooks shelf of the ${WINGS[n.w].name} bookcase`);
};
document.getElementById("nbItems").addEventListener("click",e=>{
  const go=e.target.closest("[data-nbgo]"); if(go){ const b=BY_ID["nb_"+go.dataset.nbgo]; if(b){ closeDrawers(); visitBook(b); } return; }
  const ed=e.target.closest("[data-nbedit]"); if(ed){ openNotebooks(null,ed.dataset.nbedit); return; }
  const rm=e.target.closest("[data-nbrm]"); if(rm){ if(!rm.classList.contains("armed")){ rm.classList.add("armed"); rm.textContent="Tap again to remove"; return; }
    const n=nbList.find(x=>x.id===rm.dataset.nbrm); removeNotebook(rm.dataset.nbrm,n&&n.title); }
});


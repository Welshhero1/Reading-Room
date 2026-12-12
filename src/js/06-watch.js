/* Where to watch (Screening Room). Pure functions: no DOM, unit-tested in tests/watch.spec.js.
 A title lists the UK services it is on in b.on, and may give the exact title page for a service in b.links.
 A link opens outside the room; on a phone or tablet with the service's app, the service's own web link usually opens the app.
 The room cannot press play inside another app: a title page link opens the title there, ready to play.
 search: only where a public search address is known to work. Disney+ has none (its search pages return 404 when
 signed out, checked 12 Dec 2026); HBO Max sends signed-out searches to its marketing site; ITV refuses automated
 checks. Those three open the service's home page when the title's own page is not known. */
const SERVICES={
  "Netflix":    {home:"https://www.netflix.com/",           search:"https://www.netflix.com/search?q=",              hosts:["netflix.com"]},
  "Prime Video":{home:"https://www.amazon.co.uk/primevideo", search:"https://www.amazon.co.uk/s?i=instant-video&k=", hosts:["amazon.co.uk","primevideo.com"]},
  "Apple TV":   {home:"https://tv.apple.com/gb",             search:"https://tv.apple.com/gb/search?term=",           hosts:["tv.apple.com"]},
  "Disney+":    {home:"https://www.disneyplus.com/en-gb",                                                             hosts:["disneyplus.com"]},
  "HBO Max":    {home:"https://play.hbomax.com/",                                                                     hosts:["hbomax.com"]},
  "BBC iPlayer":{home:"https://www.bbc.co.uk/iplayer",       search:"https://www.bbc.co.uk/iplayer/search?q=",        hosts:["bbc.co.uk"]},
  "ITVX":       {home:"https://www.itv.com/watch",                                                                    hosts:["itv.com"]},
  "YouTube":    {home:"https://www.youtube.com/",            search:"https://www.youtube.com/results?search_query=",  hosts:["youtube.com","youtu.be"]},
};
const SVC_ALIAS={"Apple TV+":"Apple TV","Amazon Prime Video":"Prime Video","Amazon Prime":"Prime Video","ITV":"ITVX","ITV X":"ITVX","Max":"HBO Max","iPlayer":"BBC iPlayer"};
/* The owner's services (12 Dec 2026). HBO Max is taken from Christmas 2026. */
const MY_SERVICES=["Netflix","Prime Video","Apple TV","Disney+","HBO Max","BBC iPlayer","ITVX"];
const svcName=n=>{ const s=String(n||"").trim(); return SVC_ALIAS[s]||s; };
/* A direct link is used only if it is https, on that service's own site, and for one title (not a channel or home page).
 Prime Video title pages carry the title in the query: watch.amazon.co.uk/detail?gti=… */
function svcLinkOk(svc,url){
  const S=SERVICES[svc]; if(!S||typeof url!=="string") return false;
  let u; try{ u=new URL(url); }catch(e){ return false; }
  return u.protocol==="https:"&&S.hosts.some(h=>u.hostname===h||u.hostname.endsWith("."+h))&&!/\/channel\//.test(u.pathname)&&(u.pathname.replace(/\/+$/,"").split("/").filter(Boolean).length>=2||/^\/detail\/?$/.test(u.pathname)&&u.searchParams.has("gti"));
}
/* One entry per known service the title is on: your services first, in MY_SERVICES order. */
function watchLinks(b,mine){
  mine=mine||MY_SERVICES; const q=encodeURIComponent((b&&(b.watch||b.t))||""),links=(b&&(b.links||b.onUrl))||{},seen={};
  const out=(Array.isArray(b&&b.on)?b.on:[]).map(svcName).filter(s=>SERVICES[s]&&!seen[s]&&(seen[s]=1)).map(svc=>{
    const raw=links[svc]||Object.keys(links).filter(k=>svcName(k)===svc).map(k=>links[k])[0],direct=svcLinkOk(svc,raw);
    const S=SERVICES[svc],how=direct?"title":S.search?"search":"home";
    return {svc,url:how==="title"?raw:how==="search"?S.search+q:S.home,how,direct,mine:mine.includes(svc)};
  });
  const rank=s=>{ const i=mine.indexOf(s); return i<0?99:i; };
  return out.sort((x,y)=>rank(x.svc)-rank(y.svc));
}
const onMyServices=(b,mine)=>watchLinks(b,mine).some(l=>l.mine);
/* The service "Start watching" opens: one of your services, preferring one with the title's own page
 (so the app opens on the title) to a search or home page. None if the title is not on your services. */
function startWatchLink(b,mine){ const L=watchLinks(b,mine).filter(l=>l.mine); return L.find(l=>l.direct)||L[0]||null; }

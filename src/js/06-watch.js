/* Where to watch (Screening Room). Pure functions: no DOM, unit-tested in tests/watch.spec.js.
 A title lists the UK services it is on in b.on, and may give the exact title page for a service in b.links.
 A link opens outside the room; on a phone or tablet with the service's app, the service's own web link usually opens the app.
 The room cannot press play inside another app: a title page link opens the title there, ready to play.
 Search URLs for Disney+, HBO Max and ITVX were not checked on 12 Dec 2026 (their sites were blocked from the build session). */
const SERVICES={
  "Netflix":    {search:"https://www.netflix.com/search?q=",                 hosts:["netflix.com"]},
  "Prime Video":{search:"https://www.amazon.co.uk/s?i=instant-video&k=",    hosts:["amazon.co.uk","primevideo.com"]},
  "Apple TV":   {search:"https://tv.apple.com/gb/search?term=",              hosts:["tv.apple.com"]},
  "Disney+":    {search:"https://www.disneyplus.com/en-gb/search?q=",        hosts:["disneyplus.com"]},
  "HBO Max":    {search:"https://play.hbomax.com/search?q=",                 hosts:["hbomax.com"]},
  "BBC iPlayer":{search:"https://www.bbc.co.uk/iplayer/search?q=",           hosts:["bbc.co.uk"]},
  "ITVX":       {search:"https://www.itv.com/watch/search?q=",               hosts:["itv.com"]},
  "YouTube":    {search:"https://www.youtube.com/results?search_query=",     hosts:["youtube.com","youtu.be"]},
};
const SVC_ALIAS={"Apple TV+":"Apple TV","Amazon Prime Video":"Prime Video","Amazon Prime":"Prime Video","ITV":"ITVX","ITV X":"ITVX","Max":"HBO Max","iPlayer":"BBC iPlayer"};
/* The owner's services (12 Dec 2026). HBO Max is taken from Christmas 2026. */
const MY_SERVICES=["Netflix","Prime Video","Apple TV","Disney+","HBO Max","BBC iPlayer","ITVX"];
const svcName=n=>{ const s=String(n||"").trim(); return SVC_ALIAS[s]||s; };
/* A direct link is used only if it is https and on that service's own site. */
function svcLinkOk(svc,url){
  const S=SERVICES[svc]; if(!S||typeof url!=="string") return false;
  let u; try{ u=new URL(url); }catch(e){ return false; }
  return u.protocol==="https:"&&S.hosts.some(h=>u.hostname===h||u.hostname.endsWith("."+h));
}
/* One entry per known service the title is on: your services first, in MY_SERVICES order. */
function watchLinks(b,mine){
  mine=mine||MY_SERVICES; const q=encodeURIComponent((b&&(b.watch||b.t))||""),links=(b&&(b.links||b.onUrl))||{},seen={};
  const out=(Array.isArray(b&&b.on)?b.on:[]).map(svcName).filter(s=>SERVICES[s]&&!seen[s]&&(seen[s]=1)).map(svc=>{
    const raw=links[svc]||Object.keys(links).filter(k=>svcName(k)===svc).map(k=>links[k])[0],direct=svcLinkOk(svc,raw);
    return {svc,url:direct?raw:SERVICES[svc].search+q,direct,mine:mine.includes(svc)};
  });
  const rank=s=>{ const i=mine.indexOf(s); return i<0?99:i; };
  return out.sort((x,y)=>rank(x.svc)-rank(y.svc));
}
const onMyServices=(b,mine)=>watchLinks(b,mine).some(l=>l.mine);

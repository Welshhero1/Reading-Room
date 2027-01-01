/* =====================================================================
   Supernovas, pictures only (1 Jan 2027, REQ-273 to REQ-278): a sun that grows with what is finished, swells and reddens when all of it
   is, and, when set off, falls in, bursts and leaves a glowing cloud with a small white star in it. 70-constellation.js says when.
   ===================================================================== */
const NOVA_SECS=6.2,novaEase=x=>{ x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); },novaMix=(a,b,k)=>new THREE.Color(a).lerp(new THREE.Color(b),Math.min(1,Math.max(0,k)));
/* The cloud: a shell of glowing threads, red outside and blue-green within, as in the Crab Nebula, tinted with its bookcase's colour. */
function novaCloud(A,cam,hue){ const U={p:{value:0},i:{value:0},t:{value:0},c:{value:new THREE.Color(hue)}},m=new THREE.Mesh(new THREE.PlaneGeometry(34,34),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,
    vertexShader:"varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:A.NOISE+`
varying vec2 v;uniform float p,i,t;uniform vec3 c;
void main(){float r=length(v),P=max(.02,p*.82);vec2 q=v/P;float R=length(q);if(R>1.35||i<.01)discard;
 float w=fb(q*1.7+4.+t*.01),e=(w-.5)*.55;vec2 k=q+vec2(fb(q*2.6+9.),fb(q*2.6+31.))*.5;float f=pow(rg(k*2.3),3.2);
 float a=R+e,shell=exp(-pow((a-.8)*6.5,2.)),rim=exp(-pow((a-.97)*20.,2.)),mid=exp(-pow((a-.52)*4.2,2.)),core=exp(-R*R*7.);
 vec3 red=vec3(1.,.36,.26),teal=vec3(.34,.86,.9),gold=vec3(1.,.8,.5);
 vec3 o=red*shell*(.25+1.9*f)+c*mid*(.16+1.25*f)+teal*core*(.12+.55*w)+gold*rim*(.1+.9*f)+mix(red,c,.5)*smoothstep(1.,.2,a)*.1;
 o*=smoothstep(1.3,1.02,R)*i*(.75+.5*w);gl_FragColor=vec4(o,1.);}`}));
  m.name="nova-cloud"; m.renderOrder=3; m.frustumCulled=false; m.set=(p,i)=>{ U.p.value=p; U.i.value=i; }; m.face=t=>{ U.t.value=t; m.quaternion.copy(cam.quaternion); }; return m; }
/* A group's sun. o: {hue, n: how many items, f: finished so far, 0 to 1, ready, cloud: a cloud from an earlier star, x(): seconds since it
   went off, or -1, mem: where it had got to, so that it grows smoothly across redraws, still}. Returns {tick(t), push(i)}. */
function novaStar(A,cam,G,lamp,o){ const S=spaceSun(o.n),ball=new THREE.Mesh(new THREE.SphereGeometry(1,40,28),new THREE.MeshBasicMaterial({color:S.colour})),halo=A.spr(A.glow,new THREE.Color(o.hue).lerp(new THREE.Color("#fff"),.15),9,.95),
    hot=A.spr(A.glow,"#ffb070",6,0),flash=A.spr(A.glow,"#fff4e2",1,0),rem=A.spr(A.spike,"#eaf1ff",3.4,0),cloud=o.cloud||o.ready||o.x()>=0?novaCloud(A,cam,o.hue):null; let last=0;
  ball.name="sun"; halo.name="sunGlow"; flash.material.depthTest=rem.material.depthTest=false; flash.renderOrder=6; rem.renderOrder=7; G.add(halo,hot,ball,flash,rem); if(cloud) G.add(cloud);
  const to=()=>[o.f,o.ready?1:0],mem=o.mem; if(mem.f==null||o.still) [mem.f,mem.r]=to();
  const tick=t=>{ const now=performance.now(),dt=Math.min(.05,(now-(last||now))/1000),k=o.still?1:1-Math.exp(-dt*1.5),[f,r]=to(); last=now; mem.f+=(f-mem.f)*k; mem.r+=(r-mem.r)*k;
    const x=o.x(),red=novaEase(x>=0?1:mem.r),beat=o.still?0:Math.sin(now/620)*.035*red; let size=(S.r*(1+.25*mem.f)+red*1.35)*(1+beat),col=novaMix(S.colour,"#fff9ff",mem.f*.7).lerp(new THREE.Color("#ff8f52"),red);
    if(x<0){ halo.material.opacity=.95*(1-.5*red); hot.scale.setScalar(6+red*11); hot.material.opacity=red*.8; flash.material.opacity=rem.material.opacity=0; lamp.intensity=1.5; if(cloud) cloud.set(1,o.cloud?.4:0); }
    else { const fall=novaEase(x/1.1),burst=novaEase((x-1.1)/.45),fade=novaEase((x-1.7)/2.3),grow=1-Math.pow(1-Math.min(1,Math.max(0,(x-1.15)/4.6)),2.6);
      size*=1-.9*fall; col=novaMix("#ff8f52","#ffffff",fall); halo.material.opacity=.95*(1-novaEase((x-.5)/.8)); hot.material.opacity=.8*(1-fall);
      flash.scale.setScalar(2+burst*58+fade*14); flash.material.opacity=x<1.1?fall*.25:.92*burst*(1-fade); cloud.set(grow,novaEase((x-1.25)/1.1)*(1.35-.35*novaEase((x-3)/3))); rem.material.opacity=novaEase((x-3)/1.6)*.95; lamp.intensity=1.5+3*burst*(1-fade)-.9*novaEase((x-3)/2); }
    ball.visible=x<1.3; ball.scale.setScalar(Math.max(.01,size)); ball.material.color.copy(col); if(cloud) cloud.face(t); };
  tick(0); return {tick,push:i=>1+.08*novaEase((o.x()-1.25-i*.14)/.5)}; }   /* the blast nudges each planet outwards in turn */

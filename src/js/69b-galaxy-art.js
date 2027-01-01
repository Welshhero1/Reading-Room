/* =====================================================================
   The space view, pictures only (31 Dec 2026). Everything here is drawn by the page itself, for one renderer: a deep field after the
   James Webb telescope (small distant galaxies, a cluster bending the light behind it, near stars with Webb's six spikes), each room's
   galaxy, the black hole at a galaxy's Core, planets with rings and moons, and the stations. 70-constellation.js puts them together.
   ===================================================================== */
function galaxyArt(rd){ let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; },gs=()=>(rnd()+rnd()+rnd()-1.5)/1.5,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return new THREE.CanvasTexture(c)};
const glow=tex(128,128,(x,w)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,255,255,.85)');g.addColorStop(.3,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)});
const soft=tex(64,64,(x,w)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)});
const bands=[0,1,2,3].map(k=>tex(128,64,(x,w,h)=>{x.fillStyle='#ddd';x.fillRect(0,0,w,h);for(let i=0;i<(k===1?40:16);i++){const v=130+rnd()*125|0;x.fillStyle=`rgba(${v},${v},${v},.5)`;if(k===1||k===3){x.beginPath();x.arc(rnd()*w,rnd()*h,2+rnd()*9,0,7);x.fill()}else x.fillRect(0,rnd()*h,w,1+rnd()*7)}}));
const spr=(m,c,s,o=1)=>{const p=new THREE.Sprite(new THREE.SpriteMaterial({map:m,color:new THREE.Color(c),transparent:true,opacity:o,depthWrite:false,blending:THREE.AdditiveBlending}));p.scale.set(s,s,1);return p};
/* the plain starry sky, kept for the solar systems */
const plain=new THREE.Group(),deep=new THREE.Group();
{const n=1600,p=new Float32Array(n*3),q=new Float32Array(n*3);for(let i=0;i<n;i++){const v=V(gs(),gs(),gs()).normalize().multiplyScalar(380+rnd()*60);p.set([v.x,v.y,v.z],i*3);new THREE.Color(spaceStar(i)).toArray(q,i*3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(q,3));plain.add(new THREE.Points(g,new THREE.PointsMaterial({vertexColors:true,size:3.4,map:soft,transparent:true,opacity:.95,depthWrite:false})))}
/* the deep field: about seventeen thousand small galaxies, drawn as points */
const NOISE=`precision highp float;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float rg(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*(1.-abs(2.*vn(p)-1.));p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}`;
const spike=tex(512,512,x=>{x.globalCompositeOperation='lighter';x.translate(256,256);const ray=(a,l,w,o)=>{x.save();x.rotate(a);const g=x.createLinearGradient(0,0,l,0);g.addColorStop(0,`rgba(255,255,255,${o})`);g.addColorStop(.25,`rgba(255,255,255,${o*.45})`);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.beginPath();x.moveTo(0,-w);x.lineTo(l,0);x.lineTo(0,w);x.fill();x.restore()};
  for(let k=0;k<6;k++){const a=Math.PI/6+k*Math.PI/3;ray(a,250,5,.9);ray(a,120,11,.25)}ray(0,95,3.5,.5);ray(Math.PI,95,3.5,.5);
  const g=x.createRadialGradient(0,0,0,0,0,120);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.09,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(-120,-120,240,240)});
{const pos=[],col=[],inf=[],pick=[['#ffb27a',.3],['#ff7f4a',.16],['#fff0d8',.26],['#a9c8ff',.2],['#ff5236',.08]],hue=()=>{let x=rnd();for(const [c,w] of pick){if((x-=w)<0)return new THREE.Color(c)}return new THREE.Color('#fff')};
 const put=(v,c,size,kind,ang,ratio,b)=>{pos.push(v.x,v.y,v.z);col.push(c.r*b,c.g*b,c.b*b);inf.push(size,kind,ang,ratio)};
 for(let i=0;i<17000;i++){const v=V(gs(),gs(),gs()).normalize().multiplyScalar(400),x=rnd(),z=x<.62?3+rnd()*3:x<.93?6+rnd()*9:15+rnd()*27,c=hue();put(v,c,z,z>13&&rnd()<.6?1:0,rnd()*6.28,z>13?.3+rnd()*.7:.2+rnd()*.8,.7+rnd()*.7)}
 const lens=pos.length/3;
 /* a cluster of golden galaxies bending the light of those behind it into arcs */
 const D=V(0,-Math.sin(1.02),-Math.cos(1.02)),X=V(1,0,0),Y=V(0,1,0).addScaledVector(D,-D.y).normalize(),at=(x,y)=>D.clone().multiplyScalar(400).addScaledVector(X,x).addScaledVector(Y,y);
 for(let i=0;i<34;i++){const q=Math.pow(rnd(),1.3)*58,a=rnd()*6.28;put(at(Math.cos(a)*q,Math.sin(a)*q*.7),new THREE.Color(rnd()<.8?'#ffe6bf':'#ffc48a'),i<2?48-i*14:7+rnd()*13,0,rnd()*6.28,.55+rnd()*.45,.95)}
 for(let i=0;i<7;i++){const a=[.3,.9,2.5,3.3,3.6,4.9,5.6][i],q=17+rnd()*38;put(at(Math.cos(a)*q,Math.sin(a)*q*.8),new THREE.Color(rnd()<.6?'#ff9a5c':'#a8d0ff'),22+rnd()*34,2,a,1,.35+rnd()*.35)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('tint',new THREE.Float32BufferAttribute(col,3));g.setAttribute('inf',new THREE.Float32BufferAttribute(inf,4));
 const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{k:{value:1},px:{value:rd.getPixelRatio()}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:'attribute vec3 tint;attribute vec4 inf;varying vec3 c;varying vec4 q;uniform float px;void main(){c=tint;q=inf;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=inf.x*px;}',
  fragmentShader:`precision highp float;varying vec3 c;varying vec4 q;uniform float k;void main(){vec2 p=(gl_PointCoord-.5)*2.;p.y=-p.y;float s=sin(q.z),o=cos(q.z);p=vec2(o*p.x+s*p.y,-s*p.x+o*p.y);float I;vec3 t=c;
   if(q.y>1.5){vec2 e=vec2(p.x+1.6,p.y);float d=length(e)-1.75;I=exp(-d*d*500.)*smoothstep(.75,.1,abs(p.y))*.9;}
   else{p.y/=q.w;float r=length(p);I=(exp(-7.5*pow(r,.75))*2.2+exp(-r*4.)*.35)*smoothstep(1.,.6,r);if(q.y>.5){float a=atan(p.y,p.x);float w=.5+.5*cos(2.*(a-3.2*log(r+.05)));I=I*.75+w*w*exp(-r*3.1)*.75*smoothstep(1.,.5,r);t=mix(vec3(1.,.85,.65),c,smoothstep(.05,.4,r));}}
   gl_FragColor=vec4(t*I*k,1.);}`}));m.frustumCulled=false;m.userData.lens=lens;deep.add(m);
 for(let i=0;i<150;i++){const x=rnd(),z=x<.72?11+rnd()*14:x<.94?28+rnd()*24:62+rnd()*30,t=spr(spike,['#cfe0ff','#ffffff','#ffd9ae','#ffb98a'][rnd()*4|0],z,.95);t.position.copy(V(gs(),gs(),gs()).normalize().multiplyScalar(385));deep.add(t)}}
/* a room's galaxy, painted once on the graphics chip, then used as a picture */
const bake=(R,size,tint)=>{const T=new THREE.WebGLRenderTarget(size,size,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{arm:{value:SPACE_ARMS[R].map(c=>new THREE.Color(c))},seed:{value:CAT_DIMS.indexOf(R)*17.3+2},tint:{value:tint}},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:NOISE+`varying vec2 v;uniform vec3 arm[4];uniform float seed,tint;
 void main(){vec2 p=vec2(v.x,-v.y)*38.,o=vec2(seed);float r=length(p);vec2 w2=p+(vec2(fb(p*.16+o),fb(p*.16+o+31.))-.5)*r*.32;float rr=max(length(w2),.4);
  float ph=(atan(w2.y,w2.x)-log(rr/${SPACE_R0.toFixed(1)})/${SPACE_B.toFixed(4)})/1.5708,id=floor(ph+.5),u=ph-id,w=u*1.5708*rr*.375,m=mod(id,4.);
  vec3 ac=m<.5?arm[0]:m<1.5?arm[1]:m<2.5?arm[2]:arm[3];
  float s=.85+rr*.062,ridge=exp(-w*w/(s*s)),wide=exp(-w*w/(s*s*5.)),edge=smoothstep(36.,20.,r)*smoothstep(2.,6.,r);
  float cl=fb(p*.55+o),fil=rg((p+(vec2(fb(p*.5+o*3.),fb(p*.5+o*4.))-.5)*5.)*.3+o*2.)*(.55+.75*fb(p*.22+o*5.)),fine=rg(p*1.3+o),den=smoothstep(.28,.75,cl);
  vec3 blue=mix(vec3(.62,.78,1.),ac,tint),dustc=mix(vec3(1.,.5,.24),ac,tint*.45);
  vec3 c=blue*ridge*(.16+1.25*den*den+.35*fine*fine)*edge;
  c+=dustc*wide*pow(min(fil,1.),3.6)*1.5*edge;                                  /* glowing threads of dust, as the infrared shows them */
  c+=mix(vec3(.75,.72,.8),ac,tint*.5)*.13*exp(-r/15.)*smoothstep(37.,18.,r)*(.6+.8*cl);
  float lane=exp(-pow((w+s*.8)/(s*.42),2.))*smoothstep(.3,.62,fil);c*=1.-.72*lane*smoothstep(3.,7.,r);
  c+=vec3(1.,.84,.6)*(exp(-r*r/7.)*1.5+exp(-r/2.6)*.75);
  for(int k=0;k<2;k++){float g=k==0?1.5:.55;vec2 t=p/g+o*float(k+1),i=floor(t);float h=h2(i);vec2 f=fract(t)-.2-.6*vec2(h2(i+9.),h2(i+23.));float d=dot(f,f)*g*g;
   if(k==0){if(h>.86)c+=mix(vec3(1.,.36,.42),vec3(.75,.88,1.),step(.95,h))*exp(-d*26.)*ridge*edge*1.5;}else if(h>.72)c+=mix(vec3(1.,.8,.6),vec3(.85,.93,1.),h2(i+5.))*exp(-d*190.)*(.25+ridge)*edge*(h-.6)*3.;}
  gl_FragColor=vec4(1.-exp(-c*1.55),1.);}`}));
 const S2=new THREE.Scene(),c2=new THREE.Camera();S2.add(q);q.frustumCulled=false;rd.setRenderTarget(T);rd.render(S2,c2);rd.setRenderTarget(null);q.geometry.dispose();q.material.dispose();T.texture.anisotropy=Math.min(8,rd.capabilities.getMaxAnisotropy());return T};
const disc=(tx,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(76*k,76*k),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;return m};
/* The black hole: a dark ball with its disc of gas. The ball hides what is behind it and the near side of the disc passes in front; the side
   turning towards you is brighter, and the gas goes round at the same rate as anything else that far out (spaceTurn). */
function hole(s){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.SphereGeometry(s,40,28),new THREE.MeshBasicMaterial({color:0})));
  const U={t:{value:0}};const d=new THREE.Mesh(new THREE.RingGeometry(s*1.35,s*3.6,128,1),new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   vertexShader:'varying vec2 p;varying vec3 w;void main(){p=position.xy/'+s.toFixed(3)+';vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
   fragmentShader:'uniform float t;varying vec2 p;varying vec3 w;void main(){float r=length(p),a=atan(p.y,p.x)+(-t)*'+(2.2/Math.pow(s,1.5)).toFixed(3)+'/pow(r,1.5);float n=.7+.3*sin(a*3.+r*9.)*sin(a*2.-r*5.);float I=smoothstep(1.35,1.6,r)*pow(1.5/r,1.8)*smoothstep(3.6,2.6,r)*n;vec3 v=normalize(vec3(w.z,0.,-w.x));float D=pow(1.+.4*dot(v,normalize(cameraPosition-w)),3.);vec3 c=mix(vec3(1.,.93,.8),vec3(1.,.55,.25),clamp((r-1.4)/2.,0.,1.));gl_FragColor=vec4(c*I*D*1.3,1.);}'}));
  d.rotation.x=-Math.PI/2;g.add(d);const ph=spr(tex(128,128,(x)=>{x.strokeStyle='#ffd890';x.lineWidth=3;x.shadowColor='#ffc870';x.shadowBlur=9;x.beginPath();x.arc(64,64,40,0,7);x.stroke()}),'#fff',s*3.45);g.add(ph);g.tick=t=>{U.t.value=t};return g}
const station=()=>{const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xcfd6e6,roughness:.5,metalness:.4}),p=new THREE.MeshStandardMaterial({color:0x3d63b8,roughness:.4,emissive:0x0c1f4a}),b=(w,h,d,x,mt)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt);q.position.x=x;g.add(q)};b(.5,.5,1.1,0,m);b(2.6,.08,.08,0,m);[-1.15,1.15].forEach(x=>b(.9,.04,1.3,x,p));return g};
/* A planet is lit by its own sun. A gold ring means yours; finished ones have a pale halo; moons are a series' books or standout tracks. */
const SIZE={Short:.42,Medium:.58,Long:.78};
function planet(it,hue,ticks){ const rnd=rngFrom(it.id); const g=new THREE.Group(),s=(SIZE[it.b.len]||.58)*(it.b.series?1.25:1),c=new THREE.Color(hue).offsetHSL((rnd()-.5)*.22,-.1+rnd()*.15,.02+(rnd()-.5)*.18),done=it.st==='done';
  g.add(new THREE.Mesh(new THREE.SphereGeometry(s,32,22),new THREE.MeshStandardMaterial({color:c,map:bands[rnd()*4|0],roughness:.9})));
  if(it.own){const q=new THREE.Mesh(new THREE.RingGeometry(s*1.4,s*2,56),new THREE.MeshBasicMaterial({color:0xf2cf6b,side:THREE.DoubleSide,transparent:true,opacity:.85}));q.rotation.set(-1.25,.25,0);g.add(q)}
  if(done)g.add(spr(glow,'#ffffff',s*5.5,.42));
  if(it.b.fresh)g.add(spr(glow,'#bff1ff',s*5,.35));
  g.moons=[];it.moons.forEach((m,k)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(s*.17,14,10),new THREE.MeshStandardMaterial({color:m.own?0xf2cf6b:0xcfcbd8,roughness:.9})),mr=s*(2.25+k*.42);g.add(o);g.moons.push({m,o});const mv=t=>{const a=k*2.1-t*1.5/Math.pow(1+k*.3,1.5);o.position.set(Math.cos(a)*mr,Math.sin(a)*mr*.18,Math.sin(a)*mr)};ticks.push(mv)});
  g.size=s;return g}
return {NOISE,V,rnd,gs,tex,glow,soft,spike,spr,plain,deep,bake,disc,hole,station,planet}; }

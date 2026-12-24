// How the game looks: toon light, glow, a mood for each map, and the small simulations (cloth, fairy lights, dust, water, warm air).
import * as THREE from 'three';
import{EffectComposer}from'three/addons/postprocessing/EffectComposer.js';
import{ShaderPass}from'three/addons/postprocessing/ShaderPass.js';
import{RenderPass}from'three/addons/postprocessing/RenderPass.js';
import{UnrealBloomPass}from'three/addons/postprocessing/UnrealBloomPass.js';
import{OutputPass}from'three/addons/postprocessing/OutputPass.js';
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- toon material with a soft edge of light ---------- */
const steps=new THREE.DataTexture(new Uint8Array([88,150,205,255]),4,1,THREE.RedFormat);steps.minFilter=steps.magFilter=THREE.NearestFilter;steps.needsUpdate=true;
const RIM={value:new THREE.Color('#ffb27a')},rimmed=s=>{s.uniforms.rimC=RIM;s.fragmentShader='uniform vec3 rimC;\n'+s.fragmentShader.replace('#include <opaque_fragment>','float rimF=1.-abs(dot(normal,normalize(vViewPosition)));if(rimF>0.&&rimF<=1.)outgoingLight+=rimC*rimF*rimF*rimF*.3;\n#include <opaque_fragment>')};
export function toon(color,o={}){const{roughness,metalness,flatShading,...rest}=o,m=new THREE.MeshToonMaterial({color,gradientMap:steps,...rest});m.onBeforeCompile=rimmed;m.customProgramCacheKey=()=>'rim';return m}
// a colour bright enough to glow
export const glow=(color,k=2.4,o={})=>new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(k),...o});

/* ---------- moods ---------- */
export const MOODS={
  sunset:{sun:'#ffbe85',sunK:2.9,from:[16,30,9],sky:'#cfc4ff',ground:'#e0905c',air:1.75,fog:'#f2b48c',near:80,far:260,top:'#4b5fc4',low:'#ffb07a',rim:'#ffb27a',window:'#ffd2a0',windowK:1.25,shafts:.17,lamps:9,expo:1.08,stars:0},
  day:{sun:'#fff0cc',sunK:1.75,from:[14,32,12],sky:'#bfe0ff',ground:'#86a862',air:1.05,fog:'#9fd2f2',near:110,far:400,top:'#1f6fd0',low:'#a5dcfa',rim:'#6b5a34',window:'#ffffff',windowK:1,shafts:0,lamps:0,expo:.95,stars:0},
  night:{sun:'#8fa8ff',sunK:1.15,from:[-12,32,10],sky:'#7c7cf0',ground:'#5a2a74',air:.95,fog:'#2c2358',near:45,far:180,top:'#0d1030',low:'#4a2f7a',rim:'#7fd6ff',window:'#6f86ff',windowK:.75,shafts:.045,lamps:34,expo:1.2,stars:1}};
const BULBS={day:['#fff'],sunset:['#ffd27a','#ffb35c','#ffe3a8'],night:['#ff6ec7','#5ce1ff','#ffd95e','#8dff9a','#b48cff']};

export function createFx({gl,scene,cam,sun,hemi,room}){
  let mood=MOODS.sunset,name='sunset',good=3,slow=0,frames=0;
  const composer=new EffectComposer(gl,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:2})),bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.55,.55,1);
  composer.addPass(new RenderPass(scene,cam));composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec4 c=texture2D(tDiffuse,u);bvec3 ok=lessThan(abs(c.rgb),vec3(60000.));gl_FragColor=vec4(ok.x&&ok.y&&ok.z?c.rgb:vec3(0.),1.);}'}));composer.addPass(bloom);composer.addPass(new OutputPass());
  // sky
  const skyU={top:{value:new THREE.Color()},low:{value:new THREE.Color()},stars:{value:0},time:{value:0}};
  const sky=new THREE.Mesh(new THREE.SphereGeometry(330,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
    vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 top,low;uniform float stars,time;varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}void main(){float k=clamp(d.y*1.3+.1,0.,1.);vec3 c=mix(low,top,k);vec3 g=floor(d*90.);float s=step(.994,h(g))*(1.-smoothstep(0.,.45,length(fract(d*90.)-.5)));c+=stars*s*k*(1.4+sin(time*2.+h(g)*40.));gl_FragColor=vec4(c,1.);}'}));scene.add(sky);
  // dust that drifts, and swirls when somebody rushes past
  const ND=420,dp=new Float32Array(ND*3),dv=new Float32Array(ND*3),dg=new THREE.BufferGeometry(),BOX=34;for(let i=0;i<ND*3;i++)dp[i]=rnd(-BOX/2,BOX/2);dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
  const dustM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color('#ffd9a0')},time:{value:0},px:{value:700}},
    vertexShader:'uniform float time,px;varying float a;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float r=fract(sin(float(gl_VertexID)*12.99)*4375.5);a=(.35+.65*sin(time*(.6+r)+r*40.))*smoothstep(1.5,5.,-m.z)*(1.-smoothstep(12.,26.,-m.z));gl_PointSize=(.05+.07*r)*px/-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader:'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5||a<=0.)discard;gl_FragColor=vec4(c*1.3,a*(1.-smoothstep(0.,.5,d))*.8);}'});
  const dust=new THREE.Points(dg,dustM);dust.frustumCulled=false;scene.add(dust);
  // rising water
  const waterU={time:{value:0},a:{value:new THREE.Color('#1c6fb8')},b:{value:new THREE.Color('#7ff3ff')}},water=new THREE.Mesh(new THREE.PlaneGeometry(room*2,room*2,70,70).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,uniforms:waterU,
    vertexShader:'uniform float time;varying vec2 u;varying float h;void main(){vec3 p=position;u=p.xz;h=sin(p.x*.45+time*1.7)*.16+sin(p.z*.6-time*1.3)*.14+sin((p.x+p.z)*1.1+time*2.6)*.06;p.y+=h;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader:'uniform vec3 a,b;uniform float time;varying vec2 u;varying float h;void main(){vec2 q=u*.42;for(int i=0;i<3;i++)q+=vec2(sin(q.y*1.7+time*.7),cos(q.x*1.5-time*.6))*.42;float c=smoothstep(.72,.98,sin(q.x*2.)*.5+.5)*smoothstep(.5,.95,sin(q.y*2.)*.5+.5);vec3 k=mix(a,b,clamp(h*1.4+.32,0.,1.))+b*c*1.3;gl_FragColor=vec4(k,.82);}'}));water.visible=false;water.frustumCulled=false;scene.add(water);
  // lamps: the nearest fairy lights really shine, and each player carries a little light
  const lamps=Array.from({length:4},()=>{const l=new THREE.PointLight('#fff',0,20,1.6);scene.add(l);return{l,key:-1}}),mine=['#ff9a4a','#5fd8ff'].map(c=>{const l=new THREE.PointLight(c,0,9,1.8);scene.add(l);return l});
  const windows=[],shaftM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color('#ffc890')},k:{value:.15},time:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float k,time;varying vec2 u;void main(){float s=.75+.25*sin(u.x*17.+time*.25)*sin(u.x*7.-time*.17);gl_FragColor=vec4(c,k*s*pow(max(u.y,0.),1.4)*smoothstep(0.,.18,u.x)*(1.-smoothstep(.82,1.,u.x)));}'});
  const sets=new Map();let set=null;

  // fairy lights on ropes that swing. Every rope is a row of points held apart, only the near ones move
  function dress(world,moodName,group){
    const N=11,ropes=[],pal=BULBS[moodName],line=[],bulbs=[];const pole=toon(moodName==='night'?'#6a5fb0':'#8a5a3a');
    if(moodName!=='day')for(let s=0;s<12;s++)for(let k=0;k<5;k++){const y=x=>world.RISE[s]*x/68,a=world.toWorld(s,[6+k*11.5,y(6+k*11.5)+6.8+(k%2)*.7,-8.6]).p,b=world.toWorld(s,[17.5+k*11.5,y(17.5+k*11.5)+6.8+((k+1)%2)*.7,-8.6]).p,p=[];
      for(let i=0;i<N;i++){const t=i/(N-1),v=new THREE.Vector3(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*1.5,a[2]+(b[2]-a[2])*t);p.push({x:v.x,y:v.y,z:v.z,px:v.x,py:v.y,pz:v.z})}
      ropes.push({s,p,at:ropes.length,L:12.3/(N-1),mid:p[N>>1],c:pal[(s+k)%pal.length]})}
    const total=Math.max(1,ropes.length*N),im=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,10,8),new THREE.MeshBasicMaterial(),total),col=new THREE.Color(),m=new THREE.Matrix4();im.frustumCulled=false;
    const lg=new THREE.BufferGeometry(),lp=new Float32Array(ropes.length*(N-1)*6);lg.setAttribute('position',new THREE.BufferAttribute(lp,3));const wire=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:moodName==='night'?'#3a3470':'#5a3423'}));wire.frustumCulled=false;
    const put=r=>{for(let i=0;i<N;i++){const q=r.p[i];m.makeTranslation(q.x,q.y-.16,q.z);im.setMatrixAt(r.at*N+i,m);if(i){const o=(r.at*(N-1)+i-1)*6,w=r.p[i-1];lp[o]=w.x;lp[o+1]=w.y;lp[o+2]=w.z;lp[o+3]=q.x;lp[o+4]=q.y;lp[o+5]=q.z}}};
    ropes.forEach(r=>{for(let i=0;i<N;i++)im.setColorAt(r.at*N+i,col.set(pal[(r.at+i)%pal.length]).multiplyScalar(i%(N-1)?2.3:.01));put(r)});
    if(moodName!=='day')for(let s=0;s<12;s++)for(let k=0;k<6;k++){const x=6+k*11.5,p=world.toWorld(s,[x,world.RISE[s]*x/68+6.9+(k%2)*.7,-9.8]);const h=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,2.6,6),pole);h.position.set(...p.p);h.quaternion.set(...p.q);h.rotateX(Math.PI/2);group.add(h)}
    im.visible=wire.visible=ropes.length>0;group.add(im,wire);
    // warm air you can see
    const D=world.drafts;let air=null;if(D.length){const n=46,P=new Float32Array(D.length*n*3),A=new Float32Array(D.length*n*4);D.forEach((d,j)=>{const o=world.origin(d.sec),w=world.toWorld(d.sec,[d.x,0,d.z]).p;for(let i=0;i<n;i++){const q=j*n+i;P.set([w[0],o[1]+d.y0,w[2]],q*3);A.set([rnd(0,6.28),Math.sqrt(Math.random())*d.r,Math.random(),d.y1-d.y0+1],q*4)}});
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('a',new THREE.BufferAttribute(A,4));
      air=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time:dustM.uniforms.time,px:dustM.uniforms.px},vertexShader:'attribute vec4 a;uniform float time,px;varying float k;void main(){float f=fract(a.z+time*.55);float an=a.x+time*1.3+f*3.;vec3 p=position+vec3(cos(an)*a.y,f*a.w,sin(an)*a.y);k=sin(f*3.1416);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=.2*px/-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float k;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vec3(1.5,.75,.3),k*(1.-smoothstep(0.,.5,d)));}'}));air.frustumCulled=false;group.add(air)}
    const o={ropes,im,wire,put,N,mood:moodName};sets.set(world,o);return o}
  function swing(o,dt,t,cur,players){const h=Math.min(.033,dt),hh=h*h;for(const r of o.ropes){if(Math.abs(r.s-cur)>1)continue;const p=r.p,n=p.length;
      for(let i=1;i<n-1;i++){const q=p[i];let ax=Math.sin(t*1.1+q.x*.4)*1.1,az=Math.cos(t*.9+q.z*.4+i)*1.1,ay=-13;for(const b of players){const dx=q.x-b.x,dy=q.y-b.y,dz=q.z-b.z,d=dx*dx+dy*dy+dz*dz;if(d<30){const f=(b.s*1.5)/(1+d*.4);ax+=dx*f;ay+=dy*f;az+=dz*f}}
        const vx=(q.x-q.px)*.985,vy=(q.y-q.py)*.985,vz=(q.z-q.pz)*.985;q.px=q.x;q.py=q.y;q.pz=q.z;q.x+=vx+ax*hh;q.y+=vy+ay*hh;q.z+=vz+az*hh}
      for(let k=0;k<5;k++)for(let i=1;i<n;i++){const a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz)||1,e=(d-r.L)/d,wa=i===1?0:i===n-1?1:.5,wb=i===n-1?0:i===1?1:.5;a.x+=dx*e*wa;a.y+=dy*e*wa;a.z+=dz*e*wa;b.x-=dx*e*wb;b.y-=dy*e*wb;b.z-=dz*e*wb}
      o.put(r)}o.im.instanceMatrix.needsUpdate=true;o.wire.geometry.attributes.position.needsUpdate=true}

  // cloth: a sheet of points pinned along its pole
  function cloth(w,h,material){const nx=9,ny=6,g=new THREE.PlaneGeometry(w,h,nx,ny),P=g.attributes.position,q=Float32Array.from(P.array),rx=w/nx,ry=h/ny,m=new THREE.Mesh(g,material);m.castShadow=true;material.side=THREE.DoubleSide;const W=nx+1;
    m.userData.cloth=(dt,t,gust)=>{const a=P.array,hh=Math.min(.033,dt)**2;for(let j=0;j<=ny;j++)for(let i=1;i<=nx;i++){const o=(j*W+i)*3,wx=20+5*Math.sin(t*1.3),wz=(7+gust)*Math.sin(t*4.2-i*.8+j*.25)+gust*.6;const f=[wx,-3,wz];for(let k=0;k<3;k++){const v=(a[o+k]-q[o+k])*.975;q[o+k]=a[o+k];a[o+k]+=v+f[k]*hh}}
      const link=(A,B,L,pin)=>{const x=a[B]-a[A],y=a[B+1]-a[A+1],z=a[B+2]-a[A+2],d=Math.hypot(x,y,z)||1,e=(d-L)/d,wa=pin?0:.5,wb=pin?1:.5;a[A]+=x*e*wa;a[A+1]+=y*e*wa;a[A+2]+=z*e*wa;a[B]-=x*e*wb;a[B+1]-=y*e*wb;a[B+2]-=z*e*wb};
      for(let k=0;k<4;k++)for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const o=(j*W+i)*3;if(i<nx)link(o,o+3,rx,i===0);if(j<ny&&i)link(o,o+W*3,ry,false)}
      P.needsUpdate=true;g.computeVertexNormals()};return m}

  function windowLight(p,x,y,w,h,parent){windows.push(p);p.material=new THREE.MeshBasicMaterial({map:p.material.map});const L=34,g=new THREE.PlaneGeometry(w*.96,L);g.translate(0,-L/2,0);const s=new THREE.Mesh(g,shaftM);s.position.set(x,y+h*.3,-room+.9);s.rotation.x=-1.02;s.renderOrder=6;parent.add(s);const s2=s.clone();s2.position.y-=h*.55;parent.add(s2)}
  function setMood(n){name=n;mood=MOODS[n];sun.color.set(mood.sun);sun.intensity=mood.sunK;hemi.color.set(mood.sky);hemi.groundColor.set(mood.ground);hemi.intensity=mood.air;scene.background=null;scene.fog.color.set(mood.fog);scene.fog.near=mood.near;scene.fog.far=mood.far;skyU.top.value.set(mood.top);skyU.low.value.set(mood.low);skyU.stars.value=mood.stars;RIM.value.set(mood.rim);gl.toneMappingExposure=mood.expo;
    for(const w of windows)w.material.color.set(mood.window).multiplyScalar(mood.windowK);shaftM.uniforms.k.value=mood.shafts;shaftM.uniforms.c.value.set(mood.window);dustM.uniforms.c.value.set(n==='night'?'#8fd8ff':'#ffd08a');bloom.strength=n==='night'?.75:n==='day'?.22:.5;lamps.forEach(l=>l.key=-1)}
  let dim=null;
  // the glow is drawn a little coarser than the rest of the page would be: it is soft anyway
  function size(w,h,pr){dim=[w,h,pr];const p=good>2?Math.min(pr,1.25):Math.min(pr,.9);composer.setPixelRatio(p);composer.setSize(w,h);bloom.setSize(w*p*.4,h*p*.4);dustM.uniforms.px.value=h*(good>1?p:pr)*.9}
  const change=v=>{good=v;frames=slow=0;if(dim)size(...dim)};let fixed=false;
  const pv=[new THREE.Vector3(),new THREE.Vector3()];
  function step(dt,t,world,cur,pos,focus,level){set=sets.get(world);skyU.time.value=waterU.time.value=dustM.uniforms.time.value=shaftM.uniforms.time.value=t;sky.position.copy(cam.position);
    const pl=pos.map((p,i)=>{const s=dt>0?Math.min(14,pv[i].distanceTo(p)/dt):0,o={x:p.x,y:p.y,z:p.z,vx:p.x-pv[i].x,vy:p.y-pv[i].y,vz:p.z-pv[i].z,s};pv[i].copy(p);mine[i].position.set(p.x,p.y+2.1,p.z);mine[i].intensity=name==='night'?9:2.5;return o});
    if(set&&good)swing(set,dt,t,cur,pl);
    if(set){const near=set.ropes.map(r=>({r,d:Math.hypot(r.mid.x-focus.x,(r.mid.y-focus.y)*1.4,r.mid.z-focus.z)})).filter(o=>Math.abs(o.r.s-cur)<2).sort((a,b)=>a.d-b.d).slice(0,4),free=near.filter(o=>!lamps.some(l=>l.key===o.r.at));
      for(const l of lamps){const o=near.find(n=>n.r.at===l.key);if(!o){l.l.intensity*=Math.exp(-dt*7);if(l.l.intensity<.3&&free.length){const f=free.shift();l.key=f.r.at;l.l.color.set(f.r.c)}}else{l.l.position.set(o.r.mid.x,o.r.mid.y-.3,o.r.mid.z);l.l.intensity+=(mood.lamps*clamp(1.5-o.d/16,0,1)-l.l.intensity)*(1-Math.exp(-dt*4))}}}
    dust.visible=good>0;if(good>0){dust.position.set(0,0,0);for(let i=0;i<ND;i++){const o=i*3;let x=dp[o],y=dp[o+1],z=dp[o+2];dv[o]+=(Math.sin(t*.4+y*.3)*.25-dv[o])*dt*.9;dv[o+1]+=(Math.cos(t*.3+x*.2)*.16-dv[o+1])*dt*.9;dv[o+2]+=(Math.sin(t*.35+x*.3)*.25-dv[o+2])*dt*.9;
        for(const b of pl){const dx=x-b.x,dy=y-b.y,dz=z-b.z,d=dx*dx+dy*dy+dz*dz;if(d<9&&b.s>1){const f=b.s*dt*2.2/(1+d);dv[o]+=(dx+dz*.8)*f;dv[o+1]+=(dy+.6)*f;dv[o+2]+=(dz-dx*.8)*f}}
        x+=dv[o]*dt;y+=dv[o+1]*dt;z+=dv[o+2]*dt;const wrap=(v,c)=>v-c>BOX/2?v-BOX:v-c<-BOX/2?v+BOX:v;dp[o]=wrap(x,focus.x);dp[o+1]=wrap(y,focus.y);dp[o+2]=wrap(z,focus.z);if(Math.abs(dp[o]-focus.x)>BOX)dp[o]=focus.x+rnd(-BOX/2,BOX/2);if(Math.abs(dp[o+1]-focus.y)>BOX)dp[o+1]=focus.y+rnd(-BOX/2,BOX/2);if(Math.abs(dp[o+2]-focus.z)>BOX)dp[o+2]=focus.z+rnd(-BOX/2,BOX/2)}dg.attributes.position.needsUpdate=true}
    water.visible=level>-50;if(water.visible)water.position.y=level;
    sun.position.set(focus.x+mood.from[0],focus.y+mood.from[1],focus.z+mood.from[2])}
  // drop the expensive parts on a computer that cannot keep up
  function render(real){if(real>0&&real<.3&&document.visibilityState==='visible'){frames++;slow+=real;if(frames>=150){const ms=slow/frames*1000;frames=slow=0;if(ms>(good===3?22:28)&&good>0&&!fixed)change(good-1)}}
    if(good>1)composer.render();else gl.render(scene,cam)}
  return{setMood,dress,cloth,windowLight,size,step,render,get quality(){return good},set quality(v){change(v)},set lock(v){fixed=v}}}

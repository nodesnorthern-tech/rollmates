import * as THREE from 'three';
import{mergeGeometries}from'three/addons/utils/BufferGeometryUtils.js';
import{toon,glow,createFx}from'./fx.js?v=5.0';
const VERSION='5.0'; // keep version.txt, the ?v= links in index.html and the fx.js import the same
const Sim=window.Sim,Wheels=window.Wheels,Plane=window.Plane,GAMES={chain:Sim,wheels:Wheels,plane:Plane},$=id=>document.getElementById(id),V=(a)=>new THREE.Vector3(...a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const COL=['#f08a2c','#9aa7b8'];

/* ---------- 3D setup ---------- */
const gl=new THREE.WebGLRenderer({canvas:$('view'),antialias:true});gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.12;
const scene=new THREE.Scene();scene.fog=new THREE.Fog('#c9e4ee',70,210);
const cam=new THREE.PerspectiveCamera(58,1,.1,400);
const hemi=new THREE.HemisphereLight('#fff6e4','#a8835c',1.7);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff0d0',2.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:70});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;scene.add(sun,sun.target);
function tex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const wood=(a,b)=>(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);g.strokeStyle=b;for(let i=0;i<26;i++){g.globalAlpha=rnd(.15,.5);g.lineWidth=rnd(1,4);const y=rnd(0,h);g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w/3,y+rnd(-9,9),w*2/3,y+rnd(-9,9),w,y);g.stroke()}g.globalAlpha=1};
const mat=toon,FX=createFx({gl,scene,cam,sun,hemi,room:Sim.ROOM});
const T={shelf:tex(256,128,wood('#a8683a','#6d3d1d')),board:tex(256,128,wood('#dcae72','#a87440')),beam:tex(256,128,wood('#c79a63','#835a30')),
  ruler:tex(256,64,(g,w,h)=>{g.fillStyle='#ffd23e';g.fillRect(0,0,w,h);g.fillStyle='#4b3512';for(let i=0;i<16;i++)g.fillRect(i*16,0,2,i%8?12:26);g.font='bold 20px sans-serif';g.fillText('1',6,50);g.fillText('2',134,50)}),
  stripe:tex(128,32,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#e23b2e';g.fillRect(0,0,64,h)}),
  record:tex(512,512,(g)=>{g.fillStyle='#19181c';g.fillRect(0,0,512,512);g.strokeStyle='#3b3942';for(let r=90;r<250;r+=7){g.lineWidth=r%3+1;g.beginPath();g.arc(256,256,r,0,7);g.stroke()}g.fillStyle='#fff3';g.beginPath();g.moveTo(256,256);g.arc(256,256,250,.3,.7);g.fill();g.beginPath();g.moveTo(256,256);g.arc(256,256,250,3.4,3.8);g.fill();g.fillStyle='#e2641f';g.beginPath();g.arc(256,256,80,0,7);g.fill();g.fillStyle='#fff4dc';g.font='bold 30px sans-serif';g.textAlign='center';g.fillText('SQUEAK',256,225)}),
  brick:tex(256,128,(g,w,h)=>{g.fillStyle='#f3e2c4';g.fillRect(0,0,w,h);for(let r=0;r<4;r++)for(let c=-1;c<4;c++){g.fillStyle=pick(['#c9583f','#b94c36','#d4664a','#c25a48']);g.fillRect(c*64+(r%2)*32+3,r*32+3,58,26)}}),
  pipe:tex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#0002';g.fillRect(0,0,10,h);g.fillStyle='#0003';for(let i=0;i<4;i++){g.beginPath();g.arc(20,16+i*32,4,0,7);g.fill()}}),
  tread:tex(64,64,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,64,64);g.strokeStyle='#0004';g.lineWidth=5;for(const[x,y]of[[16,16],[48,48]]){g.beginPath();g.moveTo(x-9,y-9);g.lineTo(x+9,y+9);g.stroke()}for(const[x,y]of[[48,16],[16,48]]){g.beginPath();g.moveTo(x+9,y-9);g.lineTo(x-9,y+9);g.stroke()}}),
  tile:tex(128,64,(g,w,h)=>{g.fillStyle='#e9fbff';g.fillRect(0,0,w,h);for(let r=0;r<2;r++)for(let c=0;c<4;c++){g.fillStyle=pick(['#4fb9cf','#5fc6da','#45abc4']);g.fillRect(c*32+2,r*32+2,28,28)}}),
  barrel:tex(128,64,(g,w,h)=>{for(let i=0;i<4;i++){g.fillStyle=['#a8683a','#b97745','#9c5d32','#b06f3e'][i];g.fillRect(i*32,0,32,h);g.fillStyle='#5a3216';g.fillRect(i*32,0,3,h)}}),
  stripe2:tex(128,64,(g,w,h)=>{g.fillStyle='#ffe08a';g.fillRect(0,0,w,h);g.fillStyle='#ff8fa3';g.fillRect(0,0,w,14);g.fillRect(0,h-14,w,14);g.fillStyle='#fff6d8';g.fillRect(0,h/2-3,60,6)}),
  chevron:tex(64,64,(g)=>{g.fillStyle='#4d5fa0';g.fillRect(0,0,64,64);g.strokeStyle='#ffd95e';g.lineWidth=9;g.beginPath();g.moveTo(16,8);g.lineTo(44,32);g.lineTo(16,56);g.stroke()}),
  fabric:tex(64,64,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,64,64);g.fillStyle='#0001';for(let i=0;i<8;i++)for(let j=0;j<8;j++)if((i+j)%2)g.fillRect(i*8,j*8,8,8)},4,4)};
const BOOK=['#c2402f','#2e7a78','#dd9a2b','#4d5fa0','#7a3f6b','#4f8440','#b8552a'],GAY=['#e2574c','#3d9fa8','#f2b134','#7d68b5','#69a84f'];
const tiled=(t,x,y)=>{const c=t.clone();c.repeat.set(x,y);return c};
const mesh=(g,m,p,parent)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;if(p)o.position.set(...p);if(parent)parent.add(o);return o};
const B=(x,y,z)=>new THREE.BoxGeometry(x,y,z),C=(r,h,n=36,r2=r)=>new THREE.CylinderGeometry(r2,r,h,n);
const flagSets={},fans=[],belts=[];let flags=[];
// lines of light along the top edges, so moving things are easy to read
const trim=(x,y,z,color,o,k=2.2)=>{const m=glow(color,k);for(const e of[-1,1]){const a=mesh(B(x+.06,.07,.09),m,[0,y/2-.02,e*z/2],o),b=mesh(B(.09,.07,z+.06),m,[e*x/2,y/2-.02,0],o);a.castShadow=b.castShadow=false}return m};
function label(s,bg,fg='#fff'){return tex(128,96,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font='bold 66px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,w/2,h/2+4)})}
function look(c){const o=new THREE.Group(),[x,y,z]=c.h.map(v=>v*2),k=c.color||0,gay=GAY[k%GAY.length];
  switch(c.look){
    case'none':return null;
    case'pole2':{const p=['#e2574c','#f2b134','#3d9fa8','#7d68b5','#69a84f'][k%5];mesh(C(x/2,y,20),mat(p,{roughness:.45}),null,o);for(let i=-3;i<4;i++)mesh(C(x/2+.03,.5,20),mat('#fff4dc'),[0,i*y/7.5,0],o);break}
    case'blade':mesh(B(x,y,z),mat(k?'#3d9fa8':'#e2574c',{roughness:.4}),null,o);for(const e of[-1,1])mesh(B(x+.05,.5,z+.05),glow('#ffd95e',1.8),[0,e*(y/2-.4),0],o).castShadow=false;break;
    case'book':{const col=mat(BOOK[k%7],{roughness:.55});mesh(B(x,.14,z),col,[0,y/2-.07,0],o);mesh(B(x,.14,z),col,[0,-y/2+.07,0],o);mesh(B(x,y-.1,.14),col,[0,0,-z/2+.07],o);mesh(B(x-.3,y-.26,z-.4),mat('#f7ecd2'),[0,0,.05],o);const g=mat('#ffe3a0',{metalness:.3});mesh(B(.18,.02,z*.8),g,[-x/2+.6,y/2+.005,0],o);mesh(B(.18,.02,z*.8),g,[x/2-.6,y/2+.005,0],o);break}
    case'ruler':mesh(B(x,y,z),mat('#fff',{map:tiled(T.ruler,x/8,1)}),null,o);break;
    case'pencil':{const p=mesh(new THREE.CylinderGeometry(.29,.29,x,6),mat(k?'#f2b134':'#3d9fa8'),null,o);p.rotation.z=Math.PI/2;const t=mesh(new THREE.ConeGeometry(.29,.8,6),mat('#f1d3a2'),[x/2+.4,0,0],o);t.rotation.z=-Math.PI/2;const e=mesh(C(.3,.6,12),mat('#ee8fa0'),[-x/2-.2,0,0],o);e.rotation.z=Math.PI/2;break}
    case'mug':{const m=mat(gay,{roughness:.3});mesh(C(x/2,y),m,null,o);const h=mesh(new THREE.TorusGeometry(.75,.17,10,24),m,[x/2+.1,0,0],o);mesh(C(x/2-.18,.05),mat('#5b3420'),[0,y/2+.01,0],o);h.castShadow=true;break}
    case'butter':mesh(B(x,y,z),mat('#ffe27a',{roughness:.12,emissive:'#5a4300',emissiveIntensity:.25}),null,o);break;
    case'shaker':mesh(C(x/2,y*.7),mat('#e9f3f5',{roughness:.2}),[0,-y*.15,0],o);mesh(C(x/2+.05,y*.3,36,x/2-.2),mat('#8a979e',{metalness:.7,roughness:.3}),[0,y*.35,0],o);break;
    case'can':{mesh(C(x/2,y*.86),mat(gay,{roughness:.4}),null,o);mesh(C(x/2+.04,y),mat('#d5dbe0',{metalness:.8,roughness:.3}),null,o).scale.set(.97,1,.97);const s=mesh(C(x/2+.02,y*.3),mat('#fff4dc'),null,o);mesh(B(.5,y*.2,.05),mat('#3b2417'),[0,0,x/2+.01],o);s.castShadow=false;break}
    case'toaster':{mesh(B(x,y,z),mat('#d8483b',{roughness:.25,metalness:.3}),null,o);for(const s of[-1,1])mesh(B(x*.75,.06,.7),mat('#22161a'),[0,y/2+.01,s*1.1],o);mesh(B(.5,.35,1),mat('#ece7df',{metalness:.6}),[x/2+.3,.6,0],o);o.userData.toast=[-1,1].map(s=>mesh(B(x*.6,.9,.5),mat('#c98b45'),[0,y/2-.6,s*1.1],o));break}
    case'lamp':{mesh(C(x/2,y),mat(gay,{roughness:.4}),null,o);mesh(C(x/2+.12,.14),mat('#fff4dc'),[0,y/2-.05,0],o);mesh(C(x/2*.6,1,30,x/2),mat(gay),[0,-y/2-.5,0],o).rotation.x=0;const b=mesh(new THREE.SphereGeometry(.9,16,12),glow('#ffd77a',2.6),[0,-y/2-1.1,0],o);b.castShadow=false;for(const s of[-1,1])mesh(C(.05,13.6,6),mat('#3b2417'),[s*x*.46,7,0],o);mesh(B(x,.2,.2),mat('#3b2417'),[0,13.8,0],o);break}
    case'record':{const m=mesh(C(x/2,y,64),[mat('#19181c'),mat('#fff',{map:T.record,roughness:.35}),mat('#19181c')],null,o);m.castShadow=true;break}
    case'arm':mesh(B(x*.4,.3,z),mat('#cfd6da',{metalness:.8,roughness:.25}),[0,0,0],o);mesh(B(x,y,1.2),mat('#e8e2d6'),[0,0,z/2-.6],o);mesh(C(.8,y*1.6),mat('#555b66'),[0,0,-z/2+.3],o);break;
    case'peg':mesh(C(x/2,y,20),mat('#e8c25a',{metalness:.7,roughness:.3}),null,o);break;
    case'drum':mesh(C(x/2,y),mat(gay),null,o);mesh(C(x/2-.25,.05),mat('#fff0d2'),[0,y/2+.01,0],o);break;
    case'sweep':mesh(B(x,y,z),mat('#fff',{map:tiled(T.stripe,5,1)}),null,o);break;
    case'crate':mesh(B(x,y,z),mat('#fff',{map:T.beam}),null,o);for(const s of[-1,1])mesh(B(.3,y+.1,z+.15),mat('#7d5430'),[s*x*.42,0,0],o);break;
    case'gutter':mesh(B(x,y,z),mat('#a9b6bd',{metalness:.55,roughness:.35}),null,o);break;
    case'sofa':{const g=mesh(B(x,y,z),mat('#fff',{map:tiled(T.fabric,x/3,z/3),color:'#4d8f95'}),null,o);g.receiveShadow=true;break}
    case'rug':case'cushion':case'finish':{const fin=c.look==='finish',col=fin?'#ffd04a':GAY[k%5];mesh(B(x,y,z),mat(col,{map:T.fabric,roughness:.95}),null,o);mesh(B(x+.25,y*.5,z+.25),mat('#fff4dc'),null,o);
      if(fin){const s=mesh(new THREE.SphereGeometry(1,24,18),glow('#ffc020',1.9),[0,4.4,0],o);s.scale.set(1.1,1.9,.7);o.userData.seed=s}
      else{const p=mesh(C(.09,4,8),mat('#fff4dc'),[-3.9,2.4,-3.9],o);const f=FX.cloth(1.9,1.3,mat('#fff',{map:label(String(k+1),'#7c8a92')}));f.position.set(-2.95,3.7,-3.9);o.add(f);flags[k]={f,on:false,p}}break}
    case'belt':{const v=c.belt,side=Math.abs(v[2])>0,f=side?v[2]:v[0],t=tex(64,64,(g)=>{g.fillStyle='#3a4048';g.fillRect(0,0,64,64);g.strokeStyle='#ffcf5c';g.lineWidth=9;g.beginPath();if(side){g.moveTo(12,44);g.lineTo(32,20);g.lineTo(52,44)}else{g.moveTo(20,12);g.lineTo(44,32);g.lineTo(20,52)}g.stroke()},x/2.2,z/2.2);
      if(f<0){if(side)t.repeat.y*=-1;else t.repeat.x*=-1}const dark=mat('#59616b');mesh(B(x,y,z),[dark,dark,mat('#fff',{map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:.45}),dark,dark,dark],null,o);trim(x,y,z,'#ffb52e',o,1.5);belts.push({t,side,v:Math.abs(f)/2.2});break}
    case'ramp':mesh(B(x,y,z),mat('#fff',{map:tiled(T.stripe,1,x/1.5)}),null,o);break;
    case'seesaw':mesh(B(x,y,z),mat('#fff',{map:tiled(T.ruler,x/8,1)}),null,o);for(const e of[-1,1])mesh(B(.5,y+.04,z+.04),mat('#e2574c'),[e*(x/2-.25),0,0],o);break;
    case'biscuit':mesh(B(x,y,z),mat('#d9a253',{roughness:.9}),null,o);for(let i=0;i<8;i++)mesh(C(.13,.03,8),mat('#8a5a24'),[(i%4-1.5)*x*.22,y/2+.01,(i<4?-1:1)*z*.24],o);break;
    case'hammer':mesh(B(x,y,z),mat('#c9524a',{roughness:.4}),null,o);for(const e of[-1,1])mesh(B(x+.12,y+.12,.35),mat('#d5dbe0',{metalness:.8,roughness:.3}),[0,0,e*(z/2-.18)],o);mesh(C(.13,8),mat('#e0ad6b'),[0,5,0],o);mesh(C(.35,1.4,14),mat('#555b66'),[0,9,0],o).rotation.z=Math.PI/2;break;
    case'lift':mesh(B(x,y,z),mat('#3d9fa8',{roughness:.5}),null,o);for(const e of[-1,1])mesh(B(x+.04,y+.04,.3),mat('#fff',{map:tiled(T.stripe,4,1)}),[0,0,e*(z/2-.15)],o);trim(x,y+.1,z,'#4ff0ff',o);break;
    case'plate':mesh(B(x,y,z),glow(k?'#3fc8ff':'#ff7a3c',1.6),null,o).castShadow=false;break;
    case'bridge':mesh(B(x,y,z),mat('#ffd04a',{metalness:.3,roughness:.4}),null,o);for(let i=-4;i<5;i++)mesh(B(.16,.03,z*.92),mat('#8a6a10'),[i*x/9.5,y/2+.01,0],o);trim(x,y,z,'#ffd04a',o);break;
    case'door':mesh(B(x,y,z),mat('#e2574c',{roughness:.5}),null,o);for(const e of[-.6,.6])mesh(B(x+.06,.25,z+.02),glow('#ff5a4a',2),[0,e,0],o);break;
    case'spring':{mesh(C(x/2,.14),mat('#e2574c'),[0,y/2-.07,0],o);const u=mesh(new THREE.TorusGeometry(x/2,.07,8,36),glow('#7dff8a',2.2),[0,y/2,0],o);u.rotation.x=Math.PI/2;u.castShadow=false;for(let i=0;i<3;i++){const t=mesh(new THREE.TorusGeometry(x*.36,.07,8,28),mat('#cfd6da'),[0,y/2-.3-i*.32,0],o);t.rotation.x=Math.PI/2+.12}o.userData.spring=1;break}
    case'balance':mesh(B(x,y,z),mat('#fff',{map:tiled(T.shelf,x/8,z/4)}),null,o);for(const e of[-1,1])mesh(B(x,y+.04,.35),mat(e<0?'#ff7a3c':'#3f9fb8'),[0,0,e*(z/2-.17)],o);mesh(B(x,.03,.16),glow('#ffd95e',1.7),[0,y/2+.01,0],o).castShadow=false;break;
    case'pan':mesh(B(x,y,z),mat(k?'#69a84f':'#b8552a'),null,o);mesh(B(x*.6,.04,z*.6),glow(k?'#8dff9a':'#ff9a4a',1.6),[0,y/2+.01,0],o).castShadow=false;for(const e of[-1,1])mesh(C(.05,9,6),mat('#d8c8a0'),[e*x*.46,4.4,-z*.46],o);if(!k)mesh(B(x*.7,.7,z*.7),mat('#555b66'),[0,-y/2-.35,0],o);break;
    case'blink':{const g=['#ff6ec7','#5ce1ff','#ffd95e','#8dff9a'][k%4];mesh(B(x,y,z),mat(g,{transparent:true,opacity:.62}),null,o).castShadow=false;o.userData.blink=trim(x,y,z,g,o,2.6);o.userData.col=new THREE.Color(g);break}
    case'log':{mesh(C(x/2,y,28),[mat('#fff',{map:tiled(T.beam,3,2)}),mat('#e6c08a'),mat('#e6c08a')],null,o);for(let i=0;i<4;i++){const a=i*Math.PI/2,b=mesh(B(.16,y,.05),glow('#ffb35c',1.5),[Math.sin(a)*x/2,0,Math.cos(a)*x/2],o);b.rotation.y=a;b.castShadow=false}break}
    case'gear':{const c=mat(gay);mesh(C(x/2,y,40),c,null,o);for(let i=0;i<14;i++){const a=i*Math.PI/7,t=mesh(B(.55,y*.8,.5),c,[Math.cos(a)*(x/2-.12),-.06,Math.sin(a)*(x/2-.12)],o);t.rotation.y=-a}for(let i=0;i<4;i++){const a=i*Math.PI/2,t=mesh(B(x*.3,.03,.18),glow('#ffe08a',1.7),[Math.cos(a)*x*.29,y/2+.01,Math.sin(a)*x*.29],o);t.rotation.y=-a;t.castShadow=false}break}
    case'piston':{const c=mat(BOOK[k%7]);mesh(B(x,y,z),c,null,o);mesh(B(x*.7,y*.94,z+.02),mat('#f7ecd2'),[0,0,-.03],o);mesh(B(x+.04,.16,z+.04),glow('#ffd04a',1.4),[0,y*.33,0],o).castShadow=false;break}
    case'ice':mesh(B(x,y,z),mat('#9fe4ff',{emissive:'#2f8fd0',emissiveIntensity:.35}),null,o);trim(x,y,z,'#8fe9ff',o,1.5);break;
    case'tile':mesh(B(x,y,z),mat('#fff',{map:tiled(T.tile,x/2.4,.6)}),null,o);break;
    case'swing':{mesh(B(x,y,z),mat('#fff',{map:tiled(T.shelf,x/6,1)}),null,o);trim(x,y,z,'#ffd95e',o,1.5);const q=o.userData.turn=new THREE.Group();o.add(q);for(const s of[-1,1])mesh(C(.06,10,6),mat('#e2574c'),[0,5,s*(z/2-.12)],q);mesh(C(.16,z+.6,10),mat('#6f7780'),[0,10,0],q).rotation.x=Math.PI/2;break}
    case'cabin':{const m=mat(gay);mesh(B(x,y,z),m,null,o);trim(x,y,z,'#fff2b0',o,1.5);for(const e of[-1,1])mesh(C(.07,4.2,8),m,[e*x*.46,2.1,-z*.47],o);const q=o.userData.turn=new THREE.Group();q.position.z=-3;o.add(q);mesh(B(c.spoke,.28,.28),mat('#fff4dc'),[c.spoke/2,0,0],q);break}
    case'barrel':{mesh(C(x/2,y,40),[mat('#fff',{map:tiled(T.barrel,6,1)}),m0('#6d3d1d'),m0('#6d3d1d')],null,o);for(const e of[-.46,-.16,.16,.46])mesh(C(x/2+.015,.3,40),mat('#6f7780',{metalness:.6}),[0,e*y,0],o);break}
    case'toadstool':{mesh(C(x/2,y*.7,40),mat(gay),[0,y*.15,0],o);mesh(new THREE.CylinderGeometry(x/2,x*.2,1.5,40),mat(gay),[0,-y*.2-.75,0],o);mesh(new THREE.CylinderGeometry(.55,.9,7,20),mat('#fff4dc'),[0,-5,0],o);for(let i=0;i<7;i++){const a=i*.9+k,r=i?x*.35:0;mesh(C(.34,.02,16),mat('#fff4dc'),[Math.cos(a)*r,y/2+.005,Math.sin(a)*r],o)}break}
    case'leaf':mesh(B(x,y,z),mat('#69a84f'),null,o);mesh(B(x,.02,.12),mat('#b9dd86'),[0,y/2+.01,0],o);break;
    case'drawer':mesh(B(x,y,z),mat('#fff',{map:T.shelf}),null,o);for(const e of[-1,1]){mesh(B(.1,y*.7,z*.8),mat('#dcae72'),[e*(x/2+.03),0,0],o);mesh(new THREE.SphereGeometry(.16,12,8),mat('#ffd04a'),[e*(x/2+.16),0,0],o)}break;
    case'net':mesh(B(x,y,z),mat('#3f9fb8',{map:tiled(T.fabric,x/4,z/4)}),null,o);trim(x,y,z,'#8dff9a',o,1.8);break;
    case'pole':mesh(C(x/2,y,24),mat('#fff',{map:tiled(T.stripe,1,5)}),null,o);mesh(new THREE.SphereGeometry(x*.8,20,14),glow('#ffd95e',1.7),[0,y/2+.6,0],o);break;
    default:mesh(B(x,y,z),mat('#fff',{map:tiled(T[c.look]||T.board,x/8,Math.max(.4,z/4))}),null,o)}
  return o}

/* ---------- the open sky: one smooth shape for every curved road, and things that float ---------- */
const m0=c=>mat(c);
// draws a profile along a curve. The physics uses the same points, so what you see is what you touch
function sweep(world,c){const{C,profile,look,color}=c.sweep,n=profile.length,flatTop=n===4,W=C.map(p=>V(world.toWorld(c.sec,p).p)),pos=[],uv=[],idx=[],up=new THREE.Vector3(0,1,0),dists=[0];for(let i=1;i<W.length;i++)dists.push(dists[i-1]+W[i].distanceTo(W[i-1]));
  const rings=W.map((p,i)=>{const d=new THREE.Vector3().subVectors(W[Math.min(i+1,W.length-1)],W[Math.max(0,i-1)]).normalize(),s=new THREE.Vector3().crossVectors(d,up).normalize(),u=new THREE.Vector3().crossVectors(s,d);return profile.map(([z,y])=>p.clone().addScaledVector(s,z).addScaledVector(u,y))});
  let round=0;const arc=profile.map((q,i)=>i?round+=Math.hypot(q[0]-profile[i-1][0],q[1]-profile[i-1][1]):0);
  for(let e=0;e<n;e++){const a=e,b=(e+1)%n,o=pos.length/3,wide=Math.hypot(profile[a][0]-profile[b][0],profile[a][1]-profile[b][1]);rings.forEach((r,i)=>{pos.push(...r[a].toArray(),...r[b].toArray());uv.push(dists[i]/4,flatTop?0:arc[a]/4,dists[i]/4,flatTop?wide/(wide>1.5?wide:2):(arc[a]+wide)/4);if(i){const j=o+i*2;idx.push(j-2,j-1,j,j-1,j+1,j)}})}
  for(const i of[0,rings.length-1]){const o=pos.length/3;rings[i].forEach(q=>{pos.push(...q.toArray());uv.push(0,0)});for(let k=1;k<n-1;k++)idx.push(o,o+k,o+k+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const o={brick:{map:T.brick},pipe:{color:color?'#e2574c':'#5f8f86',map:T.pipe},rail:{color:color?'#7fd3ee':'#ffb27a',map:T.tread},whale:{color:'#4d7fb8',map:T.fabric},slide:{map:T.stripe2},chute:{map:T.chevron}}[look]||{map:T.board};
  return mesh(g,mat('#fff',{side:THREE.DoubleSide,...o}))}
// everything that went missing in the house. A few shapes, many copies, one draw call each
const S_=(r,x=1,y=1,z=1)=>new THREE.SphereGeometry(r,14,10).scale(x,y,z),To=(r,t)=>new THREE.TorusGeometry(r,t,8,24);
const JUNK=[
  [[S_(.8,1,1.15,1),'#e2574c',[-.9,1.4,0]],[S_(.8,1,1.15,1),'#f2b134',[.9,1.7,.2]],[S_(.8,1,1.15,1),'#3d9fa8',[0,2.6,-.4]],[C(.02,3,4),'#fff',[-.45,-.6,0],[0,0,-.28]],[C(.02,3.4,4),'#fff',[.45,-.5,.1],[0,0,.25]],[C(.02,3.8,4),'#fff',[0,-.2,-.2]]],
  [[C(1.5,.35,28),'#fff4dc',0,[Math.PI/2,0,0]],[To(1.5,.16),'#b8552a'],[B(.1,1,.06),'#30363c',[0,.45,.22]],[B(.75,.1,.06),'#30363c',[.32,0,.22]]],
  [[new THREE.ConeGeometry(2,1,8,1,true),'#7d68b5',[0,1.4,0]],[C(.06,3.2,6),'#fff4dc',[0,.1,0]],[To(.3,.06),'#fff4dc',[.3,-1.5,0]]],
  [[B(1.7,1.7,1.7),'#fff4dc'],...[[0,.86,0],[.4,.4,.86],[-.4,-.4,.86],[.86,.4,.4],[.86,-.4,-.4],[.86,0,0],[-.86,.4,0],[-.86,-.4,0]].map(p=>[S_(.17),'#30363c',p])],
  [[B(1.5,.16,1.5),'#c79a63'],[B(1.5,1.7,.14),'#c79a63',[0,.9,-.7]],...[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>[C(.08,1.5,6),'#835a30',[a*.62,-.8,b*.62]])],
  [[C(.8,1.3,18,1.05),'#c56a3c'],[C(1.15,.3,18),'#b8552a',[0,.65,0]],[S_(.5,.5,1.8,.5),'#69a84f',[0,1.6,0]],[S_(.5,.45,1.5,.45),'#4f8440',[.5,1.4,0],[0,0,-.5]],[S_(.5,.45,1.5,.45),'#4f8440',[-.5,1.4,.1],[0,0,.5]]],
  [[S_(1,1.2,.8,.9),'#ffd04a'],[S_(.6),'#ffd04a',[.9,.95,0]],[S_(.25,1.5,.5,1),'#f08a2c',[1.5,.9,0]],[S_(.09),'#1c120d',[1.25,1.2,.35]],[S_(.09),'#1c120d',[1.25,1.2,-.35]]],
  [[B(2.4,.4,1.7),'#c2402f'],[B(2.2,.4,1.6),'#2e7a78',[.1,.42,0],[0,.2,0]],[B(2.3,.4,1.6),'#dd9a2b',[-.05,.84,0],[0,-.15,0]]],
  [[C(1.1,1.5,24),'#9fd3e6'],[To(.5,.13),'#9fd3e6',[1.25,0,0]],[C(.95,.05,24),'#5b3420',[0,.74,0]]],
  [[S_(1.3),'#e2574c'],[C(.07,.7,6),'#5f3e1d',[0,1.5,0],[0,0,.3]],[S_(.4,1,.25,.5),'#69a84f',[.4,1.6,0]]],
  [[S_(3,1.4,.75,1),'#ffffff'],[S_(2.4,1.2,.8,1),'#ffffff',[3.4,-.3,.4]],[S_(2.2,1.2,.8,1),'#ffffff',[-3.4,-.4,-.3]],[S_(2),'#ffffff',[1.2,1.2,0]]]];
const floats=[];
function junkyard(world,parent){const near=(x,y,z,d)=>world.colliders.some(c=>c.sec>=0&&(c.p[0]-x)**2+((c.p[1]-y)*.8)**2+(c.p[2]-z)**2<(Math.min(c.rad,7)+d)**2),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  JUNK.forEach((parts_,k)=>{const cloud=k===JUNK.length-1,gs=parts_.map(([g,color,p,r])=>{g=g.clone();if(r)g.applyMatrix4(m.makeRotationFromEuler(e.set(...r)));if(p)g.translate(...p);const c=new THREE.Color(color),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g});
    const N=cloud?26:15,im=new THREE.InstancedMesh(mergeGeometries(gs),mat('#fff',{vertexColors:true,...(cloud?{emissive:'#9fc4e0',emissiveIntensity:.18}:{})}),N),L=[];im.frustumCulled=false;im.raycast=()=>{};
    for(let i=0;i<N;i++){let x,y,z,t=0;const s=cloud?rnd(1.2,2.6):rnd(1,2.4);do{x=rnd(-1,1)*(cloud?120:66);z=rnd(-1,1)*(cloud?120:66);y=rnd(cloud?-2:5,72)}while(++t<60&&(near(x,y,z,cloud?16:6.5)||cloud&&Math.max(Math.abs(x),Math.abs(z))<52));L.push({x,y,z,s,a:rnd(0,6.3),b:rnd(-.5,.5),w:cloud?0:rnd(-.25,.25),h:rnd(.3,1)})}
    im.userData.L=L;parent.add(im);floats.push(im)})}
function float(t){const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=V3(),s=V3();for(const im of floats){im.userData.L.forEach((o,i)=>{im.setMatrixAt(i,m.compose(p.set(o.x,o.y+Math.sin(t*.4+o.a)*o.h,o.z),q.setFromEuler(e.set(o.w?o.b:0,o.a+t*o.w,o.w?Math.sin(t*.3+o.a)*.3:0)),s.setScalar(o.s)))});im.instanceMatrix.needsUpdate=true}}
// every map is built the first time somebody looks at it
const maps={},MOOD=['sunset','night','day'],moodOf=(g,n)=>g==='plane'?['sunset','day'][n]:MOOD[n];
// rings to fly through: gold is next, white comes later, green is done. Blue ones are only markers, the rest is solid
const hoopSets={},HOOP={next:glow('#ffc23a',2.6),later:mat('#fff4dc',{roughness:.4}),done:mat('#5f9a57',{roughness:.6}),mark:glow('#4fe3ff',2.2),soft:mat('#8fc4d6',{transparent:true,opacity:.45})};
function hoops(world,parent,key){hoopSets[key]=world.rings.map(L=>L.map(g=>{const soft=g.gate||g.free,R=g.free?g.r*.55:g.gate?g.r:g.r+.16,o=mesh(new THREE.TorusGeometry(R,soft?.07:.15,10,48),HOOP.later,null,parent);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(...g.n));o.position.set(...g.at(0));o.castShadow=!soft;o.raycast=()=>{};return{o,g,soft}}))}
function build(g,n){const key=g+n;if(maps[key])return key;const world=GAMES[g].maps[n].world,m=maps[key]=new THREE.Group(),was=flags;scene.add(m);flags=flagSets[key]=[];
  if(GAMES[g].maps[n].open)junkyard(world,m);
  for(const c of world.colliders){if(c.sweep)m.add(sweep(world,c));const o=look(c);if(!o)continue;o.position.set(...c.p);o.quaternion.set(...c.q);m.add(o);c.obj=o}flags=was;
  if(world.rings)hoops(world,m,key);
  for(const w of world.winds)for(const x of g==='plane'?[(w.x0+w.x1)/2]:[14,25,39,53]){const back=w.vz<0,p=world.toWorld(w.sec,g==='plane'?[x,5,back?11:-9.6]:[x,x*.1+3.4,-9.6],back?[0,1,0,0]:undefined),F=new THREE.Group();F.position.set(...p.p);F.quaternion.set(...p.q);mesh(new THREE.TorusGeometry(3,.18,10,40),mat('#e8e2d6'),null,F);const b=new THREE.Group();for(let k=0;k<4;k++){const q=new THREE.Group();q.rotation.z=k*Math.PI/2;const v=mesh(B(1,2.6,.12),mat('#3d9fa8'),[0,1.5,0],q);v.rotation.y=.5;b.add(q)}F.add(b);mesh(C(.5,.6,20),glow('#ff6a50',1.6),null,F).rotation.x=Math.PI/2;m.add(F);fans.push({b,w,sp:0,x,world})}
  FX.dress(world,moodOf(g,n),m);return key}

/* ---------- the house ---------- */
const R0=Sim.ROOM,WALLTOP=75,before=scene.children.length;let grass;
{const bands=[[0,22,'#e9b872','#d99f55'],[22,44,'#dff0ec','#a9d3cb'],[44,60,'#8d4b3a','#7a3d2f'],[60,75,'#b98a56','#94683a']];
 const tx=[(g,w,h)=>{g.fillStyle='#ecbf7c';g.fillRect(0,0,w,h);g.fillStyle='#e0a961';g.fillRect(0,0,w/2,h);g.fillStyle='#fff4dc99';for(const[x,y]of[[32,40],[96,104]]){for(let i=0;i<5;i++){g.beginPath();g.arc(x+9*Math.cos(i*1.257),y+9*Math.sin(i*1.257),6,0,7);g.fill()}}},
  (g,w,h)=>{g.fillStyle='#e6f3ef';g.fillRect(0,0,w,h);g.strokeStyle='#8fbdb4';g.lineWidth=5;g.strokeRect(0,0,w,h);g.fillStyle='#4aa3a0';g.beginPath();g.moveTo(64,40);g.lineTo(88,64);g.lineTo(64,88);g.lineTo(40,64);g.fill()},
  (g,w,h)=>{g.fillStyle='#85443a';g.fillRect(0,0,w,h);g.fillStyle='#793a31';g.fillRect(0,0,w/2,h);g.fillStyle='#94544a';g.fillRect(w/2-3,0,6,h)},
  (g,w,h)=>{wood('#bd8c55','#7c5228')(g,w,h);g.fillStyle='#5f3e1d';g.fillRect(0,0,w,4);g.fillRect(20,60,5,5)}];
 for(let i=0;i<4;i++){const g=new THREE.Group();g.rotation.y=-i*Math.PI/2;scene.add(g);
  bands.forEach(([a,b],k)=>{const m=mesh(new THREE.PlaneGeometry(R0*2,b-a),mat('#fff',{map:tex(128,128,tx[k],[12,14,16,3][k],[3,3.4,2.8,4][k]),roughness:.95}),[0,(a+b)/2,-R0],g);m.castShadow=false;if(k)mesh(B(R0*2,1,.8),mat('#fff4dc'),[0,a,-R0+.4],g)});
  mesh(B(R0*2,2.4,.7),mat('#fff4dc'),[0,1.2,-R0+.3],g);
  const roof=mesh(B(R0*2+16,1,15),mat('#c7543a',{map:tex(64,64,(g)=>{g.fillStyle='#c7543a';g.fillRect(0,0,64,64);g.fillStyle='#a8412b';g.fillRect(0,54,64,10);g.fillRect(30,0,4,54)},50,7)}),[0,WALLTOP-2.5,-R0-6.4],g);roof.rotation.x=-.45;
  const frame=(x,y,w,h,draw,fr='#7d5430')=>{mesh(B(w+1.4,h+1.4,.6),mat(fr),[x,y,-R0+.3],g);const p=mesh(new THREE.PlaneGeometry(w,h),mat('#fff',{map:tex(256,256*h/w|0,draw),roughness:.6}),[x,y,-R0+.62],g);p.castShadow=false;if(draw===window_)FX.windowLight(p,x,y,w,h,g)};
  const window_=(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#7cc4ec');q.addColorStop(1,'#e3f5fb');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#fff';for(const[x,y]of[[70,60],[180,110]]){g.beginPath();g.arc(x,y,22,0,7);g.arc(x+26,y+6,17,0,7);g.arc(x-24,y+7,15,0,7);g.fill()}g.fillStyle='#fff4dc';g.fillRect(w/2-5,0,10,h);g.fillRect(0,h/2-5,w,10)};
  const portrait=(g,w,h)=>{g.fillStyle=pick(['#2e6b67','#7a3f3a','#44527f']);g.fillRect(0,0,w,h);g.fillStyle=pick(['#f08a2c','#d8c1a0','#9aa7b8']);g.beginPath();g.ellipse(w/2,h*.62,w*.27,h*.34,0,0,7);g.arc(w*.3,h*.3,w*.09,0,7);g.arc(w*.7,h*.3,w*.09,0,7);g.fill();g.fillStyle='#fff4dc';g.beginPath();g.ellipse(w/2,h*.72,w*.16,h*.13,0,0,7);g.fill();g.fillStyle='#20130c';g.beginPath();g.arc(w*.4,h*.5,9,0,7);g.arc(w*.6,h*.5,9,0,7);g.arc(w*.5,h*.62,6,0,7);g.fill()};
  frame(i%2?-14:16,15,13,11,window_,'#fff4dc');frame(i%2?14:-14,14,8,10,portrait);frame(i%2?16:-18,34,11,10,window_,'#fff4dc');
  for(let k=0;k<4;k++){const x=(i%2?-26:4)+k*6,p=mesh(C(1.7+k*.2,.6),mat(['#c56a3c','#5a626b','#c56a3c','#30363c'][k],{metalness:.6,roughness:.35}),[x,34,-R0+1],g);p.rotation.x=Math.PI/2;mesh(B(.35,3.4,.3),mat('#3b2417'),[x,37,-R0+1],g)}
  const n=66,im=new THREE.InstancedMesh(B(1,1,1),mat('#fff'),n*2),m=new THREE.Matrix4(),col=new THREE.Color();for(let r=0,j=0;r<2;r++)for(let q=0;q<n;q++,j++){const h=rnd(3.2,5);m.makeScale(1.05,h,2);m.setPosition(-37+q*1.13,47.4+r*6.4+h/2,-R0+1.2);im.setMatrixAt(j,m);im.setColorAt(j,col.set(pick(BOOK)))}im.castShadow=false;im.receiveShadow=true;g.add(im);
  for(const y of[47,53.4])mesh(B(76,.6,2.8),mat('#fff',{map:tiled(T.shelf,8,.4)}),[0,y,-R0+1.4],g);
  frame(0,68,8,8,window_,'#5f3e1d')}
 mesh(new THREE.PlaneGeometry(R0*2,R0*2),mat('#fff',{map:tex(512,512,(g,w,h)=>{for(let y=0;y<8;y++)for(let x=0;x<3;x++){g.save();g.translate(x*200-(y%2)*90,y*64);g.fillStyle=pick(['#b9793f','#c28448','#ad6e37','#b67640']);g.fillRect(0,0,198,62);g.restore()}},5,5),roughness:.55}),[0,-.06,0],scene).rotation.x=-Math.PI/2;
 const rug=mesh(C(20,.08,60),mat('#b8432f',{map:tex(256,256,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);g.lineWidth=12;for(const[r,c]of[[118,'#f3c98b'],[92,'#e88c5a'],[60,'#f3c98b'],[30,'#e88c5a']]){g.strokeStyle=c;g.beginPath();g.arc(128,128,r,0,7);g.stroke()}})}),[0,.03,0],scene);rug.castShadow=false;
 grass=mesh(new THREE.CircleGeometry(300,40),mat('#69a347'),[0,-.6,0],scene);grass.rotation.x=-Math.PI/2;
 for(let i=0;i<16;i++){const a=i*.39+.2,d=rnd(95,150),c=new THREE.Group();c.position.set(Math.cos(a)*d,rnd(70,120),Math.sin(a)*d);for(let k=0;k<5;k++){const s=mesh(new THREE.SphereGeometry(rnd(6,11),14,10),new THREE.MeshBasicMaterial({color:'#fff',fog:false}),[k*9-18,rnd(-2,3),rnd(-4,4)],c);s.castShadow=false}c.userData.out=1;scene.add(c)}}
const house=scene.children.slice(before).filter(o=>o!==grass&&!o.userData.out);

/* ---------- ball and hamsters ---------- */
const BR=Sim.R,balls=[0,1].map(i=>{const g=new THREE.Group(),shell=new THREE.Group();g.add(shell);scene.add(g);const rim=mat(i?'#3f9fb8':'#ff7a3c',{roughness:.3});
  const glass=mesh(new THREE.SphereGeometry(BR,36,24),new THREE.MeshPhysicalMaterial({color:i?'#d8f3ff':'#ffeedd',transparent:true,opacity:.2,roughness:.05,clearcoat:1,depthWrite:false}),null,shell);glass.castShadow=glass.receiveShadow=false;
  for(let k=0;k<3;k++){const t=mesh(new THREE.TorusGeometry(BR,.04,8,48),rim,null,shell);if(k)t.rotation[k===1?'x':'y']=Math.PI/2}
  mesh(new THREE.SphereGeometry(BR*.8,16,12),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),null,g);
  const collar=mesh(new THREE.TorusGeometry(BR*1.02,.075,8,40),mat('#6f7780',{metalness:.85,roughness:.3}),null,g);collar.rotation.x=Math.PI/2;
  const grip=new THREE.Mesh(new THREE.TorusGeometry(BR*1.35,.06,8,40),glow('#ffd04a',2.4));grip.rotation.x=Math.PI/2;grip.position.y=-BR+.08;grip.visible=false;g.add(grip);
  // seen through scenery, so nobody loses their own ball behind a shelf
  const ghost=new THREE.Mesh(new THREE.SphereGeometry(BR*1.16,24,16),new THREE.MeshBasicMaterial({color:i?'#6fd6f2':'#ff9a5c',transparent:true,opacity:.5,depthWrite:false,depthFunc:THREE.GreaterDepth}));ghost.renderOrder=5;g.add(ghost);
  return{g,shell,grip}});
const LINKS=30,chainMesh=new THREE.InstancedMesh(new THREE.TorusGeometry(.13,.042,6,14),mat('#8d969e',{metalness:.85,roughness:.32}),LINKS);chainMesh.castShadow=true;chainMesh.frustumCulled=false;scene.add(chainMesh);
// the cart: two open wheels on one axle, a hamster in each
const cart=new THREE.Group();scene.add(cart);
const wheels=[0,1].map(i=>{const g=new THREE.Group(),spinner=new THREE.Group(),R=Wheels.R,rim=mat(i?'#3f9fb8':'#ff7a3c',{roughness:.35}),pale=mat('#fff4dc');g.add(spinner);cart.add(g);
  for(const s of[-1,1]){const t=mesh(new THREE.TorusGeometry(R-.09,.09,10,44),rim,[0,0,s*.2],spinner)}
  for(let k=0;k<16;k++){const a=k*Math.PI/8,b=mesh(C(.035,.42,6),pale,[Math.cos(a)*(R-.09),Math.sin(a)*(R-.09),0],spinner);b.rotation.x=Math.PI/2}
  const inner=i?-1:1;for(let k=0;k<3;k++){const b=mesh(B(1.75,.07,.05),rim,[0,0,inner*.2],spinner);b.rotation.z=k*Math.PI/3}
  const ghost=new THREE.Mesh(new THREE.SphereGeometry(R*1.12,24,16),new THREE.MeshBasicMaterial({color:i?'#6fd6f2':'#ff9a5c',transparent:true,opacity:.45,depthWrite:false,depthFunc:THREE.GreaterDepth}));ghost.renderOrder=5;g.add(ghost);
  const stop=new THREE.Mesh(new THREE.TorusGeometry(R+.1,.045,8,40),glow('#ffd04a',2.4));stop.visible=false;g.add(stop);
  return{g,spinner,stop,a:0,rider:null}});
const axle=mesh(C(.11,Wheels.AX-.3,14),mat('#6f7780',{metalness:.85,roughness:.3}),null,cart);mesh(new THREE.SphereGeometry(Wheels.HUB,18,12),mat('#ffd04a',{metalness:.4,roughness:.35}),null,axle);
function hamster(col,light){const g=new THREE.Group(),s=new THREE.SphereGeometry(1,20,14),f=mat(col,{roughness:.95}),w=mat(light,{roughness:.95}),pink=mat('#f3a5a0'),dark=mat('#1c120d',{roughness:.15});
  const e=(m,x,y,z,a,b,c)=>{const o=mesh(s,m,[x,y,z],g);o.scale.set(a,b,c);return o};
  e(f,0,0,0,.36,.29,.27);e(w,.02,-.1,0,.3,.22,.24);e(f,.28,.12,0,.23,.21,.22);e(w,.36,.04,.1,.13,.11,.11);e(w,.36,.04,-.1,.13,.11,.11);e(pink,.5,.12,0,.035,.03,.04);
  for(const z of[-1,1]){e(f,.18,.32,z*.15,.05,.08,.08);e(pink,.205,.32,z*.15,.035,.05,.05);e(dark,.43,.19,z*.115,.042,.05,.042);e(mat('#fff',{emissive:'#fff'}),.462,.21,z*.12,.013,.015,.013)}
  g.userData.feet=[[.2,.12],[.2,-.12],[-.18,.13],[-.18,-.13]].map(([x,z])=>e(pink,x,-.28,z,.08,.05,.055));return g}
const hams=[hamster('#e9852b','#fff0d6'),hamster('#8794a6','#f6f7fa')];hams.forEach((h,i)=>{h.scale.setScalar(1.55);balls[i].g.add(h);const w=wheels[i].rider=hamster(...[['#e9852b','#fff0d6'],['#8794a6','#f6f7fa']][i]);w.scale.setScalar(1.12);wheels[i].g.add(w)});
const plane=new THREE.Group(),prop=new THREE.Group(),guide=mesh(new THREE.ConeGeometry(.22,.8,14),glow('#ffc23a',2.4),null,scene),pilots=[];scene.add(plane);guide.castShadow=false;
{const red=mat('#d9483b',{roughness:.4}),cream=mat('#fff0cf',{roughness:.6}),dark=mat('#3b2417'),wing=mat('#fff',{map:tiled(T.stripe2||T.board,1,2),roughness:.6}),part=(g,m,p,r)=>{const o=mesh(g,m,p,plane);if(r)o.rotation.set(...r);return o};
 part(new THREE.CylinderGeometry(.24,.52,2.5,24),red,[-.75,0,0],[0,0,Math.PI/2]);part(new THREE.CylinderGeometry(.52,.44,.9,24),red,[.95,0,0],[0,0,-Math.PI/2]);part(new THREE.CylinderGeometry(.46,.3,.25,24),cream,[1.5,0,0],[0,0,-Math.PI/2]);
 part(B(1,.09,3.75),red,[.35,-.24,0]);part(B(1,.09,3.75),red,[.35,1.22,0]);for(const z of[-1.75,1.75]){part(B(1.02,.11,.3),cream,[.35,-.24,z]);part(B(1.02,.11,.3),cream,[.35,1.22,z])}
 for(const z of[-1.35,1.35])for(const x of[.05,.65])part(C(.035,1.46,8),cream,[x,.49,z]);for(const z of[-.42,.42])for(const x of[.05,.7])part(C(.03,.9,8),dark,[x,.8,z]);
 part(B(.6,.07,1.5),red,[-1.75,.12,0]);part(B(.55,.75,.07),cream,[-1.8,.48,0]);for(const z of[-.45,.45]){part(C(.2,.1,18),dark,[.75,-.78,z],[Math.PI/2,0,0]);part(C(.035,.55,8),dark,[.75,-.52,z*.8],[z>0?-.3:.3,0,0])}
 for(const x of[.5,-.55]){const t=part(new THREE.TorusGeometry(.33,.05,8,24),dark,[x,.42,0],[Math.PI/2,0,0]);t.castShadow=false}
 prop.position.set(1.72,0,0);plane.add(prop);mesh(B(.05,1.7,.16),mat('#8a5a2b'),null,prop);mesh(new THREE.SphereGeometry(.14,14,10),mat('#ffd04a'),null,prop);const blur=mesh(new THREE.CircleGeometry(.86,28),mat('#fff4dc',{transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}),null,prop);blur.rotation.y=Math.PI/2;blur.castShadow=false;
 [['#e9852b','#fff0d6','#3f9fb8'],['#8794a6','#f6f7fa','#e2574c']].forEach(([a,b,c],i)=>{const h=hamster(a,b);h.scale.setScalar(1.05);h.position.set(i?-.55:.5,.52,0);plane.add(h);const f=mesh(B(.62,.12,.07),mat(c),[-.42,.02,0],h),g=mesh(new THREE.TorusGeometry(.2,.035,8,20),mat(c),[.3,.16,0],h);g.rotation.y=Math.PI/2;pilots.push({h,f})})}
const att={yaw:0,pitch:0,roll:0};let trail=0;
function drawPlane(st,dt,snap){const k=snap?1:1-Math.exp(-dt*26);att.yaw=turn(att.yaw,st.yaw,k);att.pitch+=(st.pitch-att.pitch)*k;att.roll+=(st.roll-att.roll)*k;const q=Plane.facing(att).q;plane.quaternion.set(...q);
  vA.set(-.02,.5,0).applyQuaternion(plane.quaternion);plane.position.copy(view.p[0]).add(view.p[1]).multiplyScalar(.5).sub(vA);plane.visible=!(S&&st.dead>0);const live=S&&!(st.dead>0);
  prop.rotation.x+=dt*(S?38:6);if(!S||st.ready>0)plane.position.y+=Math.sin(clock*3)*.06;
  pilots.forEach(({h,f},i)=>{squeakT[i]-=dt;const x=S?+st.in[i].x||0:0,pitchSeat=i===(st.sw?1:0);h.rotation.set(pitchSeat?0:x*.32,0,pitchSeat?x*.3:0);h.position.y=.52+(squeakT[i]>0?Math.abs(Math.sin(clock*22))*.16:0);f.rotation.set(0,Math.sin(clock*13+i)*.35,Math.sin(clock*17+i)*.2)});
  if(live&&st.ready<=0&&(trail-=dt)<0){trail=.07;vA.set(-2,.1,0).applyQuaternion(plane.quaternion).add(plane.position);puff([vA.x,vA.y,vA.z],'#fff',1,.5,{g:-.4,op:.6,size:1.3,life:1.3})}
  const L=hoopSets[game+mapN],cur=S?st.cur:0,pulse=1+Math.sin(clock*7)*.035;L.forEach((sec,i)=>sec.forEach((h,j)=>{const done=i<cur||i===cur&&j<st.ring,next=S&&i===cur&&j===st.ring;h.o.visible=i>=cur-1&&i<=cur+2;h.o.material=done?h.soft?HOOP.soft:HOOP.done:next?h.soft?HOOP.mark:HOOP.next:h.soft?HOOP.soft:HOOP.later;h.o.scale.setScalar(next&&h.soft?pulse:1);if(h.g.move)h.o.position.set(...h.g.at(S?S.t:clock))}));
  const t=live&&cur<12&&L[cur][st.ring];guide.visible=!!t;if(t){guide.position.copy(plane.position);guide.position.y+=2.1;vB.copy(t.o.position).sub(plane.position).normalize();guide.quaternion.setFromUnitVectors(up,vB)}}
// a small engine, only while you fly
let hum=null;function engine(on,v){if(!AC)return;if(!hum){const o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';f.type='lowpass';f.frequency.value=260;g.gain.value=0;o.connect(f).connect(g).connect(AC.destination);o.start();hum={o,g}}hum.g.gain.setTargetAtTime(on?.03:0,AC.currentTime,.12);hum.o.frequency.setTargetAtTime(52+v*5,AC.currentTime,.15)}
const face=[0,0],squeakT=[0,0];
// Running has nothing to do with how fast the ball turns: the legs go flat out the moment you push, and slip until the
// ball has caught up. The hamster climbs the front wall while it slips, and is carried up the back wall when it stops running.
const legs=[0,1].map(()=>({ph:0,run:0,tilt:0,drop:0}));
function scamper(o,i,push,roll,dt,R,wild){const L=legs[i],slip=push*Math.max(0,1-Math.max(0,roll)),want=wild?1:push;L.run+=(want-L.run)*(1-Math.exp(-dt*(want>L.run?26:9)));L.ph+=dt*L.run*(wild?34:30+22*slip);
  L.tilt+=((push?.12+.5*slip:-.42*Math.min(1,Math.abs(roll))*Math.sign(roll))-L.tilt)*(1-Math.exp(-dt*7));
  const s=Math.sin(L.ph),g=L.run,a=L.tilt,x=Math.sin(a)*R,y=-Math.cos(a)*R+Math.abs(s)*.06*g;
  o.userData.feet.forEach((f,j)=>{const q=L.ph+[0,.9,3.3,4.2][j];f.position.x=(j<2?.2:-.18)+Math.cos(q)*.15*g;f.position.y=-.28+Math.max(0,Math.sin(q))*.13*g;f.rotation.z=Math.cos(q)*.7*g});
  if(slip>.45&&S&&(L.drop-=dt)<0){L.drop=.09;const p=view.p[i];puff([p.x,p.y+R*1.3,p.z],'#bfe9ff',1,2.4,{size:.8,life:.7})}
  return{x,y,a:a+s*.09*g,wag:Math.cos(L.ph)*.07*g}}
// particles
const pg=new THREE.IcosahedronGeometry(1,0),parts=[];
function puff(p,color,n,sp,o={}){for(let i=0;i<n&&parts.length<260;i++){const m=new THREE.Mesh(pg,o.glow?glow(color,2.6,{transparent:true}):mat(color,{transparent:true,opacity:o.op??.9}));m.position.set(p[0]+rnd(-.3,.3),p[1]+rnd(-.3,.3),p[2]+rnd(-.3,.3));const v=o.dir?[o.dir[0]*sp+rnd(-1,1),rnd(.3,1.6),o.dir[1]*sp+rnd(-1,1)]:[rnd(-1,1)*sp,rnd(.1,1.2)*sp,rnd(-1,1)*sp];const r=rnd(.05,.16)*(o.size||1);m.scale.set(r,r*(o.flat||1),r);scene.add(m);parts.push({m,v,t:rnd(.4,.9)*(o.life||1),g:o.g??9})}}

/* ---------- sound ---------- */
let AC;function audio(){try{AC??=new AudioContext();AC.resume()}catch{}}
function tone(f,to,d,type='square',v=.05,at=0){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(30,to),n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(AC.destination);o.start(n);o.stop(n+d)}
function noise(d,f,v=.2){if(!AC)return;const b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length);const s=AC.createBufferSource(),q=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;q.type='lowpass';q.frequency.value=f;g.gain.value=v;s.connect(q).connect(g).connect(AC.destination);s.start()}

/* ---------- game state ---------- */
let role=null,myIdx=0,peer=null,conn=null,W=null,S=null,phase='home',mode='hard',game='chain',mapN=0,q=0,lastQ=0,lastHeard=0,outbox=[],names=['Orange','Grey'],focus=0;
const mine=Sim.blank(),other=Sim.blank(); // this keyboard's inputs; 'other' is player 2 on a shared keyboard
let guestIn=Sim.blank(),ack=0,inId=0,pending=[];
const G=()=>GAMES[game],Wd=()=>G().maps[mapN].world;
const KINDS={chain:['Chained','Two balls on a chain. You each roll and jump. If one falls, the other gets dragged along.'],wheels:['One wheel each','One cart, two wheels, no steering and no jump. Each of you only rolls your own wheel forward, back, or brakes.'],plane:['Two pilots','One toy plane that never stops. One of you only has up and down, the other only left and right.']};
const HELP={plane:'One pilot: W up, S down. The other: A left, D right. Space or Shift slows down, C swaps seats<br>Mouse or Q / E look, F squeak, R give up, Esc free mouse',plane2:'W up, S down, A left, D right (arrows work too). Space or Shift slows down<br>Mouse or Q / E look, F squeak, R give up, Esc free mouse',chain:'WASD roll, Space jump, Shift hold on tight, hold Space to climb the chain<br>Mouse or Q / E look, F squeak, R give up, Esc free mouse',wheels:'W forward, S backward, Space or Shift brake. To turn, one of you goes and the other stops.<br>Mouse or Q / E look, C countdown, F squeak, R give up, Esc free mouse',both:'Left wheel: W and S, left Shift brakes. Right wheel: up and down arrows, right Shift brakes. Space brakes both.<br>Mouse or Q / E look, R give up, Esc free mouse'};
const both=()=>game!=='chain'&&(role==='solo'||role==='local'); // one keyboard drives both wheels
function setGame(g,n=mapN){game=KINDS[g]?g:'chain';mapN=G().maps[n]?+n:0;const key=build(game,mapN);for(const k in maps)maps[k].visible=k===key;flags=flagSets[key];FX.setMood(moodOf(game,mapN));const open=!!G().maps[mapN].open;for(const o of house)o.visible=!open;grass.position.y=open?-.03:-.6;cart.visible=game==='wheels';chainMesh.visible=game==='chain';plane.visible=game==='plane';guide.visible=false;for(const b of balls)b.g.visible=game==='chain'}
const fresh=o=>G().create({map:mapN,mode,...o});
const FLY={easy:'Every section saves. Crash and you go back to the start of the one you are in.',hard:'Only every third section saves: 4, 7 and 10. Crash and you go back to the last save.',flood:'Crashes put you back in your section, but the water keeps rising. Touch it and you start over from the very bottom.',mercy:'Nothing saves. One crash and you start over from the very first ring.'};
const MODES={easy:['Kind','Every cushion saves. Fall and you go back one section at most.'],hard:['Difficult','Only every third cushion saves: 4, 7 and 10. Everything between is at risk.'],flood:['Rising water','One life. Nothing saves, falls are survivable, and the water never stops climbing. Touch it and you both start over from the very bottom.'],mercy:['No mercy','Nothing saves. You land where you land, even if that is the living room floor.']};
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem('rollmates-'+k);localStorage.setItem('rollmates-'+k,v)}catch{return null}};
const cpKey=()=>(game==='plane'?'cpp':game==='wheels'?'cpw':'cp2')+(mapN||'');
const nm=i=>names[i]||'Nobody';
const CRASH=['{n} did that.','{n} said "I got it".','{n} thought the other one had it.','That one goes to {n}.','{n} saw it coming and did nothing.','{n} blames the wind.','Up, {n}. Or down. Or anything.'],WFALL=['{n} had ONE wheel.','{n} went first. The axle did the rest.','{n} said "go, go, go".','{n} braked. Or did not. Hard to say.','Was that {n}? That was {n}.','{n} thought left was right.','{n} blames the other wheel.'],FALL=['{n} had ONE job.','{n} took you both down.','{n} went first. The chain did the rest.','{n} said "trust me".','{n} would like to blame the chain.','Was that {n}? That was {n}.','{n} saw a sunflower seed.','{n} jumped without counting.'],FAR=['{d} down. That took a while to climb.','{d} straight down. Breathe.','{d}. Do not look at each other.'],SAVE=['{n} held on!','Saved by {n}. Say thank you.','{n} is the strong one.'];
let sayT=0;function say(t,d=2.6){$('say').textContent=t;$('say').style.opacity=1;sayT=d}
const cm=v=>Math.max(0,Math.round(v*5))+' cm';
function fx(e){const i=e.i?1:0,n=nm(i),f=a=>pick(a).replaceAll('{n}',n).replaceAll('{d}',cm(+e.d||0)),P=view.p[i],p=[P.x,P.y,P.z],m=[(view.p[0].x+view.p[1].x)/2,(view.p[0].y+view.p[1].y)/2,(view.p[0].z+view.p[1].z)/2];switch(e.k){
  case'ring':tone(660+60*(+e.n||0),990+60*(+e.n||0),.16,'triangle',.12);puff(m,'#ffd04a',10,5,{glow:1,size:.7});break;
  case'crash':noise(.45,900,.5);tone(240,60,.4,'sawtooth',.08);shake=.5;puff(m,'#d9483b',16,9,{size:1.5});puff(m,'#fff0cf',12,8,{size:1.3});puff(m,'#ffb35c',12,6,{glow:1});say(e.why==='wall'?n+' flew off the map.':e.why==='high'?'Too high. '+n+' wanted to see space.':f(CRASH),3);break;
  case'swap':tone(500,800,.12,'triangle',.1);say('Seats swapped! '+names[S&&S.sw?1:0]+' has up and down now.',2.6);break;
  case'jump':tone(i?230:280,i?520:640,.16,'triangle',.11);puff([p[0],p[1]-.7,p[2]],'#fff4dc',7,2.5,{g:2});break;
  case'grab':noise(.06,3800,.16);tone(420,760,.12,'triangle',.07);break;
  case'count':if(countT<=0){countT=3.99;countN=0}break;
  case'boing':tone(180,900,.28,'sine',.16);puff([p[0],p[1]-.7,p[2]],'#8dff9a',10,4,{g:3,glow:1});break;
  case'drown':noise(.5,700,.4);tone(500,90,.6,'sine',.12);$('lost').querySelector('p').textContent=n+' touched the water first. You drowned in section '+(Math.min(11,+e.n||0)+1)+' after '+time(+e.t||0)+'. Back to the very bottom.';lostT=3.2;puff(p,'#7ff3ff',26,6,{glow:1});break;
  case'crack':noise(.12,1800,.25);break;
  case'thud':noise(.14,220,.45);shake=.12;break;
  case'bridge':[330,440,660].forEach((x,k)=>tone(x,x,.12,'triangle',.1,k*.07));say('Bridge up. Go!',1.6);break;
  case'save':[392,523,784].forEach((x,k)=>tone(x,x*1.05,.12,'triangle',.11,k*.06));say(f(SAVE));puff(p,'#ffd04a',14,5,{glow:1});break;
  case'bump':noise(.09,300+e.f*700,.1+e.f*.35);if(e.f>.5)shake=e.f*.3;if(e.f>.35)puff([p[0],p[1]-.4,p[2]],'#ffb35c',Math.round(e.f*9),5,{glow:1,size:.6,life:.6});break;
  case'clack':noise(.05,2600,.2);tone(700,420,.05,'triangle',.08);break;
  case'fall':squeal();say((e.d>12?f(FAR)+' ':'')+f(game==='wheels'?WFALL:FALL),3.2);break;
  case'giveup':say(n+' gave up.');break;
  case'spawn':view.snap=true;aimCam();tone(500,700,.08,'triangle',.06);break;
  case'need':say('The toaster needs the weight of both of you.',3);break;
  case'unsnag':noise(.2,3500,.25);break;
  case'check':[523,659,784].forEach((x,k)=>tone(x,x,.18,'triangle',.1,k*.09));puff(m,'#ffd04a',26,6,{glow:1});if(e.n<12)say((e.saved?'Saved! ':'')+'Section '+(e.n+1)+': '+Wd().NAMES[e.n],3);aimCam();if((role==='host'||role==='local')&&e.saved&&e.n<12&&e.n>(+store(cpKey())||0))store(cpKey(),e.n);break;
  case'arm':for(let k=0;k<4;k++)tone(900,900,.04,'square',.04,k*.17);break;
  case'launch':noise(.3,1500,.4);tone(140,900,.35,'sawtooth',.1);puff(m,'#c98b45',16,6);toast=1;break;
  case'win':[523,659,784,1046,1318].forEach((x,k)=>tone(x,x,.3,'triangle',.12,k*.13));for(const c of GAY)puff(m,c,24,11,{life:2,size:1.5,glow:1});break;
  case'squeak':squeakT[i]=.5;tone(i?1100:1400,i?1700:2300,.09,'sine',.14);tone(i?1700:2200,i?1000:1300,.1,'sine',.12,.09);break;
}}
function squeal(){tone(1500,2600,.16,'sine',.09);tone(1200,500,.5,'sine',.08,.14)}
let shake=0,toast=0,countT=0,countN=0,lostT=0;

/* ---------- networking: the host runs the ball, the guest mirrors it ---------- */
const msg=t=>$('msg').textContent=t;
const cleanName=(s,d)=>String(s??'').replace(/[^\p{L}\p{N} _.!-]/gu,'').trim().slice(0,12)||d;
const myName=d=>cleanName($('name').value,d);
const NET={relays:'None of the meeting servers answered. Check your internet, or turn off a VPN or ad blocker and try again.',missing:'No room with that code. Check the letters, and that the room is still open on the other screen.',blocked:'Found the room, but the connection kept failing. Try once more, or try a phone hotspot on one side.',old:'You have different versions. Both of you should refresh the page.',full:'That room already has two hamsters.'};
const reason=t=>NET[t]||'Could not connect. Try again.';
// a player who went quiet does not keep their seat
const taken=()=>!!(conn&&conn.open&&performance.now()-lastHeard<2500);
function host(){
  leave();const L='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  // your room keeps its code, so an old code or link still finds you after a refresh
  let code=store('room')||'';if(!/^[A-HJKMNP-Z2-9]{5}$/.test(code)){code='';crypto.getRandomValues(new Uint32Array(5)).forEach(n=>code+=L[n%L.length]);store('room',code)}msg('Opening a room…');$('create').disabled=true;
  const me=peer=Net.host(code,m=>m.v!==VERSION?'old':taken()?'full':'');
  me.on('open',()=>{if(peer!==me||role==='host')return;$('create').disabled=false;msg('');role='host';myIdx=focus=0;names=[myName('Orange'),'Grey'];$('code').textContent=code;menu()});
  me.on('down',()=>{if(peer===me&&role==='host'&&!conn)menu('Lost the internet for a moment. Reconnecting, keep this open…')});me.on('up',()=>{if(peer===me&&role==='host'&&!conn&&phase!=='play')menu()});
  me.on('error',e=>{if(role!=='host'&&peer===me){leave();msg(reason(e.type))}});
  me.on('connection',c=>{
    c.on('open',()=>{if(peer!==me||taken())return c.close();const old=conn;conn=c;if(old)old.close();ack=0;guestIn=Sim.blank();if(W)S.jd[1]=0;names[1]=cleanName(c.metadata.n,'Grey');lastHeard=performance.now();if(phase==='play')say(names[1]+' is back.');else menu()});
    c.on('data',d=>{if(c!==conn||!d||typeof d!=='object')return;lastHeard=performance.now();if(phase!=='play'||!S)return;
      if(d.k==='i'&&[d.id,d.x,d.z,d.j].every(Number.isFinite)&&d.id>ack){ack=d.id;guestIn={x:clamp(d.x,-1,1),z:clamp(d.z,-1,1),g:d.g?1:0,c:d.c?1:0,j:d.j}}else if(d.k==='r')W.reset(1);else if(d.k==='c'){if(game==='plane')W.swap();else if(game==='wheels')W.ev.push({k:'count'})}else if(d.k==='s')W.ev.push({k:'squeak',i:1})});
    c.on('close',()=>{if(c===conn)lostGuest()})});
}
function lostGuest(){conn=null;if(phase==='play'){guestIn={...Sim.blank(),j:guestIn.j,g:1};say(names[1]+' left. The same code still works, so they can rejoin.',8)}else menu(names[1]+' left. The same code still works.')}
function join(){
  const code=$('joincode').value.trim().toUpperCase();if(code.length!==5)return msg('The code has 5 characters.');
  leave();msg('Connecting…');$('join').disabled=true;const me=peer=Net.join(code,{v:VERSION,n:myName('Grey')}),fail=t=>{if(peer===me){leave();msg(t)}};
  me.on('error',e=>fail(reason(e.type)));
  me.on('open',c=>{if(peer!==me)return;conn=c;role='guest';myIdx=focus=1;lastQ=0;pending=[];inId=0;Object.assign(mine,Sim.blank());lastHeard=performance.now();msg('');menu();
    c.on('data',d=>{if(!d||peer!==me)return;lastHeard=performance.now();try{apply(d)}catch(e){console.warn('bad update',e)}});
    c.on('close',()=>fail('The room closed.'))});
}
function leave(){const p=peer,c=conn;peer=null;conn=null;role=null;W=S=null;phase='home';outbox=[];if(c)c.close();if(p)p.destroy();$('create').disabled=$('join').disabled=false;$('home').hidden=false;$('lobby').hidden=$('hud').hidden=true;document.exitPointerLock?.()}
addEventListener('beforeunload',()=>{conn?.close();peer?.destroy()});
function snap(){const o={q:++q,ph:phase,md:mode,gm:game,mp:mapN,n:names,e:outbox,a:ack};if(W)o.s=W.save();return o}
const good=s=>s&&[s.p,s.v,s.n,s.nv].every(a=>Array.isArray(a)&&a.flat().every(Number.isFinite))&&s.p.length===2&&s.n.length===G().NODES&&[s.k,s.k0,s.kv].every(a=>Array.isArray(a)&&a.length===Wd().dyns.length&&a.every(Number.isFinite));
function apply(d){
  if(Array.isArray(d.n)){const was=names.join();names=[cleanName(d.n[0],'Orange'),cleanName(d.n[1],'Grey')];if(names.join()!==was&&phase!=='play')menu()}
  if(d.q>lastQ){lastQ=d.q;const g=KINDS[d.gm]?d.gm:'chain',mp=G().maps[d.mp]?+d.mp:0;if(g!==game||mp!==mapN){setGame(g,mp);W=S=null;if(phase!=='play')menu()}mode=MODES[d.md]?d.md:'hard';
    if(good(d.s)){const first=!W;if(first)W=fresh();S=W.S;W.load(d.s);if(first){view.snap=true;aimCam(true)}
      // replay what this player pressed since the host last heard from them, so their own ball answers at once
      pending=pending.filter(i=>i.id>d.a).slice(-24);if(d.ph==='play')for(const i of pending){S.in[1]=i;W.step(1/120);W.step(1/120)}W.ev.length=0}
    if(d.ph!==phase){phase=d.ph;if(phase==='play'){view.snap=true;aimCam(true);play()}else menu()}}
  if(Array.isArray(d.e))d.e.forEach(fx);
}
let last=performance.now(),n=0,acc=0;
function tick(){
  const now=performance.now(),dt=Math.min(.25,(now-last)/1000);last=now;n++;steer();
  if(role&&role!=='guest'&&W&&phase==='play'){
    if(both()){S.in[0]={...mine};S.in[1]={...other}}else if(role==='solo'){S.in[focus]={...mine};S.in[1-focus]={x:0,z:0,g:1,c:mine.c,j:S.jd[1-focus]}}else{S.in[0]={...mine};S.in[1]=role==='local'?{...other}:guestIn}
    W.advance(dt);const ev=W.ev.splice(0),out=ev.filter(e=>e.k!=='bump').concat(ev.filter(e=>e.k==='bump').slice(0,1));out.forEach(fx);if(role==='host'&&conn)outbox.push(...out);
    if(S.done){phase='over';setTimeout(()=>{if(phase==='over')menu()},2600)}}
  if(role==='host'&&conn&&conn.open){if(n%(conn.slow?4:2)===0){const dc=conn.dataChannel;if(!dc||dc.bufferedAmount<30000){conn.send(snap());outbox=[]}}
    if(now-lastHeard>9000){const c=conn;lostGuest();c.close()}}else if(!conn)outbox=[];
  if(role==='guest'&&conn&&conn.open){
    if(phase==='play'&&W){acc=Math.min(acc+dt,.1);while(acc>=1/60){acc-=1/60;const i={k:'i',id:++inId,x:Math.round(mine.x*100)/100,z:Math.round(mine.z*100)/100,g:mine.g,c:mine.c,j:mine.j};pending.push(i);if(pending.length>60)pending.shift();conn.send(i);S.in[1]=i;W.step(1/120);W.step(1/120);W.ev.length=0}}
    else if(n%40===0)conn.send({k:'h'});
    if(now-lastHeard>9000){leave();msg('Lost the connection.')}}
}
try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000/60)'])));w.onmessage=tick;w.onerror=()=>setInterval(tick,16)}catch{setInterval(tick,16)}

/* ---------- menus ---------- */
function start(){const from=$('fromrow').hidden?0:+$('from').value||0;W=fresh({start:from});S=W.S;for(const i of[mine,other])Object.assign(i,Sim.blank());S.jd=[0,guestIn.j];focus=myIdx;phase='play';for(const f of flags)if(f&&f.on){f.on=false;f.f.material=f.f.userData.off}view.snap=true;aimCam(true);play();say('Section '+(from+1)+': '+Wd().NAMES[from],3)}
function play(){$('home').hidden=$('lobby').hidden=true;$('hud').hidden=false;$('help').innerHTML=HELP[both()?game==='plane'?'plane2':'both':game];document.activeElement?.blur()}
function menu(note){
  if(!role)return;const h=role!=='guest',two=!!(conn&&conn.open),over=phase==='over'&&S;
  $('home').hidden=true;$('lobby').hidden=false;$('hud').hidden=true;document.exitPointerLock?.();
  $('ltitle').textContent=over?'You got the golden seed!':role==='solo'?'Practice':role==='local'?'One keyboard, two hamsters':h?'Your room':'You\'re in!';
  $('codebox').hidden=role!=='host'||two;$('hostctl').hidden=!h;
  $('lstatus').textContent=note||(game==='plane'&&both()?'You fly with both seats: W and S for up and down, A and D for left and right.':both()?(role==='solo'?'You drive both wheels: W and S for the left one, up and down arrows for the right one.':'Left wheel: W, S and left Shift. Right wheel: up, down and right Shift.'):role==='solo'?'You drive one hamster at a time. Tab swaps, and the other one holds on tight.':role==='local'?'Left: WASD, Space, left Shift. Right: arrows, Enter, right Shift.':h?(two?names[1]+' is here. Pick a game and how cruel it should be.':'Waiting for the other hamster…'):'Waiting for '+names[0]+' to start. Game: '+KINDS[game][0]+' on '+G().maps[mapN].name+'. '+KINDS[game][1]);
  $('stats').replaceChildren();
  if(over){const t=document.createElement('table'),row=(a,th)=>{const r=t.insertRow();a.forEach(x=>{const c=document.createElement(th?'th':'td');c.textContent=x;r.append(c)})};row(['',names[0],names[1]],1);row([game==='plane'?'Crashes they caused':'Falls they started',...S.blame]);if(game==='chain')row(['Rescues',...S.saves]);
    const p=document.createElement('p');p.textContent='Time '+time(S.clock)+', '+falls(S)+'.'+(role==='solo'?'':S.blame[0]===S.blame[1]?' Equally guilty.':' Dinner is on '+names[S.blame[0]>S.blame[1]?0:1]+'.');$('stats').append(p,t)}
  $('gdesc').textContent=KINDS[game][1];$('maps').replaceChildren(...G().maps.map((m,i)=>{const b=document.createElement('button');b.textContent=m.name;b.setAttribute('aria-pressed',i===mapN);b.onclick=()=>{if(i===mapN)return;setGame(game,i);W=S=null;if(phase==='over')phase='home';store('map',i);menu()};return b}));$('mapdesc').textContent=G().maps[mapN].about;$('games').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===game));
  $('mdesc').textContent=game==='plane'&&FLY[mode]||MODES[mode][1];$('modes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode));
  const max=role==='solo'?11:Math.min(11,+store(cpKey())||0),sel=$('from'),was=sel.value;$('fromrow').hidden=mode==='mercy'||mode==='flood'||!max;sel.replaceChildren(...Array.from({length:max+1},(_,i)=>new Option('Section '+(i+1)+': '+Wd().NAMES[i],i)));sel.value=was&&+was<=max?was:0;
  $('start').disabled=role==='host'&&!two;$('start').textContent=over?'Go again':game==='plane'?'Take off':'Start rolling';
}
const falls=S=>game==='plane'?S.falls+(S.falls===1?' crash':' crashes'):plural(S.falls,'fall');
const plural=(n,w)=>n+' '+w+(n===1?'':'s'),time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
for(const g in KINDS){const b=document.createElement('button');b.textContent=KINDS[g][0];b.dataset.g=g;b.onclick=()=>{if(g===game)return;setGame(g);W=S=null;if(phase==='over')phase='home';store('game',g);menu()};$('games').append(b)}
setGame(store('game')||'chain',store('map')||0);
for(const m in MODES){const b=document.createElement('button');b.textContent=MODES[m][0];b.dataset.m=m;b.onclick=()=>{mode=m;menu()};$('modes').append(b)}
// Auto starts at full looks and steps down only if the computer cannot keep up
const LOOKS={auto:['Auto',3],full:['Full glow',3],fast:['Fast',1]},looks=k=>{if(!LOOKS[k])k='auto';store('looks',k);FX.lock=k!=='auto';FX.quality=LOOKS[k][1];$('looks').textContent='Graphics: '+LOOKS[k][0];$('looks').onclick=()=>{const a=Object.keys(LOOKS);looks(a[(a.indexOf(k)+1)%3])}};looks(store('looks')||'auto');
$('name').value=store('name')||'';$('name').onchange=()=>store('name',$('name').value);
$('create').onclick=()=>{audio();host()};$('join').onclick=()=>{audio();join()};$('joincode').onkeydown=e=>{if(e.key==='Enter')$('join').click()};
$('solo').onclick=()=>{audio();leave();role='solo';myIdx=focus=0;names=['Orange','Grey'];msg('');menu()};$('local').onclick=()=>{audio();leave();role='local';myIdx=focus=0;names=['Orange','Grey'];msg('');menu()};
$('start').onclick=()=>{audio();start();lock()};$('leave').onclick=()=>{leave();msg('')};
$('copy').onclick=async()=>{const c=$('code').textContent,web=location.protocol==='https:';try{await navigator.clipboard.writeText(web?location.href.split(/[?#]/)[0]+'#'+c:c);$('copy').textContent=web?'Link copied':'Code copied'}catch{$('copy').textContent='Select the code to copy'}setTimeout(()=>$('copy').textContent='Copy',1800)};
if(/^#[A-Z0-9]{5}$/i.test(location.hash)){$('joincode').value=location.hash.slice(1).toUpperCase();msg('Type your name, then press Join room.')}
$('ver').textContent='Version '+VERSION;
if(location.protocol.startsWith('http'))fetch('version.txt?'+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{t=t.trim();if(/^[\d.]+$/.test(t)&&t!==VERSION){const b=document.createElement('button');b.textContent='Update to '+t;b.onclick=()=>{location.href=location.pathname+'?v='+t+location.hash};$('ver').append(b)}}).catch(()=>{});

/* ---------- controls ---------- */
let yaw=0,pitch=.46,dist=11,yawTo=null,lookT=9,dip=0,room=99,roomTo=99,peek=0;const ray=new THREE.Raycaster(),rayD=new THREE.Vector3(),rayP=new THREE.Vector3();const held={};
// flown past the next ring without going through it?
const missed=()=>{const g=Wd().rings[S.cur]?.[S.ring];if(!g||g.gate)return false;const c=g.at(S.t),d=(S.q[0]-c[0])*g.n[0]+(S.q[1]-c[1])*g.n[1]+(S.q[2]-c[2])*g.n[2];return d>2.5};
function aimCam(now){if(game==='plane'){yawTo=null;if(now||view.snap)yaw=S?S.yaw:0;return}const a=(S?Math.min(11,S.cur):0)*Math.PI/2;yawTo=a;if(now){yaw=a;yawTo=null}}
function lock(){if(role!=='local')$('view').requestPointerLock?.()?.catch?.(()=>{})}
const send=o=>conn&&conn.open&&conn.send(o),active=()=>phase==='play'&&S&&$('lobby').hidden;
const H=c=>held[c]?1:0;
function steer(){ // held keys become a direction relative to the camera
  const set=(o,f,s)=>{const l=Math.hypot(f,s)||1,c=Math.cos(yaw),n=Math.sin(yaw);f/=l;s/=l;o.x=c*f-n*s;o.z=n*f+c*s},loc=role==='local',on=active();
  const af=H('ArrowUp')-H('ArrowDown'),as=H('ArrowRight')-H('ArrowLeft');set(mine,on?H('KeyW')-H('KeyS')||(loc?0:af):0,on?H('KeyD')-H('KeyA')||(loc?0:as):0);
  mine.g=on&&(H('ShiftLeft')||!loc&&H('ShiftRight'))?1:0;mine.c=on&&H('Space')?1:0;
  if(game==='plane'){const ud=on?H('KeyW')-H('KeyS')||af:0,lr=on?H('KeyD')-H('KeyA')||as:0,g=on&&(H('Space')||H('ShiftLeft')||H('ShiftRight'))?1:0;mine.z=mine.c=0;mine.g=g;if(both()){mine.x=ud;Object.assign(other,{x:lr,z:0,c:0,g})}else mine.x=S&&(S.sw?1:0)===myIdx?ud:lr;return}
  if(game==='wheels'){const w=H('KeyW')-H('KeyS'),b=H('Space');mine.z=mine.c=0;mine.x=on?both()?w:w||af:0;mine.g=on&&(b||H('ShiftLeft')||!both()&&H('ShiftRight'))?1:0;
    if(both()){other.x=on?af:0;other.z=other.c=0;other.g=on&&(b||H('ShiftRight')||H('Enter'))?1:0}return}
  if(loc){set(other,on?af:0,on?as:0);other.g=on&&H('ShiftRight')?1:0;other.c=on&&H('Enter')?1:0}}
addEventListener('keydown',e=>{if(!active())return;if(e.code.startsWith('Arrow')||['Space','Enter','Tab'].includes(e.code))e.preventDefault();if(e.repeat)return;held[e.code]=1;const local=role==='local';
  if(e.code==='Space')mine.j++;else if(e.code==='Enter'&&local)other.j++;
  else if(e.code==='Tab'&&role==='solo'&&game==='chain'){focus=1-focus;mine.j=S.jd[focus];squeakT[focus]=.4}
  else if(e.code==='KeyR'){if(role==='guest')send({k:'r'});else W.reset(focus)}else if(e.code==='KeyC'&&game!=='chain'&&!both()){if(role==='guest')send({k:'c'});else if(game==='plane')W.swap();else W.ev.push({k:'count'})}else if(e.code==='KeyF'){if(role==='guest')send({k:'s'});else W.ev.push({k:'squeak',i:focus})}});
addEventListener('keyup',e=>{held[e.code]=0});
addEventListener('blur',()=>{for(const k in held)held[k]=0});
$('view').addEventListener('pointerdown',()=>{if(active()){audio();lock()}});
addEventListener('mousemove',e=>{if(!active())return;if(document.pointerLockElement||e.buttons){yaw+=clamp(e.movementX,-150,150)*.0032;pitch=clamp(pitch+clamp(e.movementY,-150,150)*.0026,-.25,1.25);yawTo=null;lookT=0}});
addEventListener('wheel',e=>{if(active())dist=clamp(dist+e.deltaY*.01,5,18)},{passive:true});

/* ---------- drawing ---------- */
const V3=()=>new THREE.Vector3(),view={p:[V3(),V3()],n:Array.from({length:Sim.NODES},V3),snap:true},spin=new THREE.Quaternion(),vA=V3(),vB=V3(),focusP=V3(),M4=new THREE.Matrix4(),one=new THREE.Vector3(1,1,1),fwd=new THREE.Vector3(1,0,0),qa=new THREE.Quaternion(),qb=new THREE.Quaternion().setFromAxisAngle(fwd,Math.PI/2);let prev=performance.now(),clock=0,taut=false;
const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
const demo=Sim.create({mode:'easy'}).S;demo.p=[[-34,Sim.R,-34.6],[-33.4,Sim.R,-31.9]];demo.n=demo.n.map((_,k)=>{const t=(k+1)/(Sim.NODES+1);return[-34+.6*t+Math.sin(t*3.14)*1.2,.16+.64*(1-Math.min(1,Math.min(t,1-t)*5)),-34.6+2.7*t]});
const demoW=Wheels.create({mode:'easy'}).S;demoW.p=[[-35.6,Wheels.R,-33.9],[-33.6,Wheels.R,-32.75]];
const demoP=Plane.create({mode:'easy'}).S;demoP.yaw=.75;demoP.p=[[-34.6,1.75,-32.2],[-35.4,1.75,-33]];
const X=V3(),Y=V3(),Z=V3(),up=new THREE.Vector3(0,1,0);let cartYaw=0;
function drawCart(st,dt){
  Z.copy(view.p[1]).sub(view.p[0]).normalize();X.crossVectors(up,Z);if(X.lengthSq()<1e-4)X.set(1,0,0);X.normalize();Y.crossVectors(Z,X);M4.makeBasis(X,Y,Z);cartYaw=Math.atan2(X.z,X.x);
  axle.position.copy(view.p[0]).add(view.p[1]).multiplyScalar(.5);axle.quaternion.setFromUnitVectors(up,Z);
  wheels.forEach((o,i)=>{const w=S?st.w[i]:0,I=st.in[i],go=S&&!I.g?I.x:0,R=o.rider;o.g.position.copy(view.p[i]);o.g.quaternion.setFromRotationMatrix(M4);o.a-=w*dt/Wheels.R;o.spinner.rotation.z=o.a;
    o.stop.visible=!!(S&&I.g);squeakT[i]-=dt;const dir=Math.abs(go)>.1?go:w<-.6?-1:1;face[i]+=((dir<0?Math.PI:0)-face[i])*(1-Math.exp(-dt*12));const J=scamper(R,i,Math.min(1,Math.abs(go)),w*dir/5,dt,.53);
    R.rotation.set(J.wag,face[i],J.a);R.position.set(Math.cos(face[i])*J.x,J.y+(squeakT[i]>0?Math.abs(Math.sin(clock*22))*.18:0),0)})}
const curve=new THREE.CatmullRomCurve3([view.p[0],...view.n,view.p[1]]);
function frame(now){requestAnimationFrame(frame);const real=(now-prev)/1000,dt=Math.min(.05,real);prev=now;clock+=dt;
  const w=innerWidth,h=innerHeight,pr=Math.min(1.75,devicePixelRatio||1);if(gl.domElement.width!==Math.floor(w*pr)||gl.domElement.height!==Math.floor(h*pr)){gl.setPixelRatio(pr);gl.setSize(w,h,false);FX.size(w,h,pr);cam.aspect=w/h;cam.updateProjectionMatrix()}
  const st=S||(game==='plane'?demoP:game==='wheels'?demoW:demo),t=S?S.t:clock,k=1-Math.exp(-dt*(role==='guest'?26:48));
  for(const c of Wd().colliders)if(c.obj){if(c.at){const a=c.at(t,S);c.obj.position.set(...a.p);c.obj.quaternion.set(...a.q)}if(c.on){const u=c.obj.userData,l=c.left(t);c.obj.visible=c.on(t);if(u.blink)u.blink.color.copy(u.col).multiplyScalar(l<1&&Math.sin(clock*30)<0?.25:2.6)}}
  const jump=view.snap||view.p[0].distanceTo(vA.set(...st.p[0]))>9;view.snap=false;
  const go=(o,p)=>{vA.set(...p);jump?o.copy(vA):o.lerp(vA,k)};st.p.forEach((p,i)=>go(view.p[i],p));st.n.forEach((p,i)=>go(view.n[i],p));
  for(const b of belts){const m=b.t;if(b.side)m.offset.y-=b.v*dt*Math.sign(m.repeat.y);else m.offset.x-=b.v*dt*Math.sign(m.repeat.x)}
  if(game==='wheels')drawCart(st,dt);else if(game==='plane')drawPlane(st,dt,jump);
  else balls.forEach((b,i)=>{const v=st.v[i],P=view.p[i],sp=Math.hypot(v[0],v[2]),I=st.in[i],o=hams[i];b.g.position.copy(P);
    if(sp>.01){vB.set(v[2],0,-v[0]).normalize();spin.setFromAxisAngle(vB,sp*dt/BR);b.shell.quaternion.premultiply(spin)}
    b.grip.visible=!!(S&&I.g&&st.gr[i]>0);b.grip.scale.setScalar(1+Math.sin(clock*14)*.05);
    if(S&&Math.hypot(I.x,I.z)>.2)face[i]=turn(face[i],Math.atan2(-I.z,I.x),1-Math.exp(-dt*13));else if(!S)face[i]=-.75;
    squeakT[i]-=dt;const hang=S&&st.gr[i]<=0&&st.off[i]>.6,push=S&&!I.g?Math.min(1,Math.hypot(I.x,I.z)):0,fx=Math.cos(face[i]),fz=-Math.sin(face[i]),J=scamper(o,i,push,(v[0]*fx+v[2]*fz)/9,dt,BR*.42,hang||S&&I.c&&st.climb[i]);
    o.rotation.set(hang?Math.sin(clock*17)*.3:J.wag,face[i],hang?.7+Math.sin(clock*9)*.3:J.a);o.position.set(fx*J.x,J.y+(squeakT[i]>0?Math.abs(Math.sin(clock*22))*.2:0),fz*J.x)});
  if(game==='chain'){const pts=curve.points;for(let i=0;i<LINKS;i++){const u=(i+.5)/LINKS;curve.getPoint(u,vA);curve.getTangent(u,vB);qa.setFromUnitVectors(fwd,vB);if(i%2)qa.multiply(qb);const hide=vA.distanceTo(pts[0])<BR*.9||vA.distanceTo(pts.at(-1))<BR*.9;const gap=pts[0].distanceTo(pts.at(-1))/LINKS;one.set(hide?0:Math.max(1,Math.min(2.2,gap*5.6)),hide?0:1,hide?0:1);chainMesh.setMatrixAt(i,M4.compose(vA,qa,one))}chainMesh.instanceMatrix.needsUpdate=true}
  {const d=view.p[0].distanceTo(view.p[1]),tt=S&&game==='chain'&&d>st.len*.96;if(tt&&!taut){noise(.08,5200,.13);tone(1900,1300,.05,'square',.018)}if(tt||d<st.len*.88)taut=tt}
  const me=role==='local'||game!=='chain'?null:focus,Pm=me===null?null:view.p[me],Po=me===null?null:view.p[1-me];
  if(Pm)vB.copy(Pm).lerp(Po,S?.28:.5);else vB.copy(view.p[0]).add(view.p[1]).multiplyScalar(.5);if(jump)focusP.copy(vB);else focusP.lerp(vB,1-Math.exp(-dt*14));
  // moving scenery
  if(G().maps[mapN].open)float(clock);for(const c of Wd().colliders)if(c.turn&&c.obj)c.obj.userData.turn.rotation.z=c.turn(t);
  for(const f of fans)if(f.world===Wd()&&game==='plane'){const a=Plane.blow(f.w,t);f.sp+=((a?24:2)-f.sp)*Math.min(1,dt*6);f.b.rotation.z+=f.sp*dt;if(a&&S&&Math.abs(S.cur-f.w.sec)<1&&Math.random()<dt*30){const s=Math.sign(f.w.vz)||1,q=Wd().toWorld(f.w.sec,[rnd(f.w.x0,f.w.x1),rnd(1,9),-8*s]).p,d=f.w.sec*Math.PI/2;puff(q,'#fff',1,15,{dir:[-Math.sin(d)*s,Math.cos(d)*s],g:-Math.max(0,f.w.vy),op:.55})}}
  if(game==='chain'&&!mapN)for(const f of fans){if(f.world!==Wd())continue;const a=Sim.windAt(f.w,t),soon=t%(f.w.on+f.w.off)>f.w.off-.6;f.sp+=((a?26:soon?12:2)-f.sp)*Math.min(1,dt*6);f.b.rotation.z+=f.sp*dt;if(a&&Math.random()<dt*22&&S&&Math.abs(S.cur-f.w.sec)<1.5){const p=Sim.toWorld(f.w.sec,[f.x+rnd(-4,4),f.x*.1+rnd(1,5),-8]).p,d=f.w.sec*Math.PI/2;puff(p,'#fff',1,17,{dir:[-Math.sin(d),Math.cos(d)],g:0,op:.6})}}
  for(const c of Wd().colliders){const u=c.obj&&c.obj.userData;if(u&&u.toast){toast=Math.max(0,toast-dt*1.6);u.toast.forEach(m=>m.position.y=c.h[1]-.6+toast*2.2+(S&&S.launch>0?rnd(-.05,.05):0))}if(u&&u.seed){u.seed.rotation.y+=dt*1.5;u.seed.position.y=4.4+Math.sin(clock*2)*.3;u.seed.visible=!(S&&S.done)}}
  flags.forEach((f,i)=>{if(f&&Math.abs(i-(S?S.cur:0))<2&&FX.quality)f.f.userData.cloth(dt,clock+i*2,vA.copy(f.f.getWorldPosition(vB)).distanceTo(focusP)<5?9:0)});
  if(S)flags.forEach((f,i)=>{if(f&&!f.on&&i<=S.cp){f.on=true;f.f.userData.off=f.f.material;f.f.material=mat('#fff',{map:label(String(i+1),'#e2641f'),side:THREE.DoubleSide,emissive:'#e2641f',emissiveIntensity:.5})}});
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t-=dt;if(p.t<=0){scene.remove(p.m);p.m.material.dispose();parts.splice(i,1);continue}p.v[1]-=p.g*dt;p.m.position.x+=p.v[0]*dt;p.m.position.y+=p.v[1]*dt;p.m.position.z+=p.v[2]*dt;p.m.rotation.x+=dt*7;p.m.material.opacity=Math.min(p.m.material.opacity,p.t*3)}
  // camera
  if(S&&phase!=='home'){lookT+=dt;if(held.KeyQ||held.KeyE){yaw+=(held.KeyE?1:-1)*2*dt;yawTo=null;lookT=0}
    if(yawTo!==null){yaw=turn(yaw,yawTo,1-Math.exp(-dt*4));if(Math.abs(Math.sin((yaw-yawTo)/2))<.01)yawTo=null}else if(game!=='plane'&&lookT>4&&Math.hypot(st.v[focus][0],st.v[focus][2])>1.5)yaw=turn(yaw,Math.min(11,S.cur)*Math.PI/2,1-Math.exp(-dt*.7));
    if(game==='plane'){if(jump)yaw=S.yaw;else if(lookT>1)yaw=turn(yaw,S.yaw,1-Math.exp(-dt*3.2))}
    if(game==='wheels'&&yawTo===null&&lookT>1.2&&S.gr[0]>0&&S.gr[1]>0)yaw=turn(yaw,cartYaw,1-Math.exp(-dt*1.9));
    dip+=((me!==null&&S&&S.gr[me]<=0&&S.off[me]>.45&&S.p[1-me][1]>S.p[me][1]+1.5?1:0)-dip)*(1-Math.exp(-dt*5));const tilt=game==='plane'?pitch-.24:pitch*(1-dip)+Math.min(pitch,-.05)*dip;
    const d=dist*(phase==='over'?1.2:1);vB.set(focusP.x-Math.cos(yaw)*Math.cos(tilt)*d,focusP.y+1.1+Math.sin(tilt)*d,focusP.z-Math.sin(yaw)*Math.cos(tilt)*d);const m=R0-1.2;if(vB.y<WALLTOP&&!G().maps[mapN].open){vB.x=clamp(vB.x,-m,m);vB.z=clamp(vB.z,-m,m)}vB.y=Math.max(.6,vB.y);
    // come closer when furniture is in the way
    rayP.copy(focusP);rayP.y+=.9;rayD.copy(vB).sub(rayP);const full=rayD.length();rayD.divideScalar(full);
    if(jump||++peek%3===0){ray.set(rayP,rayD);ray.far=full+.6;roomTo=99;const skip=o=>!o.visible||o===cart||o===plane||o===guide||o===chainMesh||balls.some(b=>b.g===o)||parts.some(p=>p.m===o);
      for(const o of scene.children)if(!skip(o))for(const h of ray.intersectObject(o,true)){const g=h.object.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(h.object.visible&&!h.object.isPoints&&(h.object.isInstancedMesh||g.boundingSphere.radius>1.3)&&h.distance>1.2){roomTo=Math.min(roomTo,Math.max(3.2,h.distance-.7));break}}}
    room=jump||roomTo<room?roomTo:Math.min(roomTo,Math.min(room,full)+dt*7);if(room<full)vB.copy(rayP).addScaledVector(rayD,room);
    const o=phase==='over'&&!$('lobby').hidden?-3.2:0;cam.position.copy(vB);cam.lookAt(focusP.x-Math.sin(yaw)*o,focusP.y+.7,focusP.z+Math.cos(yaw)*o);shake*=Math.exp(-dt*7);cam.position.x+=rnd(-shake,shake);cam.position.y+=rnd(-shake,shake)}
  else{const a=Math.sin(clock*.12)*.12;cam.position.set(-28.2+a*3,2.6,-29.6-a*3);cam.lookAt(-35.2,1.1,-32.2);if(Math.random()<dt*.25)squeakT[Math.random()<.5?0:1]=.5}
  if(!S)focusP.copy(view.p[0]).add(view.p[1]).multiplyScalar(.5);sun.target.position.copy(focusP);FX.step(dt,clock,Wd(),S?Math.min(11,S.cur):0,view.p,focusP,S&&mode==='flood'?S.water:-99);
  if(S&&!$('hud').hidden){const y=Math.max(st.p[0][1],st.p[1][1])-BR;$('m').textContent=cm(y);$('where').textContent=S.cur<12?'Section '+(S.cur+1)+' of 12: '+Wd().NAMES[S.cur]:'';$('clock').textContent=time(S.clock)+'\n'+falls(S)+(mode==='mercy'?'':mode==='flood'?'\nOne life':'\nSaved at '+(S.cp+1));
    const down=i=>S.gr[i]<=0&&S.off[i]>.45&&S.p[1-i][1]>S.p[i][1]+1&&S.gr[1-i]>0,h=game==='plane'?S.dead>0?'':S.ready>0?'Get ready…':missed()?'Missed a ring! Turn around':'':S.dead>0||game==='wheels'?'':S.both?'You hold each other up! '+(role==='local'?'One of you: hold Space or Enter to climb over':'One of you: hold SPACE to climb over'):me===null?(down(0)?'Right: hold Shift! Left: hold Space to climb':down(1)?'Left: hold Shift! Right: hold Enter to climb':''):down(me)?'HOLD SPACE to climb the chain':down(1-me)?(role==='solo'?'Tab to swap, then hold Space to climb':'HOLD SHIFT! '+nm(1-me)+' is hanging'):'';$('tip').textContent=h}
  // three, two, one, go: so both of you start on the same beat
  if(countT>0){const n=Math.ceil(countT-1);countT-=dt;if(n!==countN){countN=n;$('count').textContent=n>0?n:'GO!';tone(n>0?520:1040,n>0?520:1040,n>0?.12:.35,'triangle',.16)}}
  $('count').hidden=!(countT>0&&phase==='play');lostT-=dt;$('lost').hidden=!(lostT>0&&phase==='play');
  engine(game==='plane'&&S&&phase==='play'&&!(S.dead>0),S&&S.spd||0);
  {const on=game==='plane'&&S&&phase==='play';if(on){$('pads').hidden=false;[0,1].forEach(i=>{const I=i===myIdx&&!both()?mine:both()?(i?other:mine):st.in[i],ud=i===(S.sw?1:0),t=I.x>0?ud?'▲ Up':'▶ Right':I.x<0?ud?'▼ Down':'◀ Left':ud?'▲▼':'◀ ▶',e=$('pad'+i),who=both()?ud?'Up and down':'Left and right':names[i]+': '+(ud?'up, down':'left, right');if(e.dataset.t!==t+who){e.dataset.t=t+who;e.firstChild.textContent=who;e.lastChild.textContent=t;e.dataset.on=I.x?'g':''}})}}
  if(game!=='plane'){const on=game==='wheels'&&S&&phase==='play';$('pads').hidden=!on;if(on)[0,1].forEach(i=>{const I=i===myIdx&&role!=='local'&&!both()?mine:both()?(i?other:mine):st.in[i],t=I.g?'Brake':I.x>0?'▲ Forward':I.x<0?'▼ Back':'Rolling',e=$('pad'+i);if(e.dataset.t!==t+names[i]){e.dataset.t=t+names[i];e.firstChild.textContent=both()?(i?'Right':'Left'):names[i];e.lastChild.textContent=t;e.dataset.on=I.g?'b':I.x?'g':''}})}
  if((sayT-=dt)<0)$('say').style.opacity=0;
  FX.render(real)}
requestAnimationFrame(frame);
window.__rollmates={view,cam3:cam,scene,THREE,cam:()=>aimCam(true),get S(){return S},get W(){return W},get game(){return game},setGame,GAMES,maps,FX,get mapN(){return mapN},get role(){return role},get phase(){return phase},Sim,start,gl};

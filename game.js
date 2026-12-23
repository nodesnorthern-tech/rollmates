import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const VERSION='1.0'; // keep version.txt and the ?v= links in index.html the same
const Sim=window.Sim,$=id=>document.getElementById(id),V=(a)=>new THREE.Vector3(...a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const COL=['#f08a2c','#9aa7b8'];

/* ---------- 3D setup ---------- */
const gl=new THREE.WebGLRenderer({canvas:$('view'),antialias:true});gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.12;
const scene=new THREE.Scene();scene.background=new THREE.Color('#8ecbe8');scene.fog=new THREE.Fog('#c9e4ee',70,210);
const cam=new THREE.PerspectiveCamera(58,1,.1,400);
scene.add(new THREE.HemisphereLight('#fff6e4','#a8835c',1.7));
const sun=new THREE.DirectionalLight('#fff0d0',2.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:70});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;scene.add(sun,sun.target);
function tex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const wood=(a,b)=>(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);g.strokeStyle=b;for(let i=0;i<26;i++){g.globalAlpha=rnd(.15,.5);g.lineWidth=rnd(1,4);const y=rnd(0,h);g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w/3,y+rnd(-9,9),w*2/3,y+rnd(-9,9),w,y);g.stroke()}g.globalAlpha=1};
const mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.7,...o});
const T={shelf:tex(256,128,wood('#a8683a','#6d3d1d')),board:tex(256,128,wood('#dcae72','#a87440')),beam:tex(256,128,wood('#c79a63','#835a30')),
  ruler:tex(256,64,(g,w,h)=>{g.fillStyle='#ffd23e';g.fillRect(0,0,w,h);g.fillStyle='#4b3512';for(let i=0;i<16;i++)g.fillRect(i*16,0,2,i%8?12:26);g.font='bold 20px sans-serif';g.fillText('1',6,50);g.fillText('2',134,50)}),
  stripe:tex(128,32,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#e23b2e';g.fillRect(0,0,64,h)}),
  record:tex(512,512,(g)=>{g.fillStyle='#19181c';g.fillRect(0,0,512,512);g.strokeStyle='#3b3942';for(let r=90;r<250;r+=7){g.lineWidth=r%3+1;g.beginPath();g.arc(256,256,r,0,7);g.stroke()}g.fillStyle='#fff3';g.beginPath();g.moveTo(256,256);g.arc(256,256,250,.3,.7);g.fill();g.beginPath();g.moveTo(256,256);g.arc(256,256,250,3.4,3.8);g.fill();g.fillStyle='#e2641f';g.beginPath();g.arc(256,256,80,0,7);g.fill();g.fillStyle='#fff4dc';g.font='bold 30px sans-serif';g.textAlign='center';g.fillText('SQUEAK',256,225)}),
  fabric:tex(64,64,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,64,64);g.fillStyle='#0001';for(let i=0;i<8;i++)for(let j=0;j<8;j++)if((i+j)%2)g.fillRect(i*8,j*8,8,8)},4,4)};
const BOOK=['#c2402f','#2e7a78','#dd9a2b','#4d5fa0','#7a3f6b','#4f8440','#b8552a'],GAY=['#e2574c','#3d9fa8','#f2b134','#7d68b5','#69a84f'];
const tiled=(t,x,y)=>{const c=t.clone();c.repeat.set(x,y);return c};
const mesh=(g,m,p,parent)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;if(p)o.position.set(...p);if(parent)parent.add(o);return o};
const B=(x,y,z)=>new THREE.BoxGeometry(x,y,z),C=(r,h,n=36,r2=r)=>new THREE.CylinderGeometry(r2,r,h,n);
const flags=[],fans=[];
function label(s,bg,fg='#fff'){return tex(128,96,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font='bold 66px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,w/2,h/2+4)})}
function look(c){const o=new THREE.Group(),[x,y,z]=c.h.map(v=>v*2),k=c.color||0,gay=GAY[k%GAY.length];
  switch(c.look){
    case'none':return null;
    case'book':{const col=mat(BOOK[k%7],{roughness:.55});mesh(B(x,.14,z),col,[0,y/2-.07,0],o);mesh(B(x,.14,z),col,[0,-y/2+.07,0],o);mesh(B(x,y-.1,.14),col,[0,0,-z/2+.07],o);mesh(B(x-.3,y-.26,z-.4),mat('#f7ecd2'),[0,0,.05],o);const g=mat('#ffe3a0',{metalness:.3});mesh(B(.18,.02,z*.8),g,[-x/2+.6,y/2+.005,0],o);mesh(B(.18,.02,z*.8),g,[x/2-.6,y/2+.005,0],o);break}
    case'ruler':mesh(B(x,y,z),mat('#fff',{map:tiled(T.ruler,x/8,1)}),null,o);break;
    case'pencil':{const p=mesh(new THREE.CylinderGeometry(.29,.29,x,6),mat(k?'#f2b134':'#3d9fa8'),null,o);p.rotation.z=Math.PI/2;const t=mesh(new THREE.ConeGeometry(.29,.8,6),mat('#f1d3a2'),[x/2+.4,0,0],o);t.rotation.z=-Math.PI/2;const e=mesh(C(.3,.6,12),mat('#ee8fa0'),[-x/2-.2,0,0],o);e.rotation.z=Math.PI/2;break}
    case'mug':{const m=mat(gay,{roughness:.3});mesh(C(x/2,y),m,null,o);const h=mesh(new THREE.TorusGeometry(.75,.17,10,24),m,[x/2+.1,0,0],o);mesh(C(x/2-.18,.05),mat('#5b3420'),[0,y/2+.01,0],o);h.castShadow=true;break}
    case'butter':mesh(B(x,y,z),mat('#ffe27a',{roughness:.12,emissive:'#5a4300',emissiveIntensity:.25}),null,o);break;
    case'shaker':mesh(C(x/2,y*.7),mat('#e9f3f5',{roughness:.2}),[0,-y*.15,0],o);mesh(C(x/2+.05,y*.3,36,x/2-.2),mat('#8a979e',{metalness:.7,roughness:.3}),[0,y*.35,0],o);break;
    case'can':{mesh(C(x/2,y*.86),mat(gay,{roughness:.4}),null,o);mesh(C(x/2+.04,y),mat('#d5dbe0',{metalness:.8,roughness:.3}),null,o).scale.set(.97,1,.97);const s=mesh(C(x/2+.02,y*.3),mat('#fff4dc'),null,o);mesh(B(.5,y*.2,.05),mat('#3b2417'),[0,0,x/2+.01],o);s.castShadow=false;break}
    case'toaster':{mesh(B(x,y,z),mat('#d8483b',{roughness:.25,metalness:.3}),null,o);for(const s of[-1,1])mesh(B(x*.75,.06,.7),mat('#22161a'),[0,y/2+.01,s*1.1],o);mesh(B(.5,.35,1),mat('#ece7df',{metalness:.6}),[x/2+.3,.6,0],o);o.userData.toast=[-1,1].map(s=>mesh(B(x*.6,.9,.5),mat('#c98b45'),[0,y/2-.6,s*1.1],o));break}
    case'lamp':{mesh(C(x/2,y),mat(gay,{roughness:.4}),null,o);mesh(C(x/2+.12,.14),mat('#fff4dc'),[0,y/2-.05,0],o);mesh(C(x/2*.6,1,30,x/2),mat(gay),[0,-y/2-.5,0],o).rotation.x=0;const b=mesh(new THREE.SphereGeometry(.9,16,12),mat('#fff3b8',{emissive:'#ffdf7a',emissiveIntensity:1.4}),[0,-y/2-1.1,0],o);b.castShadow=false;for(const s of[-1,1])mesh(C(.05,13.6,6),mat('#3b2417'),[s*x*.46,7,0],o);mesh(B(x,.2,.2),mat('#3b2417'),[0,13.8,0],o);break}
    case'record':{const m=mesh(C(x/2,y,64),[mat('#19181c'),mat('#fff',{map:T.record,roughness:.35}),mat('#19181c')],null,o);m.castShadow=true;break}
    case'arm':mesh(B(x*.4,.3,z),mat('#cfd6da',{metalness:.8,roughness:.25}),[0,0,0],o);mesh(B(x,y,1.2),mat('#e8e2d6'),[0,0,z/2-.6],o);mesh(C(.8,y*1.6),mat('#555b66'),[0,0,-z/2+.3],o);break;
    case'peg':mesh(C(x/2,y,20),mat('#e8c25a',{metalness:.7,roughness:.3}),null,o);break;
    case'drum':mesh(C(x/2,y),mat(gay),null,o);mesh(C(x/2-.25,.05),mat('#fff0d2'),[0,y/2+.01,0],o);break;
    case'sweep':mesh(B(x,y,z),mat('#fff',{map:tiled(T.stripe,5,1)}),null,o);break;
    case'crate':mesh(B(x,y,z),mat('#fff',{map:T.beam}),null,o);for(const s of[-1,1])mesh(B(.3,y+.1,z+.15),mat('#7d5430'),[s*x*.42,0,0],o);break;
    case'gutter':mesh(B(x,y,z),mat('#a9b6bd',{metalness:.55,roughness:.35}),null,o);break;
    case'sofa':{const g=mesh(B(x,y,z),mat('#fff',{map:tiled(T.fabric,x/3,z/3),color:'#4d8f95'}),null,o);g.receiveShadow=true;break}
    case'rug':case'cushion':case'finish':{const fin=c.look==='finish',col=fin?'#ffd04a':GAY[k%5];mesh(B(x,y,z),mat(col,{map:T.fabric,roughness:.95}),null,o);mesh(B(x+.25,y*.5,z+.25),mat('#fff4dc'),null,o);
      if(fin){const s=mesh(new THREE.SphereGeometry(1,24,18),mat('#ffc928',{metalness:.7,roughness:.2,emissive:'#8a5c00'}),[0,4.4,0],o);s.scale.set(1.1,1.9,.7);o.userData.seed=s}
      else{const p=mesh(C(.09,4,8),mat('#fff4dc'),[-3.9,2.4,-3.9],o);const f=mesh(B(1.9,1.3,.06),mat('#fff',{map:label(String(k+1),'#7c8a92')}),[-2.9,3.7,-3.9],o);flags[k]={f,on:false,p}}break}
    default:mesh(B(x,y,z),mat('#fff',{map:tiled(T[c.look]||T.board,x/8,Math.max(.4,z/4))}),null,o)}
  return o}
for(const c of Sim.colliders){const o=look(c);if(!o)continue;o.position.set(...c.p);o.quaternion.set(...c.q);scene.add(o);c.obj=o}

/* ---------- the house ---------- */
const R0=Sim.ROOM,WALLTOP=75;
{const bands=[[0,22,'#e9b872','#d99f55'],[22,44,'#dff0ec','#a9d3cb'],[44,60,'#8d4b3a','#7a3d2f'],[60,75,'#b98a56','#94683a']];
 const tx=[(g,w,h)=>{g.fillStyle='#ecbf7c';g.fillRect(0,0,w,h);g.fillStyle='#e0a961';g.fillRect(0,0,w/2,h);g.fillStyle='#fff4dc99';for(const[x,y]of[[32,40],[96,104]]){for(let i=0;i<5;i++){g.beginPath();g.arc(x+9*Math.cos(i*1.257),y+9*Math.sin(i*1.257),6,0,7);g.fill()}}},
  (g,w,h)=>{g.fillStyle='#e6f3ef';g.fillRect(0,0,w,h);g.strokeStyle='#8fbdb4';g.lineWidth=5;g.strokeRect(0,0,w,h);g.fillStyle='#4aa3a0';g.beginPath();g.moveTo(64,40);g.lineTo(88,64);g.lineTo(64,88);g.lineTo(40,64);g.fill()},
  (g,w,h)=>{g.fillStyle='#85443a';g.fillRect(0,0,w,h);g.fillStyle='#793a31';g.fillRect(0,0,w/2,h);g.fillStyle='#94544a';g.fillRect(w/2-3,0,6,h)},
  (g,w,h)=>{wood('#bd8c55','#7c5228')(g,w,h);g.fillStyle='#5f3e1d';g.fillRect(0,0,w,4);g.fillRect(20,60,5,5)}];
 for(let i=0;i<4;i++){const g=new THREE.Group();g.rotation.y=-i*Math.PI/2;scene.add(g);
  bands.forEach(([a,b],k)=>{const m=mesh(new THREE.PlaneGeometry(R0*2,b-a),mat('#fff',{map:tex(128,128,tx[k],[12,14,16,3][k],[3,3.4,2.8,4][k]),roughness:.95}),[0,(a+b)/2,-R0],g);m.castShadow=false;if(k)mesh(B(R0*2,1,.8),mat('#fff4dc'),[0,a,-R0+.4],g)});
  mesh(B(R0*2,2.4,.7),mat('#fff4dc'),[0,1.2,-R0+.3],g);
  const roof=mesh(B(R0*2+16,1,15),mat('#c7543a',{map:tex(64,64,(g)=>{g.fillStyle='#c7543a';g.fillRect(0,0,64,64);g.fillStyle='#a8412b';g.fillRect(0,54,64,10);g.fillRect(30,0,4,54)},50,7)}),[0,WALLTOP-2.5,-R0-6.4],g);roof.rotation.x=-.45;
  const frame=(x,y,w,h,draw,fr='#7d5430')=>{mesh(B(w+1.4,h+1.4,.6),mat(fr),[x,y,-R0+.3],g);const p=mesh(new THREE.PlaneGeometry(w,h),mat('#fff',{map:tex(256,256*h/w|0,draw),roughness:.6}),[x,y,-R0+.62],g);p.castShadow=false};
  const window_=(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#7cc4ec');q.addColorStop(1,'#e3f5fb');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#fff';for(const[x,y]of[[70,60],[180,110]]){g.beginPath();g.arc(x,y,22,0,7);g.arc(x+26,y+6,17,0,7);g.arc(x-24,y+7,15,0,7);g.fill()}g.fillStyle='#fff4dc';g.fillRect(w/2-5,0,10,h);g.fillRect(0,h/2-5,w,10)};
  const portrait=(g,w,h)=>{g.fillStyle=pick(['#2e6b67','#7a3f3a','#44527f']);g.fillRect(0,0,w,h);g.fillStyle=pick(['#f08a2c','#d8c1a0','#9aa7b8']);g.beginPath();g.ellipse(w/2,h*.62,w*.27,h*.34,0,0,7);g.arc(w*.3,h*.3,w*.09,0,7);g.arc(w*.7,h*.3,w*.09,0,7);g.fill();g.fillStyle='#fff4dc';g.beginPath();g.ellipse(w/2,h*.72,w*.16,h*.13,0,0,7);g.fill();g.fillStyle='#20130c';g.beginPath();g.arc(w*.4,h*.5,9,0,7);g.arc(w*.6,h*.5,9,0,7);g.arc(w*.5,h*.62,6,0,7);g.fill()};
  frame(i%2?-14:16,15,13,11,window_,'#fff4dc');frame(i%2?14:-14,14,8,10,portrait);frame(i%2?16:-18,34,11,10,window_,'#fff4dc');
  for(let k=0;k<4;k++){const x=(i%2?-26:4)+k*6,p=mesh(C(1.7+k*.2,.6),mat(['#c56a3c','#5a626b','#c56a3c','#30363c'][k],{metalness:.6,roughness:.35}),[x,34,-R0+1],g);p.rotation.x=Math.PI/2;mesh(B(.35,3.4,.3),mat('#3b2417'),[x,37,-R0+1],g)}
  const n=66,im=new THREE.InstancedMesh(B(1,1,1),mat('#fff'),n*2),m=new THREE.Matrix4(),col=new THREE.Color();for(let r=0,j=0;r<2;r++)for(let q=0;q<n;q++,j++){const h=rnd(3.2,5);m.makeScale(1.05,h,2);m.setPosition(-37+q*1.13,47.4+r*6.4+h/2,-R0+1.2);im.setMatrixAt(j,m);im.setColorAt(j,col.set(pick(BOOK)))}im.castShadow=false;im.receiveShadow=true;g.add(im);
  for(const y of[47,53.4])mesh(B(76,.6,2.8),mat('#fff',{map:tiled(T.shelf,8,.4)}),[0,y,-R0+1.4],g);
  frame(0,68,8,8,window_,'#5f3e1d')}
 mesh(new THREE.PlaneGeometry(R0*2,R0*2),mat('#fff',{map:tex(512,512,(g,w,h)=>{for(let y=0;y<8;y++)for(let x=0;x<3;x++){g.save();g.translate(x*200-(y%2)*90,y*64);g.fillStyle=pick(['#b9793f','#c28448','#ad6e37','#b67640']);g.fillRect(0,0,198,62);g.restore()}},5,5),roughness:.55}),[0,-.06,0],scene).rotation.x=-Math.PI/2;
 const rug=mesh(C(20,.08,60),mat('#b8432f',{map:tex(256,256,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);g.lineWidth=12;for(const[r,c]of[[118,'#f3c98b'],[92,'#e88c5a'],[60,'#f3c98b'],[30,'#e88c5a']]){g.strokeStyle=c;g.beginPath();g.arc(128,128,r,0,7);g.stroke()}})}),[0,.03,0],scene);rug.castShadow=false;
 const grass=mesh(new THREE.CircleGeometry(300,40),mat('#7fb25a'),[0,-.6,0],scene);grass.rotation.x=-Math.PI/2;
 for(let i=0;i<16;i++){const a=i*.39+.2,d=rnd(95,150),c=new THREE.Group();c.position.set(Math.cos(a)*d,rnd(70,120),Math.sin(a)*d);for(let k=0;k<5;k++){const s=mesh(new THREE.SphereGeometry(rnd(6,11),14,10),new THREE.MeshBasicMaterial({color:'#fff',fog:false}),[k*9-18,rnd(-2,3),rnd(-4,4)],c);s.castShadow=false}scene.add(c)}
 // fans that blow you off section 10
 for(const w of Sim.winds)for(const x of[14,25,39,53]){const p=Sim.toWorld(w.sec,[x,x*.1+3.4,-9.6]),g=new THREE.Group();g.position.set(...p.p);g.quaternion.set(...p.q);const t=mesh(new THREE.TorusGeometry(3,.18,10,40),mat('#e8e2d6',{metalness:.5}),null,g);const b=new THREE.Group();for(let k=0;k<4;k++){const q=new THREE.Group();q.rotation.z=k*Math.PI/2;const m=mesh(B(1,2.6,.12),mat('#3d9fa8'),[0,1.5,0],q);m.rotation.y=.5;b.add(q)}g.add(b);mesh(C(.5,.6,20),mat('#e2574c'),null,g).rotation.x=Math.PI/2;scene.add(g);fans.push({b,w,sp:0,x})}}

/* ---------- ball and hamsters ---------- */
const ball=new THREE.Group(),shell=new THREE.Group();ball.add(shell);scene.add(ball);
const glass=mesh(new THREE.SphereGeometry(1,40,28),new THREE.MeshPhysicalMaterial({color:'#dff6ff',transparent:true,opacity:.2,roughness:.05,clearcoat:1,depthWrite:false}),null,shell);glass.castShadow=false;glass.receiveShadow=false;
for(let i=0;i<3;i++){const t=mesh(new THREE.TorusGeometry(1,.035,8,60),mat('#ff7f50',{roughness:.3}),null,shell);if(i)t.rotation[i===1?'x':'y']=Math.PI/2}
for(const s of[-1,1]){const d=mesh(C(.3,.05,24),mat('#ff7f50'),[0,s*.97,0],shell);d.castShadow=false}
const caster=mesh(new THREE.SphereGeometry(.8,16,12),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),null,ball);
const crackTex=[2,3,4].map(n=>tex(1024,512,(g)=>{g.clearRect(0,0,1024,512);g.strokeStyle='#ffffff';g.shadowColor='#234';g.shadowBlur=3;for(let i=0;i<(n-1)*7;i++){let x=rnd(80,940),y=rnd(110,400),a=rnd(0,6.28);for(let b=0;b<3;b++){let px=x,py=y,q=a+b*2.1;g.lineWidth=rnd(2,5);g.beginPath();g.moveTo(px,py);for(let k=0;k<4;k++){q+=rnd(-.7,.7);px+=Math.cos(q)*24;py+=Math.sin(q)*24;g.lineTo(px,py)}g.stroke()}}}));
const cracks=new THREE.Mesh(new THREE.SphereGeometry(1.012,40,28),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide}));cracks.visible=false;shell.add(cracks);
function hamster(col,light){const g=new THREE.Group(),s=new THREE.SphereGeometry(1,20,14),f=mat(col,{roughness:.95}),w=mat(light,{roughness:.95}),pink=mat('#f3a5a0'),dark=mat('#1c120d',{roughness:.15});
  const e=(m,x,y,z,a,b,c)=>{const o=mesh(s,m,[x,y,z],g);o.scale.set(a,b,c);return o};
  e(f,0,0,0,.36,.29,.27);e(w,.02,-.1,0,.3,.22,.24);e(f,.28,.12,0,.23,.21,.22);e(w,.36,.04,.1,.13,.11,.11);e(w,.36,.04,-.1,.13,.11,.11);e(pink,.5,.12,0,.035,.03,.04);
  for(const z of[-1,1]){e(f,.18,.32,z*.15,.05,.08,.08);e(pink,.205,.32,z*.15,.035,.05,.05);e(dark,.43,.19,z*.115,.042,.05,.042);e(mat('#fff',{emissive:'#fff'}),.462,.21,z*.12,.013,.015,.013)}
  g.userData.feet=[[.2,.12],[.2,-.12],[-.18,.13],[-.18,-.13]].map(([x,z])=>e(pink,x,-.28,z,.08,.05,.055));return g}
const hams=[hamster('#e9852b','#fff0d6'),hamster('#8794a6','#f6f7fa')];hams.forEach(h=>{h.scale.setScalar(1.12);ball.add(h)});
const face=[0,0],faceTo=[0,0],shoveT=[0,0],squeakT=[0,0],lost=[null,null];
// particles
const pg=new THREE.IcosahedronGeometry(1,0),parts=[];
function puff(p,color,n,sp,o={}){for(let i=0;i<n&&parts.length<260;i++){const m=new THREE.Mesh(pg,new THREE.MeshStandardMaterial({color,transparent:true,flatShading:true,opacity:o.op??.9}));m.position.set(p[0]+rnd(-.3,.3),p[1]+rnd(-.3,.3),p[2]+rnd(-.3,.3));const v=o.dir?[o.dir[0]*sp+rnd(-1,1),rnd(.3,1.6),o.dir[1]*sp+rnd(-1,1)]:[rnd(-1,1)*sp,rnd(.1,1.2)*sp,rnd(-1,1)*sp];const r=rnd(.05,.16)*(o.size||1);m.scale.set(r,r*(o.flat||1),r);scene.add(m);parts.push({m,v,t:rnd(.4,.9)*(o.life||1),g:o.g??9})}}

/* ---------- sound ---------- */
let AC;function audio(){try{AC??=new AudioContext();AC.resume()}catch{}}
function tone(f,to,d,type='square',v=.05,at=0){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(30,to),n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(AC.destination);o.start(n);o.stop(n+d)}
function noise(d,f,v=.2){if(!AC)return;const b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length);const s=AC.createBufferSource(),q=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;q.type='lowpass';q.frequency.value=f;g.gain.value=v;s.connect(q).connect(g).connect(AC.destination);s.start()}

/* ---------- game state ---------- */
let role=null,myIdx=0,peer=null,conn=null,S=null,phase='home',mode='check',q=0,lastQ=0,lastHeard=0,outbox=[],names=['Orange','Grey'],altern=0;
const MODES={check:['Checkpoints','Fall and you go back to the last cushion.'],mercy:['No mercy','You land where you fall. Even if that is the floor. A burst sends you back to the last spot you rested on.']};
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem('rollmates-'+k);localStorage.setItem('rollmates-'+k,v)}catch{return null}};
const nm=i=>names[i]||COL[i],who=i=>role==='solo'?'You':i===myIdx&&role!=='local'?'You':nm(i);
const FALL=['{n} had ONE job.','{n} said "trust me".','{n} leaned the wrong way.','Gravity 1, {n} 0.','{n} would like to blame the ball.','Was that {n}? That was {n}.','{n} saw a sunflower seed.'],BURSTS=['{n} got greedy. Pop.','{n} forgot there are two of you.','{n} kept shoving. The ball kept score.','Sharing is caring, {n}.'],HOPS=['{n} jumped alone. Embarrassing.','{n}: "I said on three!"','That hop was {n}, by itself.'],NOBODY=['Gravity did that one.','Nobody touched it. Suspicious.','The ball chose violence.'],FAR=['{d} down. That took minutes to climb.','{d} straight down. Breathe.','{d}. Do not look at each other.'];
let sayT=0;function say(t,d=2.6){$('say').textContent=t;$('say').style.opacity=1;sayT=d}
const cm=v=>Math.max(0,Math.round(v*5))+' cm';
function fx(e){const n=e.i>=0?nm(e.i):'Nobody',f=(a)=>pick(a).replaceAll('{n}',n).replaceAll('{d}',cm(+e.d||0)),p=[view.p.x,view.p.y,view.p.z];switch(e.k){
  case'push':{const i=e.i?1:0;faceTo[i]=Math.atan2(-e.dz,e.dx);shoveT[i]=.25;if(S&&S.ground>0)puff([p[0]-e.dx,p[1]-.8,p[2]-e.dz],COL[i],4,3,{dir:[-e.dx,-e.dz],g:3});tone(i?330:440,i?250:340,.05,'triangle',.05);break}
  case'crack':tone(1500+e.n*250,900,.07,'square',.03+e.n*.012);noise(.05,6000,.05*e.n);break;
  case'burst':puff(p,'#dff6ff',50,9,{size:1.6,flat:.3,op:.7});puff(p,'#ff7f50',14,8);noise(.5,2500,.5);tone(180,40,.4,'sawtooth',.12);squeal();shake=.6;hams.forEach((h,i)=>lost[i]={v:[rnd(-5,5),rnd(7,11),rnd(-5,5)],p:[0,0,0],r:rnd(-9,9)});say(f(BURSTS));break;
  case'jump':tone(240,620,.2,'triangle',.14);puff([p[0],p[1]-.9,p[2]],'#fff4dc',10,3,{g:2});break;
  case'hop':tone(300,360,.08,'triangle',.08);if(Math.random()<.35)say(f(HOPS),1.6);break;
  case'bump':noise(.09,300+e.f*700,.12+e.f*.4);if(e.f>.45)shake=e.f*.35;break;
  case'fall':squeal();say((e.d>12?f(FAR)+' ':'')+(e.i>=0?f(FALL):f(NOBODY)),3.2);break;
  case'giveup':say(n+' gave up.');break;
  case'spawn':lost[0]=lost[1]=null;view.snap=true;aimCam();tone(500,700,.08,'triangle',.06);break;
  case'check':[523,659,784].forEach((x,i)=>tone(x,x,.18,'triangle',.1,i*.09));puff(p,'#ffd04a',26,6);if(e.n<12)say('Section '+(e.n+1)+': '+Sim.NAMES[e.n],3);aimCam();if((role==='host'||role==='local')&&S.mode==='check'&&e.n<12&&e.n>(+store('cp')||0))store('cp',e.n);break;
  case'arm':for(let i=0;i<4;i++)tone(900,900,.04,'square',.04,i*.2);break;
  case'launch':noise(.3,1500,.4);tone(140,900,.35,'sawtooth',.1);puff(p,'#c98b45',16,6);toast=1;break;
  case'win':[523,659,784,1046,1318].forEach((x,i)=>tone(x,x,.3,'triangle',.12,i*.13));for(const c of GAY)puff(p,c,24,11,{life:2,size:1.5});break;
  case'squeak':{const i=e.i?1:0;squeakT[i]=.5;tone(i?1100:1400,i?1700:2300,.09,'sine',.14);tone(i?1700:2200,i?1000:1300,.1,'sine',.12,.09);break}
}}
function squeal(){tone(1500,2600,.16,'sine',.09);tone(1200,500,.5,'sine',.08,.14)}
let shake=0,toast=0;

/* ---------- networking: the host runs the ball, the guest mirrors it ---------- */
const PRE='rollmates-',msg=t=>$('msg').textContent=t;
const cleanName=(s,d)=>String(s??'').replace(/[^\p{L}\p{N} _.!-]/gu,'').trim().slice(0,12)||d;
const myName=d=>cleanName($('name').value,d);
function host(){
  if(!window.Peer)return msg('Could not load the online part. Check your internet and refresh.');
  leave();const L='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let code='';crypto.getRandomValues(new Uint32Array(5)).forEach(n=>code+=L[n%L.length]);msg('Opening a room…');$('create').disabled=true;
  const me=peer=new Peer(PRE+code);
  me.on('open',()=>{if(peer!==me||role==='host')return;$('create').disabled=false;msg('');role='host';myIdx=0;names=[myName('Orange'),'Grey'];$('code').textContent=code;menu()});
  me.on('disconnected',()=>setTimeout(()=>{if(me===peer&&!me.destroyed&&me.disconnected)me.reconnect()},1500));
  me.on('error',e=>{if(role!=='host'&&peer===me){leave();msg('Could not open a room ('+e.type+'). Try again.')}});
  me.on('connection',c=>{const no=o=>c.on('open',()=>{c.send(o);setTimeout(()=>c.close(),300)});
    if(!c.metadata||c.metadata.v!==VERSION)return no({old:VERSION});if(conn&&conn.open)return no({full:1});
    c.on('open',()=>{if(conn&&conn.open){c.send({full:1});setTimeout(()=>c.close(),300);return}conn=c;names[1]=cleanName(c.metadata.n,'Grey');lastHeard=performance.now();if(phase==='play'){S.brake[1]=0;say(names[1]+' is back.')}else menu()});
    c.on('data',d=>{if(c!==conn||!d||typeof d!=='object')return;lastHeard=performance.now();if(phase!=='play'||!S)return;
      if(d.k==='p'&&Number.isFinite(d.x)&&Number.isFinite(d.z))S.push(1,d.x,d.z);else if(d.k==='j')S.jump(1);else if(d.k==='b')S.brake[1]=d.v?1:0;else if(d.k==='r')S.reset(1);else if(d.k==='s')S.ev.push({k:'squeak',i:1})});
    c.on('close',()=>{if(c===conn)lostGuest()})});
}
function lostGuest(){conn=null;if(phase==='play'){S.brake[1]=0;say(names[1]+' left. The same code still works, so they can rejoin.',8)}else menu(names[1]+' left. The same code still works.')}
function join(){
  const code=$('joincode').value.trim().toUpperCase();if(code.length!==5)return msg('The code has 5 characters.');
  if(!window.Peer)return msg('Could not load the online part. Check your internet and refresh.');
  leave();msg('Connecting…');const me=peer=new Peer(),fail=t=>{if(peer===me){leave();msg(t)}};
  const to=setTimeout(()=>{if(role!=='guest')fail('Could not connect. Check the code, or try another network such as a phone hotspot.')},15000);
  me.on('open',()=>{const c=me.connect(PRE+code,{serialization:'json',reliable:false,metadata:{v:VERSION,n:myName('Grey')}});
    c.on('open',()=>{if(peer!==me)return;clearTimeout(to);conn=c;role='guest';myIdx=1;lastQ=0;lastHeard=performance.now();msg('');menu()});
    c.on('data',d=>{if(!d||peer!==me)return;if(d.old)return fail('You have different versions. Both of you should refresh the page.');if(d.full)return fail('That room already has two hamsters.');lastHeard=performance.now();try{apply(d)}catch(e){console.warn('bad update',e)}});
    c.on('close',()=>fail('The room closed.'))});
  me.on('error',e=>{clearTimeout(to);if(role!=='guest')fail(e.type==='peer-unavailable'?'No room with that code.':'Could not connect ('+e.type+').')});
}
function leave(){const p=peer;peer=null;conn=null;role=null;S=null;phase='home';outbox=[];if(p)p.destroy();$('create').disabled=false;$('home').hidden=false;$('lobby').hidden=$('hud').hidden=true;document.exitPointerLock?.()}
addEventListener('beforeunload',()=>peer&&peer.destroy());
const KEEP=['p','v','t','clock','cp','streak','who','dead','done','falls','bursts','blame','popped','shoves','ground','launch','mode','easy'];
const round=v=>Array.isArray(v)?v.map(round):typeof v==='number'?Math.round(v*1000)/1000:v;
function snap(){const o={q:++q,ph:phase,md:mode,n:names,e:outbox};if(S){o.s={};for(const k of KEEP)o.s[k]=round(S[k])}return o}
function apply(d){
  if(Array.isArray(d.n)){const was=names.join();names=[cleanName(d.n[0],'Orange'),cleanName(d.n[1],'Grey')];if(names.join()!==was&&phase!=='play')menu()}
  if(d.q>lastQ){lastQ=d.q;mode=d.md==='mercy'?'mercy':'check';
    if(d.s&&[...d.s.p,...d.s.v,d.s.t].every(Number.isFinite)){const first=!S;S=d.s;S.cp=clamp(S.cp|0,0,12);heard=performance.now();if(first){view.snap=true;aimCam(true)}}
    if(d.ph!==phase){phase=d.ph;if(phase==='play'){view.snap=true;aimCam(true);play()}else menu()}}
  if(Array.isArray(d.e))d.e.forEach(fx);
}
let heard=0,last=performance.now(),n=0;
function tick(){
  const now=performance.now(),dt=Math.min(.25,(now-last)/1000);last=now;n++;
  if(role&&role!=='guest'&&S&&phase==='play'){S.advance(dt);heard=now;const ev=S.ev;S.ev=[];const bumps=ev.filter(e=>e.k==='bump').slice(0,1),out=ev.filter(e=>e.k!=='bump').concat(bumps);out.forEach(fx);if(role==='host'&&conn)outbox.push(...out);
    if(S.done){phase='over';setTimeout(()=>{if(phase==='over')menu()},2600)}}
  if(role==='host'&&conn&&conn.open){if(n%2===0){const dc=conn.dataChannel;if(!dc||dc.bufferedAmount<30000){conn.send(snap());outbox=[]}}
    if(now-lastHeard>9000){const c=conn;lostGuest();c.close()}}else if(!conn)outbox=[];
  if(role==='guest'&&conn&&conn.open){if(n%40===0)conn.send({k:'h'});if(now-lastHeard>9000){leave();msg('Lost the connection.')}}
}
try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000/60)'])));w.onmessage=tick;w.onerror=()=>setInterval(tick,16)}catch{setInterval(tick,16)}

/* ---------- menus ---------- */
function start(){const from=$('fromrow').hidden?0:+$('from').value||0;S=Sim.create({mode,easy:role==='solo',start:from});phase='play';for(const f of flags)if(f&&f.on){f.on=false;f.f.material=f.f.userData.off}view.snap=true;aimCam(true);play();say('Section '+(from+1)+': '+Sim.NAMES[from],3)}
function play(){$('home').hidden=$('lobby').hidden=true;$('hud').hidden=false;document.activeElement?.blur()}
function menu(note){
  if(!role)return;const h=role!=='guest',two=!!(conn&&conn.open),over=phase==='over'&&S;
  $('home').hidden=true;$('lobby').hidden=false;$('hud').hidden=true;document.exitPointerLock?.();
  $('ltitle').textContent=over?'You got the golden seed!':role==='solo'?'Practice':role==='local'?'One keyboard, two hamsters':h?'Your room':'You\'re in!';
  $('codebox').hidden=role!=='host'||two;$('hostctl').hidden=!h;
  $('lstatus').textContent=note||(role==='solo'?'You control both hamsters: no bursting, and one press jumps.':role==='local'?'Left hamster: WASD, Space, left Shift. Right hamster: arrows, Enter, right Shift.':h?(two?names[1]+' is here. Pick how cruel this should be.':'Waiting for the other hamster…'):'Waiting for '+names[0]+' to start…');
  $('stats').replaceChildren();
  if(over){const t=document.createElement('table'),row=(a,th)=>{const r=t.insertRow();a.forEach(x=>{const c=document.createElement(th?'th':'td');c.textContent=x;r.append(c)})};row(['',names[0],names[1]],1);row(['Their fault',...S.blame]);row(['Bursts caused',...S.popped]);row(['Shoves',...S.shoves]);
    const p=document.createElement('p');p.textContent='Time '+time(S.clock)+', '+plural(S.falls,'fall')+', '+plural(S.bursts,'burst')+'.'+(S.easy?'':S.blame[0]===S.blame[1]?' Equally guilty.':' Dinner is on '+names[S.blame[0]>S.blame[1]?0:1]+'.');$('stats').append(p,...(S.easy?[]:[t]))}
  $('mdesc').textContent=MODES[mode][1];$('modes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode));
  const max=role==='solo'?11:Math.min(11,+store('cp')||0),sel=$('from'),was=sel.value;$('fromrow').hidden=mode!=='check'||!max;sel.replaceChildren(...Array.from({length:max+1},(_,i)=>new Option('Section '+(i+1)+': '+Sim.NAMES[i],i)));sel.value=was&&+was<=max?was:0;
  $('start').disabled=role==='host'&&!two;$('start').textContent=over?'Go again':'Start rolling';
}
const plural=(n,w)=>n+' '+w+(n===1?'':'s'),time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
for(const m in MODES){const b=document.createElement('button');b.textContent=MODES[m][0];b.dataset.m=m;b.onclick=()=>{mode=m;menu()};$('modes').append(b)}
$('name').value=store('name')||'';$('name').onchange=()=>store('name',$('name').value);
$('create').onclick=()=>{audio();host()};$('join').onclick=()=>{audio();join()};$('joincode').onkeydown=e=>{if(e.key==='Enter')$('join').click()};
$('solo').onclick=()=>{audio();leave();role='solo';myIdx=0;names=['Orange','Grey'];msg('');menu()};$('local').onclick=()=>{audio();leave();role='local';myIdx=0;names=['Orange','Grey'];msg('');menu()};
$('start').onclick=()=>{audio();start();lock()};$('leave').onclick=()=>{leave();msg('')};
$('copy').onclick=async()=>{const c=$('code').textContent,web=location.protocol==='https:';try{await navigator.clipboard.writeText(web?location.href.split(/[?#]/)[0]+'#'+c:c);$('copy').textContent=web?'Link copied':'Code copied'}catch{$('copy').textContent='Select the code to copy'}setTimeout(()=>$('copy').textContent='Copy',1800)};
if(/^#[A-Z0-9]{5}$/i.test(location.hash)){$('joincode').value=location.hash.slice(1).toUpperCase();msg('Type your name, then press Join room.')}
$('ver').textContent='Version '+VERSION;
if(location.protocol.startsWith('http'))fetch('version.txt?'+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{t=t.trim();if(/^[\d.]+$/.test(t)&&t!==VERSION){const b=document.createElement('button');b.textContent='Update to '+t;b.onclick=()=>{location.href=location.pathname+'?v='+t+location.hash};$('ver').append(b)}}).catch(()=>{});

/* ---------- controls ---------- */
let yaw=0,pitch=.4,dist=9.5,yawTo=null,lookT=9;const held={};
const DIR={KeyW:[1,0],KeyS:[-1,0],KeyA:[0,-1],KeyD:[0,1],ArrowUp:[1,0],ArrowDown:[-1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
function aimCam(now){const a=(S?Math.min(11,S.cp):0)*Math.PI/2;yawTo=a;if(now){yaw=a;yawTo=null}}
function lock(){if(role!=='local')$('view').requestPointerLock?.()?.catch?.(()=>{})}
const send=o=>conn&&conn.open&&conn.send(o),active=()=>phase==='play'&&S&&$('lobby').hidden;
function act(k,i,x,z){if(role==='guest'){send(k==='p'?{k,x,z}:{k});return}if(k==='p')S.push(i,x,z);else if(k==='j')S.jump(i);else if(k==='r')S.reset(i);else if(k==='s')S.ev.push({k:'squeak',i})}
function brakes(){const L=held.ShiftLeft?1:0,r=held.ShiftRight?1:0;if(role==='guest')send({k:'b',v:L||r});else if(S){if(role==='local')S.brake=[L,r];else S.brake[0]=L||r}}
addEventListener('keydown',e=>{if(!active())return;if(DIR[e.code]||['Space','Enter','Tab'].includes(e.code))e.preventDefault();if(e.repeat)return;held[e.code]=1;const local=role==='local',arrow=e.code.startsWith('Arrow');
  if(DIR[e.code]){const[f,s]=DIR[e.code],c=Math.cos(yaw),n=Math.sin(yaw),i=role==='solo'?(altern^=1):local?(arrow?1:0):myIdx;act('p',i,c*f-n*s,n*f+c*s)}
  else if(e.code==='Space')act('j',myIdx);else if(e.code==='Enter'&&local)act('j',1);else if(e.code.startsWith('Shift'))brakes();else if(e.code==='KeyR')act('r',myIdx);else if(e.code==='KeyF')act('s',myIdx)});
addEventListener('keyup',e=>{held[e.code]=0;if(e.code.startsWith('Shift')&&active())brakes()});
addEventListener('blur',()=>{for(const k in held)held[k]=0;if(active())brakes()});
$('view').addEventListener('pointerdown',()=>{if(active()){audio();lock()}});
addEventListener('mousemove',e=>{if(!active())return;if(document.pointerLockElement||e.buttons){yaw+=clamp(e.movementX,-150,150)*.0032;pitch=clamp(pitch+clamp(e.movementY,-150,150)*.0026,-.25,1.25);yawTo=null;lookT=0}});
addEventListener('wheel',e=>{if(active())dist=clamp(dist+e.deltaY*.01,5,18)},{passive:true});

/* ---------- drawing ---------- */
const view={p:new THREE.Vector3(),snap:true},spin=new THREE.Quaternion(),vA=new THREE.Vector3(),vB=new THREE.Vector3(),vel=new THREE.Vector3();let prev=performance.now(),clock=0;
const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
const demo=Sim.create({easy:true}); // slow title-screen flight
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-prev)/1000);prev=now;clock+=dt;
  const w=innerWidth,h=innerHeight,pr=Math.min(1.75,devicePixelRatio||1);if(gl.domElement.width!==Math.floor(w*pr)||gl.domElement.height!==Math.floor(h*pr)){gl.setPixelRatio(pr);gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
  const st=S||demo,age=S&&phase==='play'?Math.min(.12,(now-heard)/1000):0,t=S?S.t+age:clock,dead=S&&S.dead>0;
  for(const c of Sim.colliders)if(c.at&&c.obj){const a=c.at(t);c.obj.position.set(...a.p);c.obj.quaternion.set(...a.q)}
  // ball
  vA.set(st.p[0]+st.v[0]*age,st.p[1]+(st.ground>0?st.v[1]*age:st.v[1]*age-12.5*age*age),st.p[2]+st.v[2]*age);
  if(view.snap||view.p.distanceTo(vA)>9){view.p.copy(vA);view.snap=false}else view.p.lerp(vA,1-Math.exp(-dt*(role==='guest'?22:45)));
  ball.position.copy(view.p);shell.visible=caster.visible=!dead;vel.set(...st.v);
  const sp=Math.hypot(vel.x,vel.z);if(sp>.01&&!dead){vB.set(vel.z,0,-vel.x).normalize();spin.setFromAxisAngle(vB,sp*dt);shell.quaternion.premultiply(spin)}
  const cr=S&&!S.easy?S.streak:0;cracks.visible=cr>1&&!dead;if(cracks.visible)cracks.material.map!==crackTex[clamp(cr-2,0,2)]&&(cracks.material.map=crackTex[clamp(cr-2,0,2)],cracks.material.needsUpdate=true);
  const head=sp>.6?Math.atan2(-vel.z,vel.x):null;
  hams.forEach((o,i)=>{shoveT[i]-=dt;squeakT[i]-=dt;const L=lost[i];if(L&&dead){L.v[1]-=22*dt;for(let k=0;k<3;k++)L.p[k]+=L.v[k]*dt;o.position.set(...L.p);o.rotation.x+=L.r*dt;o.rotation.z+=L.r*.7*dt;return}
    if(head!==null&&shoveT[i]<-.4)faceTo[i]=head;face[i]=turn(face[i],faceTo[i],1-Math.exp(-dt*12));const side=i?.34:-.34,a=yaw,run=clock*(6+sp*3)+i*2;
    o.rotation.set(0,face[i],shoveT[i]>0?-.25:Math.sin(run)*.05*Math.min(1,sp));o.position.set(-Math.sin(a)*side,-.5+Math.abs(Math.sin(run))*.05*Math.min(1,sp)+(squeakT[i]>0?Math.abs(Math.sin(clock*22))*.25:0),Math.cos(a)*side);
    o.userData.feet.forEach((f,k)=>f.position.y=-.28+Math.max(0,Math.sin(run*2+k*1.7))*.09*Math.min(1,sp))});
  // moving scenery
  for(const f of fans){const a=Sim.windAt(f.w,t),soon=t%(f.w.on+f.w.off)>f.w.off-.6;f.sp+=((a?26:soon?12:2)-f.sp)*Math.min(1,dt*6);f.b.rotation.z+=f.sp*dt;if(a&&Math.random()<dt*22&&S&&Math.abs(S.cp-f.w.sec)<1.5){const p=Sim.toWorld(f.w.sec,[f.x+rnd(-4,4),f.x*.1+rnd(1,5),-8]).p,d=f.w.sec*Math.PI/2;puff(p,'#fff',1,17,{dir:[-Math.sin(d),Math.cos(d)],g:0,op:.6})}}
  for(const c of Sim.colliders){const u=c.obj&&c.obj.userData;if(u&&u.toast){toast=Math.max(0,toast-dt*1.6);u.toast.forEach(m=>m.position.y=c.h[1]-.6+toast*2.2+(S&&S.launch>0?rnd(-.05,.05):0))}if(u&&u.seed){u.seed.rotation.y+=dt*1.5;u.seed.position.y=4.4+Math.sin(clock*2)*.3;u.seed.visible=!(S&&S.done)}}
  if(S)flags.forEach((f,i)=>{if(f&&!f.on&&i<=S.cp){f.on=true;f.f.userData.off=f.f.material;f.f.material=mat('#fff',{map:label(String(i+1),'#e2641f')})}});
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t-=dt;if(p.t<=0){scene.remove(p.m);p.m.material.dispose();parts.splice(i,1);continue}p.v[1]-=p.g*dt;p.m.position.x+=p.v[0]*dt;p.m.position.y+=p.v[1]*dt;p.m.position.z+=p.v[2]*dt;p.m.rotation.x+=dt*7;p.m.material.opacity=Math.min(p.m.material.opacity,p.t*3)}
  // camera
  if(S&&phase!=='home'){lookT+=dt;if(held.KeyQ||held.KeyE){yaw+=(held.KeyE?1:-1)*2*dt;yawTo=null;lookT=0}
    if(yawTo!==null){yaw=turn(yaw,yawTo,1-Math.exp(-dt*4));if(Math.abs(Math.sin((yaw-yawTo)/2))<.01)yawTo=null}else if(lookT>4&&sp>1)yaw=turn(yaw,Math.min(11,S.cp)*Math.PI/2,1-Math.exp(-dt*.7));
    const d=dist*(phase==='over'?1.2:1);vB.set(view.p.x-Math.cos(yaw)*Math.cos(pitch)*d,view.p.y+1.1+Math.sin(pitch)*d,view.p.z-Math.sin(yaw)*Math.cos(pitch)*d);const m=R0-1.2;if(vB.y<WALLTOP){vB.x=clamp(vB.x,-m,m);vB.z=clamp(vB.z,-m,m)}vB.y=Math.max(.6,vB.y);
    const o=phase==='over'&&!$('lobby').hidden?-3.2:0;cam.position.copy(vB);cam.lookAt(view.p.x-Math.sin(yaw)*o,view.p.y+.9,view.p.z+Math.cos(yaw)*o);shake*=Math.exp(-dt*7);cam.position.x+=rnd(-shake,shake);cam.position.y+=rnd(-shake,shake)}
  else{const a=Math.sin(clock*.12)*.12;cam.position.set(-29.2+a*3,2.3,-30.4-a*3);cam.lookAt(-34.9,1.25,-32.9);if(Math.random()<dt*.25)squeakT[Math.random()<.5?0:1]=.5}
  sun.target.position.copy(view.p);sun.position.set(view.p.x+7,view.p.y+36,view.p.z+5);
  scene.fog.near=S?70:90;
  if(S&&!$('hud').hidden){$('m').textContent=cm(st.p[1]-1);$('where').textContent=S.cp<12?'Section '+(S.cp+1)+' of 12: '+Sim.NAMES[S.cp]:'';$('clock').textContent=time(S.clock)+'\n'+plural(S.falls,'fall')+', '+plural(S.bursts,'burst');
    [...$('pips').children].forEach((p,i)=>p.style.background=i<cr?(cr>3?'#ff3b28':COL[S.who===1?1:0]):'#fff6');$('cracks').hidden=S.easy;$('hog').textContent=cr>1?(cr>3?nm(S.who)+', STOP!':(S.who===myIdx&&role!=='local'?'Let '+nm(1-S.who)+' shove':nm(1-S.who)+', your turn')):''}
  if((sayT-=dt)<0)$('say').style.opacity=0;
  gl.render(scene,cam)}
requestAnimationFrame(frame);
window.__rollmates={view,cam:()=>aimCam(true),get S(){return S},get role(){return role},get phase(){return phase},Sim,start,gl};

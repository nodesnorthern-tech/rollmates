// Rollmates simulation: physics, sections and rules. No graphics here, so test.js can run it in Node.
(function(root){
'use strict';
const R=1,G=25,JUMP=10.6,HOP=3.6,SYNC=.3,BURST=5,CORNER=34,ROOM=45,PAD=5;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]);
const cl=(v,a,b)=>v<a?a:v>b?b:v;
const qAxis=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]};
const qMul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const rot=(q,v)=>{const[x,y,z,w]=q,tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]};
const inv=q=>[-q[0],-q[1],-q[2],q[3]],ID=[0,0,0,1];
// how fast rolling speed fades on each surface
const GRIP={wood:.45,book:.6,butter:.03,metal:.2,move:2.2,disc:1.1,floor:.8,soft:1.6};

/* ---------- sections: x runs along the wall, z points into the room, y is the top surface ---------- */
const NAMES=['Book ramp','Domino books','Pencils and mugs','Butter counter','Rolling cans','The toaster','Narrow shelves','Swinging lamps','Record player','The big fan','Metronomes','The gutter'];
const RISE=[7,8,7,5,8,10,6,5,5,6,7,7];
const colliders=[],winds=[],paths=[];
let sec=0,baseY=0;
const theta=()=>sec*Math.PI/2;
function origin(i){const c=[[-1,-1],[1,-1],[1,1],[-1,1]][i%4];return[c[0]*CORNER,RISE.slice(0,i).reduce((a,b)=>a+b,0),c[1]*CORNER]}
function toWorld(i,p,q){const t=i*Math.PI/2,c=Math.cos(t),s=Math.sin(t),o=origin(i);return{p:[o[0]+c*p[0]-s*p[2],o[1]+p[1],o[2]+s*p[0]+c*p[2]],q:qMul(qAxis(0,1,0,-t),q||ID)}}
function put(c){const i=sec;c.sec=i;c.mat=c.mat||'wood';if(c.anim){const f=c.anim;c.at=t=>{const l=f(t);return toWorld(i,l.p,l.q)};const w=c.at(0);c.p=w.p;c.q=w.q}else{const w=toWorld(i,c.p,c.q);c.p=w.p;c.q=w.q}
  c.rad=c.shape==='cyl'?Math.hypot(c.h[0],c.h[1]):len(c.h);colliders.push(c);return c}
const box=(x,y,z,lx,ly,lz,o={})=>put({shape:'box',h:[lx/2,ly/2,lz/2],p:[x,y-ly/2,z],...o});
const cyl=(x,y,z,r,h,o={})=>put({shape:'cyl',h:[r,h/2,r],p:[x,y+h/2,z],...o});
// a plank whose top surface runs from a to b
function plank(a,b,w,o={}){const d=sub(b,a),L=len(d),th=o.th||.5,yaw=-Math.atan2(d[2],d[0]),pitch=Math.asin(d[1]/L),q=qMul(qAxis(0,1,0,yaw),qAxis(0,0,1,pitch)),up=rot(q,[0,1,0]),m=mul(add(a,b),.5);
  return put({shape:'box',h:[L/2,th/2,w/2],p:sub(m,mul(up,th/2)),q,...o})}
const flat=(x0,x1,y,z,w,o={})=>box((x0+x1)/2,y,z,x1-x0,o.th||.8,w,o);

const build=[
()=>{plank([4.6,0,0],[27,5,0],6,{mat:'book',look:'book',color:0});flat(26.8,34,5,0,6,{mat:'book',look:'book',color:1,th:1.6});plank([34.5,5,0],[54,6,0],2.4,{look:'ruler',th:.3});flat(55,62.6,6.4,0,5,{mat:'book',look:'book',color:2,th:2});
  return[[27,0],[33,0,0,4],[54,0,1,4.5],[61,0,1,5],[68,0]]},
()=>{const z=[0,1.5,-1.5,0,2.5,0,-2],w=[];for(let i=0;i<7;i++){flat(6.2+i*8,11.8+i*8,1.1*(i+1),z[i],5,{mat:'book',look:'book',color:i,th:1.1+i*.1});w.push([i?3.2+i*8:4.2,i?z[i-1]:0,1,5])}w.push([59.2,-2,1,5],[68,0]);return w},
()=>{for(const s of[-1,1])plank([4.8,.1,s*.9],[27.5,3,s*.9],.5,{look:'pencil',th:.5,color:s>0?0:1});plank([27.4,3,0],[62.6,6.8,0],7,{look:'board'});
  [[33,-1.9],[39,1.9],[45,-1.9],[51,1.9],[57,-1.9]].forEach(([x,z],i)=>cyl(x,3+(x-27.4)*3.8/35.2-.2,z,1.3,3,{look:'mug',color:i}));
  return[[10,0,0,4],[28,0,0,4],[33,1.9,0,4],[39,-1.9,0,3.5],[45,1.9,0,3.5],[51,-1.9,0,3.5],[57,1.9,0,3.5],[68,0]]},
()=>{plank([4.8,0,0],[29,2,0],8,{mat:'butter',look:'butter',th:.9});flat(29.2,36,2.2,0,8,{look:'board'});plank([36.2,2.2,0],[62.8,4.8,0],8,{mat:'butter',look:'butter',th:.9});
  [[13,1.4],[21,-1.6],[44,-1.4],[53,1.6]].forEach(([x,z],i)=>cyl(x,x*.083-.1,z,1,2.8,{look:'shaker',color:i}));
  return[[13,-1.8,0,3.5],[21,1.6,0,3.5],[32,0,0,3],[44,1.8,0,3.5],[53,-1.6,0,3.5],[68,0]]},
()=>{const a=[4.8,0,0],b=[52,7.4,0],L=Math.hypot(b[0]-a[0],b[1]),n=[-7.4/L,47.2/L,0];plank(a,b,9,{look:'board'});flat(51.8,62.8,7.6,0,7,{look:'board'});
  for(let i=0;i<3;i++){const r=1.2,z=[-2.3,2.3,0][i];put({shape:'cyl',h:[r,1.5,r],look:'can',color:i,mat:'metal',knock:1,anim:t=>{const s=((t*6.5+i*L/3)%L)/L,k=1-s;return{p:[a[0]+(b[0]-a[0])*k+n[0]*r,b[1]*k+n[1]*r,z],q:qMul(qAxis(0,0,1,s*L/r),qAxis(1,0,0,Math.PI/2))}}})}
  return[[12,2.3,0,4],[50,2.3,0,5.5],[68,0]]},
()=>{plank([4.8,0,0],[20,1,0],4,{look:'board'});flat(22.4,28,1,0,4.5,{look:'board'});flat(28.2,35,1.1,0,5,{look:'toaster',mat:'metal',th:3.4,launch:[43.5,21.5]});flat(39.4,51,9.2,0,7,{look:'shelf'});plank([51.4,9.2,0],[62.8,9.8,0],2.6,{look:'ruler',th:.3});
  return[[18.6,0,1,5],[25,0,0,2.5],[31.7,0,0,1.5],[46,0,0,2.5],[52,0,0,4],[68,0]]},
()=>{plank([4.6,0,0],[20,1.5,4],1.9,{look:'shelf'});box(21.6,1.6,4.2,4.4,.8,4.4,{look:'shelf'});plank([22.8,1.6,3.4],[38,3.2,-4],1.7,{look:'shelf'});box(39.4,3.3,-4.2,4.4,.8,4.4,{look:'shelf'});plank([40.8,3.3,-3.6],[63,5.9,0],1.5,{look:'shelf'});
  return[[21.6,4.1,0,3.2],[39.4,-4.1,0,3],[63,0,0,3],[68,0]]},
()=>{flat(4.8,9,.15,0,5,{look:'shelf'});const lamp=(x,y,ph,k)=>put({shape:'cyl',h:[3.7,.35,3.7],look:'lamp',color:k,mat:'move',swing:1,anim:t=>{const a=.22*Math.sin(t*1.05+ph),L=14;return{p:[x,y-.35+L-L*Math.cos(a),L*Math.sin(a)],q:qAxis(1,0,0,-a)}}});
  lamp(14,.9,0,0);lamp(23,1.7,1.2,1);flat(28.2,35.6,2.4,0,5,{look:'shelf'});lamp(40.6,3.1,2.4,2);lamp(49.6,3.9,3.4,0);flat(54.8,62.8,4.6,0,5,{look:'shelf'});
  return[[8,0,2,4],[14,0,3,3],[23,0,3,3],[32,0,0,2.5],[34.8,0,2,4],[40.6,0,3,3],[49.6,0,3,3],[58,0,0,3],[68,0]]},
()=>{const disc=(x,y,r,w,k)=>{put({shape:'cyl',h:[r,.3,r],look:'record',color:k,mat:'disc',anim:t=>({p:[x,y-.3,0],q:qAxis(0,1,0,w*t)})});cyl(x,y,0,.35,1.1,{look:'peg'})};
  disc(14.2,.15,8.9,.75,0);flat(23.3,32.4,.3,0,5,{look:'shelf'});disc(41.2,.5,8.6,-.95,1);box(41.2,2.1,-5.4,1,1.2,6,{look:'arm'});plank([50,.6,0],[62.8,4.8,0],2.8,{look:'ruler',th:.3});
  return[[8.5,0,0,5],[15,-3,0,5],[24.6,0,0,5],[28.5,0,0,3],[41,3.4,0,5],[49.5,.5,0,5],[53,0,0,4],[68,0]]},
()=>{plank([4.8,0,0],[62.8,5.9,0],6.4,{look:'beam'});for(const x of[18,32,46])box(x,x*.1+2.6,-2.6,4.4,3.4,.7,{look:'crate'});winds.push({sec:9,x0:9,x1:60,a:9.5,on:1.6,off:2.1,cover:[18,32,46]});
  return[[18,-1.1,0,4.5],[32,-1.1,0,4.5],[46,-1.1,0,4.5],[61,0,0,5],[68,0]]},
()=>{[[12.8,1,1.15],[28.6,2.8,-1.35],[44.4,4.6,1.6]].forEach(([x,y,w],i)=>{cyl(x,y-.8,0,5.6,.8,{look:'drum',color:i});cyl(x,y,0,.7,1.8,{look:'peg'});put({shape:'box',h:[5.2,.28,.28],look:'sweep',mat:'metal',knock:1,anim:t=>({p:[x,y+.75,0],q:qAxis(0,1,0,w*t)})})});
  plank([4.6,0,0],[7.8,.95,0],3,{look:'beam'});plank([18,1,0],[23.4,2.75,0],2.6,{look:'beam'});plank([33.8,2.8,0],[39.2,4.55,0],2.6,{look:'beam'});plank([49.6,4.6,0],[62.8,6.9,0],2.2,{look:'beam'});
  return[[8.8,0,0,4],[12.8,-3.2,0,5],[17.4,0,0,5],[24.8,0,0,3],[28.6,3.2,0,5],[33.2,0,0,5],[40.4,0,0,3],[44.4,-3.2,0,5],[49,0,0,5],[68,0]]},
()=>{const gut=(x0,y0,x1,y1,rails)=>{plank([x0,y0,0],[x1,y1,0],1.7,{look:'gutter',mat:'metal',th:.3});for(const s of rails)plank([x0,y0+.45,s*1.15],[x1,y1+.45,s*1.15],.35,{look:'gutter',mat:'metal',th:.6})};
  gut(4.8,0,22,2,[-1,1]);gut(25,2.2,40,4,[1]);gut(43,4.2,62.9,6.9,[]);return[[20.8,0,1,5.5],[27,0,0,4],[38.8,0,1,5.5],[45,0,0,3.5],[62,0,0,3.5],[68,0]]}
];
for(let i=0;i<=12;i++){sec=i;box(0,0,0,PAD*2,1,PAD*2,{look:i===0?'rug':i===12?'finish':'cushion',color:i,mat:'soft',pad:i});if(i<12)paths[i]=build[i]()}
const TOP=origin(12)[1];
// sofa in the middle of the floor, and the floor itself
sec=0;const raw=c=>{c.sec=-1;c.q=ID;c.rad=len(c.h);colliders.push(c)};
raw({shape:'box',h:[ROOM,1,ROOM],p:[0,-1.02,0],mat:'floor',look:'none',floor:1});
raw({shape:'box',h:[11,2,5],p:[0,2,4],mat:'soft',look:'sofa'});raw({shape:'box',h:[11,4,1.5],p:[0,4,10],mat:'soft',look:'sofa'});
for(const s of[-1,1])raw({shape:'box',h:[1.5,3,5],p:[s*12.5,3,4],mat:'soft',look:'sofa'});

const pose=(c,t)=>c.at?c.at(t):c;
function windAt(w,t){return t%(w.on+w.off)>w.off?w.a:0}
function local(i,p){const t=i*Math.PI/2,o=origin(i),x=p[0]-o[0],z=p[2]-o[2],c=Math.cos(t),s=Math.sin(t);return[c*x+s*z,p[1]-o[1],-s*x+c*z]}

function create(opt={}){
  const S={mode:opt.mode||'check',easy:!!opt.easy,t:0,clock:0,cp:opt.start||0,p:[0,0,0],v:[0,0,0],brake:[0,0],streak:0,who:-1,ground:0,jumpT:[-9,-9],lastPush:[],dead:0,done:false,falls:0,bursts:0,blame:[0,0],popped:[0,0],shoves:[0,0],best:0,launch:0,rest:null,restT:0,ev:[]};
  const emit=(k,o)=>S.ev.push({k,...o});
  const spawnAt=()=>S.mode==='mercy'&&S.rest?S.rest:add(origin(S.cp),[0,R+.4,0]);
  S.p=spawnAt();
  S.push=(i,dx,dz)=>{ // one shove by hamster i
    if(S.dead||S.done)return;const l=Math.hypot(dx,dz);if(!(l>0))return;dx/=l;dz/=l;
    S.shoves[i]++;
    if(!S.easy){if(S.who===i)S.streak++;else{S.who=i;S.streak=1}
      if(S.streak>=BURST){S.bursts++;S.popped[i]++;S.blame[i]++;S.dead=1.2;emit('burst',{i,p:S.p});return}
      if(S.streak>1)emit('crack',{n:S.streak})}
    const along=S.v[0]*dx+S.v[2]*dz,k=1.9*Math.max(.12,Math.min(1,1-along/11))*(S.ground>0?1:.35);
    S.v[0]+=dx*k;S.v[2]+=dz*k;S.lastPush.push({i,dx,dz,t:S.t});if(S.lastPush.length>12)S.lastPush.shift();emit('push',{i,dx,dz})};
  S.jump=i=>{
    if(S.dead||S.done)return;const both=S.easy||S.t-S.jumpT[1-i]<SYNC;S.jumpT[i]=S.t;
    if(both&&(S.ground>0||S.hop>0)){S.v[1]=Math.max(S.v[1],JUMP+Math.min(0,S.v[1]*0));S.ground=0;S.hop=0;S.jumpT=[-9,-9];emit('jump',{})}
    else if(!both&&S.ground>0){S.v[1]=Math.max(S.v[1],HOP);S.ground=0;S.hop=SYNC;emit('hop',{i})}};
  function guilty(){ // the shove that did most to send the ball the way it fell
    let b=-1,s=-9;for(const l of S.lastPush){if(S.t-l.t>3)continue;const k=(l.dx*S.v[0]+l.dz*S.v[2])-(S.t-l.t);if(k>s){s=k;b=l.i}}return b}
  function respawn(){S.p=spawnAt().slice();S.v=[0,0,0];S.streak=0;S.who=-1;S.dead=0;S.ground=0;S.launch=0;S.lastPush=[];emit('spawn',{})}
  S.reset=i=>{if(S.dead||S.done)return;if(S.mode==='mercy'&&(!S.rest||S.ground<=0||Math.abs(S.p[1]-S.rest[1])>4))return;S.blame[i]++;S.falls++;emit('giveup',{i});respawn()};
  function step(dt){
    S.t+=dt;if(S.done)return;S.clock+=dt;
    if(S.dead>0){if((S.dead-=dt)<=0)respawn();return}
    S.ground-=dt;S.hop=(S.hop||0)-dt;S.v[1]-=G*dt;
    for(const w of winds){const l=local(w.sec,S.p),a=windAt(w,S.t);if(a&&l[0]>w.x0&&l[0]<w.x1&&l[1]>l[0]*.1-1&&l[1]<l[0]*.1+7&&Math.abs(l[2])<8&&!(l[2]<.4&&w.cover.some(x=>Math.abs(l[0]-x)<2.6))){const d=rot(qAxis(0,1,0,-w.sec*Math.PI/2),[0,0,1]);S.v[0]+=d[0]*a*dt;S.v[2]+=d[2]*a*dt}}
    for(let k=0;k<3;k++)S.p[k]+=S.v[k]*dt;
    let onLaunch=false,support=null;
    for(const c of colliders){
      const A=pose(c,S.t),dx=S.p[0]-A.p[0],dy=S.p[1]-A.p[1],dz=S.p[2]-A.p[2];if(dx*dx+dy*dy+dz*dz>(c.rad+R)**2)continue;
      const q=A.q,l=rot(inv(q),[dx,dy,dz]),h=c.h;let n,near,d;
      if(c.shape==='box'){near=[cl(l[0],-h[0],h[0]),cl(l[1],-h[1],h[1]),cl(l[2],-h[2],h[2])]}
      else{const r=Math.hypot(l[0],l[2]),k=r>h[0]?h[0]/r:1;near=[l[0]*k,cl(l[1],-h[1],h[1]),l[2]*k]}
      n=sub(l,near);d=len(n);if(d>=R)continue;
      if(d<1e-6){n=[0,l[1]>=0?1:-1,0];d=-(h[1]-Math.abs(l[1]))}else n=mul(n,1/d); // the centre got inside: push out through the top or bottom
      const nw=rot(q,n);S.p=add(S.p,mul(nw,R-d));
      let sv=[0,0,0];if(c.at){const B=pose(c,S.t-dt),was=add(B.p,rot(B.q,near)),now=add(A.p,rot(q,near));sv=mul(sub(now,was),1/dt);if(len(sv)>40)sv=[0,0,0]}
      let rv=sub(S.v,sv);const vn=dot(rv,nw);
      if(vn<0){const e=vn<-3?(c.knock?.45:.28):0;rv=sub(rv,mul(nw,vn*(1+e)));if(vn<-4)emit('bump',{f:Math.min(1,-vn/20),p:S.p.slice()})}
      if(nw[1]>.45){S.ground=.12;support=c;const b=S.brake[0]&&S.brake[1]?5.5:S.brake[0]||S.brake[1]?(S.easy?5.5:.8):0,mu=(GRIP[c.mat]||.5)+b*(c.mat==='butter'?.3:1),k=Math.exp(-mu*dt),nn=dot(rv,nw),tan=sub(rv,mul(nw,nn));rv=add(mul(tan,k),mul(nw,nn))}
      S.v=add(rv,sv);
      if(c.launch&&nw[1]>.7)onLaunch=c;
      if(c.pad!==undefined&&nw[1]>.7&&c.pad>S.cp){S.cp=c.pad;emit('check',{n:c.pad});if(c.pad===12){S.done=true;emit('win',{})}}
    }
    if(onLaunch){if(!S.launch)emit('arm',{});S.launch+=dt;if(S.launch>.8){const d=rot(qAxis(0,1,0,-onLaunch.sec*Math.PI/2),[1,0,0]);const sp=(onLaunch.launch[0]-local(onLaunch.sec,S.p)[0])/1.1;S.v=[d[0]*sp,onLaunch.launch[1],d[2]*sp];S.launch=0;S.ground=0;emit('launch',{})}}else S.launch=0;
    const m=ROOM-R;for(const k of[0,2]){if(S.p[k]>m){S.p[k]=m;S.v[k]=-Math.abs(S.v[k])*.4}if(S.p[k]<-m){S.p[k]=-m;S.v[k]=Math.abs(S.v[k])*.4}}
    S.best=Math.max(S.best,S.p[1]-R);
    if(support&&!support.at&&!support.launch&&len(S.v)<1){S.restT+=dt;if(S.restT>.8)S.rest=add(S.p,[0,.3,0])}else S.restT=0;
    const oy=origin(S.cp)[1];
    if(S.mode==='check'){if(S.p[1]<oy-5){S.falls++;const b=guilty();if(b>=0)S.blame[b]++;S.dead=.9;emit('fall',{i:b,d:0})}}
    else{ // no mercy: count a fall when you land far below where you were
      if(S.ground>0){if(S.high!==undefined&&S.high-S.p[1]>4){S.falls++;const b=guilty();if(b>=0)S.blame[b]++;emit('fall',{i:b,d:Math.round(S.high-S.p[1])})}S.high=S.p[1]}
      if(S.ground>0&&support&&support.floor)S.cp=0}
  }
  let acc=0;S.advance=dt=>{acc+=Math.min(dt,.25);while(acc>=1/120){acc-=1/120;step(1/120)}};S.step=step;
  return S}
root.Sim={R,ROOM,CORNER,TOP,NAMES,RISE,BURST,colliders,winds,paths,origin,toWorld,local,pose,windAt,create};
})(typeof window!=='undefined'?window:globalThis);

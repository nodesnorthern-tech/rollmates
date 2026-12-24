// Rollmates simulation: physics, sections and rules. No graphics here, so test.js can run it in Node.
(function(root){
'use strict';
const R=1,G=25,JUMP=11.4,CLIMB=9.5,VMAX=10.5,LEN=6.6,NODES=12,CORNER=34,ROOM=45,PAD=5;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]);
const cl=(v,a,b)=>v<a?a:v>b?b:v;
const qAxis=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]};
const qMul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const rot=(q,v)=>{const[x,y,z,w]=q,tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]};
const inv=q=>[-q[0],-q[1],-q[2],q[3]],ID=[0,0,0,1];
// how fast rolling speed fades on each surface when you let go
const GRIP={wood:.45,book:.6,butter:.03,metal:.2,move:2.2,disc:1.1,floor:.8,soft:1.6};

/* ---------- sections: x runs along the wall, z points into the room, y is the top surface ---------- */
const NAMES=['Book ramp','Domino books','Pencils and mugs','Butter counter','Rolling cans','The toaster','Narrow shelves','Swinging lamps','Record player','The big fan','Metronomes','The gutter'];
const RISE=[7,8,7,5,8,10,6,5,5,6,7,7];
// a ball is heavy: the hamster has to run to get it going
const ROLL=22;
const smooth=x=>{x=cl(x,0,1);return x*x*(3-2*x)},kk=(S,i)=>S&&S.k?S.k[i]:0;
// goes from 0 to 1 and back, waiting at both ends
const shuttle=(t,move,wait)=>{const T=2*(move+wait),u=((t%T)+T)%T;return u<wait?0:u<wait+move?smooth((u-wait)/move):u<2*wait+move?1:1-smooth((u-2*wait-move)/move)};
// points on a smooth curve through the given ones, about 'step' apart
const curve=(P,step=1.5)=>{const O=[P[0]],at=i=>P[cl(i,0,P.length-1)];for(let i=0;i<P.length-1;i++){const[a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],n=Math.max(1,Math.round(len(sub(c,b))/step));for(let j=1;j<=n;j++){const t=j/n;O.push([0,1,2].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)))}}return O};
// the same curve moved sideways, for rails that run next to each other
const beside=(C,d)=>C.map((p,i)=>{const a=C[Math.max(0,i-1)],b=C[Math.min(C.length-1,i+1)],x=b[0]-a[0],z=b[2]-a[2],l=Math.hypot(x,z)||1;return[p[0]-z/l*d,p[1],p[2]+x/l*d]});
const along=(C,piece,profile,o)=>{let first;for(let i=1;i<C.length;i++){const a=C[i-1],b=C[i],d=sub(b,a),e=mul(d,1/len(d)),yaw=p=>Math.atan2(p[2],p[0]),n=C[i+1]?sub(C[i+1],b):d,m=C[i-2]?sub(a,C[i-2]):d,w=(u,v)=>Math.abs(Math.atan2(Math.sin(yaw(u)-yaw(v)),Math.cos(yaw(u)-yaw(v))));const c=piece(a,b,e,Math.tan(Math.max(w(n,d),w(m,d))/2));first=first||c}first.sweep={C,profile,look:o.look||'road',color:o.color||0};return first};
// moving and reacting pieces that any map can use
const parts=({put,box,cyl,plank,dyns,drafts,now})=>({
  belt:(x0,x1,y0,y1,z,w,v,o={})=>plank([x0,y0,z],[x1,y1,z],w,{look:'belt',th:.6,belt:v,...o}),
  seesaw(x,y,z,half,w,o={}){const i=dyns.length,m=o.max||.24;dyns.push({kind:'seesaw',init:m,max:m,half});cyl(x,y-3.1,z,.5,2.3,{look:'peg'});return put({shape:'box',h:[half,.25,w/2],look:'seesaw',dyn:i,mat:'wood',anim:(t,S)=>{const a=S&&S.k?S.k[i]:m;return{p:[x+.25*Math.sin(a),y-.25*Math.cos(a),z],q:qAxis(0,0,1,a)}}})},
  // tips sideways towards whoever is off centre
  balance(x,y,z,half,w,o={}){const i=dyns.length;dyns.push({kind:'balance',init:0,max:o.max||.3,gain:o.gain||.3});cyl(x,y-3.1,z,.5,2.3,{look:'peg'});return put({shape:'box',h:[half,.25,w/2],look:'balance',dyn:i,mat:'wood',anim:(t,S)=>{const a=kk(S,i);return{p:[x,y-.25*Math.cos(a),z+.25*Math.sin(a)],q:qAxis(1,0,0,-a)}}})},
  biscuit(x,y,z,lx,lz,wait=.95){const i=dyns.length;dyns.push({kind:'biscuit',init:0,wait});return put({shape:'box',h:[lx/2,.3,lz/2],look:'biscuit',dyn:i,mat:'book',anim:(t,S)=>{const k=kk(S,i),f=Math.max(0,k-wait);return{p:[x,y-.3-14*f*f,z],q:ID}}})},
  // plates that raise a bridge or open a door; need = how many must be down at once
  plates(list,need,hold){const i=dyns.length;dyns.push({kind:'bridge',init:0,hold,need});list.forEach(([x,y,z,w=1.5],n)=>box(x,y+.12,z,w,.14,w,{look:'plate',plate:[i,n],color:n}));return i},
  bridge(i,x0,x1,y0,y1,z,w){const a=Math.atan2(y1-y0,x1-x0);return put({shape:'box',h:[Math.hypot(x1-x0,y1-y0)/2,.25,w/2],look:'bridge',mat:'metal',bridge:i,anim:(t,S)=>({p:[(x0+x1)/2,(y0+y1)/2-.25-(1-smooth(kk(S,i)*4))*7,z],q:qAxis(0,0,1,a)})})},
  door:(i,x,y,z,w,h=3)=>put({shape:'box',h:[.25,h/2,w/2],look:'door',mat:'metal',door:i,anim:(t,S)=>({p:[x,y+h/2-(h+.4)*smooth(kk(S,i)*4),z],q:ID})}),
  // two pans on one beam. The first one is the heavy side: whoever stands on it lifts their partner. The other one alone does nothing
  scale(a,b,y,travel,w){const i=dyns.length;dyns.push({kind:'scale',init:0});[a,b].forEach(([x,z],n)=>put({shape:'box',h:[w/2,.25,w/2],look:'pan',color:n,mat:'move',scale:[i,n],anim:(t,S)=>({p:[x,y-.25+(n?-1:1)*kk(S,i)*travel,z],q:ID})}));return i},
  hammer(x,y,sp,ph,o={}){const L=9,a=t=>.95*Math.sin(t*sp+ph);put({shape:'box',h:[(o.w||2)/2,1.05,1.5],look:'hammer',mat:'knock',knock:1,anim:t=>{const b=a(t);return{p:[x,y+1.35+L-L*Math.cos(b),L*Math.sin(b)],q:qAxis(1,0,0,-b)}}});return t=>L*Math.sin(a(t))},
  lift:(f,o={})=>put({shape:'box',h:[(o.lx||5.2)/2,.3,(o.lz||5.2)/2],look:'lift',mat:'move',anim:t=>{const p=f(t);return{p:[p[0],p[1]-.3,p[2]],q:ID}}}),
  // there for a while, then gone for a while; it blinks before it goes
  blink:(x,y,z,lx,lz,period,phase,share=.55,o={})=>put({shape:'box',h:[lx/2,.25,lz/2],p:[x,y-.25,z],look:'blink',mat:'wood',on:t=>(((t+phase)%period)+period)%period<period*share,left:t=>period*share-(((t+phase)%period)+period)%period,...o}),
  // a log lying along the path and turning, so it carries you sideways
  log:(x0,x1,y,z,r,w,o={})=>put({shape:'cyl',h:[r,(x1-x0)/2,r],look:'log',mat:'disc',anim:t=>({p:[(x0+x1)/2,y-r,z],q:qMul(qAxis(1,0,0,w*t),qAxis(0,0,1,Math.PI/2))}),...o}),
  // a block that shoots out of the wall and creeps back
  piston:(x,y,z0,reach,lx,h,period,phase,o={})=>{const f=t=>{const u=(((t+phase)%period)+period)%period/period;return u<.55?0:u<.63?smooth((u-.55)/.08):u<.75?1:1-smooth((u-.75)/.25)};put({shape:'box',h:[lx/2,h/2,3],look:'piston',mat:'knock',knock:1,anim:t=>({p:[x,y+h/2,z0-3+f(t)*reach],q:ID})});return f},
  // a smooth road along a curve: straight pieces for the physics, one smooth shape for the eyes (see 'sweep' in game.js)
  track(C,w,o={}){const th=o.th||.5,h=w/2;return along(C,(a,b,e,k)=>plank(add(a,mul(e,-k*h)),add(b,mul(e,k*h)),w,{...o,th,look:'none'}),[[-h,0],[h,0],[h,-th],[-h,-th]],o)},
  // a round pipe you drive along the top of
  pipe(C,r,o={}){return along(C,(a,b,e,k)=>{const d=sub(b,a),L=len(d),q=qMul(qAxis(0,1,0,-Math.atan2(d[2],d[0])),qAxis(0,0,1,Math.asin(d[1]/L)));return put({shape:'cyl',h:[r,L/2+k*r*.5,r],p:sub(mul(add(a,b),.5),mul(rot(q,[0,1,0]),r)),q:qMul(q,qAxis(0,0,1,Math.PI/2)),...o,look:'none'})},Array.from({length:32},(_,i)=>[r*Math.sin(i*Math.PI/16),r*Math.cos(i*Math.PI/16)-r]),o)},
  // a trough with round sides. skip(k) leaves out strip k of n, so there is a slot to straddle
  trough(a,b,r,o={}){const n=11,arc=2.5/n,d=sub(b,a),L=len(d),q=qMul(qAxis(0,1,0,-Math.atan2(d[2],d[0])),qAxis(0,0,1,Math.asin(d[1]/L)));for(let k=0;k<n;k++){if(o.skip&&o.skip(k))continue;const f=(k-(n-1)/2)*arc;put({shape:'box',h:[L/2,.15,r*Math.tan(arc/2)+.02],p:add(mul(add(a,b),.5),rot(q,[0,r-(r+.15)*Math.cos(f),(r+.15)*Math.sin(f)])),q:qMul(q,qAxis(1,0,0,-f)),mat:'wood',look:'tile',...o})}},
  // a seat on long ropes. It stays level and swings along the way
  swing(x,y,z,o={}){const L=10,A=o.amp||.32,sp=o.sp||.8,a=t=>-A*Math.sin(Math.PI/2*Math.cos(t*sp+(o.ph||0)));put({shape:'box',h:[(o.lx||5)/2,.25,(o.lz||4.6)/2],look:'swing',mat:'move',turn:a,anim:t=>{const b=a(t);return{p:[x+L*Math.sin(b),y+L-L*Math.cos(b)-.25,z],q:ID}}});return a},
  // four cabins on a wheel that turns a quarter, waits, turns a quarter
  ferris(x,y,z,r,move,wait,ph,o={}){const T=move+wait,f=t=>{const u=(t+ph)/T,n=Math.floor(u);return n+smooth(((u-n)*T-wait)/move)};for(let k=0;k<4;k++)put({shape:'box',h:[2.4,.25,2.4],look:'cabin',color:k,mat:'move',spoke:r,turn:t=>-(f(t)+k)*Math.PI/2,anim:t=>{const a=(f(t)+k)*Math.PI/2;return{p:[x-r*Math.cos(a),y+r*Math.sin(a)-.25,z],q:ID}}});put({shape:'cyl',h:[.5,.3,.5],p:[x,y,z-3.4],q:qAxis(1,0,0,Math.PI/2),look:'peg'});return f},
  spring:(x,y,z,r,v,o={})=>cyl(x,y-.4,z,r,.4,{look:'spring',mat:'soft',bounce:v,...o}),
  draft:(x,z,r,y0,y1,v=7,o={})=>drafts.push({sec:now(),x,z,r,y0,y1,v,...o})
});
// what the reacting pieces do, given who stands where
function stepDyns(S,dyns,T,emit,dt){dyns.forEach((d,i)=>{S.k0[i]=S.k[i];const L=T.load[i],on=L!==undefined;
  if(d.kind==='seesaw'||d.kind==='balance'){const b=d.kind==='balance';S.kv[i]+=((on?-L*(b?d.gain:.55):cl((d.init-S.k[i])*2,-.5,.5))-S.kv[i]*1.6)*dt;S.k[i]+=S.kv[i]*dt;if(Math.abs(S.k[i])>d.max){if(Math.abs(S.kv[i])>.5)emit('thud',{});S.k[i]=cl(S.k[i],-d.max,d.max);S.kv[i]*=-.15}}
  else if(d.kind==='biscuit'){if(on||S.k[i]>0){if(!S.k[i])emit('crack',{});S.k[i]+=dt;if(S.k[i]>4.5)S.k[i]=S.k0[i]=0}}
  else if(d.kind==='scale'){const w=T.pans[i]||[0,0],g=w[0]?-1:0;S.kv[i]+=((g?g*1.1-S.k[i]*.1:-S.k[i]*.8)*2.6-S.kv[i]*2.4)*dt;S.k[i]=S.k[i]+S.kv[i]*dt;if(Math.abs(S.k[i])>1){S.k[i]=cl(S.k[i],-1,1);S.kv[i]=0}}
  else if(d.kind==='bridge'){const P=T.plates[i],n=P?P.filter(Boolean).length:0;if(n>=(d.need||2)){if(S.k[i]<.02)emit('bridge',{});S.k[i]=Math.min(1,S.k[i]+dt*1.6)}else S.k[i]=Math.max(0,S.k[i]-dt/d.hold)}})}
const freshTouch=()=>({load:{},plates:{},pans:{}});
function touch(T,c,near){if(c.plate)(T.plates[c.plate[0]]??=[])[c.plate[1]]=1;if(c.scale)(T.pans[c.scale[0]]??=[0,0])[c.scale[1]]++;if(c.dyn!==undefined)T.load[c.dyn]=(T.load[c.dyn]||0)+(c.look==='balance'?near[2]:near[0])}
function lift(drafts,local,p,v,dt){for(const d of drafts){const l=local(d.sec,p);if(l[1]>d.y0-.5&&l[1]<d.y1&&Math.hypot(l[0]-d.x,l[2]-d.z)<d.r){const top=cl((d.y1-l[1])/1.2,0,1);v[1]+=cl(d.v*top-v[1],0,62*dt)}}}
// a map: twelve sections spiralling up the walls. build(helpers) returns one function per section.
function makeWorld(NAMES,RISE,build,open){
const colliders=[],winds=[],paths=[],dyns=[],drafts=[];
let sec=0;
function origin(i){const c=[[-1,-1],[1,-1],[1,1],[-1,1]][i%4];return[c[0]*CORNER,RISE.slice(0,i).reduce((a,b)=>a+b,0),c[1]*CORNER]}
function toWorld(i,p,q){const t=i*Math.PI/2,c=Math.cos(t),s=Math.sin(t),o=origin(i);return{p:[o[0]+c*p[0]-s*p[2],o[1]+p[1],o[2]+s*p[0]+c*p[2]],q:qMul(qAxis(0,1,0,-t),q||ID)}}
function put(c){const i=sec;c.sec=i;c.mat=c.mat||'wood';if(c.anim){const f=c.anim;c.at=(t,S)=>{const l=f(t,S);return toWorld(i,l.p,l.q)};const w=c.at(0);c.p=w.p;c.q=w.q}else{const w=toWorld(i,c.p,c.q);c.p=w.p;c.q=w.q}
  c.rad=c.shape==='cyl'?Math.hypot(c.h[0],c.h[1]):len(c.h);colliders.push(c);return c}
const box=(x,y,z,lx,ly,lz,o={})=>put({shape:'box',h:[lx/2,ly/2,lz/2],p:[x,y-ly/2,z],...o});
const cyl=(x,y,z,r,h,o={})=>put({shape:'cyl',h:[r,h/2,r],p:[x,y+h/2,z],...o});
// a plank whose top surface runs from a to b
function plank(a,b,w,o={}){const d=sub(b,a),L=len(d),th=o.th||.5,yaw=-Math.atan2(d[2],d[0]),pitch=Math.asin(d[1]/L),q=qMul(qAxis(0,1,0,yaw),qAxis(0,0,1,pitch)),up=rot(q,[0,1,0]),m=mul(add(a,b),.5);
  return put({shape:'box',h:[L/2,th/2,w/2],p:sub(m,mul(up,th/2)),q,...o})}
const flat=(x0,x1,y,z,w,o={})=>box((x0+x1)/2,y,z,x1-x0,o.th||.8,w,o);

build=build({put,box,cyl,plank,flat,winds,dyns,drafts,now:()=>sec,...parts({put,box,cyl,plank,dyns,drafts,now:()=>sec})});
for(let i=0;i<=12;i++){sec=i;box(0,0,0,PAD*2,1,PAD*2,{look:i===0?'rug':i===12?'finish':'cushion',color:i,mat:'soft',pad:i});if(i<12)paths[i]=build[i]()}
const TOP=origin(12)[1];
// sofa in the middle of the floor, and the floor itself
sec=0;const raw=c=>{c.sec=-1;c.q=ID;c.rad=len(c.h);colliders.push(c)};
raw({shape:'box',h:[ROOM,1,ROOM],p:[0,-1.02,0],mat:'floor',look:'none',floor:1});
if(!open){raw({shape:'box',h:[11,2,5],p:[0,2,4],mat:'soft',look:'sofa'});raw({shape:'box',h:[11,4,1.5],p:[0,4,10],mat:'soft',look:'sofa'});
for(const s of[-1,1])raw({shape:'box',h:[1.5,3,5],p:[s*12.5,3,4],mat:'soft',look:'sofa'})}

function local(i,p){const t=i*Math.PI/2,o=origin(i),x=p[0]-o[0],z=p[2]-o[2],c=Math.cos(t),s=Math.sin(t);return[c*x+s*z,p[1]-o[1],-s*x+c*z]}
for(const c of colliders)if(typeof c.belt==='number')c.belt=[c.belt,0,0];
return{NAMES,RISE,TOP,colliders,winds,paths,dyns,drafts,origin,toWorld,local}}
const pose=(c,t,S)=>c.at?c.at(t,S):c;
function windAt(w,t){return t%(w.on+w.off)>w.off?w.a:0}

// everything here is narrower than it looks comfortable on: SLIM
const SLIM=+(globalThis.SLIM||.72);
const build=({put,box,cyl,plank:plank0,flat:flat0,winds},plank=(a,b,w,o)=>plank0(a,b,w>7?w:Math.max(1.12,w*SLIM),o),flat=(a,b,y,z,w,o)=>flat0(a,b,y,z,w*SLIM,o))=>[
()=>{plank([4.6,0,0],[21,4,0],5,{mat:'book',look:'book',color:0});flat(24.4,30,4.8,0,4,{mat:'book',look:'book',color:1,th:1.6});plank([30.2,4.8,0],[48,5.8,0],1.5,{look:'ruler',th:.3});flat(52,57.6,6.4,0,3.6,{mat:'book',look:'book',color:2,th:2});
  return[[20.6,0,1],[29,0],[47.4,0,1],[56.9,0,1],[68,0]]},
()=>{const z=[0,1.4,-1.1,1,-1.3,0],w=[[4.6,0,1]];for(let i=0;i<6;i++){const x=8.9+i*9;flat(x,x+5.2,1.2*(i+1),z[i],4,{mat:'book',look:'book',color:i,th:1.1+i*.1});w.push([x+4.7,z[i],1])}w.push([68,0]);return w},
()=>{for(const s of[-1,1])plank([4.8,.1,s*.75],[25,3,s*.75],.5,{look:'pencil',th:.5,color:s>0?0:1});plank([25,3,0],[42,5,0],5,{look:'board'});plank([45.6,5.2,0],[62.6,6.8,0],5,{look:'board'});
  [[30,-1.3],[35,1.3],[40,-1.3],[50,1.3],[55,-1.3],[60,1.3]].forEach(([x,z],i)=>cyl(x,3+(x-25)*.112-.2,z,1.1,3,{look:'mug',color:i}));
  return[[25,0],[30,1.5],[35,-1.5],[38.6,0],[41.2,.8,1],[47.5,.6],[50,-1.5],[55,1.5],[60,-1.5],[68,0]]},
()=>{plank([4.8,0,0],[28,2,0],6,{mat:'butter',look:'butter',th:.9});flat(31.4,36,2.4,0,4.5,{look:'board'});plank([36.2,2.4,0],[59,4.4,0],6,{mat:'butter',look:'butter',th:.9});
  [[12,1.4],[20,-1.6],[43,-1.4],[51,1.6]].forEach(([x,z],i)=>cyl(x,(x>30?x*.088-.8:x*.086-.45),z,1,2.8,{look:'shaker',color:i}));
  return[[12,-1.6,0,5],[20,1.4,0,5],[27.2,0,1,7],[34,0,0,4],[43,1.6,0,5],[51,-1.4,0,5],[58.2,0,1,7],[68,0]]},
()=>{const a=[4.8,0,0],b=[52,7.4,0],L=Math.hypot(b[0]-a[0],b[1]),n=[-7.4/L,47.2/L,0];plank(a,b,8.4,{look:'board'});flat(55,59.4,7.8,0,4,{look:'board'});
  for(let i=0;i<3;i++){const r=1.2,z=[-2.3,2.3,0][i];put({shape:'cyl',h:[r,1.5,r],look:'can',color:i,mat:'metal',knock:1,anim:t=>{const s=((t*7+i*L/3)%L)/L,k=1-s;return{p:[a[0]+(b[0]-a[0])*k+n[0]*r,b[1]*k+n[1]*r,z],q:qMul(qAxis(0,0,1,s*L/r),qAxis(1,0,0,Math.PI/2))}}})}
  return[[12,2.3],[50,0],[51.3,0,1],[58.8,0,1],[68,0]]},
()=>{plank([4.8,0,0],[18,1,0],2.4,{look:'board'});flat(22,27.8,1,0,3.6,{look:'board'});flat(28.2,35,1.1,0,5,{look:'toaster',mat:'metal',th:3.4,launch:[44.5,25]});flat(39.4,50,9.2,0,6,{look:'shelf'});plank([53.4,9.4,0],[62.8,9.9,0],1.7,{look:'ruler',th:.3});
  return[[17.4,0,1],[25,0,0,4],[32,0,3,2.5],[45,0,0,3],[49.4,0,1],[56,0,0,5],[68,0]]},
()=>{plank([4.6,0,0],[17,1.3,3.4],1.5,{look:'shelf'});box(22,1.8,4.2,4.2,.8,3.6,{look:'shelf'});plank([24.2,1.9,3.8],[37,3.2,-3.6],1.4,{look:'shelf'});box(42,3.8,-4.2,4.2,.8,3.6,{look:'shelf'});plank([44.2,3.9,-3.8],[58.6,5.4,0],1.3,{look:'shelf'});
  return[[4.8,0],[16.5,3.27,1,5],[22.5,4.2,0,3],[25,3.4,0,4],[36.4,-3.3,1,5],[42.6,-4.2,0,3],[45,-3.6,0,4],[58,-.1,1,5],[68,0]]},
()=>{flat(4.8,8.6,.15,0,4,{look:'shelf'});const lamp=(x,y,ph,k)=>put({shape:'cyl',h:[3.2,.35,3.2],look:'lamp',color:k,mat:'move',swing:1,anim:t=>{const a=.2*Math.sin(t*1.1+ph),L=14;return{p:[x,y-.35+L-L*Math.cos(a),L*Math.sin(a)],q:qAxis(1,0,0,-a)}}});
  lamp(14.4,.9,0,0);lamp(23.4,1.7,1.2,1);flat(29.4,34.6,2.4,0,3.6,{look:'shelf'});lamp(40.6,3.1,2.4,2);lamp(49.6,3.9,3.4,0);flat(55.6,60,4.6,0,3.6,{look:'shelf'});
  return[[7.9,0,2,5],[14.4,0,2,5],[23.4,0,1,5],[33.8,0,2,5],[40.6,0,2,5],[49.6,0,1,5],[59.4,0,1],[68,0]]},
()=>{const disc=(x,y,r,w,k)=>{put({shape:'cyl',h:[r,.3,r],look:'record',color:k,mat:'disc',anim:t=>({p:[x,y-.3,0],q:qAxis(0,1,0,w*t)})});cyl(x,y,0,.35,1.1,{look:'peg'})};
  disc(14.2,.15,8.9,1,0);flat(26.4,30.4,.6,0,3.4,{look:'shelf'});disc(42.2,.8,8.6,-1.2,1);box(42.2,2.4,-5.4,1,1.2,6,{look:'arm'});plank([53.6,1.2,0],[62.8,4.8,0],1.8,{look:'ruler',th:.3});
  return[[8.5,0],[15,-3],[22.4,0,1],[29.7,0,1],[42,3.6],[50.1,0,1],[56,0],[68,0]]},
()=>{plank([4.8,0,0],[24,2,0],5,{look:'beam'});plank([27.6,2.4,0],[59.4,5.6,0],4.4,{look:'beam'});for(const x of[18,34,48])box(x,x*.1+2.6,-1.9,4,3.4,.7,{look:'crate'});winds.push({sec:9,x0:8,x1:61,a:15,on:1.7,off:3,cover:[18,34,48]});
  return[[18,-.6,4],[23.4,0,1],[34,-.6,4],[48,-.6,4],[58.8,0,1],[68,0]]},
()=>{[[12.8,1,1.3],[28.6,2.8,-1.55],[44.4,4.6,1.8]].forEach(([x,y,w],i)=>{cyl(x,y-.8,0,5.4,.8,{look:'drum',color:i});cyl(x,y,0,.7,1.8,{look:'peg'});put({shape:'box',h:[5.1,.28,.28],look:'sweep',mat:'metal',knock:1,anim:t=>({p:[x,y+.7,0],q:qAxis(0,1,0,w*t)})})});
  plank([4.6,0,0],[7.8,.95,0],3,{look:'beam'});plank([18,1,0],[23.4,2.75,0],1.8,{look:'beam'});plank([33.8,2.8,0],[39.2,4.55,0],1.8,{look:'beam'});plank([49.6,4.6,0],[58.8,6.2,0],1.5,{look:'beam'});
  return[[8.8,0],[12.8,-3.2],[17.4,0],[24.8,0],[28.6,3.2],[33.2,0],[40.4,0],[44.4,-3.2],[49,0],[58.2,0,1],[68,0]]},
()=>{const gut=(x0,y0,x1,y1,rails)=>{plank([x0,y0,0],[x1,y1,0],1.4,{look:'gutter',mat:'metal',th:.3});for(const s of rails)plank([x0,y0+.4,s],[x1,y1+.4,s],.3,{look:'gutter',mat:'metal',th:.5})};
  gut(4.8,0,18,1.8,[-1,1]);gut(22.4,2.2,32,3.4,[1]);gut(36.4,3.8,46,5,[]);gut(50.4,5.4,59,6.4,[]);return[[17.4,0,1],[31.4,0,1],[45.4,0,1],[58.4,0,1],[68,0]]}
];
const world=makeWorld(NAMES,RISE,build),{colliders,winds,paths,origin,toWorld,local,TOP}=world,maps=[{name:'Messy house',about:'The original climb.',world}];

// sphere against one collider: null, or how to push it out
function hit(p,r,c,A){
  const d0=sub(p,A.p);if(dot(d0,d0)>(c.rad+r)**2)return null;const l=rot(inv(A.q),d0),h=c.h;let near;
  if(c.shape==='box')near=[cl(l[0],-h[0],h[0]),cl(l[1],-h[1],h[1]),cl(l[2],-h[2],h[2])];else{const q=Math.hypot(l[0],l[2]),k=q>h[0]?h[0]/q:1;near=[l[0]*k,cl(l[1],-h[1],h[1]),l[2]*k]}
  let n=sub(l,near),d=len(n);if(d>=r)return null;if(d<1e-6){n=[0,l[1]>=0?1:-1,0];d=-(h[1]-Math.abs(l[1]))}else n=mul(n,1/d);
  return{n:rot(A.q,n),d:r-d,near}}

// Everything that changes lives in S as plain data, so a snapshot of it can be sent, loaded and replayed.
function create(opt={}){
  const map=maps[opt.map]?opt.map:0,world=maps[map].world,{colliders,winds,origin,local,dyns,drafts}=world;
  const S={mode:opt.mode||'hard',t:0,clock:0,cp:opt.start||0,base:opt.start||0,cur:opt.start||0,best:opt.start||0,p:[[0,0,0],[0,0,0]],v:[[0,0,0],[0,0,0]],n:[],nv:[],len:LEN,g:[],both:0,pin:[0,0],top:[0,0,0],slip0:0,slip1:0,in:[blank(),blank()],jd:[0,0],jb:[0,0],gr:[0,0],off:[0,0],pop:0,snag:0,dead:0,done:false,falls:0,blame:[0,0],saves:[0,0],high:0,launch:0,need:0,k:dyns.map(d=>d.init),k0:dyns.map(d=>d.init),kv:dyns.map(()=>0),water:-9,climb:[0,0],aim:[null,null],think:[0,0]};
  const ev=[],emit=(k,o)=>ev.push({k,...o});
  place();
  function straight(){const[a,b]=S.p;S.n=[];S.nv=[];for(let k=1;k<=NODES;k++){S.n.push(add(a,mul(sub(b,a),k/(NODES+1))));S.nv.push([0,0,0])}S.g=S.n.map(p=>p.slice());S.both=0;S.pin=[0,0]}
  function place(){const t=S.cp*Math.PI/2,s=[-Math.sin(t),0,Math.cos(t)],o=add(origin(S.cp),[0,R+.3,0]);S.p=[add(o,mul(s,-1.6)),add(o,mul(s,1.6))];S.v=[[0,0,0],[0,0,0]];S.gr=[0,0];S.len=LEN;S.dead=0;S.launch=0;S.climb=[0,0];S.high=o[1];S.cur=S.cp;dyns.forEach((d,i)=>{S.k[i]=S.k0[i]=d.init;S.kv[i]=0});S.water=o[1]-9;straight()}
  const reset=i=>{if(S.dead||S.done)return;S.falls++;S.blame[i]++;emit('giveup',{i});if(S.mode==='flood'){S.cp=S.best=S.base;S.clock=0}place();emit('spawn',{})};
  function step(dt){
    S.t+=dt;if(S.done)return;S.clock+=dt;
    if(S.dead>0){if((S.dead-=dt)<=0){place();if(S.mode==='flood')S.clock=0;emit('spawn',{})}return}
    const mid=mul(add(S.p[0],S.p[1]),.5),near=[],T=freshTouch(),prev={k:S.k0};
    for(const c of colliders){if(c.on&&!c.on(S.t))continue;const m=c.at?14:0,d=sub(mid,c.p);if(dot(d,d)<(c.rad+7+m)**2){const A=pose(c,S.t,S);near.push({c,A,B:c.at?pose(c,S.t-dt,prev):A})}}
    const pads=[-1,-1],lp=[null,null],hold=[0,0];
    S.need-=dt;
    for(let i=0;i<2;i++){
      const I=S.in[i],p=S.p[i],v=S.v[i],o=1-i;S.gr[i]-=dt;S.off[i]+=dt;S.jb[i]-=dt;
      if(I.j>S.jd[i]){S.jd[i]=I.j;S.jb[i]=.13}
      let x=cl(+I.x||0,-1,1),z=cl(+I.z||0,-1,1);const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}
      const ground=S.gr[i]>0;hold[i]=I.g&&ground?1:0;
      if(l>0&&!hold[i]){const along=v[0]*x+v[2]*z,a=(ground?(S['slip'+i]?4.2:ROLL*(along<0?1:Math.min(1,.45+along*.18))):14)*Math.max(0,1-Math.max(0,along)/VMAX);v[0]+=x*a*dt;v[2]+=z*a*dt}
      if(S.jb[i]>0&&ground){v[1]=Math.max(JUMP,v[1]);S.gr[i]=0;S.jb[i]=0;hold[i]=0;emit('jump',{i})}
      const up=climb(i,near,dt);
      for(const w of winds){const l=local(w.sec,p),a=windAt(w,S.t);if(a&&l[0]>w.x0&&l[0]<w.x1&&l[1]>l[0]*.1-1&&l[1]<l[0]*.1+7&&Math.abs(l[2])<8&&!(l[2]<.5&&w.cover.some(x=>Math.abs(l[0]-x)<2.4))){const d=rot(qAxis(0,1,0,-w.sec*Math.PI/2),[0,0,1]),k=a*(hold[i]?.25:1)*dt;v[0]+=d[0]*k;v[2]+=d[2]*k}}
      if(!up)v[1]-=G*dt;if(drafts.length&&!up)lift(drafts,local,p,v,dt);const sp=len(v);if(sp>32)for(let k=0;k<3;k++)v[k]*=32/sp;
      for(let k=0;k<3;k++)p[k]+=v[k]*dt;
      for(const{c,A,B}of near){const H=hit(p,R,c,A);if(!H)continue;const n=H.n;for(let k=0;k<3;k++)p[k]+=n[k]*H.d;
        let sv=[0,0,0];if(c.at){sv=mul(sub(add(A.p,rot(A.q,H.near)),add(B.p,rot(B.q,H.near))),1/dt);if(len(sv)>40)sv=[0,0,0]}if(c.belt)sv=add(sv,rot(A.q,c.belt));
        let rv=sub(v,sv);const vn=dot(rv,n);
        if(vn<0){const e=vn<-3?(c.knock?.45:.22):0;rv=sub(rv,mul(n,vn*(1+e)));if(vn<-5)emit('bump',{f:Math.min(1,-vn/20)})}
        if(n[1]>.45&&vn<2){S.gr[i]=.1;S.off[i]=0;S['slip'+i]=c.mat==='butter'?1:0;const slip=c.mat==='butter',g=GRIP[c.mat]||.5,mu=I.g?(slip?.25:16):slip?.01:l>0?g*.4:g+1.3,k=Math.exp(-mu*dt),nn=dot(rv,n),tan=sub(rv,mul(n,nn));rv=add(mul(tan,k),mul(n,nn));
          if(c.pad!==undefined&&n[1]>.7)pads[i]=c.pad;if(c.launch&&n[1]>.7)lp[i]=c;touch(T,c,H.near);if(c.bounce&&n[1]>.7){rv[1]=c.bounce*(I.c?1.12:1);S.gr[i]=0;emit('boing',{i})}}
        const nv=add(rv,sv);v[0]=nv[0];v[1]=nv[1];v[2]=nv[2]}
      const m=ROOM-R;for(const k of[0,2]){if(p[k]>m){p[k]=m;v[k]=-Math.abs(v[k])*.4}if(p[k]<-m){p[k]=-m;v[k]=Math.abs(v[k])*.4}}
    }
    // the two balls bump each other
    {const d=sub(S.p[1],S.p[0]),l=len(d)||1e-6;if(l<2*R){const n=mul(d,1/l),w0=hold[0]?.1:1,w1=hold[1]?.1:1,q=(2*R-l)/(w0+w1);for(let k=0;k<3;k++){S.p[0][k]-=n[k]*q*w0;S.p[1][k]+=n[k]*q*w1}const vn=dot(sub(S.v[1],S.v[0]),n);if(vn<0){const j=-vn*1.4/(w0+w1);for(let k=0;k<3;k++){S.v[0][k]-=n[k]*j*w0;S.v[1][k]+=n[k]*j*w1}if(vn<-4)emit('clack',{})}}}
    {const w=S.climb[0]&&S.aim[0]?.[2]||S.climb[1]&&S.aim[1]?.[2]?LEN+2.4:LEN;S.len+=cl(w-S.len,-4*dt,6*dt)} // a little slack to get out from under a ledge
    chain(dt,near,hold);stepDyns(S,dyns,T,emit,dt);if(S.mode==='flood'&&flood(S,origin,emit,dt))return;
    // toaster: it takes the weight of both
    if(lp[0]&&lp[1]){if(!S.launch)emit('arm',{});S.launch+=dt;if(S.launch>.7){for(let i=0;i<2;i++){const c=lp[i],d=rot(qAxis(0,1,0,-c.sec*Math.PI/2),[1,0,0]),sp=(c.launch[0]-local(c.sec,S.p[i])[0])/1.45;S.v[i]=[d[0]*sp,c.launch[1],d[2]*sp];S.gr[i]=0}for(const n of S.nv){n[0]=S.v[0][0];n[1]=S.v[0][1];n[2]=S.v[0][2]}S.launch=0;emit('launch',{})}}else{S.launch=0;if((lp[0]||lp[1])&&S.need<=0){S.need=6;emit('need',{})}}
    // cushions count once both of you are on one
    if(pads[0]>=0&&pads[0]===pads[1]){const n=pads[0];S.cur=n;if(n>S.best){S.best=n;const saved=saves(S.mode,n);if(saved)S.cp=n;emit('check',{n,saved});if(n===12){S.done=true;emit('win',{});return}}}
    // falls
    const top=Math.max(S.p[0][1],S.p[1][1]),oy=origin(S.cp)[1],first=S.off[0]>S.off[1]?0:1;
    if(S.gr[0]>0||S.gr[1]>0){const y=S.gr[0]>0&&S.gr[1]>0?Math.max(S.p[0][1],S.p[1][1]):S.gr[0]>0?S.p[0][1]:S.p[1][1];if(S.high-y>4&&S.gr[0]>0&&S.gr[1]>0){S.falls++;const b=S.fell??first;S.blame[b]++;emit('fall',{i:b,d:Math.round(S.high-y)});S.high=y;if(!loose(S)&&y<oy+1.5)S.dead=1}else if(y>S.high||S.high-y<1.5)S.high=y;if(S.gr[0]>0&&S.gr[1]>0)S.fell=null}
    for(let i=0;i<2;i++)if(S.climb[i]&&S.gr[i]>0){S.climb[i]=0;S.v[i][0]*=.15;S.v[i][2]*=.15;S.saves[1-i]++;emit('save',{i:1-i})}
    if(S.fell==null&&S.gr[0]<0&&S.gr[1]<0&&Math.max(S.off[0],S.off[1])>.9)S.fell=first;
    if(!loose(S)&&top<oy-4){S.falls++;const b=S.fell??first;S.blame[b]++;S.dead=.7;S.fell=null;emit('fall',{i:b,d:Math.round(Math.max(0,S.high-top))})}
  }
  // Climbing: while a hanging player holds jump they are carried along one smooth path, out from under the ledge,
  // up, and down onto a free spot beside their partner. Letting go drops them back onto the chain.
  function climb(i,near,dt){
    const o=1-i,p=S.p[i],v=S.v[i],two=S.gr[o]<=0&&(S.both||S.climb[i]>0&&S.pin[o]>0),P=two?[S.top[0],S.top[1]+R-.16,S.top[2]]:S.p[o],dy=P[1]-p[1];
    if(!S.in[i].c||S.gr[i]>0||S.gr[o]<=0&&!two&&!(S.climb[i]&&S.pin[o]>0)||two&&S.climb[o]||S.climb[i]&&dy<-3){S.climb[i]=0;return false}
    if(!S.climb[i]){if(S.off[i]<.12||dy<(two?.4:1)||v[1]>2||!two&&len(sub(P,p))<LEN*.72&&dy<2.2)return false;S.climb[i]=.001;S.think[i]=0;emit('grab',{i})}
    S.climb[i]+=dt;
    const free=(x,y,z,r)=>!near.some(({c,A})=>hit([x,y,z],r,c,A)),clear=(x,z,y0,y1)=>{for(let y=y0;y<y1;y+=.9)if(!free(x,y,z,R*.9))return false;return free(x,y1,z,R*.9)};
    // on a slope the spot next to the partner is higher or lower than they are
    const floor=(x,z,k=0)=>!free(x,P[1]-R+.1+k,z,k?.12:.3)&&free(x,P[1]+.6+k,z,R*.88);let lift=P[1]+.6+(S.climb[i]>dt*1.5&&S.aim[i]?S.aim[i][5]||0:0);
    if((S.think[i]-=dt)<=0){S.think[i]=.12;
      // where to stand: the nearest free ground around the partner
      let best=two&&floor(P[0],P[2])?[P[0],P[2]]:null,hi=0;for(const L of[0,.35,-.35,.7,-.7,1.05,-1.05]){if(best)break;let bd=1e9;for(let k=0;k<16;k++){const a=k*Math.PI/8,x=P[0]+Math.cos(a)*(2*R+.15),z=P[2]+Math.sin(a)*(2*R+.15);if(!floor(x,z,L))continue;const d=Math.hypot(x-p[0],z-p[2]);if(d<bd){bd=d;best=[x,z];hi=Math.max(0,L)}}}
      const spot=best||[P[0],P[2]];lift=P[1]+.6+hi;
      // what to climb through: straight up if that is open, else the nearest open column
      let col=null;if(p[1]<lift-.25&&!clear(p[0],p[2],p[1]+.3,lift)){let cd=1e9;for(let r=.5;r<=4.6&&!col;r+=.45){for(let k=0;k<16;k++){const a=k*Math.PI/8,x=p[0]+Math.cos(a)*r,z=p[2]+Math.sin(a)*r,d=Math.hypot(x-spot[0],z-spot[1]);if(d<cd&&clear(x,z,p[1],lift)){cd=d;col=[x,z]}}}}
      S.aim[i]=[...spot,col?1:0,...(col||[0,0]),hi]}
    const A=S.aim[i],under=A[2],speed=CLIMB*Math.min(1,.45+S.climb[i]*2.2);let t;
    if(under){const x=A[3]-p[0],z=A[4]-p[2],h=Math.hypot(x,z)||1;t=[x/h*speed,Math.min(2.5,dy),z/h*speed]}
    else{const x=A[0]-p[0],z=A[1]-p[2],h=Math.hypot(x,z)||1,rise=lift-p[1],over=cl(1.35-rise*1.3,0,1),s=speed*over*Math.min(1,h*1.6);t=[x/h*s,h<.5?-4:cl(rise*7,-3,speed),z/h*s]}
    const k=1-Math.exp(-15*dt);for(let j=0;j<3;j++)v[j]+=(t[j]-v[j])*k;return true}
  // The chain runs over edges instead of through them. Its links never tug a ball by snagging: a ball only feels it when
  // the straight line, or the way over an edge it hangs from, uses up the whole length. It tightens over the last bit, so no hard jerk.
  function chain(dt,near,hold){
    const N=NODES,w=[hold[0]?(S.slip0?.45:.02):1,hold[1]?(S.slip1?.45:.02):1],L=S.len/(N+1),old=[S.p[0].slice(),...S.n.map(p=>p.slice()),S.p[1].slice()];
    // a tight string between the two, that remembers which side of everything it went past. It says what really holds you
    if(len(sub(S.g[0],S.p[0]))>3||len(sub(S.g[N-1],S.p[1]))>3)S.g=S.n.map((_,k)=>add(S.p[0],mul(sub(S.p[1],S.p[0]),(k+1)/(N+1))));
    const gs=S.g,at=k=>k<0?S.p[0]:k>=N?S.p[1]:gs[k];let wrap=0,tl=0,top=null;
    const mid=mul(add(S.p[0],S.p[1]),.5),close=near.filter(({c,A})=>{const e=sub(mid,A.p);return dot(e,e)<(c.rad+4.4)**2});
    for(let it=0;it<6;it++)for(let q=0;q<N;q++){const k=it&1?N-1-q:q,a=at(k-1),b=at(k+1),p=gs[k],e=sub(mul(add(a,b),.5),p),el=len(e),f=el>.12?.12/el:1;for(let j=0;j<3;j++)p[j]+=e[j]*f;
      for(const{c,A}of close){const H=hit(p,.16,c,A);if(H){for(let j=0;j<3;j++)p[j]+=H.n[j]*H.d;if(it===5)wrap++}}}
    for(let k=0;k<=N;k++)tl+=len(sub(at(k),at(k-1)));for(const p of gs)if(!top||p[1]>top[1])top=p;
    let d=sub(S.p[1],S.p[0]),m=len(d)||1e-6,dir=[mul(d,1/m),mul(d,-1/m)],used=m;
    const air=[0,1].map(i=>S.gr[i]<=0&&S.off[i]>.12),over=wrap>0&&tl>m*1.02&&(air[0]||air[1]);
    if(over){used=tl;dir=[sub(gs[0],S.p[0]),sub(gs[N-1],S.p[1])].map((v,b)=>{const l=len(v);return l>.02?mul(v,1/l):dir[b]})}
    // one on each side of something: the chain lies over it and you hold each other up
    S.both=over&&air[0]&&air[1]&&top[1]>S.p[0][1]+.25&&top[1]>S.p[1][1]+.25?1:0;if(S.both)S.top=top.slice();
    if(S.both&&!S.climb[0]&&!S.climb[1]){const s=(dot(S.v[0],dir[0])-dot(S.v[1],dir[1]))/2*(1-Math.exp(-9*dt));for(let q=0;q<3;q++){S.v[0][q]-=dir[0][q]*s;S.v[1][q]+=dir[1][q]*s}
      // and iron does not slide along an edge
      const h=Math.hypot(d[0],d[2])||1,ex=-d[2]/h,ez=d[0]/h,f=1-Math.exp(-12*dt);for(const v of S.v){const a=(v[0]*ex+v[2]*ez)*f;v[0]-=ex*a;v[2]-=ez*a}
      // the swinging dies down unless you keep it going
      for(let b=0;b<2;b++)if(!S.in[b].x&&!S.in[b].z){const q=Math.exp(-1.6*dt);S.v[b][0]*=q;S.v[b][2]*=q}}
    // while one climbs over, the chain is stuck fast on the edge and the other just hangs there
    for(let b=0;b<2;b++){if(S.climb[1-b]&&S.both)S.pin[b]=1.8;S.pin[b]-=dt;if(S.pin[b]>0&&air[b]&&!S.climb[b]&&S.p[1-b][1]>S.p[b][1]+.5){const f=Math.exp(-5*dt);S.v[b][0]*=f;S.v[b][2]*=f;const a=dot(S.v[b],dir[b]);if(a<0)for(let q=0;q<3;q++)S.v[b][q]-=dir[b][q]*a;w[1-b]=.02}}
    const W=w[0]+w[1];
    {const t=cl((used-S.len*.93)/(S.len*.07),0,1);if(t>0){const rel=-(dot(S.v[0],dir[0])+dot(S.v[1],dir[1]));if(rel>0){const k=(used>=S.len?1:1-Math.exp(-34*t*t*dt))*rel/W;for(let b=0;b<2;b++)for(let q=0;q<3;q++)S.v[b][q]+=dir[b][q]*k*w[b]}}
      if(used>S.len){const q=Math.min(used-S.len,.12)*(over?.35:1)/W;for(let b=0;b<2;b++)for(let k=0;k<3;k++)S.p[b][k]+=dir[b][k]*q*w[b]}}
    S.lost=tl>S.len*1.4?(S.lost||0)+dt:0;if(S.lost>1){straight();S.lost=0;emit('unsnag',{});return}
    // the links themselves
    const P=[S.p[0],...S.n,S.p[1]],drag=Math.exp(-.5*dt);
    for(let i=0;i<N;i++){const v=S.nv[i],p=S.n[i];v[1]-=G*dt;for(let k=0;k<3;k++){v[k]*=drag;p[k]+=v[k]*dt}}
    const pull=(a,b)=>{const d=sub(P[b],P[a]),m=len(d),wa=a?1:0,wb=b<=N?1:0;if(m<=L||!(wa+wb))return;const q=(m-L)/m/(wa+wb);for(let k=0;k<3;k++){P[a][k]+=d[k]*q*wa;P[b][k]-=d[k]*q*wb}};
    for(let it=0;it<18;it++){
      if(it&1)for(let i=0;i<=N;i++)pull(i,i+1);else for(let i=N;i>=0;i--)pull(i,i+1);
      if(it%4===3||it===17)for(let i=1;i<=N;i++)for(const{c,A}of near){const H=hit(P[i],.16,c,A);if(!H)continue;for(let k=0;k<3;k++)P[i][k]+=H.n[k]*H.d;
        if(it===17){const u=sub(P[i],old[i]),un=dot(u,H.n);for(let k=0;k<3;k++)P[i][k]-=(u[k]-H.n[k]*un)*.12}}} // iron on wood: it drags
    let worst=0;for(let i=0;i<=N;i++)worst=Math.max(worst,len(sub(P[i+1],P[i]))/L);
    for(let i=0;i<N;i++){const v=mul(sub(P[i+1],old[i+1]),1/dt),m=len(v),q=m>24?24/m:1;S.nv[i]=mul(v,q)}
    // hopelessly snagged: ease it free instead of snapping it straight
    S.snag=worst>1.9?S.snag+dt:Math.max(0,S.snag-dt*2);if(S.snag>.6){straight();S.snag=0;emit('unsnag',{})}
  }
  let acc=0;const advance=dt=>{acc+=Math.min(dt,.25);while(acc>=1/120){acc-=1/120;step(1/120)}};
  const api={S,ev,world,step,advance,reset,place,load:o=>{for(const k in o)S[k]=o[k]},save:()=>JSON.parse(JSON.stringify(S,(k,v)=>typeof v==='number'?Math.round(v*1e4)/1e4:v))};
  return api}
// rising water: it starts under the floor and never stops. No saves. Touch it and the whole run is lost.
const FLOOD=.06;
// in these modes a fall is not the end: you land wherever you land
const loose=S=>S.mode==='mercy'||S.mode==='flood';
function flood(S,origin,emit,dt){const lag=Math.min(S.p[0][1],S.p[1][1])-S.water;S.water+=FLOOD*(lag>16?2.4:1)*dt;if(lag<R-.1){const b=S.p[0][1]<S.p[1][1]?0:1;S.falls++;S.blame[b]++;S.dead=3.2;S.fell=null;emit('drown',{i:b,n:S.cur,t:Math.floor(S.clock)});S.cp=S.best=S.base;return true}return false}
const saves=(mode,n)=>mode==='easy'||mode==='hard'&&n%3===0;
const blank=()=>({x:0,z:0,g:0,c:0,j:0});
root.Sim={vec:{add,sub,mul,dot,len,cl,qAxis,qMul,rot,inv},makeWorld,hit,world,maps,stepDyns,freshTouch,touch,lift,flood,loose,saves,curve,beside,smooth,shuttle,kk,G,R,ROOM,CORNER,TOP,NAMES,RISE,LEN,NODES,blank,colliders,winds,paths,origin,toWorld,local,pose,windAt,create};
})(typeof window!=='undefined'?window:globalThis);

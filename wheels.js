// Wheel mode: one cart, two wheels, one player per wheel. Forward, backward, brake. No jump, no steering.
// Same shape as sim.js (create, colliders, paths...), so the game can run either one.
(function(root){
'use strict';
const Sim=root.Sim,{add,sub,mul,dot,len,cl,qAxis,qMul,rot,inv}=Sim.vec,{G,ROOM,hit,makeWorld,pose,windAt}=Sim;
const WR=1,TUBE=.3,AX=2.3,VM=7,HUB=.22;
// how well a tyre holds on each surface
const MU={wood:1.5,book:1.5,butter:.2,metal:1,move:1.8,disc:1.8,floor:1.3,soft:1.8,knock:.3};
const NAMES=['Two rulers','Hairpin shelves','Checkout belts','Butter slalom','Seesaws','Swinging hammers','Lifts and ferries','Two buttons','Turntables','Sweepers','Crumbling biscuits','The big jump'];
const RISE=[5,5,4,3,4,5,10,4,3.5,4,4.5,8];
const smooth=x=>{x=cl(x,0,1);return x*x*(3-2*x)};
// goes from 0 to 1 and back, waiting at both ends
const shuttle=(t,move,wait)=>{const T=2*(move+wait),u=((t%T)+T)%T;return u<wait?0:u<wait+move?smooth((u-wait)/move):u<2*wait+move?1:1-smooth((u-2*wait-move)/move)};
const kk=(S,i)=>S&&S.k?S.k[i]:0;

/* Waypoints for the test bot: [x, z, speed, wait(S,t)]. The bot brakes while wait returns true. */
const world=makeWorld(NAMES,RISE,({put,box,cyl,plank,flat,dyns})=>{
  const A=AX/2;
  // a road through points, with a square landing at each corner to pivot on
  const road=(pts,w,pad,o={})=>pts.forEach((p,i)=>{if(i&&i<pts.length-1)box(p[0],p[1],p[2],pad,.8,pad,{look:'shelf',...o});if(i){const q=pts[i-1],d=sub(p,q),L=Math.hypot(d[0],d[2]),e=pad/2-.02,a=add(q,mul([d[0]/L,0,d[2]/L],i>1?e:0)),b=sub(p,mul([d[0]/L,0,d[2]/L],i<pts.length-1?e:0));plank([a[0],q[1],a[2]],[b[0],p[1],b[2]],w,{look:'shelf',...o})}});
  const belt=(x0,x1,y0,y1,z,w,v,o={})=>plank([x0,y0,z],[x1,y1,z],w,{look:'belt',th:.6,belt:v,...o});
  const seesaw=(x,y,z,half,w,o={})=>{const i=dyns.length,m=o.max||.24;dyns.push({kind:'seesaw',init:m,max:m,half});cyl(x,y-3.1,z,.5,2.3,{look:'peg'});return put({shape:'box',h:[half,.25,w/2],look:'seesaw',dyn:i,mat:'wood',anim:(t,S)=>{const a=S&&S.k?S.k[i]:m;return{p:[x+.25*Math.sin(a),y-.25*Math.cos(a),z],q:qAxis(0,0,1,a)}}})};
  const biscuit=(x,y,z,lx,lz)=>{const i=dyns.length;dyns.push({kind:'biscuit',init:0});put({shape:'box',h:[lx/2,.3,lz/2],look:'biscuit',dyn:i,mat:'book',anim:(t,S)=>{const k=kk(S,i),f=Math.max(0,k-.95);return{p:[x,y-.3-14*f*f,z],q:ID}}})};
  const ID=[0,0,0,1];
  // two plates, one for each wheel; both down at once raises the bridge for a while
  const bridge=(plates,x0,x1,y0,y1,z,w,hold)=>{const i=dyns.length;dyns.push({kind:'bridge',init:0,hold});plates.forEach(([x,y,zz],n)=>box(x,y+.12,zz,1.5,.14,1.5,{look:'plate',plate:[i,n],color:n}));
    const L=x1-x0,a=Math.atan2(y1-y0,L);put({shape:'box',h:[Math.hypot(L,y1-y0)/2,.25,w/2],look:'bridge',mat:'metal',bridge:i,anim:(t,S)=>{const k=kk(S,i),up=smooth(k*4);return{p:[(x0+x1)/2,(y0+y1)/2-.25-(1-up)*7,z],q:qAxis(0,0,1,a)}}});return i};
  const hammer=(x,y,sp,ph,o={})=>{const L=9,a=t=>.95*Math.sin(t*sp+ph);put({shape:'box',h:[1,1.05,1.5],look:'hammer',mat:'knock',knock:1,anim:t=>{const b=a(t);return{p:[x,y+1.35+L-L*Math.cos(b),L*Math.sin(b)],q:qAxis(1,0,0,-b)}}});return t=>L*Math.sin(a(t))};
  return[
  ()=>{ // each wheel gets its own ruler
    plank([4.8,0,0],[15,1,0],5,{look:'board'});for(const s of[-A,A])plank([15,1,s],[28,1.8,s],1,{look:'ruler',th:.3});flat(28,34.4,1.8,.8,6.6,{look:'board'});
    for(const s of[-A,A])plank([34.4,1.8,1.6+s],[48,2.8,1.6+s],.8,{look:'ruler',th:.3});flat(48,54,2.8,.8,6.6,{look:'board'});plank([54,2.8,0],[63.2,5,0],3.4,{look:'board'});
    return[[14,0],[29.5,0,4],[31,.6,3],[33.4,1.6,3],[49.5,1.6,4],[51.5,.8,3],[54,0,3],[68,0]]},
  ()=>{ // turn on the spot, again and again, with nothing at the edges
    const p=[[4.8,0,0],[15,.6,0],[15,1.2,10],[27,1.9,10],[27,2.7,-3],[40,3.4,-3],[40,4.2,8],[53,4.6,8],[53,5,0],[63.2,5,0]];road(p,3.5,5);
    return[...p.slice(1,-1).map(q=>[q[0],q[2],5]),[68,0]]},
  ()=>{ // belts that pull the two wheels different ways
    flat(4.8,8,0,0,7,{look:'board'});belt(8,20,0,.6,-A,2.25,-3.4);belt(8,20,0,.6,A,2.25,2);flat(20,24,.6,0,6,{look:'board'});
    belt(24,36,.6,1.4,0,8,[0,0,3.2]);flat(36,40,1.4,0,8,{look:'board'});belt(40,52,1.4,3,-A,2.25,3);belt(40,52,1.4,3,A,2.25,-4);flat(52,55.4,3,0,5,{look:'board'});belt(55.4,63,3,4,0,3.6,-4.6);
    return[[7,0],[21.5,0,6],[23.5,-1.6,3],[37.5,0,6],[39.5,0,3],[53.4,0,6],[68,0]]},
  ()=>{ // hardly any grip, and jars in the way
    plank([4.8,0,0],[33,1.2,0],10.5,{mat:'butter',look:'butter',th:.9});flat(33,37,1.2,0,7,{look:'board'});plank([37,1.2,0],[63.2,3,0],8.4,{mat:'butter',look:'butter',th:.9});
    [[11,-1.2],[17.5,2.4],[24,-2.2],[30,2.2],[43.5,1.9],[50,-1.9],[56.5,1.9]].forEach(([x,z],i)=>cyl(x,(x<33?(x-4.8)*.0426:1.2+(x-37)*.0687)-.15,z,.9,2.6,{look:'shaker',color:i}));
    return[[11,2.5,3.5],[17.5,-1.6,3.5],[24,2,3.5],[30,-1.6,3.5],[35,-1,3],[43.5,-1.5,3.5],[50,1.5,3.5],[56.5,-1.5,3.5],[62,0,3.5],[68,0]]},
  ()=>{ // they tip when you pass the middle
    plank([4.8,0,0],[9,.4,0],5,{look:'board'});seesaw(15.4,1.75,0,6,4.2);flat(21.6,25.4,.3,0,5,{look:'board'});plank([25.4,.3,0],[29,1.6,0],3.6,{look:'board'});seesaw(35.4,2.95,0,6,3.6);flat(41.6,45.4,1.5,0,5,{look:'board'});plank([45.4,1.5,0],[48,3,0],3.6,{look:'board'});seesaw(54.6,4.5,0,6.4,3.3,{max:.27});plank([61.2,2.75,0],[63.4,4,0],5,{look:'board'});
    return[[9,0,4],[14.8,0,3],[17.5,0,1.5],[23.5,0,3],[34.8,0,3],[37.5,0,1.5],[43.5,0,3],[54,0,3],[56.8,0,1.5],[62.4,0,3],[68,0]]},
  ()=>{ // brake between the blows
    plank([4.8,0,0],[34,2.4,0],4.2,{look:'beam'});flat(34,38.4,2.4,0,5,{look:'beam'});plank([38.4,2.4,0],[63.2,5,0],3.5,{look:'beam'});
    const w=[[12,1.5,0],[19,1.5,1.6],[27.5,1.9,.5],[44.5,1.7,2],[51,1.7,.4],[57.5,2.1,1.2]],pts=[];
    for(const[x,sp,ph]of w){const y=x<34?(x-4.8)*.0822:2.4+(x-38.4)*.105,z=hammer(x,y,sp,ph);const ok=t=>{for(let k=0;k<=.75;k+=.05)if(Math.abs(z(t+k))<3.7)return false;return true};pts.push([x-3,0,5,S=>!ok(S.t+.12)],[x+2.6,0,9])}
    return[...pts,[68,0]]},
  ()=>{ // ride up, across and up again
    const lift=(f,o={})=>put({shape:'box',h:[2.6,.3,2.6],look:'lift',mat:'move',anim:t=>{const p=f(t);return{p:[p[0],p[1]-.3,p[2]],q:ID}},...o});
    plank([4.8,0,0],[11,.4,0],5,{look:'shelf'});const a=t=>shuttle(t,2.6,2.2);lift(t=>[13.8,.4+a(t)*4.2,0]);flat(16.6,24,4.6,0,4.6,{look:'shelf'});
    const b=t=>shuttle(t+1,3.4,2);lift(t=>[26.8+b(t)*13,4.6,b(t)*4]);flat(42.6,48,4.6,3,6.6,{look:'shelf'});const c=t=>shuttle(t+2,3.2,2.1);lift(t=>[50.8,4.6+c(t)*5.4,1.6]);plank([53.6,10,1.6],[63.4,10,0],3.6,{look:'shelf'});
    const T=(f,v)=>S=>Math.abs(f(S.t)-v)>.002||Math.abs(f(S.t+1.15)-v)>.002,end=(f,v)=>S=>Math.abs(f(S.t)-v)>.002;
    return[[9.4,0,4,T(a,0)],[13.8,0,5,end(a,1)],[22,0,4,T(b,0)],[26.8,0,5,end(b,1)],[44.6,4,4],[46.4,1.6,3,T(c,0)],[50.8,1.6,5,end(c,1)],[56,1.2,4],[68,0]]},
  ()=>{ // park at an angle so that both wheels press at once, then hurry
    flat(4.8,14,0,0,7,{look:'board'});const s=A*Math.SQRT1_2;const b1=bridge([[10-s,0,.6-s],[10+s,0,.6+s]].map(p=>[p[0],p[1],p[2]]),14,26,0,1,0,3.6,7);
    flat(26,36,1,1,8,{look:'board'});const b2=bridge([[31,1,3.4-A],[31,1,3.4+A]].map(p=>[p[0],p[1],p[2]]),36,49,1,2.5,-1.4,3.2,6.5);flat(49,58.4,2.5,0,5,{look:'board',th:.8});
    const b3=bridge([[54-A,2.5,0],[54+A,2.5,0]],0,0,-40,-40,0,1,99);
    // the last door only opens for a cart standing sideways
    put({shape:'box',h:[.25,1.5,2.6],look:'door',mat:'metal',door:b3,anim:(t,S)=>({p:[57.3,2.5+1.5-3.4*smooth(kk(S,b3)*4),0],q:ID})});plank([58.4,2.5,0],[63.4,4,0],5,{look:'board'});
    return[[9.3,1.3,2.5],['press',b1,[10-s,.6-s],[10+s,.6+s]],[13.3,0,4],[27,0,7],[30.6,3.2,3],['press',b2,[31,3.4-A],[31,3.4+A]],[34.6,-1.2,5],[50.5,-1.2,7],[54,0,3],['press',b3,[54-A,0],[54+A,0]],[68,0,6]]},
  ()=>{ // the floor turns, so you turn
    const disc=(x,y,z,r,w,k)=>put({shape:'cyl',h:[r,.3,r],look:'record',color:k,mat:'disc',anim:t=>({p:[x,y-.3,z],q:qAxis(0,1,0,w*t)})});
    disc(13.2,.12,0,8.2,-.5,0);cyl(13.2,.12,0,.5,1.4,{look:'peg'});flat(21.45,25,.14,1.6,6,{look:'board'});plank([25,.14,1.6],[28,1.4,1.6],4.4,{look:'board'});disc(35,1.45,0,7.4,.65,1);cyl(35,1.45,0,.5,1.4,{look:'peg'});flat(42.45,46,1.47,-1.5,5.6,{look:'board'});plank([46,1.47,-1.5],[49.1,3.2,-1.5],4.2,{look:'board'});disc(55.4,3.25,0,6.4,-.62,2);cyl(55.4,3.25,0,.5,1.4,{look:'peg'});plank([61.9,3.24,0],[63.1,3.5,0],9,{look:'board'});
    return[[6.5,0,5],[9.5,-2.4,5],[13.2,-3.6,5],[17.4,-2,5],[20,.4,5],[23.4,1.6,5],[27,1.6,4],[31,2,5],[35,3.6,5],[39.4,1.6,5],[41.2,-.6,5],[44.4,-1.5,5],[47.6,-1.5,4],[51.6,-1.8,5],[55.6,-3,5],[59.4,-2,5],[63,.6,6],[68,0]]},
  ()=>{ // follow the arm round, never let it catch you
    const pts=[];[[13.4,.6,.85],[32,1.9,-.95],[50.6,3.2,1.05]].forEach(([x,y,w],i)=>{const r=6.6;cyl(x,y-.8,0,r,.8,{look:'drum',color:i});cyl(x,y,0,.8,1.9,{look:'peg'});put({shape:'box',h:[r-.3,.35,.3],look:'sweep',mat:'knock',knock:1,anim:t=>({p:[x,y+.75,0],q:qAxis(0,1,0,w*t)})});
      // arm angle seen from the entrance side; wait until it has just swept past
      const side=w>0?1:-1,ready=S=>{const a=(((w*S.t)%Math.PI)+Math.PI)%Math.PI,d=side>0?a:Math.PI-a;return!(d>.62&&d<.8)};pts.push([x-r-.9,0,3.5,ready],[x-2.4,side*3.1,8],[x+2.4,side*3.1,8],[x+r+1.4,0,8])});
    plank([4.6,0,0],[6.9,.6,0],4.4,{look:'beam'});plank([20,.6,0],[25.5,1.9,0],3.6,{look:'beam'});plank([38.6,1.9,0],[44.1,3.2,0],3.6,{look:'beam'});plank([57.2,3.2,0],[63.4,4,0],3.6,{look:'beam'});
    return[...pts,[68,0]]},
  ()=>{ // no stopping
    const run=(L)=>L.forEach(([x,y,z,lx=3.3,lz=4.2])=>biscuit(x,y,z,lx,lz)),y=x=>(x-5)*.078;
    flat(4.8,8,0,0,5,{look:'board'});const a=[[9.8,0],[13.2,0],[16.6,.7],[20,1.4],[23.4,2]];run(a.map(([x,z])=>[x,y(x)-.2,z]));flat(25.2,30,1.4,2,5.4,{look:'board'});
    const b=[[31.8,2],[35.2,1.4],[38.6,.6],[42,-.2],[45.4,-.8]];run(b.map(([x,z])=>[x,y(x)-.4,z]));flat(47.2,52,2.85,-1,5.4,{look:'board'});const c=[[53.7,-1],[57,-.5],[60.3,0]];run(c.map(([x,z])=>[x,3.1+(x-53.7)*.105,z,3.2,3.8]));plank([61.95,3.9,0],[63.6,4.5,0],5,{look:'board'});
    return[[7,0,4],...a.map(([x,z])=>[x,z,7]),[27.6,2,4],...b.map(([x,z])=>[x,z,7]),[49.6,-1,4],...c.map(([x,z])=>[x,z,7]),[68,0]]},
  ()=>{ // full speed, dead straight, then the thinnest rails of all
    flat(4.8,8,0,0,5,{look:'board'});belt(8,24,0,-1.2,0,5,9);plank([24,-1.2,0],[29,.7,0],5,{look:'ramp',belt:9});flat(35.5,48,.2,0,8,{look:'board'});
    for(const s of[-1,1]){const z=s*A;plank([48,.2,z],[53,1.9,z],.7,{look:'gutter',mat:'book',th:.3});plank([53,1.9,z],[58.6,4.2,z+1.2],.7,{look:'gutter',mat:'book',th:.3});plank([58.6,4.2,z+1.2],[63.4,8,z+1.2],.8,{look:'gutter',mat:'book',th:.3})}
    return[[7.4,0,2.5],[29,0,20],[38,0,20],[45,0,3],[52.6,0,3],[55.8,.5,3],[59,1.2,3],[64,1.2,4],[68,.6]]}
  ]});
const{colliders,winds,paths,dyns,origin,toWorld,local,TOP}=world;
for(const c of colliders)if(typeof c.belt==='number')c.belt=[c.belt,0,0];
// slower to the eye than it looks: only things near the cart are ever tested
const disc=(b,p,a)=>{let d=sub(b,p);d=sub(d,mul(a,dot(d,a)));const l=len(d),r=WR-TUBE;return l>r?add(p,mul(d,r/l)):add(p,d)};
// a wheel is a flat disc with a rounded tyre, so it touches exactly where it looks like it touches
function wheelHit(p,a,c,A){
  const d0=sub(p,A.p);if(dot(d0,d0)>(c.rad+WR)**2)return null;const qi=inv(A.q),h=c.h;let x=p,b,l;
  for(let k=0;k<7;k++){const u=rot(qi,sub(x,A.p));if(c.shape==='box')l=[cl(u[0],-h[0],h[0]),cl(u[1],-h[1],h[1]),cl(u[2],-h[2],h[2])];else{const q=Math.hypot(u[0],u[2]),m=q>h[0]?h[0]/q:1;l=[u[0]*m,cl(u[1],-h[1],h[1]),u[2]*m]}
    b=add(A.p,rot(A.q,l));x=disc(b,p,a)}
  let n=sub(x,b);const d=len(n);if(d>=TUBE)return null;if(d<1e-5){n=sub(p,b);const m=len(n);n=m>1e-5?mul(n,1/m):[0,1,0]}else n=mul(n,1/d);
  return{n,d:TUBE-d,near:l,b}}
const norm=(v,f)=>{const l=len(v);return l>1e-6?mul(v,1/l):f},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

function create(opt={}){
  const S={mode:opt.mode||'hard',t:0,clock:0,cp:opt.start||0,cur:opt.start||0,best:opt.start||0,p:[[0,0,0],[0,0,0]],v:[[0,0,0],[0,0,0]],n:[],nv:[],w:[0,0],in:[Sim.blank(),Sim.blank()],jd:[0,0],gr:[0,0],off:[0,0],k:dyns.map(d=>d.init),k0:dyns.map(d=>d.init),kv:dyns.map(()=>0),dead:0,done:false,falls:0,blame:[0,0],saves:[0,0],high:0,fell:null,edge:0};
  const ev=[],emit=(k,o)=>ev.push({k,...o});place();
  function place(){const t=S.cp*Math.PI/2,s=[-Math.sin(t),0,Math.cos(t)],f=[Math.cos(t),0,Math.sin(t)],o=add(origin(S.cp),[0,WR+.15,0]);S.p=[-1,1].map(k=>add(add(o,mul(s,k*AX/2)),mul(f,-2)));S.v=[[0,0,0],[0,0,0]];S.w=[0,0];S.gr=[0,0];S.dead=0;S.high=o[1];S.cur=S.cp;S.fell=null;dyns.forEach((d,i)=>{S.k[i]=S.k0[i]=d.init;S.kv[i]=0})}
  const reset=i=>{if(S.dead||S.done)return;S.falls++;S.blame[i]++;emit('giveup',{i});place();emit('spawn',{})};
  const surf=(c,A,B,l,dt)=>{let s=[0,0,0];if(c.at){s=mul(sub(add(A.p,rot(A.q,l)),add(B.p,rot(B.q,l))),1/dt);if(len(s)>40)s=[0,0,0]}if(c.belt)s=add(s,rot(A.q,c.belt));return s};
  function step(dt){
    S.t+=dt;if(S.done)return;S.clock+=dt;if(S.dead>0){if((S.dead-=dt)<=0){place();emit('spawn',{})}return}
    const mid=mul(add(S.p[0],S.p[1]),.5),near=[],prev={k:S.k0};
    for(const c of colliders){const m=c.at?12:0,d=sub(mid,c.p);if(dot(d,d)<(c.rad+4+m)**2){const A=pose(c,S.t,S);if(c.at){const e=sub(mid,A.p);if(dot(e,e)>(c.rad+4)**2)continue}near.push({c,A,B:c.at?pose(c,S.t-dt,prev):A})}}
    const pads=[-1,-1],plates={},load={},touched=new Set();
    let ax=norm(sub(S.p[1],S.p[0]),[0,0,1]);
    for(let i=0;i<2;i++){S.gr[i]-=dt;S.off[i]+=dt;const v=S.v[i];v[1]-=G*dt;const s=len(v);if(s>26)for(let k=0;k<3;k++)v[k]*=26/s;for(let k=0;k<3;k++)S.p[i][k]+=v[k]*dt}
    const hits=[];
    for(let it=0;it<3;it++){
      ax=norm(sub(S.p[1],S.p[0]),ax);
      for(let i=0;i<2;i++)for(const N of near){const H=wheelHit(S.p[i],ax,N.c,N.A);if(!H)continue;for(let k=0;k<3;k++)S.p[i][k]+=H.n[k]*H.d;if(it===0||!hits.some(h=>h.i===i&&h.N===N))hits.push({i,N,H})}
      // the axle and its hub are solid too, exactly as thick as they are drawn
      for(const f of[.25,.5,.75])for(const N of near){const q=add(mul(S.p[0],1-f),mul(S.p[1],f)),H=hit(q,f===.5?HUB:.12,N.c,N.A);if(!H)continue;const W=[1-f,f],m=W[0]**2+W[1]**2;for(let i=0;i<2;i++)for(let k=0;k<3;k++)S.p[i][k]+=H.n[k]*H.d*W[i]/m;if(it===0)hits.push({W,m,N,H})}
      const d=sub(S.p[1],S.p[0]),l=len(d)||1,e=(l-AX)/2/l;for(let k=0;k<3;k++){S.p[0][k]+=d[k]*e;S.p[1][k]-=d[k]*e}}
    ax=norm(sub(S.p[1],S.p[0]),ax);
    for(const h of hits)h.s=surf(h.N.c,h.N.A,h.N.B,h.H.near,dt);
    for(let it=0;it<3;it++){
      for(const h of hits){const n=h.H.n;if(h.W){const v=add(mul(S.v[0],h.W[0]),mul(S.v[1],h.W[1])),vn=dot(sub(v,h.s),n);if(vn<0)for(let i=0;i<2;i++)for(let k=0;k<3;k++)S.v[i][k]-=n[k]*vn*h.W[i]/h.m;continue}
        const v=S.v[h.i],vn=dot(sub(v,h.s),n);if(vn<0){const e=it?0:h.N.c.knock?.5:vn<-4?.12:0;for(let k=0;k<3;k++)v[k]-=n[k]*vn*(1+e);if(!it&&vn<-5)emit('bump',{f:Math.min(1,-vn/18)})}}
      const r=dot(sub(S.v[1],S.v[0]),ax)/2;for(let k=0;k<3;k++){S.v[0][k]+=ax[k]*r;S.v[1][k]-=ax[k]*r}}
    // tyres
    for(let i=0;i<2;i++){
      const I=S.in[i],want=I.g?0:cl(Math.round(+I.x||0),-1,1),mine=hits.filter(h=>h.i===i),down=mine.filter(h=>h.H.n[1]>.35);
      const goal=want*VM,rate=I.g?34:want?(want*S.w[i]<0?26:15):0;if(rate)S.w[i]+=cl(goal-S.w[i],-rate*dt,rate*dt);
      for(const h of mine){const{c}=h.N,n=h.H.n,f=norm(cross(n,ax),null);if(!f)continue;const lat=cross(f,n),v=S.v[i],rv=sub(v,h.s),B=(MU[c.mat]??1.4)*G*dt/Math.max(1,down.length)*Math.max(.35,n[1]);
        let a=dot(rv,f),b=-dot(rv,lat);if(!want&&!I.g){S.w[i]=a;a=cl(-a,-2.2*dt,2.2*dt)}else a=S.w[i]-a;const m=Math.hypot(a,b);if(m>B){a*=B/m;b*=B/m}for(let k=0;k<3;k++)v[k]+=f[k]*a+lat[k]*b;
        if(n[1]>.45){S.gr[i]=.1;S.off[i]=0;if(c.pad!==undefined&&n[1]>.7)pads[i]=c.pad;
          if(c.plate)(plates[c.plate[0]]??=[])[c.plate[1]]=1;if(c.dyn!==undefined){touched.add(c.dyn);load[c.dyn]=(load[c.dyn]||0)+h.H.near[0]}}}
      if(!mine.length&&!want&&!I.g)S.w[i]*=1-.6*dt;
      const m=ROOM-WR;for(const k of[0,2]){if(S.p[i][k]>m){S.p[i][k]=m;S.v[i][k]=Math.min(0,S.v[i][k])}if(S.p[i][k]<-m){S.p[i][k]=-m;S.v[i][k]=Math.max(0,S.v[i][k])}}
    }
    {const r=dot(sub(S.v[1],S.v[0]),ax)/2;for(let k=0;k<3;k++){S.v[0][k]+=ax[k]*r;S.v[1][k]-=ax[k]*r}}
    // things that react to you
    dyns.forEach((d,i)=>{S.k0[i]=S.k[i];
      if(d.kind==='seesaw'){S.kv[i]+=((touched.has(i)?-load[i]*.55:cl((d.init-S.k[i])*2,-.5,.5))-S.kv[i]*1.6)*dt;S.k[i]+=S.kv[i]*dt;if(Math.abs(S.k[i])>d.max){if(Math.abs(S.kv[i])>.5)emit('thud',{});S.k[i]=cl(S.k[i],-d.max,d.max);S.kv[i]*=-.15}}
      else if(d.kind==='biscuit'){if(touched.has(i)||S.k[i]>0){if(!S.k[i])emit('crack',{});S.k[i]+=dt;if(S.k[i]>4.5){S.k[i]=0;S.k0[i]=0}}}
      else if(d.kind==='bridge'){const P=plates[i],on=P&&P[0]&&P[1];if(on){if(S.k[i]<.02)emit('bridge',{});S.k[i]=Math.min(1,S.k[i]+dt*1.6)}else S.k[i]=Math.max(0,S.k[i]-dt/d.hold)}});
    if(pads[0]>=0&&pads[0]===pads[1]){const n=pads[0];S.cur=n;if(n>S.best){S.best=n;const saved=S.mode==='easy'||S.mode==='hard'&&n%3===0;if(saved)S.cp=n;emit('check',{n,saved});if(n===12){S.done=true;emit('win',{});return}}}
    // falls
    const top=Math.max(S.p[0][1],S.p[1][1]),oy=origin(S.cp)[1],both=S.gr[0]>0&&S.gr[1]>0;
    if(S.fell==null&&(S.off[0]>.5||S.off[1]>.5))S.fell=S.off[0]>S.off[1]?0:1;
    const fall=()=>{const b=S.fell??0;S.falls++;S.blame[b]++;S.fell=null;emit('fall',{i:b,d:Math.round(Math.max(0,S.high-top))})};
    if(S.mode!=='mercy'&&(top<oy-4||both&&S.high-top>4&&top<oy+2.2)){fall();S.dead=.7}
    else if(both){if(S.high-top>4&&!(near.some(({c})=>c.look==='lift'))){fall();S.high=top}else S.high=Math.max(top,S.high-top<1.5?top:S.high);S.fell=null}
  }
  let acc=0;const advance=dt=>{acc+=Math.min(dt,.25);while(acc>=1/120){acc-=1/120;step(1/120)}};
  return{S,ev,world,step,advance,reset,place,load:o=>{for(const k in o)S[k]=o[k]},save:()=>JSON.parse(JSON.stringify(S,(k,v)=>typeof v==='number'?Math.round(v*1e4)/1e4:v))}}
root.Wheels={R:WR,AX,HUB,VM,ROOM,TOP,NAMES,RISE,NODES:0,world,colliders,winds,paths,dyns,origin,toWorld,local,pose,windAt,create};
})(typeof window!=='undefined'?window:globalThis);

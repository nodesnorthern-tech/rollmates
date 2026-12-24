// Plane mode: one toy plane, two pilots. One only has up and down, the other only left and right. It never stops flying.
// Same shape as sim.js (create, colliders, paths...), so the game can run it like the others.
(function(root){
'use strict';
const Sim=root.Sim,{add,sub,mul,dot,len,cl,qAxis,qMul,rot}=Sim.vec,{ROOM,hit,makeWorld,pose,windAt,shuttle}=Sim;
const SPEED=6.2,SLOW=3.6,TURN=1.25,CLIMB=1.05,STEEP=1;
// what can hit something: [forward, up, right, radius]
const BODY=[[1.35,0,0,.34],[.3,0,0,.5],[-1.5,.1,0,.28],[.35,.1,.95,.3],[.35,.1,-.95,.3],[.35,.12,1.65,.24],[.35,.12,-1.65,.24]];
/* A section returns its rings in order: {x,y,z,r,a,move,free}. a turns the ring, move(t) shifts it, free is a spot to pass without a ring.
   The last gate of every section sits on the inside of the corner, so the turn into the next one is always open. */
const course=(NAMES,RISE,build,open)=>{let hoop=[-1,0];const world=makeWorld(NAMES,RISE,h=>{
  const tilt=a=>qAxis(0,1,0,-a);
  // a ring is solid: twelve short bars
  h.ring=(x,y,z,r=3,o={})=>{const a=o.a||0,n=12,R=r+.16,m=o.move||null,id=hoop[0]===h.now()?hoop[1]:0;hoop=[h.now(),id+1];for(let i=0;i<n;i++){const t=i*2*Math.PI/n,l=[0,Math.cos(t)*R,Math.sin(t)*R],q=qMul(tilt(a),qAxis(1,0,0,t)),p=add([x,y,z],rot(tilt(a),l));h.put({shape:'box',h:[.13,.13,R*Math.tan(Math.PI/n)],look:'none',mat:'metal',hoop:id,...(m?{anim:t=>({p:add(p,m(t)),q})}:{p,q})})}return{x,y,z,r,a,move:m,id}};
  h.pole=(x,z,y0,y1,r=.5,o={})=>h.cyl(x,y0,z,r,y1-y0,{look:'pole2',...o});
  // two blades turning around the direction you fly in
  h.mill=(x,y,z,L,w,ph=0,o={})=>{for(let k=0;k<(o.n||1);k++)h.put({shape:'box',h:[.25,L,.32],look:'blade',mat:'metal',color:k,anim:t=>({p:[x,y,z],q:qAxis(1,0,0,w*t+ph+k*Math.PI/(o.n||1))})});h.put({shape:'cyl',h:[.5,.4,.5],p:[x,y,z],q:qAxis(0,0,1,Math.PI/2),look:'peg'})};
  // a wall across the way with a hole in it: hole from (y0,z0) to (y1,z1)
  h.gap=(x,y0,y1,z0,z1,o={})=>{const lo=o.lo??-3,hi=o.hi??14,L=o.l??-9,R=o.r??12,b=(a,b,c,d)=>{if(b-a>.05&&d-c>.05)h.put({shape:'box',h:[.35,(b-a)/2,(d-c)/2],p:[x,(a+b)/2,(c+d)/2],look:'board'})};b(lo,y0,L,R);b(y1,hi,L,R);b(y0,y1,L,z0);b(y0,y1,z1,R)};
  h.gust=(x0,x1,vy,vz,on=1.4,off=1.8)=>h.winds.push({sec:h.now(),x0,x1,vy,vz,on,off});
  return build(h)},open);
  // the gate at the end of each section, and everything in room coordinates
  world.rings=world.paths.map((L,i)=>[...L,{x:62.5,y:RISE[i]+3.8,z:5.5,r:4.6,a:Math.PI/4,gate:1}].map(g=>({r:2.8,...g,at:t=>world.toWorld(i,add([g.x,g.y,g.z],g.move?g.move(t):[0,0,0])).p,n:rot(qAxis(0,1,0,-i*Math.PI/2-(g.a||0)),[1,0,0])})));
  world.lim=open?64:ROOM;return world};

const N1=['First flight','Over and under','Slalom','Table legs','Pendulums','Matchbox tunnel','Punching books','Open window','Rings that move','Between the shelves','Warm air','Eye of the needle'];
const w1=course(N1,[3,3,3,4,4,4,4,4,5,4,8,4],h=>{const{ring,pole,mill,gap,gust,box,put}=h;return[
  ()=>[ring(17,4,1,3.4),ring(28,5,-2,3.2),ring(39,6,2,3.1),ring(50,6.6,1,3)],
  ()=>{for(const[x,y]of[[19,5.4],[48,5.6]])box(x,y,2,1,7,22,{look:'crate'});box(34,14.4,2,1,8.4,22,{look:'crate'});return[ring(12,4.6,2,3.1),{x:19,y:8.2,z:2,free:1},ring(34,3.4,1,2.7),{x:48,y:7.9,z:1.6,free:1},ring(57,7,3,3.2)]},
  ()=>{const g=[];[14,25.5,37,48.5].forEach((x,i)=>{const s=i%2?-1:1;for(let k=0;k<4;k++)pole(x,-s*(.8+k*3)+1,-4,14,.45,{color:i});g.push(ring(x,4+i*.6,s*3.3+1,2.8))});return g},
  ()=>{for(let i=0;i<4;i++)for(let k=0;k<3;k++)pole(15+i*11,(i%2?-6:-2.2)+k*7.6,-3,11,.6,{color:i});box(33,11.4,2,44,.8,20,{look:'board'});return[ring(15,3.6,1.6,2.8),ring(26,4.4,-2.2,2.7),ring(37,5,1.6,2.7),ring(48,5.6,5.4,2.7)]},
  ()=>{[[20,1.1,0],[34,1.2,1.4],[48,1.3,2.4]].forEach(([x,sp,ph],i)=>h.hammer(x,3+i*.9,sp,ph,{w:1.2}));return[13,27,41,54].map((x,i)=>ring(x,4.4+i*.9,0,2.9))},
  ()=>{const L=[[12,4,0],[25,4.6,0],[37,6,5],[50,7.4,0]];for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],o={look:'crate',th:.4};h.plank([a[0],a[1]-2.7,a[2]],[b[0],b[1]-2.7,b[2]],5.8,o);h.plank([a[0],a[1]+3.1,a[2]],[b[0],b[1]+3.1,b[2]],5.8,o);for(const s of[-2.8,2.8])for(const y of[-1.2,1.4])h.plank([a[0],a[1]+y,a[2]+s],[b[0],b[1]+y,b[2]+s],.4,{look:'beam',th:.3})}return L.map(p=>ring(...p,2.75))},
  ()=>{[20,33,46].forEach((x,i)=>h.piston(x,2+i*.8,-9,12,1.4,6,3.8,i*1.1,{color:i}));return[13,26.5,39.5,53].map((x,i)=>ring(x,4.8+i*.7,1.5,2.8))},
  ()=>{gust(12,25,0,3.6);gust(29,42,0,-3.6,1.4,1.7);gust(45,57,2.4,2.2,1.2,1.6);return[ring(16,4,2,3),ring(27,5,0,2.9),ring(39,5.4,2,2.9),ring(52,6.2,1,2.9)]},
  ()=>[ring(16,5,1,2.8,{move:t=>[0,2.4*Math.sin(t*.9),0]}),ring(28,5.6,1,2.7,{move:t=>[0,0,3.4*Math.sin(t*.9)]}),ring(40,6.6,1,2.7,{move:t=>[0,2.6*Math.sin(t*1.1+1),0]}),ring(52,7,1,2.6,{move:t=>[0,2*Math.sin(t),2.4*Math.cos(t)]})],
  ()=>{const s=(x0,x1,y)=>box((x0+x1)/2,y,1.5,x1-x0,.6,18,{look:'shelf'});s(12,23,2);s(12,23,7.4);s(34,44,5.6);s(34,44,10.8);return[ring(13,4.4,1,2.4),ring(22,4.4,2.6,2.3),ring(35,7.9,1.5,2.3),ring(43,7.9,0,2.2),ring(54,6.6,2,2.4)]},
  ()=>{const g=[];[[17,1],[30,-1],[43,2.4]].forEach(([x,z],i)=>{h.draft(x,z,2.6,-2+i*2,9+i*2.4,9);g.push(ring(x+7,6.4+i*2.6,z,2.7))});for(const[x,y]of[[22,1.6],[35,3.8],[48,6.4]])box(x,y,1,.8,6,20,{look:'crate'});return[ring(12,4,1,2.9),...g]},
  ()=>{mill(23,5,-3,4.8,.9,0);mill(43,6,4.6,4.8,-1.05,1);return[ring(14,4.4,1,2.5),ring(33,5.8,0,2.3),ring(53,6.4,1.5,2.15)]}
]});
const N2=['Corkscrew','Windmills','Letterbox','Crosswind alley','Double pendulums','The long pipe','Blinking walls','Figure of eight','Chimney stack','Spinning rings','Closing doors','Last landing'];
const w2=course(N2,[5,4,4,4,5,5,4,4,9,4,5,6],h=>{const{ring,pole,mill,gap,gust,box,put}=h;return[
  ()=>Array.from({length:6},(_,i)=>{const a=i*.95;return ring(13+i*8.6,5.6+2.7*Math.sin(a)+i*.35,1+3.3*Math.cos(a),2.6)}),
  ()=>{[19,32,45].forEach((x,i)=>mill(x,5+i*.6,i%2?-2.4:4.4,5,(i%2?-1:1)*(.8+i*.1),i));return[12,25.5,38.5,53].map((x,i)=>ring(x,5+i*.6,1,2.5))},
  ()=>{ // the holes are flat or narrow, and the plane is wide
    gap(18,3,6.4,-1.2,5.4);gap(33,5.6,9,-4,2.8);gap(48,3.6,7,-1.2,5.2);return[ring(11,4.6,2,2.7),{x:18,y:4.7,z:2.1,free:1},ring(25.5,6.2,.2,2.7),{x:33,y:7.1,z:-.6,free:1},ring(40.5,6.5,.2,2.7),{x:48,y:5.3,z:2,free:1},ring(55.5,6.4,3,2.7)]},
  ()=>{const g=[];[15,28,41,54].forEach((x,i)=>{gust(x-8,x+1,i%2?2:0,i%2?-3.8:3.8,1.1,1.4);for(const s of[-1,1])pole(x,1+s*3.5,-4,14,.5,{color:i});g.push(ring(x,4.4+i*.7,1,2.6))});return g},
  ()=>{[[18.5,1.15,0],[33.5,1.25,1.2],[48,1.35,2.2]].forEach(([x,sp,ph],i)=>{h.hammer(x,3+i,sp,ph,{w:1.2});h.hammer(x+3,3+i,sp,ph-sp*.5,{w:1.2})});return[11,26.5,41,56].map((x,i)=>ring(x,4.4+i,0,2.7))},
  ()=>{const L=[[11,4.6,0],[22,5,2.6],[33,6.6,2.6],[44,7.8,-.8],[54,8.2,0]];for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],o={look:'crate',th:.4};h.plank([a[0],a[1]-2.5,a[2]],[b[0],b[1]-2.5,b[2]],5.4,o);h.plank([a[0],a[1]+2.9,a[2]],[b[0],b[1]+2.9,b[2]],5.4,o);for(const s of[-2.6,2.6])for(const y of[-1.1,1.3])h.plank([a[0],a[1]+y,a[2]+s],[b[0],b[1]+y,b[2]+s],.4,{look:'beam',th:.3})}return L.map(p=>ring(...p,2.55))},
  ()=>{[19,32,45].forEach((x,i)=>{const P=4.4,ph=i*1.3,u=t=>(((t+ph)%P)+P)%P;put({shape:'box',h:[.25,4.5,8],p:[x,5+i*.5,1.5],look:'blink',color:i,mat:'wood',on:t=>u(t)<P*.5,left:t=>P*.5-u(t)})});return[12,25.5,38.5,53].map((x,i)=>ring(x,5+i*.5,1.5,2.7))},
  ()=>{pole(24,2,-5,15,1.4);pole(44,2,-5,15,1.4,{color:1});return[ring(14,4,-1,2.6),ring(24,4.6,-3.2,2.5),ring(34,5.4,2,2.5,{a:.9}),ring(44,6,7.2,2.5),ring(54,6.6,3,2.5,{a:-.5})]},
  ()=>{const g=[];[[15,0],[30,2.4],[45,-1]].forEach(([x,z],i)=>{h.draft(x,z,2.5,-2+i*2,9+i*2.4,9);g.push(ring(x+7.5,6.4+i*2.6,z,2.5));if(i<2)box(x+4.2,1.2+i*2.4,1,.8,6,20,{look:'crate'})});return[ring(10,4.2,.6,2.6),...g]},
  ()=>[ring(15,4.6,1,2.7,{move:t=>[0,1.8*Math.sin(t*.9),1.8*Math.cos(t*.9)]}),ring(27,5.2,1,2.6,{move:t=>[0,2.4*Math.sin(t),0]}),ring(39,5.8,1,2.6,{move:t=>[0,0,3*Math.sin(t+1)]}),ring(51,6.4,1,2.55,{move:t=>[0,1.8*Math.cos(t*1.1),-1.8*Math.sin(t*1.1)]})],
  ()=>{[19,33,47].forEach((x,i)=>{const y=4.6+i*.8,f=t=>shuttle(t+i*1.7,.9,1.8);for(const s of[-1,1])put({shape:'box',h:[.4,5,3],look:'door',mat:'metal',anim:t=>({p:[x,y,1+s*(3.1+3.6*f(t))],q:[0,0,0,1]})})});return[12,26,40,54].map((x,i)=>ring(x,4.6+i*.7,1,2.6))},
  ()=>{mill(21,5,-2.4,5,.9,0);h.hammer(35,4,1.25,.5,{w:1.2});gap(50,5.6,9,-1.8,4.4);gust(44,49,0,-3);return[ring(13,4.6,1,2.4),ring(28,5.4,.6,2.3),ring(42,6.4,1,2.3),{x:50,y:7.3,z:1.3,free:1},ring(56,8,2.8,2.4)]}
]},true);
const maps=[{name:'Living room tour',about:'Learn to fly around the house. Rings light up in order, and everything is solid, the rings too.',world:w1},{name:'Cloud nine',about:'Harder and windier: windmills, letterbox holes, closing doors and a corkscrew.',world:w2,open:true}];

const blow=(w,t)=>{const T=w.on+w.off,u=t%T;return u<w.on?Math.sin(u/w.on*Math.PI):0};
const facing=S=>({f:[Math.cos(S.yaw)*Math.cos(S.pitch),Math.sin(S.pitch),Math.sin(S.yaw)*Math.cos(S.pitch)],q:qMul(qMul(qAxis(0,1,0,-S.yaw),qAxis(0,0,1,S.pitch)),qAxis(1,0,0,S.roll))});
function create(opt={}){
  const map=maps[opt.map]?opt.map:0,world=maps[map].world,{colliders,origin,toWorld,local,dyns,drafts,winds,rings}=world;
  const S={mode:opt.mode||'hard',t:0,clock:0,cp:opt.start||0,base:opt.start||0,cur:opt.start||0,best:opt.start||0,ring:0,past:-1,sw:0,q:[0,0,0],yaw:0,pitch:0,roll:0,yr:0,pr:0,spd:0,push:[0,0,0],ready:0,p:[[0,0,0],[0,0,0]],v:[[0,0,0],[0,0,0]],n:[],nv:[],in:[Sim.blank(),Sim.blank()],jd:[0,0],gr:[0,0],off:[0,0],k:dyns.map(d=>d.init),k0:dyns.map(d=>d.init),kv:dyns.map(()=>0),dead:0,done:false,falls:0,blame:[0,0],saves:[0,0],high:0,fell:null,water:-9};
  const ev=[],emit=(k,o)=>ev.push({k,...o});place(1);
  function seats(){const{q}=facing(S);S.p=[add(S.q,rot(q,[.5,.5,0])),add(S.q,rot(q,[-.55,.5,0]))]}
  function place(water){const n=S.mode==='flood'?S.cur:S.cp;S.q=toWorld(n,[1,3.4,3]).p;S.yaw=n*Math.PI/2;S.pitch=S.roll=S.yr=S.pr=0;S.spd=SPEED*.7;S.push=[0,0,0];S.ready=1.3;S.ring=0;S.past=-1;S.cur=n;S.dead=0;if(water)S.water=origin(n)[1]-14;S.high=S.q[1];S.v=[[0,0,0],[0,0,0]];seats()}
  const lose=(i,k,o)=>{S.falls++;S.blame[i]++;emit(k,{i,...o})};
  const restart=()=>{S.cp=S.cur=S.best=S.base;S.clock=0;S.t0=0};
  const reset=i=>{if(S.dead||S.done)return;lose(i,'giveup');if(S.mode==='flood'||S.mode==='mercy'){restart();place(1)}else place();emit('spawn',{})};
  function crash(n,why){const who=Math.abs(n[1])>.6?(S.sw?1:0):(S.sw?0:1);lose(who,'crash',{why});S.dead=1.2;S.spd=0;if(S.mode==='mercy'){restart()}}
  function step(dt){
    S.t+=dt;if(S.done)return;S.clock+=dt;
    if(S.mode==='flood'){S.water+=.16*dt;if(S.dead<=0&&S.q[1]-.6<S.water){const n=S.cur,t=Math.floor(S.clock);lose(S.sw?1:0,'drown',{n,t});S.dead=3.2;S.sunk=1;return}}
    if(S.dead>0){if((S.dead-=dt)<=0){if(S.sunk){S.sunk=0;restart();place(1)}else place();emit('spawn',{})}return}
    if(S.ready>0){S.ready-=dt;S.v=[[0,0,0],[0,0,0]];return}
    const A=S.sw?1:0,up=cl(+S.in[A].x||0,-1,1),side=cl(+S.in[1-A].x||0,-1,1),slow=S.in[0].g||S.in[1].g;
    // it answers a little late, and banking drops the nose: the two of you have to agree
    S.pr+=((up?up*CLIMB:-S.pitch*.7)-S.pr)*(1-Math.exp(-5*dt));S.yr+=(side*TURN-S.yr)*(1-Math.exp(-4*dt));
    S.pitch+=(S.pr-Math.abs(S.yr)*.1)*dt;if(Math.abs(S.pitch)>STEEP){S.pitch=cl(S.pitch,-STEEP,STEEP);S.pr=0}
    S.yaw+=S.yr*dt;S.roll+=(S.yr*.5-S.roll)*(1-Math.exp(-7*dt));
    S.spd+=((slow?SLOW:SPEED)-Math.sin(S.pitch)*1.6-S.spd)*(1-Math.exp(-1.8*dt));
    const want=[0,0,0];for(const w of winds){const l=local(w.sec,S.q);if(l[0]>w.x0&&l[0]<w.x1&&Math.abs(l[2])<14&&l[1]>-6&&l[1]<18){const a=blow(w,S.t),d=rot(qAxis(0,1,0,-w.sec*Math.PI/2),[0,w.vy,w.vz]);for(let k=0;k<3;k++)want[k]+=d[k]*a}}
    for(const d of drafts){const l=local(d.sec,S.q);if(l[1]>d.y0&&l[1]<d.y1&&Math.hypot(l[0]-d.x,l[2]-d.z)<d.r)want[1]+=d.v}
    for(let k=0;k<3;k++)S.push[k]+=(want[k]-S.push[k])*(1-Math.exp(-3*dt));
    const was=S.q.slice(),{f,q}=facing(S),v=add(mul(f,S.spd),S.push);for(let k=0;k<3;k++)S.q[k]+=v[k]*dt;S.v=[v,v.slice()];seats();
    // anything solid ends the flight
    for(const c of colliders){if(c.on&&!c.on(S.t)||c.hoop!==undefined&&c.sec===S.cur&&c.hoop===S.past)continue;const d=sub(S.q,c.p);if(!c.at&&dot(d,d)>(c.rad+2.6)**2)continue;if(c.at&&dot(d,d)>(c.rad+18)**2)continue;const P=pose(c,S.t,S),e=sub(S.q,P.p);if(dot(e,e)>(c.rad+2.6)**2)continue;for(const b of BODY){const H=hit(add(S.q,rot(q,b)),b[3],c,P);if(H)return crash(H.n)}}
    const m=world.lim-1;if(Math.abs(S.q[0])>m||Math.abs(S.q[2])>m)return crash([1,0,0],'wall');if(S.q[1]>origin(12)[1]+22)return crash([0,1,0],'high');
    // rings, in order
    const L=rings[S.cur],g=L&&L[S.ring];if(g){const c=g.at(S.t),a=dot(sub(was,c),g.n),b=dot(sub(S.q,c),g.n),d=sub(S.q,c),off=sub(d,mul(g.n,dot(d,g.n)));
      if(g.gate?len(d)<g.r:(a<=0)!==(b<=0)&&len(off)<g.r+.2){S.ring++;if(!g.gate&&!g.free)S.past=g.id;if(!g.gate){if(!g.free)emit('ring',{n:S.ring})}else{S.ring=0;S.past=-1;const n=++S.cur;S.high=S.q[1];if(n>S.best){S.best=n;const saved=Sim.saves(S.mode,n);if(saved)S.cp=n;emit('check',{n,saved});if(n===12){S.done=true;emit('win',{})}}}}}
  }
  const swap=()=>{S.sw=1-S.sw;emit('swap',{})};
  let acc=0;const advance=dt=>{acc+=Math.min(dt,.25);while(acc>=1/120){acc-=1/120;step(1/120)}};
  return{S,ev,world,step,advance,reset,place,swap,load:o=>{for(const k in o)S[k]=o[k]},save:()=>JSON.parse(JSON.stringify(S,(k,v)=>typeof v==='number'?Math.round(v*1e4)/1e4:v))}}
root.Plane={R:.8,SPEED,SLOW,TURN,CLIMB,BODY,NODES:0,maps,world:w1,blow,facing,create};
})(typeof window!=='undefined'?window:globalThis);

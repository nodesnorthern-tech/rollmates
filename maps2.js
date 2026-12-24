// The second map for each game. Same spiral, new sections, new mechanics.
(function(root){
'use strict';
const Sim=root.Sim,Wheels=root.Wheels,{shuttle}=Sim,{qAxis}=Sim.vec;

/* ---------- Chained: Toy workshop ----------
   Stations for the test bots: [x, z, options]. The leader goes ahead, the partner takes the station the leader left.
   j jump to get here, w(S) wait before leaving for here, via a point to pass through, at(t) a moving station, m keep rolling to stay put */
const CN=['Mattress springs','Hold the door','Weighing scales','Blinking tiles','Spinning logs','Narrow seesaws','Punching books','Belts and hammers','Hair dryers','Soggy biscuits','Tea trolleys','Clockwork'];
const CR=[8,4,9,5,5,4,5,5,11.6,4.5,6,6];
const cw=Sim.makeWorld(CN,CR,h=>{const{box,cyl,plank,flat,put}=h;
  // stations for something that hits: one crosses, the partner follows, both gather, then on to the next
  const pass=(st,x,ok,last)=>{st.push([x+1.9,0,{w:ok,sp:10}]);if(!last)st.push([x+4.6,0,{f:[x+2.9,0],fw:ok}])},clear=z=>S=>{for(let u=.1;u<.8;u+=.05)if(Math.abs(z(S.t+u))<2.7)return false;return true};
  const board={look:'board'},shelf={look:'shelf'};
  return[
  ()=>{ // springs throw you up to the next shelf
    flat(7.6,12.7,.2,0,4,shelf);h.spring(14.3,.2,0,1.5,16.2);flat(15.9,21,3.5,0,4,shelf);flat(23.8,28,3.9,0,3.4,shelf);h.spring(29.5,3.9,0,1.4,14.6);flat(31,36.4,6.5,0,3.6,shelf);
    flat(39.2,43.6,6.9,1.2,3,shelf);h.spring(45.1,6.4,1.2,1.4,14.6);flat(46.6,51.6,8.6,.4,3.2,shelf);flat(54.6,59.6,8.4,0,3,shelf);
    return[[3.6,0],[8.6,0,{j:1}],[12,0],[17,0,{via:[14.3,0]}],[20.2,0],[24.8,0,{j:1}],[27.4,0],[32,0,{via:[29.5,0]}],[35.6,0],[40.2,1.2,{j:1}],[43,1.2],[47.6,.6,{via:[45.1,1.2]}],[50.8,.3],[55.6,0,{j:1}],[58.8,0],[64.4,0,{j:1}],[67,0]]},
  ()=>{ // somebody has to stand on the plate
    flat(4.8,21,.2,0,4.6,board);const a=h.plates([[10,.2,1.4],[17,.2,-1.4]],1,1.2);h.door(a,13.6,.2,0,4.6,4);
    flat(24,42,1.5,0,4.2,board);box(30,1.5,4.6,3,.8,2.6,board);box(38,1.5,-4.6,3,.8,2.6,board);const b=h.plates([[30,1.5,4.9],[38,1.5,-4.9]],1,1.3);h.door(b,34,1.5,0,4.2,4);
    flat(45,60,2.8,0,4,board);box(48.6,2.8,3.3,2.4,.8,2.6,board);box(48.6,2.8,-3.3,2.4,.8,2.6,board);const c=h.plates([[48.6,2.8,2.5],[48.6,2.8,-2.5]],2,5);h.door(c,53.6,2.8,0,4,4);
    const up=i=>S=>S.k[i]>.5;
    return[[4,0],[10,1.4],[11.8,-.6],[17,-1.4,{w:up(a)}],[20,0],[25.2,0,{j:1}],[27.6,.6],[30,4.9,{j:1}],[32,.8,{j:1}],[36,-.6,{w:up(b)}],[38,-4.9,{j:1}],[40.6,-.4,{j:1}],[46,0,{j:1}],[48.6,-2.5],[48.6,2.5],[51.6,.4,{w:up(c)}],[55.6,0,{w:up(c)}],[59,0],[64.4,0,{j:1}],[67,0]]},
  ()=>{ // one goes down so the other goes up, then hauls them out
    const P=[];let y=0;for(const x of[9.4,24.4,39.4]){if(x>10)0;const i=h.scale([x,-1.7],[x,1.7],y+.1,2,2.4);flat(x+2,x+11.6-(x>39?4:0),y+2.3,x>39?1:0,5,shelf);P.push({x,i,y});y+=2.3}
    const st=[[4,1.6]];P.forEach(({x,i},n)=>{st.push([x,1.7,{j:1,f:[x,-1.7]}],[x+3.4,1.7,{w:S=>S.k[i]<-.93,j:1}]);if(n<2)st.push([x+7,.6],[x+10.8,1])});
    [[49.4,7.2,.4],[53.6,7.9,-.6],[57.4,8.5,.6]].forEach(([x,yy,z],i)=>{cyl(x,yy-3,z,1.45,3,{look:'mug',color:i});st.push([x,z,{j:1}])});return[...st,[60.8,0,{j:1}],[64.6,0,{j:1}],[67,0]].filter(s=>s[0]!==60.8)},
  ()=>{ // a wave of solid tiles runs ahead of you
    const st=[[3.6,0]];let n=0;const row=(x0,k,y0,dy,zs)=>{const T=8.6,t0=n++*2.6,L=[];for(let i=0;i<k;i++){const x=x0+i*4.3,ph=t0-i*1.6;h.blink(x,y0+i*dy,zs[i],3,3.2,T,ph,.75,{color:i});const c=t=>(((t+ph)%T)+T)%T;st.push([x,zs[i],{j:1,w:S=>i?c(S.t)<T*.75-2.2:c(S.t)<.8}])}};
    row(8.6,4,.3,.35,[0,1,-.6,0]);flat(23.8,28,1.6,0,4,board);st.push([24.8,0,{j:1}],[27.2,0]);row(31.4,4,1.9,.35,[0,-1.2,.8,0]);flat(46.6,50.4,3.2,0,3.6,board);st.push([47.4,0,{j:1}],[49.6,0]);row(53.8,2,3.6,.5,[0,.8]);
    return[...st,[64,0,{j:1}],[67,0]]},
  ()=>{ // keep rolling against the turn
    const st=[[3.6,0]],log=(a,b,y,r,w)=>{h.log(a,b,y,0,r,w,{});for(let x=a+1.2,i=0;x<b-.4;x+=3.6,i++)st.push([Math.min(x,b-1),0,{m:1,...(i?{}:{j:1})}])};
    log(7.4,17,.5,1.9,.75);flat(19.4,23.4,1,0,4,board);st.push([20.2,0,{j:1}],[22.6,0]);log(26,36,1.7,1.7,-1);flat(38.6,42.4,2.3,0,3.6,board);st.push([39.4,0,{j:1}],[41.6,0]);log(45,55,3.1,1.45,1.25);flat(57.4,60.6,4,0,3.4,board);
    return[...st,[58,0,{j:1}],[60,0],[64.6,0,{j:1}],[67,0]]},
  ()=>{ // narrow planks that tip under you
    const st=[[4,0]];h.seesaw(13,1.5,0,5,2.2,{max:.26});flat(20.4,24.4,.6,0,3.4,board);plank([24.4,.6,0],[27.6,1.4,0],1.6,board);h.seesaw(33.2,2.8,0,5,1.8,{max:.26});flat(40.6,44.6,1.9,0,3.2,board);h.seesaw(51.6,3.2,0,5,1.7,{max:.24});flat(58.8,61.6,2.9,0,3.2,board);
    st.push([9,0,{j:1}],[12.6,0],[16.6,0],[21.2,0,{j:1}],[23.6,0],[27,0],[30.4,0,{j:1}],[33.6,0],[36.8,0],[41.4,0,{j:1}],[43.8,0],[47.8,0,{j:1}],[51.6,0],[55.2,0],[59.6,0,{j:1}],[61,0]);return[...st,[64.6,0,{j:1}],[67,0]]},
  ()=>{ // a narrow shelf, and the books beside it do not like you
    plank([4.8,0,0],[32.6,2.4,0],2.6,shelf);plank([35.2,2.6,0],[63.2,5,0],2.4,shelf);const st=[[4,0],[7.4,0]];
    [10,16.4,22.8,29.2,40.4,46.8,53.2].forEach((x,i)=>{const f=h.piston(x,x*.0865-.35,-1.9,3.9,1.2,2.6,3.4,i*1.25+(i%3)*.4,{color:i});if(i===4)st.push([32,0],[36.2,0,{j:1}],[38.6,0,{f:[37,0]}]);pass(st,x,S=>{for(let u=.1;u<1.15;u+=.08)if(f(S.t+u)>.03)return false;return true},i===3)});
    return[...st,[59.6,0],[64,0],[67,0]]},
  ()=>{ // the floor pulls back while the hammers swing
    const st=[[4,0],[6.4,0]],y=x=>(x-5)*.082;flat(4.8,7.5,.12,0,3.6,board);[[9,1.7,0],[15.4,1.7,1.4],[21.8,2,.6],[37,1.9,0],[43.4,2.2,1],[49.8,2.2,2.2]].forEach(([x,sp,ph],i)=>{h.belt(x-1.5,x+1.5,y(x)-.05,y(x)+.05,0,3.6,i%2?3:-4);flat(x+1.5,x+4.9,y(x)+.25,0,3.6,board);const z=h.hammer(x,y(x),sp,ph,{w:1.4});if(i===3){flat(29.2,35.5,2.4,0,3.6,board);st.push([30.2,0,{j:1}],[35.1,0,{f:[33.5,0]}])}pass(st,x,clear(z))});flat(57.2,60.6,4.5,0,3.6,board);
    return[...st,[58,0,{j:1}],[59.8,0],[64.6,0,{j:1}],[67,0]]},
  ()=>{ // ride the warm air
    const st=[[3.8,0]];let y=0;[[8,0,0],[21.6,0,1.6],[35.2,0,-1.6],[48.8,0,0]].forEach(([x,_,z],i)=>{if(i)0;flat(x-1.4,x+1.6,y,z,3.4,shelf);h.draft(x+3.2,z,1.55,y-3,y+4.6,7);flat(x+4.9,x+10,y+2.9,z,3.4,shelf);st.push([x+.6,z,i?{j:1}:{}],[x+6,z,{air:[x+3.2,z,y+3.9]}],[x+9,z]);y+=2.9});
    return[...st,[64,0,{j:1}],[67,0]]},
  ()=>{ // they hold two, just about
    const st=[[4,0]],run=L=>L.forEach(([x,y,z])=>{h.biscuit(x,y,z,3.1,3.4,1.7);st.push([x,z,{sp:9,run:1}])});const y=x=>(x-5)*.07;flat(4.8,6.8,.1,0,4,board);
    run([8.4,11.8,15.2,18.6].map((x,i)=>[x,y(x),[0,0,.8,1.4][i]]));flat(20.4,24.6,1.2,1,4,board);st.push([21.4,1],[23.6,1]);run([26.8,30.2,33.6,37,40.4].map((x,i)=>[x,y(x),[.6,-.2,-1,-1.4,-1][i]]));flat(42.2,46.4,2.8,-.6,4,board);st.push([43.2,-.6],[45.6,-.4]);run([48.6,52,55.4,58.8].map((x,i)=>[x,y(x)+.1,[0,.6,.4,0][i]]));
    return[...st,[64.4,0,{j:1}],[67,0]]},
  ()=>{ // all aboard, both of you
    const st=[[4,0]],ride=(f,F,n)=>{h.lift(f,{lx:4.6,lz:4});st.push([0,0,{at:t=>{const p=f(t);return[p[0]-1.2,p[2]]},w:S=>F(S.t)<.001&&F(S.t+1.7)<.02,m:0,j:1}],[0,0,{at:t=>{const p=f(t);return[p[0]+1.2,p[2]]}}])};
    const a=t=>shuttle(t,3,3.2),b=t=>shuttle(t+2,3,3.2),c=t=>shuttle(t+4,3,3.2),end=f=>S=>f(S.t)>.999;
    ride(t=>[8.2+a(t)*8,.2+a(t)*1.6,0],a);flat(19.4,24,1.9,0,4,shelf);st.push([20.4,0,{j:1,w:end(a)}],[23,0]);ride(t=>[27+b(t)*8,2+b(t)*.6,b(t)*4],b);flat(38.2,42.4,2.8,4,4,shelf);st.push([39.2,4,{j:1,w:end(b)}],[41.4,3.4]);ride(t=>[45.4+c(t)*8,2.9+c(t)*2.6,3-c(t)*3],c);flat(56.6,60.6,5.6,0,4,shelf);
    return[...st,[57.6,0,{j:1,w:end(c)}],[59.8,0],[64.4,0,{j:1}],[67,0]]},
  ()=>{ // hop from gear to gear, then a beam with something heavy above it
    const st=[[3.8,0]];[[8.6,.4,0,1.1],[13.8,1,.8,-1.4],[19,1.6,-.4,1.7],[24.2,2.2,.6,-1.9],[29.4,2.8,0,2.2]].forEach(([x,y,z,w],i)=>{put({shape:'cyl',h:[2,.3,2],look:'gear',color:i,mat:'disc',anim:t=>({p:[x,y-.3,z],q:qAxis(0,1,0,w*t)})});st.push([x,z,{j:1}])});flat(32.8,36.4,3.1,0,3.6,board);st.push([33.6,0,{j:1}],[35.8,0]);
    plank([36.4,3.1,0],[60,5.2,0],1.1,{look:'beam'});for(const[x,sp,ph]of[[41,1.6,0],[47.4,1.8,1.2],[53.8,2,.5]]){const z=h.hammer(x,3.1+(x-36.4)*.089,sp,ph,{w:1.4});if(x===41)st.push([38.4,0]);pass(st,x,clear(z))}
    return[...st,[59,0],[64.4,0,{j:1}],[67,0]]}
  ]});
Sim.maps.push({name:'Toy workshop',about:'New: springs, doors, scales, logs, warm air and clockwork. More teamwork, less room.',world:cw});

/* ---------- One wheel each: Toy workshop ----------
   Waypoints as in wheels.js: [x, z, speed, wait(S)]. */
const WN=['Wobble boards','Uneven rails','Blinking bridge','Punching books','Side streams','Little gears','Flying carpets','Open sesame','Broken zigzag','Hammers on ice','Tipping tables','Lift off'];
const WRISE=[4,5,4,5,3,2.5,8,4,5,5,5,9];
const ww=Sim.makeWorld(WN,WRISE,h=>{const{box,cyl,plank,flat,put}=h,A=Wheels.AX/2,board={look:'board'},shelf={look:'shelf'},beam={look:'beam'};
  const drive=(st,x,z=0,v=5)=>st.push([x,z,v]);
  return[
  ()=>{ // the board leans towards whoever drifts off the middle
    flat(4.8,8,0,0,5,board);h.balance(14.3,.1,0,6,4.6,{max:.24,gain:.12});flat(20.6,24.6,.2,0,5,board);plank([24.6,.2,0],[28,1.2,0],4,board);h.balance(34.3,1.3,0,6,4.2,{max:.27,gain:.16});flat(40.6,45,1.4,0,5,board);plank([45,1.4,0],[49,2.8,0],3.8,board);h.balance(55.3,2.9,0,6,3.8,{max:.3,gain:.2});plank([61.6,3,0],[63.3,4,0],4.6,board);
    return[[7,0,3],[14,0,4],[22.6,0,4],[27.6,0,4],[34,0,4],[43,0,4],[48.6,0,4],[55,0,4],[62,0,4],[68,0]]},
  ()=>{ // one of you is always higher up
    const r={look:'ruler',th:.3},rail=(x0,x1,y0,y1,s,z=0,w=1)=>plank([x0,y0,z+s*A],[x1,y1,z+s*A],w,r);
    flat(4.8,9,0,0,6,board);rail(9,15,0,1,-1);rail(15,20,1,1,-1);rail(20,25,1,.6,-1);rail(9,25,0,.6,1);flat(25,29,.6,0,6,board);
    rail(29,34,.6,1.9,1);rail(34,40,1.9,1.9,1);rail(40,45,1.9,1.6,1);rail(29,45,.6,1.6,-1);flat(45,49.4,1.6,0,6,board);rail(49.4,54,1.6,3,-1,0,.8);rail(54,59,3,3.2,-1,0,.8);rail(49.4,59,1.6,3.2,1,0,.8);plank([59,3.2,0],[63.4,5,0],4,board);
    return[[8,0,4],[17,0,3.5],[27,0,4],[37,0,3.5],[47,0,4],[54,0,3.2],[60.5,0,3.5],[68,0]]},
  ()=>{ // the tiles light up in a wave: ride it
    const st=[],row=(x0,k,y0,dy,n)=>{const T=6.6,t0=n*2.2,c=(t,i)=>(((t+t0-i*.85)%T)+T)%T;for(let i=0;i<k;i++)h.blink(x0+i*4.1,y0+i*dy,0,4,4.6,T,t0-i*.85,.6,{color:i});st.push([x0-3.6,0,3.5,S=>{const q=c(S.t,0);return!(q>.05&&q<.5)}],[x0+(k-1)*4.1,0,6.4])};
    flat(4.8,9.2,0,0,5,board);row(11.3,4,.1,.2,0);flat(25.7,31.2,.9,0,5,board);row(33.3,3,1,.2,1);flat(43.6,49,1.6,0,5,board);row(51.1,2,1.7,.3,2);plank([57.3,2.2,0],[63.4,4,0],4.6,board);
    return[...st,[59.5,0,5],[68,0]]},
  ()=>{ // the bookcase punches back
    plank([4.8,0,0],[34,2.4,0],4.2,shelf);flat(34,38,2.4,0,5,shelf);plank([38,2.4,0],[63.4,5,0],3.8,shelf);const st=[];
    [12,19,26,43.4,50,56.6].forEach((x,i)=>{const y=x<34?(x-4.8)*.0822:2.4+(x-38)*.102,f=h.piston(x,y-.25,-2.6,5.4,1.6,2.8,5.4,i*1.7+(i%2)*.8,{color:i});const ok=t=>{for(let u=.5;u<=2.1;u+=.05)if(f(t+u)>.03)return false;return true};st.push([x-2.9,0,5,S=>!ok(S.t+.1)],[x+2.6,0,9])});
    return[...st,[68,0]]},
  ()=>{ // the road slides sideways, first one way and then the other
    const st=[];flat(4.8,8,0,0,6,board);[[8,18,.0,.5,1.5],[22,32,.6,1.1,-1.8],[36,46,1.2,1.9,2.1],[50,60,2,2.7,-2.1]].forEach(([a,b,y0,y1,v],i)=>{h.belt(a,b,y0,y1,0,7-i*.4,[0,0,v]);flat(b,b+4,y1+.05,0,5.8,board);st.push([b+1.6,0,6],[b+3,0,3])});
    return[[7,0,4],...st,[68,0]]},
  ()=>{ // each gear turns you the other way
    const st=[[6.6,0,4]];flat(4.8,7.3,.05,0,5,board);const gear=(x,y,z,r,w,i)=>put({shape:'cyl',h:[r,.3,r],look:'gear',color:i,mat:'disc',anim:t=>({p:[x,y-.3,z],q:qAxis(0,1,0,w*t)})});
    [[11.7,.15,.5],[23.4,.35,-.6],[37.7,.55,.55],[49.4,.75,-.6]].forEach(([x,y,w],i)=>{gear(x,y,0,4.3,w,i);const a=x+4.4,b=a+(i===1?5.6:i===3?3.6:2.9);flat(a,b,y+.1,0,7,board);st.push([x,0,4.5],[(a+b)/2,0,3.5])});plank([57.3,.85,0],[63.4,2.5,0],4,board);
    return[...st,[58.6,0,3.5],[68,0]]},
  ()=>{ // it lands, you board, it leaves. Never straight
    const T=(f,v)=>S=>Math.abs(f(S.t)-v)>.002||Math.abs(f(S.t+1.15)-v)>.002,end=(f,v)=>S=>Math.abs(f(S.t)-v)>.002,a=t=>shuttle(t,4,2.4),b=t=>shuttle(t+2,4,2.4),c=t=>shuttle(t+3,3.6,2.4),o={lx:5.6,lz:5.4};
    flat(4.8,11,0,0,5,shelf);h.lift(t=>[13.9+a(t)*8,a(t)*2.6,5*Math.sin(a(t)*Math.PI)],o);flat(24.9,30,2.6,0,5,shelf);h.lift(t=>[32.9+b(t)*8,2.6+b(t)*2.6,-5*Math.sin(b(t)*Math.PI)],o);flat(43.9,49,5.2,0,5,shelf);h.lift(t=>[51.9+c(t)*5,5.2+c(t)*2.8,4*Math.sin(c(t)*Math.PI)],o);flat(59.9,63.4,8,0,5,shelf);
    return[[9.4,0,4,T(a,0)],[13.9,0,4,end(a,1)],[28.2,0,4,T(b,0)],[32.9,0,4,end(b,1)],[47.2,0,4,T(c,0)],[51.9,0,4,end(c,1)],[62,0,4],[68,0]]},
  ()=>{ // press together, then be quick about it
    const q=A*Math.SQRT1_2;flat(4.8,15,0,0,7,board);const a=h.plates([[10.5-q,0,-q],[10.5+q,0,q]],2,6);h.bridge(a,15,27,0,1,0,3.4);flat(27,38,1,0,7,board);const b=h.plates([[32,1,-A],[32,1,A]],2,5.5);h.door(b,36,1,0,7,3);h.bridge(b,38,47,1,1.8,0,3.2);
    flat(47,58,1.8,0,7,board);const c=h.plates([[52-q,1.8,q],[52+q,1.8,-q]],2,5);h.door(c,56.6,1.8,0,7,3);plank([58,1.8,0],[63.4,4,0],4,board);
    return[[9,0,3],['press',a,[10.5-q,-q],[10.5+q,q]],[14,0,5],[28.5,0,7],[31,0,3],['press',b,[32,-A],[32,A]],[38,0,7],[48,0,7],[50.6,0,3],['press',c,[52-q,q],[52+q,-q]],[59,0,7],[68,0]]},
  ()=>{ // slanted planks, and some of them do not last
    const P=[[7,0,0],[15,.6,4],[23,1.2,-2],[31,1.8,3],[39,2.4,-3],[47,3,2],[55,3.8,-2],[61,4.6,0]],st=[];flat(4.8,9.2,0,0,5,board);P.forEach((p,i)=>{if(i&&i<7)box(p[0],p[1],p[2],4.6,.8,4.6,shelf);if(!i)return;const o=P[i-1],dx=p[0]-o[0],dz=p[2]-o[2],L=Math.hypot(dx,dz),e=1.9/L;plank([o[0]+dx*e,o[1],o[2]+dz*e],[p[0]-dx*e,p[1],p[2]-dz*e],3.3,shelf);st.push([p[0],p[2],4])});plank([60,4.6,0],[63.4,5,0],4.6,shelf);
    return[[7,0,2.5],...st,[68,0]]},
  ()=>{ // hardly any grip, and something heavy overhead
    const ice={mat:'butter',look:'ice',th:.9},st=[],ham=(x,y,sp,ph)=>{const z=h.hammer(x,y,sp,ph,{w:1.6}),ok=t=>{for(let u=1;u<=2.6;u+=.05)if(Math.abs(z(t+u))<3.4)return false;return true};st.push([x-4.6,0,3.5,S=>!ok(S.t+.35)],[x+3,0,7])};
    // a dry strip to stop on before every hammer, then ice right under it
    let y=0,x=4.8;const run=(to,dy,w,o)=>{plank([x,y,0],[to,y+dy,0],w,o);x=to;y+=dy};
    [[.68,0],[.7,1.4],[.73,.6],[.76,2],[.8,.9]].forEach(([sp,ph],i)=>{run(x+3.6,.1,5.6,board);const a=x;run(x+7.4,.72,6.4-i*.2,ice);ham(a+3,y-.4,sp,ph)});run(63.4,5-y,5,board);
    return[...st,[68,0]]},
  ()=>{ // forwards, sideways, forwards
    flat(4.8,8,0,0,5,board);h.balance(13.3,.1,0,5,5,{max:.26,gain:.15});flat(18.6,22,.2,0,5,board);h.seesaw(28.4,1.55,0,6,4,{max:.23});flat(34.8,39,.25,0,5,board);plank([39,.25,0],[43,1.9,0],3.6,board);h.balance(48.3,2,0,5,4,{max:.3,gain:.2});plank([53.6,2.1,0],[63.4,5,0],4,board);
    return[[7,0,3],[13,0,4],[20.4,0,4],[27.8,0,3],[30.6,0,1.5],[37,0,3],[42.6,0,4],[48,0,4],[55,0,4],[68,0]]},
  ()=>{ // full speed into the warm air
    flat(4.8,8,0,0,5,board);h.belt(8,24,0,-1,0,5,8);plank([24,-1,0],[29,1,0],5,{look:'ramp',belt:8});for(let i=0;i<5;i++)h.draft(31.2+i*3.1,0,3.4,-6,5.6+i*.75,6.5);flat(45.4,54,7.2,0,9,shelf);plank([54,7.2,0],[63.4,9,0],3.6,shelf);
    return[[7.4,0,2.5],[29,0,20],[47,0,20],[51,0,3],[68,0]]}
  ]});
Wheels.maps.push({name:'Toy workshop',about:'New: wobble boards, flying carpets, punching books, ice and a jump into warm air.',world:ww});
})(typeof window!=='undefined'?window:globalThis);

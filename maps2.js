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
  const board={look:'board'},shelf={look:'shelf'};
  return[
  ()=>{ // springs throw you up to the next shelf
    flat(7.6,12,.2,0,4,shelf);h.spring(14.4,.2,0,1.5,16.5);flat(16.6,21,4,0,4,shelf);flat(24,28,4.4,0,3.4,shelf);h.spring(30.4,4.4,0,1.4,15);flat(32.6,37,7.4,0,3.6,shelf);
    flat(40,43.6,7.6,1.2,3,shelf);h.spring(46,7,1.2,1.3,15);flat(48.2,52,9.4,0,3.2,shelf);flat(55,59.4,8.6,0,3,shelf);
    return[[3.6,0],[8.6,0,{j:1}],[11,0],[17.6,0,{via:[14.4,0]}],[20,0],[25,0,{j:1}],[27.2,0],[33.6,0,{via:[30.4,0]}],[36,0],[41,1.2,{j:1}],[42.8,1.2],[49,0,{via:[46,1.2]}],[51,0],[56,0,{j:1}],[58.6,0],[64.4,0,{j:1}],[67,0]]},
  ()=>{ // somebody has to stand on the plate
    flat(4.8,21,.2,0,4.6,board);const a=h.plates([[10,.2,1.4],[17,.2,-1.4]],1,1.2);h.door(a,13.6,.2,0,4.6,4);
    flat(24,42,1.5,0,4.2,board);box(30,1.5,4.6,3,.8,2.6,board);box(38,1.5,-4.6,3,.8,2.6,board);const b=h.plates([[30,1.5,4.9],[38,1.5,-4.9]],1,1.3);h.door(b,34,1.5,0,4.2,4);
    flat(45,60,2.8,0,4,board);box(48.6,2.8,3.3,2.4,.8,2.6,board);box(48.6,2.8,-3.3,2.4,.8,2.6,board);const c=h.plates([[48.6,2.8,2.5],[48.6,2.8,-2.5]],2,5);h.door(c,53.6,2.8,0,4,4);
    const up=i=>S=>S.k[i]>.5;
    return[[4,0],[10,1.4],[11.8,-.6],[17,-1.4,{w:up(a)}],[20,0],[25.2,0,{j:1}],[27.6,.6],[30,4.9,{j:1}],[32,.8,{j:1}],[36,-.6,{w:up(b)}],[38,-4.9,{j:1}],[40.6,-.4,{j:1}],[46,0,{j:1}],[48.6,-2.5],[48.6,2.5],[51.6,.4,{w:up(c)}],[55.6,0,{w:up(c)}],[59,0],[64.4,0,{j:1}],[67,0]]},
  ()=>{ // one goes down so the other goes up, then hauls them out
    const P=[];let y=0;for(const x of[9.4,24.4,39.4]){if(x>10)0;const i=h.scale([x,-1.9],[x,1.9],y+.1,2,3.1);flat(x+2,x+11.6-(x>39?4:0),y+2.3,x>39?1:0,5,shelf);P.push({x,i,y});y+=2.3}
    const st=[[4,1.6]];P.forEach(({x,i},n)=>{st.push([x,-1.9,{j:n?1:1,boss:1}],[x,1.9,{j:1}],[x+3.4,1.9,{w:S=>S.k[i]<-.93,j:1}]);if(n<2)st.push([x+7,.6],[x+10.8,1])});
    [[49.6,7.3,1],[53.6,7.9,-.6],[57.4,8.5,.6]].forEach(([x,yy,z],i)=>{cyl(x,yy-3,z,1.25,3,{look:'mug',color:i});st.push([x,z,{j:1}])});return[...st,[60.8,0,{j:1}],[64.6,0,{j:1}],[67,0]].filter(s=>s[0]!==60.8)},
  ()=>{ // a wave of solid tiles runs ahead of you
    const st=[[3.6,0]];let n=0;const row=(x0,k,y0,dy,zs)=>{const T=6.4,t0=n++*2.1,L=[];for(let i=0;i<k;i++){const x=x0+i*4.3,ph=t0-i*.95;h.blink(x,y0+i*dy,zs[i],3,3.2,T,ph,.72,{color:i});const c=t=>(((t+ph)%T)+T)%T;st.push([x,zs[i],{j:1,w:S=>i?c(S.t)<T*.72-1.2:c(S.t)<.5}])}};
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
    plank([4.8,0,0],[32.4,2.4,0],2.6,shelf);plank([35.2,2.6,0],[63.2,5,0],2.4,shelf);const st=[[4,0]],P=[];
    [10,15.2,20.4,25.6,40,45.2,50.4,55.6].forEach((x,i)=>{const f=h.piston(x,x*.0865-.35,-1.9,3.9,2,2.6,3.4,i*1.25+(i%3)*.4,{color:i});const safe=S=>{for(let u=0;u<.95;u+=.08)if(f(S.t+u)>.03)return false;return true};if(i===4)st.push([32,0],[36.4,0,{j:1}]);st.push([x+2.6,0,{w:safe,sp:9.5}])});
    return[...st,[62,0],[66,0]]},
  ()=>{ // the floor pulls back while the hammers swing
    const st=[[4,0]];const y=x=>(x-5)*.082;[[8.6,1.7,0],[13.8,1.7,1.4],[19,2,.6],[24.2,2,2],[38.2,1.9,0],[43.4,2.2,1],[48.6,2.2,2.2],[53.8,2.4,.4]].forEach(([x,sp,ph],i)=>{h.belt(x-1.9,x+1.9,y(x)-.05,y(x)+.05,0,3.6,i%2?3:-4);flat(x+1.9,x+3.3,y(x)+.25,0,3.6,board);const z=h.hammer(x,y(x),sp,ph),ok=S=>{for(let u=0;u<.75;u+=.06)if(Math.abs(z(S.t+u))<2.9)return false;return true};if(i===4){flat(27.5,31,2.3,0,3.6,board);flat(33.4,36.3,2.6,0,3.6,board);st.push([30,0],[34.4,0,{j:1}])}st.push([x+2.6,0,{w:ok,sp:10}])});flat(57.1,60.4,4.4,0,3.6,board);
    return[...st,[59.4,0],[64.6,0,{j:1}],[67,0]]},
  ()=>{ // ride the warm air
    const st=[[3.8,0]];let y=0;[[8,0,0],[21.6,0,1.6],[35.2,0,-1.6],[48.8,0,0]].forEach(([x,_,z],i)=>{if(i)0;flat(x-1.4,x+1.6,y,z,3.4,shelf);h.draft(x+3.2,z,1.55,y-3,y+4.6,7);flat(x+4.9,x+10,y+2.9,z,3.4,shelf);st.push([x+.6,z,i?{j:1}:{}],[x+6,z,{air:[x+3.2,z,y+3.9]}],[x+9,z]);y+=2.9});
    return[...st,[64,0,{j:1}],[67,0]]},
  ()=>{ // they hold two, just about
    const st=[[4,0]],run=L=>L.forEach(([x,y,z])=>{h.biscuit(x,y,z,3.1,3.4,1.7);st.push([x,z,{sp:9,run:1}])});const y=x=>(x-5)*.07;
    run([8.4,11.8,15.2,18.6].map((x,i)=>[x,y(x),[0,0,.8,1.4][i]]));flat(20.4,24.6,1.2,1,4,board);st.push([21.4,1],[23.6,1]);run([26.8,30.2,33.6,37,40.4].map((x,i)=>[x,y(x),[.6,-.2,-1,-1.4,-1][i]]));flat(42.2,46.4,2.8,-.6,4,board);st.push([43.2,-.6],[45.6,-.4]);run([48.6,52,55.4,58.8].map((x,i)=>[x,y(x)+.1,[0,.6,.4,0][i]]));
    return[...st,[64.4,0,{j:1}],[67,0]]},
  ()=>{ // all aboard, both of you
    const st=[[4,0]],ride=(f,F,n)=>{h.lift(f,{lx:4.6,lz:4});st.push([0,0,{at:t=>{const p=f(t);return[p[0]-1.2,p[2]]},w:S=>F(S.t)<.001&&F(S.t+1.7)<.02,m:0,j:1}],[0,0,{at:t=>{const p=f(t);return[p[0]+1.2,p[2]]}}])};
    const a=t=>shuttle(t,3,3.2),b=t=>shuttle(t+2,3,3.2),c=t=>shuttle(t+4,3,3.2),end=f=>S=>f(S.t)>.999;
    ride(t=>[8.2+a(t)*8,.2+a(t)*1.6,0],a);flat(19.4,24,1.9,0,4,shelf);st.push([20.4,0,{j:1,w:end(a)}],[23,0]);ride(t=>[27+b(t)*8,2+b(t)*.6,b(t)*4],b);flat(38.2,42.4,2.8,4,4,shelf);st.push([39.2,4,{j:1,w:end(b)}],[41.4,3.4]);ride(t=>[45.4+c(t)*8,2.9+c(t)*2.6,3-c(t)*3],c);flat(56.6,60.6,5.6,0,4,shelf);
    return[...st,[57.6,0,{j:1,w:end(c)}],[59.8,0],[64.4,0,{j:1}],[67,0]]},
  ()=>{ // hop from gear to gear, then a beam with something heavy above it
    const st=[[3.8,0]];[[8.6,.4,0,1.1],[13.8,1,.8,-1.4],[19,1.6,-.4,1.7],[24.2,2.2,.6,-1.9],[29.4,2.8,0,2.2]].forEach(([x,y,z,w],i)=>{put({shape:'cyl',h:[2,.3,2],look:'gear',color:i,mat:'disc',anim:t=>({p:[x,y-.3,z],q:qAxis(0,1,0,w*t)})});st.push([x,z,{j:1}])});flat(32.8,36.4,3.1,0,3.6,board);st.push([33.6,0,{j:1}],[35.8,0]);
    plank([36.4,3.1,0],[60,5.2,0],1.1,{look:'beam'});for(const[x,sp,ph]of[[41,1.6,0],[46.2,1.8,1.2],[51.4,2,.5]]){const z=h.hammer(x,3.1+(x-36.4)*.089,sp,ph);st.push([x+2.6,0,{sp:8,w:S=>{for(let u=0;u<.85;u+=.06)if(Math.abs(z(S.t+u))<2.8)return false;return true}}])}
    return[...st,[59,0],[64.4,0,{j:1}],[67,0]].flatMap(s=>s[0]===43.6?[[38.2,0],s]:[s])}
  ]});
Sim.maps.push({name:'Toy workshop',about:'New: springs, doors, scales, logs, warm air and clockwork. More teamwork, less room.',world:cw});
})(typeof window!=='undefined'?window:globalThis);

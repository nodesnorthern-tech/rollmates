// Chained, the hard one. Open sky, hardly any floor, and walls that put one of you on each side.
// Stations for the test bots as in maps2.js.
(function(root){
'use strict';
const Sim=root.Sim,{shuttle}=Sim,{qAxis}=Sim.vec;
const N=['Fence posts','Two sides of a wall','Broken beams','Rope seats','Thin biscuits','Greasy logs','Hammer beam','Over the wall','Warm chimneys','Tippy boards','Little lifts','Last nerve'];
const RISE=[5,5,6,4.2,4,5,5,8,12,4,8,8];
const world=Sim.makeWorld(N,RISE,h=>{const{box,cyl,plank,flat}=h,board={look:'board'},shelf={look:'shelf'},beam={look:'beam'};
  const clear=z=>S=>{for(let u=.15;u<1;u+=.05)if(Math.abs(z(S.t+u))<2.7)return false;return true};
  const pass=(st,x,ok,last)=>{st.push([x+1.85,0,{w:ok,sp:10}]);if(!last)st.push([x+5.2,0,{f:[x+3,0],fw:ok}])};
  const post=(st,x,y,z,r,i)=>{cyl(x,y-3,z,r,3,{look:'mug',color:i});st.push([x,z,{j:1}])};
  return[
  ()=>{ // one ball fits on each
    const st=[[3.9,0]];for(let i=0;i<11;i++)post(st,8.4+i*5,.3+i*.42,[0,1.2,-.9,1,-1.3,0,1.4,.2,-1.2,.8,0][i],1.35-i*.02,i);
    return[...st,[64.2,0,{j:1}],[67,0]]},
  ()=>{ // the chain lies over the wall, so whoever slips is held by the other
    const st=[[3.9,0]];flat(4.8,8,.4,0,5,board);st.push([7,1.45,{f:[7,-1.45]}]);
    const wall=(a,b,y)=>box((a+b)/2,y+1.3,0,b-a,2.6,.5,{look:'crate'}),side=(a,b,y,s)=>flat(a,b,y,s*1.35,2,shelf);
    [[8,26,.4],[31,49,1.9]].forEach(([a,b,y],n)=>{wall(a,b,y);for(const s of[1,-1]){const d=s>0?0:2.4;side(a,a+4.6+d,y,s);side(a+7.6+d,a+11.6+d,y+.3,s);side(a+14.4+d,b+(s>0?1.2:1.2),y+.6,s)}
      st.push([a+3.8,1.4,{j:1,f:[a+3.8,-1.4]}],[a+8.6,1.4,{j:1,f:[a+6.2,-1.4]}],[a+10.9,1.4,{f:[a+11,-1.4],j:1}],[a+15.4,1.4,{j:1,f:[a+13.2,-1.4]}],[b+.4,1.4,{f:[b+.4,-1.4],j:1}]);
      if(!n){flat(28.6,31,1.9,0,5,board);st.push([29.8,1.45,{j:1,f:[29.8,-1.45]}])}});
    flat(52.8,60,3.2,0,3.2,board);return[...st,[54,.6,{j:1,f:[54,-1.5]}],[56,0],[59.2,0],[64.2,0,{j:1}],[67,0]]},
  ()=>{ // about as wide as one ball
    const st=[[3.9,0]],B=[[7.2,.2,0,14,1,1.6],[17.4,1.2,1.6,24.4,1.8,-1.4],[27.8,2,-1.4,34.6,2.8,1.2],[38,3,1.2,44.6,3.6,-1],[48,3.8,-1,53.4,4.6,.6],[56.8,4.8,.6,60.6,5.2,0]];
    B.forEach(([a,y,z,b,y1,z1],i)=>{plank([a,y,z],[b,y1,z1],1.15-i*.03,beam);const k=t=>[a+(b-a)*t,z+(z1-z)*t],L=b-a;st.push([...k(.9/L),{j:1}]);if(L>5)st.push([...k(.5),{sp:5}]);st.push([...k(1-.7/L),{sp:5}])});
    return[...st,[64.4,0,{j:1}],[67,0]]},
  ()=>{ // jump on as it comes, jump off as it goes
    const st=[[3.8,0]];let x=4.8;const ride=(y,ph,sp)=>{const c=x+7.2,a=h.swing(c,y,0,{lx:4.6,lz:3.2,amp:.32,sp,ph}),p=t=>c+10*Math.sin(a(t)),near=S=>p(S.t+.35)<c-2.7&&p(S.t+.9)<c-2.5,far=S=>p(S.t+.35)>c+2.7&&p(S.t+.9)>c+2.5;
      st.push([0,0,{at:t=>[p(t)-1.05,0],w:near,j:1}],[0,0,{at:t=>[p(t)+1.05,0]}]);flat(c+7.2,c+11.6,y+.25,0,3.2,shelf);st.push([c+8.2,0,{w:far,j:1,fw:S=>p(S.t+.3)>c+2&&p(S.t+.7)>c+2}],[c+10.8,0]);x=c+11.6};
    ride(.4,0,.62);ride(1.3,1.4,.64);ride(2.2,2.6,.66);
    return[...st,[64.2,0,{j:1}],[67,0]].filter(s=>s[0]<62||s[0]>63)},
  ()=>{ // do not stop
    const st=[[3.9,0]],run=(x0,n,y,Z,w)=>{for(let i=0;i<n;i++){h.biscuit(x0+i*3.6,y+i*.25,Z[i],3,w,2.25);st.push([x0+i*3.6,Z[i],{sp:9,run:1}])}};
    flat(4.8,6.8,.1,0,4,board);run(8.5,5,.1,[0,.5,1.2,.6,0],2.6);flat(24.7,28.4,1.4,0,2.8,board);st.push([25.7,0,{j:1}],[27.6,0]);run(30.2,5,1.4,[0,-.6,-1.3,-.6,0],2.4);flat(46.4,50,2.6,0,2.6,board);st.push([47.4,0,{j:1}],[49.2,0]);run(51.8,3,2.6,[0,.5,0],2.2);
    return[...st,[64.2,0,{j:1}],[67,0]].map((s,i,a)=>s)},
  ()=>{ // thin, fast, and the other way round each time
    const st=[[3.8,0]],log=(a,b,y,r,w)=>{h.log(a,b,y,0,r,w,{});for(let x=a+1.2,i=0;x<b-.4;x+=3.4,i++)st.push([Math.min(x,b-1),0,{m:1,...(i?{}:{j:1})}])};
    log(7.4,16.4,.4,1.6,1.1);flat(19.2,22.4,.9,0,3,board);st.push([20,0,{j:1}],[21.8,0]);log(25,34.4,1.4,1.45,-1.35);flat(37.2,40.4,1.9,0,2.8,board);st.push([38,0,{j:1}],[39.8,0]);log(43,53,2.4,1.3,1.55);flat(55.8,60,3,0,2.6,board);
    return[...st,[56.6,0,{j:1}],[59.4,0],[64.4,0,{j:1}],[67,0]]},
  ()=>{ // a beam with four hammers and nowhere else to go
    const st=[[4,0]];plank([4.8,0,0],[32,2.2,0],1.25,beam);plank([35.4,2.4,0],[61,4.6,0],1.15,beam);
    [[10,1.55,0],[17.3,1.7,1.4],[24.6,1.85,.7],[43.5,1.6,.3],[50.8,1.75,1.5]].forEach(([x,sp,ph],i)=>{const z=h.hammer(x,x<33?(x-4.8)*.081:2.4+(x-35.4)*.086,sp,ph,{w:1.3});if(i===0)st.push([7,0]);if(i===3)st.push([31.3,0],[36.4,0,{j:1}],[41.3,0,{f:[39.2,0]}]);pass(st,x,clear(z),i===2)});
    return[...st,[58,0],[60.2,0],[64.4,0,{j:1}],[67,0]]},
  ()=>{ // too high to jump: one gets a lift from the scales, then pulls the other over
    const st=[[4,1.6]];let y=0;for(const x of[9.4,24.6,39.8]){const i=h.scale([x,-1.7],[x,1.7],y+.1,2.1,2.4);flat(x+2,x+11.8-(x>39?4:0),y+2.5,x>39?1:.6,x>39?3.4:4,shelf);if(x<39)cyl(x+6.8,y+2.5,-.6,.7,2.6,{look:'peg'});st.push([x,1.7,{j:1,f:[x,-1.7]}],[x+3.4,1.7,{w:S=>S.k[i]<-.93,j:1}]);if(x<39)st.push([x+6.8,1.5],[x+10.9,1]);y+=2.5}
    [[49.8,7.6,.4],[54.2,8.1,-.7],[58.6,8.5,.5]].forEach(([x,yy,z],i)=>post(st,x,yy,z,1.3,i));return[...st,[64.4,0,{j:1}],[67,0]]},
  ()=>{ // four chimneys of warm air, and little shelves to land on
    const st=[[3.8,0]];let y=0;[[8,0],[21.4,1.4],[34.8,-1.4],[48.2,0]].forEach(([x,z],i)=>{flat(x-1.4,x+1.6,y,z,2.6,shelf);h.draft(x+3.2,z,1.5,y-3,y+4.7,7);flat(x+4.9,x+9.8,y+3,z,2.5,shelf);st.push([x+.6,z,i?{j:1}:{}],[x+6,z,{air:[x+3.2,z,y+4]}],[x+8.8,z]);y+=3});
    return[...st,[63.8,0,{j:1}],[67,0]]},
  ()=>{ // stand still and it throws you off
    const st=[[4,0]];h.balance(12.6,.2,0,5,2.8,{max:.26,gain:.16});flat(19.8,23.4,.4,0,2.8,board);h.seesaw(30.6,1.9,0,5,1.7,{max:.25});flat(37.6,41,1.1,0,2.8,board);h.balance(48.6,1.4,0,5,2.6,{max:.28,gain:.2});flat(55.8,60,1.7,0,2.6,board);
    st.push([8.7,0,{j:1}],[12.6,0],[16.6,0],[20.6,0,{j:1}],[22.7,0],[26.8,0,{j:1}],[30.8,0],[34.4,0],[38.4,0,{j:1}],[40.3,0],[44.6,0,{j:1}],[48.6,0],[52.6,0],[56.6,0,{j:1}],[59.2,0]);return[...st,[64.4,0,{j:1}],[67,0]]},
  ()=>{ // small, quick, and they do not wait for stragglers
    const st=[[4,0]],ride=(f,F,n)=>{h.lift(f,{lx:4.4,lz:2.8});st.push([0,0,{at:t=>{const p=f(t);return[p[0]-1.1,p[2]]},w:S=>F(S.t)<.001&&F(S.t+1.5)<.02,j:1}],[0,0,{at:t=>{const p=f(t);return[p[0]+1.1,p[2]]}}])};
    const a=t=>shuttle(t,2.4,2.7),b=t=>shuttle(t+2,2.4,2.7),c=t=>shuttle(t+4,2.4,2.7),end=f=>S=>f(S.t)>.999;
    ride(t=>[8.2+a(t)*8,.2+a(t)*2.2,2*Math.sin(a(t)*Math.PI)],a);flat(19.4,23.6,2.5,0,2.8,shelf);st.push([20.4,0,{j:1,w:end(a)}],[22.7,0]);ride(t=>[27+b(t)*8,2.6+b(t)*2,-b(t)*3.4],b);flat(38.2,42.4,4.7,-3.4,2.8,shelf);st.push([39.2,-3.4,{j:1,w:end(b)}],[41.4,-3]);ride(t=>[45.4+c(t)*8,4.8+c(t)*2.4,-2.6+c(t)*2.6],c);flat(56.6,60.6,7.3,0,2.8,shelf);
    return[...st,[57.6,0,{j:1,w:end(c)}],[59.8,0],[64.4,0,{j:1}],[67,0]]},
  ()=>{ // a bit of everything
    const st=[[3.9,0]];[[8.2,.3,.8],[13,.9,-.8],[17.8,1.5,.6]].forEach(([x,y,z],i)=>post(st,x,y,z,1.2,i));plank([20.8,1.9,0],[33,3.2,0],1.1,beam);st.push([21.8,0,{j:1}],[24.2,0]);const z=h.hammer(27.4,2.55,1.7,.4,{w:1.3});pass(st,27.4,clear(z),true);st.push([32.2,0]);
    h.biscuit(36.6,3.6,0,3,2.4,2);h.biscuit(40.2,4,.5,3,2.4,2);h.biscuit(43.8,4.4,0,3,2.4,2);st.push([36.4,0,{j:1,run:1,sp:9}],[40.2,.5,{run:1,sp:9}],[43.8,0,{run:1,sp:9}]);flat(45.6,49.2,4.7,0,2.6,shelf);st.push([46.4,0,{j:1}],[48.4,0]);[[53,5.4,-.8],[57.4,6.2,.7]].forEach(([x,y,z],i)=>post(st,x,y,z,1.15,i));flat(59.6,61.4,7,0,2.6,shelf);
    return[...st,[60.6,0,{j:1}],[64.8,0,{j:1}],[67,0]]}
  ]},true);
Sim.maps.push({name:'Loose ends',about:'New and brutal: high in the sky, one ball wide, with walls that split you up.',world,open:true});
})(typeof window!=='undefined'?window:globalThis);

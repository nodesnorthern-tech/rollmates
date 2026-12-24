// The third map for the wheels: no walls, no straight roads. Curves, pipes, swings and a very long way down.
(function(root){
'use strict';
const Sim=root.Sim,Wheels=root.Wheels,{curve,beside}=Sim;
/* Waypoints as in wheels.js: [x, z, speed, wait(S)]. */
const NAMES=['Garden wall','Drainpipes','Twin rails','Empty pool','Whale backs','Swings','Corkscrew','Rolling pipe','Toadstools','Ferris wheels','Down the drawers','The great leap'];
const RISE=[4,3,5,4,3,2,10,3,5,3,3,2];
// a landing, a short ramp and a place to wait for the next ride
const world=Sim.makeWorld(NAMES,RISE,h=>{const{box,cyl,plank,flat,track,pipe,trough}=h,A=Wheels.AX/2,board={look:'board'};
  // a waypoint every couple of metres along a curve
  const ride=(C,v=3.4)=>C.filter((_,i)=>i%2&&i<C.length-1).map(p=>[p[0],p[2],v]);
  return[
  ()=>{ // one winding wall
    const C=curve([[4.8,0,0],[11,.2,.6],[20,1,5.4],[29,1.7,-2.4],[38,2.4,-3],[46,3,4],[54,3.6,3],[63.2,4,0]]);track(C,3.3,{look:'brick',th:1.4});return[...ride(C),[68,0]]},
  ()=>{ // stay on top of the pipe
    flat(4.8,9,0,0,5,board);const a=curve([[8.6,0,0],[18,.6,0],[31,1.4,0]],2.5),b=curve([[36,1.4,0],[44,1.8,1.4],[52,2.3,-1],[59,2.8,0]],2);pipe(a,3.6,{look:'pipe'});flat(30.6,36.4,1.42,0,5,board);pipe(b,3,{look:'pipe',color:1});plank([58.6,2.8,0],[63.2,3,0],4.4,board);
    return[[7,0,3],...ride(a,3),[33.5,0,3],...ride(b,2.6),[61,0,3],[68,0]]},
  ()=>{ // a rail each, and the outside one is longer
    flat(4.8,9.2,0,0,6,board);const C=curve([[9,0,0],[14,.3,0],[22,1.2,4.6],[31,2.2,3],[39,3,-3.4],[47,3.9,-3],[54,4.7,0],[59,5,0]]);for(const s of[-A,A])track(beside(C,s),.95,{look:'rail',th:.35,color:s>0?1:0});flat(58.8,63.4,5,0,6,board);
    return[[7.6,0,3],...ride(C,2.7),[61,0,3],[68,0]]},
  ()=>{ // the bottom is missing: straddle the slot, then swerve round the cans
    flat(4.8,9,0,0,5,board);trough([9,0,0],[21,.5,0],4.6);trough([21,.5,0],[33,1,0],4.6,{skip:k=>k===5});trough([33,1,0],[52,2,0],4.6);
    [[37.5,-1.7],[42.5,1.7],[47.5,-1.7]].forEach(([x,z],i)=>cyl(x,1+(x-33)*.053,z,.8,2.4,{look:'can',color:i}));plank([52,2,0],[63.2,4,0],4,board);
    return[[8,0,3],[15,0,3.4],[20,0,3],[34,0,3],[37.5,1.5,2.6],[42.5,-1.5,2.6],[47.5,1.5,2.6],[51.4,0,2.6],[57,0,3.4],[68,0]]},
  ()=>{ // up and over, five times, on a back that is barely wide enough
    const P=[];for(let x=4.8;x<63.3;x+=1.46){const u=(x-4.8)/58.4,e=Math.min(1,u*8,(1-u)*8);P.push([x,3*u+e*1.05*(1-Math.cos((x-4.8)*.538))*.9,e*1.5*Math.sin(x*.21)])}track(P,2.9,{look:'whale',th:1.6});return[...ride(P,3.2),[68,0]]},
  ()=>{ // it comes to you, then it leaves
    const st=[];let x=4.8,y=0;for(let i=0;i<3;i++){const e=i===0?11:x+7,sp=.6,ph=i*2.1;if(i){flat(x,x+2.2,y,0,5,board);plank([x+2.2,y,0],[x+4.4,y+.7,0],5,board);y+=.7;flat(x+4.4,e,y,0,5,board)}else flat(x,e,y,0,5,board);const cx=e+3.15+2.6,a=h.swing(cx,y-.5,0,{amp:.32,sp,ph,lx:5.2,lz:4.6});
      // step on while it is close and slowing, off again on the other side
      const near=(t,s)=>s*a(t)>.32*.9,on=S=>!(near(S.t+.5,-1)&&near(S.t+2.1,-1)),off=S=>!(near(S.t+.1,1)&&near(S.t+1.7,1));st.push([e-1.6,0,3,on],[(S=>cx+10*Math.sin(a(S.t))),0,4,off]);x=cx+3.15+2.6;st.push([x+1.7,0,5])}
    flat(x,x+2,y,0,5,board);plank([x+2,y,0],[63.3,2,0],4,board);return[...st,[68,0]]},
  ()=>{ // twice round the post
    const P=[[4.8,0,0],[14,.5,0],[24,1.1,0]],cz=9,cx=34;for(let k=0;k<=32;k++){const t=k*Math.PI/8;if(k%2===0)P.push([cx+9*Math.sin(t),1.7+k/32*7.6,cz-9*Math.cos(t)])}P.push([44,9.6,0],[54,9.9,0],[63.2,10,0]);const C=curve(P,1.6);track(C,3.5,{look:'slide'});cyl(cx,-4,cz,1.1,18,{look:'pole'});return[...ride(C,3.4),[68,0]]},
  ()=>{ // it turns under you
    const st=[[7,0,3]];flat(4.8,9,0,0,5,board);[[9,21,.05,.17],[25,38,.95,-.2],[42,54,1.85,.24]].forEach(([a,b,y,w],i)=>{h.log(a,b,y,0,3.6,w,{look:'barrel',color:i});for(let x=a+1;x<b;x+=2.6)st.push([x,0,3]);const e=b+4;if(i<2)plank([b,y+.05,0],[e,y+.85,0],5,board);else plank([b,y+.05,0],[63.3,3,0],4.6,board);st.push([b+2,0,3])});return[...st,[68,0]]},
  ()=>{ // round tops, and none of them in line
    const P=[[7,0,0],[12.6,.4,2.2],[18.2,.9,-.4],[23.8,1.4,-2.6],[29.4,1.9,.2],[35,2.4,2.8],[40.6,2.9,.2],[46.2,3.4,-2.4],[51.8,3.9,0],[57.4,4.4,2]],st=[];flat(4.8,9,0,0,5,board);
    P.forEach(([x,y,z],i)=>{if(!i)return;cyl(x,y-.5,z,2.75,.5,{look:'toadstool',color:i});const[a,b,c]=P[i-1],d=Math.hypot(x-a,z-c),e=2.5/d;plank([a+(x-a)*e,b,c+(z-c)*e],[x-(x-a)*e,y,z-(z-c)*e],3.1,{look:'leaf',th:.3});st.push([x,z,2.8])});plank([59.6,4.4,1.4],[63.3,5,0],3.6,{look:'leaf',th:.3});return[[7,0,2.5],...st,[61.5,.7,3],[68,0]]},
  ()=>{ // the left cabin goes over the top and comes down on the right
    const st=[];let x=4.8,y=0;for(let i=0;i<2;i++){const e=x+7,r=6,cx=e+2.45+r;if(i){flat(x,x+2.2,y,0,5,board);plank([x+2.2,y,0],[x+4.4,y+.7,0],5,board);y+=.7;flat(x+4.4,e,y,0,5,board)}else flat(x,e,y,0,5,board);const T=6.4,f=h.ferris(cx,y,0,r,3.2,3.2,i*2),u=t=>(((t+i*2)%T)+T)%T;
      st.push([e-1.6,0,3,S=>u(S.t)>.5],[cx-r,0,4,S=>{return!(u(S.t)<.5&&right(S,cx))}],[cx+r+4.1,0,5]);x=cx+r+2.45}
    function right(S,cx){const p=world.local(9,S.p[0]),q=world.local(9,S.p[1]);return(p[0]+q[0])/2>cx+3}
    flat(x,x+3,y,0,5,board);plank([x+3,y,0],[63.3,3,0],4,board);return[...st,[68,0]]},
  ()=>{ // every drawer is a little further down
    const st=[[7,0,3]];plank([4.8,0,0],[17,5.6,0],4,board);flat(17,21,5.6,0,4.6,board);st.push([19,0,3]);[[23.8,.7],[29.2,-.7],[34.6,.8],[40,-.8],[45.4,.4]].forEach(([x,z],i)=>{box(x,4.7-i*.9,z,4.9,.9,4.4,{look:'drawer',color:i});st.push([x,z,2.6])});plank([47.9,.7,0],[52,.9,0],4.4,board);plank([52,.9,0],[63.3,3,0],3.6,board);return[...st,[50,0,3],[68,0]]},
  ()=>{ // no brakes
    const C=curve([[4.8,0,0],[10,1.6,0],[17,4.6,0],[20.5,5.4,0],[23,5.4,0],[26,4.6,0],[34,.6,0],[38,-.5,0],[42,.1,0],[45.5,1.3,0]],1.2);track(C,4.2,{look:'chute'});flat(51,59.4,.2,0,9,{look:'net',mat:'soft'});plank([59.4,.2,0],[63.2,2,0],7,board);
    return[...ride(C.filter(p=>p[0]<20),3.4),[22,0,2.5],[45,0,20],[54,0,20],[57.5,0,3],[68,0]]}
  ]},true);
Wheels.maps.push({name:'Sky garden',about:'New: open sky. Winding walls, pipes, twin rails, swings, a corkscrew and one great leap.',world,open:true});
})(typeof window!=='undefined'?window:globalThis);

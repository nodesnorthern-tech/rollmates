// A bot with two thumbs drives the cart through every section. Usage: [MAP=1] node test-wheels.js [section] [seed]
require('./sim.js');require('./wheels.js');require('./maps2.js');require('./maps3.js');const W=globalThis.Wheels,MAP=+process.env.MAP||0,M=W.maps[MAP].world,DISC=[8,5,-1][MAP],FAST=[[2,11],[4,11],[11]][MAP],ICE=[3,9,-1][MAP],only=process.argv[2];let bad=0;
function tryIt(sec,seed,log){const g=W.create({map:MAP,start:sec,mode:'easy'}),S=g.S;S.t=seed*1.37;let k=0,T=0,held=0;const P=M.paths[sec];
  while(T<150){T+=1/120;const L=S.p.map(p=>M.local(sec,p)),V=S.v.map(v=>{const a=sec*Math.PI/2;return[Math.cos(a)*v[0]+Math.sin(a)*v[2],-Math.sin(a)*v[0]+Math.cos(a)*v[2]]});
    const x=(L[0][0]+L[1][0])/2,z=(L[0][2]+L[1][2])/2,fx=L[1][2]-L[0][2],fz=L[0][0]-L[1][0],fl=Math.hypot(fx,fz)||1,h=Math.atan2(fz,fx),w=P[Math.min(k,P.length-1)].slice(),prev=k?P[k-1].map(v=>v):[0,0];if(typeof w[0]==='function')w[0]=w[0](S);if(typeof prev[0]==='function')prev[0]=x;
    let u=[0,0],brake=0;const speed=(V[0][0]+V[1][0])/2*fx/fl+(V[0][1]+V[1][1])/2*fz/fl;
    if(w[0]==='press'){ // put wheel 0 and wheel 1 on their plates
      const[,b,p0,p1]=w,want=Math.atan2(p0[0]-p1[0],p1[1]-p0[1]),cx=(p0[0]+p1[0])/2,cz=(p0[1]+p1[1])/2,dx=cx-x,dz=cz-z,along=dx*fx/fl+dz*fz/fl;let e=Math.atan2(Math.sin(want-h),Math.cos(want-h));
      if(S.k[b]>.97){k++;continue}u=[along*2.5-e*-1*0,along*2.5];const t=e*4;u=[along*2+t,along*2-t];if(Math.abs(along)<.12&&Math.abs(e)<.06)brake=1}
    else{let dx=w[0]-x,dz=w[1]-z,d=Math.hypot(dx,dz);const pw=prev;if(typeof pw[0]==='number'&&d>2.5){const sx=w[0]-pw[0],sz=w[1]-pw[1],sl=Math.hypot(sx,sz)||1,t=Math.max(0,Math.min(1,((x-pw[0])*sx+(z-pw[1])*sz)/sl/sl+2.5/sl));dx=pw[0]+sx*t-x;dz=pw[1]+sz*t-z}
      const wait=w[3]&&w[3](S);if(w[3]&&held===k+1&&wait)brake=1;else if(held===k+1||d<(w[3]?.45:.7)||(!w[3]&&(w[2]||6)>=5&&d<1.3)){if(wait){brake=1;held=k+1}else{k++;continue}}
      let s=w[2]||6,back=0;
      // on a turntable: aim off to cancel the drift
      if(sec===DISC)for(const c of M.colliders)if(c.look==='record'&&c.sec===DISC){const o=M.local(sec,c.p),rx=x-o[0],rz=z-o[2];if(Math.hypot(rx,rz)<c.h[0]){const q=c.at(S.t+.01).q,q0=c.at(S.t).q,om=2*(Math.atan2(q[1],q[3])-Math.atan2(q0[1],q0[3]))/.01,m=Math.hypot(dx,dz)||1,o2=Math.abs(om)>5?0:om;dx=dx/m*3.5-o2*rz;dz=dz/m*3.5+o2*rx;s=Math.min(7,Math.hypot(dx,dz))}}
      const want=Math.atan2(dz,dx);let e=Math.atan2(Math.sin(want-h),Math.cos(want-h));if(Math.abs(e)>2.2&&d<3){e=Math.atan2(Math.sin(e+Math.PI),Math.cos(e+Math.PI));back=1}
      if(w[3]||s<4)s=Math.min(s,d*2.2+.6);if(Math.abs(e)>.6)s=0;else s*=Math.max(.25,1-Math.abs(e)*1.4);if(back)s=-s;const t=Math.max(-3.4,Math.min(3.4,e*(sec===ICE?3:6)));u=[s+t,s-t]}
    // forward keys only: roll, roll back, or brake
    for(let i=0;i<2;i++){const I=S.in[i],c=FAST.includes(sec)?V[i][0]*fx/fl+V[i][1]*fz/fl:S.w[i],e=u[i]-c;I.g=brake||Math.abs(u[i])<.25&&Math.abs(c)<1.2?1:0;I.x=e>.15?1:e<-.15?-1:0}
    g.step(1/120);if(log&&Math.round(T*120)%36===0)console.log(T.toFixed(1),L.map(l=>l.map(v=>v.toFixed(1)).join()).join(' | '),'h',h.toFixed(2),'wp',k,'u',u.map(v=>v.toFixed(1)).join(),'w',S.w.map(v=>v.toFixed(1)).join(),S.gr.map(x=>x>0?'g':'-').join(''),brake?'BRAKE':'');
    if(S.p.flat().some(v=>!isFinite(v)))return{why:'NaN',T,L,k};if(S.best>sec)return{ok:1,T};if(S.dead||S.falls)return{why:'fall',T,L,k}}
  return{why:'time',T,L:S.p.map(p=>M.local(sec,p)),k}}
if(process.argv[3]!==undefined){console.log(tryIt(+only,+process.argv[3],1));process.exit()}
for(let i=0;i<12;i++){if(only!==undefined&&+only!==i)continue;let ok=0,ts=0,f=[];for(let s=0;s<8;s++){const r=tryIt(i,s);if(r.ok){ok++;ts+=r.T}else f.push(r.why+' '+r.T.toFixed(0)+'s '+r.L.map(l=>l.map(v=>v.toFixed(0)).join()).join('/')+' wp'+r.k)}console.log(`${i+1}. ${M.NAMES[i]}: ${ok}/8, ${ok?(ts/ok).toFixed(1)+'s':'-'}`,f.slice(0,3).join(' ; '));if(!ok)bad++}
if(only===undefined||only==='rules'){const t=(n,c,x='')=>{console.log((c?'ok   ':'FAIL ')+n,x);if(!c)bad++},run=(g,s,f)=>{for(let i=0;i<s*120;i++){g.step(1/120);f&&f()}},yaw=S=>Math.atan2(S.p[0][0]-S.p[1][0],S.p[1][2]-S.p[0][2]);
  let g=W.create({}),S=g.S;run(g,1);let a=S.p[0].slice();run(g,3);t('it stands still when nobody drives',Math.hypot(...S.p[0].map((v,k)=>v-a[k]))<.02);
  S.in[0].x=S.in[1].x=1;let mx=0;run(g,2.2,()=>mx=Math.max(mx,Math.abs(Math.hypot(...S.p[0].map((v,k)=>v-S.p[1][k]))-W.AX)));t('both forward goes dead straight',Math.abs(yaw(S))<.002&&S.p[0][0]>-32,S.p[0][0].toFixed(1));t('the axle never stretches',mx<.02,mx.toFixed(4));
  S.in[0].x=S.in[1].x=0;S.in[0].g=S.in[1].g=1;run(g,1);t('brakes stop it',Math.hypot(...S.v[0])<.05);
  g=W.create({});S=g.S;run(g,.5);S.in[0].x=1;S.in[1].g=1;run(g,1.3);t('one rolls, one brakes: it turns on the braked wheel',yaw(S)>.5&&Math.hypot(S.p[1][0]+36,S.p[1][2]+32.85)<.4,yaw(S).toFixed(2));
  g=W.create({});S=g.S;run(g,.5);S.in[0].x=1;S.in[1].x=-1;run(g,1.2);t('opposite ways spins on the spot',Math.abs(yaw(S))>1&&Math.hypot((S.p[0][0]+S.p[1][0])/2+36,(S.p[0][2]+S.p[1][2])/2+34)<.3);
  const hill=(grip)=>{g=W.create({start:5});S=g.S;S.p=[-1.15,1.15].map(z=>W.toWorld(5,[8,1.4,z]).p);S.t=0;S.in[0].g=S.in[1].g=grip;run(g,.4);const x=W.local(5,S.p[0])[0];run(g,.8);return W.local(5,S.p[0])[0]-x};const h1=hill(1),h0=hill(0);t('brakes hold on a slope, letting go rolls back',Math.abs(h1)<.03&&h0<-.05,h1.toFixed(2)+' / '+h0.toFixed(2));
  for(const[late,max]of[[.15,8],[.3,16]]){g=W.create({});S=g.S;run(g,.5);S.in[0].x=1;run(g,late);S.in[1].x=1;run(g,2-late);t('starting '+late+'s apart is a nudge, not a spin',Math.abs(yaw(S))*57.3<max,(Math.abs(yaw(S))*57.3).toFixed(0)+' degrees')}
  g=W.create({mode:'flood'});S=g.S;run(g,1);S.cur=S.best=5;S.p.forEach(p=>p[1]+=30);S.water=S.p[0][1];g.step(1/120);const e=g.ev.find(e=>e.k==='drown');t('rising water: touching it ends the run',!!e&&e.n===5&&S.dead>2);run(g,3.5);t('rising water: back to the very bottom, clock at zero',S.cp===0&&S.best===0&&S.p[0][1]<2&&S.clock<1&&S.water<-7,S.clock.toFixed(1)+' s');
  g=W.create({});S=g.S;const s0=Date.now();S.in[0].x=S.in[1].x=1;run(g,10);t('fast enough to replay online',(Date.now()-s0)/1200<.6,((Date.now()-s0)/1200).toFixed(3)+' ms a step')}
process.exit(bad?1:0)

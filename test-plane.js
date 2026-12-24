// Two test pilots, one with only up and down, one with only left and right, both on keys. Usage: [MAP=0|1] node test-plane.js [section|rules] [seed]
require('./sim.js');require('./plane.js');const{Sim,Plane}=globalThis,{sub,dot,len,rot,add,mul}=Sim.vec,MAP=+(process.env.MAP||0),M=Plane.maps[MAP].world,only=process.argv[2];let bad=0;
function fly(sec,seed,log){const g=Plane.create({map:MAP,start:sec,mode:'easy'}),S=g.S;S.t=seed*1.37;S.sw=seed%2;let T=0;const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  // would the plane hit something on the way to c at this speed?
  const blocked=(path,sp)=>{let s=0,a=S.q;for(const c of path){const d=sub(c,a),L=len(d),u=mul(d,1/(L||1));for(let e=.7;e<L;e+=.7){s+=.7;if(s>22)return 0;const p=add(a,mul(u,e)),t=S.t+s/sp;for(const k of M.colliders){if(!k.at&&!k.on||k.hoop!==undefined||k.on&&!k.on(t))continue;const A=Sim.pose(k,t,S),q=sub(p,A.p);if(dot(q,q)<(k.rad+2.2)**2&&Sim.hit(p,1.75,k,A))return s}}a=c}return 0};
  let think=0,slow=0;while(T<60){T+=1/120;const L=M.rings[S.cur],r=L[S.ring],eta=len(sub(r.at(S.t),S.q))/S.spd,c=r.at(S.t+Math.min(eta,3));
    // line up: aim at a spot in front of the ring first
    const d0=sub(c,S.q),dist=len(d0),side=dot(d0,r.n),lead=r.free||r.gate?0:Math.min(6,dist*.42),aim=side>2?sub(c,mul(r.n,lead)):c,d=sub(aim,S.q);
    const y=turn(S.yaw+S.yr*.22,Math.atan2(d[2],d[0])),want=Math.atan2(d[1]-S.push[1]*.4,Math.hypot(d[0],d[2])),p=Math.max(-.95,Math.min(.95,want))-S.pitch-S.pr*.18;
    if((think-=1/120)<=0){think=.1;const way=[c,...L.slice(S.ring+1,S.ring+3).map(g=>g.at(S.t))],a=blocked(way,Plane.SPEED);slow=a?1:0}
    const A=S.sw?1:0,B=1-A;S.in[A].x=p>.045?1:p<-.045?-1:0;S.in[B].x=y>.05?1:y<-.05?-1:0;S.in[A].g=slow;
    g.step(1/120);if(log&&Math.round(T*120)%30===0)console.log(T.toFixed(2),Sim.vec&&M.local(sec,S.q).map(v=>v.toFixed(1)).join(),'ring',S.ring,'pitch',S.pitch.toFixed(2),slow?'slow':'');
    if(!isFinite(S.q[0]))return{why:'NaN'};if(S.best>sec)return{ok:1,T};if(S.falls)return{why:'crash',at:M.local(sec,S.q).map(v=>v.toFixed(0)).join(),ring:S.ring}}
  return{why:'time',at:M.local(sec,S.q).map(v=>v.toFixed(0)).join(),ring:S.ring}}
if(process.argv[3]!==undefined){console.log(fly(+only,+process.argv[3],1));process.exit()}
if(only!=='rules')for(let i=0;i<12;i++){if(only!==undefined&&+only!==i)continue;let ok=0,ts=0,f=[];for(let s=0;s<10;s++){const r=fly(i,s);if(r.ok){ok++;ts+=r.T}else f.push(`${r.why} ${r.at} r${r.ring}`)}console.log(`${i+1}. ${M.NAMES[i]}: ${ok}/10, ${ok?(ts/ok).toFixed(1)+'s':'-'}`,f.slice(0,4).join(' ; '));if(!ok)bad++}
if(only===undefined||only==='rules'){const t=(n,c,x='')=>{console.log((c?'ok   ':'FAIL ')+n,x);if(!c)bad++},run=(g,s,f)=>{for(let i=0;i<s*120;i++){g.step(1/120);f&&f()}},make=(o={})=>{const g=Plane.create({mode:'hard',...o});run(g,1.4);return g};
  let g=make(),S=g.S,y=S.q[1],w=S.yaw;S.in[0].x=1;run(g,.6);t('the first seat only goes up and down',S.q[1]>y+.4&&Math.abs(S.yaw-w)<.001,(S.q[1]-y).toFixed(2));
  g=make();S=g.S;S.in[1].x=1;run(g,.6);t('the second seat only turns',S.yaw>.3&&S.pitch<=0,S.yaw.toFixed(2));
  g=make();S=g.S;g.swap();S.in[1].x=1;run(g,.6);t('swapped seats swap the controls',S.pitch>.2&&Math.abs(S.yaw)<.001);
  g=make({mode:'easy'});S=g.S;run(g,.8);const a=S.spd;S.in[1].g=1;run(g,1.5);t('either of you can slow down, nobody can stop',S.spd<a*.75&&S.spd>3,S.spd.toFixed(1));
  g=make({start:2,mode:'easy'});S=g.S;S.in[0].x=-1;let crashed=0;run(g,4,()=>{for(const e of g.ev.splice(0))if(e.k==='crash'&&!crashed)crashed=1+e.i});t('flying into the floor is on the up and down pilot',crashed===1,crashed);
  t('a crash puts you back at the last save',S.falls>=1&&S.cur===2);
  g=make({start:0,mode:'mercy'});S=g.S;S.cur=S.best=5;S.q=M.toWorld(5,[20,-30,0]).p;S.q[1]=.3;run(g,1.6);t('No mercy: one crash and it is back to the first ring',S.cur===0&&S.best===0,S.cur);
  g=make({mode:'flood'});S=g.S;S.cur=S.best=4;S.q[1]=.3;run(g,1.4);t('rising water: a crash only costs the section',S.cur===4&&S.q[1]>10,S.cur);S.water=S.q[1]+3;run(g,.1);t('rising water: touching it loses the run',S.dead>2&&g.ev.some(e=>e.k==='drown'));run(g,3.4);t('and you start from the bottom, with the water low again',S.cur===0&&S.water<S.q[1]-8);
  g=make({mode:'easy'});S=g.S;S.q=M.toWorld(0,[30,5,0]).p;run(g,.3);t('a ring you skipped still has to be flown through',S.ring===0);
  const J=JSON.stringify(g.save());g.load(JSON.parse(J));t('a snapshot is small enough to send often',J.length<2500,J.length+' bytes');
  const h=Plane.create({}),q=Plane.create({});for(let i=0;i<360;i++){h.S.in[0].x=q.S.in[0].x=i%90<40?1:-.5;h.S.in[1].x=q.S.in[1].x=i%70<30?1:-1;h.step(1/120);if(i%30===0)q.load(q.save());q.step(1/120)}t('host and guest agree after sending snapshots',len(sub(h.S.q,q.S.q))<.05,len(sub(h.S.q,q.S.q)).toFixed(4));
  const s0=Date.now();g=make();run(g,10);t('fast enough to replay online',Date.now()-s0<900,((Date.now()-s0)/1360).toFixed(3)+' ms a step')}
process.exitCode=bad?1:0;

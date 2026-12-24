// Two chained bots play every section, and the chain rules are checked. Usage: node test.js [section]
require('./sim.js');const Sim=globalThis.Sim,only=process.argv[2];let bad=0;
function tryIt(sec,seed,log){const g=Sim.create({start:sec,mode:'easy'}),S=g.S;S.t=seed*1.37;const k=[0,0],P=Sim.paths[sec],go=[0,0];let T=0;
  const lamps=Sim.colliders.filter(c=>c.sec===sec&&c.swing),lz=(x,t)=>{const c=lamps.find(c=>Math.abs(Sim.local(sec,c.p)[0]-x)<1.2);return c?Sim.local(sec,c.at(t).p)[2]:null};
  while(T<70){T+=1/120;const L=S.p.map(p=>Sim.local(sec,p));
    const lead=seed%2,order=[lead,1-lead];
    for(const i of order){const I=S.in[i],l=L[i],o=L[1-i],w=P[Math.min(k[i],P.length-1)],first=i===lead;let tx=w[0],tz=w[1],sp=w[3]||(w[2]===1?9:6.5);I.g=0;I.c=0;
      const pv=Sim.local(sec,[S.p[i][0]+S.v[i][0],S.p[i][1],S.p[i][2]+S.v[i][2]]),vx=pv[0]-l[0],vz=pv[2]-l[2],air=S.gr[i]<=0;
      if(!air&&k[i]>0&&P[k[i]-1]&&P[k[i]-1][2]>0&&P[k[i]-1][2]<3&&l[0]<P[k[i]-1][0]-.6){k[i]--;go[i]=0;continue}
      const act=w[2]||0;let hold=false;const pw=P[k[i]-1]||[0,0],u=Math.max(0,Math.min(1,(l[0]+1.2-pw[0])/(w[0]-pw[0])));if(sec!==8&&sec!==10&&!air)tz=pw[1]+(w[1]-pw[1])*u;
      if(act===1||act===2){tx=w[0]+2;const here=lz(w[0],S.t),nx=P[k[i]+1]?lz(P[k[i]+1][0],S.t+.55):null,edge=act===2&&here!==null?w[0]+1.9:here!==null?w[0]+1.9:w[0];
        if(here!==null)tz=here;const near=(o[0]>l[0]-3&&S.gr[1-i]>0&&k[1-i]===k[i])||k[1-i]>k[i];
        if(!go[i]){if(!near&&(first||k[1-i]<k[i])&&l[0]>edge-3){hold=true}else if(act===2&&!(k[1-i]>k[i])&&nx!==null&&Math.abs(nx-l[2])>1.6){tx=edge-2.2;sp=3}else if(l[0]>edge-3.5)go[i]=1;else if(l[0]<edge-3.5)tx=edge}
        if(go[i]){sp=9;if(nx!==null&&act===2)tz=nx;if(l[0]>edge-.25&&!air){I.j++;go[i]=0;k[i]++;continue}}}
      else if(act===4){const wi=Sim.winds[0],ph=S.t%(wi.on+wi.off);if(Math.abs(l[0]-w[0])<1.3){if(ph<.25)k[i]++;else{hold=true}}else sp=8.5}
      else if(act===3){if(Math.abs(l[0]-w[0])<1)hold=true;if(l[1]>5)k[i]++}
      else if(l[0]>w[0]-.6&&!air||l[0]>w[0]+.5){k[i]++;continue}
      if(sec===4&&l[0]<49){const c=Sim.colliders.filter(c=>c.sec===4&&c.look==='can').map(c=>Sim.local(4,c.at(S.t).p)).filter(p=>p[0]>l[0]-2&&p[0]<Math.max(l[0],o[0])+15).sort((a,b)=>a[0]-b[0])[0];tx=l[0]+4;tz=c?(c[2]>1?-1.7:c[2]<-1?1.7:2.9):tz}
      if(sec===10&&!air)for(const c of Sim.colliders)if(c.look==='sweep'){const A=c.at(S.t+.22),q=A.q,rx=S.p[i][0]+S.v[i][0]*.22-A.p[0],rz=S.p[i][2]+S.v[i][2]*.22-A.p[2],ax=1-2*(q[1]*q[1]+q[2]*q[2]),az=2*(q[0]*q[2]-q[1]*q[3]);if(Math.abs(S.p[i][1]-A.p[1])<1.5&&Math.abs(rx*ax+rz*az)<6&&Math.abs(rx*az-rz*ax)<.9){I.j++;break}}
      // stay within reach of the partner
      if(!air&&!go[i]&&l[0]-o[0]>3.2&&!act)hold=true;if(!first&&!air&&!go[i]&&o[0]-l[0]<1.7&&o[0]>l[0]&&!act&&Math.abs(o[2]-l[2])<1.5){if(o[0]-l[0]<1.7)hold=true;else sp=3.5}if(!first&&!air&&!go[i]&&act&&sec!==1&&o[0]-l[0]<1.7&&o[0]>=l[0]-.3&&k[1-i]<=k[i]&&l[0]>2)hold=true;
      if(!air&&S.gr[1-i]<=0&&S.off[1-i]>.8&&o[1]<l[1]-1.5)I.g=1;if(air&&S.off[i]>.6&&o[1]>l[1]+1)I.c=1;
      if(hold){I.x=I.z=0;I.g=1;continue}
      if(air)sp=Math.max(sp,8.5);let dx=tx-l[0],dz=tz-l[2],d=Math.hypot(dx,dz)||1,s=act||air?sp:Math.min(sp,d*3+1.5),ex=dx/d*s-vx,ez=dz/d*s*1.0-vz;ez=Math.max(-5,Math.min(5,dz*3.5))-vz;if(d>2&&!air)ex=s*(Math.abs(dz)>1?.5:1)-vx;
      const a=sec*Math.PI/2,c=Math.cos(a),n=Math.sin(a),m=Math.max(.35,Math.hypot(ex,ez));I.x=(c*ex-n*ez)/m;I.z=(n*ex+c*ez)/m}
    g.step(1/120);if(log&&Math.round(T*120)%36===0)console.log(T.toFixed(1),L.map(l=>l.map(v=>v.toFixed(1)).join(',')).join(' | '),k.join('/'),S.gr.map(x=>x>0?'g':'-').join(''));
    if(S.p.flat().some(v=>!isFinite(v)))return{why:'NaN',T,L,k};
    if(S.cur>sec||S.best>sec)return{ok:true,T};if(S.dead||sec===0&&S.falls)return{ok:false,T,L,k,why:'fall'}}
  return{ok:false,T,L:S.p.map(p=>Sim.local(sec,p)),k,why:'time'}}
if(process.argv[3]!==undefined){console.log(tryIt(+only,+process.argv[3],1));process.exit()}
const tot=[];for(let i=0;i<12;i++){if(only!==undefined&&+only!==i)continue;let ok=0,ts=0,f=[];for(let s=0;s<10;s++){const r=tryIt(i,s);if(r.ok){ok++;ts+=r.T}else f.push(r.why+' '+r.L.map(l=>l.map(v=>v.toFixed(0)).join(',')).join('/')+' wp'+r.k)}
  console.log(`${i+1}. ${Sim.NAMES[i]}: ${ok}/10, ${ok?(ts/ok).toFixed(1)+'s':'-'}`,f.slice(0,3).join(' ; '));if(!ok)bad++}
const t=(n,c,x='')=>{console.log((c?'ok   ':'FAIL ')+n,x);if(!c)bad++};
const run=(g,s,f)=>{for(let i=0;i<s*120;i++){g.step(1/120);f&&f()}},dist=S=>Math.hypot(...S.p[0].map((v,k)=>v-S.p[1][k]));
let g=Sim.create({mode:'easy'}),S=g.S,m=0;S.in[0].x=1;S.in[1].x=-1;run(g,3,()=>m=Math.max(m,dist(S)));t('pulling apart never stretches the chain past its length',m<Sim.LEN*1.04,m.toFixed(2));
// hanging off the first cushion of section 4
g=Sim.create({mode:'easy',start:3});S=g.S;run(g,.3);const edge=Sim.toWorld(3,[0,.9,-4.2]).p,out=Sim.toWorld(3,[0,.9,-6.6]).p;S.p=[edge.slice(),out.slice()];S.v=[[0,0,0],[0,0,0]];S.n=S.n.map((_,k)=>edge.map((v,j)=>v+(out[j]-v)*(k+1)/(S.n.length+1)));S.nv=S.n.map(()=>[0,0,0]);S.in[0].g=1;run(g,4);
t('a gripping partner holds the hanging one',!S.dead&&S.p[0][1]>S.p[1][1]+3,S.p.map(p=>p[1].toFixed(1)).join('/'));S.in[1].c=1;let up=0;run(g,6,()=>{if(S.gr[1]>0&&S.p[1][1]>S.p[0][1]-.3)up=1;if(up)S.in[1].c=0});t('holding jump climbs back up',up&&S.saves[0]>=1&&!S.dead,S.p.map(p=>p[1].toFixed(1)).join('/'));
g=Sim.create({mode:'easy',start:3});S=g.S;S.p=[edge.slice(),out.slice()];S.n=S.n.map((_,k)=>edge.map((v,j)=>v+(out[j]-v)*(k+1)/(S.n.length+1)));S.nv=S.n.map(()=>[0,0,0]);run(g,4);t('without grip you both go',S.falls>=1);
const at=(S,sec,l)=>{S.p=[l,[l[0],l[1],l[2]+2]].map(q=>Sim.toWorld(sec,q).p);S.n=S.n.map((_,k)=>S.p[0].map((v,j)=>v+(S.p[1][j]-v)*(k+1)/(S.n.length+1)));S.nv=S.n.map(()=>[0,0,0]);S.v=[[0,0,0],[0,0,0]];S.gr=[0,0]};
const pad=n=>{const o=Sim.origin(n),a=n*Math.PI/2;return[0,1].map(i=>[o[0]-Math.sin(a)*(i*2-1),o[1]+1,o[2]+Math.cos(a)*(i*2-1)])},put=(S,n)=>{S.p=pad(n);S.n=S.n.map((_,k)=>S.p[0].map((v,j)=>v+(S.p[1][j]-v)*(k+1)/(S.n.length+1)));S.nv=S.n.map(()=>[0,0,0]);S.v=[[0,0,0],[0,0,0]]};
g=Sim.create({mode:'hard'});S=g.S;put(S,2);run(g,1);const c2=S.cp;put(S,3);run(g,1);t('Difficult saves only at every third cushion',c2===0&&S.cp===3,c2+' then '+S.cp);
put(S,5);run(g,1);at(S,5,[20,-2,20]);run(g,4);t('a fall puts you back at the last save',S.falls===1&&S.p[0][1]>Sim.origin(3)[1]&&Math.abs(S.p[0][1]-Sim.origin(3)[1])<1.5,S.falls+' falls');
g=Sim.create({mode:'hard'});S=g.S;put(S,1);run(g,1);at(S,1,[20,-3,20]);run(g,4);t('an early fall to the floor puts you back at the start',S.falls===1&&Math.hypot(S.p[0][0]-Sim.origin(0)[0],S.p[0][2]-Sim.origin(0)[2])<3,S.falls+' falls');
g=Sim.create({mode:'mercy'});S=g.S;put(S,4);run(g,1);at(S,4,[20,-3,20]);run(g,5);t('No mercy leaves you on the floor',S.cp===0&&!S.dead&&S.falls===1&&S.p[0][1]<2,S.p[0][1].toFixed(1));
g=Sim.create({mode:'hard'});S=g.S;put(S,12);run(g,1);t('both on the last cushion wins',S.done);
// rising water: one life. A fall is survivable, no cushion saves, the water ends the run
{g=Sim.create({mode:'flood'});S=g.S;S.best=6;t('rising water: no cushion saves',!Sim.saves('flood',3)&&!Sim.saves('flood',6));S.p.forEach(p=>{p[0]=0;p[2]=-20;p[1]=14});S.n.forEach(p=>{p[0]=0;p[2]=-20;p[1]=14});S.high=14;run(g,3);t('rising water: a fall leaves you where you land',!S.dead&&S.p[0][1]<2);S.water=S.p[0][1];g.step(1/120);t('rising water: touching it loses the run',S.dead>2&&S.cp===0&&S.best===0)}
// hanging over an edge: the chain lies over it, never jumps through it, and comes to rest
{const o=Sim.origin(4),N=Sim.NODES;g=Sim.create({mode:'mercy'});S=g.S;S.p=[[o[0],o[1]+Sim.R,o[2]+1.5],[o[0],o[1]+Sim.R,o[2]+4.9]];S.n=S.n.map((_,k)=>[o[0],o[1]+.3,o[2]+1.5+3.4*(k+1)/(N+1)]);S.in[0].g=1;S.v[1]=[0,0,5];let long=0,un=0;run(g,3,()=>{let l=0,a=S.p[0];for(const b of[...S.n,S.p[1]]){l+=Math.hypot(...b.map((v,k)=>v-a[k]));a=b}long=Math.max(long,l/S.len);un+=g.ev.splice(0).filter(e=>e.k==='unsnag').length});t('a hanging chain lies over the edge and never jumps through it',!un&&long<1.09&&S.p[0][1]-S.p[1][1]>1.5,(long*100).toFixed(0)+'%')}
// one falls off each side: the chain lies over the thing, you hold each other up, and both can climb back on top
for(const[name,sec,x,y,half,z]of[['ruler',0,40,5.35,.75,0],['book',0,54,6.4,1.8,0],['beam',9,40,3.65,2.2,0],['shelf',6,22,1.8,1.8,4.2]])for(const a of[0,1]){const N=Sim.NODES,W=(a,b,c)=>Sim.toWorld(sec,[a,b,c]).p,h=half+1.1;g=Sim.create({mode:'mercy'});S=g.S;S.p=[W(x,y+.5,z-h),W(x+.4,y+.5,z+h)];S.n=S.n.map((_,k)=>W(x,y+.7,z+h*(2*(k+1)/(N+1)-1)));S.g=S.n.map(p=>p.slice());const ly=i=>Sim.local(sec,S.p[i])[1];
  run(g,3);const held=S.both&&ly(0)>y-5&&ly(1)>y-5&&Math.hypot(...S.v[0])<2,b=1-a;const up=i=>{S.in[i].c=1;let u=0;for(let q=0;q<360&&!u;q++){g.step(1/120);if(S.gr[i]>0&&ly(i)>y+.3)u=1}S.in[i].c=0;S.in[i].g=1;return u};const u1=up(a);run(g,.5);const u2=up(b);run(g,.6);t('hanging on both sides of the '+name+': held, then both climb up',held&&u1&&u2&&ly(0)>y&&ly(1)>y,[!!held,u1,u2,ly(0).toFixed(1),ly(1).toFixed(1)].join())}
// the chain used to hook under the first ruler and cut jumps to a quarter of their height
{let low=9;for(const back of[1.7,3,4.5])for(const sag of[-2,0,2])for(let x=36;x<47;x+=2){g=Sim.create({mode:'mercy'});S=g.S;const y=x=>4.8+(x-30.2)/17.8+.82;S.p=[Sim.toWorld(0,[x,y(x),0]).p,Sim.toWorld(0,[x-back,y(x-back),0]).p];S.n=S.n.map((_,k)=>S.p[0].map((v,j)=>v+(S.p[1][j]-v)*(k+1)/(S.n.length+1)+(j===2?sag*Math.sin((k+1)/(S.n.length+1)*3.14):0)));S.in[0].g=S.in[1].g=1;run(g,.6);const y0=S.p[0][1];S.in[0].j++;S.in[0].g=0;let h=0;run(g,.6,()=>h=Math.max(h,S.p[0][1]-y0));low=Math.min(low,h)}t('nothing holds back a jump on the first ruler',low>2.3,'lowest '+low.toFixed(2))}
const s0=Date.now();g=Sim.create({});run(g,20);t('fast enough to replay online',Date.now()-s0<2500,(Date.now()-s0)/2400+' ms a step');
process.exit(bad?1:0);

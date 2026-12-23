// A bot plays every section with two alternating hamsters. Usage: node test.js [section]
require('./sim.js');const Sim=globalThis.Sim,only=process.argv[2];let bad=0;
function tryIt(i,seed,log){const S=Sim.create({start:i});S.t=seed*1.37;S.ev=[];let k=0,who=0,next=0,T=0,jumpAt=-1;const P=Sim.paths[i];
  while(T<75){T+=1/120;S.step(1/120);if(S.dead||S.falls)return{ok:false,T,x:Sim.local(i,S.p),k,why:S.ev.at(-1).k};if(S.cp>i)return{ok:true,T};
    const l=Sim.local(i,S.p),w=P[Math.min(k,P.length-1)],sp=w[3]||5;
    if(i===10&&S.ground>0)for(const c of Sim.colliders)if(c.look==='sweep'){const g=c=>{const A=c.at(S.t+.3),B=Sim.local(10,A.p),q=A.q,a=c.at(S.t).p;const rel=[S.p[0]+S.v[0]*.3-a[0],0,S.p[2]+S.v[2]*.3-a[2]];const ax=[1-2*(q[1]*q[1]+q[2]*q[2]),0,2*(q[0]*q[2]-q[1]*q[3])];const al=rel[0]*ax[0]+rel[2]*ax[2];return Math.abs(al)<6.2?Math.abs(rel[0]*ax[2]-rel[2]*ax[0]):9};if(g(c)<1){S.jump(0);S.jump(1);break}}
    // jump kinds: 1 at an edge, 2 and 3 wait for the swinging lamp ahead to line up
    let hold=false;
    if(w[2]>=2){const tx=P[k+1][0],lamps=Sim.colliders.filter(c=>c.sec===i&&c.swing),find=x=>lamps.find(c=>Math.abs(Sim.local(i,c.at(0).p)[0]-x)<1),nx=find(tx),me=find(w[0]),z=c=>c?Sim.local(i,c.at(S.t+.55).p)[2]:0;const myz=me?Sim.local(i,c0(me,S.t))[2]:0;
      const edge=(me?w[0]+1.9:w[0]);const lined=Math.abs(z(nx)-l[2])<1.5;hold=!lined;
      if(l[0]>w[0]-1&&lined)S.go=1;const tgt=S.go?[tx,z(nx)]:[w[0],me?myz:0];
      if(S.go&&l[0]>edge-.3&&S.ground>0){S.jump(0);S.jump(1);S.go=0;k++;continue}
      steer(tgt,S.go?6:sp)}
    else{if(w[2]===1&&l[0]>w[0]-.2&&S.ground>0){S.jump(0);S.jump(1);k++;continue}
      if(!w[2]&&Math.hypot(l[0]-w[0],l[2]-w[1])<1.1||!w[2]&&l[0]>w[0]+.6){k++;continue}
      steer([w[0]+(w[2]?2:0),w[1]],sp)}
    function steer(t,sp){if(T<next)return;if(S.ground<=0)sp=Math.max(sp,6.5);
      if(i===4){const c=Sim.colliders.filter(c=>c.sec===4&&c.look==='can').map(c=>Sim.local(4,c.at(S.t).p)).filter(p=>p[0]>l[0]-1.5&&p[0]<l[0]+13).sort((a,b)=>a[0]-b[0])[0];if(c&&l[0]<50)t=[l[0]+4,c[2]>1?-1.7:c[2]<-1?1.7:2.9];}
let dx=t[0]-l[0],dz=t[1]-l[2],d=Math.hypot(dx,dz)||1;const v=Sim.local(i,[S.p[0]+S.v[0],S.p[1],S.p[2]+S.v[2]]);const vx=v[0]-l[0],vz=v[2]-l[2],s=Math.min(sp,d*2.2),ex=dx/d*s-vx,ez=dz/d*s-vz;
      if(Math.hypot(ex,ez)>.7){const a=-0+i*Math.PI/2,c=Math.cos(a),n=Math.sin(a);S.push(who,c*ex-n*ez,n*ex+c*ez);who=1-who;next=T+.12}}}
  return{ok:false,T,x:Sim.local(i,S.p),k,why:'time'}}
function c0(c,t){return c.at(t).p}
for(let i=0;i<12;i++){if(only!==undefined&&+only!==i)continue;let ok=0,ts=0,f=[];for(let s=0;s<12;s++){const r=tryIt(i,s);if(r.ok){ok++;ts+=r.T}else f.push(r.why+'@'+r.x.map(v=>v.toFixed(1))+' wp'+r.k)}
  console.log(`${i+1}. ${Sim.NAMES[i]}: ${ok}/12, ${ok?(ts/ok).toFixed(1)+'s':'-'}`,f.slice(0,3).join(' | '));if(!ok)bad++}
// rules
const t=(n,c)=>{console.log((c?'ok   ':'FAIL ')+n);if(!c)bad++};
let S=Sim.create();for(let i=0;i<60;i++)S.step(1/120);const run=n=>{for(let i=0;i<n;i++)S.step(1/120)};
S.jump(0);run(12);S.jump(1);let top=0;for(let i=0;i<100;i++){S.step(1/120);top=Math.max(top,S.p[1])}t('jumps 0.1s apart make a full jump',top>2.8);
run(120);S.jump(0);run(60);S.jump(1);top=0;for(let i=0;i<60;i++){S.step(1/120);top=Math.max(top,S.p[1])}t('jumps 0.5s apart stay small',top<1.6);
for(let i=0;i<4;i++)S.push(0,1,0);t('four shoves alone do not burst',!S.dead);S.push(1,-1,0);S.push(0,1,0);t('partner resets the cracks',S.streak===1);for(let i=0;i<4;i++)S.push(0,1,0);t('five in a row burst and blame hamster 1',S.dead>0&&S.popped[0]===1);run(240);t('respawns after a burst',!S.dead);
S=Sim.create({mode:'mercy',start:4});S.v=[0,0,0];S.p=[20,40,0];run(700);t('no mercy: you land and stay down',S.p[1]<12&&!S.dead&&S.falls<=1);
process.exit(bad?1:0);

// Two chained bots on the later maps. Usage: [MAP=1|2] node test-maps2.js [section] [seed]
require('./sim.js');require('./wheels.js');require('./maps2.js');require('./maps4.js');const Sim=globalThis.Sim,MAP=+(process.env.MAP||1),M=Sim.maps[MAP].world,only=process.argv[2];let bad=0;
function tryIt(sec,seed,log){const g=Sim.create({map:MAP,start:sec,mode:'easy'}),S=g.S,P=M.paths[sec];S.t=seed*1.37;let k=0,T=0;const lead=seed%2,at=[-1,-1],phase=[0,0],rose=[0,0],stay=[-1,-1],a=sec*Math.PI/2,C=Math.cos(a),N=Math.sin(a);
  const vel=v=>[C*v[0]+N*v[2],v[1],-N*v[0]+C*v[2]],spot=(i,who)=>{const s=P[i],o=s[2]||{};if(o.f&&who!==undefined&&who!==lead)return o.f;return o.at?o.at(S.t):[s[0],s[1]]};
  const ground=(p)=>M.colliders.some(c=>{if(c.on&&!c.on(S.t))return false;const A=Sim.pose(c,S.t,S);return Sim.hit(p,.3,c,A)});
  while(T<100){T+=1/120;const L=S.p.map(p=>M.local(sec,p));
    const f=1-lead,want=[0,0];
    // leader moves on once the partner has caught up
    {const n=P[k+1],o=n&&n[2]||{},near=k&&stay[f]===k-1&&at[f]===k-1?true:k&&(P[k][2]||{}).f?at[f]===k:Math.hypot(L[f][0]-(k?spot(k-1,f)[0]:L[f][0]),L[f][2]-(k?spot(k-1,f)[1]:L[f][2]))<1;if(n&&at[lead]===k&&near&&S.gr[f]>0&&(!k||at[f]>=k-1)&&(!o.w||o.w(S)))k++}
    want[lead]=k;want[f]=at[lead]===k&&k&&(P[k][2]||{}).f?k:Math.max(-1,k-1);
    for(const i of[0,1]){const I=S.in[i],l=L[i],j=want[i];I.x=I.z=0;I.g=1;I.c=0;const v=vel(S.v[i]),air=S.gr[i]<=0;
      if(air&&S.off[i]>.5&&L[1-i][1]>l[1]+1.4&&S.gr[1-i]>0||S.climb[i]>0){I.c=1}
      if(j<0){continue}
      const o=P[j][2]||{},[x,z]=spot(j,i);let tx=x,tz=z,sp=o.sp||7.5;
      if(at[i]>j)at[i]=j-1;
      // climbed straight up to the partner: that counts as being there
      if(S.climb[i]>0)rose[i]=1;const was=rose[i];if(!air)rose[i]=0;
      if(was&&i===f&&!air&&at[lead]===k&&at[i]<k-1&&Math.abs(l[1]-L[lead][1])<.6&&Math.hypot(l[0]-L[lead][0],l[2]-L[lead][2])<3.4){at[i]=stay[i]=k-1;phase[i]=0;continue}
      if(at[i]===j&&stay[i]===j)continue;
      const d=Math.hypot(x-l[0],z-l[2]);
      if(at[i]===j){if(d>1.1||air&&S.off[i]>.25&&!o.m&&d>.7){at[i]=j-1;phase[i]=0}else{if(o.m||d>.5){I.g=0;const ex=(tx-l[0])*4-v[0],ez=(tz-l[2])*4-v[2],m=Math.max(.5,Math.hypot(ex,ez));I.x=(C*ex-N*ez)/m;I.z=(N*ex+C*ez)/m}continue}}
      // partner waits until the leader has made room
      if(i===f&&!o.f&&at[lead]<k&&Math.hypot(L[lead][0]-l[0],L[lead][2]-l[2])<3.4&&!(o.run)){if(!air)continue}
      {const w=o.fw||o.w,b=spot(Math.max(0,j-1),i);if(i===f&&w&&!o.at&&!o.run&&at[i]<j&&!air&&phase[i]===0&&!w(S)&&(o.fw&&x-l[0]>2||Math.hypot(b[0]-l[0],b[1]-l[2])<1.2))continue}
      phase[i]=phase[i]||1;if(d<.55&&!air){at[i]=j;phase[i]=0;continue}
      if(o.via&&phase[i]===1){tx=o.via[0];tz=o.via[1];if(v[1]>9)phase[i]=2}
      if(o.air&&phase[i]===1){tx=o.air[0];tz=o.air[1];if(l[1]>o.air[2])phase[i]=2}
      I.g=0;const dx=tx-l[0],dz=tz-l[2],D=Math.hypot(dx,dz)||1;let s=Math.min(sp,D*4.5+.4),ex,ez;
      if(air){const base=-.2,ty=o.via&&phase[i]===1?0:0;let tl=.35;const yT=(()=>{let y=null;for(let q=l[1]+3;q>l[1]-8;q-=.3){const w=M.toWorld(sec,[tx,q,tz]).p;if(ground(w)){y=q+.9;break}}return y})();if(yT!==null){const D2=v[1]*v[1]+50*(l[1]-yT);tl=D2>0?Math.max(.12,(v[1]+Math.sqrt(D2))/25):.2}s=Math.min(10,D/tl)}
      ex=dx/D*s-v[0];ez=dz/D*s-v[2];const m=Math.max(.5,Math.hypot(ex,ez));I.x=(C*ex-N*ez)/m;I.z=(N*ex+C*ez)/m;
      // jump where the floor ends
      if(!air&&(o.j||o.via||o.air)&&D>1.2){const u=M.toWorld(sec,[l[0]+dx/D*.5,l[1]-.75,l[2]+dz/D*.5]).p;if(!ground(u)){I.j=(I.j||0)+1}else if(o.up&&D<2.4)I.j++}}
    g.step(1/120);if(log&&Math.round(T*120)%36===0)console.log(T.toFixed(1),L.map(l=>l.map(v=>v.toFixed(1)).join()).join(' | '),'k',k,'at',at.join(),S.gr.map(x=>x>0?'g':'-').join(''),S.climb.map(x=>x?'c':'-').join(''));
    if(S.p.flat().some(v=>!isFinite(v)))return{why:'NaN',T,L,k};if(S.best>sec)return{ok:1,T};if(S.dead||S.falls)return{why:'fall',T,L,k}}
  return{why:'time '+at,T,L:S.p.map(p=>M.local(sec,p)),k}}
if(process.argv[3]!==undefined){console.log(tryIt(+only,+process.argv[3],1));process.exit()}
for(let i=0;i<12;i++){if(only!==undefined&&!only.split(',').includes(String(i)))continue;let ok=0,ts=0,f=[];for(let s=0;s<6;s++){const r=tryIt(i,s);if(r.ok){ok++;ts+=r.T}else f.push(r.why+' '+r.T.toFixed(0)+'s '+r.L.map(l=>l.map(v=>v.toFixed(0)).join()).join('/')+' k'+r.k)}console.log(`${i+1}. ${M.NAMES[i]}: ${ok}/6, ${ok?(ts/ok).toFixed(1)+'s':'-'}`,f.slice(0,3).join(' ; '));if(!ok)bad++}
process.exit(bad?1:0)

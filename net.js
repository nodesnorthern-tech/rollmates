// Finds the other player and opens a direct connection. The two browsers swap one encrypted hello through
// public message relays (any one of them is enough), then talk to each other directly.
(root=>{
const RELAYS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const ICE=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}];
const te=new TextEncoder(),td=new TextDecoder(),rid=()=>[...crypto.getRandomValues(new Uint8Array(10))].map(b=>b.toString(16).padStart(2,'0')).join('');
// one relay: just enough MQTT 3.1.1 to subscribe to a topic and publish to it
function relay(url,topic,sub,onmsg,onready){
  let ws=null,dead=false,ready=false,wait=2000,ping,retry,buf=new Uint8Array(0);
  const str=s=>{const b=typeof s==='string'?te.encode(s):s;return[b.length>>8,b.length&255,...b]};
  const packet=(type,body)=>{let n=body.length;const len=[];do{let d=n%128;n=Math.floor(n/128);if(n)d|=128;len.push(d)}while(n);if(ws&&ws.readyState===1)ws.send(new Uint8Array([type,...len,...body]))};
  const open=()=>{if(dead)return;try{ws=new WebSocket(url,'mqtt')}catch{return again()}const me=ws;ws.binaryType='arraybuffer';buf=new Uint8Array(0);
    const slow=setTimeout(()=>{if(!ready)me.close()},10000);
    ws.onopen=()=>packet(0x10,[...str('MQTT'),4,2,0,240,...str('rm'+rid())]);
    ws.onmessage=e=>{const a=new Uint8Array(e.data),b=new Uint8Array(buf.length+a.length);b.set(buf);b.set(a,buf.length);buf=b;
      for(;;){let i=1,n=0,m=1,d;if(buf.length<2)return;do{if(i>=buf.length)return;d=buf[i++];n+=(d&127)*m;m*=128}while(d&128);if(n>65536)return me.close();if(buf.length<i+n)return;
        const type=buf[0]>>4,p=buf.slice(i,i+n);buf=buf.slice(i+n);
        if(type===2){if(p[1]!==0)return me.close();packet(0x82,[0,1,...str(topic+sub),0])}
        else if(type===9){if(p[2]>2)return me.close();ready=true;wait=2000;clearInterval(ping);ping=setInterval(()=>packet(0xc0,[]),50000);onready()}
        else if(type===3){const k=(p[0]<<8)+p[1];onmsg(p.slice(2+k))}}};
    ws.onclose=()=>{clearTimeout(slow);clearInterval(ping);ready=false;if(ws===me)again()};ws.onerror=()=>{}};
  // back off, so a struggling relay is never hammered
  const again=()=>{if(dead)return;clearTimeout(retry);retry=setTimeout(open,wait*(1+Math.random()*.3));wait=Math.min(60000,wait*2)};
  open();
  return{send(to,b){if(ready)packet(0x30,[...str(topic+to),...b])},close(){dead=true;clearTimeout(retry);clearInterval(ping);if(ws)ws.close()}}}
// the room code becomes both the address and the key, so relays only ever see scrambled bytes
async function secret(code){const base=await crypto.subtle.importKey('raw',te.encode(code),'PBKDF2',false,['deriveBits']),bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode('rollmates-room-1'),iterations:200000},base,384));
  return{topic:'rollmates/'+[...bits.slice(0,16)].map(b=>b.toString(16).padStart(2,'0')).join('')+'/',key:await crypto.subtle.importKey('raw',bits.slice(16),'AES-GCM',false,['encrypt','decrypt'])}}
function link(code,sub,onmsg,onready){let all=[],closed=false,key;const seen=new Set();
  secret(code).then(s=>{if(closed)return;key=s.key;all=RELAYS.map(u=>relay(u,s.topic,sub,async b=>{try{const m=JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))));if(closed||!m||typeof m!=='object'||seen.has(m.u))return;seen.add(m.u);if(seen.size>500)seen.clear();onmsg(m)}catch{}},onready))});
  return{async send(to,o){if(!key)return;const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,te.encode(JSON.stringify({...o,u:rid()})))),b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);for(const r of all)r.send(to,b)},close(){closed=true;all.forEach(r=>r.close())}}}
const gathered=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,2500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
const events=o=>{const f={};o.on=(k,g)=>{(f[k]||=[]).push(g);return o};o.fire=(k,x)=>(f[k]||[]).forEach(g=>g(x));return o};
function wrap(pc,metadata){const c=events({pc,metadata,open:false,dataChannel:null,send(o){if(c.open)try{c.dataChannel.send(JSON.stringify(o))}catch{}},
    close(){const was=c.open;c.open=false;if(c.ended)return;c.ended=true;try{c.dataChannel?.close()}catch{}pc.close();if(was)c.fire('close')}});
  c.use=dc=>{c.dataChannel=dc;const up=()=>{if(c.open||c.ended)return;c.open=true;c.fire('open')};dc.onopen=up;dc.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch{return}c.fire('data',d)};dc.onclose=()=>c.close();if(dc.readyState==='open')up()};
  pc.addEventListener('connectionstatechange',()=>{if(['failed','closed'].includes(pc.connectionState))c.close()});return c}
// host: 'open' once a relay answers, 'connection' per player, check(meta) may return a reason to refuse
function host(code,check){const calls=new Map(),h=events({destroyed:false});let up=false;
  const giveUp=setTimeout(()=>{if(!up)h.fire('error',{type:'relays'})},15000);
  const l=link(code,'h',async m=>{if(typeof m.id!=='string'||m.id.length>40)return;
    if(m.t==='?')return l.send(m.id,{t:'here'});
    if(m.t!=='offer'||typeof m.sdp!=='string')return;
    if(calls.has(m.id)){const a=calls.get(m.id);if(a)l.send(m.id,a);return}
    const no=check(m.meta||{});if(no)return l.send(m.id,{t:'no',why:no});
    if(calls.size>40)calls.clear();calls.set(m.id,null);
    try{const pc=new RTCPeerConnection({iceServers:ICE}),c=wrap(pc,m.meta||{});pc.ondatachannel=e=>{h.fire('connection',c);c.use(e.channel)};setTimeout(()=>{if(!c.open)c.close()},30000);
      await pc.setRemoteDescription({type:'offer',sdp:m.sdp});await pc.setLocalDescription(await pc.createAnswer());await gathered(pc);const a={t:'answer',sdp:pc.localDescription.sdp};calls.set(m.id,a);l.send(m.id,a)}catch{calls.delete(m.id)}
  },()=>{if(!up&&!h.destroyed){up=true;clearTimeout(giveUp);h.fire('open')}});
  h.destroy=()=>{h.destroyed=true;clearTimeout(giveUp);l.close()};return h}
// guest: ask whether the room exists, then send the offer until it is answered
function join(code,meta){const j=events({destroyed:false}),id=rid();let up=false,here=false,offer=null,done=false,miss=0;
  const pc=new RTCPeerConnection({iceServers:ICE}),c=wrap(pc,meta);c.use(pc.createDataChannel('game',{ordered:false}));
  const stop=()=>{clearInterval(tick);clearTimeout(end);clearTimeout(miss)},fail=type=>{if(done)return;done=true;stop();j.fire('error',{type})};
  const say=()=>{if(!up||done)return;l.send('h',{t:'?',id});if(here&&offer)l.send('h',{t:'offer',id,sdp:offer,meta})};
  const l=link(code,id,async m=>{if(done)return;if(m.t==='here'&&!here){here=true;say()}else if(m.t==='no')fail(m.why);
    else if(m.t==='answer'&&pc.signalingState==='have-local-offer'){clearInterval(tick);try{await pc.setRemoteDescription({type:'answer',sdp:m.sdp})}catch{fail('blocked')}}},()=>{if(!up){up=true;miss=setTimeout(()=>{if(!here)fail('missing')},9000)}say()});
  const tick=setInterval(say,2500),end=setTimeout(()=>fail(!up?'relays':!here?'missing':'blocked'),20000);
  c.on('open',()=>{done=true;stop();l.close();j.fire('open',c)});
  (async()=>{try{await pc.setLocalDescription(await pc.createOffer());await gathered(pc);offer=pc.localDescription.sdp;say()}catch{fail('blocked')}})();
  j.destroy=()=>{j.destroyed=true;done=true;stop();l.close();c.close()};return j}
root.Net={host,join,RELAYS};
})(globalThis);

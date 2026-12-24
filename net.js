// Finds the other player and opens a direct connection. The two browsers swap one encrypted hello through
// public message relays (any one of them is enough), then talk to each other directly. If their networks refuse a
// direct connection, the game itself travels through a relay, scrambled the same way.
(root=>{
const RELAYS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const ICE=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}];
const te=new TextEncoder(),td=new TextDecoder(),rid=()=>[...crypto.getRandomValues(new Uint8Array(10))].map(b=>b.toString(16).padStart(2,'0')).join('');
// one relay: just enough MQTT 3.1.1 to subscribe to a topic and publish to it
function relay(url,topic,sub,onmsg,onready,ondown=()=>{}){
  let ws=null,dead=false,ready=false,wait=1000,ping,heard=0,asked=0,retry,buf=new Uint8Array(0);
  const str=s=>{const b=typeof s==='string'?te.encode(s):s;return[b.length>>8,b.length&255,...b]};
  const packet=(type,body)=>{let n=body.length;const len=[];do{let d=n%128;n=Math.floor(n/128);if(n)d|=128;len.push(d)}while(n);if(ws&&ws.readyState===1)ws.send(new Uint8Array([type,...len,...body]))};
  const open=()=>{if(dead)return;try{ws=new WebSocket(url,'mqtt')}catch{return again()}const me=ws;ws.binaryType='arraybuffer';buf=new Uint8Array(0);
    const slow=setTimeout(()=>{if(!ready)drop(me)},10000);
    ws.onopen=()=>packet(0x10,[...str('MQTT'),4,2,0,60,...str('rm'+rid())]);
    ws.onmessage=e=>{if(ws!==me)return;heard=Date.now();const a=new Uint8Array(e.data),b=new Uint8Array(buf.length+a.length);b.set(buf);b.set(a,buf.length);buf=b;
      for(;;){let i=1,n=0,m=1,d;if(buf.length<2)return;do{if(i>=buf.length)return;d=buf[i++];n+=(d&127)*m;m*=128}while(d&128);if(n>65536)return me.close();if(buf.length<i+n)return;
        const type=buf[0]>>4,p=buf.slice(i,i+n);buf=buf.slice(i+n);
        if(type===2){if(p[1]!==0)return me.close();packet(0x82,[0,1,...str(topic+sub),0])}
        else if(type===9){if(p[2]>2)return me.close();ready=true;wait=1000;clearInterval(ping);ping=setInterval(check,5000);asked=0;onready()}
        else if(type===3){const k=(p[0]<<8)+p[1];onmsg(p.slice(2+k))}}};
    ws.onclose=()=>{clearTimeout(slow);drop(me)};ws.onerror=()=>{}};
  // a connection can die without closing (sleep, a new Wi-Fi), so ask for a sign of life and start over without one
  const drop=me=>{if(ws!==me)return;ws=null;clearInterval(ping);const was=ready;ready=false;try{me.close()}catch{}if(was)ondown();again()};
  const check=now=>{if(!ready)return;const t=Date.now();if(asked&&heard<asked){if(t-asked>5500)drop(ws);return}if(now===true||t-heard>14000){asked=t;packet(0xc0,[])}};
  // back off, so a struggling relay is never hammered
  const again=()=>{if(dead)return;clearTimeout(retry);retry=setTimeout(open,wait*(1+Math.random()*.3));wait=Math.min(30000,wait*2)};
  // the computer woke up or got its network back: look right away
  const wake=()=>{if(dead)return;if(ready){check(true);setTimeout(()=>{if(!dead&&ready&&asked&&heard<asked)drop(ws)},4000)}else if(!ws){wait=1000;clearTimeout(retry);open()}};
  open();
  return{wake,get ready(){return ready},get backlog(){return ws?ws.bufferedAmount:0},send(to,b){if(ready)packet(0x30,[...str(topic+to),...b])},close(){dead=true;clearTimeout(retry);clearInterval(ping);const w=ws;ws=null;ready=false;if(w)w.close()}}}
// the room code becomes both the address and the key, so relays only ever see scrambled bytes
async function secret(code){const base=await crypto.subtle.importKey('raw',te.encode(code),'PBKDF2',false,['deriveBits']),bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode('rollmates-room-1'),iterations:200000},base,384));
  return{topic:'rollmates/'+[...bits.slice(0,16)].map(b=>b.toString(16).padStart(2,'0')).join('')+'/',key:await crypto.subtle.importKey('raw',bits.slice(16),'AES-GCM',false,['encrypt','decrypt'])}}
function link(code,sub,onmsg,onready,ondown=()=>{}){let all=[],closed=false,key;const seen=new Set();
  secret(code).then(s=>{if(closed)return;key=s.key;all=RELAYS.map((u,at)=>relay(u,s.topic,sub,async b=>{try{const m=JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))));if(closed||!m||typeof m!=='object'||seen.has(m.u))return;seen.add(m.u);if(seen.size>500)seen.clear();onmsg(m,at)}catch{}},onready,()=>{if(!closed&&!all.some(r=>r.ready))ondown()}))});
  let beat=Date.now();const wake=()=>all.forEach(r=>r.wake()),seenAgain=()=>{if(!root.document?.hidden)wake()},nap=setInterval(()=>{const t=Date.now();if(t-beat>9000)wake();beat=t},2000);
  root.addEventListener?.('online',wake);root.document?.addEventListener('visibilitychange',seenAgain);
  return{wake,ready:i=>!!all[i]?.ready,count:()=>all.length,backlog:i=>all[i]?.backlog||0,async send(to,o,only){if(!key||closed)return;const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,te.encode(JSON.stringify({...o,u:rid()})))),b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);if(only===undefined)for(const r of all)r.send(to,b);else all[only]?.send(to,b)},close(){if(closed)return;closed=true;clearInterval(nap);root.removeEventListener?.('online',wake);root.document?.removeEventListener('visibilitychange',seenAgain);all.forEach(r=>r.close())}}}
const gathered=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,2500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
const events=o=>{const f={};o.on=(k,g)=>{(f[k]||=[]).push(g);return o};o.fire=(k,x)=>(f[k]||[]).forEach(g=>g(x));return o};
function wrap(pc,metadata){const c=events({pc,metadata,open:false,dataChannel:null,send(o){if(c.open)try{c.dataChannel.send(JSON.stringify(o))}catch{}},
    close(){const was=c.open;c.open=false;if(c.ended)return;c.ended=true;try{c.dataChannel?.close()}catch{}pc.close();if(was)c.fire('close')}});
  c.use=dc=>{c.dataChannel=dc;const up=()=>{if(c.open||c.ended)return;c.open=true;c.fire('open')};dc.onopen=up;dc.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch{return}c.fire('data',d)};dc.onclose=()=>c.close();if(dc.readyState==='open')up()};
  pc.addEventListener('connectionstatechange',()=>{if(['failed','closed'].includes(pc.connectionState))c.close()});return c}
// the same kind of connection, but carried by a relay. Movement is sent at most 15 times a second and only the newest counts
function relayed(l,to,from,metadata,at){let next=null,timer=0,last=0;const c=events({metadata,open:false,slow:true,at,dataChannel:{get bufferedAmount(){return l.backlog(c.at)}},
    put(o){l.send(to,{t:'d',from,o},c.at)},
    send(o){if(!c.open)return;if(o.k!=='i')return c.put(o);next=o;const go=()=>{timer=0;if(!c.open||!next)return;last=Date.now();c.put(next);next=null};if(!timer)timer=setTimeout(go,Math.max(0,66-(Date.now()-last)))},
    got(o,i){c.at=i;c.heard=Date.now();if(!c.open){c.open=true;c.fire('open')}if(o&&o.k==='bye')c.close(1);else if(o&&o.k!=='hi')c.fire('data',o)},
    close(quiet){if(c.ended)return;const was=c.open;if(!quiet)c.put({k:'bye'});c.ended=true;c.open=false;clearTimeout(timer);if(was)c.fire('close');c.after?.()}});c.heard=Date.now();return c}
// host: 'open' once a relay answers, 'connection' per player, check(meta) may return a reason to refuse
function host(code,check){const calls=new Map(),conns=new Map(),me=rid(),h=events({destroyed:false});let up=false;
  const giveUp=setTimeout(()=>{if(!up)h.fire('error',{type:'relays'})},15000);
  const l=link(code,'h',async(m,at)=>{
    if(m.t==='d'){const c=conns.get(m.from);if(c&&c.slow&&!c.ended)c.got(m.o,at);return}
    if(typeof m.id!=='string'||m.id.length>40||m.h&&m.h!==me)return;
    if(m.t==='?')return l.send(m.id,{t:'here',h:me});
    // their network refused the direct way
    if(m.t==='relay'){const was=conns.get(m.id);if(was&&was.slow){if(!was.ended)was.put({k:'hi'});return}if(was)was.close();const no=check(m.meta||{});if(no)return l.send(m.id,{t:'no',why:no});
      const c=relayed(l,m.id,'h',m.meta||{},at);conns.set(m.id,c);h.fire('connection',c);c.got({k:'hi'},at);if(!c.ended)c.put({k:'hi'});return}
    if(m.t!=='offer'||typeof m.sdp!=='string')return;
    if(calls.has(m.id)){const a=calls.get(m.id);if(a)l.send(m.id,a);return}
    const no=check(m.meta||{});if(no)return l.send(m.id,{t:'no',why:no});
    if(calls.size>40)calls.clear();calls.set(m.id,null);
    try{const pc=new RTCPeerConnection({iceServers:ICE}),c=wrap(pc,m.meta||{});if(conns.size>40)conns.clear();conns.set(m.id,c);pc.ondatachannel=e=>{h.fire('connection',c);c.use(e.channel)};setTimeout(()=>{if(!c.open)c.close()},30000);
      await pc.setRemoteDescription({type:'offer',sdp:m.sdp});await pc.setLocalDescription(await pc.createAnswer());await gathered(pc);const a={t:'answer',sdp:pc.localDescription.sdp};calls.set(m.id,a);l.send(m.id,a)}catch{calls.delete(m.id)}
  },()=>{if(!up&&!h.destroyed){up=true;clearTimeout(giveUp);h.fire('open')}h.fire('up')},()=>h.fire('down'));
  h.destroy=()=>{h.destroyed=true;clearTimeout(giveUp);setTimeout(()=>l.close(),150)};return h}
// guest: ask whether the room exists, then send the offer until it is answered
function join(code,meta){const j=events({destroyed:false}),id=rid();let up=false,here=false,hid,offer=null,done=false,miss=0,full=0,plan=0,slow=null,at=0,watch=0;
  const pc=new RTCPeerConnection({iceServers:ICE}),c=wrap(pc,meta);c.use(pc.createDataChannel('game',{ordered:false}));
  const stop=()=>{clearInterval(tick);clearTimeout(end);clearTimeout(miss);clearTimeout(plan)},fail=type=>{if(done)return;done=true;stop();pc.close();l.close();j.fire('error',{type})};
  const say=()=>{if(!up||done)return;l.send('h',{t:'?',id});if(slow)l.send('h',{t:'relay',id,h:hid,meta});else if(here&&offer)l.send('h',{t:'offer',id,h:hid,sdp:offer,meta})};
  // no direct way after a few seconds: let the relay carry the game
  const detour=()=>{if(done||slow||c.open||!here)return;pc.close();c.ended=true;slow=relayed(l,'h',id,meta,at);slow.on('open',()=>{done=true;stop();j.fire('open',slow)});slow.after=()=>{clearInterval(watch);setTimeout(()=>l.close(),150)};
    watch=setInterval(()=>{if(slow.open&&Date.now()-slow.heard>2500)for(let k=1;k<=l.count();k++){const i=(slow.at+k)%l.count();if(l.ready(i)){slow.at=i;slow.heard=Date.now();break}}},500);say();clearInterval(tick);tick=setInterval(say,1500)};
  const l=link(code,id,async(m,i)=>{if(m.t==='d'){if(slow&&!slow.ended){at=i;slow.got(m.o,i)}return}
    if(done)return;if(m.t==='here'&&!here){here=true;hid=m.h;at=i;plan=setTimeout(detour,8000);say()}
    // right after a drop the host may still be holding your old seat, so ask again for a while
    else if(m.t==='no'){full||=Date.now();if(m.why!=='full'||Date.now()-full>6000)fail(m.why)}
    else if(m.t==='answer'&&pc.signalingState==='have-local-offer'){clearInterval(tick);try{await pc.setRemoteDescription({type:'answer',sdp:m.sdp})}catch{detour()}}},()=>{if(!up){up=true;miss=setTimeout(()=>{if(!here)fail('missing')},12000)}say()});
  let tick=setInterval(say,2500);const end=setTimeout(()=>fail(!up?'relays':!here?'missing':'blocked'),28000);
  c.on('open',()=>{done=true;stop();l.close();j.fire('open',c)});
  (async()=>{try{await pc.setLocalDescription(await pc.createOffer());await gathered(pc);offer=pc.localDescription.sdp;say()}catch{if(here)detour()}})();
  pc.addEventListener('connectionstatechange',()=>{if(pc.connectionState==='failed')detour()});
  j.destroy=()=>{j.destroyed=true;done=true;stop();if(slow)slow.close();else{l.close();c.close()}};return j}
root.Net={host,join,RELAYS};
})(globalThis);

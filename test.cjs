const assert=require('node:assert/strict');
const {start,step,exhibits,stringPhrase,ventSound}=require('./game.js');
for(const rate of [44100,48000,96000]){
  const burst=ventSound(rate);
  assert.equal(burst.length,Math.ceil(rate*1.96));
  assert.deepEqual(burst,ventSound(rate));
  assert(burst.every(x=>Math.abs(x)<.5));
  const rms=part=>Math.sqrt(part.reduce((total,x)=>total+x*x,0)/part.length);
  const attack=rms(burst.slice(0,rate/4)),tail=rms(burst.slice(-rate/4));
  assert(attack>.04&&attack>8*tail&&tail>.001);
  assert(Math.abs(burst[0])+Math.abs(burst.at(-1))<.001);
}
assert.deepEqual(exhibits,['Fruit Cart','Steam Tower','Spice Bins']);
for(const item of [0,1,2]){
  for(const turns of [0,1,7,8]){
    const s=start();
    step(s,'change'); step(s,'browse'); step(s,'select',item);
    for(let n=0;n<turns;n++)step(s,'turn');
    step(s,'light');step(s,'visit');
    const expected={view:'exhibit',item,facade:1,hour:17.55,angle:turns*45%360,orbit:0,zoom:1,browsing:false};
    assert.deepEqual(s,expected);
    for(let i=1;i<=3;i++){
      step(s,'next');assert.equal(s.item,(item+i)%3);
    }
    for(let n=0;n<50;n++){
      if(n) step(s,'light');
      expected.hour=[17.55,0,6.42,12][n%4];
      for(const key of ['lake','turn','change','closer','back','open','visit'])step(s,key);
      assert.deepEqual(s,expected);
    }
  }
}
console.log('Three exhibits, rotation wrap and 600 detour recoveries passed.');

for(const rate of [44100,48000]){
  const rising=stringPhrase(rate), falling=stringPhrase(rate,true);
  assert.notDeepEqual(rising,falling);
  for(const samples of [rising,falling]){
    const peak=samples.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
    assert(peak>.1 && peak<1);
    assert(Math.abs(samples.at(-1))<.001);
  }
}

const {craneDance,reedScore,reedSound}=require('./cranes.js');
const still=craneDance(0), apex=craneDance((reedScore.takeoff+reedScore.land)/2);
assert.deepEqual(still,craneDance(reedScore.duration));
assert.notDeepEqual(still,apex);
// Sample both legs in the actual draw buffer. Each starts with two 8-sided
// segments and three 5-sided toes. Water and its reflection meet at y=0.
function sole(vertices,bird,leg){
  const stride=(2*8+3*5)*6*7;
  const offset=bird*vertices.length/2+leg*stride;
  let y=Infinity;
  for(let i=offset+1;i<offset+stride;i+=7)y=Math.min(y,vertices[i]);
  return y;
}
const mesh=still.slice();
for(const delay of [0,reedScore.answer])for(const bird of [0,1]){
  const lift=reedScore.takeoff+bird*delay, land=reedScore.land+bird*delay;
  for(const t of [0,lift,lift+1/60,land-1/60,land,land+.17,reedScore.duration]){
    craneDance(t,mesh,delay);
    for(const leg of [0,1]){
      const y=sole(mesh,bird,leg);
      assert(t>lift&&t<land ? y>.05 : y>=0&&y<.0001,`foot ${bird}/${leg} at ${t} clears water by ${y}`);
    }
  }
}
for(let i=0;i<=53;i++){
  assert.equal(craneDance(i/10,mesh),mesh);
  assert(mesh.every(Number.isFinite));
}
const answer=reedSound(48000);
assert.equal(answer.length,Math.ceil(48000*reedScore.duration));
assert(answer.every(x=>Math.abs(x)<1));
for(const shift of [0,reedScore.answer]){
  const sample=Math.round(48000*(reedScore.land+shift));
  assert(answer.slice(sample,sample+2400).some(x=>Math.abs(x)>.12));
}

// The new bank belongs only to the two linked water studies. The original
// lake and gate share this builder and must not inherit flexible stems.
const {model}=require('./renderer.js');
// Probe the rendered triangles, independent of how a hall is assembled.
// Cast along depth for a wall and along height for a walking surface.
function surface(mesh,x,y,z,axis,tolerance){
  const j=3-axis, v=axis===1?z:y, target=axis===1?y:z;
  for(let i=0;i<mesh.length;i+=21){
    const a=mesh[i], b=mesh[i+j];
    const u=mesh[i+7]-a, w=mesh[i+7+j]-b;
    const p=mesh[i+14]-a, q=mesh[i+14+j]-b;
    const det=u*q-p*w;
    if(Math.abs(det)<1e-9)continue;
    const s=((x-a)*q-(v-b)*p)/det, t=((v-b)*u-(x-a)*w)/det;
    if(s<0||t<0||s+t>1)continue;
    const k=i+axis;
    if(Math.abs(mesh[k]*(1-s-t)+s*mesh[k+7]+t*mesh[k+14]-target)<tolerance)return true;
  }
  return false;
}
for(const view of ['lotus','lake','gate','exhibit']){
  const [solid,lights]=model(view,0,0);
  if(view==='exhibit'){
    // Sample scenery at head height all around each pedestal. The eye
    // travels at radius 7.57 and height 5.73, above the neighboring carts.
    for(const [x,z] of [[-10,-3.6],[0,0],[10,-3.6]]){
      for(let i=0;i<solid.length;i+=7){
        if(solid[i+1]<3.75 || solid[i+1]>5.9)continue;
        const dx=solid[i]-x, dz=solid[i+2]-z;
        if(Math.abs(dx)<3.5 && Math.abs(dz)<3)continue;
        assert(Math.hypot(dx,dz)>7.6,'Obstructed orbit at '+x);
      }
    }
  }
  assert(solid.every(Number.isFinite) && lights.every(Number.isFinite));
  const stems=solid.some((value,i)=>i%7===6 && value<0);
  assert.equal(stems,view==='lotus');
  const groups=new Map();
  const rims=new Map();
  for(let i=0;i<solid.length;i+=7){
    const group=solid[i+6];
    if(group<=1)continue;
    if(group>=5){
      assert.equal(view,'exhibit');
      assert(group<7);
      const x=solid[i]+10,z=solid[i+2]+3.6,y=solid[i+1];
      if(group<6){assert(y>.6 && Math.abs(x)<=3);continue}
      const side=Math.sign(x),key=side+':'+Math.sign(z);
      if(!rims.has(key))rims.set(key,[]);
      rims.get(key).push([x-side*1.72,y-1.41]);
      continue;
    }
    assert([2,3,4].includes(group));
    assert(Math.abs(solid[i]-10-(group-3)*1.83)<.7);
    const heights=groups.get(group)||new Set();
    heights.add(Math.round(solid[i+1]*100));
    groups.set(group,heights);
  }
  assert.equal(groups.size,view==='exhibit'?3:0);
  assert.equal(rims.size,view==='exhibit'?4:0);
  if(rims.size){
    const {distanceAt}=require('./renderer.js');
    assert.deepEqual([0,1.6,3.73].map(distanceAt),[0,.42,0]);
    for(let frame=0;frame<=120;frame++){
      const d=distanceAt(3.73*frame/120),a=d/1.1;
      for(const points of rims.values()){
        let low=Infinity;
        for(const [x,y] of points){
          assert(1.72+d+Math.abs(x*Math.cos(a)+y*Math.sin(a))<3.27);
          low=Math.min(low,1.41-x*Math.sin(a)+y*Math.cos(a));
        }
        assert(Math.abs(low-.31)<.007,'Faceted rim lost contact with the deck');
      }
    }
  }
  for(const heights of groups.values()){
    // Bowl, rim, measure of spice, handle and lacquered tip.
    for(const y of [400,426,442,500,504])assert(heights.has(y));
  }
  const [x,y,z,width]=view==='lotus'?[13,4.3,-39,11]:view==='lake'?[0,4.3,0,11]:[0,0,-32,8];
  for(const side of [-1,1]){
    for(const h of [.66,.73])
      assert(surface(solid,x+side*.49*width,y+h*width,z+.4*width,2,.05*width),view+' upper hall support');
    if(view==='exhibit'||view==='gate')
      for(const distance of [18.2,22,26.3,27.4,32])
        assert(surface(solid,.1,0,side*distance,1,.06),view+' hall approach at '+distance);
  }
  if(stems){
    assert(solid.length/7<=61929+27000);
    assert(lights.length/7<80);
    // Changing the selected exhibit must not replant the shoreline.
    assert.deepEqual(model(view,0,2),[solid,lights]);
  }
}

// The two birds must trade sides at a half turn. The dry mix and both
// musical parts must stay safe even when folded into a single speaker.
const {reedPair,breathPair,reedPan}=require('./cranes.js');
for(const angle of [0,45,90,180,270])for(const side of [0,1]){
  const pan=reedPan(side,angle);
  assert(Math.abs(pan)<1);
  assert(Math.abs(pan+reedPan(side,angle+180))<1e-6);
}
assert(reedPan(0,0)<0 && reedPan(1,0)>0);
for(const rate of [44100,48000]){
  const [a,b]=reedPair(rate),[c,d]=breathPair(rate);
  const skip=Math.round(rate*reedScore.answer);
  const [lead,partner]=reedPair(rate,0),[song,response]=breathPair(rate,0);
  assert.deepEqual(lead,a);
  assert.deepEqual(song,c);
  assert.deepEqual(partner.subarray(0,b.length-skip),b.subarray(skip));
  assert.deepEqual(response.subarray(0,d.length-skip),d.subarray(skip));
  assert(a.every((v,i)=>Math.abs(v)+Math.abs(partner[i])+Math.abs(c[i])+Math.abs(response[i])<1));
  assert(c.some(v=>Math.abs(v)>.06) && d.some(v=>Math.abs(v)>.06));
  assert(d.subarray(0,Math.floor(rate*.9)).every(v=>v===0));
  assert.equal(a.length,c.length);
  assert(c.every((v,i)=>Math.abs(v)+Math.abs(d[i])+Math.abs(a[i])+Math.abs(b[i])<1));
  assert(c.at(-1)===0 && d.at(-1)===0);
  if(rate===48000)assert.equal(4*a.byteLength<4*1024*1024,true);
}

// Compare the export against a separately timed performance at every sample.
const {listen}=require('./listen.cjs');
// Drive the actual gallery controls with a deterministic cold audio device.
// No WebGL, speakers or wall-clock timing needed for the scheduling check.
async function checkPlayback(suspended){
  let now=0, draw, pose;
  let resume;
  const starts=[], levels=[], controls=new Map();
  function element(id){
    if(!controls.has(id))controls.set(id,{id,children:[],setAttribute(){},addEventListener(){}});
    return controls.get(id);
  }
  const canvas={...element('canvas'),clientWidth:640,clientHeight:480};
  class AudioContext {
    state=suspended?'suspended':'running'; sampleRate=48000;
    resume(){return new Promise(resolve=>{resume=resolve})}
    get currentTime(){return now/1000}
    createBuffer(_,length,rate){
      now+=60;
      return {duration:length/rate,copyToChannel(){}};
    }
    createGain(){return {gain:{setTargetAtTime(value){levels.push(value)}},connect(){},disconnect(){}}}
    createBufferSource(){
      return {connect:node=>node,disconnect(){},stop(){},
        start(when,offset){starts.push([when,offset])}};
    }
  }
  const buttons=['awaken','together','cranes','mute','duet'].map(element);
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('./game.js'),'utf8'),{
    ...require('./cranes.js'),AudioContext,performance:{now:()=>now},devicePixelRatio:1,
    location:{hash:'#cranes'},matchMedia:()=>({matches:false}),addEventListener(){},
    ResizeObserver:class{observe(){}},requestAnimationFrame(fn){draw=fn;return 1},
    window:{makeScene:()=>scene=>{pose=scene.dance}},
    document:{getElementById:element,querySelector:()=>canvas,querySelectorAll:()=>buttons,
      addEventListener(){},body:{classList:{toggle(){}}}}
  });
  const click=id=>element(id).onclick();
  click('awaken');
  if(suspended){
    now=500;draw();assert.equal(pose,.5);
    if(suspended==='cancel')click('awaken');
    // Let the VM adopt the host promise and drain both sets of microtasks.
    resume();await new Promise(setImmediate);
    if(suspended==='cancel')assert.deepEqual(starts,[]);
    else{
      assert.deepEqual(starts.map(x=>x[1]),Array(4).fill(.748));
      draw();assert.equal(pose,.74);
    }
    return;
  }
  assert.deepEqual(starts.splice(0),Array(4).fill([.248,0]));
  draw();assert.equal(pose,0);
  now=1248;draw();assert.equal(pose,1);
  click('duet');
  assert.deepEqual(levels,[0,0]);
  click('duet');
  assert.deepEqual(levels,[0,0,1,1]);
  assert.deepEqual(starts,[]);
  assert.equal(pose,1);
  click('together');
  assert.deepEqual(starts.splice(0).map(x=>x[1]),[1.008,1.838,1.008,1.838]);
  click('awaken');now+=500;click('awaken');
  assert.deepEqual(starts.splice(0).map(x=>x[1]),[1,.83+1,1,.83+1]);
  click('cranes');click('awaken');
  assert.deepEqual(starts.map(x=>x[1]),[0]);
}
for(const mode of [false,'late','cancel'])checkPlayback(mode).catch(error=>{
  console.error(error);process.exitCode=1;
});
assert.throws(()=>listen('other'),/Choose/);
for(const mode of ['answer','together']){
  const wav=listen(mode), reverse=listen(mode,180);
  const delay=mode==='answer'?reedScore.answer:0;
  const [f,g]=reedPair(48000,delay),[h,k]=breathPair(48000,delay);
  assert.equal(wav.length,44+4*f.length);
  assert.equal(wav.readUInt32LE(40),wav.length-44);
  assert.equal(wav.readUInt32LE(24),48000);
  assert.equal(wav.readUInt16LE(22),2);
  const [a,b]=[0,1].map(side=>(1+reedPan(side,0))*Math.PI/4);
  for(let i=0;i<f.length;i++){
    for(const [channel,gain] of [Math.cos,Math.sin].entries()){
      const actual=wav.readInt16LE(44+i*4+channel*2);
      const expected=(f[i]+h[i])*gain(a)+(g[i]+k[i])*gain(b);
      assert(Math.abs(actual/32767-expected)<=.5/32767);
      assert.equal(actual,reverse.readInt16LE(44+i*4+(1-channel)*2));
    }
  }
}

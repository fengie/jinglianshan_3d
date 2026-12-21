const assert=require('node:assert/strict');
const {start,step,exhibits,stringPhrase}=require('./game.js');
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
const mesh=still.slice();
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
for(const view of ['lotus','lake','gate']){
  const [solid,lights]=model(view,0,0);
  assert(solid.every(Number.isFinite) && lights.every(Number.isFinite));
  const stems=solid.some((value,i)=>i%7===6 && value<0);
  assert.equal(stems,view==='lotus');
  if(stems){
    assert(solid.length/7<=61929+27000);
    assert(lights.length/7<80);
    // Changing the selected exhibit must not replant the shoreline.
    assert.deepEqual(model(view,0,2),[solid,lights]);
  }
}

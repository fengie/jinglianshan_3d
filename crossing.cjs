const assert=require('node:assert/strict')
const valley=require('./valley')
const figures=require('./figures')
// A planted foot cancels root translation through the entire support interval.
for(const side of [-1,1]){
  const center=side>0?Math.PI:0
  for(let i=-12;i<=12;i++){
    const foot=figures.gait(center+i/10,side)
    assert.equal(foot.y,0)
    assert(Math.abs(foot.z+i/39)<1e-6)
  }
  assert(figures.gait(center+Math.PI,side).y>.19)
}
const run=(world,seconds)=>{
  for(let i=0;i<seconds*30;i++)world.tick(1/30)
  return world
}
const baseline=valley(), stranger=valley(),quiet=valley(),hazard=valley()
stranger.people[0].care={}
quiet.shops[1].need=0
hazard.sources[3].risk=.9
for(const world of [baseline,stranger,quiet,hazard])run(world,1)
assert.equal(baseline.people[0].intent.type,'take')
assert.equal(stranger.people[0].intent.type,'rest')
assert.equal(baseline.people[3].intent.type,'take')
assert.equal(quiet.people[3].intent.type,'rest')
for(const world of [baseline,hazard])run(world,179)
assert(baseline.shops.every(w=>w.output>=3))
assert(hazard.shops[1].output<baseline.shops[1].output)
assert.equal(hazard.shops[0].output,baseline.shops[0].output)
assert.equal(baseline.insight,0)
assert(figures(baseline).every(Number.isFinite))
{
  const world=valley(),buffer=new Float32Array(figures.capacity)
  for(const person of world.people){
    person.ward=1
    person.load='jar'
    world.effects.push({kind:'bloom',x:person.x,z:person.z,born:0,duration:1.1})
  }
  world.effects.push({kind:'cut',x:0,z:0,born:0,duration:.51})
  const crowded=figures(world,buffer)
  assert(crowded.buffer===buffer.buffer && crowded.every(Number.isFinite))
  assert(crowded.length<=393216)
  assert.throws(()=>figures(world,new Float32Array(42)),/capacity/)
}
const rescued=run(valley(),10)
const worker=rescued.people.find(a=>a.danger)
assert(worker)
rescued.you.x=worker.x;rescued.you.z=worker.z
rescued.act('cut');rescued.act('cut')
run(rescued,1)
assert.equal(rescued.insight,1)
assert.equal(worker.trust,1)
assert.equal(worker.load,'root')
// A visit to the bank can change a potter's plans without spending a jar.
const messages=[]
const visit=valley(text=>messages.push(text))
const kiln=visit.shops[1],bank=visit.sources[2]
const [, ,bo,wei]=visit.people
for(const a of [visit.you,bo,wei])Object.assign(a,{x:kiln.x,z:kiln.z})
kiln.output=visit.insight=1
visit.you.seen.Bank={stock:0,risk:0,time:1}
visit.time=2
visit.act('t')
visit.act('t')
assert(messages.some(m=>m.startsWith('Bo ')&&m.includes('Shared news of Bank')))
assert(messages.some(m=>m.startsWith('Wei ')))
assert.equal(kiln.output,1)
assert.equal(visit.realm,1)
visit.tick(1/60)
assert.notEqual(bo.intent.target,bank)
visit.act('e')
assert.equal(visit.realm,2)
// Same walk and delivery. Only the conversation differs.
function firstJar(talk){
  const s=valley()
  function walk(tenths,x=0,z=0){
    for(let i=0;i<tenths*6;i++)s.tick(1/60,x,z)
  }
  walk(2);walk(17,-1,-1);walk(6,0,-1);s.act('e')
  assert.equal(s.you.load,'clay')
  walk(1);walk(18,1,1);walk(14,1);s.act('e')
  assert.equal(s.shops[1].stock,1)
  walk(20,-1,-1)
  const potter=s.contacts().friend
  assert.equal(potter.id,'Bo')
  assert.equal(potter.intent.type,'take')
  if(talk)s.act('t')
  walk(1)
  assert.equal(potter.intent.type,talk?'work':'take')
  walk(20,1,1)
  while(!s.shops[1].output&&s.time<30)walk(1)
  assert.equal(s.shops[1].output,1)
  assert(figures(s).every(Number.isFinite))
  s.act('e')
  assert.equal(s.realm,2)
  return s.time
}
assert(firstJar(true)+4<firstJar(false))
console.log('Independent trades, changing circumstances and one rescue passed')

for(const hz of [30,60,120]){
  const world=valley(), p=world.you.pose
  let peak=0
  for(let i=0;i<3*hz;i++){
    world.tick(1/hz,i<hz/2?1:i<hz?-1:0,0)
    peak=Math.max(peak,Math.abs(p.tail))
    if(i%(hz/2)===0)assert(figures(world).every(Number.isFinite))
  }
  assert(peak>.04 && peak<.65)
  assert(Math.abs(p.tail)<.001 && p.trail<.001 && p.stride<.001)
}

{
  let hint
  const world=valley((text,cue,until)=>{if(text)hint=until})
  const person=world.people[0]
  world.you.x=1000
  world.act('t')
  assert.equal(hint,'friend')
  world.act('e')
  assert.equal(hint,'any')
  Object.assign(world.you,{x:person.x,z:person.z})
  world.act('t')
  assert.equal(hint,undefined)
}

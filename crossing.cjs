const assert=require('node:assert/strict')
const valley=require('./valley')
const figures=require('./figures')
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
const rescued=run(valley(),10)
const worker=rescued.people.find(a=>a.danger)
assert(worker)
rescued.you.x=worker.x;rescued.you.z=worker.z
rescued.act('cut');rescued.act('cut')
run(rescued,1)
assert.equal(rescued.insight,1)
assert.equal(worker.trust,1)
assert.equal(worker.load,'root')
console.log('Independent trades, changing circumstances and one rescue passed')

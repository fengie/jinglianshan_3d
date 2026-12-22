// Isolate the gallery figure at a fixed root. Emit data, never executable source.
const figures=require('./figures'),valley=require('./valley')
const fs=require('node:fs'),assert=require('node:assert/strict')
const s=valley()
s.people=[];s.sources=[];s.shops=[];s.qi=0
Object.assign(s.you,{x:0,z:0})
Object.assign(s.you.pose,{yaw:0,stride:.8,trail:.6})
if(process.argv[3]==='--rig'){
  Object.assign(s.you.pose,{stride:0,trail:0})
  const regions=[]
  const stream=figures(s,undefined,(n,name,side)=>regions.push([n,name,side||0]))
  const start=regions[0][0],end=regions.pop()[0]
  assert.equal(start,420)
  assert.equal(end,stream.length-72*21)
  const tags=[]
  for(const [i,[n,name,side]] of regions.entries()){
    assert.equal(n%21,0)
    const to=regions[i+1]?.[0]??end
    assert(to>n)
    for(let j=n;j<to;j+=21)tags.push(name+(side===1?'.L':side===-1?'.R':''))
  }
  assert.equal(tags.length*21,end-start)
  fs.writeFileSync(process.argv[2],JSON.stringify({frames:[Array.from(stream.slice(start,end))],tags}),{flag:'wx'})
  process.exit(0)
}
const frames=[]
for(let i=0;i<12;i++){
  const phase=i*Math.PI/6
  s.you.walk=phase;s.time=phase/3
  const stream=figures(s)
  // Exclude ground decal and falling petals. Fail if the stream layout changes.
  const begin=20*21,end=stream.length-72*21
  assert(stream.subarray(0,begin).every((x,i)=>i%7!==1||Math.abs(x-.052)<1e-5))
  assert(stream.subarray(end).every((x,i)=>i%7!==6||Math.abs(x-.49)<1e-5))
  const body=stream.slice(begin,end)
  assert(body.length%21===0&&body.every(Number.isFinite))
  assert(!i||body.length===frames[0].length)
  frames.push(Array.from(body))
}
fs.writeFileSync(process.argv[2],JSON.stringify({frames,seconds:2*Math.PI/(3.9*5.6*.8)}),{flag:'wx'})

// One in-memory valley per session. Movement and decisions run on simulation time.
function valley(announce=()=>{}) {
  const body=(x,z,coat)=>({x,z,coat,yaw:Math.PI,walk:0,step:0,cast:0,hit:0})
  const you={...body(0,10,0x264260),seen:{}}
  // Simulation owns intent and contact. Only the visible rig has inertia.
  const pose=you.pose={yaw:you.yaw,stride:0,turn:0,tail:0,velocity:0,trail:0}
  function animate(dt){
    const error=Math.atan2(Math.sin(you.yaw-pose.yaw),Math.cos(you.yaw-pose.yaw))
    const change=error*(1-Math.exp(-17*dt))
    pose.yaw+=change
    const speed=Math.min(1,you.step/5.6)
    pose.stride+=(speed-pose.stride)*(1-Math.exp(-17*dt))
    pose.turn+=(Math.max(-1,Math.min(1,error))-pose.turn)*(1-Math.exp(-13*dt))
    pose.trail+=(Math.min(1.35,you.step/5.6)-pose.trail)*(1-Math.exp(-6*dt))
    // Critically damped tip offset. A turn gives the tie a lateral impulse.
    const rate=9,decay=Math.exp(-rate*dt)
    const c=pose.velocity+rate*pose.tail+change*3
    pose.velocity=(c*(1-rate*dt)-rate*pose.tail)*decay
    pose.tail=(pose.tail+c*dt)*decay
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  const shop=(id,x,z,owner,input,product,need,rate)=>({id,x,z,owner,input,product,need,rate,stock:0,output:0})
  const source=(id,x,z,item,stock,period,risk)=>({id,x,z,item,stock,capacity:stock,period,risk,refill:period,safeUntil:0})
  const shops=[shop('Clinic',-5,10,'Yun','root','tonic',1,.024),shop('Kiln',8,7,'Bo','clay','jar',.96,.036)]
  const sources=[source('Spring',4,-11,'root',3,20,.63),source('Marsh',-9,-8,'root',1,52,.04),
    source('Bank',-7,0,'clay',1,50,0),source('Quarry',9,-6,'clay',3,19,.1)]
  const s={you,distance,sources,shops,time:0,qi:100,insight:0,realm:1,effects:[]}
  const sim=(typeof module==='undefined'?settlement:require('./residents'))(s,walk,announce,effect)
  s.people=[
    sim.worker('Reed',-3,6,0xba4931,'Clinic','root',.62,{Yun:1},['Spring'],'basket'),
    sim.worker('Yun',-6,9,0x28675c,'Clinic','medicine',1.4,{Reed:1},['Marsh'],'pin'),
    sim.worker('Bo',7,7,0x814d66,'Kiln','pottery',.9,{Wei:.55},['Bank'],'apron'),
    sim.worker('Wei',6,5,0x905c2a,'Kiln','clay',.3,{Bo:.94},['Bank','Quarry'],'pack')
  ]
  for(const a of s.people){
    for(const w of shops)if(w.id===a.home)a.demands[w.id]=w.need
    for(const p of sources)if(a.known.has(p.id))sim.note(a,p)
  }
  function effect(kind,p,duration){
    s.effects.push({kind,x:p.x,z:p.z,born:s.time,duration})
  }
  function walk(a,x,z,speed,dt){
    const n=Math.hypot(x,z), step=Math.min(n,speed*dt)
    if(n<.001)return
    a.yaw=Math.atan2(x,z)
    a.x+=x/n*step;a.z+=z/n*step;a.walk+=step*3.9;a.step=step/dt
  }
  function nearest(list){
    return list.reduce((a,b)=>distance(you,a)<distance(you,b)?a:b)
  }
  let lastSpeaker
  function contacts(){
    const site=nearest([...sources,...shops])
    const nearby=s.people.filter(a=>distance(you,a)<3)
    // Keep a stable turn order even when coworkers stand in the same spot.
    const previous=nearby.indexOf(lastSpeaker)
    const friend=previous>=0?nearby[(previous+1)%nearby.length]:nearby.length?nearest(nearby):null
    return {site:distance(you,site)<=2.5?site:null,friend}
  }
  function act(key){
    if(key==='e'||key==='t'){
      const {site,friend}=contacts()
      if(key==='e'&&site){
        if(site.input){
          if(sim.deliver(you,site)){s.insight++;return}
          if(site.output&&s.insight>=s.realm){
            site.output--;s.insight-=s.realm;s.realm++;s.qi=100
            you.cast=1;effect('bloom',you,1.5)
            announce('Cultivated with '+site.product+'  ·  Meridian '+s.realm,'bloom')
          }else if(site.output)announce(site.product+' ready  ·  '+(s.realm-s.insight)+' more insight to cultivate.')
          else if(site.stock)announce(site.input+' at '+site.id+'  ·  '+site.owner+' can make a '+site.product+'.')
          else announce(site.id+' needs '+site.input+'  ·  Bring some for insight.')
        }else if(site.risk>.5&&site.safeUntil<=s.time)announce('The current is wild. Strike beside the spring first.')
        else announce(sim.take(you,site)?'Carrying '+you.load+' to '+shops.find(w=>w.input===you.load).id:you.load?'Hands full.':'Depleted. Try another source.')
      }else if(friend){
        lastSpeaker=friend
        const news=[]
        for(const [id,m] of Object.entries(you.seen)){
          if(m.time>(friend.seen[id]?.time??-1)){friend.known.add(id);friend.seen[id]={...m};news.push(id)}
        }
        if(news.length)friend.next=0
        const response=news.length?'Shared news of '+news.join(', '):friend.thought
        announce(friend.id+'  /  '+response+(friend.trust?'  ·  remembers your help':''))
      }else if(key==='t')announce('Walk closer to a resident.',null,'friend')
      else announce('Walk close to a person, supply or workshop.',null,'any')
      return
    }
    if(you.cast>0||you.hit>0)return
    const cost=key==='dash'?16:24
    if(s.qi<cost){announce('Out of breath  ·  Stand still to gather qi.');return}
    s.qi-=cost
    if(key==='dash'){
      you.dash=.17;you.cast=.32;effect('dash',you,.48);announce('','dash')
    }else{
      you.cutting=true;you.cast=.68;you.strike=s.time+.23
      effect('draw',you,.23);announce('','draw')
    }
  }
  function tick(dt,dx=0,dz=0){
    s.time+=dt
    for(const a of [you,...s.people]){
      a.step=0;a.cast=Math.max(0,a.cast-dt);a.hit=Math.max(0,a.hit-dt)
    }
    s.effects=s.effects.filter(e=>s.time-e.born<e.duration)
    if(you.dash>0){
      walk(you,Math.sin(you.yaw)*9,Math.cos(you.yaw)*9,24,Math.min(dt,you.dash))
      you.dash-=dt
    }else if(!you.hit)walk(you,dx,dz,you.strike?1.5:5.6,dt)
    you.x=Math.max(-10,Math.min(10,you.x));you.z=Math.max(-13,Math.min(13,you.z))
    if(!you.cast)you.cutting=false
    if(!you.cast)s.qi=Math.min(100,s.qi+dt*(you.step?5:14))
    if(you.strike&&s.time>=you.strike){
      you.strike=0;effect('cut',you,.51);announce('','cut')
      for(const p of sources)if(p.risk>.5&&distance(you,p)<=4.35)p.safeUntil=s.time+7
      for(const a of s.people)if(a.danger&&distance(you,a)<=4.35){
        const site=a.danger.site
        site.safeUntil=s.time+7;a.danger=null;a.intent=null;a.next=0;a.trust++;a.ward=s.time+1.5
        if(sim.take(a,site))s.insight++
        effect('bloom',a,1.1);announce(a.id+' remembers your help.','bloom')
      }
    }
    for(const p of sources)if(distance(you,p)<3)sim.note(you,p)
    for(const w of shops)if(distance(you,w)<3)sim.note(you,w)
    sim.update(dt)
    animate(dt)
  }
  return Object.assign(s,{act,tick,nearest,contacts})
}
if(typeof module!=='undefined')module.exports=valley

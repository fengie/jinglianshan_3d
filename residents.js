// Residents consider work from local observations. Only execution reads real stock.
function settlement(s,walk,announce,effect){
  const {distance}=s
  const sources=s.sources, shops=s.shops
  const note=(a,site)=>a.seen[site.id]={stock:site.stock,risk:site.risk,time:s.time}
  const worker=(id,x,z,coat,home,skill,caution,care,known,style)=>({
    id,x,z,coat,home,skill,caution,care,style,seen:{},strain:0,trust:0,energy:1,
    yaw:Math.PI,walk:0,step:0,hit:0,cast:0,next:0,thought:'Resting',losses:0,served:0,
    known:new Set(known),bad:{},demands:{},heard:{},intent:null,load:null
  })
  function observe(a){
    for(const site of sources)if(distance(a,site)<4){
      a.known.add(site.id);note(a,site)
    }
    for(const shop of shops)if(distance(a,shop)<5){
      note(a,shop)
      a.demands[shop.id]=shop.need;a.heard[shop.id]=s.time
    }
    for(const b of s.people)if(a!==b&&distance(a,b)<3&&a.care[b.id]){
      for(const [id,m] of Object.entries(b.seen))
        if(!a.seen[id]||a.seen[id].time<m.time){
          a.seen[id]={...m};a.known.add(id)
        }
      for(const [id,when] of Object.entries(b.heard))if(when>(a.heard[id]??-1)){
        a.demands[id]=b.demands[id];a.heard[id]=when
      }
    }
  }
  function choose(a){
    let best=null
    function offer(type,target,score,thought,shop){
      // A modest commitment cost avoids changing direction for tiny fluctuations.
      if(a.intent?.target===target&&a.intent.type===type)score+=.09
      if(!best||score>best.score)best={type,target,score,thought,shop}
    }
    const home=shops.find(w=>w.id===a.home)
    offer('rest',home,.14+(1-a.energy)**3*1.75,a.energy<.65?'recovering strength':'waiting for work')
    if(a.load){
      for(const w of shops)if(w.input===a.load)
        offer('deliver',w,2.8+(a.demands[w.id]||0)-distance(a,w)*.012,'bringing '+a.load+' to '+w.id,w)
    }else{
      for(const w of shops){
        const need=a.demands[w.id]||0
        const affinity=w.owner===a.id?1:a.care[w.owner]||0
        if(!affinity||need<.3)continue
        if(a.seen[w.id]?.stock>0){
          if(w.owner===a.id)offer('work',w,2+need,distance(a,w)<1?'making '+w.product:'returning to '+w.id,w)
          continue
        }
        if(s.people.some(b=>b.load===w.input&&distance(a,b)<5))continue
        for(const site of sources){
          if(site.item!==w.input||!a.known.has(site.id))continue
          const memory=a.seen[site.id],age=s.time-(memory?.time??-100)
          if(memory?.stock===0&&age<site.period)continue
          const risk=(memory?.risk??.3)+Math.max(0,(a.bad[site.id]||0)-s.time)/22
          const escort=distance(a,s.you)<4&&a.trust>0?.45:0
          const travel=(distance(a,site)+distance(site,w))*.012
          const aptitude=a.skill===site.item?1.45:.74
          const value=need*affinity*aptitude*a.energy-travel-Math.max(0,risk-escort)*a.caution
          offer('take',site,value,'seeking '+site.item+' for '+w.owner+' at '+site.id,w)
        }
      }
    }
    return best
  }
  function settle(w,person){
    if(!w.stock||w.need<.3)return false
    w.stock--;w.output++;w.need=Math.max(0,w.need-.84);person.served++
    note(person,w)
    person.demands[w.id]=w.need;person.heard[w.id]=s.time
    effect('bloom',w,1)
    if(distance(s.you,w)<9)announce(person.id+' made '+w.product+' at '+w.id+'.','bloom')
    return true
  }
  function take(a,site){
    if(a.load||site.stock<=0)return false
    site.stock--;a.load=site.item;note(a,site)
    return true
  }
  function deliver(a,w){
    if(a.load!==w.input)return false
    const donor=a===s.you?'You':a.id
    w.delivery={donor,time:s.time}
    a.load=null;w.stock++;a.served++;note(a,w)
    if(a===s.you){
      announce('You supplied '+w.input+' · Insight +1. Find '+w.owner+' and press T to share the news.', 'supply')
    }else if(distance(s.you,w)<6){
      announce(donor+' brought '+w.input+' to '+w.id+'.', 'supply')
    }
    return true
  }
  function update(dt){
    for(const w of shops)w.need=Math.min(1.5,w.need+w.rate*dt)
    for(const p of sources)if(s.time>=p.refill){
      p.stock=Math.min(p.capacity,p.stock+1);p.refill+=p.period
    }
    for(const a of s.people){
      if(a.hit>0)continue
      if(a.danger){
        if(s.time>=a.danger.end){
          const p=a.danger.site
          a.danger=null;a.losses++;a.bad[p.id]=s.time+26;a.energy=Math.max(.22,a.energy-.38)
          a.hit=.5;a.next=0;a.intent=null;effect('break',a,.7)
          if(distance(a,s.you)<8)announce(a.id+' was driven off at '+p.id+'.','break')
        }
        continue
      }
      if(a.next<=s.time){
        observe(a)
        const plan=choose(a)
        if(plan.type!==a.intent?.type||plan.target!==a.intent?.target)a.progress=0
        a.intent=plan;a.thought=plan.thought;a.next=s.time+.48
      }
      const {type,target:p}=a.intent
      if(distance(a,p)>.94){
        walk(a,p.x-a.x,p.z-a.z,a.load?2.28:2.05,dt)
        a.energy=Math.max(.25,a.energy-dt*.009)
      }else if(type==='rest'){
        a.energy=Math.min(1,a.energy+dt*.13)
      }else{
        a.progress+=dt
        if(a.progress<(type==='work'?2:1.15))continue
        a.progress=0;a.next=0
        if(type==='deliver')deliver(a,p)
        if(type==='work')settle(p,a)
        if(type==='take'&&p.stock){
          if(p.risk>.5&&p.safeUntil<=s.time){
            a.danger={site:p,start:s.time,end:s.time+3.8}
            a.thought='caught in a surge at '+p.id
            if(distance(a,s.you)<10)announce('Strike near '+a.id+' to break the surge.','danger')
          }else take(a,p)
        }
        a.intent=null
      }
    }
  }
  return {worker,update,take,deliver,settle,note}
}
if(typeof module!=='undefined')module.exports=settlement

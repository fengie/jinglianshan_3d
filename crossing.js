function studyRoad(canvas,render,isMuted,hour,leave){
  const el=q=>document.querySelector(q),dialog=el('dialog')
  let world,theta=0,pitch=.155,distance=5.45,previous=0,audio,drag=false
  const controller=new AbortController(),options={signal:controller.signal}
  let frameId=0,portrait=false,orbit=0
  const keys=new Set(),mesh=new Float32Array(figures.capacity)
  // Strike and silk resonances share an envelope, with independently decaying partials.
  function pluck(root,when,level){
    for(const [ratio,weight,decay] of [[1,1,1.62],[2.008,.39,.78],[3.016,.21,.35],[5.08,.08,.11]]){
      const voice=audio.createOscillator(),gain=audio.createGain()
      voice.frequency.setValueAtTime(root*ratio*1.012,when)
      voice.frequency.exponentialRampToValueAtTime(root*ratio,when+.062)
      gain.gain.setValueAtTime(0,when)
      gain.gain.linearRampToValueAtTime(level*weight,when+.006)
      gain.gain.exponentialRampToValueAtTime(.00001,when+decay)
      voice.connect(gain).connect(audio.destination)
      voice.start(when);voice.stop(when+decay+.01)
    }
  }
  let approach
  function announce(text,cue,until){
    if(text){approach=until;el('#speech').textContent=text}
    if(!cue||!audio||quiet)return
    if(cue==='supply'||cue==='bloom'){
      const phrase=cue==='supply'?[294,440]:[392,587,784,1175]
      phrase.forEach((hz,i)=>pluck(hz,audio.currentTime+i*.119,.093))
      return
    }
    const notes={cut:[470,80],dash:[630,150],draw:[196,490],danger:[123,93],break:[102,32]}[cue]
    {
      const voice=audio.createOscillator(),gain=audio.createGain(),when=audio.currentTime
      voice.type=cue==='danger'?'sawtooth':'sine'
      voice.frequency.setValueAtTime(notes[0],when)
      voice.frequency.exponentialRampToValueAtTime(notes[1],when+.21)
      gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(cue==='danger'?.032:.11,when+.015)
      gain.gain.exponentialRampToValueAtTime(.0001,when+.64)
      voice.connect(gain).connect(audio.destination);voice.start(when);voice.stop(when+.65)
    }
  }
  function reset(){
    portrait=false;orbit=0;el('#portrait').setAttribute('aria-pressed','false')
    world=valley(announce);theta=0;pitch=.155;distance=5.45
    announce('Explore the valley. E to gather, deliver, speak or cultivate.')
  }
  function draw(){
    const s=world,a=s.you
    const ratio=Math.min(1.6,devicePixelRatio,Math.sqrt(2200000/(canvas.clientWidth*canvas.clientHeight)))
    const width=Math.round(canvas.clientWidth*ratio),height=Math.round(canvas.clientHeight*ratio)
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    render({view:'crossing',angle:(portrait?a.pose.yaw+orbit:theta)*180/Math.PI,hour:hour(),zoom:.97,wind:s.time,
      actors:{x:a.x,z:a.z,focus:portrait?1.772:1.14,pitch:portrait?.025:pitch,distance:portrait?.82:distance,data:figures(s,mesh)}})
    const nearest=s.nearest(s.people)
    const danger=s.people.find(p=>p.danger)
    const {site,friend}=s.contacts()
    if(approach&&(friend||(approach==='any'&&site))){
      el('#speech').textContent=''
      approach=null
    }
    const target=danger||(a.load?s.shops.find(w=>w.input===a.load):s.insight>=s.realm&&s.shops.find(w=>w.output))||nearest
    const bearing=Math.atan2(target.x-a.x,a.z-target.z)+theta
    const arrow='↑↗→↘↓↙←↖'[(Math.round(bearing*4/Math.PI)+16)%8]
    el('#trail').textContent=target.id+' '+arrow+' '+Math.ceil(s.distance(a,target))+' paces  ·  '+
      (site?site.id+' / '+(site.input?site.stock+' '+site.input+' → '+site.output+' '+site.product:site.stock+' '+site.item)+' · E':target.thought||'Deliver or cultivate')+
      (friend?'  ·  T talk to '+friend.id:'')
    el('#vitals').textContent='Meridian '+s.realm+'　·　'+s.insight+' insight　·　'+(a.load||'empty hands')
    el('progress').value=s.qi
  }
  function frame(now){
    const elapsed=Math.min(.12,(now-previous)/1000);previous=now
    if(!dialog.open){
      const x=Number(keys.has('d'))-Number(keys.has('a')),z=Number(keys.has('s'))-Number(keys.has('w'))
      theta+=(Number(keys.has('arrowleft'))-Number(keys.has('arrowright')))*elapsed*2
      const c=Math.cos(theta),b=Math.sin(theta)
      for(let left=elapsed;left>0;left-=1/60)world.tick(Math.min(left,1/60),x*c+z*b,z*c-x*b)
      draw()
    }
    if(!dialog.open)frameId=requestAnimationFrame(frame)
  }
  function pause(){
    cancelAnimationFrame(frameId);keys.clear();drag=false
    if(!dialog.open){dialog.showModal();audio?.suspend()}
  }
  el('#start').onclick=()=>{
    if(window.AudioContext){
      const first=!audio
      audio??=new AudioContext();if(!quiet)audio.resume()
      if(first&&!quiet)pluck(196,audio.currentTime,.072)
    }
    frameId=requestAnimationFrame(frame);dialog.close();el('#start').textContent='Resume';el('#reset').hidden=false
    el('#reset').textContent='Start over';previous=performance.now()
  }
  el('#reset').onclick=()=>{
    if(el('#reset').textContent==='Start over'){el('#reset').textContent='Confirm restart';return}
    reset();el('#start').click()
  }
  let quiet=isMuted()
  const sound=el('#studySound')
  function syncSound(){
    sound.textContent=quiet?'Unmute':'Mute'
    sound.setAttribute('aria-pressed',String(quiet))
    if(quiet)audio?.suspend()
    else if(!dialog.open)audio?.resume()
  }
  sound.onclick=()=>{quiet=!quiet;syncSound()}
  syncSound()
  el('#portrait').onclick=()=>{
    portrait=!portrait;orbit=0;el('#portrait').setAttribute('aria-pressed',String(portrait))
  }
  el('#pause').onclick=pause
  dialog.oncancel=e=>e.preventDefault()
  addEventListener('blur',pause,options)
  addEventListener('keydown',e=>{
    if(dialog.open||e.ctrlKey||e.metaKey||e.altKey)return
    const key=e.key.toLowerCase()
    if(key==='escape'){pause();return}
    if(key===' ')e.preventDefault()
    keys.add(key)
    if(!e.repeat&&['shift',' ','e','t'].includes(key))world.act(key==='shift'?'dash':key===' '?'cut':key)
  },options)
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()),options)
  const old=[canvas.onpointerdown,canvas.onlostpointercapture,canvas.onpointermove,canvas.onwheel]
  canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId)}
  canvas.onlostpointercapture=()=>{drag=false}
  canvas.onpointermove=e=>{if(drag){
    if(portrait){orbit-=e.movementX*.006;return}
    theta-=e.movementX*.006
    pitch=Math.max(.025,Math.min(.96,pitch+e.movementY*.006))
  }}
  canvas.onwheel=e=>{distance=Math.max(3,Math.min(10,distance+e.deltaY*.008))}
  el('#leave').onclick=el('#exitStudy').onclick=leave
  el('#start').textContent='Begin study'
  el('#reset').hidden=true
  reset();draw();pause()
  return ()=>{
    controller.abort()
    cancelAnimationFrame(frameId)
    audio?.close()
    dialog.close()
    ;[canvas.onpointerdown,canvas.onlostpointercapture,canvas.onpointermove,canvas.onwheel]=old
    for(const id of ['portrait','studySound','leave','exitStudy','start','pause','reset'])el('#'+id).onclick=null
  }
}

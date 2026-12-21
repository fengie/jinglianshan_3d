(() => {
  const el=q=>document.querySelector(q),canvas=el('canvas'),dialog=el('dialog')
  let render,world,theta=0,pitch=.41,distance=7,previous=0,audio,muted=false,drag=false
  const keys=new Set(),mesh=new Float32Array(196608)
  function announce(text,cue){
    if(text)el('#speech').textContent=text
    if(!cue||!audio||muted)return
    const notes={cut:[470,80],dash:[630,150],draw:[196,490],danger:[123,93],break:[102,32],bloom:[392,587,784,1175]}[cue]
    for(let i=0;i<(cue==='bloom'?4:1);i++){
      const voice=audio.createOscillator(),gain=audio.createGain(),when=audio.currentTime+i*.094
      voice.type=cue==='danger'?'sawtooth':'sine'
      voice.frequency.setValueAtTime(notes[i],when)
      if(cue!=='bloom')voice.frequency.exponentialRampToValueAtTime(notes[1],when+.21)
      gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(cue==='danger'?.032:.11,when+.015)
      gain.gain.exponentialRampToValueAtTime(.0001,when+.64)
      voice.connect(gain).connect(audio.destination);voice.start(when);voice.stop(when+.65)
    }
  }
  function reset(){
    world=valley(announce);theta=0;pitch=.41;distance=7
    announce('Explore the valley. E to gather, deliver, speak or cultivate.')
  }
  function draw(){
    const s=world,a=s.you
    const ratio=Math.min(1.6,devicePixelRatio,Math.sqrt(2200000/(innerWidth*innerHeight)))
    const width=Math.round(innerWidth*ratio),height=Math.round(innerHeight*ratio)
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    render({view:'crossing',angle:theta*180/Math.PI,hour:17.55,zoom:.97,wind:s.time,
      actors:{x:a.x,z:a.z,pitch,distance,data:figures(s,mesh)}})
    const nearest=s.nearest(s.people)
    const danger=s.people.find(p=>p.danger)
    const {site,friend}=s.contacts()
    const target=danger||(a.load?s.shops.find(w=>w.input===a.load):s.insight>=s.realm&&s.shops.find(w=>w.output))||nearest
    const bearing=Math.atan2(target.x-a.x,a.z-target.z)+theta
    const arrow='↑↗→↘↓↙←↖'[(Math.round(bearing*4/Math.PI)+16)%8]
    el('#trail').textContent=target.id+' '+arrow+' '+Math.ceil(s.distance(a,target))+' paces  ·  '+
      (site?site.id+' / '+(site.input?site.output+' '+site.product:site.stock+' '+site.item)+' · E':target.thought||'Deliver or cultivate')+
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
    requestAnimationFrame(frame)
  }
  function pause(){
    keys.clear();drag=false
    if(!dialog.open){dialog.showModal();audio?.suspend()}
  }
  el('#start').onclick=()=>{
    if(window.AudioContext){audio??=new AudioContext();audio.resume()}
    dialog.close();el('#start').textContent='Resume';el('#reset').hidden=false
    el('#reset').textContent='Start over';previous=performance.now()
  }
  el('#reset').onclick=()=>{
    if(el('#reset').textContent==='Start over'){el('#reset').textContent='Confirm restart';return}
    reset();el('#start').click()
  }
  el('#pause').onclick=pause
  el('#sound').onclick=()=>{muted=!muted;el('#sound').textContent=muted?'Sound off':'Sound on';el('#sound').blur()}
  dialog.oncancel=e=>e.preventDefault()
  addEventListener('blur',pause)
  addEventListener('keydown',e=>{
    if(dialog.open)return
    const key=e.key.toLowerCase()
    if(key==='escape'){pause();return}
    if(key===' ')e.preventDefault()
    keys.add(key)
    if(!e.repeat&&['shift',' ','e','t'].includes(key))world.act(key==='shift'?'dash':key===' '?'cut':key)
  })
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
  canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId)}
  canvas.onlostpointercapture=()=>{drag=false}
  canvas.onpointermove=e=>{if(drag){
    theta-=e.movementX*.006
    pitch=Math.max(.12,Math.min(.96,pitch+e.movementY*.006))
  }}
  canvas.onwheel=e=>{distance=Math.max(3,Math.min(10,distance+e.deltaY*.008))}
  canvas.onwebglcontextlost=e=>{e.preventDefault();pause()}
  canvas.onwebglcontextrestored=()=>{render=makeScene(canvas);draw()}
  try{
    render=makeScene(canvas);reset();draw();pause();requestAnimationFrame(frame)
  }catch(e){el('#speech').textContent='WebGL unavailable. Enable graphics acceleration and reload.';throw e}
})()

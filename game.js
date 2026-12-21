'use strict';
const exhibits = ['Fruit Cart', 'Steam Tower', 'Spice Bins'];
const captions = [
  ['Three rows of fruit, sorted by color.', 'Four spokes meet at a gold hub.'],
  ['One fire heats four stacked steamers.', 'Each steamer has two wooden handles.'],
  ['Each tag matches the spice above it.', 'Each scoop holds a little of the spice below.']
];
const hours=[12,17.55,0,6.42];
const names=['Noon','Dusk','Night','Dawn'];
const nextHour=hour=>hours[(hours.indexOf(hour)+1)%hours.length];
function start() {
  return {view:'gate', facade:0, item:0, angle:0, hour:12, zoom:1, browsing:false, orbit:0};
}
function step(s, action, value) {
  switch(action) {
    case 'gate': case 'back': s.view='gate'; s.browsing=false; break;
    case 'lotus': s.view='lotus';s.browsing=false;break;
    case 'lake': s.view='lake'; s.browsing=false; break;
    case 'open': case 'browse': s.view='exhibit'; s.browsing=true; break;
    case 'visit': if(s.browsing) s.browsing=false; break;
    case 'next': if(s.view==='exhibit'&&!s.browsing) s.item=(s.item+1)%exhibits.length; break;
    case 'change': if(s.view==='gate') s.facade=1-s.facade; break;
    case 'select': if(s.browsing && Number.isInteger(value) && exhibits[value]) s.item=value; break;
    case 'light': s.hour=nextHour(s.hour); break;
    case 'closer': case 'farther':
      s.zoom=Math.max(.7, Math.min(1.5,s.zoom+(action==='closer'?.1:-.1))); return;
    case 'turn': case 'drag': {
      const key=s.view==='exhibit'?'angle':'orbit';
      s[key]=((s[key]+(action==='turn'?45:value))%360+360)%360;
      return;
    }
    default: return;
  }
  if(['gate','back','lake','lotus','open','browse','visit'].includes(action)) {
    s.orbit=0;
    s.zoom=1;
  }
}
// Noise excites a short damped delay loop. A quiet second string answers the first.
function stringPhrase(rate,reverse=false){
  const samples=new Float32Array(Math.ceil(rate*6.4));
  let seed=741;
  function string(when,hz,gain,damping){
    const n=Math.round(rate/hz-.5), line=new Float32Array(n);
    for(let i=0;i<n;i++){
      seed=seed*16807%2147483647;
      line[i]=(seed/2147483647-.5)*Math.sin(i*Math.PI/n);
    }
    let body=0;
    for(let i=0,k=Math.round(when*rate);k<samples.length;k++,i++){
      const j=i%n, x=line[j], t=i/rate;
      line[j]=damping*(x+line[(j+1)%n])*.5;
      body+=.29*(x-body);
      samples[k]+=gain*Math.min(1,t*220)*Math.exp(-1.7*t)*
        (body+.15*Math.sin(2*Math.PI*hz*t+.5*Math.exp(-30*t)));
    }
  }
  const phrase=reverse?[9,7,4,2,0,-12]:[-12,0,7,9,14,16];
  [0,.45,.62,1.33,1.59,2.28].forEach((time,i)=>{
    const hz=196*2**(phrase[i]/12);
    string(time,hz,.52,.996);
    string(time+.066,hz*1.004,.21,.992);
    string(time+.31,hz*.5,.12,.987);
  });
  return samples;
}
// Match the six seams and widening puff intervals in the renderer.
// The narrow hiss loses its edge first, leaving air moving inside the bamboo.
function ventSound(rate){
  const pcm=new Float32Array(Math.ceil(rate*1.96));
  const flow=new Float32Array(pcm.length);
  for(let j=0;j<6;j++)for(let k=0;k<12;k++){
    const onset=Math.round(rate*(.014*k*k+j*.024));
    const width=Math.round(rate*(.055+.006*k));
    for(let i=0;i<width&&onset+i<flow.length;i++)
      flow[onset+i]+=Math.sin(Math.PI*i/width)**2/(1+k*.18);
  }
  let seed=8191,air=0,body=0,prev=0,older=0;
  const pole=Math.exp(-2*Math.PI*85/rate);
  for(let i=0;i<pcm.length;i++){
    const t=i/rate, pressure=Math.max(0,1-t/1.96);
    seed=seed*16807%2147483647;
    const noise=seed/1073741824-1;
    air+=(noise-air)*(1-Math.exp(-2*Math.PI*(1800+4600*pressure)/rate));
    body+=(air-body)*(1-Math.exp(-2*Math.PI*1100/rate));
    const rim=2*pole*Math.cos(2*Math.PI*(486+230*pressure**2)/rate)*prev
      -pole*pole*older+(1-pole)*(air-body);
    older=prev;prev=rim;
    const breath=Math.min(1,t*32)*pressure**.8*(.24+.11*flow[i]);
    pcm[i]=breath*(.45*(air-body)+.52*rim);
  }
  return pcm;
}
if(typeof module!=='undefined') module.exports={start,step,exhibits,stringPhrase,ventSound};
else {
  const s=start(), $=id=>document.getElementById(id), canvas=document.querySelector('canvas');
  let rake=0,closeStudy=null;
  let render, frame=0, pointer=null;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let demonstration=null;
  const demos=['roll','steam','scoop'];
  function showMoment(tick){
    $('moment').value=tick;
    $('stamp').textContent=(tick/100).toFixed(2)+' s';
    $('moment').setAttribute('aria-valuetext',$('stamp').textContent);
  }
  showMoment(0);
  function demonstrate(id,held){
    if(demonstration?.id==='steam')silence();
    demonstration=id?{id,start:performance.now(),held}:null;
    if(id==='steam'&&held===undefined&&!reduce.matches&&!muted)vent(demonstration);
    showMoment(Math.round((held??0)*100));
    $('roll').textContent=id==='roll'?'Reset cart':'Roll cart';
    $('steam').textContent=id==='steam'?'Clear steam':'Vent steam';
    $('scoop').textContent=id==='scoop'?'Put back':'Lift scoops';
  }
  let context,voice,muted=false,opened=false,flowerHour=0;
  let bloom=0,wind=0,origin=0,began=null;
  let cranes=false, dance=0, playing=null, generation=0, reedBuffer, duet=true;
  let answer=reedScore.answer;
  function showPose(time){
    dance=time;
    $('pose').value=Math.round(time*100);
    $('pose').setAttribute('aria-valuetext',time.toFixed(2)+' seconds');
    if(time>=reedScore.duration)playing=null;
    $('awaken').textContent=playing!==null?'Pause':time===0||time>=reedScore.duration?'Dance':'Resume';
  }
  $('pose').oninput=()=>{
    playing=null;
    silence();
    showPose(Number($('pose').value)/100);
    if(!frame)frame=requestAnimationFrame(draw);
  };
  function silence(){
    generation++;
    if(voice){
      for(const src of voice.sources){
        if(voice.started.has(src))src.stop();
        src.disconnect();
      }
      for(const node of [...voice.nodes,...voice.pans])node.disconnect();
      voice=null;
    }
  }
  let steamBuffer;
  async function vent(burst){
    const token=generation;
    try{
      context??=new AudioContext();
      if(context.state!=='running')await context.resume();
      if(token!==generation||burst!==demonstration||muted||document.hidden||reduce.matches)return;
      if(!steamBuffer){
        const pcm=ventSound(context.sampleRate);
        const buf=context.createBuffer(1,pcm.length,context.sampleRate);
        buf.copyToChannel(pcm,0);
        steamBuffer=buf;
      }
      const age=(performance.now()-burst.start)/1000;
      if(age>=steamBuffer.duration)return;
      const src=context.createBufferSource();
      voice={sources:[src],nodes:[],pans:[],started:new Set()};
      src.buffer=steamBuffer;
      src.connect(context.destination);
      src.start(context.currentTime,age);
      voice.started.add(src);
    }catch{
      if(token===generation){silence();$('mute').textContent='Audio unavailable'}
    }
  }
  async function play(startPose){
    silence();
    if(muted)return;
    const token=generation;
    try{
      context??=new AudioContext();
      if(context.state!=='running')await context.resume();
      if(generation!==token||muted||s.view!=='lotus'||voice||document.hidden||(cranes&&playing===null))return;
      function buffer(pcm){
        const buf=context.createBuffer(1,pcm.length,context.sampleRate);
        buf.copyToChannel(pcm,0);
        return buf;
      }
      const rate=context.sampleRate;
      const tracks=cranes?(reedBuffer??=[...reedPair(rate),...breathPair(rate)].map(buffer)):
        [buffer(stringPhrase(rate,!opened))];
      const mix=voice={sources:[],nodes:[],pans:[],started:new Set()};
      for(const [i,track] of tracks.entries()){
        const src=context.createBufferSource();
        mix.sources.push(src);
        src.buffer=track;
        let out=src;
        if(i>=2){
          const gain=context.createGain();
          mix.nodes.push(gain);
          gain.gain.value=Number(duet);
          out=out.connect(gain);
        }
        if(cranes&&context.createStereoPanner){
          const pan=context.createStereoPanner();
          mix.pans.push(pan);
          pan.pan.value=reedPan(i%2,s.orbit);
          out=out.connect(pan);
        }
        out.connect(context.destination);
      }
      const lead=.008, when=context.currentTime+lead;
      let offset=0;
      if(cranes){
        const scheduled=performance.now()+lead*1000;
        // Cold synthesis isn't part of the dance. If a delayed resume has
        // already shown later poses, join them without rewinding the birds.
        if(startPose===dance){
          offset=dance;
          playing=scheduled-dance*1000;
        }else offset=Math.max(0,(scheduled-playing)/1000);
      }
      // Advance only the partner's two stems. Keep the same recordings and clock.
      for(const [i,src] of mix.sources.entries()){
        const at=offset+(i%2?reedScore.answer-answer:0);
        if(at>=src.buffer.duration)continue;
        src.start(when,at);
        mix.started.add(src);
      }
    }catch{silence(); $('mute').textContent='Audio unavailable'; }
  }
  function unfurl(){
    opened=!opened;
    origin=bloom;
    began=performance.now();
    $('awaken').textContent=opened?'Fold':'Unfold';
    play();
    if(!frame)frame=requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      silence();
      if(playing!==null){playing=null;showPose(dance)}
    }
  });
  const fail=()=>{silence(); $('error').hidden=false; };
  function draw(){
    frame=0;
    if(closeStudy)return;
    try {
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h) return;
      const d=Math.min(devicePixelRatio,Math.sqrt(1600000/(w*h)));
      if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
        canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      }
      const angle=s.view==='exhibit'?s.angle:s.orbit;
      const framing=s.browsing ? .72 : s.view==='exhibit' ? 1.17 : 1;
      const lotus=s.view==='lotus', hour=lotus?flowerHour:s.hour;
      if(lotus&&cranes&&playing!==null){
        showPose(Math.min(reedScore.duration,Math.max(dance,(performance.now()-playing)/1000)));
      }
      if(lotus&&began!==null){
        const t=reduce.matches?1:Math.min(1,Math.max(0,(performance.now()-began)/3800));
        bloom=origin+(Number(opened)-origin)*t;
        wind=bloom*3.5;
        if(t===1)began=null;
      }
      const age=!demonstration?0:demonstration.held??(reduce.matches?1.6:(performance.now()-demonstration.start)/1000);
      if(age>=3.73&&demonstration.held===undefined)demonstrate(null);
      if(demonstration&&demonstration.held===undefined)showMoment(Math.round(age*100));
      render({...s,rake:s.browsing?0:rake,angle,hour,answer,...(demonstration?{[demonstration.id]:age}:{}),
        dance:lotus&&cranes?dance:null,bloom:lotus?bloom:0,wind:lotus?wind:0,zoom:s.zoom*framing});
      if((lotus&&(began!==null||playing!==null))||(demonstration&&demonstration.held===undefined&&!reduce.matches))frame=requestAnimationFrame(draw);
      $('region').textContent=['Kunlun',names[hours.indexOf(hour)],Math.round(angle)+'°'].join('  ·  ');
    }catch{fail()}
  }
  $('cross').oninput=()=>update('cross',$('cross').valueAsNumber);
  $('moment').oninput=()=>update('moment',$('moment').valueAsNumber);
  function update(action,value){
    if(closeStudy){
      if(action==='resize'||action==='road')return;
      closeStudy();closeStudy=null;
      $('roadPanel').hidden=true;
      document.body.classList.toggle('road',false);
      $('road').setAttribute('aria-pressed','false');
      $('road').focus();
    }
    if(action==='road'){
      silence();playing=began=null;demonstration=null;
      document.body.classList.toggle('road',true);
      for(const id of ['gate','lake','lotus','browse','road'])$(id).setAttribute('aria-pressed',String(id==='road'));
      $('roadPanel').hidden=false;
      closeStudy=studyRoad(canvas,render,()=>muted,()=>s.hour,()=>update('return'));
      return;
    }
    if(action==='cross'){
      if(!s.cross||!value)s.orbit=0;
      s.cross=value/100;
    }
    if(action==='change'&&s.cross)step(s,'gate');
    if(['back','gate','open','browse','lake','lotus','change'].includes(action)){
      s.cross=0;
      $('cross').value=0;
    }
    if(s.view==='lotus'&&action==='cranes'){
      silence();
      began=playing=null;
      bloom=Number(opened);wind=bloom*3.5;
      cranes=!cranes;
      if(cranes)showPose(0);
      else $('awaken').textContent=opened?'Fold':'Unfold';
    }
    if(s.view==='lotus'&&action==='awaken'){
      if(!cranes){unfurl();return}
      if(playing!==null){playing=null;silence();showPose(dance)}
      else{
        if(dance>=reedScore.duration)dance=0;
        playing=performance.now()-dance*1000;
        play(dance);
        showPose(dance);
      }
      if(!frame)frame=requestAnimationFrame(draw);
      return;
    }
    if(s.view==='lotus'&&cranes&&action==='together'){
      answer=answer===0?reedScore.answer:0;
      $('together').setAttribute('aria-pressed',String(answer===0));
      if(playing!==null)play();
      if(!frame)frame=requestAnimationFrame(draw);
      return;
    }
    if(s.view==='lotus'&&cranes&&action==='duet'){
      duet=!duet;
      $('duet').setAttribute('aria-pressed',String(duet));
      if(voice)for(const node of voice.nodes)node.gain.setTargetAtTime(Number(duet),context.currentTime,.012);
      return;
    }
    if(action==='mute'){
      muted=!muted;
      $('mute').setAttribute('aria-pressed',String(muted));
      if(muted)silence();
      else if(cranes&&playing!==null)play();
      else if(demonstration?.id==='steam'&&demonstration.held===undefined)vent(demonstration);
      return;
    }
    if(s.view==='lotus'&&action==='light')flowerHour=nextHour(flowerHour);
    else step(s,action,value);
    const demo=s.view==='exhibit'&&!s.browsing?demos[s.item]:null;
    for(const id of demos)$(id).hidden=id!==demo;
    if(demonstration&&demonstration.id!==demo)demonstrate(null);
    if(demo&&action===demo)demonstrate(demonstration?null:demo);
    if(demo&&action==='moment')demonstrate(value?demo:null,value/100);
    const lotus=s.view==='lotus';
    if(!lotus&&began!==null){began=null;bloom=Number(opened);wind=bloom*3.5}
    if(!lotus){
      if(demonstration?.id!=='steam')silence();
      playing=null;cranes=false;
      $('awaken').textContent=opened?'Fold':'Unfold';
    }
    $('cranes').textContent=cranes?'Lotus':'Cranes';
    $('cranes').setAttribute('aria-pressed',String(cranes));
    $('pose').setAttribute('aria-label','Dance timeline');
    $('score').hidden=!cranes;
    if(cranes&&voice&&(action==='turn'||action==='drag'))
      voice.pans.forEach((node,i)=>node.pan.setTargetAtTime(reedPan(i%2,s.orbit),context.currentTime,.025));
    if(!frame) frame=requestAnimationFrame(draw);
    if(action==='drag')return;
    const gate=s.view==='gate',lake=s.view==='lake';
    document.body.classList.toggle('study',lotus);
    $('tide').hidden=!lotus&&!demo;
    $('awaken').hidden=$('cranes').hidden=!lotus;
    $('entrance').hidden=!gate;$('back').hidden=gate;
    $('items').hidden=$('visit').hidden=!s.browsing;
    $('rake').hidden=!demo||!render.canRake;
    if(action==='rake'&&demo){
      rake=rake===0?-1:rake===-1?1:0;
      $('rake').textContent=rake===0?'Soft light':rake<0?'West light':'East light';
    }
    $('inspect').hidden=$('demo').hidden=$('next').hidden=!demo;
    $('title').textContent=lotus?(cranes?'Reed dance':'Lotus tide'):gate?(s.facade?'Gallery':'Portal'):lake?'Moon Gate Lake':exhibits[s.item];
    $('detail').textContent=lotus?(cranes?'Together matches the landings. Turn Melody off to hear just wings and water.':'Drag to orbit. Unfold the flowers to hear their strings.'):gate?'Visit the river market or find the cranes in Lotus tide.':lake?'Return to the gate to revisit your selection.':
      (s.browsing?'Preview ':'Exhibit ')+(s.item+1)+' of '+exhibits.length+' · '+
      captions[s.item][s.browsing?0:1];
    $('light').textContent='Set '+names[hours.indexOf(nextHour(lotus?flowerHour:s.hour))].toLowerCase();
    Array.from($('items').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===s.item)));
    if(gate&&s.cross){
      $('title').textContent=s.cross<.54?'Approach':s.cross<.84?'Threshold':'Inner court';
      $('detail').textContent='Drag to look around. Choose Gate to return.';
    }
    for(const id of ['gate','lake','lotus','browse']) $(id).setAttribute('aria-pressed',String(id==='browse'?s.browsing:id===s.view));
    if(action==='open'||action==='browse') $('items').children[s.item].focus();
    if(action==='visit') $('next').focus();
    if(action==='back') $('open').focus();
  }
  for(const b of document.querySelectorAll('nav button,footer button')) {
    b.onclick=()=>b.id?update(b.id):update('select',Array.from($('items').children).indexOf(b));
  }
  addEventListener('keydown',e=>{
    if(closeStudy||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    const action={e:'change',k:'back',t:'light',Escape:'back'}[e.key.length===1?e.key.toLowerCase():e.key];
    if(action) update(action);
  });
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointer=e.clientX};
  canvas.onlostpointercapture=()=>{pointer=null};
  canvas.onpointermove=e=>{
    if(pointer!==null&&canvas.hasPointerCapture(e.pointerId)){
      update('drag',(e.clientX-pointer)*180/canvas.clientWidth);pointer=e.clientX;
    }
  };
  canvas.addEventListener('webglcontextlost',fail);
  try{
    render=window.makeScene(canvas);
    new ResizeObserver(()=>update('resize')).observe(canvas);
    update(['#lotus','#cranes'].includes(location.hash)?'lotus':'start');
    if(location.hash==='#cranes')update('cranes');
  }catch{fail()}
}

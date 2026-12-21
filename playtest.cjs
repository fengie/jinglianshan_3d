// Run the released file with real browser input and offline graphics.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const hash=b=>createHash('sha256').update(b).digest('hex');
const [file,revision]=process.argv.slice(2);
assert.match(revision,/^[a-f0-9]{40}$/);
const bytes=fs.readFileSync(file);
assert(bytes.length<128*1024, 'Review the offline size budget');
const url=pathToFileURL(file).href;
// Keep the real-time journey intact. On a separate device render the same
// graph without speakers and compare each channel with the score export.
async function compareMix(browser){
  const {listen}=require('./listen.cjs');
  const room=await browser.newPage({offline:true,viewport:{width:480,height:480}});
  await room.addInitScript(()=>{
    window.AudioContext=class extends OfflineAudioContext{
      // 5.3 seconds of score after the 8 ms scheduling lead.
      constructor(){super(2,254400+384,48000);window.mixDevice=this}
      get state(){return 'running'} // Skip device permission and resume latency.
    };
  });
  for(const mode of ['answer','together'])for(const melody of [true,false]){
    await room.goto('about:blank');
    await room.goto(url+'#cranes');
    if(mode==='together')await room.locator('#together').click();
    if(!melody)await room.locator('#duet').click();
    await room.locator('#awaken').click();
    const error=await room.evaluate(async encoded=>{
      const pcm=atob(encoded),audio=await window.mixDevice.startRendering();
      const data=new DataView(Uint8Array.from(pcm,c=>c.charCodeAt(0)).buffer);
      let worst=0;
      for(let c=0;c<2;c++){
        const samples=audio.getChannelData(c);
        for(let i=0;i<samples.length;i++){
          const expected=i<384?0:data.getInt16((i-384)*4+c*2,true)/32767;
          worst=Math.max(worst,Math.abs(samples[i]-expected));
        }
      }
      return worst;
    },listen(mode,0,melody).subarray(44).toString('base64'));
    assert(error<1/32767,`Stereo mismatch for ${mode} melody=${melody}: ${error}`);
  }
  await room.close();
}
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1100,height:700}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(r.url()!==url)errors.push('external request')});
    await page.addInitScript(()=>{
      const gl=WebGLRenderingContext.prototype;
      const upload=gl.bufferData;
      window.meshUploads=0;
      gl.bufferData=function(...args){
        if(args[0]===this.ARRAY_BUFFER)window.meshUploads++;
        return upload.apply(this,args);
      };
    });
    await page.clock.install();
    await page.goto(url);
    const click=id=>page.locator('#'+id).click({timeout:4000});
    async function repeatNext(){
      const next=page.locator('#next'),back=page.locator('#back');
      const spot=await next.boundingBox(),home=await back.boundingBox();
      for(const expected of ['Spice Bins','Fruit Cart','Steam Tower']){
        await page.mouse.click(spot.x+spot.width/2,spot.y+spot.height/2);
        assert.equal(await title(),expected);
        assert.deepEqual(await next.boundingBox(),spot);
        assert.deepEqual(await back.boundingBox(),home);
      }
    }
    const checkPressed=async button=>{
      await button.hover();
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      const ratio=await button.evaluate(el=>{
        const luminance=rgb=>{
          const [r,g,b]=rgb.match(/\d+/g).map(n=>n/255)
            .map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
          return .2126*r+.7152*g+.0722*b;
        };
        const style=getComputedStyle(el);
        const a=luminance(style.color),b=luminance(style.backgroundColor);
        return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
      });
      assert(ratio>=4.5,'Pressed label contrast on hover '+ratio);
    };
    const title=()=>page.locator('#title').innerText();
    // The labels change in the click handler, but WebGL draws on the next frame.
    // Wait through presentation before sampling either the page or its canvas.
    const presented=async()=>{
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      assert(!await page.locator('#error').isVisible());
    };
    const picture=async()=>{
      await presented();
      const shot=await page.locator('canvas').screenshot();
      assert(shot.length>10000,'No detailed scene');
      return hash(shot);
    };
    const initial=await picture();
    // At noon the far water should settle without a band of mist erasing the middle roof.
    const desktop=page.viewportSize();
    await page.setViewportSize({width:900,height:600});
    await click('lake');
    await presented();
    const contrast=await page.evaluate(async data=>{
      const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
      const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
      const ctx=new OffscreenCanvas(image.width,image.height).getContext('2d');
      ctx.drawImage(image,0,0);
      image.close();
      function vertical(x,y,w,h){
        const {data:p}=ctx.getImageData(x,y,w,h);
        let total=0;
        for(let i=4*w;i<p.length;i+=4){
          const j=i-4*w;
          total+=Math.abs(.299*(p[i]-p[j])+.587*(p[i+1]-p[j+1])+.114*(p[i+2]-p[j+2]));
        }
        return total/(w*(h-1));
      }
      return [vertical(54,350,122,33),vertical(725,350,122,33),vertical(399,230,102,26)];
    },(await page.screenshot()).toString('base64'));
    assert(contrast[0]<9 && contrast[1]<9 && contrast[2]>5,'Lake and roof contrast '+contrast);
    await click('gate');
    await page.setViewportSize(desktop);
    assert.equal(await picture(),initial);
    const moment=page.getByRole('slider',{name:'Hold frame'});
    assert.equal(await moment.count(),0);
    await page.emulateMedia({reducedMotion:'reduce'});
    const walk=page.getByRole('slider',{name:'Walk through'});
    const gateUploads=await page.evaluate(()=>window.meshUploads);
    await walk.press('End');
    assert.equal(await title(),'Inner court');
    const court=await picture();
    assert.notEqual(court,initial);
    await click('turn');
    assert.notEqual(await picture(),court);
    await page.keyboard.press('k');
    assert.equal(await walk.inputValue(),'0');
    assert.equal(await picture(),initial);
    assert.equal(await page.evaluate(()=>window.meshUploads),gateUploads);
    await walk.press('End');
    await click('change');
    assert.equal(await walk.inputValue(),'0');
    assert.equal(await title(),'Gallery');
    await click('change');
    assert.equal(await picture(),initial);
    const sharedBounds=()=>page.locator('#awaken,#cranes,#mute,#turn,#closer,#farther,#back')
      .evaluateAll(nodes=>Object.fromEntries(nodes.map(el=>[el.id,el.getBoundingClientRect().toJSON()])));
    for(const width of [360,960,1000]){
      await page.setViewportSize({width,height:650});
      await click('lotus');
      const before=await sharedBounds();
      await click('cranes');
      assert.deepEqual(await sharedBounds(),before);
      const hit=rect=>page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2);
      await hit(before.awaken);
      assert.equal(await page.locator('#awaken').innerText(),'Pause');
      await hit(before.back);
      assert.equal(await title(),'Portal');
    }
    await page.setViewportSize({width:1100,height:700});
    await click('lotus');
    await checkPressed(page.locator('#lotus'));
    const bud=await picture();
    await click('cranes');
    await checkPressed(page.locator('#cranes'));
    const rest=await picture();
    assert.notEqual(rest,bud);
    const pose=page.locator('#pose');
    await pose.fill('165');
    const lifted=await picture();
    assert.notEqual(lifted,rest);
    const melody=page.getByRole('button',{name:'Melody'});
    await melody.click();
    assert.equal(await melody.getAttribute('aria-pressed'),'false');
    assert.equal(await picture(),lifted);
    await melody.click();
    assert.equal(await melody.getAttribute('aria-pressed'),'true');
    await click('together');
    assert.equal(await pose.inputValue(),'165');
    assert.notEqual(await picture(),lifted);
    await click('together');
    assert.equal(await picture(),lifted);
    await pose.fill('268');
    assert.notEqual(await picture(),lifted);
    await pose.fill('165');
    assert.equal(await picture(),lifted);
    await click('awaken');
    await page.waitForFunction(()=>Number(document.getElementById('pose').value)>170);
    await click('awaken');
    const paused=await picture();
    assert.equal(await picture(),paused);
    await click('together');
    await click('awaken');
    await page.waitForFunction(()=>document.getElementById('awaken').textContent==='Dance');
    assert.equal(await page.locator('#mute').innerText(),'Mute');
    await click('together');
    await click('cranes');
    assert.equal(await picture(),bud);
    assert.notEqual(bud,initial);
    await click('awaken');
    const flower=await picture();
    assert.notEqual(flower,bud);
    assert.equal(await picture(),flower);
    await click('mute');
    assert.equal(await page.locator('#mute').getAttribute('aria-pressed'),'true');
    await click('awaken');
    assert.equal(await picture(),bud);
    await click('light');
    assert.notEqual(await picture(),bud);
    await click('back');
    assert.equal(await picture(),initial);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.keyboard.press('e');
    const facade=await title();
    assert.notEqual(await picture(),initial);
    await click('browse');
    // Browse schedules the market's initial uploads on the next frame.
    // Compare rendered previews on both sides of the selection.
    const cart=await picture();
    const caption=async (stage,number,clue)=>{
      const text=await page.locator('#detail').textContent();
      assert(text.startsWith(stage+' '+number+' of 3'));
      assert.match(text,clue);
    };
    await caption('Preview',1,/rows of fruit/);
    const uploads=()=>page.evaluate(()=>window.meshUploads);
    const baseline=await uploads();
    assert(baseline>0);
    await page.getByRole('button',{name:'Steam Tower'}).click();
    await checkPressed(page.getByRole('button',{name:'Steam Tower'}));
    const before=await picture();
    assert.notEqual(before,cart);
    await caption('Preview',2,/four stacked steamers/);
    assert.equal(await uploads(),baseline,'Preview rebuilt the market');
    await click('turn');assert.notEqual(await picture(),before);
    const day=await picture();
    const phases=new Set([day]);
    const light=page.locator('#light'), lightBox=await light.boundingBox();
    for(const phase of ['Dusk','Night','Dawn','Noon']){
      assert.equal(await light.innerText(),'Set '+phase.toLowerCase());
      assert.deepEqual(await light.boundingBox(),lightBox);
      await page.keyboard.press('t');
      const image=await picture();
      assert.equal((await page.locator('#region').innerText()).split('·')[1].trim(),phase.toUpperCase());
      if(phase==='Noon')assert.equal(image,day);
      phases.add(image);
    }
    assert.equal(phases.size,4);
    await click('light');assert.notEqual(await picture(),day);
    // Keep exhibit framing fixed. Free orbit resets when the view changes.
    const sweep=async()=>{
      const {x,y,width,height}=await page.locator('canvas').boundingBox();
      const a=x+width/2,b=y+height/2;
      await page.mouse.move(a,b);
      await page.mouse.down();
      const samples=[];
      for(const offset of [0,.125,.25,0]){
        await page.mouse.move(a+offset*width,b);
        samples.push(await picture());
      }
      await page.mouse.up();
      assert.equal(samples[3],samples[0],'Drag must return to the same frame');
      assert.equal(new Set(samples).size,3,'A drag must change the view');
      return samples;
    };
    const dusk=await sweep();
    for(let i=0;i<3;i++)await click('light');
    const noon=await sweep();
    assert.equal(noon[0],day);
    dusk.forEach((shot,i)=>assert.notEqual(shot,noon[i]));
    await click('light');
    assert.deepEqual(await sweep(),dusk,'Restoring dusk must recover every angle');
    await click('visit');
    const selected=await picture();
    await caption('Exhibit',2,/wooden handles/);
    assert.equal(await uploads(),baseline,'Visit rebuilt the market');
    await repeatNext();
    const stops=new Set([selected]);
    for(const [name,number,clue] of [['Spice Bins',3,/scoop/],['Fruit Cart',1,/spokes/]]){
      await click('next');assert.equal(await title(),name);
      await caption('Exhibit',number,clue);
      stops.add(await picture());
      assert.equal(await uploads(),baseline,'Changing focus rebuilt the market');
    }
    assert.equal(stops.size,3);
    await click('next');assert.equal(await picture(),selected);
    assert.equal(await uploads(),baseline);
    await page.emulateMedia({reducedMotion:'reduce'});
    await click('steam');
    const vapor=await picture();
    assert.notEqual(vapor,selected);
    assert.equal(await picture(),vapor);
    await click('steam');assert.equal(await picture(),selected);
    await click('steam');assert.equal(await picture(),vapor);
    assert.equal(await uploads(),baseline+1,'Reuse the jet seeds');
    await click('next');assert(await page.locator('#steam').isHidden());
    const resting=await picture();
    assert(stops.has(resting));
    await click('scoop');
    const raised=await picture();
    await caption('Exhibit',3,/scoop holds/);
    assert.notEqual(raised,resting);
    assert.equal(await picture(),raised);
    await moment.fill('40');
    async function inspectLight(read){
      const soft=await read(), held=await moment.inputValue();
      const slot=await moment.boundingBox();
      await click('rake');
      const west=await read();
      await click('rake');
      const east=await read();
      assert.equal(new Set([soft,west,east]).size,3);
      assert.deepEqual(await moment.boundingBox(),slot);
      await click('rake');
      assert.equal(await read(),soft);
      assert.equal(await moment.inputValue(),held);
    }
    await inspectLight(picture);
    const lifting=await picture();
    assert.notEqual(lifting,resting);
    assert.notEqual(lifting,raised);
    await moment.fill('160');
    assert.equal(await picture(),raised);
    await click('scoop');assert.equal(await picture(),resting);
    await click('scoop');assert.equal(await picture(),raised);
    assert.equal(await uploads(),baseline+1,'Lifting the scoops rebuilt the market');
    await click('next');
    const parked=await picture();
    assert(stops.has(parked));
    await click('roll');
    const rolled=await picture();
    assert.notEqual(rolled,parked);
    assert.equal(await picture(),rolled);
    await moment.fill('50');
    await inspectLight(picture);
    const halfway=await picture();
    assert.notEqual(halfway,rolled);
    assert.notEqual(halfway,parked);
    await moment.press('End');
    assert.equal(await moment.inputValue(),'373');
    await moment.press('Home');
    assert.equal(await picture(),parked);
    await moment.fill('50');
    assert.equal(await picture(),halfway);
    await click('roll');assert.equal(await picture(),parked);
    await click('roll');await click('next');assert.equal(await picture(),selected);
    assert(await page.locator('#scoop').isHidden());
    await page.emulateMedia({reducedMotion:'no-preference'});
    await click('next');assert.equal(await picture(),resting);
    await click('scoop');
    await page.getByRole('button',{name:'Lift scoops'}).waitFor({timeout:9000});
    assert.equal(await picture(),resting);
    await click('next');await click('next');
    // Observe the actual audio graph after Lotus muted the whole gallery.
    await page.evaluate(()=>{
      window.ventEvents=[];
      const proto=AudioBufferSourceNode.prototype;
      for(const method of ['start','stop','disconnect']){
        const original=proto[method];
        proto[method]=function(...args){
          window.ventEvents.push([method,this.buffer.duration,args[1]]);
          return original.apply(this,args);
        };
      }
    });
    const events=()=>page.evaluate(()=>window.ventEvents.map(e=>e[0]));
    await click('steam');
    assert.deepEqual(await events(),[]);
    await click('steam');
    await click('mute');
    await click('steam');
    await page.waitForFunction(()=>window.ventEvents.length);
    const [,duration,offset]=await page.evaluate(()=>window.ventEvents[0]);
    assert(Math.abs(duration-1.96)<.001&&offset>=0&&offset<duration);
    await click('light');
    assert.deepEqual(await events(),['start']);
    await moment.fill('50');
    assert.deepEqual(await events(),['start','stop','disconnect']);
    await moment.press('Home');
    await click('steam');await click('next');
    assert.deepEqual(await events(),['start','stop','disconnect','start','stop','disconnect']);
    await click('next');await click('next');
    for(let i=0;i<3;i++)await click('light');
    await click('mute');
    await click('steam');
    await page.getByRole('button',{name:'Vent steam'}).waitFor({timeout:9000});
    assert.equal(await picture(),selected);
    assert.equal(await uploads(),baseline+1);
    await click('lake');assert.notEqual(await picture(),selected);
    await page.keyboard.press('k');assert.equal(await title(),facade);
    await click('open');await click('visit');assert.equal(await picture(),selected);
    await caption('Exhibit',2,/wooden handles/);
    const [,time,angle]= (await page.locator('#region').textContent()).split('·').map(x=>x.trim());
    const detail=await page.locator('#detail').textContent();
    const observed=[facade,await title(),parseInt(angle),time.toLowerCase(),detail.includes('Exhibit 2 of 3')?'exhibit':'unknown'].join(' / ');
    const expected='Gallery / Steam Tower / 45 / dusk / exhibit';
    assert.equal(observed,expected);
    // Compare the first half second at the ordinary front view, outside the controls.
    // Pixel coverage catches a late burst but cannot establish visitor recognition.
    for(let i=0;i<7;i++)await click('turn');
    for(let i=0;i<3;i++)await click('light');
    const capture=async()=>{
      await presented();
      return (await page.locator('canvas').screenshot()).toString('base64');
    };
    const cold=await capture();
    // Pause animation scheduling too. Freezing only performance.now keeps
    // the software renderer redrawing one pose while Clear waits for input.
    await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+60000));
    await click('steam');
    await page.clock.fastForward(500);
    assert.equal(await moment.getAttribute('aria-valuetext'),'0.50 s');
    const hot=(await page.locator('canvas').screenshot()).toString('base64');
    const changed=await page.evaluate(async pair=>{
      const [a,b]=await Promise.all(pair.map(async data=>{
        const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
        const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
        const ctx=new OffscreenCanvas(image.width,image.height).getContext('2d');
        ctx.drawImage(image,0,0);
        return ctx.getImageData(0,0,image.width,image.height).data;
      }));
      let n=0;
      for(let i=0;i<a.length;i+=4)
        if(Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-b[i+k])))>=48)n++;
      return n;
    },[cold,hot]);
    await click('steam');
    await page.clock.resume();
    assert.equal(await capture(),cold);
    assert(changed>=1500,'Faint opening steam at 500 ms: '+changed);
    await moment.fill('49');
    await moment.press('ArrowRight');
    await inspectLight(capture);
    assert.equal(await capture(),hot,'Held steam must reproduce live playback at 500 ms');
    await click('turn');
    assert.notEqual(await capture(),hot);
    assert.equal(await moment.getAttribute('aria-valuetext'),'0.50 s');
    for(let i=0;i<7;i++)await click('turn');
    assert.equal(await capture(),hot);
    await click('next');
    assert.equal(await moment.inputValue(),'0');
    await click('next');await click('next');
    assert.equal(await capture(),cold);
    // Compare the same central patch of each exhibit by day and night.
    // Whole-frame averages let bright windows hide an unreadable foreground.
    const foreground=async()=>page.evaluate(async data=>{
      const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
      const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
      const ctx=new OffscreenCanvas(160,80).getContext('2d');
      ctx.drawImage(image,80-image.width/2,40-image.height/2);
      image.close();
      const pixels=ctx.getImageData(0,0,160,80).data;
      let total=0;
      for(let i=0;i<pixels.length;i+=4)
        total+=.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2];
      return total/(160*80);
    },await capture());
    const daylight=[];
    for(let i=0;i<3;i++){daylight.push(await foreground());await click('next')}
    await click('light');await click('light');
    for(const reference of daylight){
      assert(reference>60 && await foreground()>.65*reference,'Dim night exhibit: '+await title());
      await click('next');
    }
    await click('light');await click('light');
    assert.equal(await capture(),cold);
    await page.setViewportSize({width:360,height:680});
    await click('browse');
    for(const [name,number,clue] of [['Fruit Cart',1,/rows of fruit/],['Spice Bins',3,/tag/],['Steam Tower',2,/four stacked steamers/]]){
      await page.getByRole('button',{name}).click();
      assert.equal(await title(),name);await picture();
      await caption('Preview',number,clue);
      assert(await page.locator('#detail').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
    }
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await click('visit');
    await repeatNext();
    await click('lotus');
    await click('cranes');
    await click('together');
    assert.equal(await page.locator('#together').getAttribute('aria-pressed'),'true');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await click('back');
    assert(await page.locator('#together').isHidden());
    await page.evaluate(()=>document.querySelector('canvas').dispatchEvent(new Event('webglcontextlost')));
    await page.getByRole('button',{name:'Reload'}).click();
    await page.waitForSelector('#title:not(:empty)');
    assert.equal(await title(),'Portal');await picture();
    assert.deepEqual(errors,[]);
    await click('road');
    await click('start');
    await click('portrait');
    assert.equal(await page.locator('#portrait').getAttribute('aria-pressed'),'true');
    await click('portrait');
    assert.equal(await page.locator('#portrait').getAttribute('aria-pressed'),'false');
    await page.keyboard.down('w');
    await page.clock.runFor(180);
    await page.keyboard.up('w');
    await click('studySound');
    assert.equal(await page.locator('#studySound').textContent(),'Unmute');
    await page.keyboard.press('Escape');
    await click('reset');
    await click('reset');
    await click('leave');
    assert(await page.locator('#roadPanel').isHidden());
    await click('lotus');
    await click('gate');
    await click('road');
    await click('exitStudy');
    assert(await page.locator('#roadPanel').isHidden());
    assert.deepEqual(errors,[]);
    await compareMix(browser);
    const receipt={revision,engine:'WebGL',engineVersion:browser.version(),platform:process.platform,
      scenario:'gallery-v2',expected,observed,result:'pass',sha256:hash(bytes),
      evidence:'https://github.com/fengie/jinglianshan_3d/blob/'+revision+'/playtest.cjs'};
    fs.writeFileSync('playtest-receipt.json',JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
    console.log(receipt);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

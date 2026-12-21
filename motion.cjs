const {chromium}=require('playwright')
const fs=require('node:fs')
const {pathToFileURL}=require("url")
;(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
 try {
  const p=await b.newPage({viewport:{width:1280,height:720}})
  p.on('pageerror',e=>{console.error(e.message);process.exitCode=1})
  await p.addInitScript(()=>{let n=0;const q=new Map();window.requestAnimationFrame=f=>{q.set(++n,f);return n};window.cancelAnimationFrame=id=>q.delete(id);window.nextFrame=t=>{const fs=[...q.values()];q.clear();for(const f of fs)f(t)}})
  await p.goto(pathToFileURL(process.argv[2]).href)
  await p.locator('#road').click({timeout:5000})
  await p.locator('#start').click({timeout:5000})
  await p.mouse.move(620,350)
  await p.mouse.wheel(0,-410)
  await p.evaluate(()=>window.clockStart=performance.now())
  const commands={12:'w',36:'d',42:'-w',50:'Shift',52:'-Shift',61:'-d',66:'s',82:'-s',87:'Space',89:'-Space',111:'a',120:'w',132:'-a',143:'-w'}
  for(let i=0;i<168;i++){
    const key=commands[i]
    if(key)await p.keyboard[key.startsWith('-')?'up':'down'](key.replace('-',''))
    const data=await p.evaluate(i=>{
      window.nextFrame(window.clockStart+(i+1)*1000/24)
      return document.querySelector('canvas').toDataURL('image/jpeg',.96).split(',')[1]
    },i)
    fs.writeFileSync(String(i).padStart(3,'0')+'.jpg',Buffer.from(data,'base64'),{flag:'wx'})
  }
 }finally{await b.close()}
})()

// Lathed cloth sections, joint-to-joint sleeves and swept ribbons in world space.
function figures(s,buffer=new Float32Array(196608)){
  const {sin,cos,PI}=Math,tau=PI*2, t=s.time
  const hair=0x202034,brass=0xf7bf60,cream=0xffe7b7,skin=0xdc9b72
  let n=0
  function triangle(a,b,c,color,k,e){
    for(const p of [a,b,c]){
      buffer[n++]=p[0];buffer[n++]=p[1];buffer[n++]=p[2]
      buffer[n++]=(color>>16)*k/255;buffer[n++]=(color>>8&255)*k/255
      buffer[n++]=(color&255)*k/255;buffer[n++]=e
    }
  }
  function ribbon(point,count,color,e=0,shade=false){
    let a=point(0,0),b=point(0,1)
    for(let i=1;i<=count;i++){
      const c=point(i/count,0),d=point(i/count,1)
      const k=shade?.8+.23*cos(i*tau/count+.8):1
      triangle(a,b,c,color,k,e);triangle(b,c,d,color,k,e);a=c;b=d
    }
  }
  for(const a of [s.you,...s.people]){
    const hero=a===s.you, runner=a.style==="basket"
    const u=sin(a.yaw),v=cos(a.yaw),stride=Math.min(a.step/2,1),swing=sin(a.walk)*stride
    const lift=.032*Math.abs(swing)+.009*sin(t*3+a.x)
    const bend=(a.progress>0&&!a.step?.32:0)+a.hit*.48
    const attack=hero&&a.cast?Math.sin(Math.min(1,(.68-a.cast)/.44)*PI):0
    const lean=bend+attack*.18
    const point=(x,y,z)=>[a.x+v*x+u*z,y,a.z+v*z-u*x]
    function section(low,high,c,e=0,depth=.8){
      ribbon((f,j)=>{
        const [x,y,z,r]=j?high:low
        return point(x+cos(f*tau)*r,y,z+sin(f*tau)*r*depth)
      },10,c,e,true)
    }
    section([0,.052,0,.52],[0,.052,0,0],0x43545a)
    for(const side of [-1,1]){
      const z=side*swing*.32,h=.06+Math.max(0,cos(a.walk)*side)*stride*.19
      section([side*.15,h,z,.094],[side*.145,.76,0,.11],hair)
      section([side*.15,h,z+.06,.107],[side*.15,h+.11,z,.098],0x302837,0,1.48)
    }
    const waist=.97+lift-bend, shoulder=waist+.52, head=shoulder+.22
    const hem=runner?.48:.23
    const sway=.065*sin(t*2+a.walk*.35)
    section([sway,hem,-stride*.15,.38],[0,waist,0,.21],a.coat)
    section([sway,hem,-stride*.15,.38],[sway,hem+.045,-stride*.14,.38],brass)
    section([0,waist,0,.21],[0,shoulder,lean,.316],a.coat)
    section([0,shoulder,lean,.316],[0,shoulder+.07,lean,.12],cream)
    section([0,waist-.07,0,.23],[0,waist+.06,0,.23],hair)
    section([0,waist,0,.232],[0,waist+.024,0,.232],brass)
    for(const side of [-1,1]){
      const hand=side===1?attack:0
      const wrist=[side*(.39+hand*.28),waist+.02+hand*.47,lean+.07+side*swing*.23+hand*.62,.16]
      section(wrist,[side*.266,shoulder,lean,.126],a.coat)
      section(wrist,[wrist[0],wrist[1]-.045,wrist[2],.16],cream)
      section([wrist[0],wrist[1]-.109,wrist[2]+.04,.063],[wrist[0],wrist[1],wrist[2],.078],skin)
      ribbon((f,j)=>point(side*(.16-.25*f)+j*.042,shoulder-.42*f,lean*(1-f*.85)+.207-.034*f),4,cream)
    }
    section([0,head-.17,lean+.035,.09],[0,head+.073,lean,.184],skin,0,1)
    section([0,head+.055,lean,.193],[0,head+.206,lean-.02,.125],hair,0,1)
    section([0,head+.206,lean-.02,.125],[0,head+.215,lean,0],hair)
    for(const side of [-1,1]){
      section([side*.074,head,lean+.151,.024],[side*.074,head+.022,lean+.158,.032],hair)
      section([side*.153,head-.19,lean-.038,.025],[side*.143,head+.1,lean,.057],hair)
    }
    if(runner){
      section([0,head+.115,lean,.479],[0,head+.34,lean,.055],0xd89647)
      section([0,head+.088,lean,.47],[0,head+.115,lean,.479],hair)
      section([0,waist,-.29,.19],[0,shoulder,-.27,.26],0x956039)
      section([0,shoulder,-.27,.26],[0,shoulder+.04,-.27,.27],brass)
      if(a.load)section([0,shoulder+.04,-.27,.22],[0,shoulder+.43,-.4,.06],0x8defbc,.7)
    }else{
      section([0,head+.17,lean-.04,.09],[0,head+.28,lean-.08,.127],hair)
      section([0,head+.28,lean-.08,.127],[0,head+.34,lean-.08,0],hair)
      section([0,head+.194,lean-.06,.105],[0,head+.23,lean-.06,.119],brass)
      ribbon((f,j)=>point((j-.5)*.14+.14*f*sin(t*3-5*f),head+.23-f*.86,lean-.12-f*(.22+stride*.33)),9,hero?0xd24b32:cream)
    }
    if(hero&&s.qi>=70||a.ward>t){
      for(let i=0;i<3;i++)ribbon((f,j)=>{
        const b=i*tau/3+t*1.9+f*2.8,r=.53+.19*f
        return point(r*cos(b),.11+f*(.87+.12*sin(t))+j*.038*sin(f*PI),r*sin(b))
      },16,0x86f8ee,.84)
    }
  }
  function arc(p,r,h,w,c,span=tau,start=0,crest=0){
    ribbon((f,j)=>{
      const b=start+f*span,d=r+w*j
      return [p.x+d*cos(b),h+j*crest*sin(PI*f),p.z+d*sin(b)]
    },32,c,1)
  }
  for(const a of s.people)if(a.danger){
    const f=(t-a.danger.start)/(a.danger.end-a.danger.start)
    arc(a,4.35,.073,.086,0xe92d21)
    arc(a,4*(1-f)+.42,.096,.12,0xff613e)
    for(let j=0;j<6;j++)arc(a,1.42-f,.12,.1,0xff5037,.83,j*tau/6+t,1.9*f+.44)
  }
  for(const p of [...s.shops,...s.sources]){
    const supply=p.stock||p.output
    const color=p.input?0xffc054:p.risk>.5&&p.safeUntil<=t?0xff5237:0x66eac0
    arc(p,1,.085,.056,color)
    if(supply)for(let i=0;i<4;i++)arc(p,.32,.09,.08,color,1.47,i*1.57+t,.48+.15*sin(t*2))
  }
  for(const p of s.effects){
    const f=(t-p.born)/p.duration
    if(p.kind==='bloom'){
      for(let i=0;i<9;i++)arc(p,.36+1.6*f,.08,.19,0xffdf81,.62,i*tau/9+f,3.6*sin(PI*f))
    }else if(p.kind==='cut'||p.kind==='break'){
      const c=p.kind==='cut'?0x92ffff:0xff5838
      for(let i=0;i<3;i++)arc(p,.48+4*Math.sqrt(f),.19+i*.21,.28*(1-f),c,2.03,i*tau/3+f*2,1-f)
    }else arc(p,1-f*.78,.09+f,.105,cream)
  }
  if(n>buffer.length)throw Error('Figure mesh capacity exceeded')
  return buffer.subarray(0,n)
}
if(typeof module!=='undefined')module.exports=figures

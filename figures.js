const facePanels=(typeof module!=='undefined'?require('./portrait.js'):sculptFace)()
// Lathed cloth sections, joint-to-joint sleeves and swept ribbons in world space.
function figures(s,buffer=new Float32Array(figures.capacity),mark){
  const {sin,cos,PI}=Math,tau=PI*2, t=s.time
  const hair=0x202034,brass=0xf7bf60,cream=0xffe7b7,skin=0xdc9b72
  let n=0
  function triangle(a,b,c,color,k,e){
    for(const p of [a,b,c]){
      buffer[n++]=p[0];buffer[n++]=p[1];buffer[n++]=p[2]
      if(e===-2){
        buffer[n++]=p[3];buffer[n++]=p[4];buffer[n++]=p[5]
      }else{
        buffer[n++]=(color>>16)*k/255;buffer[n++]=(color>>8&255)*k/255
        buffer[n++]=(color&255)*k/255
      }
      buffer[n++]=e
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
  // Use the same profile in the field, on a moving carrier and on the workbench.
  function goods(kind,[x,y,z],size){
    const at=(i,h,k)=>[x+i*size,y+h*size,z+k*size]
    function turn(profile,sides=9){
      for(let i=1;i<profile.length;i++){
        ribbon((f,j)=>{
          const [h,r]=profile[i-1+j]
          return at(r*cos(f*tau),h,r*sin(f*tau))
        },sides,profile[i][2],0,true)
      }
    }
    if(kind==='root'){
      turn([[0,.12],[.36,.16,0xf1b35a],[.47,0,cream]],6)
      for(let i=0;i<7;i++){
        const a=i*tau/7,b=.12*sin(t*2+i+x)
        ribbon((f,j)=>{
          const r=(.41+i%3*.13)*f+b*f*f,w=(j-.5)*.34*sin(PI*f)
          return at(r*cos(a)-w*sin(a),.19+.68*f+.21*sin(f*PI)+.2*(i%2)*f,r*sin(a)+w*cos(a))
        },4,i%2?0x4fcba3:0xc2e98a,.16,true)
      }
    }else if(kind==='clay'){
      for(let i=0;i<3;i++){
        const r=.5-.063*i,h=.22*i
        turn([[h,r*.82],[h+.16,r,0xb2482d],[h+.22,r*.86,0xf99a5a],[h+.22,0,0xd76c37]],6)
      }
    }else if(kind==='jar'){
      turn([[0,.27],[.09,.29,brass],[.55,.48,0x38796c],[.78,.43,0x72b5a3],
        [.92,.21,0xb5dbb5],[1.04,.23,0x669e83],[1.08,.27,brass],[1.08,.17,cream],[.87,.13,hair],[.87,0,hair]])
      for(const side of [-1,1])ribbon((f,j)=>at(side*(.32+(.25-j*.08)*sin(f*PI)),.94-.45*f,.04),7,brass)
    }else if(kind==='tonic'){
      turn([[0,.21],[.39,.32,0xab2a38],[.64,.22,0xf25741],[.72,.11,brass],
        [.92,.1,cream],[.95,.15,brass],[1.05,.13,0xcc5432],[1.05,0,brass]])
    }
  }
  for(const a of [s.you,...s.people]){
    const hero=a===s.you, runner=a.style==="basket"
    const pose=a.pose,yaw=pose?.yaw??a.yaw
    const u=sin(yaw),v=cos(yaw),stride=pose?.stride??Math.min(a.step/2,1),swing=sin(a.walk)*stride
    const lift=.032*Math.abs(swing)+.009*sin(t*3+a.x)
    const bend=(a.progress>0&&!a.step?.32:0)+a.hit*.48
    const beat=hero&&a.cutting?.68-a.cast:0
    const attack=beat<.13?-.34*beat/.13:beat<.23?-.34+1.34*(beat-.13)/.10:Math.max(0,1-(beat-.23)/.45)**2
    const lean=bend+attack*.18+stride*.1+(a.dash>0?.22:0)
    const point=(x,y,z)=>{
      const upper=Math.max(0,Math.min(1,(y-.88)*1.7))
      const twist=upper*(swing*.19-attack*.44)
      const dx=x*cos(twist)+z*sin(twist)+(pose?.turn||0)*upper*.14
      const dz=z*cos(twist)-x*sin(twist)
      return [a.x+v*dx+u*dz,y,a.z+v*dz-u*dx]
    }
    function section(low,high,c,e=0,depth=.8){
      ribbon((f,j)=>{
        const [x,y,z,r]=j?high:low
        return point(x+cos(f*tau)*r,y,z+sin(f*tau)*r*depth)
      },10,c,e,true)
    }
    section([0,.052,0,.52],[0,.052,0,0],0x43545a)
    for(const side of [-1,1]){
      // In stance, cancel distance travelled exactly. Return the free foot on a cubic arc.
      if(hero&&mark)mark(n,'leg',side)
      const foot=gait(a.walk,side)
      const z=foot.z*stride,h=.056+foot.y*stride
      const knee=[side*.146,.48+h*.48,z*.51+.108*stride,.099]
      section([side*.15,h,z,.084],knee,hair)
      section(knee,[side*.145,.91,0,.12],hair)
      if(hero&&mark)mark(n,'foot',side)
      if(hero){
        // Stacked sole, vamp, ankle and piped edging with a swept toe.
        const shoe=[[0,.093,.071],[.019,.101,.071,brass],[.044,.103,.071,hair],
          [.085,.096,.063,0x342942],[.134,.089,.005,0x252034],[.157,.09,0,brass]]
        for(let i=1;i<shoe.length;i++)ribbon((f,j)=>{
          const [y,r,d]=shoe[i-1+j],a=tau*f
          return point(side*(.15+.12*d)+r*cos(a),h+y+.023*Math.max(0,sin(a))**5,z+d+(r+d*.88)*sin(a))
        },12,shoe[i][3],0,true)
      }else section([side*.15,h,z+.06,.107],[side*.15,h+.11,z,.098],0x302837,0,1.48)
    }
    const waist=.97+lift-bend, shoulder=waist+.52, head=shoulder+(hero?.282:.22)
    const hem=runner?.48:.23
    const sway=.065*sin(t*2+a.walk*.35)
    if(hero){
      // Bias-cut outer panels, UVs anchored to the pattern before deformation.
      // Keep the vent facing forward, let each panel lag its corresponding leg.
      for(const side of [-1,1]){
        if(hero&&mark)mark(n,'hem',side)
        for(let row=0;row<7;row++){
          ribbon((u,j)=>{
            const v=[0,.2,.4,.6,.8,.939,.961,1][row+j], free=v*v
            const angle=u*PI+.16*free*(1-u)
            const pleat=sin(9*angle+.6*v)
            const r=.216+.208*v+.041*v*pleat
            const fall=.705+.062*cos(2*angle)+.032*pleat-.13*stride*(1+cos(angle))
            const trail=free*(.1*stride+.035*sin(t*2+side))
            const p=point(side*r*sin(angle)+sway*free,waist-v*fall+.07*free*Math.abs(swing),
              .86*r*cos(angle)-trail+.14*side*swing*free)
            return [...p,u,v,.84+.18*cos(9*angle+.6*v)+.09*sin(angle)]
          },18,row===5?brass:0,row===5?.16:-2)
        }
        if(hero&&mark)mark(n,'chest')
        // Split shoulder cape with enamel clasps and a trailing pair of ties.
        for(let layer=0;layer<5;layer++){
          const edge=layer===1||layer===3
          ribbon((u,j)=>{
            const v=[0,.14,.185,.87,.923,1][layer+j],b=u*PI
            return point(side*(.119+.28*v)*sin(b),shoulder+.088-v*(.21+.046*cos(b*4)),
              lean+(.14+.154*v)*cos(b))
          },20,edge?brass:layer===4?0x18203c:0x146967,edge?.23:0,true)
        }
        if(hero&&mark)mark(n,'tie',side)
        ribbon((u,j)=>point(side*(.125+.13*u)+.085*(j-.5)+.14*u*sin(3*t-6*u+side),
          waist-u*(side>0?.68:.5)+.04*sin(6*u+t*3)*u,-.2-u*(.29+stride*.27)),9,side>0?0xc83327:brass)
      }
    }else{
      section([sway,hem,-stride*.15,.38],[0,waist,0,.21],a.coat)
      section([sway,hem,-stride*.15,.38],[sway,hem+.045,-stride*.14,.38],brass)
    }
    if(hero&&mark)mark(n,'body')
    if(hero){
      // Tailored bodice. The lapels follow the fabric instead of crossing the torso.
      const cut=[[0,.19],[.16,.194],[.44,.218],[.65,.229],[.88,.233],[1,.226]]
      for(let i=1;i<cut.length;i++){
        const band=([f,r])=>[0,waist+.52*f,lean*f,r]
        section(band(cut[i-1]),band(cut[i]),a.coat)
      }
      section([0,shoulder,lean,.226],[0,shoulder+.066,lean,.089],0x183944)
      section([0,shoulder+.058,lean,.084],[0,head-.092,lean+.022,.081],skin)
      for(const side of [-1,1]){
        for(const trim of [false,true])ribbon((f,j)=>{
          const x=side*(.175*(1-f)+.008+(trim?.032+.009*j:.033*j))
          return point(x,waist+.386-.302*f,lean*(.74-.58*f)+.198-.034*f-.40*x*x)
        },14,trim?brass:0x18867e,trim?.16:0)
      }
      // Gilded sun-wheel clasp and suspended enamel drop.
      function gem(y,z,r,h,c,slope=0){
        ribbon((f,j)=>point(r*sin(tau*f)*j,y+h*cos(tau*f)*j,z-(.012+slope*h*cos(tau*f))*j),12,c,.18,true)
      }
      if(mark)mark(n,'chest')
      gem(shoulder-.092,lean+.273,.058,.058,brass,.60)
      gem(shoulder-.092,lean+.285,.042,.042,0x11494b,.60)
      gem(shoulder-.092,lean+.297,.024,.032,0x77ffdb,.60)
      if(mark)mark(n,'body')
      gem(waist+.038,.21,.086,.052,brass)
      gem(waist+.038,.223,.059,.038,0x096362)
      gem(waist+.04,.235,.021,.03,0x9effd4)
    }else{
      section([0,waist,0,.21],[0,shoulder,lean,.316],a.coat)
      section([0,shoulder,lean,.316],[0,shoulder+.07,lean,.12],cream)
    }
    section([0,waist-.07,0,.23],[0,waist+.06,0,hero?.198:.23],hair)
    section([0,waist,0,hero?.216:.232],[0,waist+.024,0,hero?.211:.232],brass)
    for(const side of [-1,1]){
      if(hero&&mark)mark(n,'arm',side)
      const hand=side===1?attack:0
      const wrist=[side*(.39+hand*.28),waist+.02+hand*.47,lean+.07+side*swing*.23+hand*.62,.16]
      // A bent elbow and a dragged inner seam give the sleeve weight at rest.
      const rings=[0,.19,.43,.69,.85,.91,.95,1]
      const sleeve=(f,m)=>{
        const a=tau*f,fold=sin(5*a+.8*m),elbow=sin(m*PI)
        const radius=hero?.084+.034*m-.025*elbow+.012*fold*m:.105+.046*m-.028*elbow+.019*fold*m
        const drape=(hero?1-sin(a):1-cos(a)*side)*.5*m*m
        return point(side*.247*(1-m)+wrist[0]*m+side*.084*elbow+cos(a)*radius,
          shoulder+.015+(wrist[1]-shoulder)*m-.186*drape-.062*elbow+.02*m*fold,
          lean*(1-m)+wrist[2]*m-.102*elbow+sin(a)*radius-.103*drape)
      }
      for(let i=1;i<rings.length;i++)
        ribbon((f,j)=>sleeve(f,rings[i-1+j]),hero?16:8,
          [0,a.coat,a.coat,a.coat,a.coat,brass,hair,cream][i],0,true)
      if(hero){
        if(hero&&mark)mark(n,'guard')
        // Three overlapping feather-shaped shoulder guards. Gilt outside edge.
        for(let k=0;k<3;k++)for(const trim of [false,true]){
          ribbon((f,j)=>{
            const span=(trim?.76+.24*j:j*1.52-.76)*sin(PI*f)
            return point(side*(.11+.385*f-.033*k+.025*span),
              shoulder+.056+.082*sin(PI*f)-.108*f-.06*k+.028*span,
              lean-.12-.093*f+.13*span-.019*k)
          },9,trim?brass:[0x198985,0x135363,0x173351][k],trim?.22:0,true)
        }
        for(let i=0;i<2;i++)ribbon((f,j)=>point(
          side*(.096+.339*f+.027*j)*(1-.18*f),shoulder-.085*i-.185*f+.073*sin(PI*f),
          lean-.248+.082*f-.011*i),9,i?brass:cream)
      }
      if(hero&&mark)mark(n,'hand',side)
      const palm=[wrist[0],wrist[1]-.112+.09*hand,wrist[2]+.058+.15*hand,hero?.055:.068]
      section(palm,[wrist[0],wrist[1],wrist[2],hero?.05:.08],skin)
      if(hero){
        const [x,y,z]=palm
        section([x-side*.054,y-.018,z+.048,.011],[x-side*.038,y+.057,z-.005,.024],skin)
        section([x,y+.048,z-.023,.056],[x,y+.067,z-.034,.055],brass)
      }
      if(hero)for(let i=0;i<4;i++){
        const [x,y,z]=palm,offset=side*(i-1.5)*.024
        const len=[.065,.073,.068,.052][i],joint=[x+offset,y-len*.57+.024*hand,z+.017+.048*hand,.012]
        section(joint,[x+offset,y+.008,z,.014],skin)
        section([x+offset*.92-side*.013,y-len+.04*hand,z+.018+.084*hand,.007],joint,skin)
      }
      if(!hero)ribbon((f,j)=>point(side*(.16-.25*f)+j*.042,shoulder-.42*f,lean*(1-f*.85)+.207-.034*f),4,cream)
    }
    if(hero){
      if(hero&&mark)mark(n,'head')
      const blink=1-.96*Math.max(0,1-Math.abs((t+1)%3.8-2.8)/.095)
      function headPoint(p,eye){
        const [x,y,z]=p
        return point(x,head+(eye?(y+.013)*blink-.013:y),lean+z)
      }
      let previousRegion='head'
      for(const [p,q,r,color,eye,region] of facePanels){
        if(mark && previousRegion!==region)mark(n,region)
        previousRegion=region
        triangle(headPoint(p,eye),headPoint(q,eye),headPoint(r,eye),color,1,.13)
      }
    }else{
    // Separate jaw, cheek, temple and brow volumes. The fringe leaves the eyes free.
    section([0,head-.17,lean+.06,.059],[0,head-.096,lean+.026,.13],skin,0,1)
    section([0,head-.096,lean+.026,.13],[0,head-.018,lean+.014,.164],skin,0,.96)
    section([0,head-.018,lean+.014,.164],[0,head+.073,lean,.184],skin,0,1)
    section([0,head-.114,lean+.147,.036],[0,head-.103,lean+.152,.027],0x903e39)
    section([0,head+.055,lean,.193],[0,head+.206,lean-.02,.125],hair,0,1)
    section([0,head+.206,lean-.02,.125],[0,head+.215,lean,0],hair)
    for(const side of [-1,1]){
      ribbon((f,j)=>point(side*(.029+.093*f),head-.023+.021*f+j*.018*sin(PI*f),lean+.18-.045*f),5,hair)
      ribbon((f,j)=>point(side*(.034+.088*f),head+.032+.012*sin(PI*f)+j*.009,lean+.189-.041*f),4,hair)
      ribbon((f,j)=>point(side*(.025+.139*f+.044*j*(1-f)),head+.182-.22*f,lean+.131+.042*sin(f*PI)-.045*f),7,hair)
      // Small swept ear pendants and an iris under the upper lid.
      ribbon((f,j)=>point(side*(.049+.047*f),head-.022+(j-.5)*.041*sin(PI*f),
        lean+.184-.017*f),6,0x173442)
      ribbon((f,j)=>point(side*(.18+.025*j+.023*f*sin(4*t+side)),head-.046-.186*f,
        lean+.056),4,brass,.27)
      section([side*.153,head-.19,lean-.038,.025],[side*.143,head+.1,lean,.057],hair)
    }
    }
    if(runner){
      section([0,head+.115,lean,.479],[0,head+.34,lean,.055],0xd89647)
      section([0,head+.088,lean,.47],[0,head+.115,lean,.479],hair)
      section([0,waist,-.29,.19],[0,shoulder,-.27,.26],0x956039)
      section([0,shoulder,-.27,.26],[0,shoulder+.04,-.27,.27],brass)
    }else{
      section([0,head+.17,lean-.04,.09],[0,head+.28,lean-.08,.127],hair)
      section([0,head+.28,lean-.08,.127],[0,head+.34,lean-.08,0],hair)
      section([0,head+.194,lean-.06,.105],[0,head+.23,lean-.06,.119],brass)
      if(hero){
        if(hero&&mark)mark(n,'tail')
        for(let i=-2;i<=2;i++){
          ribbon((f,j)=>{
            const fall=f*(1.04-.055*i*i),drift=sin(t*2.6-5*f+i*.23)
            return point(.038*i+(j-.5)*.096*(1-f*f)+.09*fall*drift+pose.tail*f*f,
              head+.25-fall+.13*sin(f*PI*2)*stride+.18*pose.trail*f,lean-.14-.42*Math.sqrt(f)-pose.trail*f*.4+.01*i)
          },12,i%2?0x191628:0x302944,0,true)
        }
        ribbon((f,j)=>point(.14*sin(t*3-5*f)*f+.055+.082*f+j*.046+1.28*pose.tail*f*f,head+.24-f*.96+.17*pose.trail*f,lean-.09-.57*Math.sqrt(f)-pose.trail*f*.44),12,0xe7472d)
      }else ribbon((f,j)=>point((j-.5)*.14+.14*f*sin(t*3-5*f),head+.23-f*.86,lean-.12-f*(.22+stride*.33)),9,cream)
    }
    if(hero&&mark)mark(n,'end')
    if(a.load){
      if(!runner){
        section([0,waist+.06,-.28,.21],[0,shoulder-.11,-.3,.32],0x674332)
        section([0,shoulder-.14,-.3,.327],[0,shoulder-.08,-.3,.327],brass)
      }
      goods(a.load,point(.055*swing,shoulder+(runner?.025:-.09),-.32),.52)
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
  // A folded silk lantern hangs from the shop bracket. Its lower
  // hoop drops as material arrives and folds back up when spent.
  function lantern(shop){
    const lit=shop.stock>0
    const age=shop.delivery?t-shop.delivery.time:99
    const kick=Math.exp(-3*age)*sin(9*age)
    const x=shop.x-.82,z=shop.z+.51
    const swing=.045*sin(t*2+x)+.27*kick
    const silk=lit?(shop.input==='root'?0x78ffd6:0xff963d):0x713e39
    function bands(profile,sides,hang=false){
      for(let i=1;i<profile.length;i++){
        const [, ,color,glow]=profile[i]
        ribbon((f,j)=>{
          const [h,r]=profile[i-1+j],a=f*tau
          return [x+r*cos(a)+(hang?.54+(2.74-h)*swing:0),h,z+r*sin(a)]
        },sides,color,glow,true)
      }
    }
    bands([[0,.15],[.32,.11,brass],[.37,.067,hair],[2.6,.067,0x852e21],[2.68,.1,brass]],6)
    ribbon((f,j)=>[x-.18+f*.94,2.65+j*.09+.13*f*f,z],5,hair)
    ribbon((f,j)=>[x+f*.46,2.21+.45*f+j*.065,z],2,brass)
    const drop=(lit?.72:.23)+kick*.1
    const foot=2.48-drop
    bands([[2.75,.018],[2.54,.018,brass],[2.5,.27,hair],[2.46,.2,brass],
      [2.48-drop*.47,.32,silk,lit?.62:0],[foot,.2,silk,lit?.42:0],
      [foot-.045,.21,brass],[foot-.075,.024,hair],[foot-.36,.052,0xce3527]],8,true)
  }
  for(const p of [...s.shops,...s.sources]){
    const color=p.input?0xffc054:p.risk>.5&&p.safeUntil<=t?0xff5237:0x66eac0
    arc(p,1,.085,.056,color)
    if(p.input){
      lantern(p)
      // The receiving tray and finished goods remain distinct even with both occupied.
      const x=p.x,z=p.z+.72
      for(const [h,r,k,c] of [[.08,.45,.4,hair],[.4,.55,.51,0x914623],[.51,.55,.56,brass]]){
        ribbon((f,j)=>[x+r*cos(f*tau),j?k:h,z+r*.65*sin(f*tau)],8,c,0,true)
      }
      ribbon((f,j)=>[x+j*.55*cos(f*tau),.56,z+j*.36*sin(f*tau)],8,0x5f3122)
      if(p.stock)goods(p.input,[x-.28,.56,z],.43)
      if(p.output)goods(p.product,[x+.15,.56,z],.73)
    }else for(let i=0;i<p.stock;i++){
      const angle=i*tau/3,spread=p.stock===1?0:.49
      goods(p.item,[p.x+spread*cos(angle),.07,p.z+spread*sin(angle)],p.stock===1?1:.76)
    }
  }
  // Curling petals travel with the same wind as the streamers.
  for(let i=0;i<72;i++){
    const f=(t*.104+i*.618)%1, a=t*2+i*23
    const x=(i*7.32+t*.74)%24-12+.42*sin(a),z=12*sin(i*71)+.35*cos(a)
    const y=5*(1-f)+.14*sin(a)
    const w=.072*sin(PI*f)
    triangle([x-w,y,z],[x,y+w*cos(a),z+w*sin(a)],[x+w,y+.025,z-w],i%3?0xff9961:cream,1,.49)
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
// Four simultaneous rescues can overlap the hero strike and ward trails.
figures.capacity=393216
function gait(angle,side){
  const pi=Math.PI,half=1.22
  const phase=((angle+(side>0?0:pi))%(2*pi)+2*pi)%(2*pi)-pi
  if(Math.abs(phase)<=half)return {z:-phase/3.9,y:0}
  const duration=2*(pi-half),f=((phase<0?phase+2*pi:phase)-half)/duration
  return {z:(-half-duration*f+2*pi*f*f*(3-2*f))/3.9,y:.203*Math.sin(pi*f)**2}
}
if(typeof module!=='undefined')module.exports=Object.assign(figures,{gait})

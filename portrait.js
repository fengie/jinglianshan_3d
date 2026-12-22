// Original traveller. Head-local coordinates, +Z forward. All panels share one rest mesh.
function sculptFace(){
  const {cos,sin,PI,sqrt,abs}=Math,T=2*PI,mesh=[]
  const ink=0x1b172d,slate=0x352f4c,gold=0xffbf54
  function strip(n,fn,col,eye=false,region='head'){
    let a=fn(0,0),b=fn(0,1)
    for(let i=1;i<=n;i++){
      const c=fn(i/n,0),d=fn(i/n,1),k=typeof col==='function'?col((i-.5)/n):col
      mesh.push([a,b,c,k,eye,region],[b,d,c,k,eye,region]);a=c;b=d
    }
  }
  // Vertical landmarks from the jaw to the crown. Compress the cheek plane at the temples.
  const profile=[[-.178,.015,.089,.024],[-.163,.063,.065,.075],[-.118,.117,.036,.12],[-.065,.152,.014,.152],[-.026,.164,.005,.163],[.045,.171,0,.168],[.107,.161,-.006,.154],[.18,.105,-.016,.113],[.214,.012,-.019,.023]]
  for(let i=1;i<profile.length;i++)strip(32,(u,j)=>{
    const [y,r,z,d]=profile[i-1+j],a=T*u
    return [r*sin(a),y,z+d*cos(a)]
  },u=>cos(T*u)<-.12?0xad5b53:cos(T*u)<.54?0xe99779:i<3?0xf9ad88:0xffc9a5)
  // Crown and nape share a hairline that rises over the forehead.
  for(let i=0;i<7;i++)strip(32,(f,j)=>{
    const a=f*T,b=(i+j)/7*(1.94-.68*cos(a))
    return [.197*sin(b)*sin(a),.026+.21*cos(b),-.019+.201*sin(b)*cos(a)]
  },u=>i===2&&sin(u*39)>.05?0x514567:i<3?slate:ink)
  function jewel(x,y,z,w,h,c){
    for(const side of [-1,1])strip(4,(u,j)=>[x+w*cos(T*u)*(1-j),y+h*j*side,z+w*sin(T*u)*(1-j)],c)
  }
  const plane=x=>.171-3.15*x*x
  for(const s of [-1,1]){
    strip(12,(u,j)=>[s*(.154+.031*sin(PI*u)),.012-.099*u,.011+.045*j],0xe68e70)
    // Painted lash line, sclera, deep jade iris and reflected pin of sky.
    const lid=(u,h,d)=>{
      const x=.024+.106*u
      return [s*x,-.023+.015*u+h,plane(x)+d]
    }
    strip(14,(u,j)=>lid(u,(j?.023:-.016)*sin(PI*u)**.78,.002),0xfff5e5,true,'head.eye')
    for(const [r,y,d,c,x] of [[.018,0,.006,ink,0],[.014,-.002,.008,0x075460,0],[.01,-.006,.01,0x20bbac,0],[.009,.004,.012,ink,0],[.0058,.008,.015,0xfffefb,-.006*s]]){
      strip(10,(u,j)=>{
        const a=x+.072+r*cos(T*u)*(1-j)
        return [s*a,-.013+y+r*sin(T*u)*(1-j),plane(a)+d]
      },c,true,'head.eye')
    }
    strip(16,(u,j)=>lid(u*1.14,.023*sin(PI*u)+(j?.003:-.007)*sin(PI*u)**.5+.008*u,.018),ink,true,'head.lash')
    strip(9,(u,j)=>lid(u,.052-.012*u+.010*sin(PI*u)+j*(.011-.009*u),.006),slate,false,'head.brow')
    strip(8,(u,j)=>lid(u,.030+.008*sin(PI*u)+j*.002,.004),0xc67262,false,'head.crease')
    strip(8,(u,j)=>lid(.65+.33*u,-.04+.009*sin(PI*u)*j,.003),0xf2a084,false,'head.cheek')
    // Each fringe clump tapers to an independent tip, with a broken highlight.
    for(let k=0;k<5;k++){
      const x0=.014*k-.028,x1=[.052,.124,.155,.168,.182][k]
      for(let shine=0;shine<2;shine++)strip(10,(v,j)=>{
        const u=shine?.27+.19*v:v,x=x0*(1-u)+x1*u+.042*sin(PI*u)
        const a=(shine?.54+.18*j:j)-.5
        const xx=x+a*(.068+.007*k)*(1-u*u)
        return [s*xx,.215-u*[.166,.175,.236,.344,.442][k]+.014*sin(PI*u)+.016*s*u,
          .095+.105*sin(PI*u*.87)+.044*u-.92*xx*xx-.059*k*u/4+shine*.002]
      },shine?0x514869:k%2?0x28243e:ink)
    }
    jewel(s*.18,-.061,.069,.015,.021,gold)
    strip(1,(u,j)=>[s*(.179+.004*j),-.067-.103*u,.069],gold)
    jewel(s*.181,-.177,.069,.017,.045,0x24c3b0)
    jewel(s*.181,-.211,.069,.009,.014,gold)
    // Asymmetric temples frame a small gold comb.
    if(s===1)for(let i=0;i<3;i++)
      jewel(.136+.023*i,.111+.025*i,.179-.009*i,.014,.037,i===1?0x38daca:gold)
  }
  strip(2,(u,j)=>[(2*u-1)*(.018-j*.014),-.065+j*.086,.17+.021*(1-abs(2*u-1))-.021*j],u=>u<.5?0xfeb891:0xe89773)
  // Separate the lip seam, upper bow and reflected lower edge.
  function lip(u,h,d){
    const q=2*u-1
    return [q*.044,-.108+.003*q*q+h,.166-.009*q*q+d]
  }
  strip(20,(u,j)=>lip(u,j*(.005+.003*sin(2*PI*u)**2)*sin(PI*u),0),0xbb5052,false,'head.lip')
  strip(20,(u,j)=>lip(u,-j*.010*sin(PI*u),.001),0xe97c73,false,'head.lip')
  strip(20,(u,j)=>lip(u,(.001-j*.004)*sin(PI*u)**.5,.002),0x642637,false,'head.lip')
  strip(10,(u,j)=>lip(.32+.36*u,-.006-j*.002*sin(PI*u),.003),0xffcbb6,false,'head.lip')
  jewel(0,.062,.173,.009,.019,0xc12e2c)
  return mesh
}
if(typeof module!=='undefined')module.exports=sculptFace

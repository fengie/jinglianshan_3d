/* Original procedural scenery for Jinglianshan. Y is up. The front faces +Z. */
(() => {
  'use strict'
  const {sin,cos,PI,hypot} = Math, tau = 2*PI, sides = [-1,1]
  const ink=0x242439, jade=0x19535b, tile=0x266974, wood=0x713434,
    red=0xc34132, gold=0xf3b354, paper=0xffe7b5, stone=0xa2b1af, fire=0xff9337
  const vertex = `
    attribute vec3 point;
    attribute vec4 pigment;
    uniform vec3 eye, right, up, forward;
    uniform vec2 lens;
    uniform float pass;
    uniform vec2 steam;
    uniform float scoop;
    uniform float travel;
    varying vec4 tint;
    uniform highp float bloom, wind, study;
    varying vec3 world;
    void main(){
      world=point;
      tint=pigment;
      if(pass==5.){
        // Each seam vents outwards before buoyancy carries the plume up.
        float t=clamp((steam.x-point.z)/1.85,0.,1.);
        float curl=point.z*5.+t*4.+point.x;
        float a=point.x+.16*t*sin(curl);
        float r=1.77+.53*(1.-exp(-8.*t))+.17*t*cos(curl);
        world=vec3(r*cos(a)+.64*t*t,point.y+t*(.32+1.62*t),r*sin(a));
        tint.a=.49*smoothstep(0.,.065,t)*(1.-smoothstep(.29,1.,t));
        tint.r=.31+1.24*sqrt(t);
      }
      if(pass==1. && pigment.a>=5.){
        tint.a=fract(pigment.a);
        if(pigment.a>=6. && travel!=0.){
          vec2 hub=vec2(-10.+sign(point.x+10.)*1.72,1.41);
          float a=travel/1.1;
          world.xy=hub+mat2(cos(a),-sin(a),sin(a),cos(a))*(point.xy-hub);
        }
        world.x+=travel;
      }else if(pass==1. && pigment.a>=2.){
        // Keep the measure level. Lift clear before drawing it towards the visitor.
        float delay=(pigment.a-2.)*.13;
        float t=min(scoop-delay,3.73-scoop-(.26-delay));
        world.y+=1.26*smoothstep(0.,.78,t);
        world.z+=1.12*smoothstep(.22,1.06,t);
        tint.a=0.;
      }else if(pass==1. && pigment.a==-2.){
        tint=pigment;
      }else if(abs(pass)==1. && pigment.a<0.){
        float gust=sin(point.x*.64+point.z*.54-wind*2.);
        world.x+=point.y*point.y*(.046+.054*gust);
        world.z+=.039*point.y*sin(point.z+wind*3.);
        tint.a=.09+.16*smoothstep(.8,2.5,point.y);
      }
      if(abs(pass)==3.){
        float a=point.x, t=point.y, w=point.z, row=pigment.x, second=pigment.y;
        float open=smoothstep(0.,1.,bloom*1.65-.38*second-.22*row);
        float scale=mix(1.,.61,second);
        vec3 base=mix(vec3(1.6,.09,25.),vec3(-3.3,.08,23.),second);
        vec3 dir=vec3(cos(a),0.,sin(a)), across=vec3(-dir.z,0.,dir.x);
        float f=sin(3.14159*t), k=pigment.z;
        if(k==0.){
          // A curled blade rotates out from its own hinge. The shallow central keel catches light.
          float rise=mix(1.32-.19*f, .03+.83*row,open)+.12*pigment.w;
          float width=(.72-.19*row)*pow(max(f,.0),.68)*(.84+.23*t);
          float length=(3.25-1.15*row)*t;
          float fold=(.32*w*w-.42+.12*abs(w))*f+.34*pow(t,5.);
          float radial=.16+length*cos(rise)-fold*sin(rise);
          float y=max(.07,.18+.25*row+length*sin(rise)+fold*cos(rise));
          world=base+scale*(dir*radial+across*width*w+vec3(0.,y,0.));
          vec3 tip=mix(vec3(1.,.56,.51),vec3(.53,.93,1.),second);
          vec3 root=mix(vec3(.59,.11,.23),vec3(.07,.35,.46),second);
          vec3 c=mix(root,vec3(1.,.945,.84),smoothstep(.04,.73,t));
          c=mix(c,tip,smoothstep(.68,1.,t)*.94);
          c*=.65+.17*w+.14*sin(a+.6)+.135*row+.09*open;
          c+=.06*cos(w*17.)*f+vec3(.28,.18,.08)*smoothstep(.8,1.,abs(w));
          tint=vec4(c,1.);
        }else if(k==1.){
          // Notched floating leaves.
          float r=t*(.9+.13*sin(a*3.+pigment.w)+.04*sin(11.*a));
          world=vec3((6.+2.*sin(row*49.))*cos(pigment.w),.09+.05*row,24.+(4.3+sin(row*51.))*sin(pigment.w))
               +r*vec3(1.65*dir.x,.1+.11*sin(3.*a),1.29*dir.z);
          tint=vec4(vec3(.024,.17,.17)*(.55+r)+.04*pow(max(0.,cos(14.*a)),5.),1.);
        }else if(k==2.){
          float r=.27+.28*t;
          world=base+scale*(dir*r+across*w*(.014+.036*step(.87,t))+
            vec3(0.,.22+t*(.69+.23*pigment.w),0.));
          tint=vec4(1.,.54+.35*t,.15+.16*t,1.);
        }else{
          float phase=pigment.w*6.28, flow=wind+phase;
          float dist=1.9+row*4.5+1.3*sin(flow);
          float theta=phase*5.+wind*(.7+row*.4);
          float lift=sin(3.14159*bloom);
          world=base+vec3(dist*cos(theta),.3+row*3.8+sin(flow)*.42+lift*(1.+second),dist*sin(theta));
          world+=.084*vec3(w*cos(flow),t+w*sin(flow),w*sin(flow*2.));
          tint=vec4(mix(vec3(1.,.68,.28),vec3(1.,.83,.72),row),1.);
        }
      }

      if(pass==0.){
        gl_Position=vec4(point.xy,0.99999,1.);
      }else{
        vec3 d=vec3(world.x,world.y*sign(pass),world.z)-eye;
        float z=dot(d,forward);
        if(study>0. && pass<0.){
          vec2 p=eye.xz-d.xz*eye.y/d.y;
          d.x+=.055*sin(p.y*14.+sin(3.*p.x)+wind)+.03*sin(32.*p.y+wind*4.);
        }
        gl_Position=vec4(vec2(dot(d,right),dot(d,up))*lens,z*1.001-.4002,z);
        gl_PointSize=clamp(5.*lens.y*360./max(1.,z)*pigment.a,2.,180.);
        if(pass==5.)gl_PointSize=clamp(tint.r*steam.y*lens.y/max(1.,z),1.,128.);
      }
    }`
  const fragment = `
    precision highp float;
    uniform highp float bloom, wind, study;
    varying vec3 world;
    varying vec4 tint;
    uniform vec3 eye, right, up, forward;
    uniform vec2 lens;
    uniform float pass, night;
    uniform float lakeFocus;
    uniform vec3 displayLight;
    uniform float rake;
    uniform vec2 twilight;
    float hash(vec2 p){return fract(sin(dot(p,vec2(43.941,17.31)))*1328.51);}
    float noise(vec2 uv){
      vec2 p=floor(uv),u=fract(uv);u=u*u*(3.-2.*u);
      return mix(mix(hash(p),hash(p+vec2(1,0)),u.x),mix(hash(p+vec2(0,1)),hash(p+1.),u.x),u.y);
    }
    uniform float beat;
    uniform vec2 contacts;
    float wake(vec2 p,float phase){
      float r=length(p);
      float b=r-10.*phase;
      return exp(-.84*abs(b))*sin(10.*b)*sin(phase*3.14159);
    }
    vec3 lakeStudy(vec3 ray){
      float day=1.-night;
      vec3 sky=mix(vec3(.012,.042,.121),vec3(.1,.49,.62),day);
      vec3 air=mix(vec3(.29,.52,.6),vec3(.98,.78,.56),day);
      sky=mix(sky,vec3(.24,.14,.32),twilight.x);
      float h=abs(ray.y);
      vec2 uv=vec2(atan(ray.x,-ray.z),h);
      float cloud=noise(uv*vec2(5.,26.))+.4*noise(uv*vec2(16.,85.));
      vec3 c=mix(air,sky,smoothstep(0.,.56,h+.09*cloud));
      float disk=length(vec3(ray.x,h,ray.z)-normalize(vec3(-.39,.243,-1.)));
      c+=vec3(1.,.77,.42)*(.54*exp(-7.*disk)+.2*exp(-21.*disk));
      c=mix(c,vec3(1.,.935,.74)-.07*cloud,1.-smoothstep(.097,.099,disk));
      vec2 stars=uv*140.;
      c+=night*step(.981,hash(floor(stars)))*(1.-smoothstep(.01,.17,length(fract(stars)-.5)));
      for(int i=0;i<3;i++){
        float n=float(i);
        float x=uv.x*(5.+2.*n)+n*12.;
        float ridge=.11+.42*pow(noise(vec2(x*.72,3.)),2.)+.07*noise(vec2(3.*x,1.))+.025*noise(vec2(x*17.,1.));
        ridge*=.31+.64*smoothstep(.26,.76,abs(uv.x));
        ridge*=1.-n*.16;
        vec3 stone=mix(sky*.41,air,.53-n*.22);
        stone+=.045*noise(vec2(x*39.,h*7.));
        c=mix(c,stone,1.-smoothstep(ridge-.003,ridge,h));
        c=mix(c,air,.52*exp(-24.*abs(h-.035-.033*cloud)));
      }
      return c;
    }
    void main(){
      vec3 mist=mix(vec3(1.,.882,.734),vec3(.195,.286,.436),night);
      vec3 lake=mix(vec3(.08,.406,.47),vec3(.024,.078,.148),night);
      float low=twilight.x+twilight.y;
      mist=mix(mist,vec3(1.,.77,.51),twilight.x);
      mist=mix(mist,vec3(1.,.87,.72),twilight.y);
      vec3 col;
      if(pass==0.){
        vec3 ray=normalize(forward+right*world.x/lens.x+up*world.y/lens.y);
        float h=abs(ray.y);
        vec3 sky=mix(vec3(.205,.615,.757),vec3(.025,.039,.122),night);
        sky=mix(sky,vec3(.36,.28,.51),twilight.x);
        sky=mix(sky,vec3(.37,.54,.78),twilight.y);
        col=mix(mist,sky,smoothstep(0.,.46,h));
        float sun=distance(vec3(ray.x,h,ray.z),normalize(vec3(-.45+.9*twilight.y,.28-.19*low,-1.)));
        col+=vec3(1.,.77,.42)*(.43*exp(-6.*sun)+.65*(1.-smoothstep(.058,.06,sun)));
        vec2 grid=vec2(atan(ray.x,ray.z),ray.y)*160.;
        col+=night*step(.985,hash(floor(grid)))*(1.-smoothstep(.0,.22,length(fract(grid)-.5)));
        #ifndef DISTANT
        if(ray.y<0.) col=mix(col,lake,.34+min(.58,h));
        #endif
      }else if(pass==5.){
        vec2 p=2.*gl_PointCoord-1.;
        float edge=max(0.,1.-dot(p,p));
        vec3 vapor=mix(vec3(1.,.98,.91),vec3(.63,.77,.93),night);
        gl_FragColor=vec4(vapor,tint.a*edge*edge);
        return;
      }else if(pass==2.){
        float l=max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor=vec4(tint.rgb,l*l*(.14+.55*night+.21*low));
        return;
      }else{
        float d=distance(eye,world);
        if(tint.a < -1.5){
          // Two scales of pattern in garment space. Fade the fine thread at distance.
          vec2 uv=tint.xy;
          vec2 tile=abs(fract(uv*vec2(6.,4.))-.5);
          float motif=1.-smoothstep(.037,.085,abs(tile.x+tile.y-.36));
          float piping=1.-smoothstep(.009,.022,abs(uv.y-.92));
          float lift=1.-smoothstep(3.,8.,d);
          vec3 silk=mix(vec3(.034,.105,.19),vec3(.055,.47,.47),uv.y);
          silk+=vec3(.17,.22,.19)*motif*(.34+.66*lift);
          vec3 thread=vec3(1.,.71,.29);
          gl_FragColor=vec4(mix(silk,thread,max(piping,step(.975,uv.y)))*tint.z,1.);
          return;
        }
        col=mix(tint.rgb,tint.rgb*vec3(.26,.39,.61),night*(1.-tint.a));
        if(displayLight.y>0.){
          vec3 d=world-displayLight;
          float pool=1.-smoothstep(2.,32.,dot(d,d));
          col+=tint.rgb*vec3(.89,.55,.23)*pool*(1.-tint.a);
        }
        col*=mix(vec3(1.),vec3(1.09,.77,.63),twilight.x*(1.-tint.a));
        col*=mix(vec3(1.),vec3(.93,.88,.98),twilight.y*(1.-tint.a));
        #ifdef RAKE
        // Derive the visible facet after wheel rotation and scoop travel.
        // Keep derivatives inside draw-wide conditions, before the local falloff.
        if(rake!=0. && pass==1.){
          vec3 n=cross(dFdx(world),dFdy(world));
          n*=inversesqrt(max(dot(n,n),1.e-24));
          float key=max(0.,dot(n,vec3(.96*rake,.28,0.)));
          vec2 offset=world.xz-displayLight.xz;
          float weight=1.-smoothstep(16.,30.,dot(offset,offset));
          col*=mix(1.,.69+.79*key,weight*(1.-tint.a));
        }
        #endif
        col+=tint.a*vec3(.17,.1,.025);
        float fog=smoothstep(23.,147.,d)+.38*smoothstep(36.,70.,d)*exp(-.16*max(0.,world.y));
        col=mix(col,mist,min(.95,fog)*(1.-.55*tint.a));
        #ifndef DISTANT
        if(pass<0.){
          vec3 surface=mix(eye,vec3(world.x,-world.y,world.z),eye.y/(eye.y+world.y));
          float wave=sin(34.*surface.z+1.8*sin(surface.x*2.+surface.z*3.));
          float streak=hash(floor(surface.xz*vec2(.6,19.)));
          col=mix(col,lake,.48+.16*wave+.14*streak)+.18*step(.94,streak);
        }
        #endif
      }
      #ifdef DISTANT
      {
        // A single sheet under the reflected sky, roofs and mountain silhouettes.
        vec3 r=pass==0.?normalize(forward+right*world.x/lens.x+up*world.y/lens.y)
                        :normalize(vec3(world.x,world.y*sign(pass),world.z)-eye);
        if(r.y<0. && pass<=0.){
          float slope=-r.y;
          vec2 p=eye.xz+r.xz*(eye.y/slope);
          // Project a world-space ripple into pixels. Lose fine strokes before broad ones.
          float density=lakeFocus*slope*slope/eye.y;
          float swell=sin(3.6*p.y+.8*sin(1.7*p.x))*smoothstep(1.4,4.,density);
          float brush=noise(p*vec2(.55,3.2))*smoothstep(3.,9.,density);
          float glint=smoothstep(.62,.95,brush+.14*swell);
          float scatter=1.-pow(1.-slope,5.);
          col=mix(col,lake,scatter*(.62+.09*swell+.15*brush));
          col+=vec3(1.,.81,.48)*glint*(.06+.19*exp(-6.*abs(r.x+.38)));
        }
        // A roof can lie on the horizon and still be close to the visitor.
        float farBank=pass==0.?1.:smoothstep(76.,138.,distance(eye,world));
        col=mix(col,mist,farBank*(1.-smoothstep(0.,.21,abs(r.y))));
      }
      #else
      if(study>0.){
        vec3 ray=normalize(world-eye);
        if(pass==0.) ray=normalize(forward+right*world.x/lens.x+up*world.y/lens.y);
        if(pass<0.) ray=normalize(vec3(world.x,-world.y,world.z)-eye);
        if(pass==0.) col=lakeStudy(ray);
        else if(abs(pass)>=3.){
          col=tint.rgb;
          col+=vec3(.26,.14,.044)*bloom*max(0.,1.-distance(world,vec3(1.6,1.,25.))*.54);
        }else{
          float d=length(eye-world);
          vec3 shade=mix(tint.rgb*vec3(.15,.24,.37),tint.rgb*(.76+.16*twilight.y),1.-night);
          col=mix(shade,tint.rgb*vec3(1.32,.85,.45),tint.a);
          float fog=.68*smoothstep(21.,88.,d)+.19*exp(-.32*world.y);
          col=mix(col,mix(vec3(.17,.34,.43),vec3(.76,.76,.64),1.-night),fog*(1.-.50*tint.a));
        }
        if(ray.y<-.0001 && pass<=0.){
          vec2 water=eye.xz-ray.xz*(eye.y/ray.y);
          float waves=sin(28.*water.y+sin(water.x*2.)+wind*3.)*.48+
            .31*sin(13.*water.y+2.*water.x+wind)+.21*sin(42.*water.y+water.x*.7+wind*4.);
          float pulse=wake(water-vec2(1.6,25.),bloom)+wake(water-vec2(-3.3,23.),max(0.,(bloom-.35)/.65));
          if(beat>=0.){
            pulse=wake(water-vec2(-2.49,25.),clamp((beat-contacts.x)*.51,0.,1.))
                 +wake(water-vec2(2.64,22.),clamp((beat-contacts.y)*.55,0.,1.));
            float nearFoot=min(length(water-vec2(-2.49,25.)),length(water-vec2(2.64,22.)));
            col+=vec3(.17,.29,.35)*exp(-1.1*nearFoot);
            col+=vec3(.2,.39,.46)*exp(-8.*abs(nearFoot-.47))*max(0.,waves);
          }
          float flecks=noise(water*vec2(1.5,32.));
          vec3 dark=mix(vec3(.01,.08,.13),vec3(.065,.34,.36),1.-night);
          col=mix(col,dark,clamp(.49+.24*waves+.22*flecks,.12,.95));
          col+=vec3(.42,.81,.87)*max(0.,pulse)*.89;
          col+=vec3(1.,.73,.46)*smoothstep(.78,1.,flecks+.21*waves)*(.09+.36*exp(-abs(ray.x+.34)*6.));
          col+=vec3(.24,.11,.055)*exp(-.55*length(water-vec2(1.6,25.)));
        }
        col*=1.-.32*smoothstep(.2,.9,length(ray.xy));
        col+=.015*(hash(gl_FragCoord.xy)-.5);
      }
      #endif
      gl_FragColor=vec4(col,1.);
    }`

  const stalls=[[-10,-3.6],[0,0],[10,-3.6]]
  function model(view,facade){
    const mesh=[], lights=[]
    let seed=7319
    function random(){seed=seed*16807%2147483647; return seed/2147483647}
    function push(buffer,p,c,k,e){
      // Trim the submerged hoop at assembly so the shared shader can keep early depth tests.
      if(view==='lake' && p[1]<0)p=[p[0],0,p[2]]
      buffer.push(...p,(c>>16)*k/255,((c>>8)&255)*k/255,(c&255)*k/255,e)
    }
    function face(a,b,c,d,color,e=0){
      const u=b.map((x,i)=>x-a[i]), v=c.map((x,i)=>x-a[i])
      const x=u[1]*v[2]-u[2]*v[1], y=u[2]*v[0]-u[0]*v[2], z=u[0]*v[1]-u[1]*v[0]
      const k=.61+.44*Math.abs(-.52*x+.81*y+.27*z)/(hypot(x,y,z)||1)+e*.26
      for(const p of d?[a,b,c,a,c,d]:[a,b,c]) push(mesh,p,color,k,e)
    }
    function box(x,y,z,w,h,d,c,e=0){
      const p=(i,j,k)=>[x+i*w/2,y+j*h/2,z+k*d/2]
      for(const s of sides){
        face(p(s,-1,-1),p(s,1,-1),p(s,1,1),p(s,-1,1),c,e)
        face(p(-1,s,-1),p(1,s,-1),p(1,s,1),p(-1,s,1),c,e)
        face(p(-1,-1,s),p(1,-1,s),p(1,1,s),p(-1,1,s),c,e)
      }
    }
    // A turned profile with optional taper. Used for columns, fruit and crags.
    function drum(x,y,z,r,h,c,top=r,e=0,n=10,depth=1,dx=0){
      const p=(i,t)=>[x+t*dx+cos(i*tau/n)*(t?top:r),y+t*h,z+depth*sin(i*tau/n)*(t?top:r)]
      for(let i=0;i<n;i++){
        face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),c,e)
        if(top) face(p(i,1),p(i+1,1),[x+dx,y+h,z],null,c,e)
      }
    }
    function ring(x,y,z,r,w,c,e,n=64){
      const p=(i,t)=>[x+cos(i*tau/n)*t,y+sin(i*tau/n)*t,z]
      for(let i=0;i<n;i++) face(p(i,r),p(i+1,r),p(i+1,r-w),p(i,r-w),c,e)
    }
    function lamp(x,y,z,s){
      drum(x,y-s*.47,z,s*.42,s*.94,fire,s*.42,1)
      for(const j of sides) drum(x,y+j*s*.53-s*.07,z,s*.34,s*.14,gold)
      drum(x,y-s*1.2,z,s*.045,s*.65,red)
      push(lights,[x,y,z],fire,1,s)
    }
    // Folded paper cups. Thin wax edges pass more light than the pleats.
    function votive(x,z,r,phase){
      const at=(a,t,h)=>[x+r*t*cos(a),.025+r*h,z+r*t*sin(a)]
      drum(x,.01,z,.43*r,.09*r,0x7b4835,.75*r,.18,8)
      for(let k=0;k<8;k++){
        const a=phase+k*tau/8
        for(const sign of sides){
          const foot=at(a,.23,.1), rim=at(a+sign*.45,.79,.32)
          const fold=at(a,.65,.45),tip=at(a,.94,.9+.1*cos(k*3))
          face(foot,rim,fold,null,0xff6d54,.76)
          face(fold,rim,tip,null,sign>0?0xffbf80:0xff8464,.93)
        }
      }
      drum(x,.05,z,r*.3,r*.82,0xfff1ad,0,1,7)
      push(lights,[x,.05+.63*r,z],0xff9c52,1,r*1.35)
    }
    // Negative alpha marks flexible stems only. Deflect their mirror by the same amount.
    function rushes(x,z,h,count){
      for(let i=0;i<count;i++){
        const a=random()*tau,r=random(),dx=x+cos(a)*r,dz=z+sin(a)*r*.69
        const plume=i%5===0, height=h*(.43+random()*.51)*(plume?1.41:1)
        const lean=(.24+random()*.85)*(plume?.44:1)
        const p=(t,w)=>[dx+cos(a)*lean*t*t-w*sin(a),
          height*t*(plume?1:1.43-.62*t),dz+sin(a)*lean*t*t+w*cos(a)]
        function ribbon(t,u,b,c,color,v){
          for(const q of [p(t,-b),p(t,b),p(u,c),p(t,-b),p(u,c),p(u,-c)])
            push(mesh,q,color,v,-1)
        }
        const w=plume ? .013 : .025+.045*random()
        for(let j=0;j<4;j++)ribbon(j/4,(j+1)/4,w*(1-j*j/16),w*(1-(j+1)**2/16),
          plume?0xcebd78:i%2?0x409982:0x22777a,.51+j*.24)
        if(plume){
          ribbon(1,1.11,.014,.063,0xf3c589,1)
          ribbon(1.11,1.25,.063,.002,0xffedbd,1.2)
        }
      }
    }
    function procession(){
      for(const [x,z,h,n] of [[-6.1,28,1.88,48],[-5.2,29,.98,22],[6.4,27.4,2.25,53],[5.1,28.5,1.07,29],
          [7.9,19,1.18,29],[-8.6,20,.92,38],[-9.4,15,1.6,36],[10.7,13,1.5,25]])rushes(x,z,h,n)
      for(const [x,z,r] of [[-4.3,28,.56],[4.82,27,.36],[5.38,25.9,.21],[-5.2,24,.26],
          [-6.7,19,.53],[6.8,21,.39],[8,18,.29],[-8.4,17,.2]])votive(x,z,r,random())
      for(let i=0;i<29;i++){
        const z=13-i*1.18
        votive(-5.4+4.2*sin(.28*i-1.2)+random()*1.4,z,.12+.18*random(),i)
      }
    }
    // A broken trunk line and low, scalloped boughs leave windows of sky.
    // Derive variation from the site so planting never shifts floating lights.
    function shorePine(x,y,z,s){
      const lean=-Math.sign(x), phase=x*3.7+z, bend=.8+.56*sin(phase)
      function crown(a,b,c,r,i){
        const rim=k=>{
          const t=k*tau/9, w=r*(1+.17*sin(3*t+phase+i)+.09*cos(4*t-i))
          return [a+w*cos(t),b+r*(.09*sin(2*t+i)-.075*cos(t)),c+.65*w*sin(t)]
        }
        const top=[a+.23*r*lean,b+.36*r,c], base=[a,b-.18*r,c]
        for(let k=0;k<9;k++){
          const u=rim(k),v=rim((k+1)%9)
          face(u,v,top,null,i%2?0x488c77:0x31756b)
          face(v,u,base,null,0x143e46)
        }
      }
      for(let i=0;i<4;i++){
        const dx=lean*s*[bend,-.6,.94,-.23][i], h=s*[1.85,1.23,1.04,.75][i]
        drum(x,y,z,s*(.32-.066*i),h,wood,s*(.254-.066*i),0,5,1,dx)
        x+=dx; y+=h
        const side=i%2?-lean:lean, reach=s*(2.15-.29*i+.55*cos(i+phase))
        const a=x+side*reach,b=y+s*(.42+.24*sin(phase+i))
        drum(x,y,z,.13*s,b-y,wood,.049*s,0,4,1,a-x)
        crown(a,b,z,1.21*s,i)
        crown(a-side*.87*s,b+.24*s,z+.36*s,.92*s,i+1)
      }
      crown(x,y+.46*s,z,1.39*s,3)
    }
    function pine(x,y,z,s){
      drum(x,y,z,.36*s,4*s,wood,.16*s,0,7,1,.5*s)
      for(let i=0;i<5;i++){
        const a=x+(i%2?-1:.9)*s*(1-i*.18), b=y+s*(1.7+i*.64)
        drum(a,b,z,2.15*s-i*.27*s,1.2*s,[0x124248,0x1a5551,0x296153,0x387960,0x589569][i],.48*s,0,9,.8)
      }
    }
    // Each hip is a curved trapezoid. Raised edges follow the same profile.
    function roof(x,y,z,w,d,h,detail=false){
      for(const sign of sides) for(const end of [false,true]){
        function p(u,t,offset=0){
          const a=u*((end?d:w)*(1-t)+(end?0:w-d)*t)
          const b=sign*(end?w-d*t:d*(1-t))
          return [x+(end?b:a), y+h*(.22*t+.78*t*t+.23*u**4*(1-t)**3)+offset,z+(end?a:b)]
        }
        const count=detail?32:12
        for(let i=0;i<count;i++){
          const a=i*2/count-1,b=(i+1)*2/count-1
          for(let j=0;j<5;j++){
            const t=j/5,l=(j+1)/5
            face(p(a,t),p(b,t),p(b,l),p(a,l),i%2?tile:jade)
            if(i===0||i===count-1||detail){
              const u=i===count-1?b:a
              face(p(u,t),p(u,l),p(u,l,.055*h),p(u,t,.055*h),Math.abs(u)===1?gold:0x47878b)
            }
          }
          face(p(a,0),p(b,0),p(b,0,-.09*h),p(a,0,-.09*h),gold)
          face(p(a,0,-.09*h),p(b,0,-.09*h),[x,y-.12*h,z],null,wood)
        }
      }
      box(x,y+h,z,(w-d)*2+.42*h,.17*h,.23*h,gold)
      for(const s of sides) drum(x+s*(w-d+.14*h),y+h,z,.11*h,.45*h,gold,0)
    }
    function hall(x,y,z,w,levels){
      for(let i=0;i<levels;i++){
        const h=w*.52
        box(x,y+.49*h,z,1.35*w,h,.94*w,wood)
        for(const s of sides){
          box(x,y+h*.52,z+s*w*.477,1.25*w,h*.64,.025*w,0xffb153,.84)
          for(let k=-5;k<=5;k++) box(x+k*w*.125,y+h*.5,z+s*w*.5,w*.033,h,w*.06,red)
          box(x,y+h*.64,z+s*w*.51,1.3*w,.042*w,.05*w,wood)
          lamp(x+s*w*.79,y+h*.69,z+.49*w,.105*w)
        }
        roof(x,y+h,z,w,.72*w,w*.31)
        // The ridge reaches the next floor only in the middle. Carry the
        // upper walls through the sloping roof and seat the columns on a sill.
        if(i+1<levels){
          box(x,y+h+.11*w,z,1.06*w,.26*w,.74*w,wood)
          box(x,y+h+.21*w,z,1.14*w,.05*w,.86*w,red)
          box(x,y+h+.235*w,z,1.18*w,.012*w,.89*w,gold)
        }
        y+=h+w*.24
        w*=.78
      }
    }
    if(view!=='lotus')for(let i=0;i<75;i++){
      const a=i*2.4,r=64+random()*63,x=r*sin(a),z=r*cos(a)
      const h=(12+random()*43)*(.42+.58*Math.min(1,Math.abs(x)/36))
      const w=6+random()*13
      drum(x,0,z,w,h,0x387083,w*.29,0,7,.84,w*.36)
      drum(x+w*.36,h,z,w*.29,w*.25,0x568393,0,0,7,.84,w*.12)
    }
    if(view==='crossing'){
      // Sun loom beyond the north water. Keep its supports outside the camera orbit.
      for(const [x,y,z,w,h,d,a,color] of sunLoom){
        const c=cos(a),s=sin(a)
        const p=(i,j,k)=>[7*(x+(i*w*c-j*h*s)/2),8+7*(y+(i*w*s+j*h*c)/2),-32+7*(z+k*d/2)]
        const side=(...pts)=>face(...pts,parseInt(color,16),color==='ffe395'?.87:0)
        for(const k of sides){
          side(p(-1,-1,k),p(1,-1,k),p(1,1,k),p(-1,1,k))
          side(p(k,-1,-1),p(k,1,-1),p(k,1,1),p(k,-1,1))
          side(p(-1,k,-1),p(-1,k,1),p(1,k,1),p(1,k,-1))
        }
      }
      for(const sign of sides){
        for(let i=0;i<6;i++){
          const x=sign*(12.4+.87*sin(i*5)),z=-12+4.8*i
          drum(x,-1,z,2,1.4,0x395762,1.45,0,7)
          shorePine(x,.35,z,.67+.19*cos(i*4))
          for(let j=0;j<13;j++){
            const a=j*2.4,r=.3+j*.087
            drum(x+cos(a)*r,.4,z+sin(a)*r,.12,.21,0xb33828,.21,.22,5)
          }
        }
        for(let i=0;i<10;i++){
          const x=sign*(16+i*2.2),z=-35+4*cos(i)
          const h=5+10*sin(i*2)**2
          drum(x,-1,z,5,h,0x365360,2.8,0,7,.9,-sign*1.1)
          shorePine(x-sign,h-1,z,1.16)
        }
      }
      // The open road is kept clear at shoulder height for the tracking camera.
      box(0,-.65,0,180,.8,180,0x316974)
      box(0,-.56,0,21,1,27,0x607e70)
      for(let i=-4;i<=4;i++)for(let j=-5;j<=5;j++){
        const road=Math.abs(i)<=1||j===3
        box(i*2.3,-.078,j*2.42,2.28,.15,2.4,road?((i+j)%3?0x928878:0xaa9882):0x476466)
      }
      for(const sign of sides){
        for(const x of [3.34,3.43])box(sign*x,.001,0,.026,.003,26.4,gold,.35)
        for(let j=-6;j<=6;j++){
          const z=j*1.94
          drum(sign*3.38,.002,z,.136,.008,gold,.136,.4,4)
          drum(sign*3.38,.011,z,.086,.008,ink,.086,0,4)
        }
      }
      for(const sign of sides){
        for(let j=-4;j<=4;j++){
          const z=j*3
          box(sign*10.46,.24,z,.24,.5,2.97,ink)
          if(j%2===0)lamp(sign*10.46,.99,z,.47)
          // Walk bounds ±10 by ±13 plus the full ten-unit orbit and canopy.
          pine(sign*(26+random()*8),-.5,z*1.65,.88+random())
        }
        for(const z of [-19,19])hall(sign*27,0,z,6,2)
        hall(sign*31,0,-26,11,3)
      }
      hall(-3,0,31,8,2)
      hall(0,0,-42,10,1)
      for(const side of sides){
        for(let i=0;i<12;i++){
          const x=side*(4+random()*18)
          pine(x,0,-25-random()*5,.68+random()*.6)
        }
        for(let i=0;i<9;i++)box(side*4,-.26,side*(14+i*1.75),4,.46,1.72,stone)
      }
      for(const [x,z] of [[4,-11],[-5,10]]){
        drum(x,0,z,2.35,.025,ink,2.35,0,32)
        drum(x,.025,z,2.24,.01,gold,2.24,.5,32)
        drum(x,.035,z,2.19,.01,jade,2.19,0,32)
        for(let i=0;i<8;i++)votive(x+1.8*sin(i*PI/4),z+1.8*cos(i*PI/4),.22,i)
      }
    }else if(view==='lake'||view==='lotus'){
      if(view==='lotus'){
        for(let i=0;i<22;i++){
          const x=i*3-41,z=-29+9*sin(i*.26),y=1.4+1.24*sin(i*.49)
          box(x,y,z,3.3,.38,2.1,stone)
          for(const side of sides)box(x,y/2,z+side*.85,.42,y,.38,wood)
          if(i%2===0)lamp(x,y+1.12,z,.62)
        }
      }
      const islands=view==='lotus'?[[13,4,-39,11,3],[-41,6,-27,5,2],[35,7,-18,6,2],[2,3,-32,4,1],[24,3,-28,4,1]]:[[0,4,0,11,3],[-19,8,4,5,2],[19,8,4,5,2],[-10,3,6,3,1],[10,3,6,3,1]]
      for(const [x,y,z,w,l] of islands){
        drum(x,0,z,w*1.14,y,0x37495a,.78*w,0,9,.82)
        box(x,y,z,1.57*w,.66,1.2*w,stone)
        hall(x,y+.3,z,w,l)
      }
      if(view!=='lotus')for(const r of [15,15.6,17]) ring(0,15,-10,r,r===15?.47:.12,gold,1,128)
      if(view!=='lotus')for(let i=0;i<48;i++){
        const a=i*tau/48,x=16.3*cos(a),y=15+16.3*sin(a)
        box(x,y,-10,.39,i%4?.4:1,.38,paper,1)
      }
      for(const s of sides){
        if(view==='lotus'){
          for(let i=0;i<14;i++){
            const x=s*(14+i*1.6),z=-9+random()*12,y=.4+random()*.9
            drum(x,0,z,3,y,0x24394a,1.8,0,7,.72)
            shorePine(x,y,z,.46+random()*.89)
          }
        }else for(let i=0;i<7;i++) pine(s*(7+i*3),i<3?2:0,3+random()*4,.66+random()*.6)
        if(view!=='lotus')for(let i=0;i<5;i++){
          const z=13+i*5,x=s*(12+i*1.55)
          drum(x,0,z,.66,1.8,jade)
          lamp(x,2.4,z,1.1)
        }
      }
      if(view==='lotus')procession()
    }else{
      box(0,-.32,0,40,.6,36,0x455865)
      for(let i=-8;i<=8;i++)for(let j=-7;j<=7;j++)
        box(i*2.32,0,j*2.36,2.29,.08,2.33,random()<.6?stone:0x95a5a8)
      for(const s of sides){
        // Clear both orbits. Preserve the gate and random sequence.
        for(const z of [-12,-7,1,8,14]){
          if(view==='exhibit') pine(s*(18.7+random()*.6),0,z,.84+random()*.35)
          else pine(s*(14+random()*4),0,z,1+random())
        }
        for(const z of [-15,15]) hall(s*12,0,z,5,2)
        // The twin halls stand beyond the tiled court. Step the foundation
        // down toward the water and carry the court axis to each threshold.
        for(let i=0;i<3;i++)
          box(0,-.31-i*.58,s*32,14+i*1.4,.6,11+i*1.2,i===1?0x455865:stone)
        box(0,-.23,s*22.25,5.2,.5,9,stone)
        for(const side of sides){
          box(side*2.45,.18,s*22.25,.29,.34,9,0x455865)
          for(const z of [18,22.25,26.5]){
            box(side*2.45,.18,s*z,.46,1.32,.46,stone)
            box(side*2.45,.87,s*z,.54,.13,.54,jade)
          }
        }
        hall(0,0,s*32,8,3)
      }
      if(view==='gate'){
        for(let i=0;i<4;i++) box(0,.14+i*.28,0,18-i*.8,.28,12-i,stone)
        for(const s of sides){
          for(const t of sides){
            const x=s*6.3,z=t*3.3
            drum(x,1,z,.55,5.9,red)
            for(const y of [1.4,1.8,6.1,6.45]) drum(x,y,z,.62,.17,gold)
            box(x,6.65,z,2.2,.48,1.8,wood)
            lamp(s*7.68,5.92,t*4.32,1.26)
            if(!facade){
              box(s*5.1,3.93,t*3.25,3.32,5.6,.58,red)
              box(s*5,3.87,t*3.57,1.8,4,.18,wood)
              for(let i=-2;i<=2;i++)box(s*5+i*.32,3.87,t*3.7,.052,3.8,.09,gold)
              box(s*3.74,3.95,t*3.64,.22,4.66,.12,gold)
            }
          }
          box(0,6.78,s*3.58,15,.8,1,wood)
          box(0,6.56,s*4.11,15,.11,.08,gold)
          if(!facade){
            box(0,6.5,s*4.28,4.8,1.32,.26,gold)
            box(0,6.5,s*4.45,4.62,1.16,.16,ink)
            ring(0,6.5,s*4.56,.5,.12,gold,.6)
            box(0,6.5,s*4.56,.33,.33,.08,gold,.6)
          }
          for(let i=0;i<3;i++){
            const z=7+i*3.6
            box(s*5,.5,z,.68,1,.68,jade)
            lamp(s*5,1.48,z,.84)
          }
          box(s*3,.052,11,.09,.02,12,gold)
        }
        roof(0,7.28,0,9,5.3,2.14,true)
        box(0,8.88,0,11,1.66,4.1,red)
        for(let i=-8;i<=8;i++)box(i*.62,9.18,0,.36,.7,4.2,fire,.67)
        roof(0,9.8,0,7.2,3.68,2.16,true)
      }else{
        stalls.forEach(([x,z],id)=>market(x,z,id))
      }
    }
    function market(x,z,id){
      box(x,.13,z,6.86,.18,5.9,ink)
      box(x,.24,z,6.66,.05,5.7,x===0?gold:stone)
      box(x,.285,z,6.54,.05,5.58,0x465261)
      const cedar=0xcb8549
      if(id===1){
        box(x,1.46,z,3.2,2.3,3.2,0x545266)
        box(x,1.42,z+1.62,2,1.6,.11,ink)
        for(let i=-1;i<=1;i++)box(x+i*.52,1.18,z+1.73,.42,i===0?1:.56,.15,fire,1)
        push(lights,[x,1.3,z+1.9],fire,1,1.8)
        for(let i=0;i<4;i++){
          const y=2.61+i
          drum(x,y,z,1.72,1,cedar,1.72,0,24)
          drum(x,y+.86,z,1.8,.14,wood,1.8,0,24)
          drum(x,y+.13,z,1.75,.07,gold,1.75,0,24)
          for(const s of sides) box(x+s*1.76,y+.54,z,.28,.19,.76,wood)
        }
        drum(x,6.61,z,1.63,.3,paper,1.28,0,24)
        drum(x,6.91,z,.4,.36,ink)
        return
      }
      const body=mesh.length
      box(x,1.63,z,5.32,2,2.5,id===0?wood:ink)
      for(const s of sides){
        box(x,1.62,z+s*1.26,4.98,1.48,.05,id===0?cedar:jade)
        for(let j=-5;j<=5;j++) box(x+j*.44,1.62,z+s*1.31,.07,1.48,.06,wood)
        for(const t of sides)box(x+t*2.48,id===0?1.55:1.38,z+s*1.16,.31,id===0?1.84:2.18,.3,wood)
      }
      box(x,2.7,z,6,.24,3,cedar)
      box(x,2.56,z,5.76,.095,2.86,gold)
      if(id===0){
        for(const s of sides)box(x+1.72*s,1.41,z,.2,.2,3,wood)
        const wheels=mesh.length
        for(const s of sides)for(const t of sides){
          const a=x+1.72*s,b=z+t*1.5
          for(const h of [-.1,.1])ring(a,1.41,b+h,1.1,.24,ink,0,28)
          for(let i=0;i<28;i++){
            const edge=(k,d)=>[a+1.1*cos(k*tau/28),1.41+1.1*sin(k*tau/28),b+d]
            face(edge(i,-.1),edge(i,.1),edge(i+1,.1),edge(i+1,-.1),ink)
          }
          box(a,1.41,b,.12,1.86,.15,wood)
          box(a,1.41,b,1.86,.12,.15,wood)
          ring(a,1.41,b+t*.12,.32,.32,gold,.24)
        }
        const fruit=mesh.length
        for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++){
          const c=[0xf05c45,0xff9a22,0x9bb932][i+1],a=x+j,b=z+i*.94
          drum(a,2.82,b,.24,.39,c,.45)
          drum(a,3.21,b,.45,.39,c,.21)
          drum(a,3.58,b,.035,.18,wood)
          drum(a+.13,3.68,b,.18,.09,jade,0,0,6,.6,.17)
        }
        for(let j=body+6;j<mesh.length;j+=7)mesh[j]+=j>=wheels&&j<fruit?6:5
      }else{
        for(let i=-1;i<=1;i++){
          const a=x+i*1.83,c=[0xe64b29,0xf8ad19,0x91ac37][i+1]
          box(a,3.24,z,1.69,.84,2.58,jade)
          box(a,3.64,z,1.74,.09,2.64,gold)
          box(a,3.73,z,1.56,.12,2.46,c)
          drum(a,3.79,z,.76,.53,c,.16,0,14,1.54)
          const start=mesh.length,b=z-.14
          drum(a,4,b,.19,.23,wood,.39,0,12,1.14)
          drum(a,4.2,b,.41,.06,paper,.41,0,12,1.14)
          drum(a,4.26,b,.35,.16,c,.1,0,12,1.14)
          drum(a,4.15,b-.34,.084,.85,paper,.11,0,8,1,.47)
          drum(a+.45,4.95,b-.34,.125,.09,red,.125,0,8)
          // Above the 0..1 light range, 2..4 identify the three rigid groups.
          for(let j=start+6;j<mesh.length;j+=7)mesh[j]=3+i
          box(a,3.22,z+1.33,.85,.49,.06,paper)
          box(a,3.22,z+1.38,.33,.21,.04,c)
        }
      }
    }
    return [new Float32Array(mesh), new Float32Array(lights)]
  }

  // Parameter-space grid shared by both flowers, floating leaves and airborne petals.
  function garden(){
    const data=[]
    function strip(n,m,point){
      for(let i=0;i<n;i++)for(let j=0;j<m;j++){
        const a=point(i/n,j/m), b=point((i+1)/n,j/m), c=point((i+1)/n,(j+1)/m), d=point(i/n,(j+1)/m)
        data.push(...a,...b,...c,...a,...c,...d)
      }
    }
    for(let k=0;k<2;k++){
      for(let layer=0;layer<4;layer++){
        const count=13-layer*2
        for(let j=0;j<count;j++)
          strip(12,6,(u,v)=>[tau*j/count+layer*2.4,u,v*2-1,layer/3,k,0,sin(j*23+layer)])
      }
      for(let j=0;j<42;j++)
        strip(8,1,(u,v)=>[tau*j/42,u,v*2-1,0,k,2,sin(j*5.7)])
    }
    for(let i=0;i<17;i++)
      strip(36,3,(u,v)=>[i*1.3+u*6.,v,0,i/17,0,1,i*tau/17])
    for(let i=0;i<130;i++)
      strip(2,1,(u,v)=>[0,u*2-1,(v*2-1)*.5*(1-Math.abs(u*2-1)),(i*73%131)/131,i%2,3,i/130])
    return new Float32Array(data)
  }
  function distanceAt(t){
    const u=Math.min(1,t,3.73-t)
    return .42*u*u*(3-2*u)
  }
  if(typeof module!=='undefined'){module.exports={model,distanceAt};return}
  window.makeScene=function(canvas){
    const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true})
    if(!gl) throw Error('WebGL unavailable')
    function pipeline(prefix){
      const program=gl.createProgram()
      function compile(type,source){
        const shader=gl.createShader(type)
        gl.shaderSource(shader,source)
        gl.compileShader(shader)
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
        gl.attachShader(program,shader)
        gl.deleteShader(shader)
      }
      compile(gl.VERTEX_SHADER,vertex)
      compile(gl.FRAGMENT_SHADER,prefix+fragment)
      gl.linkProgram(program)
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
      const uniform=name=>gl.getUniformLocation(program,name)
      const eye=uniform('eye'),right=uniform('right'),up=uniform('up'),forward=uniform('forward')
      const lens=uniform('lens'),pass=uniform('pass'),night=uniform('night')
      const twilight=uniform('twilight')
      const point=gl.getAttribLocation(program,'point'), pigment=gl.getAttribLocation(program,'pigment')
      gl.enableVertexAttribArray(point)
      gl.enableVertexAttribArray(pigment)
      const b=uniform('bloom'),w=uniform('wind'),study=uniform('study')
      const lakeFocus=uniform('lakeFocus')
      const beat=uniform('beat')
      const vapor=uniform('steam')
      const lift=uniform('scoop'),travel=uniform('travel')
      const contacts=uniform('contacts')
      const displayLight=uniform('displayLight'),sideLight=uniform('rake')
      return {program,point,pigment,eye,right,up,forward,lens,pass,night,twilight,b,w,study,lakeFocus,beat,vapor,lift,travel,contacts,displayLight,sideLight}
    }
    const canRake=!!gl.getExtension('OES_standard_derivatives')
    const shared=pipeline(canRake?'#extension GL_OES_standard_derivatives : enable\n#define RAKE\n':'')
    let distant
    const buffers=[gl.createBuffer(),gl.createBuffer(),gl.createBuffer()]
    const counts=[]
    function upload(i,array){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i])
      gl.bufferData(gl.ARRAY_BUFFER,array,gl.STATIC_DRAW)
      counts[i]=array.length/7
    }
    upload(2,new Float32Array([-1,-1,0,0,0,0,0, 3,-1,0,0,0,0,0, -1,3,0,0,0,0,0]))
    let previous,mesh,lastPose,lastAnswer
    function render({view,rake=0,facade,item,angle,hour,zoom,cross=0,bloom=0,wind=0,dance=null,answer=reedScore.answer,steam=null,scoop=0,roll=0,actors=null}){
      const {program,point,pigment,eye,right,up,forward,lens,pass,night,twilight,b,w,study,lakeFocus,beat,vapor,lift,travel,contacts,displayLight,sideLight}=
        view==='lake'?(distant??=pipeline('#define DISTANT\n')):shared
      gl.useProgram(program)
      function draw(i,mode){
        gl.uniform1f(pass,mode)
        gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i])
        gl.vertexAttribPointer(point,3,gl.FLOAT,false,28,0)
        gl.vertexAttribPointer(pigment,4,gl.FLOAT,false,28,12)
        gl.drawArrays(i===1||i===5?gl.POINTS:gl.TRIANGLES,0,counts[i])
      }
      gl.uniform1f(travel,distanceAt(roll))
      gl.uniform1f(lift,scoop)
      const lotus=view==='lotus'
      if(lotus&&!buffers[3]){
        buffers[3]=gl.createBuffer()
        upload(3,garden())
      }
      const birds=lotus&&dance!==null
      gl.uniform1f(beat,birds?dance:-1)
      if(birds&&(dance!==lastPose||answer!==lastAnswer)){
        gl.uniform2f(contacts,reedScore.land,reedScore.land+answer)
        buffers[4]??=gl.createBuffer()
        mesh=craneDance(dance,mesh,answer)
        lastAnswer=answer
        lastPose=dance
        gl.bindBuffer(gl.ARRAY_BUFFER,buffers[4])
        gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.DYNAMIC_DRAW)
        counts[4]=mesh.length/7
      }
      gl.uniform1f(b,birds?0:bloom)
      gl.uniform1f(w,birds?dance*.63:wind)
      gl.uniform1f(study,lotus?1:0)
      const key=view==='gate'?view+facade:view
      if(previous!==key){
        model(view,facade).forEach((array,i)=>upload(i,array))
        previous=key
      }
      const aspect=canvas.width/canvas.height
      const market=view==='exhibit'
      const [x,z]=actors?[actors.x,actors.z]:market?stalls[item]:[0,lotus?24:0]
      const [focus,distance,pitch]=actors?[actors.focus,actors.distance,actors.pitch]:lotus?[2.52,12.7,.092]:view==='gate'?[5.7,23,.103]:view==='lake'?[11.8,55,.12]:[3.14,8,.33]
      const a=angle*PI/180, c=cos(a), s=sin(a)
      const tilt=pitch-.29*cross, u=sin(tilt), v=cos(tilt)
      const f=(lotus?1.78:market?1.2:2.25)*Math.min(1,aspect/1.42)*zoom
      gl.uniform1f(lakeFocus,view==='lake'?f*canvas.height*.5:0)
      gl.viewport(0,0,canvas.width,canvas.height)
      if(cross){
        // Descend before the lintel. Keep the eye on the court axis even when looking back.
        const t=Math.min(1,cross/.46)
        gl.uniform3f(eye,0,3.2+(focus+sin(pitch)*distance-3.2)*(1-t*t*(3-2*t)),cos(pitch)*distance*(1-cross)-10*cross)
      }else gl.uniform3f(eye,x+s*v*distance,focus+u*distance,z+c*v*distance)
      gl.uniform3f(right,c,0,-s)
      gl.uniform3f(up,-s*u,v,-c*u)
      gl.uniform3f(forward,-s*v,-u,-c*v)
      gl.uniform2f(lens,f/aspect,f)
      gl.uniform1f(night,hour===0?1:0)
      gl.uniform1f(sideLight,market?rake:0)
      gl.uniform3f(displayLight,x,market&&hour===0?3.25:0,z)
      gl.uniform2f(twilight,hour===17.55?1:0,hour===6.42?1:0)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.disable(gl.DEPTH_TEST)
      draw(2,0)
      gl.enable(gl.DEPTH_TEST)
      if(lotus||view==='lake')draw(0,-1)
      if(lotus)draw(birds?4:3,birds?-4:-3)
      draw(0,1)
      if(actors){
        buffers[6]??=gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER,buffers[6])
        gl.bufferData(gl.ARRAY_BUFFER,actors.data,gl.DYNAMIC_DRAW)
        counts[6]=actors.data.length/7
        draw(6,1)
      }
      if(lotus)draw(birds?4:3,birds?4:3)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
      gl.depthMask(false)
      draw(1,2)
      if(market&&item===1&&steam!==null){
        if(!buffers[5]){
          const jets=[]
          for(let j=0;j<6;j++)for(let k=0;k<12;k++)
            // Every seam responds immediately. Pressure drops as the burst runs out.
            jets.push(.45+j*PI/3,3.61+j%3,.014*k*k+j*.024,0,0,0,0)
          buffers[5]=gl.createBuffer()
          upload(5,new Float32Array(jets))
        }
        gl.uniform2f(vapor,steam,canvas.height*.5)
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
        draw(5,5)
      }
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR) throw Error('WebGL drawing failed')
    }
    render.canRake=canRake
    return render
  }
})()

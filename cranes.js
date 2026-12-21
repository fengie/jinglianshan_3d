// World units. One shared choreography, sampled directly for scrubbing and replay.
'use strict';
// One timeline drives the jump, feather sweep, reflected wake and contact sound.
const reedScore={takeoff:1.46,land:2.64,answer:.83,duration:5.3};
const perches=[[-2.49,25],[2.64,22]];
// Project onto the same camera-right vector as the water study.
function reedPan(i,degrees){
  const a=degrees*Math.PI/180,[x,z]=perches[i];
  return (Math.cos(a)*x-Math.sin(a)*(z-24))*.24;
}
function reedPair(rate,answer=reedScore.answer){
  const tracks=[];
  let pcm;
  let seed=913;
  function noise(){
    seed=seed*16807%2147483647;
    return seed/1073741824-1;
  }
  function event(start,length,signal){
    const offset=Math.round(start*rate);
    for(let i=0;i<length*rate&&i+offset<pcm.length;i++){
      const t=i/rate;
      pcm[i+offset]+=signal(t)*Math.min(1,(length-t)*90);
    }
  }
  for(const [side,delay] of [0,answer].entries()){
    tracks.push(pcm=new Float32Array(Math.ceil(rate*reedScore.duration)));
    const pitch=side?1.25:1;
    for(const [at,duration,gain] of [[.93,.69,.07],[1.55,.56,.19],[2.2,.5,.11],[3.04,.79,.068]]){
      let low=0,air=0;
      event(delay+at,duration,t=>{
        const weight=Math.sin(t*Math.PI/duration)**2;
        low+=(noise()-low)*Math.min(1,(2400+5000*weight)*pitch/rate);
        air+=(low-air)*Math.min(1,970/rate);
        return gain*weight*(low-.63*air);
      });
    }
    // A handful of short resonances within the splash, then a longer ringing overtone.
    for(let i=0;i<29;i++){
      const freq=(280+920*Math.abs(noise()))*pitch;
      const start=delay+reedScore.land+(i===0?0:Math.abs(noise())**2*.29);
      event(start,.23,t=>.046*Math.min(1,600*t)*Math.exp(-27*t)*Math.sin(2*Math.PI*freq*t*(1+.34*t)));
    }
    event(delay+reedScore.land,1.5,t=>.097*Math.min(1,190*t)*Math.exp(-3.4*t)*
      (Math.sin(2*Math.PI*392*pitch*t)+.32*Math.sin(2*Math.PI*783*pitch*t)));
  }
  return tracks;
}
function reedSound(rate){
  const [a,b]=reedPair(rate);
  return a.map((v,i)=>v+b[i]);
}
// Split the lotus intervals between two breaths. Leave space around each splash.
function breathPair(rate,answer=reedScore.answer){
  const parts=[[[.08,.54,0],[.59,.76,7],[1.36,.93,9],[3.79,1.38,0]],
               [[.08,.43,7],[.56,.69,14],[1.32,.76,16],[2.79,1.25,7]]];
  return parts.map((phrase,side)=>{
    const pcm=new Float32Array(Math.ceil(rate*reedScore.duration));
    let seed=2387+side,air=0;
    for(const [at,length,step] of phrase){
      let phase=0;
      const f=196*2**(step/12), start=Math.round(rate*(at+(side?answer:0)));
      for(let i=0;i<length*rate;i++){
        const t=i/rate,q=t/length;
        const pressure=(1-Math.exp(-22*t))*Math.sin(Math.PI*q)**.62;
        seed=seed*16807%2147483647;
        const turbulence=seed/1073741824-1;
        air+=(turbulence-air)*Math.min(1,7300/rate);
        const scoop=(side?.039:.075)*Math.exp(-27*t);
        phase+=2*Math.PI*f/rate*(1-scoop+.004*q*Math.sin(31*t)+.002*air);
        const body=Math.sin(phase)+(.09+.23*side)*Math.sin(phase*2)+.15*pressure*Math.sin(phase*3);
        pcm[start+i]+=(side?.083:.113)*pressure*(body+.24*air);
      }
    }
    return pcm;
  });
}
function craneDance(seconds, data=new Float32Array(113568), answer=reedScore.answer) {
  const {sin,cos,PI,sqrt,hypot}=Math;
  let index=0;
  const add=(a,b,t=1)=>[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2]];
  const mix=(a,b,t)=>add(a,add(b,a,-1),t);
  const unit=a=>a.map(x=>x/(hypot(...a)||1));
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const ink=[.118,.17,.245], ivory=[.97,.94,.865], pearl=[.79,.86,.91], ruby=[1,.19,.115];
  function bird(x,z,scale,yaw,t) {
    const C=cos(yaw),S=sin(yaw);
    const smooth=(a,b,q=t)=>{
      const u=Math.max(0,Math.min(1,(q-a)/(b-a)));
      return u*u*(3-2*u);
    };
    const bow=smooth(.06,.85)-smooth(.92,1.58);
    const phase=(t-reedScore.takeoff)/(reedScore.land-reedScore.takeoff);
    const jump=Math.max(0,4*phase*(1-phase));
    const settle=smooth(2.56,2.81)-smooth(2.81,3.48);
    const spread=smooth(.82,1.63)-smooth(3.08,4.31);
    const h=1.94-.39*bow+1.23*jump-.37*settle;
    const chest=[0,h,0];
    function vertex([a,b,c],color,l){
      data[index++]=x+scale*(C*a-S*c);
      data[index++]=scale*b;
      data[index++]=z+scale*(S*a+C*c);
      data[index++]=color[0]*l;
      data[index++]=color[1]*l+.018;
      data[index++]=color[2]*(.78*l+.24);
      data[index++]=1;
    }
    function quad(a,b,c,d,color,light){
      for(const p of [a,b,c,a,c,d])vertex(p,color,light);
    }
    // Rings follow the local spine, including the recurved throat.
    function tube(path,color,n=8){
      let prior;
      for(let i=0;i<path.length;i++){
        const p=path[i], tangent=unit(add(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)],-1));
        const v=unit(cross(tangent,Math.abs(tangent[2])>.95?[0,1,0]:[0,0,1]));
        const u=cross(v,tangent), ring=[];
        for(let j=0;j<n;j++){
          const a=2*PI*j/n;
          ring.push(add(add(p,v,p[3]*cos(a)),u,(p[4]??p[3])*sin(a)));
        }
        if(prior)for(let j=0;j<n;j++){
          const k=(j+1)%n, normal=unit(add(mix(ring[j],ring[k],.5),p,-1));
          const light=.77+.25*normal[1]-.12*normal[0]+.09*Math.abs(normal[2]);
          quad(prior[j],prior[k],ring[k],ring[j],typeof color==='function'?color(i,normal):color,light);
        }
        prior=ring;
      }
    }
    function oval([a,b,c],r,v,w,color){
      tube(Array.from({length:9},(_,i)=>{
        const t=i*PI/8;
        return [a-r*cos(t),b,c,v*sin(t),w*sin(t)];
      }),color,12);
    }
    // Anchor the toes to the reflection plane without moving the apex.
    const toeDrop=.027, toeRadius=.007, plant=toeDrop+toeRadius;
    for(const side of [-1,1]){
      const foot=[-.07-.31*jump,plant+(1.245-plant)*jump,side*.14];
      const hip=[0,h-.17,side*.16];
      const shin=add(hip,foot,-1);
      const ankle=add(mix(foot,hip,.5),unit([-shin[1],shin[0],0]),sqrt(Math.max(0,.94**2-(hypot(...shin)*.5)**2)));
      tube([[...hip,.069],[...ankle,.046],[...foot,.03]],ink);
      for(const dz of [-1,0,1])tube([[...foot,.028],[...add(foot,[.3-.07*Math.abs(dz),-toeDrop,dz*.13]),toeRadius]],ink,5);
    }
    tube([[-1.33,h+.04,0,.01],[-.62,h+.08,0,.32,.32],[0,h,0,.47,.44],[.47,h+.04,0,.41,.36],[.7,h+.16,0,.17]],ivory,14);
    const bend=bow+.34*settle;
    const head=[.88+1.05*bend,h+1.89-1.98*bend+.12*spread,0];
    const throat=[[.44,h+.07,0,.24],[.72,h+.4,0,.177],[.76+.2*bend,h+.72-.42*bend,0,.124],
      [.48+.68*bend,h+1.19-.92*bend,0,.12],[.47+1.03*bend,h+1.56-1.51*bend,0,.115],
      [head[0]-.22,head[1]-.04,0,.118],[...head,.126]];
    tube(throat,(i,N)=>i<2||N[0]<-.15?ivory:N[1]>.33?pearl:ink,12);
    oval(head,.242,.17,.163,ivory);
    oval(add(head,[.053,.132,0]),.163,.066,.126,ruby);
    const tip=add(head,[.91,-.14-.29*bend,0]);
    tube([[...head,.096],[...mix(head,tip,.32),.083],[...tip,.004]],[.8,.61,.32]);
    for(const side of [-1,1]){
      const eye=add(head,[.085,.028,side*.147]);
      oval(eye,.049,.048,.025,ink);
      oval(add(eye,[.01,.016,.021*side]),.013,.013,.008,ivory);
      const shoulder=add(chest,[.29,.18,side*.28]);
      const angle=.17+.93*spread-.97*(smooth(1.59,2.1)-smooth(2.1,2.67))-.38*settle;
      const out=[-.95*(1-spread),sin(angle)*spread-.18*(1-spread),side*(.23+.77*spread)*cos(angle)];
      const elbow=add(shoulder,unit(out),.97);
      const wrist=add(elbow,unit([.87-.48*spread,.07+.46*spread,side*(.06+.9*spread)]),.87);
      const reach=add(wrist,unit([-.94+.82*spread,sin(angle-.24)*spread-.26*(1-spread),side*(.09+.93*spread)*cos(angle)]),1.52);
      const joint=u=>u<.32?mix(shoulder,elbow,u/.32):u<.6?mix(elbow,wrist,(u-.32)/.28):mix(wrist,reach,(u-.6)/.4);
      // Overlapping ranks. The outer flight feathers splay beyond the wrist.
      for(let rank=0;rank<3;rank++){
        const count=rank===0?23:17;
        let last;
        const vane=u=>{
          const root=joint(u*(1-.1*rank));
          const fan=smooth(.57,1,u);
          const long=(1.31-.32*rank)*(.76+.35*sin(u*PI));
          const tip=add(root,[-long*(1-.56*fan*spread),-.59+.16*rank+.11*spread-.17*fan,side*(.05+.033*rank+spread*(fan*.77-.09))]);
          return {root,tip};
        };
        for(let j=0;j<count;j++){
          const u=j/(count-1), {root,tip}=vane(u);
          const color=rank===0&&u<.73?[.20,.31,.44]:rank===1?pearl:ivory;
          const left=last??vane(u-1/(count-1)),right=vane(u+1/(count-1));
          last={root,tip};
          let prev;
          for(let k=0;k<=5;k++){
            const v=k/5,p=mix(root,tip,v);
            p[1]+=.13*sin(v*PI)+.053*rank;
            const tangent=add(mix(right.root,right.tip,v),mix(left.root,left.tip,v),-1);
            const edge=add(tangent,[0,.026*(1-spread),.008*side*spread]);
            const width=k===5?.052:.32-.08*v;
            const pair=[add(p,edge,-width),add(p,edge,width)];
            if(prev)quad(prev[0],prev[1],pair[1],pair[0],color,.73+.1*rank+.1*v+.08*cos(j*3.9)+.16*(k===5));
            prev=pair;
          }
        }
      }
    }
  }
  bird(...perches[0],1,.98,seconds);
  bird(...perches[1],.84,PI-.88,seconds-answer);
  if(index!==data.length)throw Error('Crane topology changed');
  return data;
}
if(typeof module!=='undefined')module.exports={craneDance,reedSound,reedScore,reedPair,breathPair,reedPan};

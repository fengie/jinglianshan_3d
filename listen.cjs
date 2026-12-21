// Render the complete phrase from the opening camera, including the first
// samples a real-time player may skip while starting the audio device.
'use strict';
const {reedScore, reedPair, breathPair, reedPan}=require('./cranes.js');
const rate=48000;

function listen(mode, orbit=0){
  if(!['answer','together'].includes(mode)) throw Error('Choose answer or together');
  const [left,right]=reedPair(rate);
  const [song,response]=breathPair(rate);
  const skip=mode==='together'?Math.round(rate*reedScore.answer):0;
  // Web Audio 1.0 section 6.3, mono input to StereoPannerNode.
  const [a,b]=[0,1].map(side=>(1+reedPan(side,orbit))*Math.PI/4);
  const gains=[[Math.cos(a),Math.cos(b)],[Math.sin(a),Math.sin(b)]];
  const size=left.length*4;
  const wav=Buffer.alloc(44+size);
  wav.write('RIFF');
  wav.writeUInt32LE(size+36,4);
  wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);
  wav.writeUInt16LE(1,20);
  wav.writeUInt16LE(2,22);
  wav.writeUInt32LE(rate,24);
  wav.writeUInt32LE(rate*4,28);
  wav.writeUInt16LE(4,32);
  wav.writeUInt16LE(16,34);
  wav.write('data',36);
  wav.writeUInt32LE(size,40);
  for(let i=0;i<left.length;i++){
    const j=i+skip;
    const lead=left[i]+song[i], partner=j<right.length?right[j]+response[j]:0;
    for(let channel=0;channel<2;channel++){
      const [x,y]=gains[channel];
      const sample=lead*x+partner*y;
      if(!(Math.abs(sample)<=1)) throw Error('Invalid or clipping mix');
      wav.writeInt16LE(Math.round(sample*32767),44+4*i+2*channel);
    }
  }
  return wav;
}
if(require.main===module){
  const mode=process.argv[2];
  require('node:fs').writeFileSync(mode+'.wav',listen(mode),{flag:'wx'});
}
module.exports={listen};

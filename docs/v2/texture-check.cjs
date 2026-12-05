const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {Engine} = require('../../lab/audio/engine.js');
const dsp = require('../../lab/audio/dsp.js');
require('../../studio/sound/texture-pcm.js');
require('../../studio/sound/texture.js');
const order = ['soap','wax','chalk','sand','kohaku','jelly','sponge','beadslime','bubble'];
function render(sr, real, bank) {
  const engine = new Engine(sr, bank);
  if (real) applyRealTexture(engine);
  const output = new Float32Array(sr*2*order.length*2);
  let pos = 0;
  for (const material of order) {
    const key = 'synth_'+material+(material==='chalk'?'_snap':'_cut');
    assert.equal(engine.bank[key] !== bank[key],real);
    for (const count of [1, 4, 18]) {
      engine.emit('wave',{kills:Array.from({length:count},(_,i)=>({material,dt:i*13}))});
      let remaining = sr*(count===18 ? 1 : .5);
      while (remaining) {
        const n = Math.min(512,remaining), l = new Float32Array(n), r = new Float32Array(n);
        engine.process(l,r);
        for(let i=0;i<n;i++){output[pos++]=l[i];output[pos++]=r[i];}
        remaining -= n;
      }
    }
  }
  assert.equal(pos,output.length);
  assert(output.every(x=>Number.isFinite(x)&&Math.abs(x)<.872));
  const stats = engine.stats();
  assert(stats.maxActive<=24);
  console.log({sr,real,peak:output.reduce((p,x)=>Math.max(p,Math.abs(x)),0),voices:stats.maxActive,drops:stats.dropped});
  return {output,stats};
}
for (const sr of [44100,48000]) {
  const bank = dsp.makeBank(sr);
  const a = render(sr,false,bank), b = render(sr,true,bank);
  for(const key of ['started','dropped','waves','kills','maxActive']) assert.equal(a.stats[key],b.stats[key]);
  if(sr!==48000) continue;
  for(const [name,{output}] of [['synth',a],['real',b]]) {
    const wav=Buffer.alloc(44+output.length*2);
    wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
    wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);
    wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*4,28);wav.writeUInt16LE(4,32);
    wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
    for(let i=0;i<output.length;i++)wav.writeInt16LE(Math.round(output[i]*32767),44+2*i);
    fs.writeFileSync(path.join(__dirname,name+'.wav'),wav);
  }
}

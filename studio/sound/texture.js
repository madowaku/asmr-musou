// Fold foley into existing voices once, before playback. No new event or mixer clocks.
(() => {
  const recipes = {
    wax: ['paper', .79, 'shells'], jelly: ['jelly', .84, 'beadslime'],
    soap: ['sugar', .86, 'paper'], sand: ['sugar', 1.14, 'shells'],
    sponge: ['sponge', .92, 'beadslime'], chalk: ['shells', .72, 'paper'],
    beadslime: ['beadslime', .83, 'jelly'], kohaku: ['shells', 1.09, 'sugar'],
    bubble: ['jelly', 1.35, 'paper']
  };
  function decode(str) {
    const bytes = atob(str);
    const pcm = new Float32Array(bytes.length / 2);
    for (let i = 0; i < pcm.length; i++) {
      const word = bytes.charCodeAt(i*2) | bytes.charCodeAt(i*2+1) << 8;
      pcm[i] = (word << 16 >> 16) / 32768;
    }
    return pcm;
  }
  function energy(x) {
    let sum = 0;
    for (let i = 0; i < x.length; i++) sum += x[i]*x[i];
    return sum;
  }
  function blend(original, sr, layers, index, grain) {
    const [body, rate, tail] = layers;
    const result = new Float32Array(original.length);
    const power = energy(original);
    function add(takes, speed, delay, level) {
      const pcm = takes[index % takes.length];
      const start = Math.round(delay * sr);
      const step = speed * (1 + ((index*7)%11-5)*.014) * 16000 / sr;
      const offset = grain ? (index*317) % Math.floor(pcm.length*.52) : 0;
      const n = Math.min(result.length-start, Math.floor((pcm.length-1-offset)/step));
      if (n < 2) return;
      const segment = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const pos = offset + i*step, j = Math.floor(pos);
        const env = Math.min(1, i/(sr*.0015), (n-1-i)/(sr*.009)) * (1-i/n*.82);
        segment[i] = (pcm[j]+(pcm[j+1]-pcm[j])*(pos-j))*env;
      }
      const gain = level*Math.sqrt(power/Math.max(energy(segment), 1e-8));
      for (let i = 0; i < n; i++) result[i+start] += segment[i]*gain;
    }
    add(body, rate, 0, grain ? .48 : 1.22);
    if (!grain) add(tail, .88, Math.min(.038, original.length/sr*.28), .56);
    for (let i = 0; i < result.length; i++) result[i] += original[i];
    const scale = Math.sqrt(power/Math.max(energy(result), 1e-8));
    for (let i = 0; i < result.length; i++) {
      const x = result[i]*scale;
      result[i] = Math.abs(x) < .48 ? x : Math.sign(x)*(.48+.21*Math.tanh((Math.abs(x)-.48)/.21));
    }
    return result;
  }
  globalThis.applyRealTexture = engine => {
    if (!globalThis.TexturePCM) return;
    const pcm = Object.fromEntries(Object.entries(globalThis.TexturePCM).map(([k,v]) => [k,v.map(decode)]));
    const bank = {...engine.bank};
    for (const [name, takes] of Object.entries(bank)) {
      const [,a,b] = name.split('_'), grain = a === 'grain';
      const recipe = recipes[grain ? b : a];
      if (!recipe || (!grain && !['cut','snap','crumble','press','stretch','accent','pop','crust'].includes(b))) continue;
      const [body,rate,tail] = recipe;
      bank[name] = takes.map((x,i) => blend(x,engine.sr,[pcm[body],rate,pcm[tail]],i,grain));
    }
    for (const [name, bytes] of Object.entries(globalThis.BariPCM || {})) {
      bank['synth_bari_' + name] = [decode(bytes)];
    }
    for (const [name, takes] of Object.entries(globalThis.FracturePCM || {})) {
      bank['synth_bari_' + name] = takes.map(decode);
    }
    for (const [name, takes] of Object.entries(globalThis.TactilePCM || {})) {
      bank['synth_tactile_' + name] = takes.map(decode);
    }
    engine.bank = bank;
  };
})();

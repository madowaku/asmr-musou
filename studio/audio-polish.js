/* Studio v1.0 Audio Polish:
 * - Iaido stillness ducking + clean blade draw / blossom cadence
 * - Crusher billiard chain pitch-climbing impacts
 * - Caster gravity gather hum + vacuum beat + harmonic shatter burst
 * - Giant boss break layered release & stereo fanfare
 * - Ear-friendly hero bus dynamics (gentle high-shelf damping under dense swarms)
 */
(function (L) {
  'use strict';
  const C = L.combat;
  let noise = null, bus = null, highShelf = null, bound = null;

  function getContext() {
    const c = C.sfxContext || (L.audio && L.audio.context);
    if (!c || c.state !== 'running' || C.muted) return null;
    if (c !== bound) {
      bound = c;
      balloonNext=0;
      iceThawNext=0; iceThawBurst=0; iceFissureLast=0; iceFissureBurst=0;
      lastTray = -Infinity;
      bus = c.createGain();
      bus.gain.value = 0.56;
      // Gentle high-shelf to prevent ear fatigue during high-density swarms
      highShelf = c.createBiquadFilter();
      highShelf.type = 'highshelf';
      highShelf.frequency.value = 4200;
      highShelf.gain.value = -1.5;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 12;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.003;
      comp.release.value = 0.09;
      bus.connect(highShelf).connect(comp).connect(c.destination);
      if (c === L.audio?.context && L.audio.captureDestination) comp.connect(L.audio.captureDestination);
      noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return c;
  }

  const panFor = x => Math.max(-0.55, Math.min(0.55, (((x ?? 360) - 360) / 360) * 0.55));
  const scaleGain = () => C.sfxGain ?? 0.75;

  function route(c, node, x) {
    const g = c.createGain();
    g.gain.value = 0;
    if (c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = panFor(x);
      node.connect(g).connect(p).connect(bus);
    } else {
      node.connect(g).connect(bus);
    }
    return g;
  }

  function nz(c, t, dur, f0, f1, q, gain, x, attack = 0.003) {
    gain *= scaleGain();
    if (gain <= 0.0001) return;
    const s = c.createBufferSource();
    s.buffer = noise;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(Math.max(80, f0), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(80, f1), t + dur);
    s.connect(f);
    const g = route(c, f, x);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.start(t, Math.random() * 0.45);
    s.stop(t + dur + 0.02);
  }

  function tone(c, t, dur, f0, f1, gain, x, type = 'sine', attack = 0.005, volume = scaleGain(), glide = dur) {
    gain *= volume;
    if (gain <= 0.0001) return;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(35, f0), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(35, f1), t + glide);
    const g = route(c, o, x);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // Iaido stillness ducking: momentarily dips hero bus & material master so the
  // silence before the cross-sections open feels crisp and dramatic.
  let duckToken = 0;
  function duck(duration = 0.11, floorRatio = 0.24) {
    const token = ++duckToken;
    const c = getContext();
    if (c && bus) {
      const t = c.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0.56 * floorRatio, t, 0.012);
      bus.gain.setTargetAtTime(0.56, t + duration, 0.028);
    }
    if (L.audio && typeof L.audio.setMaster === 'function') {
      const base = C.studioVolume ?? 0.65;
      L.audio.setMaster(base * Math.max(0.22, floorRatio));
      setTimeout(() => {
        if (token === duckToken && L.audio) L.audio.setMaster(C.studioVolume ?? base);
      }, Math.round(duration * 1000));
    }
  }

  // Dynamic fatigue protection: when many voices are active, soften high frequencies slightly.
  function adaptShelf(density = 0) {
    if (!highShelf || !bound) return;
    const targetDb = -1.5 - Math.min(6.5, density * 6.5);
    highShelf.gain.setTargetAtTime(targetDb, bound.currentTime, 0.04);
  }

  const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const origSfx = C.sfx;
  const buffers = new WeakMap();
  // Hue keys match the balloon paint. Keep the tail in a pentatonic scale
  // while the latex attack follows the exact radius, including on fast swipes.
  const balloonColors = {
    //       texture          gain   Hz      decay   starting pitch ratio
    349: ['wax_snap',         .36, 261.63, .19, 1.48], // red
     39: ['beadslime_plink',  .44, 659.26, .31, 1.01], // gold
    173: ['sponge_drip',      .48, 392.00, .23,  .75], // aqua
    257: ['kohaku_crust',     .32, 440.00, .35, 1.03], // purple
    201: ['jelly_blip',       .38, 293.66, .26,  .64], // blue
    322: ['kohaku_inner',     .27, 523.25, .20, 1.32], // pink
     14: ['soap_clack',       .48, 329.63, .16, 1.64], // orange
    144: ['soap_crumble',     .29, 587.33, .24,  .94]  // green
  };
  let balloonNext=0;
  let iceThawNext=0, iceThawBurst=0, iceFissureLast=0, iceFissureBurst=0;
  let lastTray = -Infinity, take = 0;
  function texture(c, name, time, x, gain, speed, index=take, volume=scaleGain()) {
    const pcm = L.audio.materialTake?.('synth_' + name, index);
    if (!pcm || volume <= 0) return;
    let buffer = buffers.get(pcm);
    if (!buffer) {
      buffer = c.createBuffer(1, pcm.length, (name.startsWith('bari_') || name.startsWith('tactile_')) ? 24000 : L.audio.context.sampleRate);
      buffer.copyToChannel(pcm, 0);
      buffers.set(pcm, buffer);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = speed;
    route(c, src, x).gain.value = gain * volume;
    src.start(time);
  }

  C.sfx = (kind, at = {}, strong = false) => {
    const c = getContext();
    if (c && highShelf) {
      const stats = L.audio?.stats?.();
      const density = stats ? Math.min(1, (stats.sounding || 0) / 18) : 0;
      adaptShelf(density);
    }
    if (!c) return origSfx ? origSfx(kind, at, strong) : undefined;
    const sampled = c === L.audio?.context && window.StudioSound?.fx(kind, at, scaleGain());
    if (sampled && window.StudioSound.mode === 'B') {
      if (kind === 'iai_draw') duck(at.still ?? 0.115, 0.22);
      return;
    }
    const t = c.currentTime, x = at.x;

    switch (kind) {
      case 'tray_after': {
        const h=at.adaptive?at.amount:.45;
        take++;
        const play=(name,delay,gain,rate)=>texture(c,name,t+delay,x,gain,rate,take,at.volume);
        switch(at.action) {
          case 'peel':
            play('wax_peel',0,.48,.74+.53*h);
            play('bari_micro',.012,.18,.83+.39*h);break;
          case 'lift':
            play('wax_snap',0,.42,.89+.22*h);
            play('bari_soft',.037,.22,1.16);break;
          case 'honeyPop':
            play('bubble_pop',0,.42,.67+.26*h);
            play('jelly_cut',.019,.31,.69+.17*h);
            play('beadslime_stretch',.043,.32,.81);break;
          case 'honeyLift':
            play('bari_air',0,.22,.79);play('sponge_drip',.088,.46,.74);break;
          case 'linkBead': {
            const note=[523,587,659,784,880][Math.round(at.amount*69)%5];
            play('beadslime_plink',0,at.polished?.24:.39,1.15-.31*h);
            if(at.polished && L.audio.materialTake?.('synth_tactile_micro',0)) {
              play('tactile_micro',0,.19,1.08+.18*h);
              play('tactile_latch',.004,.12,1.22-.18*h);
            } else {
              play('soap_clack',.005,.26,.93);
            }
            tone(c,t,.094,note*1.12,note,.034,x,'sine',.002,at.volume,.012);break;
          }
          case 'loopClose':
            play('beadslime_plink',0,at.polished?.26:.42,1.18-.34*h);
            if(at.polished && L.audio.materialTake?.('synth_tactile_latch',0)) {
              play('tactile_latch',0,.25,1.12);
              play('tactile_metal',.018,.13,1.16);
            }
            [523,659,784].forEach((hz,i)=>tone(c,t+i*.046,.23,hz*1.04,hz,.032,x,'sine',.003,at.volume,.014));
            break;
          case 'loopLock': {
            if(L.audio.materialTake?.('synth_tactile_latch',0)) {
              play('tactile_latch',0,.27,1.22);
              play('tactile_micro',.005,.19,1.14);
            } else {
              play('beadslime_plink',0,.28,1.16);
              play('soap_clack',.004,.22,1.18);
            }
            tone(c,t,.058,860,1140,.020,x,'sine',.002,at.volume,.018);
            break;
          }
          case 'loopStretch': {
            const pullDir=at.sweep<0?-1:1;
            const rate=(pullDir>0?.94:.86)+.42*h;
            if(L.audio.materialTake?.('synth_tactile_micro',0)) {
              play('tactile_micro',0,.17+.09*h,rate*1.06);
              play('tactile_latch',.003,.09+.07*h,1.05+.32*h);
            } else {
              play('beadslime_plink',0,.21+.09*h,rate);
              play('bari_micro',.004,.11+.06*h,1.08+.26*h);
            }
            tone(c,t,.034,540+460*h,510+480*h,.012+.007*h,x,'sine',.002,at.volume,.014);
            break;
          }
          case 'loopSpring': {
            if(!at.polished) {
              const hz=392+196*h;
              play('beadslime_plink',0,.33,1.05+.2*h);
              tone(c,t,.24,hz*1.48,hz,.038,x,'sine',.002,at.volume,.016);
              tone(c,t+.083,.19,hz*1.34,hz*1.5,.021,x,'sine',.004,at.volume,.012);
              break;
            }
            const hasReal=!!L.audio.materialTake?.('synth_tactile_metal',0);
            const hz=370+230*h;
            const ripples=Math.min(7,Math.max(3,Math.round(3+h*4)));
            if(hasReal) {
              play('tactile_latch',0,.25+.08*h,1.04+.26*h);
              play('tactile_metal',.006,.18+.06*h,1.02+.22*h);
            } else {
              play('beadslime_plink',0,.31+.08*h,1.02+.26*h);
              play('soap_clack',.004,.20+.07*h,1.04+.18*h);
            }
            tone(c,t,.21,hz*1.46,hz,.026+.008*h,x,'sine',.002,at.volume,.016);
            for(let i=1;i<=ripples;i++) {
              const dt=.026*i+.0055*i*i;
              const decay=Math.exp(-i*.34);
              const px=x+(i%2?1:-1)*i*34;
              const rRate=1.18+.18*h-i*.05;
              const clip=hasReal?(i%2?'tactile_micro':'tactile_metal'):(i%2?'beadslime_plink':'grain_beadslime');
              texture(c,clip,t+dt,px,(.18+.07*h)*decay,rRate,take+i,at.volume);
              tone(c,t+dt,.068,hz*(1.12+i*.06),hz*(1.05+i*.04),.011*decay,px,'sine',.002,at.volume,.014);
            }
            // Delicate magnetic re-seating ticks as the loop settles back to rest.
            const settleAt=.17+ripples*.028;
            texture(c,hasReal?'tactile_micro':'bari_micro',t+settleAt,x-28,.12*(.6+.4*h),1.22,take+9,at.volume);
            texture(c,hasReal?'tactile_latch':'soap_clack',t+settleAt+.042,x+24,.09*(.6+.4*h),1.32,take+10,at.volume);
            break;
          }
          case 'loopRoll':
            if(!at.polished) {
              play('beadslime_plink',0,.26,.86+.25*h);play('soap_clack',.013,.16,.92);break;
            }
            if(L.audio.materialTake?.('synth_tactile_micro',0)) {
              play('tactile_micro',0,.13+.10*h,.86+.34*h+(take%4)*.025);
              play('beadslime_plink',.006,.09+.06*h,.84+.26*h);
              if(h>.42) play('tactile_metal',.011,.09*h,1.08+.2*h);
            } else {
              play('beadslime_plink',0,.17+.13*h,.82+.32*h+(take%4)*.025);
              play('soap_clack',.010,.11+.09*h,.88+.24*h);
            }
            break;
          case 'unlinkBeads': {
            const n=Math.min(9,2+Math.ceil(at.amount*18));
            const scale=at.polished?.66:1;
            for(let i=0;i<n;i++) texture(c,'grain_beadslime',t+.011*i+.002*i*i,
              x+(i%2?1:-1)*i*29,(.43*scale)/(1+i*.16),1.23-.055*i,take+i,at.volume);
            if(at.polished && L.audio.materialTake?.('synth_tactile_metal',0)) {
              play('tactile_metal',0,.25,1.08);
              play('tactile_metal',.032,.18,.94);
              play('tactile_micro',.014,.15,1.25);
            } else {
              play('soap_crumble',.017,.33*scale,.93);
            }
            break;
          }
          case 'beadSettle': {
            const s=.35+.65*h;
            if(L.audio.materialTake?.('synth_tactile_metal',0)) {
              play('tactile_metal',0,.16*s,1.06+.32*h+(take%3)*.04);
              play('tactile_micro',.003,.12*s,1.12+.24*h);
            } else {
              play('beadslime_plink',0,.15*s,1.02+.34*h+(take%3)*.04);
              play('soap_clack',.004,.11*s,1.12+.24*h);
            }
            break;
          }
          case 'repelBeads':
            play('bari_air',0,.12+.14*h,.73+.46*h);
            play('bubble_pop',.005,.29+.15*h,.78+.31*h);break;
          case 'beadImpact':
            play('beadslime_plink',0,.21+.26*h,.91+h*.41);
            play('soap_clack',.003,.15+.18*h,1.07);break;
          case 'clickBead':
            play('beadslime_plink',0,.43,1.06-.28*h);
            play('soap_clack',.004,.31,.88+.05*(take%5));
            tone(c,t,.076,1180-320*h,1050-320*h,.035,x,'sine',.002,at.volume);break;
          case 'releaseBeads':
            for(let i=0;i<Math.min(6,2+Math.ceil(h*5));i++) {
              texture(c,'grain_beadslime',t+.012*i+.005*i*i,x+(i%2?1:-1)*i*33,
                .47/(1+.22*i),.88+.06*i,take+i,at.volume);
            }
            play('soap_crumble',.018,.31,1.26);break;
          case 'balloon': {
            // Keep individual attacks audible when one swipe crosses several balloons.
            const start=Math.min(t+.084,Math.max(t,balloonNext));
            balloonNext=start+.021;
            const size=at.amount;
            const rate=.66+.56*size;
            const [clip,gain,hz,decay,bend]=balloonColors[at.hue] || balloonColors[349];
            const volume=at.volume;
            texture(c,'bubble_cut',start,x,.46,rate,take,volume);
            texture(c,'bari_break',start+.004,x,.17,rate*1.17,take,volume);
            texture(c,clip,start+.012,x,gain,.76+.48*size,take,volume);
            // A shorter, higher pop for smaller balloons. The color note stays in tune.
            const swipe=at.adaptive?(at.sweep||0):0;
            const duration=decay*(1.2-.4*size)*(1-.43*swipe);
            tone(c,start+.009,duration,hz*bend,hz,.096,x,'sine',.003,volume,.029);
            break;
          }
          case 'fissure': {
            if(!at.polished) {
              play('kohaku_crust',0,.39,1.18+.2*h);play('bari_shell',.024,.33,1.24);
              play('chalk_snap',.062,.17,1.08);break;
            }
            const size=at.hue||1;
            const sizePitch=1.14-.14*size;
            if(t-iceFissureLast<.095) iceFissureBurst=Math.min(6,iceFissureBurst+1);
            else iceFissureBurst=0;
            iceFissureLast=t;
            const damp=1/Math.sqrt(1+.24*iceFissureBurst);
            const jitter=((take%5)-2)*.024;
            const rate=(1.08+.24*h)*sizePitch+jitter;
            if(L.audio.materialTake?.('synth_tactile_ice',0)) {
              play('tactile_ice',0,.50*damp,rate*1.12);
              play('tactile_crystal',.008,.24*damp,1.04*sizePitch+.18*h+jitter);
              play('bari_shell',.022-.006*h,.20*damp,1.20*sizePitch+.12*h);
              if(h<.5) play('tactile_clink',.030,.15*damp,1.28*sizePitch);
            } else {
              play('kohaku_crust',0,.44*damp,rate);
              play('bari_shell',.018-.006*h,.36*damp,1.18*sizePitch+.14*h+jitter);
              play('chalk_snap',.052-.016*h,.19*damp,1.05*sizePitch+.12*h);
            }
            const ping=(2650+750*h)*sizePitch*(1+jitter);
            tone(c,t,.042,ping*1.04,ping*.94,.018*damp,x,'sine',.001,at.volume,.018);
            break;
          }
          case 'iceCreak': {
            const size=at.hue||1, sizePitch=1.12-.12*size;
            if(L.audio.materialTake?.('synth_tactile_crystal',0)) {
              play('tactile_crystal',0,(.15+.11*h),(1.08+.30*h)*sizePitch);
              play('tactile_ice',.010,(.18+.12*h),(1.18+.26*h)*sizePitch);
            } else {
              play('bari_micro',0,(.18+.12*h),(.96+.36*h)*sizePitch);
              play('bari_shell',.012,(.16+.11*h),(1.22+.24*h)*sizePitch);
            }
            const hz=(2350+1100*h)*sizePitch;
            tone(c,t,.028,hz,hz*1.08,.013+.009*h,x,'sine',.001,at.volume,.014);
            break;
          }
          case 'thaw': {
            if(!at.polished) {
              play('kohaku_cut',0,.53,.78);play('bari_shell',.022,.36,.8);
              play('bari_air',.084,.29,.9);play('sponge_drip',.13,.34,.91);break;
            }
            const size=at.hue||1, sizePitch=1.15-.15*size;
            const inBurst=t<iceThawNext+.12;
            iceThawBurst=inBurst?Math.min(7,iceThawBurst+1):0;
            // Micro-stagger rapid swipes so each broken sheet stays distinct and ear-friendly.
            const start=Math.min(t+.082,Math.max(t,iceThawNext));
            iceThawNext=start+.026;
            const damp=1/Math.sqrt(1+.30*iceThawBurst);
            const climb=1+Math.min(4,iceThawBurst)*.032+((take%3)-1)*.02;
            const baseRate=(.84+.18*h)*sizePitch*climb;
            const volume=at.volume;
            if(L.audio.materialTake?.('synth_tactile_ice',0)) {
              texture(c,'tactile_ice',start,x,.64*damp,baseRate,take,volume);
              texture(c,'tactile_crystal',start+.009,x,.31*damp,baseRate*1.08,take+1,volume);
              texture(c,'kohaku_cut',start+.016,x,.26*damp,baseRate*.92,take,volume);
              texture(c,'bari_air',start+.068,x,.28*damp,.90+.12*h,take,volume);
              texture(c,'tactile_drop',start+.096,x,.46*damp,(.92+.18*h)*sizePitch,take+2,volume);
            } else {
              texture(c,'kohaku_cut',start,x,.62*damp,baseRate,take,volume);
              texture(c,'bari_shell',start+.016,x,.43*damp,baseRate*1.06,take+1,volume);
              texture(c,'bari_air',start+.072,x,.33*damp,.88+.12*h,take,volume);
              texture(c,'sponge_drip',start+.108,x,.40*damp,(.86+.16*h)*sizePitch,take+2,volume);
            }
            const glassHz=(2200+650*h)*sizePitch*climb;
            tone(c,start,.062,glassHz*1.06,glassHz*.92,.020*damp,x,'sine',.001,volume,.022);
            break;
          }
          case 'iceSettle': {
            const size=at.hue||1, sizePitch=1.12-.12*size;
            if(L.audio.materialTake?.('synth_tactile_clink',0)) {
              play('tactile_clink',0,.24,1.16*sizePitch);
              play('tactile_drop',.024,.30,.98+.18*h);
            } else {
              play('bari_micro',0,.20,1.22*sizePitch);
              play('sponge_drip',.022,.23,.96+.16*h);
            }
            const tinkle=(3150+450*h)*sizePitch;
            tone(c,t,.042,tinkle,tinkle*.96,.012,x,'sine',.001,at.volume,.018);
            break;
          }
          case 'water': {
            if(!at.polished) {
              play('sponge_drip',0,.46,.74+.28*h);play('bari_air',.025,.26,1.08);break;
            }
            if(L.audio.materialTake?.('synth_tactile_drop',0)) {
              play('tactile_drop',0,.56,.82+.28*h+((take%3)-1)*.03);
              play('bari_air',.020,.26,1.02+.12*h);
              if(at.sweep>0) play('tactile_clink',.012,.16,1.24);
            } else {
              play('sponge_drip',0,.49,.76+.28*h+((take%3)-1)*.03);
              play('bari_air',.022,.28,1.02+.12*h);
              tone(c,t+.008,.075,380+110*h,610+160*h,.021,x,'sine',.004,at.volume,.055);
            }
            break;
          }
          case 'collapse':
            for(let i=0;i<5;i++) {
              texture(c,'grain_sand',t+i*.046,x+(i-2)*35,.62+.21*h,1.06-.08*i,take+i,at.volume);
            }
            play('sand_settle',.092,.72,.72);play('bari_snow',.16,.26,.74);break;
          case 'brush':
            play('sand_settle',0,.51,.82+.34*h);play('chalk_dust',.03,.43,.93);break;
          case 'slice':
            play('sand_cut',0,.34,.76+.46*h);play('bari_snow',.008,.24,.84+.26*h);
            play('sand_settle',.058,.34,.93);break;
          case 'compact':
            play('bari_soft',0,.32,.76);play('sand_settle',.038,.56,.72);
            play('soap_clack',.086,.24,.68);break;
          case 'pop':
            play('bubble_cut',0,.59,.87+.22*h+(take%5)*.036);
            play('bubble_pop',.009,.32,1.16);break;
          case 'refill':
            play('sponge_press',0,.48,.88);play('bari_air',.07,.32,1.05);
            play('bubble_pop',.18,.29,1.24);break;
          case 'rub':
            play('bari_soft',0,.18,.77+.22*h);play('sponge_press',.012,.23,.85);break;
          case 'stretch':
            play('beadslime_stretch',0,.25,.76+.24*h);play('jelly_blip',.03,.16,.72);break;
          case 'crystal':
            play('kohaku_crust',0,.44+.14*h,.94+.24*h);play('kohaku_cut',.014,.57-.1*h,.88+.14*h);
            play('bari_shell',.053,.29,1.22);break;
          case 'jelly':
            play('kohaku_inner',0,.6,.84);play('jelly_blip',.047,.26,.79);break;
          case 'wobble':
            play('jelly_blip',0,.49,1.08-.26*h);play('bari_air',.064,.22,.96-.15*h);break;
          case 'knead':
            play('bari_soft',0,.35,.74);play('sponge_press',.017,.4,.84);break;
          case 'restore':
            play('sponge_drip',0,.38,1.14-.32*h);play('bari_soft',.028,.23,1.11-.2*h);break;
          case 'pack':
            play('soap_cut',0,.32,.72);play('soap_clack',.073,.48,.78);break;
          case 'scatter':
            play('soap_crumble',0,.7,.82);play('bari_snow',.025,.33,1.12);
            play('chalk_dust',.064,.52,.91);break;
        }
        return;
      }
      case 'tray_powder': {
        // A short brittle onset gives way to a dry, fine tail. Bound dense swipes.
        const n=Math.min(3,at.count),v=at.velocity;
        const gain=(.85+.15*Math.min(1,at.count/6))/Math.sqrt(n);
        take++;
        for(let i=0;i<n;i++) {
          const pos=x+(i-(n-1)/2)*44;
          const when=t+i*(.023-.012*v);
          texture(c,'grain_soap',when,pos,.41*gain,1.05+.33*v+i*.06,take+i,at.volume);
          texture(c,'bari_micro',when+.004,pos,.24*gain,1.23+.21*v+i*.08,take+i,at.volume);
        }
        texture(c,'soap_crumble',t+.015,x,.37,1.12+.35*v,take,at.volume);
        texture(c,'chalk_dust',t+.038,x,.51,1.04+.25*v,take,at.volume);
        return;
      }
      case 'tray_release': {
        // The exposed core returns when the finger actually lifts.
        const h=at.held;
        texture(c,'bari_air',t+.018,x,.14+.11*h,1.12-.23*h,Math.floor(take/2),at.volume);
        texture(c,'bari_soft',t+.041,x,.10+.08*h,1.21-.13*h,take,at.volume);
        return;
      }
      case 'tray_land': {
        const wax=at.material==='wax';
        texture(c,wax?'bari_shell':'soap_clack',t,at.x,wax ? .19 : .14,
          wax?1.32:1.08,take,at.volume);
        return;
      }
      case 'giant_contact': {
        const m = at.material === 'squeeze' ? 'wax' : at.material;
        const speed = .89 + Math.random() * .15;
        if (at.tray) {
          // Several cells can be crossed in a single pointer event.
          const gap = t - lastTray;
          if (m === 'soap' && gap < .025) return;
          lastTray = t;
          take++;
          const weight = Math.min(1, .45 + gap * 4);
          if (at.detail && L.audio.materialTake?.('synth_bari_shell',0)) {
            if (m==='soap') {
              const cuts=at.cuts || [x], n=Math.min(3,cuts.length);
              const v=at.adaptive ? at.velocity : 0;
              const spacing=at.adaptive ? .032-.019*v : .021;
              const rate=at.adaptive ? .79+.36*v : speed;
              for(let i=0;i<n;i++) {
                const pos=cuts[Math.round(i*(cuts.length-1)/Math.max(1,n-1))];
                const gain=weight/Math.sqrt(n);
                texture(c,'bari_snow',t+i*spacing,pos,(at.adaptive ? .48-.16*v : .42)*gain,rate+i*.04,take+i);
                texture(c,'bari_micro',t+.009+i*spacing,pos,(at.adaptive ? .14+.16*v : .21)*gain,1.07+i*.06);
              }
              texture(c,'soap_cut',t,x,.22*weight,rate);
              texture(c,'soap_crumble',t+.064,cuts[cuts.length-1],.18*weight,rate);
            } else if (!at.broken) {
              texture(c,'bari_soft',t,x,.24,.84);
              texture(c,'bari_snap',t+.016,x,.38,1.07);
              texture(c,'bari_shell',t+.029,x,.23,1.21);
              tone(c,t,.076,270,142,.06,x);
            } else {
              texture(c,'bari_shell',t,x,.54,speed);
              texture(c,'bari_break',t+.009,x,.34,speed);
              texture(c,'bari_shell',t+.044,x+Math.max(-95,Math.min(95,(at.offset||0)*2)),.33,1.16,take+1);
              texture(c,'wax_cut',t+.018,x,.22,speed);
              texture(c,'bari_soft',t+.094,x,at.adaptive ? .12 : .22,.89);
              tone(c,t,.13,300,108,.08,x);
            }
            return;
          }
          if (L.audio.materialTake?.('synth_bari_micro', 0)) {
            if (m === 'soap') {
              const cuts = at.cuts || [x], count = Math.min(3, cuts.length);
              for (let i=0; i<count; i++) {
                const pos = cuts[Math.round(i*(cuts.length-1)/Math.max(1,count-1))];
                texture(c,'bari_micro',t+i*.018,pos,.48*weight/Math.sqrt(count),speed+i*.046);
              }
              texture(c,'soap_cut',t,x,.32*weight,speed);
              texture(c,'soap_crumble',t+.056,x+40,.21*weight,speed);
            } else if (!at.broken) {
              texture(c,'bari_snap',t,x,.48,1.06);
              texture(c,'bari_soft',t+.028,x,.22,.87);
              tone(c,t,.076,270,142,.065,x);
            } else {
              texture(c,'bari_break',t,x,.49,speed);
              texture(c,'wax_cut',t+.012,x,.34,speed);
              texture(c,'bari_soft',t+.082,x,.23,.94);
              tone(c,t,.13,300,108,.09,x);
            }
            return;
          }
          if (m === 'soap') {
            texture(c, 'soap_cut', t, x, .56 * weight, speed);
            texture(c, 'soap_crumble', t + .032, x + 54, .32 * weight, speed * .94);
            nz(c, t, .085, 840, 430, 1, .13 * weight, x);
          } else if (!at.broken) {
            texture(c, 'wax_snap', t, x, .46 * weight, speed * .77);
            tone(c, t, .08, 310, 145, .075 * weight, x);
          } else {
            texture(c, 'wax_cut', t, x, .63 * weight, speed);
            tone(c, t, .14, 335, 115, .12 * weight, x);
            texture(c, 'grain_wax', t + .069, x - 72, .36 * weight, speed * .71);
          }
          return;
        }
        take++;
        const pitch = [2300, 920, 410][at.layer] * speed;
        if (at.broken) {
          texture(c, m + (m === 'chalk' ? '_snap' : '_cut'), t, x, .36, speed);
          texture(c, 'grain_' + m, t + .074, x + 70, .29, speed * .83);
        }
        const tail = at.broken ? 0.22 : 0.085;
        nz(c, t, tail, pitch, pitch * 0.35, 1.35, at.broken ? 0.14 : 0.12, x);
        tone(c, t + 0.008, tail, 220 - at.layer * 45, 70, 0.13, x);
        if (at.broken) {
          // Two lighter pieces land in succession around the original contact.
          nz(c, t + 0.048, 0.06, pitch * 1.4, pitch * 0.65, 2, 0.095, x - 90);
          nz(c, t + 0.105, 0.08, pitch * 0.95, pitch * 0.4, 2, 0.07, x + 90);
          if (at.layer === 2) tone(c, t + 0.035, 0.42, 124, 49, 0.22, x);
        }
        return;
      }
      case 'iai_draw': {
        // Crisp steel unsheathe whisper -> silence beat
        nz(c, t, 0.055, 2900, 5600, 3.2, 0.14, x, 0.002);
        tone(c, t, 0.085, 3100, 2850, 0.045, x, 'triangle', 0.002);
        duck(at.still ?? 0.115, 0.22);
        return;
      }
      case 'iai_open': {
        // Subtle sword wind behind the material cross-section blooms
        const big = at.wide ? 1 : 0;
        nz(c, t, 0.14 + big * 0.05, 1100, 3600, 1.3, 0.18, x, 0.006);
        tone(c, t, 0.09, 165, 62, 0.16, x, 'sine', 0.004);
        return;
      }
      case 'iai_slide': {
        // Delicate tactile slip as freshly severed halves glide apart to show their cross-section
        nz(c, t, 0.085, 1600, 3400, 2.2, 0.09, x, 0.008);
        tone(c, t, 0.06, 520, 340, 0.04, x, 'triangle', 0.004);
        return;
      }
      case 'boss_crack': {
        // Dramatic core-stage crack sound at 66% / 33% boss core HP
        const stage = at.stage || 1;
        tone(c, t, 0.24, 150 + stage * 35, 58, 0.32, x, 'sine', 0.003);
        nz(c, t, 0.16, 1800 + stage * 500, 620, 1.4, 0.22, x, 0.002);
        tone(c, t + 0.02, 0.28, 440 * (stage === 2 ? 1.5 : 1.25), 420 * (stage === 2 ? 1.5 : 1.25), 0.06, x, 'triangle', 0.005);
        return;
      }
      case 'billiard': {
        // Pitch-climbing crisp billiard ricochet impact
        const gen = Math.min(PENT.length - 1, Math.max(0, (at.gen || 1) - 1));
        const semi = PENT[gen];
        const mul = 2 ** (semi / 12);
        tone(c, t, 0.11, 210 * mul, 95 * mul, 0.28, x, 'sine', 0.002);
        tone(c, t + 0.004, 0.09, 660 * mul, 520 * mul, 0.08, x, 'triangle', 0.002);
        nz(c, t, 0.045, 1100 * Math.min(2, mul), 550, 1.2, 0.18, x, 0.001);
        return;
      }
      case 'gravity_suck': {
        // Ethereal swirling inward pulse for Caster
        const k = Math.max(0, Math.min(1, at.k ?? 0.5));
        tone(c, t, 0.18, 280 + k * 240, 420 + k * 340, 0.055, x, 'sine', 0.02);
        nz(c, t, 0.16, 900 + k * 900, 1800 + k * 1400, 2.4, 0.07, x, 0.03);
        return;
      }
      case 'gravity_burst': {
        // Brief vacuum hush then shimmering harmonic burst
        const k = Math.max(0.2, Math.min(1, at.k ?? 0.7));
        tone(c, t, 0.36, 155, 44, 0.42 * (0.7 + k * 0.3), x, 'sine', 0.003);
        nz(c, t + 0.01, 0.32, 2200, 560, 0.95, 0.28, x, 0.004);
        for (const [dt, f] of [[0.01, 523.25], [0.045, 659.25], [0.08, 783.99], [0.115, 1046.5]]) {
          tone(c, t + dt, 0.48, f, f * 0.99, 0.048, x + (dt - 0.06) * 2400, 'triangle', 0.008);
        }
        return;
      }
      case 'boss_layer': {
        // Satisfying resonant shell-peel chord when a boss ring fully shatters
        const layer = at.layer ?? 0;
        const base = layer === 0 ? 392 : 523.25;
        tone(c, t, 0.35, 135, 48, 0.38, x, 'sine', 0.004);
        nz(c, t, 0.28, 1800, 420, 0.9, 0.24, x, 0.004);
        for (const [dt, r] of [[0, 1], [0.05, 1.25], [0.10, 1.5]]) {
          tone(c, t + dt, 0.55, base * r, base * r * 1.005, 0.065, 360 + (dt - 0.05) * 3200, 'triangle', 0.008);
        }
        return;
      }
      case 'finale': {
        // Giant boss liberation: deep warm swell + wide stereo sparkling cascade
        tone(c, t, 0.65, 130, 38, 0.48, 360, 'sine', 0.006);
        nz(c, t, 1.15, 2200, 340, 0.65, 0.26, 360, 0.04);
        const notes = [261.63, 329.63, 392.00, 493.88, 523.25, 659.25, 783.99];
        notes.forEach((f, i) => {
          const px = 120 + (i / (notes.length - 1)) * 480;
          tone(c, t + 0.06 + i * 0.055, 1.65, f, f, 0.052, px, i % 2 ? 'triangle' : 'sine', 0.015);
        });
        return;
      }
      case 'levelup_ready': {
        // Short anticipatory growth cue used in the listening comparison
        for (const [dt, f, px] of [[0, 587.33, 240], [0.055, 739.99, 360], [0.11, 880, 480]]) {
          tone(c, t + dt, 0.36, f, f, 0.068, px, 'triangle', 0.005);
        }
        return;
      }
      case 'levelup': {
        // Uplifting stereo evolution chord
        const chord = [[0, 523.25, 210], [0.055, 659.25, 300], [0.11, 783.99, 420], [0.17, 1046.5, 510], [0.24, 1318.5, 360]];
        for (const [dt, f, px] of chord) tone(c, t + dt, 0.68, f, f, 0.066, px, 'triangle', 0.006);
        nz(c, t, 0.45, 2600, 5400, 1.4, 0.05, 360, 0.14);
        return;
      }
      default:
        return origSfx ? origSfx(kind, at, strong) : undefined;
    }
  };

  C.studioAudio = { duck, adaptShelf };
})(window.LAB);

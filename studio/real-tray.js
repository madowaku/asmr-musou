// BARI BARI artwork is clipped into adjoining pieces in the image's own coordinates.
(() => {
  const byId = id => document.getElementById(id);
  const tray = byId('real-tray'), surface = byId('real-surface'), ctx = surface.getContext('2d');
  const en = window.StudioLanguage.en;
  const label = (ja, english) => en ? english : ja;
  let toy=null;
  const art = {
    layers: {hint:label('端からつまんで剥がそう。速く引くとちぎれて丸まるよ','Pinch an edge to peel. Pull fast to tear curled wax flakes.')},
    honey: {hint:label('ゆっくり押すと蜜がにじみ、速くなぞると一気に潰れるよ','Press slowly to ooze honey, or swipe fast to burst across rooms.')},
    velcro: {hint:label('端からゆっくり剥がすと繊維音、速く引くとバリバリ。押して貼り直す','Peel slowly for fine fiber snaps, rip fast to roar. Press to re-stick.')},
    magnet: {hint:label('粒を集めて、好きな場所で指を離そう','Gather beads and release them anywhere.')},
    balloon: {hint:label('色で音色、大きさで高さが変わるよ','Pop balloons. Color sets the tone, size sets the pitch.')},
    ice: {hint:label('指でなぞって薄氷にひびを入れる','Trace a path to crack the ice.')},
    sand: {hint:label('端まで切ると崩れるよ。長押しで元通り','Cut all the way across. Hold to rebuild.')},
    wrap: {hint:label('なぞって潰す。しぼんだ粒を長押しで復活','Swipe to pop. Hold a flat bubble to refill.')},
    kohaku: {hint:label('琥珀糖をタップして殻を割る','Tap the candy to crack its shell.')},
    soap: { bounds: [109,120,1146,1148], hint: label('石鹸を指でなぞって削る','Trace across the soap to shave it.') },
    wax: { bounds: [78,67,1194,1213], hint: label('ロウを同じ場所で2回押すと割れます','Press a spot twice to snap the wax.') }
  };
  if (en) {
    for(const [id,name] of Object.entries({ice:'Ice',sand:'Sand',wrap:'Bubbles',balloon:'Balloons',layers:'Wax layers',honey:'Honey',velcro:'Velcro',magnet:'Beads'}))
      tray.querySelector('[data-real='+id+']').textContent=name;
    byId('real-open').textContent = 'Touch realistic materials';
    tray.querySelector('[data-real=kohaku]').textContent='Candy';
    byId('real-title').textContent = 'Realistic materials';
    surface.setAttribute('aria-label','Break material with your finger');
    tray.querySelector('[data-real=soap]').textContent = 'Soap';
    tray.querySelector('[data-real=wax]').textContent = 'Wax';
  }
  let kind = 'soap', pieces = [], image, frame = 0, pointer = null, previous;
  let crushing=false, lastCrush=-Infinity, hinted=false;
  const cache = new Map();
  const mixButtons=tray.querySelectorAll('[data-mix]');
  const polishRow=byId('tray-polish'), polishButtons=tray.querySelectorAll('[data-polish]');
  const speakerButton=tray.querySelector('[data-polish=speaker]');
  const available=!!window.FracturePCM && new URLSearchParams(location.search).get('sound')!=='A';
  const detail=available;
  let adaptive=available, polishMode='polished', polished=true, lastLanding=-Infinity, release=null, lastMove=0, velocity=0;
  function selectMix(next) {
    adaptive=next;
    release=null;
    mixButtons.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.mix==='touch')===adaptive)));
  }
  function updatePolishLabels() {
    const cur=tray.querySelector('[data-polish=current]');
    const pol=tray.querySelector('[data-polish=polished]');
    if (speakerButton) {
      speakerButton.hidden=kind!=='magnet';
      if (en) speakerButton.textContent='Phone speaker';
    }
    if (kind==='magnet') {
      if (cur) cur.textContent=label('現行版 (52f836b)','Current');
      if (pol) pol.textContent=label('繊細 (イヤホン)','Delicate');
    } else if (kind==='velcro') {
      if (cur) cur.textContent=label('簡易音 (比較用)','Basic synth');
      if (pol) pol.textContent=label('実録ブラッシュアップ','Real CC0 foley');
    } else {
      if (cur) cur.textContent=label('現行版 (52f836b)','Current (52f836b)');
      if (pol) pol.textContent=label('ブラッシュアップ版','Polished');
    }
    const active=(kind!=='magnet' && polishMode==='speaker')?'polished':polishMode;
    polishButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.polish===active)));
  }
  function selectPolish(mode) {
    polishMode=mode==='current' || mode==='speaker' ? mode : 'polished';
    polished=polishMode!=='current';
    updatePolishLabels();
    toy?.setPolish?.(polished);
    if (kind==='layers') {
      byId('real-hint').textContent=polished?art.layers.hint:label('左右どちらからでも、一枚ずつ剥がそう','Swipe either way to peel one layer.');
    } else if (kind==='honey') {
      byId('real-hint').textContent=polished?art.honey.hint:label('ゆっくり押し込んで、蜜をしぼろう','Press and hold to squeeze out honey.');
    }
    draw();
  }
  function syncAudioRows() {
    const hasPolish=['ice','magnet','layers','honey','velcro'].includes(kind);
    if (polishRow) polishRow.hidden=!hasPolish;
    byId('tray-audio').style.display=(!available || hasPolish)?'none':'';
    updatePolishLabels();
  }
  if (!available) byId('tray-audio').style.display='none';
  mixButtons.forEach(b=>{
    if (en) b.textContent=b.dataset.mix==='detail'?'Snow & shell':'Follow touch';
    b.onclick=()=>selectMix(b.dataset.mix==='touch');
  });
  if (en && polishRow) polishRow.setAttribute('aria-label','Feel comparison');
  polishButtons.forEach(b=>{
    b.onclick=()=>selectPolish(b.dataset.polish);
  });
  selectMix(detail);
  selectPolish('polished');
  // The same finger can revisit an exposed centre without breaking another cell.
  let core=null, gather=null, cake=null, candies=[];
  const hint=(ja,english)=>{byId('real-hint').textContent=label(ja,english);};
  function cue(action,x,amount=0,hue,sweep=0) {
    const current=pieces;
    const play=()=>{
      if(tray.open && current===pieces && !document.hidden)
        LAB.combat.sfx('tray_after',{action,x:x*720/640,amount,hue,sweep,adaptive,polished,speaker:kind==='magnet'&&polishMode==='speaker',volume:Number(byId('volume').value)/100});
    };
    if(LAB.audio.context?.state==='running') play();
    else LAB.audio.unlock().then(ok=>{if(ok) play();});
  }
  function pressCore(x,y,cell) {
    core={x,y,cell,start:performance.now(),dx:0,dy:0,travel:0,lastRub:-Infinity};
    cue(kind==='wax'?'knead':'jelly',x);
    draw();
  }
  function pressure(now) {
    if(!core) return 0;
    if(reduced.matches) return core.end===undefined?1:0;
    if(core.end===undefined) return Math.min(1,(now-core.start)/115);
    const t=(now-core.end)/350;
    return t>=1?0:core.depth*Math.cos(t*9)*Math.exp(-4*t);
  }
  function drawCore(now) {
    if(!core) return false;
    const d=pressure(now);
    if(core.end!==undefined && (reduced.matches || now-core.end>=350)) {core=null;return false;}
    if(kind==='wax') {
      ctx.save();ctx.clip(core.cell.shape);
      ctx.translate(core.x+core.dx*d,core.y+core.dy*d);ctx.scale(1+.18*d,1-.26*d);
      const g=ctx.createRadialGradient(0,0,1,0,0,56);
      g.addColorStop(0,'#9e5125aa');g.addColorStop(.63,'#d8814244');
      g.addColorStop(.8,'#fff5c8bb');g.addColorStop(1,'#ffdda000');
      ctx.globalAlpha=Math.min(1,Math.abs(d));ctx.fillStyle=g;ctx.fillRect(-56,-56,112,112);ctx.restore();
    }
    return !reduced.matches && (core.end!==undefined || now-core.start<120);
  }
  function makeCandy() {
    const hues=[352,37,172,203,326,19,42,163,265];
    return hues.map((h,i)=>{
      const x=127+i%3*193,y=126+Math.floor(i/3)*194;
      const points=Array.from({length:8},(_,j)=>{
        const a=(j+.5)*Math.PI/4+i*.073,r=79+Math.sin(i*12+j*7)*10;
        return [x+Math.cos(a)*r,y+Math.sin(a)*r];
      });
      const shape=new Path2D();
      points.forEach(([u,v],j)=>j?shape.lineTo(u,v):shape.moveTo(u,v));shape.closePath();
      return {h,x,y,points,shape};
    });
  }
  function drawCandy(now) {
    let moving=drawCore(now);
    for(const c of candies) {
      const {x,y,h,shape,points}=c;
      const opened=c.at!==undefined;
      const d=core?.cell===c?pressure(now):0;
      ctx.save();
      ctx.fillStyle='#95523232';ctx.beginPath();ctx.ellipse(x,y+63,77,19,0,0,Math.PI*2);ctx.fill();
      ctx.translate(x+(core?.dx||0)*d,y+(18+(core?.dy||0))*d);ctx.scale(1+.24*d,1-.35*d);ctx.translate(-x,-y);
      const g=ctx.createRadialGradient(x-24,y-34,6,x,y,89);
      g.addColorStop(0,'hsl('+h+' 100% 92%)');g.addColorStop(.56,'hsl('+h+' 83% 67%)');
      g.addColorStop(.87,'hsl('+h+' 78% 48%)');g.addColorStop(1,'hsl('+h+' 94% 79%)');
      ctx.fillStyle=g;ctx.shadowColor='#76332444';ctx.shadowBlur=12;ctx.shadowOffsetY=9;
      if(opened) {ctx.beginPath();ctx.ellipse(x,y,69,65,0,0,Math.PI*2);ctx.fill();}
      else ctx.fill(shape);
      ctx.shadowColor='transparent';
      if(!opened) {
        ctx.save();ctx.clip(shape);
        for(let j=0;j<8;j++) {
          ctx.beginPath();ctx.moveTo(...points[j]);ctx.lineTo(...points[(j+1)%8]);ctx.lineTo(x+8,y-9);
          ctx.fillStyle=['#ffffff55','#ffffff22','#7c274014','#ffffff77'][j%4];ctx.fill();
        }
        for(let j=0;j<110;j++) {
          ctx.fillStyle=j%3?'#ffffff91':'#fff7df';ctx.fillRect(x+Math.sin(j*51+h)*76,y+Math.cos(j*17)*76,2+j%3,2);
        }
        ctx.strokeStyle='#fffcf1b5';ctx.lineWidth=10;ctx.stroke(shape);ctx.restore();
      }
      ctx.fillStyle='#ffffffaa';ctx.beginPath();ctx.ellipse(x-26,y-32,19,8,-.57,0,Math.PI*2);ctx.fill();
      ctx.restore();
      if(!opened || reduced.matches) continue;
      const t=(now-c.at)/480;
      if(t>=1) continue;
      moving=true;ctx.save();ctx.globalAlpha=1-t;
      for(const [u,v] of points) {
        ctx.fillStyle='hsl('+h+' 95% 85%)';ctx.beginPath();
        const a=u+(u-c.hitX)*t*.67,b=v+(v-c.hitY)*t*.42-55*t+148*t*t;
        ctx.moveTo(a,b);ctx.lineTo(a+15,b+3);ctx.lineTo(a-6,b+17);ctx.fill();
      }
      ctx.restore();
    }
    if(moving) frame=requestAnimationFrame(draw);
  }
  function candyTouch(x,y) {
    const c=candies.find(c=>c.at===undefined?ctx.isPointInPath(c.shape,x,y):((x-c.x)/69)**2+((y-c.y)/65)**2<=1);
    if(!c) return;
    if(c.at!==undefined) {pressCore(x,y,c);return;}
    c.at=performance.now();c.hitX=x;c.hitY=y;
    cue('crystal',x,Math.min(1,Math.hypot(x-c.x,y-c.y)/74));
    hint('ゼリーを押して横に引っ張ってみよう','Press the jelly and pull sideways.');
    draw();
  }
  function pileTouch(x,y) {
    if(cake && Math.hypot(x-cake.x,y-676)<65) {
      for(const q of cake.dust) {q.crushed=performance.now();q.drift=0;q.from=cake.x;q.packed=false;}
      cue('scatter',x);cake=null;
      hint('粉を長押しすると、また固まるよ','Hold the powder to pack it again.');
      draw();return true;
    }
    const dust=pieces.flatMap(p=>p.chips||[]).filter(q=>q.crushed!==undefined);
    if(cake || !dust.length || !dust.some(q=>Math.hypot(x-q.restX,y-q.restY)<52)) return false;
    gather={x:Math.max(58,Math.min(582,x)),start:performance.now(),dust};
    draw();return false;
  }
  function drawPile(now) {
    if(gather && now-gather.start>=480) {
      cake=gather;gather=null;for(const q of cake.dust) q.packed=true;cue('pack',cake.x);
      hint('固まった石鹸をタップして崩す','Tap the packed soap to crumble it.');
    }
    const pile=cake||gather;
    if(!pile) return false;
    const t=cake?1:Math.min(1,(now-pile.start)/480);
    ctx.save();ctx.translate(pile.x,676);
    ctx.strokeStyle='#fff9ea';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,48,-Math.PI/2,Math.PI*(2*t-.5));ctx.stroke();
    if(cake) {
      const g=ctx.createRadialGradient(-14,-17,1,0,0,45);
      g.addColorStop(0,'#fff1e6');g.addColorStop(.6,'#ffa9bf');g.addColorStop(1,'#d86985');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,42,0,Math.PI*2);ctx.fill();
      for(let i=0;i<85;i++) {
        ctx.fillStyle=i%2?'#ffedefaa':'#da607766';
        ctx.fillRect(Math.cos(i*8)*Math.sqrt(i)*4,Math.sin(i*8)*Math.sqrt(i)*4,3,3);
      }
    }
    ctx.restore();return !!gather;
  }

  let magnetMode='gather';
  const magnetHints={
    gather:art.magnet.hint,
    chain:label('始点に戻って離すと輪に、途中で離すとジャラッ','Return to the start to make a loop, or lift to scatter.'),
    craft:label('なぞって幾何学模様に吸着・短ドラッグで列ごと合体・端を長押し引きかタップで1粒ずつ外す','Trace geometric patterns, short-drag to snap pieces, or tap / hold-pull an edge to pop beads one by one.'),
    repel:label('タップで弾く。素早くなぞると強く反発','Tap to repel. Swipe faster for a stronger push.')
  };
  function loopHint(closed) {
    const text=closed?label('長押しで伸ばす・ドラッグで移動・タップでほどく','Hold to stretch, drag to move, tap to scatter.'):magnetHints.chain;
    byId('real-hint').textContent=text;
    surface.setAttribute('aria-label',text);
  }
  function setMagnetMode(mode) {
    magnetMode=mode;
    toy.setMode(mode);
    byId('magnet-tools').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.magnet===mode)));
    byId('real-hint').textContent=magnetHints[mode];
    surface.setAttribute('aria-label',magnetHints[mode]);
    draw();
  }
  if(en) byId('magnet-tools').setAttribute('aria-label','Magnet play');
  tray.querySelectorAll('[data-magnet]').forEach(b=>{
    if(en) b.textContent={gather:'Gather',chain:'Chain',craft:'Pattern',repel:'Repel'}[b.dataset.magnet];
    b.onclick=()=>{if(kind==='magnet' && pointer===null && magnetMode!==b.dataset.magnet) setMagnetMode(b.dataset.magnet);};
  });
  function reset(next) {
    byId('magnet-tools').hidden=next!=='magnet';
    core=gather=cake=null;
    candies=next==='kohaku'?makeCandy():[];
    kind = next;
    // Keep the pile below the cuttable surface, even on a small screen.
    surface.height=kind==='soap'?740:640;
    crushing=hinted=false;
    lastCrush=-Infinity;
    surface.setAttribute('aria-label',kind==='soap'
      ? label('石鹸を削り、下の破片をなぞって粉にする','Shave soap, then rub the fallen chips into powder')
      : label('ロウを同じ場所で2回押す','Press the same spot twice to break the wax'));
    pointer = null; release=null;
    pieces = [];
    lastLanding=-Infinity;
    toy=['ice','sand','wrap','balloon','layers','honey','velcro','magnet'].includes(kind)?window.makeTrayToy(kind,ctx,cue,hint,reduced,loopHint,polished):null;
    syncAudioRows();
    tray.querySelectorAll('[data-real]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.real===kind)));
    byId('real-hint').textContent=!polished&&kind==='layers'?label('左右どちらからでも、一枚ずつ剥がそう','Swipe either way to peel one layer.')
      :!polished&&kind==='honey'?label('ゆっくり押し込んで、蜜をしぼろう','Press and hold to squeeze out honey.')
      :art[kind].hint;
    if(toy) {
      image=null;
      if(kind==='magnet') {setMagnetMode(magnetMode);return;}
      surface.setAttribute('aria-label',art[kind].hint);
      draw();return;
    }
    const cols = kind === 'soap' ? 8 : 5, rows = kind === 'soap' ? 4 : 5;
    const grid = Array.from({length:rows+1}, (_,j) => Array.from({length:cols+1}, (_,i) => ({
      x: 40 + (i + (i && i < cols ? Math.sin(i*5+j*7)*0.19 : 0))*560/cols,
      y: 40 + (j + (j && j < rows ? Math.cos(i*9+j*4)*0.21 : 0))*560/rows
    })));
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
      const corners = [grid[j][i], grid[j][i+1], grid[j+1][i+1], grid[j+1][i]];
      const shape = new Path2D();
      shape.moveTo(corners[0].x,corners[0].y);
      // Both neighbours derive the same chipped edge from their shared endpoints.
      corners.forEach(({x,y},k)=>{
        const v=corners[(k+1)%4], mx=(x+v.x)/2, my=(y+v.y)/2;
        const rough=kind==='wax'?14:5;
        if(mx>40 && mx<600 && my>40 && my<600)
          shape.lineTo(mx+rough*Math.sin(my*1.7),my+rough*Math.cos(mx*2.3));
        shape.lineTo(v.x,v.y);
      });
      shape.closePath();
      pieces.push({shape,corners, x:(corners[0].x+corners[2].x)/2, y:(corners[0].y+corners[2].y)/2, hits:0, at:null});
    }
    if(kind==='kohaku') {
      surface.setAttribute('aria-label',art.kohaku.hint);
      image=null;draw();return;
    }
    if (!cache.has(kind)) {
      const img = new Image();
      img.onload = draw;
      img.onerror = () => { if (image === img) byId('real-hint').textContent = label('素材を読み込めませんでした','Could not load the material.'); };
      img.src = 'studio/art/real/'+kind+'.webp';
      cache.set(kind,img);
    }
    image = cache.get(kind);
    draw();
  }
  // Retain the source pixels on each flake. Wax splits radially, soap into small blocks.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function split(p) {
    const chips = [], wax = kind==='wax';
    const count = wax ? 5 : 12;
    for (let i=0;i<count;i++) {
      const path = new Path2D();
      let x,y;
      if (wax) {
        const a=i*Math.PI*2/count+.21,b=(i+1)*Math.PI*2/count+.21;
        path.moveTo(p.cx,p.cy);
        path.lineTo(p.cx+400*Math.cos(a),p.cy+400*Math.sin(a));
        path.lineTo(p.cx+400*Math.cos(b),p.cy+400*Math.sin(b));path.closePath();
        x=p.cx+38*Math.cos((a+b)/2);y=p.cy+38*Math.sin((a+b)/2);
      } else {
        x=p.x+(i%3-1)*34;y=p.y+(Math.floor(i/3)-1.5)*48;
        path.rect(x-17,y-24,34,48);
      }
      const drift=wax ? p.crackOffset*.92 : p.direction*velocity*130;
      const vx=(x-p.cx)*1.4+Math.sin(i*19+p.x)*88+drift;
      const vy=60+Math.abs(Math.sin(i*7+p.y))*125+(wax?0:velocity*74);
      const floor=wax ? 590+Math.sin(i*13+p.x)*18 : 673+Math.sin(i*13+p.x+p.y)*24;
      const land=(vy+Math.sqrt(vy*vy+3600*Math.max(0,floor-y)))/1800;
      chips.push({path,x,y,vx,vy,land,spin:Math.sin(i*31+p.cy)*4,delay:i*.006});
    }
    return chips;
  }
  // Powder stays until the tray is reset. Every chip owns just one burst.
  function powder(q,now) {
    if(q.packed) return false;
    const t=reduced.matches?1:Math.min(1,(now-q.crushed)/330);
    const pull=gather && !reduced.matches ? Math.min(1,(now-gather.start)/480)**2 : 0;
    const origin=q.from===undefined?0:1-t;
    const baseX=q.restX+((q.from??q.restX)-q.restX)*origin+((gather?.x??q.restX)-q.restX)*pull;
    const spread=1-(1-t)**3;
    for(let i=0;i<10;i++) {
      const seed=q.x*3+q.y+i*23;
      const x=baseX+spread*(Math.sin(seed)*24+q.drift);
      const y=q.restY+spread*(Math.cos(seed*1.7)*11+9)-Math.sin(t*Math.PI)*(8+i*1.8);
      const r=(i%4+2)*(.95-.36*t);
      ctx.fillStyle=['#c67482','#fff3ec','#f996ae','#ffd4dc'][i%4];
      ctx.fillRect(x-r,y-r,r*2,r*1.5);
    }
    return t<1;
  }
  function crush(x,y,hits) {
    for(const p of pieces) if(p.chips) for(const q of p.chips) {
      if(q.restX===undefined || q.crushed!==undefined ||
          Math.hypot(x-q.restX,y-q.restY)>39) continue;
      q.crushed=performance.now();
      q.drift=Math.max(-15,Math.min(15,(x-previous.x)*.45));
      hits.push(q.restX);
    }
  }
  function crumble(hits) {
    if(!hits.length) return;
    const now=performance.now();
    if(now-lastCrush>=35) {
      lastCrush=now;
      LAB.combat.sfx('tray_powder',{x:hits.reduce((a,b)=>a+b,0)/hits.length*720/640,
        count:hits.length,velocity:adaptive?velocity:.45,volume:Number(byId('volume').value)/100});
    }
    draw();
  }
  function draw() {
    cancelAnimationFrame(frame);
    if (!tray.open) return;
    ctx.clearRect(0,0,640,surface.height);
    if(toy) {
      if(toy.draw(performance.now())) frame=requestAnimationFrame(draw);
      return;
    }
    if(kind==='kohaku') {drawCandy(performance.now());return;}
    if (!image?.naturalWidth) return;
    const [x,y,right,bottom] = art[kind].bounds;
    const now=performance.now(), wax=kind==='wax';
    let moving=false;
    const paint=()=>ctx.drawImage(image,x,y,right-x,bottom-y,40,40,560,560);
    // Tint only opaque pixels, preserving the original silhouette at the edges.
    paint();
    ctx.globalCompositeOperation='source-atop';
    const shade=ctx.createLinearGradient(0,40,140,600);
    shade.addColorStop(0,wax?'#fff3c6eb':'#fffaf2c9');
    shade.addColorStop(1,wax?'#e09e65ed':'#e2ccbdd9');
    ctx.fillStyle=shade;ctx.fillRect(0,0,640,640);
    ctx.globalCompositeOperation='source-over';
    if(wax && core && drawCore(now)) moving=true;
    const exposed=new Path2D();
    for(const p of pieces) if(p.at!==null) exposed.addPath(p.shape);
    ctx.save();ctx.clip(exposed);
    ctx.globalCompositeOperation='source-atop';
    ctx.translate(1,8);ctx.fillStyle='#71443347';
    const rim=new Path2D();
    for(const p of pieces) if(p.at===null) rim.addPath(p.shape);
    ctx.fill(rim);ctx.restore();
    for(const p of pieces) {
      if(p.at!==null) continue;
      ctx.save();ctx.clip(p.shape);paint();
      if(p.hits) {
        const age=(now-p.pressed)/230;
        if(age<1 && !reduced.matches) {
          moving=true;
          const g=ctx.createRadialGradient(p.cx,p.cy,0,p.cx,p.cy,58);
          g.addColorStop(0,'rgba(85,38,20,'+(.32*Math.sin(Math.PI*age))+')');
          g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(0,0,640,640);
        }
        ctx.beginPath();
        for(const [i,v] of p.corners.entries()) {
          ctx.moveTo(p.cx,p.cy);
          ctx.lineTo((p.cx+v.x)/2+Math.sin(i*4)*9,(p.cy+v.y)/2+6);
          ctx.lineTo(v.x,v.y);
        }
        ctx.strokeStyle='#ffefcd';ctx.lineWidth=4;ctx.stroke();
        ctx.strokeStyle='#603e2e';ctx.lineWidth=2;ctx.stroke();
      }
      ctx.restore();
    }
    for(const p of pieces) if(p.at!==null) {
      for(const q of p.chips) {
        if(q.crushed!==undefined) {
          if(powder(q,now)) moving=true;
          continue;
        }
        const age=reduced.matches?2:Math.max(0,(now-p.at)/1000-q.delay);
        const t=Math.min(q.land,age),settle=Math.min(1,Math.max(0,(age-q.land)/.16));
        if(settle<1) moving=true;
        // Only one audible landing per broken cell. Skip stale frames and hidden tabs.
        if (q===p.landing && age>=q.land) {
          p.landing=null;
          if (detail && p.detail && !document.hidden && !reduced.matches &&
              age-q.land<.08 && now-lastLanding>65) {
            lastLanding=now;
            const x=Math.max(28,Math.min(612,q.x+q.vx*q.land))*720/640;
            LAB.combat.sfx('tray_land',{x,material:kind,volume:Number(byId('volume').value)/100});
          }
        }
        const size=1-Math.min(1,t/.24)*(wax ? .44 : .33);
        ctx.save();
        ctx.translate(Math.max(28,Math.min(612,q.x+q.vx*t)),q.y-q.vy*t+900*t*t-8*Math.sin(settle*Math.PI));
        ctx.rotate(q.spin*(t+settle*.06));
        ctx.scale(size,size*(wax?1-.63*Math.min(1,t/.35):.88));
        ctx.translate(-q.x,-q.y);
        if(!wax && settle===1 && !q.checked) {
          q.checked=true;
          // Intersect the chip rectangle with the irregular cut cell before hit testing.
          const matrix=ctx.getTransform();
          let sx=0,sy=0,n=0;
          for(let u=q.x-15;u<=q.x+15;u+=6) for(let v=q.y-21;v<=q.y+21;v+=6) {
            const px=matrix.a*u+matrix.c*v+matrix.e,py=matrix.b*u+matrix.d*v+matrix.f;
            if(ctx.isPointInPath(p.shape,px,py) && insideArt(kind,u,v)) {
              sx+=px;sy+=py;n++;
            }
          }
          if(n) {
            q.restX=sx/n;q.restY=sy/n;
            if(!hinted) {
              hinted=true;
              byId('real-hint').textContent=label('下にたまった破片をなぞって粉にする','Rub the fallen chips into powder.');
            }
          }
        }
        ctx.clip(p.shape);ctx.clip(q.path);paint();
        ctx.strokeStyle='#fff7d99c';ctx.lineWidth=3;ctx.stroke(q.path);ctx.restore();
      }
    }
    if(hinted && !moving && !pieces.some(p=>p.chips?.some(q=>q.restX!==undefined && q.crushed===undefined))) {
      hinted=false;
      hint('粉を長押しして集めよう','Hold the powder to pack it together.');
    }
    if(!wax && drawPile(now)) moving=true;
    if (moving) frame=requestAnimationFrame(draw);
  }
  function point(e) {
    const rect=surface.getBoundingClientRect();
    return {x:(e.clientX-rect.left)*640/rect.width,y:(e.clientY-rect.top)*surface.height/rect.height};
  }
  function touch(x,y,cuts,direction=0) {
    if (!image?.naturalWidth || !insideArt(kind,x,y)) return;
    const p=pieces.find(piece=>piece.at===null && ctx.isPointInPath(piece.shape,x,y));
    if (!p || p.lastPointer === stroke) return;
    p.direction=direction;
    p.crackOffset=p.hits?x-p.cx:0;
    p.lastPointer=stroke;p.cx=x;p.cy=y;p.hits++;
    const broken=kind==='soap'||p.hits>=2;
    if (broken) {
      p.at=performance.now();p.chips=split(p);
      p.detail=detail;
      p.landing=p.chips[kind==='soap'?7:0];
    }
    p.pressed=performance.now();
    if(kind==='wax' && broken) hint('中身を押したまま、指でこねてみよう','Press and rub the exposed centre.');
    if (adaptive && kind==='wax' && broken) release={x:x*720/640,at:p.at};
    cuts.push({x:x*720/640,broken,velocity,offset:p.crackOffset});
  }
  function respond(cuts) {
    if (!cuts.length) return;
    if (LAB.audio.context?.state!=='running') {
      const current=pieces;
      LAB.audio.unlock().then(ready=>{
        if(ready && current===pieces && tray.open && LAB.audio.context?.state==='running') sound(cuts);
      });
    } else sound(cuts);
    draw();
  }
  function sound(cuts) {
    const {x,broken}=cuts[0];
    const originalGain=LAB.combat.sfxGain;
    LAB.combat.sfxGain=Number(byId('volume').value)/100;
    LAB.combat.sfx('giant_contact',{x,cuts:cuts.map(c=>c.x),material:kind,tray:true,detail,adaptive,offset:cuts[0].offset,velocity:cuts[0].velocity,layer:kind==='soap'?1:0,broken});
    LAB.combat.sfxGain=originalGain;
  }
  let stroke=0;
  surface.onpointerdown=e=>{
    if (pointer!==null || e.button!==0) return;
    LAB.audio.unlock();pointer=e.pointerId;stroke++;surface.setPointerCapture(pointer);
    lastMove=e.timeStamp;velocity=0;release=null;
    previous=point(e);
    if(toy) {toy.down(previous);draw();return;}
    if(kind==='kohaku') {candyTouch(previous.x,previous.y);return;}
    if(kind==='wax' && insideArt(kind,previous.x,previous.y)) {
      const cell=pieces.find(p=>p.at!==null && ctx.isPointInPath(p.shape,previous.x,previous.y));
      if(cell) {pressCore(previous.x,previous.y,cell);return;}
    }
    // A fresh gesture in the pile never cuts the bar, or vice versa.
    crushing=kind==='soap' && previous.y>600;
    const cuts=[];
    if(crushing && pileTouch(previous.x,previous.y)) return;
    if(crushing) {crush(previous.x,previous.y,cuts);crumble(cuts);}
    else {touch(previous.x,previous.y,cuts);respond(cuts);}
  };
  surface.onpointermove=e=>{
    if(e.pointerId!==pointer) return;
    if(core && core.end===undefined) {
      const end=point(e),dx=end.x-core.x,dy=end.y-core.y;
      const limit=kind==='wax'?33:47;
      const scale=Math.min(.7,limit/Math.max(1,Math.hypot(dx,dy)));
      const now=performance.now();
      core.travel+=Math.hypot(dx*scale-core.dx,dy*scale-core.dy);
      core.dx=dx*scale;core.dy=dy*scale;
      if(core.travel>19 && now-core.lastRub>95) {
        cue(kind==='wax'?'rub':'stretch',core.x+core.dx,Math.min(1,core.travel/54));
        core.travel=0;core.lastRub=now;
      }
      draw();return;
    }
    if(!toy && kind!=='soap') return;
    const end=point(e), dx=end.x-previous.x,dy=end.y-previous.y;
    const cuts=[];
    if(gather && Math.hypot(end.x-gather.x,end.y-gather.y)>38) gather=null;
    // Canvas units per millisecond, independent of phone display size.
    const dt=Math.max(4,e.timeStamp-lastMove);
    const target=Math.min(1,Math.hypot(dx,dy)/dt/1.65);
    velocity+= (target-velocity)*(1-Math.exp(-dt/25));
    lastMove=e.timeStamp;
    if(toy) {toy.move(previous,end,velocity);previous=end;draw();return;}
    const steps=Math.ceil(Math.hypot(dx,dy)/20);
    const act=crushing?crush:touch;
    for(let n=1;n<=steps;n++) act(previous.x+dx*n/steps,previous.y+dy*n/steps,cuts,dx/Math.hypot(dx,dy));
    if(crushing) crumble(cuts); else respond(cuts);
    previous=end;
  };
  surface.onpointerup=e=>{
    if(e.pointerId!==pointer) return;
    gather=null;
    if(toy) {toy.up();pointer=null;draw();return;}
    if(core && core.end===undefined) {
      const now=performance.now();
      core.depth=Math.max(.55,pressure(now));core.end=now;
      cue(kind==='wax'?'restore':'wobble',core.x,Math.min(1,(now-core.start)/600));
      draw();
    }
    if(release && adaptive && tray.open && !document.hidden) {
      const held=Math.min(1,(performance.now()-release.at)/650);
      LAB.combat.sfx('tray_release',{x:release.x,held,volume:Number(byId('volume').value)/100});
    }
    release=null;pointer=null;
  };
  surface.onlostpointercapture=surface.onpointercancel=e=>{
    if(pointer===e.pointerId){toy?.up(true);pointer=null;release=core=gather=null;draw();}
  };
  byId('real-open').onclick=()=>{tray.showModal();reset(kind);};
  byId('real-reset').onclick=()=>reset(kind);
  byId('real-close').onclick=()=>tray.close();
  tray.onclose=()=>{toy?.up(true);cancelAnimationFrame(frame);pointer=null;core=gather=release=null;};
  tray.querySelectorAll('[data-real]').forEach(btn=>btn.onclick=()=>reset(btn.dataset.real));
  const autoTray=new URLSearchParams(location.search).get('tray');
  if(autoTray) {
    const startKind=art[autoTray]?autoTray:'soap';
    const openWhenReady=()=>{
      if(!byId('loading')?.hidden) return false;
      if(!tray.open){tray.showModal();reset(startKind);}
      return true;
    };
    if(!openWhenReady()) {
      const obs=new MutationObserver(()=>{if(openWhenReady()) obs.disconnect();});
      if(byId('loading')) obs.observe(byId('loading'),{attributes:true,attributeFilter:['hidden']});
      window.addEventListener('load',()=>{if(openWhenReady()) obs.disconnect();},{once:true});
    }
  }
  // Downsampled alpha from each cropped WebP keeps transparent margins silent, including offline.
  const masks = {"soap": ["7ffffffe", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "7ffffffe"], "wax": ["00018000", "00038000", "0007c000", "001ffc00", "007fff00", "01ffff80", "03ffffc0", "07fffff0", "0ffffff8", "1ffffff8", "3ffffffc", "3ffffffc", "7ffffffe", "7fffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "fffffffe", "7ffffffe", "7ffffffc", "3ffffffc", "1ffffff8", "0ffffff0", "07ffffe0", "03ffffc0", "00ffff00", "001ff800"]};
  function insideArt(material,x,y) {
    const col=Math.floor((x-40)*32/560),row=Math.floor((y-40)*32/560);
    return col>=0 && col<32 && row>=0 && row<32 && (parseInt(masks[material][row],16) >>> col & 1);
  }
})();

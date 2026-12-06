// BARI BARI artwork is clipped into adjoining pieces in the image's own coordinates.
(() => {
  const byId = id => document.getElementById(id);
  const tray = byId('real-tray'), surface = byId('real-surface'), ctx = surface.getContext('2d');
  const en = window.StudioLanguage.en;
  const label = (ja, english) => en ? english : ja;
  const art = {
    soap: { bounds: [109,120,1146,1148], hint: label('石鹸を指でなぞって削る','Trace across the soap to shave it.') },
    wax: { bounds: [78,67,1194,1213], hint: label('ロウを同じ場所で2回押すと割れます','Press a spot twice to snap the wax.') }
  };
  if (en) {
    byId('real-open').textContent = 'Touch realistic materials';
    byId('real-title').textContent = 'Realistic materials';
    surface.setAttribute('aria-label','Break material with your finger');
    tray.querySelector('[data-real=soap]').textContent = 'Soap';
    tray.querySelector('[data-real=wax]').textContent = 'Wax';
  }
  let kind = 'soap', pieces = [], image, frame = 0, pointer = null, previous;
  const cache = new Map();
  const mixButtons=tray.querySelectorAll('[data-mix]');
  const available=!!window.FracturePCM && new URLSearchParams(location.search).get('sound')!=='A';
  const detail=available;
  let adaptive=available, lastLanding=-Infinity, release=null, lastMove=0, velocity=0;
  function selectMix(next) {
    adaptive=next;
    release=null;
    mixButtons.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.mix==='touch')===adaptive)));
  }
  if (!available) byId('tray-audio').style.display='none';
  mixButtons.forEach(b=>{
    if (en) b.textContent=b.dataset.mix==='detail'?'Snow & shell':'Follow touch';
    b.onclick=()=>selectMix(b.dataset.mix==='touch');
  });
  selectMix(detail);
  function reset(next) {
    kind = next;
    pointer = null; release=null;
    pieces = [];
    lastLanding=-Infinity;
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
    tray.querySelectorAll('[data-real]').forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.real===kind)));
    byId('real-hint').textContent = art[kind].hint;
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
      const vx=(x-p.cx)*1.4+Math.sin(i*19+p.x)*88;
      const vy=60+Math.abs(Math.sin(i*7+p.y))*125;
      const floor=590+Math.sin(i*13+p.x)*18;
      const land=(vy+Math.sqrt(vy*vy+3600*Math.max(0,floor-y)))/1800;
      chips.push({path,x,y,vx,vy,land,spin:Math.sin(i*31+p.cy)*4,delay:i*.006});
    }
    return chips;
  }
  function draw() {
    cancelAnimationFrame(frame);
    if (!tray.open) return;
    ctx.clearRect(0,0,640,640);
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
        ctx.translate(-q.x,-q.y);ctx.clip(p.shape);ctx.clip(q.path);paint();
        ctx.strokeStyle='#fff7d99c';ctx.lineWidth=3;ctx.stroke(q.path);ctx.restore();
      }
    }
    if (moving) frame=requestAnimationFrame(draw);
  }
  function point(e) {
    const rect=surface.getBoundingClientRect();
    return {x:(e.clientX-rect.left)*640/rect.width,y:(e.clientY-rect.top)*640/rect.height};
  }
  function touch(x,y,cuts) {
    if (!image?.naturalWidth || !insideArt(kind,x,y)) return;
    const p=pieces.find(piece=>piece.at===null && ctx.isPointInPath(piece.shape,x,y));
    if (!p || p.lastPointer === stroke) return;
    p.lastPointer=stroke;p.cx=x;p.cy=y;p.hits++;
    const broken=kind==='soap'||p.hits>=2;
    if (broken) {
      p.at=performance.now();p.chips=split(p);
      p.detail=detail;
      p.landing=p.chips[kind==='soap'?7:0];
    }
    p.pressed=performance.now();
    if (adaptive && kind==='wax' && broken) release={x:x*720/640,at:p.at};
    cuts.push({x:x*720/640,broken,velocity});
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
    LAB.combat.sfx('giant_contact',{x,cuts:cuts.map(c=>c.x),material:kind,tray:true,detail,adaptive,velocity:cuts[0].velocity,layer:kind==='soap'?1:0,broken});
    LAB.combat.sfxGain=originalGain;
  }
  let stroke=0;
  surface.onpointerdown=e=>{
    if (pointer!==null || e.button!==0) return;
    LAB.audio.unlock();pointer=e.pointerId;stroke++;surface.setPointerCapture(pointer);
    lastMove=e.timeStamp;velocity=0;release=null;
    previous=point(e);const cuts=[];touch(previous.x,previous.y,cuts);respond(cuts);
  };
  surface.onpointermove=e=>{
    if(e.pointerId!==pointer || kind!=='soap') return;
    const end=point(e), dx=end.x-previous.x,dy=end.y-previous.y;
    const cuts=[];
    // Canvas units per millisecond, independent of phone display size.
    const dt=Math.max(4,e.timeStamp-lastMove);
    const target=Math.min(1,Math.hypot(dx,dy)/dt/1.65);
    velocity+= (target-velocity)*(1-Math.exp(-dt/25));
    lastMove=e.timeStamp;
    const steps=Math.ceil(Math.hypot(dx,dy)/20);
    for(let n=1;n<=steps;n++) touch(previous.x+dx*n/steps,previous.y+dy*n/steps,cuts);
    respond(cuts);
    previous=end;
  };
  surface.onpointerup=e=>{
    if(e.pointerId!==pointer) return;
    if(release && adaptive && tray.open && !document.hidden) {
      const held=Math.min(1,(performance.now()-release.at)/650);
      LAB.combat.sfx('tray_release',{x:release.x,held,volume:Number(byId('volume').value)/100});
    }
    release=null;pointer=null;
  };
  surface.onlostpointercapture=surface.onpointercancel=e=>{
    if(pointer===e.pointerId){pointer=null;release=null;}
  };
  byId('real-open').onclick=()=>{tray.showModal();reset(kind);};
  byId('real-reset').onclick=()=>reset(kind);
  byId('real-close').onclick=()=>tray.close();
  tray.onclose=()=>{cancelAnimationFrame(frame);pointer=null;};
  tray.querySelectorAll('[data-real]').forEach(btn=>btn.onclick=()=>reset(btn.dataset.real));
  // Downsampled alpha from each cropped WebP keeps transparent margins silent, including offline.
  const masks = {"soap": ["7ffffffe", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "7ffffffe"], "wax": ["00018000", "00038000", "0007c000", "001ffc00", "007fff00", "01ffff80", "03ffffc0", "07fffff0", "0ffffff8", "1ffffff8", "3ffffffc", "3ffffffc", "7ffffffe", "7fffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "ffffffff", "fffffffe", "7ffffffe", "7ffffffc", "3ffffffc", "1ffffff8", "0ffffff0", "07ffffe0", "03ffffc0", "00ffff00", "001ff800"]};
  function insideArt(material,x,y) {
    const col=Math.floor((x-40)*32/560),row=Math.floor((y-40)*32/560);
    return col>=0 && col<32 && row>=0 && row<32 && (parseInt(masks[material][row],16) >>> col & 1);
  }
})();

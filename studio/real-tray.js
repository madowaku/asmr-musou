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
  function reset(next) {
    kind = next;
    pointer = null;
    pieces = [];
    const cols = kind === 'soap' ? 8 : 5, rows = kind === 'soap' ? 4 : 5;
    const grid = Array.from({length:rows+1}, (_,j) => Array.from({length:cols+1}, (_,i) => ({
      x: 40 + (i + (i && i < cols ? Math.sin(i*5+j*7)*0.19 : 0))*560/cols,
      y: 40 + (j + (j && j < rows ? Math.cos(i*9+j*4)*0.21 : 0))*560/rows
    })));
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
      const corners = [grid[j][i], grid[j][i+1], grid[j+1][i+1], grid[j+1][i]];
      const shape = new Path2D();
      corners.forEach(({x,y},k) => k ? shape.lineTo(x,y) : shape.moveTo(x,y));
      shape.closePath();
      pieces.push({shape, x:(corners[0].x+corners[2].x)/2, y:(corners[0].y+corners[2].y)/2, hits:0, at:null});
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
  function draw() {
    cancelAnimationFrame(frame);
    if (!tray.open) return;
    ctx.clearRect(0,0,640,640);
    if (!image?.naturalWidth) return;
    const [x,y,right,bottom] = art[kind].bounds;
    let moving = false;
    for (const p of pieces) {
      const t = p.at === null ? 0 : (performance.now()-p.at)/1000;
      if (t >= 0.52) continue;
      ctx.save();
      if (p.at !== null) {
        moving = true;
        ctx.translate(p.x + p.vx*t,p.y - 105*t + 620*t*t);
        ctx.rotate(t*p.spin); ctx.translate(-p.x,-p.y);
        ctx.globalAlpha = Math.min(1,(0.52-t)*4);
      }
      ctx.clip(p.shape);
      ctx.drawImage(image,x,y,right-x,bottom-y,40,40,560,560);
      if (p.hits && p.at === null) {
        ctx.strokeStyle = '#603e2e';ctx.lineWidth=3;
        ctx.beginPath();ctx.moveTo(p.cx-20,p.cy-16);ctx.lineTo(p.cx,p.cy);ctx.lineTo(p.cx+9,p.cy-3);ctx.lineTo(p.cx+21,p.cy+14);ctx.stroke();
      }
      ctx.restore();
    }
    if (moving) frame=requestAnimationFrame(draw);
  }
  function point(e) {
    const rect=surface.getBoundingClientRect();
    return {x:(e.clientX-rect.left)*640/rect.width,y:(e.clientY-rect.top)*640/rect.height};
  }
  function touch(x,y) {
    if (!image?.naturalWidth || !insideArt(kind,x,y)) return;
    const p=pieces.find(piece=>piece.at===null && ctx.isPointInPath(piece.shape,x,y));
    if (!p || p.lastPointer === stroke) return;
    p.lastPointer=stroke;p.cx=x;p.cy=y;p.hits++;
    const broken=kind==='soap'||p.hits>=2;
    if (broken) {
      p.at=performance.now();p.vx=(p.x-320)*0.8;p.spin=p.vx/130;
    }
    const originalGain=LAB.combat.sfxGain;
    LAB.combat.sfxGain=Number(byId('volume').value)/100;
    LAB.combat.sfx('giant_contact',{x:x*720/640,material:kind,tray:true,layer:kind==='soap'?1:0,broken});
    LAB.combat.sfxGain=originalGain;
    draw();
  }
  let stroke=0;
  surface.onpointerdown=e=>{
    if (pointer!==null || e.button!==0) return;
    LAB.audio.unlock();pointer=e.pointerId;stroke++;surface.setPointerCapture(pointer);
    previous=point(e);touch(previous.x,previous.y);
  };
  surface.onpointermove=e=>{
    if(e.pointerId!==pointer || kind!=='soap') return;
    const end=point(e), dx=end.x-previous.x,dy=end.y-previous.y;
    const steps=Math.ceil(Math.hypot(dx,dy)/20);
    for(let n=1;n<=steps;n++) touch(previous.x+dx*n/steps,previous.y+dy*n/steps);
    previous=end;
  };
  surface.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null;};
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

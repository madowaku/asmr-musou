/* Finger-only materials. The tray owns pointer capture, animation and audio. */
window.makeTrayToy = function(kind, c, cue, hint, reduced) {
  const disk=(x,y,r,fill)=>{
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=fill; c.fill();
  };
  function wash(top,bottom) {
    const g=c.createLinearGradient(80,0,500,640);
    g.addColorStop(0,top); g.addColorStop(1,bottom);
    c.fillStyle=g; c.fillRect(0,0,640,640);
  }
  function ring(x,y,r,color,width=3) {
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  let seed=73;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function sweep(a,b,hit) {
    const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/12));
    for(let i=1;i<=n;i++) hit(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n);
  }
  let hold=null, last=-Infinity;
  function progress(now) {
    const t=Math.min(1,(now-hold.at)/520);
    c.beginPath();c.arc(hold.x,hold.y,54,-Math.PI/2,Math.PI*(2*t-.5));
    c.strokeStyle='white';c.lineWidth=6;c.stroke();
    return t;
  }
  function up(){hold=null;}
  if(kind==='balloon') {
    const colors=[349,39,173,257,201,322,14,144];
    let clock=0, previousTime, serial=0;
    const balloons=[], bursts=[];
    function launch(lane,y) {
      const id=serial++, r=46+random()*20;
      balloons.push({lane,x:80+160*lane,y,r,h:colors[id%colors.length],
        phase:random()*6.28,speed:105+(66-r)*2.5+random()*24});
    }
    for(let i=0;i<4;i++) {
      launch(i,125+(i%2)*104);
      launch(i,425+(i%2)*56);
    }
    function hit(x,y) {
      for(let i=balloons.length-1;i>=0;i--) {
        const b=balloons[i];
        if(((x-b.x)/(b.r+4))**2+((y-b.y)/(b.r*1.17+4))**2>1) continue;
        balloons.splice(i,1);
        bursts.push({...b,at:clock});
        cue('balloon',b.x,(66-b.r)/20,b.h);
        break;
      }
    }
    function paint(b) {
      const {x,y,r,h}=b;
      c.save();c.translate(x,y);c.scale(r/60,r/60);
      const flutter=Math.sin(clock*3+b.phase)*17;
      c.beginPath();c.moveTo(0,73);c.bezierCurveTo(-23,106,36+flutter,124,flutter,175);
      c.lineWidth=2;c.strokeStyle='#5268858c';c.stroke();
      c.fillStyle='hsl('+h+' 72% 48%)';
      c.beginPath();c.moveTo(0,66);c.lineTo(8,81);c.lineTo(-8,81);c.fill();
      c.scale(1,1.16);
      const g=c.createRadialGradient(-19,-27,1,0,0,62);
      g.addColorStop(0,'hsl('+h+' 100% 88%)');
      g.addColorStop(.48,'hsl('+h+' 92% 66%)');
      g.addColorStop(.86,'hsl('+h+' 82% 49%)');
      g.addColorStop(1,'hsl('+h+' 97% 75%)');
      c.beginPath();c.moveTo(0,61);
      c.bezierCurveTo(-19,57,-60,27,-60,-6);
      c.bezierCurveTo(-60,-80,60,-80,60,-6);
      c.bezierCurveTo(60,27,19,57,0,61);
      c.fillStyle=g;c.fill();
      c.beginPath();c.ellipse(-23,-31,16,7,-.75,0,Math.PI*2);
      c.fillStyle='#ffffffcf';c.fill();disk(-39,-13,3,'#fff');
      c.restore();
    }
    return {
      down(p){hit(p.x,p.y);},
      move(a,b){sweep(a,b,hit);},up,
      draw(now) {
        const dt=Math.min(.05,(now-(previousTime??now))/1000);
        previousTime=now;clock+=dt;
        wash('#90ccec','#fff0da');
        for(const [x,y,s] of [[44,110,1],[518,218,.8],[140,503,.7],[620,565,1.2]]) {
          c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=.52;
          c.beginPath();c.moveTo(-90,23);c.bezierCurveTo(-108,-15,-66,-39,-40,-21);
          c.bezierCurveTo(-23,-86,56,-66,61,-16);c.bezierCurveTo(95,-25,119,10,95,23);
          c.fillStyle='white';c.fill();c.restore();
        }
        for(let i=balloons.length-1;i>=0;i--) {
          const b=balloons[i];
          // Keep a fast, small balloon from hiding a slower balloon above it.
          const ahead=balloons.find(q=>q.lane===b.lane && q.y<b.y && b.y-q.y<178);
          b.y-=dt*(ahead?Math.min(b.speed,ahead.speed):b.speed)*(reduced.matches ? .32 : 1);
          b.x=80+b.lane*160+Math.sin(clock*1.7+b.phase)*(reduced.matches?0:18);
          if(b.y < -185) balloons.splice(i,1);
        }
        for(let lane=0;lane<4;lane++) {
          if(!balloons.some(b=>b.lane===lane && b.y>472)) launch(lane,702+random()*36);
        }
        for(const b of balloons) paint(b);
        for(let i=bursts.length-1;i>=0;i--) {
          const b=bursts[i],t=(clock-b.at)/.42;
          if(t>=1) {bursts.splice(i,1);continue;}
          c.save();c.globalAlpha=1-t;
          ring(b.x,b.y,b.r*(reduced.matches?1:.68+t*.97),'#ffffffcc',5*(1-t));
          if(!reduced.matches) for(let j=0;j<12;j++) {
            const a=j*Math.PI/6+b.phase,r=b.r*(.38+t*(1.3+j%3*.34));
            c.save();c.translate(b.x+Math.cos(a)*r,b.y+Math.sin(a)*r+78*t*t);
            c.rotate(a+t*5);c.fillStyle=j%3?'hsl('+b.h+' 89% 60%)':'white';
            c.fillRect(-7,-3,14,6);c.restore();
          }
          c.restore();
        }
        return true;
      }
    };
  }
  if(kind==='wrap') {
    const bubbles=Array.from({length:49},(_,i)=>({x:62+i%7*86,y:62+Math.floor(i/7)*86,at:null}));
    const find=(x,y)=>bubbles.find(b=>Math.hypot(x-b.x,y-b.y)<41);
    function pop(x,y,v) {
      const b=find(x,y);
      if(!b || b.at!==null) return;
      b.at=performance.now();
      if(b.at-last>22) {cue('pop',x,v);last=b.at;}
      if(bubbles.every(q=>q.at!==null)) hint('長押しして、もう一度ふくらませる','Hold to refill the sheet.');
    }
    return {
      down(p) {
        const b=find(p.x,p.y);
        if(b && b.at!==null) hold={...b,at:performance.now()};
        else pop(p.x,p.y,.15);
      },
      move(a,b,v) {
        if(hold && Math.hypot(b.x-hold.x,b.y-hold.y)>42) up();
        sweep(a,b,(x,y)=>pop(x,y,v));
      },up,
      draw(now) {
        wash('#ccefe9','#78a5cf');
        let moving=false;
        for(const b of bubbles) {
          const {x,y,at}=b;
          disk(x,y+4,40,'#31658738');ring(x,y,40,'#f4ffffad',2);
          if(at!==null) {
            disk(x,y,37,'#caece69e');ring(x,y,33,'#5189a645',3);
            c.beginPath();
            for(let i=0;i<7;i++){
              const a=i*2.4+x;
              c.moveTo(x+5*Math.cos(a),y+5*Math.sin(a));
              c.lineTo(x+28*Math.cos(a+.3),y+28*Math.sin(a+.3));
            }
            c.lineWidth=2;c.strokeStyle='#ffffff88';c.stroke();
            const t=(now-at)/185;
            if(t<1 && !reduced.matches) {moving=true;ring(x,y,18+38*t,'rgba(255,255,255,'+(1-t)+')',5);}
          } else {
            const g=c.createRadialGradient(x-11,y-16,1,x,y,39);
            g.addColorStop(0,'#efffff');g.addColorStop(.48,'#bce9f9');g.addColorStop(.86,'#5997c4');g.addColorStop(1,'#e7ffff');
            disk(x,y,39,g);disk(x-14,y-17,8,'#fff');disk(x-3,y-24,3,'#fff');
            c.beginPath();c.arc(x,y,29,.55,1.61);c.strokeStyle='#fbfffcb0';c.lineWidth=4;c.stroke();
          }
        }
        if(hold && progress(now)>=1) {
          moving=true;cue('refill',hold.x);up();bubbles.forEach(b=>b.at=null);
          hint('タップか横なぞり。しぼんだ粒を長押しで復活','Pop or swipe. Hold a flat bubble to refill.');
        }
        return moving || !!hold;
      }
    };
  }
  if(kind==='ice') {
    const cells=[], waves=[];
    const grid=Array.from({length:6},(_,j)=>Array.from({length:6},(_,i)=>[
      i*128+(i && i<5?(random()-.5)*82:0),j*128+(j && j<5?(random()-.5)*82:0)]));
    for(let j=0;j<5;j++) for(let i=0;i<5;i++) {
      const corners=[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]];
      const path=new Path2D();
      corners.forEach(([x,y],k)=>k?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
      cells.push({path,corners,phase:0,shade:random()});
    }
    let visited=new Set();
    function hit(x,y,v) {
      const cell=cells.find(q=>c.isPointInPath(q.path,x,y));
      if(!cell || visited.has(cell)) return;
      visited.add(cell);
      cell.at=performance.now();
      if(!cell.phase) {
        cell.x=x;cell.y=y;cell.phase=1;
        hint('ひびをもう一度押す。水面も触れます','Press a crack again, then touch the water.');
        if(cell.at-last>30) {cue('fissure',x,v);last=cell.at;}
      } else {
        const breaking=cell.phase===1;
        cell.broke=breaking;cell.phase=2;waves.push({x,y,at:cell.at});
        if(breaking || cell.at-last>70) {cue(breaking?'thaw':'water',x,v);last=cell.at;}
      }
    }
    return {
      down(p){visited.clear();hit(p.x,p.y,.35);},
      move(a,b,v){sweep(a,b,(x,y)=>hit(x,y,v));},up,
      draw(now) {
        wash('#388eae','#10365c');
        for(let i=0;i<62;i++) ring((i*347)%640,(i*197)%640,2+i%7,'#b4faff55',1.5);
        let moving=false;
        for(const q of cells) {
          if(q.phase===2) {
            const t=(now-q.at)/390;
            if(!reduced.matches && t<1 && q.broke) {
              moving=true;c.save();c.globalAlpha=1-t;
              for(const [x,y] of q.corners) {
                const u=x+(x-q.x)*t*.35,v=y-64*t+116*t*t;
                c.beginPath();c.moveTo(u,v);c.lineTo(u+19,v+6);c.lineTo(u-7,v+23);
                c.fillStyle='#ebffff';c.fill();
              }
              c.restore();
            }
            continue;
          }
          c.save();c.clip(q.path);
          const g=c.createLinearGradient(...q.corners[0],...q.corners[2]);
          g.addColorStop(0,'#eaffff');g.addColorStop(.43,'#a4dded');g.addColorStop(1,'#74b6d5');
          c.globalAlpha=.72+q.shade*.24;c.fillStyle=g;c.fill(q.path);
          c.lineWidth=4;c.strokeStyle='#f0ffff95';c.stroke(q.path);
          for(let i=0;i<12;i++) {
            const [x,y]=q.corners[0];disk(x+(i*57)%149,y+(i*37)%137,1+i%4,'#ffffff70');
          }
          if(q.phase===1) {
            const t=reduced.matches?1:Math.min(1,(now-q.at)/170);
            if(t<1) moving=true;
            c.beginPath();
            q.corners.forEach(([x,y],i)=>{
              const dx=(x-q.x)*t,dy=(y-q.y)*t;
              c.moveTo(q.x,q.y);c.lineTo(q.x+dx*.36+7,q.y+dy*.4);
              c.lineTo(q.x+dx*.65,q.y+dy*.63-6);c.lineTo(q.x+dx,q.y+dy);
              c.moveTo(q.x+dx*.36+7,q.y+dy*.4);c.lineTo(q.x+dx*.42+18,q.y+dy*.62);
            });
            c.strokeStyle='#206086';c.lineWidth=6;c.stroke();c.strokeStyle='white';c.lineWidth=2.6;c.stroke();
          }
          c.restore();
        }
        while(waves.length && now-waves[0].at>840) waves.shift();
        for(const w of waves) {
          const t=(now-w.at)/840;
          if(reduced.matches) continue;
          moving=true;
          for(let i=0;i<3;i++) ring(w.x,w.y,4+t*(55+i*44),'rgba(227,255,255,'+(.8*(1-t))+')',3-i*.7);
        }
        return moving;
      }
    };
  }
  // Sand relief is a persistent height field. A pass cuts a groove and spills its edges.
  const size=160,heights=new Float32Array(size*size).fill(1);
  const grit=Float32Array.from(heights,()=>random()-.5);
  const tile=document.createElement('canvas');tile.width=tile.height=size;
  const brush=tile.getContext('2d'),pixels=brush.createImageData(size,size);
  let dirty=true, packing=false;
  const grains=[];
  let lastSpill=-Infinity;
  function carve(x,y,v) {
    const u=(x-64)/3.2,w=(y-64)/3.2;
    let changed=false;
    for(let j=Math.max(0,Math.floor(w-12));j<=Math.min(159,w+12);j++)
      for(let i=Math.max(0,Math.floor(u-12));i<=Math.min(159,u+12);i++) {
        const k=j*size+i,d=Math.hypot(i-u,j-w)+grit[k]*1.8;
        if(d>11) continue;
        const h=heights[k];
        heights[k]=d<8?Math.min(h,.08+.92*(d/8)**1.8):Math.min(1.24,h+.035);
        if(Math.abs(h-heights[k])>.01) changed=true;
      }
    dirty ||= changed;
    const now=performance.now();
    if(changed && !reduced.matches && now-lastSpill>14) {
      lastSpill=now;
      for(let i=0;i<9;i++) grains.push({
        x,y,at:now,vx:(random()-.5)*(58+v*106),vy:20+random()*76,
        size:1+random()*3,life:.22+random()*.19
      });
    }
    if(changed && now-last>54) {cue('slice',x,v);last=now;}
  }
  return {
    down(p) {
      if(p.x<64||p.x>576||p.y<64||p.y>576) return;
      hold={...p,at:performance.now()};packing=false;
    },
    move(a,b,v) {
      if(packing) return;
      if(hold && Math.hypot(b.x-hold.x,b.y-hold.y)<13) return;
      sweep(hold||a,b,(x,y)=>carve(x,y,v));up();
    },
    up(cancel=false){if(hold && !cancel) carve(hold.x,hold.y,.2);up();packing=false;},
    draw(now) {
      wash('#ffe8c7','#e5b580');
      if(dirty) {
        for(let i=0;i<heights.length;i++) {
          const h=heights[i],s=(h-(heights[i-1]??h)+h-(heights[i-size]??h))*129;
          const light=grit[i]*41+Math.max(-63,Math.min(64,s));
          pixels.data.set([123+113*h+light,66+114*h+light,45+69*h+light,255],4*i);
        }
        brush.putImageData(pixels,0,0);dirty=false;
      }
      c.save();c.shadowBlur=24;c.shadowOffsetY=13;c.shadowColor='#83462466';
      c.beginPath();c.roundRect(64,82,512,512,52);c.fillStyle='#ab613e';c.fill();c.restore();
      c.save();c.beginPath();c.roundRect(64,64,512,512,52);c.clip();c.drawImage(tile,64,64,512,512);
      c.strokeStyle='#fff1c588';c.lineWidth=8;c.stroke();c.restore();
      for(let i=grains.length-1;i>=0;i--) {
        const q=grains[i],t=(now-q.at)/1000;
        if(t>=q.life) {grains.splice(i,1);continue;}
        const x=q.x+q.vx*t,y=q.y-q.vy*t+490*t*t;
        disk(x+1,y+2,q.size,'#88492177');
        disk(x,y,q.size*(1-.6*t/q.life),'#ffdd97');
      }
      if(hold && progress(now)>=1) {
        grains.length=0;
        cue('compact',hold.x);heights.fill(1);dirty=true;packing=true;up();
      }
      return !!hold || dirty || grains.length>0;
    }
  };
};

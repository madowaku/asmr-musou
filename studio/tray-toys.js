/* Finger-only materials. The tray owns pointer capture, animation and audio. */
window.makeTrayToy = function(kind, c, cue, hint, reduced, loopHint, initialPolish=true) {
  let polish = !!initialPolish;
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
  if(kind==='layers') {
    const hues=[345,32,51,161,204,267];
    let index=0, offset=0, origin=null, sign=1, step=0, flip=null;
    const surface=new Path2D();
    surface.roundRect(74,65,492,470,87);
    // Cache the lower layers while the finger rolls back the top sheet.
    const stack=document.createElement('canvas');stack.width=stack.height=640;
    const under=stack.getContext('2d');
    let cached=-1;
    function sheet(i,y,c) {
      const h=hues[i%hues.length];
      c.save();c.translate(0,y);
      const g=c.createLinearGradient(100,85,480,535);
      g.addColorStop(0,'hsl('+h+' 96% 86%)');
      g.addColorStop(.58,'hsl('+h+' 81% 69%)');
      g.addColorStop(1,'hsl('+h+' 68% 54%)');
      c.fillStyle=g;c.fill(surface);
      c.strokeStyle='#ffffff77';c.lineWidth=4;c.stroke(surface);
      c.clip(surface);
      for(let j=0;j<480;j++) {
        const a=(j*293+i*37)%494,b=(j*j*17+j*41)%476;
        c.fillStyle=j%2?'#fff9ec49':'#84394113';
        c.fillRect(74+a,65+b,1+j%3,1+j%3);
      }
      // Each layer has its own embossed rosette.
      const petals=5+i%6;
      for(let j=0;j<petals;j++) {
        c.save();c.translate(320,300);c.rotate(j*2*Math.PI/petals);
        c.beginPath();c.ellipse(0,-85,155/petals,55,0,0,Math.PI*2);
        c.strokeStyle='#6e334526';c.lineWidth=9;c.stroke();
        c.translate(-2,-4);c.strokeStyle='#fff9dc88';c.lineWidth=4;c.stroke();c.restore();
      }
      c.beginPath();c.arc(320,300,157,0,Math.PI*2);c.lineWidth=4;c.strokeStyle='#ffffff55';c.stroke();
      c.beginPath();c.arc(320,300,21,0,Math.PI*2);c.fillStyle='#fff5c687';c.fill();c.restore();
    }
    return {
      down(p) {
        if(flip || p.y<50 || p.y>575) return;
        origin=p.x-sign*offset;
        if(!offset) sign=p.x>320?-1:1;
      },
      move(a,b,v) {
        if(origin===null || flip) return;
        if(!offset && Math.abs(b.x-origin)>8) sign=Math.sign(b.x-origin);
        offset=Math.min(492,Math.max(offset,sign*(b.x-origin)));
        const next=Math.floor(offset/32);
        if(next>step) {
          step=next;
          if(performance.now()-last>41) {cue('peel',320+sign*(offset-246),v);last=performance.now();}
        }
        if(offset>=418) {
          cue('lift',320+sign*210,index/5);
          flip={time:performance.now(),from:offset};origin=null;
        }
      },
      up(cancel=false) {
        if(origin!==null && offset && !cancel) hint('続きは同じ方向になぞって剥がす','Swipe the same way to finish peeling.');
        origin=null;
      },
      draw(now) {
        if(flip) {
          const t=reduced.matches?1:Math.min(1,(now-flip.time)/155);
          offset=flip.from+(492-flip.from)*t;
          if(t===1) {
            index=(index+1)%hues.length;flip=null;offset=step=0;
            hint('左右どちらからでも、一枚ずつ剥がそう','Swipe either way to peel one layer.');
          }
        }
        wash('#fff2e3','#dfc6b4');
        c.save();c.shadowBlur=27;c.shadowColor='#74312966';c.shadowOffsetY=14;
        c.translate(0,65);c.fillStyle='#b66c66';c.fill(surface);c.restore();
        if(cached!==index) {
          under.clearRect(0,0,640,640);
          for(let j=5;j>=1;j--) sheet(index+j,j*13,under);
          cached=index;
        }
        c.drawImage(stack,0,0);
        c.save();
        if(sign<0) {c.translate(640,0);c.scale(-1,1);}
        const edge=74+offset;
        c.save();c.beginPath();c.rect(edge,0,640,640);c.clip();sheet(index,0,c);c.restore();
        const w=Math.min(85,offset*.68,(492-offset)*.9);
        if(w>1) {
          c.save();c.clip(surface);
          const fold=c.createLinearGradient(edge-w,0,edge+12,0);
          fold.addColorStop(0,'#5b30252b');fold.addColorStop(.17,'#923a4e66');
          fold.addColorStop(.19,'hsl('+hues[index]+' 75% 60%)');
          fold.addColorStop(.66,'#fff4e1');fold.addColorStop(1,'hsl('+hues[index]+' 80% 68%)');
          c.fillStyle=fold;c.fillRect(edge-w,65,w+12,470);c.restore();
        }
        c.restore();return !!flip;
      }
    };
  }
  if(kind==='honey') {
    const cells=[];
    for(let row=-3;row<=3;row++) for(let col=-3;col<=3;col++) {
      const x=320+(col+(row%2)*.5)*82,y=309+row*71;
      if(Math.hypot(x-320,y-309)>260) continue;
      const shape=new Path2D();
      for(let j=0;j<6;j++) {
        const a=(j+.5)*Math.PI/3;
        shape[j?'lineTo':'moveTo'](x+43*Math.cos(a),y+43*Math.sin(a));
      }
      shape.closePath();cells.push({x,y,shape,tint:random(),depth:0});
    }
    let finger=null,previous=0,drip=null;
    function press(p) {
      if(!cells.some(q=>c.isPointInPath(q.shape,p.x,p.y))) return;
      finger=p;previous=performance.now();drip=null;
    }
    return {
      down:press,
      move(a,b) {if(finger) finger=b;else press(b);},
      up(cancel=false) {
        if(finger && !cancel && cells.some(q=>q.depth>=1 && Math.hypot(q.x-finger.x,q.y-finger.y)<52)) {
          drip={...finger,time:performance.now()};cue('honeyLift',finger.x);
        }
        finger=null;
      },
      draw(now) {
        wash('#fff1bd','#edb86c');
        const dt=Math.min(48,now-previous);previous=now;
        let flowing=false;
        for(const q of cells) {
          const {x,y,shape}=q;
          const distance=finger?Math.hypot(x-finger.x,y-finger.y):Infinity;
          if(distance<133 && q.depth<1) {
            q.depth=Math.min(1,q.depth+dt/(220+distance*6));
            if(q.depth===1) {
              q.open=now;
              if(now-last>60) {cue('honeyPop',x,q.tint);last=now;}
            }
          }
          const opened=q.depth===1;
          const flow=opened?(reduced.matches?1:Math.min(1,(now-q.open)/660)):0;
          if(opened && flow<1) flowing=true;
          c.save();c.translate(0,7);c.fillStyle='#b85c11';c.fill(shape);c.restore();
          const g=c.createRadialGradient(x-10,y-14,3,x,y,47);
          g.addColorStop(0,opened?'#ffba13':'#fff0a3');
          g.addColorStop(.66,opened?'#e67900':'hsl('+(38+q.tint*8)+' 97% 60%)');
          g.addColorStop(1,opened?'#8a3602':'#d5730e');
          c.fillStyle=g;c.fill(shape);c.strokeStyle='#fff1a8';c.lineWidth=4;c.stroke(shape);
          disk(x,y,31*q.depth,'#a749012e');
          c.beginPath();c.ellipse(x-12,y-15,opened?12:8,4,-.62,0,Math.PI*2);
          c.fillStyle='#fffce1ca';c.fill();
          if(opened) {
            const squeeze=Math.max(0,1-distance/66);
            const dy=flow*32+10*squeeze;
            c.strokeStyle='#ffad06cf';c.lineCap='round';c.lineWidth=15;
            c.beginPath();c.moveTo(x,y+7);c.lineTo(x,y+dy);c.stroke();
            disk(x,y+dy,8+flow*5,'#ffac00');disk(x-4,y+dy-4,3,'#fff5ad');
          }
        }
        if(drip) {
          const t=(now-drip.time)/430;
          if(t>=1 || reduced.matches) drip=null;
          else {
            c.save();c.globalAlpha=1-t;disk(drip.x,drip.y+70*t*t,12-t*5,'#d87500');
            disk(drip.x-3,drip.y+70*t*t-3,3,'#fff4a6');c.restore();
          }
        }
        return !!finger || flowing || !!drip;
      }
    };
  }
  if(kind==='magnet') {
    const beads=Array.from({length:70},(_,i)=>({
      x:55+i%10*59+random()*29,y:48+Math.floor(i/10)*84+random()*46,
      vx:0,vy:0,hue:[205,184,235,34,339][i%5]
    }));
    let finger=null,count=0,previous=0;
    // Chain anchors are sampled by distance along the gesture, not by frame count.
    let mode='gather', nextLink=0, travel=0, lastImpact=-Infinity;
    const chain=[], trail=[];
    const clamp=v=>Math.max(16,Math.min(624,v));
    function trace(p) {
      const point={x:clamp(p.x),y:clamp(p.y)};
      const head=trail[0];
      if(head) {
        const d=Math.hypot(point.x-head.x,point.y-head.y);
        if(d<2) return;
        travel+=d;
      }
      trail.unshift({...point,s:travel});
      while(trail.length>2 && travel-trail[trail.length-2].s>2100) trail.pop();
      finger=point;
    }
    let closed=false,grab=null,rebound=null,settleBudget=0,lastSettle=-Infinity,closeWave=0;
    function canClose() {
      const start=trail[trail.length-1];
      if(!start || travel<245 || travel>2040 || Math.hypot(start.x-finger.x,start.y-finger.y)>48) return false;
      // Enclosed area rejects strokes that simply retrace the same line.
      let area2=0;
      for(let i=1;i<trail.length;i++) {
        const a=trail[i-1],b=trail[i];
        area2+=(a.x-start.x)*(b.y-start.y)-(a.y-start.y)*(b.x-start.x);
      }
      return Math.abs(area2)>travel*travel*.048;
    }
    function anchors(spacing=30,limit=70) {
      const result=[];
      let j=0;
      for(let i=0;i<limit && i*spacing<=travel;i++) {
        const s=travel-i*spacing;
        while(j+1<trail.length && trail[j+1].s>s) j++;
        const a=trail[j],b=trail[j+1]||a;
        const f=(a.s-s)/(a.s-b.s||1);
        result.push({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});
      }
      return result;
    }
    function attach(end,dist) {
      let nearest=null;
      for(const b of beads) if(b.slot===undefined) {
        const d=Math.hypot(end.x-b.x,end.y-b.y);
        if(d<dist) {nearest=b;dist=d;}
      }
      if(!nearest) return false;
      nearest.slot=chain.length;nearest.clicked=false;
      nearest.vx=nearest.vy=0;chain.push(nearest);
      return true;
    }
    function closeLoop() {
      trace(trail[trail.length-1]);
      const n=Math.round(travel/31),targets=anchors(travel/n,n);
      while(chain.length>n) delete chain.pop().slot;
      for(const [i,target] of targets.entries()) {
        if(i===chain.length) attach(target,Infinity);
        Object.assign(chain[i],target);
      }
      closed=true;closeWave=performance.now();loopHint(true);
      cue('loopClose',finger.x,n/70);
      finger=null;
    }
    function deform(g,elapsed=0) {
      for(const b of chain) {
        const gap=Math.abs(b.slot-g.slot);
        const distance=Math.min(gap,chain.length-gap);
        const weight=Math.cos(Math.PI*distance/chain.length)**4;
        const t=Math.max(0,elapsed-distance*9);
        const spring=elapsed>=640?0:Math.exp(-t/105)*Math.cos(t*.026);
        const origin=g.points[b.slot];
        b.x=clamp(origin.x+g.dx*weight*spring);
        b.y=clamp(origin.y+g.dy*weight*spring);
      }
    }
    function dragLoop(p) {
      const dx=p.x-grab.x,dy=p.y-grab.y;
      if(Math.hypot(dx,dy)<10 && !grab.moved) return;
      grab.moved=true;
      if(grab.stretch) {
        const limit=Math.min(155,chain.length*4);
        const scale=Math.min(1,limit/Math.max(1,Math.hypot(dx,dy)));
        grab.dx=dx*scale;grab.dy=dy*scale;finger=p;
        deform(grab);
        const tension=Math.hypot(grab.dx,grab.dy)/limit;
        if(polish) {
          const now=performance.now(), delta=tension-(grab.lastTension??0);
          if(Math.abs(delta)>=.085 && now-(grab.lastStretchCue??-Infinity)>40) {
            grab.lastTension=tension;grab.lastStretchCue=now;
            cue('loopStretch',p.x,tension,undefined,delta>0?1:-1);
          }
        } else if(tension>=grab.step) {
          cue('loopRoll',p.x,tension);
          grab.step=tension+.25;
        }
        return;
      }
      const x=Math.max(grab.left,Math.min(grab.right,dx));
      const y=Math.max(grab.top,Math.min(grab.bottom,dy));
      const stepDist=Math.hypot(x-grab.dx,y-grab.dy);
      grab.distance+=stepDist;
      grab.dx=x;grab.dy=y;finger=p;
      for(const b of chain) {
        b.x=grab.points[b.slot].x+x;b.y=grab.points[b.slot].y+y;
      }
      const now=performance.now();
      const rollMin=polish?24:32, rollGap=polish?58:80;
      if(grab.distance>=rollMin && now-last>rollGap) {
        const amt=polish?Math.min(1,(grab.lastSpeed??0)*.65+grab.distance/85):Math.min(1,grab.distance/100);
        cue('loopRoll',p.x,amt);
        grab.distance=0;last=now;
      }
    }
    function link(now,dt) {
      const targets=anchors();
      if(now>=nextLink && chain.length<targets.length && attach(targets[chain.length],128)) nextLink=now+47;
      if(travel>=200 && travel<=2040) {
        const start=trail[trail.length-1];
        ring(start.x,start.y,29,canClose()?'#fff4a6':'#acfff79c',5);
      }
      const follow=reduced.matches?1:1-Math.exp(-38*dt);
      for(const b of chain) {
        const target=targets[b.slot], dx=target.x-b.x,dy=target.y-b.y;
        b.x+=dx*follow;b.y+=dy*follow;
        if(!b.clicked && Math.hypot(dx,dy)*(1-follow)<17 && now-last>30) {
          b.clicked=true;last=now;
          cue('linkBead',b.x,b.slot/69);
        }
      }
    }
    function paintChain() {
      // Leave a narrow channel around the string, so loose beads never mask a link.
      for(const b of beads) if(b.slot===undefined) {
        for(const q of chain) {
          const dx=b.x-q.x,dy=b.y-q.y,d=Math.hypot(dx,dy);
          if(d>=35) continue;
          const angle=d<.01?b.hue:Math.atan2(dy,dx);
          b.x+=Math.cos(angle)*(35-d);b.y+=Math.sin(angle)*(35-d);
        }
      }
      const tension=polish && grab?.stretch ? Math.min(1,Math.hypot(grab.dx,grab.dy)/Math.max(1,Math.min(155,chain.length*4))) : 0;
      c.lineCap='round';c.lineWidth=7+tension*1.8;
      c.strokeStyle=tension>.05 ? 'hsl('+(170-tension*128)+' 98% '+(81+tension*8)+'% / .84)' : '#a9fff2bc';
      c.beginPath();
      for(const b of chain) {
        if(b.slot && (closed || Math.hypot(b.x-chain[b.slot-1].x,b.y-chain[b.slot-1].y)<48)) c.lineTo(b.x,b.y);
        else c.moveTo(b.x,b.y);
      }
      if(closed) c.closePath();
      c.stroke();
    }
    function repel(p,speed) {
      finger={x:clamp(p.x),y:clamp(p.y)};
      const range=118+speed*55;
      let strength=0;
      for(const b of beads) {
        const dx=b.x-finger.x,dy=b.y-finger.y,d=Math.hypot(dx,dy);
        if(d>=range) continue;
        const push=(1-d/range)**1.35*(540+speed*380)*(reduced.matches ? .42 : 1);
        const a=d>.01?Math.atan2(dy,dx):b.hue;
        const ux=Math.cos(a),uy=Math.sin(a);
        const impulse=Math.max(0,push-b.vx*ux-b.vy*uy);
        b.vx+=ux*impulse;b.vy+=uy*impulse;
        strength=Math.max(strength,impulse);
      }
      const now=performance.now();
      if(strength>45 && now-last>55) {
        last=now;cue('repelBeads',finger.x,Math.min(1,strength/700));
      }
    }
    function strike(b,now,relSpeed) {
      if(mode==='repel') {
        if(now-lastImpact<53) return;
        const speed=Math.hypot(b.vx,b.vy);
        if(speed<95) return;
        lastImpact=now;
        cue('beadImpact',b.x,Math.min(1,speed/560));
        return;
      }
      if(!polish || settleBudget<=0 || now<lastSettle) return;
      const speed=relSpeed??Math.hypot(b.vx,b.vy);
      if(speed<78) return;
      settleBudget--;
      lastSettle=now+62;
      cue('beadSettle',b.x,Math.min(1,speed/400));
    }
    function attract(p) {
      finger=p;
      for(const b of beads) {
        if(b.slot!==undefined || Math.hypot(p.x-b.x,p.y-b.y)>110) continue;
        b.slot=count++;b.clicked=false;
      }
    }
    return {
      setPolish(next) {polish=!!next;},
      setMode(next) {
        if(mode===next) return;
        this.up(true);mode=next;last=lastImpact=-Infinity;settleBudget=0;
      },
      down(p){
        previous=performance.now();
        if(rebound) {deform(rebound,640);rebound=null;}
        if(closed && chain.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<44)) {
          const xs=chain.map(b=>b.x),ys=chain.map(b=>b.y);
          const distances=chain.map(b=>Math.hypot(b.x-p.x,b.y-p.y));
          grab={slot:distances.indexOf(Math.min(...distances)),start:previous,step:.18,
            x:p.x,y:p.y,dx:0,dy:0,distance:0,points:chain.map(({x,y})=>({x,y})),
            left:16-Math.min(...xs),right:624-Math.max(...xs),
            top:16-Math.min(...ys),bottom:624-Math.max(...ys)};
          finger=p;return;
        }
        if(closed) this.up(true);
        if(mode==='chain') trace(p);
        else if(mode==='repel') repel(p,.32);
        else attract(p);
      },
      move(a,b,v){
        if(grab) {grab.lastSpeed=v;dragLoop(b);}
        else if(mode==='chain') trace(b);
        else if(mode==='repel') sweep(a,b,(x,y)=>repel({x,y},v));
        else sweep(a,b,(x,y)=>attract({x,y}));
      },
      up(cancel=false) {
        if(mode==='chain') {
          if(!cancel && !closed && canClose()) {closeLoop();return;}
          if(!cancel && grab?.stretch) {
            const limit=Math.max(1,Math.min(155,chain.length*4));
            const pull=Math.hypot(grab.dx,grab.dy);
            if(pull>9) cue('loopSpring',chain[grab.slot].x,polish?Math.min(1,pull/limit):pull/155,undefined,chain.length/70);
            if(reduced.matches || pull<1) deform(grab,640);
            else rebound={...grab,start:performance.now()};
            finger=grab=null;return;
          }
          if(!cancel && grab?.moved) {grab=null;finger=null;return;}
          if(closed) loopHint(false);
          closed=false;grab=rebound=null;
          if(chain.length && !cancel) {
            cue('unlinkBeads',chain[0].x,chain.length/70);
            if(polish) {settleBudget=Math.min(7,3+Math.floor(chain.length/8));lastSettle=performance.now()+110;}
          }
          for(const b of chain) {
            const prev=chain[b.slot-1]||chain[1]||b;
            const a=Math.atan2(b.y-prev.y,b.x-prev.x)+(b.slot%2?1:-1)*1.45;
            const speed=cancel?0:(reduced.matches?75:155+random()*190);
            b.vx=Math.cos(a)*speed;b.vy=Math.sin(a)*speed;
            delete b.slot;
          }
          chain.length=trail.length=0;nextLink=travel=0;finger=null;return;
        }
        if(count && !cancel) {
          cue('releaseBeads',finger.x,count/70);
          if(polish) {settleBudget=Math.min(6,2+Math.floor(count/10));lastSettle=performance.now()+110;}
        }
        for(const b of beads) if(b.slot!==undefined) {
          const a=b.slot*2.39996;
          b.vx=Math.cos(a)*(165+random()*190);b.vy=Math.sin(a)*(165+random()*190);
          delete b.slot;
        }
        count=0;finger=null;
      },
      draw(now) {
        const dt=Math.max(.001,Math.min(.033,(now-previous)/1000));previous=now;
        wash('#303954','#151c32');
        let moving=false;
        if(finger) {
          const reach=c.createRadialGradient(finger.x,finger.y,0,finger.x,finger.y,125);
          reach.addColorStop(0,mode==='repel'?'#ff916d9e':'#86fff577');reach.addColorStop(1,'#75afff00');
          disk(finger.x,finger.y,125,reach);
          if(mode==='repel') {
            ring(finger.x,finger.y,40,'#ffcca377',3);
            ring(finger.x,finger.y,88,'#ffcca343',2);
          }
          if(mode==='chain' && !closed) link(now,dt);
        }
        if(rebound) {
          const elapsed=now-rebound.start;
          deform(rebound,elapsed);
          if(elapsed>=640) rebound=null;
        }
        if(grab && !grab.moved && !grab.stretch && now-grab.start>=350) {
          grab.stretch=true;grab.lockedAt=now;grab.lastTension=0;grab.lastStretchCue=-Infinity;
          if(polish) cue('loopLock',chain[grab.slot].x,chain.length/70);
        }
        if(grab?.stretch) {
          const q=chain[grab.slot];
          ring(q.x,q.y,23,'#ffdf90',5);
          if(polish && !reduced.matches) {
            if(grab.lockedAt) {
              const lt=(now-grab.lockedAt)/220;
              if(lt<1) {
                moving=true;
                ring(q.x,q.y,23+28*lt,'rgba(255,235,168,'+(0.85*(1-lt))+')',3*(1-lt)+1);
              }
            }
            const limit=Math.max(1,Math.min(155,chain.length*4));
            const ten=Math.min(1,Math.hypot(grab.dx,grab.dy)/limit);
            if(ten>.06 && chain.length>=3) {
              // Delicate magnetic field arcs connecting the pulled bead to its neighbors.
              const prev=chain[(grab.slot-1+chain.length)%chain.length];
              const next=chain[(grab.slot+1)%chain.length];
              const arcHue=170-ten*135;
              c.save();c.strokeStyle='hsl('+arcHue+' 100% 80% / '+(0.28+ten*0.48)+')';
              c.lineWidth=1.6+ten*1.8;
              for(const nb of [prev,next]) {
                const mx=(q.x+nb.x)*.5, my=(q.y+nb.y)*.5;
                const nx=-(nb.y-q.y)*.18*ten, ny=(nb.x-q.x)*.18*ten;
                c.beginPath();c.moveTo(q.x,q.y);c.quadraticCurveTo(mx+nx,my+ny,nb.x,nb.y);c.stroke();
                c.beginPath();c.moveTo(q.x,q.y);c.quadraticCurveTo(mx-nx,my-ny,nb.x,nb.y);c.stroke();
              }
              c.restore();
            }
          }
        }
        if(chain.length) paintChain();
        for(const b of beads) {
          if(b.slot!==undefined) {
            if(mode==='chain') continue;
            const a=b.slot*2.39996,r=15*Math.sqrt(b.slot);
            const dx=finger.x+Math.cos(a)*r-b.x,dy=finger.y+Math.sin(a)*r-b.y;
            const follow=reduced.matches?1:1-Math.exp(-19*dt);
            b.x+=dx*follow;b.y+=dy*follow;
            if(!b.clicked && Math.hypot(dx,dy)<24 && now-last>28) {
              b.clicked=true;cue('clickBead',b.x,b.slot/70);last=now;
            }
          } else {
            b.x+=b.vx*dt;b.y+=b.vy*dt;
            const damping=Math.exp(-(reduced.matches?18:4.1)*dt);
            b.vx*=damping;b.vy*=damping;
            if(Math.hypot(b.vx,b.vy)>2) moving=true;
          }
        }
        // Resolve contacts on release so the last gathered cluster stays playable.
        for(let i=0;i<beads.length;i++) {
          const b=beads[i];
          if(b.slot===undefined) for(let j=0;j<i;j++) {
            const q=beads[j],dx=b.x-q.x,dy=b.y-q.y,d=Math.hypot(dx,dy);
            if(q.slot!==undefined || d>=27 || !d) continue;
            if(mode==='repel') {
              const relative=((b.vx-q.vx)*dx+(b.vy-q.vy)*dy)/d;
              if(relative<0) {
                strike(Math.hypot(b.vx,b.vy)>Math.hypot(q.vx,q.vy)?b:q,now);
                const impulse=-.78*relative/d;
                b.vx+=dx*impulse;b.vy+=dy*impulse;q.vx-=dx*impulse;q.vy-=dy*impulse;
              }
            } else if(polish && settleBudget>0) {
              const relative=((b.vx-q.vx)*dx+(b.vy-q.vy)*dy)/d;
              if(relative<-75) strike(b,now,-relative);
            }
            const k=(27-d)/d*.5;
            b.x+=dx*k;b.y+=dy*k;q.x-=dx*k;q.y-=dy*k;
          }
          if(b.x<15 || b.x>625 || b.y<15 || b.y>625) strike(b,now);
          if(b.x<15 || b.x>625) b.vx*=-.55;
          if(b.y<15 || b.y>625) b.vy*=-.55;
          b.x=Math.min(625,Math.max(15,b.x));b.y=Math.min(625,Math.max(15,b.y));
        }
        // Draw attached beads last, including when the path doubles back.
        const ordered=chain.length ? beads.filter(b=>b.slot===undefined).concat(chain) : beads;
        const cwAge=polish && closed && closeWave && !reduced.matches ? (now-closeWave)/380 : 2;
        if(cwAge<1) moving=true;
        for(const b of ordered) {
          if(chain.length && b.slot===undefined) c.globalAlpha=.68;
          if(mode==='chain' && b.slot!==undefined) {
            let glow='#adfff1', gw=3;
            if(cwAge<1) {
              const phase=Math.abs(((b.slot/Math.max(1,chain.length))-cwAge+1)%1);
              if(phase<.16) {glow='#ffffff';gw=4.8;}
            }
            if(polish && rebound && !reduced.matches) {
              const gap=Math.abs(b.slot-rebound.slot);
              const dist=Math.min(gap,chain.length-gap);
              const wt=(now-rebound.start)-dist*9;
              if(wt>0 && wt<150) {glow='rgba(255,244,188,'+(0.92-wt/180)+')';gw=4.5;}
            }
            ring(b.x,b.y,17,glow,gw);
          }
          const g=c.createRadialGradient(b.x-5,b.y-6,1,b.x,b.y,15);
          g.addColorStop(0,'white');g.addColorStop(.24,'hsl('+b.hue+' 70% 78%)');
          g.addColorStop(.59,'hsl('+b.hue+' 47% 41%)');g.addColorStop(.82,'#101828');g.addColorStop(1,'#ccf1ff');
          disk(b.x,b.y+4,15,'#0005');disk(b.x,b.y,15,g);
          if(polish) {
            // Sharp metallic specular pinpoint + subtle bottom rim reflection.
            disk(b.x-5,b.y-6,3.2,'#ffffffdd');
            c.beginPath();c.arc(b.x,b.y,12,.35,1.45);
            c.strokeStyle='#b8f3ff55';c.lineWidth=1.8;c.stroke();
          }
          c.globalAlpha=1;
        }
        return !!finger || !!rebound || moving;
      }
    };
  }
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
    function hit(x,y,dx=0,dy=0,v=0) {
      for(let i=balloons.length-1;i>=0;i--) {
        const b=balloons[i];
        if(((x-b.x)/(b.r+4))**2+((y-b.y)/(b.r*1.17+4))**2>1) continue;
        balloons.splice(i,1);
        const length=Math.hypot(dx,dy)||1;
        bursts.push({...b,at:clock,dx:dx/length*v*95,dy:dy/length*v*95});
        cue('balloon',b.x,(66-b.r)/20,b.h,v);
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
      move(a,b,v){sweep(a,b,(x,y)=>hit(x,y,b.x-a.x,b.y-a.y,v));},up,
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
            c.save();c.translate(b.x+Math.cos(a)*r+b.dx*t,b.y+Math.sin(a)*r+78*t*t+b.dy*t);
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
    let pressed=null;
    function yieldBubble(v) {
      if(!pressed) return;
      const b=pressed;pressed=null;
      pop(b.x,b.y,v);
    }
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
        else if(b) pressed={...b,start:performance.now()};
      },
      move(a,b,v) {
        if(pressed && Math.hypot(b.x-pressed.x,b.y-pressed.y)<38) return;
        yieldBubble(v);
        if(hold && Math.hypot(b.x-hold.x,b.y-hold.y)>42) up();
        sweep(a,b,(x,y)=>pop(x,y,v));
      },
      up(cancel=false) {
        if(!cancel && pressed) yieldBubble(Math.min(1,(performance.now()-pressed.start)/155));
        pressed=null;up();
      },
      draw(now) {
        if(pressed && now-pressed.start>=155) yieldBubble(1);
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
            c.save();
            if(pressed && pressed.x===x && pressed.y===y && !reduced.matches) {
              const t=(now-pressed.start)/155;
              c.translate(x,y);c.scale(1+.09*t,1-.43*t);c.translate(-x,-y);
            }
            const g=c.createRadialGradient(x-11,y-16,1,x,y,39);
            g.addColorStop(0,'#efffff');g.addColorStop(.48,'#bce9f9');g.addColorStop(.86,'#5997c4');g.addColorStop(1,'#e7ffff');
            disk(x,y,39,g);disk(x-14,y-17,8,'#fff');disk(x-3,y-24,3,'#fff');
            c.beginPath();c.arc(x,y,29,.55,1.61);c.strokeStyle='#fbfffcb0';c.lineWidth=4;c.stroke();c.restore();
          }
        }
        if(hold && progress(now)>=1) {
          moving=true;cue('refill',hold.x);up();bubbles.forEach(b=>b.at=null);
          hint('タップか横なぞり。しぼんだ粒を長押しで復活','Pop or swipe. Hold a flat bubble to refill.');
        }
        return moving || !!hold || !!pressed;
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
      let area2=0, cx=0, cy=0;
      for(let k=0;k<4;k++) {
        const [x0,y0]=corners[k], [x1,y1]=corners[(k+1)%4];
        area2+=x0*y1-x1*y0; cx+=x0; cy+=y0;
      }
      const size=Math.max(.65,Math.min(1.45,Math.abs(area2)/(2*128*128)));
      cells.push({path,corners,cx:cx/4,cy:cy/4,size,phase:0,shade:random()});
    }
    const visited=new Set(), mist=[];
    let scoring=null, lastSettle=-Infinity;
    function makeShards(cell,x,y,v) {
      const shards=[];
      for(let i=0;i<6;i++) {
        const [kx,ky]=cell.corners[i%4];
        const mx=(kx+x)*.5+(random()-.5)*22, my=(ky+y)*.5+(random()-.5)*22;
        const a=Math.atan2(my-y,mx-x)+(random()-.5)*.45;
        const spd=(38+random()*62)*(0.75+v*.45);
        shards.push({
          x:mx, y:my, vx:Math.cos(a)*spd, vy:Math.sin(a)*spd-28-random()*32,
          rot:random()*6.28, spin:(random()-.5)*5.5,
          w:13+random()*14, h:8+random()*10,
          land:175+random()*95, bob:random()*6.28, landed:false
        });
      }
      return shards;
    }
    function hit(x,y,v) {
      const cell=cells.find(q=>c.isPointInPath(q.path,x,y));
      if(!cell || visited.has(cell)) return;
      visited.add(cell);
      cell.at=performance.now();
      if(!cell.phase) {
        cell.x=x;cell.y=y;cell.phase=1;cell.speed=v;cell.creaks=0;
        hint('ひびをもう一度押すか、長押しで割る','Tap a crack again or hold to break through.');
        if(cell.at-last>30) {cue('fissure',x,v,polish?cell.size:undefined);last=cell.at;}
      } else {
        const breaking=cell.phase===1;
        cell.broke=breaking;cell.phase=2;waves.push({x,y,at:cell.at,strength:breaking?1:.65});
        if(breaking && polish) {
          cell.shards=makeShards(cell,x,y,v);
          if(!reduced.matches) {
            for(let m=0;m<9;m++) {
              const a=random()*6.28, sp=45+random()*95;
              mist.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-25,at:cell.at,r:1.6+random()*2.4});
            }
          }
        }
        if(breaking || cell.at-last>70) {
          const nearby=!breaking && polish && cells.some(q=>q.phase<2 && Math.hypot(q.cx-x,q.cy-y)<180);
          cue(breaking?'thaw':'water',x,v,polish?cell.size:undefined,nearby?1:0);
          last=cell.at;
        }
      }
    }
    return {
      setPolish(next) {polish=!!next;},
      down(p){
        visited.clear();hit(p.x,p.y,.35);
        const cell=[...visited][0];
        scoring=cell?.phase===1?cell:null;
      },
      move(a,b,v){
        if(scoring && Math.hypot(b.x-scoring.x,b.y-scoring.y)>20) scoring=null;
        sweep(a,b,(x,y)=>hit(x,y,v));
      },
      up(){scoring=null;},
      draw(now) {
        if(scoring) {
          const held=now-scoring.at;
          if(polish && held>=145 && scoring.creaks===0) {
            scoring.creaks=1;cue('iceCreak',scoring.x,.38,scoring.size);
          } else if(polish && held>=285 && scoring.creaks===1) {
            scoring.creaks=2;cue('iceCreak',scoring.x,.85,scoring.size);
          }
          if(held>=420) {
            visited.delete(scoring);hit(scoring.x,scoring.y,1);scoring=null;
          }
        }
        wash('#388eae','#10365c');
        if(polish) {
          // Soft underwater caustic light ribbons revealed as ice breaks away.
          const phase=reduced.matches?0:now*.0009;
          c.save();c.strokeStyle='rgba(202,252,255,.11)';c.lineWidth=18;c.lineCap='round';
          for(let k=0;k<6;k++) {
            const y0=65+k*105;
            c.beginPath();
            c.moveTo(-20,y0+Math.sin(phase+k)*18);
            c.bezierCurveTo(210,y0-28*Math.cos(phase*1.1+k),430,y0+28*Math.sin(phase*.9+k),660,y0+Math.cos(phase+k)*16);
            c.stroke();
          }
          c.restore();
        }
        for(let i=0;i<62;i++) {
          const drift=polish && !reduced.matches ? ((now*.012*(1+i%3))%640) : 0;
          ring((i*347)%640,((i*197)-drift+6400)%640,2+i%7,'#b4faff55',1.5);
        }
        let moving=polish && !reduced.matches && cells.some(q=>q.phase===2);
        for(const q of cells) {
          if(q.phase===2) {
            if(polish && q.shards && q.broke && !reduced.matches) {
              const elapsed=now-q.at;
              if(elapsed<920) {
                moving=true;
                for(let si=0;si<q.shards.length;si++) {
                  const sh=q.shards[si];
                  if(elapsed>=sh.land && !sh.landed) {
                    sh.landed=true;
                    const lt=sh.land/1000;
                    sh.rx=sh.x+sh.vx*lt; sh.ry=sh.y+sh.vy*lt+190*lt*lt;
                    if(si===0) {
                      waves.push({x:sh.rx,y:sh.ry,at:now,strength:.45});
                      if(now-lastSettle>135) {
                        lastSettle=now;
                        cue('iceSettle',sh.rx,Math.min(1,q.size*.72),q.size);
                      }
                    }
                  }
                  const alpha=elapsed<sh.land ? .92 : Math.max(0,.84*(1-(elapsed-sh.land)/(920-sh.land)));
                  if(alpha<=.01) continue;
                  let px,py,rot;
                  if(elapsed<sh.land) {
                    const lt=elapsed/1000;
                    px=sh.x+sh.vx*lt; py=sh.y+sh.vy*lt+190*lt*lt; rot=sh.rot+sh.spin*lt;
                  } else {
                    const bt=(elapsed-sh.land)/1000;
                    px=sh.rx+sh.vx*.14*bt;
                    py=sh.ry+Math.sin(bt*9+sh.bob)*3.2+bt*8;
                    rot=sh.rot+sh.spin*(sh.land/1000)+Math.sin(bt*6+sh.bob)*.14;
                  }
                  c.save();c.translate(px,py);c.rotate(rot);c.globalAlpha=alpha;
                  c.beginPath();c.moveTo(-sh.w*.5,-sh.h*.3);c.lineTo(sh.w*.55,-sh.h*.45);
                  c.lineTo(sh.w*.35,sh.h*.55);c.lineTo(-sh.w*.45,sh.h*.35);c.closePath();
                  c.fillStyle='#dffbff';c.fill();
                  c.strokeStyle='#ffffffcc';c.lineWidth=1.4;c.stroke();
                  c.restore();
                }
              }
              continue;
            }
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
            const dur=scoring===q?370:(polish?Math.max(115,195-(q.speed||.35)*75):170);
            const t=reduced.matches?1:Math.min(1,(now-q.at)/dur);
            if(scoring===q) moving=true;
            if(t<1) moving=true;
            if(polish && !reduced.matches && now-q.at<160) {
              const st=(now-q.at)/160;
              ring(q.x,q.y,8+st*30,'rgba(255,255,255,'+(.7*(1-st))+')',2.5*(1-st)+.5);
            }
            const jitter=polish && scoring===q && !reduced.matches ? Math.sin(now*.09)*1.6*t : 0;
            c.beginPath();
            q.corners.forEach(([x,y],i)=>{
              const dx=(x-q.x)*t,dy=(y-q.y)*t;
              c.moveTo(q.x+jitter,q.y-jitter*.6);c.lineTo(q.x+dx*.36+7+jitter,q.y+dy*.4);
              c.lineTo(q.x+dx*.65,q.y+dy*.63-6);c.lineTo(q.x+dx,q.y+dy);
              c.moveTo(q.x+dx*.36+7,q.y+dy*.4);c.lineTo(q.x+dx*.42+18,q.y+dy*.62);
              if(polish && t>.45) {
                const bt=(t-.45)/.55;
                c.moveTo(q.x+dx*.65,q.y+dy*.63-6);
                c.lineTo(q.x+dx*.65+(i%2?14:-14)*bt,q.y+dy*.63+(i%2?-11:12)*bt);
              }
            });
            c.strokeStyle='#206086';c.lineWidth=6;c.stroke();c.strokeStyle='white';c.lineWidth=2.6;c.stroke();
            if(polish && scoring===q && !reduced.matches && t>.2 && t<1) {
              for(const [x,y] of q.corners) {
                disk(q.x+(x-q.x)*t,q.y+(y-q.y)*t,3,'#ffffffdd');
              }
            }
          }
          c.restore();
        }
        while(mist.length && now-mist[0].at>340) mist.shift();
        if(polish && !reduced.matches) for(const m of mist) {
          const mt=(now-m.at)/340;
          moving=true;
          disk(m.x+m.vx*mt*.35,m.y+m.vy*mt*.35+42*mt*mt,m.r*(1-mt*.6),'rgba(240,254,255,'+(.85*(1-mt))+')');
        }
        while(waves.length && now-waves[0].at>840) waves.shift();
        for(const w of waves) {
          const t=(now-w.at)/840;
          if(reduced.matches) continue;
          moving=true;
          const s=w.strength??1;
          for(let i=0;i<3;i++) ring(w.x,w.y,4+t*(55+i*44)*s,'rgba(227,255,255,'+(.8*s*(1-t))+')',(3-i*.7)*s);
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
  const loose=new Uint8Array(heights.length);
  const falling=new Map();
  let cut=false;
  function separate() {
    if(!cut) return;
    cut=false;
    // Four-way connectivity lets two partial strokes join into a single cut.
    const seen=new Uint8Array(heights.length),parts=[];
    for(let k=0;k<heights.length;k++) {
      if(seen[k] || loose[k] || heights[k]<.39) continue;
      const part=[k];seen[k]=1;
      for(let j=0;j<part.length;j++) {
        const i=part[j], col=i%size;
        for(const q of [i-size,i+size,col?i-1:-1,col<size-1?i+1:-1]) {
          if(q>=0 && q<heights.length && !seen[q] && !loose[q] && heights[q]>=.39) {part.push(q);seen[q]=1;}
        }
      }
      parts.push(part);
    }
    if(parts.length<2) return;
    parts.sort((a,b)=>b.length-a.length);
    const now=performance.now();
    let sum=0,total=0;
    for(const part of parts.slice(1)) {
      if(part.length<18) continue;
      for(const i of part) {
        loose[i]=1;sum+=i%size;total++;
        const delay=(i/size)*1.65+random()*88;
        falling.set(i,{start:now+delay,from:heights[i]});
      }
    }
    if(total) {
      cue('collapse',64+sum/total*3.2,Math.min(1,Math.sqrt(total)/88));
      hint('崩れた砂を指でならす。長押しで元通り','Smooth the loose sand. Hold to rebuild.');
    }
  }
  function carve(x,y,v) {
    const u=(x-64)/3.2,w=(y-64)/3.2;
    let changed=false, brushing=false;
    for(let j=Math.max(0,Math.floor(w-12));j<=Math.min(159,w+12);j++)
      for(let i=Math.max(0,Math.floor(u-12));i<=Math.min(159,u+12);i++) {
        const k=j*size+i,d=Math.hypot(i-u,j-w)+grit[k]*1.8;
        if(d>11) continue;
        const h=heights[k];
        if(loose[k]) {
          if(falling.has(k)) continue;
          brushing=true;
          heights[k]=.21+grit[k]*.06;
        } else {
          heights[k]=d<8?Math.min(h,.08+.92*(d/8)**1.8):h<.39?h:Math.min(1.24,h+.035);
          if(h>=.39 && heights[k]<.39) cut=true;
        }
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
    if(changed && now-last>54) {cue(brushing?'brush':'slice',x,v);last=now;}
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
    up(cancel=false){if(hold && !cancel) carve(hold.x,hold.y,.2);
      if(!cancel) separate();
      cut=false;up();packing=false;},
    draw(now) {
      wash('#ffe8c7','#e5b580');
      for(const [i,q] of falling) {
        const t=reduced.matches?1:Math.min(1,(now-q.start)/195);
        if(t<0) continue;
        heights[i]=q.from+(.29+grit[i]*.35-q.from)*t*t;
        dirty=true;
        if(t===1) falling.delete(i);
      }
      if(dirty) {
        for(let i=0;i<heights.length;i++) {
          const h=heights[i],left=i%size?heights[i-1]:h;
          const s=(h-left+h-(heights[i-size]??h))*(loose[i]?64:115);
          const light=grit[i]*41+Math.max(-63,Math.min(64,s));
          // Keep loose grains golden as the surface drops below the cut edge.
          const lift=loose[i]?Math.max(0,1-h)*75:0;
          const k=4*i;
          pixels.data[k]=123+113*h+light+lift;
          pixels.data[k+1]=66+114*h+light+lift*.92;
          pixels.data[k+2]=45+69*h+light+lift*.59;
          pixels.data[k+3]=255;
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
        grains.length=0;loose.fill(0);falling.clear();cut=false;
        hint('端まで切ると崩れるよ。長押しで元通り','Cut all the way across. Hold to rebuild.');
        cue('compact',hold.x);heights.fill(1);dirty=true;packing=true;up();
      }
      return !!hold || dirty || grains.length>0 || falling.size>0;
    }
  };
};

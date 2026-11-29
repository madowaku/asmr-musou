import {scaleHz} from '../resonance/orchestra-sound.js'
import {pitch} from '../resonance/glass.js'
import {threadHalf} from '../resonance/materials.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const branches=()=>[{x:.34,y:.55,half:.21,slope:.16},{x:.65,y:.72,half:.26,slope:-.26}]
export function ecosystem(emit){
 let rails=branches(),signals=[],ripples=[],activity=-Infinity,contacts=new Set(),drag=null,lastTune=0,budget=[]
 let shell=null,heldSince=0,chorus=0
 function reset(){rails=branches();signals=[];ripples=[];contacts.clear();activity=-Infinity;drag=null;shell=null;chorus=0;budget=[]}
 function voice(m,hz,x,delay,gain=.29,duration=.93){
   const at=performance.now()+delay*1000
   budget=budget.filter(v=>v>performance.now()-550)
   if(budget.filter(v=>Math.abs(v-at)<280).length>=5)return
   budget.push(at);emit(m,hz,clamp(x,0,1),delay,gain,duration)
 }
 function trail(a,b,delay,life=.5){
   signals.push({a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},at:performance.now()+delay*1000,life})
   if(signals.length>48)signals.shift()
 }
 function around(o,nodes){return nodes.filter(n=>n!==o&&n.mat===o.mat).sort((a,b)=>distance(a,o)-distance(b,o))}
 function strike(o,nodes,d=0){
   const t=performance.now()+1000*d,other=around(o,nodes);activity=t
   if(o.mat===1){
     const r={x:o.x,y:o.y,at:t,n:o.n}
     for(const prev of ripples.slice(-4)){
       const apart=distance(prev,r),speed=.20
       if(apart<.018||apart<speed*Math.abs(t-prev.at)/1000)continue
       const age=(apart/speed-(t-prev.at)/1000)/2
       if(age<0||age>1.2||(t-prev.at)/1000+age>1.2)continue
       const x=r.x+(prev.x-r.x)*age*speed/apart
       const meeting={x,y:r.y+(prev.y-r.y)*age*speed/apart}
       trail(meeting,meeting,d+age,.24)
       ;[0,2,4].forEach((n,i)=>voice(1,scaleHz((r.n+prev.n)%4+n),x,d+age+i*.035,.24/(1+i*.24)))
       break
     }
     ripples.push(r);if(ripples.length>10)ripples.shift()
   }
   if(o.mat===4)contacts.clear()
   if(o.mat===2){
     for(const [i,n] of other.slice(0,2).entries()){
       const dt=d+.14+i*.095;trail(o,n,d,.18+i*.09);voice(2,scaleHz((o.i+n.i)%8),n.x,dt)
       const end=around(n,nodes).find(v=>v!==o&&v.group!==o.group)
       if(end){trail(n,end,dt,.32);voice(2,scaleHz((o.i+end.i+2)%9),end.x,dt+.32,.20)}
     }
   }
   if(o.mat===3&&other.length){
     const bud=other.find(n=>!n.bloom)||other[0];bud.bloom=(bud.bloom||0)%3+1
     trail(o,bud,d,.36);voice(3,scaleHz((bud.n+bud.bloom*2)%10),bud.x,d+.36,.36,1.22)
   }
 }
 function echo(notes,nodes){
   if(!notes.length)return
   const first=notes[0].at
   for(const n of notes.slice(0,4)){
     const target=nodes.filter(o=>o.mat===0).sort((a,b)=>Math.abs(b.x-n.x)-Math.abs(a.x-n.x))[0]
     if(!target)continue
     const delay=.42+Math.min(1.7,(n.at-first)/1000)
     trail(n,target,delay-.32,.32);voice(0,n.hz,target.x,delay,.32,1.15)
   }
 }
 function grab(p,nodes,w,h,stage){
   if(stage===7||stage===8){
     for(const b of rails){if(Math.hypot((p.x-b.x-b.half)*w,(p.y-b.y-b.half*b.slope)*h)<20){drag={b};return true}}
   }
   if(nodes.some(o=>o.mat===5&&Math.hypot((p.x-o.x)*w,(p.y-o.y)*h)<10))return false
   for(const o of nodes.filter(n=>n.mat===5&&n.i%3===2)){
     const dx=(p.x-o.x)*w,dy=(p.y-o.y)*h
     if(Math.hypot(dx-threadHalf(o),dy-(o.bend||0))<12&&dx>7){drag={o};lastTune=-Infinity;tune(p,w,h);return true}
   }
   return false
 }
 function tune(p,w,h){
   if(!drag)return
   if(drag.b){drag.b.slope=clamp((p.y-drag.b.y)/drag.b.half,-.78,.78);return}
   const o=drag.o
   o.half=clamp((p.x-o.x)*w,9,52);o.bend=clamp((p.y-o.y)*h,-24,24)
   o.tuned=pitch(clamp(.82-o.half/65+Math.abs(o.bend)/70,0,1),2)
   if(performance.now()-lastTune>110){voice(5,o.tuned,o.x,0,.32,.68);lastTune=performance.now()}
 }
 function frame(g,nodes,p,t,w,h,stage){
   const local=m=>stage===m||stage===8
   g.save();g.lineWidth=1.35
   if(local(7))for(const b of rails){
     g.strokeStyle='#d6c98a';g.beginPath();g.moveTo((b.x-b.half)*w,(b.y-b.half*b.slope)*h);g.lineTo((b.x+b.half)*w,(b.y+b.half*b.slope)*h);g.stroke()
     g.fillStyle='#e8d9a3';g.beginPath();g.arc((b.x+b.half)*w,(b.y+b.half*b.slope)*h,5,0,7);g.fill()
   }
   for(const o of nodes){
     if(o.mat===7)o.ecoRails=rails
     if(o.mat===4){o.x+=.032*Math.sin(t*.0017+o.i*.7);o.y+=.014*Math.cos(t*.001+o.i)}
     if(o.mat===3){g.strokeStyle='#e4bad6';g.beginPath();g.ellipse(o.x*w+7,o.y*h-6,o.bloom?5+o.bloom:2,o.bloom?6:3,.4,0,7);g.stroke()
       if(o.bloom){for(let j=0;j<5;j++){const a=j*Math.PI*2/5;g.beginPath();g.ellipse(o.x*w+7+Math.cos(a)*6,o.y*h-6+Math.sin(a)*6,3,2,a,0,7);g.stroke()}}}
     if(o.mat===5&&o.i%3===2){g.fillStyle='#ffde8f';g.beginPath();g.arc(o.x*w+threadHalf(o),o.y*h+(o.bend||0),3.8,0,7);g.fill()}
   }
   if(local(4)){
     const bubbles=nodes.filter(n=>n.mat===4),touching=new Set()
     bubbles.forEach((a,i)=>bubbles.slice(i+1).forEach(b=>{
       const key=a.i+':'+b.i
       if(Math.hypot((a.x-b.x)*w,(a.y-b.y)*h)>15+(a.i%4)+(b.i%4))return
       touching.add(key);if(t-activity<1850&&!contacts.has(key)){trail(a,b,0,.16);voice(4,scaleHz(b.n),b.x,.16,.25,.63)}
     }));contacts=touching
   }
   const closest=p?nodes.filter(o=>o.mat===6&&distance(o,p)<.085).sort((a,b)=>distance(a,p)-distance(b,p))[0]:null
   if(closest!==shell){shell=closest;heldSince=t;chorus=0}
   if(shell&&chorus<3&&t-heldSince>450+chorus*460){
     const n=around(shell,nodes)[chorus%Math.max(1,around(shell,nodes).length)]||shell
     trail(shell,n,0,.38);voice(6,scaleHz(shell.n%3-4+chorus*2),n.x,.38,.34,1.65);chorus++
   }
   ripples=ripples.filter(r=>t-r.at<1200)
   for(const r of ripples){const age=(t-r.at)/1000;if(age<=0)continue;g.strokeStyle='rgba(153,226,252,'+(1-age/1.2)*.7+')';g.beginPath();g.ellipse(r.x*w,r.y*h,age*.20*w,age*.20*h,0,0,7);g.stroke()}
   signals=signals.filter(s=>t<s.at+s.life*1000)
   for(const s of signals){const u=(t-s.at)/(s.life*1000);if(u<0)continue;g.strokeStyle='#dfdab485';g.fillStyle='#fff2ce';g.beginPath();g.moveTo(s.a.x*w,s.a.y*h);g.lineTo(s.b.x*w,s.b.y*h);g.stroke();g.beginPath();g.arc((s.a.x+(s.b.x-s.a.x)*u)*w,(s.a.y+(s.b.y-s.a.y)*u)*h,3,0,7);g.fill()}
   g.restore()
 }
 return {reset,strike,echo,grab,tune,frame,drop(){drag=null},get adjusting(){return Boolean(drag)}}
}

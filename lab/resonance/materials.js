import {seedPath} from './seed-path.js'
import {scaleHz} from './orchestra-sound.js'
const tau=Math.PI*2
export const hints=[
 '結晶の大きさでベルの高さが変わります。','水滴が弾けると、小粒の水音が返ります。',
 '鉱石がほどけると、短い階段状の音がこぼれます。','花びらが順に開き、柔らかな音が重なります。',
 '大きい泡は低く、小さい泡は高く。隣の泡にも波が伝わります。',
 '光の弦を拾い、引いて離す。長い弦は低く、張るほど高く響きます。',
 '同じ貝を繰り返し鳴らすと、三層の内側へ響きます。',
 '実からこぼれた種は、庭の縁に落ちて跳ねるたびに鳴ります。'
]
const ink=['#a9e4ff','#79e5d5','#ffc980','#eeb7dd','#a1f3ee','#ffdf9f','#c3b2fa','#c7e48e']
export const size=o=>.25+.75*((o.i*7+3)%13)/12
export const threadHalf=o=>o.half??(10+size(o)*13)
export function threadDistance(o,p,w,h){
 const dx=Math.max(0,Math.abs((o.x-p.x)*w)-threadHalf(o))
 return Math.hypot(dx,(o.y-p.y)*h)/Math.min(w,h)
}
// Each segment ends at a tine or the ground. Drawing and sound use the same impact times.
function scatter(o,index,hero){
 const floor=.90, gravity=1.8
 let y=hero===3?Math.max(.08,o.y-.29):o.y,vy=-.16-.12*index,t=0
 const vx=(index%2?1:-1)*(.055+.021*index)
 const segments=[]
 for(let bounce=0;bounce<3;bounce++){
   let surface=floor,duration=(-vy+Math.sqrt(vy*vy+2*gravity*(floor-y)))/gravity
   for(const rail of [.54,.73]){
     if(rail<=y+.01)continue
     const crossing=(-vy+Math.sqrt(vy*vy+2*gravity*(rail-y)))/gravity
     const raw=o.x+vx*(t+crossing),cx=1-Math.abs(1-((raw%2+2)%2))
     if(crossing<duration&&Math.cos(cx*Math.PI*8)>.25){duration=crossing;surface=rail;break}
   }
   const end=t+duration,raw=o.x+vx*end, x=1-Math.abs(1-((raw%2+2)%2))
   segments.push({t,end,y,vy,vx,x,surface});vy=-(vy+gravity*duration)*.50;y=surface;t=end
 }
 return segments
}
export function excite(mat,o,hero,tension,layer,delay,emit,effects){
 const s=size(o),pitch=Math.round((1-s)*6),degree=o.bloom?(o.n+o.bloom*2)%8:o.n%5
 const sound=(n,dt,weight,life,pan=o.x)=>emit(mat,scaleHz(n),pan,delay+dt,weight,life)
 const effect={mat,x:o.x,y:o.y,start:performance.now()+delay*1000,s,layer,life:1}
 if(mat===0)sound(pitch,0,.56,1.42)
 if(mat===1){sound(degree,0,.54,.55);sound(degree+5,.09,.22,.3)}
 if(mat===2||mat===3){[0,2,4].forEach((d,i)=>sound(degree+d,i*(mat===2?.105:.18),.48/(1+i*.6),mat===2?.51:1.1))}
 if(mat===4){sound(pitch,0,.57,.63);sound(pitch+3,.115,.16,.34)}
 if(mat===5){
   const base=(o.tuned||scaleHz(pitch))*2**(tension*.45)
   for(let i=0;i<(hero===1?4:2);i++)emit(mat,base*2**(i/12),o.x,delay+i*.041,.51/(1+i*.27),.87)
 }
 if(mat===6){const root=degree-5-layer;[0,3,5,7].slice(0,2+layer).forEach((d,i)=>sound(root+d,i*.071,.58/(1+i*.6),1.48+i*.13));effect.life=1.55}
 if(mat===7){
   effect.seeds=Array.from({length:hero===3?4:2},(_,j)=>o.ecoRails?seedPath(o,j,hero,o.ecoRails):scatter(o,j,hero))
   effect.seeds.forEach((segments,j)=>segments.forEach((seg,i)=>sound(degree+(j+i)%6+(o.ecoRails?Math.round(seg.x*4):(seg.surface<.8?2:0)),seg.end,.47/(1+i*.77+j*.23),.43,seg.x)))
   effect.life=Math.max(...effect.seeds.map(a=>a.at(-1).end))+.08
 }
 effects.push(effect);if(effects.length>120)effects.shift()
}
export function glyph(g,mat,o,x,y,t,stretch){
 const s=size(o),r=6+s*8
 g.save();g.translate(x,y);g.strokeStyle=ink[mat];g.fillStyle=ink[mat];g.lineWidth=1.35
 const arc=(dx,dy,rad,a=0,b=tau)=>{g.beginPath();g.arc(dx,dy,rad,a,b);g.stroke()}
 if(mat===0||mat===2){g.beginPath();g.moveTo(0,-r);g.lineTo(r*.77,0);g.lineTo(0,r);g.lineTo(-r*.77,0);g.closePath();g.stroke();if(mat===2)for(let j=-1;j<=1;j++){g.fillRect(j*3,-4,1,8+j*2)}}
 if(mat===1||mat===4){g.globalAlpha*=.32;g.beginPath();g.arc(0,0,r,0,tau);g.fill();g.globalAlpha=Math.min(1,g.globalAlpha/.32);arc(0,0,r);arc(-1,-1,r*.67,3.6,4.9);if(mat===4)arc(r*.77,r*.55,r*.37)}
 if(mat===3){for(let j=0;j<5;j++){g.rotate(tau/5);g.beginPath();g.ellipse(0,-5,3,6,0,0,tau);g.stroke()}}
 if(mat===5){const l=threadHalf(o);g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(0,stretch*22,l,o.bend||0);g.stroke();arc(-l,0,2);arc(l,o.bend||0,2)}
 if(mat===6){const layers=3-(o.layer||0);g.beginPath();for(let j=0;j<70;j++){const a=j/69*tau*layers,rr=(2+j/69*r)*(.72+.09*layers);const px=Math.cos(a)*rr,py=Math.sin(a)*rr;if(j)g.lineTo(px,py);else g.moveTo(px,py)}g.stroke()}
 if(mat===7){g.beginPath();g.ellipse(0,0,r*.72,r,-.45,0,tau);g.stroke();for(let j=-1;j<=1;j++)g.fillRect(j*3,-2+j*j,2,4)}
 g.restore()
}
export function drawTails(g,effects,t,w,h,polished=false){
 for(let i=effects.length-1;i>=0;i--){
   const e=effects[i],age=(t-e.start)/1000
   if(age<0)continue
   if(age>e.life){effects.splice(i,1);continue}
   g.save();g.globalAlpha=Math.max(0,1-age/e.life);g.strokeStyle=ink[e.mat];g.fillStyle=ink[e.mat]
   if(e.seeds){for(const path of e.seeds){
     if(polished){
       const impact=path.findLast(step=>step.end<=age)
       const elapsed=impact?age-impact.end:Infinity
       if(elapsed<.18){
         g.save();g.globalAlpha*=1-elapsed/.18
         g.beginPath();g.ellipse(impact.x*w,impact.surface*h,3+elapsed*75,2+elapsed*14,0,0,tau);g.stroke();g.restore()
       }
     }
     const seg=path.find(s=>age<=s.end);if(!seg)continue
     const dt=age-seg.t,raw=seg.startX===undefined?e.x+seg.vx*age:seg.startX+seg.vx*dt,x=1-Math.abs(1-((raw%2+2)%2))
     g.beginPath();g.ellipse(x*w,(seg.y+seg.vy*dt+.9*dt*dt)*h,3,4,age*5,0,tau);g.fill()}}
   else if(e.mat===5){for(const sign of [-1,1]){g.beginPath();g.moveTo(e.x*w+sign*21,e.y*h);g.quadraticCurveTo(e.x*w+sign*12,e.y*h+Math.sin(age*45)*12*(1-age),e.x*w+sign*(3+age*8),e.y*h);g.stroke()}}
   else if(e.mat===2||e.mat===3){for(let j=0;j<5;j++){const a=j*tau/5,r=age*28
     g.beginPath();g.ellipse(e.x*w+Math.cos(a)*r,e.y*h+Math.sin(a)*r+(e.mat===2?32*age*age:0),2,e.mat===2?3:6,a+age,0,tau);g.stroke()}}
   else{g.beginPath();g.arc(e.x*w,e.y*h,4+age*32,0,tau);g.stroke()}
   g.restore()
 }
}

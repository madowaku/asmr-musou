import {drawLandArt} from './resonance-art.js'
const names=[
 ['水晶鐘の森','Crystal Bell Forest'],['水琴窟の洞窟','Water Chime Cavern'],['オルゴール鉱山','Music Box Mine'],['音花の草原','Harpflower Meadow'],
 ['音泡の空','Bubble Sky'],['音糸の峡谷','Melody Thread Canyon'],['響貝の海底','Echo Shell Seabed'],['星種の大樹','Star Seed Tree'],['世界樹の大演奏会','World Tree Grand Concert']
]
const palettes=[
 ['#182a42','#33665e','#8ed9bc'],['#18233d','#234b64','#8ec9ed'],['#33253e','#644135','#f3ba70'],['#25485c','#537156','#f4c2cc'],
 ['#364c85','#65a6af','#d7efff'],['#413752','#834c50','#f8c383'],['#132641','#245359','#b6a8dd'],['#141d41','#39435b','#c8d592'],['#21203e','#37584e','#eaca97']
]
const anchors=[
 [[.24,.24],[.72,.23],[.32,.59],[.77,.66]],[[.23,.28],[.48,.44],[.76,.57],[.35,.77]],[[.2,.65],[.41,.42],[.69,.28],[.77,.68]],
 [[.2,.62],[.47,.42],[.74,.59],[.47,.78]],[[.2,.65],[.42,.38],[.74,.23],[.73,.68]],[[.22,.22],[.67,.40],[.32,.60],[.74,.76]],
 [[.22,.72],[.48,.48],[.72,.68],[.45,.83]],[[.27,.3],[.7,.25],[.39,.57],[.68,.7]],
 [[.26,.28],[.68,.30],[.51,.55],[.78,.48],[.26,.15],[.47,.34],[.35,.81],[.78,.17]]
]
// Gaps and intervals give each landscape its own answering phrase.
const replies=[
 [[0,3,5,7],.21],[[0,0,3,0],.32],[[0,2,3,5],.104],[[0,2,4,5],.16],
 [[4,2,3,0],.088],[[0,1,2,3],.073],[[0,3,5,7],.25],[[5,3,2,0],.17],[[0,2,3,5],.135]
]
const slot='asmr-musou.resonance-adventure.v1'
const full=s=>s===8?255:15
const bits=n=>n.toString(2).replaceAll('0','').length
export function journey(en,visit=-1){
 let masks=Array(9).fill(0),stage=0,heard=0,played=0,encoreUntil=0
 const touches=Array(9).fill(0)
 try{
   const data=visit<0?JSON.parse(localStorage.getItem(slot)):null
   if(Array.isArray(data?.masks))for(let s=0;s<9;s++){
     if(s&&masks[s-1]!==full(s-1))break
     const m=data.masks[s];if(Number.isInteger(m)&&m>=0&&m<=full(s))masks[s]=m
     const hits=data.touches?.[s];if(Number.isInteger(hits)&&hits>=0&&hits<=0xffffff)touches[s]=hits
   }
 }catch{}
 const unlocked=s=>s===8?masks.slice(0,8).every((m,i)=>m===full(i)):(visit>=0&&s>=0&&s<8)||s===0||masks[s-1]===full(s-1)
 const name=s=>names[s][en?1:0]
 const menu=document.getElementById('journey-stage')
 function menus(){
   for(let s=0;s<9;s++){
     const op=menu.options[s]||menu.appendChild(document.createElement('option'));op.value=s
     op.textContent=(s===8?'FINAL':String(s+1).padStart(2,'0'))+'　'+name(s)+(masks[s]===full(s)?'　♪':'')
     op.disabled=!unlocked(s)
   }menu.selectedIndex=stage
 }
 function enter(s){
   if(!unlocked(s))return
   stage=s;const replay=masks[s]===full(s);heard=replay?0:masks[s];played=replay?0:touches[s];encoreUntil=0;menus()
 }
 const firstNew=masks.findIndex((m,s)=>m!==full(s))
 enter(visit>=0?visit:firstNew<0?8:firstNew)
 function nodes(){
   return anchors[stage].flatMap(([cx,cy],group)=>Array.from({length:3},(_,j)=>{
     const x=cx+(j-1)*.066,y=cy+Math.sin(j*2+group)*.035
     return {x,y,baseX:x,baseY:y,group,mat:stage===8?group:stage,i:group*3+j,n:(group*2+j)%8,used:-1e5,broken:false}
   }))
 }
 function resonate(o,play){
   const flag=1<<o.group
   if(played&(1<<o.i)||heard&flag)return
   played|=1<<o.i;touches[stage]|=1<<o.i
   const awakened=stage===8||bits((played>>(o.group*3))&7)>=2
   if(awakened){heard|=flag;masks[stage]|=flag;menus()}
   try{if(visit<0)localStorage.setItem(slot,JSON.stringify({masks,touches}))}catch{}
   if(!awakened)return
   const voices=bits(heard)
   const [intervals,gap]=replies[stage]
   for(let i=0;i<Math.min(voices,4);i++){
     const x=stage===1||stage===5?(i%2?1-o.x:o.x):o.x
     play(o.mat,(stage===6?-3:0)+o.n%3+intervals[i],x,.20+i*gap,.36/(1+i*.4))
   }
   if(stage===8&&heard===255){
     encoreUntil=performance.now()+4850
     // Each section answers from its own part of the tree, then the eight voices overlap.
     for(let i=0;i<8;i++){const x=anchors[8][i][0];play(i,[0,2,4,5,4,2,3,5][i],x,.8+i*.24,.48);play(i,[0,2,3,5][i%4],x,3+i*.045,.31)}
   }
 }
 function move(o,t){const a=t*.00085+o.i
   o.x=o.baseX+([0,3,4].includes(o.mat)?Math.sin(a)*.012:0)
   const fall=((t*.00025+o.i*.317)%1)
   o.y=o.baseY+(o.mat===1||stage===8&&[4,7].includes(o.mat)?(fall*fall-.45)*.10:o.mat===4?Math.sin(a*.72)*.036:0)
 }
 function landscape(g,w,h,t){
   const [sky,base,line]=palettes[stage];g.save();g.scale(w,h)
   const grad=g.createLinearGradient(0,0,0,1);grad.addColorStop(0,sky);grad.addColorStop(1,base);g.fillStyle=grad;g.fillRect(0,0,1,1)
   const hasArt=drawLandArt(g,stage,w,h)
   g.strokeStyle=line;g.fillStyle=line;g.lineWidth=.004;g.globalAlpha=.26
   const path=(pts,fill=false)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(fill){g.closePath();g.fill()}else g.stroke()}
   if(!hasArt){
     if(stage===7||stage===8){
       // Layer the distant canopy, then paint branches over it.
       const crown=g.createRadialGradient(.5,.32,0,.5,.32,.58)
       crown.addColorStop(0,stage===8?'#a1b878':'#648376');crown.addColorStop(1,'#25445700')
       g.fillStyle=crown;g.fillRect(0,0,1,.81)
       for(let j=0;j<75;j++){
         const a=j*2.39996,r=Math.sqrt((j+.5)/75),x=.5+.46*r*Math.cos(a),y=.34+.22*r*Math.sin(a)
         g.fillStyle=j%3===0?'#b0c880':'#679980';g.globalAlpha=stage===8&&(heard&(1<<(j%8)))?.48:.15
         g.beginPath();g.ellipse(x,y,.038,.017,a,0,Math.PI*2);g.fill()
       }
       g.fillStyle=line;g.globalAlpha=.32
     }
     if([0,7,8].includes(stage)){
       for(const root of stage===0?[.14,.46,.82]:[.5]){
         const wide=stage===0?.045:.09;path([[root-wide,1],[root-.015,.6],[root-.03,.35],[root+.02,.53],[root+wide,1]],true)
         for(const [i,[x,y]] of anchors[stage].entries()){path([[root,.65],[root+(x-root)*.44,.49],[x,y-.05]]);if(stage===8&&i===6)path([[root,.84],[x,.79],[.16,.86]])}
       }
     }else if([1,2,5].includes(stage)){
       for(let i=0;i<8;i++){const x=i/7,drop=.08+.14*(.5+.5*Math.sin(i*8));path([[x-.11,0],[x,drop],[x+.11,0]],true)}
       path([[0,.24],[.21,.53],[.09,.84],[.26,1],[0,1]],true);path([[1,.17],[.82,.38],[.92,.69],[.78,1],[1,1]],true)
     }else if(stage===3||stage===6){
       for(let i=0;i<55;i++){const x=i/54,top=.77+.12*Math.sin(x*8);g.beginPath();g.moveTo(x,1);g.quadraticCurveTo(x+.035,.84,x+Math.sin(t*.0005+i)*.023,top);g.stroke()}
     }else{
       for(let i=0;i<10;i++){const x=(i*.31)%1,y=.15+(i*.193)%.6;g.beginPath();g.ellipse(x,y,.09,.022,0,0,Math.PI*2);g.fill()}
     }
     if(stage===0){for(const [x,y] of anchors[stage])for(let i=-1;i<=1;i++)path([[x+i*.067,y-.18],[x+i*.067+.008*Math.sin(t*.001+i),y-.015]])}
     if(stage===1){for(let j=0;j<4;j++){const x=(j+.45)/4;g.beginPath();g.ellipse(x,.9,.035+.016*Math.sin(t*.002+j),.008,0,0,Math.PI*2);g.stroke()}}
     if(stage===2){for(let j=0;j<9;j++){const x=j/8,y=.85+.04*Math.sin(j);path([[x-.04,.97],[x-.025,y],[x,y-.055],[x+.035,.97]],true)}path([[0,.72],[.45,.61],[1,.7]]);path([[0,.74],[.45,.63],[1,.72]])}
     if(stage===3){for(const [x,y] of anchors[stage])for(let j=-1;j<=1;j++)path([[x+j*.04,y+.18],[x+j*.056,y+.08],[x+j*.066,y+.025]])}
     if(stage===5){for(const [x,y] of anchors[stage]){g.beginPath();g.moveTo(0,y-.055);g.quadraticCurveTo(x,y+.07,1,y-.045);g.stroke()}}
     if(stage===6){for(let j=0;j<9;j++)path([[j/8,0],[j/8-.16+.03*Math.sin(t*.00035+j),.65],[j/8-.11,.65]],true)}
     if(stage>=7){for(let j=0;j<45;j++){const x=(j*.618)%1,y=(j*.367+t*.000025)%1;g.fillRect(x,y,.003,.003)}}
   }else if(stage===8&&heard){
     const lit=anchors[8].filter((_,i)=>heard&(1<<i)).length
     const finishAge=encoreUntil?t-(encoreUntil-4850):0
     const finale=encoreUntil?Math.max(0,1-Math.abs(finishAge-2500)/2500):0
     const glow=g.createRadialGradient(.5,.40,.03,.5,.40,.47+finale*.21)
     glow.addColorStop(0,'#ffe9a2')
     glow.addColorStop(1,'#ffe9a200')
     g.fillStyle=glow;g.globalAlpha=.023*lit+finale*.40
     g.fillRect(0,0,1,1)
     for(const [i,[x,y]] of anchors[8].entries()){
       if(!(heard&(1<<i)))continue
       g.globalAlpha=.16+finale*.42
       g.strokeStyle=i%2?'#ffcce6':'#b7edff'
       g.lineWidth=.002
       path([[.50,.66],[.5+(x-.5)*.53,.50],[x,y]])
       g.beginPath();g.ellipse(x,y,.009+finale*.009,.008,0,0,Math.PI*2);g.stroke()
     }
   }
   g.strokeStyle=line
   for(let group=0;group<anchors[stage].length;group++){
     const [x,y]=anchors[stage][group];g.globalAlpha=heard&(1<<group)?.48:.20;g.lineWidth=.002
     g.beginPath();g.ellipse(x,y,.105,.067,0,0,Math.PI*2);g.stroke()
   }
   if(stage===8){g.globalAlpha=.55;for(let i=0;i<3;i++)path([[.25,.29+i*.015],[.46,.37+i*.017],[.69,.26+i*.012]])}
   g.restore()
 }
 return {enter,nodes,move,resonate,landscape,get encoreUntil(){return encoreUntil},touched(o){return Boolean(played&(1<<o.i))},get stage(){return stage},get done(){return heard===full(stage)},
 get status(){return name(stage)+'　♪ '+bits(heard)+' / '+(stage===8?8:4)},
 get guide(){return stage===8?(en?'Let all eight materials answer from the tree.':'枝から根まで、8つの素材を奏でよう。'):(en?'Play two different notes in each ring. Each ring adds a voice.':'それぞれの輪で違う2つを奏でよう。輪が響くごとに、合奏に声が加わります。')}}
}

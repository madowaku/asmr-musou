const colors=['#9bdfff','#7ff8ec','#ffd689','#ffc2ed','#cabdff','#9dbfff','#c7a5ff','#ffe3a0']
const lifetimes=[900,620,590,1050,500,725,1400,1000]
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')

export function playGlow(g,material,x,y,age){
 const length=lifetimes[material]
 if(age<0||age>=length)return
 const phase=age/length, fade=1-phase
 const expansion=reducedMotion.matches?0:phase
 const radius=11+expansion*24
 g.save()
 g.strokeStyle=g.fillStyle=colors[material]
 g.globalAlpha*=fade*fade*.72
 g.lineWidth=material===6?2:1
 if(material===2||material===3||material===7){
   for(let i=0;i<5;i++){
     const a=i*Math.PI*2/5+material
     const spread=8+expansion*(material===3?33:22)
     g.beginPath()
     g.ellipse(x+Math.cos(a)*spread,y+Math.sin(a)*spread,material===3?3:2,1.5,a,0,Math.PI*2)
     g.fill()
   }
 }else if(material!==5){
   g.beginPath()
   g.ellipse(x,y,radius,radius*(material===1?.45:.85),0,0,Math.PI*2)
   g.stroke()
 }
 g.restore()
}

export function gestureLight(g,trace,age,w,h){
 if(!trace||age>=1350)return
 const opacity=Math.max(0,1-age/1350)
 const {x,y,dir,depth,points}=trace
 g.save()
 if(points){
   g.strokeStyle='#b8ddff'
   g.lineCap='round'
   for(let i=1;i<points.length;i++){
     g.globalAlpha=(i/points.length)*opacity*.56
     g.lineWidth=1+depth*2
     g.beginPath()
     g.moveTo(points[i-1].x*w,points[i-1].y*h)
     g.lineTo(points[i].x*w,points[i].y*h)
     g.stroke()
   }
 }else{
   g.strokeStyle=dir>0?'#9ce8ff':'#ffce9c'
   const turn=reducedMotion.matches?0:dir*age*.005
   for(let i=0;i<3;i++){
     g.globalAlpha=opacity*(.55-i*.12)
     g.lineWidth=1.4
     g.beginPath()
     g.arc(x*w,y*h,21+i*6,turn+i*1.12,turn+i*1.12+2.2)
     g.stroke()
   }
 }
 g.restore()
}

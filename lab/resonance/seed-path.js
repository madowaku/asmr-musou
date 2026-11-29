const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// During a flight segment x is linear and y is quadratic. Solve the crossing
// with each finite inclined branch and reflect velocity about its normal.
export function seedPath(o,j,hero,rails){
 let x=o.x,y=hero===3?Math.max(.08,o.y-.29):o.y,vx=(j%2?1:-1)*(.055+.021*j),vy=-.16-.12*j,t=0
 const segments=[]
 for(let hit=0;hit<3;hit++){
   let dt=(-vy+Math.sqrt(vy*vy+3.6*(.93-y)))/1.8,slope=0
   for(const b of rails){
     const linear=vy-vx*b.slope,disc=linear*linear-3.6*(y-b.y-(x-b.x)*b.slope)
     if(disc<0)continue
     const cross=(-linear+Math.sqrt(disc))/1.8
     if(cross>.018&&cross<dt&&Math.abs(x+vx*cross-b.x)<=b.half){dt=cross;slope=b.slope}
   }
   const endX=x+vx*dt,surface=y+vy*dt+.9*dt*dt
   segments.push({t,end:t+dt,startX:x,x:clamp(endX,0,1),y,vy,vx,surface})
   const incoming=vy+1.8*dt,factor=1.56*(incoming-vx*slope)/(1+slope*slope)
   vx=clamp(vx+factor*slope,-.38,.38);vy=incoming-factor;x=endX;y=surface;t+=dt
 }
 return segments
}

const artUrl=name=>new URL('art/'+name+'.webp',import.meta.url).href
const images=new Map()

function art(name){
 if(images.has(name))return images.get(name)
 const image=new Image()
 image.src=artUrl(name)
 images.set(name,image)
 return image
}

export function drawMaterialArt(g,material,node,x,y,size,thread){
 const sprite=art('materials')
 if(!sprite.naturalWidth)return false
 const cell=sprite.naturalWidth/4
 if(thread){
   const {half,bend,stretch}=thread
   g.save()
   g.strokeStyle='#779fe9'
   g.lineWidth=3
   g.beginPath()
   g.moveTo(x-half,y)
   g.quadraticCurveTo(x,y+stretch*22,x+half,y+bend)
   g.stroke()
   g.strokeStyle='#e6e9ff'
   g.lineWidth=1
   g.stroke()
   g.restore()
   // Draw the atlas's two gold terminals at their live positions.
   g.drawImage(sprite,cell+4,cell+27,29,74,x-half-3.5,y-4,7,17)
   g.drawImage(sprite,cell+95,cell+27,29,74,x+half-3.5,y+bend-4,7,17)
   return true
 }
 const layer=material===6?(node.layer||0):0
 const diameter=(22+size*16)*(1-layer*.15)
 g.drawImage(sprite,material%4*cell,Math.floor(material/4)*cell,cell,cell,
   x-diameter/2,y-diameter/2,diameter,diameter)
 return true
}

export function drawLandArt(g,stage,w,h){
 const image=art('land-'+(stage+1))
 if(!image.naturalWidth||!w||!h)return
 const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)
 const width=image.naturalWidth*scale/w,height=image.naturalHeight*scale/h
 g.save()
 g.globalAlpha=stage===8?.78:.73
 g.drawImage(image,(1-width)/2,(1-height)/2,width,height)
 g.restore()
 return true
}

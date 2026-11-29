import {en,t} from './locale.js'

const controls=[
 ['scene','舞台','garden,music-box,music-box,garden,garden,land-1'],
 ['hero','奏者','performer'],
 ['material','素材','material'],
 ['journey-stage','旅の行き先','land']
]
const art=name=>new URL('art/'+name+'.webp',import.meta.url).href

export function installPickers(){
 const dialog=document.createElement('dialog')
 dialog.className='art-picker'
 dialog.setAttribute('aria-labelledby','picker-title')
 const header=document.createElement('header')
 const title=document.createElement('h2')
 title.id='picker-title'
 const close=document.createElement('button')
 close.type='button'
 close.textContent=en?'Close':'閉じる'
 close.onclick=()=>dialog.close()
 header.append(title,close)
 const grid=document.createElement('div')
 grid.className='picker-grid'
 dialog.append(header,grid)
 document.querySelector('main').append(dialog)
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()})

 function thumbnail(type,index){
   const thumb=document.createElement('span')
   thumb.className='picker-thumb'
   thumb.setAttribute('aria-hidden','true')
   if(type==='material'){
     const cell=index-1
     thumb.classList.add('material-thumb')
     thumb.style.backgroundPosition=(cell%4/3*100)+'% '+(cell>=4?100:0)+'%'
   }else{
     const name=type==='performer'?'performer-'+(index+1):type==='land'?'land-'+(index+1):type.split(',')[index]
     thumb.style.backgroundImage='url("'+art(name)+'")'
   }
   return thumb
 }

 const refreshers=controls.map(([id,label,type])=>{
   const select=document.getElementById(id)
   const trigger=document.createElement('button')
   trigger.type='button'
   trigger.id=id+'-picker'
   trigger.className='picker-trigger'
   trigger.setAttribute('aria-haspopup','dialog')
   trigger.onclick=()=>{
     title.textContent=t(label)
     grid.replaceChildren()
     Array.from(select.options).forEach((option,index)=>{
       if(option.hidden)return
       const card=document.createElement('button')
       card.type='button'
       card.className='picker-card'
       card.dataset.option=index
       card.disabled=option.disabled
       card.setAttribute('aria-pressed',String(option.selected))
       const name=document.createElement('span')
       name.textContent=option.textContent
       card.append(thumbnail(type,index),name)
       card.onclick=()=>{
         select.selectedIndex=index
         select.dispatchEvent(new Event('change',{bubbles:true}))
         dialog.close()
       }
       grid.append(card)
     })
     dialog.showModal()
     grid.querySelector('[aria-pressed="true"]:not(:disabled)')?.focus()
   }
   select.hidden=true
   select.after(trigger)
   return ()=>{
     const option=select.selectedOptions[0]
     if(!option)return
     const labelText=document.createElement('span')
     labelText.textContent=id==='hero'?option.textContent.split(' · ')[0]:option.textContent
     trigger.setAttribute('aria-label',t(label)+' · '+option.textContent)
     trigger.replaceChildren(thumbnail(type,select.selectedIndex),labelText)
   }
 })
 const refresh=()=>refreshers.forEach(render=>render())
 document.addEventListener('resonance:selection',refresh)
 document.addEventListener('change',event=>{if(controls.some(([id])=>id===event.target.id))refresh()})
 refresh()
}

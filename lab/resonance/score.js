const ranged=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
const player=v=>Number.isInteger(v)&&ranged(v,0,5)
const unit=v=>ranged(v,0,1)
function validEvent(e,period,hero){
 if(!e||!ranged(e.t,0,period))return false
 if(e.type==='note')return (e.material===undefined||(Number.isInteger(e.material)&&ranged(e.material,0,7)))&&player(e.kind)&&unit(e.x)&&ranged(e.hz,16,9000)&&ranged(e.weight,0,2)&&(e.duration===undefined||ranged(e.duration,.05,5))
 if(hero!==5)return false
 if(e.type==='stop')return true
 return unit(e.x)&&unit(e.y)&&(e.type==='start'||(e.type==='move'&&unit(e.depth)))
}
export function validScore(s){
 if(!s||s.version!==1||!player(s.hero)||![0,1].includes(s.mix)||!Array.isArray(s.lanes)||!ranged(s.lanes.length,1,6))return false
 const ids=new Set()
 return s.lanes.every(l=>{
   if(!l||!player(l.hero)||ids.has(l.hero)||typeof l.rest!=='boolean'||!ranged(l.period,1,2147483647)||!ranged(l.wait,0,l.period))return false
   ids.add(l.hero)
   return Array.isArray(l.events)&&ranged(l.events.length,1,801)&&l.events.every(e=>validEvent(e,l.period,l.hero))
 })
}

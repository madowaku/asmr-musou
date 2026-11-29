const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const {chooseArt}=require('./art-test.cjs')
async function test(){
 const b=await chromium.launch({channel:'msedge'})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.on("dialog",dialog=>dialog.accept())
 const errors=[];p.on('pageerror',e=>errors.push(String(e)))
 const base=(process.argv[2]||'http://127.0.0.1:8788')+'/lab/worlds/resonance.html?play=journey&visit='
 await p.addInitScript(()=>{
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(dst,...args){
     if(dst===this.context.destination&&!window.meter){window.meter=this.context.createAnalyser();connect.call(this,window.meter)}
     return connect.call(this,dst,...args)
   }
 })
 await p.goto(base+2);await p.locator('#eco-panel').waitFor()
 const checks=await p.evaluate(async()=>{
  const {ecosystem,branches}=await import('./ecosystem.js'),{seedPath}=await import('../resonance/seed-path.js')
  const notes=[],eco=ecosystem((...n)=>notes.push(n)),g=document.createElement('canvas').getContext('2d')
  const nodes=m=>Array.from({length:6},(_,i)=>({i,mat:m,n:i,group:i>>1,x:.2+i*.066,y:.37,baseX:.2+i*.066}))
  let set=nodes(1);eco.strike(set[0],set);const first=notes.length;eco.strike(set[1],set)
  const ripple=notes.length-first;eco.reset();notes.length=0
  set=nodes(5).slice(2,3);if(!eco.grab({x:set[0].x+.045,y:.37},set,350,410,5))throw Error('handle')
  eco.tune({x:set[0].x+.12,y:.40},350,410);const freq=set[0].tuned
  eco.tune({x:set[0].x+.04,y:.39},350,410);const freq2=set[0].tuned;eco.reset()
  const o={x:.31,y:.36},rails=branches(),a=seedPath(o,0,0,rails);rails[0].slope=-.68;const c=seedPath(o,0,0,rails)
  for(const seg of [...a,...c])if(!Number.isFinite(seg.end)||seg.end<=seg.t)throw Error('flight')
  notes.length=0;set=nodes(0);eco.echo([{at:0,x:.2,y:.37,hz:392},{at:100,x:.25,y:.37,hz:440}],set);const forest=notes.map(n=>n[1])
  eco.reset();notes.length=0;set=nodes(2);eco.strike(set[0],set);const mine=notes.map(n=>n[1]);eco.reset();notes.length=0;eco.strike(set[4],set);const mine2=notes.map(n=>n[1])
  eco.reset();set=nodes(3);eco.strike(set[1],set);const flowers=set.some(n=>n.bloom)
  eco.reset();notes.length=0;set=nodes(4);set[1].x=set[0].x;eco.strike(set[0],set);eco.frame(g,set,null,performance.now(),350,410,4);const bubbles=notes.length
  eco.reset();notes.length=0;set=nodes(6);const t=performance.now()
  for(let i=0;i<12;i++)eco.frame(g,set,set[1],t+350*i,350,410,6)
  return {ripple,freq,freq2,firstImpact:a[0].end,altered:c[0].end,forest,mine,mine2,flowers,bubbles,sea:notes.length}
 })
 assert.equal(checks.ripple,3);assert.notEqual(checks.freq,checks.freq2);assert.notEqual(checks.firstImpact,checks.altered)
 assert.deepEqual(checks.forest,[392,440]);assert.notDeepEqual(checks.mine,checks.mine2);assert(checks.flowers&&checks.bubbles&&checks.sea===3)
 console.log(checks)
 const taps=[[.24,.24],[.23,.28],[.2,.65],[.2,.62],[.2,.65],[.22,.22],[.22,.72],[.27,.3]]
 for(let s=0;s<8;s++){
   await p.goto(base+(s+1));await p.locator('#eco-panel').waitFor()
   await chooseArt(p,'#hero',2)
   const pad=p.locator('canvas');await pad.scrollIntoViewIfNeeded();const r=await pad.boundingBox()
   await p.touchscreen.tap(r.x+taps[s][0]*r.width,r.y+taps[s][1]*r.height)
   console.log('land',s+1,await p.locator('#status').innerText());await p.click('#souvenir',{timeout:2500});assert.equal(await p.locator('#chairs button').count(),1)
   await p.locator('#score summary').click();await p.click('#keep')
   const score=await p.evaluate(()=>JSON.parse(localStorage.getItem('resonance.atelier.ensemble.v1')))
   assert(score.lanes[0].events.some(e=>e.material===s))
   assert.equal(await p.evaluate(()=>localStorage.getItem('asmr-musou.resonance-adventure.v1')),null)
 }
 const prior=await p.evaluate(()=>JSON.parse(localStorage.getItem('resonance.atelier.ensemble.v1')))
 await p.goto(base+2);await p.locator('#eco-panel').waitFor();await chooseArt(p,'#hero',0)
 await p.locator('canvas').scrollIntoViewIfNeeded();const rect=await p.locator('canvas').boundingBox()
 await p.touchscreen.tap(rect.x+rect.width*.23,rect.y+rect.height*.28);await p.click('#souvenir')
 assert.equal(await p.locator('#chairs button').count(),2)
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('resonance.atelier.ensemble.v1'))),prior)
 await p.locator('#score summary').click()
 await p.click('#night-link');await p.click('#night-listen');assert.match(await p.locator('#night-msg').innerText(),/1人/)
 const cd=await p.context().newCDPSession(p)
 for(let stage=0;stage<8;stage++)for(let hero=0;hero<6;hero++){
   await p.goto(base+(stage+1));await p.locator('#eco-panel').waitFor();await chooseArt(p,'#hero',hero)
   const pad=p.locator('canvas');await pad.scrollIntoViewIfNeeded()
   const r=await pad.boundingBox(),[x,y]=taps[stage]
   const point={x:r.x+x*r.width,y:r.y+y*r.height}
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
   if(hero===4||hero===5)await p.waitForTimeout(400)
   await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   assert(await p.locator('#souvenir').isEnabled(),'empty phrase '+stage+'/'+hero)
 }
 const sample=()=>p.evaluate(()=>{const a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);return a.reduce((m,v)=>Math.max(m,Math.abs(v)),0)})
 let peak=0;for(let i=0;i<14;i++){peak=Math.max(peak,await sample());await p.waitForTimeout(120)}
 await p.waitForTimeout(4500);const quiet=await sample()
 assert(peak>0&&peak<1&&quiet<.0001);console.log('48 gesture routes, sampled peak / quiet',peak,quiet)
 assert.deepEqual(errors,[]);console.log('8 souvenirs; night replay; visit isolated')
 }finally{await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})

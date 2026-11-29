const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const {chooseArt}=require('./art-test.cjs')
const path=require('node:path')
async function verify(){
 const base=process.argv[2], browser=await chromium.launch({channel:'msedge'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const capture=name=>p.screenshot({path:path.join(__dirname,name+'.png')})
  for(const lang of ['en','ja']){
   await p.setViewportSize({width:320,height:680})
   await p.goto(base+'/?lang='+lang)
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await p.click('.resonance')
   assert.equal(await p.locator('.doors a').count(),3)
   for(const a of await p.locator('.doors a').all())assert((await a.getAttribute('href')).includes('lang='+lang))
  }
  await p.setViewportSize({width:390,height:844})
  await p.goto(base+'/?lang=ja');await capture('TITLE')
  await p.evaluate(()=>localStorage.setItem('asmr-crunch-studio-v10',JSON.stringify({cleared:[1,2,3,4,5,6,7,8]})))
  for(let hero=0;hero<5;hero++)for(let stage=0;stage<(hero===0?9:8);stage++){
   await p.goto(base+'/studio.html?lang=ja')
   await p.click('#adventure');await p.locator('#hero-cards button').nth(hero).click()
   await p.click('#hero-confirm');await p.locator('#stage-cards button').nth(stage).click()
   await p.locator('#pause').waitFor();await p.touchscreen.tap(196,375)
   if(hero===0&&stage===0){await p.waitForTimeout(700);await capture('CRUNCH')}
  }
  await p.goto(base+'/lab/worlds/resonance.html?play=journey')
  await chooseArt(p,'#hero',5);await p.locator('#guide').waitFor()
  await capture('RESONANCE')
  const metrics=await p.evaluate(async()=>{const times=[];let last=performance.now();while(times.length<90){const t=await new Promise(requestAnimationFrame);times.push(t-last);last=t}return {p95:times.sort((a,b)=>a-b)[85],heap:performance.memory?.usedJSHeapSize}})
  assert.deepEqual(errors,[])
  console.log('40 hero/material stage starts + festival, 320px bilingual doors, no page/HTTP errors',metrics)
 }finally{await browser.close()}
}
verify().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {chooseArt}=require('./art-test.cjs')

async function verify(){
 const base=process.argv[2]
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const page=await browser.newPage({viewport:{width:320,height:700},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',response=>{if(response.status()>=400)errors.push(response.url())})
  const capture=name=>process.env.ART_CAPTURE&&page.screenshot({path:path.join(process.env.ART_CAPTURE,name+'.png')})
  const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
  for(const lang of ['ja','en']){
   await page.goto(base+'/?lang='+lang)
   assert(await fits())
   if(lang==='ja')await capture('TITLE')
   await page.click('.resonance')
   await page.click('a[href*="play=garden"]')
   await page.click('#hero-picker')
   assert.equal(await page.locator('.picker-card').count(),6)
   await page.evaluate(async()=>{
    await Promise.all([...document.querySelectorAll('.picker-card .picker-thumb')].map(async thumb=>{
     const src=getComputedStyle(thumb).backgroundImage.slice(5,-2)
     const image=new Image();image.src=src;await image.decode()
    }))
   })
   assert(await fits())
   assert.match(await page.locator('#picker-title').innerText(),lang==='ja'?/奏者/:/Performer/)
   if(lang==='ja')await capture('PERFORMERS')
   await page.locator('.picker-card[data-option="4"]').click()
   await page.click('#material-picker')
   assert.equal(await page.locator('.picker-card').count(),8)
   await page.keyboard.press('Escape')
   assert.equal(await page.locator('.art-picker').isVisible(),false)
  }
  await page.setViewportSize({width:390,height:844})
  await chooseArt(page,'#scene',1)
  await chooseArt(page,'#material',4)
  const surface=page.locator('#pad')
  const box=await surface.boundingBox()
  const session=await page.context().newCDPSession(page)
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width*.5,y:box.y+box.height*.47}]})
  const performanceSample=await page.evaluate(async()=>{
   const intervals=[]
   let previous=await new Promise(requestAnimationFrame)
   while(intervals.length<120){
    const next=await new Promise(requestAnimationFrame)
    intervals.push(next-previous);previous=next
   }
   return {p95ms:intervals.sort((a,b)=>a-b)[113],heapBytes:performance.memory?.usedJSHeapSize}
  })
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  assert.match(await page.locator('#status').innerText(),/Released [1-9]/)
  await session.detach()
  await page.goto(base+'/lab/worlds/resonance.html?play=journey&lang=ja')
  await page.click('#journey-stage-picker')
  assert.equal(await page.locator('.picker-card:disabled').count(),8)
  await page.keyboard.press('Escape')
  await page.locator('#pad').scrollIntoViewIfNeeded()
  await capture('RESONANCE')
  assert.deepEqual(errors,[])
  console.log('Bilingual 320px dialogs, six decoded portraits, eight materials, eight locked destinations, 120 frames during Spinner rampage',performanceSample)
 }finally{await browser.close()}
}
verify().catch(error=>{console.error(error);process.exitCode=1})

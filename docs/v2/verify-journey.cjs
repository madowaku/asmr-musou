const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const assert = require('node:assert/strict')
const {chooseArt}=require('./art-test.cjs')
const route = [
 [[.24,.24],[.72,.23],[.32,.59],[.77,.66]], [[.23,.28],[.48,.44],[.76,.57],[.35,.77]],
 [[.2,.65],[.41,.42],[.69,.28],[.77,.68]], [[.2,.62],[.47,.42],[.74,.59],[.47,.78]],
 [[.2,.65],[.42,.38],[.74,.23],[.73,.68]], [[.22,.22],[.67,.40],[.32,.60],[.74,.76]],
 [[.22,.72],[.48,.48],[.72,.68],[.45,.83]], [[.27,.3],[.7,.25],[.39,.57],[.68,.7]],
 [[.26,.28],[.68,.30],[.51,.55],[.78,.48],[.26,.15],[.47,.34],[.35,.81],[.78,.17]]
]
async function test(){
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  const url=(process.argv[2]||'http://127.0.0.1:8788')+'/lab/worlds/resonance.html?play=journey'
  await page.goto(url)
  const menu=page.locator('#journey-stage'),next=page.locator('#next-stage')
  await page.locator('#journey-stage-picker').waitFor()
  assert.equal(await menu.locator('option:disabled').count(),8)
  const tap=async(x,y)=>{
   const canvas=page.locator('canvas');await canvas.scrollIntoViewIfNeeded();const box=await canvas.boundingBox()
   await page.touchscreen.tap(box.x+x*box.width,box.y+y*box.height)
  }
  for(let stage=0;stage<9;stage++){
   assert.equal(await menu.inputValue(),String(stage))
   await chooseArt(page,'#hero',2)
   if(stage===8&&process.env.JOURNEY_CAPTURE)await page.screenshot({path:process.env.JOURNEY_CAPTURE})
   for(const [group,[x,y]] of route[stage].entries()){
    await tap(x,y)
    if(stage===0&&group===0){
     const partial=await page.locator('#status').innerText()
     await page.reload();await page.locator('#journey-stage-picker').waitFor();assert.equal(await page.locator('#status').innerText(),partial)
     await chooseArt(page,'#hero',2)
    }
   }
   await next.waitFor({timeout:5000})
   if(stage<7)assert.equal(await menu.locator('option').last().evaluate(o=>o.disabled),true,await menu.evaluate(n=>JSON.stringify([...n.options].map(o=>[o.value,o.disabled]))))
   console.log(await page.locator('#status').innerText())
   await next.click()
  }
  assert.equal(await page.locator('#scene').evaluate(n=>n.selectedIndex),4)
  await page.goto(url+'&lang=en');await page.locator('#journey-stage-picker').waitFor();assert.equal(await menu.locator('option:disabled').count(),0)
  assert.match(await menu.locator('option:checked').innerText(),/World Tree Grand Concert/)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})

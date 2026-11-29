const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const assert=require('node:assert/strict')
const {chooseArt}=require('./art-test.cjs')
;(async()=>{const base=process.argv[2]||'http://127.0.0.1:8788',b=await chromium.launch({channel:'msedge'});try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[]
p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
await p.goto(base+'/?lang=ja');assert.match(await p.locator('h1').innerText(),/壊す快感/)
const score={version:1,hero:1,mix:0,lanes:[{hero:1,events:[{t:0,type:'note',kind:1,hz:392,x:.5,weight:.7}],rest:false,wait:0,period:2700}]}
const progress={cleared:[1,2,3],hero:'roller',volume:.48,sound:true}
await p.evaluate(([s,c])=>{localStorage.setItem('asmr-crunch-studio-v09',JSON.stringify(c));localStorage.setItem('resonance.atelier.ensemble.v1',JSON.stringify(s))},[score,progress])
await p.click('#language');await p.waitForFunction(()=>document.documentElement.lang==='en');await p.click('.crunch')
await p.locator('#adventure').waitFor();assert.equal(await p.locator('html').getAttribute('lang'),'en')
let content=await p.evaluate(()=>({stages:StudioContent.stages.length,festival:StudioContent.festival.n,heroes:Object.keys(StudioContent.heroes).length,p:StudioContent.load()}))
assert.deepEqual(content.p.cleared,[1,2,3]);assert.equal(content.p.hero,'roller');assert.equal(content.stages,8);assert.equal(content.festival,9);assert.equal(content.heroes,5)
await p.click('#adventure');await p.click('#hero-confirm');assert([8,9].includes(await p.locator('#stage-cards button').count()));await p.locator('#stage-cards button').first().click();await p.locator('#pause').waitFor()
await p.evaluate(()=>localStorage.setItem('asmr-crunch-studio-v10',JSON.stringify({cleared:[1,2,3,4],hero:'caster',volume:.57})));await p.reload();assert.equal(await p.evaluate(()=>StudioContent.load().hero),'caster');await p.goto(base+'/?lang=en');await p.click('.resonance');await p.click('a[href*="play=garden"]');await p.locator('#guide').waitFor();await p.waitForFunction(()=>document.getElementById('guide').textContent.includes('Trace'))
assert.equal(await p.locator('#hero').evaluate(n=>n.selectedIndex),0);assert.equal(await p.locator('#material').evaluate(n=>n.selectedIndex),1);assert(!await p.locator('#mix').isVisible());await p.setViewportSize({width:320,height:640});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.setViewportSize({width:390,height:844})
const choose=(id,i)=>chooseArt(p,'#'+id,i)
await choose('scene',1);await choose('hero',4);const cd=await p.context().newCDPSession(p)
async function touch(kind,x,y){const r=await p.locator('canvas').boundingBox(),s=Math.min(r.width,r.height);await cd.send('Input.dispatchTouchEvent',{type:kind,touchPoints:x==null?[]:[{x:r.x+r.width*.5+x*s,y:r.y+r.height*.47+y*s}]})}
await touch('touchStart',0,0);await p.waitForTimeout(3800);await touch('touchEnd');await p.click('#next-stage');assert.equal(await p.locator('#scene').evaluate(n=>n.selectedIndex),2)
await choose('hero',2)
for(let ring=2;ring>=0;ring--)for(let k=0;k<12;k++){const angle=(k+ring%2*.45)*Math.PI/6,r=.105+ring*.145;await touch('touchStart',Math.cos(angle)*r,Math.sin(angle)*r);await touch('touchEnd')}
assert.match(await p.locator('#status').innerText(),/Core released/);await p.click('#next-stage')
await p.locator('#score summary').click();await p.click('#recall');assert.match(await p.locator('#save-msg').innerText(),/loaded/)
await p.click('#night-link');await p.click('#night-listen');assert.match(await p.locator('#night-msg').innerText(),/1 playing/)
assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('resonance.atelier.ensemble.v1'))),score)
await p.click('#night-listen');await p.click('#world-home');await p.waitForFunction(()=>document.documentElement.lang==='en');assert.match(await p.locator('h1').innerText(),/Crush by day/)
await p.click('#language');await p.click('.resonance');await p.click('a[href*="play=garden"]');await p.waitForFunction(()=>document.querySelector('#guide').textContent.includes('結晶'));assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
assert.deepEqual(errors,[]);console.log('JA/EN hub, Crunch 8+festival and legacy progress, rampage > boss > ensemble > night, v1 score preserved, no page or HTTP errors')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
async function run(){
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const p=await browser.newPage()
  await p.goto(process.argv[2]+'/lab/worlds/resonance.html?play=duo')
  const result=await p.evaluate(async()=>{
   const {orchestraSound,scaleHz}=await import('../resonance/orchestra-sound.js')
   async function render(level){
    const c=new OfflineAudioContext(2,48000*4,48000),a=orchestraSound(c)
    a.master.gain.value=level
    for(let i=0;i<120;i++)a.note(i%6,scaleHz(i%9),i%7/6,.95,i%14*.035,1.2,a.lanes[i%6],i%8)
    const buffer=await c.startRendering()
    const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
    let peak=0,tail=0,stereo=0
    for(let i=0;i<left.length;i++){
     peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
     stereo+=Math.abs(left[i]-right[i])
     if(i>left.length-4800)tail=Math.max(tail,Math.abs(left[i]),Math.abs(right[i]))
    }
    return {peak,tail,stereo:stereo/left.length}
   }
   return {day:await render(.62),night:await render(.31)}
  })
  assert(result.day.peak>0&&result.day.peak<1&&result.day.tail<.0001&&result.day.stereo>0)
  assert(result.night.peak<result.day.peak*.51)
  console.log(JSON.stringify(result))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

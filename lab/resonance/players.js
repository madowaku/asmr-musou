import {playGlow,gestureLight} from '../worlds/performance-light.js'
import {drawMaterialArt} from '../worlds/resonance-art.js'
import {ecosystem} from '../worlds/ecosystem.js'
import {journey} from '../worlds/journey.js'
import {formal,en,t as tr,materialTips} from '../worlds/locale.js'
import {size,hints,excite,glyph,drawTails,threadHalf,threadDistance} from './materials.js'
import {validScore} from './score.js'
import {orchestraSound,scaleHz} from './orchestra-sound.js'
import {glass,pitch} from './glass.js'
const $=id=>document.getElementById(id),pad=$('pad'),g=pad.getContext('2d'),tau=2*Math.PI
const palette=['#a1edf5','#e7c68e','#bd916f','#d0baff','#a1dbc7','#b7c8f7']
const guides=[tr('結晶をつないで離すと、指の順にベルが響きます。'),tr('弦を横切って一振り。指を離すと、ハープが流れます。'),tr('素材をタップ。マリンバの音が近くの素材へ跳ねます。'),tr('光をなぞって集め、輪を描いて離すとパイプの和音になります。'),tr('長押しで吸い込み。庭の中心を回り、向きを返すと旋律も折り返します。'),tr('横は音程、縦は素材。ゆっくり押し込んでから離すと和音が残ります。')]
const stageNames=[tr('外殻'),tr('内層'),tr('共鳴核')]
let scene=0,hero=0,ctx,audio,muted=false,nodes=[],w,h,side,hand=null,total=0,spinTotal=0
let last=0,flipped=-1e5,dir=1,revision=0
let material=formal?0:-1
const tails=[]
let fadingGesture=null
const materialOnsets=new Map()
const visit=Number(new URLSearchParams(location.search).get('visit'))-1
const adventure=formal?journey(en,Number.isInteger(visit)&&visit>=0&&visit<8?visit:-1):null
const ecology=ecosystem(materialNote)
let ecosystemOn=true,keepsake=null
const enabled=()=>scene===5&&ecosystemOn
const matOf=o=>scene===5?o.mat:material
const resting=new Set()
const loops=new Map(), timers=new Set(),loopBows=new Map()
const clamp=v=>Math.max(0,Math.min(1,v)), now=()=>performance.now()
function wake(){if(!ctx){ctx=new AudioContext();audio=orchestraSound(ctx);volume()}if(ctx.state!=='running')ctx.resume().catch(()=>{})}
function stopAudio(){
 for(const timer of timers)clearTimeout(timer)
 timers.clear();for(const bow of loopBows.values())bow.stop();loopBows.clear()
 if(ctx){audio.master.disconnect();ctx.close().catch(()=>{});ctx=null;audio=null}
}
function balance(){
 audio?.balance(hero,Boolean(hand),scene===3&&$('mix').selectedIndex===0,resting)
}
function volume(){if(audio)audio.master.gain.setTargetAtTime(muted?0:scene===4?.31:.62,ctx.currentTime,.03)}
$('mute').onclick=()=>{muted=!muted;wake();volume();$('mute').textContent=muted?tr('音 OFF'):tr('音 ON');$('mute').setAttribute('aria-pressed',String(muted))}
function later(fn,ms){const id=setTimeout(()=>{timers.delete(id);fn()},ms);timers.add(id)}
function clearBand(){resting.clear();loops.clear();refreshChairs();balance();for(const t of timers)clearTimeout(t);timers.clear();for(const b of loopBows.values())b.stop();loopBows.clear()}
function field(){
 ecology.reset();keepsake=null
 tails.length=0;fadingGesture=null
 if(scene===5){nodes=adventure.nodes();return}
 const amount=[32,96,36,32,22][scene]
 nodes=Array.from({length:amount},(_,i)=>{
   const ring=scene===2?2-Math.floor(i/12):Math.floor(i/8),a=(i%(scene===2?12:8)+(ring%2)*.45)*tau/(scene===2?12:8)
   const r=scene===2?.105+ring*.145:scene===1?.049+.036*ring:.095+.098*ring
   return {x:.5+Math.cos(a)*r*side/w,y:.47+Math.sin(a)*r*side/h,n:i%8,i,used:-1e5,broken:false}
 })
}
function resize(){const r=pad.getBoundingClientRect(),d=Math.min(devicePixelRatio,2);w=r.width;h=r.height;side=Math.min(w,h);pad.width=w*d;pad.height=h*d;g.setTransform(d,0,0,d,0,0);if(!nodes.length)field()}
function setup(){
 end(false);const s=$('scene').selectedIndex
 if(scene!==s){clearBand();stopAudio();total=0;scene=s;field();revision++
   if(formal&&(s===1||s===2)){material=s===1?4:0;$('material').selectedIndex=material+1}
 }
 if(formal){$('eco-panel').hidden=scene!==5;$('journey-door').hidden=scene!==0;$('journey-panel').hidden=scene!==5;$('material-label').hidden=scene===5}
 hero=$('hero').selectedIndex;volume();balance()
 $('night-panel').hidden=scene!==4;$('mix-panel').hidden=scene!==3;$('partner').textContent=hero===5?'大剣士へ':'ローラーへ';pad.parentElement.classList.toggle('night',scene===4);pad.parentElement.classList.toggle('music-box',scene===2)
 $('guide').textContent=guides[hero]+(scene===3?tr('　一節ずつ奏者を替えると重なります。'):'')
 if(scene===5)$('guide').textContent+='　'+adventure.guide
 else if(material>=0)$('guide').textContent+='　'+(en?materialTips[material]:hints[material])
 $('action').hidden=scene!==2&&scene!==3;$('action').textContent=scene===2?tr('組み直す'):tr('楽団の音を消す');status()
 if(formal)document.dispatchEvent(new Event('resonance:selection'))
}
function refreshChairs(){
 $('keep').disabled=!loops.size
 const group=$('chairs')
 for(const button of group.querySelectorAll('button')){
   if(!loops.has(Number(button.value)))button.remove()
 }
 for(const id of loops.keys()){
   let button=group.querySelector('[value="'+id+'"]')
   const name=$('hero').options[id].text.split(' · ')[1]
   if(!button){
     button=document.createElement('button');button.type='button';button.value=id
     button.setAttribute('aria-label',name+tr('の重奏'));group.append(button)
     button.onclick=()=>{
       if(resting.has(id))resting.delete(id);else resting.add(id)
       balance();refreshChairs();status()
     }
   }
   button.setAttribute('aria-pressed',String(!resting.has(id)))
   button.textContent=name+(resting.has(id)?tr('・休み'):tr('・演奏中'))
 }
}
function status(){
 if(formal){
   $('souvenir').disabled=!keepsake||Boolean(hand)
   const next=$('next-stage')
   next.hidden=!((scene===5&&adventure.done)||(scene===1&&total>=32)||(scene===2&&total===36))
   next.textContent=scene===5?tr(adventure.stage===8?'夜の庭へ':'次の土地へ'):scene===1?tr('巨大オルゴールへ'):tr('楽団で奏でる')
 }
 if(scene===4){
   $('night-listen').textContent=loops.size?tr('合奏を止める'):tr('保存した合奏を聴く')
   $('night-msg').textContent=loops.size?tr('保存した合奏を再演中　')+(loops.size-resting.size)+tr('人が演奏'):$('night-listen').disabled?tr('自由に演奏できます。六人の楽団で保存すると、ここでその合奏も聴けます。'):tr('気が向いたら、合奏の上で自由に弾けます。')
 }
 if(scene===3)$('parts').textContent=loops.size?tr('楽器をタップして休む／戻る'):tr('一節弾くと、その奏者の音がここに残ります。')
 const bonus=hero===4?'　'+(dir>0?tr('↻ 上行'):tr('↺ 下行'))+' Lv.'+(1+Number(spinTotal>=12)+Number(spinTotal>=32)):''
 $('status').textContent=(scene===5?adventure.status:scene===2?(total===36?tr('共鳴核を解放'):stageNames[Math.floor(total/12)]+'　'+total+'/36'):scene===3?tr('重なる奏者 ')+(loops.size-resting.size)+'/6':scene===4?tr('夜の演奏庭園'):tr('解放 ')+total)+bonus
}
function available(o){if(now()<(o.cool||0))return false;return scene===2?!o.broken&&Math.floor(o.i/12)===Math.floor(total/12):now()-o.used>1450}
function materialNote(mat,hz,x,delay,weight,duration){
 const kind=hero,bucket=Math.floor((now()+delay*1000)/36)
 const voices=materialOnsets.get(bucket)||0
 if(voices>=4)return
 materialOnsets.set(bucket,voices+1)
 capture({type:'note',material:mat,kind,hz,x,weight,delay,duration})
 later(()=>audio.note(kind,hz,x,weight,0,duration,audio.input,mat),delay*1000)
}
function release(o,delay=0,chain=true){
 if(!available(o))return false
 const mat=matOf(o)
 if(mat>=0){
   const tension=hand?Math.min(1,Math.hypot(hand.x-o.x,hand.y-o.y)*3):0
   const layer=o.layer||0
   if(enabled()){
     ecology.strike(o,nodes,delay)
     if(mat===0&&hand){hand.bell={hz:scaleHz(Math.round((1-size(o))*6)),x:o.x,y:o.y,at:now()+delay*1000}}
   }
   if(formal)o.visualAt=now()+delay*1000
   excite(mat,o,hero,tension,layer,delay,materialNote,tails)
   if(scene===5)adventure.resonate(o,(m,n,x,dt,weight)=>materialNote(m,scaleHz(n),x,delay+dt,weight,m===6?1.75:1.2))
   if(mat===6&&layer<2){o.layer=layer+1;o.cool=now()+190;status();return true}
   o.layer=0
 }
 o.used=now();o.broken=true;total++;if(scene===1&&total%12===0){[0,2,4].forEach((d,i)=>audio.note(3,scaleHz(d+(total/12)%3),.25+i*.25,.29,i*.075,1.3))}if(scene===2&&total%12===0){[0,2,4].forEach((n,i)=>audio.note([0,1,3][total/12-1],scaleHz(n-2*(total/12-1)),.3+i*.2,.36,i*.11))}status()
 if(mat===4&&chain&&scene!==2){
   const nearby=near(o).filter(v=>matOf(v)===4&&distance(o,v)<.16).slice(0,hero===4?2:1)
   nearby.forEach((v,i)=>release(v,delay+.075*(i+1),false))
 }
 return true}
const distance=(a,b)=>Math.hypot((a.x-b.x)*w,(a.y-b.y)*h)/side
function near(p){return nodes.filter(available).sort((a,b)=>distance(a,p)-distance(b,p))}
function capture(e){
 const take=hand||(scene===5&&keepsake?.hero===hero?keepsake:null)
 if((scene===3||scene===5)&&take&&take.events.length<800)take.events.push({...e,t:now()-take.start+(e.delay||0)*1000})
}
function note(n,x,weight=1,delay=0,kind=hero,duration){
 const hz=scaleHz(n);if(enabled()&&hand&&adventure.stage===0){hand.melody.push({hz,x,y:hand.y,at:now()+delay*1000});if(hand.melody.length>4)hand.melody.shift()}audio.note(kind,hz,x,weight,delay,duration);capture({type:'note',kind,hz,x,weight,delay,duration})
}
function loopPhrase(lane){
 for(const e of lane.events)later(()=>{
   if(loops.get(lane.hero)!==lane)return
   if(e.type==='note')audio.note(e.kind,e.hz,e.x,e.weight*.6,0,e.duration,audio.lanes[lane.hero],e.material)
   else if(e.type==='start'){loopBows.get(lane.hero)?.stop();loopBows.set(lane.hero,glass(ctx,audio.lanes[lane.hero],e.x,e.y,2,true))}
   else if(e.type==='move')loopBows.get(lane.hero)?.move(e.x,e.y,e.depth,2)
   else{loopBows.get(lane.hero)?.stop();loopBows.delete(lane.hero)}
 },e.t)
}
function updateBand(t){if(!audio)return;if(scene!==3&&scene!==4)return;for(const lane of loops.values())if(t>=lane.next){loopPhrase(lane);lane.next=t+lane.period}}
function spin(){
 const p=hand;if(!p)return
 const o=near(p).find(v=>distance(v,p)<.25+Math.min(.22,p.count*.023));if(!o||!release(o))return
 const band=Math.min(3,Math.floor(distance(o,p)/.1))
 p.degree=(p.degree+dir+5)%5;const n=band+p.degree
 note(n,p.x,.92,.055)
 if(spinTotal>=12&&p.count%3===0)note(n+2,1-p.x,.36,.135,1)
 if(spinTotal>=32&&p.count%5===0){note(n+4,.33,.27,.18,0);note(n+5,.69,.19,.24,4)}
 spinTotal++;p.count++;p.lastNote=n;o.pull={x:p.x,y:p.y};status()
}
function touch(e){const b=pad.getBoundingClientRect();return {x:clamp((e.clientX-b.left)/w),y:clamp((e.clientY-b.top)/h),force:e.pressure===.5?0:e.pressure}}
function trace(q){
 if(enabled()&&ecology.adjusting){ecology.tune(q,w,h);Object.assign(hand,q);return}
 const p=hand,dx=q.x-p.x,dy=q.y-p.y,dt=Math.max(.012,(now()-p.moved)/1000)
 if(hero===4){
   const ax=(p.x-.5)*w,ay=(p.y-.47)*h
   if(Math.hypot(ax,ay)>.045*side)p.turn+=Math.atan2(ax*dy*h-ay*dx*w,ax*(ax+dx*w)+ay*(ay+dy*h))
   if(Math.abs(p.turn)>.20){const next=Math.sign(p.turn)
     if(next!==dir){dir=next;flipped=now();[0,1,2].forEach((v,i)=>note(Math.max(0,p.lastNote+dir*v),q.x,.48,.048*i));status()}
     p.turn=0
   }
 }
 if([0,1,3].includes(hero)){
   const steps=Math.max(1,Math.ceil(distance(p,q)/.035))
   for(let i=1;i<=steps;i++){const a={x:p.x+dx*i/steps,y:p.y+dy*i/steps}
     for(const o of near(a)){if(matOf(o)===5?threadDistance(o,a,w,h)>.048:distance(a,o)>(hero===1?.085:.065))continue
       if(!p.links.includes(o)){p.links.push(o);if(hero!==1)note(o.n,o.x,.17);if(matOf(o)===5)materialNote(5,scaleHz(Math.round((1-size(o))*6)),o.x,0,.23,.42)}
     }
   }
 }
 if(p.links.length&&matOf(p.links.at(-1))===5&&Math.hypot(dx,dy)>.006&&now()-(p.plucked||0)>140){
   const string=p.links.at(-1),tension=Math.min(1,distance(q,string)*3)
   materialNote(5,scaleHz(Math.round((1-size(string))*6))*2**(tension*.45),string.x,0,.22,.48)
   p.plucked=now()
 }
 if(Math.hypot(dx,dy)>.006&&p.path.length<1800)p.path.push(q)
 p.speed=Math.min(1,distance(p,q)/dt*1.6);Object.assign(p,q);p.moved=now()
}
function inside(o,path){let yes=false;for(let i=0,j=path.length-1;i<path.length;j=i++){const a=path[i],b=path[j];if((a.y>o.y)!==(b.y>o.y)&&o.x<(b.x-a.x)*(o.y-a.y)/(b.y-a.y)+a.x)yes=!yes}return yes}
function start(e){
 if(hand||scene===2&&total===36)return
 wake();pad.setPointerCapture(e.pointerId);const q=touch(e)
 hand={...q,hero,melody:[],id:e.pointerId,start:now(),moved:now(),links:[],path:[q],events:[],count:0,degree:4,turn:0,lastNote:3,depth:.025,speed:0,recordAt:0,trail:[]}
 balance()
 if(enabled()&&ecology.grab(q,nodes,w,h,adventure.stage))return
 if(hero===4){dir=1;spin();hand.timer=setInterval(spin,85)}
 else if(hero===5){hand.bow=glass(ctx,audio.input,q.x,q.y,2,true);capture({type:'start',...q})}
 else if(hero===2){const root=near(q)[0];if(root&&distance(root,q)<.14)near(root).filter(o=>distance(o,root)<.25).slice(0,scene===1?7:4).forEach((o,i)=>{if(release(o,i*.109))note(o.n,o.x,1/(1+i*.13),i*.109)})}
 else trace(q)
}
function end(ok){
 const p=hand;if(!p)return;clearInterval(p.timer)
 if(formal&&ok&&(p.bow||hero===4&&p.count))fadingGesture={x:p.x,y:p.y,dir,depth:p.depth,points:p.bow?p.trail:null,start:now()}
 if(p.bow){p.bow.stop();capture({type:'stop'})}
 if(ok&&!ecology.adjusting){
   if(hero===4&&p.count>=5){const root=p.lastNote%5;[0,2,4,5].slice(0,p.count>=12?4:3).forEach((d,i)=>note(root+d,.2+.18*i,.43/(1+i*.28),.085+i*.135,5,1.35))}
   if(hero===5){const f=pitch(p.x,2);[1,1.5,2].forEach((ratio,i)=>{const hz=f*ratio,weight=(.25+.13*p.depth)/(1+i*.45);audio.note(5,hz,p.x,weight,i*.035,.72);capture({type:'note',kind:5,hz,x:p.x,weight,delay:i*.035,duration:.72})})}
   if(hero===0||hero===1)p.links.forEach((o,i)=>{if(release(o,i*Math.min(.093,1.35/p.links.length)))note(hero===1?Math.floor(p.links[0].x*4)+8-Math.abs(i%16-8):o.n,o.x,.94,i*Math.min(.093,1.35/p.links.length))})
   if(hero===3){const selected=new Set([...p.links,...nodes.filter(o=>available(o)&&inside(o,p.path))]);const hits=[...selected].filter(o=>release(o))
     if(hits.length){const root=hits[0].n%5;[0,2,4,5,7].slice(0,Math.min(5,hits.length+2)).forEach((n,i)=>note(root+n,.24+i*.12,.65,.025*i,3))}}
   if(scene===3&&p.events.length){if(hero===5&&!p.events.some(e=>e.type==='stop'))p.events.push({type:'stop',t:now()-p.start})
     loopBows.get(hero)?.stop();loopBows.delete(hero)
     const period=Math.max(2600,now()-p.start+1050,...p.events.map(e=>e.t+650))
     resting.delete(hero);loops.set(hero,{hero,events:p.events,period,next:now()+750});refreshChairs()}
 }
 if(ok&&scene===5){
   if(enabled()&&p.bell)ecology.echo(p.melody.length?p.melody:[p.bell],nodes)
   if(p.events.length){
     if(p.bow&&!p.events.some(e=>e.type==='stop'))p.events.push({type:'stop',t:now()-p.start})
     keepsake=p
   }
 }
 ecology.drop();hand=null;balance();status()
}
function frame(t){
 for(const bucket of materialOnsets.keys())if(bucket<Math.floor(t/36))materialOnsets.delete(bucket)
 updateBand(t);const dt=Math.min(.08,Math.max(0,(t-last)/1000));last=t;g.clearRect(0,0,w,h)
 if(formal)$('next-stage').disabled=scene===5&&t<adventure.encoreUntil
 if(scene===5){adventure.landscape(g,w,h,t);for(const o of nodes)adventure.move(o,t);if(enabled())ecology.frame(g,nodes,ecology.adjusting?null:hand,t,w,h,adventure.stage)}
 if(hand?.bow){const p=hand;p.speed*=Math.exp(-dt*5)
   p.depth+=(Math.max(p.force,1-p.speed)-p.depth)*(1-Math.exp(-dt*1.8))
   p.bow.move(p.x,p.y,p.depth,2)
   if(t-p.recordAt>65){if(formal){p.trail.push({x:p.x,y:p.y});if(p.trail.length>15)p.trail.shift()}capture({type:'move',x:p.x,y:p.y,depth:p.depth});p.recordAt=t}
   const o=near(p)[0];if(o&&distance(o,p)<.085&&(matOf(o)!==6||p.depth>=(o.layer||0)*.26)&&t-(p.crushed||0)>175){release(o);p.crushed=t}
 }
 g.lineWidth=1
 if(scene!==5)for(let i=1;i<=4;i++){g.strokeStyle='#91c3cf28';g.beginPath();g.arc(w*.5,h*.47,i*side*.1,0,tau);g.stroke()}
 if(hero===1||hero===3){
   for(let i=0;i<13;i++){const x=w*(.08+i*.07),bend=Math.sin(i*.28)*h*.10
     g.strokeStyle=hero===1?'#e7c68e44':'#d0baff40';g.lineWidth=hero===1?1:4
     g.beginPath();g.moveTo(x,h*.2+bend);g.lineTo(x,h*.82-bend*.3);g.stroke()}
   g.lineWidth=1
 }
 if(scene===5?(!enabled()&&(adventure.stage===7||adventure.stage===8)):material===7){
   g.strokeStyle='#bfcc8d78'
   for(const rail of [.54,.73])for(let i=0;i<=4;i++){g.beginPath();g.moveTo(Math.max(0,i/4-.052)*w,rail*h);g.lineTo(Math.min(1,i/4+.052)*w,rail*h);g.stroke()}
 }
 for(const o of nodes){
   const age=t-o.used
   const visualAge=t-(o.visualAt??-Infinity)
   g.globalAlpha=1
   if(formal)playGlow(g,matOf(o),o.x*w,o.y*h,visualAge)
   const displayAge=formal&&o.broken?visualAge:age
   if(!available(o)&&displayAge>240)continue
   const pull=o.pull&&age<240?Math.min(1,age/190):0
   const x=(o.x+(pull?(o.pull.x-o.x)*pull:0))*w,y=(o.y+(pull?(o.pull.y-o.y)*pull:0))*h
   g.globalAlpha=displayAge>=0&&displayAge<240?Math.max(.05,1-displayAge/240):1;g.fillStyle=palette[o.i%6]
   const materialId=matOf(o)
   const stretch=hand?.links.includes(o)?Math.min(1,distance(o,hand)*3):0
   const tremor=formal&&visualAge>=0&&visualAge<190&&materialId===5?.15*Math.sin(visualAge*.10)*(1-visualAge/190):0
   if(materialId>=0){
     const thread=materialId===5?{half:threadHalf(o),bend:o.bend||0,stretch:stretch+tremor}:null
     if(!formal||!drawMaterialArt(g,materialId,o,x,y,size(o),thread))glyph(g,materialId,o,x,y,t,stretch)
   }else {g.beginPath();g.moveTo(x,y-8);g.lineTo(x+6,y);g.lineTo(x,y+8);g.lineTo(x-6,y);g.closePath();g.fill()}
   if(scene===5&&adventure.touched(o)){g.strokeStyle='#fcdd95';g.beginPath();g.arc(x,y,14,-2.4,-.6);g.stroke()}
   if(hand?.links.includes(o)){g.strokeStyle='#faffdf';g.beginPath();g.arc(x,y,12,0,tau);g.stroke()}
 }
 g.globalAlpha=1;drawTails(g,tails,t,w,h,formal)
 if(formal){
   if(hand?.bow)gestureLight(g,{depth:hand.depth,points:hand.trail},0,w,h)
   else if(hero===4&&hand?.count)gestureLight(g,{x:hand.x,y:hand.y,dir},(t-hand.start)%650,w,h)
   else if(fadingGesture)gestureLight(g,fadingGesture,t-fadingGesture.start,w,h)
 }
 if(hand){const x=hand.x*w,y=hand.y*h;g.strokeStyle=t-flipped<450?'#ffd799':'#c2f2df'
   g.beginPath();g.arc(x,y,17+hand.depth*14,dir*t*.005,dir*t*.005+5);g.stroke()
   if(hero===3||hero===1||hero===0){g.beginPath();hand.path.forEach((q,i)=>i?g.lineTo(q.x*w,q.y*h):g.moveTo(q.x*w,q.y*h));g.stroke()}
 }
 requestAnimationFrame(frame)
}
pad.onpointerdown=start;pad.onpointermove=e=>{if(hand?.id===e.pointerId)trace(touch(e))}
pad.onpointerup=e=>{if(hand?.id===e.pointerId){trace(touch(e));end(true)}}
pad.onpointercancel=pad.onlostpointercapture=e=>{if(hand?.id===e.pointerId)end(false)}
$('hero').onchange=$('scene').onchange=setup
$('material').onchange=()=>{
 end(false);material=$('material').selectedIndex-1
 for(const o of nodes){o.layer=0;o.cool=0;if(scene!==2)o.used=-1e5}
 tails.length=0;setup()
}
const slot='resonance.atelier.ensemble.v1'
function slotLabel(exists){
 $('recall').disabled=!exists;$('night-listen').disabled=!exists;$('night-link').hidden=!exists
 $('keep').textContent=exists?tr('今の合奏で上書き'):tr('合奏を保存')
}
try{slotLabel(localStorage.getItem(slot)!==null)}catch{$('save-msg').textContent=tr('このブラウザでは保存を利用できません。')}
$('keep').onclick=()=>{
 if(hand||!loops.size)return
 const t=now()
 const lanes=Array.from(loops.values(),({hero,events,period,next})=>({hero,events,period,wait:Math.max(0,next-t),rest:resting.has(hero)}))
 try{
   if(localStorage.getItem(slot)!==null&&!confirm(en?"Replace the saved ensemble?":"保存済みの合奏を上書きしますか？"))return
   localStorage.setItem(slot,JSON.stringify({version:1,hero,material,mix:$('mix').selectedIndex,lanes}))
   slotLabel(true);$('save-msg').textContent=lanes.length+tr('人の合奏を保存しました。')
 }catch{$('save-msg').textContent=tr('保存できませんでした。ブラウザの保存設定・空き容量を確認してください。')}
}
function openScore(){
 if(hand)return
 let saved
 try{
   saved=JSON.parse(localStorage.getItem(slot))
   if(!validScore(saved))throw Error()
 }catch{$(scene===4?'night-msg':'save-msg').textContent=tr('保存した合奏を読み込めませんでした。');return}
 wake();clearBand()
 if(scene===3){material=Number.isInteger(saved.material)&&saved.material>=0&&saved.material<8?saved.material:(formal?0:-1);$('material').selectedIndex=material+1;$('hero').selectedIndex=saved.hero;$('mix').selectedIndex=saved.mix;setup()}
 const first=Math.min(...saved.lanes.map(l=>l.wait)), t=now()+180
 for(const lane of saved.lanes){
   loops.set(lane.hero,{hero:lane.hero,events:lane.events,period:lane.period,next:t+lane.wait-first})
   if(lane.rest)resting.add(lane.hero)
 }
 refreshChairs();balance();status();$('save-msg').textContent=saved.lanes.length+tr('人の合奏を開きました。')
}
$('recall').onclick=openScore
$('night-listen').onclick=()=>{
 if(!loops.size){openScore();return}
 clearBand();status()
}
$('action').onclick=()=>{end(false);if(scene===3){if(!loops.size||confirm(en?"Clear the current ensemble?":"演奏中の合奏を消しますか？"))clearBand()}else{total=0;field()}status()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){end(false);stopAudio();ecology.reset();tails.length=0;fadingGesture=null;status()}})
$('mix').onchange=balance
$('partner').onclick=()=>{$('hero').selectedIndex=hero===5?1:5;setup()}
if(new URLSearchParams(location.search).get('play')==='duo'){$('scene').selectedIndex=3;$('hero').selectedIndex=1}
if(new URLSearchParams(location.search).get('play')==='night'){$('scene').selectedIndex=4;$('hero').selectedIndex=5}
function enterStage(s){end(false);clearBand();stopAudio();adventure.enter(s);field();status();setup()}
if(formal){
 $('eco-toggle').onchange=e=>{
   end(false);ecosystemOn=e.target.checked;ecology.reset()
   for(const o of nodes)for(const key of ['ecoRails','half','bend','tuned','bloom'])delete o[key]
 }
 $('souvenir').onclick=()=>{
   if(!keepsake||hand)return
   const take=keepsake,events=take.events
   $('scene').selectedIndex=3;$('hero').selectedIndex=take.hero;setup();wake()
   // Load accompaniment into memory; the saved slot changes only on Save.
   let accompaniment=null
   try{const s=JSON.parse(localStorage.getItem(slot));if(validScore(s))accompaniment=s}catch{}
   if(accompaniment){
     const first=Math.min(...accompaniment.lanes.map(l=>l.wait))
     for(const lane of accompaniment.lanes){
       if(lane.hero===take.hero)continue
       loops.set(lane.hero,{hero:lane.hero,events:lane.events,period:lane.period,next:now()+400+lane.wait-first})
       if(lane.rest)resting.add(lane.hero)
     }
   }
   loops.set(take.hero,{hero:take.hero,events,period:Math.max(2600,...events.map(e=>e.t+1050)),next:now()+400})
   refreshChairs();balance();status()
 }
}
if(formal)$('journey-stage').onchange=e=>enterStage(Number(e.target.value))
if(formal)$('next-stage').onclick=()=>{
 if(scene===5){
   if(!adventure.done)return
   if(adventure.stage<8)enterStage(adventure.stage+1)
   else{$('scene').selectedIndex=4;setup()}
   return
 }
 $('scene').selectedIndex=scene===1?2:3;setup()
}
const query=new URLSearchParams(location.search)
if(formal&&query.get('play')==='journey')$('scene').selectedIndex=5
if(query.get('play')==='materials'){
 const pairs=new Map([['threads',[1,5]],['shell',[5,6]],['seeds',[3,7]]])
 const [player,mat]=pairs.get(query.get('pair'))||[4,4]
 $('scene').selectedIndex=3;$('hero').selectedIndex=player;$('material').selectedIndex=mat+1;material=mat
}
new ResizeObserver(resize).observe(pad);resize();setup();requestAnimationFrame(frame)

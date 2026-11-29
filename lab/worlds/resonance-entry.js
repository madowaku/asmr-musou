import {en,t} from './locale.js'
import {installPickers} from './pickers.js'
const lang=en?'en':'ja'
document.documentElement.lang=lang
document.getElementById('journey-door').href='?play=journey&lang='+lang
document.getElementById('world-home').href='../../index.html?lang='+lang
document.getElementById('night-link').href='?play=night&lang='+lang
if(en){
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
 while(walker.nextNode()){const n=walker.currentNode;if(n.data.trim())n.data=t(n.data)}
 document.querySelectorAll('[aria-label]').forEach(el=>el.setAttribute('aria-label',t(el.getAttribute('aria-label'))))
}
await import('../resonance/players.js')

installPickers()

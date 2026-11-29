import {language} from './lang.js'
import {glyph} from '../resonance/materials.js'
const lang=language(), en=lang==='en'
document.documentElement.lang=lang
if(en)document.querySelectorAll('[data-en]').forEach(el=>el.textContent=el.dataset.en)
const button=document.querySelector('button')
button.textContent=en?'日本語':'English';button.lang=en?'ja':'en'
button.onclick=()=>{const next=button.lang;try{localStorage.setItem('crunch-flow-language',next)}catch{}location.search='?lang='+next}
for(const a of document.querySelectorAll('nav a'))a.href+='?lang='+lang
const g=document.querySelector('canvas').getContext('2d')
for(let i=0;i<36;i++){const angle=i*2.4,r=11+Math.sqrt(i)*15;glyph(g,i%8,{i},110+Math.cos(angle)*r,98+Math.sin(angle)*r,0,0)}

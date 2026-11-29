import {language} from './lang.js'
const lang=language(), en=lang==='en'
document.documentElement.lang=lang
if(en)document.querySelectorAll('[data-en]').forEach(el=>el.textContent=el.dataset.en)
const button=document.querySelector('button')
button.textContent=en?'日本語':'English';button.lang=en?'ja':'en'
button.onclick=()=>{const next=button.lang;try{localStorage.setItem('crunch-flow-language',next)}catch{}location.search='?lang='+next}
for(const a of document.querySelectorAll('nav a'))a.href+='?lang='+lang

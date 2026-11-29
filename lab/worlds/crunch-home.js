const returnLink=document.getElementById('world-home')
const en=window.StudioLanguage.en
returnLink.href='./index.html?lang='+(en?'en':'ja')
returnLink.textContent=en?'‹ Choose a world':'‹ 世界を選ぶ'

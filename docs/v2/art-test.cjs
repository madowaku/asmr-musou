async function chooseArt(page, selector, index){
 await page.locator(selector+'-picker').click()
 await page.locator('.picker-card[data-option="'+index+'"]').click()
}
module.exports={chooseArt}

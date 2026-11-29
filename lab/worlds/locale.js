import {language} from './lang.js'
export const formal=document.documentElement.dataset.world==='resonance'
export const en=formal&&language()==='en'
const text={
 '響きの冒険へ ↗':'Enter Resonance Adventure ↗','音の生態系':'Resonance Ecosystem','一節を楽団へ':'Take phrase to ensemble','響きの冒険':'Resonance Adventure','旅の行き先':'Destination','次の土地へ':'Travel onward','夜の庭へ':'Visit the Night Garden',
 '‹ 世界を選ぶ':'‹ Choose a world','舞台':'Stage','奏者':'Performer','素材':'Material',
 '響きの庭園':'Resonance Garden','音楽無双':'Music Musou','巨大オルゴール':'Giant Music Box','六人の楽団':'The Ensemble','夜の演奏庭園':'Night Garden',
 '音奏士 · 水晶ベル':'Resonator · Crystal Bell','大剣士 · ハープ':'Slasher · Harp','拳闘士 · マリンバ':'Crusher · Marimba','魔法使い · パイプオルガン':'Caster · Pipe Organ','双剣士 · 音の万華鏡':'Spinner · Kaleidoscope','ローラー · グラスハープ':'Roller · Glass Harp',
 '奏者のみ（比較）':'Performer only','水晶ベル':'Crystal Bells','音の水滴':'Water Drops','オルゴール鉱石':'Music Box Ore','音花':'Song Flowers','音泡':'Sound Bubbles','音糸':'Melody Threads','響貝':'Echo Shells','音の種':'Tone Seeds',
 '結晶をつないで離すと、指の順にベルが響きます。':'Trace the crystals, then lift. Bells ring in the order you chose.',
 '弦を横切って一振り。指を離すと、ハープが流れます。':'Sweep across the strings and lift to play a harp run.',
 '素材をタップ。マリンバの音が近くの素材へ跳ねます。':'Tap a material. Marimba notes bounce to its neighbours.',
 '光をなぞって集め、輪を描いて離すとパイプの和音になります。':'Gather the lights, draw a circle and lift to open an organ chord.',
 '長押しで吸い込み。庭の中心を回り、向きを返すと旋律も折り返します。':'Hold to draw pieces in. Circle the centre and reverse to turn the melody.',
 '横は音程、縦は素材。ゆっくり押し込んでから離すと和音が残ります。':'Glide sideways for pitch and vertically for timbre. Hold, then lift to leave a chord.',
 '　一節ずつ奏者を替えると重なります。':' Switch performers to layer phrases.',
 '外殻':'Outer shell','内層':'Inner layer','共鳴核':'Resonance core','共鳴核を解放':'Core released','解放 ':'Released ','重なる奏者 ':'Playing ',
 '音 OFF':'Sound OFF','音 ON':'Sound ON','組み直す':'Rebuild','楽団の音を消す':'Clear ensemble','の重奏':' loop','・休み':' · resting','・演奏中':' · playing','↻ 上行':'↻ rising','↺ 下行':'↺ falling',
 '楽器をタップして休む／戻る':'Tap an instrument to rest or rejoin.','一節弾くと、その奏者の音がここに残ります。':'Play a phrase to leave its instrument here.',
 '合奏を止める':'Stop ensemble','保存した合奏を聴く':'Play saved ensemble','保存した合奏を再演中　':'Replaying · ','人が演奏':' playing','自由に演奏できます。六人の楽団で保存すると、ここでその合奏も聴けます。':'Play freely, or save a phrase in The Ensemble to hear it here.','気が向いたら、合奏の上で自由に弾けます。':'Play along whenever you like.',
 'この端末の保存枠':'Saved ensemble','このブラウザに合奏を1つ保存できます。':'Keep one ensemble in this browser.','合奏を保存':'Save ensemble','保存した合奏を開く':'Open saved ensemble','今の合奏で上書き':'Replace saved ensemble','夜の庭で聴く ↗':'Listen in the night garden ↗','このブラウザでは保存を利用できません。':'Saving is unavailable in this browser.','人の合奏を保存しました。':' performers saved.','保存できませんでした。ブラウザの保存設定・空き容量を確認してください。':'Could not save. Check browser storage and free space.','保存した合奏を読み込めませんでした。':'Could not read the saved ensemble.','人の合奏を開きました。':' performers loaded.',
 '音楽素材の演奏面':'Play the musical materials','奏者別の重奏切替':'Ensemble instruments','巨大オルゴールへ':'Open the giant music box','楽団で奏でる':'Play in the ensemble'
}
export const t=s=>en?(text[s]??s):s
export const materialTips=['Bell size sets its pitch.','A broken drop leaves a smaller echo.','Ore breaks into a short rising phrase.','Petals unfold in sequence.','Big bubbles sound low. A pop travels to nearby bubbles.','Pick up a string, stretch it and lift. Longer strings sound lower.','Return to a shell to hear its three layers.','Falling seeds play the rails and floor as they bounce.']

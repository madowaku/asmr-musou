# REAL TEXTURE AUDIO — 聴感評価前

docs/v2/listen-texture.html を開き、音量を小さめに固定。石鹸の粒立ち、ロウの割れ際、ゼリーの吸着、18連の耳疲れを比較する。各2秒で1・4・18個の破壊を同じPCMエンジンで再生。音楽やキャラ音を含まない。比較ページでは合成側を0.5 dB下げる。実際のゲームは studio.html?sound=A が合成改善版、指定なしまたは ?sound=real が実録混合版。音の採用は本人の試聴後。

## 調査と加工

- 共有 Audio/SoapBall-CC0-v1 の紙袋、ピスタチオ殻、砂糖。Freesound公開HQ MP3と保存済みCC0証拠のSHA-256を照合。BariBariとASMR-Playroomも調査し、証拠が揃い再編集できる3原音を優先。https://creativecommons.org/publicdomain/zero/1.0/
- v1.4 SOUND_ATELIER.md のAは合成、BはLumina置換、Cは同じ声の中で混合。過去の自動比較は聴感の採用結果を含まない。Cの方法を応用し、Luminaの瓶・布・野菜等を含む加工済み3音を旧SOUND_SOURCES.jsonのWAVハッシュと照合。実物の石鹸やゼリー自体の録音ではない。録音の作者とURLは studio/sound/texture-sources.json。Lumina-LICENSE.txt に従いゲームに同梱し、音素材集として再配布しない。
- Pixabay の指定短縮URLは取得できず、https://pixabay.com/sound-effects/search/squish/ から Slime Squish 7 と Wet Squelch を候補確認。https://pixabay.com/service/license-summary/ の独自条件があるため今回は未使用。追加費用なし。
- 過去の比較用URLは現行 studio.html 冒頭でlang以外が消える。研究用にAとrealだけ許可。旧B/Cの復活や響きの世界の変更は行わない。
- Python + NumPy + FFmpeg で python docs/v2/build-texture.py を実行すると共有原音・旧研究資料からPCMを再生成。短い抜粋を帯域制限し、16 kHzモノラルで保存。studio/sound/texture.js で立ち上がりと残響を重ね、元のエネルギーに合わせてピークを抑える。node docs/v2/texture-check.cjs で比較WAVを生成。44.1/48 kHzとも比較シーンの発音落ち0。48 kHzの合成 / 実録混合は -29.1 / -29.6 LUFS、true peak -9.1 / -8.8 dBTP。全プレイ場面の保証はしない。

## BARIBARI 指操作版・2026-12-06

対象は図鑑のリアル素材のみ。比較WAVは通常9素材のまま。camera-game-lab の .worktrees/biri-biri (beb8a5d) で docs/BARI_FEEL_20261022.md、src/bariBari/{soundFeel,materialMotion,audio}.js と docs/bari-bari-audio.json を参照。python docs/v2/build-bari.py が共有原音3点と加工済み4点のSHA-256を照合。出典は studio/sound/bari-sources.json。24 kHz、短縮、端のフェードとゲイン調整。石鹸は一度に最大3音を18ms間隔、ロウは亀裂と破断に別の音を使用。カメラなし。石鹸をなぞる操作とロウの2回押しは維持。

動画 SGs14ptTRso の色の異なる削り面、EnnGZ3n4gUQ の手元の小片を参考にした。nY7QrZEQKqE は押す場面、dxmmObl2JLk は冒頭タイトルまで。映像や音源の取り込み、音声の聴取評価はしていない。薄いロウ片の傾きと着地はBARIBARIの既存研究を参照した。

## REAL TEXTURE AUDIO 2 — 2026-12-06

研究版の「リアル素材を触る」で前版（4e921d8 の音）と「雪と卵の殻」を切替。既定は後者。比較は同じ位置を置き直して行う。?sound=A は合成のみで切替非表示。通常の9素材と既存の比較WAV、響きの世界は対象外。

python docs/v2/build-fracture.py でローカルLuminaの録音台帳に対して全6テイクを検証し、必要な部分だけを24 kHzに変換。出典、元PCMハッシュ、切り出し位置は studio/sound/fracture-sources.json。ゲーム内用途のライセンスは studio/sound/Lumina-LICENSE.txt 参照。雪を踏む音を石鹸の削り始めに、卵殻をロウのひび、割れと着地に使用。着地は破片の描画時計で判定し、1区画1回まで、65ms以内の重複・非表示・動き軽減時の遅延音を抑制。

390×844 のEdgeで横なぞり2回、ロウ2か所を各2回押す操作を比較。録音はゲーム内バスから取得。新旧の聴感、実機スピーカーでの違いは未判定。

## REAL TEXTURE AUDIO 3 — 2026-12-06

「雪と卵の殻」は07ea412の比較音。「指に合わせる」が今回の既定。石鹸は同じ距離をゆっくり、次に速くなぞる。キャンバス上の移動速度で雪の再生速度、粒の間隔、削れ音の比率が変わる。ロウは同じ箇所を2回押し、2回目を短く離す場合と長く保持する場合を比較。破断した指を離したときだけ水中の気泡と柔らかい音が戻る。圧力センサーは使用しない。

追加のCC0録音はfelix.blumeの水中気泡2テイク。build-fracture.pyで台帳のSHA-256を照合。Edge 390×844で前版と新版の操作を自動比較し、破断後の戻り音は旧0回、新2回。新の短押し・長押しで再生速度1.11と0.94。実機の聴感評価は未実施。

## TACTILE POLISH（薄氷・磁石の粒）— 2026-12-12

研究ブランチ `research/tactile-polish`（`52f836b` 起点）で薄氷・磁石の粒の視覚演出と実録フォーリーを強化。図鑑内トレイ上部の「現行版 (52f836b) / ブラッシュアップ版」でリアルタイム比較可能（通常9素材・響きの世界は未変更）。

`python docs/v2/build-tactile.py` でローカル Lumina 録音台帳（全7ソース・10テイク、すべて CC0-1.0・商用利用可）の SHA-256 を照合し、帯域制限・フェード・正規化した 24 kHz モノラル PCM を `studio/sound/tactile-pcm.js`（約109 KB）へ格納。出典・作者・URL・ライセンス・加工フィルタ・切り出し位置は `studio/sound/tactile-sources.json` に記録。
- 薄氷：`davilca`（Break Ice）、`unfa`（Glass Break）、`BillyPalmer`（Glass lid on）、`damarlo`（Waterdrop falling on water surface）を使用。
- 磁石の粒：`metrostock99`（2 SEAT BELT CLICKS）、`Breviceps`（Normal click）、`DBS_Sounds`（OBJCoin_coins_drop_on_table）を使用。

Edge 390×844 で同一操作を比較録音し、聴感音量は薄氷 -30.6 / -30.7 LUFS、磁石 -39.5 / -40.0 LUFS。実機スピーカー・イヤホンでの聴感採否は本人の試遊後に判断。

## TACTILE POLISH ROUND 3（多層ワックス・蜂の巣・面ファスナー・磁石拡張＋スピーカー調整）— 2026-12-12

研究ブランチ `research/tactile-polish` にて以下を追加（正式版 `deploy/production`・`release/v2.0-two-worlds`・既存研究ブランチ・響きの世界・ゲームルールは未変更、push 未実施）。

1. **追加 CC0-1.0 実録フォーリー（費用0円、ローカル Lumina 台帳で SHA-256 照合済み）**：
   `python docs/v2/build-tactile.py` で既存 7 ソースに加え下記 7 ソースを 24 kHz モノラル PCM（計約 237 KB、`studio/sound/tactile-pcm.js`）へ統合。出典・URL・ライセンス・元 PCM ハッシュ・フィルタ加工履歴・切り出しオフセットはすべて `studio/sound/tactile-sources.json` に記録。
   - `magclick`: `5ro4` (`Mouse click and double clicks.wav`, CC0-1.0, takes 0–2) — 磁石の精密吸着・1粒着脱クリック
   - `waxpeel`: `lunchmoney` (`Lettuce Ripping - Senn K6 SD 788T.WAV`, CC0-1.0, takes 0–1) — 多層ワックスの粘着剥離
   - `waxtear`: `LampEight` (`Bush weed grass cut rip tear`, CC0-1.0, take 0) — 多層ワックスの破断
   - `comb`: `minituffy` (`Long Wet Pepper Crunch with Rip.wav`, CC0-1.0, takes 0–1) — 蜂の巣の蜜ろう壁破砕
   - `ooze`: `billox30` (`Squelch.flac`, CC0-1.0, takes 0–1) — 蜂の巣の粘性ある蜜のにじみ
   - `vhook`: `bmacphail` (`Light Fabric Rustling, Zipper Zipping.wav`, CC0-1.0, takes 0–1) ＋ `LampEight` (take 1) — 面ファスナーの遅剥がし時・1本ずつのフック外れ音
   - `vrip`: `bmacphail` (`Light Fabric Rustling, Zipper Zipping.wav`, CC0-1.0, takes 0–1) — 面ファスナーの速剥がし時の連続バリバリ音
   - `fabric`: `mf_gloom` (`TELV 152 Burlap Bag Rustles.mp3`, CC0-1.0, take 0) — 面ファスナーの貼り直し押さえ音

2. **比較機能と磁石スピーカー用プレゼンス処理**：
   - 磁石の粒では「現行版 (52f836b)」/「繊細 (イヤホン)」/「実機スピーカー」の3段切替を追加。実機スピーカー時は専用パス（430 Hz HPF + 3350 Hz +3.8 dB ピーク + ゲイン 2.05 倍）を通し、粒子感を保ったまま薄氷と同等の聴感帯へ引き上げ。
   - 磁石の4つ目の遊び方「模様 (`craft`)」を追加（60度三角格子への吸着・塊ドラッグ合体 `multiSnap`・タップ1粒外し＆長押し外引き1粒ずつ外し `unlinkOne`）。`chain` の複数輪作成＆輪同士吸着 (`groupSnap`)、`gather` の再収集カスケード (`gatherChain`) も追加し、既存3操作（短ドラッグ移動・タップ散開・長押し伸縮）を維持。
   - Edge `390×844` 実測（同一操作）：
     - 磁石 3-way：`現行版` -39.3 LUFS (TP -19.1 dBFS) / `繊細` -40.8 LUFS (TP -19.2 dBFS) / `実機スピーカー` -32.3 LUFS (TP -9.3 dBFS)
     - 多層ワックス：`現行版` -33.4 LUFS (TP -14.0 dBFS) / `ブラッシュアップ版` -33.1 LUFS (TP -15.6 dBFS)
     - 蜂の巣：`現行版` -36.2 LUFS (TP -17.2 dBFS) / `ブラッシュアップ版` -33.8 LUFS (TP -17.1 dBFS)
     - 面ファスナー（遅剥がし＋貼り直し＋速引き）：-30.0 LUFS (TP -12.8 dBFS)

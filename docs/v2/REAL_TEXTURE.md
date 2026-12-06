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

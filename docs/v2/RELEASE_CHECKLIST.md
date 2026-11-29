# TWO WORLDS 公開判定

- [x] 独立ブランチ release/v2.0-two-worlds に統合。試遊版のゲームコードは 56a6b84。
- [x] 固定プレビュー https://a51acb2b.asmr-musou.pages.dev で日英の往復・旧進行・ボス・保存再演を確認。
- [x] 配信用 pages/ と ASMR-MUSOU-v2-RC.zip を生成。ZIPのルートは index.html。再生成はリポジトリ直下から python docs/v2/package.py <新規出力先>。
- [x] 比較用の研究HTMLをZIPから除外。公開用の画面に生態系比較を表示しない。
- [x] COVER.png（630×500）、TITLE.png、CRUNCH.png、RESONANCE.png を用意。カバーは既存の琥珀糖ワールド素材と世界樹のゲーム画面を使用。
- [ ] 実機で SAVE_MIGRATION と VALIDATION の聴感・復帰・タッチを確認。スマホスピーカーとイヤホンの両方で実施。
- [ ] itch.io非公開下書きのiframeで起動、タッチ、保存の持続を確認。公開先URLを決める。
- [ ] 人間の試遊と承認後、同一オリジンの本番へ配布。本番で旧進行の継続を確認してからitch.io・museum・SNSを個別に更新。

現行本番の復帰先は Pages deployment 333c635a-01d5-4020-b4b1-68a50b77719e。固定プレビューは比較用に保持する。

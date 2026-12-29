# ORBITAL / 3D Chat Station

90年代の3Dチャット文化に着想を得た、オリジナルの宇宙ステーション型交流空間です。第三者の旧サービス、商標、モデル、テクスチャ、マップを使用した公式再現ではありません。

## 使い方

- 「オンライン入場」は仮名と利用条件への同意が必要です。「ひとりで下見」は認証・チャットサーバーへの接続を行いません。
- PC：W/S（↑/↓）で前後、A/Dで左右、←/→あるいはマウスドラッグで視点変更。扉に近づいて E で入室します。
- タッチ操作：左下の方向ボタン、右下の旋回ボタン、画面ドラッグ、E / 入室ボタン。部屋一覧から直接移動可能。
- 中央広場から窓のある環状通路を進み、6つの公開テーマルームに入れます。
- チャットは同じ部屋の参加者のみ。6m以内表示は画面上のフィルターであり、暗号化された秘密の近距離チャットではありません。
- 参加者一覧の「非表示」で自分のチャット欄から特定参加者を非表示にできます。管理・通報機能はありません。
- BGMは初回ON。入場操作で、その部屋の曲を再生します。保存済みのミュート設定を優先し、音量を個別に変更できます。作品・演奏に関する出典は [BGM_CREDITS.md](./BGM_CREDITS.md)。

## 運用・データ

- GitHub Pagesなどの静的HTTPSホスティングに対応。オンライン版は独立したFirebase Realtime Databaseと匿名認証を必要とします。
- `firebase-config.mjs` に専用Firebaseプロジェクトの公開Web設定（管理鍵ではない）を設定し、`database.rules.json` を適用します。設定がない場合はオンラインに接続せず、下見のみ利用可能です。
- 各ユーザーの現在の部屋、仮名、選択アバター、位置、最新の1発言を同期。メッセージ履歴をサーバーに追加蓄積しません。メンバー権限の短期有効期限、クエリ100件上限、1秒間隔の発言更新、通信切断時の削除登録を使用。
- 匿名認証IDはセッション限り、音量設定は端末内。
- 本試作では参加者の実数上限や強固な荒らし対策を実装していません。匿名で入場できる公開空間です。無監督の児童生徒利用を想定しません。利用前に利用案内・所属先の情報保護方針を確認してください。

## 検証

`node station-smoke.test.mjs`（DOM模擬、実Canvasレンダラー `@napi-rs/canvas` 必要）  
`node network-smoke.test.mjs`（模擬RTDB、2人接続・同室通信・室間隔離・再接続・退出）
`node security-emulator.test.mjs`（別途Firebase Emulator構成が必要）

模擬試験は実機・実サーバーの負荷や同時接続を保証するものではありません。

## 90年代の3D交流空間に関する参照資料

- [Worlds Chat（1995年の紹介資料）](https://www.ccon.org/org/newscjun.html)
- [Wired（1995年の紹介記事）](https://www.wired.com/1995/12/net-surf-18/)
- [Internet Watch（1998年 WC/J3 紹介記事）](https://internet.watch.impress.co.jp/www/article/981026/special.htm)

これらの資料は当時の空間的なチャットの考え方を参考にするためのものです。実装は独自の設計・描画で、原作の画像、マップ、モデル、音声を転用していません。

## 権利表示

独自のアプリケーションコード・描画に関する権利は権利者に留保されます。本試作の利用案内と音楽ファイルの条件は別です。Bachの歴史的楽譜・楽曲には所有権を主張せず、デジタル音符データおよび音源の条件は [BGM_CREDITS.md](./BGM_CREDITS.md) に記載しています。

## アバター追加

既存8種を保持し、ペンギン、クマ、熱帯魚、チェスの駒、レトロロボット、蝶、浮かぶ顔のアリス、ピンクのブタの独自描画9種を追加しました（全17種）。当時の3Dチャット文化のモチーフから着想した新規制作であり、WC/J原版の画像・正確な再現ではありません。

アリスは Lewis Carroll の文学作品 *Alice’s Adventures in Wonderland*（1865年）に着想した独立したビクトリア朝風の描画です。現代の映画・商業作品の衣装デザインやWorlds Chatの原版アバターを複製していません。[1996年7月28日 San Francisco Chronicle](https://www.sfgate.com/entertainment/article/whole-new-worlds-3-d-environments-you-can-2973042.php) にWorlds Chatにおけるアリスへの言及があります。

## 宇宙ステーションの拡張

中央広場と環状通路を連続した空間として歩いて移動し、窓越しに独自の宇宙港・係留ポッドを見る設計です。環状通路と船外散策エリアは広場と同一チャット空間です。中央広場の一覧ボタンで安全な中央位置に戻ることができ、会話は消去されません。通路の先には船外エリアに続くメンテナンス連絡口があります。6室は従来の部屋IDを維持しながら、JOY ATRIUM、NOCTURNE HALL、QUIET CHAMBER、CLOUD DECK、KOI GARDEN、EARTH VIEWの独自内装に改めています。歴史的資料は [Worlds Chat Gold の回顧・画像](https://www.classic-computers.org.nz/blog/2022-12-15-chat-memories-part-2.htm)、[Damerの回顧](https://damer.com/avatars/book/fullbook/chwc/chwc4.htm)、[1995年の記録](https://ccon.org/papers/interart2.html)。空間・質感・装飾は新規設計であり、記録画像やマップを複製していません。

世界構造の回帰試験: `node world-smoke.test.mjs`（424床タイルの連結、6入口/復帰地点、10万回ランダム歩行、視線・船外境界）。BGMの初期ONと保存済みミュートを区別するには `node station-smoke.test.mjs` と `node station-smoke.test.mjs --saved-muted` を実行します。

ピンクのブタは当時のアバターのモチーフを参考にした新規の独立描画です（タキシードなし、元画像の転用なし）。

## 3Dアバター展示室

入場画面の「3Dアバター展示室へ」を選ぶと、17種のオリジナルアバターを壁の額絵として見て回れます。WASD／矢印・マウスドラッグまたは画面の方向ボタンで移動し、絵をクリックまたは近くでEを押して選択します。「決定して入場画面へ」で選択を引き継ぎます。展示室はFirebase接続やチャット認証を行いません。入場画面の直接選択も引き続き利用できます。

展示室の回帰試験： `node gallery-smoke.test.mjs`、`node gallery-smoke.test.mjs --blocked`、`node gallery-smoke.test.mjs --mobile`、`node avatar-choice.test.mjs`、`node station-smoke.test.mjs --returned-avatar`。Canvas実描画+DOM模擬で検証し、実機ブラウザでの公開版テストとは区別します。

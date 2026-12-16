ナンバト
========

身の回りの数字からモンスターを召喚し、名前を付けて集めるゲームです。
所持モンスターから2体を選び、スペースキーで1ターンずつ対戦します。
制作目的は、Node.js と MySQL で CRUD を実装し、登録データをゲームに活用することです。

■ 機能とCRUD
  Create : 召喚結果を確認してモンスターを登録
  Read   : 所持数と一覧を表示し、名前または5種類の能力で並び替え
  Update : 名前変更モーダルから名前だけを変更
  Delete : お別れモーダルで確認して物理削除
  対戦   : 2体の選択、先攻判定、HPゲージとログ、ターン交代と勝敗表示

■ 技術と動作環境
  Node.js 22 以降、npm、MySQL 8.0.16 以降（CHECK制約が有効な環境）
  HTML/CSS、Vanilla JavaScript、Fetch API、sessionStorage
  Express、mysql2、dotenv、Node.js標準のcrypto
  PCの現行ブラウザとキーボードを想定しています。

■ ディレクトリ
  public/index.html                タイトル
  public/home.html                 一覧、名前変更・削除モーダル
  public/summon.html               召喚、召喚結果モーダル
  public/battle-preparation.html   対戦モンスターの選択
  public/battle.html               対戦、対戦結果モーダル
  public/css/                      共通・画面ごとのスタイル
  public/js/                       API通信、共通入力検証、画面操作・対戦ルール
  public/images/                   共通ロゴ、モンスター、背景のSVG素材
  routes/monsters.js               5種類のAPIとSQLの呼び出し
  utils/                           ステータス生成、サーバーからの入力検証
  sql/init.sql                     DBとテーブルの定義
  server.js / db.js                Expressの起動 / MySQL接続プール
  tests/                           Node.js標準テストランナーによるテスト
  .env.example                     環境変数のサンプル
  design/                          参考デザイン（アプリの配信対象外）
  SPECIFICATION.md                 詳細仕様書

■ 準備と起動
  1. この README.txt があるフォルダで実行します。

       npm ci

  2. MySQLを起動し、DBを作成できるユーザーでSQLを実行します。
     root以外を使う場合は -u の後ろを実際のユーザー名に置き換えてください。
     DDLは既存のテーブルを削除・上書きしません。既存環境では
     SHOW CREATE TABLE nanbato.monsters; で定義を確認してください。

       mysql -u root -p < sql/init.sql

  3. .env がない場合に設定例をコピーし、.env を編集します。

       cp .env.example .env

     PORT=3000
     DB_HOST=localhost
     DB_PORT=3306
     DB_USER=root
     DB_PASSWORD=
     DB_NAME=nanbato

     DB_USER / DB_PASSWORD は自分のMySQLの値を設定してください。
     アプリのDBユーザーには nanbato.monsters の
     SELECT、INSERT、UPDATE、DELETE が必要です。
     .env はパスワードを含むため、Gitには追加しません。

  4. サーバーを起動して http://localhost:3000 を開きます。

       npm start

■ 操作方法
  START → ホーム → モンスター召喚。
  半角数字1〜10桁を入力して召喚し、結果を確認してから名前を付けます。
  「仲間にする！」で登録し、ホームへ戻ります。キャンセルでは登録しません。
  一覧では見出しで並び替え、鉛筆で名前変更、ゴミ箱で削除確認を開きます。
  対戦準備で、IDも召喚数字も異なる2体を選んで「対戦開始！」を押します。
  スペースキーを押すたび1回攻撃し、結果画面から対戦準備に戻れます。

■ ステータスの生成
  召喚数字を文字列のまま扱い、能力ごとに「召喚数字:hp」のような文字列を
  SHA-256で計算します。先頭8桁を整数にし、剰余で各能力の範囲に収めます。
  00123と123は別の召喚数字です。名前・ランダム値は計算に使いません。
  プレビューはDBを変更せず、登録時にはサーバーが同じ関数で再計算します。
  初期ATKは10〜150です。対戦中のATK上昇には上限がありません。

  旧版（初期ATKの上限300）のDBを使い続ける場合は、アプリを停止してから
  次のSQLを1回実行します。既存の召喚数字でATKだけを再計算します。
  新規セットアップでは init.sql だけでよく、この移行SQLは不要です。

       mysql -u root -p < sql/migrate_atk_150.sql

■ 対戦ルール
  先攻はSPDが高い側 → 初期HPが低い側 → DEF＋ATKが大きい側 → PLAYER A の順です。
  ダメージは現在ATK－相手のDEF（最低0）。受けた側のHPを最低0まで減らします。
  決着しなければ攻撃した側のATKをUP分増やし、相手へターンを渡します。
  どちらかのHPが0になった時点で終了します。決着後はターンを増やしません。
  sessionStorage には2体の初期情報のみ保存し、対戦開始時にコピーします。
  対戦中のHP・ATKや戦績はDBに書き込みません。

■ 実装上の工夫
  自作の名前は日本語のローマ字表記を使用しています。
  DBとAPIの名前は仕様どおりです。SQLはプレースホルダーを使用し、
  画面に出すモンスター名は textContent または入力欄の value に設定します。
  入力はサーバーでも検証します。操作中はボタンを無効にし、成功後は一覧を
  取り直します。再取得に失敗しても、登録・変更・削除は再送しません。
  画面やモーダルを一枚絵にせず、HTML/CSSと描き起こしたSVGで表現しました。

■ 実施した検証
  npm test: 入力境界値・SHA-256生成・5 APIのHTTP応答（DB呼び出しを代替）、
  先攻の4条件、ターン・HP・ATK・長押し防止、両側の勝敗と選択・保存を確認。
  分離MySQL 8.4.11: DDL適用、CHECK違反8例、実DBでのCRUD、同名・同数字の
  重複登録、プレビューと登録値の一致、同名への更新、対象だけの削除、
  別のアプリ起動からのデータ取得を確認。
  Chromium: 召喚の全角エラー・先頭0・キャンセル・連続送信、一覧での名前の
  安全な表示、6項目の昇降順、名前変更、削除の取消と確定、対戦準備、
  スペースでの攻撃、勝利表示、初期状態への再読み込み、対戦後のDB不変を確認。

■ 未確認事項・制限
  実DBテストは分離環境で実施しました。通常利用時は自分のMySQLの接続情報を
  .env に設定してください。MySQL 8.0.16本体やChromium以外のブラウザでは
  未確認です。デザインのイラストは参考画像と同一素材ではありません。

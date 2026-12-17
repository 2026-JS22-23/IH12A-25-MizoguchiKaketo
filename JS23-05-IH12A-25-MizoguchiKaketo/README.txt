ナンバト
========

身の回りの数字からモンスターを召喚し、名前を付けて集めるゲームです。
所持モンスターから2体を選び、スペースキーを押すたびに1回攻撃します。
制作目的は、Node.js と MySQL で CRUD を実装し、登録データをゲームに活用することです。

このアプリは「自分のPC（localhost）で動かす」ことだけを想定しています。
サーバーは 127.0.0.1 でのみ待ち受けるため、他のPCやインターネットからは
アクセスできません。認証機能もないので、公開サーバーへのデプロイは想定外です。

■ 機能とCRUD
  Create : 召喚結果を確認してモンスターを登録
  Read   : 所持数と一覧を表示し、名前または5種類の能力で並び替え
  Update : 名前変更モーダルから名前だけを変更
  Delete : お別れモーダルで確認して物理削除
  対戦   : 2体の選択、先攻判定、HPゲージとログ、ターン交代と勝敗表示

■ 必要なもの（事前にインストール）
  Git
  Node.js 22 以降（npm 付属）        確認: node -v
  MySQL 8.0.16 以降                  確認: mysql --version
    ※ CHECK制約が有効なバージョンが必要です。MariaDBは動作未確認です。
  PCの現行ブラウザ（Chromiumで確認済み）とキーボード

■ セットアップ手順（クローンから起動まで）
  すべて、アプリのフォルダ JS23-05-IH12A-25-MizoguchiKaketo の中で実行します。
  このフォルダには package.json と README.txt があります。
  リポジトリの最上位ではありません。

  1. クローンして、アプリのフォルダへ移動します。

       git clone https://github.com/2026-JS22-23/IH12A-25-MizoguchiKaketo.git
       cd IH12A-25-MizoguchiKaketo/JS23-05-IH12A-25-MizoguchiKaketo

  2. 依存パッケージをインストールします。
     package-lock.json のとおりに入れ直すため、必ず npm ci を使います。

       npm ci

  3. MySQL を起動しておきます。起動済みかは次で確認できます（パスワード入力後に
     「mysql>」が出ればOK。終了は exit）。

       mysql -u root -p

     起動方法の例:
       macOS (Homebrew) : brew services start mysql
       Windows          : 「サービス」から MySQL80 を開始
       Linux            : sudo systemctl start mysql

  4. データベースとテーブルを作ります。
     root 以外のユーザーを使う場合は -u の後ろを置き換えてください。
     このユーザーには CREATE DATABASE の権限が必要です。
     次のコマンドは macOS / Linux / Windows のどのシェルでも使えます。

       mysql -u root -p -e "source sql/init.sql"

     何度実行しても既存のデータは消えません。作成されるのは
     データベース nanbato とテーブル monsters です。
     確認:  mysql -u root -p -e "SHOW CREATE TABLE nanbato.monsters"

  5. 接続設定ファイル .env を作ります。.env は Git に含まれていないため、
     クローン直後は存在しません。サンプルをコピーしてください。

       macOS / Linux          : cp .env.example .env
       Windows (PowerShell)   : Copy-Item .env.example .env
       Windows (コマンドプロンプト) : copy .env.example .env

     .env をテキストエディタで開き、自分の MySQL に合わせて編集します。

       PORT=3000
       DB_HOST=localhost
       DB_PORT=3306
       DB_USER=｛your_mysql_user｝
       DB_PASSWORD=｛your_mysql_password｝
       DB_NAME=nanbato

     DB_USER と DB_PASSWORD は必ず自分の MySQL の値に書き換えてください。
     your_mysql_user / your_mysql_password は仮の文字列です。
     パスワードを設定していない場合はDB_PASSWORD= のように空にします。
     DB_NAME は nanbato のままにします。
     アプリ用のDBユーザーには nanbato.monsters の SELECT、INSERT、
     UPDATE、DELETE の権限が必要です。

  6. サーバーを起動します。

       npm start

     「ナンバト: http://localhost:3000」と表示されれば成功です。
     止めるときは、ターミナルで Ctrl+C を押します。

  7. ブラウザで http://localhost:3000 を開きます。
     タイトル画面で START を押し、ホームに「0体」と表示されれば準備完了です。
     別のターミナルで次を実行すると、API の応答も確認できます（空の一覧 [] が返ります）。

       curl http://localhost:3000/api/monsters

■ うまくいかないとき
  「処理に失敗しました。もう一度お試しください。」と画面に出る場合は、
  npm start を実行しているターミナルに原因のコードが表示されます。

  ECONNREFUSED
      MySQL が起動していません、または .env の DB_HOST / DB_PORT が違います。
      手順3で MySQL を起動し、ポート（通常は3306）を確認してください。
  ER_ACCESS_DENIED_ERROR
      .env の DB_USER / DB_PASSWORD が違います。手順3の mysql -u ... -p で
      ログインできる値と同じにしてください。.env を直したら npm start をやり直します。
  ER_BAD_DB_ERROR / ER_NO_SUCH_TABLE
      手順4が未実行です。mysql -u root -p -e "source sql/init.sql" を実行します。
      必ず sql フォルダが見える場所（アプリのフォルダ）で実行してください。
  EADDRINUSE
      ポート3000が他のアプリで使われています。.env の PORT を 3001 などに変更し、
      表示された URL を開きます。
  npm ci で package.json が見つからない
      実行場所が違います。手順1の cd で、アプリのフォルダへ移動します。
  ER_PARSE_ERROR（CHECK 付近）や CHECK 制約が効かない
      MySQL のバージョンが 8.0.16 より古い可能性があります。mysql --version を確認します。

■ テストの実行
  npm test
  DBへの接続は不要です（DB呼び出しを代替して検証します）。
  「# fail 0」と表示されれば成功です。

■ 操作方法
  START → ホーム → モンスター召喚。
  半角数字1〜10桁を入力して召喚し、結果を確認してから名前を付けます。
  「仲間にする！」で登録し、ホームへ戻ります。キャンセルでは登録しません。
  一覧では見出しで並び替え、鉛筆で名前変更、ゴミ箱で削除確認を開きます。
  対戦準備で、IDも召喚数字も異なる2体を選んで「対戦開始！」を押します。
  対戦には、モンスターを2体以上、召喚数字を変えて登録しておく必要があります。
  スペースキーを押すたび1回攻撃し、結果画面から対戦準備に戻れます。

■ 技術
  HTML/CSS、Vanilla JavaScript、Fetch API、sessionStorage
  Express 5、mysql2、dotenv、Node.js標準のcrypto・テストランナー

■ ディレクトリ（アプリのフォルダ内）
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
  sql/migrate_atk_150.sql          旧版DBの移行用（新規セットアップでは不要）
  server.js / db.js                Expressの起動 / MySQL接続プール
  tests/                           Node.js標準テストランナーによるテスト
  .env.example                     環境変数のサンプル（.env はこれをコピーして作る）
  design/                          参考デザイン（アプリの配信対象外）
  SPECIFICATION.md                 詳細仕様書

■ ステータスの生成
  召喚数字を文字列のまま扱い、能力ごとに「召喚数字:hp」のような文字列を
  SHA-256で計算します。先頭8桁を整数にし、剰余で各能力の範囲に収めます。
  00123と123は別の召喚数字です。名前・ランダム値は計算に使いません。
  プレビューはDBを変更せず、登録時にはサーバーが同じ関数で再計算します。
  初期ATKは10〜150です。対戦中のATK上昇には上限がありません。

■ 対戦ルール
  先攻はSPDが高い側 → 初期HPが低い側 → DEF＋ATKが大きい側 → PLAYER A の順です。
  ダメージは現在ATK－相手のDEF（最低0）。受けた側のHPを最低0まで減らします。
  決着しなければ攻撃した側のATKをUP分増やし、相手へ攻撃の順番を渡します。
  両方が1回ずつ攻撃すると1ターン完了です。HPが0になったら即座に終了し、
  完了したターンだけを結果に表示します（先攻の初撃で決着した場合は0ターン）。
  sessionStorage には2体の初期情報のみ保存し、対戦開始時にコピーします。
  対戦中のHP・ATKや戦績はDBに書き込みません。

■ 実装上の工夫
  DBとAPIの名前は仕様どおりです。SQLはプレースホルダーを使用し、
  画面に出すモンスター名は textContent または入力欄の value に設定します。
  入力はサーバーでも検証します。操作中はボタンを無効にし、成功後は一覧を
  取り直します。再取得に失敗しても、登録・変更・削除は再送しません。

■ 実施した検証
  npm test: 入力境界値・SHA-256生成・5 APIのHTTP応答（DB呼び出しを代替）、
  先攻の4条件、ターン・HP・ATK・長押し防止、両側の勝敗と選択・保存を確認。
  分離MySQL 8.4.11: DDL適用、CHECK違反8例、実DBでのCRUD、同名・同数字の
  重複登録、プレビューと登録値の一致、同名への更新、対象だけの削除、
  別のアプリ起動からのデータ取得を確認。
  Chromium: 召喚の全角エラー・先頭0・キャンセル・連続送信、一覧での名前の
  安全な表示、6項目の昇降順、名前変更、削除の取消と確定、対戦準備、
  スペースでの攻撃、勝利表示、初期状態への再読み込み、対戦後のDB不変を確認。
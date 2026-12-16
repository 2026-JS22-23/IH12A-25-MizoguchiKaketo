// ナンバトの起動ファイル。静的ページの配信と Express API の設定を担当する。
const pasu = require('node:path');
require('dotenv').config({ path: pasu.join(__dirname, '.env'), quiet: true });
const express = require('express');
const monsutaRuta = require('./routes/monsters');

const apuri = express();
const poto = Number(process.env.PORT || 3000);
const SHIPPAI_MESSEJI = '処理に失敗しました。もう一度お試しください。';

apuri.use('/api', express.json({ limit: '16kb' }));
apuri.use('/api/monsters', monsutaRuta);

// API のエラーはすべて JSON 形式に揃える。
apuri.use('/api', function(rikuesuto, resuponsu) {
    resuponsu.status(404).json({ message: '指定されたAPIが見つかりません。' });
});
apuri.use(express.static(pasu.join(__dirname, 'public')));

/**
 * JSON 受信・DBなどで起きた例外を安全なエラー応答に変換する。
 * @param {Error} era - Express が受け取ったエラー
 * @param {object} rikuesuto - Express リクエスト
 * @param {object} resuponsu - Express レスポンス
 * @param {Function} tsugi - 応答送信後の例外を委譲する関数
 * @returns {object|undefined} エラー応答または委譲結果
 */
function eraShori(era, rikuesuto, resuponsu, tsugi) {
    if (resuponsu.headersSent) return tsugi(era);
    if (era.status >= 400 && era.status < 500) {
        return resuponsu.status(400).json({ message: '送信されたデータが不正です。' });
    }

    // 接続情報や SQL の内容はレスポンスに含めない。
    console.error('サーバー処理エラー:', era.code || era.name);
    return resuponsu.status(500).json({ message: SHIPPAI_MESSEJI });
}

apuri.use(eraShori);

// テストで読み込むときは、既存サーバーと競合しないように自動起動しない。
if (require.main === module) {
    apuri.listen(poto, '127.0.0.1', function() {
        console.log(`ナンバト: http://localhost:${poto}`);
    });
}

module.exports = apuri;

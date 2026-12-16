// モンスターAPIの5ルート。入力検証・ステータス生成・DBへの読み書きを担当する。
const express = require('express');
const setuzokuPuru = require('../db');
const { shokanSujiKensho, namaeKensho, monsutaIdKensho } = require('../utils/validation');
const { sutetasSeisei } = require('../utils/generateStats');

const ruta = express.Router();
const MIHAKKEN_MESSEJI = 'モンスターが見つかりません。';

/**
 * 処理対象のモンスターを取得する。
 * @param {number} monsutaId - 検証済みのモンスターID
 * @returns {Promise<object|undefined>} モンスター。存在しない場合は undefined
 */
async function monsutaShutoku(monsutaId) {
    const [ichiran] = await setuzokuPuru.execute('SELECT * FROM monsters WHERE id = ?', [monsutaId]);
    return ichiran[0];
}

// 一覧取得：所持数と並び替えは画面側で扱う。
ruta.get('/', async function(rikuesuto, resuponsu) {
    const [ichiran] = await setuzokuPuru.execute('SELECT * FROM monsters ORDER BY id ASC');
    resuponsu.json(ichiran);
});

// プレビュー：結果を計算するだけで DB は変更しない。
ruta.post('/preview', function(rikuesuto, resuponsu) {
    const shokanSuji = rikuesuto.body?.seed;
    const eraMesseji = shokanSujiKensho(shokanSuji);
    if (eraMesseji) return resuponsu.status(400).json({ message: eraMesseji });

    resuponsu.json({ seed: shokanSuji, ...sutetasSeisei(shokanSuji) });
});

// 登録：送信されたステータスは使用せず、サーバーで再生成する。
ruta.post('/', async function(rikuesuto, resuponsu) {
    const namae = rikuesuto.body?.name;
    const shokanSuji = rikuesuto.body?.seed;
    const eraMesseji = namaeKensho(namae) || shokanSujiKensho(shokanSuji);
    if (eraMesseji) return resuponsu.status(400).json({ message: eraMesseji });

    const sutetas = sutetasSeisei(shokanSuji);
    const [torokuKekka] = await setuzokuPuru.execute(
        'INSERT INTO monsters (name, seed, hp, atk, up, def, spd) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [namae, shokanSuji, sutetas.hp, sutetas.atk, sutetas.up, sutetas.def, sutetas.spd]
    );
    resuponsu.status(201).json({ id: torokuKekka.insertId, name: namae, seed: shokanSuji, ...sutetas });
});

// 名前変更：存在確認と変更後の取得を分け、同じ名前の保存も成功として扱う。
ruta.patch('/:id', async function(rikuesuto, resuponsu) {
    const idMojiretsu = rikuesuto.params.id;
    const namae = rikuesuto.body?.name;
    const eraMesseji = monsutaIdKensho(idMojiretsu) || namaeKensho(namae);
    if (eraMesseji) return resuponsu.status(400).json({ message: eraMesseji });

    const monsutaId = Number(idMojiretsu);
    if (!await monsutaShutoku(monsutaId)) {
        return resuponsu.status(404).json({ message: MIHAKKEN_MESSEJI });
    }

    await setuzokuPuru.execute('UPDATE monsters SET name = ? WHERE id = ?', [namae, monsutaId]);
    const koshinMonsuta = await monsutaShutoku(monsutaId);
    // 存在確認後に別の操作で削除された場合にも 404 を返す。
    if (!koshinMonsuta) return resuponsu.status(404).json({ message: MIHAKKEN_MESSEJI });
    resuponsu.json(koshinMonsuta);
});

// 物理削除：名前ではなく、個体を特定する ID だけで対象を絞り込む。
ruta.delete('/:id', async function(rikuesuto, resuponsu) {
    const idMojiretsu = rikuesuto.params.id;
    const eraMesseji = monsutaIdKensho(idMojiretsu);
    if (eraMesseji) return resuponsu.status(400).json({ message: eraMesseji });

    const [sakujoKekka] = await setuzokuPuru.execute(
        'DELETE FROM monsters WHERE id = ?', [Number(idMojiretsu)]
    );
    if (sakujoKekka.affectedRows === 0) {
        return resuponsu.status(404).json({ message: MIHAKKEN_MESSEJI });
    }
    resuponsu.status(204).end();
});

module.exports = ruta;

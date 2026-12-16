// 自動テスト：入力値、ステータス生成、HTTPのCRUD動作を確認する。
// SQL呼び出しのみを置換するため、既存MySQLのデータには触らない。
const tesuto = require('node:test');
const kakunin = require('node:assert/strict');
const { once } = require('node:events');
const apuri = require('../server');
const setuzokuPuru = require('../db');
const { namaeKensho, shokanSujiKensho, monsutaIdKensho, SUTETAS_HANI } = require('../utils/validation');
const { sutetasSeisei } = require('../utils/generateStats');

tesuto('入力条件と境界値', function() {
    for (const shokanSuji of ['0', '0000000000', '1234567890']) {
        kakunin.equal(shokanSujiKensho(shokanSuji), '');
    }
    for (const shokanSuji of ['', null, 123, '１１', '12345678901', '1d', '-1', '1.0', '1\n']) {
        kakunin.ok(shokanSujiKensho(shokanSuji));
    }
    for (const namae of ['田', 'あ'.repeat(20), '🐲'.repeat(20)]) kakunin.equal(namaeKensho(namae), '');
    for (const namae of ['', ' ', '　', '\t', 'あ'.repeat(21), '竜1', '竜１', '竜١']) {
        kakunin.ok(namaeKensho(namae));
    }
    for (const monsutaId of ['1', '2147483647', 1]) kakunin.equal(monsutaIdKensho(monsutaId), '');
    for (const monsutaId of ['1x', '1e2', '1.0', '0', '-1', '2147483648']) kakunin.ok(monsutaIdKensho(monsutaId));
});

tesuto('SHA-256の生成結果、先頭の0、各ステータスの範囲', function() {
    kakunin.deepEqual(SUTETAS_HANI.atk, [10, 150]);
    kakunin.deepEqual(sutetasSeisei('12345'), { hp: 857, atk: 49, up: 196, def: 78, spd: 98 });
    kakunin.deepEqual(sutetasSeisei('00123'), sutetasSeisei('00123'));
    kakunin.notDeepEqual(sutetasSeisei('00123'), sutetasSeisei('123'));
    for (let bangou = 0; bangou < 100; bangou++) {
        const sutetas = sutetasSeisei(String(bangou));
        for (const [sutetasMei, [saishoChi, saidaiChi]] of Object.entries(SUTETAS_HANI)) {
            kakunin.ok(sutetas[sutetasMei] >= saishoChi && sutetas[sutetasMei] <= saidaiChi);
        }
    }
});

tesuto('5種類のAPI、重複登録、対象限定、無内容204と入力エラー', async function(tesutoJoho) {
    const ichiran = new Map();
    let tsugiId = 1;
    tesutoJoho.mock.method(setuzokuPuru, 'execute', async function(sql, atai) {
        // SQLと引数が分離され、更新・削除がID指定であることも確認する。
        switch (sql) {
        case 'SELECT * FROM monsters ORDER BY id ASC':
            return [[...ichiran.values()]];
        case 'SELECT * FROM monsters WHERE id = ?':
            return [ichiran.has(atai[0]) ? [ichiran.get(atai[0])] : []];
        case 'INSERT INTO monsters (name, seed, hp, atk, up, def, spd) VALUES (?, ?, ?, ?, ?, ?, ?)': {
            const [namae, shokanSuji, hp, atk, up, def, spd] = atai;
            const monsutaId = tsugiId++;
            ichiran.set(monsutaId, { id: monsutaId, name: namae, seed: shokanSuji, hp, atk, up, def, spd });
            return [{ insertId: monsutaId }];
        }
        case 'UPDATE monsters SET name = ? WHERE id = ?':
            ichiran.get(atai[1]).name = atai[0];
            return [{ affectedRows: 1 }];
        case 'DELETE FROM monsters WHERE id = ?':
            return [{ affectedRows: Number(ichiran.delete(atai[0])) }];
        default:
            kakunin.fail('想定外の SQL');
        }
    });

    const saba = apuri.listen(0, '127.0.0.1');
    tesutoJoho.after(function() { saba.close(); });
    await once(saba, 'listening');
    const apiUrl = `http://127.0.0.1:${saba.address().port}/api/monsters`;

    /**
     * JSONリクエストを送る。
     * @param {string} pasu - API末尾のパス
     * @param {string} mesoddo - HTTPメソッド
     * @param {object} [deta] - リクエストデータ
     * @returns {Promise<Response>} HTTP応答
     */
    function okuru(pasu = '', mesoddo = 'GET', deta) {
        return fetch(apiUrl + pasu, {
            method: mesoddo,
            headers: deta ? { 'Content-Type': 'application/json' } : {},
            body: JSON.stringify(deta)
        });
    }

    kakunin.deepEqual(await (await okuru()).json(), []);
    const miharashi = await okuru('/preview', 'POST', { seed: '00123' });
    kakunin.equal(miharashi.status, 200);
    const sutetas = await miharashi.json();
    kakunin.equal(sutetas.seed, '00123');
    kakunin.deepEqual(await (await okuru()).json(), []);
    const toroku = await okuru('', 'POST', { name: '田中', seed: '00123', hp: 9999 });
    kakunin.equal(toroku.status, 201);
    const monsuta = await toroku.json();
    kakunin.deepEqual(monsuta, { id: 1, name: '田中', ...sutetas });
    const nitaMonsuta = await (await okuru('', 'POST', { name: '田中', seed: '00123' })).json();
    kakunin.equal(nitaMonsuta.id, 2);

    const koshin = await okuru('/1', 'PATCH', { name: 'おにぎり', seed: '999', hp: 10 });
    kakunin.equal(koshin.status, 200);
    kakunin.deepEqual(await koshin.json(), { ...monsuta, name: 'おにぎり' });
    kakunin.equal((await okuru('/1', 'PATCH', { name: 'おにぎり' })).status, 200);
    kakunin.equal((await okuru('/1', 'PATCH', { name: '　' })).status, 400);
    kakunin.equal((await okuru('', 'POST', { name: '竜１', seed: '1' })).status, 400);
    kakunin.equal((await okuru('/preview', 'POST', { seed: '１２' })).status, 400);
    kakunin.equal((await okuru('/1x', 'DELETE')).status, 400);
    kakunin.equal((await okuru('/999', 'PATCH', { name: '竜' })).status, 404);
    const sakujo = await okuru('/1', 'DELETE');
    kakunin.equal(sakujo.status, 204);
    kakunin.equal(await sakujo.text(), '');
    kakunin.equal((await okuru('/1', 'DELETE')).status, 404);
    kakunin.deepEqual(await (await okuru()).json(), [nitaMonsuta]);

    // DBに障害が起きても、利用者には内部情報を表示しない。
    setuzokuPuru.execute.mock.mockImplementation(async function() {
        throw new Error('内部エラーの詳細');
    });
    const era = await okuru();
    kakunin.equal(era.status, 500);
    kakunin.deepEqual(await era.json(), { message: '処理に失敗しました。もう一度お試しください。' });
});

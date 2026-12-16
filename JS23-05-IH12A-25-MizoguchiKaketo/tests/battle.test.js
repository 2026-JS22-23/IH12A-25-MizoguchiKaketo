// 対戦用のブラウザースクリプトを Node.js 上で実行し、入力と表示の更新を確認する。
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { createContext, runInContext } = require('node:vm');

const HOZON_KI = 'taisenMonsuta';
const JS_BASHO = join(__dirname, '../public/js');
const MONSUTA_A = { monsutaId: 1, namae: '青', shokanSuji: '01', hp: 200, atk: 40, up: 15, def: 50, spd: 70 };
const MONSUTA_B = { monsutaId: 2, namae: '桃', shokanSuji: '1', hp: 200, atk: 150, up: 10, def: 80, spd: 45 };

/** JSが使うDOM操作だけを持つテスト用要素。 */
class KariYoso {
    constructor() {
        this.kodomo = [];
        this.sosa = {};
        this.kurasu = new Set();
        this.classList = {
            add: (namae) => this.kurasu.add(namae),
            toggle: (namae, tsuika) => tsuika ? this.kurasu.add(namae) : this.kurasu.delete(namae)
        };
    }

    addEventListener(shurui, shori) { this.sosa[shurui] = shori; }
    append(...yoso) { this.kodomo.push(...yoso); }
    replaceChildren() { this.kodomo = []; }
    insertRow() { return this.insertCell(); }
    insertCell() {
        const ran = new KariYoso();
        this.append(ran);
        return ran;
    }
    setAttribute(namae, atai) { this[namae] = atai; }
    focus() { this.fokasu = true; }
    showModal() { this.open = true; }
}

/** 実際の共通検証と対象の画面スクリプトを、代替DOMと保存領域で起動する。 */
function gamenKido(kyakuhonMei, hozonDeta, monsutaIchiranShutoku) {
    const yosoIchiran = new Map();
    const hozon = new Map();
    const idou = [];
    const sosa = {};
    if (hozonDeta !== undefined) hozon.set(HOZON_KI, hozonDeta);

    function yoso(id) {
        if (!yosoIchiran.has(id)) yosoIchiran.set(id, new KariYoso());
        return yosoIchiran.get(id);
    }

    const kankyo = createContext({
        Element: KariYoso,
        document: { getElementById: yoso, createElement: () => new KariYoso() },
        window: {
            location: { assign: (saki) => idou.push(saki), replace: (saki) => idou.push(saki) },
            addEventListener: (shurui, shori) => { sosa[shurui] = shori; }
        },
        sessionStorage: {
            getItem: (ki) => hozon.get(ki) ?? null,
            setItem: (ki, atai) => hozon.set(ki, atai),
            removeItem: (ki) => hozon.delete(ki)
        },
        monsutaIchiranShutoku
    });

    for (const meisho of ['validation.js', kyakuhonMei]) {
        runInContext(readFileSync(join(JS_BASHO, meisho), 'utf8'), kankyo, { filename: meisho });
    }
    return { yoso, sosa, hozon, idou, kankyo };
}

/** 同じ保存データを使う対戦画面を起動する。 */
function batoruGamen(monsutaA = MONSUTA_A, monsutaB = MONSUTA_B) {
    return gamenKido('battle.js', JSON.stringify({ monsutaA, monsutaB }));
}

/** キーイベントを1回送り、標準操作が抑止されたか返す。 */
function kiNyuuryoku(gamen, settei = {}) {
    const ibento = {
        code: 'Space',
        repeat: false,
        defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; },
        ...settei
    };
    gamen.sosa.keydown(ibento);
    return ibento.defaultPrevented;
}

test('先攻をSPD、HP、DEF＋ATK、PLAYER Aの順に決める', () => {
    const gamen = batoruGamen();
    const senkoHantei = runInContext('senkoHantei', gamen.kankyo);
    assert.equal(senkoHantei(MONSUTA_A, MONSUTA_B), 'A');
    assert.equal(senkoHantei(MONSUTA_B, MONSUTA_A), 'B');
    assert.equal(senkoHantei(MONSUTA_A, { ...MONSUTA_A, hp: 190 }), 'B');
    assert.equal(senkoHantei(MONSUTA_A, { ...MONSUTA_A, def: 51 }), 'B');
    assert.equal(senkoHantei(MONSUTA_A, MONSUTA_A), 'A');
});

test('0ダメージ・長押し防止・ATK上昇・HP表示・ターン交代を確認する', () => {
    const gamen = batoruGamen();
    const taisen = runInContext('taisen', gamen.kankyo);
    assert.equal(kiNyuuryoku(gamen, { code: 'Enter' }), false);
    assert.equal(kiNyuuryoku(gamen, { repeat: true }), true);
    assert.equal(taisen.kanryoTanSu, 0);
    const botan = new KariYoso();
    botan.closest = () => botan;
    assert.equal(kiNyuuryoku(gamen, { target: botan }), false);
    assert.equal(taisen.kanryoTanSu, 0);

    assert.equal(kiNyuuryoku(gamen), true);
    assert.equal(gamen.yoso('kogeki-rogu').textContent, '青の攻撃！');
    assert.equal(gamen.yoso('dameji-rogu').textContent, '桃に0ダメージ！');
    assert.equal(gamen.yoso('hp-geji-b').value, 200);
    assert.equal(taisen.pureiya.A.genzaiAtk, 55);
    assert.equal(taisen.pureiya.B.genzaiAtk, 150);
    assert.equal(gamen.yoso('kogeki-pureiya').textContent, 'PLAYER B');
    assert.equal(gamen.yoso('tan-su').textContent, 1);
    assert.equal(taisen.kanryoTanSu, 0);

    kiNyuuryoku(gamen);
    assert.equal(gamen.yoso('hp-suchi-a').textContent, '100 / 200');
    assert.equal(gamen.yoso('hp-geji-a').value, 100);
    assert.equal(gamen.yoso('hp-geji-a').max, 200);
    assert.equal(gamen.yoso('hp-geji-a').kurasu.has('hp-sukunai'), true);
    assert.equal(gamen.yoso('tan-su').textContent, 2);
    assert.equal(taisen.kanryoTanSu, 1);
    assert.equal(taisen.pureiya.B.genzaiAtk, 160);

    // 再読み込み時は、戦闘で書き換えていない保存内容からやり直せる。
    const saikido = gamenKido('battle.js', gamen.hozon.get(HOZON_KI));
    assert.equal(saikido.yoso('hp-suchi-a').textContent, '200 / 200');
    assert.equal(saikido.yoso('tan-su').textContent, 1);
});

test('対戦中のATKは初期値の上限150を超えられ、決着時にはATKやターンを進めない', () => {
    const gamen = batoruGamen({ ...MONSUTA_A, atk: 150 }, { ...MONSUTA_B, hp: 300, atk: 10, def: 0 });
    const taisen = runInContext('taisen', gamen.kankyo);
    kiNyuuryoku(gamen);
    assert.equal(taisen.pureiya.A.genzaiAtk, 165);
    kiNyuuryoku(gamen);
    kiNyuuryoku(gamen);

    assert.equal(gamen.yoso('hp-suchi-b').textContent, '0 / 300');
    assert.equal(taisen.pureiya.A.genzaiAtk, 165);
    assert.equal(gamen.yoso('taisen-kekka').open, true);
    assert.equal(gamen.yoso('taisen-kekka').kurasu.has('pureiya-a'), true);
    assert.equal(gamen.yoso('shosha-pureiya').textContent, 'PLAYER A の勝利！');
    assert.equal(gamen.yoso('shosha-genzai-hp').textContent, 200);
    // 第2ターンの先攻で決着したので、完了したのは第1ターンだけ。
    assert.equal(gamen.yoso('shuryo-tan').textContent, 1);
    assert.equal(gamen.yoso('tan-su').textContent, 2);
    assert.equal(kiNyuuryoku(gamen), false);
    assert.equal(taisen.kanryoTanSu, 1);

    gamen.yoso('kekka-modoru').sosa.click();
    assert.equal(gamen.hozon.has(HOZON_KI), false);
    assert.deepEqual(gamen.idou, ['/battle-preparation.html']);
});

test('PLAYER Bの先攻、勝利の表示とイラストも正しい', () => {
    const gamen = batoruGamen({ ...MONSUTA_A, hp: 100 }, { ...MONSUTA_B, spd: 100 });
    assert.equal(gamen.yoso('kogeki-pureiya').textContent, 'PLAYER B');
    kiNyuuryoku(gamen);
    assert.equal(gamen.yoso('taisen-kekka').kurasu.has('pureiya-b'), true);
    assert.equal(gamen.yoso('shosha-pureiya').textContent, 'PLAYER B の勝利！');
    assert.equal(gamen.yoso('shosha-e').src, '/images/monster-pink.svg');
    assert.equal(gamen.yoso('shosha-namae').textContent, '桃');
    assert.equal(gamen.yoso('shuryo-tan').textContent, 0);
});

test('後攻のとどめは1ターンに数え、画面を次のターンへ進めない', () => {
    // PLAYER Bが先攻でも、後攻（PLAYER A）の攻撃終了がターンの区切りになる。
    const gamen = batoruGamen(
        { ...MONSUTA_A, atk: 150 },
        { ...MONSUTA_B, hp: 70, atk: 10, spd: 100 }
    );
    assert.equal(gamen.yoso('kogeki-pureiya').textContent, 'PLAYER B');
    kiNyuuryoku(gamen);
    assert.equal(gamen.yoso('kogeki-pureiya').textContent, 'PLAYER A');
    assert.equal(gamen.yoso('tan-su').textContent, 1);
    kiNyuuryoku(gamen);
    assert.equal(gamen.yoso('taisen-kekka').open, true);
    assert.equal(gamen.yoso('shosha-pureiya').textContent, 'PLAYER A の勝利！');
    assert.equal(gamen.yoso('shuryo-tan').textContent, 1);
    assert.equal(gamen.yoso('tan-su').textContent, 1);
});

test('未保存・不正な対戦データは破棄して準備画面へ戻る', () => {
    const hozonDetaIchiran = [
        undefined,
        '{',
        JSON.stringify({ monsutaA: MONSUTA_A }),
        ...[
            { monsutaId: '01' },
            { monsutaId: '2e0' },
            { shokanSuji: '01' },
            { shokanSuji: 1 },
            { hp: 1001 },
            { atk: 151 },
            { atk: '100' },
            { up: 0 },
            { def: -1 },
            { spd: 4.5 },
            { namae: '数字９' }
        ].map((henko) => JSON.stringify({ monsutaA: MONSUTA_A, monsutaB: { ...MONSUTA_B, ...henko } }))
    ];

    for (const hozonDeta of hozonDetaIchiran) {
        const gamen = gamenKido('battle.js', hozonDeta);
        assert.deepEqual(gamen.idou, ['/battle-preparation.html']);
        assert.equal(gamen.hozon.has(HOZON_KI), false);
        assert.equal(gamen.sosa.keydown, undefined);
    }
});

test('同じ数字の候補を相互に無効化し、解除でき、異なる数字の選択を保存する', async () => {
    const shoki = { hp: 200, atk: 40, up: 15, def: 50, spd: 70 };
    const gamen = gamenKido('battle-preparation.js', undefined, async () => [
        { id: 1, name: '<青>', seed: '01', ...shoki },
        { id: 2, name: '桃', seed: '01', ...shoki },
        { id: 3, name: '黄', seed: '1', ...shoki }
    ]);
    assert.equal(gamen.yoso('taisen-kaishi').disabled, true);
    // VM外で作ったAPIのPromiseが、VM内の一覧表示まで進むのを待つ。
    await new Promise(setImmediate);

    const waku = runInContext('sentakuWaku', gamen.kankyo);
    const erabu = (pureiya, ichi) => waku[pureiya].gyoIchiran[ichi].rajio.sosa.change();
    erabu('A', 0);
    assert.equal(gamen.yoso('sentaku-namae-a').textContent, '<青>');
    assert.equal(gamen.yoso('taisen-kaishi').disabled, true);
    assert.deepEqual(Array.from(waku.B.gyoIchiran, ({ rajio }) => rajio.disabled), [true, true, false]);

    erabu('A', 2);
    assert.deepEqual(Array.from(waku.B.gyoIchiran, ({ rajio }) => rajio.disabled), [false, false, true]);
    erabu('B', 1);
    assert.equal(gamen.yoso('taisen-kaishi').disabled, false);
    gamen.yoso('kaijo-a').sosa.click();
    assert.equal(gamen.yoso('taisen-kaishi').disabled, true);
    assert.deepEqual(Array.from(waku.B.gyoIchiran, ({ rajio }) => rajio.disabled), [false, false, false]);

    erabu('A', 2);
    gamen.yoso('taisen-junbi').sosa.submit({ preventDefault() {} });
    assert.deepEqual(gamen.idou, ['/battle.html']);
    const hozonDeta = JSON.parse(gamen.hozon.get(HOZON_KI));
    assert.equal(hozonDeta.monsutaA.shokanSuji, '1');
    assert.equal(hozonDeta.monsutaB.shokanSuji, '01');
    assert.equal(hozonDeta.monsutaA.hp, hozonDeta.monsutaB.hp);
});

test('一覧取得が失敗すると開始を無効にしたまま再読み込みできる', async () => {
    let kaisuu = 0;
    const gamen = gamenKido('battle-preparation.js', undefined, async () => {
        kaisuu += 1;
        if (kaisuu === 1) throw new Error('通信エラー');
        return [];
    });

    await new Promise(setImmediate);
    assert.equal(gamen.yoso('taisen-kaishi').disabled, true);
    assert.equal(gamen.yoso('ichiran-saishutoku').hidden, false);
    assert.notEqual(gamen.yoso('junbi-messeji').textContent, '');
    await gamen.yoso('ichiran-saishutoku').sosa.click();
    assert.equal(gamen.yoso('ichiran-saishutoku').hidden, true);
    assert.match(gamen.yoso('junbi-messeji').textContent, /2体必要/);
});

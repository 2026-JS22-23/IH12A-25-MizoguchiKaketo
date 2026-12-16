// 入力値とステータスの範囲を定義する。画面と Node.js が同じ入力条件を使う。
const SUTETAS_HANI = {
    hp: [10, 1000],
    atk: [10, 150],
    up: [10, 200],
    def: [0, 100],
    spd: [0, 100]
};

/**
 * 召喚数字を文字列のまま検証する。先頭の 0 や空白は変換しない。
 * @param {unknown} shokanSuji - 入力された召喚数字
 * @returns {string} エラー文。正常なら空文字
 */
function shokanSujiKensho(shokanSuji) {
    if (shokanSuji == null || shokanSuji === '') return '数字を入力してください。';
    if (typeof shokanSuji !== 'string' || !/^[0-9]{1,10}$/.test(shokanSuji)) {
        return '半角数字1〜10桁で入力してください。';
    }
    return '';
}

/**
 * 名前を検証する。空白だけは禁止し、入力された文字そのものは変更しない。
 * @param {unknown} namae - 入力されたモンスター名
 * @returns {string} エラー文。正常なら空文字
 */
function namaeKensho(namae) {
    if (typeof namae !== 'string' || namae.trim() === '') return '名前を入力してください。';
    // UTF-16 のコード単位ではなく文字単位で数え、VARCHAR(20) と揃える。
    if (Array.from(namae).length > 20) return '名前は20文字以内で入力してください。';
    if (/\p{Decimal_Number}/u.test(namae)) return '名前に数字は使用できません。';
    return '';
}

/**
 * パスや対戦データの ID を検証する。小数・指数表記・符号は認めない。
 * @param {unknown} monsutaId - ID の文字列または整数
 * @returns {string} エラー文。正常なら空文字
 */
function monsutaIdKensho(monsutaId) {
    const sujiMojiretsu = typeof monsutaId === 'string' && /^[0-9]+$/.test(monsutaId);
    if (sujiMojiretsu || typeof monsutaId === 'number') {
        const bangou = Number(monsutaId);
        if (Number.isInteger(bangou) && bangou >= 1 && bangou <= 2147483647) return '';
    }
    return 'モンスターIDが不正です。';
}

// Node.js では utils/validation.js から読み込む。ブラウザでは上の関数を直接使う。
if (typeof module !== 'undefined') {
    module.exports = { SUTETAS_HANI, shokanSujiKensho, namaeKensho, monsutaIdKensho };
}

// 召喚数字から初期ステータスを生成する。プレビューと登録の両方が使う。
const crypto = require('node:crypto');
const { SUTETAS_HANI } = require('./validation');

/**
 * 召喚数字と能力名の組をハッシュ化し、先頭8桁の整数を指定範囲に収める。
 * @param {string} shokanSuji - 検証済みの召喚数字
 * @param {string} sutetasMei - hp、atk、up、def、spd のいずれか
 * @param {number} saishoChi - 最小値
 * @param {number} saidaiChi - 最大値
 * @returns {number} 範囲内の整数
 */
function sutetasSuchiSeisei(shokanSuji, sutetasMei, saishoChi, saidaiChi) {
    const hasshuChi = crypto.createHash('sha256')
        .update(`${shokanSuji}:${sutetasMei}`)
        .digest('hex');
    const seisu = parseInt(hasshuChi.slice(0, 8), 16);
    return seisu % (saidaiChi - saishoChi + 1) + saishoChi;
}

/**
 * 5種類の初期値を独立して生成する。同じ召喚数字からは同じ結果になる。
 * @param {string} shokanSuji - 検証済みの召喚数字
 * @returns {object} APIが返す5種類のステータス
 */
function sutetasSeisei(shokanSuji) {
    const sutetas = {};
    for (const [sutetasMei, [saishoChi, saidaiChi]] of Object.entries(SUTETAS_HANI)) {
        sutetas[sutetasMei] = sutetasSuchiSeisei(shokanSuji, sutetasMei, saishoChi, saidaiChi);
    }
    return sutetas;
}

module.exports = { sutetasSeisei, sutetasSuchiSeisei };

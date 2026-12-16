// 各画面が使うモンスター API。Fetch の送受信・エラー処理をここにまとめる。
const MONSUTA_API = '/api/monsters';
const TSUSHIN_ERA_MESSEJI = '処理に失敗しました。もう一度お試しください。';

/**
 * モンスター API にリクエストを送る。
 * @param {string} pasu - モンスター API の後ろに付けるパス
 * @param {string} mesoddo - HTTPメソッド
 * @param {object} [soshinDeta] - JSONで送信するデータ
 * @returns {Promise<object|undefined>} JSONの結果。204なら undefined
 */
async function apiTsushin(pasu, mesoddo, soshinDeta) {
    const settei = { method: mesoddo };
    if (soshinDeta !== undefined) {
        settei.headers = { 'Content-Type': 'application/json' };
        settei.body = JSON.stringify(soshinDeta);
    }

    let resuponsu;
    let kekka;
    try {
        resuponsu = await fetch(MONSUTA_API + pasu, settei);
        if (resuponsu.status === 204) return;
        kekka = await resuponsu.json();
    } catch {
        throw new Error(TSUSHIN_ERA_MESSEJI);
    }
    if (!resuponsu.ok) {
        throw new Error(kekka?.message || TSUSHIN_ERA_MESSEJI);
    }
    return kekka;
}

/**
 * 所持モンスターを取得する。
 * @returns {Promise<object[]>} ID昇順の一覧
 */
function monsutaIchiranShutoku() {
    return apiTsushin('', 'GET');
}

/**
 * 保存せずにステータスを生成する。
 * @param {string} shokanSuji - 召喚数字
 * @returns {Promise<object>} 召喚数字と生成結果
 */
function sutetasSeiseiYokyu(shokanSuji) {
    return apiTsushin('/preview', 'POST', { seed: shokanSuji });
}

/**
 * モンスターを新規登録する。
 * @param {string} namae - モンスター名
 * @param {string} shokanSuji - 召喚数字
 * @returns {Promise<object>} 登録されたモンスター
 */
function monsutaToroku(namae, shokanSuji) {
    return apiTsushin('', 'POST', { name: namae, seed: shokanSuji });
}

/**
 * 指定モンスターの名前だけを更新する。
 * @param {number} monsutaId - 対象ID
 * @param {string} namae - 変更後の名前
 * @returns {Promise<object>} 更新されたモンスター
 */
function monsutaNamaeHenko(monsutaId, namae) {
    return apiTsushin('/' + encodeURIComponent(monsutaId), 'PATCH', { name: namae });
}

/**
 * 指定モンスターを削除する。
 * @param {number} monsutaId - 対象ID
 * @returns {Promise<void>} 削除完了
 */
function monsutaSakujo(monsutaId) {
    return apiTsushin('/' + encodeURIComponent(monsutaId), 'DELETE');
}

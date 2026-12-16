// 準備画面が保存した2体で対戦し、HPとログ、ターン、対戦結果を表示する。
const TAISEN_HOZON_KI = 'taisenMonsuta';
const MONSUTA_E = {
    A: '/images/monster-blue.svg',
    B: '/images/monster-pink.svg'
};

const kekkaModaru = document.getElementById('taisen-kekka');
const kogekiPureiyaFuda = document.getElementById('kogeki-pureiya');
const kogekiRogu = document.getElementById('kogeki-rogu');
const damejiRogu = document.getElementById('dameji-rogu');
const tanHyoji = document.getElementById('tan-su');
let taisen = null;

/**
 * 復元した1体の情報を検証する。初期ステータスには範囲内の整数だけを許可する。
 * @param {unknown} monsuta - 保存データから取り出した1体の情報
 * @returns {boolean} 対戦に使える初期情報か
 */
function shokiDetaKensho(monsuta) {
    if (!monsuta || typeof monsuta !== 'object' || Array.isArray(monsuta)) {
        return false;
    }
    if (monsutaIdKensho(monsuta.monsutaId) || namaeKensho(monsuta.namae) || shokanSujiKensho(monsuta.shokanSuji)) {
        return false;
    }
    for (const [sutetas, [saishoChi, saidaiChi]] of Object.entries(SUTETAS_HANI)) {
        const suchi = monsuta[sutetas];
        if (!Number.isInteger(suchi) || suchi < saishoChi || suchi > saidaiChi) {
            return false;
        }
    }
    return true;
}

/**
 * 初期ステータスのSPD、HP、DEF＋ATKの順に比較する。
 * @param {object} monsutaA - PLAYER Aの初期情報
 * @param {object} monsutaB - PLAYER Bの初期情報
 * @returns {'A'|'B'} 先攻プレイヤーの記号
 */
function senkoHantei(monsutaA, monsutaB) {
    if (monsutaA.spd !== monsutaB.spd) {
        return monsutaA.spd > monsutaB.spd ? 'A' : 'B';
    }
    if (monsutaA.hp !== monsutaB.hp) {
        return monsutaA.hp < monsutaB.hp ? 'A' : 'B';
    }
    const gokeiA = monsutaA.def + monsutaA.atk;
    const gokeiB = monsutaB.def + monsutaB.atk;
    if (gokeiA !== gokeiB) {
        return gokeiA > gokeiB ? 'A' : 'B';
    }
    return 'A';
}

/**
 * 保存された情報を変更せず、戦闘で更新するHPとATKを別に持つ。
 * @param {object} monsuta - 1体分の初期情報
 * @returns {object} 対戦中だけ使うモンスターの情報
 */
function taisenMonsutaSakusei(monsuta) {
    return {
        monsutaId: Number(monsuta.monsutaId),
        namae: monsuta.namae,
        saidaiHp: monsuta.hp,
        genzaiHp: monsuta.hp,
        genzaiAtk: monsuta.atk,
        up: monsuta.up,
        def: monsuta.def
    };
}

/**
 * 保存された2体を検証して対戦用データを作る。
 * @returns {object|null} 初期化した対戦状態。不正・未保存なら null
 */
function taisenDetaYomikomi() {
    try {
        const hozonDeta = JSON.parse(sessionStorage.getItem(TAISEN_HOZON_KI));
        if (!hozonDeta) {
            return null;
        }

        const { monsutaA, monsutaB } = hozonDeta;
        if (!shokiDetaKensho(monsutaA) || !shokiDetaKensho(monsutaB)
            || Number(monsutaA.monsutaId) === Number(monsutaB.monsutaId)
            || monsutaA.shokanSuji === monsutaB.shokanSuji) {
            return null;
        }

        const senkoPureiya = senkoHantei(monsutaA, monsutaB);
        return {
            pureiya: { A: taisenMonsutaSakusei(monsutaA), B: taisenMonsutaSakusei(monsutaB) },
            kanryoTanSu: 0,
            senkoPureiya,
            genzaiPureiya: senkoPureiya,
            taisenShuryoFlg: false,
            shosha: null
        };
    } catch {
        // JSONの破損やブラウザーの保存機能を使えない場合は開始しない。
        return null;
    }
}

/** 対戦用の保存データを削除し、準備画面へ戻る。 */
function junbiNiModoru() {
    try {
        sessionStorage.removeItem(TAISEN_HOZON_KI);
    } catch {
        // 保存機能が使えない場合でも、準備画面への遷移は妨げない。
    }
    window.location.replace('/battle-preparation.html');
}

/**
 * 指定したプレイヤーの現在HP、最大HPと、その比率を表示する。
 * @param {'A'|'B'} pureiya - 表示を更新するプレイヤーの記号
 */
function hpHyoji(pureiya) {
    const hyoki = pureiya.toLowerCase();
    const { genzaiHp, saidaiHp } = taisen.pureiya[pureiya];
    const hpGeji = document.getElementById(`hp-geji-${hyoki}`);
    const wariai = genzaiHp / saidaiHp;
    hpGeji.max = saidaiHp;
    hpGeji.value = genzaiHp;
    hpGeji.classList.toggle('hp-sukunai', wariai > .2 && wariai <= .5);
    hpGeji.classList.toggle('hp-wazuka', wariai <= .2);
    document.getElementById(`hp-suchi-${hyoki}`).textContent = `${genzaiHp} / ${saidaiHp}`;
}

/** 進行中のターン番号と、次に攻撃する側を表示する。 */
function tanHyojiKoshin() {
    tanHyoji.textContent = taisen.kanryoTanSu + 1;
    kogekiPureiyaFuda.textContent = `PLAYER ${taisen.genzaiPureiya}`;
    kogekiPureiyaFuda.classList.toggle('pureiya-a', taisen.genzaiPureiya === 'A');
    kogekiPureiyaFuda.classList.toggle('pureiya-b', taisen.genzaiPureiya === 'B');
}

/** 勝者の情報と、双方が攻撃し終えたターン数をモーダルに表示する。 */
function taisenKekkaHyoji() {
    const shosha = taisen.pureiya[taisen.shosha];
    kekkaModaru.classList.add(`pureiya-${taisen.shosha.toLowerCase()}`);
    document.getElementById('shosha-pureiya').textContent = `PLAYER ${taisen.shosha} の勝利！`;
    document.getElementById('shosha-e').src = MONSUTA_E[taisen.shosha];
    document.getElementById('shosha-namae').textContent = shosha.namae;
    document.getElementById('shosha-genzai-hp').textContent = shosha.genzaiHp;
    document.getElementById('shosha-saidai-hp').textContent = shosha.saidaiHp;
    document.getElementById('shuryo-tan').textContent = taisen.kanryoTanSu;
    kekkaModaru.showModal();
}

/** 現在の攻撃側で1回攻撃し、勝敗か次のターンを確定する。 */
function kogekiShori() {
    const kogekiPureiya = taisen.genzaiPureiya;
    const bogyoPureiya = kogekiPureiya === 'A' ? 'B' : 'A';
    const kogekigawa = taisen.pureiya[kogekiPureiya];
    const bogyogawa = taisen.pureiya[bogyoPureiya];

    // DEFが現在ATK以上なら0ダメージ。HPも0より下には減らさない。
    const dameji = Math.max(0, kogekigawa.genzaiAtk - bogyogawa.def);
    bogyogawa.genzaiHp = Math.max(0, bogyogawa.genzaiHp - dameji);
    hpHyoji(bogyoPureiya);
    kogekiRogu.textContent = `${kogekigawa.namae}の攻撃！`;
    damejiRogu.textContent = `${bogyogawa.namae}に${dameji}ダメージ！`;

    // 後攻の攻撃まで終えた時点で1ターン。後攻がとどめを刺した場合も数える。
    if (kogekiPureiya !== taisen.senkoPureiya) {
        taisen.kanryoTanSu += 1;
    }

    if (bogyogawa.genzaiHp === 0) {
        taisen.shosha = kogekiPureiya;
        taisen.taisenShuryoFlg = true;
        taisenKekkaHyoji();
        return;
    }

    // 継続時は、ダメージ量に関係なく攻撃した側だけを強くする。
    kogekigawa.genzaiAtk += kogekigawa.up;
    taisen.genzaiPureiya = bogyoPureiya;
    tanHyojiKoshin();
}

/**
 * スペースの単押しで攻撃する。ボタン等の標準キー操作は妨げない。
 * @param {KeyboardEvent} ibento - キーが押されたイベント
 */
function kogekiNyuuryoku(ibento) {
    if (ibento.code !== 'Space' || ibento.defaultPrevented) {
        return;
    }
    if (ibento.target instanceof Element && ibento.target.closest('button, a, input, select, textarea, [contenteditable], [role="button"]')) {
        return;
    }
    if (ibento.repeat) {
        if (!taisen.taisenShuryoFlg) ibento.preventDefault();
        return;
    }
    if (taisen.taisenShuryoFlg) return;
    ibento.preventDefault();
    kogekiShori();
}

/** 対戦開始時に2体と先攻を表示し、入力リスナーを一度だけ登録する。 */
function taisenShokiKa() {
    taisen = taisenDetaYomikomi();
    if (!taisen) {
        junbiNiModoru();
        return;
    }

    for (const pureiya of ['A', 'B']) {
        document.getElementById(`batoru-namae-${pureiya.toLowerCase()}`).textContent = taisen.pureiya[pureiya].namae;
        hpHyoji(pureiya);
    }
    tanHyojiKoshin();
    kogekiRogu.textContent = '対戦スタート！';
    damejiRogu.textContent = `PLAYER ${taisen.genzaiPureiya} が先攻！`;

    // 結果は戻るボタンから閉じる。Escで閉じて操作不能になることを防ぐ。
    kekkaModaru.addEventListener('cancel', (ibento) => ibento.preventDefault());
    document.getElementById('kekka-modoru').addEventListener('click', junbiNiModoru);
    window.addEventListener('keydown', kogekiNyuuryoku);
}

taisenShokiKa();

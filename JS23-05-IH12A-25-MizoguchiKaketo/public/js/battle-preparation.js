// 所持一覧を取得し、対戦条件を満たす2体の初期情報を対戦画面へ渡す。
const TAISEN_HOZON_KI = 'taisenMonsuta';
const ICHIRAN_SUTETAS = ['hp', 'atk', 'up', 'def', 'spd'];
const JUNBI_ERA = '処理に失敗しました。もう一度お試しください。';

const junbi = document.getElementById('taisen-junbi');
const sentakuIchiran = document.getElementById('sentaku-ichiran');
const kaishiBotan = document.getElementById('taisen-kaishi');
const saishutokuBotan = document.getElementById('ichiran-saishutoku');
const junbiMesseji = document.getElementById('junbi-messeji');
const sentakuWaku = {
    A: { gyoIchiran: [], monsuta: null },
    B: { gyoIchiran: [], monsuta: null }
};
let taisenFukaRiyu = '';

/** APIの項目名を、画面間で使うモンスター情報の項目名に変換する。 */
function junbiDetaSakusei(monsuta) {
    return {
        monsutaId: Number(monsuta.id),
        namae: monsuta.name,
        shokanSuji: monsuta.seed,
        hp: monsuta.hp,
        atk: monsuta.atk,
        up: monsuta.up,
        def: monsuta.def,
        spd: monsuta.spd
    };
}

/** 2体が未選択または対戦不可なら、その理由を返す。 */
function taisenJokenKensho(monsutaA, monsutaB) {
    if (!monsutaA || !monsutaB) {
        return 'モンスターを選択してください。';
    }
    if (monsutaIdKensho(monsutaA.monsutaId) || monsutaIdKensho(monsutaB.monsutaId)) {
        return 'モンスターIDが不正です。';
    }
    if (monsutaA.monsutaId === monsutaB.monsutaId) {
        return '同じモンスターは選択できません。';
    }
    if (monsutaA.shokanSuji === monsutaB.shokanSuji) {
        return '同じ数字から召喚したモンスターは対戦できません。';
    }
    return '';
}

/** 指定したプレイヤーの表に、選択肢1行と表示を更新するための参照を作る。 */
function sentakuGyoSakusei(monsuta, pureiya) {
    const gyo = document.createElement('tr');
    const namaeRan = gyo.insertCell();
    const fuda = document.createElement('label');
    const rajio = document.createElement('input');
    rajio.type = 'radio';
    rajio.name = `monsuta-${pureiya.toLowerCase()}`;
    rajio.value = monsuta.monsutaId;
    fuda.append(rajio, monsuta.namae);
    namaeRan.append(fuda);

    for (const sutetas of ICHIRAN_SUTETAS) {
        gyo.insertCell().textContent = monsuta[sutetas];
    }

    rajio.addEventListener('change', () => {
        sentakuWaku[pureiya].monsuta = monsuta;
        junbiHyojiKoshin();
    });
    return { gyo, rajio, monsuta };
}

/** 両方の一覧を置き換え、データがない時は表の中に状態を表示する。 */
function junbiIchiranHyoji(monsutaIchiran, messeji = '') {
    for (const pureiya of ['A', 'B']) {
        const waku = sentakuWaku[pureiya];
        const gyogun = document.getElementById(`ichiran-${pureiya.toLowerCase()}`);
        waku.monsuta = null;
        waku.gyoIchiran = monsutaIchiran.map((monsuta) => sentakuGyoSakusei(monsuta, pureiya));
        gyogun.replaceChildren();

        if (waku.gyoIchiran.length === 0) {
            const ran = gyogun.insertRow().insertCell();
            ran.colSpan = 6;
            ran.className = 'ichiran-messeji';
            ran.textContent = messeji;
        } else {
            for (const { gyo } of waku.gyoIchiran) {
                gyogun.append(gyo);
            }
        }
    }
    junbiHyojiKoshin();
}

/** 反対側とIDまたは召喚数字が重なるラジオを無効にし、名前と開始可否を更新する。 */
function junbiHyojiKoshin() {
    for (const pureiya of ['A', 'B']) {
        const waku = sentakuWaku[pureiya];
        const aite = sentakuWaku[pureiya === 'A' ? 'B' : 'A'].monsuta;
        for (const { gyo, rajio, monsuta } of waku.gyoIchiran) {
            const eranda = monsuta === waku.monsuta;
            const eraMesseji = aite ? taisenJokenKensho(monsuta, aite) : '';
            rajio.checked = eranda;
            rajio.disabled = Boolean(eraMesseji);
            gyo.classList.toggle('sentaku-gyo', eranda);
            gyo.classList.toggle('mukou-gyo', rajio.disabled);
            gyo.title = eraMesseji;
        }

        const kugiri = pureiya.toLowerCase();
        document.getElementById(`sentaku-namae-${kugiri}`).textContent = waku.monsuta?.namae ?? '未選択';
        document.getElementById(`kaijo-${kugiri}`).disabled = !waku.monsuta;
    }
    const monsutaA = sentakuWaku.A.monsuta;
    const monsutaB = sentakuWaku.B.monsuta;
    const eraMesseji = taisenJokenKensho(monsutaA, monsutaB);
    kaishiBotan.disabled = Boolean(eraMesseji);
    junbiMesseji.textContent = monsutaA && monsutaB ? eraMesseji : taisenFukaRiyu;
}

/** 登録済みのモンスターを取得し、通信失敗時は再取得の操作を表示する。 */
async function junbiIchiranYomikomi() {
    sentakuIchiran.setAttribute('aria-busy', 'true');
    saishutokuBotan.hidden = true;
    taisenFukaRiyu = '';
    junbiIchiranHyoji([], '読み込み中…');
    junbiMesseji.textContent = 'モンスターを読み込んでいます…';

    try {
        const resuponsu = await monsutaIchiranShutoku();
        const monsutaIchiran = resuponsu.map(junbiDetaSakusei);
        if (monsutaIchiran.length < 2) {
            taisenFukaRiyu = '対戦にはモンスターが2体必要です。ホームから召喚してください。';
        } else if (new Set(monsutaIchiran.map((monsuta) => monsuta.shokanSuji)).size < 2) {
            taisenFukaRiyu = '対戦には異なる数字で召喚したモンスターが必要です。';
        }
        junbiIchiranHyoji(monsutaIchiran, 'モンスターがいません。');
    } catch (era) {
        junbiIchiranHyoji([], '一覧を取得できませんでした。');
        junbiMesseji.textContent = era instanceof Error && era.message ? era.message : JUNBI_ERA;
        saishutokuBotan.hidden = false;
    } finally {
        sentakuIchiran.setAttribute('aria-busy', 'false');
    }
}

/** 選択中の1体を解除し、直前のラジオにフォーカスを戻す。 */
function junbiSentakuKaijo(pureiya) {
    const waku = sentakuWaku[pureiya];
    const motonoGyo = waku.gyoIchiran.find(({ monsuta }) => monsuta === waku.monsuta);
    waku.monsuta = null;
    junbiHyojiKoshin();
    motonoGyo?.rajio.focus();
}

/** 開始直前に条件を再確認し、保存できた場合だけ対戦画面へ進む。 */
function taisenKaishi(ibento) {
    ibento.preventDefault();
    const monsutaA = sentakuWaku.A.monsuta;
    const monsutaB = sentakuWaku.B.monsuta;
    const eraMesseji = taisenJokenKensho(monsutaA, monsutaB);
    if (eraMesseji) {
        junbiMesseji.textContent = eraMesseji;
        return;
    }
    if (kaishiBotan.disabled) {
        return;
    }

    kaishiBotan.disabled = true;
    try {
        sessionStorage.setItem(TAISEN_HOZON_KI, JSON.stringify({ monsutaA, monsutaB }));
    } catch {
        junbiMesseji.textContent = '対戦データを保存できませんでした。もう一度お試しください。';
        kaishiBotan.disabled = false;
        return;
    }
    window.location.assign('/battle.html');
}

junbi.addEventListener('submit', taisenKaishi);
saishutokuBotan.addEventListener('click', junbiIchiranYomikomi);
document.getElementById('kaijo-a').addEventListener('click', () => junbiSentakuKaijo('A'));
document.getElementById('kaijo-b').addEventListener('click', () => junbiSentakuKaijo('B'));
// ブラウザーの履歴で復元された時も、最新の所持モンスターを表示する。
window.addEventListener('pageshow', (ibento) => {
    if (ibento.persisted) {
        junbiIchiranYomikomi();
    }
});
junbiIchiranYomikomi();

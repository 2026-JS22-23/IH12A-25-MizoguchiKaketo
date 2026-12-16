// 召喚数字の検証、ステータスのプレビュー、名前を付けた登録を担当する。
// ステータスの生成・登録は api.js を通してサーバーに依頼する。
(() => {
  'use strict';

  const SUTETAS_MEI = ['hp', 'atk', 'up', 'def', 'spd'];
  const shokanFomu = document.querySelector('#shokan-fomu');
  const shokanSujiNyuryoku = document.querySelector('#shokan-suji-nyuryoku');
  const shokanBotan = document.querySelector('#shokan-botan');
  const shokanEra = document.querySelector('#shokan-era');
  const kekkaModaru = document.querySelector('#kekka-modaru');
  const kekkaMidashi = document.querySelector('#kekka-midashi');
  const kekkaShokanSuji = document.querySelector('#kekka-shokan-suji');
  const sutetasIchiran = document.querySelector('#sutetas-ichiran');
  const torokuFomu = document.querySelector('#toroku-fomu');
  const torokuNyuryokuWaku = torokuFomu.querySelector('fieldset');
  const namaeNyuryoku = document.querySelector('#namae-nyuryoku');
  const torokuKyanseru = document.querySelector('#toroku-kyanseru');
  const torokuEra = document.querySelector('#toroku-era');

  let kakuninZumiShokanSuji = null;

  /**
   * 項目名、最大値に対するゲージ、現在値／最大値を並べる。
   * @param {object} sutetas - ステータス生成APIの結果
   */
  function sutetasHyoji(sutetas) {
    const sutetasGyoIchiran = document.createDocumentFragment();
    for (const sutetasMei of SUTETAS_MEI) {
      const hyoki = sutetasMei.toUpperCase();
      const saidaiChi = SUTETAS_HANI[sutetasMei][1];
      const gyo = document.createElement('div');
      gyo.className = 'sutetas-gyo';

      const meisho = document.createElement('dt');
      meisho.textContent = hyoki;
      const naiyo = document.createElement('dd');
      const geji = document.createElement('meter');
      geji.className = `sutetas-geji iro-${sutetasMei}`;
      // 最小ステータスではなく、0を起点とする値÷最大値の割合を表示する。
      geji.min = 0;
      geji.max = saidaiChi;
      geji.value = sutetas[sutetasMei];
      // 数値は直後にも記載するため、装飾として読み上げの重複を避ける。
      geji.setAttribute('aria-hidden', 'true');
      const suchi = document.createElement('span');
      suchi.textContent = `${sutetas[sutetasMei]} / ${saidaiChi}`;
      naiyo.append(geji, suchi);
      gyo.append(meisho, naiyo);
      sutetasGyoIchiran.append(gyo);
    }
    sutetasIchiran.replaceChildren(sutetasGyoIchiran);
  }

  /**
   * 登録せずにステータスを生成する。登録には、表示した結果の召喚数字を使う。
   * @param {SubmitEvent} ibento - 召喚フォームの送信イベント
   * @returns {Promise<void>} プレビューまたはエラーを表示すると解決する。
   */
  async function shokanKekkaYokyu(ibento) {
    ibento.preventDefault();
    if (shokanBotan.disabled || kekkaModaru.open) return;
    const shokanSuji = shokanSujiNyuryoku.value;
    const eraMesseji = shokanSujiKensho(shokanSuji);
    if (eraMesseji) {
      shokanEra.textContent = eraMesseji;
      shokanSujiNyuryoku.setAttribute('aria-invalid', 'true');
      shokanSujiNyuryoku.focus();
      return;
    }

    shokanEra.textContent = '';
    shokanBotan.disabled = true;
    shokanSujiNyuryoku.readOnly = true;
    let sutetas;
    try {
      sutetas = await sutetasSeiseiYokyu(shokanSuji);
    } catch (era) {
      shokanEra.textContent = era.message;
      return;
    } finally {
      shokanBotan.disabled = false;
      shokanSujiNyuryoku.readOnly = false;
    }

    kakuninZumiShokanSuji = shokanSuji;
    kekkaShokanSuji.textContent = shokanSuji;
    sutetasHyoji(sutetas);
    torokuFomu.reset();
    torokuEra.textContent = '';
    namaeNyuryoku.removeAttribute('aria-invalid');
    kekkaModaru.showModal();
    kekkaMidashi.focus();
  }

  /**
   * 名前とプレビュー済みの召喚数字だけを送って登録する。
   * @param {SubmitEvent} ibento - 登録フォームの送信イベント
   * @returns {Promise<void>} ホームへの遷移またはエラー表示で解決する。
   */
  async function nakamaToroku(ibento) {
    ibento.preventDefault();
    if (!kekkaModaru.open || torokuNyuryokuWaku.disabled || kakuninZumiShokanSuji === null) return;
    const namae = namaeNyuryoku.value;
    const eraMesseji = namaeKensho(namae);
    if (eraMesseji) {
      torokuEra.textContent = eraMesseji;
      namaeNyuryoku.setAttribute('aria-invalid', 'true');
      namaeNyuryoku.focus();
      return;
    }

    torokuEra.textContent = '';
    torokuNyuryokuWaku.disabled = true;
    try {
      await monsutaToroku(namae, kakuninZumiShokanSuji);
    } catch (era) {
      torokuEra.textContent = era.message;
      torokuNyuryokuWaku.disabled = false;
      return;
    }

    // 登録はここで完了。以降の一覧取得はホーム側が行い、失敗しても登録を再送しない。
    window.location.replace('/home.html');
  }

  shokanSujiNyuryoku.addEventListener('input', () => {
    shokanEra.textContent = '';
    shokanSujiNyuryoku.removeAttribute('aria-invalid');
  });
  namaeNyuryoku.addEventListener('input', () => {
    torokuEra.textContent = '';
    namaeNyuryoku.removeAttribute('aria-invalid');
  });
  shokanFomu.addEventListener('submit', shokanKekkaYokyu);
  torokuFomu.addEventListener('submit', nakamaToroku);

  // キャンセルでは登録しない。通信中はボタンとEscapeの両方を無効にする。
  torokuKyanseru.addEventListener('click', () => kekkaModaru.close());
  kekkaModaru.addEventListener('cancel', (ibento) => {
    if (torokuNyuryokuWaku.disabled) ibento.preventDefault();
  });
  kekkaModaru.addEventListener('close', () => {
    if (kekkaModaru.open) return;
    kakuninZumiShokanSuji = null;
    kekkaShokanSuji.textContent = '';
    sutetasIchiran.replaceChildren();
    torokuFomu.reset();
    torokuEra.textContent = '';
    namaeNyuryoku.removeAttribute('aria-invalid');
  });
})();

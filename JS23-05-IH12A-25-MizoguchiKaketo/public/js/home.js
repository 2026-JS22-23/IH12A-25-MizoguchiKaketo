// ホーム画面の一覧取得・並び替え・名前変更・削除を担当する。
// 共通の通信処理は api.js、名前の検証は validation.js を使用する。
(() => {
  'use strict';

  const SUTETAS_MEI = ['hp', 'atk', 'up', 'def', 'spd'];
  const ichiranMidashi = document.querySelector('#ichiran-midashi');
  const ichiranHyoji = document.querySelector('#monsuta-ichiran');
  const gyoHinagata = document.querySelector('#monsuta-gyo');
  const shojiSu = document.querySelector('#shoji-su');
  const ichiranJotai = document.querySelector('#ichiran-jotai');
  const saiyomikomiBotan = document.querySelector('#ichiran-saiyomikomi');
  const narabikaeBotanIchiran = document.querySelectorAll('[data-narabikae]');
  const namaeModaru = document.querySelector('#namae-henko-modaru');
  const genzaiNamae = document.querySelector('#genzai-namae');
  const namaeFomu = document.querySelector('#namae-henko-fomu');
  const namaeNyuryoku = document.querySelector('#namae-nyuryoku');
  const namaeEra = document.querySelector('#namae-era');
  const sakujoModaru = document.querySelector('#sakujo-kakunin-modaru');
  const sakujoKakunin = document.querySelector('#sakujo-kakunin');
  const sakujoFomu = document.querySelector('#sakujo-fomu');
  const sakujoEra = document.querySelector('#sakujo-era');

  let shojiMonsutaIchiran = [];
  let narabikaeKomoku = 'id';
  let junjo = 'sho';
  let ichiranTsushinChu = false;
  let namaeHenkoTaishoId = null;
  let sakujoTaishoId = null;

  /**
   * ID・召喚数字を含む一覧をDBから取り直す。失敗時は一覧取得だけを再試行できる。
   * @returns {Promise<void>} 読み込み結果の表示が完了すると解決する。
   */
  async function monsutaIchiranSaishutoku() {
    if (ichiranTsushinChu) return;
    ichiranTsushinChu = true;
    ichiranHyoji.replaceChildren();
    shojiSu.textContent = '—';
    ichiranJotai.classList.remove('era-messeji');
    ichiranJotai.textContent = 'モンスターを読み込んでいます…';
    saiyomikomiBotan.disabled = true;
    saiyomikomiBotan.hidden = true;
    for (const botan of narabikaeBotanIchiran) botan.disabled = true;

    try {
      shojiMonsutaIchiran = await monsutaIchiranShutoku();
      shojiSu.textContent = shojiMonsutaIchiran.length;
      ichiranJotai.textContent = shojiMonsutaIchiran.length ? '' : '所持モンスターがいません。数字で召喚してみよう！';
      monsutaIchiranHyoji();
    } catch (era) {
      shojiMonsutaIchiran = [];
      ichiranJotai.classList.add('era-messeji');
      ichiranJotai.textContent = era.message;
      saiyomikomiBotan.hidden = false;
    } finally {
      ichiranTsushinChu = false;
      saiyomikomiBotan.disabled = false;
    }
  }

  /**
   * 一覧のコピーを並び替える。降順でも、同値のときだけはID昇順を維持する。
   * @returns {object[]} 並び替え後のモンスター一覧
   */
  function ichiranNarabikae() {
    return [...shojiMonsutaIchiran].sort((monsutaA, monsutaB) => {
      const hikaku = narabikaeKomoku === 'name'
        ? monsutaA.name.localeCompare(monsutaB.name, 'ja')
        : monsutaA[narabikaeKomoku] - monsutaB[narabikaeKomoku];
      if (hikaku === 0) return monsutaA.id - monsutaB.id;
      return junjo === 'sho' ? hikaku : -hikaku;
    });
  }

  /**
   * 一覧を描画し、選択中の見出しにだけ並び順を表示する。通信は行わない。
   */
  function monsutaIchiranHyoji() {
    const gyoIchiran = document.createDocumentFragment();
    for (const monsuta of ichiranNarabikae()) {
      gyoIchiran.append(monsutaGyoSakusei(monsuta));
    }
    ichiranHyoji.replaceChildren(gyoIchiran);

    for (const botan of narabikaeBotanIchiran) {
      const sentakuChu = botan.dataset.narabikae === narabikaeKomoku;
      botan.disabled = shojiMonsutaIchiran.length === 0;
      botan.querySelector('span').textContent = sentakuChu ? (junjo === 'sho' ? '↑' : '↓') : '↕';
      const midashi = botan.closest('th');
      if (sentakuChu) {
        midashi.setAttribute('aria-sort', junjo === 'sho' ? 'ascending' : 'descending');
      } else {
        midashi.removeAttribute('aria-sort');
      }
    }
  }

  /**
   * モンスターの1行を作る。IDは表示せず、行のボタンに該当の個体を関連付ける。
   * @param {object} monsuta - 一覧APIから得たモンスター
   * @returns {HTMLTableRowElement} 表に追加する行
   */
  function monsutaGyoSakusei(monsuta) {
    const gyo = gyoHinagata.content.firstElementChild.cloneNode(true);
    gyo.cells[0].textContent = monsuta.name;
    SUTETAS_MEI.forEach((sutetasMei, junban) => {
      gyo.cells[junban + 1].textContent = monsuta[sutetasMei];
    });
    const namaeBotan = gyo.querySelector('[data-sousa="namae"]');
    const sakujoBotan = gyo.querySelector('[data-sousa="sakujo"]');
    namaeBotan.setAttribute('aria-label', `${monsuta.name}の名前変更`);
    sakujoBotan.setAttribute('aria-label', `${monsuta.name}を削除`);
    namaeBotan.addEventListener('click', () => namaeModaruHyoji(monsuta));
    sakujoBotan.addEventListener('click', () => sakujoModaruHyoji(monsuta));
    return gyo;
  }

  /**
   * 変更対象のIDを控え、現在の名前を入力欄に初期表示する。
   * @param {object} monsuta - 名前変更対象
   */
  function namaeModaruHyoji(monsuta) {
    namaeHenkoTaishoId = monsuta.id;
    genzaiNamae.textContent = monsuta.name;
    namaeNyuryoku.value = monsuta.name;
    namaeEra.textContent = '';
    namaeNyuryoku.removeAttribute('aria-invalid');
    namaeModaru.showModal();
  }

  /**
   * 確認文にモンスター名を表示する。削除APIの呼び出しには名前ではなくIDを使う。
   * @param {object} monsuta - 削除対象
   */
  function sakujoModaruHyoji(monsuta) {
    sakujoTaishoId = monsuta.id;
    sakujoKakunin.textContent = `${monsuta.name}を削除しますか？`;
    sakujoEra.textContent = '';
    sakujoModaru.showModal();
  }

  /**
   * 更新・削除の通信中は操作をロックする。成功後に失敗しても再試行するのは一覧取得だけ。
   * @param {HTMLDialogElement} modaru - 操作中のモーダル
   * @param {HTMLElement} eraHyoji - APIのエラーを表示する要素
   * @param {Function} koshinShori - 実行する更新・削除APIの呼び出し
   * @returns {Promise<void>} 通信と結果表示が完了すると解決する。
   */
  async function monsutaKoshin(modaru, eraHyoji, koshinShori) {
    const nyuryokuWaku = modaru.querySelector('fieldset');
    if (nyuryokuWaku.disabled) return;
    nyuryokuWaku.disabled = true;
    eraHyoji.textContent = '';

    try {
      await koshinShori();
    } catch (era) {
      eraHyoji.textContent = era.message;
      return;
    } finally {
      nyuryokuWaku.disabled = false;
    }

    modaru.close();
    // 再取得すると元の行が消えるので、フォーカスは一覧見出しへ戻す。
    ichiranMidashi.focus();
    await monsutaIchiranSaishutoku();
  }

  // 同じ見出しを押したときだけ並び順を反転する。
  for (const botan of narabikaeBotanIchiran) {
    botan.addEventListener('click', () => {
      const komoku = botan.dataset.narabikae;
      junjo = narabikaeKomoku === komoku && junjo === 'sho' ? 'ko' : 'sho';
      narabikaeKomoku = komoku;
      monsutaIchiranHyoji();
    });
  }

  // キャンセルでは通信しない。通信中はEscapeでも閉じられないようにする。
  for (const modaru of [namaeModaru, sakujoModaru]) {
    const nyuryokuWaku = modaru.querySelector('fieldset');
    modaru.querySelector('[data-tojiru]').addEventListener('click', () => modaru.close());
    modaru.addEventListener('cancel', (ibento) => {
      if (nyuryokuWaku.disabled) ibento.preventDefault();
    });
  }

  namaeModaru.addEventListener('close', () => {
    if (namaeModaru.open) return;
    namaeHenkoTaishoId = null;
    genzaiNamae.textContent = '';
    namaeFomu.reset();
    namaeEra.textContent = '';
    namaeNyuryoku.removeAttribute('aria-invalid');
  });
  sakujoModaru.addEventListener('close', () => {
    if (sakujoModaru.open) return;
    sakujoTaishoId = null;
    sakujoKakunin.textContent = '';
    sakujoEra.textContent = '';
  });

  namaeNyuryoku.addEventListener('input', () => {
    namaeEra.textContent = '';
    namaeNyuryoku.removeAttribute('aria-invalid');
  });
  namaeFomu.addEventListener('submit', (ibento) => {
    ibento.preventDefault();
    if (!namaeModaru.open || namaeHenkoTaishoId === null || namaeFomu.querySelector('fieldset').disabled) return;
    const namae = namaeNyuryoku.value;
    const eraMesseji = namaeKensho(namae);
    if (eraMesseji) {
      namaeEra.textContent = eraMesseji;
      namaeNyuryoku.setAttribute('aria-invalid', 'true');
      namaeNyuryoku.focus();
      return;
    }
    void monsutaKoshin(namaeModaru, namaeEra, () => monsutaNamaeHenko(namaeHenkoTaishoId, namae));
  });
  sakujoFomu.addEventListener('submit', (ibento) => {
    ibento.preventDefault();
    if (!sakujoModaru.open || sakujoTaishoId === null) return;
    void monsutaKoshin(sakujoModaru, sakujoEra, () => monsutaSakujo(sakujoTaishoId));
  });

  saiyomikomiBotan.addEventListener('click', () => {
    ichiranMidashi.focus();
    void monsutaIchiranSaishutoku();
  });
  window.addEventListener('pageshow', (ibento) => {
    // 履歴から復元される場合も、他の画面で登録された最新の内容を取得する。
    if (ibento.persisted) void monsutaIchiranSaishutoku();
  });
  void monsutaIchiranSaishutoku();
})();

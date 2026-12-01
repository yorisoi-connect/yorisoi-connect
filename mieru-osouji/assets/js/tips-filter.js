/* ==========================================================================
   豆知識一覧（/mieru-osouji/tips/）の検索とカテゴリの絞り込み（2026-11-30）
   - カード（#tips-list > li）の data-cat と、タイトル・ひとこと・data-keywords で絞り込む
   - カタカナとひらがな、全角と半角、大文字と小文字は区別しない（「かび」で「カビ」が見つかる）
   - 選んだカテゴリと検索語は URL（?cat=…&q=…）に残すので、リンクや「戻る」でも同じ表示になる
   - JS が動かないときは、検索・カテゴリは出さず、全部のカードをそのまま見せる（CSS の html.js で切り替え）
   ========================================================================== */
(function () {
  'use strict';

  var list = document.getElementById('tips-list');
  var input = document.getElementById('tips-q');
  if (!list || !input) return;

  var items = Array.prototype.slice.call(list.children);
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.tips-cat'));
  var status = document.getElementById('tips-status');
  var empty = document.getElementById('tips-empty');
  var reset = document.getElementById('tips-reset');

  // 検索用に文字をそろえる：全角→半角（NFKC）、カタカナ→ひらがな、小文字、空白を詰める
  function normalize(text) {
    return (text || '')
      .normalize('NFKC')
      .replace(/[ァ-ヶ]/g, function (ch) {
        return String.fromCharCode(ch.charCodeAt(0) - 0x60);
      })
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  // カードごとの検索用の文字列を先に作っておく
  items.forEach(function (li) {
    var parts = ['.post-card-title', '.post-card-text', '.post-badge'].map(function (sel) {
      var el = li.querySelector(sel);
      return el ? el.textContent : '';
    });
    parts.push(li.getAttribute('data-keywords'));
    li._text = normalize(parts.join(' '));   // 写真の仮置きの文字や日付は検索に入れない
    li._cat = li.getAttribute('data-cat') || 'other';
  });

  // カテゴリごとの件数。記事のないカテゴリのボタンは隠す
  var counts = { all: items.length };
  items.forEach(function (li) {
    counts[li._cat] = (counts[li._cat] || 0) + 1;
  });
  buttons.forEach(function (btn) {
    var cat = btn.getAttribute('data-cat');
    var n = counts[cat] || 0;
    btn.querySelector('.tips-cat-count').textContent = n;
    if (!n) btn.hidden = true;
  });

  var state = { cat: 'all', q: '' };

  function readUrl() {
    var params = new URLSearchParams(location.search);
    var cat = params.get('cat');
    state.cat = cat && counts[cat] ? cat : 'all';
    state.q = params.get('q') || '';
    input.value = state.q;
  }

  function writeUrl() {
    var params = new URLSearchParams();
    if (state.cat !== 'all') params.set('cat', state.cat);
    if (state.q) params.set('q', state.q);
    var qs = params.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }

  function render() {
    var words = normalize(state.q).split(' ').filter(Boolean);
    var shown = 0;

    items.forEach(function (li) {
      var okCat = state.cat === 'all' || li._cat === state.cat;
      var okWords = words.every(function (w) { return li._text.indexOf(w) !== -1; });
      var show = okCat && okWords;
      li.hidden = !show;
      if (show) {
        shown++;
        li.classList.add('is-visible');   // 出現アニメを待たずにすぐ見せる
      }
    });

    buttons.forEach(function (btn) {
      var active = btn.getAttribute('data-cat') === state.cat;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    var label = '';
    if (state.cat !== 'all') {
      var b = document.querySelector('.tips-cat[data-cat="' + state.cat + '"] span');
      label = b ? '「' + b.textContent + '」' : '';
    }
    if (state.q) label += (label ? 'で' : '') + '「' + state.q + '」';
    status.textContent = label ? label + 'の豆知識　' + shown + '件' : '全' + shown + '件';

    empty.hidden = shown !== 0;
    list.hidden = shown === 0;
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.cat = btn.getAttribute('data-cat');
      writeUrl();
      render();
    });
  });

  var timer;
  input.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      state.q = input.value.trim();
      writeUrl();
      render();
    }, 150);
  });

  reset.addEventListener('click', function () {
    state.cat = 'all';
    state.q = '';
    input.value = '';
    writeUrl();
    render();
    input.focus();
  });

  readUrl();
  render();
})();

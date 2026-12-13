/* ══════════════════════════════════════════════════════════
   매화할머니의 오라클 화투 — 50장 해설집
   guide-data.js 의 window.GUIDE_DATA 를 그린다.
══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.GUIDE_DATA;
  if (!D) return;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var cards = D.cards || [];
  var byNum = {};
  cards.forEach(function (c) { byNum[c.num] = c; });

  var state = { month: 'all', q: '', tab: 'cards', current: null, lastFocus: null };

  /* ── 글자 다루기 ─────────────────────────── */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function rich(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }
  function flat(s) {
    return String(s).toLowerCase().replace(/\s+/g, '');
  }

  /* 라벨 + 뒤따르는 말 (조사로 이어지는지 살핌) */
  function labelText(label, text) {
    if (!label) return rich(text || '');
    if (!text) return '<strong>' + esc(label) + '</strong>';
    var glue = /^[가는을를이도에의와과로만께서]/.test(text) ? '' : ' ';
    return '<strong>' + esc(label) + '</strong>' + glue + rich(text);
  }

  /* 카드 이름 조각 */
  function monthLabel(c) { return (c.month >= 1 && c.month <= 12) ? c.month + '월' : '특별패'; }
  function isSpecial(c) { return c.num === '00' || c.num === '49'; }
  function flowerName(c) {
    if (c.num === '00') return '매화할머니';
    if (c.num === '49') return '금옥새 복(福)';
    return c.flower;
  }
  function variantName(c) {
    if (c.num === '00') return '시그니처 · 안내자';
    if (c.num === '49') return '보너스 복패';
    return c.variant;
  }
  function haystack(c) {
    var parts = [c.num, c.title, c.flower, c.variant, monthLabel(c), c.keywords.join(' ')];
    if (c.quote) parts.push(c.quote);
    return flat(parts.join(' '));
  }
  function bodyText(c) {
    return flat((c.sections || []).map(function (s) { return s.text; }).join(' '));
  }

  /* ── 카드 목록 ─────────────────────────── */
  var grid = $('#cardGrid');
  var chipsBox = $('#monthChips');
  var searchInput = $('#searchInput');
  var resultCount = $('#resultCount');
  var emptyMsg = $('#emptyMsg');
  var btnReset = $('#btnReset');

  var MONTHS = [];
  for (var m = 1; m <= 12; m++) MONTHS.push({ key: String(m), label: m + '월' });
  MONTHS.push({ key: 'special', label: '특별패 0 · 49' });

  function renderChips() {
    var html = '<button class="chip is-active" data-month="all" aria-pressed="true">전체</button>';
    MONTHS.forEach(function (mo) {
      html += '<button class="chip' + (mo.key === 'special' ? ' chip-special' : '') +
        '" data-month="' + mo.key + '" aria-pressed="false">' + mo.label + '</button>';
    });
    chipsBox.innerHTML = html;
    chipsBox.addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      state.month = b.dataset.month;
      $$('.chip', chipsBox).forEach(function (x) {
        var on = x === b;
        x.classList.toggle('is-active', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      renderGrid();
    });
  }

  function matches(c, q, deep) {
    if (state.month !== 'all') {
      if (state.month === 'special') {
        if (!isSpecial(c)) return false;
      } else if (String(c.month) !== state.month) {
        return false;
      }
    }
    if (!q) return true;
    if (haystack(c).indexOf(q) !== -1) return true;
    return deep ? bodyText(c).indexOf(q) !== -1 : false;
  }

  function renderGrid() {
    var q = flat(state.q);
    var list = cards.filter(function (c) { return matches(c, q, false); });
    var deep = false;
    if (q && !list.length) {
      /* 이름·키워드·한마디에서 못 찾으면 해설 본문까지 뒤진다 */
      list = cards.filter(function (c) { return matches(c, q, true); });
      deep = list.length > 0;
    }
    var html = list.map(function (c) {
      var thumb = (c.web || '').replace('guide-cards/', 'guide-cards/thumbs/');
      var special = isSpecial(c);
      return '<button class="card-tile' + (special ? ' is-special' : '') + '" data-num="' + c.num + '" ' +
        'aria-label="' + esc(c.title) + ' 해설 보기">' +
        '<span class="tile-fig">' +
          '<img src="' + esc(thumb) + '" alt="' + esc(c.alt || c.title) + '" width="240" height="337" loading="lazy" decoding="async">' +
          '<span class="tile-num">' + esc(c.num) + '</span>' +
          (special ? '<span class="tile-star">특별패</span>' : '') +
        '</span>' +
        '<span class="tile-text">' +
          '<span class="tile-name">' + esc(special ? flowerName(c) : monthLabel(c) + ' ' + flowerName(c)) + '</span>' +
          '<span class="tile-variant">' + esc(variantName(c)) + '</span>' +
          '<span class="tile-keys">' + esc(c.keywords.join(' · ')) + '</span>' +
        '</span>' +
      '</button>';
    }).join('');
    grid.innerHTML = html;

    emptyMsg.hidden = list.length > 0;
    btnReset.hidden = !(state.q || state.month !== 'all');
    if (state.q) {
      resultCount.textContent = '‘' + state.q + '’ ' + list.length + '장' + (deep ? ' (해설 본문까지 찾음)' : '');
    } else if (state.month !== 'all') {
      resultCount.textContent = list.length + '장 찾았습니다';
    } else {
      resultCount.textContent = '카드 50장 · 열두 달 48패 ＋ 특별한 두 장';
    }
  }

  var searchTimer = null;
  searchInput.addEventListener('input', function () {
    clearTimeout(searchTimer);
    var v = searchInput.value;
    searchTimer = setTimeout(function () {
      state.q = v.trim();
      renderGrid();
    }, 90);
  });
  searchInput.addEventListener('search', function () {
    if (!searchInput.value) { state.q = ''; renderGrid(); }
  });
  btnReset.addEventListener('click', function () {
    searchInput.value = '';
    state.q = '';
    state.month = 'all';
    $$('.chip', chipsBox).forEach(function (x, i) {
      var on = i === 0;
      x.classList.toggle('is-active', on);
      x.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    renderGrid();
    chipsBox.scrollLeft = 0;
  });

  grid.addEventListener('click', function (e) {
    var tile = e.target.closest('.card-tile');
    if (!tile) return;
    state.lastFocus = tile;
    openCard(tile.dataset.num, true);
  });

  /* ── 탭 ─────────────────────────── */
  function setTab(name, focusTab) {
    state.tab = name;
    $$('.tab').forEach(function (t) {
      var on = t.dataset.tab === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    ['cards', 'howto', 'about'].forEach(function (k) {
      var panel = $('#panel-' + k);
      var on = k === name;
      panel.classList.toggle('is-active', on);
      if (on) { panel.removeAttribute('hidden'); } else { panel.setAttribute('hidden', ''); }
    });
    if (focusTab) {
      var t = $('.tab[data-tab="' + name + '"]');
      if (t) t.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $$('.tab').forEach(function (t) {
    t.addEventListener('click', function () { setTab(t.dataset.tab); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var order = ['cards', 'howto', 'about'];
      var i = order.indexOf(state.tab) + (e.key === 'ArrowRight' ? 1 : -1);
      if (i < 0) i = order.length - 1;
      if (i >= order.length) i = 0;
      setTab(order[i], true);
    });
  });

  /* ── 뽑는 법 / 이 덱에 대하여 그리기 ─────────── */
  function renderHowto() {
    var panel = $('#panel-howto');
    var h = D.howto || { intro: [], methods: [] };
    var html = '';

    if (h.intro && h.intro.length) {
      html += '<div class="prose">' + h.intro.map(function (p) {
        return '<p class="lead">' + rich(p) + '</p>';
      }).join('') + '</div>';
    }

    html += '<h2 class="sec-title">뽑는 법 세 가지</h2>';
    h.methods.forEach(function (m, i) {
      var no = (m.title.match(/^\d+/) || [(i + 1)])[0];
      var title = m.title.replace(/^\d+\.\s*/, '');
      html += '<div class="acc' + (i === 0 ? ' is-open' : '') + '">' +
        '<button class="acc-head" aria-expanded="' + (i === 0 ? 'true' : 'false') + '">' +
          '<span class="acc-no">' + esc(no) + '</span>' +
          '<span class="acc-title">' + esc(title) + '</span>' +
          '<span class="acc-caret" aria-hidden="true">▾</span>' +
        '</button>' +
        '<div class="acc-body"><div><div class="acc-inner">' +
          (m.desc || []).map(function (p) { return '<p>' + rich(p) + '</p>'; }).join('') +
          ((m.tips && m.tips.length) ? '<ul>' + m.tips.map(function (t) {
            return '<li>' + labelText(t.label, t.text) + '</li>';
          }).join('') + '</ul>' : '') +
        '</div></div></div>' +
      '</div>';
    });

    var sp = D.special;
    if (sp) {
      html += '<h2 class="sec-title">특별한 두 장 — 0번과 49번</h2>';
      if (sp.intro && sp.intro.length) {
        html += '<div class="prose">' + sp.intro.map(function (p) {
          return '<p>' + rich(p) + '</p>';
        }).join('') + '</div>';
      }
      sp.methods.forEach(function (m, i) {
        var target = m.title.match(/^(\d{1,2})/);
        html += '<div class="acc' + (i === 0 ? ' is-open' : '') + '">' +
          '<button class="acc-head" aria-expanded="' + (i === 0 ? 'true' : 'false') + '"' +
            (target ? ' data-goto="' + target[1] + '"' : '') + '>' +
            '<span class="acc-no">' + (target ? esc(target[1]) : '❖') + '</span>' +
            '<span class="acc-title">' + esc(m.title.replace(/^\d+\s*번?\s*·?\s*/, '')) + '</span>' +
            '<span class="acc-caret" aria-hidden="true">▾</span>' +
          '</button>' +
          '<div class="acc-body"><div><div class="acc-inner">' +
            (m.desc || []).map(function (p) { return '<p>' + rich(p) + '</p>'; }).join('') +
            ((m.items && m.items.length) ? '<ul>' + m.items.map(function (t) {
              return '<li>' + labelText(t.label, t.text) + '</li>';
            }).join('') + '</ul>' : '') +
            (target ? '<p><button class="link-reset" data-open="' + target[1] + '">' + target[1] + '번 카드 해설 보기 ›</button></p>' : '') +
          '</div></div></div>' +
        '</div>';
      });
    }
    panel.innerHTML = html;
  }

  function renderBlocks(blocks) {
    return (blocks || []).map(function (b) {
      if (b.type === 'table') {
        var rows = b.rows || [];
        if (!rows.length) return '';
        var head = rows[0];
        var body = rows.slice(1);
        return '<div class="table-wrap"><table class="months"><colgroup><col class="c1"><col class="c2"><col class="c3"></colgroup><thead><tr>' +
          head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
          body.map(function (r) {
            return '<tr>' + r.map(function (c, i) {
              return (i === 0 ? '<td>' + esc(c) + '</td>' : '<td>' + esc(c) + '</td>');
            }).join('') + '</tr>';
          }).join('') +
          '</tbody></table></div>';
      }
      if (b.type === 'list') {
        return '<ul>' + b.items.map(function (it) {
          return '<li>' + labelText(it.label, it.text) + '</li>';
        }).join('') + '</ul>';
      }
      return '<p>' + rich(b.text) + '</p>';
    }).join('');
  }

  function renderAbout() {
    var panel = $('#panel-about');
    var html = '';
    html += '<div class="prose">' + renderBlocks(D.about) + '</div>';

    if (D.monthTable) {
      html += '<h2 class="sec-title">열두 달의 꽃 — 한눈에 보기</h2>' +
        '<div class="prose">' + renderBlocks(D.monthTable) + '</div>';
    }
    if (D.deckKinds) {
      html += '<h2 class="sec-title">패의 종류 — 광 · 열 · 띠 · 피</h2>' +
        '<div class="prose">' + renderBlocks(D.deckKinds) + '</div>';
    }
    if (D.closing && D.closing.length) {
      html += '<h2 class="sec-title">맺음말</h2>' +
        '<div class="prose">' + D.closing.map(function (p) { return '<p class="lead">' + rich(p) + '</p>'; }).join('') + '</div>';
    }
    panel.innerHTML = html;
  }

  /* 아코디언 (위임) */
  document.addEventListener('click', function (e) {
    var head = e.target.closest('.acc-head');
    if (head) {
      var acc = head.closest('.acc');
      var open = acc.classList.toggle('is-open');
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }
    var openBtn = e.target.closest('[data-open]');
    if (openBtn) {
      openCard(openBtn.dataset.open, true);
      return;
    }
  });

  /* ── 카드 상세 ─────────────────────────── */
  var modal = $('#modal');
  var modalBody = $('#modalBody');
  var modalScroll = $('#modalScroll');
  var isOpen = false;

  function cardLink(num) {
    return location.href.split('#')[0] + '#card-' + num;
  }

  function renderModal(c) {
    var idx = cards.findIndex(function (x) { return x.num === c.num; });
    var prev = cards[idx - 1];
    var next = cards[idx + 1];
    var special = isSpecial(c);

    var flowerSec = null;
    var secs = (c.sections || []).filter(function (s) {
      /* 꽃이야기는 점괘 설명 사이가 아니라 카드 그림 아래에 따로 놓는다 */
      if (s.label === '꽃이야기') { flowerSec = s; return false; }
      return true;
    }).map(function (s) {
      var cls = s.label === '오늘의 처방' ? ' is-prescription' : '';
      return '<div class="m-sec' + cls + '">' +
        (s.label ? '<h3>' + esc(s.label) + '</h3>' : '') +
        '<p>' + rich(s.text) + '</p></div>';
    }).join('');

    var flowerHtml = flowerSec
      ? '<div class="m-flower"><h3>' + esc(flowerSec.label) + '</h3>' +
        '<p>' + rich(flowerSec.text) + '</p></div>'
      : '';

    modalBody.innerHTML =
      '<div class="m-figure"><img src="' + esc(c.web) + '" alt="' + esc(c.alt || c.title) + '" width="480" height="675" decoding="async"></div>' +
      flowerHtml +
      '<div class="m-main">' +
      '<div class="m-head">' +
        '<p class="m-badge">' + (special ? '특별한 두 장' : esc(monthLabel(c)) + ' · 열두 달의 꽃') + '</p>' +
        '<h2 class="m-title" id="modalTitle">' + esc(special ? flowerName(c) : c.title) + '</h2>' +
        '<p class="m-num">No. ' + esc(c.num) +
          (c.num === '00' ? ' · 시그니처' : c.num === '49' ? ' · 보너스 복패' : '') + '</p>' +
      '</div>' +
      '<ul class="m-keys">' + c.keywords.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul>' +
      '<div class="m-sections">' + secs + '</div>' +
      (c.quote ? '<blockquote class="m-quote"><p class="q-label">매화할머니의 한마디</p>' +
        '<p class="q-text">' + rich(c.quote) + '</p></blockquote>' : '') +
      (c.note ? '<p class="m-note">※ ' + rich(c.note) + '</p>' : '') +
      '</div>' +
      '<nav class="m-nav" aria-label="카드 넘기기">' +
        '<button type="button" data-step="-1"' + (prev ? '' : ' disabled') + '>‹ ' + (prev ? esc(prev.num) : '처음') + '</button>' +
        '<button type="button" class="m-copy" data-copy>🔗 링크 복사</button>' +
        '<button type="button" data-step="1"' + (next ? '' : ' disabled') + '>' + (next ? esc(next.num) : '끝') + ' ›</button>' +
      '</nav>';

    document.title = c.num + ' · ' + c.title + ' — 매화할머니의 오라클 화투';
  }

  function showModal() {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    isOpen = true;
    modalScroll.scrollTop = 0;
    var sheet = $('.modal-sheet');
    if (sheet) sheet.focus({ preventScroll: true });
  }

  function hideModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    isOpen = false;
    state.current = null;
    document.title = '매화할머니의 오라클 화투 — 50장 해설집';
  }

  function openCard(num, push, root) {
    var c = byNum[num];
    if (!c) return;
    var already = isOpen;
    renderModal(c);
    if (!already) showModal();
    modalScroll.scrollTop = 0;
    state.current = num;
    var hash = '#card-' + num;
    if (push && !already) {
      history.pushState({ card: num }, '', hash);
    } else {
      var keepRoot = !!((history.state && history.state.root) || root);
      history.replaceState(keepRoot ? { card: num, root: true } : { card: num }, '', hash);
    }
  }

  function closeCard() {
    if (!isOpen) return;
    var st = history.state;
    if (st && st.card && !st.root) {
      history.back();           /* 뒤로 가면 popstate 가 닫아 준다 */
    } else {
      hideModal();
      history.replaceState(null, '', location.pathname + location.search);
      if (state.lastFocus) state.lastFocus.focus({ preventScroll: true });
    }
  }

  modal.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) { closeCard(); return; }
    var stepBtn = e.target.closest('[data-step]');
    if (stepBtn) {
      var i = cards.findIndex(function (x) { return x.num === state.current; });
      var j = i + Number(stepBtn.dataset.step);
      if (j < 0 || j >= cards.length) return;
      renderModal(cards[j]);
      modalScroll.scrollTop = 0;
      state.current = cards[j].num;
      history.replaceState({ card: cards[j].num }, '', '#card-' + cards[j].num);
      return;
    }
    var copyBtn = e.target.closest('[data-copy]');
    if (copyBtn && state.current) {
      var link = cardLink(state.current);
      var done = function () {
        copyBtn.textContent = '✓ 복사했어요';
        copyBtn.classList.add('is-done');
        setTimeout(function () {
          copyBtn.textContent = '🔗 링크 복사';
          copyBtn.classList.remove('is-done');
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(done, function () { window.prompt('이 주소를 복사하세요', link); });
      } else {
        window.prompt('이 주소를 복사하세요', link);
      }
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closeCard(); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      var i = cards.findIndex(function (x) { return x.num === state.current; });
      var j = i + (e.key === 'ArrowRight' ? 1 : -1);
      if (j < 0 || j >= cards.length) return;
      e.preventDefault();
      renderModal(cards[j]);
      modalScroll.scrollTop = 0;
      state.current = cards[j].num;
      history.replaceState({ card: cards[j].num }, '', '#card-' + cards[j].num);
    }
  });

  window.addEventListener('popstate', function () {
    var st = history.state;
    if (st && st.card && byNum[st.card]) {
      renderModal(byNum[st.card]);
      if (!isOpen) showModal();
      modalScroll.scrollTop = 0;
      state.current = st.card;
    } else if (isOpen) {
      hideModal();
      if (state.lastFocus) state.lastFocus.focus({ preventScroll: true });
    }
  });

  /* 주소창의 #card-01 을 직접 고쳐 들어온 경우에도 열어 준다 */
  window.addEventListener('hashchange', function () {
    var m = location.hash.match(/^#card-(\d{1,2})$/);
    if (m && byNum[m[1]]) {
      if (!isOpen || state.current !== m[1]) {
        renderModal(byNum[m[1]]);
        if (!isOpen) showModal();
        modalScroll.scrollTop = 0;
        state.current = m[1];
      }
    } else if (isOpen) {
      hideModal();
    }
  });

  /* ── 처음 열 때: 주소에 카드가 있으면 바로 펼친다 ── */
  function initialCard() {
    var m = location.hash.match(/^#card-(\d{1,2})$/);
    if (!m) {
      var q = new URLSearchParams(location.search).get('card');
      if (q && /^\d{1,2}$/.test(q)) m = [null, q];
    }
    return m && byNum[m[1]] ? m[1] : null;
  }

  /* ── 시작 ─────────────────────────── */
  renderChips();
  renderGrid();
  renderHowto();
  renderAbout();

  var first = initialCard();
  if (first) {
    openCard(first, false, true);
  }
})();

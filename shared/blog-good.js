// blog-good.js — ブログの閲覧数と Good ボタン
// 数字は /blog/stats.json(GA4 から毎朝6時に GitHub Actions が analytics/blog-stats.js で集計)。リアルタイムではない。
// Good は GA4 イベント blog_good として送り、押した人の端末には押した印を残す(1記事1回)。
(function () {
  var MIN_VIEWS = 1;             // 記事ページ上部の閲覧数は1回以上で出す
  var KEY = 'somirai-blog-good'; // { "/blog/xxx.html": "2026-12-06T…" }
  function norm(p) { p = p.split('?')[0].split('#')[0]; if (!/\.[a-z]+$/.test(p)) p = p.replace(/\/$/, '') + '.html'; return p; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function fmt(n) { return Number(n || 0).toLocaleString('ja-JP'); }
  function jpDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? (+m[2]) + '月' + (+m[3]) + '日' : ''; }

  function render(stats) {
    var pages = (stats && stats.pages) || {}, upd = (stats && stats.updatedAt) || '';
    var mine = load();

    // ブログ一覧: すべてのカードに閲覧数と Good を足す(まだ集計に入っていない新しい記事は「集計前」)
    document.querySelectorAll('a.article-card[href]').forEach(function (a) {
      var p = norm(a.getAttribute('href')), s = pages[p], meta = a.querySelector('.card-meta');
      if (!meta || meta.querySelector('.bg-views')) return;
      var pressed = mine[p] && (!upd || mine[p].slice(0, 10) >= upd) ? 1 : 0;
      var span = document.createElement('span'); span.className = 'bg-views';
      if (s) {
        span.innerHTML = '<span>閲覧 ' + fmt(s.views) + '回</span><span class="bg-good-mini"><span class="bg-ball" aria-hidden="true"></span>Good ' + fmt(s.good + pressed) + '</span>';
      } else {
        span.textContent = '閲覧数は集計前';
      }
      var read = meta.querySelector('.card-read');
      meta.insertBefore(span, read || null);
    });

    var body = document.querySelector('.article-body');
    if (!body) return;
    var path = norm(location.pathname), s = pages[path] || { views: 0, good: 0 };

    // 記事の上: 投稿日の横に閲覧数
    var am = document.querySelector('.article-meta');
    if (am && s.views >= MIN_VIEWS) {
      var v = document.createElement('span'); v.className = 'bg-views';
      v.textContent = '閲覧 ' + fmt(s.views) + '回';
      am.appendChild(v);
    }

    // 記事の終わり(関連記事の前): Good ボタン
    // 押したのが前回の集計より後なら、まだ数字に入っていないので自分の1回を足して見せる
    var pressedAt = mine[path];
    var extra = pressedAt && (!upd || pressedAt.slice(0, 10) >= upd) ? 1 : 0;
    var box = document.createElement('div'); box.className = 'bg-box';
    box.innerHTML =
      '<div><p class="bg-ask">この記事は役に立ちましたか？</p>' +
      '<p class="bg-note"></p></div>' +
      '<button type="button" class="bg-btn" aria-pressed="false"><span class="bg-ball" aria-hidden="true"></span><span class="bg-label">Good</span><span class="bg-num"></span></button>';
    var btn = box.querySelector('.bg-btn'), num = box.querySelector('.bg-num'), note = box.querySelector('.bg-note'), label = box.querySelector('.bg-label');
    var baseNote = upd ? '数字は毎朝まとめて更新しています（' + jpDate(upd) + '時点）' : '数字は毎朝まとめて更新しています';
    function paint(pressed) {
      num.textContent = fmt(s.good + extra);
      btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
      label.textContent = pressed ? 'Goodしました' : 'Good';
      btn.setAttribute('aria-label', (pressed ? 'Goodしました' : 'Goodを送る') + '（' + fmt(s.good + extra) + '件）');
      note.textContent = pressed ? 'ありがとうございます。次の記事づくりの参考にします。' : baseNote;
    }
    paint(!!pressedAt);
    btn.addEventListener('click', function () {
      if (btn.getAttribute('aria-pressed') === 'true') return;
      var m = load(); m[path] = new Date().toISOString(); save(m);
      extra = 1; paint(true);
      btn.classList.add('bg-hit');
      if (typeof gtag === 'function') gtag('event', 'blog_good');
    });
    var anchor = body.querySelector('.related-article');
    body.insertBefore(box, anchor || null);
  }

  fetch('/blog/stats.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .catch(function () { return null; })
    .then(render);
})();

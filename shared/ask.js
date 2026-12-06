// ask.js — 各ツールで1問だけ聞く質問カード(次に何を作る・直すかを決めるため)
//   ・そのツールの「ちゃんと使った」操作のイベント(gtag の event)のあとに、画面の下に小さく出す
//   ・1人1問1回だけ。答えるか「答えない」「×」で二度と出ない。サイト全体で1日に1枚まで
//     (スタメンメーカーの「チーム版」カードを見た日も出さない)
//   ・自由記述なし・個人情報は集めない
//   ・回答は GA4 のイベント名に入れて送る(カスタムディメンション不要):
//       ask_<id>_view(出した) / ask_<id>_<選択肢> / ask_<id>_skip(答えない・閉じた)
//   ・選択肢の並びは人ごとにシャッフル(3つ目の値が true の選択肢だけ最後に固定)
//   ・質問を足す・変えるときは QUESTIONS を直し、analytics/tool-events.json の asks にも同じ内容を書く
(function () {
  var CALC_Q = '計算したのは、だれの数字ですか？';
  var CALC_CHOICES = [['self', '自分'], ['team', 'チームの選手'], ['pro', 'プロ野球の選手'], ['study', '勉強・宿題', true]];
  var QUESTIONS = {
    '/order-maker/': { id: 'om_team', after: ['lineup_saved', 'lineup_shared'], q: 'このオーダー、どのチームで使いますか？',
      choices: [['boys', '少年野球'], ['school', '中学・高校の部活'], ['adult', '草野球（大人）'], ['soft', 'ソフトボール', true]] },
    '/batting-stats/': { id: 'bs_who', after: ['bs_record'], q: 'だれの成績をつけていますか？',
      choices: [['self', '自分'], ['child', '子ども'], ['team', 'チームのみんな']] },
    '/swing/': { id: 'sw_play', after: ['game_complete'], q: '野球はしますか？',
      choices: [['play', 'プレーしている'], ['watch', '観るのが好き'], ['none', 'しない', true]] },
    '/pitch-counter/': { id: 'pc_need', after: ['pc_pa_end'], q: '記録したいのはどこまでですか？',
      choices: [['count', '投球数だけ'], ['sb', 'ストライク・ボールまで'], ['atbat', '打席の結果まで']] },
    '/lineup-sim/': { id: 'ls_use', after: ['lsim_season', 'lsim_one'], q: 'この結果、何に使いますか？',
      choices: [['real', '実際の打順決め'], ['pro', 'プロ野球の打順で試す'], ['fun', 'なんとなく', true]] },
    '/draft/': { id: 'dr_scene', after: ['draft_team', 'draft_duty', 'draft_order'], q: 'どんな場面で使いましたか？',
      choices: [['practice', '練習・紅白戦'], ['game', '試合の日'], ['other', '野球以外', true]] },
    '/era-calculator/': { id: 'era_who', after: ['era_calculated'], q: CALC_Q, choices: CALC_CHOICES },
    '/whip-calculator/': { id: 'whip_who', after: ['whip_calculated'], q: CALC_Q, choices: CALC_CHOICES },
    '/risp-calculator/': { id: 'risp_who', after: ['risp_calculated'], q: CALC_Q, choices: CALC_CHOICES },
    '/magic-number-calculator/': { id: 'magic_who', after: ['magic_calculated'], q: CALC_Q, choices: CALC_CHOICES }
  };
  // このイベントが送られた日は、ほかのカードを見たとみなして出さない(スタメンメーカーのチーム版カード)
  var OTHER_CARDS = ['pro_card_view'];

  var path = location.pathname.replace(/index\.html$/, '');
  if (!/\/$/.test(path)) path += '/';
  var Q = QUESTIONS[path];
  if (!Q) return;

  var KEY = 'somirai-ask';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function mark(k, v) { var s = load(); if (!s) return; s[k] = v; save(s); }
  var st = load();
  if (st === null || st[Q.id]) return;       // 保存できない環境・もう出した人には出さない

  var orig = null;
  function send(name) { try { if (orig) orig('event', name); } catch (e) {} }
  function canShow() { var s = load(); return !!s && !s[Q.id] && s._day !== today(); }

  function shuffled(list) {
    var head = list.filter(function (c) { return !c[2]; }), tail = list.filter(function (c) { return c[2]; });
    for (var i = head.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = head[i]; head[i] = head[j]; head[j] = t; }
    return head.concat(tail);
  }

  // Cookie のお知らせが出ている間は重ならないよう、閉じられるまで待つ(最大2分)
  function bannerUp() { var b = document.getElementById('ck-banner'); return !!(b && b.offsetHeight > 0); }
  var shown = false, timer = null, waits = 0;
  function show() {
    if (shown || !canShow()) return;
    if (bannerUp() && waits++ < 60) { setTimeout(show, 2000); return; }
    shown = true;
    mark(Q.id, 'shown'); mark('_day', today());
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var css = document.createElement('style');
    css.textContent =
      '.sk-card{position:fixed;left:12px;right:12px;bottom:max(14px,env(safe-area-inset-bottom));z-index:9000;max-width:440px;margin:0 auto;' +
      'padding:14px 16px 10px;background:var(--bg,#fff);color:var(--ink,#1f2a22);border-radius:16px;' +
      'border:1.5px solid var(--tint,#2F7F4A);border-top-width:6px;box-shadow:0 10px 28px rgba(0,0,0,.2);' +
      'font-family:var(--round,inherit);font-size:15px;line-height:1.55;text-align:left;box-sizing:border-box}' +
      '.sk-in{animation:sk-up .28s ease-out}@keyframes sk-up{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}' +
      '.sk-q{font-weight:700;font-size:16px;margin:0 34px 10px 0}' +
      '.sk-opts{display:flex;flex-wrap:wrap;gap:8px}' +
      '.sk-opt{min-height:44px;padding:6px 15px;border-radius:999px;border:1.5px solid var(--tint,#2F7F4A);background:transparent;' +
      'color:var(--tint-ink,var(--tint,#2F7F4A));font:inherit;font-size:14px;font-weight:700;cursor:pointer}' +
      '.sk-opt:hover{background:var(--tint,#2F7F4A);color:#fff}' +
      '.sk-card button:focus-visible{outline:3px solid var(--tint,#2F7F4A);outline-offset:2px}' +
      '.sk-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:8px;font-size:12px;color:var(--ink-sec,inherit)}' +
      '.sk-skip{background:none;border:0;color:inherit;font:inherit;font-size:12px;text-decoration:underline;cursor:pointer;min-height:36px;padding:0 2px;white-space:nowrap}' +
      '.sk-x{position:absolute;top:4px;right:4px;width:40px;height:40px;border:0;background:none;color:inherit;font-size:22px;line-height:1;cursor:pointer;opacity:.6}' +
      '.sk-thanks{margin:0;font-weight:700}' +
      '@media print{.sk-card{display:none}}';
    document.head.appendChild(css);

    var card = document.createElement('div');
    card.className = 'sk-card' + (reduce ? '' : ' sk-in');
    card.setAttribute('role', 'region'); card.setAttribute('aria-label', 'ひとつだけ質問');
    var q = document.createElement('p'); q.className = 'sk-q'; q.textContent = Q.q; card.appendChild(q);
    var opts = document.createElement('div'); opts.className = 'sk-opts';
    shuffled(Q.choices).forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sk-opt'; b.textContent = c[1];
      b.addEventListener('click', function () { done('ask_' + Q.id + '_' + c[0], 'answered'); });
      opts.appendChild(b);
    });
    card.appendChild(opts);
    var foot = document.createElement('div'); foot.className = 'sk-foot';
    var note = document.createElement('span'); note.textContent = '名前などは送りません';
    var skip = document.createElement('button'); skip.type = 'button'; skip.className = 'sk-skip'; skip.textContent = '答えない';
    skip.addEventListener('click', function () { done('ask_' + Q.id + '_skip', 'skipped'); });
    foot.appendChild(note); foot.appendChild(skip); card.appendChild(foot);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'sk-x'; x.setAttribute('aria-label', '閉じる'); x.textContent = '×';
    x.addEventListener('click', function () { done('ask_' + Q.id + '_skip', 'skipped'); });
    card.appendChild(x);

    function done(ev, state) {
      send(ev); mark(Q.id, state);
      if (state !== 'answered') { card.remove(); return; }
      card.innerHTML = '<p class="sk-thanks">ありがとうございます。参考にします。</p>';
      setTimeout(function () { card.remove(); }, 1600);
    }
    document.body.appendChild(card);
    send('ask_' + Q.id + '_view');
  }

  // gtag を包んで、そのツールの操作のイベントを見張る(元の送信はそのまま行う)
  function hook() {
    if (window.__askHooked) return true;
    if (typeof window.gtag !== 'function') return false;
    orig = window.gtag; window.__askHooked = true;
    window.gtag = function (type, name) {
      var r = orig.apply(this, arguments);
      if (type === 'event') {
        if (OTHER_CARDS.indexOf(name) >= 0) mark('_day', today());
        else if (Q.after.indexOf(name) >= 0 && !timer) timer = setTimeout(show, Q.delay || 1500);
      }
      return r;
    };
    return true;
  }
  if (!hook()) { var n = 0, t = setInterval(function () { if (hook() || ++n > 20) clearInterval(t); }, 500); }
})();

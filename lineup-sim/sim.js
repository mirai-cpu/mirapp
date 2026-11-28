/* 打線シミュレーターの計算部分(画面とは別。node からも読めるようにしてある)
 * 確率はすべて「このツールの設計値」。実在のリーグの統計から作ったものではない。
 * 設計値を変えたら、ページの「結果の決まり方」の表も同じ値に直すこと。 */
(function (root) {
  const DESIGN = {
    double: 0.18,      // 本塁打以外の安打のうち二塁打の割合
    triple: 0.02,      // 同じく三塁打の割合
    outK: 0.22,        // 凡退のうち三振
    outGround: 0.43,   // 凡退のうちゴロ(残りはフライ 0.35)
    dp: 0.35,          // 一塁走者あり・二死未満のゴロが併殺になる割合
    single2to3: 0.40,  // 単打で二塁走者が本塁まで行けず三塁で止まる割合(=生還60%)
    single1to3: 0.25,  // 単打で一塁走者が三塁まで行く割合(三塁が空いているとき)
    double1home: 0.40, // 二塁打で一塁走者が生還する割合
    ground3home: 0.50, // 一塁走者なし・二死未満のゴロで三塁走者が生還する割合
    ground2to3: 0.50,  // 同じく二塁走者が三塁へ進む割合
    fly3home: 0.50,    // 二死未満のフライで三塁走者が生還する割合(犠牲フライ)
    fly2to3: 0.25,     // 同じく二塁走者が三塁へ進む割合
    abPerSeason: 550,  // 「本塁打(本)」を打数あたりに直すときの打数
  };

  // 再現できる乱数(同じ種なら同じ結果)
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // 打率・出塁率・本塁打(本/550打数)から、1打席の結果の確率を作る
  //   四球率 bb: 出塁率 = (安打+四球)/打席、打率 = 安打/(打席-四球) から bb = (出塁率-打率)/(1-打率)
  function probs(b) {
    const avg = clamp(+b.avg || 0, 0, 0.6), obp = clamp(+b.obp || 0, 0, 0.8);
    const bb = obp > avg ? clamp((obp - avg) / (1 - avg), 0, 0.4) : 0;
    const ab = 1 - bb;
    const hrAb = clamp((+b.hr || 0) / DESIGN.abPerSeason, 0, avg);
    const hit = avg * ab, hr = hrAb * ab, other = hit - hr;
    const p = { bb, hr, triple: other * DESIGN.triple, double: other * DESIGN.double, single: other * (1 - DESIGN.triple - DESIGN.double) };
    const out = 1 - bb - hit;
    p.k = out * DESIGN.outK; p.ground = out * DESIGN.outGround; p.fly = out - p.k - p.ground;
    return p;
  }
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  const ORDER = ['bb', 'hr', 'triple', 'double', 'single', 'k', 'ground', 'fly'];
  function pick(p, u) { let s = 0; for (const k of ORDER) { s += p[k]; if (u < s) return k; } return 'fly'; }

  // 1打席を進める。bases=[一,二,三](打者の番号 or -1)。戻り値: 入った点の走者の番号の配列と、記録用の結果
  function playPA(state, bi, kind, r) {
    const b = state.bases, scored = [];
    let outsAdded = 0, rbi = true, code = kind;
    const home = i => { if (i >= 0) scored.push(i); };
    if (kind === 'bb') {
      if (b[0] >= 0) { if (b[1] >= 0) { if (b[2] >= 0) home(b[2]); b[2] = b[1]; } b[1] = b[0]; }
      b[0] = bi;
    } else if (kind === 'hr') {
      home(b[2]); home(b[1]); home(b[0]); home(bi); b[0] = b[1] = b[2] = -1;
    } else if (kind === 'triple') {
      home(b[2]); home(b[1]); home(b[0]); b[0] = b[1] = -1; b[2] = bi;
    } else if (kind === 'double') {
      home(b[2]); home(b[1]);
      const r1 = b[0]; b[0] = b[1] = b[2] = -1;
      if (r1 >= 0) { if (r() < DESIGN.double1home) home(r1); else b[2] = r1; }
      b[1] = bi;
    } else if (kind === 'single') {
      home(b[2]);
      const r1 = b[0], r2 = b[1]; b[0] = b[1] = b[2] = -1;
      if (r2 >= 0) { if (r() < DESIGN.single2to3) b[2] = r2; else home(r2); }
      if (r1 >= 0) { if (b[2] < 0 && r() < DESIGN.single1to3) b[2] = r1; else b[1] = r1; }
      b[0] = bi;
    } else {
      // 凡退
      const two = state.outs >= 2;
      if (kind === 'k' || two) {
        outsAdded = 1;
      } else if (kind === 'ground') {
        if (b[0] >= 0 && r() < DESIGN.dp) {
          // 併殺: 打者と一塁走者がアウト。三死にならなければ他の走者は1つ進む
          outsAdded = 2; code = 'dp'; rbi = false;
          b[0] = -1;
          if (state.outs + 2 < 3) { home(b[2]); b[2] = b[1]; b[1] = -1; }
        } else if (b[0] >= 0) {
          // 一塁走者あり: 打者アウト、走者はみな1つ進む
          outsAdded = 1; home(b[2]); b[2] = b[1]; b[1] = b[0]; b[0] = -1;
        } else {
          outsAdded = 1;
          if (b[2] >= 0 && r() < DESIGN.ground3home) { home(b[2]); b[2] = -1; }
          if (b[1] >= 0 && b[2] < 0 && r() < DESIGN.ground2to3) { b[2] = b[1]; b[1] = -1; }
        }
      } else {
        outsAdded = 1;
        if (b[2] >= 0 && r() < DESIGN.fly3home) { home(b[2]); b[2] = -1; }
        if (b[1] >= 0 && b[2] < 0 && r() < DESIGN.fly2to3) { b[2] = b[1]; b[1] = -1; }
      }
    }
    state.outs += outsAdded;
    return { scored, rbi, code };
  }

  // n試合(9回・延長なし)を回す。lineup: 9人の {avg,obp,hr}
  //   opts.ids: 各打順の選手の番号。打席の結果は「選手ごとの乱数の列」から引くので、
  //             打順を入れ替えても同じ選手は同じ順に同じ結果を出しやすい(比べるときのばらつきが減る)
  //   opts.stats: 選手ごとの成績を集計 / opts.keepRuns: 試合ごとの得点を返す / opts.keepGames: 1試合ごとの記録
  function simulate(lineup, n, seed, opts = {}) {
    const P = lineup.map(probs), r = rng(seed ^ 0x9E3779B9);
    const ids = opts.ids || lineup.map((_, i) => i);
    const streams = ids.map(id => rng(seed + (id + 1) * 7919));
    const st = opts.stats ? lineup.map(() => ({ pa: 0, ab: 0, h: 0, hr: 0, d: 0, t: 0, bb: 0, k: 0, rbi: 0, r: 0 })) : null;
    const games = opts.keepGames ? [] : null, runsArr = opts.keepRuns ? new Float64Array(n) : null;
    let total = 0, sumSq = 0;
    for (let g = 0; g < n; g++) {
      let runs = 0, bi = 0; // 毎試合1番から
      const line = games ? [] : null, log = games ? lineup.map(() => []) : null;
      for (let inn = 0; inn < 9; inn++) {
        const state = { outs: 0, bases: [-1, -1, -1] }; let innRuns = 0;
        while (state.outs < 3) {
          const kind = pick(P[bi], streams[bi]());
          const res = playPA(state, bi, kind, r);
          innRuns += res.scored.length;
          if (st) {
            const s = st[bi]; s.pa++;
            if (kind !== 'bb') s.ab++;
            if (HIT[kind]) s.h++;
            if (kind === 'hr') s.hr++; if (kind === 'double') s.d++; if (kind === 'triple') s.t++;
            if (kind === 'bb') s.bb++; if (kind === 'k') s.k++;
            if (res.rbi) s.rbi += res.scored.length;
            res.scored.forEach(i => { st[i].r++; });
          }
          if (log) log[bi].push(res.code);
          bi = (bi + 1) % 9;
        }
        runs += innRuns; if (line) line.push(innRuns);
      }
      total += runs; sumSq += runs * runs;
      if (runsArr) runsArr[g] = runs;
      if (games) games.push({ runs, line, log });
    }
    const mean = total / n, sd = Math.sqrt(Math.max(0, sumSq / n - mean * mean));
    return { mean, sd, n, stats: st, games, runs: runsArr };
  }
  const HIT = { single: 1, double: 1, triple: 1, hr: 1 };

  // order は lineup の添字の並び。選手の番号(ids)は元の添字のまま渡す
  function runsFor(lineup, order, n, seed) { return simulate(order.map(i => lineup[i]), n, seed, { ids: order }).mean; }

  // 2人ずつ入れ替えて、はっきり良くなる限り続ける(山登り)
  async function optimize(lineup, opts = {}) {
    const n = opts.n || 3000, seed = opts.seed || 12345, tick = opts.tick || (() => Promise.resolve()), margin = opts.margin ?? 0.01;
    let cur = opts.start ? opts.start.slice() : [...Array(lineup.length).keys()];
    let best = runsFor(lineup, cur, n, seed), improved = true, rounds = 0, evals = 1;
    while (improved && rounds < (opts.maxRounds || 6)) {
      improved = false; rounds++;
      for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) {
        const cand = cur.slice(); [cand[i], cand[j]] = [cand[j], cand[i]];
        const v = runsFor(lineup, cand, n, seed); evals++;
        if (v > best + margin) { best = v; cur = cand; improved = true; }
        if (evals % 4 === 0) await tick(evals);
      }
    }
    return { order: cur, mean: best, evals };
  }

  // 2つの打順を、同じ種・同じ選手ごとの乱数で n 試合ずつ回し、1試合ごとの差の平均と標準誤差を出す
  function compare(lineup, orderA, orderB, n, seed) {
    const A = simulate(orderA.map(i => lineup[i]), n, seed, { ids: orderA, keepRuns: true });
    const B = simulate(orderB.map(i => lineup[i]), n, seed, { ids: orderB, keepRuns: true });
    let sd = 0, sdd = 0;
    for (let g = 0; g < n; g++) { const d = B.runs[g] - A.runs[g]; sd += d; sdd += d * d; }
    const md = sd / n, se = Math.sqrt(Math.max(0, sdd / n - md * md) / n);
    return { a: A.mean, b: B.mean, diff: md, se };
  }

  const api = { DESIGN, rng, probs, simulate, optimize, compare };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LineupSim = api;
})(typeof window !== 'undefined' ? window : globalThis);

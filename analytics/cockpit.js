/**
 * cockpit.js
 * Claude のコックピット・パネル用に、数値と目標進捗を JSON で出力する（X は使わない）
 * 使用: node cockpit.js        → 標準出力に JSON、cockpit.json にも保存
 */
const { BetaAnalyticsDataClient } = require('@google-analytics/data');
const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
const config = require('./config.json');
const goals = require('./goals.json');

const SITE_URL = 'https://somirai.jp/';
const TASKS = path.join(process.env.HOME, '.claude/projects/-Users-makabemirai/memory/tasks.md');
const OUT = path.join(__dirname, 'cockpit.json');

const ymd = d => {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d; };

async function ga4() {
  const client = new BetaAnalyticsDataClient({ keyFilename: path.resolve(__dirname, config.ga4.keyFilePath) });
  const property = `properties/${config.ga4.propertyId}`;
  const now = new Date();
  const monthStart = ymd(new Date(now.getFullYear(), now.getMonth(), 1));
  const [mtd] = await client.runReport({
    property,
    dateRanges: [{ startDate: monthStart, endDate: 'today' }],
    metrics: [{ name: 'screenPageViews' }, { name: 'sessions' }],
  });
  const [daily] = await client.runReport({
    property,
    dateRanges: [{ startDate: '14daysAgo', endDate: 'yesterday' }],
    dimensions: [{ name: 'date' }],
    metrics: [{ name: 'screenPageViews' }, { name: 'sessions' }],
    orderBys: [{ dimension: { dimensionName: 'date' } }],
  });
  const m = mtd.rows?.[0]?.metricValues ?? [];
  const days = (daily.rows ?? []).map(r => ({
    date: `${r.dimensionValues[0].value.slice(0, 4)}-${r.dimensionValues[0].value.slice(4, 6)}-${r.dimensionValues[0].value.slice(6)}`,
    pv: +r.metricValues[0].value,
    sessions: +r.metricValues[1].value,
  }));
  return { mtdPV: +(m[0]?.value ?? 0), mtdSessions: +(m[1]?.value ?? 0), days };
}

async function searchConsole() {
  const auth = new google.auth.GoogleAuth({
    keyFile: path.resolve(__dirname, config.ga4.keyFilePath),
    scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
  });
  const sc = google.searchconsole({ version: 'v1', auth });
  // SC は 2〜3 日遅れるので、3日前までの28日間
  const res = await sc.searchanalytics.query({
    siteUrl: SITE_URL,
    requestBody: { startDate: ymd(daysAgo(30)), endDate: ymd(daysAgo(3)) },
  });
  const r = res.data.rows?.[0] ?? {};
  return { clicks: r.clicks ?? 0, impressions: r.impressions ?? 0, position: r.position ?? null };
}

function tasks() {
  try {
    const rows = fs.readFileSync(TASKS, 'utf8').split('\n').filter(l => /^\| TASK-\d+ \| TODO \|/.test(l));
    return {
      open: rows.length,
      latest: rows.slice(-3).reverse().map(l => {
        const c = l.split('|').map(s => s.trim());
        return { id: c[1], title: c[3] };
      }),
    };
  } catch { return { open: null, latest: [] }; }
}

function monthTargets(monthKey) {
  for (const q of Object.values(goals.roadmap)) {
    if (q.monthlyMilestones?.[monthKey]) {
      return { pv: q.monthlyMilestones[monthKey].pv, quarter: q.monthly, qualitative: q.monthlyMilestones[monthKey].qualitative };
    }
  }
  return { pv: goals.roadmap[goals.currentPhase]?.monthly?.pv ?? null, quarter: goals.roadmap[goals.currentPhase]?.monthly, qualitative: [] };
}

(async () => {
  const now = new Date();
  const monthKey = ymd(now).slice(0, 7);
  const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const elapsed = now.getDate() - 1 + now.getHours() / 24; // 今日の途中まで
  const out = { generatedAt: now.toISOString(), month: monthKey, errors: [] };

  const t = monthTargets(monthKey);
  try {
    const g = await ga4();
    const last7 = g.days.slice(-7);
    const yesterday = g.days.at(-1);
    const avg7 = last7.length ? last7.reduce((s, d) => s + d.pv, 0) / last7.length : 0;
    out.pv = {
      mtd: g.mtdPV,
      target: t.pv,
      projected: elapsed > 0.5 ? Math.round(g.mtdPV / elapsed * dim) : null,
      yesterday: yesterday?.pv ?? null,
      avg7: Math.round(avg7),
      spark: g.days.map(d => d.pv),
    };
    out.sessions = { mtd: g.mtdSessions, target: t.quarter?.sessions ?? null, projected: elapsed > 0.5 ? Math.round(g.mtdSessions / elapsed * dim) : null };
  } catch (e) { out.errors.push(`GA4: ${e.message}`); }

  try {
    const s = await searchConsole();
    out.search = { clicks28: s.clicks, impressions28: s.impressions, position: s.position && +s.position.toFixed(1), target: t.quarter?.organicClicks ?? null };
  } catch (e) { out.errors.push(`SC: ${e.message}`); }

  let adsense = 0;
  try { adsense = JSON.parse(fs.readFileSync(path.join(__dirname, 'adsense-data.json'), 'utf8')).currentMonth?.revenue ?? 0; } catch {}
  const rev = goals.revenue;
  const [dy, dm] = rev.deadline.split('-').map(Number);
  out.revenue = {
    current: adsense,
    monthTarget: rev.monthlyMilestones?.[monthKey]?.revenue ?? null,
    goal: rev.monthlyTarget,
    deadline: rev.deadline,
    monthsLeft: (dy - now.getFullYear()) * 12 + (dm - (now.getMonth() + 1)),
    milestones: Object.entries(rev.monthlyMilestones ?? {}).map(([k, v]) => ({ month: k, revenue: v.revenue })),
  };
  out.milestonesThisMonth = [...(t.qualitative ?? []), ...(rev.monthlyMilestones?.[monthKey]?.qualitative ?? [])];
  out.tasks = tasks();

  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  process.stdout.write(JSON.stringify(out));
})();

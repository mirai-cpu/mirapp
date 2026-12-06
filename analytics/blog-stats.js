/**
 * blog-stats.js
 * ブログ記事ごとの閲覧数(累計PV)とGoodの数をGA4から集計し、../blog/stats.json に書き出す。
 * 記事ページの shared/blog-good.js がこのJSONを読んで表示する。
 * 毎朝 GitHub Actions(.github/workflows/blog-stats.yml)が実行してコミットする。「よろしく」からも呼ばれる。
 * Goodは記事の Good ボタンが送る GA4 イベント blog_good を、ページごとに数えたもの。
 * 使用: node blog-stats.js
 * 設定: config.json(手元)。無いときは環境変数 GA4_PROPERTY_ID と GOOGLE_APPLICATION_CREDENTIALS(鍵ファイルのパス)
 */
const { BetaAnalyticsDataClient } = require('@google-analytics/data');
const path = require('path');
const fs = require('fs');

function ga4Settings() {
  const file = path.resolve(__dirname, 'config.json');
  if (fs.existsSync(file)) {
    const { ga4 } = require(file);
    return { propertyId: ga4.propertyId, keyFilename: path.resolve(__dirname, ga4.keyFilePath) };
  }
  const propertyId = process.env.GA4_PROPERTY_ID, keyFilename = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!propertyId || !keyFilename) throw new Error('config.json か 環境変数 GA4_PROPERTY_ID / GOOGLE_APPLICATION_CREDENTIALS が必要です');
  return { propertyId, keyFilename };
}

const OUT = path.resolve(__dirname, '../blog/stats.json');
const START = '2020-01-01'; // 計測開始から全部(累計)

// /blog/xxx と /blog/xxx.html を同じ記事として数える。一覧(/blog/)は除く
function norm(p) {
  p = (p || '').split('?')[0].split('#')[0];
  if (!p.startsWith('/blog/')) return null;
  if (p === '/blog/' || p === '/blog/index.html' || p === '/blog') return null;
  if (!/\.[a-z]+$/.test(p)) p = p.replace(/\/$/, '') + '.html';
  return p;
}

async function blogStats() {
  const { propertyId, keyFilename } = ga4Settings();
  const client = new BetaAnalyticsDataClient({ keyFilename });
  const property = `properties/${propertyId}`;
  const dateRanges = [{ startDate: START, endDate: 'today' }];
  const blogFilter = { filter: { fieldName: 'pagePath', stringFilter: { matchType: 'BEGINS_WITH', value: '/blog/' } } };

  const [views] = await client.runReport({
    property, dateRanges, dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }],
    dimensionFilter: blogFilter, limit: 1000,
  });
  const [goods] = await client.runReport({
    property, dateRanges, dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'eventCount' }],
    dimensionFilter: { andGroup: { expressions: [blogFilter, { filter: { fieldName: 'eventName', stringFilter: { matchType: 'EXACT', value: 'blog_good' } } }] } },
    limit: 1000,
  });

  const pages = {};
  const add = (rows, key) => (rows || []).forEach(r => {
    const p = norm(r.dimensionValues[0].value);
    if (!p || !fs.existsSync(path.resolve(__dirname, '..' + p))) return; // 実在する記事だけ
    pages[p] = pages[p] || { views: 0, good: 0 };
    pages[p][key] += Number(r.metricValues[0].value) || 0;
  });
  add(views.rows, 'views');
  add(goods.rows, 'good');

  const updatedAt = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' }); // YYYY-MM-DD
  const sorted = Object.fromEntries(Object.entries(pages).sort((a, b) => b[1].views - a[1].views));
  fs.writeFileSync(OUT, JSON.stringify({ updatedAt, pages: sorted }, null, 1) + '\n');
  return { updatedAt, pages: sorted, out: OUT };
}

module.exports = { blogStats };

if (require.main === module) {
  blogStats().then(r => {
    console.log(`blog/stats.json を更新（${r.updatedAt}・${Object.keys(r.pages).length}記事）`);
    for (const [p, v] of Object.entries(r.pages)) console.log(`  ${String(v.views).padStart(6)}閲覧  Good ${String(v.good).padStart(3)}  ${p}`);
  }).catch(e => { console.error(e.message); process.exit(1); });
}

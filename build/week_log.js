/* Weekly call log (22 Dec 2026, owner: "keep the history how your past prediction went").
   The "This week" box moves with every new candle, so it cannot be scored after the fact. This keeps the FIRST call of each week
   (the first build that holds a candle of that week, normally Monday 04:00 UTC) and never changes it; once the week has closed it
   adds the close, the week's high and low. The call is the page's own: public/index.html's script runs here on snapshot.json with
   its default settings (auto path, scaled, halving clock) and a stand-in for the browser, and hands over window.cxWeek.
   Output public/week_calls.json: {coins: {btc: [{w, made, price, path, exp, lo, hi, close, h, l}, ...]}}, oldest first; w = the Monday the
   week starts, made = close time of the newest candle the call used. Stamped from the candles, so no new candles = no change.
   Month and quarter calls (22 Dec 2026, owner: "are we validating how the last prediction went when the period is over") are kept the same
   way from the two outlook tables (window.cxOutlook), in public/outlook_calls.json: {coins: {btc: {m: [...], q: [...]}}}, each entry
   {p: '2026-12' or '2026-Q4', a, s, close, h, l}. a = the first call ever saved for that period, if made before it began; s = the first call
   made inside it (the one the record uses); each {made, price, path, exp, lo, hi, top (quarters: expected high)}. Results come from the
   snapshot's own monthly candles once the period is over (UTC).
   usage: node build/week_log.js <market-data dir>
          node build/week_log.js <market-data dir> --backfill   rebuild the past calls from every snapshot.json in the git history of
                                                                HEAD (needs full history); weeks already saved are left as they are */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), PUB = path.join(ROOT, 'public'), OUT = path.join(PUB, 'week_calls.json'), OUT2 = path.join(PUB, 'outlook_calls.json');
const MD = path.resolve((require.main === module && process.argv[2]) || '../market-data');
const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const cfg = rd(path.join(ROOT, 'config', 'dashboard.json'));
const DAY = 864e5, sig = (x) => Number(x.toPrecision(6));

// ---------- the page's own numbers ----------
const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
const code = html.slice(html.indexOf('\n<script>\n') + 10, html.indexOf('</script>', html.indexOf('\n<script>\n')));
function anything() {   // a DOM element that accepts everything the page does to it and draws nothing
  const f = function () { return anything(); };
  return new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'clientWidth' ? 900 : k === Symbol.iterator ? undefined : k === 'forEach' ? () => {} : (k in t && k !== 'name' && k !== 'length') ? t[k] : anything(), set: () => true });
}
const box = { console: { log() {}, warn() {}, error() {} }, Event: class {}, setTimeout: () => 0, clearTimeout() {}, localStorage: { getItem: () => null, setItem() {} }, location: { hash: '' }, claude: { use: async () => null }, document: anything() };
box.window = box; vm.createContext(box); vm.runInContext(code, box, { filename: 'page-script.js' });
const pageKey = {}; for (const [k, a] of Object.entries(cfg.assets)) pageKey[k] = 'snap/' + a.doc;
function call(key, doc) {
  box.__d = JSON.stringify(doc); box.__k = key; box.cxWeek = null; box.cxOutlook = null;
  vm.runInContext('ASSETS[__k].data=JSON.parse(__d); loadAsset(__k); boot();', box);
  const c = JSON.parse(JSON.stringify(box.cxWeek));
  if (!c || c.coin !== key || ![c.exp, c.lo, c.hi, c.price].every((v) => v > 0)) throw new Error('the page gave no weekly call');
  c.outlook = JSON.parse(JSON.stringify(box.cxOutlook));
  if (!c.outlook || c.outlook.coin !== key || !c.outlook.m.length || !c.outlook.q.length || ![...c.outlook.m, ...c.outlook.q].every((e) => e.exp > 0 && e.lo > 0 && e.hi > 0)) throw new Error('the page gave no month or quarter calls');
  return c;
}

// ---------- market data: high and low of a week ----------
const rows = {};
function load(id) {
  if (rows[id]) return rows[id];
  const [src, sym, tf] = id.split('/');
  return rows[id] = fs.readFileSync(path.join(MD, 'data', src, `${sym}_${tf}.csv`), 'utf8').trim().split('\n').slice(1).map((l) => { const p = l.split(','); return { t: +p[0] * 1000, h: +p[2], l: +p[3] }; });
}
function range(a, w) {
  const t0 = Date.parse(w + 'T00:00:00Z'), inWeek = load(a.h4).filter((r) => r.t >= t0 && r.t < t0 + 7 * DAY);
  const days = load(a.daily).filter((r) => r.t >= t0 && r.t < t0 + 7 * DAY), use = days.length === 7 ? days : inWeek;
  return use.length ? { h: Math.max(...use.map((r) => r.h)), l: Math.min(...use.map((r) => r.l)) } : null;
}

// ---------- months and quarters ----------
function bounds(p) {   // '2026-12' or '2026-Q4' -> [start, end) in UTC
  const y = +p.slice(0, 4), q = p[5] === 'Q', m0 = q ? (+p[6] - 1) * 3 : +p.slice(5) - 1;
  return [Date.UTC(y, m0, 1), Date.UTC(y, m0 + (q ? 3 : 1), 1)];
}
function addOutlook(book, o, from) {
  for (const kind of ['m', 'q']) for (const e of o[kind]) {
    const L = book[kind], c = { made: o.at, price: o.price, path: o.path, exp: sig(e.exp), lo: sig(e.lo), hi: sig(e.hi), ...(e.top ? { top: sig(e.top) } : {}), ...(from ? { from } : {}) };
    let r = L.find((x) => x.p === e.p); if (!r) { L.push(r = { p: e.p }); L.sort((x, y) => (x.p < y.p ? -1 : 1)); }
    const slot = o.at < bounds(e.p)[0] ? 'a' : 's';
    if (!r[slot] && !(slot === 'a' && r.s)) r[slot] = c;
  }
}
function scoreOutlook(book, doc) {
  const months = doc.M_RAW.split(';').map((l) => l.split(',')).map((v) => ({ t: Date.parse(v[0] + 'T00:00:00Z'), h: +v[2], l: +v[3], c: +v[4] }));
  for (const kind of ['m', 'q']) for (const e of book[kind]) {
    const [t0, t1] = bounds(e.p); if (t1 > doc.at || (e.close != null && doc.at - t1 > 14 * DAY)) continue;   // re-read for two weeks, in case a late candle filled in
    const use = months.filter((r) => r.t >= t0 && r.t < t1); if (use.length !== (kind === 'q' ? 3 : 1)) continue;
    e.close = use[use.length - 1].c; e.h = Math.max(...use.map((r) => r.h)); e.l = Math.min(...use.map((r) => r.l));
  }
}

module.exports = { call, bounds, addOutlook, scoreOutlook };
if (require.main === module) main();

function main() {
  const log = fs.existsSync(OUT) ? rd(OUT) : { about: 'First weekly call of each week from the "This week" box, scored after the close. Built by build/week_log.js.', coins: {} };
  const log2 = fs.existsSync(OUT2) ? rd(OUT2) : { about: 'Month and quarter calls from the two outlook tables, scored after each period ends. Built by build/week_log.js.', coins: {} };
  const book = (key) => log2.coins[key] = log2.coins[key] || { m: [], q: [] };
  function add(key, c, extra) {
    const L = log.coins[key] = log.coins[key] || [];
    if (!L.some((e) => e.w === c.week)) { L.push({ w: c.week, made: c.at, price: c.price, path: c.path, exp: sig(c.exp), lo: sig(c.lo), hi: sig(c.hi), ...extra }); L.sort((x, y) => (x.w < y.w ? -1 : 1)); }
  }
  function score(key, c) {   // c = the newest call: its closes end with the week in progress
    const n = c.closes.length - 1, now = Date.parse(c.week);
    for (const e of log.coins[key] || []) {
      const back = Math.round((now - Date.parse(e.w)) / (7 * DAY));
      if (back < 1 || back > n || (e.close != null && back > 2)) continue;   // the last two weeks are re-read, in case a late candle filled in
      e.close = c.closes[n - back]; Object.assign(e, range(cfg.assets[key], e.w));
    }
  }

  const errors = [], snap = rd(path.join(PUB, 'snapshot.json')).docs;
  if (process.argv.includes('--backfill')) {
    const git = (...a) => execFileSync('git', ['-C', ROOT, ...a], { maxBuffer: 1 << 28 }).toString();
    for (const h of git('log', '--reverse', '--format=%H', 'HEAD', '--', 'public/snapshot.json').trim().split('\n')) {
      const docs = JSON.parse(git('show', h + ':public/snapshot.json')).docs;
      for (const [key, id] of Object.entries(pageKey)) if (docs[id]) { const c = call(key, docs[id]), from = 'saved version ' + h.slice(0, 7); add(key, c, { from }); addOutlook(book(key), c.outlook, from); }
    }
  }
  for (const [key, id] of Object.entries(pageKey)) {
    try { const c = call(key, snap[id]); add(key, c); score(key, c); addOutlook(book(key), c.outlook); scoreOutlook(book(key), snap[id]); } catch (e) { errors.push(key + ': ' + e.message); }
  }
  fs.writeFileSync(OUT, JSON.stringify(log)); fs.writeFileSync(OUT2, JSON.stringify(log2));
  console.log(Object.entries(log.coins).map(([k, L]) => `${k}: ${L.length} calls, ${L.filter((e) => e.close != null).length} scored`).join('; '));
  const count = (L) => `${L.filter((e) => e.close != null).length} of ${L.length}`;
  console.log(Object.entries(log2.coins).map(([k, b]) => `${k}: months scored ${count(b.m)}, quarters ${count(b.q)}`).join('; '));
  if (errors.length) { console.error('Not updated: ' + errors.join('; ')); process.exit(1); }
}

/* Cycle Map on Cloudflare: three additions (20 Nov 2026). The original page and its logic are unchanged; this file
   only adds sections around it, using the page's own colours, fonts and classes.
     1. "Where we are in the four-year cycle": a phase marker on Bitcoin's clock (bear year -> recovery year ->
        halving year -> top year, the same slots as the page's four-year calendar), with the coin's distance from
        its top and its cycle low (from the same saved snapshot the page shows).
     2. "Month by month, by cycle year": every month's return (extras.json), each year tagged with its cycle slot,
        with averages per slot, what this month did in past bear years, and the next three months after past bear years.
     3. Under "Right now: 1W · 1D · 4H": the BTC & ETH dashboard's Trade plan read (4H, 1D, 1W trend vs EMA 20/50/200,
        RSI 14, MACD, bias score; same formulas, same candles) next to this page's own read, with a link that opens
        that dashboard's Trade plan on the same coin.
     4. In "This week" (22 Dec 2026): weekly SMA cross check. For the 20/50 and 50/200 week crosses, the date this page's
        price paths give (window.cxCross, tools/page.js edit 7) next to the odds, week and price SMA Status gives (its live
        data.json, same site), with a plain verdict: confluence, building, not yet, or they differ.
     5. In "This week" (22 Dec 2026): how the past weekly calls went (week_calls.json, build/week_log.js): last week's call
        against the close, the running record, and every week in a table. */
(function () {
  'use strict';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var DAY = 864e5, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var SLOTS = [['Bear year', 'bottom'], ['Recovery year', 'recovery'], ['Halving year', 'rally'], ['Top year', 'top']];
  var slotOf = function (y) { return ((y - 2014) % 4 + 4) % 4; };              // 2014, 2018, 2022, 2026 = bear years
  var SLOT_CLS = ['bad', 'warn', 'good', 'good'];
  var HALVINGS = ['2012-11-28', '2016-07-09', '2020-05-11', '2024-04-20'], NEXT_HALVING = '2028-04-15';   // the page's own estimate
  var D = function (s) { return new Date(s + 'T00:00:00Z'); };
  var fdate = function (d) { return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };
  var pct = function (v, dp) { return v == null || !isFinite(v) ? '–' : (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(dp == null ? 0 : dp) + '%'; };
  var px = function (v) { if (v == null) return '–'; var a = Math.abs(v); return '$' + (a >= 1000 ? Math.round(v).toLocaleString('en-US') : a >= 10 ? v.toFixed(2) : a >= 1 ? v.toFixed(3) : v.toFixed(4)); };
  var coinKey = function () { var b = document.querySelector('#segAsset button[aria-pressed="true"]'); return b ? b.dataset.k : 'btc'; };

  var st = document.createElement('style');
  st.textContent =
    '.cx-wrap{position:relative}.cx-bar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--line);border-radius:10px;overflow:hidden;font-size:12.5px}' +
    '.cx-bar>div{padding:10px 8px;border-right:1px solid var(--line);min-width:0}.cx-bar>div:last-child{border-right:0}' +
    '.cx-bar>div.on{background:var(--btc-soft)}.cx-bar b{display:block;font-size:13px}.cx-bar span{color:var(--muted);font-size:11.5px}' +
    '.cx-ov{position:absolute;inset:0;pointer-events:none}.cx-mk{position:absolute;top:0;bottom:0;width:0;border-left:3px solid var(--btc)}' +
    '.cx-tick{position:absolute;bottom:0;height:14px;width:0;border-left:2px dotted var(--muted)}' +
    '.cx-scale{position:relative;height:18px;font:600 11.5px var(--f-mono);color:var(--btc)}.cx-scale i{position:absolute;top:2px;font-style:normal;white-space:nowrap;transform:translateX(-50%)}' +
    '.cx-read{font-size:14px;max-width:95ch}.cx-read b{font-family:var(--f-mono);font-weight:600}' +
    'table.cx-heat{border-collapse:collapse;font-size:12.5px;width:100%}table.cx-heat th,table.cx-heat td{padding:4px 5px;text-align:right;white-space:nowrap;font-family:var(--f-mono)}' +
    'table.cx-heat th{font:600 11.5px var(--f-body);color:var(--muted)}table.cx-heat td:first-child,table.cx-heat th:first-child{text-align:left}' +
    'table.cx-heat td.cx-ph{text-align:left;font-family:var(--f-body)}table.cx-heat td.a{font-style:italic;opacity:.8}table.cx-heat td.now{outline:2px solid var(--btc);outline-offset:-2px}' +
    'table.cx-heat tr.cur td{font-weight:600}table.cx-heat tbody tr.sum td{border-top:1px solid var(--line)}table.cx-heat tr.hl td:first-child{box-shadow:inset 3px 0 var(--btc)}' +
    '.cx-tp{display:flex;flex-direction:column;gap:10px}.cx-tp .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}' +
    '.cx-tp table{border-collapse:collapse;font-size:13px;width:100%}.cx-tp th,.cx-tp td{padding:5px 8px;text-align:left;border-bottom:1px solid var(--line)}.cx-tp td.n{font-family:var(--f-mono)}' +
    '.cx-go{font:600 13px var(--f-body);background:var(--btc);color:var(--panel);border-radius:8px;padding:8px 14px;text-decoration:none;display:inline-block}.cx-go:focus-visible{outline:2px solid var(--ink);outline-offset:2px}' +
    '.cx-agree{font-size:13px;color:var(--muted)}' +
    '#weekLog,#smaConf{display:flex;flex-direction:column;gap:10px;border-top:1px solid var(--line);margin-top:6px;padding-top:10px}#weekLog{gap:6px}#outlookLog{display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--line);padding-top:10px;font-size:14px}#weekLog:empty,#smaConf:empty,#outlookLog:empty{display:none}#outlookLog .hd{font-weight:600}#weekLog .hd,#smaConf .hd{font-weight:600}' +
    '#smaConf .cf{display:flex;flex-direction:column;gap:3px}#smaConf .cf>div:first-child{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}#weekLog summary,#outlookLog summary{cursor:pointer;color:var(--btc);font-size:13px}#weekLog table,#outlookLog table{border-collapse:collapse;font-size:12.5px;margin-top:8px;width:100%}#weekLog th,#weekLog td,#outlookLog details th,#outlookLog details td{padding:5px 8px 5px 0;text-align:left;white-space:nowrap;border-bottom:1px solid var(--line)}#weekLog .sm,#outlookLog .sm,#smaConf .sm{font-size:13px;color:var(--muted)}#smaConf a{color:var(--btc)}';
  document.head.appendChild(st);

  // ---------- places in the page ----------
  var secByTitle = function (t) { var hs = document.querySelectorAll('section > h2'); for (var i = 0; i < hs.length; i++) if (hs[i].textContent.indexOf(t) === 0) return hs[i].parentNode; return null; };
  var phaseSec = document.createElement('section'); phaseSec.id = 'cxPhase';
  var stripEl = document.getElementById('strip');
  if (stripEl && stripEl.parentNode) stripEl.parentNode.insertBefore(phaseSec, stripEl.nextSibling);
  var heatSec = document.createElement('section'); heatSec.id = 'cxHeat';
  var cal = secByTitle('The four-year calendar');
  if (cal && cal.parentNode) cal.parentNode.insertBefore(heatSec, cal.nextSibling);
  var tpBox = document.createElement('div'); tpBox.id = 'cxTP'; tpBox.className = 'panel cx-tp';
  var tfSec = secByTitle('Right now');
  if (tfSec) tfSec.appendChild(tpBox);

  var SNAP = null, X = null;
  var j = function (f) { return fetch(f, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(f + ' HTTP ' + r.status); return r.json(); }); };
  Promise.all([j('snapshot.json').catch(function () { return null; }), j('extras.json')]).then(function (r) { SNAP = r[0]; X = r[1]; draw(); })
    .catch(function () { phaseSec.innerHTML = '<p class="muted">Cycle extras could not load.</p>'; });

  // ---------- 1. phase marker ----------
  function docFor(k) { var A = { btc: 'cycle', eth: 'cycle_eth', sol: 'cycle_sol', bnb: 'cycle_bnb', xrp: 'cycle_xrp' }; return SNAP && SNAP.docs && SNAP.docs['snap/' + A[k]]; }
  function drawPhase(k, C) {
    var now = new Date(), y = now.getUTCFullYear(), s = slotOf(y), y0 = y - s;          // y0 = this cycle's bear year
    var start = Date.UTC(y0, 0, 1), end = Date.UTC(y0 + 4, 0, 1), frac = (now - start) / (end - start);
    var yStart = Date.UTC(y, 0, 1), yEnd = Date.UTC(y + 1, 0, 1), yFrac = (now - yStart) / (yEnd - yStart);
    var pos = function (d) { return Math.max(0, Math.min(1, (d - start) / (end - start))) * 100; };
    var seg = SLOTS.map(function (sl, i) {
      return '<div class="' + (i === s ? 'on' : '') + '"><b>' + (y0 + i) + '</b><b>' + sl[0].replace(' year', '') + '</b><span>' + ['“bottom”', '', '“rally” · halving ~' + fdate(D(NEXT_HALVING)).replace(/^\d+ /, ''), ''][i] + '</span></div>';
    }).join('');
    var fx = (frac * 100).toFixed(2), lx = Math.max(6, Math.min(94, frac * 100)).toFixed(2);
    var mk = '<div class="cx-ov"><div class="cx-mk" style="left:' + fx + '%"></div><div class="cx-tick" style="left:' + pos(D(NEXT_HALVING)).toFixed(2) + '%" title="Next halving (estimate)"></div></div>';
    var doc = docFor(k), sym = C.sym, facts = [];
    var nextStart = new Date(Date.UTC(y + 1, 0, 1)), dLeft = Math.ceil((nextStart - now) / DAY), dHalv = Math.round((D(NEXT_HALVING) - now) / DAY);
    facts.push(['Cycle year', SLOTS[s][0].replace(' year', ''), Math.round(yFrac * 100) + '% through ' + y]);
    facts.push(['Next slot', SLOTS[(s + 1) % 4][0].replace(' year', ''), 'starts 1 Jan ' + (y + 1) + ' · in ' + dLeft + ' days']);
    facts.push(['Four-year cycle', Math.round(frac * 100) + '%', y0 + '–' + (y0 + 3) + ' cycle done']);
    facts.push(['Next halving', '~' + fdate(D(NEXT_HALVING)).replace(/^\d+ /, ''), 'in about ' + Math.round(dHalv / 30.44) + ' months (estimate)']);
    var read = '';
    if (doc && doc.ATH && doc.LOW && doc.price) {
      var topD = D(doc.ATH.d), lowD = D(doc.LOW.d);
      facts.push([sym + ' from top', pct((doc.price / doc.ATH.p - 1) * 100), Math.round((now - topD) / DAY) + ' days since ' + fdate(topD)]);
      facts.push([sym + ' from cycle low', pct((doc.price / doc.LOW.p - 1) * 100), Math.round((now - lowD) / DAY) + ' days since ' + fdate(lowD)]);
    }
    // this month and the next three months in past years of the same slot
    var M = {}; C.months.forEach(function (m) { M[m[0] * 12 + m[1] - 1] = m; });
    var mNow = now.getUTCMonth(), same = [];
    for (var yy = y - 4; yy >= 2011; yy -= 4) { var e = M[yy * 12 + mNow]; if (e) same.push(e); }
    var cur = M[y * 12 + mNow];
    if (same.length) {
      var avg = same.reduce(function (a, e) { return a + e[2]; }, 0) / same.length;
      read += '<p class="cx-read"><b>' + MON[mNow] + '</b> in past ' + SLOTS[s][0].toLowerCase() + 's: ' + same.slice().reverse().map(function (e) { return e[0] + ' <span class="' + (e[2] >= 0 ? 'up' : 'dn') + '">' + pct(e[2]) + (e[3] ? '~' : '') + '</span>'; }).join(', ') +
        ' (average ' + pct(avg) + ')' + (cur ? '. This ' + MON[mNow] + ' so far: <span class="' + (cur[2] >= 0 ? 'up' : 'dn') + '">' + pct(cur[2]) + '</span>' : '') + '.</p>';
    }
    var nxt = [];
    for (var yb = y - 4; yb >= 2011; yb -= 4) {
      var g = 1, ok = true, lab = [];
      for (var i = 1; i <= 3; i++) { var kk = yb * 12 + mNow + i, ee = M[kk]; if (!ee) { ok = false; break; } g *= 1 + ee[2] / 100; lab.push(ee); }
      if (ok) nxt.push([yb, (g - 1) * 100, lab.some(function (e) { return e[3]; })]);
    }
    if (nxt.length) {
      var span = MON[(mNow + 1) % 12] + '–' + MON[(mNow + 3) % 12], up = nxt.filter(function (n) { return n[1] > 0; }).length;
      read += '<p class="cx-read">The next three months (<b>' + span + '</b>) after past ' + SLOTS[s][0].toLowerCase() + 's: ' + nxt.slice().reverse().map(function (n) { return n[0] + ' <span class="' + (n[1] >= 0 ? 'up' : 'dn') + '">' + pct(n[1]) + (n[2] ? '~' : '') + '</span>'; }).join(', ') +
        ' (' + up + ' of ' + nxt.length + ' up).</p>';
    }
    phaseSec.innerHTML = '<h2>Where we are in the four-year cycle</h2>' +
      '<p class="muted">Bitcoin\'s halving clock, in the same slots as the four-year calendar below (some trackers call them bottom, recovery, rally and top years). Other coins follow the same clock.</p>' +
      '<div role="img" aria-label="Today is ' + Math.round(frac * 100) + '% through the ' + y0 + '–' + (y0 + 3) + ' cycle, in the ' + SLOTS[s][0] + '"><div class="cx-wrap"><div class="cx-bar">' + seg + '</div>' + mk + '</div><div class="cx-scale"><i style="left:' + lx + '%">▲ today</i></div></div>' +
      '<div class="strip">' + facts.map(function (f) { return '<div class="stat"><span class="k">' + esc(f[0]) + '</span><span class="v">' + esc(f[1]) + '</span><span class="s">' + esc(f[2]) + '</span></div>'; }).join('') + '</div>' +
      read + '<div class="notes"><p>Same-slot years are 4 years apart. ~ marks a month made from weekly closes (before daily data starts in ' + esc(C.first_exact) + '). A pattern from 2–3 past cycles is a lean, not a rule.</p></div>';
  }

  // ---------- 2. heatmap ----------
  function drawHeat(k, C) {
    var now = new Date(), yNow = now.getUTCFullYear(), mNow = now.getUTCMonth() + 1, sNow = slotOf(yNow);
    var byY = {}; C.months.forEach(function (m) { (byY[m[0]] = byY[m[0]] || {})[m[1]] = m; });
    var years = Object.keys(byY).map(Number).sort();
    var bg = function (v) { if (v == null) return ''; var a = Math.min(60, 8 + Math.abs(v) * 1.4); return ' style="background:color-mix(in srgb,var(' + (v >= 0 ? '--good' : '--bad') + ') ' + a.toFixed(0) + '%,transparent)"'; };
    var cell = function (e, isNow) { return e ? '<td class="' + (e[3] ? 'a' : '') + (isNow ? ' now' : '') + '"' + bg(e[2]) + ' title="' + MON[e[1] - 1] + ' ' + e[0] + ': ' + pct(e[2], 1) + (e[3] ? ' (from weekly closes)' : '') + '">' + pct(e[2]) + '</td>' : '<td class="muted">·</td>'; };
    var rows = years.map(function (y) {
      var r = byY[y], s = slotOf(y), g = 1, n = 0, a = false;
      for (var m = 1; m <= 12; m++) if (r[m]) { g *= 1 + r[m][2] / 100; n++; a = a || !!r[m][3]; }
      var full = n === 12 || y === yNow;
      return '<tr class="' + (y === yNow ? 'cur' : '') + (s === sNow || s === (sNow + 1) % 4 ? ' hl' : '') + '"><td>' + y + '</td><td class="cx-ph"><span class="pill ' + SLOT_CLS[s] + '">' + SLOTS[s][0].replace(' year', '') + '</span></td>' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) { return cell(r[m], y === yNow && m === mNow); }).join('') +
        (full ? '<td class="' + (a ? 'a' : '') + '"' + bg((g - 1) * 100 / 4) + '>' + pct((g - 1) * 100) + (y === yNow ? ' <span class="muted">YTD</span>' : '') + '</td>' : '<td class="muted">part</td>') + '</tr>';
    }).join('');
    var stat = function (label, pick, kind) {
      return '<tr class="sum"><td colspan="2">' + label + '</td>' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) {
        var v = years.filter(pick).map(function (y) { return byY[y][m]; }).filter(function (e) { return e && !(e[0] === yNow && e[1] === mNow); }).map(function (e) { return e[2]; });
        if (!v.length) return '<td class="muted">·</td>';
        if (kind === 'up') { var u = v.filter(function (x) { return x > 0; }).length; return '<td>' + Math.round(u / v.length * 100) + '%</td>'; }
        if (kind === 'med') { var sv = v.slice().sort(function (a, b) { return a - b; }), h = sv.length >> 1; var md = sv.length % 2 ? sv[h] : (sv[h - 1] + sv[h]) / 2; return '<td' + bg(md) + '>' + pct(md) + '</td>'; }
        var av = v.reduce(function (a, b) { return a + b; }, 0) / v.length; return '<td' + bg(av) + ' title="' + v.length + ' years">' + pct(av) + '</td>';
      }).join('') + '<td></td></tr>';
    };
    var sums = SLOTS.map(function (sl, i) { return stat(sl[0] + ' average', function (y) { return slotOf(y) === i; }); }).join('') +
      stat('All years average', function () { return true; }) + stat('All years median', function () { return true; }, 'med') + stat('Months up', function () { return true; }, 'up');
    heatSec.innerHTML = '<h2>Month by month, by cycle year</h2>' +
      '<p class="muted">' + esc(C.sym) + ' monthly returns, each year tagged with its slot in the four-year cycle. Rows marked on the left are this year\'s slot (' + SLOTS[sNow][0].toLowerCase() + ') and the next one (' + SLOTS[(sNow + 1) % 4][0].toLowerCase() + '). The outlined cell is this month so far (to ' + fdate(D(C.month_through)) + '); averages leave it out.</p>' +
      '<div class="tablebox panel" style="padding:6px 8px"><table class="cx-heat"><thead><tr><th>Year</th><th>Slot</th>' + MON.map(function (m, i) { return '<th' + (i + 1 === mNow ? ' style="color:var(--btc)"' : '') + '>' + m + '</th>'; }).join('') + '<th>Year</th></tr></thead><tbody>' + rows + sums + '</tbody></table></div>' +
      '<div class="notes"><p>Close-to-close monthly returns from the same closed candles as the rest of the page' + (k === 'btc' ? ' (Coinbase BTCUSD days from Dec 2014, Binance from Aug 2017)' : k === 'xrp' ? ' (Bitstamp XRPUSD days before Binance)' : '') + '. Italic cells marked by a lighter shade come from weekly closes inside the page and are approximate. Slot averages rest on 2–4 years each.</p></div>';
  }

  // ---------- 3. BTC dashboard Trade plan read ----------
  function pageRead() {
    var out = {}; document.querySelectorAll('#tf .tfc').forEach(function (c) { var h = c.querySelector('h3'), p = c.querySelector('.pill'); if (h && p) out[h.textContent.trim()] = p.textContent.trim(); });
    return out;
  }
  var dir = function (s) { return /bull/i.test(s) || s === 'Up' ? 1 : /bear/i.test(s) || s === 'Down' ? -1 : 0; };
  function drawTP(k, C) {
    var T = C.trade_plan; if (!T) { tpBox.innerHTML = ''; return; }
    var trendPill = function (t) { return '<span class="pill ' + (t === 'Up' ? 'good' : t === 'Down' ? 'bad' : 'warn') + '">' + t + '</span>'; };
    var arrow = function (v, e) { return e == null ? '–' : px(e) + ' ' + (v > e ? '▲' : '▼'); };
    var rows = T.mtf.slice().reverse().map(function (m) {
      return '<tr><td><b>' + m.tf + '</b></td><td>' + trendPill(m.trend) + '</td><td class="n">' + arrow(T.spot, m.ema20) + '</td><td class="n">' + arrow(T.spot, m.ema50) + '</td><td class="n">' + arrow(T.spot, m.ema200) + '</td><td class="n">' + (m.rsi == null ? '–' : m.rsi.toFixed(0)) + '</td><td>' + esc(m.macd_state) + '</td></tr>';
    }).join('');
    var mine = pageRead(), agree = [], differ = [];
    T.mtf.forEach(function (m) { var p = mine[m.tf]; if (!p) return; (dir(p) === dir(m.trend) ? agree : differ).push(m.tf + ' (here: ' + p.toLowerCase() + ', trade plan: ' + m.trend.toLowerCase() + ')'); });
    var biasCls = T.bias === 'Bullish' ? 'good' : T.bias === 'Bearish' ? 'bad' : 'warn';
    var link = T.link
      ? '<a class="cx-go" href="/btc-eth/#plan" data-asset="' + T.link + '">Open ' + T.link + ' trade plan →</a>'
      : '<span class="muted">' + esc(C.sym) + ' is not on the BTC &amp; ETH dashboard; this read uses its formulas on ' + esc(C.sym) + '.</span>';
    tpBox.innerHTML = '<div class="row"><h3>BTC dashboard read · Trade plan (4H · 1D · 1W)</h3><span>Bias <span class="pill ' + biasCls + '">' + esc(T.bias) + '</span> <span class="muted" style="font-family:var(--f-mono);font-size:12px">score ' + (T.bias_score > 0 ? '+' : T.bias_score < 0 ? '−' : '') + Math.abs(T.bias_score) + ' of ±4</span></span></div>' +
      '<div class="tablebox"><table><thead><tr><th>TF</th><th>Trend</th><th>EMA 20</th><th>EMA 50</th><th>EMA 200</th><th>RSI</th><th>MACD</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="cx-agree">' + (agree.length && !differ.length ? 'Both reads agree on every timeframe.' : (agree.length ? 'Agree: ' + agree.map(function (a) { return a.split(' (')[0]; }).join(', ') + '. ' : '') + (differ.length ? 'Differ: ' + differ.join('; ') + '. The cards above use their own EMAs (1W EMA 21 / SMA 50, 1D and 4H EMA 50 / 200) and an RSI tilt; the trade plan counts price against EMA 20, 50 and 200.' : '')) +
      ' Price ' + px(T.spot) + ', last closed 4H candle ' + esc(T.at.replace('T', ' ').replace('Z', ' UTC')) + '. Bias = price vs 1D EMA 50 and 200, 1W EMA 20, and the 1D MACD (±1 each).</p>' +
      '<div class="row">' + link + '</div>';
    var a = tpBox.querySelector('a.cx-go');
    if (a) a.addEventListener('click', function () { try { localStorage.setItem('bd_asset', a.dataset.asset); } catch (e) { /* storage unavailable */ } });
  }

  // ---------- 4. weekly SMA cross check: this page's paths vs SMA Status ----------
  var SMA = null, SMA_ERR = false;
  var wkDay = function (ms) { return new Date(ms).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };   // a week closes Monday 00:00 UTC (11am Sydney in summer)
  var usd = function (v) { return v >= 10000 ? '$' + (v / 1000).toFixed(1) + 'k' : v >= 1000 ? '$' + Math.round(v).toLocaleString('en-US') : '$' + v.toFixed(v >= 10 ? 0 : 2); };
  function crossVerdict(paths, w) {
    var end = (w.by[w.by.length - 1].t * 1000) + DAY, p = w.p_cross, most = paths.length / 2;     // SMA Status dates a week by its Sunday
    var by = function (lim) { return paths.filter(function (x) { return x.t != null && x.t <= lim; }).length > most; };
    var inView = by(end), near = by(end + 7 * DAY);
    if (p >= 60 && near) return 'yes';
    if (p >= 30 && near) return 'building';
    if (p < 30 && !near) return 'notyet';
    if (p < 30 && !inView) return 'edge';                                                          // the paths cross one week past SMA Status's 4-week view
    return 'differ';
  }
  function crossRow(key, P, a) {
    var w = a && a.cw && a.cw[key], g = a && a.gx && a.gx[key], bull = P.next > 0, kind = bull ? 'golden cross' : 'death cross';
    if (w && w.next !== P.next) w = null;                                                          // built from different weeks: the pair has just crossed on one side
    var hit = P.paths.filter(function (x) { return x.t != null; }).sort(function (x, y) { return x.t - y.t; });
    var main = P.paths.filter(function (x) { return x.k === window.cxCross.pk; })[0] || P.paths[0];
    var v = w ? crossVerdict(P.paths, w) : null, dirCls = bull ? 'good' : 'bad';
    var pill = v === 'yes' ? [dirCls, 'Confluence'] : v === 'building' ? ['warn', 'Building'] : v === 'differ' ? ['warn', 'They differ'] : v === 'edge' ? ['warn', 'Watch'] : v === 'notyet' ? ['', 'Both say not yet'] : ['', 'Cycle paths only'];
    var cyc = main.t != null ? 'on the ' + esc(main.name) + ' path, week closing <b>' + wkDay(main.t) + '</b>' : 'no cross on the ' + esc(main.name) + ' path in the next 18 months';
    if (hit.length && P.paths.length > 1) {
      var same = hit[0].t === hit[hit.length - 1].t;
      cyc += hit.length === P.paths.length && same ? ' (' + (hit.length === 2 ? 'both' : 'all ' + hit.length) + ' paths agree)' : ' (' + (hit.length === P.paths.length ? (hit.length === 2 ? 'both' : 'all ' + hit.length) : hit.length + ' of ' + P.paths.length) + ' paths cross, ' + (same ? wkDay(hit[0].t) : wkDay(hit[0].t) + ' to ' + wkDay(hit[hit.length - 1].t)) + ')';
    }
    var sm = '';
    if (w) {
      var last = w.by[w.by.length - 1], e = w.p_cross >= 30 && w.likely_t ? w.by.filter(function (b) { return b.t === w.likely_t; })[0] : null;
      if (!e) e = w.by.slice().sort(function (x, y) { return bull ? x.trig - y.trig : y.trig - x.trig; })[0];   // the easiest week
      sm = '<b>' + (w.p_cross < 1 ? 'under 1%' : w.p_cross > 99 ? 'over 99%' : w.p_cross + '%') + '</b> chance by the week closing ' + wkDay(last.t * 1000 + DAY) +
        (w.p_cross >= 30 && w.likely_t ? ', most likely the week closing <b>' + wkDay(w.likely_t * 1000 + DAY) + '</b>' + (w.price ? ' at about <b>' + usd(w.price.p50) + '</b>' : '') : '') +
        (e && e.trig > 0 && w.p_cross >= 1 ? '. It needs weekly closes held ' + (bull ? 'above' : 'below') + ' <b>' + usd(e.trig) + '</b> through ' + wkDay(e.t * 1000 + DAY) : '') + '.';
    }
    var ex = [];
    if (main.past != null && main.past <= 45 && main.wk != null)   // later than that is the next bear's cross, not the recovery's
       ex.push(esc(main.name) + ' made this cross ' + main.past + ' weeks after its low; this path makes it at week ' + main.wk);
    if (g && g.cross && Date.now() / 1000 - g.cross.t < 84 * 86400 && g.cross.dir === -P.next) ex.push('the last ' + (g.cross.dir > 0 ? 'golden' : 'death') + ' cross printed only at the week closing ' + wkDay(g.cross.t * 1000 + DAY) + (v === 'yes' || v === 'building' ? ', so this would undo it' : ''));
    return '<div class="cf" data-v="' + (v || 'cycle') + '"><div><b>' + (key === 'Wf' ? '20W/50W ' : '50W/200W ') + kind + '</b><span class="pill ' + pill[0] + '">' + pill[1] + '</span></div>' +
      '<span>Cycle: ' + cyc + '.</span>' + (sm ? '<span>SMA Status: ' + sm + '</span>' : '') +
      (ex.length ? '<span class="sm">' + ex.join('; ').replace(/^t/, 'T') + '.</span>' : '') + '</div>';
  }
  function drawCross() {
    var box = document.getElementById('smaConf'), C = window.cxCross; if (!box || !C) return;
    var a = SMA && SMA.assets.filter(function (x) { return x.id.toLowerCase() === C.coin; })[0];
    var first = function (P) { var t = P.paths.map(function (x) { return x.t || Infinity; }); return Math.min.apply(null, t); };
    var keys = Object.keys(C.pairs).sort(function (x, y) { return first(C.pairs[x]) - first(C.pairs[y]); });   // the cross due first on top
    box.innerHTML = '<span class="hd">Weekly SMA crosses: this cycle page vs SMA Status</span>' +
      keys.map(function (k) { return crossRow(k, C.pairs[k], a); }).join('') +
      '<span class="sm">' + (SMA_ERR ? 'SMA Status could not load, so only the cycle side is shown. ' : '') +
      'Cycle dates run each path’s weekly closes through the real SMAs, so they can differ from a calendar count. Tested 3 weeks after 6 past lows (BTC, ETH, BNB, XRP): the path date was closer than the calendar in 5 of 6, but still about 10 weeks out. SMA Status looks 4 weeks ahead. Both use the same candles, so agreement firms up the date of a cross, not where price goes after it. <a href="/sma-status/#crosses">Open golden / death crosses →</a></span>';
  }
  // ---------- 5. how the past weekly calls went ----------
  var CALLS = null;
  var span = function (w) { var a = D(w), b = new Date(a.getTime() + 6 * DAY), o = { day: 'numeric', month: 'short', timeZone: 'UTC' }; return a.toLocaleDateString('en-AU', o) + ' – ' + b.toLocaleDateString('en-AU', o); };
  var median = function (v) { v = v.slice().sort(function (a, b) { return a - b; }); var h = v.length >> 1; return v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2; };
  function drawCalls() {
    var box = document.getElementById('weekLog'), W = window.cxWeek; if (!box || !W || !CALLS) return;
    var L = CALLS.coins[W.coin] || [], done = L.filter(function (e) { return e.close != null; }); if (!done.length) { box.innerHTML = ''; return; }
    var miss = function (e, from) { return (e.close / from - 1) * 100; };
    var res = function (e) { return e.close < e.lo ? ['bad', 'below range'] : e.close > e.hi ? ['warn', 'above range'] : ['good', 'in range']; };
    var off = function (v) { return Math.abs(v) < 0.05 ? 'right on the call' : Math.abs(v).toFixed(1) + '% ' + (v < 0 ? 'under' : 'over') + ' the call'; };
    var e = done[done.length - 1], r = res(e), n = done.length, inn = done.filter(function (x) { return res(x)[0] === 'good'; }).length;
    var mCall = median(done.map(function (x) { return Math.abs(miss(x, x.exp)); })), mFlat = median(done.map(function (x) { return Math.abs(miss(x, x.price)); }));
    var under = done.filter(function (x) { return x.close < x.exp; }).length, over = done.filter(function (x) { return x.close > x.exp; }).length;
    var lean = n >= 4 && under >= 0.8 * n ? 'The close came in under the call in ' + under + ' of ' + n + ' weeks, so the call has been leaning too high.' : n >= 4 && over >= 0.8 * n ? 'The close came in over the call in ' + over + ' of ' + n + ' weeks, so the call has been leaning too low.' : '';
    var note = mFlat < mCall ? 'Simply using the price at the time of the call would have been closer (typical miss ' + mFlat.toFixed(1) + '%).' : 'That beats simply using the price at the time of the call (typical miss ' + mFlat.toFixed(1) + '%).';
    var live = L[L.length - 1].close == null ? L[L.length - 1] : null;
    var row = function (x) { var q = x.close == null ? ['', 'open'] : res(x);
      return '<tr><td>' + span(x.w) + '</td><td>' + usd(x.price) + '</td><td>' + usd(x.exp) + '</td><td>' + usd(x.lo) + ' – ' + usd(x.hi) + '</td><td>' + (x.close == null ? '–' : usd(x.close)) + '</td><td>' + (x.close == null ? '–' : pct(miss(x, x.exp), 1)) + '</td><td>' + (x.h ? usd(x.l) + ' – ' + usd(x.h) : '–') + '</td><td><span class="pill ' + q[0] + '">' + q[1] + '</span></td></tr>'; };
    box.innerHTML = '<span class="hd">How the last call went</span>' +
      '<span>' + span(e.w) + ': called ~<b>' + usd(e.exp) + '</b>, likely <b>' + usd(e.lo) + ' – ' + usd(e.hi) + '</b>. Closed <b>' + usd(e.close) + '</b> <span class="pill ' + r[0] + '">' + r[1] + '</span> ' + off(miss(e, e.exp)) + '.' + (e.h ? ' <span class="muted">It traded between ' + usd(e.l) + ' and ' + usd(e.h) + '.</span>' : '') + '</span>' +
      '<span>Record: <b>' + inn + ' of ' + n + '</b> closes in the range, typical miss <b>' + mCall.toFixed(1) + '%</b>. ' + note + (lean ? ' ' + lean : '') + '</span>' +
      (live ? '<span class="muted">This week’s call, saved ' + new Date(live.made).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', timeZone: 'Australia/Sydney' }) + ' Sydney: ~' + usd(live.exp) + ', likely ' + usd(live.lo) + ' – ' + usd(live.hi) + '. It is scored after the week closes.</span>' : '') +
      '<details><summary>All weekly calls (' + L.length + ')</summary><div class="tablebox"><table><thead><tr><th>Week</th><th>Price then</th><th>Call</th><th>Likely range</th><th>Close</th><th>Miss</th><th>Low – high</th><th>Result</th></tr></thead><tbody>' + L.slice().reverse().map(row).join('') + '</tbody></table></div>' +
      '<span class="sm">Each week’s first call is saved and never changed. The line at the top of this box keeps moving with price. Calls up to 21 Dec 2026 were recovered from this page’s saved versions.</span></details>';
  }
  // ---------- 6. how the past month and quarter calls went (under the outlook tables; follows the By quarter / By month switch) ----------
  var OUTL = null;
  var day = function (t) { return new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' }); };
  var pName = function (p) { return p.charAt(5) === 'Q' ? p.slice(5) + ' ' + p.slice(0, 4) : D(p + '-01').toLocaleDateString('en-AU', { month: 'short', year: 'numeric', timeZone: 'UTC' }); };
  var pStart = function (p) { return Date.UTC(+p.slice(0, 4), p.charAt(5) === 'Q' ? (+p.charAt(6) - 1) * 3 : +p.slice(5) - 1, 1); };
  var pEnd = function (p) { var d = new Date(pStart(p)); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + (p.charAt(5) === 'Q' ? 3 : 1), 0); };
  function drawOutlookLog() {
    var box = document.getElementById('outlookLog'), W = window.cxOutlook; if (!box || !W || !OUTL) return;
    var kind = W.mode === 'm' ? 'm' : 'q', unit = kind === 'm' ? 'month' : 'quarter', L = (OUTL.coins[W.coin] || {})[kind] || []; if (!L.length) { box.innerHTML = ''; return; }
    var started = L.filter(function (e) { return e.s; }), done = started.filter(function (e) { return e.close != null; }), next = L.filter(function (e) { return !e.s; })[0];
    var live = started.filter(function (e) { return e.close == null; }).pop();
    var miss = function (e, from) { return (e.close / from - 1) * 100; };
    var band = function (c) { return c.hi / c.lo > 1.001; };   // one past cycle only (SOL) = one path, so there is no range to land in
    var range = function (c) { return band(c) ? usd(c.lo) + ' – ' + usd(c.hi) : 'one path only'; };
    var res = function (e) { return !band(e.s) ? ['', 'no range'] : e.close < e.s.lo ? ['bad', 'below range'] : e.close > e.s.hi ? ['warn', 'above range'] : ['good', 'in range']; };
    var late = function (e) { return e.s.made - pStart(e.p) > 7 * DAY; };
    var off = function (v) { return Math.abs(v) < 0.05 ? 'right on the call' : Math.abs(v).toFixed(1) + '% ' + (v < 0 ? 'under' : 'over') + ' the call'; };
    var h = '<span class="hd">How the last ' + unit + ' call went</span>';
    if (done.length) {
      var e = done[done.length - 1], q = res(e), n = done.length, wide = done.filter(function (x) { return band(x.s); }), inn = wide.filter(function (x) { return res(x)[0] === 'good'; }).length;
      var mCall = median(done.map(function (x) { return Math.abs(miss(x, x.s.exp)); })), mFlat = median(done.map(function (x) { return Math.abs(miss(x, x.s.price)); }));
      h += '<span>' + pName(e.p) + ': called <b>' + usd(e.s.exp) + '</b> on ' + day(e.s.made) + (late(e) ? ' (part-way through the ' + unit + ')' : '') + (band(e.s) ? ', past cycles <b>' + range(e.s) + '</b>' : '') + '. Closed <b>' + usd(e.close) + '</b> <span class="pill ' + q[0] + '">' + q[1] + '</span> ' + off(miss(e, e.s.exp)) + '. <span class="muted">It traded between ' + usd(e.l) + ' and ' + usd(e.h) + '.</span></span>' +
        '<span>Record: ' + (wide.length ? '<b>' + inn + ' of ' + wide.length + '</b> closes in the range, ' : '') + (n > 1 ? 'typical ' : '') + 'miss <b>' + mCall.toFixed(1) + '%</b>. Simply using the price at the time of the call: ' + mFlat.toFixed(1) + '%.' + (n < 4 ? ' <span class="muted">Only ' + n + ' ' + unit + (n > 1 ? 's' : '') + ' scored so far, too few to judge.</span>' : '') + '</span>';
    } else h += '<span class="muted">No ' + unit + ' has finished since the calls were first saved (16 Nov 2026).' + (live ? '' : ' The first result shows here after one closes.') + '</span>';
    if (live) h += '<span>' + pName(live.p) + ' is still open. Call saved ' + day(live.s.made) + (late(live) ? ' (part-way through the ' + unit + ')' : '') + ': <b>' + usd(live.s.exp) + '</b>' + (band(live.s) ? ', past cycles ' + range(live.s) : '') + '. Price now is <b>' + usd(W.price) + '</b>, ' + off((W.price / live.s.exp - 1) * 100) + '. <span class="muted">Scored after the ' + day(pEnd(live.p)) + ' close (UTC).</span></span>';
    var row = function (x) { var c = x.s || x.a, r = x.close != null ? res(x) : ['', x.s ? 'open' : 'next'];
      return '<tr><td>' + pName(x.p) + '</td><td>' + (x.a ? usd(x.a.exp) + ' <span class="muted">' + day(x.a.made) + '</span>' : '–') + '</td><td>' + (x.s ? usd(x.s.exp) + ' <span class="muted">' + day(x.s.made) + '</span>' : '–') + '</td><td>' + range(c) + '</td><td>' + (x.close == null ? '–' : usd(x.close)) + '</td><td>' + (x.close == null ? '–' : pct(miss(x, c.exp), 1)) + '</td>' +
        (kind === 'q' ? '<td>' + (x.s && late(x) ? '–' : usd(c.top)) + '</td>' : '') + '<td>' + (x.h ? usd(x.l) + ' – ' + usd(x.h) : '–') + '</td><td><span class="pill ' + r[0] + '">' + r[1] + '</span></td></tr>'; };
    var show = started.concat(next ? [next] : []).reverse();
    box.innerHTML = h + '<details><summary>All ' + unit + ' calls so far</summary><div class="tablebox"><table><thead><tr><th>' + (kind === 'm' ? 'Month' : 'Quarter') + '</th><th>First call ahead</th><th>Call at start</th><th>Past-cycle range</th><th>Close</th><th>Miss</th>' + (kind === 'q' ? '<th>Expected high</th>' : '') + '<th>Low – high</th><th>Result</th></tr></thead><tbody>' + show.map(row).join('') + '</tbody></table></div>' +
      '<span class="sm">Two calls are saved for each ' + unit + ' and never changed: the first one ever made for it, and the first one made after it begins, which is the one scored. The table above keeps moving with price. The first call for every ' + unit + ' through ' + pName(L[L.length - 1].p) + ' is already saved. Calls up to 22 Dec 2026 were recovered from this page’s saved versions, which start on 16 Nov 2026.</span></details>';
  }
  j('outlook_calls.json').then(function (d) { OUTL = d; drawOutlookLog(); }).catch(function () { /* no log yet: the table stands alone */ });
  document.addEventListener('cx:outlook', function () { try { drawOutlookLog(); } catch (e) { /* layout only */ } });
  j('week_calls.json').then(function (d) { CALLS = d; drawCalls(); }).catch(function () { /* no log yet: the box keeps its other lines */ });
  document.addEventListener('cx:week', function () { try { drawCalls(); } catch (e) { /* layout only */ } try { drawCross(); } catch (e) { /* the box keeps its other lines */ } });
  fetch('/sma-status/data.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) { SMA = d; }).catch(function () { SMA_ERR = true; }).then(function () { try { drawCross(); } catch (e) { /* layout only */ } });
  try { drawCross(); } catch (e) { /* layout only */ }

  // ---------- draw for the coin on screen; again when the coin changes ----------
  var drawn = null;
  function draw() {
    if (!X) return;
    var k = coinKey(), C = X.coins && X.coins[k];
    if (!C) { phaseSec.innerHTML = ''; heatSec.innerHTML = ''; tpBox.innerHTML = ''; drawn = k; return; }
    try { drawPhase(k, C); } catch (e) { phaseSec.innerHTML = ''; }
    try { drawHeat(k, C); } catch (e) { heatSec.innerHTML = ''; }
    try { drawTP(k, C); } catch (e) { tpBox.innerHTML = ''; }
    drawn = k;
  }
  var seg = document.getElementById('segAsset');
  if (seg && window.MutationObserver) new MutationObserver(function () { if (coinKey() !== drawn) draw(); }).observe(seg, { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] });
  var tf = document.getElementById('tf');                 // the page redraws its own 1W/1D/4H cards after loading; refresh the comparison
  if (tf && window.MutationObserver) new MutationObserver(function () { if (X) { var C = X.coins[coinKey()]; if (C) try { drawTP(coinKey(), C); } catch (e) { /* layout only */ } } }).observe(tf, { childList: true });
})();

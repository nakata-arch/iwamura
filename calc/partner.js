/* 計算：切り口「外注・協力会社」（No.5, 11, 17, 23, 29, 35, 41, 47, 53, 59, 65, 71）
   どの関数も (P, period) を受け取り、結果のオブジェクトを返す。見せ方はここに書かない。 */
(function (IW) {
  'use strict';
  const U = IW.util, K = IW.K;
  const C = IW.calc = IW.calc || {};

  // ---------- この切り口の共通の道具 ----------
  const ordersIn = (P, p) => P.ord.filter(o => U.inP(p, o.day) && o.timed);
  const linesIn = (P, p) => { const s = new Set(ordersIn(P, p).map(o => o.no)); return P.pos.filter(l => s.has(l.order)) };
  const outLines = ls => ls.filter(l => l.kind === '外注');
  const amt = ls => U.sum(ls, l => l.amount), qty = ls => U.sum(ls, l => l.qty);
  const workOf = (P, name) => { const p = P.data.partners.find(x => x.name === name); return p ? p.work : '' };
  // 作業内容×商品分類ごとの平均の単価（金額÷数量）
  const baseUnits = ls => { const m = new Map(); U.group(ls, l => l.work + '|' + l.cat).forEach((a, k) => m.set(k, amt(a) / (qty(a) || 1))); return m };
  // 単価の指数：同じ作業・同じ商品分類の平均を1とした、その協力会社の単価の水準
  const priceIndex = (ls, base) => { const den = U.sum(ls, l => l.qty * (base.get(l.work + '|' + l.cat) || 0)); return den ? amt(ls) / den : NaN };
  const delayOf = l => l.deliveredDay != null ? l.deliveredDay - l.promisedDay : null;
  const keyRank = (label, rows, f, desc) => { const rk = U.rankBy(rows, f, desc); return { type: 'rank', label, items: rows.map(x => ({ n: x.n, v: f(x), rank: rk(x) })) } };
  const finite = v => typeof v === 'number' && isFinite(v);

  // No.5 外への支払いは、協力会社ごとに何%か
  C[5] = function (P, period) {
    const ls = linesIn(P, period), total = amt(ls);
    const rows = [...U.group(ls, l => l.partner)].map(([n, a]) => ({ n, work: a[0].work, kind: a[0].kind, cnt: a.length, amount: amt(a), share: total ? amt(a) / total : 0 })).sort((a, b) => b.amount - a.amount);
    const kinds = [...U.group(ls, l => l.kind)].map(([n, a]) => ({ n, amount: amt(a), share: total ? amt(a) / total : 0 })).sort((a, b) => b.amount - a.amount);
    const works = [...U.group(ls, l => l.work)].map(([n, a]) => ({ n, amount: amt(a), share: total ? amt(a) / total : 0, partners: new Set(a.map(l => l.partner)).size })).sort((a, b) => b.amount - a.amount);
    const top3 = U.sum(rows.slice(0, 3), r => r.share);
    const outW = works.filter(w => ls.some(l => l.work === w.n && l.kind === '外注'));
    const sample = ordersIn(P, period).find(o => /タイベック/.test(o.cat)) || ordersIn(P, period)[0];
    return { n: ls.length, nOrd: ordersIn(P, period).length, total, rows, kinds, works, outW, top3, sample, sampleLines: sample ? P.pos.filter(l => l.order === sample.no) : [],
      key: { type: 'rate', label: '外への支払いの構成比', items: rows.map((r, i) => ({ n: r.n, v: r.share, rank: i + 1 })) } };
  };

  // No.11 支払いの大部分を占める協力会社（外注のABC）
  C[11] = function (P, period) {
    const ls = outLines(linesIn(P, period)), total = amt(ls);
    let acc = 0;
    const rows = [...U.group(ls, l => l.partner)].map(([n, a]) => ({ n, work: a[0].work, cnt: a.length, amount: amt(a) })).sort((a, b) => b.amount - a.amount)
      .map(r => { const before = acc; acc += r.amount; return { ...r, share: total ? r.amount / total : 0, cum: total ? acc / total : 0, cls: total && before / total < .8 ? 'A' : total && before / total < .95 ? 'B' : 'C' } });
    const A = rows.filter(r => r.cls === 'A');
    const top3 = rows.slice(0, 3).reduce((s, r) => s + r.share, 0);
    const big = rows[0] ? ls.filter(l => l.partner === rows[0].n).sort((a, b) => b.amount - a.amount)[0] : null;
    return { n: ls.length, total, rows, A, top3, nPartners: rows.length, big, bigOrder: big ? P.ordBy.get(big.order) : null,
      key: keyRank('外注費', rows, r => r.amount, true) };
  };

  // No.17 外注費は、売上の何%か（商品分類ごと）
  C[17] = function (P, period) {
    const os = ordersIn(P, period);
    const rows = [...U.group(os, o => o.cat)].map(([n, a]) => { const s = K.K1_sales(a), x = U.sum(a, o => o.outsrc); const wk = U.group(a.filter(o => o.outWork), o => o.outWork); let w = ''; let wm = -1; wk.forEach((g, k) => { if (g.length > wm) { wm = g.length; w = k } }); return { n, cnt: a.length, sales: s, outsrc: x, ratio: s ? x / s : 0, rate: K.K4_addRate(a), work: w } }).sort((a, b) => b.ratio - a.ratio);
    const all = K.K17_outsource(os);
    const top = rows[0] || null, low = rows[rows.length - 1] || null;
    const sample = top ? os.filter(o => o.cat === top.n).sort((a, b) => b.outsrc / b.sales - a.outsrc / a.sales)[0] : null;
    const sample2 = low ? os.filter(o => o.cat === low.n).sort((a, b) => b.sales - a.sales)[0] : null;
    return { n: os.length, rows, ratioAll: all.ratio, outsrcAll: U.sum(os, o => o.outsrc), salesAll: K.K1_sales(os), top, low, sample, sample2,
      key: { type: 'rate', label: '外注費÷売上', items: rows.map((r, i) => ({ n: r.n, v: r.ratio, rank: i + 1 })) } };
  };

  // No.23 1個あたりの外注単価（作業内容×商品分類）
  C[23] = function (P, period) {
    const ls = outLines(linesIn(P, period));
    const rows = [...U.group(ls, l => l.work + '|' + l.cat)].map(([k, a]) => { const [work, cat] = k.split('|'); return { n: cat + '（' + work + '）', work, cat, cnt: a.length, qty: qty(a), amount: amt(a), unit: qty(a) ? amt(a) / qty(a) : 0, perOrder: amt(a) / a.length } }).sort((a, b) => b.unit - a.unit);
    const works = [...U.group(ls, l => l.work)].map(([n, a]) => ({ n, cnt: a.length, qty: qty(a), amount: amt(a), unit: qty(a) ? amt(a) / qty(a) : 0 })).sort((a, b) => b.unit - a.unit);
    const top = rows[0] || null, bot = rows[rows.length - 1] || null;
    const ex = top ? ls.filter(l => l.work === top.work && l.cat === top.cat).sort((a, b) => b.qty - a.qty)[0] : null;
    const ex2 = bot ? ls.filter(l => l.work === bot.work && l.cat === bot.cat).sort((a, b) => b.qty - a.qty)[0] : null;
    return { n: ls.length, rows, works, top, bot, ex, ex2, unitAll: qty(ls) ? amt(ls) / qty(ls) : 0,
      key: keyRank('1個あたりの外注単価', rows, r => r.unit, true) };
  };

  // 単価の上がり方：前年と同じ作業・同じ商品分類の単価で今年の数量を買った場合と比べる。
  // 前年に実績がない作業（タイベック製品の製袋など）は、期間の前半6か月の単価で後半6か月を比べる（半年比）。
  function riseRows(P, period, keyFn) {
    const prevP = U.prevOf(period);
    const cur = outLines(linesIn(P, period)), prev = outLines(linesIn(P, prevP));
    // 比べる元は、同じ協力会社（作業内容ごとに見るときは同じ作業）の、同じ商品分類の単価
    const kf = l => keyFn(l) + '|' + l.work + '|' + l.cat;
    const unitsBy = ls => { const m = new Map(); U.group(ls, kf).forEach((a, k) => m.set(k, amt(a) / (qty(a) || 1))); return m };
    const base = unitsBy(prev);
    const mid = U.monthStart(U.addMonths(U.endYm(period), -5));
    const h1 = cur.filter(l => l.orderDay < mid), h2 = cur.filter(l => l.orderDay >= mid), baseH = unitsBy(h1);
    const calc = (ls, b) => { const x = ls.filter(l => b.has(kf(l))); const den = U.sum(x, l => l.qty * b.get(kf(l))); return { ratio: den ? amt(x) / den : NaN, amount: amt(x), atBase: den, cnt: x.length } };
    const rows = [...U.group(cur, keyFn)].map(([n, a]) => {
      const y = calc(a, base);
      if (finite(y.ratio)) return { n, work: a[0].work, basis: '前年比', amountAll: amt(a), ...y };
      const hh = calc(h2.filter(l => keyFn(l) === n), baseH);
      return { n, work: a[0].work, basis: '半年比', amountAll: amt(a), ...hh };
    }).filter(r => finite(r.ratio));
    return { cur, prev, base, baseH, h1, h2, rows, prevP, mid, kf };
  }

  // No.29 外注の単価は、前年より上がっていないか
  C[29] = function (P, period) {
    const R = riseRows(P, period, l => l.partner);
    const rows = R.rows.sort((a, b) => b.ratio - a.ratio);
    const W = riseRows(P, period, l => l.work).rows.sort((a, b) => b.ratio - a.ratio);
    const extra = U.sum(rows, r => r.amount - r.atBase);
    const top = rows[0] || null;
    // 1件の例：上がり幅が最も大きい協力会社の、比べる元の単価と今の1件
    let ex = null;
    if (top) {
      const b = top.basis === '前年比' ? R.base : R.baseH, pool = top.basis === '前年比' ? R.cur : R.h2, src = top.basis === '前年比' ? R.prev : R.h1;
      const l = pool.filter(x => x.partner === top.n && b.has(R.kf(x))).sort((a, c) => c.qty - a.qty)[0];
      if (l) { const pl = src.filter(x => R.kf(x) === R.kf(l)); ex = { line: l, baseUnit: b.get(R.kf(l)), baseCnt: pl.length, baseQty: qty(pl), baseAmt: amt(pl), basis: top.basis } }
    }
    const up = rows.filter(r => r.ratio >= 1.05), down = rows.filter(r => r.ratio <= .95);
    return { n: R.cur.length, nPrev: R.prev.length, rows, works: W, extra, top, ex, up, down, prevLabel: R.prevP.label, halfNote: rows.some(r => r.basis === '半年比'),
      key: keyRank('単価の上がり方', rows, r => r.ratio, false) };
  };

  // No.35 協力会社の納期は、約束より何日遅れているか
  C[35] = function (P, period) {
    const ls = outLines(linesIn(P, period)).filter(l => l.deliveredDay != null);
    const rows = [...U.group(ls, l => l.partner)].map(([n, a]) => { const ds = a.map(delayOf); const late = ds.filter(d => d > 0); return { n, work: a[0].work, cnt: a.length, avg: U.avg(ds), lateRate: late.length / a.length, onTime: 1 - late.length / a.length, max: Math.max(0, ...ds), lateDays: U.sum(late) } }).sort((a, b) => b.avg - a.avg || b.lateRate - a.lateRate);
    const allLate = ls.filter(l => delayOf(l) > 0);
    const worst = rows[0] || null, best = [...rows].sort((a, b) => a.avg - b.avg || b.cnt - a.cnt)[0] || null;
    const ex = worst ? ls.filter(l => l.partner === worst.n).sort((a, b) => delayOf(b) - delayOf(a))[0] : null;
    const ex2 = best ? ls.filter(l => l.partner === best.n)[0] : null;
    return { n: ls.length, rows, avgAll: U.avg(ls, delayOf), lateRateAll: ls.length ? allLate.length / ls.length : 0, nLate: allLate.length, worst, best, ex, ex2,
      key: { type: 'rate', label: '約束どおりに届いた割合', items: [...rows].sort((a, b) => b.onTime - a.onTime).map((r, i) => ({ n: r.n, v: r.onTime, rank: i + 1 })) } };
  };

  // No.41 外注の見込み額と、実際の請求額のずれ
  // 仮の前提：見積に入れた外注費＝見込みの外部支払額×標準の外注の割合（タイベック製品47%、ほか33%）。MISの見積に外注の内訳が入れば置き換える。
  const STD_OUT_SHARE = { tyvek: .47, other: .33 };
  C[41] = function (P, period) {
    const os = ordersIn(P, period).filter(o => o.estOut && o.outsrc);
    const estOf = o => o.estOut * (/タイベック/.test(o.cat) ? STD_OUT_SHARE.tyvek : STD_OUT_SHARE.other);
    const rows = [...U.group(os, o => o.outPartner)].map(([n, a]) => { const e = U.sum(a, estOf), x = U.sum(a, o => o.outsrc); return { n, work: a[0].outWork, cnt: a.length, est: e, act: x, ratio: e ? x / e : NaN, diff: x - e } }).filter(r => finite(r.ratio)).sort((a, b) => b.ratio - a.ratio);
    const works = [...U.group(os, o => o.outWork)].map(([n, a]) => { const e = U.sum(a, estOf), x = U.sum(a, o => o.outsrc); return { n, est: e, act: x, ratio: e ? x / e : NaN } }).sort((a, b) => b.ratio - a.ratio);
    const est = U.sum(os, estOf), act = U.sum(os, o => o.outsrc);
    const top = rows[0] || null;
    const ex = top ? os.filter(o => o.outPartner === top.n).sort((a, b) => b.outsrc / estOf(b) - a.outsrc / estOf(a))[0] : null;
    return { n: os.length, rows, works, est, act, ratio: est ? act / est : NaN, over: act - est, top, ex, exEst: ex ? estOf(ex) : 0, exShare: ex ? (/タイベック/.test(ex.cat) ? STD_OUT_SHARE.tyvek : STD_OUT_SHARE.other) : 0, share: STD_OUT_SHARE,
      key: keyRank('実際÷見込み', rows, r => r.ratio, false) };
  };

  // No.47 同じ作業で、協力会社ごとの単価の差
  C[47] = function (P, period) {
    const ls = outLines(linesIn(P, period)), base = baseUnits(ls);
    const rows = [...U.group(ls, l => l.partner)].map(([n, a]) => ({ n, work: a[0].work, cnt: a.length, amount: amt(a), unit: amt(a) / (qty(a) || 1), idx: priceIndex(a, base) })).filter(r => finite(r.idx)).sort((a, b) => a.work.localeCompare(b.work) || a.idx - b.idx);
    const works = [...U.group(rows, r => r.work)].filter(([, a]) => a.length >= 2).map(([n, a]) => { const mx = a.reduce((x, y) => y.idx > x.idx ? y : x), mn = a.reduce((x, y) => y.idx < x.idx ? y : x); return { n, k: a.length, max: mx, min: mn, spread: mx.idx / mn.idx, cnt: U.sum(a, r => r.cnt), amount: U.sum(a, r => r.amount) } }).sort((a, b) => b.spread - a.spread);
    const top = works[0] || null;
    // 1件ずつの例：差が最も大きい作業で、同じ商品分類の高い会社と安い会社
    let exHi = null, exLo = null;
    if (top) {
      const cats = new Set(ls.filter(l => l.partner === top.max.n).map(l => l.cat));
      const cat = [...cats].find(c => ls.some(l => l.partner === top.min.n && l.cat === c));
      if (cat) { exHi = ls.filter(l => l.partner === top.max.n && l.cat === cat).sort((a, b) => b.qty - a.qty)[0]; exLo = ls.filter(l => l.partner === top.min.n && l.cat === cat).sort((a, b) => b.qty - a.qty)[0] }
    }
    // 高い会社の仕事を、同じ作業で最も安い会社の水準で頼んだ場合の差
    let save = 0; works.forEach(w => { rows.filter(r => r.work === w.n).forEach(r => { save += r.amount * (1 - w.min.idx / r.idx) }) });
    return { n: ls.length, rows, works, top, exHi, exLo, save,
      key: keyRank('単価の指数（低いほどよい）', rows, r => r.idx, false) };
  };

  // No.53 外注比率が高く、しかも加工高率が低い商品
  C[53] = function (P, period) {
    const os = ordersIn(P, period);
    const base = [...U.group(os, o => o.cat)].map(([n, a]) => { const s = K.K1_sales(a); return { n, cnt: a.length, sales: s, add: K.K3_add(a), outsrc: U.sum(a, o => o.outsrc), ratio: s ? U.sum(a, o => o.outsrc) / s : 0, rate: K.K4_addRate(a) } });
    const rO = U.rankBy(base, r => r.ratio, true), rR = U.rankBy(base, r => r.rate, false);
    const rows = base.map(r => ({ ...r, rkOut: rO(r), rkLow: rR(r), score: rO(r) + rR(r) })).sort((a, b) => a.score - b.score || b.ratio - a.ratio);
    const mRatio = U.avg(base, r => r.ratio), mRate = K.K4_addRate(os);
    const hit = rows.filter(r => r.ratio > mRatio && r.rate < mRate);
    const top = rows[0] || null, good = [...rows].sort((a, b) => b.score - a.score)[0] || null;
    const sample = top ? os.filter(o => o.cat === top.n).sort((a, b) => b.sales - a.sales)[0] : null;
    const sample2 = good && good !== top ? os.filter(o => o.cat === good.n).sort((a, b) => b.sales - a.sales)[0] : null;
    return { n: os.length, rows, mRatio, mRate, hit, top, good, sample, sample2,
      key: keyRank('外注比率の順位＋加工高率の低さの順位（小さいほど要注意）', rows, r => r.score, false) };
  };

  // No.59 内製に切り替えたら、加工高はいくら増えるか
  // 仮の前提（岩村様と確かめて置き換える）：1個あたりの内製の時間と、内製の1時間あたりの費用（人と機械）、材料の上乗せ
  const INHOUSE = {
    '製袋': { min: .8, unit: '枚' }, '組立・箱詰め': { min: .6, unit: '個' }, '製本': { min: .06, unit: '部' }, '加工（打抜き・貼り・箔）': { min: .1, unit: '枚' } };
  const INHOUSE_RATE = 4000, INHOUSE_MAT = .1;
  C[59] = function (P, period) {
    const os = ordersIn(P, period);
    const sim = a => { const w = a[0].outWork, cfg = INHOUSE[w]; const x = U.sum(a, o => o.outsrc), q = U.sum(a, o => o.q); if (!cfg) return null; const hours = q * cfg.min / 60; const cost = hours * INHOUSE_RATE + x * INHOUSE_MAT; return { work: w, outsrc: x, q, hours, cost, gain: x - cost } };
    const works = [...U.group(os.filter(o => o.outsrc > 0), o => o.outWork)].map(([n, a]) => ({ n, cnt: a.length, unit: (INHOUSE[n] || {}).unit || '個', ...sim(a) })).filter(r => r.work).sort((a, b) => b.gain - a.gain);
    const top = works[0] || null;
    const cats = top ? [...U.group(os.filter(o => o.outWork === top.n), o => o.cat)].map(([n, a]) => { const sAll = os.filter(o => o.cat === n); const s = sim(a); const sales = K.K1_sales(sAll), add = K.K3_add(sAll); return { n, cnt: a.length, sales, add, rate: sales ? add / sales : 0, gain: s.gain, rateAfter: sales ? (add + s.gain) / sales : 0, hours: s.hours } }).sort((a, b) => b.gain - a.gain) : [];
    const ex = top ? os.filter(o => o.outWork === top.n).sort((a, b) => b.outsrc - a.outsrc)[0] : null;
    const exSim = ex ? (() => { const cfg = INHOUSE[ex.outWork]; const h = ex.q * cfg.min / 60; const c = h * INHOUSE_RATE + ex.outsrc * INHOUSE_MAT; return { hours: h, cost: c, gain: ex.outsrc - c } })() : null;
    return { n: os.length, works, top, cats, ex, exSim, cfg: INHOUSE, rateH: INHOUSE_RATE, mat: INHOUSE_MAT, totalGain: U.sum(works, w => Math.max(0, w.gain)),
      key: keyRank('内製で増える加工高（仮）', works, r => r.gain, true) };
  };

  // No.65 来期、外注費はいくらになりそうか
  // 見込み＝直近12か月の外注費×単価の上がり方（No.29 と同じ考え方）。仮に数量は直近12か月と同じとする。受注残の外注は別に示す。
  C[65] = function (P, period) {
    const R = riseRows(P, period, l => l.work);
    const riseBy = new Map(R.rows.map(r => [r.n, r]));
    const blNos = new Set(P.ord.filter(o => o.backlog).map(o => o.no));
    const bl = P.pos.filter(l => l.kind === '外注' && blNos.has(l.order));
    const rows = [...U.group(R.cur, l => l.work)].map(([n, a]) => { const rr = riseBy.get(n); const r = rr ? rr.ratio : 1; const now = amt(a); return { n, cnt: a.length, now, rise: r, basis: rr ? rr.basis : '—', fc: now * r, backlog: amt(bl.filter(l => l.work === n)) } }).sort((a, b) => b.fc - a.fc);
    const now = amt(R.cur), fc = U.sum(rows, r => r.fc), backlog = amt(bl);
    const months = []; for (let k = 11; k >= 0; k--) { const m = U.monthRange(U.addMonths(U.endYm(period), -k)); months.push({ n: m.label.replace(/^.*年/, ''), v: amt(R.cur.filter(l => U.inP(m, l.orderDay))) }) }
    const top = rows[0] || null, upMost = [...rows].sort((a, b) => b.rise - a.rise)[0] || null;
    const ex = upMost ? R.cur.filter(l => l.work === upMost.n).sort((a, b) => b.amount - a.amount)[0] : null;
    const peak = months.reduce((a, b) => b.v > a.v ? b : a, months[0]);
    return { n: R.cur.length, rows, now, fc, monthly: fc / 12, backlog, nBacklog: bl.length, months, peak, top, upMost, ex, growth: now ? fc / now : NaN,
      key: keyRank('来期の外注費の見込み', rows, r => r.fc, true) };
  };

  // No.71 組立・箱詰めの標準の協力先をどこにするか
  C[71] = function (P, period) {
    const WORK = '組立・箱詰め';
    const all = outLines(linesIn(P, period)), ls = all.filter(l => l.work === WORK), base = baseUnits(all);
    const names = P.data.partners.filter(p => p.work === WORK).map(p => p.name);
    const raw = names.map(n => { const a = ls.filter(l => l.partner === n); const d = a.filter(l => l.deliveredDay != null).map(delayOf); return { n, cnt: a.length, amount: amt(a), unit: qty(a) ? amt(a) / qty(a) : NaN, idx: a.length ? priceIndex(a, base) : NaN, delay: d.length ? U.avg(d) : NaN, lateRate: d.length ? d.filter(x => x > 0).length / d.length : NaN } }).filter(r => r.cnt > 0);
    // 3つの点：単価（指数が低いほど高い点）、遅れ（少ないほど高い点）、件数（多いほど高い点）。それぞれ0〜1点
    const sc = (v, arr, low) => { const mn = Math.min(...arr), mx = Math.max(...arr); if (!(mx > mn)) return 1; return low ? (mx - v) / (mx - mn) : (v - mn) / (mx - mn) };
    const rows = raw.map(r => ({ ...r, sPrice: sc(r.idx, raw.map(x => x.idx), true), sDelay: sc(r.delay, raw.map(x => x.delay), true), sCnt: sc(r.cnt, raw.map(x => x.cnt), false) })).map(r => ({ ...r, score: r.sPrice + r.sDelay + r.sCnt })).sort((a, b) => b.score - a.score);
    const best = rows[0] || null;
    const cheapest = [...rows].sort((a, b) => a.idx - b.idx)[0] || null, fastest = [...rows].sort((a, b) => a.delay - b.delay)[0] || null, most = [...rows].sort((a, b) => b.cnt - a.cnt)[0] || null;
    const ex = best ? ls.filter(l => l.partner === best.n).sort((a, b) => b.qty - a.qty)[0] : null;
    const ex2 = most && most !== best ? ls.filter(l => l.partner === most.n).sort((a, b) => b.qty - a.qty)[0] : null;
    // 全部を最もよい協力先に頼んだ場合の、単価の差による支払いの違い
    const save = best ? U.sum(rows, r => r.amount * (1 - best.idx / r.idx)) : 0;
    return { work: WORK, n: ls.length, rows, best, cheapest, fastest, most, ex, ex2, save, base,
      key: keyRank('3つの点の合計', rows, r => r.score, true) };
  };

  IW.partnerUtil = { ordersIn, linesIn, delayOf, INHOUSE, STD_OUT_SHARE };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

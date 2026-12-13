/* 計算：切り口「業種」（No.3, 9, 15, 21, 27, 33, 39, 45, 51, 57, 63, 69）と、掛け合わせ No.74（商品×業種）
   どの関数も (P, period) を受け取り、結果のオブジェクトを返す。見せ方はここに書かない。 */
(function (IW) {
  'use strict';
  const U = IW.util, K = IW.K;
  const C = IW.calc = IW.calc || {};

  const inPeriod = (P, p) => P.ord.filter(o => U.inP(p, o.day) && o.timed);
  const industries = P => P.data.industries && P.data.industries.length ? P.data.industries : [...new Set(P.data.customers.map(c => c.ind))];
  const custsOf = (P, ind) => P.data.customers.filter(c => c.ind === ind).map(c => c.name);
  const fin = v => typeof v === 'number' && isFinite(v);
  const rankItems = (rows, f, desc = true) => { const s = rows.filter(r => fin(f(r))).sort((a, b) => desc ? f(b) - f(a) : f(a) - f(b)); return s.map((r, i) => ({ n: r.n, v: f(r), rank: i + 1 })) };
  // 業種ごとの基本の集計（台帳の社数・取引社数つき）
  function indStats(P, arr) {
    const g = U.group(arr, o => o.ind);
    return industries(P).map(n => {
      const a = g.get(n) || [];
      const sales = K.K1_sales(a), add = K.K3_add(a), min = U.sum(a, o => o.min);
      return { n, a, cnt: a.length, sales, add, out: K.K2_outside(a), min, hours: min / 60, rate: sales ? add / sales : NaN, perH: min ? add / (min / 60) : NaN, ledger: custsOf(P, n).length, custs: new Set(a.map(o => o.cust)).size };
    });
  }
  const strip = rows => rows.map(({ a, ...r }) => r);

  // No.3 どの業種が、加工高の何%を占めるか
  C[3] = function (P, period) {
    const cur = inPeriod(P, period), tot = K.K3_add(cur);
    const rows = strip(indStats(P, cur)).filter(r => r.cnt > 0).map(r => ({ ...r, share: tot ? r.add / tot : NaN })).sort((a, b) => b.add - a.add);
    const top = rows[0] || null, bot = rows[rows.length - 1] || null;
    const top2 = rows.slice(0, 2).reduce((s, r) => s + (r.share || 0), 0);
    const sampleTop = top ? cur.filter(o => o.ind === top.n).sort((a, b) => b.add - a.add)[0] : null;
    const sampleBot = bot && bot !== top ? cur.filter(o => o.ind === bot.n).sort((a, b) => b.add - a.add)[0] : null;
    return { n: cur.length, total: tot, rows, top, bot, top2, sampleTop, sampleBot, key: { type: 'rate', label: '加工高の構成比', items: rankItems(rows, r => r.share) } };
  };

  // No.9 加工高の上位を占める業種（ABCの区分）
  C[9] = function (P, period) {
    const cur = inPeriod(P, period), tot = K.K3_add(cur);
    let acc = 0;
    const rows = strip(indStats(P, cur)).filter(r => r.cnt > 0).sort((a, b) => b.add - a.add).map(r => {
      const before = tot ? acc / tot : 0; acc += r.add; const cum = tot ? acc / tot : NaN;
      return { ...r, share: tot ? r.add / tot : NaN, cum, cls: before < .8 ? 'A' : before < .95 ? 'B' : 'C' };
    });
    const A = rows.filter(r => r.cls === 'A');
    const top3 = rows.slice(0, 3).reduce((s, r) => s + (r.share || 0), 0);
    const aShare = A.reduce((s, r) => s + (r.share || 0), 0);
    const C_ = rows.filter(r => r.cls === 'C');
    return { n: cur.length, total: tot, rows, A, C: C_, top3, aShare, key: { type: 'rank', label: '加工高', items: rankItems(rows, r => r.add) } };
  };

  // No.15 加工高率と再注文率が高い業種
  C[15] = function (P, period) {
    const cur = inPeriod(P, period);
    const rows = indStats(P, cur).filter(r => r.cnt > 0).map(r => ({ ...r, repeat: K.K10_repeat(r.a) }));
    const rr = U.rankBy(rows, r => r.rate), rp = U.rankBy(rows, r => r.repeat);
    rows.forEach(r => { r.rRate = rr(r); r.rRep = rp(r); r.score = r.rRate + r.rRep });
    const out = strip(rows).sort((a, b) => a.score - b.score || b.rate - a.rate);
    const best = out[0] || null;
    const byRate = [...out].sort((a, b) => b.rate - a.rate), byRep = [...out].sort((a, b) => b.repeat - a.repeat);
    const all = { rate: K.K4_addRate(cur), repeat: K.K10_repeat(cur) };
    const sample = best ? cur.filter(o => o.ind === best.n).sort((a, b) => a.day - b.day) : [];
    const sc = sample.length ? sample[0].cust : null;
    return { n: cur.length, rows: out, best, topRate: byRate[0] || null, lowRate: byRate[byRate.length - 1] || null, topRep: byRep[0] || null, lowRep: byRep[byRep.length - 1] || null, all, sampleCust: sc, sampleOrders: sc ? sample.filter(o => o.cust === sc) : [], key: { type: 'rate', label: '加工高率', items: rankItems(out, r => r.rate) } };
  };

  // No.21 1社あたりの加工高が大きい業種
  C[21] = function (P, period) {
    const cur = inPeriod(P, period);
    const rows = strip(indStats(P, cur)).filter(r => r.cnt > 0).map(r => ({ ...r, perCust: r.custs ? r.add / r.custs : NaN })).sort((a, b) => b.perCust - a.perCust);
    const top = rows[0] || null, bot = rows[rows.length - 1] || null;
    const avgPer = rows.length ? K.K3_add(cur) / new Set(cur.map(o => o.cust)).size : NaN;
    const topCusts = top ? [...U.group(cur.filter(o => o.ind === top.n), o => o.cust)].map(([n, a]) => ({ n, add: K.K3_add(a), cnt: a.length })).sort((a, b) => b.add - a.add) : [];
    return { n: cur.length, rows, top, bot, avgPer, ratio: top && bot && bot.perCust ? top.perCust / bot.perCust : NaN, topCusts, key: { type: 'rank', label: '1社あたり加工高', items: rankItems(rows, r => r.perCust) } };
  };

  // No.27 伸びている業種（加工高の前年比）
  C[27] = function (P, period) {
    const p0 = U.prevOf(period);
    const cur = inPeriod(P, period), prev = inPeriod(P, p0);
    const sc = strip(indStats(P, cur)), sp = strip(indStats(P, prev));
    const rows = sc.map((r, i) => ({ n: r.n, cur: r.add, prev: sp[i].add, diff: r.add - sp[i].add, growth: K.K11_growth(r.add, sp[i].add), custs: r.custs, custsPrev: sp[i].custs })).filter(r => r.cur || r.prev);
    rows.sort((a, b) => (fin(b.growth) ? b.growth : 1e9 * (b.cur > 0)) - (fin(a.growth) ? a.growth : 1e9 * (a.cur > 0)));
    const ranked = rows.filter(r => fin(r.growth));
    const top = ranked[0] || null, bot = ranked[ranked.length - 1] || null;
    const totCur = K.K3_add(cur), totPrev = K.K3_add(prev);
    const up = ranked.filter(r => r.growth >= 1).length;
    return { n: cur.length, n0: prev.length, p0, rows, top, bot, up, down: ranked.length - up, total: { cur: totCur, prev: totPrev, growth: K.K11_growth(totCur, totPrev) }, key: { type: 'rank', label: '加工高の前年比', items: rankItems(ranked, r => r.growth) } };
  };

  // No.33 業種ごとの発注の間隔
  C[33] = function (P, period) {
    const cur = inPeriod(P, period);
    const rows = indStats(P, cur).filter(r => r.cnt > 0).map(r => { const iv = K.K9_interval(r.a); return { n: r.n, cnt: r.cnt, custs: r.custs, pairs: iv.n, median: iv.median, mean: iv.mean } });
    const ok = rows.filter(r => r.pairs > 0).sort((a, b) => a.median - b.median);
    const none = rows.filter(r => !(r.pairs > 0));
    const all = K.K9_interval(cur);
    const shortest = ok[0] || null, longest = ok[ok.length - 1] || null;
    // 1社の例：いちばん短い業種で、発注の回数が多い顧客
    let sample = null;
    if (shortest) {
      const g = [...U.group(cur.filter(o => o.ind === shortest.n), o => o.cust)].sort((a, b) => b[1].length - a[1].length)[0];
      if (g && g[1].length >= 2) { const ds = g[1].map(o => o.day).sort((a, b) => a - b); sample = { cust: g[0], dates: g[1].map(o => o.date).sort(), gaps: ds.slice(1).map((d, i) => d - ds[i]) } }
    }
    return { n: cur.length, rows: [...ok, ...none], ok, shortest, longest, all, sample, key: { type: 'rank', label: '発注の間隔（短い順）', items: rankItems(ok, r => r.median, false) } };
  };

  // No.39 業種ごとの、見積から受注になる割合
  C[39] = function (P, period) {
    const qs = P.quotes.filter(q => U.inP(period, q.day) && q.decided);
    const g = U.group(qs, q => q.ind);
    const rows = industries(P).map(n => { const a = g.get(n) || []; const won = a.filter(q => q.won).length; return { n, cnt: a.length, won, lost: a.length - won, win: K.K14_winRate(a), wonAmt: U.sum(a.filter(q => q.won), q => q.amount) } }).filter(r => r.cnt > 0).sort((a, b) => b.win - a.win);
    const top = rows[0] || null, bot = rows[rows.length - 1] || null;
    const all = K.K14_winRate(qs);
    const sampleQ = bot ? qs.filter(q => q.ind === bot.n) : [];
    return { n: qs.length, rows, top, bot, all, sampleQs: sampleQ.slice(0, 1).concat(sampleQ.filter(q => q.won).slice(0, 1)), sampleInd: bot ? bot.n : null, sampleCnt: bot ? { cnt: bot.cnt, won: bot.won } : null, key: { type: 'rate', label: '受注率', items: rankItems(rows, r => r.win) } };
  };

  // No.45 同じ業種の中で、顧客ごとの取引額の差
  C[45] = function (P, period) {
    const cur = inPeriod(P, period);
    const rows = indStats(P, cur).filter(r => r.cnt > 0).map(r => {
      const per = [...U.group(r.a, o => o.cust)].map(([n, a]) => ({ n, add: K.K3_add(a) })).sort((a, b) => b.add - a.add);
      const v = per.map(x => x.add);
      return { n: r.n, custs: per.length, mean: U.avg(v), min: Math.min(...v), max: Math.max(...v), cv: per.length >= 2 ? U.cv(v) : 0, per };
    }).sort((a, b) => b.cv - a.cv);
    const top = rows[0] || null, bot = rows[rows.length - 1] || null;
    return { n: cur.length, rows, top, bot, key: { type: 'rank', label: '1社あたり加工高のばらつき', items: rankItems(rows, r => r.cv) } };
  };

  // No.51 自社の強み（1時間あたり加工高の高い商品）が効く業種
  C[51] = function (P, period) {
    const cur = inPeriod(P, period);
    const cs = U.stats(cur, o => o.cat).filter(s => fin(s.perH)).sort((a, b) => b.perH - a.perH);
    const strong = cs.slice(0, 3).map(s => ({ n: s.n, perH: s.perH }));
    const rows = industries(P).map(n => {
      const custs = custsOf(P, n), a = cur.filter(o => o.ind === n);
      const rates = strong.map(s => custs.length ? new Set(a.filter(o => o.cat === s.n).map(o => o.cust)).size / custs.length : NaN);
      const score = strong.reduce((t, s, i) => t + (fin(rates[i]) ? rates[i] * s.perH : 0), 0);
      const anyRate = custs.length ? new Set(a.filter(o => strong.some(s => s.n === o.cat)).map(o => o.cust)).size / custs.length : NaN;
      return { n, ledger: custs.length, rates, anyRate, score, cnt: a.length };
    }).filter(r => r.ledger > 0).sort((a, b) => b.score - a.score);
    const top = rows[0] || null, bot = rows[rows.length - 1] || null;
    // 例：いちばん効く業種で、強みの商品を買った顧客の受注1件
    const sample = top ? cur.filter(o => o.ind === top.n && strong.length && o.cat === strong[0].n).sort((a, b) => b.perH - a.perH)[0] || cur.filter(o => o.ind === top.n && strong.some(s => s.n === o.cat))[0] || null : null;
    return { n: cur.length, strong, rows, top, bot, sample, key: { type: 'rank', label: '強みの効き目', items: rankItems(rows, r => r.score) } };
  };

  // No.57 業種ごとに、よく一緒に買われる商品
  C[57] = function (P, period) {
    const cur = inPeriod(P, period);
    const cats = P.data.categories && P.data.categories.length ? P.data.categories : [...new Set(cur.map(o => o.cat))];
    const rows = industries(P).map(n => {
      const custs = custsOf(P, n);
      const bought = new Map(custs.map(c => [c, new Set()]));
      cur.filter(o => o.ind === n).forEach(o => { if (bought.has(o.cust)) bought.get(o.cust).add(o.cat) });
      const rates = cats.map(c => custs.length ? [...bought.values()].filter(s => s.has(c)).length / custs.length : NaN);
      let best = null;
      for (let i = 0; i < cats.length; i++) for (let j = i + 1; j < cats.length; j++) {
        const k = [...bought.values()].filter(s => s.has(cats[i]) && s.has(cats[j])).length;
        if (k > 0 && (!best || k > best.k || (k === best.k && rates[i] + rates[j] > best.sumR))) best = { a: cats[i], b: cats[j], k, sumR: rates[i] + rates[j] };
      }
      const ti = rates.reduce((bi, v, i) => (fin(v) && v > (fin(rates[bi]) ? rates[bi] : -1) ? i : bi), 0);
      return { n, ledger: custs.length, rates, topCat: cats[ti], topRate: rates[ti], pair: best ? `${best.a}＋${best.b}` : null, pairK: best ? best.k : 0, pairRate: best && custs.length ? best.k / custs.length : 0, pairA: best ? best.a : null, pairB: best ? best.b : null };
    }).filter(r => r.ledger > 0);
    const sorted = [...rows].sort((a, b) => b.pairRate - a.pairRate);
    const top = sorted[0] || null;
    // 例：いちばん組み合わせの強い業種で、両方を買った顧客1社
    let sample = null;
    if (top && top.pairA) {
      const c = custsOf(P, top.n).find(c => { const a = cur.filter(o => o.cust === c); return a.some(o => o.cat === top.pairA) && a.some(o => o.cat === top.pairB) });
      if (c) sample = { cust: c, orders: cur.filter(o => o.cust === c && (o.cat === top.pairA || o.cat === top.pairB)).sort((a, b) => a.day - b.day) };
    }
    return { n: cur.length, cats, rows, top, sample, key: { type: 'rate', label: 'いちばん多い組み合わせの購入率', items: rankItems(rows, r => r.pairRate) } };
  };

  // No.63 来年、伸びそうな業種（半年ごとの加工高の傾き）
  C[63] = function (P, period) {
    const endYm = U.endYm(period);
    const halves = [3, 2, 1, 0].map(k => { const e = U.addMonths(endYm, -6 * k), s = U.addMonths(e, -5); return { from: U.monthStart(s), to: U.monthRange(e).to, label: `${+s.slice(2, 4)}年${+s.slice(5, 7)}月〜${+e.slice(5, 7)}月` } });
    const first = P.ord.length ? Math.min(...P.ord.map(o => o.day)) : 0;
    const useH = halves.filter(h => h.to >= first);
    const xs = useH.map((_, i) => i);
    const rows = industries(P).map(n => {
      const vals = useH.map(h => K.K3_add(P.ord.filter(o => o.timed && o.ind === n && U.inP(h, o.day))));
      const m = U.avg(vals), xm = U.avg(xs);
      const sxx = U.sum(xs, x => (x - xm) ** 2), sxy = xs.reduce((s, x, i) => s + (x - xm) * (vals[i] - m), 0);
      const slope = sxx ? sxy / sxx : 0, icpt = m - slope * xm;
      const L = xs.length;
      const nextYear = Math.max(0, icpt + slope * L) + Math.max(0, icpt + slope * (L + 1));
      const last12 = vals.slice(-2).reduce((s, v) => s + v, 0);
      return { n, vals, slope, rel: m ? slope / m : NaN, nextYear, last12, change: last12 ? nextYear / last12 : NaN };
    }).filter(r => r.vals.some(v => v));
    const ranked = rows.filter(r => fin(r.rel)).sort((a, b) => b.rel - a.rel);
    const top = ranked[0] || null, bot = ranked[ranked.length - 1] || null;
    const up = ranked.filter(r => r.slope > 0);
    return { halves: useH, rows: ranked, top, bot, up, months: useH.length * 6, key: { type: 'rank', label: '半年ごとの伸びの傾き', items: rankItems(ranked, r => r.rel) } };
  };

  // No.69 次に開拓すべき業種
  C[69] = function (P, period) {
    const cur = inPeriod(P, period);
    const rows = strip(indStats(P, cur)).filter(r => r.cnt > 0).map(r => ({ ...r, perCust: r.custs ? r.add / r.custs : NaN }));
    const nc = new Set(cur.map(o => o.cust)).size, avgPer = nc ? K.K3_add(cur) / nc : NaN; // 全体の1社あたり（No.21 と同じ）
    const medCusts = U.median(rows.map(r => r.custs));
    rows.forEach(r => { r.vsAvg = avgPer ? r.perCust / avgPer : NaN; r.cand = r.perCust >= avgPer && r.custs <= medCusts; r.prio = r.custs ? r.perCust / r.custs : NaN; r.gain = r.perCust; });
    rows.sort((a, b) => (b.cand - a.cand) || (b.perCust - a.perCust));
    let cands = rows.filter(r => r.cand).sort((a, b) => b.perCust - a.perCust), relaxed = false;
    // 両方の条件を満たす業種がないときは、取引社数が少ない業種のうち1社あたりがいちばん大きい業種を候補にする
    if (!cands.length) { const few = rows.filter(r => r.custs <= medCusts).sort((a, b) => b.perCust - a.perCust); if (few[0]) { few[0].cand = true; cands = [few[0]]; relaxed = true } }
    const top = cands[0] || null;
    const sampleCust = top ? [...U.group(cur.filter(o => o.ind === top.n), o => o.cust)].map(([n, a]) => ({ n, add: K.K3_add(a), cnt: a.length })).sort((a, b) => b.add - a.add)[0] : null;
    rows.sort((a, b) => (b.cand - a.cand) || (b.perCust - a.perCust));
    return { n: cur.length, rows, cands, top, relaxed, avgPer, medCusts, sampleCust, key: { type: 'rank', label: '開拓の優先度（1社あたり加工高÷取引社数）', items: rankItems(rows, r => r.prio) } };
  };

  // No.74 タイベック製品は、どの業種でいちばん稼いでいるか
  C[74] = function (P, period) {
    const cur = inPeriod(P, period);
    const tv = cur.filter(o => /タイベック/.test(o.cat));
    const tot = K.K3_add(tv);
    const rows = strip(indStats(P, tv)).filter(r => r.cnt > 0).map(r => ({ ...r, share: tot ? r.add / tot : NaN, buyRate: r.ledger ? r.custs / r.ledger : NaN })).sort((a, b) => b.add - a.add);
    const top = rows[0] || null;
    const byRate = [...rows].sort((a, b) => b.rate - a.rate);
    const cats = [...new Set(tv.map(o => o.cat))];
    const allRate = K.K4_addRate(tv), otherRate = K.K4_addRate(cur.filter(o => !/タイベック/.test(o.cat)));
    const none = industries(P).filter(n => !rows.some(r => r.n === n));
    const sample = top ? tv.filter(o => o.ind === top.n).sort((a, b) => b.add - a.add)[0] : null;
    const sample2 = byRate.length > 1 ? tv.filter(o => o.ind === byRate[byRate.length - 1].n).sort((a, b) => b.add - a.add)[0] : null;
    return { n: tv.length, total: tot, sales: K.K1_sales(tv), cats, rows, top, topRate: byRate[0] || null, lowRate: byRate[byRate.length - 1] || null, allRate, otherRate, none, sample, sample2, key: { type: 'rank', label: 'タイベック製品の加工高', items: rankItems(rows, r => r.add) } };
  };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

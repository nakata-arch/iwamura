/* 計算：切り口「顧客」（No.2, 8, 14, 20, 26, 32, 38, 44, 50, 56, 62, 68）と掛け合わせ（No.73 商品×顧客、No.75 顧客×機械・工程）
   どの関数も (P, period) を受け取り、結果のオブジェクトを返す。見せ方はここに書かない。 */
(function (IW) {
  'use strict';
  const U = IW.util, K = IW.K;
  const C = IW.calc = IW.calc || {};
  const curOf = (P, p) => P.ord.filter(o => U.inP(p, o.day) && o.timed);
  const indOf = (P, n) => (P.custByName.get(n) || {}).ind || '不明';
  // 顧客ごとの基本の数字（業種つき）
  const custStats = (P, arr) => U.stats(arr, o => o.cust).map(s => ({ ...s, ind: indOf(P, s.n) }));
  const rankItems = (rows, f) => rows.map((x, i) => ({ n: x.n, v: f(x), rank: i + 1 }));

  // No.2 上位の顧客が、加工高の何%を占めるか
  C[2] = function (P, period) {
    const cur = curOf(P, period);
    const S = custStats(P, cur).sort((a, b) => b.add - a.add);
    const total = U.sum(S, x => x.add);
    S.forEach(x => x.share = total ? x.add / total : 0);
    const topN = Math.min(10, S.length);
    const top10 = U.sum(S.slice(0, topN), x => x.share);
    const top3 = U.sum(S.slice(0, 3), x => x.share);
    return { n: cur.length, S, total, topN, top10, top3, top: S[0], custCount: S.length,
      key: { type: 'rank', label: '加工高', items: rankItems(S, x => x.add) } };
  };

  // No.8 上位20%の顧客で、加工高の何%を占めるか（ABC）
  C[8] = function (P, period) {
    const cur = curOf(P, period);
    const S = custStats(P, cur).sort((a, b) => b.add - a.add);
    const total = U.sum(S, x => x.add);
    let acc = 0;
    S.forEach(x => { const before = total ? acc / total : 0; acc += x.add; x.share = total ? x.add / total : 0; x.cum = total ? acc / total : 0; x.cls = before < .8 ? 'A' : before < .95 ? 'B' : 'C' });
    const n20 = Math.max(1, Math.ceil(S.length * .2));
    const share20 = U.sum(S.slice(0, n20), x => x.share);
    const cnt = { A: S.filter(x => x.cls === 'A').length, B: S.filter(x => x.cls === 'B').length, C: S.filter(x => x.cls === 'C').length };
    const shareA = U.sum(S.filter(x => x.cls === 'A'), x => x.share);
    return { n: cur.length, S, total, n20, share20, cnt, shareA,
      key: { type: 'rank', label: '加工高', items: rankItems(S, x => x.add) } };
  };

  // No.14 加工高率が低い顧客はどこか
  C[14] = function (P, period) {
    const cur = curOf(P, period);
    const S = custStats(P, cur).sort((a, b) => b.sales - a.sales);
    S.forEach((x, i) => x.salesRank = i + 1);
    const overall = K.K4_addRate(cur);
    const big = S.slice(0, Math.min(12, S.length));
    const low = [...big].sort((a, b) => a.rate - b.rate);
    const worst = low[0], best = low[low.length - 1];
    const below = big.filter(x => x.rate < overall);
    // 加工高率を全体並みにしたときに増える加工高（下回る顧客だけ）
    const gap = U.sum(below, x => (overall - x.rate) * x.sales);
    return { n: cur.length, S, big, low, worst, best, overall, below, gap,
      key: { type: 'rate', label: '加工高率', items: big.map(x => ({ n: x.n, v: x.rate, rank: low.indexOf(x) + 1 })) } };
  };

  // No.20 1件あたり・1時間あたりで稼がせてくれる顧客はどこか
  C[20] = function (P, period) {
    const cur = curOf(P, period);
    const S = custStats(P, cur).filter(x => x.min > 0);
    S.forEach(x => x.perOrder = x.add / x.cnt);
    const total = { add: U.sum(S, x => x.add), min: U.sum(S, x => x.min) };
    const avgPerH = total.min ? total.add / (total.min / 60) : NaN;
    const big = [...S].sort((a, b) => b.add - a.add).slice(0, Math.min(12, S.length));
    const byPerH = [...big].sort((a, b) => b.perH - a.perH);
    const top = byPerH[0], bot = byPerH[byPerH.length - 1];
    const sample = top ? cur.filter(o => o.cust === top.n).sort((a, b) => b.perH - a.perH)[0] : null;
    const sampleB = bot ? cur.filter(o => o.cust === bot.n).sort((a, b) => a.perH - b.perH)[0] : null;
    return { n: cur.length, S, big, byPerH, top, bot, avgPerH, ratio: top && bot && bot.perH ? top.perH / bot.perH : NaN, sample, sampleB,
      key: { type: 'rank', label: '1時間あたり加工高', items: rankItems(byPerH, x => x.perH) } };
  };

  // No.26 取引が増えている顧客と、減っている顧客はどこか
  C[26] = function (P, period) {
    const cur = curOf(P, period), p0 = U.prevOf(period);
    const prev = P.ord.filter(o => U.inP(p0, o.day) && o.timed);
    const a = new Map(custStats(P, cur).map(x => [x.n, x])), b = new Map(custStats(P, prev).map(x => [x.n, x]));
    const names = [...new Set([...a.keys(), ...b.keys()])];
    const rows = names.map(n => { const c = a.get(n), d = b.get(n); const add = c ? c.add : 0, add0 = d ? d.add : 0; return { n, ind: indOf(P, n), add, add0, diff: add - add0, growth: add0 ? add / add0 : NaN, isNew: !d, lost: !c } });
    const both = rows.filter(x => !x.isNew && !x.lost);
    const up = [...rows].sort((x, y) => y.diff - x.diff), down = [...rows].sort((x, y) => x.diff - y.diff);
    const totalNow = U.sum(rows, x => x.add), totalPrev = U.sum(rows, x => x.add0);
    return { n: cur.length, n0: prev.length, rows, both, up, down, newC: rows.filter(x => x.isNew), lostC: rows.filter(x => x.lost),
      upCount: both.filter(x => x.diff > 0).length, downCount: both.filter(x => x.diff < 0).length,
      totalNow, totalPrev, growth: K.K11_growth(totalNow, totalPrev), p0,
      key: { type: 'rank', label: '加工高の増減', items: rankItems(up, x => x.diff) } };
  };

  // No.32 顧客ごとの発注間隔と、入金までの日数
  C[32] = function (P, period) {
    const cur = curOf(P, period);
    const rows = [...U.group(cur, o => o.cust)].map(([n, a]) => {
      const iv = K.K9_interval(a), paid = a.filter(o => o.payDays != null);
      return { n, ind: indOf(P, n), cnt: a.length, sales: K.K1_sales(a), interval: iv.mean, payDays: paid.length ? K.K16_payDays(a) : NaN, paidCnt: paid.length, unpaid: a.filter(o => o.payDays == null).length };
    });
    const withPay = rows.filter(x => isFinite(x.payDays)).sort((a, b) => b.payDays - a.payDays);
    const withIv = rows.filter(x => isFinite(x.interval));
    const allPaid = cur.filter(o => o.payDays != null);
    const avgPay = K.K16_payDays(cur), avgIv = K.K9_interval(cur).mean;
    const slow = withPay.filter(x => x.payDays > 60);
    const slowSales = U.sum(slow, x => x.sales);
    // 入金の遅い顧客の売上が、平均どおりに入った場合に早く戻るお金（1日あたり売上×日数の差）
    const tied = U.sum(slow, x => x.sales / 365 * (x.payDays - avgPay));
    const sample = withPay[0] ? cur.filter(o => o.cust === withPay[0].n && o.payDays != null).sort((a, b) => b.payDays - a.payDays)[0] : null;
    const ivSample = withIv.length ? cur.filter(o => o.cust === [...withIv].sort((a, b) => b.cnt - a.cnt)[0].n).sort((a, b) => a.day - b.day) : [];
    return { n: cur.length, rows, withPay, withIv, avgPay, avgIv, slow, slowSales, tied, sample, ivSample, paidN: allPaid.length,
      key: { type: 'rank', label: '入金までの日数', items: rankItems([...withPay].reverse(), x => x.payDays) } };
  };

  // No.38 見積の金額と、受注の金額の差（値引き）はいくらか
  C[38] = function (P, period) {
    const cur = curOf(P, period).filter(o => o.quoteAmt);
    const rows = [...U.group(cur, o => o.cust)].map(([n, a]) => ({ n, ind: indOf(P, n), cnt: a.length, quote: U.sum(a, o => o.quoteAmt), sales: K.K1_sales(a), disc: K.K13_discount(a) }))
      .map(x => ({ ...x, cut: x.quote - x.sales }));
    const byDisc = [...rows].sort((a, b) => b.disc - a.disc);
    const overall = K.K13_discount(cur);
    const totalCut = U.sum(rows, x => x.cut);
    const byInd = [...U.group(cur, o => o.ind)].map(([n, a]) => ({ n, disc: K.K13_discount(a), cnt: a.length })).sort((a, b) => b.disc - a.disc);
    const big = byDisc.filter(x => x.disc >= .15);
    const top = byDisc[0];
    const sample = top ? cur.filter(o => o.cust === top.n).sort((a, b) => b.disc - a.disc)[0] : null;
    return { n: cur.length, rows, byDisc, overall, totalCut, byInd, big, top, sample,
      key: { type: 'rate', label: '値引き率', items: byDisc.map((x, i) => ({ n: x.n, v: x.disc, rank: i + 1 })) } };
  };

  // No.44 毎回の注文額が安定している顧客はどこか
  C[44] = function (P, period) {
    const cur = curOf(P, period);
    let minCnt = 3;
    const mk = m => [...U.group(cur, o => o.cust)].filter(([, a]) => a.length >= m).map(([n, a]) => { const v = a.map(o => o.sales); return { n, ind: indOf(P, n), cnt: a.length, sales: U.sum(v), mean: U.avg(v), min: Math.min(...v), max: Math.max(...v), cv: U.cv(v) } });
    let rows = mk(3);
    if (rows.length < 3) { minCnt = 2; rows = mk(2) }
    rows.sort((a, b) => a.cv - b.cv);
    const stable = rows[0], wild = rows[rows.length - 1];
    const stableSet = rows.filter(x => x.cv < .5), wildSet = rows.filter(x => x.cv >= 1);
    const stableSales = U.sum(stableSet, x => x.sales), allSales = K.K1_sales(cur);
    const ordersOf = n => cur.filter(o => o.cust === n).sort((a, b) => a.day - b.day);
    return { n: cur.length, rows, minCnt, stable, wild, stableSet, wildSet, stableShare: allSales ? stableSales / allSales : 0, ordersOf,
      key: { type: 'rank', label: '注文額のばらつき（小さい順）', items: rankItems(rows, x => x.cv) } };
  };

  // No.50 加工高が大きく、しかも値引きが少ない顧客はどこか
  C[50] = function (P, period) {
    const cur = curOf(P, period);
    const S = custStats(P, cur).map(x => ({ ...x, disc: K.K13_discount(x.a) })).filter(x => isFinite(x.disc));
    const rAdd = U.rankBy(S, x => x.add), rDisc = U.rankBy(S, x => x.disc, false);
    S.forEach(x => { x.rAdd = rAdd(x); x.rDisc = rDisc(x); x.score = x.rAdd + x.rDisc });
    const sorted = [...S].sort((a, b) => a.score - b.score || b.add - a.add);
    const medAdd = U.median(S.map(x => x.add)), medDisc = U.median(S.map(x => x.disc));
    const keep = S.filter(x => x.add >= medAdd && x.disc <= medDisc).sort((a, b) => b.add - a.add);
    const watch = S.filter(x => x.add >= medAdd && x.disc > medDisc).sort((a, b) => b.disc - a.disc);
    const best = sorted[0];
    return { n: cur.length, S, sorted, best, medAdd, medDisc, keep, watch, keepShare: U.sum(keep, x => x.add) / (U.sum(S, x => x.add) || 1),
      key: { type: 'rank', label: '加工高の順位＋値引きの少なさの順位', items: rankItems(sorted, x => x.score) } };
  };

  // No.56 見本市で名刺交換した会社のうち、取引になったのはどこか
  C[56] = function (P, period) {
    const to = period.to;
    const custN = new Map(P.data.customers.map(c => [U.normName(c.name), c.name]));
    const ords = P.ord.filter(o => o.day <= to);
    const firstDay = new Map(), addAfter = new Map();
    ords.forEach(o => { if (!firstDay.has(o.cust) || o.day < firstDay.get(o.cust)) firstDay.set(o.cust, o.day) });
    const cards = P.data.cards.filter(c => IW.dates.dayOf(c.date) <= to);
    // 同じ会社は最初に名刺交換した日で数える
    const comp = new Map();
    cards.forEach(c => { const k = U.normName(c.company), d = IW.dates.dayOf(c.date); const e = comp.get(k); if (!e || d < e.day) comp.set(k, { key: k, raw: c.company, day: d, date: c.date, show: c.show, variants: e ? e.variants : new Set() }); comp.get(k).variants.add(c.company) });
    const rows = [...comp.values()].map(x => {
      const cust = custN.get(x.key) || null, f = cust ? firstDay.get(cust) : null;
      const status = !cust || f == null ? '取引なし' : f < x.day ? '既存の顧客' : '新しく取引';
      const after = cust ? ords.filter(o => o.cust === cust && o.day >= x.day && o.timed) : [];
      return { ...x, variants: [...x.variants], cust, status, firstDay: f, afterAdd: K.K3_add(after), afterCnt: after.length, afterOrders: after };
    });
    const newC = rows.filter(x => x.status === '新しく取引').sort((a, b) => b.afterAdd - a.afterAdd);
    const exist = rows.filter(x => x.status === '既存の顧客'), none = rows.filter(x => x.status === '取引なし');
    const prospects = rows.length - exist.length;
    const shows = [...U.group(rows, x => x.show)].map(([n, a]) => { const ex = a.filter(x => x.status === '既存の顧客').length, nw = a.filter(x => x.status === '新しく取引').length; return { n, date: a[0].date, total: a.length, exist: ex, newC: nw, none: a.length - ex - nw, conv: a.length - ex ? nw / (a.length - ex) : 0, add: U.sum(a.filter(x => x.status === '新しく取引'), x => x.afterAdd) } }).sort((a, b) => a.date < b.date ? -1 : 1);
    const variantEx = rows.find(x => x.cust && x.variants.some(v => v !== x.cust)) || null;
    return { cardCount: cards.length, rows, newC, exist, none, prospects, conv: K.K20_conversion(newC.length, prospects), shows, newAdd: U.sum(newC, x => x.afterAdd), variantEx,
      key: { type: 'rate', label: '取引になった割合', items: shows.map((s, i) => ({ n: s.n, v: s.conv, rank: i + 1 })) } };
  };

  // No.62 今月発注しそうな顧客と、止まりかけている顧客はどこか
  C[62] = function (P, period) {
    const to = period.to;
    const hist = P.ord.filter(o => o.day <= to);
    const cur = curOf(P, period);
    const rows = [...U.group(hist, o => o.cust)].map(([n, a]) => {
      const d = a.map(o => o.day).sort((x, y) => x - y); if (d.length < 2) return null;
      const avgIv = (d[d.length - 1] - d[0]) / (d.length - 1), last = d[d.length - 1], next = last + avgIv, elapsed = to - last;
      const status = elapsed > 2 * avgIv ? '止まりかけ' : next <= to + 31 ? '発注しそう' : 'まだ先';
      const add12 = K.K3_add(cur.filter(o => o.cust === n)), addAll = K.K3_add(a.filter(o => o.timed));
      const cats = [...U.group(a, o => o.cat)].sort((x, y) => y[1].length - x[1].length);
      return { n, ind: indOf(P, n), cnt: d.length, avgIv, last, next, elapsed, status, over: elapsed / avgIv, add12, addAll, mainCat: cats[0][0], dates: d };
    }).filter(Boolean);
    const soon = rows.filter(x => x.status === '発注しそう').sort((a, b) => a.next - b.next);
    const stall = rows.filter(x => x.status === '止まりかけ').sort((a, b) => b.addAll - a.addAll);
    const later = rows.filter(x => x.status === 'まだ先');
    const soonAdd = U.sum(soon, x => x.addAll / Math.max(1, x.cnt));
    return { to, rows, soon, stall, later, soonAdd, stallAdd: U.sum(stall, x => x.addAll), total: rows.length,
      key: { type: 'rate', label: '止まりかけの顧客の割合', items: [{ n: '止まりかけの割合', v: rows.length ? stall.length / rows.length : 0, rank: 1 }, { n: '発注しそうな割合', v: rows.length ? soon.length / rows.length : 0, rank: 2 }] } };
  };

  // No.68 次に何を提案すべきか（同業種が買っていて、まだ買っていない商品）
  C[68] = function (P, period) {
    const cur = curOf(P, period);
    const byCust = U.group(cur, o => o.cust);
    const cats = P.data.categories;
    const inds = [...U.group([...byCust.keys()].map(n => ({ n, ind: indOf(P, n) })), x => x.ind)];
    const rate = {}; // rate[業種][商品] = 購入率
    const avgAdd = {}; // 商品ごとの、買った顧客1社あたり加工高
    cats.forEach(c => { const a = cur.filter(o => o.cat === c); const b = new Set(a.map(o => o.cust)).size; avgAdd[c] = b ? K.K3_add(a) / b : 0 });
    inds.forEach(([ind, cs]) => { rate[ind] = {}; cats.forEach(c => { const buyers = cs.filter(x => byCust.get(x.n).some(o => o.cat === c)).length; rate[ind][c] = { buyers, total: cs.length, rate: K.K12_buyRate(buyers, cs.length) } }) });
    // 提案の点数＝同じ業種の購入率×その商品の1時間あたり加工高。購入率50%未満と、稼ぐ力が全体の平均未満の商品は外す
    const MIN_RATE = .5;
    const allPerH = K.K6_perHour(cur);
    const catPerH = {}; cats.forEach(c => { const a = cur.filter(o => o.cat === c); catPerH[c] = a.length ? K.K6_perHour(a) : 0 });
    const strong = cats.filter(c => catPerH[c] >= allPerH), weak = cats.filter(c => cur.some(o => o.cat === c) && catPerH[c] < allPerH);
    const recs = [];
    byCust.forEach((a, n) => {
      const ind = indOf(P, n), mine = new Set(a.map(o => o.cat));
      strong.forEach(c => { if (mine.has(c)) return; const r = rate[ind][c]; if (r.buyers >= 2 && r.rate >= MIN_RATE) recs.push({ cust: n, ind, cat: c, rate: r.rate, buyers: r.buyers, total: r.total, perH: catPerH[c], score: r.rate * catPerH[c], custAdd: K.K3_add(a), expect: avgAdd[c] }) });
    });
    recs.sort((a, b) => b.score - a.score || b.custAdd - a.custAdd);
    // 1社に1つ（いちばん点数が高いもの）
    const seen = new Set(), best = recs.filter(x => seen.has(x.cust) ? false : (seen.add(x.cust), true));
    const byCat = [...U.group(recs, x => x.cat)].map(([n, a]) => ({ n, cnt: a.length, expect: avgAdd[n], perH: catPerH[n] })).sort((a, b) => b.cnt - a.cnt);
    const expectSum = U.sum(best.slice(0, 10), x => x.expect);
    return { n: cur.length, rate, inds: inds.map(x => x[0]), cats, recs, best, byCat, avgAdd, expectSum, custCount: byCust.size, allPerH, catPerH, strong, weak, MIN_RATE,
      key: { type: 'rank', label: '提案の点数（購入率×1時間あたり加工高）', items: best.slice(0, 10).map((x, i) => ({ n: x.cust + '×' + x.cat, v: x.score, rank: i + 1 })) } };
  };

  // No.73 どの顧客に、どの商品が売れているか（購入の升目）
  C[73] = function (P, period) {
    const cur = curOf(P, period);
    const S = custStats(P, cur).sort((a, b) => b.add - a.add);
    const cats = P.data.categories.filter(c => cur.some(o => o.cat === c));
    const top = S.slice(0, Math.min(12, S.length));
    const cell = (cust, cat) => { const a = cur.filter(o => o.cust === cust && o.cat === cat); return a.length ? K.K3_add(a) : null };
    const M = top.map(x => cats.map(c => cell(x.n, c)));
    top.forEach((x, i) => { x.catCnt = M[i].filter(v => v != null).length });
    const allCnt = S.map(x => new Set(x.a.map(o => o.cat)).size);
    const avgCats = U.avg(allCnt);
    const one = S.filter((x, i) => allCnt[i] === 1).length;
    // 上位顧客が買っていない商品のうち、全体でよく買われているもの
    const catBuyers = cats.map(c => new Set(cur.filter(o => o.cat === c).map(o => o.cust)).size);
    const gaps = [];
    top.forEach((x, i) => cats.forEach((c, j) => { if (M[i][j] == null) gaps.push({ cust: x.n, cat: c, buyers: catBuyers[j], custAdd: x.add }) }));
    gaps.sort((a, b) => b.buyers - a.buyers || b.custAdd - a.custAdd);
    const narrowTop = [...top].sort((a, b) => a.catCnt - b.catCnt || b.add - a.add)[0];
    return { n: cur.length, S, top, cats, M, avgCats, one, catBuyers, gaps, narrowTop, custCount: S.length,
      key: { type: 'rank', label: '加工高', items: rankItems(S, x => x.add) } };
  };

  // No.75 機械を長く使わせているのに、稼ぎが少ない顧客はどこか
  C[75] = function (P, period) {
    const cur = curOf(P, period);
    const S = custStats(P, cur);
    const tMin = U.sum(S, x => x.min), tAdd = U.sum(S, x => x.add);
    S.forEach(x => { x.tShare = tMin ? x.min / tMin : 0; x.aShare = tAdd ? x.add / tAdd : 0; x.ratio = x.aShare ? x.tShare / x.aShare : NaN });
    const big = S.filter(x => x.tShare >= .01);
    const byRatio = [...big].sort((a, b) => b.ratio - a.ratio);
    const byTime = [...S].sort((a, b) => b.tShare - a.tShare);
    const heavy = byRatio.filter(x => x.ratio >= 1.3);
    const worst = byRatio[0];
    const avgPerH = tMin ? tAdd / (tMin / 60) : NaN;
    // 使いすぎの顧客の時間を、全体平均の1時間あたり加工高で使えた場合の差
    const lost = U.sum(heavy, x => x.min / 60 * avgPerH - x.add);
    const sample = worst ? cur.filter(o => o.cust === worst.n).sort((a, b) => b.min - a.min)[0] : null;
    return { n: cur.length, S, big, byRatio, byTime, heavy, worst, avgPerH, lost, tMin, tAdd, sample,
      key: { type: 'rank', label: '機械時間の割合÷加工高の割合', items: rankItems(byRatio, x => x.ratio) } };
  };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

/* 計算：切り口「商品」（No.1, 7, 13, 19, 25, 31, 37, 43, 49, 55, 61, 67）
   どの関数も (P, period) を受け取り、結果のオブジェクトを返す。P は IW.prepare(data) の戻り値。
   見せ方（文や図）はここに書かない。 */
(function (IW) {
  'use strict';
  const U = IW.util, K = IW.K;
  const C = IW.calc = IW.calc || {};

  // No.19 どの商品が、1時間でいちばん稼ぐか
  C[19] = function (P, period) {
    const cur = P.ord.filter(o => U.inP(period, o.day) && o.timed);
    const S = U.stats(cur, o => o.cat).map(({ a, ...s }) => s);
    const bySales = [...S].sort((a, b) => b.sales - a.sales);
    S.sort((a, b) => b.perH - a.perH);
    const top = S[0], bot = S[S.length - 1], first = bySales[0], firstRank = S.indexOf(first) + 1;
    const totalH = U.sum(S, x => x.min) / 60, shiftH = first.min / 60 * .1, gain = shiftH * (top.perH - first.perH);
    // 1件の計算の例：金銀・特色ポスター（菊全判8色機）と、受注金額が近い一般商業印刷（四六全判5色機）
    const A = cur.find(o => o.cat === '金銀・特色ポスター' && o.sales > 25e4 && o.sales < 60e4 && o.machine === '菊全判8色機');
    const B = A ? cur.filter(o => o.cat === '一般商業印刷' && o.machine === '四六全判5色機').sort((x, y) => Math.abs(x.sales - A.sales) - Math.abs(y.sales - A.sales))[0] : null;
    return {
      n: cur.length, S, bySales, top, bot, first, firstRank, totalH, shiftH, gain,
      ratio: top.perH / bot.perH, salesRank: x => bySales.indexOf(x) + 1, A, B,
      key: { type: 'rank', label: '1時間あたり加工高', items: S.map((x, i) => ({ n: x.n, v: x.perH, rank: i + 1 })) }
    };
  };

  // ---------- 共通の小道具（商品） ----------
  const curOf = (P, period) => P.ord.filter(o => U.inP(period, o.day) && o.timed);
  const catStats = arr => U.stats(arr, o => o.cat);
  const rankItems = (arr, f) => arr.map((x, i) => ({ n: x.n, v: f(x), rank: i + 1 }));
  const strip = ({ a, ...x }) => x;

  // No.1 どの商品分類が、加工高の何%を稼いでいるか
  C[1] = function (P, period) {
    const cur = curOf(P, period);
    const S = catStats(cur).sort((a, b) => b.add - a.add);
    const totAdd = U.sum(S, x => x.add), totSales = U.sum(S, x => x.sales);
    S.forEach(x => { x.share = totAdd ? x.add / totAdd : 0; x.salesShare = totSales ? x.sales / totSales : 0 });
    const bySales = [...S].sort((a, b) => b.sales - a.sales);
    S.forEach(x => { x.salesRank = bySales.indexOf(x) + 1 });
    const sample = S[0] ? S[0].a.slice().sort((a, b) => b.add - a.add)[0] : null;
    const T = S.map(strip);
    return { n: cur.length, S: T, totAdd, totSales, top: T[0] || null, top2Share: U.sum(T.slice(0, 2), x => x.share), sample, catCount: T.length,
      key: { type: 'rate', label: '加工高の構成比', items: rankItems(T, x => x.share) } };
  };

  // No.7 上位何分類で、加工高の8割を占めるか（ABC）
  C[7] = function (P, period) {
    const cur = curOf(P, period);
    const S = catStats(cur).map(strip).sort((a, b) => b.add - a.add);
    const tot = U.sum(S, x => x.add); let acc = 0;
    S.forEach(x => { const before = tot ? acc / tot : 0; acc += x.add; x.share = tot ? x.add / tot : 0; x.cum = tot ? acc / tot : 0; x.cls = before < .8 ? 'A' : before < .95 ? 'B' : 'C' });
    const A = S.filter(x => x.cls === 'A'), B = S.filter(x => x.cls === 'B'), Cc = S.filter(x => x.cls === 'C');
    const ex = A[0] ? cur.filter(o => o.cat === A[0].n).sort((a, b) => b.add - a.add)[0] : null;
    return { n: cur.length, S, tot, A, B, C: Cc, aShare: U.sum(A, x => x.share), aCount: A.length, ex,
      key: { type: 'rank', label: '加工高の順位', items: rankItems(S, x => x.add) } };
  };

  // No.13 加工高率が高い商品分類はどれか
  C[13] = function (P, period) {
    const cur = curOf(P, period);
    const S = catStats(cur).map(strip);
    const bySales = [...S].sort((a, b) => b.sales - a.sales);
    S.sort((a, b) => b.rate - a.rate);
    S.forEach((x, i) => { x.rateRank = i + 1; x.salesRank = bySales.indexOf(x) + 1 });
    const top = S[0] || null, bot = S[S.length - 1] || null;
    const near = (cat, rate) => cur.filter(o => o.cat === cat).sort((a, b) => Math.abs(a.rate - rate) - Math.abs(b.rate - rate))[0];
    return { n: cur.length, S, total: IW.K.K4_addRate(cur), top, bot, sTop: top ? near(top.n, top.rate) : null, sBot: bot && bot !== top ? near(bot.n, bot.rate) : null, salesTop: bySales[0] || null,
      key: { type: 'rate', label: '加工高率', items: rankItems(S, x => x.rate) } };
  };

  // No.25 前年より伸びている商品分類はどれか
  C[25] = function (P, period) {
    const cur = curOf(P, period), p0 = U.prevOf(period);
    const prev = P.ord.filter(o => U.inP(p0, o.day) && o.timed);
    const cats = [...new Set([...cur, ...prev].map(o => o.cat))];
    const S = cats.map(n => {
      const a = cur.filter(o => o.cat === n), b = prev.filter(o => o.cat === n);
      const add = U.sum(a, o => o.add), add0 = U.sum(b, o => o.add);
      return { n, add, add0, cnt: a.length, cnt0: b.length, diff: add - add0, growth: add0 > 0 ? add / add0 : null, isNew: add0 <= 0 && add > 0 };
    });
    S.sort((a, b) => (b.isNew - a.isNew) || ((b.growth == null ? -1 : b.growth) - (a.growth == null ? -1 : a.growth)));
    const tot = U.sum(cur, o => o.add), tot0 = U.sum(prev, o => o.add);
    const withG = S.filter(x => x.growth != null);
    const exCat = S.find(x => x.isNew) || withG[0] || null;
    const ex = exCat ? cur.filter(o => o.cat === exCat.n).sort((a, b) => b.add - a.add)[0] : null;
    const ex0 = exCat ? prev.filter(o => o.cat === exCat.n).sort((a, b) => b.add - a.add)[0] : null;
    return { n: cur.length, n0: prev.length, S, tot, tot0, totGrowth: tot0 ? tot / tot0 : null,
      grown: withG.filter(x => x.growth >= 1), shrunk: withG.filter(x => x.growth < 1), news: S.filter(x => x.isNew),
      best: withG[0] || null, worst: withG[withG.length - 1] || null, biggestUp: [...S].sort((a, b) => b.diff - a.diff)[0] || null,
      ex, ex0, label: period.label, label0: p0.label,
      key: { type: 'rank', label: '加工高の伸び率', items: rankItems(S, x => x.growth == null ? 99 : x.growth) } };
  };

  // No.31 同じ顧客が同じ商品を次に頼むまで、何日あくか
  C[31] = function (P, period) {
    const hist = P.ord.filter(o => o.day <= period.to && o.timed);
    const gaps = [];
    U.group(hist, o => o.cust + '|' + o.cat).forEach(g => {
      const s = g.slice().sort((a, b) => a.day - b.day);
      for (let i = 1; i < s.length; i++) if (U.inP(period, s[i].day)) gaps.push({ cat: s[i].cat, cust: s[i].cust, d: s[i].day - s[i - 1].day, a: s[i - 1], b: s[i] });
    });
    const S = [...U.group(gaps, g => g.cat)].map(([n, a]) => ({ n, cnt: a.length, mean: U.avg(a, x => x.d), median: U.median(a.map(x => x.d)), custs: new Set(a.map(x => x.cust)).size })).sort((a, b) => a.mean - b.mean);
    const cur = hist.filter(o => U.inP(period, o.day));
    const noRepeat = [...new Set(cur.map(o => o.cat))].filter(c => !S.some(x => x.n === c));
    const shortest = S[0] || null, longest = S[S.length - 1] || null;
    const exOf = c => c ? gaps.filter(g => g.cat === c.n).sort((x, y) => Math.abs(x.d - c.mean) - Math.abs(y.d - c.mean))[0] : null;
    return { n: gaps.length, S, shortest, longest, noRepeat, ex: exOf(shortest), ex2: longest !== shortest ? exOf(longest) : null, overall: gaps.length ? U.avg(gaps, x => x.d) : null,
      key: { type: 'rank', label: '再注文までの日数（短い順）', items: rankItems(S, x => x.mean) } };
  };

  // No.37 見積で見込んだ時間と、実際にかかった時間はずれていないか
  C[37] = function (P, period) {
    const cur = curOf(P, period).filter(o => o.estMin);
    const S = [...U.group(cur, o => o.cat)].map(([n, a]) => {
      const act = U.sum(a, o => o.min), est = U.sum(a, o => o.estMin);
      const perH = IW.K.K6_perHour(a);
      const over = act - est;
      return { n, cnt: a.length, act, est, ratio: IW.K.K15_planActual(act, est), over, overShare: a.filter(o => o.min > o.estMin).length / a.length, perH, lostYen: over > 0 ? over / 60 * perH : 0 };
    }).sort((a, b) => b.ratio - a.ratio);
    const act = U.sum(cur, o => o.min), est = U.sum(cur, o => o.estMin);
    const top = S[0] || null, bot = S[S.length - 1] || null;
    const ex = top ? cur.filter(o => o.cat === top.n).sort((x, y) => Math.abs(x.min / x.estMin - top.ratio) - Math.abs(y.min / y.estMin - top.ratio))[0] : null;
    return { n: cur.length, S, act, est, ratio: IW.K.K15_planActual(act, est), top, bot, ex, overList: S.filter(x => x.ratio >= 1.1),
      key: { type: 'rank', label: '実際の時間÷見積の時間', items: rankItems(S, x => x.ratio) } };
  };

  // No.43 同じ商品分類で、1件あたり加工高がどれだけ揺れるか
  C[43] = function (P, period) {
    const cur = curOf(P, period);
    const S = [...U.group(cur, o => o.cat)].map(([n, a]) => {
      const v = a.map(o => o.add), mn = Math.min(...v), mx = Math.max(...v);
      const u = a.map(o => o.add / o.q);
      return { n, cnt: a.length, mean: U.avg(v), sd: U.sd(v), cv: a.length >= 2 ? U.cv(v) : 0, unitMean: U.avg(u), unitCv: a.length >= 2 ? U.cv(u) : 0, qCv: a.length >= 2 ? U.cv(a.map(o => o.q)) : 0, min: mn, max: mx, minO: a.find(o => o.add === mn), maxO: a.find(o => o.add === mx), spread: mn > 0 ? mx / mn : null };
    }).sort((a, b) => b.cv - a.cv);
    return { n: cur.length, S, top: S[0] || null, bot: S[S.length - 1] || null,
      key: { type: 'rank', label: '1件あたり加工高の揺れ（大きい順）', items: rankItems(S, x => x.cv) } };
  };

  // No.49 加工高が大きく、しかも1時間あたり加工高も高い商品はどれか
  C[49] = function (P, period) {
    const cur = curOf(P, period);
    const S = catStats(cur).map(strip);
    const rA = U.rankBy(S, x => x.add), rH = U.rankBy(S, x => x.perH);
    S.forEach(x => { x.addRank = rA(x); x.perHRank = rH(x); x.score = x.addRank + x.perHRank });
    S.sort((a, b) => a.score - b.score || a.perHRank - b.perHRank);
    const mAdd = S.length ? U.sum(S, x => x.add) / S.length : 0, mPerH = IW.K.K6_perHour(cur);
    S.forEach(x => { x.zone = x.add >= mAdd && x.perH >= mPerH ? '主力' : x.add < mAdd && x.perH >= mPerH ? '伸ばしどころ' : x.add >= mAdd ? '量で稼ぐ' : '見直し' });
    const best = S[0] || null;
    const ex = best ? cur.filter(o => o.cat === best.n).sort((x, y) => Math.abs(x.perH - best.perH) - Math.abs(y.perH - best.perH))[0] : null;
    return { n: cur.length, S, mAdd, mPerH, best, ex, main: S.filter(x => x.zone === '主力'), grow: S.filter(x => x.zone === '伸ばしどころ'), vol: S.filter(x => x.zone === '量で稼ぐ'), weak: S.filter(x => x.zone === '見直し'),
      key: { type: 'rank', label: '加工高の順位＋1時間あたりの順位', items: rankItems(S, x => x.score) } };
  };

  // No.55 ネット販売の売れ筋は、本体の受注でも売れているか
  C[55] = function (P, period) {
    const web = P.data.web.filter(w => U.inP(period, IW.dates.dayOf(w.orderDate)));
    const cur = curOf(P, period);
    const cats = [...new Set(web.map(w => w.cat))];
    const S = cats.map(n => {
      const w = web.filter(x => x.cat === n), o = cur.filter(x => x.cat === n);
      return { n, wCnt: w.length, wAmt: U.sum(w, x => x.amount), wQty: U.sum(w, x => x.qty), wBiz: w.filter(x => x.buyerType === '法人').length, oCnt: o.length, oCust: new Set(o.map(x => x.cust)).size, oSales: U.sum(o, x => x.sales) };
    }).sort((a, b) => b.wAmt - a.wAmt);
    S.forEach(x => { x.ratio = x.oCnt ? x.wCnt / x.oCnt : null });
    const items = [...U.group(web, w => w.item)].map(([n, a]) => ({ n, cat: a[0].cat, cnt: a.length, amt: U.sum(a, x => x.amount), qty: U.sum(a, x => x.qty) })).sort((a, b) => b.amt - a.amt);
    const top = S[0] || null;
    const exW = top ? web.filter(w => w.cat === top.n).sort((a, b) => b.amount - a.amount)[0] : null;
    const exO = top ? cur.filter(o => o.cat === top.n).sort((a, b) => b.sales - a.sales)[0] : null;
    return { n: web.length, nOrd: cur.length, S, items, top, exW, exO, totWeb: U.sum(web, x => x.amount), indiv: web.filter(w => w.buyerType === '個人').length,
      key: { type: 'rank', label: 'ネット販売の金額', items: rankItems(S, x => x.wAmt) } };
  };

  // No.61 季節の山から見て、来月よく出る商品分類は何か
  C[61] = function (P, period) {
    const hist = P.ord.filter(o => o.day <= period.to && o.timed);
    const nextYm = U.addMonths(U.endYm(period), 1), nm = nextYm.slice(5, 7);
    const months = [...new Set(hist.map(o => o.ym))].sort();
    const nMonths = months.length;
    const sameMonths = months.filter(m => m.slice(5, 7) === nm);
    const cats = [...new Set(hist.map(o => o.cat))];
    const S = cats.map(n => {
      const a = hist.filter(o => o.cat === n), b = a.filter(o => o.ym.slice(5, 7) === nm);
      const avgMonth = nMonths ? U.sum(a, o => o.add) / nMonths : 0;
      const same = sameMonths.length ? U.sum(b, o => o.add) / sameMonths.length : 0;
      return { n, avgMonth, same, ratio: avgMonth > 0 ? same / avgMonth : 0, cnt: b.length };
    }).sort((a, b) => b.ratio - a.ratio);
    const byMonth = [];
    for (let m = 1; m <= 12; m++) { const k = String(m).padStart(2, '0'); const ms = months.filter(x => x.slice(5, 7) === k); byMonth.push({ m, v: ms.length ? U.sum(hist.filter(o => o.ym.slice(5, 7) === k), o => o.add) / ms.length : 0, n: ms.length }) }
    const top = S[0] || null;
    const ex = top ? hist.filter(o => o.cat === top.n && o.ym.slice(5, 7) === nm).sort((a, b) => b.add - a.add)[0] : null;
    return { n: hist.length, nextYm, nextM: +nm, years: sameMonths.length, nMonths, firstYm: months[0] || null, lastYm: months[nMonths - 1] || null, S, top, byMonth,
      totalAvg: nMonths ? U.sum(hist, o => o.add) / nMonths : 0,
      totalSame: sameMonths.length ? U.sum(hist.filter(o => o.ym.slice(5, 7) === nm), o => o.add) / sameMonths.length : 0, ex, sameMonths,
      key: { type: 'rank', label: '来月の山（同じ月の平均÷月の平均）', items: rankItems(S, x => x.ratio) } };
  };

  // No.67 伸ばす商品と、値上げか取扱いを見直す商品はどれか
  C[67] = function (P, period) {
    const cur = curOf(P, period), p0 = U.prevOf(period);
    const prev = P.ord.filter(o => U.inP(p0, o.day) && o.timed);
    const tRate = IW.K.K4_addRate(cur), tPerH = IW.K.K6_perHour(cur), tGrowth = IW.K.K11_growth(U.sum(cur, o => o.add), U.sum(prev, o => o.add));
    const S = catStats(cur).map(strip).map(x => {
      const add0 = U.sum(prev.filter(o => o.cat === x.n), o => o.add);
      const growth = add0 > 0 ? x.add / add0 : null;
      const okRate = x.rate >= tRate, okPerH = x.perH >= tPerH, okGrowth = growth == null ? true : growth >= tGrowth;
      const score = (okRate ? 1 : 0) + (okPerH ? 1 : 0) + (okGrowth ? 1 : 0);
      return { ...x, add0, growth, isNew: growth == null, okRate, okPerH, okGrowth, score, verdict: score === 3 ? '伸ばす' : score <= 1 ? '見直す' : '維持' };
    }).sort((a, b) => b.score - a.score || b.perH - a.perH);
    const up = S.filter(x => x.verdict === '伸ばす'), down = S.filter(x => x.verdict === '見直す');
    const exOf = c => c ? cur.filter(o => o.cat === c.n).sort((x, y) => Math.abs(x.perH - c.perH) - Math.abs(y.perH - c.perH))[0] : null;
    return { n: cur.length, S, tRate, tPerH, tGrowth, up, keep: S.filter(x => x.verdict === '維持'), down, label0: p0.label,
      exUp: exOf(up[0] || S[0]), exDown: exOf(down[down.length - 1] || S[S.length - 1]),
      key: { type: 'rank', label: '3つの物差しの合格数', items: rankItems(S, x => x.score) } };
  };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

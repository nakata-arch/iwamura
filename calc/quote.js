/* 計算：切り口「見積」（No.6, 12, 18, 24, 30, 36, 42, 48, 54, 60, 66, 72）
   どの関数も (P, period) を受け取り、結果のオブジェクトを返す。P は IW.prepare(data) の戻り値。
   見せ方（文や図）はここに書かない。 */
(function (IW) {
  'use strict';
  const U = IW.util, K = IW.K;
  const C = IW.calc = IW.calc || {};

  const TARGET_RATE = 0.40;      // 加工高率の目標（仮。岩村様が決める）
  const PRICE_LIST_MIN = 10;     // 価格表にするのに要る見積の件数（仮）
  const FAST_DAYS = 1;           // 「早い回答」とみなす日数（依頼の翌日まで）
  const MIN_COMPARE = 10;        // 前年と比べるのに要る、結果が出た見積の件数（両方の年）

  const qIn = (P, p) => P.quotes.filter(q => U.inP(p, q.day));
  const oIn = (P, p) => P.ord.filter(o => U.inP(p, o.day) && o.timed);
  const cats = P => (P.data.categories || []).slice();
  const ordered = (P, names) => { const c = cats(P); return [...names].sort((a, b) => (c.indexOf(a) < 0 ? 99 : c.indexOf(a)) - (c.indexOf(b) < 0 ? 99 : c.indexOf(b))) };
  const winOf = qs => K.K14_winRate(qs);
  const months = p => { const out = []; let m = U.ym(p.from); const end = U.ym(p.to); while (m <= end) { out.push(m); m = U.addMonths(m, 1) } return out };
  const ansDays = q => q.ansDay - q.day;
  const unit = q => q.amount / q.qty;
  const rankItems = (rows, f, desc) => { const s = [...rows].sort((a, b) => desc ? f(b) - f(a) : f(a) - f(b)); return s.map((x, i) => ({ n: x.n, v: f(x), rank: i + 1 })) };

  // 見積の切り口ごとの集計（受注率・件数・金額）
  const quoteStats = (P, qs) => {
    const g = U.group(qs, q => q.cat);
    return ordered(P, [...g.keys()]).map(n => {
      const a = g.get(n), d = a.filter(q => q.decided), w = d.filter(q => q.won);
      return { n, all: a.length, cnt: d.length, won: w.length, lost: d.length - w.length, win: d.length ? w.length / d.length : NaN, amt: U.sum(d, q => q.amount), wonAmt: U.sum(w, q => q.amount) };
    });
  };

  // No.6 見積のうち、何%が受注になっているか
  C[6] = function (P, period) {
    const qs = qIn(P, period), d = qs.filter(q => q.decided);
    const S = quoteStats(P, qs).filter(s => s.cnt > 0);
    const win = winOf(qs), amtWin = U.sum(d, q => q.amount) ? U.sum(d.filter(q => q.won), q => q.amount) / U.sum(d, q => q.amount) : NaN;
    const byWin = [...S].sort((a, b) => b.win - a.win);
    const sample = { won: d.find(q => q.won && q.order), lost: d.find(q => !q.won) };
    return { n: d.length, pending: qs.length - d.length, won: d.filter(q => q.won).length, win, amtWin, amt: U.sum(d, q => q.amount), S, best: byWin[0], worst: byWin[byWin.length - 1], sample,
      key: { type: 'rate', label: '受注率', items: S.map(s => ({ n: s.n, v: s.win })) } };
  };

  // No.12 受注になった見積の金額は、上位何件に集中しているか
  C[12] = function (P, period) {
    const w = qIn(P, period).filter(q => q.won).sort((a, b) => b.amount - a.amount);
    const tot = U.sum(w, q => q.amount);
    let acc = 0;
    const rows = w.map((q, i) => { const before = tot ? acc / tot : 0; acc += q.amount; return { ...q, i: i + 1, share: tot ? q.amount / tot : 0, cum: tot ? acc / tot : 0, cls: before < .8 ? 'A' : before < .95 ? 'B' : 'C' } });
    const cls = ['A', 'B', 'C'].map(c => { const a = rows.filter(r => r.cls === c); return { n: c, cnt: a.length, amt: U.sum(a, r => r.amount), share: tot ? U.sum(a, r => r.amount) / tot : 0, cntShare: rows.length ? a.length / rows.length : 0 } });
    const top20n = Math.min(20, rows.length), top20 = tot ? U.sum(rows.slice(0, top20n), r => r.amount) / tot : NaN;
    const p20n = Math.max(1, Math.round(rows.length * .2)), top20pct = tot ? U.sum(rows.slice(0, p20n), r => r.amount) / tot : NaN;
    // 10等分した帯ごとの金額（図）
    const deciles = []; for (let k = 0; k < 10 && rows.length; k++) { const a = rows.slice(Math.floor(rows.length * k / 10), Math.floor(rows.length * (k + 1) / 10)); deciles.push({ n: `${k * 10 + 10}%`, v: U.sum(a, r => r.amount) }) }
    // A の見積の商品分類
    const aCats = [...U.group(rows.filter(r => r.cls === 'A'), r => r.cat)].map(([n, a]) => ({ n, cnt: a.length, amt: U.sum(a, r => r.amount) })).sort((a, b) => b.amt - a.amt);
    return { n: rows.length, tot, rows, cls, top20n, top20, p20n, top20pct, deciles, aCats, avgA: cls[0].cnt ? cls[0].amt / cls[0].cnt : 0, avgC: cls[2].cnt ? cls[2].amt / cls[2].cnt : (cls[1].cnt ? cls[1].amt / cls[1].cnt : 0),
      key: { type: 'rate', label: '上位20%の見積が占める受注額の割合', items: [{ n: '上位20%の見積の割合', v: top20pct }, { n: 'Aの見積の件数の割合', v: cls[0].cntShare }] } };
  };

  // No.18 受注した案件は、加工高率の目標を満たしているか
  C[18] = function (P, period) {
    const os = oIn(P, period).filter(o => o.quote);
    const below = os.filter(o => o.rate < TARGET_RATE);
    const g = U.group(os, o => o.cat);
    const S = ordered(P, [...g.keys()]).map(n => { const a = g.get(n), b = a.filter(o => o.rate < TARGET_RATE); return { n, cnt: a.length, below: b.length, share: a.length ? b.length / a.length : NaN, rate: K.K4_addRate(a), lostAdd: U.sum(b, o => TARGET_RATE * o.sales - o.add) } });
    const bands = []; for (let k = 0; k < 8; k++) { const lo = k / 10, hi = k === 7 ? 9 : (k + 1) / 10; bands.push({ n: k === 7 ? '70%〜' : `${k * 10}%台`, lo, v: os.filter(o => o.rate >= lo && o.rate < hi).length + (k === 0 ? os.filter(o => o.rate < 0).length : 0) }) }
    const worst = [...S].filter(s => s.cnt >= 3).sort((a, b) => b.share - a.share)[0] || S[0];
    const shortfall = U.sum(below, o => TARGET_RATE * o.sales - o.add);
    const ex = [...below].sort((a, b) => a.rate - b.rate)[0] || null;
    const ok = os.filter(o => o.rate >= TARGET_RATE).sort((a, b) => b.sales - a.sales)[0] || null;
    const byInd = [...U.group(os, o => o.ind)].map(([n, a]) => ({ n, cnt: a.length, share: a.filter(o => o.rate < TARGET_RATE).length / a.length })).sort((a, b) => b.share - a.share);
    return { target: TARGET_RATE, n: os.length, below: below.length, share: os.length ? below.length / os.length : NaN, rate: K.K4_addRate(os), S, bands, worst, shortfall, ex, ok, worstInd: byInd[0],
      key: { type: 'rate', label: '目標を下回る受注の割合', items: S.map(s => ({ n: s.n, v: s.share })) } };
  };

  // No.24 見積1件あたり、どれだけかかっているか（日数と件数）
  C[24] = function (P, period) {
    const qs = qIn(P, period);
    const ms = months(period);
    const monthly = ms.map(m => ({ n: (+m.slice(5, 7)) + '月', ym: m, v: qs.filter(q => q.requestDate.slice(0, 7) === m).length }));
    const g = U.group(qs, q => q.cat);
    const S = ordered(P, [...g.keys()]).map(n => { const a = g.get(n); return { n, cnt: a.length, perMonth: a.length / ms.length, days: U.avg(a, ansDays), same: a.filter(q => ansDays(q) === 0).length / a.length, slow: a.filter(q => ansDays(q) >= 3).length / a.length } });
    const bySlow = [...S].sort((a, b) => b.days - a.days);
    const peak = [...monthly].sort((a, b) => b.v - a.v)[0];
    const ex = [...qs].filter(q => q.decided).sort((a, b) => ansDays(b) - ansDays(a))[0] || null;
    const ex2 = [...qs].filter(q => q.decided && ansDays(q) === 0)[0] || null;
    return { n: qs.length, months: ms.length, perMonth: qs.length / ms.length, days: U.avg(qs, ansDays), same: qs.length ? qs.filter(q => ansDays(q) === 0).length / qs.length : NaN, S, slowest: bySlow[0], fastest: bySlow[bySlow.length - 1], monthly, peak, ex, ex2,
      key: { type: 'rank', label: '回答までの平均日数（短い順）', items: rankItems(S, s => s.days, false) } };
  };

  // No.30 見積から受注になる割合は、前年より上がったか
  C[30] = function (P, period) {
    const p0 = U.prevOf(period);
    const cur = qIn(P, period), prev = qIn(P, p0);
    const curS = quoteStats(P, cur), prevS = quoteStats(P, prev);
    const names = ordered(P, [...new Set([...curS, ...prevS].map(s => s.n))]);
    const S = names.map(n => { const c = curS.find(s => s.n === n) || { cnt: 0, won: 0, win: NaN }, p = prevS.find(s => s.n === n) || { cnt: 0, won: 0, win: NaN }; return { n, cnt: c.cnt, won: c.won, win: c.win, cnt0: p.cnt, win0: p.win, diff: c.cnt >= MIN_COMPARE && p.cnt >= MIN_COMPARE ? c.win - p.win : NaN } }).filter(s => s.cnt > 0 || s.cnt0 > 0);
    const ms = [...months(p0), ...months(period)];
    const all = [...prev, ...cur];
    const monthly = ms.map(m => { const a = all.filter(q => q.requestDate.slice(0, 7) === m); return { n: (+m.slice(5, 7)) + '月', ym: m, v: winOf(a), cur: m >= U.ym(period.from) } });
    const comp = S.filter(s => isFinite(s.diff));
    const up = [...comp].sort((a, b) => b.diff - a.diff);
    const win = winOf(cur), win0 = winOf(prev);
    const dc = cur.filter(q => q.decided), dp = prev.filter(q => q.decided);
    return { win, win0, diff: win - win0, n: dc.length, n0: dp.length, won: dc.filter(q => q.won).length, won0: dp.filter(q => q.won).length, S, monthly, mostUp: up[0], mostDown: up[up.length - 1], upCount: comp.filter(s => s.diff > 0).length, comp: comp.length, label: period.label, label0: p0.label, minCompare: MIN_COMPARE,
      key: { type: 'rate', label: '受注率（直近12か月）', items: S.filter(s => s.cnt > 0).map(s => ({ n: s.n, v: s.win })) } };
  };

  // No.36 見積の依頼から回答まで、何日かかっているか
  C[36] = function (P, period) {
    const qs = qIn(P, period), d = qs.filter(q => q.decided);
    const g = U.group(d, q => q.cat);
    const S = ordered(P, [...g.keys()]).map(n => { const a = g.get(n); return { n, cnt: a.length, days: U.avg(a, ansDays), med: U.median(a.map(ansDays)), slow: a.filter(q => ansDays(q) >= 3).length / a.length, win: winOf(a) } });
    const fast = d.filter(q => ansDays(q) <= FAST_DAYS), slow = d.filter(q => ansDays(q) > FAST_DAYS);
    const buckets = [[0, 0, '当日'], [1, 1, '翌日'], [2, 2, '2日'], [3, 4, '3〜4日'], [5, 999, '5日以上']].map(([lo, hi, n]) => { const a = d.filter(q => ansDays(q) >= lo && ansDays(q) <= hi); return { n, cnt: a.length, win: winOf(a) } });
    const bySlow = [...S].sort((a, b) => b.days - a.days);
    const exSlow = [...d].filter(q => !q.won).sort((a, b) => ansDays(b) - ansDays(a))[0] || null;
    const exFast = [...d].filter(q => q.won && ansDays(q) <= FAST_DAYS).sort((a, b) => b.amount - a.amount)[0] || null;
    return { n: d.length, days: U.avg(d, ansDays), S, fast: { cnt: fast.length, win: winOf(fast) }, slow: { cnt: slow.length, win: winOf(slow) }, buckets, slowest: bySlow[0], fastest: bySlow[bySlow.length - 1], exSlow, exFast, fastDays: FAST_DAYS,
      key: { type: 'rank', label: '回答までの平均日数（短い順）', items: rankItems(S, s => s.days, false) } };
  };

  // No.42 見積の外部支払額と、実際の外部支払額はずれていないか
  C[42] = function (P, period) {
    const os = oIn(P, period).filter(o => o.estOut);
    const g = U.group(os, o => o.cat);
    const S = ordered(P, [...g.keys()]).map(n => { const a = g.get(n), e = U.sum(a, o => o.estOut), r = U.sum(a, o => o.out); return { n, cnt: a.length, est: e, act: r, ratio: e ? r / e : NaN, gap: r - e, over: a.filter(o => o.out > o.estOut).length / a.length } });
    const est = U.sum(os, o => o.estOut), act = U.sum(os, o => o.out);
    const byRatio = [...S].sort((a, b) => b.ratio - a.ratio);
    const ex = [...os].sort((a, b) => (b.out - b.estOut) - (a.out - a.estOut))[0] || null;
    const ex2 = [...os].sort((a, b) => (a.out / a.estOut) - (b.out / b.estOut))[0] || null;
    // 見込みどおりなら加工高はいくら多かったか
    return { n: os.length, est, act, ratio: est ? act / est : NaN, gap: act - est, over: os.length ? os.filter(o => o.out > o.estOut).length / os.length : NaN, S, worst: byRatio[0], best: byRatio[byRatio.length - 1], ex, ex2, rateLoss: K.K1_sales(os) ? (act - est) / K.K1_sales(os) : NaN,
      key: { type: 'rank', label: '外部支払額の見込みとのずれ（小さい順）', items: rankItems(S, s => s.ratio, false) } };
  };

  // 1個あたり見積額の揺れ（No.48・No.72 で共通）
  const unitStats = (P, qs) => {
    const g = U.group(qs, q => q.cat);
    return ordered(P, [...g.keys()]).map(n => { const a = g.get(n), us = a.map(unit); return { n, cnt: a.length, mean: U.avg(us), med: U.median(us), min: Math.min(...us), max: Math.max(...us), cv: U.cv(us), mm: Math.min(...us) ? Math.max(...us) / Math.min(...us) : NaN, a } });
  };

  // No.48 同じ商品分類で、見積額はどれだけ揺れるか
  C[48] = function (P, period) {
    const qs = qIn(P, period);
    const S = unitStats(P, qs).map(({ a, ...s }) => s).filter(s => s.cnt >= 2);
    const byCv = [...S].sort((a, b) => b.cv - a.cv);
    const top = byCv[0], low = byCv[byCv.length - 1];
    let pair = null;
    if (top) { const a = qs.filter(q => q.cat === top.n).sort((x, y) => unit(x) - unit(y)); pair = { lo: a[0], hi: a[a.length - 1] } }
    return { n: qs.length, S, top, low, pair, overallCv: U.avg(S, s => s.cv),
      key: { type: 'rank', label: '1個あたり見積額の揺れ（大きい順）', items: rankItems(S, s => s.cv, true) } };
  };

  // No.54 受注率が高く、しかも加工高率も高い見積の条件は何か
  C[54] = function (P, period) {
    const qs = qIn(P, period).filter(q => q.decided);
    const cells = [];
    U.group(qs, q => q.cat).forEach((a, cat) => {
      const med = U.median(a.map(q => q.qty));
      [['少ない', q => q.qty <= med], ['多い', q => q.qty > med]].forEach(([band, f]) => {
        const b = a.filter(f); if (!b.length) return;
        const os = b.filter(q => q.won && q.order).map(q => P.ordBy.get(q.order)).filter(o => o && o.sales);
        const win = winOf(b), rate = os.length ? K.K4_addRate(os) : NaN;
        cells.push({ n: `${cat}・${band}（${band === '少ない' ? Math.round(med).toLocaleString('ja-JP') + '個まで' : Math.round(med).toLocaleString('ja-JP') + '個超'}）`, cat, band, med, cnt: b.length, won: b.filter(q => q.won).length, win, rate, score: isFinite(rate) ? win * rate : NaN, add: U.sum(os, o => o.add) });
      });
    });
    const valid = cells.filter(c => isFinite(c.score)).sort((a, b) => b.score - a.score);
    const mw = winOf(qs), wonOs = qs.filter(q => q.won && q.order).map(q => P.ordBy.get(q.order)).filter(Boolean);
    const mr = wonOs.length ? K.K4_addRate(wonOs) : NaN;
    const best = valid[0] || null, worst = valid[valid.length - 1] || null;
    const both = valid.filter(c => c.win >= mw && c.rate >= mr);
    const ex = best ? qs.find(q => q.cat === best.cat && (best.band === '少ない' ? q.qty <= best.med : q.qty > best.med) && q.won && q.order) : null;
    const exL = best ? qs.find(q => q.cat === best.cat && (best.band === '少ない' ? q.qty <= best.med : q.qty > best.med) && !q.won) : null;
    return { n: qs.length, cells: valid, mw, mr, best, worst, both, ex: ex ? { q: ex, o: P.ordBy.get(ex.order) } : null, exL,
      key: { type: 'rank', label: '受注率×加工高率', items: valid.map((c, i) => ({ n: c.n, v: c.score, rank: i + 1 })) } };
  };

  // No.60 値上げした商品で、注文の数と加工高はどう変わったか
  C[60] = function (P, period) {
    const revs = (P.data.priceRevisions || []).filter(r => IW.dates.dayOf(r.date) <= period.to).sort((a, b) => a.date < b.date ? 1 : -1);
    const rev = revs[0];
    if (!rev) return { none: true, key: { type: 'rate', label: '値上げ後の受注率', items: [] } };
    const rd = IW.dates.dayOf(rev.date), rm = rev.date.slice(0, 7);
    const pb = { from: U.monthStart(U.addMonths(rm, -6)), to: rd - 1 };
    const pa = { from: rd, to: Math.min(period.to, U.monthStart(U.addMonths(rm, 6)) - 1) };
    const aMonths = Math.round((pa.to - pa.from + 1) / 30.4);
    const side = (p, f) => {
      const os = P.ord.filter(o => U.inP(p, o.day) && o.timed && f(o.cat)), qs = P.quotes.filter(q => U.inP(p, q.day) && f(q.cat));
      return { cnt: os.length, qty: U.sum(os, o => o.q), sales: K.K1_sales(os), add: K.K3_add(os), rate: K.K4_addRate(os), unit: K.K19_unitPrice(K.K1_sales(os), U.sum(os, o => o.q)), win: winOf(qs), qn: qs.filter(q => q.decided).length, qunit: qs.length ? U.avg(qs, unit) : NaN };
    };
    const isC = c => c === rev.cat, notC = c => c !== rev.cat;
    const before = side(pb, isC), after = side(pa, isC), obefore = side(pb, notC), oafter = side(pa, notC);
    const ms = []; let m = U.addMonths(rm, -6); for (let k = 0; k < 12; k++) { if (U.monthStart(m) > period.to) break; ms.push(m); m = U.addMonths(m, 1) }
    const monthly = ms.map(x => { const r = U.monthRange(x); const os = P.ord.filter(o => U.inP(r, o.day) && o.timed && isC(o.cat)); return { n: (+x.slice(5, 7)) + '月', ym: x, v: K.K3_add(os), after: x >= rm, cnt: os.length } });
    const g = (a, b) => b ? a / b - 1 : NaN;
    const exB = P.ord.filter(o => U.inP(pb, o.day) && o.timed && isC(o.cat)).sort((x, y) => y.day - x.day)[0] || null;
    const exA = P.ord.filter(o => U.inP(pa, o.day) && o.timed && isC(o.cat)).sort((x, y) => x.day - y.day)[0] || null;
    return { rev, pb, pa, aMonths, before, after, obefore, oafter, monthly, cntChg: g(after.cnt, before.cnt), addChg: g(after.add, before.add), unitChg: g(after.unit, before.unit), qunitChg: g(after.qunit, before.qunit), otherAddChg: g(oafter.add, obefore.add), winDiff: after.win - before.win, exB, exA,
      key: { type: 'rate', label: '値上げした商品の受注率と加工高率', items: [{ n: '受注率（値上げ後）', v: after.win }, { n: '加工高率（値上げ後）', v: after.rate }] } };
  };

  // No.66 この見積は、受注になりそうか
  C[66] = function (P, period) {
    const hist = P.quotes.filter(q => q.decided && q.day <= period.to && q.day >= period.from - 365);
    const open = P.quotes.filter(q => q.status === '回答待ち');
    const rate = (f) => { const a = hist.filter(f); return { n: a.length, p: a.length ? a.filter(q => q.won).length / a.length : NaN } };
    const base = winOf(hist);
    const rows = open.map(q => {
      let b = rate(h => h.cust === q.cust && h.cat === q.cat), basis = '同じ顧客・同じ商品';
      if (b.n < 2) { b = rate(h => h.cust === q.cust); basis = '同じ顧客'; }
      if (b.n < 2) { b = rate(h => h.cat === q.cat); basis = '同じ商品'; }
      if (b.n < 1) { b = { n: hist.length, p: base }; basis = '全体'; }
      return { ...q, p: b.p, basis, basisN: b.n, exp: q.amount * b.p };
    }).sort((a, b) => b.p - a.p || b.amount - a.amount);
    const high = rows.filter(r => r.p >= .6), low = rows.filter(r => r.p < .4);
    const ex = rows[0] || null;
    const exHist = ex ? hist.filter(h => ex.basis === '同じ顧客・同じ商品' ? h.cust === ex.cust && h.cat === ex.cat : ex.basis === '同じ顧客' ? h.cust === ex.cust : ex.basis === '同じ商品' ? h.cat === ex.cat : true) : [];
    return { nOpen: rows.length, nHist: hist.length, base, rows, high, low, amt: U.sum(rows, r => r.amount), exp: U.sum(rows, r => r.exp), highAmt: U.sum(high, r => r.amount), ex, exWon: exHist.filter(h => h.won).length, exN: exHist.length,
      key: { type: 'rank', label: '受注の見込み（高い順）', items: rows.map((r, i) => ({ n: r.no, v: r.p, rank: i + 1 })) } };
  };

  // No.72 標準価格表にして即答できる商品はどれか
  C[72] = function (P, period) {
    const qs = qIn(P, period);
    // 判定（仮）：見積が PRICE_LIST_MIN 件以上で、揺れが分類の中央値以下
    const S0 = unitStats(P, qs).filter(s => s.cnt >= 2);
    const cvMed = U.median(S0.map(s => s.cv));
    const S = S0.map(({ a, ...s }) => ({ ...s, days: U.avg(a, ansDays), ok: s.cnt >= PRICE_LIST_MIN && s.cv <= cvMed }));
    const okList = S.filter(s => s.ok).sort((a, b) => a.cv - b.cv);
    const byCv = [...S].sort((a, b) => a.cv - b.cv);
    const okCnt = U.sum(okList, s => s.cnt);
    const ex = okList[0] ? qs.filter(q => q.cat === okList[0].n).sort((a, b) => Math.abs(unit(a) - okList[0].med) - Math.abs(unit(b) - okList[0].med)).slice(0, 2) : [];
    return { n: qs.length, S, okList, byCv, okCnt, okShare: qs.length ? okCnt / qs.length : NaN, okDays: okCnt ? U.sum(okList, s => s.days * s.cnt) / okCnt : NaN, cvMed, minN: PRICE_LIST_MIN, ex,
      key: { type: 'rank', label: '1個あたり見積額の揺れ（小さい順）', items: rankItems(S, s => s.cv, false) } };
  };

  C._quote = { TARGET_RATE, PRICE_LIST_MIN, FAST_DAYS, unit, ansDays };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

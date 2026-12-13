/* 計算：切り口「機械・工程」（No.4, 10, 16, 22, 28, 34, 40, 46, 52, 58, 64, 70）
   どの関数も (P, period) を受け取り、結果のオブジェクトを返す。見せ方はここに書かない。 */
(function (IW) {
  'use strict';
  const U = IW.util, K = IW.K;
  const C = IW.calc = IW.calc || {};
  const cur = (P, p) => P.ord.filter(o => U.inP(p, o.day) && o.timed);
  const days = p => p.to - p.from + 1;
  const strip = s => { const { a, ...x } = s; return x };
  // 機械ごとの集計（機械台帳にある機械は、受注がなくても行を出す）
  const byMachine = (P, arr) => {
    const m = new Map(U.stats(arr, o => o.machine).map(s => [s.n, s]));
    return P.data.machines.map(mc => m.get(mc.name) || { n: mc.name, a: [], cnt: 0, sales: 0, out: 0, add: 0, min: 0, su: 0, rate: NaN, hours: 0, perH: NaN })
      .map(s => ({ ...s, process: (P.mach.get(s.n) || {}).process || '' }));
  };
  // 累計の割合で A・B・C（その行の手前までの累計が8割未満なら A、95%未満なら B）
  const abc = (rows, f) => {
    const tot = U.sum(rows, f) || 1; let acc = 0;
    return rows.map(r => { const before = acc / tot; acc += f(r); return { ...r, share: f(r) / tot, cum: acc / tot, cls: before < .8 ? 'A' : before < .95 ? 'B' : 'C' } });
  };

  // No.4 どの機械が、稼働時間の何%を使っているか
  C[4] = function (P, period) {
    const a = cur(P, period), tot = U.sum(a, o => o.min);
    const S = byMachine(P, a).map(strip).map(s => ({ ...s, share: tot ? s.min / tot : 0 })).sort((x, y) => y.min - x.min);
    const top = S[0];
    const sample = top && a.filter(o => o.machine === top.n).sort((x, y) => y.min - x.min)[0];
    return { n: a.length, totalH: tot / 60, S, top, sample,
      key: { type: 'rate', label: '稼働時間の割合', items: S.map((s, i) => ({ n: s.n, v: s.share, rank: i + 1 })) } };
  };

  // No.10 加工高の多くを生んでいる機械はどれか（ABC）
  C[10] = function (P, period) {
    const a = cur(P, period), tot = U.sum(a, o => o.add);
    const S = abc(byMachine(P, a).map(strip).sort((x, y) => y.add - x.add), s => s.add);
    const A = S.filter(s => s.cls === 'A');
    const hourShare = s => { const t = U.sum(S, x => x.min); return t ? s.min / t : 0 };
    const sample = S[0] && a.filter(o => o.machine === S[0].n).sort((x, y) => y.add - x.add)[0];
    return { n: a.length, totalAdd: tot, S, A, aShare: U.sum(A, s => s.share), aHourShare: U.sum(A, s => hourShare(s)), hourShare, sample,
      key: { type: 'rank', label: '加工高', items: S.map((s, i) => ({ n: s.n, v: s.add, rank: i + 1 })) } };
  };

  // No.16 機械の稼働率と、段取りの割合
  C[16] = function (P, period) {
    const a = cur(P, period), dd = days(period);
    const S = byMachine(P, a).map(strip).map(s => {
      const mc = P.mach.get(s.n); const cap = mc.hoursPerDay * mc.daysPerYear * dd / 365;
      return { ...s, cap, util: K.K8_utilization(s.hours, mc, dd), setup: s.min ? s.su / s.min : 0, free: cap - s.hours };
    }).sort((x, y) => y.util - x.util);
    const totCap = U.sum(S, s => s.cap), totH = U.sum(S, s => s.hours);
    const low = S[S.length - 1], high = S[0];
    const setupTop = [...S].sort((x, y) => y.setup - x.setup)[0];
    const sample = low && a.filter(o => o.machine === low.n).sort((x, y) => y.min - x.min)[0];
    return { n: a.length, days: dd, S, high, low, setupTop, util: totCap ? totH / totCap : 0, setup: K.K7_setupShare(a) || 0, sample,
      key: { type: 'rate', label: '稼働率', items: S.map((s, i) => ({ n: s.n, v: s.util, rank: i + 1 })) } };
  };

  // No.22 機械ごとの1時間あたり加工高
  C[22] = function (P, period) {
    const a = cur(P, period);
    const S = byMachine(P, a).map(strip).filter(s => s.min > 0).sort((x, y) => y.perH - x.perH);
    const avgPerH = K.K6_perHour(a) || 0;
    const top = S[0], bot = S[S.length - 1];
    const sTop = top && a.filter(o => o.machine === top.n).sort((x, y) => y.perH - x.perH)[Math.floor(a.filter(o => o.machine === top.n).length / 2)];
    const sBot = bot && bot !== top ? a.filter(o => o.machine === bot.n).sort((x, y) => y.perH - x.perH)[Math.floor(a.filter(o => o.machine === bot.n).length / 2)] : null;
    return { n: a.length, S, top, bot, avgPerH, ratio: bot && bot.perH ? top.perH / bot.perH : 1, sTop, sBot,
      key: { type: 'rank', label: '1時間あたり加工高', items: S.map((s, i) => ({ n: s.n, v: s.perH, rank: i + 1 })) } };
  };

  // No.28 段取りの時間は、前年より減ったか
  C[28] = function (P, period) {
    const a = cur(P, period), p0 = U.prevOf(period), b = cur(P, p0);
    const m1 = byMachine(P, a), m0 = byMachine(P, b);
    const S = m1.map((s, i) => {
      const t = m0[i];
      return { n: s.n, cnt: s.cnt, su: s.su, su0: t.su, cnt0: t.cnt, per: s.cnt ? s.su / s.cnt : 0, per0: t.cnt ? t.su / t.cnt : 0, share: s.min ? s.su / s.min : 0, share0: t.min ? t.su / t.min : 0 };
    }).map(s => ({ ...s, g: s.su0 ? s.su / s.su0 : NaN, gPer: s.per0 ? s.per / s.per0 : NaN }));
    const su = U.sum(a, o => o.su), su0 = U.sum(b, o => o.su);
    const per = a.length ? su / a.length : 0, per0 = b.length ? su0 / b.length : 0;
    const months = [];
    for (let k = 11; k >= 0; k--) { const ymS = U.addMonths(U.endYm(period), -k), r = U.monthRange(ymS), r0 = U.monthRange(U.addMonths(ymS, -12)); months.push({ ym: ymS, su: U.sum(a.filter(o => U.inP(r, o.day)), o => o.su), su0: U.sum(b.filter(o => U.inP(r0, o.day)), o => o.su) }) }
    const ok = S.filter(s => s.cnt && s.cnt0);
    const best = [...ok].sort((x, y) => x.gPer - y.gPer)[0], worst = [...ok].sort((x, y) => y.gPer - x.gPer)[0];
    const sample = best ? [a.filter(o => o.machine === best.n).sort((x, y) => x.day - y.day).slice(-1)[0], b.filter(o => o.machine === best.n).sort((x, y) => x.day - y.day).slice(-1)[0]] : [];
    return { n: a.length, n0: b.length, p0, S, su, su0, monthAvg: su / 12, monthAvg0: su0 / 12, g: su0 ? su / su0 : NaN, per, per0, gPer: per0 ? per / per0 : NaN, share: K.K7_setupShare(a) || 0, share0: K.K7_setupShare(b) || 0, months, best, worst, sample: sample.filter(Boolean),
      key: { type: 'rate', label: '段取りの割合', items: S.map((s, i) => ({ n: s.n, v: s.share, rank: i + 1 })) } };
  };

  // No.34 受注から納品まで、工程ごとに何日かかっているか
  C[34] = function (P, period) {
    const a = cur(P, period).filter(o => o.leadDays != null && o.startDay != null);
    const row = (n, g) => ({ n, cnt: g.length, wait: U.avg(g, o => o.startDay - o.day), work: U.avg(g, o => o.endDay - o.startDay + 1), after: U.avg(g, o => o.delivDay - o.endDay - 1), lead: U.avg(g, o => o.leadDays), late: g.length ? g.filter(o => o.delivDay > o.dueDay).length / g.length : 0 });
    const S = [...U.group(a, o => o.process)].map(([n, g]) => row(n, g)).sort((x, y) => y.lead - x.lead);
    const all = row('全体', a);
    const slow = S[0], fast = S[S.length - 1];
    const waitTop = [...S].sort((x, y) => y.wait - x.wait)[0];
    const sample = slow ? a.filter(o => o.process === slow.n).sort((x, y) => (y.startDay - y.day) - (x.startDay - x.day))[0] : null;
    return { n: a.length, S, all, slow, fast, waitTop, sample,
      key: { type: 'rank', label: '受注から納品までの日数', items: [...S].sort((x, y) => x.lead - y.lead).map((s, i) => ({ n: s.n, v: s.lead, rank: i + 1 })) } };
  };

  // No.40 見積の基準時間と、実際の時間はずれていないか（機械・工程ごと）
  C[40] = function (P, period) {
    const a = cur(P, period).filter(o => o.estMin);
    const S = byMachine(P, a).filter(s => s.cnt).map(s => {
      const est = U.sum(s.a, o => o.estMin), over = s.a.filter(o => o.min > o.estMin * 1.2).length;
      return { n: s.n, process: s.process, cnt: s.cnt, act: s.min, est, ratio: K.K15_planActual(s.min, est), overShare: s.cnt ? over / s.cnt : 0, lostAdd: s.min > est ? (s.min - est) / 60 * (s.perH || 0) : 0, perH: s.perH };
    }).sort((x, y) => y.ratio - x.ratio);
    const all = K.K15_planActual(U.sum(a, o => o.min), U.sum(a, o => o.estMin)) || 0;
    const worst = S[0], best = S[S.length - 1];
    const sample = worst ? a.filter(o => o.machine === worst.n).sort((x, y) => (y.min / y.estMin) - (x.min / x.estMin))[Math.min(1, a.filter(o => o.machine === worst.n).length - 1)] : null;
    return { n: a.length, S, all, worst, best, sample,
      key: { type: 'rank', label: '実際の時間÷基準時間', items: S.map((s, i) => ({ n: s.n, v: s.ratio, rank: i + 1 })) } };
  };

  // No.46 同じ機械・同じ商品で、段取り時間はどれだけ揺れるか
  C[46] = function (P, period) {
    const a = cur(P, period);
    const G = [...U.group(a, o => o.machine + '｜' + o.cat)].map(([k, g]) => {
      const su = g.map(o => o.su);
      return { n: k.replace('｜', '×'), machine: g[0].machine, cat: g[0].cat, cnt: g.length, mean: U.avg(su), sd: U.sd(su), cv: U.cv(su) || 0, min: Math.min(...su), max: Math.max(...su), a: g };
    });
    const thr = G.filter(g => g.cnt >= 5).length >= 3 ? 5 : 2;
    const S = G.filter(g => g.cnt >= thr).sort((x, y) => y.cv - x.cv).map(({ a: g, ...x }) => ({ ...x, fast: g.reduce((m, o) => o.su < m.su ? o : m), slow: g.reduce((m, o) => o.su > m.su ? o : m) }));
    const top = S[0], stable = S[S.length - 1];
    // 長い段取りを平均までそろえたときに浮く時間
    const saved = U.sum(S, g => U.sum(a.filter(o => o.machine === g.machine && o.cat === g.cat), o => Math.max(0, o.su - g.mean)));
    return { n: a.length, thr, S, top, stable, saved,
      key: { type: 'rank', label: '段取り時間の揺れ', items: S.slice(0, 12).map((s, i) => ({ n: s.n, v: s.cv, rank: i + 1 })) } };
  };

  // No.52 商品×機械で、1時間あたり加工高はいくらか
  C[52] = function (P, period) {
    const a = cur(P, period);
    const cats = (P.data.categories || []).filter(c => a.some(o => o.cat === c));
    const machs = P.data.machines.map(m => m.name).filter(m => a.some(o => o.machine === m));
    const cells = [];
    cats.forEach(c => machs.forEach(m => { const g = a.filter(o => o.cat === c && o.machine === m); if (g.length) cells.push({ cat: c, machine: m, n: c + '×' + m, cnt: g.length, add: K.K3_add(g), hours: K.K5_hours(g), perH: K.K6_perHour(g) }) }));
    const cell = (c, m) => cells.find(x => x.cat === c && x.machine === m) || null;
    const S = [...cells].sort((x, y) => y.perH - x.perH);
    const top = S[0], bot = S[S.length - 1];
    // 同じ商品で機械によって差がある組
    const gaps = cats.map(c => { const cs = cells.filter(x => x.cat === c && x.cnt >= 2); if (cs.length < 2) return null; const s = [...cs].sort((x, y) => y.perH - x.perH); return { cat: c, best: s[0], worst: s[s.length - 1], ratio: s[0].perH / s[s.length - 1].perH } }).filter(Boolean).sort((x, y) => y.ratio - x.ratio);
    const gap = gaps[0] || null;
    const sample = gap ? [a.filter(o => o.cat === gap.cat && o.machine === gap.best.machine)[0], a.filter(o => o.cat === gap.cat && o.machine === gap.worst.machine)[0]] : (top ? [a.find(o => o.cat === top.cat && o.machine === top.machine)] : []);
    return { n: a.length, cats, machs, cells, cell, S, top, bot, gaps, gap, sample: sample.filter(Boolean),
      key: { type: 'rank', label: '1時間あたり加工高（商品×機械）', items: S.slice(0, 12).map((s, i) => ({ n: s.n, v: s.perH, rank: i + 1 })) } };
  };

  // No.58 残業の時間は、どの顧客・どの商品の仕事から生まれているか
  C[58] = function (P, period) {
    const a = cur(P, period), ot = U.sum(a, o => o.overtime);
    const agg = key => [...U.group(a.filter(o => o.overtime > 0), key)].map(([n, g]) => ({ n, cnt: g.length, ot: U.sum(g, o => o.overtime), rush: g.filter(o => o.rush).length, add: K.K3_add(g), perH: K.K6_perHour(g) })).map(x => ({ ...x, share: ot ? x.ot / ot : 0 })).sort((x, y) => y.ot - x.ot);
    const byCust = agg(o => o.cust), byCat = agg(o => o.cat);
    const rushOt = U.sum(a.filter(o => o.rush), o => o.overtime);
    const top3 = byCust.slice(0, 3);
    const custOrders = c => a.filter(o => o.cust === c);
    const custShareOfOrders = c => a.length ? custOrders(c).length / a.length : 0;
    const sample = byCust[0] ? a.filter(o => o.cust === byCust[0].n && o.overtime > 0).sort((x, y) => y.overtime - x.overtime)[0] : null;
    return { n: a.length, nOt: a.filter(o => o.overtime > 0).length, ot, rushOt, rushShare: ot ? rushOt / ot : 0, byCust, byCat, top3, top3Share: U.sum(top3, x => x.share), custShareOfOrders, sample,
      key: { type: 'rate', label: '残業の時間の割合（顧客）', items: byCust.slice(0, 10).map((s, i) => ({ n: s.n, v: s.share, rank: i + 1 })) } };
  };

  // No.64 来月、混みそうな工程はどれか
  C[64] = function (P, period) {
    const to = period.to, nextYm = U.addMonths(U.endYm(period), 1), nr = U.monthRange(nextYm), nd = nr.to - nr.from + 1;
    const a = cur(P, period);
    // 基準の日：データの取り出し日が来月の中にあればその日、なければ期間の終わり
    const asOf = P.data.asOf ? IW.dates.dayOf(P.data.asOf) : to;
    const T = asOf > to && asOf <= nr.to ? asOf : to;
    // 基準の日の時点でまだ機械にかけていない受注（受注残）
    const bl = P.ord.filter(o => o.day <= T && o.day >= to - 60 && (!o.timed || o.startDay > T)).map(o => ({ ...o, needMin: o.timed ? o.min : (o.estMin || 0) }));
    const rest = T > to ? (nr.to - T) / nd : 1; // 来月のうち、基準の日より後の割合
    const S = P.data.machines.map(mc => {
      const b = bl.filter(o => o.machine === mc.name);
      const cap = mc.hoursPerDay * mc.daysPerYear * nd / 365;
      const blH = U.sum(b, o => o.needMin) / 60;
      const usual = U.sum(a.filter(o => o.machine === mc.name), o => o.min) / 60 / 12; // 過去12か月の月平均（これから入る受注の目安）
      const load = blH + usual * rest; // 受注残＋残りの日数ぶんの、いつもの受注
      return { n: mc.name, process: mc.process, cnt: b.length, blH, usual, load, cap, ratio: cap ? load / cap : 0, blRatio: cap ? blH / cap : 0 };
    }).sort((x, y) => y.ratio - x.ratio);
    const top = S[0];
    const sample = top ? bl.filter(o => o.machine === top.n).sort((x, y) => y.needMin - x.needMin)[0] : null;
    return { n: bl.length, T, rest, next: nr, nextDays: nd, S, top, over: S.filter(s => s.ratio >= .9), blTotalH: U.sum(S, s => s.blH), sample,
      key: { type: 'rate', label: '来月の混み具合', items: S.map((s, i) => ({ n: s.n, v: s.ratio, rank: i + 1 })) } };
  };

  // No.70 同じ仕様をまとめて刷るべき案件はどれか
  C[70] = function (P, period) {
    const from = U.monthRange(U.addMonths(U.endYm(period), -1)).from;
    const a = cur(P, period).filter(o => o.dueDay >= from && o.dueDay <= period.to && o.paper);
    const GAP = 3, groups = [];
    U.group(a, o => o.machine + '｜' + o.paper + '｜' + o.colors).forEach(g => {
      const s = [...g].sort((x, y) => x.dueDay - y.dueDay); let cl = [s[0]];
      for (let i = 1; i < s.length; i++) { if (s[i].dueDay - cl[cl.length - 1].dueDay <= GAP) cl.push(s[i]); else { if (cl.length >= 2) groups.push(cl); cl = [s[i]] } }
      if (cl.length >= 2) groups.push(cl);
    });
    const G = groups.map(g => { const su = g.map(o => o.su); return { orders: g, machine: g[0].machine, paper: g[0].paper, colors: g[0].colors, cnt: g.length, saved: g.length - 1, savedMin: U.sum(su) - Math.max(...su), span: g[g.length - 1].dueDay - g[0].dueDay } })
      .sort((x, y) => y.savedMin - x.savedMin);
    const savedMin = U.sum(G, g => g.savedMin), savedTimes = U.sum(G, g => g.saved);
    const perH = K.K6_perHour(a) || 0;
    const inG = U.sum(G, g => g.cnt);
    return { n: a.length, from, G, top: G[0] || null, savedMin, savedTimes, inG, share: a.length ? inG / a.length : 0, perH, gain: savedMin / 60 * perH, gap: GAP,
      key: { type: 'rate', label: 'まとめられる案件の割合', items: [{ n: 'まとめられる案件の割合', v: a.length ? inG / a.length : 0, rank: 1 }] } };
  };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

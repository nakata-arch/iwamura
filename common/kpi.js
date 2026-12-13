/* 2層目：基本の数字20個と、受注1件ごとの表（全レポート共通）
   prepare(data) は、1層目の元データ（受注・発注・タイマー・見積・入金）を受注番号でつなぎ、
   受注1件ごとの行を作る。K1〜K20 は、その行の配列を受け取って数字を返す関数。
   どれも見本データにも実データにも同じように使える。 */
(function (IW) {
  'use strict';
  const { dayOf } = IW.dates;
  const sum = (a, f) => a.reduce((s, o) => s + (f ? f(o) : o), 0);
  const avg = (a, f) => a.length ? sum(a, f) / a.length : NaN;
  const group = (arr, key) => { const m = new Map(); arr.forEach(o => { const k = key(o); if (!m.has(k)) m.set(k, []); m.get(k).push(o) }); return m };
  const sd = (a) => { if (a.length < 2) return 0; const m = avg(a); return Math.sqrt(sum(a, x => (x - m) ** 2) / (a.length - 1)) };
  const cv = a => { const m = avg(a); return m ? sd(a) / m : NaN };
  const median = a => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2 };
  const normName = s => String(s).replace(/株式会社|有限会社|（本社）|\(本社\)/g, '').replace(/[\s　]/g, '');

  // ---------- 期間 ----------
  const ym = n => IW.dates.iso(n).slice(0, 7);
  const monthStart = s => dayOf(s.slice(0, 7) + '-01');
  const addMonths = (s, k) => { let y = +s.slice(0, 4), m = +s.slice(5, 7) - 1 + k; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + String(m + 1).padStart(2, '0') };
  const monthRange = s => ({ from: monthStart(s), to: monthStart(addMonths(s, 1)) - 1, label: (+s.slice(0, 4)) + '年' + (+s.slice(5, 7)) + '月' });
  // 月 s（'YYYY-MM'）で終わる12か月
  const last12 = s => ({ from: monthStart(addMonths(s, -11)), to: monthRange(s).to, label: (+addMonths(s, -11).slice(0, 4)) + '年' + (+addMonths(s, -11).slice(5, 7)) + '月〜' + monthRange(s).label });
  const prev12 = s => last12(addMonths(s, -12));
  const inP = (p, n) => n >= p.from && n <= p.to;
  // 期間 p の「その前の12か月」、p の終わりの月（'YYYY-MM'）
  const endYm = p => ym(p.to);
  const prevOf = p => prev12(endYm(p));

  // ---------- 受注1件ごとの行（2層目） ----------
  function prepare(data) {
    const custByName = new Map(data.customers.map(c => [c.name, c]));
    const seg = {}; Object.entries(data.segments || {}).forEach(([k, cats]) => cats.forEach(c => seg[c] = k));
    const posBy = group(data.pos, p => p.order), tmBy = new Map(data.timers.map(t => [t.order, t]));
    const qBy = new Map(data.quotes.filter(q => q.order).map(q => [q.order, q]));
    const invBy = new Map(data.invoices.map(i => [i.order, i]));
    const mach = new Map(data.machines.map(m => [m.name, m]));
    const ord = data.orders.map(o => {
      const ps = posBy.get(o.no) || [], t = tmBy.get(o.no), q = qBy.get(o.no), iv = invBy.get(o.no), c = custByName.get(o.cust) || {};
      const out = sum(ps, p => p.amount), os = ps.filter(p => p.kind === '外注');
      const su = t ? t.setupMin : 0, run = t ? t.runMin : 0, min = su + run;
      const r = {
        no: o.no, date: o.orderDate, day: dayOf(o.orderDate), ym: o.orderDate.slice(0, 7), cust: o.cust, ind: c.ind || '不明', cat: o.cat, seg: seg[o.cat] || '', q: o.qty,
        sales: o.sales, out, add: o.sales - out, outsrc: sum(os, p => p.amount), outWork: os[0] ? os[0].work : '', outPartner: os[0] ? os[0].partner : '',
        machine: t ? t.machine : (o.plannedMachine || ''), process: t ? t.process : ((mach.get(o.plannedMachine) || {}).process || ''), su, run, min, timed: !!t,
        startDay: t ? dayOf(t.startDate) : null, endDay: t ? dayOf(t.endDate) : null, overtime: t ? t.overtimeMin : 0,
        quote: q ? q.no : null, quoteAmt: q ? q.amount : null, estMin: q ? q.estMin : null, estOut: q ? q.estOut : null,
        invDay: iv ? dayOf(iv.invoiceDate) : null, paidDay: iv && iv.paidDate ? dayOf(iv.paidDate) : null,
        dueDay: dayOf(o.dueDate), delivDay: o.deliveredDate ? dayOf(o.deliveredDate) : null, rush: !!o.rush, backlog: !!o.backlog || !o.deliveredDate,
        paper: o.paper, colors: o.colors
      };
      r.rate = r.sales ? r.add / r.sales : NaN;
      r.hours = min / 60; r.perH = min ? r.add / (min / 60) : NaN;
      r.disc = r.quoteAmt ? (r.quoteAmt - r.sales) / r.quoteAmt : null;
      r.payDays = r.paidDay != null ? r.paidDay - r.invDay : null;
      r.leadDays = r.delivDay != null ? r.delivDay - r.day : null;
      r.waitDays = r.startDay != null ? r.startDay - r.day : null;
      return r;
    });
    const quotes = data.quotes.map(q => ({ ...q, day: dayOf(q.requestDate), ansDay: dayOf(q.answerDate), ind: (custByName.get(q.cust) || {}).ind || '不明', won: q.status === '受注', decided: q.status !== '回答待ち' }));
    const pos = data.pos.map(p => ({ ...p, promisedDay: dayOf(p.promisedDate), deliveredDay: p.deliveredDate ? dayOf(p.deliveredDate) : null, orderDay: null }));
    const ordBy = new Map(ord.map(o => [o.no, o]));
    pos.forEach(p => { const o = ordBy.get(p.order); if (o) { p.orderDay = o.day; p.cat = o.cat; p.cust = o.cust } });
    const lastMonth = data.lastDate.slice(0, 7);
    return { data, ord, quotes, pos, ordBy, custByName, mach, lastMonth, P: last12(lastMonth), P0: prev12(lastMonth) };
  }

  // ---------- 基本の数字20個 ----------
  const K = {
    K1_sales: a => sum(a, o => o.sales),                                   // 売上
    K2_outside: a => sum(a, o => o.out),                                   // 外部支払額
    K3_add: a => sum(a, o => o.add),                                       // 加工高
    K4_addRate: a => { const s = K.K1_sales(a); return s ? K.K3_add(a) / s : NaN },       // 加工高率
    K5_hours: a => sum(a, o => o.min) / 60,                                // 機械の時間（時間）
    K6_perHour: a => { const h = K.K5_hours(a); return h ? K.K3_add(a) / h : NaN },       // 1時間あたり加工高
    K7_setupShare: a => { const m = sum(a, o => o.min); return m ? sum(a, o => o.su) / m : NaN }, // 段取りの割合
    K8_utilization: (hours, machine, days) => hours / (machine.hoursPerDay * machine.daysPerYear * days / 365), // 稼働率
    K9_interval: a => { const ds = []; group(a, o => o.cust).forEach(g => { const s = g.map(o => o.day).sort((x, y) => x - y); for (let i = 1; i < s.length; i++) ds.push(s[i] - s[i - 1]) }); return { mean: avg(ds), median: median(ds), n: ds.length, list: ds } }, // 発注の間隔
    K10_repeat: a => { const g = group(a, o => o.cust); const n = g.size; let r = 0; g.forEach(x => { if (x.length >= 2) r++ }); return n ? r / n : NaN }, // 再注文率
    K11_growth: (cur, prev) => prev ? cur / prev : NaN,                    // 伸び率
    K12_buyRate: (buyers, total) => total ? buyers / total : NaN,          // 購入率
    K13_discount: a => { const b = a.filter(o => o.quoteAmt); const qa = sum(b, o => o.quoteAmt); return qa ? sum(b, o => o.quoteAmt - o.sales) / qa : NaN }, // 値引き率
    K14_winRate: qs => { const d = qs.filter(q => q.decided); return d.length ? d.filter(q => q.won).length / d.length : NaN }, // 受注率
    K15_planActual: (actual, plan) => plan ? actual / plan : NaN,          // 見込みと実績の差
    K16_payDays: a => avg(a.filter(o => o.payDays != null), o => o.payDays), // 入金までの日数
    K17_outsource: a => ({ unit: sum(a, o => o.q) ? sum(a, o => o.outsrc) / sum(a, o => o.q) : NaN, ratio: K.K1_sales(a) ? sum(a, o => o.outsrc) / K.K1_sales(a) : NaN }), // 外注の単価と比率
    K18_lead: a => { const b = a.filter(o => o.leadDays != null); return { lead: avg(b, o => o.leadDays), late: avg(b, o => Math.max(0, o.delivDay - o.dueDay)) } }, // 納期の日数と遅れ
    K19_unitPrice: (amount, qty) => qty ? amount / qty : NaN,               // 1個あたりの価格
    K20_conversion: (converted, total) => total ? converted / total : NaN   // 取引になった割合
  };
  const KPI_LIST = [
    ['K1', '売上', '受注金額の合計'], ['K2', '外部支払額', '用紙＋インキ・版＋外注＋配送の合計'], ['K3', '加工高', '売上−外部支払額'], ['K4', '加工高率', '加工高÷売上'],
    ['K5', '機械の時間', '段取り時間＋加工時間'], ['K6', '1時間あたり加工高', '加工高÷機械の時間'], ['K7', '段取りの割合', '段取り時間÷機械の時間'], ['K8', '稼働率', '機械の時間÷稼働できる時間'],
    ['K9', '発注の間隔', '同じ顧客の受注日の差の平均'], ['K10', '再注文率', '2回以上発注した顧客÷発注した顧客'], ['K11', '伸び率', '直近12か月÷その前の12か月'], ['K12', '購入率', 'その商品を買った顧客÷顧客数'],
    ['K13', '値引き率', '（見積金額−受注金額）÷見積金額'], ['K14', '受注率', '受注件数÷（受注＋失注の件数）'], ['K15', '見込みと実績の差', '実際の値÷見積の値'], ['K16', '入金までの日数', '入金日−請求日'],
    ['K17', '外注の単価と比率', '外注費÷数量、外注費÷売上'], ['K18', '納期の日数と遅れ', '納品日−受注日、納品日−納期'], ['K19', '1個あたりの価格', '金額÷数量'], ['K20', '取引になった割合', 'その後に受注した会社÷名刺交換した会社']];

  // よく使う集計：切り口ごとの基本の数字
  const stats = (arr, key) => [...group(arr, key)].map(([n, a]) => ({ n, a, cnt: a.length, sales: K.K1_sales(a), out: K.K2_outside(a), add: K.K3_add(a), min: sum(a, o => o.min), su: sum(a, o => o.su) }))
    .map(s => ({ ...s, rate: s.sales ? s.add / s.sales : NaN, hours: s.min / 60, perH: s.min ? s.add / (s.min / 60) : NaN }));
  const rankBy = (arr, f, desc = true) => { const s = [...arr].sort((a, b) => desc ? f(b) - f(a) : f(a) - f(b)); return x => s.indexOf(x) + 1 };

  IW.util = { sum, avg, group, sd, cv, median, normName, ym, addMonths, monthRange, monthStart, last12, prev12, inP, endYm, prevOf, stats, rankBy };
  IW.K = K; IW.KPI_LIST = KPI_LIST; IW.prepare = prepare;
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

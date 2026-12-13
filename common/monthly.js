/* 月次短信：計算（monthlyCalc）と見せ方（monthlyView）
   毎月の判断会議の前に出す1〜2枚。数字はレポートと同じ見本データ・同じ計算から出す。 */
(function (IW) {
  'use strict';
  const U = IW.util, K = IW.K;

  // 目標の初期値（御社が決める。見本では「仮」）
  const DEFAULT_TARGETS = { fyStart: 4, add: 20000, segGoods: 17000, tyvek: 10000, novelty: 7000 }; // 万円
  const TARGET_ROWS = [
    { k: 'add', label: '加工高（全体）', f: o => o.add },
    { k: 'segGoods', label: '商品の売上（タイベック製品・ノベルティなど）', f: (o, P) => o.seg === goodsSeg(P) ? o.sales : 0 },
    { k: 'tyvek', label: 'タイベック製品の売上', f: o => /タイベック/.test(o.cat) ? o.sales : 0 },
    { k: 'novelty', label: 'ノベルティの売上', f: o => o.cat === 'ノベルティ' ? o.sales : 0 }];
  const goodsSeg = P => Object.keys(P.data.segments).find(s => /^商品/.test(s));
  const printSeg = P => Object.keys(P.data.segments).find(s => !/^商品/.test(s));

  // 選べる月：前年同月がある月
  function months(P) {
    const out = []; const first = U.addMonths(P.data.firstDate.slice(0, 7), 12);
    for (let m = first; m <= P.lastMonth; m = U.addMonths(m, 1)) out.push(m);
    return out;
  }
  const metrics = a => ({ sales: K.K1_sales(a), out: K.K2_outside(a), add: K.K3_add(a), rate: K.K4_addRate(a), hours: K.K5_hours(a), perH: K.K6_perHour(a), cnt: a.length });

  // 75本の主な数字の動き（前月の時点と比べる）。順位は、どちらかの月で上位10位以内に入るものだけを見る
  const TOPN = 10;
  function compareKey(k1, k0) {
    if (!k1 || !k0 || !k1.items || !k0.items) return null;
    const m0 = new Map(k0.items.map(i => [i.n, i])); let best = null;
    k1.items.forEach(i => {
      const j = m0.get(i.n); if (!j) return;
      let c = null;
      if (k1.type === 'rank' && i.rank != null && j.rank != null) { const d = j.rank - i.rank; if (Math.abs(d) >= 2 && Math.min(i.rank, j.rank) <= TOPN) c = { n: i.n, kind: 'rank', from: j.rank, to: i.rank, score: Math.min(Math.abs(d), 10) / 2 } }
      if (k1.type === 'rate' && isFinite(i.v) && isFinite(j.v)) { const d = i.v - j.v; if (Math.abs(d) >= .05) c = { n: i.n, kind: 'rate', from: j.v, to: i.v, score: Math.abs(d) / .05 } }
      if (c && (!best || c.score > best.score)) best = c;
    });
    return best;
  }
  const _keyCache = new Map();
  function keyAt(P, no, ym) {
    const id = no + '@' + ym;
    if (!_keyCache.has(id)) { let k = null; try { const r = IW.calc[no](P, U.last12(ym)); k = r && r.key } catch (e) { k = null } _keyCache.set(id, k) }
    return _keyCache.get(id);
  }
  function movers(P, ym, limit = 5) {
    const prev = U.addMonths(ym, -1), list = [];
    (IW.META || []).forEach(m => {
      if (!IW.calc[m.no]) return;
      const c = compareKey(keyAt(P, m.no, ym), keyAt(P, m.no, prev));
      if (c) list.push({ ...c, no: m.no, q: m.q, obj: m.obj, label: (keyAt(P, m.no, ym) || {}).label || '' });
    });
    list.sort((a, b) => b.score - a.score || a.no - b.no);
    return { list: list.slice(0, limit), total: list.length };
  }

  function monthlyCalc(P, ym, opt = {}) {
    const T = { ...DEFAULT_TARGETS, ...(opt.targets || {}) };
    const isDefault = k => !(opt.targets && opt.targets[k] != null && opt.targets[k] !== DEFAULT_TARGETS[k]);
    const all = P.ord.filter(o => o.timed);
    const ly = U.addMonths(ym, -12);
    const cur = metrics(all.filter(o => o.ym === ym)), prev = metrics(all.filter(o => o.ym === ly));
    const rows = ['sales', 'out', 'add', 'rate', 'hours', 'perH'].map(k => ({ k, cur: cur[k], prev: prev[k], diff: cur[k] - prev[k], ratio: prev[k] ? cur[k] / prev[k] - 1 : null }));
    // 年間目標に対する進捗（期首から今月までの累計）
    const mm = +ym.slice(5, 7), yy = +ym.slice(0, 4);
    const fyY = mm >= T.fyStart ? yy : yy - 1;
    const fyFrom = fyY + '-' + String(T.fyStart).padStart(2, '0');
    const elapsed = (yy - fyY) * 12 + mm - T.fyStart + 1;
    const fyOrders = all.filter(o => o.ym >= fyFrom && o.ym <= ym);
    const progress = TARGET_ROWS.map(t => { const v = U.sum(fyOrders, o => t.f(o, P)); return { k: t.k, label: t.label, cum: v, target: T[t.k] * 1e4, rate: T[t.k] ? v / (T[t.k] * 1e4) : null, provisional: isDefault(t.k) } });
    // 区分ごと
    const segs = Object.keys(P.data.segments).map(s => {
      const a = all.filter(o => o.ym === ym && o.seg === s), b = all.filter(o => o.ym === ly && o.seg === s);
      return { n: s, sales: K.K1_sales(a), add: K.K3_add(a), sales0: K.K1_sales(b), add0: K.K3_add(b), salesYoY: K.K1_sales(b) ? K.K1_sales(a) / K.K1_sales(b) : null, addYoY: K.K3_add(b) ? K.K3_add(a) / K.K3_add(b) : null };
    });
    const g = goodsSeg(P);
    const goodsShare = m => { const a = all.filter(o => o.ym === m); const t = K.K3_add(a); return t ? K.K3_add(a.filter(o => o.seg === g)) / t : 0 };
    const trend = []; for (let k = 11; k >= 0; k--) { const m = U.addMonths(ym, -k); trend.push({ m, share: goodsShare(m), share0: goodsShare(U.addMonths(m, -12)) }) }
    // 直近12か月の累計で見た、商品の加工高の割合（月の揺れをならした値）
    const r12 = U.last12(ym), r12p = U.prev12(ym);
    const roll = p => { const a = all.filter(o => U.inP(p, o.day)); const t = K.K3_add(a); return t ? K.K3_add(a.filter(o => o.seg === g)) / t : 0 };
    const mv = opt.movers === false ? { list: [], total: 0 } : movers(P, ym);
    return { ym, ly, label: U.monthRange(ym).label, lyLabel: U.monthRange(ly).label, rows, cur, prev, T, fyFrom, fyY, elapsed, progress, segs, goods: g, print: printSeg(P), trend, rollShare: roll(r12), rollShare0: roll(r12p), movers: mv };
  }

  // ---------- 見せ方 ----------
  function monthlyView(r) {
    const F = IW.F, D = IW.deck;
    const NAMES = { sales: '売上', out: '外への支払額', add: '加工高', rate: '加工高率', hours: '機械の時間', perH: '1時間あたり加工高' };
    const val = (k, v) => k === 'rate' ? F.pct1(v) : k === 'hours' ? F.num0(v) + '時間' : k === 'perH' ? F.man1(v) : F.man(v);
    const dif = (k, v) => k === 'rate' ? F.pt(v) : (v >= 0 ? '+' : '−') + (k === 'hours' ? F.num0(Math.abs(v)) + '時間' : k === 'perH' ? F.man1(Math.abs(v)) : F.man(Math.abs(v)));
    const chg = v => v == null ? '—' : `<span class="${v >= 0 ? 'up' : 'dn'}">${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v * 1000) / 10).toFixed(1)}%</span>`;
    const add = r.rows.find(x => x.k === 'add'), sales = r.rows.find(x => x.k === 'sales'), perH = r.rows.find(x => x.k === 'perH');
    const goods = r.segs.find(s => s.n === r.goods), print = r.segs.find(s => s.n === r.print);
    const table1 = `<div class="scroll"><table><tr><th>主な数字</th><th>${r.label}</th><th>前年同月</th><th>増減</th><th class="hl">増減率</th></tr>${r.rows.map(x => `<tr><td>${NAMES[x.k]}</td><td>${val(x.k, x.cur)}</td><td>${val(x.k, x.prev)}</td><td>${dif(x.k, x.diff)}</td><td class="hl">${x.k === 'rate' ? '—' : chg(x.ratio)}</td></tr>`).join('')}</table></div>`;
    const prog = `<div class="hbars" style="margin-top:6px">${r.progress.map(p => `<div class="nm">${p.label}${p.provisional ? ' <span class="tag">仮の目標</span>' : ''}</div><div><div class="bar"><i style="width:${Math.min(100, Math.round((p.rate || 0) * 72))}%;background:${p.rate >= r.elapsed / 12 ? 'var(--c1)' : 'var(--c4)'}"></i><span>${p.rate == null ? '—' : F.pct(p.rate)}</span></div><div style="font-size:11px;color:#555">累計 ${F.man(p.cum)}／目標 ${F.man(p.target)}${p.provisional ? '（仮）' : ''}</div></div>`).join('')}</div>`;
    const fyLabel = `${r.fyY}年${r.T.fyStart}月から${r.elapsed}か月（年間の${F.pct(r.elapsed / 12)}が経過）`;
    const behind = r.progress.filter(p => p.rate != null && p.rate < r.elapsed / 12);
    const s1 = `<section class="s">${D.lab('月次短信　' + r.label)}<h2>${r.label}の加工高は${F.man(add.cur)}で、前年同月より${add.diff >= 0 ? F.man(add.diff) + '多い' : F.man(-add.diff) + '少ない'}</h2>
<div class="body"><div class="pane"><div class="unit">（${r.label}と前年同月の${r.lyLabel}。受注日の月で集計）</div>${table1}
<div class="unit" style="margin-top:16px">年間目標に対する進捗率（${fyLabel}）</div>${prog}</div>
${D.pts([`売上は${F.man(sales.cur)}。前年同月より${sales.diff >= 0 ? '多い' : '少ない'}`, `1時間あたり加工高は${F.man1(perH.cur)}。前年同月は${F.man1(perH.prev)}`, behind.length ? `経過の割合（${F.pct(r.elapsed / 12)}）に届かない目標は${behind.length}つです。${behind.map(b => b.label.replace(/（.*）/, '')).join('、')}` : `どの目標も、経過の割合（${F.pct(r.elapsed / 12)}）に届いている`, '目標の値は御社が決めます。「仮」は見本の値です'])}</div>
${D.foot(1, '※加工高＝売上−外への支払額。目標は画面上の入力欄で変えられます（保存はしません）', '3層目_月')}</section>`;
    const segTable = `<div class="scroll"><table><tr><th>区分</th><th>売上</th><th>前年同月比</th><th>加工高</th><th class="hl">前年同月比</th></tr>${r.segs.map(s => `<tr><td>${s.n}</td><td>${F.man(s.sales)}</td><td>${s.salesYoY == null ? '—' : F.pct(s.salesYoY)}</td><td>${F.man(s.add)}</td><td class="hl"><b>${s.addYoY == null ? '—' : F.pct(s.addYoY)}</b></td></tr>`).join('')}</table></div>`;
    const chart = D.columns(r.trend.map(t => ({ n: (+t.m.slice(5, 7)) + '月', v: t.share * 100, c: t.m === r.ym ? '#243b7a' : '#a39bcc' })), { yf: v => Math.round(v) + '%', vf: v => Math.round(v) + '%', h: 200, aria: '加工高に占める商品の割合（月ごと）', lines: [{ vals: r.trend.map(t => t.share0 * 100), color: '#e2579b' }] });
    const mv = r.movers.list;
    const mvHtml = mv.length ? `<ul style="margin:0;padding-left:1.1em">${mv.map(x => `<li style="margin-bottom:8px"><a href="reports/report_No${String(x.no).padStart(2, '0')}.html"><b>No.${x.no}</b> ${x.q}</a><br><span style="font-size:13px">${x.label}：${x.n}が${x.kind === 'rank' ? `${x.from}位から${x.to}位へ` : `${F.pct(x.from)}から${F.pct(x.to)}へ`}</span></li>`).join('')}</ul>` : '<p>前月から大きく動いたレポートはありません。</p>';
    const s2 = `<section class="s">${D.lab('月次短信　' + r.label)}<h2>商品の加工高は前年同月の${goods.addYoY == null ? '—' : F.pct(goods.addYoY)}。受託の印刷は${print.addYoY == null ? '—' : F.pct(print.addYoY)}</h2>
<div class="body"><div class="pane">${segTable}<div class="unit" style="margin-top:14px">加工高に占める商品の割合（棒：各月、桃の線：前年の同じ月）</div>${chart}</div>
${D.pts([`直近12か月で見ると、加工高に占める商品の割合は${F.pct(r.rollShare)}。その前の12か月は${F.pct(r.rollShare0)}`, `${r.label}の商品の割合は${F.pct(r.trend[r.trend.length - 1].share)}`, '印刷の請負から、メーカーとしての仕事へ移っているかを毎月この割合で確かめる'])}</div>
<div class="pane" style="margin-top:12px"><div class="unit">今月動いたレポート（75本のうち、主な数字が前月から大きく動いたもの。順位が2つ以上変わった（上位10位以内）、または率が5ポイント以上動いた。直近12か月どうしで比べる）　該当${r.movers.total}本のうち${mv.length}本</div>${mvHtml}</div>
${D.foot(2, '※商品＝タイベック製品・ノベルティなど。受託の印刷＝それ以外の印刷物', '3層目_商品（区分ごと）・3層目_月')}</section>`;
    return s1 + s2;
  }
  IW.monthly = { DEFAULT_TARGETS, months, monthlyCalc, monthlyView, compareKey, movers };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

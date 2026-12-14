/* スライドの枠と図の部品（全レポート・月次短信で共通）
   見せ方だけを受け持つ。数字は calc の結果を受け取って並べる。 */
(function (IW) {
  'use strict';
  // ---------- 数字の書き方 ----------
  const F = {
    man: v => (v / 1e4).toLocaleString('ja-JP', { maximumFractionDigits: 0 }) + '万円',
    man1: v => (v / 1e4).toLocaleString('ja-JP', { maximumFractionDigits: 1 }) + '万円',
    num0: v => Math.round(v).toLocaleString('ja-JP'),
    n1: v => (Math.round(v * 10) / 10).toLocaleString('ja-JP', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    m1: v => (v / 1e4).toFixed(1),            // 万円の数字だけ（小数1桁）
    m0: v => Math.round(v / 1e4).toLocaleString('ja-JP'),
    pct: v => Math.round(v * 100) + '%',
    pct1: v => (Math.round(v * 1000) / 10).toFixed(1) + '%',
    pt: v => (v >= 0 ? '+' : '−') + Math.abs(Math.round(v * 100)) + 'ポイント',
    yen: v => Math.round(v).toLocaleString('ja-JP') + '円',
    hm: m => Math.floor(m / 60) + '時間' + String(Math.round(m % 60)).padStart(2, '0') + '分',
    h: m => Math.round(m / 60).toLocaleString('ja-JP') + '時間',
    day: v => (Math.round(v * 10) / 10).toLocaleString('ja-JP', { maximumFractionDigits: 1 }) + '日',
    x: v => (Math.round(v * 10) / 10).toFixed(1) + '倍',
    date: s => { const [y, m, d] = s.split('-'); return (+y) + '年' + (+m) + '月' + (+d) + '日' },
    md: s => { const [, m, d] = s.split('-'); return (+m) + '/' + (+d) }
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--g)'];
  const HEX = ['#243b7a', '#6f62a8', '#a39bcc', '#e2579b', '#f2b8d3', '#c9c9cf'];

  // ---------- スライドの枠 ----------
  // ロゴの画像は brand/ に置く。reports/ と最上位のどちらから読んでも届くよう、deck.js を読んだ場所から道筋を出す
  const LOGO_SRC = (typeof document !== 'undefined' && document.currentScript && document.currentScript.getAttribute('src') || 'common/deck.js').replace(/common\/deck\.js.*$/, 'brand/logo_large.png');
  const logo = `<div class="logo"><img src="${LOGO_SRC}" alt="中田キカク"></div>`;
  const lab = t => `<div class="lab"><span>${t}</span>${logo}</div>`;
  const foot = (n, t = '', ref = '') => `<div class="foot"><span>${t}${ref ? `<span class="ref">定義と元の数字は、データシートの「${ref}」シートを参照</span>` : ''}</span><span>${n}</span></div>`;
  const badge = (label, value) => `<div class="badge">${label}<b>${value}</b></div>`;
  const pts = items => `<div class="pts"><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul></div>`;

  // 表：cols=[{k,label,f,hl,l}] rows=[{...}] 。値は f で書く。
  function table(cols, rows, opt = {}) {
    const th = cols.map(c => `<th class="${c.hl ? 'hl' : ''}${c.l ? ' l' : ''}">${c.label}</th>`).join('');
    const tr = rows.map(r => `<tr${r._style ? ` style="${r._style}"` : ''}>${cols.map(c => { const v = typeof c.k === 'function' ? c.k(r) : r[c.k]; const s = c.f ? c.f(v, r) : v; return `<td class="${c.hl ? 'hl' : ''}${c.l ? ' l' : ''}">${c.hl && !opt.plainHl ? `<b>${s}</b>` : s}</td>` }).join('')}</tr>`).join('');
    return `<div class="scroll"><table><tr>${th}</tr>${tr}</table></div>`;
  }
  // 横棒：rows=[{n,v,c,label}]
  function hbars(rows, opt = {}) {
    const max = opt.max || Math.max(...rows.map(r => Math.abs(r.v)), 1e-9);
    return `<div class="hbars">${opt.head ? `<div></div><div class="h" style="font-size:12px;color:#555;font-weight:700">${opt.head}</div>` : ''}${rows.map((r, i) => `<div class="nm">${r.n}</div><div class="bar"><i style="width:${Math.max(.5, Math.round(Math.abs(r.v) / max * (opt.w || 72)))}%;background:${r.c || (opt.color ? opt.color(r, i) : 'var(--c3)')}"></i><span>${r.label != null ? r.label : r.v}</span></div>`).join('')}</div>`;
  }
  // No.19 の2本並びの横棒
  function pairBars(rows, h1, h2) {
    const m1 = Math.max(...rows.map(r => r.v1)), m2 = Math.max(...rows.map(r => r.v2));
    return `<div class="bars"><div></div><div class="h">${h1}</div><div class="h">${h2}</div>${rows.map(r => `<div style="font-weight:700">${r.n}</div><div class="bar"><i style="width:${Math.round(r.v1 / m1 * 70)}%;background:${r.c1 || 'var(--g)'}"></i><span>${r.l1}</span></div><div class="bar"><i style="width:${Math.round(r.v2 / m2 * 70)}%;background:${r.c2 || 'var(--c3)'}"></i><span>${r.l2}</span></div>`).join('')}</div>`;
  }
  // 100%積み上げ：rows=[{n, parts:[v...]}], names=[...]
  function stack100(rows, names, opt = {}) {
    const leg = `<div class="legend">${names.map((n, i) => `<span style="--lc:${(opt.colors || COLORS)[i % 6]}">${n}</span>`).join('')}</div>`;
    return leg + `<div class="hbars">${rows.map(r => { const t = r.parts.reduce((s, v) => s + v, 0) || 1; return `<div class="nm">${r.n}</div><div><div class="stack">${r.parts.map((v, i) => `<i title="${names[i]} ${Math.round(v / t * 100)}%" style="width:${v / t * 100}%;background:${(opt.colors || COLORS)[i % 6]}"></i>`).join('')}</div>${opt.sub ? `<div style="font-size:11px;color:#555">${opt.sub(r)}</div>` : ''}</div>` }).join('')}</div>`;
  }
  // 升目：rows=[名前], cols=[名前], val(i,j) -> 数値またはnull, fmt
  function heat(rows, cols, val, fmt, opt = {}) {
    let max = -Infinity, min = Infinity; rows.forEach((_, i) => cols.forEach((_, j) => { const v = val(i, j); if (v != null && isFinite(v)) { max = Math.max(max, v); min = Math.min(min, v) } }));
    const lo = opt.min != null ? opt.min : Math.min(0, min);
    const cell = v => { if (v == null || !isFinite(v)) return `<td style="background:#f4f4f6;color:#aaa">—</td>`; const t = max > lo ? (v - lo) / (max - lo) : 0; const a = .08 + t * .85; return `<td style="background:rgba(36,59,122,${a.toFixed(2)});color:${t > .5 ? '#fff' : '#1a1a1a'};font-weight:${t > .8 ? 900 : 400}">${fmt(v)}</td>` };
    return `<div class="scroll"><table class="heat"><tr><th></th>${cols.map(c => `<th>${c}</th>`).join('')}</tr>${rows.map((r, i) => `<tr><td>${r}</td>${cols.map((_, j) => cell(val(i, j))).join('')}</tr>`).join('')}</table></div>`;
  }
  // 縦棒（月の推移など）：items=[{n, v, c}]、lines=[{vals:[...], color, label}]
  function columns(items, opt = {}) {
    const W = 640, H = opt.h || 230, pl = 44, pb = 34, pt = 14, n = items.length, bw = (W - pl - 10) / n;
    const vmax = opt.max || Math.max(...items.map(i => i.v), ...(opt.lines || []).flatMap(l => l.vals)) * 1.1 || 1;
    const y = v => pt + (H - pt - pb) * (1 - v / vmax);
    let s = `<svg class="svgc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.aria || '棒グラフ')}">`;
    for (let k = 0; k <= 4; k++) { const v = vmax * k / 4; s += `<line x1="${pl}" x2="${W - 6}" y1="${y(v)}" y2="${y(v)}" stroke="#e6e6ea"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end" style="font-size:11px;fill:#777">${opt.yf ? opt.yf(v) : Math.round(v)}</text>` }
    items.forEach((it, i) => { const x = pl + i * bw + bw * .18, w = bw * .64; s += `<rect x="${x}" y="${y(it.v)}" width="${w}" height="${Math.max(0, H - pb - y(it.v))}" fill="${it.c || '#a39bcc'}"><title>${esc(it.n)} ${opt.vf ? opt.vf(it.v) : it.v}</title></rect>`; if (opt.labels !== false && (n <= 14 || i % 2 === 0)) s += `<text x="${x + w / 2}" y="${H - pb + 15}" text-anchor="middle" style="font-size:11px">${esc(it.n)}</text>`; if (opt.vf && n <= 12) s += `<text x="${x + w / 2}" y="${y(it.v) - 4}" text-anchor="middle" style="font-size:10px;fill:#333">${opt.vf(it.v)}</text>` });
    (opt.lines || []).forEach(l => { s += `<polyline fill="none" stroke="${l.color}" stroke-width="2.5" points="${l.vals.map((v, i) => `${pl + i * bw + bw / 2},${y(v)}`).join(' ')}"/>`; l.vals.forEach((v, i) => s += `<circle cx="${pl + i * bw + bw / 2}" cy="${y(v)}" r="3" fill="${l.color}"/>`) });
    return s + '</svg>';
  }
  // パレート図（大きい順の棒＋累計の線）
  function pareto(items, opt = {}) {
    const W = 640, H = 250, pl = 44, pr = 40, pb = 40, pt = 14, n = items.length, bw = (W - pl - pr) / n;
    const tot = items.reduce((s, i) => s + i.v, 0) || 1, vmax = Math.max(...items.map(i => i.v)) * 1.08 || 1;
    const y = v => pt + (H - pt - pb) * (1 - v / vmax), yc = r => pt + (H - pt - pb) * (1 - r);
    let s = `<svg class="svgc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.aria || '大きい順の棒と累計の割合')}">`;
    [0, .5, .8, 1].forEach(r => { s += `<line x1="${pl}" x2="${W - pr}" y1="${yc(r)}" y2="${yc(r)}" stroke="${r === .8 ? '#e2579b' : '#e6e6ea'}" ${r === .8 ? 'stroke-dasharray="4 3"' : ''}/><text x="${W - pr + 4}" y="${yc(r) + 4}" style="font-size:11px;fill:#777">${r * 100}%</text>` });
    let acc = 0; const pts = [];
    items.forEach((it, i) => { const x = pl + i * bw + bw * .15, w = bw * .7; acc += it.v; pts.push([pl + i * bw + bw / 2, yc(acc / tot)]); s += `<rect x="${x}" y="${y(it.v)}" width="${w}" height="${H - pb - y(it.v)}" fill="${it.c || (acc / tot - it.v / tot < .8 ? '#243b7a' : acc / tot - it.v / tot < .95 ? '#a39bcc' : '#c9c9cf')}"><title>${esc(it.n)}</title></rect>`; if (n <= 12) s += `<text x="${x + w / 2}" y="${H - pb + 14}" text-anchor="middle" style="font-size:${n > 8 ? 9 : 11}px">${esc(opt.short ? opt.short(it.n) : it.n)}</text>` });
    s += `<polyline fill="none" stroke="#e2579b" stroke-width="2.5" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
    return s + '</svg>';
  }
  // 散布図：pts=[{x,y,n,c,r}]
  function scatter(points, opt = {}) {
    const W = 640, H = 300, pl = 54, pb = 40, pt = 16, pr = 16;
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    const x0 = opt.x0 != null ? opt.x0 : Math.min(0, ...xs), x1 = Math.max(...xs) * 1.08, y0 = opt.y0 != null ? opt.y0 : Math.min(0, ...ys), y1 = Math.max(...ys) * 1.1;
    const X = v => pl + (W - pl - pr) * (v - x0) / ((x1 - x0) || 1), Y = v => pt + (H - pt - pb) * (1 - (v - y0) / ((y1 - y0) || 1));
    let s = `<svg class="svgc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.aria || '散布図')}">`;
    s += `<line x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" stroke="#999"/><line x1="${pl}" x2="${pl}" y1="${pt}" y2="${H - pb}" stroke="#999"/>`;
    if (opt.mx != null) s += `<line x1="${X(opt.mx)}" x2="${X(opt.mx)}" y1="${pt}" y2="${H - pb}" stroke="#ccc" stroke-dasharray="4 3"/>`;
    if (opt.my != null) s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(opt.my)}" y2="${Y(opt.my)}" stroke="#ccc" stroke-dasharray="4 3"/>`;
    s += `<text x="${(pl + W) / 2}" y="${H - 8}" text-anchor="middle" style="font-size:12px;fill:#555">${esc(opt.xl || '')}</text><text x="12" y="${pt + 4}" style="font-size:12px;fill:#555">${esc(opt.yl || '')}</text>`;
    for (let k = 0; k <= 3; k++) { const v = y0 + (y1 - y0) * k / 3; s += `<text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end" style="font-size:10px;fill:#777">${opt.yf ? opt.yf(v) : Math.round(v)}</text>`; const u = x0 + (x1 - x0) * k / 3; s += `<text x="${X(u)}" y="${H - pb + 14}" text-anchor="middle" style="font-size:10px;fill:#777">${opt.xf ? opt.xf(u) : Math.round(u)}</text>` }
    points.forEach(p => { s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r || 6}" fill="${p.c || '#a39bcc'}" fill-opacity=".85"><title>${esc(p.n)}</title></circle>`; if (p.label) s += `<text x="${X(p.x) + 9}" y="${Y(p.y) + 4}" style="font-size:11px;font-weight:700">${esc(p.label)}</text>` });
    return s + '</svg>';
  }
  const flow = (boxes, text) => `<div class="pane"><div class="flow">${boxes.map((b, i) => `<div class="fb" style="background:${i === boxes.length - 1 ? '#333' : ['var(--c1)', 'var(--c2)', 'var(--c4)', 'var(--c3)'][i % 4]}">${b[0]}<small>${b[1]}</small></div>`).join('')}</div><p style="margin:14px 0 0;font-size:14px">${text}</p></div>`;
  const eqs = items => `<div class="pane"><div class="eqs">${items.map(it => `<div class="eq"><h3>${it.title}${it.sub ? `<br><span style="font-weight:400;font-size:12px">${it.sub}</span>` : ''}</h3>${it.lines.map(l => `<p>${l}</p>`).join('')}</div>`).join('')}</div>${''}</div>`;
  const act = (inside, cust, insideNote) => `<div class="act"><div><h3>社内で決めること</h3><ul>${inside.map(x => `<li>${x}</li>`).join('')}</ul>${insideNote ? `<p style="font-size:13px;color:#555">${insideNote}</p>` : ''}</div><div><h3>お客様への提案</h3>${cust.lead ? `<p style="margin:0 0 6px">${cust.lead}</p>` : ''}${cust.quote ? `<p style="margin:0;font-weight:700">「${cust.quote}」</p>` : ''}${cust.note ? `<p style="font-size:13px;color:#555">${cust.note}</p>` : ''}</div></div>`;

  // ---------- 1枚ずつのスライド ----------
  // kind: 'body'（左7割＋右3割）, 'full'（全幅）, 'flow', 'eqs', 'act'
  function slide(s, n) {
    const head = lab(s.label) + (s.h ? `<h2>${s.h}</h2>` : '');
    let inner = '';
    if (s.kind === 'body') inner = `<div class="body"><div class="pane">${s.badge || ''}${s.unit ? `<div class="unit">${s.unit}</div>` : ''}${s.pane}</div>${pts(s.points || [])}</div>`;
    else if (s.kind === 'flow') inner = flow(s.boxes, s.text);
    else if (s.kind === 'eqs') inner = eqs(s.items);
    else if (s.kind === 'act') inner = act(s.inside, s.cust, s.insideNote);
    else inner = `<div class="pane">${s.badge || ''}${s.pane}</div>`;
    return `<section class="s">${head}${inner}${foot(n, s.note || '', s.ref || '')}</section>`;
  }
  const cover = (no, q, note, ver) => `<section class="s cover">${logo}<h1>分析レポート No.${no}<br>${q}</h1><p>株式会社オフセット岩村様</p><p>2026年12月　${ver || '想定版v0.3'}</p><p style="font-size:13px;font-weight:400;color:#555;margin-top:24px">${note}</p></section>`;
  const summary = (items, n, ref) => `<section class="s">${lab('エグゼクティブサマリー')}<ul class="sum">${items.map(x => `<li>${x}</li>`).join('')}</ul>${foot(n, '', ref || '')}</section>`;

  // ---------- 1本のレポートを組み立てる ----------
  const SHEET = { '商品': '3層目_商品', '顧客': '3層目_顧客', '業種': '3層目_業種', '機械・工程': '3層目_機械', '外注・協力会社': '3層目_協力会社', '見積': '3層目_見積' };
  let _cache = null;
  function getP() { if (!_cache) { const data = IW.makeSampleData(); _cache = IW.prepare(data) } return _cache }
  function buildReport(no, P) {
    P = P || getP();
    const meta = IW.META.find(m => m.no === no);
    const r = IW.calc[no](P, P.P);
    const v = IW.view[no](r, { P, meta, F });
    const mainSheet = SHEET[meta.obj.split('×')[0]] || '2層目_受注ごと';
    const nOrd = P.ord.filter(o => IW.util.inP(P.P, o.day) && o.timed).length;
    const note = v.coverNote || `数字はすべて見本データ（顧客${P.data.customers.length}社・直近12か月の受注${nOrd}件）から計算しています。社名・数字は実在しません。`;
    const html = [cover(no, v.title || meta.q, note, v.ver), summary(v.summary, 2, v.summaryRef || mainSheet)];
    v.slides.forEach((s, i) => html.push(slide({ ref: s.ref || mainSheet, ...s }, i + 3)));
    return { html: html.join(''), r, v, meta, count: html.length };
  }
  function renderReport(no) {
    const out = buildReport(no);
    document.title = '分析レポート No.' + no + ' ' + (out.v.title || out.meta.q);
    const deck = document.getElementById('deck');
    deck.innerHTML = out.html;
    deck.dataset.slides = out.count;
    return out;
  }
  // ---------- 見せ方の共通の小道具 ----------
  // データの出どころの箱（出どころのスライドで使う）
  const SRC = {
    '受注': ['MISの受注', '受注金額・商品分類・顧客'], '発注': ['MISの発注', '用紙・インキ・外注・配送'], 'タイマー': ['機械のタイマー', '段取り時間・加工時間・作業日'],
    '見積': ['MISの見積', '見積額・依頼日・回答日・受注か失注か'], '顧客台帳': ['顧客台帳', '業種'], '入金': ['会計ソフト', '請求日・入金日'],
    'ネット': ['ネット販売', '注文日・商品・購入者'], '見本市': ['見本市の名刺', '会社名・日付'], '機械台帳': ['機械台帳', '1日に稼働できる時間'], '協力会社台帳': ['協力会社台帳', '作業内容・単価']
  };
  const srcBoxes = (keys, joinTitle, joinSub) => [...keys.map(k => SRC[k]), [joinTitle, joinSub]];
  // 受注1件の加工高と1時間あたり加工高の式（出どころ 1件の計算で使う）
  const orderEq = (o, extra) => ({ title: `${o.no}　${o.cat}`, sub: `${o.cust}／${o.machine || '—'}／${F.md(o.date)}受注`, lines: [`受注金額 ${F.yen(o.sales)} − 外への支払額 ${F.yen(o.out)}`, `＝ 加工高 <b>${F.yen(o.add)}</b>（加工高率 ${F.pct(o.rate)}）`, ...(o.min ? [`段取り ${F.hm(o.su)} ＋ 加工 ${F.hm(o.run)} ＝ <b>${F.hm(o.min)}</b>`, `加工高 ÷ 機械の時間 ＝ <b style="color:var(--badge)">${F.yen(o.perH)}／時間</b>`] : []), ...(extra || [])] });
  // 順位の差の矢印（No.19 と同じ表し方）
  const arrow = d => d > 0 ? `<span class="up">↑${d}</span>` : d < 0 ? `<span class="dn">↓${-d}</span>` : '';

  IW.F = F; IW.esc = esc; IW.COLORS = COLORS; IW.HEX = HEX;
  IW.deck = { SRC, srcBoxes, orderEq, arrow, lab, foot, badge, pts, table, hbars, pairBars, stack100, heat, columns, pareto, scatter, flow, eqs, act, slide, cover, summary, SHEET };
  IW.calc = IW.calc || {}; IW.view = IW.view || {};
  IW.buildReport = buildReport; IW.renderReport = renderReport; IW.getP = getP;
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

/* 見せ方：切り口「外注・協力会社」。calc の結果を受け取り、文と図を組み立てる。数字を手で書かない。 */
(function (IW) {
  'use strict';
  const V = IW.view = IW.view || {};
  const F = IW.F, D = IW.deck;
  const yen1 = v => (Math.round(v * 10) / 10).toLocaleString('ja-JP', { maximumFractionDigits: 1 }) + '円';
  const chg = r => (r >= 1 ? '+' : '−') + Math.abs(Math.round((r - 1) * 1000) / 10).toFixed(1) + '%';
  const purpose = ctx => '目的：' + ctx.meta.purpose;
  const odate = (ctx, no) => { const o = ctx.P.ordBy.get(no); return o ? F.md(o.date) + '受注' : '' };
  const shortW = w => w.replace('（打抜き・貼り・箔）', '');
  const plEq = (ctx, l, lines) => ({ title: `${l.order}　${l.partner}`, sub: `${l.work}／${l.cat}／${odate(ctx, l.order)}`, lines });

  // No.5 外への支払いは、協力会社ごとに何%か
  V[5] = function (r, ctx) {
    const top = r.rows[0], k0 = r.kinds[0], outK = r.kinds.find(k => k.n === '外注') || { share: 0, amount: 0 };
    const ow = r.outW[0];
    const rows = r.rows.slice(0, 12);
    const kindColor = { '用紙': 'var(--c1)', '外注': 'var(--c4)', 'インキ・版': 'var(--c2)', '配送': 'var(--c3)' };
    const sl = r.sampleLines;
    return {
      summary: [
        `外への支払いは、直近12か月で${F.man(r.total)}`,
        `最も大きい中身は${k0.n}で、全体の${F.pct(k0.share)}`,
        `協力会社では${top.n}が最も多く、${F.pct(top.share)}を占める`,
        ow ? `外注の中では${ow.n}が最も大きく、全体の${F.pct(ow.share)}` : `外注の支払いは全体の${F.pct(outK.share)}`],
      slides: [
        { kind: 'body', label: '結果　協力会社ごとの支払い', h: `外への支払いの${F.pct(r.top3)}は、上位3社に集まる`, unit: `（直近12か月・外への支払い ${F.man(r.total)}）`,
          pane: D.table([{ k: 'n', label: '協力会社', l: 1 }, { k: 'work', label: '作業内容', l: 1, f: shortW }, { k: 'cnt', label: '件数', f: F.num0 }, { k: 'amount', label: '支払額', f: F.man }, { k: 'share', label: '構成比', f: F.pct1, hl: 1 }], rows),
          points: [`上位3社は${r.rows.slice(0, 3).map(x => x.n).join('・')}。合わせて${F.pct(r.top3)}`, `中身で分けると、${k0.n}が${F.pct(k0.share)}、外注が${F.pct(outK.share)}`, `表は支払額の大きい${rows.length}社。残りの${r.rows.length - rows.length}社は表に入れていない`] },
        { kind: 'body', label: '結果　支払いの中身', h: `外への支払いのうち、外注は${F.pct(outK.share)}にあたる${F.man(outK.amount)}だ`, badge: D.badge('外注', F.pct(outK.share)),
          pane: `<div style="margin-top:70px">${D.hbars(r.works.map(w => ({ n: w.n, v: w.share, label: F.pct1(w.share) + '（' + F.man(w.amount) + '）', c: r.outW.some(x => x.n === w.n) ? 'var(--c4)' : 'var(--c1)' })), { head: '作業内容ごとの構成比' })}</div>`,
          points: ['桃：外注（製本・製袋・加工・組立）', '濃紺：用紙・インキ・版・配送', ow ? `外注で最も大きいのは${ow.n}。${ow.partners}社に分かれる` : '外注の支払いはない'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'MISの発注を、協力会社と作業内容で分けて足す',
          boxes: D.srcBoxes(['発注', '協力会社台帳', '受注'], '受注番号と会社名でつなぐ', '→ 協力会社ごと・作業内容ごとの支払額'),
          text: `直近12か月の受注${r.nOrd}件に付く発注${F.num0(r.n)}行を、協力会社ごとに足しています。作業内容は協力会社台帳から付けます。`, ref: '1層目_発注' },
        { kind: 'eqs', label: '出どころ　受注1件の発注', h: r.sample ? `1件の受注から、${sl.length}つの協力会社に支払いが出る` : '受注1件の発注の内訳', ref: '1層目_発注',
          items: r.sample ? [{ title: `${r.sample.no}　${r.sample.cat}`, sub: `${r.sample.cust}／${F.md(r.sample.date)}受注`, lines: [...sl.map(l => `${l.work}（${l.partner}） ${F.yen(l.amount)}`), `合計 ＝ 外への支払額 <b>${F.yen(r.sample.out)}</b>`, `外注の分 ＝ <b style="color:var(--badge)">${F.pct(r.sample.outsrc / r.sample.out)}</b>`] }] : [] },
        { kind: 'act', label: '次の一手', h: `支払いの大きい${top.n}から、条件を確かめる`,
          inside: [`${top.n}と${r.rows[1] ? r.rows[1].n : top.n}の取引条件を、年に1回見直す`, ow ? `${ow.n}の支払い先が${ow.partners}社で適切か、確かめる` : '外注の支払い先を確かめる', '月次の判断会議で、外注の割合を毎月見る'],
          insideNote: `外への支払いの${F.pct(r.top3)}が上位3社に集まっています。この3社の単価が1%下がると、年に約${F.man(U3(r))}の差になります。`,
          cust: { lead: '支払いの中身を数字でつかんでいるので、見積の内訳をはっきり示せます。', quote: '材料と外注の内訳を示したうえで、お見積りします', note: '内訳の透明さは、値決めの話し合いの土台になります。' },
          note: purpose(ctx) }]
    };
  };
  const U3 = r => r.rows.slice(0, 3).reduce((s, x) => s + x.amount, 0) * .01;

  // No.11 支払いの大部分を占める協力会社（外注のABC）
  V[11] = function (r, ctx) {
    const A = r.A, top = r.rows[0];
    const bo = r.bigOrder, b = r.big;
    return {
      summary: [
        `外注費は、直近12か月で${F.man(r.total)}。協力会社は${r.nPartners}社`,
        `上位3社で外注費の${F.pct(r.top3)}を占める`,
        `外注費の8割までに入るA群は${A.length}社`,
        top ? `最も大きいのは${top.n}（${shortW(top.work)}）で、${F.pct(top.share)}` : '外注の支払いはない'],
      slides: [
        { kind: 'body', label: '結果　外注費の大きい順', h: `外注費の8割は、${r.nPartners}社のうち${A.length}社に集まる`, unit: '（直近12か月・外注のみ）',
          pane: D.table([{ k: 'n', label: '協力会社', l: 1 }, { k: 'work', label: '作業内容', l: 1, f: shortW }, { k: 'cnt', label: '件数', f: F.num0 }, { k: 'amount', label: '外注費', f: F.man }, { k: 'share', label: '構成比', f: F.pct1 }, { k: 'cum', label: '累計', f: F.pct, hl: 1 }, { k: 'cls', label: '区分', f: v => `<span class="tag ${v.toLowerCase()}">${v}</span>` }], r.rows),
          points: [`A群（累計8割まで）は${A.length}社です。${A.slice(0, 3).map(x => x.n).join('・')}など`, `C群は${r.rows.filter(x => x.cls === 'C').length}社。支払いはごく小さい`, '区分は、大きい順に足した累計の割合で分ける（8割・95%で区切る）'] },
        { kind: 'body', label: '結果　累計の割合', h: top ? `${top.n}だけで、外注費の${F.pct(top.share)}を占める` : '外注の支払いはない', badge: D.badge('上位3社', F.pct(r.top3)),
          pane: `<div style="margin-top:70px">${D.pareto(r.rows.map(x => ({ n: x.n, v: x.amount })), { short: n => n.replace(/所$|紙商事$/, '') })}</div>`,
          points: ['棒：協力会社ごとの外注費（大きい順）', '線：累計の割合。点線が8割', '濃紺がA群、紫がB群、灰がC群'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'MISの発注から、外注の行だけを協力会社ごとに足す',
          boxes: D.srcBoxes(['発注', '協力会社台帳'], '会社名でつなぐ', '→ 協力会社ごとの外注費と累計'),
          text: `直近12か月の外注の発注${F.num0(r.n)}行を足しています。用紙・インキ・配送は含めていません。`, ref: '1層目_発注' },
        { kind: 'eqs', label: '出どころ　発注1件', h: b ? `${top.n}への最も大きい1件は${F.man(b.amount)}だ` : '発注1件', ref: '1層目_発注',
          items: b ? [plEq(ctx, b, [`数量 ${F.num0(b.qty)} × 単価 ${yen1(b.unitPrice)}`, `＝ 外注費 <b>${F.yen(b.amount)}</b>`, `この受注の売上 ${F.yen(bo.sales)} に対して <b style="color:var(--badge)">${F.pct(b.amount / bo.sales)}</b>`])] : [] },
        { kind: 'act', label: '次の一手', h: 'A群の協力会社から、単価を見直す',
          inside: [`A群の${A.length}社と、単価の見直しを話す`, top ? `${top.n}への集中が続くなら、2社目の候補を探す` : '外注先の候補を探す', 'C群の協力会社は、取引を続けるか決める'],
          insideNote: `A群の外注費は${F.man(U.sumA(A))}です。単価が3%下がると、年に約${F.man(U.sumA(A) * .03)}の差になります。`,
          cust: { lead: '外注先を数字で管理しているので、品質と納期を安定させられます。', quote: '協力会社と年間の条件を決めているので、価格を守れます', note: '仕入れの安定は、お客様への値上げを抑える根拠になります。' },
          note: purpose(ctx) }]
    };
  };
  const U = { sumA: a => a.reduce((s, x) => s + x.amount, 0) };

  // No.17 外注費は、売上の何%か
  V[17] = function (r, ctx) {
    const t = r.top, l = r.low;
    const over = r.rows.filter(x => x.ratio > r.ratioAll);
    const s = r.sample, s2 = r.sample2;
    const eq = o => ({ title: `${o.no}　${o.cat}`, sub: `${o.cust}／${o.outPartner || '—'}／${F.md(o.date)}受注`, lines: [`外注費 ${F.yen(o.outsrc)} ÷ 売上 ${F.yen(o.sales)}`, `＝ 外注比率 <b style="color:var(--badge)">${F.pct(o.outsrc / o.sales)}</b>`, `加工高率 ${F.pct(o.rate)}`] });
    return {
      summary: [
        `外注費は売上の${F.pct(r.ratioAll)}（直近12か月で${F.man(r.outsrcAll)}）`,
        t ? `外注比率が最も高いのは${t.n}で、${F.pct(t.ratio)}` : '外注の支払いはない',
        l ? `最も低いのは${l.n}で、${F.pct(l.ratio)}` : '',
        `全体より外注比率が高い商品は${over.length}つ`],
      slides: [
        { kind: 'body', label: '結果　商品ごとの外注比率', h: t ? `${t.n}は、売上の${F.pct(t.ratio)}を外注に払っている` : '外注の支払いはない', unit: '（直近12か月）',
          pane: D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'work', label: '主な外注', l: 1, f: shortW }, { k: 'sales', label: '売上', f: F.man }, { k: 'outsrc', label: '外注費', f: F.man }, { k: 'ratio', label: '外注比率', f: F.pct1, hl: 1 }, { k: 'rate', label: '加工高率', f: F.pct }], r.rows),
          points: [`全体の外注比率は${F.pct(r.ratioAll)}`, `全体より高い商品は${over.length}つです。${over.map(x => x.n).join('、')}`, '外注比率が高いほど、手元に残る加工高は小さくなりやすい'] },
        { kind: 'body', label: '結果　外注比率の比較', h: t && l ? `外注比率の差は、${t.n}と${l.n}で${F.x(t.ratio / l.ratio)}だ` : '外注比率の比較', badge: t ? D.badge('最も高い', F.pct(t.ratio)) : '',
          pane: `<div style="margin-top:70px">${D.hbars(r.rows.map((x, i) => ({ n: x.n, v: x.ratio, label: F.pct1(x.ratio), c: x.ratio > r.ratioAll ? 'var(--c4)' : 'var(--c3)' })), { head: '外注費÷売上' })}</div>`,
          points: ['桃：全体より外注比率が高い商品', '紫：全体以下の商品', `全体の外注比率は${F.pct(r.ratioAll)}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注と外注の発注を、受注番号でつなぐ',
          boxes: D.srcBoxes(['受注', '発注'], '受注番号でつなぐ', '→ 受注1件ごとの外注費と売上'),
          text: `直近12か月の受注${r.n}件で、外注の発注だけを足しています。商品分類ごとに、その合計を売上で割っています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: s && s2 ? `外注比率は、受注によって${F.pct(s.outsrc / s.sales)}と${F.pct(s2.outsrc / s2.sales)}に分かれる` : '受注1件の外注比率', ref: '2層目_受注ごと',
          items: [s, s2].filter(Boolean).map(eq) },
        { kind: 'act', label: '次の一手', h: t ? `${t.n}の外注のかけ方を見直す` : '外注のかけ方を見直す',
          inside: [t ? `${t.n}の外注単価を、協力会社と話し合う` : '外注単価を話し合う', t ? `${t.n}の内製を検討する（No.59で試算）` : '内製を検討する', `外注比率が${F.pct(r.ratioAll)}を超える商品は、値付けを確かめる`],
          insideNote: t ? `${t.n}の外注比率を全体と同じ${F.pct(r.ratioAll)}まで下げると、加工高は年に約${F.man(Math.max(0, t.ratio - r.ratioAll) * t.sales)}増える計算です。` : '',
          cust: { lead: l ? `${l.n}は、外注に頼らず自社で仕上げる割合が高い商品です。` : '', quote: '自社の機械で仕上げるので、品質と納期を責任を持って守れます', note: '外注が少ない商品ほど、納期の約束がしやすくなります。' },
          note: purpose(ctx) }]
    };
  };

  // No.23 1個あたりの外注単価
  V[23] = function (r, ctx) {
    const t = r.top, b = r.bot, w0 = r.works[0];
    const exl = (l) => plEq(ctx, l, [`外注費 ${F.yen(l.amount)} ÷ 数量 ${F.num0(l.qty)}`, `＝ 1個あたり <b style="color:var(--badge)">${yen1(l.amount / l.qty)}</b>`]);
    return {
      summary: [
        `外注の単価は、1個あたり平均${yen1(r.unitAll)}（直近12か月）`,
        w0 ? `作業内容で最も高いのは${w0.n}で、1個あたり${yen1(w0.unit)}` : '外注の支払いはない',
        t ? `商品で見ると、${t.cat}の${shortW(t.work)}が1個あたり${yen1(t.unit)}で最も高い` : '',
        b ? `最も安いのは${b.cat}の${shortW(b.work)}で、1個あたり${yen1(b.unit)}` : ''],
      slides: [
        { kind: 'body', label: '結果　作業内容×商品の外注単価', h: t ? `${t.cat}の${t.work}は、1個あたり${yen1(t.unit)}かかる` : '外注の単価', unit: '（直近12か月・外注のみ）',
          pane: D.table([{ k: 'cat', label: '商品分類', l: 1 }, { k: 'work', label: '作業内容', l: 1, f: shortW }, { k: 'cnt', label: '件数', f: F.num0 }, { k: 'qty', label: '数量', f: F.num0 }, { k: 'amount', label: '外注費', f: F.man }, { k: 'unit', label: '1個あたり', f: yen1, hl: 1 }, { k: 'perOrder', label: '1件あたり', f: F.man1 }], r.rows),
          points: ['1個あたり＝外注費÷数量', `作業内容は${r.works.length}つです。${r.works.map(x => shortW(x.n)).join('、')}`, '内製した場合と比べるときの基準になる（No.59）'] },
        { kind: 'body', label: '結果　作業内容ごとの単価', h: w0 && r.works[1] ? `${w0.n}の単価は、次に高い${shortW(r.works[1].n)}の${F.x(w0.unit / r.works[1].unit)}だ` : '作業内容ごとの単価', badge: w0 ? D.badge(shortW(w0.n), yen1(w0.unit)) : '',
          pane: `<div style="margin-top:70px">${D.hbars(r.works.map((x, i) => ({ n: shortW(x.n), v: x.unit, label: yen1(x.unit) + '／個', c: i === 0 ? 'var(--c1)' : 'var(--c3)' })), { head: '1個あたりの外注単価' })}${D.hbars(r.works.map(x => ({ n: shortW(x.n), v: x.amount, label: F.man(x.amount), c: 'var(--g)' })), { head: '外注費の合計' })}</div>`,
          points: ['上：1個あたりの単価', '下：1年分の外注費', w0 && /製袋/.test(w0.n) ? '製袋はタイベック製品に使う。単価の高さが、加工高率を押し下げる' : '単価の高い作業から内製を考える'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'MISの発注の金額と数量から、1個あたりを出す',
          boxes: D.srcBoxes(['発注', '受注', '協力会社台帳'], '受注番号でつなぐ', '→ 作業内容×商品分類ごとの単価'),
          text: `直近12か月の外注の発注${F.num0(r.n)}行を、作業内容と商品分類で分けて足しています。`, ref: '2層目_発注ごと' },
        { kind: 'eqs', label: '出どころ　発注1件の計算', h: r.ex && r.ex2 ? `1個あたりの単価は、${yen1(r.ex.amount / r.ex.qty)}から${yen1(r.ex2.amount / r.ex2.qty)}まで開く` : '発注1件の単価', ref: '2層目_発注ごと',
          items: [r.ex, r.ex2].filter(Boolean).map(exl) },
        { kind: 'act', label: '次の一手', h: '単価の高い作業から、内製と比べる',
          inside: [w0 ? `${w0.n}の単価を、内製した場合と比べる（No.59）` : '内製と比べる', '見積に入れる外注単価を、この表に合わせる', '単価の表を、半年ごとに作り直す'],
          insideNote: t ? `${t.n}の単価が1割下がると、年に約${F.man(t.amount * .1)}の差になります。` : '',
          cust: { lead: '1個あたりの外注単価をつかんでいるので、数量に応じた価格をすぐに示せます。', quote: '数量ごとの価格を、その場でお答えします', note: '単価の表があると、見積の回答が早くなります。' },
          note: purpose(ctx) }]
    };
  };

  // No.29 外注の単価は、前年より上がっていないか
  V[29] = function (r, ctx) {
    const t = r.top, up = r.up, down = r.down, ex = r.ex;
    const lastP = r.rows[r.rows.length - 1];
    const incs = r.rows.map(x => ({ n: x.n, ratio: x.ratio, d: x.amount - x.atBase })).sort((a, b) => b.d - a.d), inc1 = incs[0];
    return {
      summary: [
        t ? `単価の上がり方が最も大きいのは${t.n}で、${chg(t.ratio)}` : '比べられる単価がない',
        `5%以上上がった協力会社は${up.length}社`,
        lastP && lastP !== t ? `最も下がったのは${lastP.n}で、${chg(lastP.ratio)}` : '',
        `単価の変化を足すと、年に約${F.man(Math.abs(r.extra))}の${r.extra >= 0 ? '支払い増' : '支払い減'}`].map(x => x || `比べた協力会社は${r.rows.length}社`),
      slides: [
        { kind: 'body', label: '結果　協力会社ごとの単価の変化', h: t ? (t.ratio >= 1.05 ? `${t.n}の単価は、${F.pct1(t.ratio - 1)}上がっている` : `外注の単価に、大きな上がりは見られない`) : '比べられる単価がない', unit: `（同じ協力会社・同じ商品分類の単価で比べる）`,
          pane: D.table([{ k: 'n', label: '協力会社', l: 1 }, { k: 'work', label: '作業内容', l: 1, f: shortW }, { k: 'basis', label: '比べ方', l: 1 }, { k: 'cnt', label: '件数', f: F.num0 }, { k: 'amount', label: '外注費', f: F.man }, { k: 'ratio', label: '単価の変化', f: chg, hl: 1 }], r.rows),
          points: [`前年比：${r.prevLabel}の単価と比べる`, r.halfNote ? '半年比：前年に取引がない作業は、期間の前半6か月と後半6か月で比べる' : '全社を前年と比べられた', `5%以上上がったのは${up.length}社、5%以上下がったのは${down.length}社`] },
        { kind: 'body', label: '結果　単価の変化による支払いの増減', h: inc1 && inc1.d > 0 ? `${inc1.n}の単価の上がりで、外注費は年に約${F.man(inc1.d)}増える` : '単価の変化で、外注費はほとんど増えていない', badge: D.badge('全社の合計', (r.extra >= 0 ? '+' : '−') + F.man(Math.abs(r.extra))),
          pane: `<div style="margin-top:70px">${D.hbars(incs.map(x => ({ n: x.n, v: Math.abs(x.d), label: (x.d >= 0 ? '+' : '−') + F.man(Math.abs(x.d)) + '・' + chg(x.ratio), c: x.d > 0 ? 'var(--c4)' : 'var(--c3)' })), { head: '年の支払いの増減（今年の数量を前の単価で買った額との差）' })}</div>`,
          points: ['増減＝今年の外注費−今年の数量を前の単価で買った額', '桃：支払いが増えた　紫：支払いが減った', inc1 && inc1.d > 0 ? `増えた分の${F.pct(inc1.d / Math.max(1, incs.filter(x => x.d > 0).reduce((s, x) => s + x.d, 0)))}が、${inc1.n}の1社から出ている` : '大きく増えた協力会社はない'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '同じ協力会社・同じ商品分類の単価を、2つの期間で比べる',
          boxes: D.srcBoxes(['発注', '受注'], '協力会社と商品分類でそろえる', '→ 今年の数量を前の単価で買った額と比べる'),
          text: `直近12か月の外注の発注${F.num0(r.n)}行と、その前の12か月の${F.num0(r.nPrev)}行を使います。商品の構成が変わっても、単価の変化だけが残る計算です。`, ref: '2層目_発注ごと' },
        { kind: 'eqs', label: '出どころ　発注1件の計算', h: ex ? `${ex.line.partner}の単価は、比べる元より${chg(ex.line.amount / ex.line.qty / ex.baseUnit)}だ` : '発注1件の単価', ref: '2層目_発注ごと',
          items: ex ? [plEq(ctx, ex.line, [`今回：${F.yen(ex.line.amount)} ÷ ${F.num0(ex.line.qty)} ＝ <b>${yen1(ex.line.amount / ex.line.qty)}</b>`, `比べる元（${ex.basis === '前年比' ? '前年' : '前半6か月'}・同じ商品${ex.baseCnt}件）：${F.yen(ex.baseAmt)} ÷ ${F.num0(ex.baseQty)} ＝ ${yen1(ex.baseUnit)}`, `変化 ＝ <b style="color:var(--badge)">${chg(ex.line.amount / ex.line.qty / ex.baseUnit)}</b>`])] : [] },
        { kind: 'act', label: '次の一手', h: up.length ? `単価が上がった${up.length}社と、条件を話し合う` : '単価の変化を、毎月見続ける',
          inside: [up.length ? `${up.map(x => x.n).join('・')}と、単価の理由を確かめる` : '単価の変化を月次の判断会議で見る', t && t.ratio >= 1.05 ? `${t.work}は、別の協力会社に相見積を取る` : '相見積は、上がりが5%を超えたら取る', '上がった分を、お客様の価格に転嫁するか決める'],
          insideNote: `単価の変化を足すと、年に約${F.man(r.extra)}の${r.extra >= 0 ? '支払い増' : '支払い減'}です。`,
          cust: { lead: '仕入れ値の変化を数字で示せるので、価格の相談に根拠を持てます。', quote: '材料と加工の費用の変化を、数字でご説明します', note: '値上げをお願いするときも、理由を具体的に示せます。' },
          note: purpose(ctx) }]
    };
  };

  // No.35 協力会社の納期は、約束より何日遅れているか
  V[35] = function (r, ctx) {
    const w = r.worst, b = r.best, ex = r.ex, ex2 = r.ex2;
    const late = r.rows.filter(x => x.lateRate > 0);
    const dl = l => l.deliveredDay - l.promisedDay;
    const plE = l => plEq(ctx, l, [`約束の納期 ${F.md(l.promisedDate)}`, `実際の納品日 ${F.md(l.deliveredDate)}`, `遅れ ＝ <b style="color:var(--badge)">${dl(l)}日</b>`]);
    return {
      summary: [
        `外注の納品は、平均${F.day(r.avgAll)}遅れている`,
        `遅れた納品は${r.nLate}件で、全体の${F.pct(r.lateRateAll)}`,
        w ? `最も遅れるのは${w.n}で、平均${F.day(w.avg)}` : '',
        `遅れが出た協力会社は${late.length}社`].map(x => x || `納品は${r.n}件`),
      slides: [
        { kind: 'body', label: '結果　協力会社ごとの納期', h: w && w.avg > 0 ? `${w.n}は、約束より平均${F.day(w.avg)}遅れる` : '外注の納品は、約束どおりに届いている', unit: '（直近12か月・納品済みの外注）',
          pane: D.table([{ k: 'n', label: '協力会社', l: 1 }, { k: 'work', label: '作業内容', l: 1, f: shortW }, { k: 'cnt', label: '件数', f: F.num0 }, { k: 'avg', label: '平均の遅れ', f: F.day, hl: 1 }, { k: 'lateRate', label: '遅れた割合', f: F.pct }, { k: 'max', label: '最大の遅れ', f: v => v + '日' }], r.rows),
          points: [`遅れが出たのは${late.length}社です。${late.map(x => x.n).join('、') || 'なし'}`, b ? `${b.n}は${b.cnt}件で遅れなし（平均${F.day(b.avg)}）` : '', '遅れ＝実際の納品日−約束の納期'].filter(Boolean) },
        { kind: 'body', label: '結果　平均の遅れ', h: late.length ? `遅れの多くは、${late.slice(0, 2).map(x => x.n).join('と')}から出ている` : '遅れはどの協力会社にも出ていない', badge: w ? D.badge('最も遅い', F.day(w.avg)) : '',
          pane: `<div style="margin-top:70px">${D.hbars(r.rows.map(x => ({ n: x.n, v: x.avg, label: F.day(x.avg) + '（' + F.pct(x.lateRate) + '）', c: x.avg >= 1 ? 'var(--c4)' : x.avg > 0 ? 'var(--c5)' : 'var(--c1)' })), { head: '平均の遅れ（かっこ内は遅れた割合）', max: Math.max(1, ...r.rows.map(x => x.avg)) })}</div>`,
          points: ['桃：平均1日以上遅れる', '薄い桃：ときどき遅れる', '濃紺：遅れなし'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'MISの発注の、約束の納期と実際の納品日を比べる',
          boxes: D.srcBoxes(['発注', '協力会社台帳'], '会社名でつなぐ', '→ 協力会社ごとの遅れの日数'),
          text: `直近12か月の外注の発注のうち、納品済みの${F.num0(r.n)}行を使っています。早く届いた分は0日として数えます。`, ref: '2層目_発注ごと' },
        { kind: 'eqs', label: '出どころ　発注1件の計算', h: ex && dl(ex) > 0 ? `${ex.partner}の1件は、${dl(ex)}日遅れて届いた` : '発注1件の納期', ref: '2層目_発注ごと',
          items: [ex, ex2].filter(Boolean).map(plE) },
        { kind: 'act', label: '次の一手', h: w && w.avg > 0 ? `納期を約束できる協力先に、急ぎの仕事を寄せる` : '今の協力先で、納期を約束できる',
          inside: [w && w.avg > 0 ? `${w.n}には、納期に余裕のある仕事を回す` : '今の協力先との取引を続ける', b ? `急ぎの${shortW(b.work)}は、${b.n}に頼む` : '急ぎの仕事の頼み先を決める', '遅れの日数を、月次の判断会議で見る'],
          insideNote: w ? `${w.n}の遅れは、直近12か月で合わせて${w.lateDays}日です。` : '',
          cust: { lead: '協力会社の納期の実績をつかんでいるので、無理のない納期をお約束できます。', quote: 'この日までに、確実にお届けします', note: '約束を守る実績が、次の注文につながります。' },
          note: purpose(ctx) }]
    };
  };

  // No.41 外注の見込み額と、実際の請求額のずれ
  V[41] = function (r, ctx) {
    const t = r.top, w0 = r.works[0], ex = r.ex;
    const over = r.rows.filter(x => x.ratio > 1.05);
    return {
      summary: [
        `外注費は、見積で見込んだ額の${F.x(r.ratio)}かかっている`,
        `ずれは、直近12か月で${F.man(r.over)}${r.over >= 0 ? 'の上振れ' : 'の下振れ'}`,
        t ? `ずれが最も大きいのは${t.n}で、見込みの${F.x(t.ratio)}` : '',
        `見込みより5%以上高い協力会社は${over.length}社`].map(x => x || `比べた受注は${r.n}件`),
      slides: [
        { kind: 'body', label: '結果　協力会社ごとの見込みと実際', h: t && t.ratio > 1.05 ? `${t.n}の外注費は、見込みより${F.pct(t.ratio - 1)}高い` : '外注費は、おおむね見込みどおりだ', unit: '（直近12か月・見込みは仮の割合で出したもの）',
          pane: D.table([{ k: 'n', label: '協力会社', l: 1 }, { k: 'work', label: '作業内容', l: 1, f: shortW }, { k: 'cnt', label: '件数', f: F.num0 }, { k: 'est', label: '見込み', f: F.man }, { k: 'act', label: '実際', f: F.man }, { k: 'ratio', label: '実際÷見込み', f: F.x, hl: 1 }, { k: 'diff', label: '差', f: F.man }], r.rows),
          points: [`見込みより5%以上高いのは${over.length}社です。${over.map(x => x.n).join('、') || 'なし'}`, `全体では見込み${F.man(r.est)}に対し、実際は${F.man(r.act)}`, `仮：見積の外注分＝見込みの外部支払額×${F.pct(r.share.other)}（タイベック製品は${F.pct(r.share.tyvek)}）`] },
        { kind: 'body', label: '結果　作業内容ごとのずれ', h: w0 ? `作業内容では、${w0.n}のずれが最も大きい` : '作業内容ごとのずれ', badge: D.badge('全体', F.x(r.ratio)),
          pane: `<div style="margin-top:70px">${D.hbars(r.works.map(x => ({ n: shortW(x.n), v: x.ratio, label: F.x(x.ratio) + '（' + (x.act - x.est >= 0 ? '+' : '') + F.man(x.act - x.est) + '）', c: x.ratio > 1.05 ? 'var(--c4)' : 'var(--c3)' })), { head: '実際÷見込み（かっこ内は差）' })}${D.hbars(r.rows.map(x => ({ n: x.n, v: x.ratio, label: F.x(x.ratio), c: x.ratio > 1.05 ? 'var(--c4)' : 'var(--c3)' })), { head: '協力会社ごと' })}</div>`,
          points: ['桃：見込みより5%を超えて高い', '1.0倍なら見込みどおり', '見積に入れる外注費は、ずれの大きいものから直す'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積の見込みと、実際の外注の発注をつなぐ',
          boxes: D.srcBoxes(['見積', '発注', '受注'], '受注番号でつなぐ', '→ 受注1件ごとの見込みと実際の外注費'),
          text: `直近12か月で、見積と外注の発注がそろう受注${r.n}件を比べています。今のMISの見積に外注の内訳がないため、見込みの外部支払額に標準の割合を掛けて外注分としました（仮）。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: ex ? `この1件は、見込みの${F.x(ex.outsrc / r.exEst)}の外注費がかかった` : '受注1件の見込みと実際', ref: '2層目_受注ごと',
          items: ex ? [{ title: `${ex.no}　${ex.cat}`, sub: `${ex.cust}／${ex.outPartner}／${F.md(ex.date)}受注`, lines: [`見込みの外部支払額 ${F.yen(ex.estOut)} × ${F.pct(r.exShare)}（仮）`, `＝ 見積の外注分 ${F.yen(r.exEst)}`, `実際の外注費 <b>${F.yen(ex.outsrc)}</b>`, `実際÷見込み ＝ <b style="color:var(--badge)">${F.x(ex.outsrc / r.exEst)}</b>`] }] : [] },
        { kind: 'act', label: '次の一手', h: '見積に入れる外注費を、実際に合わせて直す',
          inside: [t ? `${t.n}に頼む仕事は、見積の外注費を${F.x(t.ratio)}にする` : '見積の外注費を直す', '見積に外注の内訳を入れる欄をMISに作る', 'ずれの大きい協力会社と、単価を確かめる'],
          insideNote: `このずれを見積に入れていれば、年に約${F.man(Math.max(0, r.over))}を価格に加えられた計算です。`,
          cust: { lead: '外注費を見込みどおりに収めると、見積の金額を後から変えずに済みます。', quote: 'お見積りの金額で、最後までお受けします', note: '見積どおりの請求は、お客様の信頼につながります。' },
          note: purpose(ctx) }]
    };
  };

  // No.47 同じ作業で、協力会社ごとの単価の差
  V[47] = function (r, ctx) {
    const t = r.top, hi = r.exHi, lo = r.exLo;
    const idx = v => Math.round(v * 100);
    return {
      summary: [
        t ? `同じ${t.n}でも、協力会社で単価に${F.x(t.spread)}の差がある` : '比べられる作業がない',
        t ? `${t.n}で最も高いのは${t.max.n}、最も安いのは${t.min.n}` : '',
        `複数の協力会社に頼む作業は${r.works.length}つ`,
        `高い会社の仕事を最も安い会社の水準で頼むと、年に約${F.man(r.save)}の差`].map(x => x || `協力会社は${r.rows.length}社`),
      slides: [
        { kind: 'body', label: '結果　協力会社ごとの単価の水準', h: t ? `${t.n}の単価は、${t.max.n}が${t.min.n}の${F.x(t.spread)}だ` : '比べられる作業がない', unit: '（直近12か月。指数は、同じ作業・同じ商品分類の平均を100とした水準）',
          pane: D.table([{ k: 'work', label: '作業内容', l: 1, f: shortW }, { k: 'n', label: '協力会社', l: 1 }, { k: 'cnt', label: '件数', f: F.num0 }, { k: 'amount', label: '外注費', f: F.man }, { k: 'unit', label: '1個あたり', f: yen1 }, { k: 'idx', label: '単価の指数', f: idx, hl: 1 }], r.rows),
          points: ['指数が100より大きいほど、同じ仕事に高く払っている', '1個あたりの単価は商品の構成で変わるので、指数で比べる', t ? `差が最も大きいのは${t.n}（${t.k}社）` : ''].filter(Boolean) },
        { kind: 'body', label: '結果　作業ごとの単価の差', h: t ? `単価の差が最も大きい作業は、${t.n}だ` : '作業ごとの単価の差', badge: t ? D.badge(shortW(t.n), F.x(t.spread)) : '',
          pane: `<div style="margin-top:70px">${D.hbars(r.works.map((w, i) => ({ n: shortW(w.n), v: w.spread - 1, label: `${F.x(w.spread)}（${w.max.n} ${idx(w.max.idx)}／${w.min.n} ${idx(w.min.idx)}）`, c: i === 0 ? 'var(--c1)' : 'var(--c3)' })), { head: '最も高い会社÷最も安い会社' })}</div>`,
          points: ['棒の長さ：単価の差の大きさ', 'かっこ内：高い会社と安い会社の指数', '品質や納期の違いも合わせて見る（No.35、No.71）'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '同じ作業・同じ商品分類の平均と、協力会社の単価を比べる',
          boxes: D.srcBoxes(['発注', '受注', '協力会社台帳'], '作業内容と商品分類でそろえる', '→ 協力会社ごとの単価の指数'),
          text: `直近12か月の外注の発注${F.num0(r.n)}行を使っています。指数＝その会社への支払額÷（数量×同じ作業・同じ商品分類の平均単価）。`, ref: '2層目_発注ごと' },
        { kind: 'eqs', label: '出どころ　発注1件ずつの比較', h: hi && lo ? `同じ${hi.cat}でも、1個あたり${yen1(hi.amount / hi.qty)}と${yen1(lo.amount / lo.qty)}に分かれる` : '発注1件の単価', ref: '2層目_発注ごと',
          items: [hi, lo].filter(Boolean).map(l => plEq(ctx, l, [`外注費 ${F.yen(l.amount)} ÷ 数量 ${F.num0(l.qty)}`, `＝ 1個あたり <b style="color:var(--badge)">${yen1(l.amount / l.qty)}</b>`])) },
        { kind: 'act', label: '次の一手', h: t ? `${t.n}の発注先を選び直す` : '発注先を選び直す',
          inside: [t ? `${t.max.n}と、単価の理由を話し合う` : '単価の理由を確かめる', t ? `${t.n}の標準の発注先を、${t.min.n}にするか決める` : '標準の発注先を決める', '新しい発注は、指数100以下の協力会社を先に当たる'],
          insideNote: `単価の差を足すと、年に約${F.man(r.save)}になります。品質と納期を確かめてから切り替えます。`,
          cust: { lead: '同じ品質を、より安い協力会社で作れれば、価格を抑えて提案できます。', quote: '品質はそのままで、価格を見直しました', note: '仕入れの工夫は、競合との価格の差になります。' },
          note: purpose(ctx) }]
    };
  };

  // No.53 外注比率が高く、しかも加工高率が低い商品
  V[53] = function (r, ctx) {
    const t = r.top, g = r.good, hit = r.hit;
    const eq = o => ({ title: `${o.no}　${o.cat}`, sub: `${o.cust}／${o.outPartner || '—'}／${F.md(o.date)}受注`, lines: [`外注費 ${F.yen(o.outsrc)} ÷ 売上 ${F.yen(o.sales)} ＝ 外注比率 <b>${F.pct(o.outsrc / o.sales)}</b>`, `加工高 ${F.yen(o.add)} ÷ 売上 ＝ 加工高率 <b style="color:var(--badge)">${F.pct(o.rate)}</b>`] });
    return {
      summary: [
        t ? `外注比率が高く、加工高率が低い商品の筆頭は${t.n}` : '比べる商品がない',
        t ? `${t.n}は外注比率${F.pct(t.ratio)}、加工高率${F.pct(t.rate)}` : '',
        `平均より外注が多く、加工高率が低い商品は${hit.length}つ`,
        g ? `反対に、${g.n}は外注が少なく加工高率も高い` : ''].map(x => x || `商品分類は${r.rows.length}つ`),
      slides: [
        { kind: 'body', label: '結果　外注比率と加工高率の順位', h: t ? `外注が多く、手元に残りにくい商品の1位は${t.n}だ` : '比べる商品がない', unit: '（直近12か月。合計点が小さいほど要注意）',
          pane: D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'ratio', label: '外注比率', f: F.pct1 }, { k: 'rkOut', label: '順位', f: v => v + '位' }, { k: 'rate', label: '加工高率', f: F.pct1 }, { k: 'rkLow', label: '低さの順位', f: v => v + '位' }, { k: 'score', label: '合計点', f: v => v, hl: 1 }], r.rows),
          points: [`平均より外注が多く加工高率が低いのは${hit.length}つです。${hit.map(x => x.n).join('、') || 'なし'}`, '合計点＝外注比率の高さの順位＋加工高率の低さの順位', `平均の外注比率${F.pct(r.mRatio)}、全体の加工高率${F.pct(r.mRate)}`] },
        { kind: 'body', label: '結果　外注比率と加工高率の散らばり', h: t ? `右下にある${t.n}が、内製か値付けを見直す候補だ` : '外注比率と加工高率', badge: t ? D.badge('外注比率', F.pct(t.ratio)) : '',
          pane: `<div style="margin-top:70px">${D.scatter(r.rows.map(x => ({ x: x.ratio * 100, y: x.rate * 100, n: x.n, label: x.n, c: hit.includes(x) ? '#e2579b' : '#6f62a8', r: 5 + Math.sqrt(x.sales / 1e6) })), { xl: '外注比率（%）', yl: '加工高率（%）', mx: r.mRatio * 100, my: r.mRate * 100, xf: v => Math.round(v) + '%', yf: v => Math.round(v) + '%', aria: '外注比率と加工高率の散布図' })}</div>`,
          points: ['右へ行くほど外注が多い', '下へ行くほど手元に残る割合が低い', '桃：両方とも平均より悪い商品。丸の大きさは売上'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注と発注をつなぎ、外注比率と加工高率を並べる',
          boxes: D.srcBoxes(['受注', '発注'], '受注番号でつなぐ', '→ 商品分類ごとの外注比率と加工高率'),
          text: `直近12か月の受注${r.n}件で計算しています。外注比率は外注の発注だけ、加工高率は外への支払い全体を引いて出します。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: r.sample && r.sample2 ? `外注比率の差が、加工高率の差になって表れる` : '受注1件の計算', ref: '2層目_受注ごと',
          items: [r.sample, r.sample2].filter(Boolean).map(eq) },
        { kind: 'act', label: '次の一手', h: t ? `${t.n}は、内製か値上げかを決める` : '内製か値上げかを決める',
          inside: [t ? `${t.n}の内製の費用を試算する（No.59）` : '内製の費用を試算する', t ? `${t.n}の価格に、外注費の上がりを乗せる` : '価格を見直す', g ? `${g.n}のように、自社で仕上げる商品を増やす` : '自社で仕上げる商品を増やす'],
          insideNote: t ? `${t.n}の加工高率を平均の${F.pct(r.mRate)}まで上げると、加工高は年に約${F.man(Math.max(0, r.mRate - t.rate) * t.sales)}増えます。` : '',
          cust: { lead: g ? `${g.n}は、自社の機械で仕上げる割合が高い商品です。` : '', quote: '自社で仕上げるので、細かいご要望にもすぐお応えできます', note: '内製の強みを、提案の言葉にします。' },
          note: purpose(ctx) }]
    };
  };

  // No.59 内製に切り替えたら、加工高はいくら増えるか
  V[59] = function (r, ctx) {
    const t = r.top, c0 = r.cats[0], ex = r.ex, es = r.exSim;
    const cfgTxt = Object.entries(r.cfg).map(([w, c]) => `${shortW(w)} 1${c.unit}${c.min}分`).join('、');
    return {
      summary: [
        t ? `内製で加工高が最も増えるのは${t.n}で、年に約${F.man(t.gain)}（仮）` : '外注の支払いがない',
        c0 ? `${c0.n}の加工高率は、${F.pct(c0.rate)}から${F.pct(c0.rateAfter)}に上がる（仮）` : '',
        t ? `${t.n}を内製すると、年に約${F.num0(t.hours)}時間の作業が要る` : '',
        '内製の時間と費用は仮の前提。設備と人の手当てを確かめてから決める'].map(x => x || `外注の作業は${r.works.length}つ`),
      slides: [
        { kind: 'body', label: '結果　内製した場合の試算（仮）', h: t ? `${t.n}を内製すると、加工高は年に約${F.man(t.gain)}増える（仮）` : '外注の支払いがない', unit: `（直近12か月の数量で試算。1時間の費用${F.num0(r.rateH)}円、材料費に足す割合${F.pct(r.mat)}はいずれも仮）`,
          pane: D.table([{ k: 'n', label: '作業内容', l: 1, f: shortW }, { k: 'cnt', label: '件数', f: F.num0 }, { k: 'outsrc', label: '今の外注費', f: F.man }, { k: 'hours', label: '内製の時間', f: v => F.num0(v) + '時間' }, { k: 'cost', label: '内製の費用', f: F.man }, { k: 'gain', label: '増える加工高', f: F.man, hl: 1 }], r.works),
          points: [`仮の内製の時間は4つです。${cfgTxt}`, '増える加工高＝今の外注費−内製の費用', t ? `${t.n}は1${t.unit}あたりの外注単価が高いので、差が大きい` : ''].filter(Boolean) },
        { kind: 'body', label: '結果　商品ごとの加工高率', h: c0 ? `${c0.n}の加工高率は、内製で${F.pct(c0.rateAfter)}になる（仮）` : '商品ごとの加工高率', badge: c0 ? D.badge('内製後', F.pct(c0.rateAfter)) : '',
          pane: `<div style="margin-top:70px">${D.pairBars(r.cats.map(c => ({ n: c.n, v1: c.rate, v2: c.rateAfter, l1: F.pct(c.rate), l2: F.pct(c.rateAfter), c2: 'var(--c1)' })), '今の加工高率', '内製した場合（仮）')}</div>`,
          points: t ? [`${t.n}を使う商品は${r.cats.length}つ`, '灰：今の加工高率', '濃紺：内製した場合の加工高率'] : ['内製の候補がない'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '外注の発注と数量に、内製の仮の時間と費用を当てる',
          boxes: [...D.srcBoxes(['発注', '受注'], '受注番号でつなぐ', '→ 作業内容ごとの外注費と数量').slice(0, 2), ['内製の前提（仮）', '1個あたりの時間・1時間の費用'], ['作業内容ごとに比べる', '→ 外注費−内製の費用']],
          text: `直近12か月の受注${r.n}件のうち、外注のある受注で試算しています。内製の時間と費用は、設備の能力と人件費を御社と確かめて置き換えます。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算（仮）', h: ex ? `この1件を内製すると、加工高は${F.man1(es.gain)}増える（仮）` : '受注1件の計算', ref: '2層目_受注ごと',
          items: ex ? [{ title: `${ex.no}　${ex.cat}`, sub: `${ex.cust}／${ex.outPartner}／${F.md(ex.date)}受注`, lines: [`今の外注費 ${F.yen(ex.outsrc)}`, `内製の時間 ${F.num0(ex.q)}${r.cfg[ex.outWork].unit} × ${r.cfg[ex.outWork].min}分 ＝ ${F.n1(es.hours)}時間`, `内製の費用 ${F.n1(es.hours)}時間 × ${F.num0(r.rateH)}円 ＋ 材料 ${F.yen(ex.outsrc * r.mat)} ＝ ${F.yen(es.cost)}`, `増える加工高 ＝ <b style="color:var(--badge)">${F.yen(es.gain)}</b>`, `加工高率 ${F.pct(ex.rate)} → <b>${F.pct((ex.add + es.gain) / ex.sales)}</b>`] }] : [] },
        { kind: 'act', label: '次の一手', h: t ? `${t.n}の内製に要る設備と人を、試算で確かめる` : '内製の試算を確かめる',
          inside: [t ? `${t.n}の内製の時間を、試作で測る` : '内製の時間を測る', '1時間の費用（人と機械）を、実際の数字に置き換える', t ? `年${F.num0(t.hours)}時間を、どの機械と人で回すか決める` : '回す機械と人を決める'],
          insideNote: `仮の前提で、内製の候補を全部足すと年に約${F.man(r.totalGain)}の加工高になります。`,
          cust: { lead: t ? `${t.n}まで自社でできれば、仕上がりと納期を一貫して管理できます。` : '', quote: '印刷から仕上げまで、自社で一貫してお作りします', note: '一貫生産は、メーカーとしての信頼の土台になります。' },
          note: purpose(ctx) }]
    };
  };

  // No.65 来期、外注費はいくらになりそうか
  V[65] = function (r, ctx) {
    const t = r.top, u = r.upMost, ex = r.ex;
    return {
      summary: [
        `来期の外注費は、約${F.man(r.fc)}の見込み（直近12か月は${F.man(r.now)}）`,
        `月にならすと約${F.man(r.monthly)}の支払い`,
        u ? `単価の上がりが最も大きいのは${u.n}で、${chg(u.rise)}` : '',
        `受注残の外注は、すでに${F.man(r.backlog)}が決まっている`].map(x => x || `外注の作業は${r.rows.length}つ`),
      slides: [
        { kind: 'body', label: '結果　作業内容ごとの見込み', h: `来期の外注費は、約${F.man(r.fc)}になる見込みだ`, unit: '（数量は直近12か月と同じと仮定。単価の上がり方はNo.29と同じ計算）',
          pane: D.table([{ k: 'n', label: '作業内容', l: 1, f: shortW }, { k: 'now', label: '直近12か月', f: F.man }, { k: 'rise', label: '単価の変化', f: chg }, { k: 'basis', label: '比べ方', l: 1 }, { k: 'fc', label: '来期の見込み', f: F.man, hl: 1 }, { k: 'backlog', label: '受注残の分', f: F.man }], r.rows),
          points: [`全体は直近12か月の${F.x(r.growth)}`, `受注残の外注は${r.nBacklog}件で${F.man(r.backlog)}。来期の初めに支払う`, t ? `最も大きいのは${t.n}の${F.man(t.fc)}` : ''].filter(Boolean) },
        { kind: 'body', label: '結果　月ごとの外注費', h: `外注費は月によって${F.man(Math.min(...r.months.map(m => m.v)))}から${F.man(r.peak.v)}まで動く`, badge: D.badge('月の平均', F.m0(r.monthly) + '万'),
          pane: `<div style="margin-top:70px">${D.columns(r.months.map(m => ({ n: m.n, v: m.v, c: m === r.peak ? '#e2579b' : '#a39bcc' })), { yf: v => Math.round(v / 1e4) + '万', vf: v => Math.round(v / 1e4), aria: '月ごとの外注費' })}</div>`,
          points: ['直近12か月の、受注した月ごとの外注費', `桃：最も多い${r.peak.n}`, '支払いの山を、資金繰りの表に入れる'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '直近12か月の外注費に、単価の上がり方を掛ける',
          boxes: D.srcBoxes(['発注', '受注'], '作業内容ごとに足す', '→ 単価の変化を掛けて来期の見込み'),
          text: `直近12か月の外注の発注${F.num0(r.n)}行と、まだ納品していない受注の外注の発注${r.nBacklog}行を使っています。`, ref: '2層目_発注ごと' },
        { kind: 'eqs', label: '出どころ　見込みの計算', h: u ? `${u.n}は、単価の上がりで${F.man(u.fc - u.now)}増える見込みだ` : '見込みの計算', ref: '2層目_発注ごと',
          items: [...(u ? [{ title: `${u.n}の来期の見込み`, sub: `比べ方：${u.basis}`, lines: [`直近12か月 ${F.man(u.now)} × 単価の変化 ${F.x(u.rise)}`, `＝ 来期の見込み <b style="color:var(--badge)">${F.man(u.fc)}</b>`] }] : []), ...(ex ? [plEq(ctx, ex, [`数量 ${F.num0(ex.qty)} × 単価 ${yen1(ex.unitPrice)}`, `＝ 外注費 <b>${F.yen(ex.amount)}</b>`, u ? `来期の単価なら約 ${F.yen(ex.amount * u.rise)}` : ''].filter(Boolean))] : [])] },
        { kind: 'act', label: '次の一手', h: '外注費の支払いを、資金繰りの表に入れる',
          inside: [`来期の外注費${F.man(r.fc)}を、月${F.man(r.monthly)}として資金繰りに入れる`, u && u.rise > 1 ? `${u.n}の単価を、年の初めに協力会社と決める` : '単価を年の初めに協力会社と決める', '受注残の外注の支払い日を、先に確かめる'],
          insideNote: `数量が1割増えると、外注費は約${F.man(r.fc * .1)}増えます。`,
          cust: { lead: '仕入れの見通しを立てているので、年間の価格をお約束できます。', quote: '1年分のご注文なら、価格を固定してお受けします', note: '年間の契約は、外注費の見通しを確かにします。' },
          note: purpose(ctx) }]
    };
  };

  // No.71 組立・箱詰めの標準の協力先をどこにするか
  V[71] = function (r, ctx) {
    const b = r.best, ch = r.cheapest, fa = r.fastest, mo = r.most;
    const idx = v => Math.round(v * 100);
    const dTxt = v => isFinite(v) ? F.day(v) : '—';
    const pt = v => (Math.round(v * 10) / 10).toFixed(1) + '点';
    return {
      summary: [
        b ? `${r.work}の標準の協力先には、${b.n}が最も合う` : `${r.work}の発注がない`,
        b ? `${b.n}は単価の指数${idx(b.idx)}、平均の遅れ${dTxt(b.delay)}` : '',
        mo && b && mo !== b ? `件数が最も多いのは${mo.n}だが、合計点は${b.n}が上` : (mo ? `件数も${mo.n}が最も多い` : ''),
        `全部を${b ? b.n : '最もよい協力先'}の単価で頼むと、年に約${F.man(r.save)}の差`].map(x => x || `協力先は${r.rows.length}社`),
      slides: [
        { kind: 'body', label: '結果　協力先の3つの点', h: b ? (b === ch && b === fa ? `${r.work}は、${b.n}が単価・納期とも最もよい` : `${r.work}は、3つの点の合計で${b.n}が最もよい`) : `${r.work}の発注がない`, unit: '（直近12か月。各点は0〜1点、合計3点）',
          pane: D.table([{ k: 'n', label: '協力先', l: 1 }, { k: 'cnt', label: '件数', f: F.num0 }, { k: 'unit', label: '1個あたり', f: yen1 }, { k: 'idx', label: '単価の指数', f: idx }, { k: 'delay', label: '平均の遅れ', f: dTxt }, { k: 'sPrice', label: '単価の点', f: pt }, { k: 'sDelay', label: '納期の点', f: pt }, { k: 'sCnt', label: '件数の点', f: pt }, { k: 'score', label: '合計', f: pt, hl: 1 }], r.rows),
          points: ['3つの点で判定します。単価（指数が低いほど高い点）、納期（遅れが少ないほど高い点）、件数（多いほど高い点）', ch ? `単価が最も安いのは${ch.n}、遅れが最も少ないのは${fa.n}` : '', b && b.cnt < (mo ? mo.cnt : 0) ? `${b.n}は件数が${b.cnt}件と少ない。試しに増やして確かめる` : '件数の点は、取引の経験の多さを表す'].filter(Boolean) },
        { kind: 'body', label: '結果　合計点の比較', h: b ? `合計点は${b.n}が${pt(b.score)}で最も高い` : '合計点の比較', badge: b ? D.badge(b.n, pt(b.score)) : '',
          pane: `<div style="margin-top:70px">${D.stack100(r.rows.map(x => ({ n: x.n + '（' + pt(x.score) + '）', parts: [x.sPrice, x.sDelay, x.sCnt] })), ['単価の点', '納期の点', '件数の点'], { colors: ['var(--c1)', 'var(--c4)', 'var(--c3)'] })}${D.hbars(r.rows.map((x, i) => ({ n: x.n, v: x.score, label: pt(x.score), c: i === 0 ? 'var(--c1)' : 'var(--c3)' })), { head: '合計点（3点満点）', max: 3 })}</div>`,
          points: ['上：合計点の中身（割合）', '下：合計点の大きさ', '点の重みは同じ。重みは御社と決め直せる'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'MISの発注から、単価・遅れ・件数をそろえる',
          boxes: D.srcBoxes(['発注', '協力会社台帳', '受注'], '会社名と受注番号でつなぐ', '→ 協力先ごとの3つの点'),
          text: `直近12か月の${r.work}の発注${r.n}行を使っています。単価の指数は、同じ作業・同じ商品分類の平均を100とした水準です。`, ref: '2層目_発注ごと' },
        { kind: 'eqs', label: '出どころ　発注1件ずつ', h: r.ex ? `${r.ex.partner}の1件は、1個あたり${yen1(r.ex.amount / r.ex.qty)}で届いた` : '発注1件', ref: '2層目_発注ごと',
          items: [r.ex, r.ex2].filter(Boolean).map(l => plEq(ctx, l, [`外注費 ${F.yen(l.amount)} ÷ 数量 ${F.num0(l.qty)} ＝ <b>${yen1(l.amount / l.qty)}</b>`, `約束 ${F.md(l.promisedDate)} → 納品 ${l.deliveredDate ? F.md(l.deliveredDate) : '未納品'}`, l.deliveredDate ? `遅れ ＝ <b style="color:var(--badge)">${l.deliveredDay - l.promisedDay}日</b>` : ''].filter(Boolean))) },
        { kind: 'act', label: '次の一手', h: b ? `${r.work}の標準の協力先を、${b.n}に決める` : '標準の協力先を決める',
          inside: [b ? `${b.n}に、次の3件を試しに頼む` : '試しに頼む協力先を決める', b ? `${b.n}が受けられる月の数量を確かめる` : '受けられる数量を確かめる', mo && b && mo !== b ? `${mo.n}は、急ぎでない仕事の予備にする` : 'ほかの協力先は予備にする'],
          insideNote: `全部を${b ? b.n : '最もよい協力先'}の単価で頼めると、年に約${F.man(r.save)}の差になります。`,
          cust: { lead: 'ノベルティや紙器の組立・箱詰めまで、決まった協力先で安定してお受けできます。', quote: '組立・箱詰めまで含めて、納期をお約束します', note: 'メーカーの仕事を受ける土台になります。' },
          note: purpose(ctx) }]
    };
  };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

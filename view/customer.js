/* 見せ方：切り口「顧客」と掛け合わせ（No.73・75）。calc の結果を受け取り、文と図を組み立てる。数字を手で書かない。 */
(function (IW) {
  'use strict';
  const V = IW.view = IW.view || {};
  const F = IW.F, D = IW.deck;
  const purpose = ctx => '目的：' + ctx.meta.purpose;
  const names = (a, k = 'n') => a.map(x => x[k]).join('、');
  // 並べる前に数を言う：「◯◯する顧客は3社です。A、B、C」
  const nList = (a, what) => a.length > 1 ? `${what}顧客は${a.length}社です。${names(a)}` : `${what}顧客は${names(a)}`;
  const cnt = a => a.length + (a.length ? 'つです。' + names(a) : 'つです');
  const days = v => isFinite(v) ? F.day(v) : '—';
  const sign = v => (v >= 0 ? '+' : '−') + F.man(Math.abs(v));
  const top = (a, k) => a.slice(0, k);

  // No.2 上位の顧客が、加工高の何%を占めるか
  V[2] = function (r, ctx) {
    const { S, top: t1, topN, top10, top3 } = r;
    const rows = top(S, 12);
    const rest = S.length - rows.length;
    return {
      summary: [
        `上位${topN}社で、加工高の${F.pct(top10)}を占める`,
        `いちばん大きい${t1.n}だけで${F.pct(t1.share)}`,
        `上位3社の合計は${F.pct(top3)}`,
        `取引のある${r.custCount}社のうち、残る${r.custCount - topN}社で${F.pct(1 - top10)}`],
      slides: [
        { kind: 'body', label: '結果　顧客ごとの加工高', h: `上位${topN}社が、加工高の${F.pct(top10)}を生んでいる`, unit: '（直近12か月・加工高の大きい順）',
          pane: D.table([{ k: (x) => S.indexOf(x) + 1 + '位', label: '順位' }, { k: 'n', label: '顧客', l: 1 }, { k: 'ind', label: '業種', l: 1 }, { k: 'add', label: '加工高', f: F.man }, { k: 'share', label: '構成比', f: F.pct1, hl: 1 }, { k: x => U2.cum(S, x), label: '累計', f: F.pct }], rows),
          points: [`1位の${t1.n}が抜けると、加工高の${F.pct(t1.share)}が消える`, `上位3社だけで${F.pct(top3)}を占める`, rest > 0 ? `表にない${rest}社の合計は${F.pct(1 - U2.sumShare(rows))}` : '取引のある顧客はすべて表に載せた'] },
        { kind: 'body', label: '結果　加工高の偏り', h: `1位の${t1.n}だけで、加工高の${F.pct(t1.share)}を占める`, badge: D.badge(`上位${topN}社`, F.pct(top10)),
          pane: `<div style="margin-top:70px">${D.hbars(top(S, 10).map((x, i) => ({ n: x.n, v: x.share, label: F.pct1(x.share), c: i < 3 ? 'var(--c1)' : 'var(--c3)' })), { head: '加工高の構成比' })}</div>`,
          points: ['濃紺：上位3社', '1社が抜けたときの打撃の大きさを示す', `${r.custCount}社の平均は1社${F.pct(1 / r.custCount)}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注と発注を受注番号でつなぎ、顧客ごとに加工高を足す',
          boxes: D.srcBoxes(['受注', '発注'], '受注番号でつなぐ', '→ 顧客ごとに加工高を足す'),
          text: `直近12か月の受注${r.n}件すべてで、受注金額から外への支払額を引きました。顧客名で足しています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　1社の計算', h: `${t1.n}の加工高は${F.man(t1.add)}だ`,
          items: [{ title: t1.n, sub: `${t1.ind}／受注${t1.cnt}件`, lines: [`売上 ${F.man(t1.sales)} − 外への支払額 ${F.man(t1.out)}`, `＝ 加工高 <b>${F.man(t1.add)}</b>`, `全体の加工高 ${F.man(r.total)} に対し`, `構成比 ＝ <b style="color:var(--badge)">${F.pct1(t1.share)}</b>`] }, D.orderEq([...t1.a].sort((a, b) => b.add - a.add)[0])], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `上位${Math.min(3, S.length)}社との取引を守り、次の柱を育てる`,
          inside: [nList(top(S, 3), '社長が定期的に訪ねる'), `上位${topN}社の受注の動きを、月次の判断会議で毎月確かめる`, `${F.pct(t1.share)}を占める1位に頼らないよう、11位以下から伸ばす先を選ぶ`],
          insideNote: `仮に1位の${t1.n}を失うと、加工高は年に約${F.man(t1.add)}減ります。`,
          cust: { lead: '取引の大きいお客様には、年間の発注の見通しを一緒に立てます。', quote: '来年の発注の予定を、先に教えていただけませんか', note: '先の見通しが分かると、機械の時間と材料を前もって押さえられます。' },
          note: purpose(ctx) }]
    };
  };
  const U2 = {
    cum: (S, x) => { let s = 0; for (const y of S) { s += y.share; if (y === x) break } return s },
    sumShare: a => a.reduce((s, x) => s + x.share, 0)
  };

  // No.8 上位20%の顧客で、加工高の何%を占めるか（ABC）
  V[8] = function (r, ctx) {
    const { S, n20, share20, cnt: c, shareA } = r;
    const tag = x => `<span class="tag ${x.cls.toLowerCase()}">${x.cls}</span>`;
    const A = S.filter(x => x.cls === 'A');
    return {
      summary: [
        `上位20%の${n20}社で、加工高の${F.pct(share20)}を占める`,
        `加工高の8割までを生むAの顧客は${c.A}社`,
        `Bは${c.B}社、Cは${c.C}社`,
        `Aの${c.A}社が、社長が直接訪ねる候補になる`],
      slides: [
        { kind: 'body', label: '結果　顧客のA・B・C', h: `上位20%の${n20}社が、加工高の${F.pct(share20)}を生む`, unit: '（直近12か月・加工高の大きい順。上位12社）',
          pane: D.table([{ k: x => S.indexOf(x) + 1 + '位', label: '順位' }, { k: 'n', label: '顧客', l: 1 }, { k: 'add', label: '加工高', f: F.man }, { k: 'share', label: '構成比', f: F.pct1 }, { k: 'cum', label: '累計', f: F.pct, hl: 1 }, { k: x => tag(x), label: '区分' }], top(S, 12), { plainHl: 1 }),
          points: [`A：累計で加工高の8割までの${c.A}社。全体の${F.pct(shareA)}を生む`, `B：8割から95%までの${c.B}社`, `C：残りの${c.C}社。合わせても加工高の${F.pct(U2.sumShare(S.filter(x => x.cls === 'C')))}`] },
        { kind: 'body', label: '結果　累計の割合', h: `加工高の8割は、${S.length}社のうち${c.A}社で生まれている`, badge: D.badge('上位20%', F.pct(share20)),
          pane: `<div style="margin-top:60px">${D.pareto(S.map(x => ({ n: x.n, v: x.add })), { aria: '顧客ごとの加工高（大きい順）と累計の割合' })}</div>`,
          points: ['棒：顧客ごとの加工高（大きい順）', '桃の線：累計の割合。点線が8割', '濃紺がA、薄紫がB、灰がC'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '顧客ごとの加工高を大きい順に並べ、累計で区切る',
          boxes: D.srcBoxes(['受注', '発注'], '大きい順に並べる', '→ 累計8割までA、95%までB、残りC'),
          text: `直近12か月の受注${r.n}件から、顧客${S.length}社の加工高を出しました。累計の割合で3つに分けています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　区切りの計算', h: `Aの最後は${A[A.length - 1].n}だ`,
          items: [A[A.length - 1], S[c.A]].filter(Boolean).map(x => ({ title: `${S.indexOf(x) + 1}位　${x.n}`, sub: x.ind, lines: [`加工高 ${F.man(x.add)} ÷ 全体 ${F.man(r.total)}`, `＝ 構成比 ${F.pct1(x.share)}`, `1位からの累計 ＝ <b>${F.pct1(x.cum)}</b>`, `前の顧客までの累計が8割未満ならA ＝ <b style="color:var(--badge)">${x.cls}</b>`] })) },
        { kind: 'act', label: '次の一手', h: `Aの${c.A}社に、社長の時間を集める`,
          inside: [`Aの${c.A}社を、社長が直接訪ねる先にする`, `Bの${c.B}社は、担当者が四半期ごとに提案する`, `Cの${c.C}社は、見本と案内の送付で関係を保つ`],
          insideNote: `上位20%の${n20}社の加工高は、年に${F.man(r.total * share20)}です。`,
          cust: { lead: 'Aのお客様には、社長が自分で次の企画を聞きに行きます。', quote: '来期の販促の計画を、早めにご相談ください', note: '大口の企画を早くつかむと、機械と協力会社の手配に余裕ができます。' },
          note: purpose(ctx) }]
    };
  };

  // No.14 加工高率が低い顧客はどこか
  V[14] = function (r, ctx) {
    const { big, worst, best, overall, below, gap } = r;
    return {
      summary: [
        `全体の加工高率は${F.pct(overall)}`,
        `売上${worst.salesRank}位の${worst.n}は、加工高率${F.pct(worst.rate)}で上位12社の中で最も低い`,
        `売上上位12社のうち、全体を下回るのは${below.length}社`,
        `下回る${below.length}社が全体並みになると、加工高は年に約${F.man(gap)}増える`],
      slides: [
        { kind: 'body', label: '結果　顧客ごとの加工高率', h: `売上${worst.salesRank}位の${worst.n}は、加工高率が${F.pct(worst.rate)}にとどまる`, unit: '（直近12か月・売上の大きい12社）',
          pane: D.table([{ k: x => x.salesRank + '位', label: '売上の順位' }, { k: 'n', label: '顧客', l: 1 }, { k: 'sales', label: '売上', f: F.man }, { k: 'add', label: '加工高', f: F.man }, { k: 'rate', label: '加工高率', f: (v) => v < overall ? `<span class="dn">${F.pct(v)}</span>` : F.pct(v), hl: 1 }], big),
          points: [`全体の加工高率は${F.pct(overall)}。桃の数字はそれを下回る顧客`, `いちばん高いのは${best.n}の${F.pct(best.rate)}`, `${worst.n}との差は${Math.round((best.rate - worst.rate) * 100)}ポイント`] },
        { kind: 'body', label: '結果　加工高率の比較', h: `加工高率の低い顧客は、売上が大きくても手元に残りにくい`, badge: D.badge('最低', F.pct(worst.rate)),
          pane: `<div style="margin-top:70px">${D.hbars(r.low.map(x => ({ n: x.n, v: x.rate, label: F.pct(x.rate), c: x.rate < overall ? 'var(--c4)' : 'var(--c1)' })), { head: '加工高率（低い順）' })}</div>`,
          points: ['桃：全体を下回る顧客', '濃紺：全体以上の顧客', `下回る顧客の売上合計は${F.man(r.below.reduce((s, x) => s + x.sales, 0))}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注と発注をつなぎ、顧客ごとに加工高率を出す',
          boxes: D.srcBoxes(['受注', '発注'], '受注番号でつなぐ', '→ 顧客ごとに 加工高÷売上'),
          text: `直近12か月の受注${r.n}件で、加工高と売上を顧客ごとに足しました。割り算は足したあとにしています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　1社の計算', h: `${worst.n}の加工高率は${F.pct(worst.rate)}だ`,
          items: [{ title: worst.n, sub: `${worst.ind}／受注${worst.cnt}件`, lines: [`売上 ${F.man(worst.sales)} − 外への支払額 ${F.man(worst.out)}`, `＝ 加工高 <b>${F.man(worst.add)}</b>`, `加工高 ÷ 売上 ＝ <b style="color:var(--badge)">${F.pct1(worst.rate)}</b>`, `全体並み（${F.pct(overall)}）なら加工高は ${F.man(worst.sales * overall)}`] }, D.orderEq([...worst.a].sort((a, b) => a.rate - b.rate)[0])], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${worst.n}とは、価格か仕様を相談する`,
          inside: [`${worst.n}の見積の値引きと仕様を、受注ごとに確かめる`, `全体を下回る${below.length}社は、次の見積から最低の加工高率を決めて出す`, '加工高率を、顧客ごとに月次で追う'],
          insideNote: `下回る${below.length}社が全体並みの${F.pct(overall)}になると、加工高は年に約${F.man(gap)}増えます。`,
          cust: { lead: '同じ予算で、仕様を選び直す案を出します。', quote: '紙と加工を変えると、この金額で同じ見栄えにできます', note: '値上げではなく、仕様の選び直しとして相談できます。' },
          note: purpose(ctx) }]
    };
  };

  // No.20 1件あたり・1時間あたりで稼がせてくれる顧客はどこか
  V[20] = function (r, ctx) {
    const { byPerH, top: t, bot: b, avgPerH } = r;
    return {
      summary: [
        `1時間あたり加工高が最も高いのは${t.n}で、${F.man1(t.perH)}`,
        `最も低い${b.n}は${F.man1(b.perH)}`,
        `両者の差は${F.x(r.ratio)}`,
        `全体の平均は1時間あたり${F.man1(avgPerH)}`],
      slides: [
        { kind: 'body', label: '結果　顧客ごとの稼ぎ方', h: `同じ1時間でも、${t.n}は${b.n}の${F.x(r.ratio)}を稼がせてくれる`, unit: '（直近12か月・加工高の大きい12社を1時間あたりの高い順に）',
          pane: D.table([{ k: 'n', label: '顧客', l: 1 }, { k: 'cnt', label: '件数', f: v => v + '件' }, { k: 'perOrder', label: '1件あたり加工高', f: F.man1 }, { k: 'min', label: '機械の時間', f: F.h }, { k: 'perH', label: '1時間あたり加工高', f: F.man1, hl: 1 }], byPerH),
          points: [`全体の平均は1時間あたり${F.man1(avgPerH)}`, `平均を上回るのは${byPerH.filter(x => x.perH > avgPerH).length}社`, `${b.n}は1件あたり${F.man1(b.perOrder)}で、機械を${F.h(b.min)}使う`] },
        { kind: 'body', label: '結果　1時間あたりの比較', h: `${t.n}の1時間は、平均の${F.x(t.perH / avgPerH)}の価値がある`, badge: D.badge('最大差', F.x(r.ratio)),
          pane: `<div style="margin-top:70px">${D.pairBars(byPerH.map((x, i) => ({ n: x.n, v1: x.perOrder, l1: F.m1(x.perOrder), v2: x.perH, l2: F.m1(x.perH), c2: i < 2 ? 'var(--c1)' : i >= byPerH.length - 2 ? 'var(--c4)' : 'var(--c3)' })), '1件あたり加工高（万円）', '1時間あたり加工高（万円）')}</div>`,
          points: ['濃紺：1時間あたりの上位2社', '桃：下位2社', '1件が大きくても、時間がかかれば1時間あたりは下がる'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注・発注・機械のタイマーを、受注番号でつなぐ',
          boxes: D.srcBoxes(['受注', '発注', 'タイマー'], '受注番号でつなぐ', '→ 顧客ごとに 加工高÷機械の時間'),
          text: `直近12か月の受注${r.n}件で、加工高と機械の時間を顧客ごとに足しました。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: `${t.n}と${b.n}の受注では、1時間あたりが大きく違う`, items: [r.sample, r.sampleB].filter(Boolean).map(o => D.orderEq(o)), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: '機械の時間を、稼がせてくれる顧客の仕事に回す',
          inside: [nList(top(byPerH, 2), '仕事を機械の予定に優先して入れる'), `${b.n}の仕事は、段取りと数量の条件を見直す`, '顧客ごとの1時間あたり加工高を、月次で確かめる'],
          insideNote: `${b.n}の機械の時間${F.h(b.min)}を平均の稼ぎ方で使えると、加工高は年に約${F.man(b.min / 60 * (avgPerH - b.perH))}増えます。`,
          cust: { lead: '効率よく作れる仕様と数量を、お客様と一緒に決めます。', quote: 'まとめてご注文いただくと、納期と価格で応えられます', note: '段取りの回数が減ると、お客様の価格にも返せます。' },
          note: purpose(ctx) }]
    };
  };

  // No.26 取引が増えている顧客と、減っている顧客はどこか
  V[26] = function (r, ctx) {
    const up = r.up.filter(x => x.diff > 0).slice(0, 6), down = r.down.filter(x => x.diff < 0).slice(0, 6);
    const u1 = up[0], d1 = down[0];
    const g = x => x.isNew ? '新規' : x.lost ? '取引なし' : F.pct(x.growth);
    const rows = [...up, ...down];
    return {
      summary: [
        `加工高が前年より増えた顧客は${r.upCount}社、減った顧客は${r.downCount}社`,
        u1 ? `最も増えたのは${u1.n}で、${sign(u1.diff)}` : '前年より増えた顧客はない',
        d1 ? `最も減ったのは${d1.n}で、${sign(d1.diff)}` : '前年より減った顧客はない',
        `前年の取引先のうち${r.lostC.length}社は、直近12か月の受注がない`],
      slides: [
        { kind: 'body', label: '結果　顧客ごとの増減', h: d1 ? `${d1.n}は、加工高が前年より${F.man(-d1.diff)}減った` : `${u1.n}は、加工高が前年より${F.man(u1.diff)}増えた`, unit: '（直近12か月と、その前の12か月。増えた上位6社と減った上位6社）',
          pane: D.table([{ k: 'n', label: '顧客', l: 1 }, { k: 'add0', label: '前の12か月', f: F.man }, { k: 'add', label: '直近12か月', f: F.man }, { k: 'diff', label: '増減', f: v => `<span class="${v > 0 ? 'up' : 'dn'}">${sign(v)}</span>`, hl: 1 }, { k: x => g(x), label: '前年比' }], rows, { plainHl: 1 }),
          points: [`全体の加工高は前年比${F.pct(r.growth)}`, `新しく取引が始まった顧客は${r.newC.length}社`, `受注がなくなった顧客は${r.lostC.length}社です。${r.lostC.length ? names(top(r.lostC, 3)) + 'など' : ''}`] },
        { kind: 'body', label: '結果　増減の大きさ', h: r.totalNow >= r.totalPrev ? `全体の加工高は、前年より${F.man(r.totalNow - r.totalPrev)}増えた` : `全体の加工高は、前年より${F.man(r.totalPrev - r.totalNow)}減った`, badge: D.badge('全体', F.pct(r.growth)),
          pane: `<div style="margin-top:70px">${D.hbars(rows.map(x => ({ n: x.n, v: x.diff, label: sign(x.diff), c: x.diff > 0 ? 'var(--c1)' : 'var(--c4)' })), { head: '加工高の増減（前年との差）' })}</div>`,
          points: ['濃紺：増えた顧客', '桃：減った顧客', `前年の加工高${F.man(r.totalPrev)}から${F.man(r.totalNow)}へ`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '同じ顧客の加工高を、2つの12か月で並べる',
          boxes: D.srcBoxes(['受注', '発注'], '顧客名で並べる', '→ 直近12か月 − 前の12か月'),
          text: `直近12か月の受注${r.n}件と、その前の12か月の受注${r.n0}件を使いました。顧客名でそろえています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　1社の計算', h: '増えた顧客と減った顧客を、1社ずつ確かめる',
          items: [u1, d1].filter(Boolean).map(x => ({ title: x.n, sub: x.ind, lines: [`直近12か月の加工高 ${F.man(x.add)}`, `前の12か月の加工高 ${F.man(x.add0)}`, `差 ＝ <b>${sign(x.diff)}</b>`, `前年比 ＝ <b style="color:var(--badge)">${g(x)}</b>`] })), ref: '3層目_顧客' },
        { kind: 'act', label: '次の一手', h: '増えた顧客は担当を固め、減った顧客には理由を聞く',
          inside: [u1 ? nList(top(up, 3), '担当者を固定する') : '増えた顧客が出たら、担当者を固定する', d1 ? nList(top(down, 3), '減った理由を聞きに行く') : '減った顧客が出たら、理由を聞きに行く', `受注がなくなった${r.lostC.length}社に、近況を聞く連絡を入れる`],
          insideNote: d1 ? `減った上位3社の減少分は、合わせて年${F.man(-down.slice(0, 3).reduce((s, x) => s + x.diff, 0))}です。` : '',
          cust: { lead: '取引が減ったお客様には、まず困りごとを聞きます。', quote: '最近の販促で、困っていることはありませんか', note: '値下げより先に、相手の事情を知ることから始めます。' },
          note: purpose(ctx) }]
    };
  };

  // No.32 顧客ごとの発注間隔と、入金までの日数
  V[32] = function (r, ctx) {
    const wp = r.withPay, slowest = wp[0], fastest = wp[wp.length - 1];
    const rows = top(wp, 12);
    return {
      summary: [
        `請求から入金までは、平均${days(r.avgPay)}`,
        `最も遅い${slowest.n}は、平均${days(slowest.payDays)}`,
        `入金まで60日を超える顧客は${r.slow.length}社`,
        `同じ顧客の発注の間隔は、平均${days(r.avgIv)}`],
      slides: [
        { kind: 'body', label: '結果　顧客ごとの間隔と入金', h: `${slowest.n}は、入金まで平均${days(slowest.payDays)}かかる`, unit: '（直近12か月・入金までの日数の長い12社）',
          pane: D.table([{ k: 'n', label: '顧客', l: 1 }, { k: 'cnt', label: '受注', f: v => v + '件' }, { k: 'interval', label: '発注の間隔', f: days }, { k: 'sales', label: '売上', f: F.man }, { k: 'payDays', label: '入金までの日数', f: v => v > 60 ? `<span class="dn">${days(v)}</span>` : days(v), hl: 1 }], rows, { plainHl: 1 }),
          points: [`全体の平均は${days(r.avgPay)}。桃は60日を超える顧客`, `最も早い${fastest.n}は${days(fastest.payDays)}`, `60日を超える${r.slow.length}社の売上は合わせて${F.man(r.slowSales)}`] },
        { kind: 'body', label: '結果　入金までの日数', h: `60日を超える${r.slow.length}社の分だけ、お金の戻りが遅れている`, badge: D.badge('平均', days(r.avgPay)),
          pane: `<div style="margin-top:70px">${D.hbars(rows.map(x => ({ n: x.n, v: x.payDays, label: days(x.payDays), c: x.payDays > 60 ? 'var(--c4)' : 'var(--c3)' })), { head: '請求から入金までの日数' })}</div>`,
          points: ['桃：60日を超える顧客', `発注の間隔が分かると、次の提案の時期を決められる`, `平均より遅い分の売上は、常に約${F.man(r.tied)}が手元にない計算`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注と会計の請求・入金の記録を、受注番号でつなぐ',
          boxes: D.srcBoxes(['受注', '入金'], '受注番号でつなぐ', '→ 発注日の差と、入金日−請求日'),
          text: `直近12か月の受注${r.n}件のうち、入金済みの${r.paidN}件で入金までの日数を出しました。発注の間隔は、同じ顧客の受注日の差です。`, ref: '1層目_入金' },
        { kind: 'eqs', label: '出どころ　1件の計算', h: `${slowest.n}の入金と、発注の間隔を確かめる`,
          items: [r.sample ? { title: `${r.sample.no}　${r.sample.cust}`, sub: r.sample.cat, lines: [`請求日 ${IW.dates.iso(r.sample.invDay)}`, `入金日 ${IW.dates.iso(r.sample.paidDay)}`, `入金日 − 請求日 ＝ <b style="color:var(--badge)">${r.sample.payDays}日</b>`, `売上 ${F.man(r.sample.sales)}`] } : null,
            r.ivSample.length >= 2 ? { title: r.ivSample[0].cust, sub: `受注${r.ivSample.length}件の受注日`, lines: [r.ivSample.slice(0, 5).map(o => F.md(o.date)).join('、') + (r.ivSample.length > 5 ? '…' : ''), `最初から最後まで ${r.ivSample[r.ivSample.length - 1].day - r.ivSample[0].day}日`, `間の数 ${r.ivSample.length - 1}`, `発注の間隔の平均 ＝ <b style="color:var(--badge)">${days((r.ivSample[r.ivSample.length - 1].day - r.ivSample[0].day) / (r.ivSample.length - 1))}</b>`] } : null].filter(Boolean), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: '入金の遅い顧客とは、支払いの条件を話す',
          inside: [`60日を超える${r.slow.length}社と、支払いの条件を見直す`, '発注の間隔に合わせて、次の提案の日を決める', '入金までの日数を、月次で確かめる'],
          insideNote: r.slow.length ? `60日を超える${r.slow.length}社が平均並みに払うと、約${F.man(r.tied)}が早く手元に戻ります。` : '',
          cust: { lead: '次の発注の時期に合わせて、先に案内を送ります。', quote: 'そろそろ前回の印刷物の切り替え時期ではありませんか', note: '支払いの条件は、取引の大きさに合わせて相談します。' },
          note: purpose(ctx) }]
    };
  };

  // No.38 見積の金額と、受注の金額の差（値引き）はいくらか
  V[38] = function (r, ctx) {
    const t = r.top, rows = top(r.byDisc, 12), ind1 = r.byInd[0];
    return {
      summary: [
        `見積から受注までの値引きは、全体で平均${F.pct1(r.overall)}`,
        `最も値引きが大きいのは${t.n}で、${F.pct1(t.disc)}`,
        `業種では${ind1.n}が${F.pct1(ind1.disc)}で最も大きい`,
        `直近12か月の値引きの合計は${F.man(r.totalCut)}`],
      slides: [
        { kind: 'body', label: '結果　顧客ごとの値引き', h: `${t.n}は、見積から平均${F.pct1(t.disc)}値引きしている`, unit: '（直近12か月・値引き率の大きい12社）',
          pane: D.table([{ k: 'n', label: '顧客', l: 1 }, { k: 'cnt', label: '受注', f: v => v + '件' }, { k: 'quote', label: '見積額', f: F.man }, { k: 'sales', label: '受注額', f: F.man }, { k: 'cut', label: '値引き額', f: F.man }, { k: 'disc', label: '値引き率', f: F.pct1, hl: 1 }], rows),
          points: [`全体の値引き率は${F.pct1(r.overall)}`, `値引き率15%以上の顧客は${r.big.length}社`, `値引きの合計は年${F.man(r.totalCut)}`] },
        { kind: 'body', label: '結果　業種ごとの値引き', h: `値引きは、${ind1.n}に集まっている`, badge: D.badge('最大', F.pct1(t.disc)),
          pane: `<div style="margin-top:70px">${D.hbars(r.byInd.map((x, i) => ({ n: x.n, v: x.disc, label: F.pct1(x.disc), c: i === 0 ? 'var(--c4)' : 'var(--c3)' })), { head: '業種ごとの値引き率' })}</div>`,
          points: ['桃：値引き率が最も大きい業種', `2番目は${r.byInd[1] ? r.byInd[1].n + '（' + F.pct1(r.byInd[1].disc) + '）' : '—'}`, '値引き率＝（見積額−受注額）÷見積額'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積と受注を、見積番号と受注番号でつなぐ',
          boxes: D.srcBoxes(['見積', '受注'], '見積から受注へつなぐ', '→ 1件ごとに見積額と受注額の差'),
          text: `直近12か月の受注${r.n}件のうち、受注になった見積の金額と受注額を並べました。`, ref: '2層目_見積ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: `${t.n}の受注1件では、見積から${F.pct1(r.sample.disc)}下がった`,
          items: [{ title: `${r.sample.quote} → ${r.sample.no}`, sub: `${r.sample.cust}／${r.sample.cat}`, lines: [`見積額 ${F.yen(r.sample.quoteAmt)}`, `受注額 ${F.yen(r.sample.sales)}`, `差 ${F.yen(r.sample.quoteAmt - r.sample.sales)} ÷ 見積額`, `＝ 値引き率 <b style="color:var(--badge)">${F.pct1(r.sample.disc)}</b>`] }, { title: t.n, sub: `受注${t.cnt}件の合計`, lines: [`見積額の合計 ${F.man(t.quote)}`, `受注額の合計 ${F.man(t.sales)}`, `値引き額 ${F.man(t.cut)}`, `値引き率 ＝ <b>${F.pct1(t.disc)}</b>`] }], ref: '2層目_見積ごと' },
        { kind: 'act', label: '次の一手', h: '値引きの上限を決め、仕様で差をつける',
          inside: [`値引きの上限を、${F.pct(Math.max(.05, Math.round(r.overall * 100 / 5) * 5 / 100))}前後で決める`, nList(top(r.byDisc, 3), '見積を上司が確かめてから出す'), '値引きの代わりに、仕様を変える案を用意する'],
          insideNote: `値引き率15%以上の${r.big.length}社が全体並みの${F.pct1(r.overall)}になると、受注額は年に約${F.man(r.big.reduce((s, x) => s + x.quote * (x.disc - r.overall), 0))}増えます。`,
          cust: { lead: '価格を下げる代わりに、仕様を選べる見積を出します。', quote: '紙を変える案なら、ご予算内で同じ部数を刷れます', note: '値引きではなく、選べる案として差を示します。' },
          note: purpose(ctx) }]
    };
  };

  // No.44 毎回の注文額が安定している顧客はどこか
  V[44] = function (r, ctx) {
    const { rows, stable: s, wild: w } = r;
    const show = [...top(rows, 6), ...rows.slice(Math.max(6, rows.length - 6))];
    const so = r.ordersOf(s.n), wo = r.ordersOf(w.n);
    return {
      summary: [
        `注文額が最も安定しているのは${s.n}。揺れは平均の${F.pct(s.cv)}`,
        `最も揺れるのは${w.n}。揺れは平均の${F.pct(w.cv)}`,
        `揺れが平均の50%未満の安定した顧客は${r.stableSet.length}社`,
        `安定した顧客の売上は、全体の${F.pct(r.stableShare)}`],
      slides: [
        { kind: 'body', label: '結果　注文額の揺れ', h: `${s.n}は注文額が安定し、${w.n}は大きく揺れる`, unit: `（直近12か月・受注${r.minCnt}件以上の${rows.length}社。安定した6社と揺れる6社）`,
          pane: D.table([{ k: 'n', label: '顧客', l: 1 }, { k: 'cnt', label: '件数', f: v => v + '件' }, { k: 'mean', label: '1件の平均', f: F.man1 }, { k: 'min', label: '最小', f: F.man1 }, { k: 'max', label: '最大', f: F.man1 }, { k: 'cv', label: '揺れ（÷平均）', f: F.pct, hl: 1 }], show),
          points: ['揺れ＝1件あたり売上の標準偏差÷平均', `${w.n}は最小${F.man1(w.min)}から最大${F.man1(w.max)}まで`, `揺れが平均の100%以上の顧客は${r.wildSet.length}社`] },
        { kind: 'body', label: '結果　揺れの比較', h: `安定した${r.stableSet.length}社で、売上の${F.pct(r.stableShare)}の見通しが立つ`, badge: D.badge('最も安定', F.pct(s.cv)),
          pane: `<div style="margin-top:70px">${D.hbars(show.map(x => ({ n: x.n, v: x.cv, label: F.pct(x.cv), c: x.cv < .5 ? 'var(--c1)' : x.cv >= 1 ? 'var(--c4)' : 'var(--c3)' })), { head: '注文額の揺れ（標準偏差÷平均）' })}</div>`,
          points: ['濃紺：揺れが50%未満', '桃：揺れが100%以上', '安定した顧客は、売上の見通しの土台になる'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注を顧客ごとに並べ、1件ごとの金額の揺れを測る',
          boxes: D.srcBoxes(['受注'], '顧客ごとに並べる', '→ 標準偏差÷平均'),
          text: `直近12か月の受注${r.n}件のうち、受注が${r.minCnt}件以上ある${rows.length}社で計算しました。`, ref: '1層目_受注' },
        { kind: 'eqs', label: '出どころ　1社の計算', h: '2社の注文額を並べると、揺れの差が分かる',
          items: [[s, so], [w, wo]].map(([x, os]) => ({ title: x.n, sub: `受注${x.cnt}件`, lines: [os.slice(0, 6).map(o => F.m1(o.sales)).join('、') + (os.length > 6 ? '…' : '') + '（万円）', `平均 ${F.man1(x.mean)}`, `標準偏差 ${F.man1(x.mean * x.cv)}`, `揺れ ＝ <b style="color:var(--badge)">${F.pct(x.cv)}</b>`] })), ref: '1層目_受注' },
        { kind: 'act', label: '次の一手', h: '安定した顧客を売上の見通しの土台にする',
          inside: [`安定した${r.stableSet.length}社の受注を、月の売上の見通しに入れる`, `${w.n}など揺れる顧客は、大口の時期を先に聞く`, '揺れる顧客の大口は、資金繰りの表に別に書く'],
          cust: { lead: '毎回の注文が近いお客様には、年間の契約を提案します。', quote: '毎月の分をまとめてお約束いただければ、価格を据え置けます', note: '先の量が決まると、材料をまとめて仕入れられます。' },
          note: purpose(ctx) }]
    };
  };

  // No.50 加工高が大きく、しかも値引きが少ない顧客はどこか
  V[50] = function (r, ctx) {
    const { best: b, keep, watch } = r;
    const rows = top(r.sorted, 12);
    return {
      summary: [
        `加工高が大きく値引きも少ない顧客は${keep.length}社`,
        `最も良いのは${b.n}。加工高${b.rAdd}位、値引きの少なさ${b.rDisc}位`,
        `大事にすべき${keep.length}社で、加工高の${F.pct(r.keepShare)}を生む`,
        `加工高は大きいが値引きも大きい顧客は${watch.length}社`],
      slides: [
        { kind: 'body', label: '結果　加工高と値引きの順位', h: `${b.n}は、加工高が大きく値引きも少ない`, unit: '（直近12か月・2つの順位の合計が小さい12社）',
          pane: D.table([{ k: 'n', label: '顧客', l: 1 }, { k: 'add', label: '加工高', f: F.man }, { k: 'rAdd', label: '加工高の順位', f: v => v + '位' }, { k: 'disc', label: '値引き率', f: F.pct1 }, { k: 'rDisc', label: '値引きの少なさ', f: v => v + '位' }, { k: 'score', label: '順位の合計', hl: 1 }], rows),
          points: ['順位の合計が小さいほど、大事にすべき顧客', `加工高も値引きの少なさも中央より上なのは${keep.length}社`, watch.length ? `${watch[0].n}は加工高が大きいが、値引きが${F.pct1(watch[0].disc)}` : '加工高が大きく値引きも大きい顧客はない'] },
        { kind: 'body', label: '結果　2つの物差しで見る', h: `右下の${keep.length}社が、大事にすべき顧客だ`, badge: D.badge('大事な顧客', keep.length + '社'),
          pane: D.scatter(r.S.map(x => ({ x: x.add / 1e4, y: x.disc * 100, n: `${x.n} 加工高${F.man(x.add)} 値引き${F.pct1(x.disc)}`, c: keep.includes(x) ? '#243b7a' : watch.includes(x) ? '#e2579b' : '#c9c9cf', label: x === b || x === watch[0] ? x.n : '' })), { xl: '加工高（万円）', yl: '値引き率（%）', mx: r.medAdd / 1e4, my: r.medDisc * 100, xf: v => Math.round(v), yf: v => Math.round(v) + '%' }),
          points: ['濃紺：加工高が大きく値引きが少ない', '桃：加工高が大きく値引きも大きい', '点線は、それぞれの中央の値'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積・受注・発注をつなぎ、2つの順位を出す',
          boxes: D.srcBoxes(['見積', '受注', '発注'], '受注番号でつなぐ', '→ 加工高の順位＋値引きの少なさの順位'),
          text: `直近12か月の受注${r.n}件から、顧客${r.S.length}社の加工高と値引き率を出しました。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　1社の計算', h: '2社の順位を足して比べる',
          items: [b, watch[0]].filter(Boolean).map(x => ({ title: x.n, sub: x.ind, lines: [`加工高 ${F.man(x.add)} → ${x.rAdd}位`, `値引き率 ${F.pct1(x.disc)} → 少ない方から${x.rDisc}位`, `順位の合計 ＝ <b style="color:var(--badge)">${x.score}</b>`, `${r.S.length}社中 ${r.sorted.indexOf(x) + 1}番目`] })) },
        { kind: 'act', label: '次の一手', h: `大事な${keep.length}社に、担当と機械の時間を優先して回す`,
          inside: [nList(top(keep, 3), '納期の相談を最優先で受ける'), watch.length ? nList(top(watch, 2), '値引きの理由を確かめる') : '値引きが大きくなった顧客は、理由を確かめる', '2つの順位を、半年ごとに見直す'],
          insideNote: `大事な${keep.length}社の加工高は、年に${F.man(keep.reduce((s, x) => s + x.add, 0))}です。`,
          cust: { lead: '長く適正な価格で取引いただくお客様には、優先の枠を用意します。', quote: '急ぎのご注文も、優先して機械を空けます', note: '値引きではなく、納期と対応の速さで応えます。' },
          note: purpose(ctx) }]
    };
  };

  // No.56 見本市で名刺交換した会社のうち、取引になったのはどこか
  V[56] = function (r, ctx) {
    const { shows, newC, exist, none } = r;
    const n1 = newC[0];
    return {
      coverNote: `数字はすべて見本データ（見本市の名刺${r.cardCount}枚・会社${r.rows.length}社）から計算しています。社名・数字は実在しません。`,
      summary: [
        `見本市で名刺交換した会社は${r.rows.length}社`,
        `そのうち${exist.length}社は、もともと取引のある顧客`,
        `新しく取引になったのは${newC.length}社。新しい会社${r.prospects}社の${F.pct1(r.conv)}`,
        `新しく取引になった会社の加工高は、合わせて${F.man(r.newAdd)}`],
      slides: [
        { kind: 'body', label: '結果　見本市ごとの成果', h: `見本市の名刺から新しく取引になったのは、${r.prospects}社のうち${newC.length}社だ`, unit: '（見本市ごと。会社は名寄せしたあとの数）',
          pane: D.table([{ k: 'n', label: '見本市', l: 1 }, { k: 'date', label: '日付', f: F.date }, { k: 'total', label: '名刺の会社', f: v => v + '社' }, { k: 'exist', label: '既存の顧客', f: v => v + '社' }, { k: 'newC', label: '新しく取引', f: v => v + '社', hl: 1 }, { k: 'conv', label: '取引になった割合', f: F.pct1 }, { k: 'add', label: 'その後の加工高', f: F.man }], shows),
          points: ['取引になった割合＝新しく取引になった会社÷（名刺の会社−既存の顧客）', `取引のない会社は${none.length}社。追いかけの連絡が要る`, n1 ? `新しく取引になった${n1.n || n1.cust}は、その後${n1.afterCnt}件を受注` : '新しく取引になった会社はまだない'] },
        { kind: 'body', label: '結果　名刺のその後', h: `名刺の${F.pct(none.length / (r.rows.length || 1))}は、まだ取引につながっていない`, badge: D.badge('取引になった割合', F.pct1(r.conv)),
          pane: `<div style="margin-top:70px">${D.stack100(shows.map(s => ({ ...s, parts: [s.newC, s.exist, s.none] })), ['新しく取引', '既存の顧客', '取引なし'], { colors: ['var(--c1)', 'var(--c3)', 'var(--g)'], sub: s => `${s.total}社（新しく取引${s.newC}・既存${s.exist}・取引なし${s.none}）` })}</div>`,
          points: ['濃紺：名刺交換のあとに初めて受注した会社', '薄紫：名刺交換の前から取引のある顧客', '灰：まだ受注のない会社'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '名刺の会社名を名寄せし、受注の顧客名とつなぐ',
          boxes: D.srcBoxes(['見本市', '受注'], '会社名を名寄せしてつなぐ', '→ 名刺の日より後に初めて受注したか'),
          text: `名刺${r.cardCount}枚を、「株式会社」や空白の違いをそろえて${r.rows.length}社にまとめました。受注の顧客名と突き合わせています。`, ref: '1層目_見本市' },
        { kind: 'eqs', label: '出どころ　名寄せの例', h: '表記の違う名刺も、同じ会社としてつなぐ',
          items: [r.variantEx ? { title: r.variantEx.cust, sub: `${r.variantEx.show}（${F.date(r.variantEx.date)}）`, lines: [`名刺の表記：${r.variantEx.variants.join('／')}`, `空白と「株式会社」を除いてそろえる`, `→ 顧客台帳の「${r.variantEx.cust}」と一致`, `判定 ＝ <b style="color:var(--badge)">${r.variantEx.status}</b>`] } : null,
            n1 ? { title: n1.cust, sub: `${n1.show}（${F.date(n1.date)}）`, lines: [`名刺交換 ${F.date(n1.date)}`, `初めての受注 ${F.date(IW.dates.iso(n1.firstDay))}`, `その後の受注 ${n1.afterCnt}件`, `加工高 ＝ <b style="color:var(--badge)">${F.man(n1.afterAdd)}</b>`] } : null].filter(Boolean), ref: '1層目_見本市' },
        { kind: 'act', label: '次の一手', h: '名刺は、交換した翌週に追いかける',
          inside: [`取引のない${none.length}社に、見本を添えて連絡する`, '名刺は、見本市の翌日に入力する', '次の出展は、出展の費用と新しく取引になった加工高で決める'],
          insideNote: `今の見本データでは、新しく取引になった会社の加工高は${F.man(r.newAdd)}です。`,
          cust: { lead: '見本市で話した内容に合わせて、作例を送ります。', quote: '先日お話しした品を、実物の見本でお届けします', note: '手に取れる見本が、次の商談のきっかけになります。' },
          note: purpose(ctx) }]
    };
  };

  // No.62 今月発注しそうな顧客と、止まりかけている顧客はどこか
  V[62] = function (r, ctx) {
    const { soon, stall } = r;
    const toS = IW.dates.iso(r.to);
    const st = x => x.status === '止まりかけ' ? `<span class="tag dn">止まりかけ</span>` : x.status === '発注しそう' ? `<span class="tag up">発注しそう</span>` : '<span class="tag">まだ先</span>';
    const rows = [...top(soon, 6), ...top(stall, 6)];
    const s1 = stall[0], o1 = soon[0];
    return {
      summary: [
        `${F.date(toS)}から1か月以内に発注しそうな顧客は${soon.length}社`,
        `前回から平均の2倍を超えて止まりかけている顧客は${stall.length}社`,
        s1 ? `止まりかけで最も大きいのは${s1.n}` : '止まりかけの顧客はいない',
        `受注が2件以上ある${r.total}社で判定した`],
      slides: [
        { kind: 'body', label: '結果　次の発注の見込み', h: `この先1か月で${soon.length}社が発注しそうだ。${stall.length}社は止まりかけている`, unit: `（${F.date(toS)}時点。発注しそうな6社と止まりかけの6社）`,
          pane: D.table([{ k: 'n', label: '顧客', l: 1 }, { k: x => F.date(IW.dates.iso(x.last)), label: '前回の発注' }, { k: 'avgIv', label: '平均の間隔', f: days }, { k: 'elapsed', label: '前回から', f: v => v + '日' }, { k: x => st(x), label: '判定', hl: 1 }, { k: 'mainCat', label: 'よく頼む商品', l: 1 }], rows, { plainHl: 1 }),
          points: ['発注しそう：前回の発注日＋平均の間隔が、1か月以内に来る', '止まりかけ：前回から平均の間隔の2倍を過ぎた', `まだ先の顧客は${r.later.length}社`] },
        { kind: 'body', label: '結果　前回からの日数', h: s1 ? `${s1.n}は、平均の間隔の${F.x(s1.over)}も発注がない` : '平均の2倍を過ぎた顧客はいない', badge: D.badge('今月の連絡先', soon.length + stall.length + '社'),
          pane: `<div style="margin-top:70px">${D.hbars(rows.map(x => ({ n: x.n, v: x.over, label: F.x(x.over), c: x.status === '止まりかけ' ? 'var(--c4)' : 'var(--c1)' })), { head: '前回からの日数÷平均の間隔' })}</div>`,
          points: ['濃紺：発注しそうな顧客', '桃：止まりかけの顧客', '2倍を超えると、取引が止まった心配がある'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '顧客ごとの受注日から、次の発注日を見込む',
          boxes: D.srcBoxes(['受注'], '顧客ごとに受注日を並べる', '→ 前回の発注日＋平均の間隔'),
          text: `${F.date(toS)}までの受注をすべて使いました。受注が1件だけの顧客は、間隔が出ないので除いています。`, ref: '1層目_受注' },
        { kind: 'eqs', label: '出どころ　1社の計算', h: '前回の発注日と平均の間隔から、次の発注日を出す',
          items: [o1, s1].filter(Boolean).map(x => ({ title: x.n, sub: `受注${x.cnt}件`, lines: [`最初 ${F.date(IW.dates.iso(x.dates[0]))}〜前回 ${F.date(IW.dates.iso(x.last))}`, `平均の間隔 ＝ ${x.last - x.dates[0]}日 ÷ ${x.cnt - 1} ＝ ${days(x.avgIv)}`, `次の発注の見込み ＝ ${F.date(IW.dates.iso(x.next))}`, `判定 ＝ <b style="color:var(--badge)">${x.status}</b>（前回から${x.elapsed}日）`] })) },
        { kind: 'act', label: '次の一手', h: '今月連絡する顧客の一覧を、毎月この表から出す',
          inside: [`発注しそうな${soon.length}社に、前回の品の切り替えを案内する`, `止まりかけの${stall.length}社には、営業が訪ねて近況を聞く`, 'この判定を月次の判断会議で毎月更新する'],
          insideNote: stall.length ? `止まりかけの${stall.length}社は、これまでに加工高${F.man(r.stallAdd)}を生んだ顧客です。` : '',
          cust: { lead: '前回のご注文から日が近いお客様に、先回りして案内します。', quote: '前回お作りした品の増刷や改訂は、ご予定ありませんか', note: '頼まれる前に声をかけると、他社に流れるのを防げます。' },
          note: purpose(ctx) }]
    };
  };

  // No.68 次に何を提案すべきか
  V[68] = function (r, ctx) {
    const b = top(r.best, 12), b1 = r.best[0], c1 = r.byCat[0];
    const pts = x => `${F.pct(x.rate)}×${F.man1(x.perH)}`;
    if (!b1) return { summary: ['提案の候補はまだない', `同じ業種の購入率が${F.pct(r.MIN_RATE)}以上の商品が対象`, 'データが増えると候補が出る', '業種の購入率を毎月確かめる'], slides: [] };
    const weakTxt = r.weak.length ? `外した商品は${r.weak.length}つです。${r.weak.join('、')}` : '稼ぐ力で外した商品はない';
    return {
      summary: [
        `提案の候補は${r.recs.length}件。1社1つに絞ると${r.best.length}社`,
        `いちばん点数が高いのは、${b1.cust}への${b1.cat}`,
        `${b1.cat}の点数は、購入率${F.pct(b1.rate)}×1時間あたり${F.man1(b1.perH)}だ`,
        `1時間あたり加工高が全体の平均（${F.man1(r.allPerH)}）より低い商品は勧めない`],
      slides: [
        { kind: 'body', label: '結果　次に提案する商品', h: `${b1.cust}には、${b1.cat}を提案するのがよい`, unit: '（直近12か月・点数の高い順。1社1つ）',
          pane: D.table([{ k: 'cust', label: '顧客', l: 1 }, { k: 'ind', label: '業種', l: 1 }, { k: 'cat', label: '提案する商品', l: 1 }, { k: 'rate', label: '同業種の購入率', f: F.pct }, { k: 'perH', label: '1時間あたり加工高', f: F.man1 }, { k: 'score', label: '点数（万円）', f: v => F.m1(v), hl: 1 }], b),
          points: ['点数＝同じ業種の購入率×その商品の1時間あたり加工高', `候補は、同じ業種の購入率が${F.pct(r.MIN_RATE)}以上で、1時間あたり加工高が全体の平均（${F.man1(r.allPerH)}）以上の商品`, weakTxt] },
        { kind: 'body', label: '結果　業種と商品の購入率', h: `勧めるのは、同業種で売れていて、しかも稼ぐ商品だけだ`, badge: D.badge('最高の点数', F.m1(b1.score) + '万円'),
          pane: D.heat(r.inds, r.cats.map(c => c.replace('タイベック', 'タイベック<br>') + (r.weak.includes(c) ? '<br>（外す）' : '')), (i, j) => r.rate[r.inds[i]][r.cats[j]].rate, F.pct),
          points: ['升目：その業種の顧客のうち、その商品を買った割合', '「外す」の商品は、1時間あたり加工高が全体の平均より低い', `候補が最も多い商品は${c1.n}で、${c1.cnt}社`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注・顧客台帳・タイマーをつなぎ、購入率と稼ぐ力を掛ける',
          boxes: D.srcBoxes(['受注', '顧客台帳', 'タイマー'], '顧客名と受注番号でつなぐ', '→ 購入率×1時間あたり加工高'),
          text: `直近12か月の受注${r.n}件で、取引のある${r.custCount}社の購入の有無と、商品ごとの1時間あたり加工高を数えました。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　1社の計算', h: `${b1.cust}の点数は${F.m1(b1.score)}万円で、いちばん高い`,
          items: top(r.best, 2).map(x => ({ title: `${x.cust} × ${x.cat}`, sub: x.ind, lines: [`同じ業種の${x.total}社のうち、${x.buyers}社が買った`, `購入率 ${x.buyers}÷${x.total} ＝ ${F.pct(x.rate)}（この顧客はまだ買っていない）`, `${x.cat}の1時間あたり加工高 ${F.man1(x.perH)}`, `点数 ${pts(x)} ＝ <b style="color:var(--badge)">${F.m1(x.score)}万円</b>`] })) },
        { kind: 'act', label: '次の一手', h: '同じ業種の実績を根拠に、稼ぐ商品を勧める',
          inside: [`点数の上位10社への提案を、担当者ごとに割り振る`, `${c1.n}の作例を、業種別にそろえる`, '提案した結果を、見積の記録に残す'],
          insideNote: `上位10社が1社ずつ買うと、加工高は年に約${F.man(r.expectSum)}増える見込みです（買った顧客の平均で計算）。`,
          cust: { lead: `同じ業種のお客様の多くが使っている品を、作例で見せます。`, quote: `同じ業種の会社で、${b1.cat}がよく使われています`, note: '「同じ業種の会社が使っている」という根拠は、相手に伝わりやすいです。' },
          note: purpose(ctx) }]
    };
  };

  // No.73 どの顧客に、どの商品が売れているか
  V[73] = function (r, ctx) {
    const { top: t, cats, M } = r;
    const g1 = r.gaps[0], n = r.narrowTop;
    return {
      summary: [
        `顧客1社が買う商品は、平均${F.n1(r.avgCats)}分類`,
        `1分類しか買っていない顧客は${r.one}社`,
        n ? `加工高上位の${n.n}は、${n.catCnt}分類しか買っていない` : '上位の顧客はどれも複数の分類を買う',
        g1 ? `${g1.cust}は、${g1.buyers}社が買う${g1.cat}をまだ買っていない` : '上位の顧客は主な商品をすべて買っている'],
      slides: [
        { kind: 'body', label: '結果　顧客と商品の升目', h: `上位の顧客でも、買っている商品は${cats.length}分類のうち一部だけだ`, unit: '（直近12か月・加工高の大きい12社。升目は加工高・万円。—は購入なし）',
          pane: D.heat(t.map(x => x.n), cats.map(c => c.replace('タイベック', 'タイベック<br>').replace('・', '・<br>')), (i, j) => M[i][j], v => F.m0(v)),
          points: [`空いた升目が、次に提案できる商品`, `1社が買う商品は平均${F.n1(r.avgCats)}分類`, `${cats.length}分類すべてを買う顧客は${t.filter(x => x.catCnt === cats.length).length}社`] },
        { kind: 'body', label: '結果　顧客ごとの分類の数', h: n ? `${n.n}には、まだ勧められる商品が${cats.length - n.catCnt}分類ある` : '上位の顧客に勧められる商品は多い', badge: D.badge('平均', F.n1(r.avgCats) + '分類'),
          pane: `<div style="margin-top:70px">${D.hbars(t.map(x => ({ n: x.n, v: x.catCnt, label: `${x.catCnt}分類・${F.man(x.add)}`, c: x.catCnt <= 2 ? 'var(--c4)' : 'var(--c1)' })), { head: '買っている商品分類の数', max: cats.length })}</div>`,
          points: ['桃：2分類以下しか買っていない顧客', '濃紺：3分類以上を買っている顧客', '分類が少ない大口ほど、伸ばす余地が大きい'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注を顧客と商品分類の升目に並べる',
          boxes: D.srcBoxes(['受注', '発注'], '顧客×商品分類で足す', '→ 升目ごとの加工高'),
          text: `直近12か月の受注${r.n}件を、顧客${r.custCount}社と商品${cats.length}分類の升目に足しました。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　1社の升目', h: `${t[0].n}の升目の中身を確かめる`,
          items: [{ title: t[0].n, sub: `加工高 ${F.man(t[0].add)}`, lines: cats.map((c, j) => M[0][j] != null ? `${c} ${F.man(M[0][j])}` : null).filter(Boolean).concat([`買っていない分類 ＝ <b style="color:var(--badge)">${cats.length - t[0].catCnt}</b>`]) }], ref: '3層目_顧客' },
        { kind: 'act', label: '次の一手', h: '空いた升目を、顧客ごとの次の提案にする',
          inside: [g1 ? `${g1.cust}に、${g1.cat}の作例を持っていく` : '上位の顧客に、新しい商品の作例を持っていく', `1分類しか買っていない${r.one}社に、別の分類を1つ勧める`, '升目を半年ごとに見直し、空きが埋まったかを確かめる'],
          cust: { lead: 'いつもの品に添えて、別の品の見本を届けます。', quote: 'ポスターと一緒に、店頭で使える品も作れます', note: '今の取引の延長で頼める品は、相手にも手間が少ないです。' },
          note: purpose(ctx) }]
    };
  };

  // No.75 機械を長く使わせているのに、稼ぎが少ない顧客はどこか
  V[75] = function (r, ctx) {
    const { worst: w, heavy, byRatio } = r;
    const rows = top(byRatio, 12);
    return {
      summary: [
        `${w.n}は機械の時間の${F.pct1(w.tShare)}を使い、加工高は${F.pct1(w.aShare)}にとどまる`,
        `機械の時間の割合が加工高の割合の1.3倍以上の顧客は${heavy.length}社`,
        `全体の1時間あたり加工高は${F.man1(r.avgPerH)}`,
        `${heavy.length}社の時間を平均並みに使えると、加工高は年に約${F.man(r.lost)}増える`],
      slides: [
        { kind: 'body', label: '結果　機械の時間と加工高の割合', h: `${w.n}は、稼ぎの${F.x(w.ratio)}の機械の時間を使っている`, unit: '（直近12か月・機械の時間の割合が1%以上の顧客。倍率の高い12社）',
          pane: D.table([{ k: 'n', label: '顧客', l: 1 }, { k: 'min', label: '機械の時間', f: F.h }, { k: 'tShare', label: '時間の割合', f: F.pct1 }, { k: 'aShare', label: '加工高の割合', f: F.pct1 }, { k: 'ratio', label: '時間÷加工高', f: F.x, hl: 1 }], rows),
          points: ['倍率が1倍を超えると、稼ぎより多く機械を使っている', `1.3倍以上の顧客は${heavy.length}社`, `${w.n}の1時間あたり加工高は${F.man1(w.perH)}`] },
        { kind: 'body', label: '結果　時間と稼ぎの比較', h: `時間の割合と加工高の割合がずれる顧客が、機械をふさいでいる`, badge: D.badge('最大', F.x(w.ratio)),
          pane: `<div style="margin-top:70px">${D.pairBars(rows.map(x => ({ n: x.n, v1: x.tShare, l1: F.pct1(x.tShare), v2: x.aShare, l2: F.pct1(x.aShare), c1: 'var(--c4)', c2: 'var(--c1)' })), '機械の時間の割合', '加工高の割合')}</div>`,
          points: ['桃：機械の時間の割合', '濃紺：加工高の割合', '桃が濃紺より長い顧客は、受ける条件を見直す'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注・発注・機械のタイマーをつなぎ、顧客ごとに2つの割合を出す',
          boxes: D.srcBoxes(['受注', '発注', 'タイマー'], '受注番号でつなぐ', '→ 機械の時間の割合÷加工高の割合'),
          text: `直近12か月の受注${r.n}件で、機械の時間${F.h(r.tMin)}と加工高${F.man(r.tAdd)}を顧客に分けました。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　1社の計算', h: `${w.n}の時間と稼ぎを確かめる`,
          items: [{ title: w.n, sub: `${w.ind}／受注${w.cnt}件`, lines: [`機械の時間 ${F.h(w.min)} ÷ 全体 ${F.h(r.tMin)} ＝ ${F.pct1(w.tShare)}`, `加工高 ${F.man(w.add)} ÷ 全体 ${F.man(r.tAdd)} ＝ ${F.pct1(w.aShare)}`, `${F.pct1(w.tShare)} ÷ ${F.pct1(w.aShare)}`, `＝ <b style="color:var(--badge)">${F.x(w.ratio)}</b>`] }, r.sample ? D.orderEq(r.sample) : null].filter(Boolean), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: '機械を長く使う顧客とは、受ける条件を見直す',
          inside: [nList(top(heavy, 3), '価格と数量の条件を見直す'), '段取りの多い小口の注文は、まとめて受ける', '空いた機械の時間は、稼ぐ顧客の仕事に回す'],
          insideNote: `倍率1.3倍以上の${heavy.length}社の時間を平均の稼ぎ方で使えると、加工高は年に約${F.man(r.lost)}増えます。`,
          cust: { lead: '注文のまとめ方を、お客様と一緒に考えます。', quote: '月に一度まとめてご注文いただくと、価格を抑えられます', note: '受ける条件を変えても、お客様の負担が増えない形を探します。' },
          note: purpose(ctx) }]
    };
  };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

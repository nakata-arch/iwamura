/* 見せ方：切り口「見積」（No.6, 12, 18, 24, 30, 36, 42, 48, 54, 60, 66, 72）
   calc の結果を受け取り、文と図を組み立てる。数字を手で書かない。 */
(function (IW) {
  'use strict';
  const V = IW.view = IW.view || {};
  const F = IW.F, D = IW.deck;

  // ---------- 共通の小道具（見積） ----------
  const pct = v => isFinite(v) ? F.pct(v) : '—';
  const pct1 = v => isFinite(v) ? F.pct1(v) : '—';
  const spct = v => isFinite(v) ? (v >= 0 ? '+' : '−') + (Math.round(Math.abs(v) * 1000) / 10).toFixed(1) + '%' : '—';
  const ptN = v => Math.round(Math.abs(v) * 100);
  const ptS = v => isFinite(v) ? (v >= 0 ? '+' : '−') + ptN(v) + 'ポイント' : '—';
  const yen1 = v => !isFinite(v) ? '—' : v < 100 ? (Math.round(v * 10) / 10).toFixed(1) + '円' : F.yen(v);
  const ad = q => q.ansDay - q.day;
  const purpose = ctx => '目的：' + ctx.meta.purpose;
  const qTitle = q => `${q.no}　${q.cat}`;
  const qSub = q => `${q.cust}／${q.qty.toLocaleString('ja-JP')}個`;
  const res = q => q.status === '受注' ? `結果：受注（受注番号 ${q.order}）` : q.status === '失注' ? '結果：失注' : '結果：回答待ち';
  const tagOk = (ok, a, b) => `<span class="tag ${ok ? 'a' : 'c'}">${ok ? a : b}</span>`;
  const listJ = a => a.join('、');

  // No.6 見積のうち、何%が受注になっているか
  V[6] = function (r, ctx) {
    const { S, best, worst } = r;
    const maxCnt = [...S].sort((a, b) => b.cnt - a.cnt)[0];
    const rows = [...S, { n: '合計', cnt: r.n, won: r.won, lost: r.n - r.won, win: r.win, amt: r.amt, wonAmt: S.reduce((s, x) => s + x.wonAmt, 0), _style: 'background:#f6f6f8' }];
    const diff = best && worst ? best.win - worst.win : 0;
    const eqItems = [];
    if (r.sample.won) eqItems.push({ title: qTitle(r.sample.won), sub: qSub(r.sample.won), lines: [`見積額 ${F.yen(r.sample.won.amount)}`, `依頼 ${F.date(r.sample.won.requestDate)} → 回答 ${F.date(r.sample.won.answerDate)}`, res(r.sample.won)] });
    if (r.sample.lost) eqItems.push({ title: qTitle(r.sample.lost), sub: qSub(r.sample.lost), lines: [`見積額 ${F.yen(r.sample.lost.amount)}`, `依頼 ${F.date(r.sample.lost.requestDate)} → 回答 ${F.date(r.sample.lost.answerDate)}`, res(r.sample.lost)] });
    eqItems.push({ title: '受注率（直近12か月）', lines: [`受注 ${r.won}件 ÷ 結果が出た見積 ${r.n}件`, `＝ 受注率 <b style="color:var(--badge)">${pct1(r.win)}</b>`, `回答待ち ${r.pending}件は除く`] });
    return {
      summary: [
        `直近12か月の見積${r.n}件のうち、受注は${r.won}件。受注率は${pct(r.win)}`,
        `受注率がいちばん高いのは${best.n}で${pct(best.win)}`,
        `いちばん低いのは${worst.n}で${pct(worst.win)}`,
        `金額で見ると、見積額の${pct(r.amtWin)}が受注になった`],
      slides: [
        { kind: 'body', label: '結果　商品ごとの受注率', h: `受注率は全体で${pct(r.win)}だ。見積の${pct(1 - r.win)}は失注している`, unit: '（直近12か月の見積、結果が出たもの）',
          pane: D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'cnt', label: '見積件数', f: v => v + '件' }, { k: 'won', label: '受注', f: v => v + '件' }, { k: 'lost', label: '失注', f: v => v + '件' }, { k: 'win', label: '受注率', f: pct, hl: 1 }, { k: 'amt', label: '見積額', f: F.man }, { k: 'wonAmt', label: '受注額', f: F.man }], rows),
          points: [`回答待ちの${r.pending}件は、受注率の計算から外した`, `${best.n}と${worst.n}の差は${ptN(diff)}ポイント`, `見積の件数がいちばん多いのは${maxCnt.n}で${maxCnt.cnt}件`] },
        { kind: 'body', label: '結果　受注と失注の割合', h: `受注率がいちばん高い${best.n}と、低い${worst.n}の差は${ptN(diff)}ポイントだ`, badge: D.badge('受注率', pct(r.win)),
          pane: '<div style="margin-top:70px"></div>' + D.stack100(S.map(s => ({ n: s.n, parts: [s.won, s.lost], s })), ['受注', '失注'], { colors: ['var(--c1)', 'var(--c5)'], sub: x => `受注率 ${pct(x.s.win)}（${x.s.won}件／${x.s.cnt}件）` }),
          points: ['濃紺：受注した見積', '桃：失注した見積', `件数で見た受注率と、金額で見た受注率（${pct(r.amtWin)}）は近い値になる`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積の結果を、受注の記録とつないで数える', ref: '1層目_見積',
          boxes: D.srcBoxes(['見積', '受注'], '見積番号でつなぐ', '→ 1件ごとに受注か失注か'),
          text: `直近12か月に依頼を受けた見積${r.n + r.pending}件のうち、結果が出た${r.n}件で受注率を出しています。受注した見積は、受注番号で受注の記録とつないでいます。` },
        { kind: 'eqs', label: '出どころ　見積1件の記録', h: '受注率は、結果が出た見積の件数で割って出す', ref: '2層目_見積ごと', items: eqItems },
        { kind: 'act', label: '次の一手', h: '受注率の低い商品から、失注の理由を聞く',
          inside: [`${worst.n}の失注先に、理由を聞く`, '失注の理由を、見積の記録に残す', '月次の判断会議で、受注率を毎月確かめる'],
          insideNote: `受注率が全体で5ポイント上がると、受注は年に約${Math.round(r.n * .05)}件増える計算です。`,
          cust: { lead: `${best.n}は、見積の${pct(best.win)}が受注になっている商品です。`, quote: 'この商品は、多くのお客様に選ばれています', note: '受注率の高さを、提案の根拠にできます。' },
          note: purpose(ctx) }]
    };
  };

  // No.12 受注になった見積の金額は、上位何件に集中しているか
  V[12] = function (r, ctx) {
    const [A, B, Cc] = r.cls;
    const top = r.rows[0], last = r.rows[r.rows.length - 1];
    const aMin = r.rows.filter(x => x.cls === 'A').slice(-1)[0];
    const cls = c => `<span class="tag ${c.toLowerCase()}">${c}</span>`;
    return {
      summary: [
        `受注した見積${r.n}件の受注額は、合わせて${F.man(r.tot)}`,
        `上位${r.p20n}件（件数の20%）で、受注額の${pct(r.top20pct)}を占める`,
        `受注額の8割を占めるAの見積は${A.cnt}件。1件あたり平均${F.man(r.avgA)}`,
        `Aの見積でいちばん多い商品は${r.aCats[0] ? r.aCats[0].n + '（' + r.aCats[0].cnt + '件）' : '—'}`],
      slides: [
        { kind: 'body', label: '結果　受注額の大きい見積', h: `受注額の${pct(A.share)}は、上位${A.cnt}件の見積から生まれている`, unit: '（直近12か月に受注した見積の上位10件）',
          pane: D.table([{ k: 'i', label: '順位', f: v => v + '位' }, { k: 'no', label: '見積番号', l: 1 }, { k: 'cust', label: '顧客', l: 1 }, { k: 'cat', label: '商品分類', l: 1 }, { k: 'amount', label: '受注額', f: F.man, hl: 1 }, { k: 'cum', label: '累計の割合', f: pct1 }, { k: 'cls', label: '区分', f: cls }], r.rows.slice(0, 10)),
          points: [`A（累計8割まで）：${A.cnt}件、受注額の${pct(A.share)}`, `B（8割〜95%）：${B.cnt}件、受注額の${pct(B.share)}`, `C（残り）：${Cc.cnt}件、受注額の${pct(Cc.share)}だけ`] },
        { kind: 'body', label: '結果　受注額の集まり方', h: `件数で上位20%の見積が、受注額の${pct(r.top20pct)}を占める`, badge: D.badge('上位20%', pct(r.top20pct)),
          pane: '<div style="margin-top:70px"></div>' + D.pareto(r.deciles, { aria: '受注した見積を金額の順に10等分した帯ごとの受注額と累計の割合' }),
          points: ['棒は、受注した見積を金額の大きい順に10等分した帯ごとの受注額', '桃の線は累計の割合。点線は80%', `いちばん小さい帯の受注額は、全体の${pct1(r.deciles.length ? r.deciles[r.deciles.length - 1].v / r.tot : NaN)}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注した見積を、金額の大きい順に並べる', ref: '1層目_見積',
          boxes: D.srcBoxes(['見積', '受注'], '受注した見積だけを並べる', '→ 金額の大きい順に累計の割合'),
          text: `直近12か月に依頼を受け、受注になった見積${r.n}件を、受注額の大きい順に並べています。累計の割合が80%までをA、95%までをB、残りをCとしています。` },
        { kind: 'eqs', label: '出どころ　見積1件の位置', h: `いちばん大きい見積1件は、いちばん小さい見積の${Math.round(top.amount / last.amount).toLocaleString('ja-JP')}倍の受注額だ`, ref: '2層目_見積ごと',
          items: [top, last].map(q => ({ title: `${q.i}位　${q.no}　${q.cat}`, sub: q.cust, lines: [`受注額 ${F.yen(q.amount)}`, `全体 ${F.man(r.tot)} に占める割合 ${pct1(q.share)}`, `累計の割合 ${pct1(q.cum)} → 区分 <b>${q.cls}</b>`] })) },
        { kind: 'act', label: '次の一手', h: '大きな見積に、回答と提案の時間を割く',
          inside: [`見積額が${F.man(aMin ? aMin.amount : 0)}以上の依頼は、責任者が回答を確かめる`, 'Cの見積は、価格表で早く返す', 'Aの見積が失注したら、理由を必ず聞く'],
          insideNote: `Aの見積は${A.cnt}件で、1か月に約${Math.round(A.cnt / 12)}件です。`,
          cust: { lead: '大きな案件では、仕様の相談から入ります。', quote: 'ご予算と用途に合わせて、仕様からご提案します', note: '金額の大きい見積ほど、提案の差が結果を分けます。' },
          note: purpose(ctx) }]
    };
  };

  // No.18 受注した案件は、加工高率の目標を満たしているか
  V[18] = function (r, ctx) {
    const t = pct(r.target), w = r.worst;
    const eqo = (o, below) => ({ title: `${o.no}　${o.cat}`, sub: `${o.cust}／見積 ${o.quote}`, lines: [`受注金額 ${F.yen(o.sales)} − 外への支払額 ${F.yen(o.out)} ＝ 加工高 ${F.yen(o.add)}`, `加工高率 ＝ 加工高 ÷ 受注金額 ＝ <b style="color:var(--badge)">${pct1(o.rate)}</b>`, `目標 ${t} との差：${ptS(o.rate - r.target)}`, ...(below ? [`目標に届かない加工高：${F.yen(r.target * o.sales - o.add)}`] : [])] });
    const items = []; if (r.ex) items.push(eqo(r.ex, true)); if (r.ok) items.push(eqo(r.ok, false));
    return {
      summary: [
        `受注${r.n}件のうち${r.below}件（${pct(r.share)}）は、加工高率が目標の${t}を下回る`,
        `目標を下回る割合がいちばん高いのは${w.n}で${pct(w.share)}`,
        r.worstInd ? `業種では、${r.worstInd.n}の受注の${pct(r.worstInd.share)}が目標を下回る` : '業種ごとの差は出ていない',
        `目標に届かなかった分は、加工高で合わせて${F.man(r.shortfall)}`],
      slides: [
        { kind: 'body', label: '結果　目標を下回る受注', h: r.below ? `受注の${pct(r.share)}は、加工高率の目標${t}（仮）を下回る` : `受注はすべて、加工高率の目標${t}（仮）を満たしている`, unit: '（直近12か月の受注のうち、見積から受注したもの）',
          pane: D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'cnt', label: '受注件数', f: v => v + '件' }, { k: 'below', label: '目標を下回る', f: v => v + '件' }, { k: 'share', label: '下回る割合', f: pct, hl: 1 }, { k: 'rate', label: '加工高率', f: pct }, { k: 'lostAdd', label: '目標に届かない加工高', f: F.man }], r.S),
          points: [`目標の${t}は仮の値。御社が決める`, `${w.n}は、${w.cnt}件中${w.below}件が目標を下回る`, '目標に届かない加工高は、受注1件ずつの「目標の加工高−実際の加工高」を足した'] },
        { kind: 'body', label: '結果　加工高率の分かれ方', h: `加工高率が${t}に届かない受注は${r.below}件ある`, badge: D.badge('目標を下回る', pct(r.share)),
          pane: '<div style="margin-top:70px"></div>' + D.columns(r.bands.map(b => ({ n: b.n, v: b.v, c: b.lo < r.target ? '#e2579b' : '#243b7a' })), { vf: v => v + '件', aria: '加工高率の帯ごとの受注件数' }),
          points: ['棒は、加工高率の帯ごとの受注の件数', '桃の棒が、目標を下回る受注', `全体の加工高率は${pct(r.rate)}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積・受注・発注をつなぎ、1件ずつ目標と比べる', ref: '2層目_受注ごと',
          boxes: D.srcBoxes(['見積', '受注', '発注'], '受注番号でつなぐ', '→ 1件ごとに加工高率と目標の差'),
          text: `見積から受注になった${r.n}件で、受注金額と外への支払額から、加工高率を出しています。その加工高率を、目標の${t}と比べています。` },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: r.ex && r.ok ? `受注によって、加工高率は${pct(r.ex.rate)}から${pct(r.ok.rate)}まで開く` : '受注1件ごとに、加工高率を目標と比べる', ref: '2層目_受注ごと', items },
        { kind: 'act', label: '次の一手', h: '見積の段階で、加工高率が目標に届くかを確かめる',
          inside: ['見積を出す前に、加工高率を計算する', '目標を下回る見積は、責任者が確かめる', `${w.n}の値付けの基準を直す`],
          insideNote: r.below ? `目標を下回る受注をすべて目標まで上げると、加工高は年に約${F.man(r.shortfall)}増える計算です。` : '',
          cust: { lead: '値引きの代わりに、仕様の変更を提案します。', quote: '紙や加工を変えれば、ご予算に合わせられます', note: '価格を下げずに、ご予算に近づけられます。' },
          note: purpose(ctx) }]
    };
  };

  // No.24 見積1件あたり、どれだけかかっているか
  V[24] = function (r, ctx) {
    const minM = [...r.monthly].sort((a, b) => a.v - b.v)[0];
    const hrs = Math.round(r.perMonth * .5);
    const fastOk = r.fastest && r.fastest.days <= 1.5;
    const eq = q => ({ title: qTitle(q), sub: qSub(q), lines: [`依頼 ${F.date(q.requestDate)} → 回答 ${F.date(q.answerDate)}`, `回答日 − 依頼日 ＝ <b style="color:var(--badge)">${ad(q)}日</b>`, `見積額 ${F.yen(q.amount)}`, res(q)] });
    const items = [r.ex, r.ex2].filter(Boolean).map(eq);
    return {
      summary: [
        `見積の依頼は、1か月に平均${Math.round(r.perMonth)}件`,
        `依頼から回答まで、平均${F.day(r.days)}かかる`,
        `回答までいちばん長いのは${r.slowest.n}で、平均${F.day(r.slowest.days)}`,
        '見積1件にかかる分数は、まだ記録がない'],
      slides: [
        { kind: 'body', label: '結果　見積の件数と日数', h: `回答までいちばん長い${r.slowest.n}は、平均${F.day(r.slowest.days)}かかる`, unit: '（直近12か月の見積）',
          pane: D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'cnt', label: '見積件数', f: v => v + '件' }, { k: 'perMonth', label: '1か月あたり', f: v => F.n1(v) + '件' }, { k: 'days', label: '回答までの平均', f: F.day, hl: 1 }, { k: 'same', label: '当日に回答した割合', f: pct }], r.S),
          points: [`${r.fastest.n}は、平均${F.day(r.fastest.days)}で回答している`, `当日に回答した見積は、全体の${pct(r.same)}`, '1件に何分かかったかは、今のデータにない。記録を始めると分数で出せる'] },
        { kind: 'body', label: '結果　月ごとの見積の件数', h: `見積の依頼がいちばん多いのは${r.peak.n}で、${r.peak.v}件だ`, badge: D.badge('1か月平均', Math.round(r.perMonth) + '件'),
          pane: '<div style="margin-top:70px"></div>' + D.columns(r.monthly.map(m => ({ n: m.n, v: m.v, c: m === r.peak ? '#243b7a' : '#a39bcc' })), { vf: v => v + '件', aria: '月ごとの見積の依頼の件数' }),
          points: ['棒は、月ごとの見積の依頼の件数', `いちばん少ない月は${minM.n}の${minM.v}件`, `見積1件に30分かかると仮に置くと、1か月に約${hrs}時間になる`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積の依頼日と回答日から、日数を出す', ref: '1層目_見積',
          boxes: [D.SRC['見積'], ['見積担当の作業時間', 'これから記録する（今はない）'], ['見積番号でつなぐ', '→ 1件ごとの日数と分数']],
          text: `直近12か月の見積${r.n}件で、回答日から依頼日を引いて日数を出しています。分数は、記録を始めてから出せます。` },
        { kind: 'eqs', label: '出どころ　見積1件の日数', h: items.length > 1 ? `同じ見積でも、回答まで${ad(r.ex2)}日から${ad(r.ex)}日まで開く` : '見積1件ごとに、回答までの日数を数える', ref: '2層目_見積ごと', items },
        { kind: 'act', label: '次の一手', h: '見積にかかる時間を記録し、手間の大きい商品を絞る',
          inside: ['見積1件にかけた分数を、見積の記録に残す', `${r.slowest.n}の見積の手順を見直す`, `${r.fastest.n}は、価格表で即答できるかを確かめる`],
          insideNote: `見積1件に30分かかると仮に置くと、1か月に約${hrs}時間を見積に使う計算です。`,
          cust: { lead: '回答の早さも、選ばれる理由になります。', quote: fastOk ? `${r.fastest.n}は、ご依頼の当日か翌日にお返事します` : 'お見積は、なるべく早くお返事します', note: '回答の日数を測ると、約束できる日数が分かります。' },
          note: purpose(ctx) }]
    };
  };

  // No.30 見積から受注になる割合は、前年より上がったか
  V[30] = function (r, ctx) {
    const up = r.diff >= 0;
    const mu = r.mostUp, md = r.mostDown;
    const above = r.monthly.filter(m => m.cur && isFinite(m.v) && m.v > r.win0).length;
    const ex = null;
    return {
      summary: [
        `受注率は、前年の${pct(r.win0)}から${pct(r.win)}に${up ? '上がった' : '下がった'}`,
        `差は${ptN(r.diff)}ポイント`,
        `受注率が上がった商品分類は、${r.comp}分類中${r.upCount}分類`,
        mu ? (mu.diff >= 0 ? `いちばん上がったのは${mu.n}で、${ptS(mu.diff)}` : `いちばん下がりが小さいのは${mu.n}で、${ptS(mu.diff)}`) : '前年と比べられる商品分類はない'],
      slides: [
        { kind: 'body', label: '結果　前年と直近の受注率', h: `受注率は、前年より${ptN(r.diff)}ポイント${up ? '上がった' : '下がった'}`, unit: '（結果が出た見積）',
          pane: D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'cnt0', label: '前年の見積', f: v => v + '件' }, { k: 'win0', label: '前年の受注率', f: pct }, { k: 'cnt', label: '直近の見積', f: v => v + '件' }, { k: 'win', label: '直近の受注率', f: pct, hl: 1 }, { k: 'diff', label: '差', f: ptS }],
            [...r.S, { n: '合計', cnt0: r.n0, win0: r.win0, cnt: r.n, win: r.win, diff: r.diff, _style: 'background:#f6f6f8' }]),
          points: [`前年：${r.label0}、直近：${r.label}`, mu ? `${mu.n}は${ptS(mu.diff)}` : '—', md && md !== mu ? `${md.n}は${ptS(md.diff)}。どちらかの年の見積が${r.minCompare}件未満の商品は、差を出していない` : `どちらかの年の見積が${r.minCompare}件未満の商品は、差を出していない`] },
        { kind: 'body', label: '結果　月ごとの受注率', h: `直近12か月のうち${above}か月は、前年の受注率${pct(r.win0)}を上回る`, badge: D.badge('前年から', (up ? '+' : '−') + ptN(r.diff) + '<small style="font-size:11px">ポイント</small>'),
          pane: '<div style="margin-top:70px"></div>' + D.columns(r.monthly.map(m => ({ n: m.n, v: isFinite(m.v) ? m.v : 0, c: m.cur ? '#243b7a' : '#c9c9cf' })), { yf: v => Math.round(v * 100) + '%', vf: v => Math.round(v * 100) + '%', max: 1, aria: '月ごとの受注率' }),
          points: ['灰：前年の12か月', '濃紺：直近の12か月', '回答待ちの見積は、計算から外した'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積の依頼日で12か月ずつに分け、受注率を比べる', ref: '1層目_見積',
          boxes: D.srcBoxes(['見積'], '依頼日で12か月ずつに分ける', '→ 前年と直近の受注率'),
          text: `前年${r.n0}件、直近${r.n}件の、結果が出た見積で受注率を比べています。` },
        { kind: 'eqs', label: '出どころ　受注率の計算', h: `受注率は、前年${pct1(r.win0)}、直近${pct1(r.win)}だ`, ref: '2層目_見積ごと',
          items: [
            { title: `前年　${r.label0}`, lines: [`受注 ${r.won0}件 ÷ 結果が出た見積 ${r.n0}件`, `＝ 受注率 <b>${pct1(r.win0)}</b>`] },
            { title: `直近　${r.label}`, lines: [`受注 ${r.won}件 ÷ 結果が出た見積 ${r.n}件`, `＝ 受注率 <b style="color:var(--badge)">${pct1(r.win)}</b>`, `差 ${ptS(r.diff)}`] }] },
        { kind: 'act', label: '次の一手', h: up ? '受注率の上向きを、続ける仕組みにする' : '受注率が下がった商品から、立て直す',
          inside: [mu ? `${mu.n}で受注率が動いた理由を、担当者に聞く` : '受注率が動いた理由を、担当者に聞く', md ? `${md.n}の失注の理由を確かめる` : '失注の理由を確かめる', '受注率を、月次の判断会議で毎月見る'],
          insideNote: `前年と同じ${r.n0}件の見積でも、今の受注率なら受注は約${Math.abs(Math.round(r.diff * r.n0))}件${up ? '多く' : '少なく'}なる計算です。`,
          cust: { lead: mu ? `${mu.n}は、提案が受け入れられている商品です。` : '提案が受け入れられている商品から勧めます。', quote: 'ほかのお客様にも選ばれています', note: '受注率の高い商品から勧めると、話が進みやすくなります。' },
          note: purpose(ctx) }]
    };
  };

  // No.36 見積の依頼から回答まで、何日かかっているか
  V[36] = function (r, ctx) {
    const better = r.fast.win > r.slow.win;
    const b0 = r.buckets[0], bl = r.buckets[r.buckets.length - 1];
    const slow3 = r.buckets.slice(3).reduce((s, b) => s + b.cnt, 0) / (r.n || 1);
    const eq = q => ({ title: qTitle(q), sub: qSub(q), lines: [`依頼 ${F.date(q.requestDate)} → 回答 ${F.date(q.answerDate)}`, `回答までの日数 ＝ <b style="color:var(--badge)">${ad(q)}日</b>`, `見積額 ${F.yen(q.amount)}`, res(q)] });
    const items = [r.exFast, r.exSlow].filter(Boolean).map(eq);
    return {
      summary: [
        `見積の依頼から回答まで、平均${F.day(r.days)}`,
        `依頼の翌日までに回答した見積の受注率は${pct(r.fast.win)}`,
        `2日以上かかった見積の受注率は${pct(r.slow.win)}`,
        `回答がいちばん遅いのは${r.slowest.n}で、平均${F.day(r.slowest.days)}`],
      slides: [
        { kind: 'body', label: '結果　商品ごとの回答の日数', h: `${r.slowest.n}の見積は、回答まで平均${F.day(r.slowest.days)}かかる`, unit: '（直近12か月の見積、結果が出たもの）',
          pane: D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'cnt', label: '見積件数', f: v => v + '件' }, { k: 'days', label: '平均日数', f: F.day, hl: 1 }, { k: 'med', label: '中央値', f: F.day }, { k: 'slow', label: '3日以上の割合', f: pct }, { k: 'win', label: '受注率', f: pct }], r.S),
          points: [`${r.fastest.n}は、平均${F.day(r.fastest.days)}で回答している`, `3日以上かかった見積は、全体の${pct(slow3)}`, '回答待ちの見積は、計算から外した'] },
        { kind: 'body', label: '結果　回答の早さと受注率', h: better ? `翌日までに回答すると、受注率は${pct(r.fast.win)}になる。2日以上では${pct(r.slow.win)}に下がる` : '回答の早さと受注率に、はっきりした関係は見えない', badge: D.badge('早い回答の受注率', pct(r.fast.win)),
          pane: '<div style="margin-top:70px"></div>' + D.hbars(r.buckets.map((b, i) => ({ n: `${b.n}（${b.cnt}件）`, v: isFinite(b.win) ? b.win : 0, label: pct(b.win), c: i < 2 ? 'var(--c1)' : i >= 3 ? 'var(--c4)' : 'var(--c3)' })), { head: '受注率' }),
          points: ['棒は、回答までの日数ごとの受注率', `当日に回答した見積の受注率は${pct(b0.win)}`, `5日以上かかった見積の受注率は${pct(bl.win)}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '依頼日と回答日の差を、受注か失注かと並べる', ref: '1層目_見積',
          boxes: D.srcBoxes(['見積'], '依頼日と回答日を引く', '→ 回答の日数ごとの受注率'),
          text: `直近12か月に依頼を受け、結果が出た見積${r.n}件で計算しています。` },
        { kind: 'eqs', label: '出どころ　見積1件の日数', h: r.exFast && r.exSlow ? `早く返した見積は受注した。${ad(r.exSlow)}日かかった見積は失注した` : '見積1件ごとに、回答までの日数を数える', ref: '2層目_見積ごと', items },
        { kind: 'act', label: '次の一手', h: better ? '見積は、依頼の翌日までに返す' : '回答の日数を、毎月確かめる',
          inside: ['見積の回答は、依頼の翌日までを目安にする', `${r.slowest.n}の見積は、基準の価格を先に作る`, '回答が3日を超えそうな見積は、途中で連絡する'],
          insideNote: better ? `2日以上かかった${r.slow.cnt}件が早い回答と同じ受注率なら、受注は約${Math.round((r.fast.win - r.slow.win) * r.slow.cnt)}件増えた計算です。` : '',
          cust: { lead: 'お見積は、翌日までにお返事します。', quote: 'ご依頼の翌日までに、お見積をお返しします', note: '早い回答を、約束として示せます。' },
          note: purpose(ctx) }]
    };
  };

  // No.42 見積の外部支払額と、実際の外部支払額はずれていないか
  V[42] = function (r, ctx) {
    const more = r.ratio >= 1, allOver = r.S.every(s => s.ratio > 1);
    const eq = o => ({ title: `${o.no}　${o.cat}`, sub: `${o.cust}／見積 ${o.quote}`, lines: [`見積の外部支払額 ${F.yen(o.estOut)}`, `実際の外部支払額 ${F.yen(o.out)}`, `実際 ÷ 見積 ＝ <b style="color:var(--badge)">${pct1(o.out / o.estOut)}</b>`, `差額 ${F.yen(o.out - o.estOut)}`] });
    const items = [r.ex, r.ex2].filter((x, i, a) => x && a.indexOf(x) === i).map(eq);
    return {
      summary: [
        `実際の外部支払額は、見積で見込んだ額より${pct1(Math.abs(r.ratio - 1))}${more ? '多い' : '少ない'}`,
        `差額は、直近12か月で合わせて${F.man(Math.abs(r.gap))}`,
        `受注の${pct(r.over)}で、実際が見込みを上回った`,
        `ずれがいちばん大きいのは${r.worst.n}で、見込みより${spct(r.worst.ratio - 1)}`],
      slides: [
        { kind: 'body', label: '結果　見込みと実際の外部支払額', h: `実際の外部支払額は、見積より平均${pct1(Math.abs(r.ratio - 1))}${more ? '多い' : '少ない'}`, unit: '（直近12か月の受注、見積があるもの）',
          pane: D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'cnt', label: '件数', f: v => v + '件' }, { k: 'est', label: '見積の外部支払額', f: F.man }, { k: 'act', label: '実際', f: F.man }, { k: 'ratio', label: '実際÷見積', f: pct1, hl: 1 }, { k: 'gap', label: '差額', f: F.man }], r.S),
          points: [`差額の${F.man(Math.abs(r.gap))}は、売上の${pct1(Math.abs(r.rateLoss))}にあたる`, allOver ? 'どの商品分類でも、実際が見積を上回る' : '見積を上回る商品と、下回る商品がある', '外部支払額＝用紙・インキ・外注・配送の合計'] },
        { kind: 'body', label: '結果　商品ごとのずれ', h: `ずれがいちばん大きい${r.worst.n}は、見積より${pct1(Math.abs(r.worst.ratio - 1))}${r.worst.ratio >= 1 ? '多く' : '少なく'}払っている`, badge: D.badge('見積とのずれ', spct(r.ratio - 1)),
          pane: '<div style="margin-top:70px"></div>' + D.hbars([...r.S].sort((a, b) => b.ratio - a.ratio).map((s, i) => ({ n: s.n, v: (s.ratio - 1) * 100, label: spct(s.ratio - 1), c: i === 0 ? 'var(--c4)' : 'var(--c3)' })), { head: '実際÷見積−1' }),
          points: ['棒は、実際の外部支払額÷見積の外部支払額−1', `いちばん小さいのは${r.best.n}で${spct(r.best.ratio - 1)}`, allOver ? 'どの分類も同じ向きにずれるので、見積の基準の単価が古い見込みが強い' : 'ずれの向きが分類で違うので、分類ごとに原因を調べる'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積の見込みと、発注の実績を受注番号でつなぐ', ref: '2層目_受注ごと',
          boxes: D.srcBoxes(['見積', '発注'], '受注番号でつなぐ', '→ 1件ごとに見込みと実際の差'),
          text: `受注${r.n}件で、見積に入れた外部支払額と、発注の記録の金額を比べています。` },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: r.ex ? `受注1件で、見込みと${F.man(Math.abs(r.ex.out - r.ex.estOut))}ずれることがある` : '受注1件ごとに、見込みと実際を比べる', ref: '2層目_受注ごと', items },
        { kind: 'act', label: '次の一手', h: '見積に入れる外部支払額の基準を直す',
          inside: ['用紙と外注の単価表を、最新の請求額で直す', `${r.worst.n}の見積は、外部支払額を${pct(Math.max(0, r.worst.ratio - 1))}多めに見込んで作る`, '見込みと実際のずれを、毎月確かめる'],
          insideNote: more ? `ずれをなくすと、加工高率は約${(Math.abs(r.rateLoss) * 100).toFixed(1)}ポイント上がる計算です。` : '',
          cust: { lead: '資材の値上がりは、早めにお伝えします。', quote: '資材の価格が変わったときは、見積の前にご相談します', note: '後からの値上げを避けられ、信頼につながります。' },
          note: purpose(ctx) }]
    };
  };

  // No.48 同じ商品分類で、見積額はどれだけ揺れるか
  V[48] = function (r, ctx) {
    const { top, low, pair } = r;
    const eq = q => ({ title: qTitle(q), sub: q.cust, lines: [`見積額 ${F.yen(q.amount)} ÷ 数量 ${q.qty.toLocaleString('ja-JP')}個`, `＝ 1個あたり <b style="color:var(--badge)">${yen1(q.amount / q.qty)}</b>`, res(q)] });
    return {
      summary: [
        `1個あたり見積額の揺れがいちばん大きいのは、${top.n}`,
        `${top.n}の1個あたり見積額は、${yen1(top.min)}から${yen1(top.max)}まで開く`,
        `揺れがいちばん小さいのは${low.n}で、標準偏差は平均の${pct(low.cv)}`,
        `${r.S.length}分類の揺れは、平均すると平均額の${pct(r.overallCv)}`],
      slides: [
        { kind: 'body', label: '結果　1個あたり見積額の揺れ', h: `${top.n}の見積額は、1個あたり最大${F.x(top.mm)}の開きがある`, unit: '（直近12か月のすべての見積）',
          pane: D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'cnt', label: '見積件数', f: v => v + '件' }, { k: 'mean', label: '1個あたり平均', f: yen1 }, { k: 'min', label: '最小', f: yen1 }, { k: 'max', label: '最大', f: yen1 }, { k: 'cv', label: '揺れ', f: pct1, hl: 1 }, { k: 'mm', label: '最大÷最小', f: F.x }], r.S),
          points: ['揺れ＝標準偏差÷平均。大きいほど、見積ごとに値が揺れる', '揺れには、数量の違いや仕様の違いも含まれる', `${low.n}は揺れが小さく、値付けがそろっている`] },
        { kind: 'body', label: '結果　揺れの大きい順', h: `揺れの1位は${top.n}、最下位は${low.n}だ`, badge: D.badge('最大の開き', F.x(top.mm)),
          pane: '<div style="margin-top:70px"></div>' + D.hbars([...r.S].sort((a, b) => b.cv - a.cv).map((s, i) => ({ n: s.n, v: s.cv, label: pct1(s.cv), c: i === 0 ? 'var(--c1)' : 'var(--c3)' })), { head: '揺れ（標準偏差÷平均）' }),
          points: ['棒は、揺れ（標準偏差÷平均）', '受注・失注・回答待ちのすべての見積で計算', '揺れが大きい分類ほど、基準の価格を決める効果が大きい'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積額を数量で割り、商品ごとに揺れを出す', ref: '1層目_見積',
          boxes: D.srcBoxes(['見積'], '見積額を数量で割る', '→ 1個あたり見積額の揺れ'),
          text: `直近12か月の見積${r.n}件で、見積額÷数量を出しています。その値の揺れを、商品分類ごとに計算しています。` },
        { kind: 'eqs', label: '出どころ　見積1件の計算', h: pair ? `同じ${top.n}でも、1個あたり${yen1(pair.lo.amount / pair.lo.qty)}と${yen1(pair.hi.amount / pair.hi.qty)}の見積がある` : '見積1件ごとに、1個あたりの額を出す', ref: '2層目_見積ごと',
          items: pair ? [eq(pair.lo), eq(pair.hi)] : [] },
        { kind: 'act', label: '次の一手', h: `${top.n}の値付けの基準をそろえる`,
          inside: [`${top.n}の、数量ごとの基準の価格を決める`, '基準から外れる見積は、理由を記録する', '揺れの原因が数量か仕様かを調べる'],
          insideNote: `${top.n}の見積は、直近12か月で${top.cnt}件あります。`,
          cust: { lead: '数量ごとの価格を、先にお示しします。', quote: 'この数量なら、この価格でお受けします', note: '価格がそろうと、お客様も比べやすくなります。' },
          note: purpose(ctx) }]
    };
  };

  // No.54 受注率が高く、しかも加工高率も高い見積の条件は何か
  V[54] = function (r, ctx) {
    const { best, worst } = r;
    const top3 = r.cells.slice(0, 3);
    const bothTxt = r.both.length ? `両方が平均を上回る条件は${r.both.length}通りです。${listJ(r.both.slice(0, 3).map(c => c.n))}${r.both.length > 3 ? 'など' : ''}` : '両方が平均を上回る条件は、ない';
    const items = [];
    if (r.ex && r.ex.o) items.push({ title: `${r.ex.q.no}　${best.n}`, sub: r.ex.q.cust, lines: [`見積額 ${F.yen(r.ex.q.amount)}（${r.ex.q.qty.toLocaleString('ja-JP')}個）→ 受注 ${r.ex.o.no}`, `受注金額 ${F.yen(r.ex.o.sales)} − 外への支払額 ${F.yen(r.ex.o.out)}`, `加工高率 ＝ <b style="color:var(--badge)">${pct1(r.ex.o.rate)}</b>`] });
    if (r.exL) items.push({ title: `${r.exL.no}　${best.n}`, sub: r.exL.cust, lines: [`見積額 ${F.yen(r.exL.amount)}（${r.exL.qty.toLocaleString('ja-JP')}個）`, '結果：失注', `この条件全体：受注 ${best.won}件 ÷ 見積 ${best.cnt}件 ＝ 受注率 ${pct(best.win)}`] });
    return {
      summary: [
        `受注率と加工高率がともに高い条件は、${best.n}`,
        `${best.n}は、受注率${pct(best.win)}・加工高率${pct(best.rate)}`,
        `両方が全体の平均を上回る条件は、${r.cells.length}通り中${r.both.length}通り`,
        `いちばん低いのは${worst.n}で、受注率${pct(worst.win)}・加工高率${pct(worst.rate)}`],
      slides: [
        { kind: 'body', label: '結果　見積の条件ごとの受けやすさと残り方', h: `いちばん受けるべき見積は、${best.n}だ`, unit: '（直近12か月の見積、上位10の条件）',
          pane: D.table([{ k: 'n', label: '条件（商品分類・数量）', l: 1 }, { k: 'cnt', label: '見積件数', f: v => v + '件' }, { k: 'win', label: '受注率', f: pct }, { k: 'rate', label: '加工高率', f: pct }, { k: 'score', label: '受注率×加工高率', f: v => (v * 100).toFixed(1), hl: 1 }], r.cells.slice(0, 10)),
          points: [`全体の受注率は${pct(r.mw)}、加工高率は${pct(r.mr)}`, '数量の境目は、商品分類ごとの見積の数量の中央値', bothTxt] },
        { kind: 'body', label: '結果　受注率と加工高率の散らばり', h: `受注率も加工高率も平均より高い条件は、${r.both.length}つだ`, badge: D.badge('1位の受注率', pct(best.win)),
          pane: '<div style="margin-top:70px"></div>' + D.scatter(r.cells.map(c => ({ x: c.win * 100, y: c.rate * 100, n: c.n, c: c === worst ? '#e2579b' : r.both.includes(c) ? '#243b7a' : '#a39bcc', label: top3.includes(c) ? c.cat : '' })), { xl: '受注率（%）', yl: '加工高率（%）', mx: r.mw * 100, my: r.mr * 100, aria: '見積の条件ごとの受注率と加工高率' }),
          points: ['点は、商品分類と数量の組み合わせ', '点線は、全体の受注率と加工高率', '右上ほど、受けるべき見積'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積の結果と、受注した案件の加工高率をつなぐ', ref: '2層目_見積ごと',
          boxes: D.srcBoxes(['見積', '受注', '発注'], '見積番号と受注番号でつなぐ', '→ 条件ごとの受注率と加工高率'),
          text: `結果が出た見積${r.n}件を、商品分類と数量で分けています。受注率は見積から出し、加工高率は受注した案件の発注の記録から出しています。` },
        { kind: 'eqs', label: '出どころ　見積1件の行き先', h: '受注した見積は加工高率まで追い、失注した見積は受注率に数える', ref: '2層目_見積ごと', items },
        { kind: 'act', label: '次の一手', h: '受けるべき見積の条件を、営業の基準にする',
          inside: [`${best.n}の見積は、最優先で回答する`, `${worst.n}の見積は、値付けを見直してから出す`, 'この条件の表を、月次の判断会議で更新する'],
          cust: { lead: `${best.cat}のご注文は、当社が得意とする仕事です。`, quote: 'この数量なら、品質と価格の両方でお応えできます', note: '得意な条件を知っていると、自信を持って勧められます。' },
          note: purpose(ctx) }]
    };
  };

  // No.60 値上げした商品で、注文の数と加工高はどう変わったか
  V[60] = function (r, ctx) {
    if (r.none) {
      return { summary: ['値上げの記録が、まだない', '価格表の改定日を記録すると、前後を比べられる', '比べるのは、件数・加工高・1個あたりの価格・受注率', '改定日は、見積の価格表に残す'],
        slides: [{ kind: 'full', label: '結果', h: '値上げの記録がまだないため、比べられない', pane: '<p>価格表の改定日と改定率を記録すると、このレポートが出ます。</p>' }, { kind: 'full', label: '結果', h: '比べる項目は4つだ', pane: '<p>件数、加工高、1個あたりの価格、受注率の4つです。</p>' }, { kind: 'flow', label: '出どころ', h: '価格表の改定日で前後に分ける', boxes: D.srcBoxes(['見積', '受注'], '改定日で分ける', '→ 前後6か月'), text: '改定日の記録が要ります。', ref: '1層目_見積' }, { kind: 'eqs', label: '出どころ', h: '記録が入ると、1件ずつの価格を示す', items: [], ref: '2層目_受注ごと' }, { kind: 'act', label: '次の一手', h: '価格表の改定日を記録する', inside: ['改定日と改定率を、価格表に残す', '改定の対象の商品を記録する', '改定の半年後に、このレポートを見る'], cust: { lead: '', quote: '', note: '' }, note: purpose(ctx) }] };
    }
    const { rev, before: b, after: a, obefore: ob, oafter: oa } = r;
    const iso = IW.dates.iso;
    const lb = `${F.date(iso(r.pb.from))}〜${F.date(iso(r.pb.to))}`, la = `${F.date(iso(r.pa.from))}〜${F.date(iso(r.pa.to))}`;
    const chg = (x, y) => y > x ? '増えた' : y < x ? '減った' : '変わらない';
    const addUp = a.add >= b.add;
    const unitLow = !(r.unitChg >= rev.rate / 2);
    const row = (n, x, y, f, d) => ({ n, x: f(x), y: f(y), d });
    const rows = [
      row('受注件数', b.cnt, a.cnt, v => v + '件', spct(r.cntChg)),
      row('売上', b.sales, a.sales, F.man, spct(a.sales / b.sales - 1)),
      row('加工高', b.add, a.add, F.man, spct(r.addChg)),
      row('加工高率', b.rate, a.rate, pct, ptS(a.rate - b.rate)),
      row('1個あたりの受注価格', b.unit, a.unit, yen1, spct(r.unitChg)),
      row('1個あたりの見積額', b.qunit, a.qunit, yen1, spct(r.qunitChg)),
      row('受注率', b.win, a.win, pct, ptS(r.winDiff)),
      row('（比べる相手）ほかの商品の加工高', ob.add, oa.add, F.man, spct(r.otherAddChg))];
    const mb = r.monthly.filter(m => !m.after), ma = r.monthly.filter(m => m.after);
    const avgB = mb.length ? mb.reduce((s, m) => s + m.v, 0) / mb.length : 0, avgA = ma.length ? ma.reduce((s, m) => s + m.v, 0) / ma.length : 0;
    const eq = (o, t) => ({ title: `${t}　${o.no}　${o.cat}`, sub: `${o.cust}／${F.date(o.date)}受注`, lines: [`受注金額 ${F.yen(o.sales)} ÷ 数量 ${o.q.toLocaleString('ja-JP')}個`, `＝ 1個あたり <b style="color:var(--badge)">${yen1(o.sales / o.q)}</b>`, `加工高 ${F.yen(o.add)}（加工高率 ${pct(o.rate)}）`] });
    const items = []; if (r.exB) items.push(eq(r.exB, '値上げ前')); if (r.exA) items.push(eq(r.exA, '値上げ後'));
    return {
      summary: [
        `${rev.cat}は、${F.date(rev.date)}に${pct(rev.rate)}値上げした`,
        `値上げ後の${r.aMonths}か月で、受注は${b.cnt}件から${a.cnt}件に${chg(b.cnt, a.cnt)}`,
        `加工高は${F.man(b.add)}から${F.man(a.add)}になり、${pct(Math.abs(r.addChg))}${addUp ? '増えた' : '減った'}`,
        `1個あたりの受注価格は、${yen1(b.unit)}から${yen1(a.unit)}になった`],
      slides: [
        { kind: 'body', label: '結果　値上げの前と後', h: addUp ? (a.cnt < b.cnt ? `${rev.cat}は、件数が${pct(Math.abs(r.cntChg))}減ったが、加工高は${pct(r.addChg)}増えた` : `値上げ後も、${rev.cat}の加工高は${pct(r.addChg)}増えた`) : `値上げ後、${rev.cat}の加工高は${pct(Math.abs(r.addChg))}減った`, unit: `（前：${lb}、後：${la}）`,
          pane: D.table([{ k: 'n', label: '項目', l: 1 }, { k: 'x', label: '値上げ前', plain: 1 }, { k: 'y', label: '値上げ後', hl: 1 }, { k: 'd', label: '増減' }], rows),
          points: [`比べる相手のほかの商品は、加工高が${pct(Math.abs(r.otherAddChg))}${r.otherAddChg >= 0 ? '増えた' : '減った'}`, `受注率は${pct(b.win)}から${pct(a.win)}に${a.win > b.win ? '上がった' : a.win < b.win ? '下がった' : 'なった'}`, unitLow ? `1個あたりの受注価格は、値上げ幅の${pct(rev.rate)}ほど上がっていない` : '1個あたりの受注価格は、値上げ幅に近く上がった'] },
        { kind: 'body', label: '結果　月ごとの加工高', h: `値上げ後の月平均の加工高は${F.man(avgA)}で、値上げ前は${F.man(avgB)}だ`, badge: D.badge('加工高の増減', spct(r.addChg)),
          pane: '<div style="margin-top:70px"></div>' + D.columns(r.monthly.map(m => ({ n: m.n, v: m.v, c: m.after ? '#243b7a' : '#c9c9cf' })), { yf: v => Math.round(v / 1e4), vf: v => Math.round(v / 1e4), aria: `${rev.cat}の月ごとの加工高（万円）` }),
          points: ['灰：値上げ前', '濃紺：値上げ後', '単位は万円。月の件数が少ないので、1か月ごとの上下は大きい'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '値上げの日で前後に分け、同じ長さで比べる', ref: '2層目_受注ごと',
          boxes: D.srcBoxes(['見積', '受注', '発注'], '値上げの日で前後に分ける', '→ 前後6か月の件数と加工高'),
          text: `${rev.cat}の受注を、値上げの日（${F.date(rev.date)}）の前後6か月に分けて比べています。値上げの日は、価格表の改定日を使っています。` },
        { kind: 'eqs', label: '出どころ　受注1件の価格', h: '値上げの前と後の受注を、1個あたりの価格で比べる', ref: '2層目_受注ごと', items },
        { kind: 'act', label: '次の一手', h: addUp ? '値上げを続け、ほかの商品に広げるかを決める' : '値上げの後の失注の理由を確かめる',
          inside: ['値上げを続けるかを、月次の判断会議で決める', '値上げ後の失注先に、理由を聞く', '1個あたりの受注価格が値上げ幅どおりかを、毎月確かめる'],
          insideNote: unitLow && isFinite(r.unitChg) ? `値上げ幅の${pct(rev.rate)}どおりなら、値上げ後の売上は約${F.man(a.sales * rev.rate / (1 + Math.max(0, r.unitChg)))}多かった計算です。` : '',
          cust: { lead: '価格を改める理由を、数字で説明します。', quote: '価格の改定の理由と、変わらない品質をご説明します', note: '理由が分かると、お客様は納得しやすくなります。' },
          note: purpose(ctx) }]
    };
  };

  // No.66 この見積は、受注になりそうか
  V[66] = function (r, ctx) {
    const ex = r.ex;
    if (!ex) return { summary: ['回答待ちの見積は、今はない', '新しい見積が入ると、見込みを出す', '見込みは、過去の同じ条件の受注率', '見込み額を、売上の見通しに入れる'],
      slides: [{ kind: 'full', label: '結果', h: '回答待ちの見積はない', pane: '<p>回答待ちの見積が入ると表示します。</p>' }, { kind: 'full', label: '結果', h: '見込み額は0円だ', pane: '<p>—</p>' }, { kind: 'flow', label: '出どころ', h: '過去の見積から受注率を当てる', boxes: D.srcBoxes(['見積'], '顧客と商品で探す', '→ 見込み'), text: '回答待ちの見積に当てます。', ref: '1層目_見積' }, { kind: 'eqs', label: '出どころ', h: '見積1件の見込み', items: [], ref: '1層目_見積' }, { kind: 'act', label: '次の一手', h: '見積の結果を記録し続ける', inside: ['見積の結果を必ず記録する', '回答待ちの見積を毎週確かめる', '見込み額を売上の見通しに入れる'], cust: { lead: '', quote: '', note: '' }, note: purpose(ctx) }] };
    const lo = r.rows[r.rows.length - 1];
    const eq = q => { const won = Math.round(q.p * q.basisN); return { title: `${q.no}　${q.cat}`, sub: `${q.cust}／依頼 ${F.date(q.requestDate)}`, lines: [`過去の「${q.basis}」の見積 ${q.basisN}件のうち、受注 ${won}件`, `${won}件 ÷ ${q.basisN}件 ＝ 見込み <b style="color:var(--badge)">${pct(q.p)}</b>`, `見積額 ${F.yen(q.amount)} × ${pct(q.p)} ＝ 見込み額 ${F.yen(q.exp)}`] } };
    const color = p => p >= .6 ? 'var(--c1)' : p < .4 ? 'var(--c4)' : 'var(--c3)';
    return {
      summary: [
        `回答待ちの見積は${r.nOpen}件、見積額は合わせて${F.man(r.amt)}`,
        `受注の見込みで重みをつけると、約${F.man(r.exp)}が受注になる計算`,
        `見込みが60%以上の見積は${r.high.length}件で、見積額は${F.man(r.highAmt)}`,
        `いちばん見込みが高いのは${ex.no}（${ex.cust}・${ex.cat}）で${pct(ex.p)}`],
      slides: [
        { kind: 'body', label: '結果　回答待ちの見積の見込み', h: `回答待ち${r.nOpen}件のうち${r.high.length}件は、受注の見込みが60%以上だ`, unit: '（回答待ちの見積、見込みの高い順に12件まで）',
          pane: D.table([{ k: 'no', label: '見積番号', l: 1 }, { k: 'cust', label: '顧客', l: 1 }, { k: 'cat', label: '商品分類', l: 1 }, { k: 'amount', label: '見積額', f: F.man1 }, { k: 'basis', label: '見込みの根拠', l: 1 }, { k: 'p', label: '受注の見込み', f: pct, hl: 1 }, { k: 'exp', label: '見込み額', f: F.man1 }], r.rows.slice(0, 12)),
          points: ['見込みは、過去の同じ顧客・同じ商品の受注率', '過去の見積が2件未満のときは、同じ顧客、次に同じ商品の受注率を使う', `見込みが40%未満の見積は${r.low.length}件`] },
        { kind: 'body', label: '結果　見積ごとの受注の見込み', h: `受注の見込みで重みをつけた見積額は、${F.man(r.exp)}だ`, badge: D.badge('見込み額（万円）', F.m0(r.exp)),
          pane: '<div style="margin-top:70px"></div>' + D.hbars(r.rows.map(q => ({ n: `${q.no}　${q.cust}`, v: q.p, label: pct(q.p), c: color(q.p) })), { head: '受注の見込み', max: 1 }),
          points: ['濃紺：見込み60%以上', '桃：見込み40%未満', `過去の受注率は、全体では${pct(r.base)}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '回答待ちの見積に、過去の同じ条件の受注率を当てる', ref: '1層目_見積',
          boxes: D.srcBoxes(['見積', '顧客台帳'], '顧客と商品分類で過去の見積を探す', '→ 過去の受注率を見込みにする'),
          text: `回答待ちの見積${r.nOpen}件に、直近24か月に結果が出た見積${r.nHist}件から受注率を当てています。` },
        { kind: 'eqs', label: '出どころ　見積1件の見込み', h: '見込みは、過去の同じ条件の見積の受注率で決める', ref: '2層目_見積ごと', items: [ex, lo].filter((x, i, a) => a.indexOf(x) === i).map(eq) },
        { kind: 'act', label: '次の一手', h: '見込みの高い見積から、先に詰める',
          inside: [`見込みが60%以上の${r.high.length}件は、今週中に返事を確かめる`, '見込みが40%未満の見積は、条件を見直して出し直す', '見込み額を、来月の売上と資金繰りの見通しに入れる'],
          insideNote: `回答待ちの見積額${F.man(r.amt)}のうち、見込みで重みをつけた${F.man(r.exp)}を見通しに入れます。`,
          cust: { lead: 'ご検討中のお見積に、こちらから一言添えます。', quote: 'ご不明な点があれば、仕様の調整もご相談ください', note: '返事を待つだけでなく、こちらから動けます。' },
          note: purpose(ctx) }]
    };
  };

  // No.72 標準価格表にして即答できる商品はどれか
  V[72] = function (r, ctx) {
    const k = r.okList.length, names = r.okList.map(s => s.n);
    const first = r.okList[0] || r.byCv[0], most = r.byCv[r.byCv.length - 1];
    const cvs = r.S.map(s => s.cv), cmin = Math.min(...cvs), cmax = Math.max(...cvs);
    const eq = q => ({ title: qTitle(q), sub: q.cust, lines: [`見積額 ${F.yen(q.amount)} ÷ ${q.qty.toLocaleString('ja-JP')}個 ＝ 1個あたり <b style="color:var(--badge)">${yen1(q.amount / q.qty)}</b>`, `中央値 ${yen1(first.med)} との差 ${spct(q.amount / q.qty / first.med - 1)}`, res(q)] });
    return {
      summary: [
        k ? `価格表にできる商品は${k}つです。${names.join('、')}` : '今の揺れでは、価格表にできる商品はまだない',
        `これらの見積は、直近12か月で${r.okCnt}件。見積全体の${pct(r.okShare)}`,
        k ? `今は、回答まで平均${F.day(r.okDays)}かかっている` : '見積の件数が増えると、判定できる',
        `揺れがいちばん大きい${most.n}は、まだ見積が要る`],
      slides: [
        { kind: 'body', label: '結果　価格表にできる商品', h: k ? `見積額の揺れが小さい${k}つの商品は、価格表にできる` : '今の揺れでは、価格表にできる商品はまだない', unit: '（直近12か月のすべての見積）',
          pane: D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'cnt', label: '見積件数', f: v => v + '件' }, { k: 'med', label: '1個あたり中央値', f: yen1 }, { k: 'cv', label: '揺れ', f: pct1, hl: 1 }, { k: 'days', label: '回答までの平均', f: F.day }, { k: 'ok', label: '判定', f: v => tagOk(v, '価格表にできる', '見積が要る') }], r.byCv),
          points: [`判定の基準（仮）：見積が${r.minN}件以上で、揺れが${r.S.length}分類の中央値（${pct1(r.cvMed)}）以下`, '揺れ＝1個あたり見積額の標準偏差÷平均', cmax - cmin < .03 ? `どの分類も揺れは${pct1(cmin)}〜${pct1(cmax)}で、差は小さい` : `揺れは${pct1(cmin)}から${pct1(cmax)}まで分かれる`] },
        { kind: 'body', label: '結果　揺れの小さい順', h: k ? `揺れの小さい順に、上位${k}つが価格表の候補だ` : '揺れの小さい商品から、候補を探す', badge: D.badge('価格表の候補', k + 'つ'),
          pane: '<div style="margin-top:70px"></div>' + D.hbars(r.byCv.map(s => ({ n: s.n, v: s.cv, label: pct1(s.cv), c: s.ok ? 'var(--c1)' : 'var(--g)' })), { head: '揺れ（標準偏差÷平均）' }),
          points: ['濃紺：価格表にできる', '灰：見積が要る', '価格表の目安は、1個あたり見積額の中央値'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積額を数量で割り、揺れの小さい商品を選ぶ', ref: '1層目_見積',
          boxes: D.srcBoxes(['見積'], '見積額を数量で割る', '→ 揺れの小さい商品を選ぶ'),
          text: `直近12か月の見積${r.n}件で、1個あたり見積額の揺れを、商品分類ごとに出しています。` },
        { kind: 'eqs', label: '出どころ　見積1件の計算', h: `${first.n}の見積は、中央値${yen1(first.med)}の近くに集まっている`, ref: '2層目_見積ごと', items: r.ex.map(eq) },
        { kind: 'act', label: '次の一手', h: '揺れの小さい商品から、価格表を作る',
          inside: [`${first.n}の、数量ごとの価格表を作る`, '価格表の商品は、営業がその場で答える', '価格表は、半年ごとに見直す'],
          insideNote: k ? `価格表にすると、年に約${r.okCnt}件の見積が即答になります。` : '',
          cust: { lead: 'よく出る商品は、価格表をお渡しします。', quote: 'この表の価格で、その場でお受けできます', note: 'お客様は、見積を待たずに発注できます。' },
          note: purpose(ctx) }]
    };
  };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

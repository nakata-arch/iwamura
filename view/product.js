/* 見せ方：切り口「商品」。calc の結果を受け取り、文と図を組み立てる。数字を手で書かない。 */
(function (IW) {
  'use strict';
  const V = IW.view = IW.view || {};
  const F = IW.F, D = IW.deck;

  // No.19（完成見本と同じ文と図）
  V[19] = function (r, ctx) {
    const { S, top, bot, first, firstRank, totalH, shiftH, gain, A, B } = r;
    const ratio = r.ratio.toFixed(1);
    const P = ctx.P;
    const salesRank = x => r.bySales.indexOf(x) + 1;
    const tableHtml = `<div class="scroll"><table><tr><th>商品分類</th><th>売上</th><th>売上の順位</th><th>加工高</th><th>機械の時間</th><th class="hl">1時間あたり加工高</th><th>稼ぐ力の順位</th></tr>
${S.map((x, i) => { const sr = salesRank(x), d = sr - (i + 1); return `<tr><td>${x.n}</td><td>${F.man(x.sales)}</td><td>${sr}位</td><td>${F.man(x.add)}</td><td>${Math.round(x.min / 60).toLocaleString()}時間</td><td class="hl"><b>${F.man1(x.perH)}</b></td><td>${i + 1}位 <span class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? '↑' + d : d < 0 ? '↓' + (-d) : ''}</span></td></tr>` }).join('')}</table></div>`;
    const maxS = Math.max(...S.map(x => x.sales)), maxP = top.perH;
    const barsHtml = `<div class="bars" style="margin-top:70px"><div></div><div class="h">売上（万円）</div><div class="h">1時間あたり加工高（万円）</div>
${S.map((x, i) => `<div style="font-weight:700">${x.n}</div><div class="bar"><i style="width:${Math.round(x.sales / maxS * 70)}%;background:var(--g)"></i><span>${Math.round(x.sales / 1e4).toLocaleString()}</span></div><div class="bar"><i style="width:${Math.round(x.perH / maxP * 70)}%;background:${i < 2 ? 'var(--c1)' : i >= S.length - 2 ? 'var(--c4)' : 'var(--c3)'}"></i><span>${(x.perH / 1e4).toFixed(1)}</span></div>`).join('')}</div>`;
    const cust = o => P.custByName.get(o.cust).name;
    const eq = o => ({ title: `${o.no}　${o.cat}`, sub: `${cust(o)}／${o.machine}`, lines: [`受注金額 ${F.yen(o.sales)} − 外への支払額 ${F.yen(o.out)}`, `＝ 加工高 <b>${F.yen(o.add)}</b>`, `段取り ${F.hm(o.su)} ＋ 加工 ${F.hm(o.run)} ＝ <b>${F.hm(o.min)}</b>`, `加工高 ÷ 機械の時間 ＝ <b style="color:var(--badge)">${F.yen(o.add / (o.min / 60))}／時間</b>`] });
    const pa = A.add / A.min, pb = B.add / B.min;
    return {
      ver: '想定版v0.3', title: 'どの商品が、1時間でいちばん稼ぐか',
      summary: [
        `売上1位の${first.n}は、1時間あたりで見ると${firstRank}位`,
        `いちばん稼ぐのは${top.n}。1時間あたり${F.man1(top.perH)}`,
        `いちばん低い${bot.n}との差は${ratio}倍`,
        `${first.n}の機械時間の1割を回すと、加工高は年に約${F.man(gain)}増える`],
      slides: [
        { kind: 'body', label: '結果　商品ごとの稼ぐ力', h: '売上の順位と、稼ぐ力の順位は一致しない', unit: '（直近12か月）', pane: tableHtml,
          points: [`${first.n}は売上1位だが、稼ぐ力は${firstRank}位。機械の時間の${F.pct(first.min / 60 / totalH)}を使う`, `${top.n}・${S[1].n}は、売上のわりに稼いでいる`, '↑は売上のわりに稼いでいる商品、↓は稼いでいない商品'],
          note: '※加工高＝売上−外への支払額（用紙・インキ・外注・配送）' },
        { kind: 'body', label: '結果　売上と稼ぐ力の比較', h: `同じ1時間で、${top.n}は${bot.n}の${ratio}倍を稼ぐ`, badge: D.badge('最大差', ratio + '倍'), pane: barsHtml,
          points: ['濃紺：稼ぐ力の上位2つ', '桃：下位2つ', '売上の大きさ（灰）と、稼ぐ力（色）は別の順に並ぶ'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'MISだけでは出ない数字を、3つのデータをつないで出す',
          boxes: [['MISの受注', '受注金額・商品分類'], ['MISの発注', '用紙・インキ・外注・配送'], ['機械のタイマー', '段取り時間・加工時間'], ['受注番号でつなぐ', '→ 1件ごとに加工高と機械の時間']],
          text: `直近12か月の受注${r.n}件すべてで計算し、商品分類ごとに足しています。全件の計算式は、データシートで確かめられます。`,
          note: '※MISの項目は想定です。出力見本を確認したあとに確定します', ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: `受注金額が同じでも、1時間あたりで${(Math.max(pa, pb) / Math.min(pa, pb)).toFixed(1)}倍の差がつく`, items: [eq(A), eq(B)], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: '機械の時間を、稼ぐ商品に回す',
          inside: [`${top.n}と${S[1].n}を、営業の重点商品にする`, `${first.n}の値付けと受け方を見直す`, '月次の判断会議で、この順位を毎月確かめる'],
          insideNote: `${first.n}の機械時間の1割（${Math.round(shiftH)}時間）を${top.n}に回すと、加工高は年に約${F.man(gain)}増える計算です。`,
          cust: { lead: `${top.n}は、当社が得意な機械で効率よく作れる商品です。`, quote: 'この商品なら、品質と納期を約束できます', note: '数字を根拠に、自信を持って勧められます。' },
          note: '目的：伸ばす商品を決める・利益率を高める・時間を生む' }]
    };
  };

  // ---------- 共通の小道具（商品） ----------
  const list = (arr, f) => arr.map(f || (x => x.n)).join('、');
  const cnt = arr => arr.length + 'つ';
  const flowAddText = (r, extra) => `直近12か月の受注${r.n}件すべてで、受注金額から外への支払額を引いて、加工高を出しています。それを商品分類ごとに足しています。${extra || ''}`;
  const pick2 = (...a) => a.filter(Boolean).filter((x, i, s) => s.indexOf(x) === i).slice(0, 2);

  // No.1 構成比
  V[1] = function (r, ctx) {
    const S = r.S, top = r.top, s2 = S[1] || top, last = S[S.length - 1];
    const tbl = D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'sales', label: '売上', f: F.man }, { k: 'salesShare', label: '売上の構成比', f: F.pct }, { k: 'add', label: '加工高', f: F.man }, { k: 'share', label: '加工高の構成比', f: F.pct, hl: 1 }, { k: x => S.indexOf(x) + 1, label: '加工高の順位', f: v => v + '位' }], S);
    const gap = S.filter(x => x.share - x.salesShare >= .02), lag = S.filter(x => x.salesShare - x.share >= .02);
    return {
      summary: [
        `加工高のいちばん大きい商品は${top.n}で、全体の${F.pct(top.share)}を占める`,
        `上位2つの${top.n}と${s2.n}で、加工高の${F.pct(r.top2Share)}になる`,
        `加工高は直近12か月で${F.man(r.totAdd)}。売上${F.man(r.totSales)}の${F.pct(r.totAdd / r.totSales)}にあたる`,
        `いちばん小さい${last.n}は、加工高の${F.pct1(last.share)}にとどまる`],
      slides: [
        { kind: 'body', label: '結果　商品ごとの加工高の構成比', h: `加工高の${F.pct(top.share)}を、${top.n}が稼いでいる`, unit: '（直近12か月）', pane: tbl,
          points: [`${S.length}つの商品分類のうち、${top.n}が加工高の1位`, gap.length ? `売上の割合より加工高の割合が大きい商品は${cnt(gap)}です。${list(gap)}` : '売上の割合と加工高の割合は、どの商品もほぼ同じ', lag.length ? `売上のわりに加工高が小さい商品は${cnt(lag)}です。${list(lag)}` : '売上のわりに加工高が小さい商品は見当たらない'],
          note: '※加工高＝売上−外への支払額（用紙・インキ・外注・配送）' },
        { kind: 'body', label: '結果　加工高の構成比', h: `上位2つの商品で、加工高の${F.pct(r.top2Share)}になる`, badge: D.badge('1位の割合', F.pct(top.share)),
          pane: `<div style="margin-top:70px">${D.stack100([{ n: '売上', parts: S.map(x => x.sales) }, { n: '加工高', parts: S.map(x => x.add) }], S.map(x => x.n), { colors: IW.HEX.concat(['#888', '#bbb']) })}</div><div style="margin-top:18px">${D.hbars(S.map((x, i) => ({ n: x.n, v: x.share, label: F.pct(x.share), c: i < 2 ? 'var(--c1)' : i >= S.length - 2 ? 'var(--c4)' : 'var(--c3)' })))}</div>`,
          points: ['上の帯：売上と加工高の中身を同じ順で並べた', '下の棒：加工高の構成比。濃紺は上位2つ、桃は下位2つ', `帯の幅が売上より加工高で広い商品ほど、手元に残る`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注と発注を受注番号でつなぎ、加工高を出す', boxes: D.srcBoxes(['受注', '発注'], '受注番号でつなぐ', '→ 1件ごとに加工高'), text: flowAddText(r), ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: `${top.n}のいちばん大きい受注は、1件で加工高${F.man(r.sample.add)}を生む`, items: [D.orderEq(r.sample), { title: `${top.n}の合計`, sub: `受注${top.cnt}件`, lines: [`売上 ${F.man(top.sales)} − 外への支払額 ${F.man(top.out)}`, `＝ 加工高 <b>${F.man(top.add)}</b>`, `全体の加工高 ${F.man(r.totAdd)} に占める割合`, `＝ <b style="color:var(--badge)">${F.pct1(top.share)}</b>`] }], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${top.n}と${s2.n}を守り、次の柱を育てる`,
          inside: [`${top.n}と${s2.n}を「守る商品」と決める`, `この2つの主な顧客を、担当者ごとに割り振る`, `${last.n}は、続けるかどうかを月次の判断会議で話す`],
          insideNote: `上位2つが抜けると、加工高の${F.pct(r.top2Share)}を失う計算です。`,
          cust: { lead: `${top.n}は、当社の加工高をいちばん支える商品です。`, quote: `${top.n}は、当社がいちばん多く手がけている仕事です`, note: '実績の多さを、安心材料として伝えられます。' },
          note: '目的：' + ctx.meta.purpose }]
    };
  };

  // No.7 ABC
  V[7] = function (r, ctx) {
    const S = r.S, A = r.A, B = r.B, Cc = r.C;
    const tag = c => `<span class="tag ${c.toLowerCase()}">${c}</span>`;
    const tbl = D.table([{ k: x => S.indexOf(x) + 1, label: '順位', f: v => v + '位' }, { k: 'n', label: '商品分類', l: 1 }, { k: 'add', label: '加工高', f: F.man }, { k: 'share', label: '構成比', f: F.pct1 }, { k: 'cum', label: '累計の割合', f: F.pct, hl: 1 }, { k: 'cls', label: '区分', f: tag }], S);
    const reach = S.findIndex(x => x.cum >= .8) + 1;
    return {
      summary: [
        `加工高の8割に届くのは、上位${reach}分類`,
        `A区分は${cnt(A)}で、加工高の${F.pct(r.aShare)}を占める`,
        B.length ? `B区分は${cnt(B)}です。${list(B)}` : 'B区分に入る商品はない',
        Cc.length ? `C区分の${list(Cc)}は、加工高の${F.pct1(U_sum(Cc, x => x.share))}にとどまる` : 'C区分に入る商品はない'],
      slides: [
        { kind: 'body', label: '結果　加工高の大きい順', h: `上位${reach}分類で、加工高の8割を稼ぐ`, unit: '（直近12か月）', pane: tbl,
          points: ['A区分：累計で8割までに入る商品', 'B区分：8割から95%まで、C区分：残り', `A区分の${cnt(A)}に、営業の力を集める`] },
        { kind: 'body', label: '結果　大きい順の棒と累計の割合', h: `A区分の${cnt(A)}が、加工高の${F.pct(r.aShare)}を占める`, badge: D.badge('8割まで', reach + '分類'),
          pane: `<div style="margin-top:70px">${D.pareto(S.map(x => ({ n: x.n, v: x.add })), { short: n => n.replace(/・.*/, '').slice(0, 6) })}</div>`,
          points: ['棒：加工高の大きい順', '桃の線：累計の割合。点線が8割', '濃紺がA区分、薄紫がB区分、灰がC区分'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注と発注をつなぎ、商品ごとの加工高を大きい順に並べる', boxes: D.srcBoxes(['受注', '発注'], '受注番号でつなぐ', '→ 商品ごとに足して並べる'), text: flowAddText(r, '大きい順に、累計の割合を出しています。その割合を、8割と95%で区切っています。'), ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　累計の割合の計算', h: `1位の${S[0].n}だけで、加工高の${F.pct(S[0].share)}になる`, items: [D.orderEq(r.ex), { title: '累計の割合の出し方', sub: `全体の加工高 ${F.man(r.tot)}`, lines: S.slice(0, Math.min(3, S.length)).map((x, i) => `${i + 1}位 ${x.n} ${F.man(x.add)} → 累計 <b>${F.pct(x.cum)}</b>`) }], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `力を入れる商品を、A区分の${cnt(A)}に絞る`,
          inside: [`A区分の${cnt(A)}を、営業の重点商品と決める`, B.length ? `B区分の${B[0].n}は、A区分に上げる手を考える` : 'B区分の商品が出たら、A区分に上げる手を考える', Cc.length ? `C区分の${Cc[0].n}は、手間を減らす受け方にする` : '区分の入れ替わりを、月次の判断会議で確かめる'],
          insideNote: `A区分の加工高は${F.man(U_sum(A, x => x.add))}です。`,
          cust: { lead: `A区分の商品は、当社が数多く手がけ、慣れている仕事です。`, quote: 'この商品は、当社の得意分野です', note: '慣れた仕事ほど、品質と納期が安定します。' },
          note: '目的：' + ctx.meta.purpose }]
    };
  };
  const U_sum = (a, f) => a.reduce((s, x) => s + f(x), 0);

  // No.13 加工高率
  V[13] = function (r, ctx) {
    const S = r.S, top = r.top, bot = r.bot, st = r.salesTop;
    const tbl = D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'sales', label: '売上', f: F.man }, { k: 'salesRank', label: '売上の順位', f: v => v + '位' }, { k: 'add', label: '加工高', f: F.man }, { k: 'rate', label: '加工高率', f: F.pct, hl: 1 }, { k: x => x, label: '率の順位', f: x => `${x.rateRank}位 ${D.arrow(x.salesRank - x.rateRank)}` }], S);
    const diff = top.rate - bot.rate;
    return {
      summary: [
        `加工高率がいちばん高いのは${top.n}で、${F.pct(top.rate)}`,
        `いちばん低い${bot.n}は${F.pct(bot.rate)}。差は${Math.round(diff * 100)}ポイント`,
        `会社全体の加工高率は${F.pct(r.total)}`,
        st === top ? `売上1位の${st.n}は、加工高率でも1位` : `売上1位の${st.n}は、加工高率では${st.rateRank}位`],
      slides: [
        { kind: 'body', label: '結果　商品ごとの加工高率', h: top.salesRank > 1 ? `売上${top.salesRank}位の${top.n}が、加工高率では1位だ` : `${top.n}は、売上も加工高率も1位だ`, unit: '（直近12か月）', pane: tbl,
          points: [`全体の${F.pct(r.total)}を上回る商品は${cnt(S.filter(x => x.rate >= r.total))}`, `${bot.n}は、売上の${F.pct(1 - bot.rate)}が外への支払いに出ていく`, '↑は売上の順位より率の順位が高い商品'],
          note: '※加工高率＝加工高÷売上' },
        { kind: 'body', label: '結果　加工高率の比較', h: `${top.n}と${bot.n}の加工高率は、${Math.round(diff * 100)}ポイント違う`, badge: D.badge('1位', F.pct(top.rate)),
          pane: `<div style="margin-top:70px">${D.hbars(S.map((x, i) => ({ n: x.n, v: x.rate, label: F.pct(x.rate), c: i < 2 ? 'var(--c1)' : i >= S.length - 2 ? 'var(--c4)' : 'var(--c3)' })), { head: '加工高率（%）', max: 1 })}</div>`,
          points: ['濃紺：加工高率の上位2つ', '桃：下位2つ', '棒の長さは100%を全幅として描いた'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注と発注をつなぎ、売上のうち手元に残る割合を出す', boxes: D.srcBoxes(['受注', '発注'], '受注番号でつなぐ', '→ 加工高÷売上'), text: flowAddText(r, '加工高率は、商品ごとに足した加工高を、足した売上で割っています。'), ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: `同じ売上の1万円でも、手元に残る額は商品で変わる`, items: pick2(r.sTop, r.sBot).map(o => D.orderEq(o)), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `加工高率の高い${top.n}を伸ばす`,
          inside: [`${top.n}を、手元に残る商品として伸ばす`, `${bot.n}は、外注と用紙の中身を洗い直す`, `見積の段階で、加工高率${F.pct(r.total)}を下回らないか確かめる`],
          insideNote: `${bot.n}の加工高率を全体の${F.pct(r.total)}まで上げると、加工高は年に約${F.man(Math.max(0, (r.total - bot.rate) * bot.sales))}増える計算です。`,
          cust: { lead: `${top.n}は、当社の機械と技術で仕上げる部分が大きい商品です。`, quote: '仕上がりの良さで、価格に見合う価値をお届けします', note: '品質と価格の釣り合いを、具体例で示せます。' },
          note: '目的：' + ctx.meta.purpose }]
    };
  };

  // No.25 伸び率
  V[25] = function (r, ctx) {
    const S = r.S, news = r.news, best = r.best, worst = r.worst;
    const g = x => x.isNew ? '新しく開始' : x.growth == null ? '—' : F.pct(x.growth);
    const tbl = D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'add0', label: 'その前の12か月', f: F.man }, { k: 'add', label: '直近12か月', f: F.man }, { k: 'diff', label: '増減', f: v => (v >= 0 ? '+' : '−') + F.man(Math.abs(v)) }, { k: x => x, label: '前年比', f: g, hl: 1 }], S);
    const up = r.biggestUp;
    return {
      summary: [
        news.length ? `新しく始めた商品は${cnt(news)}です。${list(news)}。合わせて加工高${F.man(U_sum(news, x => x.add))}` : `前年になかった商品はない`,
        best ? `前からある商品でいちばん伸びたのは${best.n}。前年比${F.pct(best.growth)}` : '前からある商品の伸びは比べられない',
        worst && worst.growth < 1 ? `いちばん減ったのは${worst.n}。前年比${F.pct(worst.growth)}` : '前年より減った商品はない',
        r.totGrowth ? `会社全体の加工高は、前年比${F.pct(r.totGrowth)}` : '前年の加工高がないため、全体の伸びは比べられない'],
      slides: [
        { kind: 'body', label: '結果　商品ごとの前年比', h: news.length ? `新しく始めた${list(news)}が、加工高を押し上げている` : best ? `${best.n}が、前年比${F.pct(best.growth)}で伸びている` : '前年と比べられる商品がない', unit: `（${r.label}と${r.label0}の比較）`, pane: tbl,
          points: [`前年より伸びた商品は${cnt(r.grown)}、減った商品は${cnt(r.shrunk)}`, up ? `増えた額がいちばん大きいのは${up.n}で、${F.man(Math.max(0, up.diff))}増` : '', worst && worst.growth < 1 ? `${worst.n}は${F.man(Math.abs(worst.diff))}減った。理由を確かめる` : '減った商品はない'].filter(Boolean) },
        { kind: 'body', label: '結果　加工高の前年との比較', h: up ? `増えた額がいちばん大きいのは${up.n}だ` : '加工高の増減', badge: D.badge('全体', r.totGrowth ? F.pct(r.totGrowth) : '—'),
          pane: `<div style="margin-top:70px">${D.pairBars(S.map(x => ({ n: x.n, v1: x.add0 || 1, l1: F.m0(x.add0), v2: x.add || 1, l2: F.m0(x.add), c2: x.isNew || (x.growth || 0) >= 1 ? 'var(--c1)' : 'var(--c4)' })), 'その前の12か月（万円）', '直近12か月（万円）')}</div>`,
          points: ['灰：その前の12か月の加工高', '濃紺：伸びた商品、桃：減った商品', '新しく始めた商品は、前年の棒がない'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '同じ計算を2つの12か月で行い、並べて比べる', boxes: D.srcBoxes(['受注', '発注'], '受注日で12か月に分ける', '→ 商品ごとに前年比'), text: `直近12か月の受注${r.n}件と、その前の12か月の受注${r.n0}件で、それぞれ加工高を出しています。前年比＝直近12か月÷その前の12か月です。`, ref: '3層目_月' },
        { kind: 'eqs', label: '出どころ　受注の例', h: `${(news[0] || best || S[0]).n}の伸びは、1件ずつの受注が増えた結果だ`, items: pick2(r.ex, r.ex0).map(o => D.orderEq(o)), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `伸びている商品に、営業の時間を寄せる`,
          inside: [news.length ? `${news[0].n}の買い手を、同じ業種の会社に広げる` : (best ? `${best.n}の買い手を、同じ業種の会社に広げる` : '伸びている商品を、毎月確かめる'), worst && worst.growth < 1 ? `${worst.n}が減った理由を、主な顧客に聞く` : '減り始めた商品がないか、毎月確かめる', '月次の判断会議で、前年比を毎月確かめる'],
          insideNote: r.totGrowth ? `会社全体の加工高は、前年より${F.man(Math.abs(r.tot - r.tot0))}${r.tot >= r.tot0 ? '増えました' : '減りました'}。` : '',
          cust: { lead: `${(news[0] || best || S[0]).n}は、いま注文が増えている商品です。`, quote: '多くのお客様に選ばれ、注文が増えています', note: '伸びている事実を、提案の後押しに使えます。' },
          note: '目的：' + ctx.meta.purpose }]
    };
  };

  // No.31 再注文の間隔
  V[31] = function (r, ctx) {
    const S = r.S, sh = r.shortest, lo = r.longest;
    if (!sh) return { summary: ['同じ顧客が同じ商品を2回頼んだ例がない', 'この期間は、間隔を計算できない', '受注がたまったら、計算し直す', '計算の仕組みはそのまま使える'], slides: [] };
    const tbl = D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'cnt', label: '再注文の回数', f: v => v + '回' }, { k: 'custs', label: '顧客数', f: v => v + '社' }, { k: 'mean', label: '平均の間隔', f: F.day, hl: 1 }, { k: 'median', label: '真ん中の値', f: F.day }], S);
    return {
      summary: [
        `同じ顧客が同じ商品を次に頼むまで、全体の平均は${F.day(r.overall)}`,
        `いちばん間隔が短いのは${sh.n}で、平均${F.day(sh.mean)}`,
        `いちばん長いのは${lo.n}で、平均${F.day(lo.mean)}`,
        `再注文の時期は、商品ごとにおよそ見当がつく`],
      slides: [
        { kind: 'body', label: '結果　商品ごとの再注文の間隔', h: `${sh.n}は、平均${F.day(sh.mean)}ごとに再注文がある`, unit: '（直近12か月に再注文があったもの）', pane: tbl,
          points: [`再注文は全部で${r.n}回あった`, '平均は長く空いた例に引っぱられる。真ん中の値も並べた', r.noRepeat.length ? `再注文のなかった商品は${cnt(r.noRepeat)}です。${list(r.noRepeat)}` : 'どの商品にも再注文があった'] },
        { kind: 'body', label: '結果　平均の間隔の比較', h: `${lo.n}の再注文は、${sh.n}より平均${F.day(lo.mean - sh.mean)}遅い`, badge: D.badge('最短', F.day(sh.mean)),
          pane: `<div style="margin-top:70px">${D.hbars(S.map((x, i) => ({ n: x.n, v: x.mean, label: F.day(x.mean), c: i < 2 ? 'var(--c1)' : 'var(--c3)' })), { head: '平均の間隔（日）' })}</div>`,
          points: ['短い順に並べた', '濃紺：間隔の短い上位2つ', '間隔が短い商品ほど、連絡の回数を増やせる'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '同じ顧客・同じ商品の受注日を並べ、差を取る', boxes: D.srcBoxes(['受注'], '顧客と商品で並べる', '→ 前回の受注日との差'), text: `MISの受注だけで出せます。直近12か月に入った再注文${r.n}回について、前回の受注日からの日数を出しています。その日数を、商品ごとに平均しています。`, ref: '1層目_受注' },
        { kind: 'eqs', label: '出どころ　1組の計算', h: `前回の受注日との差を数えるだけで、次の注文の時期が分かる`, items: [r.ex, r.ex2].filter(Boolean).map(g => ({ title: `${g.cust}　${g.cat}`, sub: `${g.a.no} → ${g.b.no}`, lines: [`前回の受注日 ${F.date(g.a.date)}`, `今回の受注日 ${F.date(g.b.date)}`, `差 ＝ <b style="color:var(--badge)">${g.d}日</b>`] })), ref: '1層目_受注' },
        { kind: 'act', label: '次の一手', h: '再注文の時期の少し前に、こちらから連絡する',
          inside: [`${sh.n}の顧客には、${Math.max(7, Math.round(sh.mean - 14))}日目ごろに連絡する`, `${lo.n}の顧客には、前回から${Math.round(lo.mean - 21 > 0 ? lo.mean - 21 : lo.mean)}日目ごろに案内を送る`, '前回の受注日から一覧を作り、営業が毎週見る'],
          insideNote: `商品ごとの平均の間隔から、2〜3週間前を連絡の目安にしています。`,
          cust: { lead: `前回のご注文から、そろそろ次の時期です。`, quote: '前回と同じ内容で、すぐにお見積もりできます', note: '先回りの連絡で、他社に流れるのを防げます。' },
          note: '目的：' + ctx.meta.purpose }]
    };
  };

  // No.37 見積の時間と実際の時間
  V[37] = function (r, ctx) {
    const S = r.S, top = r.top, bot = r.bot, ov = r.overList;
    const tbl = D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'cnt', label: '件数', f: v => v + '件' }, { k: 'est', label: '見積の時間', f: F.h }, { k: 'act', label: '実際の時間', f: F.h }, { k: 'ratio', label: '実際÷見積', f: F.x, hl: 1 }, { k: 'overShare', label: '見積を超えた件数の割合', f: F.pct }], S);
    const lost = U_sum(S, x => x.lostYen);
    return {
      summary: [
        `実際の時間が見積よりいちばん長いのは${top.n}で、見積の${F.x(top.ratio)}`,
        ov.length ? `見積より1割以上長くかかる商品は${cnt(ov)}です。${list(ov)}` : '見積より1割以上長くかかる商品はない',
        `全体では、実際の時間は見積の${F.x(r.ratio)}`,
        `見積を超えた時間を1時間あたり加工高で金額にすると、年に約${F.man(lost)}`],
      slides: [
        { kind: 'body', label: '結果　見積の時間と実際の時間', h: top.ratio >= 1.05 ? `${top.n}は、見積より${F.pct(top.ratio - 1)}長くかかっている` : '見積の時間と実際の時間は、どの商品も大きくずれていない', unit: '（直近12か月）', pane: tbl,
          points: [`${top.n}は、${F.pct(top.overShare)}の受注で見積の時間を超えた`, `${bot.n}は見積の${F.x(bot.ratio)}で、見込みどおり`, '見積の時間は、MISの見積に入れた見込みの時間'] },
        { kind: 'body', label: '結果　実際÷見積の比較', h: `${top.n}の見積の基準時間が、実際より短い`, badge: D.badge('最大', F.x(top.ratio)),
          pane: `<div style="margin-top:70px">${D.hbars(S.map(x => ({ n: x.n, v: x.ratio, label: F.x(x.ratio), c: x.ratio >= 1.1 ? 'var(--c4)' : x.ratio >= 1.02 ? 'var(--c3)' : 'var(--c1)' })), { head: '実際の時間÷見積の時間（倍）' })}</div>`,
          points: ['桃：1.1倍以上', '薄紫：1.02〜1.1倍', '濃紺：見込みどおり'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積の見込みの時間と、タイマーの実際の時間を受注番号でつなぐ', boxes: D.srcBoxes(['見積', 'タイマー'], '受注番号でつなぐ', '→ 実際の時間÷見積の時間'), text: `受注になった見積${r.n}件について、見積に入れた時間と、タイマーで測った段取り＋加工の時間を比べています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: `${top.n}の1件では、見積より${F.hm(Math.max(0, r.ex.min - r.ex.estMin))}長くかかった`, items: [{ title: `${r.ex.no}　${r.ex.cat}`, sub: `${r.ex.cust}／${r.ex.machine}`, lines: [`見積の時間 ${F.hm(r.ex.estMin)}（${r.ex.quote}）`, `実際：段取り ${F.hm(r.ex.su)} ＋ 加工 ${F.hm(r.ex.run)} ＝ ${F.hm(r.ex.min)}`, `実際 ÷ 見積 ＝ <b style="color:var(--badge)">${F.x(r.ex.min / r.ex.estMin)}</b>`] }, { title: `${top.n}の合計`, sub: `${top.cnt}件`, lines: [`見積 ${F.h(top.est)} → 実際 ${F.h(top.act)}`, `超えた時間 ${F.h(Math.max(0, top.over))}`, `× 1時間あたり加工高 ${F.man1(top.perH)} ＝ <b>${F.man(top.lostYen)}</b>`] }], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${top.n}の見積の基準時間を直す`,
          inside: [`${top.n}の基準時間を、実績に合わせて${F.x(top.ratio)}にする`, ov.length > 1 ? `${ov[1].n}の基準時間も見直す` : '他の商品は、半年ごとに実績と比べる', '見積の担当者に、商品ごとのずれを毎月知らせる'],
          insideNote: `${top.n}だけで、見積より${F.h(Math.max(0, top.over))}多く機械を使いました。`,
          cust: { lead: '実績に基づいた見積で、無理のない納期をお約束します。', quote: '納期と価格の根拠を、実績でお示しできます', note: '赤字の受注を防ぎ、納期遅れも減らせます。' },
          note: '目的：' + ctx.meta.purpose }]
    };
  };

  // No.43 1件あたり加工高の揺れ
  V[43] = function (r, ctx) {
    const S = r.S, top = r.top, bot = r.bot;
    const tbl = D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'cnt', label: '件数', f: v => v + '件' }, { k: 'min', label: '最小', f: F.man1 }, { k: 'mean', label: '平均', f: F.man1 }, { k: 'max', label: '最大', f: F.man1 }, { k: 'cv', label: '揺れ（標準偏差÷平均）', f: v => F.n1(v), hl: 1 }, { k: 'unitCv', label: '1個あたりの揺れ', f: v => F.n1(v) }], S);
    const unitTop = [...S].sort((a, b) => b.unitCv - a.unitCv)[0];
    return {
      summary: [
        `1件あたり加工高がいちばん揺れるのは${top.n}`,
        `${top.n}の1件あたり加工高は、${F.man1(top.min)}から${F.man1(top.max)}まで開く`,
        `いちばん安定しているのは${bot.n}`,
        `数量をそろえた1個あたりで見ると、揺れが最も大きいのは${unitTop.n}`],
      slides: [
        { kind: 'body', label: '結果　商品ごとの1件あたり加工高の揺れ', h: `${top.n}は、1件あたり加工高の揺れがいちばん大きい`, unit: '（直近12か月、金額は1件あたり）', pane: tbl,
          points: ['揺れ＝標準偏差÷平均。1.0なら、平均と同じくらい上下する', '1件の揺れの多くは、数量の違いから来る', `1個あたりの揺れが大きい商品は、値付けがそろっていない`] },
        { kind: 'body', label: '結果　1件あたり加工高の幅', h: `${top.n}の1件あたり加工高は、最小と最大で${top.spread ? F.n1(top.spread) + '倍' : '大きく'}違う`, badge: D.badge('最大の揺れ', F.n1(top.cv)),
          pane: `<div style="margin-top:70px">${D.hbars(S.map((x, i) => ({ n: x.n, v: x.cv, label: `${F.n1(x.cv)}（1個あたり ${F.n1(x.unitCv)}）`, c: i < 2 ? 'var(--c4)' : 'var(--c3)' })), { head: '1件あたり加工高の揺れ' })}</div>`,
          points: ['桃：揺れの大きい上位2つ', 'かっこ内は、数量で割った1個あたりの揺れ', '1個あたりでも揺れる商品は、仕様か値付けを調べる'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '1件ごとの加工高を出し、商品ごとに散らばりを測る', boxes: D.srcBoxes(['受注', '発注'], '受注番号でつなぐ', '→ 1件ごとの加工高の散らばり'), text: `直近12か月の受注${r.n}件で、1件ごとの加工高を出しています。商品ごとに、その平均と標準偏差を計算しています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　いちばん小さい受注と大きい受注', h: `${top.n}の小さい受注と大きい受注を並べる`, items: [top.minO, top.maxO].map(o => D.orderEq(o, [`数量 ${F.num0(o.q)}個 → 1個あたり加工高 ${F.yen(o.add / o.q)}`])), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${unitTop.n}の値付けを、1個あたりでそろえる`,
          inside: [`${unitTop.n}の1個あたり加工高の差の理由を調べる`, `数量の帯ごとに、${unitTop.n}の標準の価格を決める`, `${top.n}の小さい受注は、最低の受注額を決める`],
          insideNote: `${unitTop.n}の1個あたりの揺れは${F.n1(unitTop.unitCv)}です。`,
          cust: { lead: '数量ごとの価格の目安を、あらかじめお示しします。', quote: 'この数量なら、この価格でお受けできます', note: '価格がそろうと、お客様も予算を立てやすくなります。' },
          note: '目的：' + ctx.meta.purpose }]
    };
  };

  // No.49 掛け合わせ
  V[49] = function (r, ctx) {
    const S = r.S, best = r.best;
    const tbl = D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'add', label: '加工高', f: F.man }, { k: 'addRank', label: '加工高の順位', f: v => v + '位' }, { k: 'perH', label: '1時間あたり加工高', f: F.man1 }, { k: 'perHRank', label: '1時間の順位', f: v => v + '位' }, { k: 'score', label: '順位の合計', f: v => v, hl: 1 }, { k: 'zone', label: '区分', f: v => v }], S);
    const zc = { '主力': '#243b7a', '伸ばしどころ': '#6f62a8', '量で稼ぐ': '#a39bcc', '見直し': '#e2579b' };
    return {
      summary: [
        `加工高と1時間あたり加工高の両方が高いのは${best.n}`,
        r.main.length ? `「主力」は${cnt(r.main)}です。${list(r.main)}` : '両方が平均を上回る商品はない',
        r.vol.length ? `量は大きいが時間あたりの低い商品は${cnt(r.vol)}です。${list(r.vol)}` : '量だけで稼いでいる商品はない',
        r.weak.length ? `両方とも平均を下回る商品は${cnt(r.weak)}です。${list(r.weak)}` : '両方とも平均を下回る商品はない'],
      slides: [
        { kind: 'body', label: '結果　2つの順位の掛け合わせ', h: `${best.n}は、加工高も1時間あたりも上位だ`, unit: '（直近12か月）', pane: tbl,
          points: ['順位の合計が小さいほど、両方で強い', `平均の線：加工高は1商品あたり${F.man(r.mAdd)}、1時間あたりは${F.man1(r.mPerH)}`, '区分は、この2つの平均より上か下かで分けた'] },
        { kind: 'body', label: '結果　加工高と1時間あたり加工高', h: r.main.length ? (r.main.length > 1 ? `右上の「主力」は${r.main.length}つだ。${list(r.main)}` : `右上の「主力」は、${list(r.main)}だ`) : '右上に入る商品はない', badge: D.badge('主力', r.main.length + '分類'),
          pane: `<div style="margin-top:70px">${D.scatter(S.map(x => ({ x: x.add / 1e4, y: x.perH / 1e4, n: x.n, label: x.n.replace(/・.*/, ''), c: zc[x.zone], r: 7 })), { xl: '加工高（万円）', yl: '1時間あたり加工高（万円）', mx: r.mAdd / 1e4, my: r.mPerH / 1e4, xf: v => Math.round(v).toLocaleString(), yf: v => v.toFixed(1) })}</div>`,
          points: ['右上：主力（濃紺）', '左上：伸ばしどころ（紫）、右下：量で稼ぐ（薄紫）', '左下：見直し（桃）'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注・発注・タイマーをつなぎ、2つの数字を同時に出す', boxes: D.srcBoxes(['受注', '発注', 'タイマー'], '受注番号でつなぐ', '→ 加工高と機械の時間'), text: `直近12か月の受注${r.n}件で、加工高と機械の時間を出しています。その2つを、商品ごとに足しています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: `${best.n}の1件は、1時間で${F.man1(r.ex.perH)}を稼ぐ`, items: [D.orderEq(r.ex), { title: `${best.n}の合計`, sub: `受注${best.cnt}件`, lines: [`加工高 ${F.man(best.add)}（${best.addRank}位）`, `機械の時間 ${F.h(best.min)}`, `1時間あたり ${F.man1(best.perH)}（${best.perHRank}位）`, `順位の合計 ＝ <b style="color:var(--badge)">${best.score}</b>`] }], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: r.main.length ? `「主力」の${cnt(r.main)}を、会社の看板にする` : `${best.n}を、会社の看板に育てる`,
          inside: [r.main.length ? (r.main.length > 1 ? `「主力」と決める商品は${r.main.length}つです。${list(r.main)}` : `${list(r.main)}を「主力」と決める`) : `${best.n}を「主力」の候補と決める`, r.grow.length ? `${r.grow[0].n}は、受注を増やして主力に育てる` : '時間あたりの高い商品の受注を増やす', r.weak.length ? `${r.weak[0].n}は、値付けか受け方を見直す` : '平均を下回る商品が出たら、値付けを見直す'],
          cust: { lead: `${best.n}は、当社がいちばん効率よく作れる商品です。`, quote: 'この商品なら、品質と納期を約束できます', note: '効率よく作れる分、急ぎの注文にも応えやすくなります。' },
          note: '目的：' + ctx.meta.purpose }]
    };
  };

  // No.55 ネット販売と本体の受注
  V[55] = function (r, ctx) {
    const S = r.S, top = r.top, it = r.items[0];
    if (!top) return { summary: ['この期間のネット販売はない', '本体の受注との突き合わせはできない', 'ネット販売の記録がたまったら計算する', '計算の仕組みはそのまま使える'], slides: [] };
    const tbl = D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'wCnt', label: 'ネットの注文', f: v => v + '件' }, { k: 'wAmt', label: 'ネットの金額', f: F.man1, hl: 1 }, { k: 'wBiz', label: 'うち法人', f: v => v + '件' }, { k: 'oCnt', label: '本体の受注', f: v => v + '件' }, { k: 'oCust', label: '本体の顧客', f: v => v + '社' }], S);
    const strong = S.filter(x => x.ratio != null && x.ratio >= 1);
    return {
      summary: [
        `ネット販売でいちばん売れているのは${top.n}で、${top.wCnt}件・${F.man1(top.wAmt)}`,
        `ネット販売の${r.n}件のうち、${r.indiv}件は個人の購入`,
        `${top.n}は本体の受注でも${top.oCnt}件・${top.oCust}社と取引がある`,
        strong.length ? `ネットの件数が本体を上回る商品は${cnt(strong)}です。${list(strong)}` : 'どの商品も、本体の受注の件数のほうが多い'],
      slides: [
        { kind: 'body', label: '結果　ネット販売と本体の受注', h: `ネットの売れ筋${top.n}は、本体でも${top.oCust}社が買っている`, unit: '（直近12か月）', pane: tbl,
          points: [`ネット販売の合計は${F.man1(r.totWeb)}`, it ? `品目では「${it.n}」が${it.cnt}件で金額の1位` : '', `法人の購入は${U_sum(S, x => x.wBiz)}件。法人への入口になる`].filter(Boolean) },
        { kind: 'body', label: '結果　ネットと本体の件数の比較', h: strong.length ? (strong.length > 1 ? `ネットの件数が本体より多い商品は${strong.length}つだ。${list(strong)}` : `${list(strong)}は、ネットの件数が本体より多い`) : 'どの商品も、本体の受注の件数がネットを上回る', badge: D.badge('ネット1位', top.wCnt + '件'),
          pane: `<div style="margin-top:70px">${D.pairBars(S.map(x => ({ n: x.n, v1: x.oCnt || .01, l1: x.oCnt + '件', v2: x.wCnt || .01, l2: x.wCnt + '件', c2: 'var(--c1)' })), '本体の受注（件）', 'ネット販売（件）')}</div>`,
          points: ['灰：本体（MIS）の受注の件数', '濃紺：ネット販売の注文の件数', 'ネットの件数が多い商品は、個人に人気がある'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'ネット販売の品目を商品分類にそろえ、本体の受注と並べる', boxes: D.srcBoxes(['ネット', '受注'], '商品分類でそろえる', '→ ネットと本体の件数'), text: `ネット販売${r.n}件と、本体の受注${r.nOrd}件を、商品分類ごとに数えています。品目を商品分類に当てはめる表は、データシートにあります。`, ref: '1層目_ネット販売' },
        { kind: 'eqs', label: '出どころ　1件ずつの例', h: `同じ${top.n}が、ネットでは個人に、本体では法人に売れている`, items: [r.exW && { title: `ネット販売　${r.exW.item}`, sub: `${F.date(r.exW.orderDate)}／${r.exW.buyerType}`, lines: [`数量 ${r.exW.qty}個`, `金額 <b>${F.yen(r.exW.amount)}</b>`, `1個あたり ${F.yen(r.exW.amount / r.exW.qty)}`] }, r.exO && D.orderEq(r.exO, [`1個あたり ${F.yen(r.exO.sales / r.exO.q)}`])].filter(Boolean), ref: '1層目_ネット販売' },
        { kind: 'act', label: '次の一手', h: `ネットの実績を根拠に、${top.n}を法人に売り込む`,
          inside: [`${top.n}のネットの評判を、営業の資料に入れる`, `ネットで買った法人${U_sum(S, x => x.wBiz)}件に、名入れの案内を送る`, 'ネットの売れ筋を、月次の判断会議で確かめる'],
          cust: { lead: `${top.n}は、個人のお客様にもネットで選ばれている商品です。`, quote: `ネットで${top.wCnt}件売れた品を、御社の名入れで作れます`, note: '個人に売れた実績が、法人への提案の根拠になります。' },
          note: '目的：' + ctx.meta.purpose }]
    };
  };

  // No.61 季節の山
  V[61] = function (r, ctx) {
    const S = r.S, top = r.top, m = r.nextM;
    const yrs = r.years;
    const tbl = D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: 'avgMonth', label: '月の平均の加工高', f: F.man }, { k: 'same', label: `${m}月の平均の加工高`, f: F.man }, { k: 'ratio', label: `${m}月÷月の平均`, f: F.x, hl: 1 }, { k: 'cnt', label: `過去の${m}月の件数`, f: v => v + '件' }], S);
    const hi = S.filter(x => x.ratio >= 1.2), lo = S.filter(x => x.ratio < .8);
    const totalR = r.totalAvg ? r.totalSame / r.totalAvg : 0;
    const peak = [...r.byMonth].sort((a, b) => b.v - a.v)[0];
    return {
      summary: [
        `来月（${m}月）によく出るのは${top.n}。過去の${m}月は月の平均の${F.x(top.ratio)}`,
        hi.length ? `${m}月に平均の1.2倍を超える商品は${cnt(hi)}です。${list(hi)}` : `${m}月に平均の1.2倍を超える商品はない`,
        `会社全体の${m}月の加工高は、月の平均の${F.x(totalR)}`,
        `1年でいちばん加工高が大きいのは${peak.m}月`],
      slides: [
        { kind: 'body', label: `結果　来月（${m}月）の商品ごとの山`, h: `${m}月は、${top.n}の注文が増える月だ`, unit: `（過去${yrs}年の${m}月と、${r.nMonths}か月の月の平均）`, pane: tbl,
          points: [`データは過去${yrs}年分。3年分たまると見込みの精度が上がる`, lo.length ? `${m}月に少ない商品は${cnt(lo)}です。${list(lo)}` : `${m}月に大きく減る商品はない`, '過去の同じ月の平均を、月の平均で割った'] },
        { kind: 'body', label: '結果　会社全体の月ごとの加工高', h: `会社全体では、${peak.m}月が加工高の山だ`, badge: D.badge(`${m}月の山`, top.n.length > 6 ? F.x(top.ratio) : F.x(top.ratio)),
          pane: `<div style="margin-top:70px">${D.columns(r.byMonth.map(x => ({ n: x.m + '月', v: x.v / 1e4, c: x.m === m ? '#243b7a' : x.m === peak.m ? '#e2579b' : '#a39bcc' })), { yf: v => Math.round(v).toLocaleString(), aria: '月ごとの加工高の平均（万円）' })}</div>`,
          points: ['棒：その月の加工高の平均（万円）', `濃紺：来月の${m}月、桃：いちばん大きい月`, '月の平均はデータのある月で割った'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '過去の同じ月の加工高を、商品ごとに平均する', boxes: D.srcBoxes(['受注', '発注'], '受注日の月で分ける', '→ 同じ月の平均÷月の平均'), text: `${r.firstYm.replace('-', '年')}月から${r.lastYm.replace('-', '年')}月までの受注${r.n}件で計算しています。データは過去${yrs}年分のため、見込みは目安です。`, ref: '3層目_月' },
        { kind: 'eqs', label: '出どころ　計算の例', h: `${top.n}の${m}月の見込みは、過去の${m}月の平均から出す`, items: [r.ex ? D.orderEq(r.ex) : null, { title: `${top.n}の${m}月の山`, sub: `過去${yrs}年`, lines: [`過去の${m}月の加工高の平均 ${F.man(top.same)}`, `月の平均 ${F.man(top.avgMonth)}`, `${F.man(top.same)} ÷ ${F.man(top.avgMonth)} ＝ <b style="color:var(--badge)">${F.x(top.ratio)}</b>`] }].filter(Boolean), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${top.n}の提案を、${m}月の山の前に始める`,
          inside: [`${top.n}の主な顧客に、今月のうちに案内を送る`, `${top.n}の用紙と外注を、早めに手配する`, '山の2か月前に、翌々月の見込みを月次の判断会議で確かめる'],
          cust: { lead: `${m}月は${top.n}のご注文が集まる時期です。`, quote: '早めのご注文で、納期に余裕を持てます', note: '山の前の提案で、注文を早めにいただけます。' },
          note: '目的：' + ctx.meta.purpose }]
    };
  };

  // No.67 推奨
  V[67] = function (r, ctx) {
    const S = r.S, up = r.up, down = r.down;
    const ok = v => v ? '<b class="up">○</b>' : '<span class="dn">×</span>';
    const vt = v => `<span class="tag ${v === '伸ばす' ? 'a' : v === '見直す' ? 'dn' : 'b'}">${v}</span>`;
    const tbl = D.table([{ k: 'n', label: '商品分類', l: 1 }, { k: x => x, label: '加工高率', f: x => `${F.pct(x.rate)} ${ok(x.okRate)}` }, { k: x => x, label: '1時間あたり加工高', f: x => `${F.man1(x.perH)} ${ok(x.okPerH)}` }, { k: x => x, label: '前年比', f: x => `${x.isNew ? '新規' : F.pct(x.growth)} ${ok(x.okGrowth)}` }, { k: 'verdict', label: '判定', f: vt, hl: 1 }], S, { plainHl: 1 });
    const best = up[0] || S[0], worst = down[down.length - 1] || S[S.length - 1];
    return {
      summary: [
        up.length ? `伸ばす商品は${cnt(up)}です。${list(up)}` : '3つの物差しをすべて満たす商品はない',
        down.length ? `値上げか取扱いを見直す商品は${cnt(down)}です。${list(down)}` : '見直しが必要な商品はない',
        `物差しは3つです。加工高率${F.pct(r.tRate)}、1時間あたり${F.man1(r.tPerH)}、前年比${r.tGrowth ? F.pct(r.tGrowth) : '—'}（いずれも会社全体）`,
        `残りの${cnt(r.keep)}は、いまの受け方を続ける`],
      slides: [
        { kind: 'body', label: '結果　3つの物差しによる判定', h: up.length ? `伸ばすのは${list(up)}だ。${down.length ? `見直す商品は${down.length}つある` : 'ほかは今のまま続ける'}` : `${S[0].n}がいちばん有望だ`, unit: '（直近12か月。○は会社全体を上回る）', pane: tbl,
          points: ['○が3つで「伸ばす」、1つ以下で「見直す」、2つで「維持」', '前年がない新しい商品は、前年比を○とした', '物差しの基準は、どれも会社全体の値'] },
        { kind: 'body', label: '結果　商品の位置', h: `${best.n}は、率も時間あたりも会社全体を上回る`, badge: D.badge('伸ばす', up.length + '分類'),
          pane: `<div style="margin-top:70px">${D.scatter(S.map(x => ({ x: x.rate * 100, y: x.perH / 1e4, n: x.n, label: x.n.replace(/・.*/, ''), c: x.verdict === '伸ばす' ? '#243b7a' : x.verdict === '見直す' ? '#e2579b' : '#a39bcc', r: 7 })), { xl: '加工高率（%）', yl: '1時間あたり加工高（万円）', mx: r.tRate * 100, my: r.tPerH / 1e4, x0: 0, yf: v => v.toFixed(1), xf: v => Math.round(v) + '%' })}</div>`,
          points: ['点線：会社全体の加工高率と1時間あたり', '濃紺：伸ばす、薄紫：維持、桃：見直す', '右上ほど、手元に残り時間あたりも稼ぐ'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注・発注・タイマーから3つの物差しを出す', boxes: D.srcBoxes(['受注', '発注', 'タイマー'], '受注番号でつなぐ', '→ 率・時間あたり・前年比'), text: `直近12か月の受注${r.n}件と、${r.label0}の受注を使います。商品ごとに3つの物差しを出して、判定しています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: `${best.n}と${worst.n}の1件を比べる`, items: pick2(r.exUp, r.exDown).map(o => D.orderEq(o)), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: '商品ごとの方針を、この一覧で決める',
          inside: [up.length ? `${list(up)}に、営業の時間と機械の時間を寄せる` : `${S[0].n}に、営業の時間を寄せる`, down.length ? `${down[0].n}は、値上げか最低の受注額を決める` : '見直す商品が出たら、値上げを話し合う', '判定を半年ごとに出し直す'],
          insideNote: down.length ? `見直す商品の加工高は、合わせて${F.man(U_sum(down, x => x.add))}です。` : '',
          cust: { lead: `${best.n}は、当社が自信を持って勧められる商品です。`, quote: 'この商品なら、品質と納期をお約束できます', note: '見直す商品は、仕様の変更とあわせて価格をご相談します。' },
          note: '目的：' + ctx.meta.purpose }]
    };
  };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

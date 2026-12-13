/* 見せ方：切り口「機械・工程」。calc の結果を受け取り、文と図を組み立てる。数字を手で書かない。 */
(function (IW) {
  'use strict';
  const V = IW.view = IW.view || {};
  const F = IW.F, D = IW.deck;
  const P12 = '（直近12か月）';
  const purpose = ctx => '目的：' + ctx.meta.purpose;
  const col = (i, n) => i === 0 ? 'var(--c1)' : i >= n - 1 ? 'var(--c4)' : 'var(--c3)';
  const timerEq = o => [`段取り ${F.hm(o.su)} ＋ 加工 ${F.hm(o.run)} ＝ <b>${F.hm(o.min)}</b>`];
  const md = n => F.md(IW.dates.iso(n));
  const none = (ctx) => ({ kind: 'body', label: '結果', h: '対象の期間に、計算できる記録がない', pane: '<p>記録が集まってから計算します。</p>', points: ['期間を広げると計算できます'] });

  // No.4
  V[4] = function (r, ctx) {
    const { S, top } = r; const second = S[1];
    const top2 = S[0].share + (second ? second.share : 0);
    return {
      summary: [
        `機械の時間は、直近12か月で合計${F.num0(r.totalH)}時間`,
        `いちばん時間を使うのは${top.n}。全体の${F.pct(top.share)}`,
        second ? `上位2台（${top.n}・${second.n}）で${F.pct(top2)}を占める` : `機械は1台だけ`,
        `いちばん少ない${S[S.length - 1].n}は${F.pct(S[S.length - 1].share)}にとどまる`],
      slides: [
        { kind: 'body', label: '結果　機械ごとの稼働時間', h: `機械の時間の${F.pct(top.share)}は、${top.n}に集まっている`, unit: P12,
          pane: D.table([{ k: 'n', label: '機械', l: 1 }, { k: 'process', label: '工程', l: 1 }, { k: 'cnt', label: '受注件数', f: v => v + '件' }, { k: 'min', label: '機械の時間', f: F.h }, { k: 'share', label: '割合', f: F.pct, hl: 1 }, { k: 'add', label: '加工高', f: F.man }], S),
          points: [`${top.n}は${top.cnt}件の受注で${F.h(top.min)}を使う`, second ? `2位は${second.n}で${F.pct(second.share)}` : '比べる機械がない', `${S[S.length - 1].n}は時間に余裕がある`] },
        { kind: 'body', label: '結果　時間の集まり方', h: `上位2台で、機械の時間の${F.pct(top2)}を使う`, badge: D.badge(top.n.slice(0, 5), F.pct(top.share)),
          pane: `<div style="margin-top:70px">${D.hbars(S.map((s, i) => ({ n: s.n, v: s.share, label: F.pct(s.share) + '（' + F.h(s.min) + '）', c: col(i, S.length) })), { head: '機械の時間の割合' })}</div>`,
          points: ['濃紺：いちばん時間を使う機械', '桃：いちばん時間を使わない機械', '時間の多い機械が止まると、全体の納期に響く'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '機械のタイマーの記録を、機械ごとに足す', boxes: D.srcBoxes(['タイマー', '機械台帳', '受注'], '受注番号でつなぐ', '→ 機械ごとの時間と件数'),
          text: `直近12か月の受注${r.n}件の、段取り時間と加工時間を足しています。`, ref: '1層目_タイマー' },
        { kind: 'eqs', label: '出どころ　1件の計算', h: `${top.n}でいちばん長い受注は、${F.hm(r.sample.min)}かかった`,
          items: [{ title: `${r.sample.no}　${r.sample.cat}`, sub: `${r.sample.cust}／${r.sample.machine}`, lines: [...timerEq(r.sample), `この1件で、${top.n}の時間の${F.pct1(r.sample.min / top.min)}を使う`] }], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${top.n}の時間を、稼ぐ仕事に優先して使う`,
          inside: [`${top.n}を止めない段取りを、月初めに組む`, `${S[S.length - 1].n}で受けられる仕事を探す`, '時間の割合を、月次の判断会議で毎月確かめる'],
          cust: { lead: `${S[S.length - 1].n}には空きがあります。`, quote: 'この工程なら、急ぎの仕事も受けられます', note: '空いている工程を、納期の約束に使えます。' }, note: purpose(ctx) }]
    };
  };

  // No.10
  V[10] = function (r, ctx) {
    const { S, A } = r; const top = S[0];
    const names = A.map(s => s.n).join('・');
    return {
      summary: [
        `加工高は、直近12か月で合計${F.man(r.totalAdd)}`,
        `いちばん稼ぐ機械は${top.n}。加工高の${F.pct(top.share)}`,
        `Aの機械は${A.length}台です。加工高の${F.pct(r.aShare)}を生む`,
        `Aの機械が使う時間は、全体の${F.pct(r.aHourShare)}`],
      slides: [
        { kind: 'body', label: '結果　機械ごとの加工高', h: `${A.length}台の機械で、加工高の${F.pct(r.aShare)}を生んでいる`, unit: P12,
          pane: D.table([{ k: 'n', label: '機械', l: 1 }, { k: 'add', label: '加工高', f: F.man }, { k: 'share', label: '割合', f: F.pct, hl: 1 }, { k: 'cum', label: '累計', f: F.pct }, { k: 'cls', label: '区分', f: v => `<span class="tag ${v.toLowerCase()}">${v}</span>` }, { k: s => r.hourShare(s), label: '時間の割合', f: F.pct }], S),
          points: [`Aは${A.length}台です。${names}`, `${top.n}は時間の${F.pct(r.hourShare(top))}で、加工高の${F.pct(top.share)}を生む`, 'A：累計8割まで、B：95%まで、C：残り'] },
        { kind: 'body', label: '結果　大きい順の加工高と累計', h: `いちばん稼ぐ${top.n}が、加工高の${F.pct(top.share)}を生む`, badge: D.badge('Aの割合', F.pct(r.aShare)),
          pane: `<div style="margin-top:70px">${D.pareto(S.map(s => ({ n: s.n, v: s.add })), { aria: '機械ごとの加工高と累計の割合' })}</div>`,
          points: ['棒：機械ごとの加工高', '桃の線：累計の割合', '点線：8割の線'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注ごとの加工高を、使った機械に割り振る', boxes: D.srcBoxes(['受注', '発注', 'タイマー'], '受注番号でつなぐ', '→ 機械ごとの加工高'),
          text: `直近12か月の受注${r.n}件で、加工高を計算しています。受注1件の加工高は、その受注で使った機械に入れています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　1件の計算', h: `${top.n}でいちばん大きい受注は、加工高${F.man(r.sample.add)}`, items: [D.orderEq(r.sample)], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: 'Aの機械を止めない段取りを組む',
          inside: [`${names}の保守を、繁忙の前に済ませる`, 'Aの機械に入る仕事を、月の初めに並べる', 'Cの機械で受ける仕事を探す'],
          cust: { lead: `${top.n}で作る商品は、当社がいちばん稼げる仕事です。`, quote: 'この機械を使う仕事なら、早めにご相談ください', note: '機械の空きに合わせた納期を示せます。' }, note: purpose(ctx) }]
    };
  };

  // No.16
  V[16] = function (r, ctx) {
    const { S, high, low, setupTop } = r;
    return {
      summary: [
        `機械${S.length}台を合わせた稼働率は${F.pct(r.util)}`,
        `いちばん動いているのは${high.n}。稼働率${F.pct(high.util)}`,
        `いちばん空いているのは${low.n}。稼働率${F.pct(low.util)}で、${F.num0(low.free)}時間あいている`,
        `段取りの割合は全体で${F.pct(r.setup)}。いちばん高いのは${setupTop.n}の${F.pct(setupTop.setup)}`],
      slides: [
        { kind: 'body', label: '結果　機械ごとの稼働率', h: `${low.n}の稼働率は${F.pct(low.util)}で、時間が余っている`, unit: P12 + '　稼働できる時間＝機械台帳の1日の時間×稼働日',
          pane: D.table([{ k: 'n', label: '機械', l: 1 }, { k: 'hours', label: '機械の時間', f: v => F.num0(v) + '時間' }, { k: 'cap', label: '稼働できる時間', f: v => F.num0(v) + '時間' }, { k: 'util', label: '稼働率', f: F.pct, hl: 1 }, { k: 'setup', label: '段取りの割合', f: F.pct1 }, { k: 'free', label: '空き', f: v => F.num0(v) + '時間' }], S),
          points: [`${high.n}は稼働率${F.pct(high.util)}`, `${low.n}は${F.num0(low.free)}時間の空きがある`, `段取りの割合がいちばん高いのは${setupTop.n}`] },
        { kind: 'body', label: '結果　動いている時間と空き', h: `${high.n}と${low.n}の稼働率の差は${Math.round((high.util - low.util) * 100)}ポイントだ`, badge: D.badge('空き', F.num0(low.free) + '時間'),
          pane: `<div style="margin-top:70px">${D.stack100(S.map(s => ({ n: s.n, parts: [s.su / 60, Math.max(0, s.hours - s.su / 60), Math.max(0, s.free)] })), ['段取り', '加工', '空き'], { colors: ['var(--c4)', 'var(--c1)', 'var(--g)'], sub: s => '' })}</div>`,
          points: ['桃：段取り', '濃紺：加工', '灰：稼働できるのに使っていない時間'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'タイマーの時間を、機械台帳の稼働できる時間で割る', boxes: D.srcBoxes(['タイマー', '機械台帳'], '機械名でつなぐ', '→ 稼働率と段取りの割合'),
          text: `直近12か月の受注${r.n}件のタイマーの記録と、機械台帳の1日に稼働できる時間を使っています。期間は${r.days}日です。`, ref: '1層目_台帳' },
        { kind: 'eqs', label: '出どころ　計算の例', h: `${low.n}は、稼働できる時間の${F.pct(low.util)}しか使っていない`,
          items: [{ title: `${low.n}の稼働率`, sub: '機械台帳とタイマー', lines: [`稼働できる時間 ${F.num0(low.cap)}時間`, `機械の時間 ${F.num0(low.hours)}時間（受注${low.cnt}件）`, `${F.num0(low.hours)} ÷ ${F.num0(low.cap)} ＝ <b style="color:var(--badge)">${F.pct(low.util)}</b>`] },
            ...(r.sample ? [{ title: `${r.sample.no}　${r.sample.cat}`, sub: `${r.sample.machine}の1件`, lines: [...timerEq(r.sample), `段取りの割合 ${F.hm(r.sample.su)} ÷ ${F.hm(r.sample.min)} ＝ <b>${F.pct(r.sample.su / r.sample.min)}</b>`] }] : [])], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${low.n}の空きを、受ける仕事で埋める`,
          inside: [`${low.n}で作れる商品を、営業の重点にする`, `${high.n}の仕事の一部を、${low.n}に回せるか確かめる`, `${setupTop.n}の段取りの手順を見直す`],
          insideNote: `${low.n}の空きは${F.num0(low.free)}時間です。`,
          cust: { lead: `${low.n}を使う仕事は、すぐに着手できます。`, quote: 'この加工なら、短い納期でお受けできます', note: '空いている機械を、納期の強みに変えられます。' }, note: purpose(ctx) }]
    };
  };

  // No.22
  V[22] = function (r, ctx) {
    const { S, top, bot } = r;
    const ratio = r.ratio.toFixed(1);
    return {
      summary: [
        `機械全体の1時間あたり加工高は${F.man1(r.avgPerH)}`,
        `いちばん稼ぐのは${top.n}。1時間あたり${F.man1(top.perH)}`,
        `いちばん低い${bot.n}は${F.man1(bot.perH)}`,
        `同じ1時間で、${ratio}倍の差がある`],
      slides: [
        { kind: 'body', label: '結果　機械ごとの稼ぐ力', h: `1時間あたりでいちばん稼ぐ機械は、${top.n}だ`, unit: P12,
          pane: D.table([{ k: 'n', label: '機械', l: 1 }, { k: 'add', label: '加工高', f: F.man }, { k: 'hours', label: '機械の時間', f: v => F.num0(v) + '時間' }, { k: 'perH', label: '1時間あたり加工高', f: F.man1, hl: 1 }, { k: 'rate', label: '加工高率', f: F.pct }], S),
          points: [`${top.n}は、全体の平均の${F.x(top.perH / r.avgPerH)}`, `${bot.n}は、平均の${F.x(bot.perH / r.avgPerH)}`, '加工高＝売上−外への支払額'] },
        { kind: 'body', label: '結果　時間あたりの比較', h: `同じ1時間で、${top.n}は${bot.n}の${ratio}倍を稼ぐ`, badge: D.badge('最大差', ratio + '倍'),
          pane: `<div style="margin-top:70px">${D.pairBars(S.map((s, i) => ({ n: s.n, v1: s.hours, l1: F.num0(s.hours), v2: s.perH, l2: F.m1(s.perH), c2: col(i, S.length) })), '機械の時間（時間）', '1時間あたり加工高（万円）')}</div>`,
          points: ['灰：使った時間', '濃紺：いちばん稼ぐ機械', '桃：いちばん低い機械'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '加工高と機械の時間を、受注番号でつなぐ', boxes: D.srcBoxes(['受注', '発注', 'タイマー'], '受注番号でつなぐ', '→ 機械ごとに加工高÷時間'),
          text: `直近12か月の受注${r.n}件で計算し、機械ごとに足しています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: r.sBot ? `${top.n}と${bot.n}の、ふつうの1件を比べる` : `${top.n}のふつうの1件`, items: [D.orderEq(r.sTop), ...(r.sBot ? [D.orderEq(r.sBot)] : [])], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${top.n}の仕事を、優先して受ける`,
          inside: [`${top.n}で作る商品を、営業の重点にする`, `${bot.n}で作る仕事の値付けを見直す`, '機械ごとの順位を、毎月確かめる'],
          cust: { lead: `${top.n}で作る商品は、当社の得意な仕事です。`, quote: 'この加工なら、品質と納期を約束できます', note: '得意な機械の仕事を、自信を持って勧められます。' }, note: purpose(ctx) }]
    };
  };

  // No.28
  V[28] = function (r, ctx) {
    const down = r.g < 1, pctChg = Math.abs(Math.round((r.g - 1) * 100));
    const word = down ? `前年より${pctChg}%減った` : r.g > 1 ? `前年より${pctChg}%増えた` : '前年と同じだった';
    const perWord = r.gPer < 1 ? `${Math.abs(Math.round((r.gPer - 1) * 100))}%短くなった` : r.gPer > 1 ? `${Math.round((r.gPer - 1) * 100)}%長くなった` : '変わらない';
    const S = r.S;
    return {
      summary: [
        `段取りの時間は月平均${F.h(r.monthAvg)}。${word}`,
        `1件あたりの段取りは${Math.round(r.per)}分で、前年より${perWord}`,
        r.best && r.best.gPer < 1 ? `1件あたりがいちばん短くなったのは${r.best.n}` : r.best ? '1件あたりが前年より短くなった機械はない' : '前年と比べられる機械がない',
        `段取りの割合は${F.pct1(r.share0)}から${F.pct1(r.share)}になった`],
      slides: [
        { kind: 'body', label: '結果　機械ごとの段取りの時間', h: `段取りの時間は、${word}`, unit: `（直近12か月と、その前の12か月）`,
          pane: D.table([{ k: 'n', label: '機械', l: 1 }, { k: 'su0', label: '前年の段取り', f: F.h }, { k: 'su', label: '直近の段取り', f: F.h }, { k: 'per0', label: '前年1件あたり', f: v => Math.round(v) + '分' }, { k: 'per', label: '直近1件あたり', f: v => Math.round(v) + '分' }, { k: 'gPer', label: '1件あたりの前年比', f: v => isFinite(v) ? F.pct(v) : '—', hl: 1 }], S),
          points: ['件数が増えれば、合計の時間も長くなる', '1件あたりで見ると、工夫の効き目が分かる', r.worst && r.worst !== r.best ? `${r.worst.n}は1件あたりが前年の${F.pct(r.worst.gPer)}` : '機械ごとの差は小さい'] },
        { kind: 'body', label: '結果　月ごとの段取りの時間', h: r.gPer >= 1 ? `1件あたりの段取りは、前年より${F.pct(r.gPer - 1)}長い` : `1件あたりの段取りは、前年より${F.pct(1 - r.gPer)}短い`, badge: D.badge('前年比', F.pct(r.g)),
          pane: `<div style="margin-top:70px"><div class="legend"><span style="--lc:#a39bcc">直近12か月（棒）</span><span style="--lc:#e2579b">前年の同じ月（線）</span></div>${D.columns(r.months.map(m => ({ n: (+m.ym.slice(5)) + '月', v: m.su / 60 })), { lines: [{ vals: r.months.map(m => m.su0 / 60), color: '#e2579b' }], yf: v => Math.round(v), aria: '月ごとの段取りの時間（時間）' })}</div>`,
          points: ['単位：時間', '棒：直近12か月', '線：前年の同じ月'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'タイマーの段取り時間を、月ごとに足す', boxes: D.srcBoxes(['タイマー', '受注'], '受注番号でつなぐ', '→ 月ごと・機械ごとの段取り時間'),
          text: `直近12か月の受注${r.n}件と、その前の12か月の受注${r.n0}件の段取り時間を比べています。`, ref: '1層目_タイマー' },
        { kind: 'eqs', label: '出どころ　1件の記録', h: r.best ? `${r.best.n}の段取りを、前年と今年の1件で比べる` : '段取りの記録の例',
          items: r.sample.map(o => ({ title: `${o.no}　${o.cat}`, sub: `${o.machine}／${F.date(o.date)}受注`, lines: [...timerEq(o), `段取りの割合 ＝ <b>${F.pct(o.su / o.min)}</b>`] })), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: down ? '段取りの工夫を、ほかの機械にも広げる' : '段取りの時間を減らす手を打つ',
          inside: [r.best ? `${r.best.n}の段取りの手順を書き出す` : '段取りの手順を書き出す', r.worst ? `${r.worst.n}の段取りの手順を見直す` : '段取りの多い仕事を調べる', '1件あたりの段取りを、毎月確かめる'],
          insideNote: `段取りの時間は1年で${F.h(r.su)}です。1割減らすと${F.h(r.su * .1)}が生まれます。`,
          cust: { lead: '段取りが短くなるほど、少ない部数でも早く刷れます。', quote: '少ない部数でも、早くお届けできます', note: '段取りの工夫を、少ない部数の提案に使えます。' }, note: purpose(ctx) }]
    };
  };

  // No.34
  V[34] = function (r, ctx) {
    const { S, all, slow, fast, waitTop } = r; const o = r.sample;
    return {
      summary: [
        `受注から納品まで、全体の平均は${F.day(all.lead)}`,
        `そのうち機械にかかるまでの待ちは${F.day(all.wait)}`,
        `いちばん日数がかかる工程は${slow.n}。平均${F.day(slow.lead)}`,
        `待ちがいちばん長いのは${waitTop.n}。平均${F.day(waitTop.wait)}`],
      slides: [
        { kind: 'body', label: '結果　工程ごとの日数', h: `${slow.n}の仕事は、受注から納品まで平均${F.day(slow.lead)}かかる`, unit: P12 + '　納品済みの受注',
          pane: D.table([{ k: 'n', label: '工程', l: 1 }, { k: 'cnt', label: '件数', f: v => v + '件' }, { k: 'wait', label: '待ち', f: F.day }, { k: 'work', label: '作業', f: F.day }, { k: 'after', label: '作業後〜納品', f: F.day }, { k: 'lead', label: '受注〜納品', f: F.day, hl: 1 }, { k: 'late', label: '納期遅れの割合', f: F.pct }], [...S, all]),
          points: [`${slow.n}と${fast.n}の差は${F.day(slow.lead - fast.lead)}`, `全体の日数のうち、待ちが${F.pct(all.wait / all.lead)}を占める`, '作業後〜納品は、外注と配送の日数'] },
        { kind: 'body', label: '結果　日数の中身', h: `待ちの日数が、全体の${F.pct(all.wait / all.lead)}を占める`, badge: D.badge('待ち', F.day(all.wait)),
          pane: `<div style="margin-top:70px">${D.stack100([...S, all].map(s => ({ n: s.n, parts: [s.wait, s.work, Math.max(0, s.after)], lead: s.lead })), ['待ち', '作業', '作業後〜納品'], { colors: ['var(--c4)', 'var(--c1)', 'var(--c3)'], sub: s => '合計 ' + F.day(s.lead) })}</div>`,
          points: ['桃：機械にかかるまでの待ち', '濃紺：機械での作業', '紫：外注と配送'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注日・作業日・納品日を、受注番号でつなぐ', boxes: D.srcBoxes(['受注', 'タイマー', '発注'], '受注番号でつなぐ', '→ 待ち・作業・納品までの日数'),
          text: `直近12か月の納品済みの受注${r.n}件で計算しています。待ち＝作業を始めた日−受注日です。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　1件の計算', h: o ? `${o.no}は、機械にかかるまで${o.startDay - o.day}日待った` : '1件の計算',
          items: o ? [{ title: `${o.no}　${o.cat}`, sub: `${o.cust}／${o.machine}`, lines: [`受注 ${md(o.day)} → 作業開始 ${md(o.startDay)}：待ち <b>${o.startDay - o.day}日</b>`, `作業開始 ${md(o.startDay)} → 作業終了 ${md(o.endDay)}：作業 <b>${o.endDay - o.startDay + 1}日</b>`, `作業終了 ${md(o.endDay)} → 納品 ${md(o.delivDay)}`, `受注から納品まで <b style="color:var(--badge)">${o.leadDays}日</b>（納期 ${md(o.dueDay)}）`] }] : [], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${waitTop.n}の待ちを減らして、納期を短くする`,
          inside: [`${waitTop.n}に入る仕事の順番を、毎朝決める`, '外注の手配を、作業の終わる前に済ませる', '受注から納品までの日数を、毎月確かめる'],
          insideNote: `全体の待ちは平均${F.day(all.wait)}です。1日減らすと、納期を1日早く約束できます。`,
          cust: { lead: `${fast.n}の仕事は、平均${F.day(fast.lead)}で納めています。`, quote: '受注から納品まで、この日数でお約束できます', note: '実績の日数を、納期の約束の根拠にできます。' }, note: purpose(ctx) }]
    };
  };

  // No.40
  V[40] = function (r, ctx) {
    const { S, worst, best } = r; const o = r.sample;
    return {
      summary: [
        `実際の時間は、見積の基準時間の${F.x(r.all)}`,
        `いちばんずれているのは${worst.n}。基準の${F.x(worst.ratio)}`,
        `${worst.n}は、受注の${F.pct(worst.overShare)}で基準を2割超えた`,
        `いちばん基準に近いのは${best.n}。基準の${F.x(best.ratio)}`],
      slides: [
        { kind: 'body', label: '結果　機械ごとの基準時間と実際', h: worst.ratio > 1.05 ? `${worst.n}の仕事は、基準時間の${F.x(worst.ratio)}かかっている` : '実際の時間は、どの機械も基準時間に近い', unit: P12,
          pane: D.table([{ k: 'n', label: '機械', l: 1 }, { k: 'process', label: '工程', l: 1 }, { k: 'est', label: '基準時間', f: F.h }, { k: 'act', label: '実際の時間', f: F.h }, { k: 'ratio', label: '実際÷基準', f: F.x, hl: 1 }, { k: 'overShare', label: '2割超えの割合', f: F.pct }], S),
          points: [`${worst.n}は、基準より${F.h(Math.max(0, worst.act - worst.est))}多くかかった`, `${best.n}は基準の${F.x(best.ratio)}`, '基準時間＝見積に入れた見込みの時間'] },
        { kind: 'body', label: '結果　ずれの大きさ', h: `基準と実際のずれは、${worst.n}がいちばん大きい`, badge: D.badge('最大', F.x(worst.ratio)),
          pane: `<div style="margin-top:70px">${D.hbars(S.map((s, i) => ({ n: s.n, v: s.ratio, label: F.x(s.ratio), c: s.ratio > 1.2 ? 'var(--c4)' : s.ratio > 1.05 ? 'var(--c3)' : 'var(--c1)' })), { head: '実際の時間÷基準時間（1.0倍で基準どおり）' })}</div>`,
          points: ['桃：基準の1.2倍を超える', '紫：1.05〜1.2倍', '濃紺：ほぼ基準どおり'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積の見込みの時間と、タイマーの実際の時間を比べる', boxes: D.srcBoxes(['見積', 'タイマー'], '受注番号でつなぐ', '→ 機械ごとに実際÷基準'),
          text: `直近12か月の受注のうち、見積の見込みの時間がある${r.n}件で計算しています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　1件の計算', h: o ? `${o.no}は、基準の${F.x(o.min / o.estMin)}かかった` : '1件の計算',
          items: o ? [{ title: `${o.no}　${o.cat}`, sub: `${o.cust}／${o.machine}／見積 ${o.quote}`, lines: [`見積の基準時間 ${F.hm(o.estMin)}`, `実際の時間：${timerEq(o)[0]}`, `${o.min}分 ÷ ${o.estMin}分 ＝ <b style="color:var(--badge)">${F.x(o.min / o.estMin)}</b>`, `超えた時間を1時間あたり加工高で直すと、約${F.man1(Math.max(0, o.min - o.estMin) / 60 * o.perH)}`] }] : [], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${worst.n}の基準時間を直す`,
          inside: [`${worst.n}の基準時間を、実際の${F.x(worst.ratio)}に合わせる`, '直した基準で、見積の値付けを見直す', '基準と実際のずれを、毎月確かめる'],
          insideNote: worst.lostAdd > 0 ? `${worst.n}で基準を超えた時間は、1時間あたり加工高で直すと年に約${F.man(worst.lostAdd)}です。` : '',
          cust: { lead: '正しい基準時間で見積ると、納期の約束も確かになります。', quote: '実績にもとづく納期で、お約束します', note: '見積の根拠を、数字で示せます。' }, note: purpose(ctx) }]
    };
  };

  // No.46
  V[46] = function (r, ctx) {
    const { S, top, stable } = r;
    if (!top) return { summary: ['比べられる組が足りない', '記録が増えてから計算する', '段取り時間は機械のタイマーから取る', '個人の評価には使わない'], slides: [none(), none(), none(), none(), none()] };
    const rows = S.slice(0, 10);
    return {
      summary: [
        `段取り時間の揺れがいちばん大きいのは${top.n}`,
        `${top.n}の段取りは、${top.min}分から${top.max}分まで揺れる`,
        `いちばん安定しているのは${stable.n}`,
        `長い段取りを平均までそろえると、年に${F.h(r.saved)}が生まれる`],
      slides: [
        { kind: 'body', label: '結果　機械×商品ごとの段取りの揺れ', h: `${top.n}の段取りは、${top.min}分から${top.max}分まで揺れる`, unit: `${P12}　受注${r.thr}件以上の組　揺れ＝標準偏差÷平均`,
          pane: D.table([{ k: 'n', label: '機械×商品', l: 1 }, { k: 'cnt', label: '件数', f: v => v + '件' }, { k: 'mean', label: '平均', f: v => Math.round(v) + '分' }, { k: 'min', label: '最短', f: v => v + '分' }, { k: 'max', label: '最長', f: v => v + '分' }, { k: 'cv', label: '揺れ', f: F.pct, hl: 1 }], rows),
          points: [`揺れが大きい組ほど、早い手順と遅い手順がある`, `${stable.n}は揺れ${F.pct(stable.cv)}で安定している`, '<b>この数字は個人の評価には使わない</b>'] },
        { kind: 'body', label: '結果　揺れの大きさ', h: `同じ仕事でも、段取りに${top.max - top.min}分の差が出る`, badge: D.badge('揺れ最大', F.pct(top.cv)),
          pane: `<div style="margin-top:70px">${D.hbars(rows.map((s, i) => ({ n: s.n, v: s.cv, label: `${F.pct(s.cv)}（${s.min}〜${s.max}分）`, c: col(i, rows.length) })), { head: '段取り時間の揺れ（標準偏差÷平均）' })}</div>`,
          points: ['濃紺：揺れがいちばん大きい組', '桃：いちばん安定している組', '<b>個人の評価には使わない</b>'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'タイマーの段取り時間を、機械と商品の組で並べる', boxes: D.srcBoxes(['タイマー', '受注'], '受注番号でつなぐ', '→ 機械×商品ごとの揺れ'),
          text: `直近12か月の受注${r.n}件の段取り時間を使っています。受注が${r.thr}件以上ある組だけを比べています。`, ref: '1層目_タイマー', note: '※個人の評価には使いません。早い手順を手順書にするための数字です' },
        { kind: 'eqs', label: '出どころ　同じ組の2件', h: `${top.n}の最短と最長の差は${top.max - top.min}分`,
          items: [top.fast, top.slow].map((o, i) => ({ title: `${o.no}　${i ? '最長' : '最短'}`, sub: `${o.machine}／${o.cat}／${F.date(o.date)}`, lines: [`段取り <b>${F.hm(o.su)}</b>`, `組の平均 ${Math.round(top.mean)}分との差 ${o.su - Math.round(top.mean) >= 0 ? '+' : '−'}${Math.abs(o.su - Math.round(top.mean))}分`] })), ref: '2層目_受注ごと', note: '※個人の評価には使いません' },
        { kind: 'act', label: '次の一手', h: '早い段取りの手順を、手順書にする',
          inside: [`${top.n}の最短の段取りの手順を書き出す`, '書き出した手順を、全員で使う', '揺れの大きさを、半年後にもう一度確かめる'],
          insideNote: '個人の評価には使いません。手順をそろえるための数字です。',
          cust: { lead: '段取りがそろうと、仕上がりの時刻を正確に言えます。', quote: '仕上がりの時間を、正確にお伝えします', note: '手順のそろった工場であることを示せます。' }, note: purpose(ctx) }]
    };
  };

  // No.52
  V[52] = function (r, ctx) {
    const { top, bot, gap } = r;
    const short = s => s.replace('タイベック', 'T').replace('・パンフレット', '').replace('・パッケージ', '').replace('・特色ポスター', 'ポスター');
    const mShort = s => s.replace('菊全判', '').replace('四六全判', '').replace('・加工ライン', '');
    return {
      summary: [
        `いちばん稼ぐ組み合わせは、${top.n}`,
        `その組は1時間あたり${F.man1(top.perH)}を稼ぐ`,
        gap ? `${gap.cat}は、${gap.best.machine}で作ると${gap.worst.machine}の${F.x(gap.ratio)}を稼ぐ` : '同じ商品を2台以上で作った例は少ない',
        `いちばん低い組は${bot.n}で、${F.man1(bot.perH)}`],
      slides: [
        { kind: 'body', label: '結果　商品×機械の稼ぐ力', h: `${top.cat}を${top.machine}で作ると、1時間あたり${F.man1(top.perH)}を稼ぐ`, unit: P12 + '　升目は1時間あたり加工高（万円）',
          pane: D.heat(r.cats.map(short), r.machs.map(mShort), (i, j) => { const c = r.cell(r.cats[i], r.machs[j]); return c ? c.perH : null }, v => F.m1(v)),
          points: ['濃い升ほど、1時間あたりで稼ぐ', '—は、その機械で作った受注がない組', gap ? `${gap.cat}は機械で${F.x(gap.ratio)}の差` : '同じ商品の機械の差は小さい'] },
        { kind: 'body', label: '結果　稼ぐ組み合わせの順位', h: gap ? `同じ${gap.cat}でも、機械によって${F.x(gap.ratio)}の差が出る` : `${top.n}が、いちばん稼ぐ`, badge: D.badge('最上位', F.m1(top.perH) + '万'),
          pane: `<div style="margin-top:70px">${D.hbars(r.S.slice(0, 10).map((s, i) => ({ n: short(s.cat) + '×' + mShort(s.machine), v: s.perH, label: F.m1(s.perH) + '（' + s.cnt + '件）', c: i < 2 ? 'var(--c1)' : 'var(--c3)' })), { head: '1時間あたり加工高（万円）上位10組' })}</div>`,
          points: ['濃紺：上位2組', '括弧の中は受注件数', '件数の少ない組は、揺れやすい'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '商品分類と機械の組ごとに、加工高と時間を足す', boxes: D.srcBoxes(['受注', '発注', 'タイマー'], '受注番号でつなぐ', '→ 商品×機械の升目'),
          text: `直近12か月の受注${r.n}件で計算しています。升目の数は${r.cells.length}です。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: gap ? `${gap.cat}を、${gap.best.machine}と${gap.worst.machine}の1件で比べる` : '受注1件の計算', items: r.sample.map(o => D.orderEq(o)), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: '稼ぐ組み合わせで作る段取りにする',
          inside: [gap ? `${gap.cat}は、${gap.best.machine}で作るのを基本にする` : `${top.cat}は${top.machine}で作る`, `${top.cat}を、営業の重点にする`, `${bot.cat}を${bot.machine}で作る理由を確かめる`],
          cust: { lead: `${top.cat}は、当社の${top.machine}で効率よく作れます。`, quote: 'この商品なら、品質と価格の両方でお応えできます', note: '得意な組み合わせの商品を勧められます。' }, note: purpose(ctx) }]
    };
  };

  // No.58
  V[58] = function (r, ctx) {
    const { byCust, byCat } = r; const c1 = byCust[0], k1 = byCat[0], o = r.sample;
    if (!c1) return { summary: ['残業の記録がない', 'タイマーの時刻から残業を出す', '記録が集まってから計算する', '受注番号で顧客と商品につなぐ'], slides: [none(), none(), none(), none(), none()] };
    return {
      summary: [
        `残業の時間は、直近12か月で${F.h(r.ot)}`,
        `残業の${F.pct(r.rushShare)}は、特急の受注から生まれている`,
        `いちばん残業を生む顧客は${c1.n}。残業の${F.pct(c1.share)}`,
        `上位3社で、残業の${F.pct(r.top3Share)}を占める`],
      slides: [
        { kind: 'body', label: '結果　顧客ごとの残業の時間', h: `残業の${F.pct(c1.share)}は、${c1.n}の仕事から生まれている`, unit: P12,
          pane: D.table([{ k: 'n', label: '顧客', l: 1 }, { k: 'cnt', label: '残業のあった受注', f: v => v + '件' }, { k: 'rush', label: 'うち特急', f: v => v + '件' }, { k: 'ot', label: '残業の時間', f: F.h }, { k: 'share', label: '割合', f: F.pct, hl: 1 }, { k: 'perH', label: '1時間あたり加工高', f: F.man1 }], byCust.slice(0, 8)),
          points: [`${c1.n}の受注は全体の${F.pct(r.custShareOfOrders(c1.n))}だが、残業の${F.pct(c1.share)}を生む`, `残業のあった受注は${r.nOt}件`, '特急＝納期まで6日以内の受注'] },
        { kind: 'body', label: '結果　商品ごとの残業の時間', h: `商品では、${k1.n}が残業の${F.pct(k1.share)}を生む`, badge: D.badge('特急から', F.pct(r.rushShare)),
          pane: `<div style="margin-top:70px">${D.hbars(byCat.map((s, i) => ({ n: s.n, v: s.ot / 60, label: F.h(s.ot) + '（' + F.pct(s.share) + '）', c: col(i, byCat.length) })), { head: '残業の時間' })}</div>`,
          points: ['濃紺：残業がいちばん多い商品', `特急の受注から、残業の${F.pct(r.rushShare)}が生まれる`, '残業代は、加工高を削る'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'タイマーの残業の時間を、受注番号で顧客と商品につなぐ', boxes: D.srcBoxes(['タイマー', '受注', '顧客台帳'], '受注番号でつなぐ', '→ 顧客・商品ごとの残業'),
          text: `直近12か月の受注${r.n}件のタイマーの記録から、定時の後の作業時間を取り出しています。`, ref: '1層目_タイマー' },
        { kind: 'eqs', label: '出どころ　1件の記録', h: `${o.no}は、${F.hm(o.overtime)}の残業を生んだ`,
          items: [{ title: `${o.no}　${o.cat}`, sub: `${o.cust}／${o.machine}${o.rush ? '／特急' : ''}`, lines: [`受注 ${md(o.day)}、納期 ${md(o.dueDay)}（${o.dueDay - o.day}日後）`, ...timerEq(o), `うち定時の後の作業 <b style="color:var(--badge)">${F.hm(o.overtime)}</b>（${F.pct(o.overtime / o.min)}）`] }], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: '特急の受け方を見直して、残業を減らす',
          inside: [`${c1.n}と、発注の時期を話し合う`, '特急の仕事には、特急の料金を付ける', '残業の時間を、毎月確かめる'],
          insideNote: `上位3社の残業は${F.h(U_sum(r.top3))}です。`,
          cust: { lead: '早めにご発注いただくと、通常の料金でお受けできます。', quote: '発注の時期を、一緒に決めませんか', note: '定期の仕事は、前もって計画できます。' }, note: purpose(ctx) }]
    };
  };
  const U_sum = a => a.reduce((s, x) => s + x.ot, 0);

  // No.64
  V[64] = function (r, ctx) {
    const { S, top } = r; const o = r.sample; const ml = r.next.label;
    const tight = S.filter(s => s.ratio >= .9);
    return {
      summary: [
        `${ml}にいちばん混むのは${top.n}。使える時間の${F.pct(top.ratio)}が埋まる見込み`,
        tight.length ? `9割を超える機械は${tight.length}台です。${tight.map(s => s.n).join('・')}` : '9割を超える機械はない',
        `受注残は${r.n}件。機械の時間にして${F.num0(r.blTotalH)}時間`,
        `いちばん空く${S[S.length - 1].n}は${F.pct(S[S.length - 1].ratio)}`],
      slides: [
        { kind: 'body', label: '結果　来月の機械ごとの混み具合', h: top.ratio >= 1 ? `${ml}は、${top.n}の時間が足りなくなる見込みだ` : `${ml}にいちばん混むのは${top.n}だ`, unit: `（${F.date(IW.dates.iso(r.T))}時点の受注残）`,
          pane: D.table([{ k: 'n', label: '機械', l: 1 }, { k: 'cnt', label: '受注残', f: v => v + '件' }, { k: 'blH', label: '受注残の時間', f: v => F.num0(v) + '時間' }, { k: 'usual', label: 'いつもの月の時間', f: v => F.num0(v) + '時間' }, { k: 'cap', label: '使える時間', f: v => F.num0(v) + '時間' }, { k: 'ratio', label: '混み具合', f: F.pct, hl: 1 }], S),
          points: ['混み具合＝（受注残＋これから入る分）÷使える時間', `これから入る分＝過去12か月の月平均×残りの日数の割合（${F.pct(r.rest)}）`, '100%を超えると、残業か外注が要る'] },
        { kind: 'body', label: '結果　使える時間との比べ', h: `${top.n}は、使える時間の${F.pct(top.ratio)}が埋まる`, badge: D.badge('最も混む', F.pct(top.ratio)),
          pane: `<div style="margin-top:70px">${D.stack100(S.map(s => ({ n: s.n, parts: [s.blH, s.usual * r.rest, Math.max(0, s.cap - s.load)], s })), ['受注残', 'これから入る分', '空き'], { colors: ['var(--c1)', 'var(--c3)', 'var(--g)'], sub: x => '混み具合 ' + F.pct(x.s.ratio) })}</div>`,
          points: ['濃紺：すでに受けた仕事', '紫：これから入る見込み', '灰：空き（足りない機械は空きがない）'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注残の見込みの時間を、機械台帳の使える時間と比べる', boxes: D.srcBoxes(['受注', '見積', 'タイマー', '機械台帳'], '受注番号でつなぐ', '→ 機械ごとの来月の混み具合'),
          text: `まだ機械にかけていない受注${r.n}件の、見積の見込みの時間を使っています。使える時間は、機械台帳の1日の時間に${ml}の日数をかけたものです。`, ref: '1層目_見積' },
        { kind: 'eqs', label: '出どころ　1件の見込み', h: o ? `受注残の${o.no}は、${top.n}を${F.hm(o.needMin)}使う見込み` : '受注残の見込み',
          items: [...(o ? [{ title: `${o.no}　${o.cat}`, sub: `${o.cust}／${F.date(o.date)}受注／納期 ${md(o.dueDay)}`, lines: [`見積の見込みの時間 <b>${F.hm(o.needMin)}</b>`, `使う予定の機械 ${o.machine}`] }] : []),
            { title: `${top.n}の${ml}`, sub: '機械台帳', lines: [`使える時間 ${F.num0(top.cap)}時間`, `受注残 ${F.num0(top.blH)}時間 ＋ これから入る分 ${F.num0(top.usual * r.rest)}時間`, `混み具合 ＝ <b style="color:var(--badge)">${F.pct(top.ratio)}</b>`] }], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${top.n}の仕事を、前もって振り分ける`,
          inside: [`${top.n}の仕事のうち、外注できるものを先に手配する`, `納期に余裕のある仕事は、${S[S.length - 1].n}が空く時期に回す`, '混み具合を、毎週確かめる'],
          insideNote: top.ratio > 1 ? `${top.n}は約${F.num0(top.load - top.cap)}時間足りない見込みです。` : '',
          cust: { lead: '混む時期の前に、納期をご相談します。', quote: `${ml}の分は、早めのご発注をお願いします`, note: '前もって知らせると、納期を守れます。' }, note: purpose(ctx) }]
    };
  };

  // No.70
  V[70] = function (r, ctx) {
    const { G, top } = r;
    const from = F.date(IW.dates.iso(r.from));
    if (!top) return { summary: ['まとめて刷れる組は見つからない', '同じ紙・同じ色数で納期が近い案件がない', '期間を広げると見つかることがある', '毎月の受注で確かめる'], slides: [none(), none(), none(), none(), none()] };
    const rows = G.slice(0, 8).map(g => ({ ...g, nos: g.orders.map(o => o.no).join('・'), due: md(g.orders[0].dueDay) + '〜' + md(g.orders[g.orders.length - 1].dueDay) }));
    return {
      summary: [
        `まとめて刷れる組は${G.length}組。受注${r.inG}件が入る`,
        `まとめると段取りが${r.savedTimes}回減り、${F.hm(r.savedMin)}が生まれる`,
        `いちばん効く組は${top.machine}の${top.paper}・${top.colors}`,
        `生まれた時間で、加工高を約${F.man1(r.gain)}増やせる`],
      slides: [
        { kind: 'body', label: '結果　まとめて刷れる組', h: `直近2か月の受注は、まとめると段取りが${r.savedTimes}回減る`, unit: `（${from}以降が納期の受注${r.n}件。同じ機械・紙・色数で、納期の差が${r.gap}日以内）`,
          pane: D.table([{ k: 'machine', label: '機械', l: 1 }, { k: 'paper', label: '紙', l: 1 }, { k: 'colors', label: '色数', l: 1 }, { k: 'cnt', label: '件数', f: v => v + '件' }, { k: 'due', label: '納期', l: 1 }, { k: 'savedMin', label: '減る段取り', f: v => v + '分', hl: 1 }], rows),
          points: [`${G.length}組で${r.inG}件。受注の${F.pct(r.share)}にあたる`, '減る段取り＝組の段取りの合計−いちばん長い1回', '紙と色数が同じなら、版と色の替えが要らない'] },
        { kind: 'body', label: '結果　減らせる段取りの時間', h: `まとめると、段取りの時間が${F.hm(r.savedMin)}減る`, badge: D.badge('減る段取り', r.savedTimes + '回'),
          pane: `<div style="margin-top:70px">${D.hbars(rows.map((g, i) => ({ n: `${g.paper}・${g.colors}（${g.cnt}件）`, v: g.savedMin, label: g.savedMin + '分', c: i === 0 ? 'var(--c1)' : 'var(--c3)' })), { head: '組ごとの減る段取りの時間（分）' })}</div>`,
          points: ['濃紺：いちばん効く組', '件数が多い組ほど、段取りが減る', '納期の近い案件は、受けた時点で並べる'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注の仕様と納期を、タイマーの段取り時間とつなぐ', boxes: D.srcBoxes(['受注', 'タイマー'], '仕様と納期で並べる', '→ まとめて刷れる組'),
          text: `${from}以降が納期の受注${r.n}件を、機械・紙・色数で分けています。そのうち納期の差が${r.gap}日以内のものを、組にしています。`, ref: '1層目_受注' },
        { kind: 'eqs', label: '出どころ　1組の計算', h: `${top.cnt}件をまとめると、段取りが${top.saved}回減る`,
          items: [{ title: `${top.machine}　${top.paper}・${top.colors}`, sub: `納期 ${md(top.orders[0].dueDay)}〜${md(top.orders[top.orders.length - 1].dueDay)}`, lines: [...top.orders.map(o => `${o.no}（${o.cust}）段取り ${o.su}分`), `段取りの合計 ${top.orders.reduce((s, o) => s + o.su, 0)}分 − いちばん長い1回 ${Math.max(...top.orders.map(o => o.su))}分`, `＝ 減る段取り <b style="color:var(--badge)">${top.savedMin}分</b>`] }], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: '同じ仕様の案件は、まとめて刷る',
          inside: ['受注を受けた時点で、紙と色数で並べる', 'まとめられる組を、毎朝の段取りで決める', '減った段取りの時間を、毎月確かめる'],
          insideNote: `直近2か月で${F.hm(r.savedMin)}が生まれます。1時間あたり加工高で直すと約${F.man1(r.gain)}です。`,
          cust: { lead: '納期に1〜2日の余裕をいただくと、まとめて刷れます。', quote: '納期に少し余裕をいただければ、価格でお返しします', note: 'まとめ刷りの分を、値引きの原資にできます。' }, note: purpose(ctx) }]
    };
  };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

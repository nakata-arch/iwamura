/* 見せ方：切り口「業種」（No.3, 9, 15, 21, 27, 33, 39, 45, 51, 57, 63, 69）と No.74（商品×業種）。
   calc の結果を受け取り、文と図を組み立てる。数字を手で書かない。 */
(function (IW) {
  'use strict';
  const V = IW.view = IW.view || {};
  const F = IW.F, D = IW.deck;
  const SRC3 = ['受注', '発注', '顧客台帳'];
  const list = a => a.join('、');
  const cnt = (a, unit) => `${a.length}${unit || 'つ'}`;
  const short = s => String(s).replace(/・.*/, '');
  const signPct = v => (v >= 0 ? '+' : '−') + Math.abs(Math.round(v * 100)) + '%';
  const indEq = (o, ind) => D.orderEq(o, [`顧客台帳の業種：<b>${ind || o.ind}</b>`]);
  const purpose = ctx => '目的：' + ctx.meta.purpose;

  // No.3 業種ごとの加工高の構成比
  V[3] = function (r, ctx) {
    const { rows, top, bot } = r, second = rows[1] || top, third = rows[2] || second;
    const totCust = rows.reduce((s, x) => s + x.custs, 0), avgPer = totCust ? r.total / totCust : 0;
    const topPer = top.custs ? top.add / top.custs : 0;
    return {
      summary: [
        `${top.n}が、加工高の${F.pct(top.share)}を占める`,
        `上位2業種で、加工高の${F.pct(r.top2)}になる`,
        `いちばん小さい${bot.n}は、${F.pct(bot.share)}にとどまる`,
        `${top.n}の1社あたり加工高は${F.man(topPer)}で、全体の平均${F.man(avgPer)}を${topPer >= avgPer ? '上回る' : '下回る'}`],
      slides: [
        { kind: 'body', label: '結果　業種ごとの加工高', h: `加工高の${F.pct(top.share)}を、${top.n}が稼いでいる`, unit: '（直近12か月）',
          pane: D.table([{ k: 'n', label: '業種' }, { k: 'custs', label: '取引社数', f: v => v + '社' }, { k: 'sales', label: '売上', f: F.man }, { k: 'add', label: '加工高', f: F.man }, { k: 'rate', label: '加工高率', f: F.pct }, { k: 'share', label: '加工高の構成比', f: F.pct, hl: 1 }], rows),
          points: [`${rows.length}業種のうち、${top.n}が1位`, `${top.n}の取引が止まると、加工高の${F.pct(top.share)}を失う`, `${bot.n}は、構成比がいちばん小さい`],
          note: '※加工高＝売上−外への支払額。業種は顧客台帳で付けたもの' },
        { kind: 'body', label: '結果　構成比の比較', h: top === second ? `${top.n}が、加工高のすべてを稼ぐ` : `${top.n}は、2位の${second.n}の${F.x(top.add / second.add)}を稼ぐ`, badge: D.badge('1位の構成比', F.pct(top.share)),
          pane: `<div style="margin-top:70px">${D.hbars(rows.map((x, i) => ({ n: x.n, v: x.share, label: F.pct(x.share), c: i === 0 ? 'var(--c1)' : i === rows.length - 1 ? 'var(--c4)' : 'var(--c3)' })), { head: '加工高の構成比' })}</div>`,
          points: ['濃紺：1位の業種', '桃：いちばん小さい業種', `上位2業種の合計は${F.pct(r.top2)}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注に顧客台帳の業種を付けて、業種ごとに足す',
          boxes: D.srcBoxes(SRC3, '顧客名でつなぐ', '→ 1件ごとに業種と加工高'),
          text: `直近12か月の受注${r.n}件すべてに業種を付け、業種ごとに加工高を足しています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: '受注1件ごとに業種を付けて、加工高を足し上げる',
          items: [r.sampleTop, r.sampleBot].filter(Boolean).map(o => indEq(o)), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${top.n}を守り、2番手の業種を育てる`,
          inside: [`${top.n}の上位の顧客に、担当を固定する`, `${second.n}と${third.n}で、取引先を増やす`, '業種ごとの構成比を、月次の判断会議で確かめる'],
          insideNote: `${top.n}の加工高が1割減ると、会社全体の加工高は年に約${F.man(top.add * .1)}減ります。`,
          cust: { lead: `${top.n}のお仕事を、${top.custs}社からお受けしています。`, quote: `${short(top.n)}の業界の印刷物は、当社が得意とする仕事です`, note: '業界をよく知っていることを、数字を根拠に伝えられます。' },
          note: purpose(ctx) }]
    };
  };

  // No.9 業種のABC
  V[9] = function (r, ctx) {
    const { rows, A } = r, first = rows[0], Cn = r.C.map(x => x.n);
    return {
      summary: [
        `A区分の業種は${cnt(A)}で、加工高の${F.pct(r.aShare)}を占める`,
        `上位3業種で、加工高の${F.pct(r.top3)}になる`,
        `1位の${first.n}だけで、${F.pct(first.share)}を占める`,
        Cn.length ? `C区分の業種は${cnt(Cn)}です。${list(Cn)}` : 'C区分に入る業種はない'],
      slides: [
        { kind: 'body', label: '結果　業種の順位と区分', h: `${cnt(A, '業種')}で、加工高の${F.pct(r.aShare)}を占める`, unit: '（直近12か月）',
          pane: D.table([{ k: (x) => rows.indexOf(x) + 1 + '位', label: '順位' }, { k: 'n', label: '業種', l: 1 }, { k: 'add', label: '加工高', f: F.man }, { k: 'share', label: '構成比', f: F.pct }, { k: 'cum', label: '累計の割合', f: F.pct, hl: 1 }, { k: 'cls', label: '区分', f: v => `<span class="tag ${v.toLowerCase()}">${v}</span>` }], rows),
          points: [`A区分は${cnt(A)}です。${list(A.map(x => x.n))}`, 'A＝累計8割まで、B＝累計9割5分まで、C＝その残り', `1位と最下位の加工高の差は${F.x(first.add / rows[rows.length - 1].add)}`],
          note: '※累計の割合は、加工高の大きい順に足した割合' },
        { kind: 'body', label: '結果　大きい順の棒と累計の線', h: `累計8割の線までに、${cnt(A, '業種')}が入る`, badge: D.badge('A区分', A.length + '業種'),
          pane: `<div style="margin-top:60px">${D.pareto(rows.map(x => ({ n: x.n, v: x.add })), { short })}</div>`,
          points: ['棒：業種ごとの加工高（左から大きい順）', '桃の線：累計の割合。点線は8割', '濃紺：A区分、薄紫：B区分、灰：C区分'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '業種ごとの加工高を、大きい順に足していく',
          boxes: D.srcBoxes(SRC3, '業種ごとに足して並べる', '→ 累計の割合でA・B・Cに分ける'),
          text: `直近12か月の受注${r.n}件に業種を付けて、業種ごとに足しています。大きい順に、累計の割合を出しています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　累計の計算', h: '上位から順に足して、8割に届くところで区切る',
          items: rows.slice(0, 2).map((x, i) => ({ title: `${i + 1}位　${x.n}`, sub: `取引社数 ${x.custs}社・受注 ${x.cnt}件`, lines: [`加工高 ${F.man(x.add)} ÷ 全体 ${F.man(r.total)}`, `＝ 構成比 <b>${F.pct1(x.share)}</b>`, `累計の割合 <b style="color:var(--badge)">${F.pct1(x.cum)}</b> → ${x.cls}区分`] })) },
        { kind: 'act', label: '次の一手', h: `営業の的を、A区分の${cnt(A, '業種')}に絞る`,
          inside: [`A区分の${cnt(A, '業種')}を、営業の的にする`, 'A区分の業種で、まだ取引のない会社を探す', Cn.length ? 'C区分の業種は、受ける条件を決めて続ける' : '区分の入れ替わりを、毎月確かめる'],
          cust: { lead: `${first.n}向けの仕事を、最も多く手がけています。`, quote: '同じ業種の会社の使い方を、よく知っています', note: '業種に合った提案ができることを伝えられます。' },
          note: purpose(ctx) }]
    };
  };

  // No.15 加工高率と再注文率
  V[15] = function (r, ctx) {
    const { rows, best, topRate, lowRate, topRep, lowRep, all } = r;
    const repSpread = topRep.repeat - lowRep.repeat;
    const sc = r.sampleOrders;
    return {
      summary: [
        `加工高率と再注文率の両方が高いのは、${best.n}`,
        `加工高率がいちばん高いのは${topRate.n}で、${F.pct(topRate.rate)}`,
        `加工高率がいちばん低いのは${lowRate.n}で、${F.pct(lowRate.rate)}`,
        repSpread < .1 ? `再注文率は、どの業種も${F.pct(lowRep.repeat)}以上で差は小さい` : `再注文率は、${topRep.n}が${F.pct(topRep.repeat)}、${lowRep.n}が${F.pct(lowRep.repeat)}`],
      slides: [
        { kind: 'body', label: '結果　業種ごとの加工高率と再注文率', h: `${best.n}は、手元に残り、注文も続く業種だ`, unit: '（直近12か月。総合の順位の順）',
          pane: D.table([{ k: 'n', label: '業種' }, { k: 'sales', label: '売上', f: F.man }, { k: 'rate', label: '加工高率', f: F.pct, hl: 1 }, { k: 'repeat', label: '再注文率', f: F.pct }, { k: 'custs', label: '取引社数', f: v => v + '社' }, { k: x => rows.indexOf(x) + 1, label: '総合の順位', f: v => v + '位' }], rows),
          points: ['総合の順位は、加工高率の順位と再注文率の順位を足して決めた', `全体の加工高率は${F.pct(all.rate)}、再注文率は${F.pct(all.repeat)}`, `${lowRate.n}の加工高率は、全体との差が${F.pt(lowRate.rate - all.rate)}`],
          note: '※再注文率＝直近12か月に2回以上発注した顧客÷発注した顧客' },
        { kind: 'body', label: '結果　2つの率の位置', h: `加工高率は、${topRate.n}と${lowRate.n}で${Math.round((topRate.rate - lowRate.rate) * 100)}ポイント違う`, badge: D.badge('加工高率1位', F.pct(topRate.rate)),
          pane: `<div style="margin-top:56px">${D.scatter(rows.map(x => ({ x: x.rate * 100, y: x.repeat * 100, n: x.n, label: short(x.n), c: x === best ? '#243b7a' : x === lowRate ? '#e2579b' : '#a39bcc' })), { xl: '加工高率（%）', yl: '再注文率（%）', mx: all.rate * 100, my: all.repeat * 100, x0: Math.floor(lowRate.rate * 100 - 5), y0: Math.max(0, Math.floor(lowRep.repeat * 100 - 10)) })}</div>`,
          points: ['右上ほど、手元に残り注文も続く業種', '点線は全体の値', `濃紺：${best.n}、桃：${lowRate.n}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '受注と顧客台帳をつなぎ、2つの率を業種ごとに出す',
          boxes: D.srcBoxes(SRC3, '顧客名でつなぐ', '→ 業種ごとの加工高率と、2回以上発注した顧客の割合'),
          text: `直近12か月の受注${r.n}件で計算しています。再注文は、同じ顧客の発注の回数で数えます。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　顧客1社の計算', h: `${r.sampleCust}は、直近12か月に${sc.length}回発注した`,
          items: [{ title: r.sampleCust, sub: `${best.n}`, lines: [`直近12か月の発注 <b>${sc.length}回</b>`, sc.length >= 2 ? '2回以上なので、再注文に数える' : '1回なので、再注文には数えない', `最初の発注：${F.date(sc[0].date)}`] }, indEq(sc[0])], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${best.n}を、開拓の的にする`,
          inside: [`${best.n}を、開拓の重点業種にする`, `${lowRate.n}の受注は、値付けを見直す`, '2つの率を、半年ごとに確かめる'],
          cust: { lead: `${best.n}のお客様は、続けて注文をくださいます。`, quote: '毎回同じ品質で、続けてお任せください', note: '続けて頼める安心を、数字を根拠に伝えられます。' },
          note: purpose(ctx) }]
    };
  };

  // No.21 1社あたりの加工高
  V[21] = function (r, ctx) {
    const { rows, top, bot } = r, second = rows[1] || top;
    const above = rows.filter(x => x.perCust >= r.avgPer).map(x => x.n);
    const tc = r.topCusts[0];
    return {
      summary: [
        `1社あたりの加工高がいちばん大きいのは${top.n}で、年${F.man(top.perCust)}`,
        `いちばん小さいのは${bot.n}で、年${F.man(bot.perCust)}`,
        `両者の差は${F.x(r.ratio)}`,
        `全体の平均は、1社あたり年${F.man(r.avgPer)}`],
      slides: [
        { kind: 'body', label: '結果　業種ごとの1社あたり加工高', h: `${top.n}は、1社取れると年${F.man(top.perCust)}の加工高になる`, unit: '（直近12か月）',
          pane: D.table([{ k: 'n', label: '業種' }, { k: 'ledger', label: '台帳の社数', f: v => v + '社' }, { k: 'custs', label: '取引社数', f: v => v + '社' }, { k: 'add', label: '加工高', f: F.man }, { k: 'perCust', label: '1社あたり加工高', f: F.man1, hl: 1 }], rows),
          points: ['1社あたり＝業種の加工高÷取引社数', `平均を上回る業種は${cnt(above)}です。${list(above)}`, `${bot.n}は、1社あたりがいちばん小さい`],
          note: '※取引社数＝直近12か月に発注した顧客の数' },
        { kind: 'body', label: '結果　1社あたりの比較', h: `1社あたりで、${top.n}は${bot.n}の${F.x(r.ratio)}になる`, badge: D.badge('1位', F.man(top.perCust)),
          pane: `<div style="margin-top:70px">${D.hbars(rows.map(x => ({ n: x.n, v: x.perCust, label: F.m0(x.perCust), c: x.perCust >= r.avgPer ? 'var(--c1)' : 'var(--c3)' })), { head: '1社あたり加工高（万円）' })}</div>`,
          points: ['濃紺：全体の平均以上', '薄紫：全体の平均より下', `全体の平均は${F.man(r.avgPer)}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '業種の加工高を、取引のある社数で割る',
          boxes: D.srcBoxes(SRC3, '顧客名でつなぐ', '→ 業種の加工高÷取引社数'),
          text: `直近12か月の受注${r.n}件を業種ごとに足し、発注した顧客の数で割っています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　1社あたりの計算', h: `${top.n}の1社あたりは、${F.man1(top.perCust)}になる`,
          items: [{ title: top.n, sub: `受注 ${top.cnt}件`, lines: [`加工高 ${F.man(top.add)} ÷ 取引社数 ${top.custs}社`, `＝ 1社あたり <b style="color:var(--badge)">${F.man1(top.perCust)}</b>`] },
            ...(tc ? [{ title: tc.n, sub: `${top.n}でいちばん大きい顧客`, lines: [`直近12か月の受注 ${tc.cnt}件`, `加工高 <b>${F.man1(tc.add)}</b>`] }] : [])], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: '開拓の順番を、1社あたりの大きさで決める',
          inside: [`${top.n}の新しい取引先を、最優先で探す`, `${second.n}を、次の開拓先にする`, `${bot.n}では、1社あたりを増やす提案をする`],
          insideNote: `${top.n}で1社増えると、加工高は年に約${F.man(top.perCust)}増える計算です。`,
          cust: { lead: `${top.n}向けの実績を、具体的に示せます。`, quote: '同じ業種の会社から、多くの仕事をお受けしています', note: '取引の厚さを、安心の根拠として伝えられます。' },
          note: purpose(ctx) }]
    };
  };

  // No.27 業種ごとの前年比
  V[27] = function (r, ctx) {
    const { rows, top, bot, total } = r;
    const grew = top.growth >= 1;
    return {
      summary: [
        grew ? `いちばん伸びたのは${top.n}で、前年比${F.pct(top.growth)}` : `どの業種も前年を下回り、最もよい${top.n}でも前年比${F.pct(top.growth)}`,
        `いちばん低いのは${bot.n}で、前年比${F.pct(bot.growth)}`,
        `前年を上回った業種は${r.up}つ、下回った業種は${r.down}つ`,
        `会社全体の加工高は、前年比${F.pct(total.growth)}`],
      slides: [
        { kind: 'body', label: '結果　業種ごとの前年比', h: grew ? `${top.n}は、前年比${F.pct(top.growth)}で最も伸びた` : 'どの業種も、前年より加工高が減った', unit: `（加工高。前の12か月＝${r.p0.label}）`,
          pane: D.table([{ k: 'n', label: '業種' }, { k: 'prev', label: '前の12か月', f: F.man }, { k: 'cur', label: '直近12か月', f: F.man }, { k: 'diff', label: '増減', f: v => (v >= 0 ? '+' : '−') + F.man(Math.abs(v)) }, { k: 'growth', label: '前年比', f: v => isFinite(v) ? F.pct(v) : '新規', hl: 1 }], rows),
          points: [`${r.up}業種が、前年を上回った`, bot.growth < 1 ? `${bot.n}は、前年より${F.man(-bot.diff)}減った` : `${bot.n}も、前年を上回った`, `会社全体では${total.growth >= 1 ? '+' : '−'}${F.man(Math.abs(total.cur - total.prev))}`],
          note: '※前年比＝直近12か月の加工高÷その前の12か月の加工高' },
        { kind: 'body', label: '結果　前年比の比較', h: `${top.n}と${bot.n}で、前年比に${Math.round((top.growth - bot.growth) * 100)}ポイントの差がある`, badge: D.badge(grew ? '最大の伸び' : '最もよい', F.pct(top.growth)),
          pane: `<div style="margin-top:70px">${D.hbars(rows.filter(x => isFinite(x.growth)).map(x => ({ n: x.n, v: x.growth, label: F.pct(x.growth), c: x.growth >= 1 ? 'var(--c1)' : 'var(--c4)' })), { head: '加工高の前年比' })}</div>`,
          points: ['濃紺：前年を上回った業種', '桃：前年を下回った業種', `全体は${F.pct(total.growth)}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '同じ計算を2つの期間で行い、割り算で比べる',
          boxes: D.srcBoxes(SRC3, '期間で分けて比べる', '→ 業種ごとの前年比'),
          text: `直近12か月の受注${r.n}件と、その前の12か月の受注${r.n0}件を比べています。`, ref: '3層目_月' },
        { kind: 'eqs', label: '出どころ　前年比の計算', h: `${top.n}の加工高は、${F.man(top.prev)}から${F.man(top.cur)}になった`,
          items: [top, bot].filter((x, i, a) => a.indexOf(x) === i).map(x => ({ title: x.n, sub: `取引社数 ${x.custsPrev}社 → ${x.custs}社`, lines: [`直近12か月 ${F.man(x.cur)} ÷ 前の12か月 ${F.man(x.prev)}`, `＝ 前年比 <b style="color:var(--badge)">${F.pct(x.growth)}</b>`] })) },
        { kind: 'act', label: '次の一手', h: grew ? `伸びている${top.n}で、取引先を増やす` : '減った理由を、業種ごとに確かめる',
          inside: [`${top.n}で、まだ取引のない会社を探す`, bot.growth < 1 ? `${bot.n}の顧客に、減った理由を聞く` : `${bot.n}の伸びを支える顧客を確かめる`, '業種ごとの前年比を、毎月確かめる'],
          cust: { lead: `${top.n}では、当社へのご注文が${grew ? '増えています' : 'ほかの業種より保たれています'}。`, quote: '同じ業種の会社で、お使いいただく例が増えています', note: '伸びている実績を、新しい会社への提案に使えます。' },
          note: purpose(ctx) }]
    };
  };

  // No.33 業種ごとの発注の間隔
  V[33] = function (r, ctx) {
    const { ok, shortest, longest, all, sample } = r;
    const d0 = v => Math.round(v) + '日';
    return {
      summary: [
        `発注の間隔がいちばん短いのは${shortest.n}で、${d0(shortest.median)}ごと`,
        `いちばん長いのは${longest.n}で、${d0(longest.median)}ごと`,
        `全体の間隔は、中央値で${d0(all.median)}`,
        `${longest.n}の間隔は、${shortest.n}の${F.x(longest.median / shortest.median)}あく`],
      slides: [
        { kind: 'body', label: '結果　業種ごとの発注の間隔', h: `${shortest.n}は${d0(shortest.median)}ごと、${longest.n}は${d0(longest.median)}ごとに発注する`, unit: '（直近12か月。短い順）',
          pane: D.table([{ k: 'n', label: '業種' }, { k: 'cnt', label: '発注の回数', f: v => v + '回' }, { k: 'custs', label: '取引社数', f: v => v + '社' }, { k: 'median', label: '間隔の中央値', f: v => isFinite(v) ? d0(v) : '—', hl: 1 }, { k: 'mean', label: '間隔の平均', f: v => isFinite(v) ? d0(v) : '—' }], r.rows),
          points: ['間隔＝同じ顧客が続けて発注した日の差', '中央値＝間隔を短い順に並べた、真ん中の値', `全体の平均は${d0(all.mean)}、中央値は${d0(all.median)}`] },
        { kind: 'body', label: '結果　間隔の比較', h: `${longest.n}の発注は、${shortest.n}の${F.x(longest.median / shortest.median)}の間をあけて来る`, badge: D.badge('最短', d0(shortest.median)),
          pane: `<div style="margin-top:70px">${D.hbars(ok.map(x => ({ n: x.n, v: x.median, label: d0(x.median), c: x === shortest ? 'var(--c1)' : x === longest ? 'var(--c4)' : 'var(--c3)' })), { head: '発注の間隔（中央値）' })}</div>`,
          points: ['濃紺：いちばん短い業種', '桃：いちばん長い業種', '間隔は、連絡の目安になる'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '顧客ごとに受注を日付順に並べ、差を業種ごとに集める',
          boxes: D.srcBoxes(['受注', '顧客台帳'], '顧客ごとに日付順に並べる', '→ 発注日の差を業種ごとに集める'),
          text: `直近12か月の受注${r.n}件から、間隔を${all.n}個取り出しています。`, ref: '1層目_受注' },
        { kind: 'eqs', label: '出どころ　顧客1社の計算', h: sample ? `${sample.cust}の発注の間隔は、中央値で${d0(IW.util.median(sample.gaps))}だ` : '顧客ごとに、発注日の差を取る',
          items: sample ? [{ title: sample.cust, sub: shortest.n, lines: [`発注日：${sample.dates.slice(0, 5).map(F.md).join('・')}${sample.dates.length > 5 ? ' ほか' : ''}（全${sample.dates.length}回）`, `差：${sample.gaps.slice(0, 4).join('日・')}日${sample.gaps.length > 4 ? ' ほか' : ''}`, `間隔の中央値 <b style="color:var(--badge)">${d0(IW.util.median(sample.gaps))}</b>`] }] : [{ title: '例なし', lines: ['2回以上発注した顧客がありません'] }], ref: '1層目_受注' },
        { kind: 'act', label: '次の一手', h: '業種ごとに、連絡の間隔を決める',
          inside: [`${shortest.n}には、${d0(shortest.median)}ごとに連絡する`, `${longest.n}には、${d0(longest.median)}ごとに次の注文を聞く`, '間隔を大きく過ぎた顧客を、毎月洗い出す'],
          cust: { lead: '前回のご注文日から、次の時期を見越して声をかけます。', quote: 'そろそろ次の印刷の時期ではありませんか', note: '頼まれる前に、こちらから提案できます。' },
          note: purpose(ctx) }]
    };
  };

  // No.39 業種ごとの受注率
  V[39] = function (r, ctx) {
    const { rows, top, bot, all } = r;
    return {
      summary: [
        `見積から受注になる割合がいちばん高いのは${top.n}で、${F.pct(top.win)}`,
        `いちばん低いのは${bot.n}で、${F.pct(bot.win)}`,
        `全体の受注率は${F.pct(all)}`,
        `${top.n}は、見積を出せば受注に結びつきやすい`],
      slides: [
        { kind: 'body', label: '結果　業種ごとの受注率', h: `${top.n}は、見積の${F.pct(top.win)}が受注になる`, unit: '（直近12か月に依頼を受けた見積）',
          pane: D.table([{ k: 'n', label: '業種' }, { k: 'cnt', label: '見積件数', f: v => v + '件' }, { k: 'won', label: '受注', f: v => v + '件' }, { k: 'lost', label: '失注', f: v => v + '件' }, { k: 'win', label: '受注率', f: F.pct, hl: 1 }], rows),
          points: ['受注率＝受注件数÷（受注＋失注の件数）', `全体の受注率は${F.pct(all)}`, `${bot.n}の受注率は、全体との差が${F.pt(bot.win - all)}`],
          note: '※回答待ちの見積は除く' },
        { kind: 'body', label: '結果　受注率の比較', h: `受注率は、${top.n}と${bot.n}で${Math.round((top.win - bot.win) * 100)}ポイント違う`, badge: D.badge('最高', F.pct(top.win)),
          pane: `<div style="margin-top:70px">${D.hbars(rows.map(x => ({ n: x.n, v: x.win, label: F.pct(x.win), c: x.win >= all ? 'var(--c1)' : 'var(--c4)' })), { head: '受注率' })}</div>`,
          points: ['濃紺：全体の受注率以上', '桃：全体の受注率より下', `全体は${F.pct(all)}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '見積に顧客台帳の業種を付けて、受注と失注を数える',
          boxes: D.srcBoxes(['見積', '顧客台帳'], '顧客名でつなぐ', '→ 業種ごとの受注と失注の件数'),
          text: `直近12か月に依頼を受けた見積${r.n}件（回答待ちを除く）で計算しています。`, ref: '2層目_見積ごと' },
        { kind: 'eqs', label: '出どころ　見積1件と業種の計算', h: `${r.sampleInd}では、見積${r.sampleCnt.cnt}件のうち${r.sampleCnt.won}件が受注になった`,
          items: [...r.sampleQs.map(q => ({ title: `${q.no}　${q.cat}`, sub: `${q.cust}／${F.md(q.requestDate)}依頼`, lines: [`見積額 ${F.man1(q.amount)}`, `結果：<b>${q.status}</b>`] })),
            { title: `${r.sampleInd}の計算`, lines: [`受注 ${r.sampleCnt.won}件 ÷ 見積 ${r.sampleCnt.cnt}件`, `＝ 受注率 <b style="color:var(--badge)">${F.pct(r.sampleCnt.won / r.sampleCnt.cnt)}</b>`] }], ref: '1層目_見積' },
        { kind: 'act', label: '次の一手', h: `受注しやすい${top.n}に、営業の時間を寄せる`,
          inside: [`${top.n}への見積に、営業の時間を寄せる`, `${bot.n}の失注の理由を、お客様に聞く`, '業種ごとの受注率を、毎月確かめる'],
          cust: { lead: `${top.n}のお客様からの見積は、多くが受注になっています。`, quote: 'ご相談いただいた見積の多くを、形にしてきました', note: '実績を根拠に、安心して相談してもらえます。' },
          note: purpose(ctx) }]
    };
  };

  // No.45 同じ業種の中での取引額の差
  V[45] = function (r, ctx) {
    const { rows, top, bot } = r;
    const big = top.per[0], small = top.per[top.per.length - 1];
    const spread = small && small.add > 0 ? big.add / small.add : NaN;
    return {
      summary: [
        `同じ業種の中で、取引額の差がいちばん大きいのは${top.n}`,
        `${top.n}では、1社あたり${F.man(top.min)}から${F.man(top.max)}まで開く`,
        `差がいちばん小さいのは${bot.n}`,
        `差が大きい業種には、取引を広げられる会社がある`],
      slides: [
        { kind: 'body', label: '結果　業種の中の差', h: `${top.n}は、同じ業種でも取引額の差が大きい`, unit: '（直近12か月の1社あたり加工高）',
          pane: D.table([{ k: 'n', label: '業種' }, { k: 'custs', label: '取引社数', f: v => v + '社' }, { k: 'mean', label: '平均', f: F.man }, { k: 'min', label: '最小', f: F.man }, { k: 'max', label: '最大', f: F.man }, { k: 'cv', label: 'ばらつき', f: v => v.toFixed(2), hl: 1 }], rows),
          points: ['ばらつき＝1社あたり加工高の標準偏差÷平均。大きいほど差が大きい', isFinite(spread) ? `${top.n}の最大の会社は、最小の会社の${F.x(spread)}` : `${top.n}は、取引額の小さい会社が多い`, `${bot.n}は、どの会社も近い取引額だ`] },
        { kind: 'body', label: `結果　${top.n}の1社ごとの加工高`, h: `${top.n}の${top.custs}社は、取引額が大きく開いている`, badge: D.badge('ばらつき', top.cv.toFixed(2)),
          pane: `<div style="margin-top:70px">${D.hbars(top.per.slice(0, 10).map(x => ({ n: x.n, v: x.add, label: F.m1(x.add), c: x.add >= top.mean ? 'var(--c1)' : 'var(--c3)' })), { head: '1社あたり加工高（万円）' })}</div>`,
          points: ['濃紺：業種の平均以上の会社', '薄紫：業種の平均より下の会社', `業種の平均は${F.man1(top.mean)}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '顧客ごとに加工高を足し、業種の中で差を測る',
          boxes: D.srcBoxes(SRC3, '顧客ごとに足す', '→ 業種の中で1社あたりの差を測る'),
          text: `直近12か月の受注${r.n}件を顧客ごとに足し、業種ごとに標準偏差と平均を出しています。`, ref: '3層目_顧客' },
        { kind: 'eqs', label: '出どころ　顧客ごとの計算', h: `${top.n}の中で、${big.n}と${small.n}を比べる`,
          items: [big, small].filter((x, i, a) => a.indexOf(x) === i).map(x => ({ title: x.n, sub: top.n, lines: [`直近12か月の加工高 <b>${F.man1(x.add)}</b>`, `業種の平均 ${F.man1(top.mean)} との比 <b style="color:var(--badge)">${F.x(x.add / top.mean)}</b>`] })), ref: '3層目_顧客' },
        { kind: 'act', label: '次の一手', h: `${top.n}の小さい会社に、取引を広げる`,
          inside: [`${top.n}の上位の会社が買っている商品を確かめる`, `${top.n}の小さい会社に、同じ商品を提案する`, `${bot.n}は、今の取引を保つ`],
          insideNote: `${top.n}で平均より下の会社が平均まで伸びると、加工高は年に約${F.man(top.per.filter(x => x.add < top.mean).reduce((s, x) => s + top.mean - x.add, 0))}増える計算です。`,
          cust: { lead: '同じ業種の会社が、どの商品を使っているかをお伝えします。', quote: '同業の会社では、こうした使い方が増えています', note: '他社の例を根拠に、取引を広げられます。' },
          note: purpose(ctx) }]
    };
  };

  // No.51 強みが効く業種
  V[51] = function (r, ctx) {
    const { strong, rows, top } = r, second = rows[1] || top;
    const zero = rows.filter(x => x.score === 0).map(x => x.n);
    const low = rows[rows.length - 1];
    const s0 = strong[0];
    return {
      summary: [
        `強みの商品は${cnt(strong)}です。${list(strong.map(s => s.n))}`,
        `強みがいちばん効くのは、${top.n}`,
        `${top.n}では、${s0.n}を顧客の${F.pct(top.rates[0])}が買っている`,
        zero.length ? `強みの商品をまだ買っていない業種は${cnt(zero)}です。${list(zero)}` : `強みの効きがいちばん小さいのは${low.n}`],
      slides: [
        { kind: 'body', label: '結果　業種ごとの強みの効き目', h: `${top.n}には、当社の強みがいちばん効く`, unit: '（直近12か月。購入率＝買った社数÷台帳の社数）',
          pane: D.table([{ k: 'n', label: '業種' }, { k: 'ledger', label: '台帳の社数', f: v => v + '社' }, ...strong.map((s, i) => ({ k: x => x.rates[i], label: s.n + 'の購入率', f: F.pct })), { k: 'score', label: '効き目', f: F.man1, hl: 1 }], rows),
          points: [`強みの商品＝1時間あたり加工高の上位3つ`, '効き目＝商品ごとの購入率×1時間あたり加工高を、3つ足したもの', zero.length ? `${list(zero)}は、強みの商品の取引がない` : `${low.n}は、効き目がいちばん小さい`] },
        { kind: 'body', label: '結果　強みの商品の購入率', h: `${top.n}では、強みの商品を買う顧客が多い`, badge: D.badge('効き目1位', F.m1(top.score) + '万'),
          pane: `<div style="margin-top:56px">${D.heat(rows.map(x => x.n), strong.map(s => s.n), (i, j) => rows[i].rates[j], F.pct, { min: 0 })}<p style="font-size:12px;color:#555;margin:10px 0 0">${strong.map(s => `${s.n}：1時間あたり ${F.man1(s.perH)}`).join('　')}</p></div>`,
          points: ['色が濃いほど、買っている顧客が多い', `${s0.n}は1時間あたり${F.man1(s0.perH)}を稼ぐ`, `${second.n}が2位に続く`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '稼ぐ力と業種ごとの購入率を、掛け合わせる',
          boxes: D.srcBoxes(['受注', '発注', 'タイマー', '顧客台帳'], '受注番号と顧客名でつなぐ', '→ 業種ごとの購入率と、商品の1時間あたり加工高'),
          text: `直近12か月の受注${r.n}件で、商品の1時間あたり加工高と、業種ごとの購入率を出しています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　効き目の計算', h: `${top.n}の効き目は、1時間あたり${F.man1(top.score)}に当たる`,
          items: [{ title: `${top.n}の効き目`, sub: `台帳 ${top.ledger}社`, lines: [...strong.map((s, i) => `${s.n}：購入率 ${F.pct(top.rates[i])} × ${F.man1(s.perH)}`), `合計 ＝ <b style="color:var(--badge)">${F.man1(top.score)}</b>`] }, ...(r.sample ? [indEq(r.sample)] : [])], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `強みの商品を、${top.n}に重点で売る`,
          inside: [`${top.n}に、${s0.n}を重点で提案する`, `${second.n}にも、強みの商品の見本を届ける`, '強みの商品を、業種ごとの提案書にまとめる'],
          cust: { lead: `${s0.n}は、当社の機械で効率よく作れる商品です。`, quote: `${short(top.n)}の会社で、多く使っていただいています`, note: '品質と納期を約束できる商品から勧められます。' },
          note: purpose(ctx) }]
    };
  };

  // No.57 業種ごとに一緒に買われる商品
  V[57] = function (r, ctx) {
    const { rows, top, cats } = r;
    const other = [...rows].sort((a, b) => b.pairRate - a.pairRate).find(x => x.pair && x.pair !== top.pair && x !== top);
    const tv = rows.filter(x => x.pair && /タイベック/.test(x.pair)).map(x => x.n);
    const s = r.sample;
    const sOrders = s ? [s.orders.find(o => o.cat === top.pairA), s.orders.find(o => o.cat === top.pairB)].filter(Boolean) : [];
    return {
      summary: [
        `いちばん多い組み合わせは、${top.n}の「${top.pair}」`,
        `${top.n}では、${top.ledger}社中${top.pairK}社がこの2つを買っている`,
        other ? `${other.n}では「${other.pair}」が多い` : '業種ごとに、組み合わせの顔ぶれが違う',
        tv.length ? `組み合わせにタイベック製品が入る業種は${cnt(tv)}です。${list(tv)}` : '組み合わせにタイベック製品が入る業種はない'],
      slides: [
        { kind: 'body', label: '結果　業種ごとの組み合わせ', h: `${top.n}は「${top.pair}」をよく一緒に買う`, unit: '（直近12か月）',
          pane: D.table([{ k: 'n', label: '業種' }, { k: 'ledger', label: '台帳の社数', f: v => v + '社' }, { k: 'topCat', label: 'いちばん買われる商品', l: 1 }, { k: 'topRate', label: '購入率', f: F.pct }, { k: 'pair', label: 'よく一緒に買われる組み合わせ', l: 1, f: v => v || '—', hl: 1 }, { k: 'pairK', label: '両方を買った社数', f: v => v + '社' }], rows, { plainHl: 1 }),
          points: ['購入率＝その商品を買った社数÷台帳の社数', '組み合わせ＝同じ顧客が、直近12か月に両方を買ったもの', other ? `${other.n}の組み合わせは「${other.pair}」` : '組み合わせは業種ごとに違う'] },
        { kind: 'body', label: '結果　業種×商品の購入率', h: '業種ごとに、よく買われる商品の顔ぶれが違う', badge: D.badge('最多の組', F.pct(top.pairRate)),
          pane: `<div style="margin-top:70px">${D.heat(rows.map(x => x.n), cats, (i, j) => rows[i].rates[j], F.pct, { min: 0 })}</div>`,
          points: ['色が濃いほど、その商品を買う顧客が多い', `${top.n}の組み合わせは、台帳の${F.pct(top.pairRate)}が買う`, '濃い升目が2つ並ぶ業種は、組み合わせで売りやすい'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '顧客ごとに買った商品を集め、業種ごとに数える',
          boxes: D.srcBoxes(['受注', '顧客台帳'], '顧客名でつなぐ', '→ 業種×商品の購入率と、組み合わせの社数'),
          text: `直近12か月の受注${r.n}件から、顧客ごとに買った商品分類を集めています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　顧客1社の例', h: s ? `${s.cust}は、${top.pairA}と${top.pairB}の両方を買っている` : '顧客ごとに、買った商品を集める',
          items: sOrders.length ? sOrders.map(o => indEq(o)) : [{ title: '例なし', lines: ['両方を買った顧客がありません'] }], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: '業種ごとに、組み合わせの提案を作る',
          inside: [`${top.n}向けに「${top.pair}」の組み合わせを作る`, other ? `${other.n}向けに「${other.pair}」の組み合わせを作る` : 'ほかの業種の組み合わせも、半年ごとに確かめる', '片方だけ買っている顧客に、もう片方を提案する'],
          cust: { lead: `同じ業種の会社は、${top.pairA}と${top.pairB}を一緒に頼んでいます。`, quote: 'ご一緒に頼むと、手配が一度で済みます', note: '同業の例を根拠に、組み合わせで提案できます。' },
          note: purpose(ctx) }]
    };
  };

  // No.63 来年伸びそうな業種
  V[63] = function (r, ctx) {
    const { rows, top, bot, halves } = r;
    const down = rows.filter(x => x.slope < 0).map(x => x.n);
    const span = `見本データは${r.months}か月分のため、3年ではなく、半年ごと${halves.length}つの区切りで傾きを出した`;
    return {
      summary: [
        top.slope > 0 ? `伸びる向きがいちばん強いのは、${top.n}` : 'どの業種も、加工高が減る向きにある',
        `${top.n}の加工高は、半年ごとに平均${signPct(top.rel)}ずつ変わっている`,
        down.length ? `減る向きの業種は${cnt(down)}です。${list(down)}` : '減る向きの業種はない',
        `この向きが続くと、${top.n}の来年の加工高は約${F.man(top.nextYear)}`],
      slides: [
        { kind: 'body', label: '結果　業種ごとの半年ごとの加工高', h: top.slope > 0 ? `${top.n}は、来年も伸びる見込みだ` : 'どの業種も、来年は減る見込みだ', unit: '（加工高、万円）',
          pane: D.table([{ k: 'n', label: '業種' }, ...halves.map((h, i) => ({ k: x => x.vals[i], label: h.label, f: F.m0 })), { k: 'rel', label: '半年あたりの伸び', f: signPct, hl: 1 }, { k: 'nextYear', label: '来年の見込み', f: F.man }], rows),
          points: [span, '傾き＝半年ごとの加工高に直線を当てはめた増え方。平均で割って%にした', '見込みは傾きをそのまま延ばした計算で、確かなものではない'] },
        { kind: 'body', label: '結果　伸びの向きの比較', h: `${top.n}と${bot.n}で、伸びの向きが${top.slope > 0 && bot.slope < 0 ? '逆になる' : '大きく違う'}`, badge: D.badge('伸び1位', signPct(top.rel)),
          pane: `<div style="margin-top:70px">${D.hbars(rows.map(x => ({ n: x.n, v: x.rel, label: signPct(x.rel), c: x.slope >= 0 ? 'var(--c1)' : 'var(--c4)' })), { head: '半年あたりの伸び' })}</div>`,
          points: ['濃紺：増える向きの業種', '桃：減る向きの業種', '棒の長さは、伸びの強さ'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '半年ごとに区切り、業種ごとの加工高の向きを測る',
          boxes: D.srcBoxes(SRC3, '半年ごとに分ける', '→ 業種ごとの傾きと来年の見込み'),
          text: `${halves[0].label}から${halves[halves.length - 1].label}までの受注を、半年ごとに業種で足しています。`, ref: '3層目_月' },
        { kind: 'eqs', label: '出どころ　傾きの計算', h: `${top.n}は、半年ごとに${F.man(top.slope)}ずつ変わる向きだ`,
          items: [top, bot].filter((x, i, a) => a.indexOf(x) === i).map(x => ({ title: x.n, lines: [halves.map((h, i) => `${h.label}：${F.m0(x.vals[i])}`).join('、') + '（万円）', `傾き 半年あたり ${x.slope >= 0 ? '+' : '−'}${F.man(Math.abs(x.slope))}`, `来年の見込み ＝ <b style="color:var(--badge)">${F.man(x.nextYear)}</b>`] })) },
        { kind: 'act', label: '次の一手', h: `来年の重点業種を、${top.n}にする`,
          inside: [`${top.n}を、来年の営業の重点業種にする`, bot.slope < 0 ? `${bot.n}は、減っている理由を確かめる` : `${bot.n}の伸びを支える顧客を確かめる`, '半年ごとに、この見込みを直す'],
          cust: { lead: `${top.n}では、当社へのご注文が増える向きにあります。`, quote: '同じ業種の会社から、ご相談が増えています', note: '伸びている流れを、新しい会社への提案に使えます。' },
          note: purpose(ctx) }]
    };
  };

  // No.69 次に開拓すべき業種
  V[69] = function (r, ctx) {
    const { rows, top, avgPer, medCusts } = r;
    const maxPer = [...rows].sort((a, b) => b.perCust - a.perCust)[0];
    const sc = r.sampleCust;
    return {
      summary: [
        `次に開拓すべき業種は、${top.n}`,
        `${top.n}は、1社あたり年${F.man(top.perCust)}で、取引は${top.custs}社だけ`,
        r.relaxed ? '1社あたりが平均以上で、取引社数も少ない業種はない' : `1社あたりが平均以上で、取引社数が少ない業種は${cnt(r.cands)}`,
        `${top.n}で1社増えると、加工高は年に約${F.man(top.perCust)}増える`],
      slides: [
        { kind: 'body', label: '結果　業種ごとの開拓の判定', h: `${top.n}は、1社の大きさのわりに取引が少ない`, unit: '（直近12か月）',
          pane: D.table([{ k: 'n', label: '業種' }, { k: 'ledger', label: '台帳の社数', f: v => v + '社' }, { k: 'custs', label: '取引社数', f: v => v + '社' }, { k: 'perCust', label: '1社あたり加工高', f: F.man1, hl: 1 }, { k: 'vsAvg', label: '平均との比', f: F.pct }, { k: 'cand', label: '判定', f: v => v ? '<span class="tag a">開拓の候補</span>' : '—' }], rows),
          points: [`判定の条件は2つです。1社あたりが平均（${F.man(avgPer)}）以上、取引社数が中央値（${medCusts}社）以下`, r.relaxed ? `両方を満たす業種はない。取引社数が少ない業種で、1社あたりが最も大きい${top.n}を候補にした` : `候補は${cnt(r.cands)}です。${list(r.cands.map(x => x.n))}`, maxPer !== top ? `1社あたり最大の${maxPer.n}は、すでに${maxPer.custs}社と取引がある` : `${top.n}は、1社あたりも最大だ`] },
        { kind: 'body', label: '結果　取引社数と1社あたりの位置', h: '左上の業種ほど、1社取れたときの伸びしろが大きい', badge: D.badge('候補の1社あたり', F.man(top.perCust)),
          pane: `<div style="margin-top:70px">${D.scatter(rows.map(x => ({ x: x.custs, y: x.perCust / 1e4, n: x.n, label: short(x.n), c: x.cand ? '#e2579b' : '#a39bcc' })), { xl: '取引社数（社）', yl: '1社あたり加工高（万円）', mx: medCusts, my: avgPer / 1e4 })}</div>`,
          points: ['桃：開拓の候補', '縦の点線：取引社数の中央値', '横の点線：1社あたりの平均'] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: '1社あたりの大きさと、取引社数を並べて比べる',
          boxes: D.srcBoxes(SRC3, '顧客名でつなぐ', '→ 業種ごとの1社あたり加工高と取引社数'),
          text: `直近12か月の受注${r.n}件を業種ごとに足し、発注した顧客の数で割っています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　候補の計算', h: `${top.n}の1社あたりは、平均の${F.pct(top.vsAvg)}だ`,
          items: [{ title: top.n, sub: `台帳 ${top.ledger}社`, lines: [`加工高 ${F.man(top.add)} ÷ 取引社数 ${top.custs}社`, `＝ 1社あたり <b style="color:var(--badge)">${F.man1(top.perCust)}</b>`, `平均 ${F.man1(avgPer)} との比 ${F.pct(top.vsAvg)}`] },
            ...(sc ? [{ title: sc.n, sub: `${top.n}でいちばん大きい顧客`, lines: [`直近12か月の受注 ${sc.cnt}件`, `加工高 <b>${F.man1(sc.add)}</b>`] }] : [])], ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `${top.n}の会社を、開拓の名簿にする`,
          inside: [`${top.n}の会社を、開拓の名簿にまとめる`, `${top.n}の今の顧客の例を、提案書にする`, '開拓の成果を、半年後に確かめる'],
          insideNote: `${top.n}で2社増えると、加工高は年に約${F.man(top.perCust * 2)}増える計算です。`,
          cust: { lead: `${top.n}のお仕事の実績を、具体的にお見せします。`, quote: `${short(top.n)}の会社のお仕事を、お任せください`, note: '今の顧客の例を、新しい会社への根拠にできます。' },
          note: purpose(ctx) }]
    };
  };

  // No.74 タイベック製品はどの業種で稼いでいるか
  V[74] = function (r, ctx) {
    const { rows, top, topRate, lowRate, none, cats } = r;
    const same = top === topRate;
    const second = rows[1] || top;
    return {
      summary: [
        `タイベック製品がいちばん稼いでいるのは${top.n}で、加工高${F.man(top.add)}`,
        `${top.n}は、タイベック製品の加工高の${F.pct(top.share)}を占める`,
        `加工高率がいちばん高いのは${topRate.n}で、${F.pct(topRate.rate)}`,
        none.length ? `まだ買っていない業種は${cnt(none)}です。${list(none)}` : 'すべての業種が、タイベック製品を買っている'],
      slides: [
        { kind: 'body', label: '結果　タイベック製品の業種ごとの加工高', h: `タイベック製品は、${top.n}でいちばん稼いでいる`, unit: '（直近12か月）',
          pane: D.table([{ k: 'n', label: '業種' }, { k: 'cnt', label: '件数', f: v => v + '件' }, { k: 'sales', label: '売上', f: F.man }, { k: 'add', label: '加工高', f: F.man, hl: 1 }, { k: 'rate', label: '加工高率', f: F.pct }, { k: x => `${x.custs}／${x.ledger}社`, label: '買った社数' }], rows),
          points: [`タイベック製品は${cnt(cats)}です。${list(cats)}`, `タイベック製品全体の加工高率は${F.pct(r.allRate)}。ほかの商品は${F.pct(r.otherRate)}`, `${lowRate.n}は、加工高率が${F.pct(lowRate.rate)}でいちばん低い`] },
        { kind: 'body', label: '結果　加工高と加工高率の比較', h: same ? `${top.n}は、加工高も加工高率も1位だ` : '加工高の大きさと、加工高率の高さは別の順に並ぶ', badge: D.badge('1位の構成比', F.pct(top.share)),
          pane: `<div style="margin-top:70px">${D.pairBars(rows.map(x => ({ n: x.n, v1: x.add, l1: F.m0(x.add), v2: x.rate, l2: F.pct(x.rate), c1: 'var(--g)', c2: x === topRate ? 'var(--c1)' : x === lowRate ? 'var(--c4)' : 'var(--c3)' })), '加工高（万円）', '加工高率')}</div>`,
          points: ['灰：加工高の大きさ', `濃紺：加工高率1位の${topRate.n}`, `桃：加工高率がいちばん低い${lowRate.n}`] },
        { kind: 'flow', label: '出どころ　データのつなぎ方', h: 'タイベック製品の受注だけを取り出し、業種で分ける',
          boxes: D.srcBoxes(SRC3, '顧客名でつなぐ', '→ タイベック製品の業種ごとの加工高と加工高率'),
          text: `直近12か月のタイベック製品の受注${r.n}件（売上${F.man(r.sales)}）で計算しています。`, ref: '2層目_受注ごと' },
        { kind: 'eqs', label: '出どころ　受注1件の計算', h: 'タイベック製品の受注1件ごとに、業種と加工高を出す',
          items: [r.sample, r.sample2].filter((x, i, a) => x && a.indexOf(x) === i).map(o => indEq(o)), ref: '2層目_受注ごと' },
        { kind: 'act', label: '次の一手', h: `タイベック製品を、${top.n}に重点で売る`,
          inside: [`タイベック製品を、${top.n}に重点で売る`, `${second.n}にも、同じ見本を届ける`, none.length ? `${none[0]}の顧客に、見本を届ける` : `${lowRate.n}向けの値付けを見直す`],
          insideNote: `${top.n}の加工高率は${F.pct(top.rate)}で、全体の${F.pct(r.allRate)}を${top.rate >= r.allRate ? '上回ります' : '下回ります'}。`,
          cust: { lead: `${short(top.n)}の会社で、タイベック製品を多く使っていただいています。`, quote: '軽くて丈夫な袋を、名入れで作れます', note: '同じ業種の例を根拠に、勧められます。' },
          note: purpose(ctx) }]
    };
  };
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

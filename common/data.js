/* 見本データの生成（全レポート共通）
   - 前半は report_No19.html の見本データ（CUST・ORD）をそのまま写したもの。乱数の種 seed=20261209。
   - 後半で、同じ乱数の続きを使って、見積・発注の内訳・タイマー・入金・ネット販売・見本市の名刺を足す。
     前半の乱数の並びは変えないので、No.19 の数字は元のまま出る。
   - 出力は、MISなどから持ってくる「1層目の元データ」と同じ形（表ごとの配列）。本番ではここを実データに差し替える。 */
(function (IW) {
  'use strict';
  const D = 864e5;
  const ORIGIN = new Date(2024, 11, 1);
  const iso = n => { const d = new Date(ORIGIN.getTime() + Math.round(n) * D); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const dayOf = s => Math.round((new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) - ORIGIN) / D);

  function makeSampleData(seedIn) {
    // ---------- ここから report_No19.html と同じ ----------
    let seed = seedIn == null ? 20261209 : seedIn;
    const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pick = a => a[Math.floor(rnd() * a.length)]; const between = (a, b) => a + rnd() * (b - a);
    const CATS = [
      { n: '金銀・特色ポスター', q: [300, 3000], u: 190, out: .38, m: '菊全判8色機', su: 50, run: 28, alt: ['四六全判5色機', 1.6] },
      { n: '一般商業印刷', q: [1000, 20000], u: 17, out: .56, m: '四六全判5色機', su: 30, run: 5, alt: ['菊全判8色機', 0.8] },
      { n: '冊子・パンフレット', q: [500, 5000], u: 110, out: .50, m: '菊全判8色機', su: 45, run: 18, alt: ['製本・加工ライン', 1.3] },
      { n: '紙器・パッケージ', q: [500, 5000], u: 95, out: .46, m: 'レーザー加工機', su: 60, run: 24, alt: ['菊全判8色機', 1.4] },
      { n: 'ノベルティ', q: [100, 2000], u: 420, out: .40, m: 'レーザー加工機', su: 40, run: 55, alt: ['四六全判5色機', 1.5] },
      { n: 'タイベック防災バッグ', q: [100, 1500], u: 900, out: .57, m: 'レーザー加工機', su: 50, run: 70, newc: 1, alt: ['製本・加工ライン', 2.2] },
      { n: 'タイベックエコバッグ', q: [200, 2000], u: 520, out: .47, m: '四六全判5色機', su: 40, run: 45, newc: 1, alt: ['レーザー加工機', 1.3] },
      { n: '名刺・封筒', q: [200, 3000], u: 12, out: .48, m: '製本・加工ライン', su: 15, run: 4, alt: ['四六全判5色機', 0.9] }];
    const IND = [
      ['映画・エンタメ', 8, 35, 1.00, [6, 1, 4, 0, 2, 0, 0, 1]],
      ['飲食チェーン', 9, 70, .95, [1, 3, 2, 1, 5, 0, 2, 2]],
      ['介護・福祉', 7, 110, 1.02, [0, 2, 2, 0, 2, 6, 2, 2]],
      ['自治会・商店街', 9, 120, 1.00, [1, 4, 1, 0, 3, 3, 5, 1]],
      ['学校・教育', 6, 90, .98, [1, 3, 5, 0, 2, 2, 1, 2]],
      ['不動産', 6, 60, .93, [0, 6, 3, 0, 1, 0, 0, 4]],
      ['同業の印刷会社', 7, 40, .80, [2, 7, 3, 3, 0, 0, 0, 3]],
      ['メーカー', 8, 80, .97, [0, 2, 3, 6, 2, 0, 1, 1]]];
    const day = d => Math.floor((d - ORIGIN) / D);
    const CUST = [], ORD = []; let cid = 0;
    const kana = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワ';
    IND.forEach(([ind, cnt, gap, disc, w]) => {
      for (let k = 0; k < cnt; k++) {
        const size = Math.exp(between(-1, 1.6)); const favs = []; w.forEach((x, i) => { if (x > 0 && rnd() < .35 + x * .1) favs.push(i) }); if (!favs.length) favs.push(w.indexOf(Math.max(...w)));
        const c = { id: cid, name: ind.replace(/・.*/, '') + '　' + kana[cid % kana.length] + '社', ind, gap: gap * between(.7, 1.4), disc: disc * between(.95, 1.03), size, favs, pay: pick([25, 30, 30, 30, 40, 45]) + (rnd() < .15 ? between(15, 40) : 0), stop: rnd() < .1 ? between(300, 560) : 9e9 };
        CUST.push(c); cid++;
        let t = between(0, c.gap); const end = day(new Date(2026, 10, 30));
        while (t < end && t < c.stop) {
          const ci = pick(c.favs); const cat = CATS[ci];
          if (!(cat.newc && t < 365)) {
            const q = Math.round(between(cat.q[0], cat.q[1]) * Math.min(c.size, 3) * 3.2 / 10) * 10 || cat.q[0];
            const list = q * cat.u * between(.9, 1.1); const sales = Math.round(list * c.disc);
            const outside = Math.round(list * cat.out * between(.9, 1.1));
            const useAlt = rnd() < .3, mach = useAlt ? cat.alt[0] : cat.m, mul = useAlt ? cat.alt[1] : 1; const setup = cat.su * 1.5 * between(.7, 1.4), runm = cat.run * 4 * mul * q / 1000 * between(.85, 1.2);
            const inv = Math.round(t) + between(5, 12);
            ORD.push({ d: Math.round(t), c: c.id, cat: cat.n, ci, m: mach, q, sales, out: outside, add: sales - outside, min: setup + runm, su: setup, run: runm, inv, paid: inv + c.pay * between(.9, 1.15) });
          }
          t += c.gap * between(.6, 1.4);
        }
      }
    });
    ORD.forEach(o => { o.su = Math.round(o.su); o.run = Math.round(o.run); o.min = o.su + o.run });
    // ---------- ここまで report_No19.html と同じ ----------

    // ---------- ここから追加（同じ乱数の続き） ----------
    const ASOF = day(new Date(2026, 11, 9));
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const r5 = v => Math.max(5, Math.round(v / 5) * 5);
    const jno = i => 'J' + String(26000 + i);
    const CI = Object.fromEntries(CATS.map((c, i) => [c.n, i]));

    // 機械台帳（1日に稼働できる時間・年間の稼働日）
    const machines = [
      { name: '菊全判8色機', process: '印刷', hoursPerDay: 9, daysPerYear: 245 },
      { name: '四六全判5色機', process: '印刷', hoursPerDay: 8, daysPerYear: 245 },
      { name: 'レーザー加工機', process: 'レーザー加工', hoursPerDay: 8, daysPerYear: 245 },
      { name: '製本・加工ライン', process: '製本・加工', hoursPerDay: 7, daysPerYear: 245 }];
    const MACH = Object.fromEntries(machines.map(m => [m.name, m]));

    // 協力会社台帳（作業内容・基準の単価の倍率・遅れやすさ）
    const partners = [
      { name: 'A紙商事', work: '用紙', kind: '用紙', share: .6, f: 1, late: 0 },
      { name: 'B紙商事', work: '用紙', kind: '用紙', share: .4, f: 1, late: 0 },
      { name: 'Tマテリアル', work: 'タイベック資材', kind: '用紙', share: 1, f: 1, late: .2 },
      { name: 'A製版所', work: 'インキ・版', kind: 'インキ・版', share: 1, f: 1, late: 0 },
      { name: 'A製本所', work: '製本', kind: '外注', share: .5, f: 1.0, late: .2 },
      { name: 'B製本所', work: '製本', kind: '外注', share: .3, f: .9, late: .4 },
      { name: 'C製本所', work: '製本', kind: '外注', share: .2, f: 1.45, late: 1.2 },
      { name: 'A加工所', work: '加工（打抜き・貼り・箔）', kind: '外注', share: .6, f: 1.0, late: .3 },
      { name: 'B加工所', work: '加工（打抜き・貼り・箔）', kind: '外注', share: .4, f: 1.12, late: .1 },
      { name: 'A製袋所', work: '製袋', kind: '外注', share: .6, f: 1.0, late: .3, rise: .12 },
      { name: 'B製袋所', work: '製袋', kind: '外注', share: .4, f: 1.1, late: 2.3, rise: .03 },
      { name: 'A作業所', work: '組立・箱詰め', kind: '外注', share: .5, f: 1.15, late: .8 },
      { name: 'B作業所', work: '組立・箱詰め', kind: '外注', share: .35, f: 1.0, late: .6 },
      { name: 'C作業所', work: '組立・箱詰め', kind: '外注', share: .15, f: .92, late: .1 },
      { name: 'A運送', work: '配送', kind: '配送', share: .7, f: 1, late: 0 },
      { name: 'B運送', work: '配送', kind: '配送', share: .3, f: 1, late: 0 }];
    const OUTWORK = { '金銀・特色ポスター': '加工（打抜き・貼り・箔）', '一般商業印刷': '製本', '冊子・パンフレット': '製本', '紙器・パッケージ': '加工（打抜き・貼り・箔）', 'ノベルティ': '組立・箱詰め', 'タイベック防災バッグ': '製袋', 'タイベックエコバッグ': '製袋', '名刺・封筒': '加工（打抜き・貼り・箔）' };
    const SPLIT = { default: [['用紙', .45], ['インキ・版', .12], ['外注', .33], ['配送', .10]], tyvek: [['用紙', .38], ['インキ・版', .07], ['外注', .47], ['配送', .08]] };
    const choosePartner = work => { const ps = partners.filter(p => p.work === work); let x = rnd(), acc = 0; for (const p of ps) { acc += p.share; if (x < acc) return p } return ps[ps.length - 1] };
    // 外注の単価の倍率の平均（全体の金額の水準を保つために割る）
    const avgF = work => { const ps = partners.filter(p => p.work === work); return ps.reduce((s, p) => s + p.share * p.f, 0) };

    // 顧客ごとの性格（特急の多さ）
    const custExtra = CUST.map(() => ({ rush: rnd() < .12 ? between(.35, .6) : between(0, .1) }));
    // 仕様の候補
    const SPEC = {
      '金銀・特色ポスター': [['コート135kg', '特色5色'], ['マットコート135kg', '金銀＋4色'], ['コート180kg', '特色5色']],
      '一般商業印刷': [['コート90kg', '4色/4色'], ['コート73kg', '4色/1色'], ['上質70kg', '1色/1色']],
      '冊子・パンフレット': [['マットコート110kg', '4色/4色'], ['コート90kg', '4色/4色'], ['上質70kg', '4色/1色']],
      '紙器・パッケージ': [['コートボール350g', '4色'], ['コートボール400g', '4色＋特色']],
      'ノベルティ': [['アクリル板3mm', 'フルカラー'], ['コート180kg', '4色']],
      'タイベック防災バッグ': [['タイベック', '2色'], ['タイベック', '1色']],
      'タイベックエコバッグ': [['タイベック', '2色'], ['タイベック', '4色']],
      '名刺・封筒': [['上質90kg', '1色'], ['ケント200kg', '4色']] };

    const orders = [], pos = [], timers = [], quotes = [], invoices = [];
    const machBusy = Object.fromEntries(machines.map(m => [m.name, 0]));
    ORD.forEach((o, i) => {
      const no = jno(i), cx = custExtra[o.c];
      const rush = rnd() < cx.rush;
      const lead = rush ? Math.round(between(3, 6)) : Math.round(between(8, 20));
      const sp = pick(SPEC[o.cat]);
      // タイマー：待ち日数→作業日。1日に動かせる分で日数を出す
      const mc = MACH[o.m];
      const wait = rush ? Math.round(between(0, 1)) : Math.round(between(1, 4) + (o.m === '製本・加工ライン' ? between(1, 3) : 0));
      const start = o.d + wait;
      const workDays = Math.max(1, Math.ceil(o.min / (mc.hoursPerDay * 60)));
      const endD = start + workDays - 1 + Math.floor(workDays / 5) * 2;
      const overtime = Math.round(rush ? o.min * between(.15, .4) : (rnd() < .12 ? o.min * between(.03, .12) : 0));
      timers.push({ order: no, machine: o.m, process: mc.process, setupMin: o.su, runMin: o.run, startDate: iso(start), endDate: iso(endD), overtimeMin: overtime });
      // 発注の内訳：割合で分け、外注の行だけ協力会社の単価の差と上昇をつける。差額は用紙の行で吸収
      const tyvek = /タイベック/.test(o.cat);
      const split = tyvek ? SPLIT.tyvek : SPLIT.default;
      const work = OUTWORK[o.cat];
      const op = choosePartner(work);
      const yr = (o.d - 365) / 365; // 2025-12 以降で 0〜1
      const riseF = 1 + (op.rise || 0) * clamp(yr, -0.2, 1);
      const amts = split.map(([, r]) => Math.round(o.out * r));
      const oi = split.findIndex(s => s[0] === '外注');
      amts[oi] = Math.round(amts[oi] * op.f / avgF(work) * riseF * between(.97, 1.03));
      amts[0] = o.out - amts.slice(1).reduce((s, v) => s + v, 0);
      let lastDeliver = endD;
      split.forEach(([kind], k) => {
        const p = kind === '外注' ? op : kind === '用紙' ? choosePartner(tyvek ? 'タイベック資材' : '用紙') : choosePartner(kind);
        const before = kind === '外注' ? endD + Math.round(between(2, 5)) : kind === '配送' ? endD + Math.round(between(1, 3)) : start - Math.round(between(0, 2));
        const late = p.late > 0 ? Math.max(0, Math.round(p.late * between(0, 2) - .3)) : 0;
        const promised = Math.max(o.d + 1, before);
        const delivered = promised + late;
        if (kind === '外注' || kind === '配送') lastDeliver = Math.max(lastDeliver, delivered);
        pos.push({ order: no, partner: p.name, kind, work: p.work, qty: o.q, amount: amts[k], unitPrice: +(amts[k] / o.q).toFixed(2), promisedDate: iso(promised), deliveredDate: delivered <= ASOF ? iso(delivered) : null });
      });
      const due = o.d + lead + (lastDeliver - o.d > lead + 3 ? Math.round(between(0, 3)) : 0);
      const deliv = lastDeliver;
      orders.push({ no, cust: CUST[o.c].name, orderDate: iso(o.d), dueDate: iso(due), deliveredDate: deliv <= ASOF ? iso(deliv) : null, cat: o.cat, qty: o.q, sales: o.sales, paper: sp[0], colors: sp[1], rush });
      // 入金
      invoices.push({ order: no, cust: CUST[o.c].name, invoiceDate: iso(o.inv), amount: o.sales, paidDate: o.paid <= ASOF ? iso(o.paid) : null });
      machBusy[o.m] += o.min;
    });

    // 見積：受注した見積（1受注に1件）と、失注・回答待ちの見積
    const WIN = { '映画・エンタメ': .55, '飲食チェーン': .45, '介護・福祉': .6, '自治会・商店街': .65, '学校・教育': .5, '不動産': .4, '同業の印刷会社': .3, 'メーカー': .35 };
    const RESP = { '金銀・特色ポスター': 2.5, '一般商業印刷': 1, '冊子・パンフレット': 2, '紙器・パッケージ': 4, 'ノベルティ': 3, 'タイベック防災バッグ': 3.5, 'タイベックエコバッグ': 2.5, '名刺・封筒': .5 };
    const TBIAS = { '紙器・パッケージ': 1.3, 'ノベルティ': 1.15, '冊子・パンフレット': 1.05, 'タイベック防災バッグ': 1.1 };
    const MBIAS = { '製本・加工ライン': 1.35 };
    const PRICE_UP = { cat: '冊子・パンフレット', date: '2026-02-01', rate: .05 };
    const PRICE_LOSS = .55; // 値上げした商品の受注1件につき、別に失注が出る割合
    // 見積の揺れと外部支払いのずれを、商品ごとに変えるための別の乱数（元の乱数の並びは変えない）
    let seed2 = (seedIn == null ? 20261209 : seedIn) ^ 0x5bd1e995;
    const rnd2 = () => { seed2 |= 0; seed2 = seed2 + 0x6D2B79F5 | 0; let t = Math.imul(seed2 ^ seed2 >>> 15, 1 | seed2); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const btw2 = (a, b) => a + rnd2() * (b - a);
    // 1個あたり見積額の揺れ：名刺・封筒は料金表どおりで小さく、一般商業印刷・紙器は案件ごとの見積で大きい
    const SPREAD = { '名刺・封筒': .02, '一般商業印刷': .38, '紙器・パッケージ': .38, '金銀・特色ポスター': .14, '冊子・パンフレット': .14, 'ノベルティ': .12, 'タイベック防災バッグ': .1, 'タイベックエコバッグ': .1 };
    const WON_D = { '名刺・封筒': [0, .01], '一般商業印刷': [0, .14], '紙器・パッケージ': [0, .14] };
    // 実際の外部支払額÷見積の外部支払額：名刺・封筒はほぼ見込みどおり、紙器・一般商業印刷は上振れしやすい
    const OUTF = { '名刺・封筒': [.99, 1.02], '一般商業印刷': [1.02, 1.3], '紙器・パッケージ': [1.05, 1.42], '冊子・パンフレット': [.98, 1.14], '金銀・特色ポスター': [.97, 1.1], 'ノベルティ': [.98, 1.12], 'タイベック防災バッグ': [.98, 1.08], 'タイベックエコバッグ': [.98, 1.08] };
    let qn = 0;
    const qno = () => 'Q' + String(50000 + (qn++));
    const qList = [];
    ORD.forEach((o, i) => {
      const c = CUST[o.c];
      const req = Math.max(-25, o.d - Math.round(between(4, 21)));
      const resp = Math.max(0, Math.round(RESP[o.cat] * between(.5, 1.6) * (o.d >= 365 ? .85 : 1)));
      const d0 = between(0, .06), wd = WON_D[o.cat];
      const d = clamp(1 - c.disc + (wd ? (o.cat === '名刺・封筒' ? 0 : d0) + btw2(wd[0], wd[1]) : d0), 0, .45);
      const amount = Math.round(o.sales / (1 - d) / 100) * 100;
      const estMin = r5(o.min / ((TBIAS[o.cat] || 1) * (MBIAS[o.m] || 1) * between(.88, 1.12)));
      const of0 = between(.98, 1.14), of = OUTF[o.cat];
      const estOut = Math.round(o.out / (of ? btw2(of[0], of[1]) : of0) / 100) * 100;
      qList.push({ req, cust: c.name, cat: o.cat, qty: o.q, amount, estMin, estOut, resp, status: '受注', order: jno(i) });
      // 失注した見積（業種ごとの受注率、前年は低め）
      const p = clamp(WIN[c.ind] - (o.d < 365 ? .07 : 0) + between(-.05, .05), .15, .85);
      let guard = 0;
      while (rnd() > p && guard++ < 6) {
        const ci = rnd() < .75 ? pick(c.favs) : Math.floor(rnd() * CATS.length);
        const cat = CATS[ci];
        if (cat.newc && o.d < 365) continue;
        const q = Math.round(between(cat.q[0], cat.q[1]) * Math.min(c.size, 3) * 3.2 / 10) * 10 || cat.q[0];
        const upF = (cat.n === PRICE_UP.cat && o.d >= dayOf(PRICE_UP.date)) ? 1 + PRICE_UP.rate : 1;
        const n0 = between(.95, 1.2), sp = SPREAD[cat.n];
        const vol = sp > .2 ? Math.pow(q / ((cat.q[0] + cat.q[1]) / 2 * 3.2), -.18) : 1; // 部数が多いほど1個あたりは安い
        const amt = Math.max(100, Math.round(q * cat.u * 1.07 * vol * (1 + btw2(-sp, sp)) * upF / 100) * 100);
        const r = Math.max(0, req + Math.round(between(-30, 30)));
        if (r > ASOF - 20 || r < -25) continue;
        const min = cat.su * 1.5 + cat.run * 4 * q / 1000;
        qList.push({ req: r, cust: c.name, cat: cat.n, qty: q, amount: amt, estMin: r5(min), estOut: Math.round(amt * cat.out / 100) * 100, resp: Math.max(0, Math.round(RESP[cat.n] * between(.6, 2.2) * (r >= 365 ? .85 : 1))), status: '失注', order: null });
      }
    });
    // 値上げの後は、値上げした商品の見積で、競合に負けるものが少し増える（受注率が少し下がる）
    ORD.forEach(o => {
      if (o.cat !== PRICE_UP.cat || o.d < dayOf(PRICE_UP.date) || rnd2() > PRICE_LOSS) return;
      const c = CUST[o.c], cat = CATS[o.ci];
      const q = Math.round(o.q * btw2(.7, 1.3) / 10) * 10 || cat.q[0];
      const r = Math.max(dayOf(PRICE_UP.date), o.d - Math.round(btw2(0, 25)));
      if (r > ASOF - 20) return;
      const amt = Math.round(q * cat.u * 1.07 * (1 + btw2(-SPREAD[cat.n], SPREAD[cat.n])) * (1 + PRICE_UP.rate) / 100) * 100;
      qList.push({ req: r, cust: c.name, cat: cat.n, qty: q, amount: amt, estMin: r5(cat.su * 1.5 + cat.run * 4 * q / 1000), estOut: Math.round(amt * cat.out / 100) * 100, resp: Math.max(0, Math.round(RESP[cat.n] * btw2(.6, 2.2) * .85)), status: '失注', order: null });
    });
    const recent = CUST.filter(c => ORD.some(o => o.c === c.id && o.d >= 600));
    // 受注残：12月1日〜9日に受けて、まだ機械にかけていない受注（タイマーの記録はまだない）
    const D1 = dayOf('2026-12-01');
    for (let k = 0; k < 9; k++) { // ふだんの受注の速さ（1日あたり約0.85件）に合わせる
      const c = pick(recent); const cat = CATS[pick(c.favs)];
      const t = D1 + Math.floor(between(0, ASOF - D1 + 1));
      const q = Math.round(between(cat.q[0], cat.q[1]) * Math.min(c.size, 3) * 3.2 / 10) * 10 || cat.q[0];
      const list = q * cat.u * between(.9, 1.1); const sales = Math.round(list * c.disc);
      const outside = Math.round(list * cat.out * between(.9, 1.1));
      const useAlt = rnd() < .3, mach = useAlt ? cat.alt[0] : cat.m, mul = useAlt ? cat.alt[1] : 1;
      const estMin = r5(cat.su * 1.5 + cat.run * 4 * mul * q / 1000);
      const no = jno(ORD.length + k);
      const rush = rnd() < custExtra[c.id].rush;
      const due = t + (rush ? Math.round(between(3, 6)) : Math.round(between(8, 20)));
      const sp = pick(SPEC[cat.n]);
      orders.push({ no, cust: c.name, orderDate: iso(t), dueDate: iso(due), deliveredDate: null, cat: cat.n, qty: q, sales, paper: sp[0], colors: sp[1], rush, backlog: true, plannedMachine: mach });
      const tyvek = /タイベック/.test(cat.n); const split = tyvek ? SPLIT.tyvek : SPLIT.default;
      const amts = split.map(([, r]) => Math.round(outside * r)); amts[0] = outside - amts.slice(1).reduce((s, v) => s + v, 0);
      split.forEach(([kind], j) => {
        const p = kind === '外注' ? choosePartner(OUTWORK[cat.n]) : kind === '用紙' ? choosePartner(tyvek ? 'タイベック資材' : '用紙') : choosePartner(kind);
        pos.push({ order: no, partner: p.name, kind, work: p.work, qty: q, amount: amts[j], unitPrice: +(amts[j] / q).toFixed(2), promisedDate: iso(t + Math.round(between(2, 9))), deliveredDate: null });
      });
      const d = clamp(1 - c.disc + between(0, .06), 0, .4);
      qList.push({ req: t - Math.round(between(3, 12)), cust: c.name, cat: cat.n, qty: q, amount: Math.round(sales / (1 - d) / 100) * 100, estMin, estOut: Math.round(outside / between(.98, 1.14) / 100) * 100, resp: Math.max(0, Math.round(RESP[cat.n] * between(.5, 1.4) * .85)), status: '受注', order: no });
    }
    // 回答待ちの見積（12月の見込み）
    for (let k = 0; k < 18; k++) {
      const c = pick(recent); const cat = CATS[pick(c.favs)];
      const q = Math.round(between(cat.q[0], cat.q[1]) * Math.min(c.size, 3) * 3.2 / 10) * 10 || cat.q[0];
      const amt = Math.round(q * cat.u * c.disc * between(.95, 1.15) / 100) * 100;
      const r = ASOF - Math.round(between(1, 14));
      qList.push({ req: r, cust: c.name, cat: cat.n, qty: q, amount: amt, estMin: r5(cat.su * 1.5 + cat.run * 4 * q / 1000), estOut: Math.round(amt * cat.out / 100) * 100, resp: Math.round(between(0, 3)), status: '回答待ち', order: null });
    }
    qList.sort((a, b) => a.req - b.req).forEach(q => {
      const ans = Math.min(ASOF, q.req + q.resp);
      quotes.push({ no: qno(), cust: q.cust, cat: q.cat, qty: q.qty, amount: q.amount, estMin: q.estMin, estOut: q.estOut, requestDate: iso(q.req), answerDate: iso(ans), status: q.status, order: q.order });
    });

    // ネット販売（2025年4月から。購入者の多くは個人）
    const WEBITEMS = [
      ['タイベックエコバッグ（無地）', 'タイベックエコバッグ', 1980, 5], ['タイベックエコバッグ（名入れ）', 'タイベックエコバッグ', 2600, 3],
      ['タイベック防災バッグ', 'タイベック防災バッグ', 4800, 2], ['アクリルキーホルダー', 'ノベルティ', 900, 3],
      ['少部数ポスター', '金銀・特色ポスター', 3500, 1], ['名刺100枚', '名刺・封筒', 2200, 2]];
    const web = [];
    const wsum = WEBITEMS.reduce((s, w) => s + w[3], 0);
    for (let t = dayOf('2025-04-01'); t <= dayOf('2026-11-30'); t += between(.5, 2.4)) {
      let x = rnd() * wsum, it = WEBITEMS[0];
      for (const w of WEBITEMS) { x -= w[3]; if (x < 0) { it = w; break } }
      const q = Math.ceil(between(1, it[1] === 'ノベルティ' ? 20 : 6));
      const biz = rnd() < .08 ? pick(CUST).name : null;
      web.push({ orderDate: iso(t), item: it[0], cat: it[1], qty: q, amount: q * it[2], buyer: biz || '個人', buyerType: biz ? '法人' : '個人' });
    }

    // 見本市の名刺（紙を入力したもの。表記ゆれあり）
    // 見本市から取引になる会社は、取引のない会社101社のうち10〜15社ほど
    const shows = [['販促品の見本市', '2025-01-22'], ['防災用品の見本市', '2025-06-11']];
    const PROSPECTS = 101;
    const cards = [];
    const firstOrder = {}; ORD.forEach(o => { if (firstOrder[o.c] == null || o.d < firstOrder[o.c]) firstOrder[o.c] = o.d });
    const variant = n => pick([n, n.replace('　', ' '), '株式会社' + n.replace('　', ''), n.replace('　', '') + '（本社）']);
    const pkana = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめも';
    const PIND = ['介護・福祉', '自治会・商店街', '学校・教育', 'メーカー', '飲食チェーン', '不動産'];
    const metNew = new Set();
    shows.forEach(([sname, sdate]) => {
      const sd = dayOf(sdate);
      // 取引のある顧客と、その後に取引が始まった顧客も混ざる
      CUST.forEach(c => {
        const later = firstOrder[c.id] != null && firstOrder[c.id] > sd + 7;
        const prob = later ? (metNew.has(c.id) ? .3 : .55) : .1;
        if (rnd() < prob) { cards.push({ company: variant(c.name), date: sdate, show: sname }); if (later) metNew.add(c.id) }
      });
    });
    // 取引にならなかった会社（2つの見本市に振り分ける）
    let pc = 0;
    const nNone = PROSPECTS - metNew.size;
    for (let k = 0; k < nNone; k++) {
      const [sname, sdate] = shows[k < Math.round(nNone * .48) ? 0 : 1], ind = pick(PIND);
      cards.push({ company: ind.replace(/・.*/, '') + '　' + pkana[pc % pkana.length] + (pc >= pkana.length ? String(Math.floor(pc / pkana.length) + 1) : '') + '会', date: sdate, show: sname }); pc++;
    }

    const customers = CUST.map((c, i) => ({ name: c.name, ind: c.ind, payTerms: Math.round(c.pay) }));
    return {
      seed: seedIn == null ? 20261209 : seedIn,
      asOf: iso(ASOF), firstDate: iso(0), lastDate: '2026-11-30',
      customers, machines: machines.map(m => ({ name: m.name, process: m.process, hoursPerDay: m.hoursPerDay, daysPerYear: m.daysPerYear })),
      partners: partners.map(p => ({ name: p.name, work: p.work, kind: p.kind })),
      orders, pos, timers, quotes, invoices, web, cards,
      priceRevisions: [PRICE_UP],
      segments: { '受託の印刷': ['金銀・特色ポスター', '一般商業印刷', '冊子・パンフレット', '紙器・パッケージ', '名刺・封筒'], '商品（タイベック製品・ノベルティなど）': ['ノベルティ', 'タイベック防災バッグ', 'タイベックエコバッグ'] },
      categories: CATS.map(c => c.n), industries: IND.map(x => x[0]),
      _raw: { CUST, ORD } // No.19 の元の形（確認用）
    };
  }

  IW.dates = { ORIGIN, iso, dayOf };
  IW.makeSampleData = makeSampleData;
})(typeof globalThis !== 'undefined' ? (globalThis.IW = globalThis.IW || {}) : (window.IW = window.IW || {}));

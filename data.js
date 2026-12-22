// 時効のきほんの問題を作る（ブラウザと node の両方で使う）。
// 中身は、民法の時効の条文（下の SRC。e-Gov 法令検索で 2026-11-17 に読んだ。2026-06-24 施行の版）に書いてあることだけ。
// 1問は、お金の貸し借り・代金・事故などの場面を見て、民法どおりの答え（何年で時効になるか・いつ満ちるか・止まる・振り出しに戻る・援用）を選ぶ。正解したら2段目「これは、どの決まり？」を選ぶ。
// 2020年3月までにできた権利の前の決まり（商事5年・職業別の短い時効など）、一人ずつの事情（いつ知ったか）の判断は答えにしない。
// 人の名前・金額・年は作り話。乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。
// KINDS・言い回しの並びは最後に足すだけにする（並べ替え・削除をすると過去の日の問題が変わる）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const LAW = "https://laws.e-gov.go.jp/law/129AC0000000089";

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    m145: ["民法 第145条（時効の援用）", LAW],
    m146: ["民法 第146条（時効の利益の放棄）", LAW],
    m147: ["民法 第147条（裁判上の請求等による時効の完成猶予及び更新）", LAW],
    m150: ["民法 第150条（催告による時効の完成猶予）", LAW],
    m151: ["民法 第151条（協議を行う旨の合意による時効の完成猶予）", LAW],
    m152: ["民法 第152条（承認による時効の更新）", LAW],
    m162: ["民法 第162条（所有権の取得時効）", LAW],
    m166: ["民法 第166条（債権等の消滅時効）", LAW],
    m167: ["民法 第167条（人の生命又は身体の侵害による損害賠償請求権の消滅時効）", LAW],
    m169: ["民法 第169条（判決で確定した権利の消滅時効）", LAW],
    m724: ["民法 第724条（不法行為による損害賠償請求権の消滅時効）", LAW],
    m7242: ["民法 第724条の2（人の生命又は身体を害する不法行為による損害賠償請求権の消滅時効）", LAW],
  };

  // 2段目「これは、どの決まり？」の5つ
  const GROUPS = {
    nensu: { name: "時効の長さ", sub: "何年で時効になる？" },
    kisan: { name: "いつから数える？", sub: "知った時・使える時・事故の時" },
    yuyo: { name: "完成猶予（止まる）", sub: "裁判・催告・話し合いの合意" },
    koshin: { name: "更新（振り出し）", sub: "認めた・判決が確定した" },
    engo: { name: "援用と放棄", sub: "時効を使うには" },
  };
  const GRP_WHY = {
    nensu: "お金などの債権は、知った時から5年・使える時から10年（第166条）。事故の損害は知った時から3年、けがなら5年です（第724条・第724条の2）。",
    kisan: "「知った時から」と「使える時（事故の時）から」の2つを数え、早く満ちるほうで時効になります（第166条・第724条）。",
    yuyo: "完成猶予は、決まった時まで時効が完成しないことです。裁判・催告・書面の協議の合意で止まります（第147条・第150条・第151条）。",
    koshin: "更新は、時効がその時から新しく進み直すことです。相手が認めた時や、判決で権利が確定した時です（第147条第2項・第152条）。",
    engo: "時効は、使うと言わなければ（援用）裁判で使われません（第145条）。前もって時効を使わないと約束することはできません（第146条）。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:freshTag:begin（shared-workflows の template/parts/data/freshTag.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function freshTag(tag, from) { const m = /\|(\d{4}-\d\d-\d\d):/.exec(String(tag || "")); return !m || m[1] >= from; }
  // part:freshTag:end
  // part:wrongByRank:begin（shared-workflows の template/parts/data/wrongByRank.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByRank(R, ans, pool, n) { const u = [...new Set(pool)].filter((v) => v !== ans), lo = u.filter((v) => v < ans), hi = u.filter((v) => v > ans); if (lo.length + hi.length < n) return pickN(R, u, n); const a = Math.max(0, n - hi.length), b = Math.min(n, lo.length), r = a + Math.floor(R() * (b - a + 1)); return [...pickN(R, lo, r), ...pickN(R, hi, n - r)]; }
  // part:wrongByRank:end
  const MEDIA = { nensu: "何年？", kisan: "いつから？", yuyo: "止まる？", koshin: "振り出し？", engo: "使うには？" };
  const WHO = ["Aさん", "Bさん", "Cさん", "Dさん"];
  const LEND = ["友だちに貸したお金", "売った車の代金", "立てかえたお金", "仕事の代金"];
  const THING = ["自転車", "車", "スマホ", "家の窓"];
  const nOpt = (lv) => (lv === 0 ? 3 : 4);
  // 2026-12-24 以降の日と練習：選び肢が数（「3年」など）なら、正解より小さい選び肢の数を同じ割合で決める（正解が大きさの真ん中に集まる偏り 71/117 を直す）。過去の日は変えない
  const FRESH_FROM = "2026-12-24";
  let freshNow = false;
  const numOf = (o) => { const ms = String(o).match(/\d+/g); return ms && ms.length === 1 ? Number(ms[0]) : NaN; };
  function choose(R, lv, ans, pool) {
    const u = [...new Set(pool)].filter((x) => x !== ans), vals = [ans, ...u].map(numOf);
    const wrong = freshNow && vals.every((v) => !isNaN(v)) && new Set(vals).size === vals.length
      ? wrongByRank(R, numOf(ans), u.map(numOf), nOpt(lv) - 1).map((v) => u.find((x) => numOf(x) === v))
      : pickN(R, u, nOpt(lv) - 1);
    return shuffle(R, [ans, ...wrong]);
  }
  const ym = (y, m) => `${y}年${m}月`;
  const KINDS = [];
  const K = (id, lv, grp, media, name, look, key, why, src, make) => KINDS.push({ id, lv, grp, media, name, look, key, why, src, make });

  // ---- やさしい ----
  K("ippan5", 0, "nensu", "nensu", "お金の請求は知ってから5年", "受け取れる日を知っていれば、そこから数えます。", "お金を受け取る権利（債権）は、使えると知った時から5年使わないと時効になります。",
    "債権は、債権者が権利を行使できることを知った時から5年間行使しないとき、時効によって消滅します（第166条第1項第1号）。", ["m166"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), y = ri(R, 2021, 2025), ans = "5年", o = choose(R, lv, ans, ["3年", "10年", "20年", "1年"]);
      return { q: `${WHO[w]}は${LEND[l]}を${y}年の決めた日に受け取るはずだった。その日を知っている。知った時から何年で時効？`, opts: o, ans, v: `${l}.${y}.${w}:${o.join(".")}`, a: {} }; });
  K("fuho3", 0, "nensu", "nensu", "物をこわされたら知ってから3年", "事故の損害は、損害と相手を知った時から数えます。", "物をこわされた損害の賠償は、損害と相手を知った時から3年で時効になります。",
    "不法行為の損害賠償の請求権は、被害者が損害及び加害者を知った時から3年間行使しないとき、時効によって消滅します（第724条第1号）。", ["m724"],
    (R, lv) => { const w = ri(R, 0, 3), t = ri(R, 0, 3), y = ri(R, 2021, 2025), ans = "3年", o = choose(R, lv, ans, ["5年", "10年", "20年", "1年"]);
      return { q: `${WHO[w]}は${y}年に${THING[t]}を人にこわされた（けがはない）。相手もすぐ分かった。知った時から何年で時効？`, opts: o, ans, v: `${t}.${y}.${w}:${o.join(".")}`, a: {} }; });
  K("kega5", 0, "nensu", "nensu", "けがの損害は知ってから5年", "人の体や命の損害は、物より長く守られます。", "けが（人の生命・身体）の損害賠償は、損害と相手を知った時から5年で時効になります。",
    "人の生命又は身体を害する不法行為では、第724条第1号の「3年間」が「5年間」になります（第724条の2）。", ["m7242", "m724"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 2), y = ri(R, 2021, 2025), sc = ["自転車にぶつけられて", "車にぶつけられて", "看板が落ちてきて"][si], ans = "5年",
        o = choose(R, lv, ans, ["3年", "1年", "20年", "10年"]);
      return { q: `${WHO[w]}は${y}年に${sc}けがをした。相手もすぐ分かった。けがの損害の賠償は、知った時から何年で時効？`, opts: o, ans, v: `${si}.${y}.${w}:${o.join(".")}`, a: {} }; });
  K("engo", 0, "engo", "engo", "時効は援用して使う", "期間が過ぎても、使うと言わなければ裁判で使われません。", "時効は、当事者が使うと言わなければ（援用）、裁判所はそれで裁判をしません。",
    "時効は、当事者（保証人なども含む）が援用しなければ、裁判所がこれによって裁判をすることができません（第145条）。", ["m145"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), n = ri(R, 6, 9), ans = "援用しないと時効で裁判されない",
        o = choose(R, lv, ans, ["裁判所が自分から時効にする", "期間が過ぎたので必ず払わなくてよい", "相手の許しが要る", "役所に届けると時効になる"]);
      return { q: `${WHO[w]}は${LEND[l]}を${n}年前から請求されていない。今、裁判で請求された。時効はどうなる？`, opts: o, ans, v: `${l}.${n}.${w}:${o.join(".")}`, a: {} }; });
  K("hokiMae", 0, "engo", "engo", "前もって時効を捨てられない", "契約のときに「時効を使わない」と決めても効きません。", "時効の利益は、あらかじめ放棄（前もって捨てる）できません。",
    "時効の利益は、あらかじめ放棄することができません（第146条）。契約に「時効を使わない」と書いても、その約束で時効を使えなくはなりません。", ["m146"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), y = ri(R, 2022, 2025), ans = "前もって放棄はできない",
        o = choose(R, lv, ans, ["約束どおり時効を使えない", "10年たてば使える", "書面なら放棄できる", "相手が決める"]);
      return { q: `${WHO[w]}は${y}年、${LEND[l]}の契約で「時効は使いません」と前もって約束させられた。この約束は？`, opts: o, ans, v: `${l}.${y}.${w}:${o.join(".")}`, a: {} }; });
  K("saiban", 0, "yuyo", "yuyo", "裁判を起こすと止まる", "裁判をしているあいだは、時効は完成しません。", "裁判上の請求をすると、それが終わるまで時効は完成しません（完成猶予）。",
    "裁判上の請求などがあれば、その事由が終了するまでの間は、時効は完成しません（第147条第1項）。", ["m147"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), m = ri(R, 1, 4), ans = "裁判が終わるまで完成しない",
        o = choose(R, lv, ans, ["止まらずに、そのまま完成する", "裁判のあいだも進んで完成する", "もう二度と時効にならない", "1か月だけ止まり、また進む"]);
      return { q: `${WHO[w]}の${LEND[l]}の時効は、あと${m}か月で満ちる。${WHO[w]}は今、裁判で請求した。時効は？`, opts: o, ans, v: `${l}.${m}.${w}:${o.join(".")}`, a: {} }; });

  // ---- ふつう ----
  K("kyakkan10", 1, "kisan", "kisan", "知らなくても使える時から10年", "知らないままでも、使える時から10年で時効になります。", "権利を使えることを知らなくても、使える時から10年使わないと時効になります。",
    "債権は、権利を行使することができる時から10年間行使しないときも、時効によって消滅します（第166条第1項第2号）。", ["m166"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), y = ri(R, 2021, 2025), ans = "使える時から10年", o = choose(R, lv, ans, ["知るまで時効にならない", "使える時から5年", "使える時から20年", "使える時から3年"]);
      return { q: `${WHO[w]}は${LEND[l]}を${y}年に受け取れるはずだったのに、その日が来たと知らずにいる。時効は？`, opts: o, ans, v: `${l}.${y}.${w}:${o.join(".")}`, a: {} }; });
  K("seimei20", 1, "nensu", "nensu", "けがの損害は使える時から20年", "知らないままでも、事故やけがの時から20年で時効です。", "命や体の損害の賠償は、知らなくても、事故の時（使える時）から20年で時効になります。",
    "不法行為の損害賠償は、不法行為の時から20年で時効になります（第724条第2号）。人の生命・身体の侵害は、契約の責任でも使える時から20年です（第167条）。", ["m724", "m167"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 3), sc = ["事故でけがをした。相手は分からないまま", "ひき逃げでけがをした。相手は見つからないまま", "看板が落ちてきてけがをした。だれの物か分からないまま", "自転車にぶつけられてけがをした。相手は名乗らないまま"][si], ans = "20年",
        o = choose(R, lv, ans, ["5年", "3年", "10年", "時効はない"]);
      return { q: `${WHO[w]}は${sc}。事故の時から何年で時効？`, opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: {} }; });
  K("manki", 1, "kisan", "kisan", "5年が満ちる月", "知った月から、5年後の同じ月です。", "受け取る日を知っていれば、その日から5年で満ちます。年を数えるだけで出ます。",
    "債権は、行使できることを知った時から5年間行使しないとき、時効によって消滅します（第166条第1項第1号）。", ["m166"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), y = ri(R, 2021, 2026), m = ri(R, 1, 12), ans = ym(y + 5, m),
        o = choose(R, lv, ans, [ym(y + 3, m), ym(y + 10, m), ym(y + 20, m), ym(y + 1, m), ym(y + 6, m)]);
      return { q: `${WHO[w]}は${LEND[l]}を${ym(y, m)}の決めた日に受け取るはずで、その日を知っていた。何もしないと、時効が満ちるのは？`, opts: o, ans, v: `${l}.${y}.${m}.${w}:${o.join(".")}`, a: { y, m } }; });
  K("saikoku", 1, "yuyo", "yuyo", "催告は6か月止まる", "裁判の前の「払って」という請求でも、少し止まります。", "催告（払ってと請求する）をすると、その時から6か月は時効が完成しません。",
    "催告があったときは、その時から6か月を経過するまでの間は、時効は完成しません（第150条第1項）。", ["m150"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), d = ri(R, 1, 3), ans = "催告から6か月は完成しない",
        o = choose(R, lv, ans, ["催告から1年は完成しない", "振り出しから数え直す", "何も変わらない", "催告から3か月は完成しない", "二度と時効にならない"]);
      return { q: `${WHO[w]}の${LEND[l]}の時効が、あと${d}週間で満ちる。${WHO[w]}は手紙で「払って」と催告した。時効は？`, opts: o, ans, v: `${l}.${d}.${w}:${o.join(".")}`, a: {} }; });
  K("saisaikoku", 1, "yuyo", "yuyo", "2回目の催告ではのびない", "催告で止まっているあいだの催告は、効きません。", "催告で時効が止まっているあいだに、もう一度催告しても、さらにのびません。",
    "催告によって時効の完成が猶予されている間にされた再度の催告は、完成猶予の効力を有しません（第150条第2項）。", ["m150"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), m = ri(R, 2, 5), ans = "のびない（2回目は効かない）",
        o = choose(R, lv, ans, ["また6か月のびる", "振り出しから数え直す", "1年のびる", "催告のたびに3か月のびる"]);
      return { q: `${WHO[w]}は${LEND[l]}を催告し、時効が止まっている。${m}か月後、もう一度催告した。時効は？`, opts: o, ans, v: `${l}.${m}.${w}:${o.join(".")}`, a: {} }; });
  K("shonin", 1, "koshin", "koshin", "相手が認めると振り出し", "借りていると認めた時から、時効は数え直しです。", "相手が「借りている」と権利を認めると（承認）、その時から時効は新しく進み直します。",
    "時効は、権利の承認があったときは、その時から新たにその進行を始めます（第152条第1項）。", ["m152"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), n = ri(R, 2, 4), si = ri(R, 0, 1), how = ["「借りています、待って」と書いた手紙を出した", "「まだ払っていません」と書面で認めた"][si], ans = "認めた時から新しく進む",
        o = choose(R, lv, ans, ["何も変わらない", "6か月だけ止まる", "もう時効にならない", "前の期間に1年足す"]);
      return { q: `${WHO[w]}の${LEND[l]}の時効は${n}年進んでいた。相手が${how}。時効は？`, opts: o, ans, v: `${l}.${n}.${si}.${w}:${o.join(".")}`, a: {} }; });
  K("kyogi", 1, "yuyo", "yuyo", "書面の協議の合意で止まる", "話し合うと書面で合意すると、1年まで止まります。", "話し合う（協議）と書面で合意すると、合意から1年（それより短い期間を決めたらその期間）まで止まります。",
    "協議を行う旨の合意が書面でされたときは、合意から1年、または1年未満で決めた協議の期間を経過するまでのいずれか早い時まで、時効は完成しません（第151条第1項）。", ["m151"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), k = ri(R, 0, 3), per = [0, 6, 8, 18][k], ans = per && per < 12 ? `合意から${per}か月まで` : "合意から1年まで",
        o = choose(R, lv, ans, ["合意から1年まで", `合意から${per || 6}か月まで`, "合意から3年まで", "合意から6年まで", "止まらない", `合意から${per ? per + 1 : 2}年まで`]);
      return { q: `${WHO[w]}と相手は${LEND[l]}について話し合うと書面で合意した。${per ? `話し合う期間は${per}か月と決めた。` : "期間は決めていない。"}時効が完成しないのは？`, opts: o, ans, v: `${l}.${k}.${w}:${o.join(".")}`, a: { per } }; });
  K("hanketsu10", 1, "nensu", "nensu", "判決で確定すると10年", "もとが5年でも、判決で確定すれば10年です。", "判決で確定した権利は、もとの時効が10年より短くても、時効の期間は10年になります。",
    "確定判決などで確定した権利は、10年より短い時効期間の定めがあっても、その時効期間は10年です（第169条第1項）。", ["m169"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), y = ri(R, 2022, 2026), ans = "10年", o = choose(R, lv, ans, ["5年", "3年", "20年", "時効はない"]);
      return { q: `${WHO[w]}は${LEND[l]}（知った時から5年の時効）を裁判で請求し、${y}年に勝つ判決が確定した。確定後の時効の期間は？`, opts: o, ans, v: `${l}.${y}.${w}:${o.join(".")}`, a: {} }; });
  K("shutoku", 1, "nensu", "nensu", "取得時効は20年か10年", "自分の物と思って占有し、知らず落ち度もなければ10年。", "他人の物でも、自分の物として平穏・公然に占有すると20年で所有権を取得。始めに善意・無過失なら10年。",
    "所有の意思をもって平穏・公然に他人の物を占有すると20年で所有権を取得します。占有の開始の時に善意・無過失なら10年です（第162条）。", ["m162"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 3), good = si < 2, sc = ["隣の土地の一部を自分の土地と信じて使い始めた（調べても分からず、落ち度はない）", "買った土地にふくまれると信じて隣の庭を使い始めた（落ち度はない）", "他人の土地と知りながら、隣の空き地を使い始めた", "隣の人の土地と知っていたが、畑として使い始めた"][si],
        ans = good ? "10年" : "20年", o = choose(R, lv, ans, ["10年", "20年", "5年", "3年", "取得できない"]);
      return { q: `${WHO[w]}は${sc}。自分の物として平穏・公然に使い続けると、何年で所有権を取得できる？`, opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: { good } }; });

  // ---- むずかしい ----
  K("fuhoKisan", 2, "kisan", "kisan", "早く満ちるほうで時効", "知った時から3年（けがは5年）と、事故から20年の早いほう。", "事故の損害は「知った時から3年（けがは5年）」と「事故の時から20年」の、早く満ちるほうで時効です。",
    "不法行為の損害賠償は、損害と加害者を知った時から3年（生命・身体は5年）、または不法行為の時から20年で時効になります（第724条・第724条の2）。", ["m724", "m7242"],
    (R, lv) => { const w = ri(R, 0, 3), g = ri(R, 0, 19), kega = ri(R, 0, 1), t = THING[ri(R, 0, 3)], a1 = g + (kega ? 5 : 3), ans = `${Math.min(a1, 20)}年`,
        o = choose(R, lv, ans, [`${a1}年`, "20年", `${g + (kega ? 3 : 5)}年`, `${g + 10}年`, `${kega ? 5 : 3}年`, "10年", `${g + 20}年`]);
      return { q: `${WHO[w]}は${kega ? "事故でけがをした" : `${t}をこわされた`}。相手が分かったのは${g ? `その${g}年後` : "その日"}。事故の時から何年で時効が満ちる？`, opts: o, ans, v: `${g}.${kega}.${t}.${w}:${o.join(".")}`, a: { g, kega } }; });
  K("kashiKisan", 2, "kisan", "kisan", "知った時から5年と使える時から10年", "2つの数え方の、早く満ちるほうで時効です。", "お金の請求は「知った時から5年」と「使える時から10年」の、早く満ちるほうで時効です。",
    "債権は、行使できることを知った時から5年、または行使できる時から10年行使しないとき、時効によって消滅します（第166条第1項）。", ["m166"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), g = ri(R, 0, 9), ans = `${Math.min(g + 5, 10)}年`,
        o = choose(R, lv, ans, [`${g + 5}年`, "10年", `${g + 10}年`, "5年", "20年", `${g + 3}年`]);
      return { q: `${WHO[w]}は${LEND[l]}を受け取れる日が来たのに、それを知ったのは${g ? `その${g}年後` : "その日"}。受け取れる日から何年で時効が満ちる？`, opts: o, ans, v: `${l}.${g}.${w}:${o.join(".")}`, a: { g } }; });
  K("kakutei", 2, "koshin", "koshin", "判決が確定すると10年の振り出し", "確定した時から新しく進み、期間は10年です。", "判決で権利が確定すると、確定した時から時効が新しく進み、その期間は10年です。",
    "確定判決で権利が確定したときは、時効は裁判などが終わった時から新たに進行を始めます（第147条第2項）。その時効期間は10年です（第169条）。", ["m147", "m169"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), y = ri(R, 2021, 2026), m = ri(R, 1, 12), ans = ym(y + 10, m),
        o = choose(R, lv, ans, [ym(y + 5, m), ym(y + 3, m), ym(y + 20, m), ym(y + 1, m), ym(y + 6, m)]);
      return { q: `${WHO[w]}は${LEND[l]}を裁判で請求し、${ym(y, m)}に勝つ判決が確定した。その後何もしないと、時効が満ちるのは？`, opts: o, ans, v: `${l}.${y}.${m}.${w}:${o.join(".")}`, a: { y, m } }; });
  K("torisage", 2, "yuyo", "yuyo", "取り下げたら6か月", "判決などで確定せずに終わると、振り出しにはなりません。", "裁判を取り下げるなど権利が確定せずに終わると、振り出しにはならず、終わった時から6か月だけ止まります。",
    "裁判上の請求が、確定判決などで権利が確定することなく終わったときは、その終了の時から6か月を経過するまで時効は完成しません（第147条第1項）。", ["m147"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), m = ri(R, 2, 9), ans = "取り下げから6か月は完成しない",
        o = choose(R, lv, ans, ["取り下げた時から新しく進む", "判決と同じく10年になる", "何も変わらない", "取り下げから1年は完成しない"]);
      return { q: `${WHO[w]}は${LEND[l]}を裁判で請求したが、${m}か月後に取り下げた（判決は出ていない）。時効は？`, opts: o, ans, v: `${l}.${m}.${w}:${o.join(".")}`, a: {} }; });
  K("kyogi5", 2, "yuyo", "yuyo", "協議の合意は通じて5年まで", "合意をくり返しても、もとの満了から5年をこえられません。", "協議の合意は、止まっているあいだにくり返せますが、本来の満了の時から通じて5年をこえられません。",
    "完成猶予の間にされた再度の協議の合意も効力を持ちますが、本来時効が完成すべき時から通じて5年を超えることはできません（第151条第2項）。", ["m151"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), n = ri(R, 3, 7), ans = "本来の満了から通じて5年まで",
        o = choose(R, lv, ans, ["合意のたびに何年でものびる", "1回目の合意から1年まで", "2回目の合意は効かない", "本来の満了から通じて10年まで"]);
      return { q: `${WHO[w]}と相手は${LEND[l]}について、書面で協議の合意を1年ごとに${n}回くり返した。時効が止まるのは？`, opts: o, ans, v: `${l}.${n}.${w}:${o.join(".")}`, a: {} }; });
  K("saikokuKyogi", 2, "yuyo", "yuyo", "催告のあとの協議の合意", "催告で止まっているあいだの協議の合意は、効きません。", "催告で時効が止まっているあいだに協議の合意をしても、その合意では止まりません。",
    "催告によって時効の完成が猶予されている間にされた協議を行う旨の合意は、完成猶予の効力を有しません（第151条第3項）。", ["m151"],
    (R, lv) => { const w = ri(R, 0, 3), l = ri(R, 0, 3), m = ri(R, 1, 5), ans = "合意では止まらない（催告の6か月だけ）",
        o = choose(R, lv, ans, ["合意から1年止まる（そのあと進む）", "振り出しに戻る（はじめから数え直す）", "合意から6か月のびる（さらに止まる）", "合意から5年止まる（そのあと進む）"]);
      return { q: `${WHO[w]}は${LEND[l]}を催告し、${m}か月後に相手と書面で協議の合意をした。この合意で時効は？`, opts: o, ans, v: `${l}.${m}.${w}:${o.join(".")}`, a: {} }; });
  K("hoshonin", 2, "engo", "engo", "保証人も援用できる", "権利が消えることに正当な利益のある人も援用できます。", "お金を借りた本人だけでなく、保証人も、借金の時効を援用できます。",
    "消滅時効の援用ができる当事者には、保証人、物上保証人、第三取得者その他権利の消滅について正当な利益を有する者が含まれます（第145条）。", ["m145"],
    (R, lv) => { const w = ri(R, 0, 3), n = ri(R, 6, 9), si = ri(R, 0, 1), who = ["保証人", "物上保証人（自分の家を担保にした人）"][si], ans = `${si ? "物上保証人" : "保証人"}も援用できる`,
        o = choose(R, lv, ans, ["借りた本人しか援用できない", "本人が援用したときだけ使える", "援用は裁判所がする", "時効は援用できない"]);
      return { q: `${WHO[w]}は友だちの借金の${who}。借金は${n}年前から請求されず、時効が満ちた。${WHO[w]}は時効を使える？`, opts: o, ans, v: `${n}.${si}.${w}:${o.join(".")}`, a: {} }; });

  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);
  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    freshNow = freshTag(tag, FRESH_FROM);
    const p = k.make(rng(seedOf(tag)), k.lv);
    freshNow = false;
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: GRP_WHY[k.grp], media: MEDIA[k.media], type: "act", rev: false, src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;
  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2026-12-24 から上級の種類は前の日と重ならないよう回して選ぶ（上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2026-12-24";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }
  const JIK = { KINDS, BY, GROUPS, GRP_WHY, LV, SRC, MEDIA, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = JIK; else root.JIK = JIK;
})(typeof self !== "undefined" ? self : this);

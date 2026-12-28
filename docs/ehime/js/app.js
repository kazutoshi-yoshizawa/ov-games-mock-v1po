/* （ピンボール「はじけ！」の app.js を手本に、神経衰弱用に書き直したもの）
 * 画面の切り替えと、試合の外の画面（ホーム・出場メンバー紹介・ハーフタイム・結果・カード・記録・設定） */
(function () {
  "use strict";
  var L = window.Logic, G = window.Game, S = window.Store;
  // inGame が false の人（ヘッドコーチ以外のスタッフ）はどこにも出さない
  var MEMBERS = L.gameMembers(window.MEMBERS || []), POOL = L.pool(MEMBERS);
  var TRIVIA = window.TRIVIA || {};
  var TEAM = window.CREW_TEAM_NAME || "";
  // 来場への導線（チケット情報のリンク・来場クーポン・次のホームゲーム）。会場で遊ぶ版ではいったん外す（2026-12-28）。true にすると戻る
  var VISIT = false;
  // 挑戦者の名前の入力。いったん出さない（2026-12-28）。ランキングには「挑戦者 1」「挑戦者 2」…（その日の何人目か）と出る。true にすると、プレイの前に名前を入れる枠が出る
  var ASK_NAME = false;
  var COUPON_SCORE = 20000;   // 来場クーポン（見本）がもらえる得点。仮の値
  var SCHEDULE = window.SCHEDULE || { games: [] };
  var DEBUG = /[?&]debug=1/.test(location.search);
  /* ゲーム選択ポータル（3 作を 1 つの URL にまとめた版・2026-12-28）から来たか。ポータルは「?portal=1」を付けて開く。
   * 来たときだけ「ゲーム選択へ」のボタンを出し、入口の画面（タップしてスタート）を飛ばしてタイトルから始める（音は最初の操作から）。
   * このゲームだけを単独の URL で開いたときは、今までどおり */
  var PORTAL = false;
  try {
    if (/[?&]portal=1/.test(location.search)) sessionStorage.setItem("ov_portal", "1");
    PORTAL = sessionStorage.getItem("ov_portal") === "1";
  } catch (e) { PORTAL = /[?&]portal=1/.test(location.search); }
  var rng = L.rng();
  var current = null, match = null, afterHowto = null;
  var entered = false;   // 入口の画面（タップしてスタート）を通ったか。起動につき 1 回だけ
  var byId = {}; MEMBERS.forEach(function (m) { byId[m.id] = m; });
  var esc = G.esc, kanaOf = G.kanaOf, memberLine = G.nameHtml;

  function $(id) { return document.getElementById(id); }

  /* ---------- 画面切り替え（ページ遷移せず 1 枚の中で） ---------- */
  function show(name) {
    if (name === "home") name = "title";   // メニュー画面（ホーム）はなくして、タイトル画面にまとめた（2026-12-28）。「ホームへ」はタイトルへ
    var next = $("scr-" + name);
    if (!next || current === name) return;
    document.querySelectorAll(".screen.active").forEach(function (el) { el.classList.remove("active"); });
    next.classList.add("active");
    next.querySelectorAll(".scroll").forEach(function (s) { s.scrollTop = 0; });
    current = name;
    var scn = { game: "game", halftime: "half", result: "result", coupon: null }[name];
    if (scn !== null) Sound.scene(scn || "home");   // BGM の場面（小節の頭で切り替わる）
    if (name === "howto") renderHowto();
    if (name === "title") renderHome();   // 今日の挑戦人数など
    if (name === "cards") renderCards();
    if (name === "records") renderRecords();
    if (name === "settings") renderSettings();
    if (name === "game") G.layout();
  }

  function goldRing(el) { el.classList.add("ring-gold"); return el; }
  function toast(text) {
    var t = $("toast"); t.textContent = text; t.classList.add("show");
    clearTimeout(toast.tm); toast.tm = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  /* ---------- 設定 ---------- */
  /** 動きを減らす：設定か、端末の「視差効果を減らす」 */
  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function vib(pattern) {
    var ua = navigator.userActivation;
    if (ua && !ua.hasBeenActive) return;
    if (S.data.settings.vibrate && navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) { /* */ } }
  }
  function reduceOn() { return !!(S.data.settings.reduceMotion || (mqReduce && mqReduce.matches)); }
  function soundLabels() {
    var on = !!S.data.settings.sound;
    document.querySelectorAll(".sound-toggle").forEach(function (b) { b.textContent = on ? "🔊 サウンド ON" : "🔇 サウンド OFF"; });
    document.querySelectorAll(".sound-toggle-icon").forEach(function (b) { b.textContent = on ? "🔊" : "🔇"; });
    $("splash-note").textContent = on ? "音が出ます" : "音は出ません";
  }
  var turned = false;           // 横向きの案内のために止めている
  /** BGM を鳴らす（入口の画面の間・画面を離れている間・一時停止中は鳴らさない） */
  function startBgm() {
    if (entered && S.data.settings.sound && !document.hidden && !turned && $("modal-pause").hidden) Sound.startBgm();
  }
  function applySettings() {
    var st = S.data.settings;
    document.body.classList.toggle("reduce", reduceOn());
    G.reduce = reduceOn();
    Sound.setEnabled(!!st.sound);
    if (st.sound) startBgm(); else Sound.stopBgm();
    soundLabels();
  }
  function renderSettings() {
    var st = S.data.settings;
    $("set-sound").checked = !!st.sound;
    $("set-reduce").checked = !!st.reduceMotion;
    $("set-slow").checked = !!st.slow;
  }
  ["sound", "reduce", "slow"].forEach(function (k) {
    $("set-" + k).addEventListener("change", function (e) {
      var key = k === "reduce" ? "reduceMotion" : k;
      if (k === "sound") S.setSound(e.target.checked);
      else { S.data.settings[key] = e.target.checked; S.save(); }
      applySettings();
    });
  });

  /* ---------- 次のホームゲーム ---------- */
  var WD = ["日", "月", "火", "水", "木", "金", "土"];
  function nextGame() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var games = (SCHEDULE.games || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    for (var i = 0; i < games.length; i++) if (new Date(games[i].date + "T00:00:00") >= today) return games[i];
    return games[games.length - 1] || null;
  }
  function gameCard(title) {
    var g = VISIT ? nextGame() : null;
    if (!g) return "";
    var d = new Date(g.date + "T00:00:00");
    return "<div class='next-game'>" +
      "<div class='ng-head'>" + (title || "次のホームゲーム") + "</div>" +
      "<div class='ng-date'>" + (d.getMonth() + 1) + "月" + d.getDate() + "日（" + WD[d.getDay()] + "）<span>" + esc(g.time || "") + "</span></div>" +
      "<div class='ng-vs'>愛媛オレンジバイキングス <span class='nb'><small>vs</small> " + esc(g.opponent) + "</span></div>" +
      "<div class='ng-venue'>📍 " + esc(g.venue) + "</div>" +
      "<a class='btn btn-main btn-lg wide ng-ticket' href='" + esc(SCHEDULE.ticketUrl || "#") + "' target='_blank' rel='noopener'>チケット情報を見る</a>" +
      (SCHEDULE.sample !== false ? "<div class='sample-note'>※ 日程は見本です</div>" : "") +
      "</div>";
  }

  /* ---------- ホーム（コート選び） ---------- */
  /** 選んでいるコート（まだ選べないコートが保存されていたらルーキー） */
  // まずはルーキー（12 枚）だけのシンプルな版（2026-12-24）。null にすると、コート選び・コートごとの記録・コート解放の知らせが戻る
  var ONLY_COURT = "rookie";
  function courtId() { return ONLY_COURT || L.court(S.data.court).id; }   // コートの解放は外した（会場版）。どのコートも最初から選べる
  function renderHome() {
    var n = S.day().top.length;
    $("home-best").textContent = n ? "今日 " + n + "人が挑戦" : "";
    $("home-game").innerHTML = gameCard();
    renderCourts();
  }
  function renderCourts() {
    $("court-pick").hidden = !!ONLY_COURT; if (ONLY_COURT) return;
    var now = courtId();
    $("court-pick").innerHTML = L.COURTS.map(function (c) {
      return "<button class='court-btn" + (c.id === now ? " sel" : "") + "' role='radio' aria-checked='" + (c.id === now) + "' data-act='court' data-court='" + c.id + "'><b>" + c.name + "</b><span>" + c.cols * c.rows + "枚</span></button>";
    }).join("");
  }

  /* ---------- 遊び方 ---------- */
  function mini(m, kind, cls) {
    var d = document.createElement("div"); d.className = "mini " + (cls || "");
    d.appendChild(kind === "back" ? G.back() : G.front(m)); return d;
  }
  function renderHowto() {
    var m = byId.sp1 || MEMBERS[0];
    [["howto-1", ["back", "face"]], ["howto-2", ["face", "face"]], ["howto-3", ["back", "back"]]].forEach(function (q) {
      var box = $(q[0]); box.innerHTML = ""; q[1].forEach(function (k) { box.appendChild(mini(m, k)); });
    });
  }

  /* ---------- 試合の準備（出場メンバー紹介） ---------- */
  function seedOf() { var q = DEBUG && (location.search.match(/[?&]seed=(\d+)/) || [])[1]; return q ? +q : undefined; }   // ?debug=1&seed=5（確かめ用）
  /** プレイ：遊び方（初回）→ 挑戦者の名前 → 出場メンバー紹介 */
  function beginPlay() {
    if (!S.data.seenHowto) { afterHowto = "play"; show("howto"); return; }
    if (!ASK_NAME) { startMatch(""); return; }
    var inp = $("name-input");
    inp.value = ""; inp.placeholder = "挑戦者 " + (S.day().seq + 1);
    $("modal-name").hidden = false;
  }
  /* ---------- 合言葉（2026-12-28）：プレイのあとに聞く。合っていれば写真が開いて試合へ。同じタブでは 1 回だけ ---------- */
  var passBusy = false;
  function gatePlay() {
    if (!window.Gate || Gate.isOpen()) { beginPlay(); return; }
    var saved = Gate.remembered();
    if (saved) { tryPass(saved, true); return; }
    askPass("スタッフにお聞きください。");
  }
  function askPass(msg, bad) {
    var inp = $("pass-input"), p = $("pass-msg");
    inp.value = ""; p.textContent = msg; p.classList.toggle("pass-bad", !!bad);
    $("modal-pass").hidden = false;
    setTimeout(function () { try { inp.focus(); } catch (e) { /* 出せなくても入力はできる */ } }, 60);
  }
  /** quiet：前に通った合言葉を黙って試すとき（だめなら入力欄を出す） */
  function tryPass(pass, quiet) {
    if (passBusy) return;
    passBusy = true;
    if (!quiet) $("pass-msg").textContent = "確かめています…";
    Gate.unlock(pass).then(function (urls) {
      var got = MEMBERS.filter(function (m) { return urls[m.id]; });
      got.forEach(function (m) { m.photo = urls[m.id]; m.photoDraft = false; });
      return new Promise(function (done) { Faces.init(got, done); });
    }).then(function () {
      passBusy = false; $("modal-pass").hidden = true; $("pass-input").blur();
      beginPlay();
    }, function (e) {
      passBusy = false;
      if (e && e.message === "unsupported") askPass("この端末では開けませんでした。通信の状態を確かめて、もう一度お試しください。", true);
      else { askPass(quiet ? "スタッフにお聞きください。" : "合言葉がちがいます。", !quiet); if (!quiet) Sound.play("wrong"); }
    });
  }
  function startMatch(name) {
    var court = L.court(courtId()), seed = seedOf();
    match = { name: name || "", court: court.id, lineup: L.pickLineup(POOL, S.data.appear, court, seed === undefined ? rng : L.rng(seed)), appeared: {}, quizCorrect: false };
    var counts = {}; Object.keys(S.data.appear).forEach(function (id) { counts[id] = S.data.appear[id]; });
    G.start({ court: court.id, pool: POOL, counts: counts, lineup: match.lineup, members: byId, balto: byId[L.BALTO_ID], best: S.dayBest(), reduce: reduceOn(), slow: !!S.data.settings.slow, seed: seed });
    meet(lineupIds(), true);
    renderTipoff(court);
    current = null; show("tipoff");
  }
  function lineupOf(q) { return q.players.concat([q.crew, q.hc]); }
  function lineupIds() { return match.lineup.players.concat([match.lineup.crew, match.lineup.hc]); }
  /** 場に出た人：出た回数を 1 つ増やす（1 試合に 1 回。次の試合で、まだ出ていない人を優先するため） */
  function meet(ids, count) {
    ids.forEach(function (id) {
      if (count && !match.appeared[id]) { match.appeared[id] = true; S.data.appear[id] = (S.data.appear[id] || 0) + 1; }
    });
    S.save();
  }
  function memberSub(m) {
    return esc(m.place || "");   // えひめ版：場所（市町）
  }
  /** プチ情報の枠。項目が無い人は空文字（枠を出さない）。which：番号 or "all" */
  function triviaHtml(m, which, extra) {
    var list = TRIVIA[m.id];
    if (!list || !list.length) return "";
    var items = which === "all" ? list : [list[which % list.length]];
    return "<div class='trivia" + (extra ? " " + extra : "") + "'><div class='trivia-head'>まめちしき</div>" +
      items.map(function (it) {
        return "<div class='trivia-item'><div class='ta'>" + esc(it.a) + "</div></div>";
      }).join("") + "</div>";
  }
  /** 紹介カード（ハーフタイム・MVP のタップ）：写真・背番号・名前・ポジション（役職）＋プチ情報 */
  function introCard(m, triviaWhich) {
    var el = document.createElement("div");
    el.className = "intro-card";
    el.appendChild(Faces.photoBox(m));
    el.insertAdjacentHTML("beforeend", "<div class='ic-info'>" +
      (kanaOf(m) ? "<div class='kana'>" + esc(kanaOf(m)) + "</div>" : "") +
      "<div class='ic-name'>" + memberLine(m) + "</div><div class='sub'>" + memberSub(m) + "</div></div>" +
      triviaHtml(m, triviaWhich));
    return el;
  }
  function renderTipoff(court) {
    var list = $("tipoff-list");
    list.innerHTML = "<div class='tip-label'>" + (ONLY_COURT ? "" : court.name + "　") + court.cols * court.rows + "枚・" + (court.cols * court.rows / 2) + "組</div>";
    lineupIds().forEach(function (id, i) {
      var m = byId[id], hc = L.isCoach(m), crew = L.isCrew(m), row = document.createElement("div");
      row.className = "intro-row" + (hc ? " sp-row" : ""); row.style.animationDelay = (i * 0.25) + "s";
      row.appendChild(hc ? goldRing(Faces.avatar(m, "58px")) : Faces.avatar(m, "58px", crew ? "#8E8E96" : "#ED6D00"));
      row.insertAdjacentHTML("beforeend", "<div class='intro-text'>" + (m.type === "player" ? "" : "<div class='sp-role" + (hc ? "" : " crew") + "'>" + esc(G.roleOf(m)) + "</div>") +
        (kanaOf(m) ? "<div class='kana'>" + esc(kanaOf(m)) + "</div>" : "") + "<div class='name'>" + (crew ? esc(m.name) : memberLine(m)) + "</div>" +
        (hc ? "<div class='sub'>そろえると、<wbr>残りのカードが<wbr>2秒見える</div>" : crew ? "<div class='sub'>そろえると、<wbr>次の3組の<wbr>得点アップ</div>" : "") + "</div>");
      list.appendChild(row);
    });
  }

  function num(n) { return Math.round(n).toLocaleString(); }

  /* ---------- ハーフタイム（3 択クイズ → 答えの人の紹介カード → 後半の説明） ---------- */
  function startHalftime() {
    var body = $("half-body"), lu = match.lineup;
    // 出題するのは、前半の場に出ていた人。選手を多めに、SEIRENES も。ヘッドコーチ・バルトは出題しない
    var askable = rng() < 0.75 || !byId[lu.crew] ? lu.players.map(function (id) { return byId[id]; }) : [byId[lu.crew]];
    // 顔写真のない人は出題しない（写真を見て答えるクイズなので。2026-12-28）。場の全員に写真がないときだけ、そのまま出す
    var shown = askable.filter(function (x) { return x && x.photo && !x.photoMissing; });
    if (!shown.length) shown = lu.players.map(function (id) { return byId[id]; }).filter(function (x) { return x && x.photo && !x.photoMissing; });
    if (shown.length) askable = shown;
    var m = askable[Math.floor(rng() * askable.length)];
    var fq = DEBUG && (location.search.match(/[?&]quiz=([^&]+)/) || [])[1];   // ?debug=1&quiz=c3（確かめ用）
    if (fq && byId[fq]) m = byId[fq];
    // まちがいの選択肢にも、顔写真のない人は出さない
    var q = L.makeQuiz(m, MEMBERS.filter(function (x) { return x.id === m.id || !x.photoMissing; }), rng);
    match.quiz = q;
    body.innerHTML = "<div class='half-score'><small>SCORE</small><b id='half-score-num'>" + num(G.score()) + "</b></div>";
    var box = document.createElement("div"); box.className = "quiz";
    box.innerHTML = "<div class='quiz-label'>ハーフタイムクイズ</div><div class='quiz-q'>" + q.question + "</div>";
    var pic = document.createElement("div"); pic.className = "quiz-pic";
    pic.appendChild(Faces.avatar(m, "128px", "#ED6D00"));
    if (q.kind !== "face2name") {
      var nm = document.createElement("div"); nm.className = "quiz-name";
      nm.innerHTML = (kanaOf(m) ? "<div class='kana'>" + esc(kanaOf(m)) + "</div>" : "") + "<div class='name'>" + esc(m.name) + "</div>";
      pic.appendChild(nm);
    }
    box.appendChild(pic);
    var ch = document.createElement("div"); ch.className = "quiz-choices";
    q.choices.forEach(function (text, i) {
      var b = document.createElement("button");
      b.className = "btn btn-choice"; b.textContent = text;
      b.addEventListener("click", function () { Sound.unlock(); answerQuiz(i, ch, box); });
      ch.appendChild(b);
    });
    box.appendChild(ch);
    body.appendChild(box);
    show("halftime");
  }
  /** ハーフタイムクイズの答え合わせ（正解も不正解も派手に。点滅はしない） */
  function answerQuiz(i, ch, box) {
    var q = match.quiz;
    if (q.done) return;
    q.done = true;
    var ok = i === q.answer, red = reduceOn();
    var btns = ch.querySelectorAll("button"), chosen = btns[i], right = btns[q.answer];
    btns.forEach(function (b) { b.disabled = true; });
    chosen.classList.add("chosen");
    var m = q.member;
    // 大きな「正解！」「おしい！」
    var burst = document.createElement("div");
    burst.className = "quiz-burst " + (ok ? "ok" : "ng");
    burst.textContent = ok ? "正解！" : "おしい！";
    $("app").appendChild(burst);
    setTimeout(function () { burst.remove(); }, 1700);

    var fb = document.createElement("div"); fb.className = "quiz-feedback " + (ok ? "ok" : "ng");
    fb.appendChild(hoopAnim(ok));
    if (ok) {
      chosen.classList.add("right", "glow");
      match.quizCorrect = true;
      var before = G.score();
      G.addScore(L.QUIZ_BONUS);   // 倍率は掛けない
      fb.insertAdjacentHTML("beforeend", "<div class='fb-line'>ボーナス <span class='bonus'>+<span id='bonus-num'>0</span></span></div>");
      Sound.play("correct"); vib([40, 60, 40, 60, 80]);
      if (window.FX && !red) FX.rain(170, { spread: 1500, life: 3600, fill: 0.35 });
      else domConfetti(30);
      setTimeout(function () { bonusFly(before, G.score()); }, red ? 50 : 350);
    } else {
      chosen.classList.add("wrong", "shake");
      setTimeout(function () { right.classList.add("right", "reveal"); }, red ? 0 : 450);
      fb.insertAdjacentHTML("beforeend", "<div class='fb-line'>正解は「" + esc(q.choices[q.answer]) + "」</div>" +
        "<small>写真と名前を覚えて、次は正解を！</small>");
      Sound.play("wrong"); vib([60, 40, 60]);
      setTimeout(function () { Sound.play("rim"); }, red ? 0 : 520);
    }
    box.appendChild(fb);
    setTimeout(function () { fb.scrollIntoView({ behavior: red ? "auto" : "smooth", block: "nearest" }); }, 60);
    // 選手紹介カード（めくれるように出る。プチ情報は毎回ちがう項目を順番に）
    setTimeout(function () {
      var seenT = S.data.triviaSeen || (S.data.triviaSeen = {});
      var idx = seenT[m.id] || 0;
      if (TRIVIA[m.id]) { seenT[m.id] = idx + 1; S.save(); }
      if (!ok) fb.insertAdjacentHTML("beforeend", "<div class='fb-head'>正解はこちら</div>");
      var card = introCard(m, idx);
      card.classList.add("flip-in");
      fb.appendChild(card);
      Sound.play("flip");
      var next = document.createElement("button");
      next.className = "btn btn-main btn-lg wide"; next.textContent = "次へ（後半のカード）";
      next.addEventListener("click", showSubs);
      fb.appendChild(next);
      setTimeout(function () { card.scrollIntoView({ behavior: red ? "auto" : "smooth", block: "start" }); }, 80);
    }, red ? 200 : ok ? 1500 : 1300);
  }
  /** ゴールの絵：正解はスウィッシュ、不正解はリングにはじかれる（SVG・CSS の動き） */
  function hoopAnim(ok) {
    var el = document.createElement("div");
    el.className = "hoop-anim " + (ok ? "swish" : "miss");
    var net = "";
    for (var k = 0; k <= 6; k++) net += "<line x1='" + (60 + k * 13.3) + "' y1='62' x2='" + (72 + k * 9.3) + "' y2='100'/>";
    el.innerHTML = "<svg viewBox='0 0 220 120' aria-hidden='true'>" +
      "<rect class='hb' x='55' y='4' width='110' height='56' rx='5'/><rect class='hb-in' x='88' y='24' width='44' height='26'/>" +
      "<g class='net'>" + net + "<line x1='64' y1='76' x2='156' y2='76'/><line x1='70' y1='90' x2='150' y2='90'/></g>" +
      "<g class='ball-g'><circle class='hball' cx='110' cy='-26' r='15'/><path class='hball-l' d='M95 -26 H125 M110 -41 V-11'/></g>" +
      "<ellipse class='rim' cx='110' cy='62' rx='52' ry='7'/></svg>";
    return el;
  }
  /** 「+1,000」がカウントアップして、上のスコアへ飛んでいく */
  function bonusFly(from, to) {
    var num = $("bonus-num"), pill = $("half-score-num");
    if (!num || !pill) return;
    var red = reduceOn();
    if (red) { num.textContent = "1,000"; pill.textContent = to.toLocaleString(); return; }
    var t0 = performance.now(), k0 = -1;
    (function step(now) {
      var k = Math.min(1, (now - t0) / 600), v = Math.round(1000 * k / 10) * 10;
      num.textContent = v.toLocaleString();
      var tick = Math.floor(k * 10);
      if (tick !== k0) { k0 = tick; Sound.play("count", tick); }
      if (k < 1) return requestAnimationFrame(step);
      // 飛ばす：数字の写しを上のスコアへ
      var src = num.parentNode.getBoundingClientRect(), dst = pill.getBoundingClientRect(), app = $("app").getBoundingClientRect();
      var fly = document.createElement("div");
      fly.className = "bonus-fly"; fly.textContent = "+1,000";
      fly.style.left = (src.left - app.left) + "px"; fly.style.top = (src.top - app.top) + "px";
      $("app").appendChild(fly);
      requestAnimationFrame(function () {
        fly.style.transform = "translate(" + (dst.left - src.left) + "px," + (dst.top - src.top) + "px) scale(.6)";
        fly.style.opacity = "0.2";
      });
      setTimeout(function () {
        fly.remove(); Sound.play("coin");
        pill.parentNode.classList.add("hit");
        var s0 = performance.now();
        (function up(n2) {
          var kk = Math.min(1, (n2 - s0) / 450);
          pill.textContent = Math.round(from + (to - from) * kk).toLocaleString();
          if (kk < 1) requestAnimationFrame(up);
        })(s0);
      }, 520);
    })(t0);
  }

  /** メンバーチェンジ：下がる人 → 入る人（後半の最初の顔ぶれ）。前半から続けて出る人とヘッドコーチは出さない */
  function showSubs() {
    if (current !== "halftime") return;
    var sb = G.subs(), body = $("half-body"), rows = [];
    function pairs(outs, ins, crew) {
      var o = outs.filter(function (id) { return ins.indexOf(id) < 0; }), n = ins.filter(function (id) { return outs.indexOf(id) < 0; });
      n.forEach(function (id, i) { if (o[i]) rows.push({ out: byId[o[i]], in: byId[id], crew: crew }); });
    }
    pairs(sb.out.players, sb.in.players, false); pairs([sb.out.crew], [sb.in.crew], false); pairs([sb.out.hc], [sb.in.hc], false);   // 後半の特別なカード（みかん）も見せる
    body.innerHTML = "<div class='subs-title'>後半は えひめのグルメ！</div>";
    // えひめ版：入るカードだけを 2 列に並べる（名所 → 食べ物は入れ替えではなく総替えなので、OUT は見せない）
    var grid = document.createElement("div"); grid.className = "subs-grid"; body.appendChild(grid);
    rows.forEach(function (s, i) {
      var row = document.createElement("div");
      row.className = "sub-row"; row.style.animationDelay = (i * 0.2) + "s";
      var inn = document.createElement("div"); inn.className = "sub-side in";
      var sp = L.isCoach(s.in);   // 特別なカード（みかん）は、松山城と同じ金色
      if (sp) row.classList.add("sp-sub");
      inn.appendChild(sp ? goldRing(Faces.avatar(s.in, "76px")) : Faces.avatar(s.in, "76px", "#ED6D00"));
      inn.insertAdjacentHTML("beforeend", "<div class='sub-tag'>" + (L.isCoach(s.in) ? "スペシャル" : "グルメ") + "</div>" + (kanaOf(s.in) ? "<div class='kana'>" + esc(kanaOf(s.in)) + "</div>" : "") + "<div class='sub-name'>" + memberLine(s.in) + "</div>");
      row.appendChild(inn);
      grid.appendChild(row);
    });
    if (!rows.length) body.insertAdjacentHTML("beforeend", "<div class='small-note'>後半も同じカードです</div>");
    body.insertAdjacentHTML("beforeend", "<button class='btn btn-main btn-xl wide half-start' data-act='half-next'>後半スタート</button>");
    body.scrollTop = 0;
    Sound.play("whistle");
  }

  /* ---------- 結果 ---------- */
  function finishMatch() {
    var res = G.result();
    G.stop();
    S.data.courts[res.court].plays++;
    // 今日の記録に足す。順位は自分より高い記録の数＋1（同点は同じ順位）
    var r = S.addScore(res.score, match.name);
    var isRecord = res.score > r.prevBest;
    renderResult(res, { isRecord: isRecord, prevBest: r.prevBest, rank: r.rank, total: r.total, top: S.day().top, me: r.entry });
    show("result");
    if (!isRecord) domConfetti(30);   // 更新したときは、得点が今日の最高記録の線を越えた瞬間に（revealScore）
  }

  /** 今日の順位の 1 行（1 画面目） */
  function rankHeadHtml(info) {
    return "<div class='rank-head" + (info.rank === 1 ? " first" : "") + "'><small>今日の順位</small><span><b>" + info.rank + "</b>位</span><small>今日の " + info.total + "人の中で</small></div>";
  }
  /** 今日のランキングの 1 行 */
  function rankRow(t, rank, me) { return "<li" + (me ? " class='me'" : "") + "><span class='rk'>" + rank + "</span><span class='rk-name'>" + esc(t.name) + "</span><b>" + num(t.score) + "</b>" + (me ? "<small>今回</small>" : "") + "</li>"; }
  function rankOf(top, t) { return top.filter(function (x) { return x.score > t.score; }).length + 1; }
  /** 今日のランキングの表（結果の下のほう）。上位 5 件と、今回の行を並べる */
  function rankListHtml(info) {
    var top = info.top, at = top.indexOf(info.me), h = "<div class='rank-box'><ol class='top-list rank-list'>";
    for (var i = 0; i < Math.min(5, top.length); i++) h += rankRow(top[i], rankOf(top, top[i]), i === at);
    if (at >= 5) h += (at > 5 ? "<li class='gap'>…</li>" : "") + rankRow(top[at], info.rank, true);
    return h + "</ol></div>";
  }

  function renderResult(res, info) {
    var body = $("result-body"), m = byId[res.mvp.id], real = res.mvp.mvp;
    var h = "<div class='res-head'>試合終了<small>" + esc(info.me.name) + (ONLY_COURT ? "" : "・" + L.court(res.court).name) + "</small></div>";
    h += "<div class='res-score' id='res-score'><small>スコア</small><b id='res-score-num'>0</b></div>";
    var pb = info.prevBest, top = Math.max(res.score, pb, 1), first = info.isRecord && !pb;
    if (pb) {   // どこまで届いたかのバー。縦線＝今日の最高記録（今回の前まで）
      var mark = pb / top * 100;
      h += "<div class='res-race'><div class='rr-bar'><i id='rr-fill'></i><i id='rr-over' style='left:" + mark + "%'></i></div>" +
        "<div class='rr-best' style='left:" + mark + "%'></div><div class='rr-label" + (mark < 25 ? " l" : mark > 75 ? " r" : "") + "' style='left:" + mark + "%'>今日の最高 " + num(pb) + "</div></div>";
    }
    if (info.isRecord) {
      h += "<div class='new-record wait' id='new-record'><div class='nr-balto' id='nr-balto'></div><div class='nr-text'>" + (first ? "今日の初記録！<small>この記録が、次の挑戦者の目標になります</small>" : "NEW RECORD!<small>今日の最高記録を更新</small>") + "</div></div>";
      if (pb) h += "<div class='res-best up wait' id='res-verdict'>今日の最高記録 " + num(pb) + " → <b>" + num(res.score) + "</b>（+" + num(res.score - pb) + "）</div>";
    } else if (pb) {
      h += "<div class='res-best wait' id='res-verdict'>" + (res.score === pb ? "今日の最高記録に並びました！" : "今日の最高記録まであと <b>" + num(pb - res.score) + "</b>") + "</div>";
    }
    // 1 画面目：スコア → 今日の最高記録まで → 今日の順位 → 本日の MVP（姉妹作と同じ並び）
    h += rankHeadHtml(info);
    if (!VISIT) { /* 来場クーポンは出さない */ } else if (res.score >= COUPON_SCORE) {
      h += "<button class='btn btn-gold btn-lg wide' data-act='coupon'>🎟 来場クーポンを受け取る</button>";
    } else {
      h += "<div class='coupon-hint'>🎟 来場クーポンまで あと <b>" + (COUPON_SCORE - res.score).toLocaleString() + "</b> 点<small>（" + COUPON_SCORE.toLocaleString() + "点以上）</small></div>";
    }
    var hasT = !!(TRIVIA[m.id] && TRIVIA[m.id].length), more = hasT && TRIVIA[m.id].length > 1, idx = S.data.triviaSeen[m.id] || 0;
    if (hasT) { S.data.triviaSeen[m.id] = idx + 1; S.save(); }
    match.mvp = m;
    h += "<div class='mvp" + (more ? " tappable" : "") + "'" + (more ? " data-act='mvp-more' role='button'" : "") + "><div class='mvp-label'>" + (real ? "今日のいちおし" : "今日の注目カード") + "</div><div class='mvp-av' id='mvp-av'></div>" +
      (kanaOf(m) ? "<div class='kana'>" + esc(kanaOf(m)) + "</div>" : "") + "<div class='mvp-name'>" + memberLine(m) + "</div>" +
      "<div class='sub'>" + memberSub(m) + "</div>" + (real ? "<div class='mvp-n'>" + res.mvp.n + "回めくってそろえた</div>" : "") +
      triviaHtml(m, idx) + (more ? "<div class='mvp-more'>タップでほかのまめちしき ›</div>" : "") + "</div>";
    h += "<div class='res-sec'>今日のランキング</div>" + rankListHtml(info);
    var c = res.counts;
    h += "<div class='res-stats'><div><small>そろえた組</small><b>" + res.pairs + "</b></div><div><small>最長の連続ゴール</small><b>" + c.maxCombo + "</b></div><div><small>コートクリア</small><b>" + c.clear + "</b></div></div>" +
      "<div class='shot-line'><span>3 POINT <b>" + c.three + "</b></span><span>ナイスメモリー <b>" + c.nice + "</b></span><span>ブザービーター <b>" + c.buzzer + "</b></span><span>クイズ <b>" + (match.quizCorrect ? "正解" : "−") + "</b></span></div>";
    if (VISIT) h += "<div class='go-stadium'>" + (real ? "本日の MVP" : "今日の注目選手") + "<br><b>" + esc(m.name) + " 選手</b> に<br>会場で会いに行こう！</div>" + gameCard("次のホームゲーム");
    body.innerHTML = h;
    $("mvp-av").appendChild(Faces.avatar(m, "120px", "#ED6D00"));
    if (info.isRecord) $("nr-balto").appendChild(Faces.avatar(byId[L.BALTO_ID], "76px", "#ED6D00"));
    match.lastScore = res.score;
    revealScore(res.score, info);
  }
  /* ---------- クーポン（見本） ---------- */
  function renderCoupon() {
    var now = new Date();
    $("coupon-body").innerHTML =
      "<div class='coupon'><div class='coupon-stamp'>見本</div>" +
      "<img src='assets/logo.png' alt='' draggable='false'>" +
      "<div class='coupon-title'>来場クーポン</div>" +
      "<div class='coupon-gift'>会場でこの画面をご提示ください<br><b>オリジナルステッカー プレゼント</b></div>" +
      "<div class='coupon-meta'>" + now.getFullYear() + "/" + (now.getMonth() + 1) + "/" + now.getDate() + (match && match.lastScore ? "・" + match.lastScore.toLocaleString() + " 点" : "") + "</div>" +
      "<div class='sample-note'>※ これは見本です。実際にはご利用いただけません。</div></div>" + gameCard();
  }
  /** 得点のカウントアップ。バーが今日の最高記録の線を越えた瞬間に「NEW RECORD!」、届かなければ最後に「あと ○○○」 */
  function revealScore(to, info) {
    var el = $("res-score-num"), fill = $("rr-fill"), over = $("rr-over"), rec = $("new-record"), verdict = $("res-verdict");
    var pb = info.prevBest, top = Math.max(to, pb, 1), crossed = false;
    function set(v) {
      el.textContent = num(v);
      if (fill) { fill.style.transform = "scaleX(" + Math.min(v, pb) / top + ")"; over.style.transform = "scaleX(" + Math.max(0, v - pb) / top + ")"; }
    }
    function cross() {
      crossed = true;
      rec.classList.remove("wait"); $("res-score").classList.add("over");
      if (pb) $("res-score").classList.add("rainbow");   // 今日の最高記録を更新：スコアを虹色に（その日の最初の記録では出さない。試合中と同じ）
      if (current !== "result") return;
      Sound.play("record"); domConfetti(80);
    }
    function done() { if (rec && !crossed) cross(); if (verdict) verdict.classList.remove("wait"); }
    if (reduceOn()) { set(to); requestAnimationFrame(done); return; }
    var t0 = null, dur = 1700;
    requestAnimationFrame(function step(now) {
      if (!el.isConnected) return;
      if (t0 === null) t0 = now + 250;
      var k = Math.max(0, Math.min(1, (now - t0) / dur)), v = to * (1 - Math.pow(1 - k, 2.4));
      set(k === 1 ? to : Math.floor(v / 10) * 10);
      if (rec && pb && !crossed && v > pb) cross();
      if (k < 1) requestAnimationFrame(step); else done();
    });
  }

  /** 画面全体にふる紙ふぶき（DOM・点滅なし） */
  function domConfetti(n) {
    if (reduceOn()) return;
    var app = $("app"), colors = ["#ED6D00", "#FF9A3C", "#8E8E96", "#fff", "#ED6D00"];
    for (var i = 0; i < n; i++) {
      var p = document.createElement("i");
      p.className = "confetti";
      p.style.left = (Math.random() * 100) + "%";
      p.style.background = colors[i % colors.length];
      p.style.animationDuration = (1.6 + Math.random() * 1.4) + "s";
      p.style.animationDelay = (Math.random() * 0.4) + "s";
      p.style.setProperty("--dx", ((Math.random() - 0.5) * 120) + "px");
      app.appendChild(p);
      setTimeout(function (el) { el.remove(); }.bind(null, p), 3600);
    }
  }

  /* ---------- 今日のランキング（日付が変わると新しくなる） ---------- */
  function renderRecords() {
    var day = S.day(), top = day.top, d = new Date();
    var h = "<div class='rec-best'><small>今日の最高記録</small><b>" + num(top.length ? top[0].score : 0) + "</b><small>点</small></div>";
    h += "<div class='res-sec'>" + (d.getMonth() + 1) + "月" + d.getDate() + "日のランキング<small>" + top.length + "人が挑戦</small></div><ol class='top-list'>" + (top.length ? "" : "<li class='empty'>まだ記録がありません</li>") +
      top.slice(0, 10).map(function (t) { return rankRow(t, rankOf(top, t), false); }).join("") + "</ol>";
    $("records-body").innerHTML = h;
  }

  /* ---------- 一時停止 ---------- */
  /* 横向きの案内が出ている間（条件は style.css の .rotate-msg と同じ）は止め、縦に戻したら続きから */
  var sideways = window.matchMedia("(orientation: landscape) and (max-height: 520px)");
  function onTurn() {
    if (sideways.matches) {
      if (current === "game" && G.pause()) { turned = true; Sound.stopBgm(); }
    } else if (turned) { turned = false; G.resume(); startBgm(); }
  }
  if (sideways.addEventListener) sideways.addEventListener("change", onTurn); else sideways.addListener(onTurn);
  /* 試合の始まりの演出（js/kickoff.js）。前半は 3・2・1 のあいだ時計を止め、「GO! VIKES!」で動かす。後半は GO! だけ */
  function kickoff(half) {
    var full = half === 1;
    if (full) G.paused = true;   // G.pause() は使わない（盤面をぼかす一時停止の見た目になるため）
    Kickoff.run($("scr-game"), { full: full, reduce: reduceOn(), sub: full ? "カードをおぼえよう" : "後半はグルメ！おぼえよう",
      tick: function (n) { Sound.play("countdown", n); },
      go: function () { if (full && $("modal-pause").hidden) G.resume(); Sound.play("whistle"); } });
  }
  function pauseGame() {
    if (Kickoff.counting()) return;   // 数えているあいだは、もともと止まっている
    if (current !== "game") return;
    if (G.pause() || turned) { turned = false; $("modal-pause").hidden = false; Sound.stopBgm(); }
  }
  function resumeGame() {
    $("modal-pause").hidden = true; G.resume();
    startBgm(); onTurn();
  }

  /* ---------- ボタン ---------- */
  var actions = {
    "title-play": function () { gatePlay(); },
    "pass-ok": function () { tryPass($("pass-input").value, false); },
    "play": function () { beginPlay(); },
    "name-ok": function () { $("modal-name").hidden = true; $("name-input").blur(); startMatch($("name-input").value); },
    "go-home": function () { show("home"); },
    "go-portal": function () { if (PORTAL) location.href = "../"; },
    "coupon": function () { renderCoupon(); show("coupon"); },
    "back-result": function () { show("result"); },
    "go-records": function () { show("records"); },
    "go-settings": function () { show("settings"); },
    "go-howto": function () { afterHowto = current === "settings" ? "settings" : "title"; show("howto"); },
    "howto-next": function () {
      S.data.seenHowto = true; S.save();
      var to = afterHowto; afterHowto = null;
      if (to === "play") { if (ASK_NAME) show("home"); beginPlay(); } else show(to || "home");
    },
    "tipoff-start": function () {
      Sound.newHalf();   // 試合中の曲を頭から
      show("game"); G.startHalf(1); kickoff(1); onTurn();
    },
    "half-next": function () {
      if (current !== "halftime") return;
      Sound.newHalf(); show("game"); G.startHalf(2); kickoff(2);
      meet(lineupOf(G.m.lineup), true);   // 後半から出る人のカードを手に入れ、出た回数を数える
      onTurn();
    },
    "court": function (el) { S.data.court = el.getAttribute("data-court"); S.save(); Sound.play("tap"); renderCourts(); },
    "sound-toggle": function () {
      S.setSound(!S.data.settings.sound); applySettings();
      if (S.data.settings.sound) Sound.play("tap");
    },
    "pause": function () { pauseGame(); },
    "resume": function () { resumeGame(); },
    "restart": function () { $("modal-pause").hidden = true; G.stop(); startMatch(match.name); startBgm(); },
    "quit": function () { Kickoff.cancel(); $("modal-pause").hidden = true; G.stop(); show("home"); startBgm(); },
    "reset-ask": function () { $("modal-confirm").hidden = false; },
    "reset-do": function () { S.reset(); applySettings(); $("modal-confirm").hidden = true; toast("今日の記録を消去しました"); renderSettings(); },
    "modal-close": function () { $("modal-confirm").hidden = true; $("modal-card").hidden = true; $("modal-name").hidden = true; $("modal-pass").hidden = true; },
    "mvp-more": function () {
      var m = match && match.mvp; if (!m) return;
      var wrap = $("card-big"); wrap.innerHTML = "";
      var card = introCard(m, "all"); card.classList.add("in-modal");
      wrap.appendChild(card);
      wrap.insertAdjacentHTML("beforeend", "<div class='cb-buttons'><button class='btn btn-main btn-lg' data-act='modal-close'>閉じる</button></div>");
      $("modal-card").hidden = false;
    }
  };
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (!el) return;
    var fn = actions[el.getAttribute("data-act")];
    if (fn) { e.preventDefault(); Sound.unlock(); fn(el); }
  });
  $("modal-card").addEventListener("click", function (e) { if (e.target.id === "modal-card") $("modal-card").hidden = true; });
  $("pass-input").addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); actions["pass-ok"](); } });
  $("name-input").addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); actions["name-ok"](); } });

  /* ---------- ブラウザらしい動きを止める ---------- */
  document.addEventListener("touchmove", function (e) {
    if (!e.target.closest(".scroll, .in-modal, .cb-back")) e.preventDefault();
  }, { passive: false });
  ["gesturestart", "gesturechange", "gestureend"].forEach(function (t) {
    document.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false });
  });
  var lastTouchEnd = 0;
  document.addEventListener("touchend", function (e) {
    var now = Date.now();
    if (now - lastTouchEnd < 320 && !e.target.closest("input,label,a")) e.preventDefault(); // ダブルタップ拡大を止める
    lastTouchEnd = now;
  }, { passive: false });
  document.addEventListener("dragstart", function (e) { e.preventDefault(); });
  document.addEventListener("contextmenu", function (e) { if (!e.target.closest("a")) e.preventDefault(); });

  /* 画面を離れたら自動で一時停止 */
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (!(DEBUG && /[?&]noautopause=1/.test(location.search))) pauseGame();
      Sound.stopBgm();
    } else startBgm();
  });

  /* ---------- 起動 ---------- */
  S.load();
  G.init();
  G.onHalfEnd = function (half) {
    if (half === 1) startHalftime(); else finishMatch();
  };
  document.querySelectorAll("img").forEach(function (im) {
    im.draggable = false;
    im.addEventListener("error", function () { im.style.visibility = "hidden"; });
  });
  G.onMeet = meet;
  document.body.classList.toggle("reduce", reduceOn());
  G.reduce = reduceOn();
  soundLabels();

  /* ---------- 音を鳴らし始める ----------
   * 設定が ON でも、ブラウザの制限で最初の操作までは鳴らせない。画面のどこかにふれたら AudioContext を作って鳴らす。
   * タッチでは「指をふれた瞬間」はまだ操作と認められず、指を離したとき（touchend・click）に認められるので両方で試す。
   * 画面に戻ったあとなどに止まっていれば、次の操作でもう一度動かす（そのため外さずに残す）。
   */
  function wakeAudio(e) {
    if (!entered || !S.data.settings.sound) return;
    var ua = navigator.userActivation;
    if (ua && !ua.isActive) return;                                     // まだ鳴らせない（呼ぶと警告が出る）
    if (e.target.closest && e.target.closest("[data-act='sound-toggle']")) return;   // OFF にする操作で一瞬鳴らさない
    if (!Sound.enabled) Sound.setEnabled(true); else Sound.unlock();
    startBgm();
  }
  ["pointerdown", "mousedown", "touchstart", "touchend", "pointerup", "click", "keydown"].forEach(function (t) {
    document.addEventListener(t, wakeAudio, { capture: true, passive: true });
  });

  Faces.init(MEMBERS, function () { document.body.classList.add("ready"); });

  /* ---------- 入口の画面（タップしてスタート） ----------
   * 最初の操作の前は音を出せないので、タイトルの前に 1 枚はさむ。その間に曲を読んでおき、タップで頭から鳴らす。
   * はじめから音を出せるブラウザ（ホーム画面のアプリ・再生を許可済みなど）では、見せずにタイトルへ進む。
   */
  var splash = $("splash");
  function enter(skip) {
    if (entered) return;
    entered = true;
    if (S.data.settings.sound && skip !== "silent") { Sound.setEnabled(true); startBgm(); }
    show("title");
    splash.classList.add("leave");
    setTimeout(function () { splash.hidden = true; }, reduceOn() ? 0 : 400);
  }
  splash.addEventListener("click", function (e) { if (!e.target.closest("[data-act]")) enter(); });
  function openSplash() { if (!entered) splash.classList.add("ready"); }
  if (S.data.settings.sound) Sound.preload();
  if (!PORTAL) document.querySelectorAll("[data-act='go-portal']").forEach(function (b) { b.remove(); });
  if (PORTAL || (DEBUG && /[?&]nosplash=1/.test(location.search))) enter("silent");   // ポータルから・確かめ用：飛ばす（音は次の操作から）
  else if (!S.data.settings.sound) openSplash();
  else Sound.probeAutoplay(300, function (ok) {
    if (!ok) return openSplash();
    var t0 = Date.now();                            // 曲が読めるまで少しだけ待つ（間に合わなければ合成で始まる）
    (function wait() {
      if (Sound.status().tracks.opening.state !== "loading" || Date.now() - t0 > 1000) enter(); else setTimeout(wait, 30);
    })();
  });

  window.OVME = window.OVMM = { Game: G, Store: S, show: show, actions: actions, match: function () { return match; } };   // 確かめ用
})();

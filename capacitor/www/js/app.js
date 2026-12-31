(function () {
  "use strict";
  const D = window.AURA_DATA,
    store = window.AuraStore,
    cloud = window.AuraCloud;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) =>
    String(s === null || s === undefined ? "" : s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  let lang = store.get("lang", "en") === "hi" ? "hi" : "en";
  const t = (o) => (o ? o[lang] || o.en : "");
  const S = (en, hi) => (lang === "hi" ? hi : en); // for textContent
  const T = (en, hi) => esc(S(en, hi)); // for HTML
  const view = $("#view");
  const subject = (id) => D.subjects.find((s) => s.id === id);
  const TYPES = {
    mcq: ["MCQ", "बहुविकल्पीय"],
    fill: ["Fill in the blanks", "रिक्त स्थान"],
    tf: ["True / False", "सही / गलत"],
    match: ["Match", "मिलान"],
  };
  let cleanups = [];

  /* ---------- progress, kept per account ("guest" when logged out) ---------- */
  const uid = () => (cloud.user ? cloud.user.id : "guest");
  const blank = () => ({ best: {}, done: {}, checks: {}, obs: {}, days: [] });
  const prog = () => Object.assign(blank(), store.get("progress." + uid(), {}));
  const saveProg = (p) => {
    if (!store.set("progress." + uid(), p))
      toast(
        S(
          "Could not save: storage is full or blocked.",
          "सेव नहीं हुआ: स्टोरेज भरी या बंद है।",
        ),
      );
  };
  const dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  function touch(p) {
    const k = dayKey(new Date());
    if (!p.days.includes(k)) p.days = p.days.concat(k).slice(-400);
  }
  function streak(p) {
    const d = new Date();
    let n = 0;
    if (!p.days.includes(dayKey(d))) d.setDate(d.getDate() - 1);
    while (p.days.includes(dayKey(d))) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }

  /* ---------- best scores + offline retry queue ---------- */
  function record(itemId, itemType, points, max) {
    const p = prog(),
      old = p.best[itemId],
      better = !old || points > old.points;
    if (better) p.best[itemId] = { points, max, type: itemType };
    touch(p);
    saveProg(p);
    if (better && cloud.user) {
      enqueue({ userId: cloud.user.id, itemId, itemType, points, max });
      flush();
    }
    return better;
  }
  function enqueue(row) {
    const q = store
      .get("queue", [])
      .filter(
        (x) =>
          !(
            x.userId === row.userId &&
            x.itemId === row.itemId &&
            x.points <= row.points
          ),
      );
    q.push(row);
    store.set("queue", q);
  }
  let flushing = false;
  async function flush() {
    if (flushing || !cloud.user || !cloud.configured || !navigator.onLine)
      return;
    flushing = true;
    try {
      for (const row of store
        .get("queue", [])
        .filter((x) => x.userId === uid())) {
        try {
          await cloud.saveScore(row);
        } catch (e) {
          if (!["23514", "22P02"].includes(e && e.code)) break; // retry later; drop only invalid rows
        }
        store.set(
          "queue",
          store
            .get("queue", [])
            .filter(
              (x) =>
                !(
                  x.userId === row.userId &&
                  x.itemId === row.itemId &&
                  x.points === row.points
                ),
            ),
        );
      }
    } finally {
      flushing = false;
    }
  }
  function adoptGuest() {
    const g = store.get("progress.guest", null);
    if (!cloud.user || !g) return;
    const p = prog(),
      guest = Object.assign(blank(), g);
    Object.keys(guest.best).forEach((id) => {
      const b = guest.best[id];
      if (p.best[id] && p.best[id].points >= b.points) return;
      p.best[id] = b;
      enqueue({
        userId: cloud.user.id,
        itemId: id,
        itemType: b.type,
        points: b.points,
        max: b.max,
      });
    });
    Object.assign(p.done, guest.done);
    Object.assign(p.checks, guest.checks);
    Object.assign(p.obs, guest.obs);
    p.days = Array.from(new Set(p.days.concat(guest.days)));
    saveProg(p);
    store.remove("progress.guest");
  }

  /* ---------- UI helpers ---------- */
  let toastTimer, closeTimer, lastFocus;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function openModal(title, html) {
    const m = $("#modal");
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    $("#modalTitle").textContent = title;
    $("#modalBody").innerHTML = html;
    m.hidden = false;
    void m.offsetWidth;
    m.classList.add("open");
    document.body.classList.add("locked");
    $("#modalClose").focus();
  }
  function closeModal() {
    const m = $("#modal");
    if (m.hidden) return;
    m.classList.remove("open");
    document.body.classList.remove("locked");
    closeTimer = setTimeout(() => {
      m.hidden = true;
    }, 220);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- dashboard ---------- */
  function addMonths(date, n) {
    const d = new Date(date),
      day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    d.setDate(
      Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()),
    );
    return d;
  }
  function remaining(target, now) {
    if (now >= target) return [0, 0, 0, 0, 0];
    let months = 0;
    while (addMonths(now, months + 1) <= target) months++;
    let ms = target - addMonths(now, months);
    const take = (unit) => {
      const v = Math.floor(ms / unit);
      ms -= v * unit;
      return v;
    };
    return [months, take(864e5), take(36e5), take(6e4), take(1e3)];
  }
  function timetable() {
    const rows = D.subjects
      .slice()
      .sort((a, b) => a.examDate.localeCompare(b.examDate))
      .map(
        (s) =>
          `<tr><td>${esc(t(s.name))}</td><td>${esc(new Date(s.examDate + "T00:00:00").toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" }))}</td></tr>`,
      )
      .join("");
    openModal(
      S("Exam Timetable 2027", "परीक्षा समय सारणी 2027"),
      `<table><tr><th>${T("Subject", "विषय")}</th><th>${T("Date", "तारीख")}</th></tr>${rows}</table>
      <p class="muted">${T("Confirm dates and timings with your school or", "तारीख और समय स्कूल से या यहाँ जाँचें:")} <a href="https://mpbse.nic.in/" target="_blank" rel="noopener">mpbse.nic.in</a></p>`,
    );
  }
  function dashboard() {
    const p = prog();
    const points = Object.values(p.best)
      .filter((b) => b.type === "quiz")
      .reduce((n, b) => n + b.points, 0);
    const done = D.practicals.filter((x) => p.done[x.id]).length;
    const units = [
      S("Months", "महीने"),
      S("Days", "दिन"),
      S("Hours", "घंटे"),
      S("Minutes", "मिनट"),
      S("Seconds", "सेकंड"),
    ];
    view.innerHTML = `<section class="card"><h1>${T("Board exam countdown", "बोर्ड परीक्षा उलटी गिनती")}</h1>
        <p class="muted">${T("Security (NSQF) paper: 25 February 2027", "सुरक्षा (NSQF) पेपर: 25 फ़रवरी 2027")}</p>
        <div class="count" role="timer">${units.map((u) => `<div><b>0</b><small>${esc(u)}</small></div>`).join("")}</div>
        <button class="btn primary block" id="tt" type="button">📅 ${T("Exam Timetable", "परीक्षा समय सारणी")}</button></section>
      <div class="stats">
        <div class="card"><div class="big">${done}/${D.practicals.length}</div><small>${T("Practicals done", "प्रायोगिक पूर्ण")}</small></div>
        <div class="card"><div class="big">${points}</div><small>${T("Quiz best points", "क्विज़ सर्वश्रेष्ठ अंक")}</small></div>
        <div class="card"><div class="big">${streak(p)}🔥</div><small>${T("Day streak", "लगातार दिन")}</small></div>
      </div>
      <h2>${T("Quick jump", "सीधे जाएँ")}</h2>
      <div class="grid">${[
        ["subjects", "📚", "Subjects & quizzes", "विषय और क्विज़"],
        ["practicals", "🧪", "Practicals", "प्रायोगिक"],
        ["labs", "🎮", "Mini-labs", "मिनी-लैब"],
        ["papers", "📄", "Papers & books", "प्रश्नपत्र और पुस्तकें"],
        ["leaderboard", "🏆", "Leaderboard", "लीडरबोर्ड"],
      ]
        .map(
          ([r, i, en, hi]) =>
            `<a class="card" href="#/${r}">${i} <b>${T(en, hi)}</b></a>`,
        )
        .join("")}</div>`;
    $("#tt").onclick = timetable;
    const boxes = $$(".count b"),
      target = new Date(D.exam.countdownTo);
    const tick = () =>
      remaining(target, new Date()).forEach((v, i) => {
        boxes[i].textContent = v;
      });
    tick();
    const id = setInterval(tick, 1000);
    cleanups.push(() => clearInterval(id));
  }

  /* ---------- resources ---------- */
  const SAVED = "auraprep-saved-v1";
  function resourceItem(r) {
    const external = /^https?:/.test(r.url);
    return `<div class="list-item"><a class="btn block" href="${esc(r.url)}" ${external ? 'target="_blank" rel="noopener"' : ""}>${{ drive: "📁", portal: "🌐", note: "🗒️" }[r.kind] || "🔗"} ${esc(t(r.title))}</a>
      ${r.offline ? `<button type="button" class="btn block" data-save="${esc(r.id)}">⬇ ${T("Save Offline", "ऑफ़लाइन सेव करें")} (~${r.offline.sizeKB} KB)</button>` : ""}</div>`;
  }
  async function markSaved() {
    try {
      const cache = await caches.open(SAVED);
      for (const b of $$("[data-save]")) {
        if (
          !(await cache.match(
            D.resources.find((x) => x.id === b.dataset.save).url,
          ))
        )
          continue;
        b.dataset.saved = "1";
        b.textContent =
          "✅ " + S("Saved. Tap to remove", "सेव है। हटाने के लिए दबाएँ");
      }
    } catch (e) {
      /* Cache Storage unavailable */
    }
  }
  async function toggleSave(btn) {
    const r = D.resources.find((x) => x.id === btn.dataset.save);
    btn.disabled = true;
    try {
      const cache = await caches.open(SAVED);
      if (btn.dataset.saved) await cache.delete(r.url);
      else {
        const res = await fetch(r.url, { cache: "reload" });
        if (!res.ok) throw new Error("http");
        if ((await res.clone().blob()).size > 8 * 1024 * 1024)
          throw new Error("big");
        await cache.put(r.url, res);
      }
      render();
    } catch (e) {
      btn.disabled = false;
      toast(
        e && e.message === "big"
          ? S("File is larger than 8 MB.", "फ़ाइल 8 MB से बड़ी है।")
          : e && e.name === "QuotaExceededError"
            ? S("Phone storage is full.", "फ़ोन की स्टोरेज भरी है।")
            : S(
                "Could not save. Check your internet.",
                "सेव नहीं हुआ। इंटरनेट जाँचें।",
              ),
      );
    }
  }
  function subjectList() {
    view.innerHTML = `<h1>${T("Subjects", "विषय")}</h1><div class="grid">${D.subjects
      .map(
        (s) =>
          `<a class="card" href="#/subjects/${s.id}"><h2>${s.icon} ${esc(t(s.name))}</h2><span class="muted">${D.questions.filter((q) => q.subject === s.id).length} ${T("questions", "प्रश्न")}</span></a>`,
      )
      .join("")}</div>
      <a class="btn primary block" href="#/subjects/all">🎯 ${T("Mixed quiz (all subjects)", "मिश्रित क्विज़ (सभी विषय)")}</a>`;
  }
  function subjectDetail(id) {
    const s = subject(id);
    const res = D.resources.filter(
      (r) =>
        r.subject === id || (r.subject === "all" && r.category !== "paper"),
    );
    view.innerHTML = `<a class="btn" href="#/subjects">← ${T("All subjects", "सभी विषय")}</a>
      <h1>${s ? s.icon + " " + esc(t(s.name)) : T("Mixed quiz", "मिश्रित क्विज़")}</h1>
      <section class="card stack" id="quiz"></section>
      ${s ? `<section class="card" style="margin-top:12px"><h2>${T("Books, notes & links", "पुस्तकें, नोट्स और लिंक")}</h2>${res.map(resourceItem).join("")}</section>` : ""}`;
    quizSetup($("#quiz"), id);
    markSaved();
  }
  function papers() {
    const items = D.resources.filter((r) => r.category === "paper");
    view.innerHTML = `<h1>${T("Papers & books", "प्रश्नपत्र और पुस्तकें")}</h1>
      <section class="card"><h2>${T("Question papers", "प्रश्नपत्र")}</h2>${items.map(resourceItem).join("")}
      ${items.some((r) => r.subject !== "all") ? "" : `<p class="muted">${T("No subject papers added yet. Check the official portal.", "अभी विषयवार प्रश्नपत्र नहीं जोड़े गए। आधिकारिक पोर्टल देखें।")}</p>`}</section>
      <section class="card" style="margin-top:12px"><h2>${T("Books", "पुस्तकें")}</h2>${D.resources
        .filter((r) => r.category === "book")
        .map(resourceItem)
        .join("")}</section>`;
    markSaved();
  }

  /* ---------- quiz engine ---------- */
  const shuffle = (a) => {
    const x = a.slice();
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
  };
  const norm = (s) =>
    String(s)
      .normalize("NFC")
      .toLowerCase()
      .replace(/[०-९]/g, (d) => "०१२३४५६७८९".indexOf(d))
      .replace(/\s+/g, "")
      .replace(/[।.]+$/, "");

  function quizSetup(box, sid) {
    box.innerHTML = `<h2>${T("Quiz", "क्विज़")}</h2>
      <label>${T("Question type", "प्रश्न प्रकार")}<select id="qtype"><option value="all">${T("All types", "सभी प्रकार")}</option>${Object.keys(
        TYPES,
      )
        .map((k) => `<option value="${k}">${T(...TYPES[k])}</option>`)
        .join("")}</select></label>
      <label>${T("Mode", "तरीका")}<select id="qmode"><option value="instant">${T("Instant feedback", "तुरंत उत्तर")}</option><option value="mock">${T("Timed mock test (45 s per question)", "समयबद्ध मॉक टेस्ट (45 से./प्रश्न)")}</option></select></label>
      <button type="button" class="btn primary block" id="start">${T("Start", "शुरू करें")}</button>`;
    $("#start", box).onclick = () => {
      const type = $("#qtype", box).value;
      const list = D.questions.filter(
        (q) =>
          (sid === "all" || q.subject === sid) &&
          (type === "all" || q.type === type),
      );
      if (!list.length)
        return toast(S("No questions yet.", "अभी प्रश्न नहीं हैं।"));
      runQuiz(
        box,
        shuffle(list),
        $("#qmode", box).value === "mock",
        false,
        sid,
      );
    };
  }

  function runQuiz(box, list, mock, retry, sid) {
    const results = [],
      end = Date.now() + list.length * 45000;
    let i = 0,
      timer = null;
    const left = () => Math.max(0, Math.ceil((end - Date.now()) / 1000));
    const clock = () =>
      `⏱ ${Math.floor(left() / 60)}:${String(left() % 60).padStart(2, "0")}`;
    if (mock) {
      timer = setInterval(() => {
        const el = $("#clock", box);
        if (el) el.textContent = clock();
        if (!left()) finish();
      }, 500);
      cleanups.push(() => clearInterval(timer));
    }
    const submit = () =>
      `<button class="btn primary block">${T("Submit", "जमा करें")}</button>`;

    function show() {
      const q = list[i];
      let body;
      if (q.type === "mcq" || q.type === "tf") {
        const opts =
          q.type === "tf"
            ? [
                [true, S("True", "सही")],
                [false, S("False", "गलत")],
              ]
            : shuffle(q.options.map((o, n) => [n, t(o)]));
        body = opts
          .map(
            ([v, label]) =>
              `<button type="button" class="btn opt block" data-v="${v}">${esc(label)}</button>`,
          )
          .join("");
      } else if (q.type === "fill") {
        const numeric = q.accept.every((a) => /^[\d./]+a?$/.test(a));
        body = `<form id="ff" autocomplete="off"><label>${T("Your answer", "आपका उत्तर")}<input id="fill" ${numeric ? 'inputmode="decimal"' : ""} autocapitalize="off" enterkeyhint="done"></label>${submit()}</form>`;
      } else {
        const rights = shuffle(q.pairs.map((_, n) => n));
        body = `<form id="mf">${q.pairs.map((p, n) => `<label>${esc(t(p[0]))}<select data-n="${n}" required><option value="">—</option>${rights.map((r) => `<option value="${r}">${esc(t(q.pairs[r][1]))}</option>`).join("")}</select></label>`).join("")}${submit()}</form>`;
      }
      box.innerHTML = `<div class="row between"><span class="tag">${esc(t(subject(q.subject).name))} · ${T(...TYPES[q.type])}</span><span>${i + 1}/${list.length} ${mock ? `<b id="clock">${clock()}</b>` : ""}</span></div>
        <div class="progress"><i style="transform:scaleX(${(i + 1) / list.length})"></i></div>
        <h3>${esc(t(q.q))}</h3>${body}<div id="fb" aria-live="polite"></div>`;
      $$("[data-v]", box).forEach((b) => {
        b.onclick = () => answer(q, b.dataset.v === String(q.answer), b);
      });
      const ff = $("#ff", box),
        mf = $("#mf", box);
      if (ff)
        ff.onsubmit = (e) => {
          e.preventDefault();
          const v = $("#fill", box).value;
          if (v.trim())
            answer(
              q,
              q.accept.some((a) => norm(a) === norm(v)),
            );
        };
      if (mf)
        mf.onsubmit = (e) => {
          e.preventDefault();
          answer(
            q,
            $$("select", mf).every((s) => s.value === s.dataset.n),
          );
        };
    }
    function answer(q, ok, btn) {
      if (results[i]) return;
      results[i] = { q, ok };
      if (mock) return advance();
      $$("[data-v],input,select,form button", box).forEach((el) => {
        el.disabled = true;
      });
      $$("[data-v]", box).forEach((b) => {
        if (b.dataset.v === String(q.answer)) b.classList.add("right");
      });
      if (btn && !ok) btn.classList.add("wrong");
      const correct =
        q.type === "fill"
          ? q.accept[0]
          : q.type === "match"
            ? q.pairs.map((p) => `${t(p[0])} → ${t(p[1])}`).join("; ")
            : q.type === "tf"
              ? q.answer
                ? S("True", "सही")
                : S("False", "गलत")
              : t(q.options[q.answer]);
      $("#fb", box).innerHTML =
        `<div class="feedback ${ok ? "" : "no"}"><b>${ok ? T("Correct!", "सही!") : T("Answer: ", "उत्तर: ") + esc(correct)}</b><br>${esc(t(q.explain))}</div>
        <button type="button" class="btn primary block" id="next">${i + 1 < list.length ? T("Next", "अगला") : T("See result", "परिणाम देखें")}</button>`;
      $("#next", box).onclick = advance;
    }
    function advance() {
      i++;
      if (i < list.length) show();
      else finish();
    }
    function finish() {
      clearInterval(timer);
      list.forEach((q, n) => {
        if (!results[n]) results[n] = { q, ok: false };
      });
      const correct = results.filter((r) => r.ok).length;
      if (!retry) {
        // one score per subject+type set, so the same questions never count twice
        const sets = {};
        results.forEach((r) => {
          const g =
            sets[`quiz:${r.q.subject}:${r.q.type}`] ||
            (sets[`quiz:${r.q.subject}:${r.q.type}`] = [0, 0]);
          if (r.ok) g[0] += 10;
          g[1] += 10;
        });
        Object.keys(sets).forEach((k) => record(k, "quiz", ...sets[k]));
      }
      const wrong = results.filter((r) => !r.ok).map((r) => r.q);
      box.innerHTML = `<h2>${T("Result", "परिणाम")}</h2><p class="big">${correct}/${list.length}</p>
        <div class="progress"><i style="transform:scaleX(${correct / list.length})"></i></div>
        <p class="muted">${retry ? T("Retry practice does not change points.", "पुनः अभ्यास से अंक नहीं बदलते।") : T("10 points per correct answer. Best score is kept.", "हर सही उत्तर के 10 अंक। सर्वश्रेष्ठ स्कोर रखा जाता है।")}</p>
        ${wrong.length ? `<button type="button" class="btn primary block" id="retry">${T("Retry wrong answers", "गलत प्रश्न दोबारा")} (${wrong.length})</button>` : ""}
        ${mock && wrong.length ? `<details><summary>${T("Review mistakes", "गलतियाँ देखें")}</summary>${wrong.map((q) => `<div class="list-item"><b>${esc(t(q.q))}</b><br>${esc(t(q.explain))}</div>`).join("")}</details>` : ""}
        <button type="button" class="btn block" id="again">${T("New quiz", "नया क्विज़")}</button>`;
      const r = $("#retry", box);
      if (r) r.onclick = () => runQuiz(box, shuffle(wrong), false, true, sid);
      $("#again", box).onclick = () => quizSetup(box, sid);
    }
    show();
  }

  /* ---------- practicals ---------- */
  function practicals() {
    const p = prog();
    const items = (a, tag) =>
      `<${tag}>${a.map((x) => `<li>${esc(t(x))}</li>`).join("")}</${tag}>`;
    const card = (
      x,
    ) => `<article class="card"><span class="tag">${esc(t(subject(x.subject).name))} · ${esc(t(x.branch))}</span><h2>${p.done[x.id] ? "✅ " : ""}${esc(t(x.title))}</h2>
      <details><summary>${T("Open practical", "प्रायोगिक खोलें")}</summary>
      <h3>${T("Aim", "उद्देश्य")}</h3><p>${esc(t(x.aim))}</p>
      <h3>${T("Apparatus", "सामग्री")}</h3>${items(x.apparatus, "ul")}
      <h3>${T("Procedure", "विधि")}</h3>${items(x.procedure, "ol")}
      <h3>${T("Observation table", "अवलोकन तालिका")}</h3><table><tr>${x.columns.map((c) => `<th>${esc(t(c))}</th>`).join("")}</tr>
      ${Array.from({ length: x.rows }, (_, r) => `<tr>${x.columns.map((c, n) => `<td><input data-obs="${x.id}|${r}|${n}" value="${esc(p.obs[`${x.id}|${r}|${n}`])}" aria-label="${esc(t(c))} ${r + 1}"></td>`).join("")}</tr>`).join("")}</table>
      <h3>${T("Precautions", "सावधानियाँ")}</h3>${items(x.precautions, "ul")}
      <h3>${T("Viva", "मौखिक प्रश्न")}</h3>${x.viva.map(([q, a]) => `<details><summary>${esc(t(q))}</summary><p>${esc(t(a))}</p></details>`).join("")}
      <label class="check"><input type="checkbox" data-done="${x.id}" ${p.done[x.id] ? "checked" : ""}>${T("Mark as completed", "पूर्ण चिह्नित करें")}</label></details></article>`;
    view.innerHTML = `<h1>${T("Practicals", "प्रायोगिक")}</h1><div class="stack">${D.practicals.map(card).join("")}
      ${D.checklists.map((c) => `<article class="card"><span class="tag">${esc(t(subject(c.subject).name))}</span><h2>${esc(t(c.title))}</h2>${c.items.map((it, n) => `<label class="check"><input type="checkbox" data-check="${c.id}|${n}" ${p.checks[`${c.id}|${n}`] ? "checked" : ""}>${esc(t(it))}</label>`).join("")}</article>`).join("")}</div>`;
  }

  /* ---------- labs (shared host) ---------- */
  function labsPage(id) {
    const lab = D.labs.find((l) => l.id === id);
    if (!lab) {
      const best = prog().best;
      view.innerHTML = `<h1>${T("Mini-labs", "मिनी-लैब")}</h1><div class="grid">${D.labs.map((l) => `<a class="card" href="#/labs/${l.id}"><span class="tag">${esc(t(subject(l.subject).name))}</span><h2>${esc(t(l.title))}</h2><span class="muted">${best[l.id] ? T("Best", "सर्वश्रेष्ठ") + `: ${best[l.id].points}/${best[l.id].max}` : T("Not tried yet", "अभी नहीं किया")}</span></a>`).join("")}</div>`;
      return;
    }
    view.innerHTML = `<a class="btn" href="#/labs">← ${T("All labs", "सभी लैब")}</a>
      <section class="card stack"><span class="tag">${esc(t(subject(lab.subject).name))}</span><h1>${esc(t(lab.title))}</h1><p class="muted">${esc(t(lab.instructions))}</p>
      <div id="lab"></div><p id="score" class="big" aria-live="polite"></p><button type="button" class="btn block" id="reset">↺ ${T("Reset", "रीसेट")}</button></section>`;
    let cleanup;
    const mount = () => {
      if (cleanup) cleanup();
      $("#score").textContent = "";
      const host = document.createElement("div");
      $("#lab").replaceChildren(host);
      const fn = window.AuraLabs.get(lab.type);
      if (!fn) {
        host.textContent = S("This lab could not load.", "लैब लोड नहीं हुई।");
        return;
      }
      try {
        cleanup = fn(host, lab, {
          t,
          notify: toast,
          complete(points, max) {
            const better = record(lab.id, "lab", points, max);
            $("#score").textContent =
              `${S("Score", "अंक")}: ${points}/${max}${better ? " 🎉" : ""}`;
          },
        });
      } catch (e) {
        host.textContent = S("This lab has an error.", "इस लैब में त्रुटि है।");
      }
    };
    $("#reset").onclick = mount;
    cleanups.push(() => {
      if (cleanup) cleanup();
    });
    if (lab.src && !window.AuraLabs.get(lab.type)) {
      const s = document.createElement("script");
      s.src = lab.src;
      s.onload = mount;
      s.onerror = mount;
      document.head.appendChild(s);
    } else mount();
  }

  /* ---------- leaderboard + notifications ---------- */
  function cloudMessage(e) {
    if (!cloud.configured)
      return S(
        "Offline demo mode: add the Supabase key in js/config.js.",
        "ऑफ़लाइन डेमो: js/config.js में Supabase key जोड़ें।",
      );
    const m = (e && e.message) || "";
    if (m === "offline" || /fetch|network/i.test(m) || !navigator.onLine)
      return S(
        "No internet connection. Try again later.",
        "इंटरनेट नहीं है। बाद में कोशिश करें।",
      );
    return m || S("Something went wrong.", "कुछ गड़बड़ हुई।");
  }
  async function leaderboard() {
    view.innerHTML = `<h1>🏆 ${T("Leaderboard", "लीडरबोर्ड")}</h1><section class="card" id="lb"><p class="muted">${T("Loading…", "लोड हो रहा है…")}</p></section>`;
    const box = $("#lb");
    const local = () =>
      `<p>${T("Your points on this phone", "इस फ़ोन पर आपके अंक")}: <b class="big">${Object.values(prog().best).reduce((n, b) => n + b.points, 0)}</b></p>`;
    const paint = (rows, warning) => {
      if (!box.isConnected) return;
      box.innerHTML =
        (warning ? `<p class="feedback no">${esc(warning)}</p>` : "") +
        local() +
        (rows.length
          ? rows
              .map(
                (r, n) =>
                  `<div class="list-item row between ${r.user_id === uid() ? "me" : ""}"><span>${["🥇", "🥈", "🥉"][n] || n + 1 + "."} ${esc(r.display_name)}</span><b>${Number(r.total_points)}</b></div>`,
              )
              .join("")
          : `<p class="muted">${T("No scores to show yet.", "अभी कोई स्कोर नहीं।")}</p>`);
    };
    if (!cloud.configured || !cloud.user) {
      box.innerHTML =
        local() +
        `<p class="muted">${cloud.configured ? T("Log in to see the class leaderboard.", "कक्षा लीडरबोर्ड देखने के लिए लॉग इन करें।") : esc(cloudMessage())}</p>${cloud.configured ? `<a class="btn primary block" href="#/account">${T("Log in", "लॉग इन")}</a>` : ""}`;
      return;
    }
    try {
      await flush();
      const rows = await cloud.leaderboard();
      store.set("board", rows);
      checkRank(rows);
      paint(rows);
    } catch (e) {
      paint(store.get("board", []), cloudMessage(e));
    }
  }
  function checkRank(rows) {
    const top = rows[0];
    if (!top || store.get("rankTop", "") === top.user_id) return;
    store.set("rankTop", top.user_id);
    const list = store.get("rankAlerts", []);
    list.unshift({
      key: `rank1:${top.user_id}:${top.total_points}`,
      name: top.display_name,
      points: Number(top.total_points),
    });
    store.set("rankAlerts", list.slice(0, 5));
    badge();
  }
  function notifications() {
    return store
      .get("rankAlerts", [])
      .map((r) => ({
        key: r.key,
        title: "🥇 " + S("New #1 on the leaderboard", "लीडरबोर्ड पर नया #1"),
        body: `${r.name}: ${r.points} ${S("points", "अंक")}`,
      }))
      .concat(
        store.get("announcements", []).map((a) => ({
          key: "ann:" + a.id,
          title: "📢 " + a.title,
          body: a.body,
        })),
      )
      .concat(
        D.updates.map((u) => ({
          key: "upd:" + u.id,
          title: "✨ " + t(u.title),
          body: t(u.body),
        })),
      );
  }
  const readKeys = () => store.get("reads." + uid(), []);
  function badge() {
    const read = new Set(readKeys()),
      n = notifications().filter((x) => !read.has(x.key)).length,
      b = $("#badge");
    b.hidden = !n;
    b.textContent = n > 9 ? "9+" : n;
    $("#bellBtn").setAttribute(
      "aria-label",
      `${S("Notifications", "सूचनाएँ")}: ${n}`,
    );
  }
  function openBell() {
    const read = new Set(readKeys()),
      list = notifications();
    openModal(
      S("Notifications", "सूचनाएँ"),
      list
        .map(
          (x) =>
            `<div class="list-item ${read.has(x.key) ? "" : "unread"}"><b>${esc(x.title)}</b><br>${esc(x.body)}</div>`,
        )
        .join("") || `<p>${T("Nothing yet.", "अभी कुछ नहीं।")}</p>`,
    );
    const fresh = list.map((x) => x.key).filter((k) => !read.has(k));
    store.set("reads." + uid(), readKeys().concat(fresh).slice(-200));
    cloud.markRead(fresh).catch(() => {});
    badge();
  }
  let syncing = false;
  async function sync() {
    if (syncing || !cloud.configured || !navigator.onLine) return;
    syncing = true;
    try {
      await cloud.connect();
      if (cloud.user) {
        adoptGuest();
        await flush();
        const [ann, reads, rows] = await Promise.all([
          cloud.announcements(),
          cloud.reads(),
          cloud.leaderboard(),
        ]);
        store.set("announcements", ann);
        store.set("board", rows);
        store.set(
          "reads." + uid(),
          Array.from(new Set(readKeys().concat(reads))).slice(-200),
        );
        checkRank(rows);
      }
    } catch (e) {
      /* next time */
    } finally {
      syncing = false;
      badge();
    }
  }

  /* ---------- account ---------- */
  let recovering = new URLSearchParams(location.search).has("recovery");
  function account() {
    const u = cloud.user;
    let html = `<h1>${T("Account", "खाता")}</h1>`;
    if (!cloud.configured) {
      html += `<section class="card"><p class="feedback ${cloud.secret ? "no" : ""}">${cloud.secret ? T("A secret key is in js/config.js. Remove it now and rotate it in Supabase.", "js/config.js में गुप्त key है। तुरंत हटाएँ और Supabase में बदलें।") : esc(cloudMessage())}</p><p>${T("Quizzes, labs and practicals work, and progress stays on this phone.", "क्विज़, लैब और प्रायोगिक चलते हैं; प्रगति इसी फ़ोन में रहती है।")}</p></section>`;
    } else if (recovering && u) {
      html += `<form class="card stack" id="newpw"><label>${T("New password (6+ characters)", "नया पासवर्ड (6+ अक्षर)")}<input type="password" name="password" minlength="6" required autocomplete="new-password"></label><button class="btn primary block">${T("Save password", "पासवर्ड सेव करें")}</button></form>`;
    } else if (u) {
      html += `<section class="card stack"><h2>👋 ${esc(u.name)}</h2><p class="muted">${esc(u.email)}</p><p>${T("Scores waiting to sync", "सिंक बाकी स्कोर")}: ${store.get("queue", []).filter((x) => x.userId === u.id).length}</p><button type="button" class="btn block" id="logout">${T("Log out", "लॉग आउट")}</button></section>`;
    } else {
      html += `<form class="card stack" id="auth"><label>${T("Display name (for sign-up; classmates see it)", "नाम (साइन-अप के लिए; सहपाठी देखेंगे)")}<input name="name" maxlength="30" autocomplete="nickname"></label>
        <label>${T("Email", "ईमेल")}<input type="email" name="email" inputmode="email" required autocomplete="email" autocapitalize="off"></label>
        <label>${T("Password (6+ characters)", "पासवर्ड (6+ अक्षर)")}<input type="password" name="password" minlength="6" required autocomplete="current-password"></label>
        <button class="btn primary block" value="login">${T("Log in", "लॉग इन")}</button>
        <button class="btn block" value="signup">${T("Create account", "नया खाता बनाएँ")}</button>
        <button type="button" class="btn block" id="google">${T("Continue with Google", "Google से जारी रखें")}</button>
        <button type="button" class="btn block" id="forgot">${T("Forgot password?", "पासवर्ड भूल गए?")}</button><p id="msg" aria-live="polite"></p></form>`;
    }
    view.innerHTML = html;
    const out = $("#logout"),
      np = $("#newpw"),
      form = $("#auth");
    if (out)
      out.onclick = async () => {
        out.disabled = true;
        await cloud.signOut();
        ["board", "announcements", "rankAlerts", "rankTop"].forEach(
          store.remove,
        );
        render();
      };
    if (np)
      np.onsubmit = async (e) => {
        e.preventDefault();
        try {
          await cloud.updatePassword(np.elements.password.value);
          recovering = false;
          history.replaceState(null, "", location.pathname + location.hash);
          toast(S("Password updated.", "पासवर्ड बदल गया।"));
          render();
        } catch (err) {
          toast(cloudMessage(err));
        }
      };
    if (!form) return;
    const msg = (m) => {
      const el = $("#msg", form);
      if (el) el.textContent = m;
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const signup = e.submitter && e.submitter.value === "signup";
      const f = form.elements,
        name = f.name.value.trim(),
        email = f.email.value.trim(),
        pw = f.password.value;
      if (signup && name.length < 2)
        return msg(
          S(
            "Enter a display name (2+ letters).",
            "कम से कम 2 अक्षर का नाम लिखें।",
          ),
        );
      $$("button", form).forEach((b) => {
        b.disabled = true;
      });
      try {
        if (signup && !(await cloud.signUp(email, pw, name)))
          msg(
            S(
              "Open the verification link in your email, then log in here.",
              "ईमेल का सत्यापन लिंक खोलें, फिर यहाँ लॉग इन करें।",
            ),
          );
        else {
          if (!signup) await cloud.signIn(email, pw);
          render();
          sync();
        }
      } catch (err) {
        msg(cloudMessage(err));
      }
      $$("button", form).forEach((b) => {
        b.disabled = false;
      });
    };
    $("#google").onclick = async () => {
      $$("button", form).forEach((b) => {
        b.disabled = true;
      });
      try {
        await cloud.signInWithGoogle();
      } catch (err) {
        msg(cloudMessage(err));
        $$("button", form).forEach((b) => {
          b.disabled = false;
        });
      }
    };
    $("#forgot").onclick = async () => {
      const email = form.elements.email.value.trim();
      if (!email) return msg(S("Type your email first.", "पहले ईमेल लिखें।"));
      try {
        await cloud.resetPassword(email);
        msg(S("Password reset email sent.", "रीसेट ईमेल भेजा गया।"));
      } catch (err) {
        msg(cloudMessage(err));
      }
    };
  }

  /* ---------- router ---------- */
  const NAV = [
    ["dashboard", "🏠", "Home", "होम"],
    ["subjects", "📚", "Subjects", "विषय"],
    ["practicals", "🧪", "Practical", "प्रायोगिक"],
    ["labs", "🎮", "Labs", "लैब"],
    ["papers", "📄", "Papers", "पेपर"],
    ["leaderboard", "🏆", "Ranks", "रैंक"],
  ];
  function render() {
    cleanups.forEach((fn) => {
      try {
        fn();
      } catch (e) {
        /* ignore */
      }
    });
    cleanups = [];
    closeModal();
    const [route = "dashboard", arg] = location.hash
      .replace(/^#\/?/, "")
      .split("/");
    document.documentElement.lang = lang;
    $("#langBtn").textContent = lang === "en" ? "हिं" : "EN";
    $("#nav").innerHTML = NAV.map(
      ([r, i, en, hi]) =>
        `<a href="#/${r}" ${r === (route || "dashboard") ? 'aria-current="page"' : ""}><span aria-hidden="true">${i}</span><span>${T(en, hi)}</span></a>`,
    ).join("");
    try {
      if (route === "subjects") {
        if (subject(arg) || arg === "all") subjectDetail(arg);
        else subjectList();
      } else if (route === "practicals") practicals();
      else if (route === "labs") labsPage(arg);
      else if (route === "papers") papers();
      else if (route === "leaderboard") leaderboard();
      else if (route === "account") account();
      else dashboard();
    } catch (e) {
      console.error(e);
      view.innerHTML = `<section class="card"><p>${T("This page had a problem.", "इस पेज में समस्या आई।")}</p><a class="btn" href="#/dashboard">${T("Go home", "होम")}</a></section>`;
    }
    view.classList.remove("view-in");
    void view.offsetWidth;
    view.classList.add("view-in");
    badge();
  }

  view.addEventListener("click", (e) => {
    const b = e.target.closest("[data-save]");
    if (b) toggleSave(b);
  });
  view.addEventListener("change", (e) => {
    const el = e.target,
      d = el.dataset;
    if (!d.done && !d.check && !d.obs) return;
    const p = prog();
    if (d.done) {
      p.done[d.done] = el.checked;
      el.closest("article").querySelector("h2").textContent =
        (el.checked ? "✅ " : "") +
        t(D.practicals.find((x) => x.id === d.done).title);
    }
    if (d.check) p.checks[d.check] = el.checked;
    if (d.obs) p.obs[d.obs] = el.value;
    if (el.checked) touch(p);
    saveProg(p);
  });
  $("#langBtn").onclick = () => {
    lang = lang === "en" ? "hi" : "en";
    store.set("lang", lang);
    render();
  };
  $("#themeBtn").onclick = () => {
    const next =
      document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    store.set("theme", next);
    $('meta[name="theme-color"]').content =
      next === "light" ? "#f4f7fb" : "#0b1220";
  };
  $("#bellBtn").onclick = openBell;
  $("#modalClose").onclick = closeModal;
  $("#modal").onclick = (e) => {
    if (e.target.id === "modal") closeModal();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
  window.addEventListener("hashchange", () => {
    render();
    window.scrollTo(0, 0);
  });
  window.addEventListener("online", sync);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) sync();
  });
  setInterval(
    () => {
      if (!document.hidden) sync();
    },
    5 * 60 * 1000,
  );

  let lastUid = uid();
  cloud.onAuth((event) => {
    if (event === "PASSWORD_RECOVERY") {
      recovering = true;
      location.hash = "#/account";
    }
    const changed = uid() !== lastUid;
    lastUid = uid();
    if (changed) {
      adoptGuest();
      sync();
    }
    if (changed || event === "PASSWORD_RECOVERY") render(); // a token refresh never interrupts a quiz
  });

  if (recovering) location.hash = "#/account";
  render();
  cloud.connect().then(sync); // also completes email-verification redirects
  if ("serviceWorker" in navigator && location.protocol !== "file:")
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
})();

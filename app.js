// 세상의 모든 순위 — 화면 동작 (순위 내용은 data.js → npm run build 로 만든 HTML에 이미 들어 있음)
(() => {
  const $ = id => document.getElementById(id);
  const chips = $("chips");
  const ids = [...chips.querySelectorAll("a[data-id]")].map(a => a.dataset.id);
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // 예전 주소(/#rich)로 들어오면 새 주소(/rich/)로 옮김
  const h = decodeURIComponent(location.hash.slice(1));
  if (location.pathname === "/" && ids.includes(h)) { location.replace("/" + h + "/"); return; }

  // 지금 보는 순위 버튼이 가로 목록 가운데 오도록 (세로 스크롤은 건드리지 않음)
  const cur = chips.querySelector("a[aria-current=page]");
  if (cur) chips.scrollLeft = cur.offsetLeft - (chips.clientWidth - cur.offsetWidth) / 2;

  // 아무 순위나 보기 (PC는 머리말 버튼, 휴대폰은 주제 버튼 줄 끝의 '랜덤')
  for (const b of document.querySelectorAll("[data-rand]")) b.addEventListener("click", () => {
    const pool = ids.filter(id => id !== (cur && cur.dataset.id));
    location.href = "/" + pool[Math.floor(Math.random() * pool.length)] + "/";
  });

  // ── 첫 화면: 검색 (모든 순위 제목·탭 이름 + 모든 항목의 이름·부가설명, 나라 이름이면 나라별 페이지 먼저) ──
  const sq = $("sq"), sres = $("sres"), sidx = $("sidx");
  if (sq && sidx) {
    const X = JSON.parse(sidx.textContent);
    const norm = s => String(s).toLowerCase().replace(/\s+/g, "");
    const R = X.r.map(([id, t, b]) => ({ id, t, b, all: norm(t + "|" + b) }));
    const I = X.i.map(([k, n, sub, rk, tie]) => ({ r: R[k], n, sub, rk, tie, nn: norm(n), all: norm(n + "|" + sub) }));
    const C = X.c.map(([code, n, cnt, full]) => ({ code, n, cnt, keys: [norm(n), norm(full)] }));
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const row = (href, b, span, cls) => { const li = el("li", cls), a = el("a"); a.href = href; a.append(el("b", "", b), el("span", "", span)); li.append(a); return li; };
    const logged = new Set(); let timer;
    const logMiss = q => { if (q.length < 2 || logged.has(q)) return; logged.add(q); fetch("/api/miss", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q }), keepalive: true }).catch(() => {}); };
    const suggestBox = q => {
      const box = el("div", "none");
      const p = el("p", "", "찾는 순위가 없어요. ");
      const btn = el("button", "sugbtn", "이 순위가 있었으면 좋겠어요"); btn.type = "button";
      p.append(btn); box.append(p);
      const mail = el("p", "mailnote", "메일 제보: "); const a = el("a", "", X.email); a.href = "mailto:" + X.email; mail.append(a); box.append(mail);
      btn.addEventListener("click", () => {
        const f = el("form", "sugform"); f.noValidate = true;
        const lab = el("label", "sr", "보고 싶은 순위 한 줄"); lab.htmlFor = "sugt";
        const inp = el("input"); inp.id = "sugt"; inp.maxLength = 100; inp.value = q; inp.placeholder = "예: 커피 많이 마시는 나라 (개인정보는 적지 마세요)"; inp.autocomplete = "off";
        const go = el("button", "", "보내기"); go.type = "submit";
        f.append(lab, inp, go); btn.replaceWith(f); inp.focus();
        f.addEventListener("submit", async e => {
          e.preventDefault(); const text = inp.value.trim(); if (text.length < 2) { inp.focus(); return; }
          go.disabled = true;
          let ok = false; try { const r = await fetch("/api/suggest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, q }) }); const j = await r.json(); ok = j.ok; if (j.error === "personal") { f.after(el("p", "err", "이메일·전화번호 같은 개인정보는 빼고 적어 주세요.")); go.disabled = false; return; } } catch {}
          f.replaceWith(el("p", "thanks", ok ? "고마워요! 잘 받았어요." : "지금은 보내지 못했어요. 메일로 알려 주세요."));
        });
      });
      return box;
    };
    const run = () => {
      const raw = sq.value.trim(), q = norm(raw);
      clearTimeout(timer); sres.replaceChildren();
      if (!q) { sres.hidden = true; return; }
      const ul = el("ul");
      // 1) 나라 이름 → 나라별 페이지
      for (const c of C.filter(c => c.keys.some(k => k.includes(q))).slice(0, 2)) ul.append(row("/country/" + c.code + "/", c.n + " — 순위 " + c.cnt + "가지 모아 보기", "나라별 순위 모음 →", "cty"));
      // 2) 순위 제목·탭
      for (const r of R.filter(r => r.all.includes(q)).slice(0, 4)) ul.append(row("/" + r.id + "/", r.t, r.b));
      // 3) 항목 (이름이 맞는 것 먼저, 등수 순)
      const hit = I.filter(x => x.all.includes(q)).sort((a, b) => (b.nn.includes(q) - a.nn.includes(q)) || (Number(a.rk) - Number(b.rk)));
      for (const x of hit.slice(0, 12)) ul.append(row("/" + x.r.id + "/", x.n + " — " + x.r.b + " " + (x.tie ? "공동 " : "") + x.rk + "위", x.sub ? x.sub + " · " + x.r.t : x.r.t));
      if (ul.children.length) sres.append(ul);
      else { sres.append(suggestBox(raw)); timer = setTimeout(() => logMiss(raw), 1500); }
      sres.hidden = false;
    };
    sq.addEventListener("input", run);
    sq.addEventListener("keydown", e => {
      if (e.key === "Enter") { const a = sres.querySelector("li a"); if (a) location.href = a.href; else if (sq.value.trim()) { clearTimeout(timer); logMiss(sq.value.trim()); } }
      if (e.key === "Escape") { sq.value = ""; run(); }
    });
    // (누른 버튼이 바로 사라져도 알 수 있게 composedPath 로 확인)
    document.addEventListener("click", e => { if (!e.composedPath().some(n => n.classList && n.classList.contains("search"))) sres.hidden = true; });
    sq.addEventListener("focus", () => { if (sq.value) run(); });
  }

  // ── 첫 화면: 퀴즈 묶음 '더 보기' (주소가 /#quiz 면 모두 펼침) ──
  const openGroup = (btn, focus) => {
    const shown = [...btn.parentElement.querySelectorAll(".qcard[hidden]")];
    for (const c of shown) c.hidden = false;
    btn.remove();
    if (focus && shown[0]) shown[0].querySelector(".qf button").focus({ preventScroll: true });
  };
  document.addEventListener("click", e => { const b = e.target.closest(".qmore"); if (b) openGroup(b, true); });
  const openAll = () => { if (location.hash === "#quiz") for (const b of document.querySelectorAll(".qmore")) openGroup(b); };
  openAll(); addEventListener("hashchange", openAll);

  // 안내 문구 잠깐 띄우기
  let tt;
  const toast = msg => { const t = $("toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2200); };

  // '왜 N위일까?' 버튼: 누르면 말풍선 열기/닫기 (휴대폰용, PC는 마우스만 올려도 보임)
  document.addEventListener("click", e => {
    const wb = e.target.closest(".why");
    if (!wb) return;
    const box = wb.closest(".podium"), sp = wb.closest(".spot"), on = !sp.classList.contains("open");
    for (const o of box.querySelectorAll(".spot.open")) { o.classList.remove("open"); o.querySelector(".why").setAttribute("aria-expanded", "false"); }
    if (on) { sp.classList.add("open"); wb.setAttribute("aria-expanded", "true"); }
  });

  // ── 첫 화면: 오늘의 순위 (한국 날짜 기준, 누구에게나 같은 순위 — build.mjs 와 같은 계산) ──
  const today = $("today");
  const day = Math.floor((Date.now() + 9 * 3600e3) / 86400e3);
  if (today) {
    const order = today.dataset.order.split(","), id = order[(day * Number(today.dataset.step || 8)) % order.length], box = $("todayBox");
    if (box.dataset.id !== id) {
      const tpl = today.querySelector(`template[data-id="${id}"]`);
      if (tpl) { box.replaceChildren(tpl.content.cloneNode(true)); box.dataset.id = id; }
    }
    const k = new Date(Date.now() + 9 * 3600e3);
    $("todayDate").textContent = `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일`;
  }

  // ── 첫 화면: 알고 계셨어요? (몇 초마다 바뀜, 움직임 줄이기 설정이면 멈춤) ──
  const fa = $("fact"), fj = $("facts");
  if (fa && fj) {
    const facts = JSON.parse(fj.textContent);
    let i = day % facts.length, paused = false, timer;
    const show = () => {
      const f = facts[i]; fa.href = "/" + f.id + "/";
      fa.innerHTML = ""; const s = document.createElement("span"); s.className = "ft"; s.textContent = f.tab; fa.append(s, f.t);
    };
    const step = () => {
      if (paused || document.hidden) return;
      i = (i + 1) % facts.length;
      fa.classList.add("out"); setTimeout(() => { show(); fa.classList.remove("out"); }, 250);
    };
    const run = () => { clearInterval(timer); if (!still.matches) timer = setInterval(step, 5000); };
    for (const [ev, v] of [["mouseenter", true], ["mouseleave", false], ["focus", true], ["blur", false]]) fa.addEventListener(ev, () => { paused = v; });
    still.addEventListener("change", run);
    run();
  }

  // ── 첫 화면: 퀴즈 (알았다/몰랐다 → 정답, 점수는 이 기기 localStorage 에만) ──
  const KEY = "wr-quiz-v1";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  let ans = load();
  const saveAns = () => { try { localStorage.setItem(KEY, JSON.stringify(ans)); } catch {} };
  const flip = (c, on, focus = true) => {
    c.classList.toggle("on", on);
    const f = c.querySelector(".qf"), b = c.querySelector(".qb");
    f.inert = on; b.inert = !on;
    if (focus) (on ? b.querySelector("a") : f.querySelector("button")).focus({ preventScroll: true });
  };
  const mark = c => {
    const a = ans[c.dataset.id], m = c.querySelector(".qmark");
    c.classList.toggle("done", a != null);
    m.textContent = a == null ? "" : a ? "✓ 알았어요" : "몰랐어요";
    for (const b of c.querySelectorAll(".qa button")) b.setAttribute("aria-pressed", String(a != null && String(a) === b.dataset.a));
  };
  const qs = $("qscore");
  const tiers = $("qtiers") ? JSON.parse($("qtiers").textContent) : [];
  const total = qs ? Number(qs.dataset.total) : 0;
  const tierOf = k => { let t = 0; tiers.forEach((x, i) => { if (k / total >= x.min) t = i; }); return t; };
  const score = () => {
    if (!qs) return;
    const ids = [...document.querySelectorAll(".qcard")].map(c => c.dataset.id);
    const done = ids.filter(id => ans[id] != null).length, know = ids.filter(id => ans[id] === 1).length;
    $("qknow").textContent = know; $("qdone").textContent = "· " + done + "문제 풀었어요";
    $("qbar").style.width = (100 * done / total) + "%"; $("qbarK").style.width = (100 * know / total) + "%";
    qs.querySelector("[role=progressbar]").setAttribute("aria-valuenow", done);
    const res = $("qresult");
    if (done === total) {
      const k = tierOf(know), t = tiers[k];
      $("qtier").textContent = t.title; $("qline").textContent = total + "문제 중 " + know + "개 알고 있었어요. " + t.line + ".";
      res.dataset.tier = k + 1; res.dataset.know = know; res.hidden = false;
    } else res.hidden = true;
  };
  for (const c of document.querySelectorAll(".qcard")) mark(c);
  score();
  document.addEventListener("click", e => {
    const c = e.target.closest(".qcard");
    if (!c) return;
    const a = e.target.closest(".qa button");
    if (a) {
      const first = ans[c.dataset.id] == null;
      ans[c.dataset.id] = Number(a.dataset.a); saveAns(); mark(c); score(); flip(c, true);
      if (first && !$("qresult").hidden) $("qresult").scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "center" });
    } else if (e.target.closest(".qback") || (e.target.closest(".qb") && !e.target.closest("a"))) flip(c, false);
  });
  const qa = $("qagain");
  if (qa) qa.addEventListener("click", () => {
    ans = {}; saveAns();
    for (const c of document.querySelectorAll(".qcard")) { mark(c); flip(c, false, false); }
    score(); $("quiz").scrollIntoView({ behavior: still.matches ? "auto" : "smooth" });
  });
  const shareLink = async (link, title, text) => {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title, text, url: link }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(link); }
    catch { const t = document.createElement("textarea"); t.value = link; t.style.position = "fixed"; t.style.opacity = "0"; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); }
    toast("링크가 복사됐어요");
  };
  const qsh = $("qshare");
  if (qsh) qsh.addEventListener("click", () => {
    const r = $("qresult"), t = tiers[r.dataset.tier - 1];
    shareLink(location.origin + "/quiz/" + r.dataset.tier + "/?s=" + r.dataset.know, "순위 퀴즈 결과 | 세상의 모든 순위", "순위 퀴즈 " + total + "문제 중 " + r.dataset.know + "개 알았어요! 나는 '" + t.title + "'");
  });
  // 퀴즈 결과 공유 페이지: 주소의 ?s=점수 를 보여 줌
  const ql = $("qland");
  if (ql) { const s = Number(new URLSearchParams(location.search).get("s")); if (Number.isInteger(s) && s >= Number(ql.dataset.lo) && s <= Number(ql.dataset.hi)) $("qlandScore").textContent = "친구는 " + ql.dataset.total + "문제 중 " + s + "개를 알고 있었어요. 나는 몇 개나 알까요?"; }

  // ── 순위 페이지: 공유하기 (휴대폰은 공유 창, 안 되면 링크 복사) ──
  const sh = $("share");
  if (sh) sh.addEventListener("click", () => {
    const title = sh.dataset.title + " | " + document.title.split(" | ").pop();
    shareLink(location.origin + location.pathname, title);
  });
})();

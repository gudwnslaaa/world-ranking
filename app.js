// 세상의 모든 순위 — 화면 동작 (순위 내용은 data.js → npm run build 로 만든 HTML에 이미 들어 있음)
(() => {
  const $ = id => document.getElementById(id);
  // 언어마다 다른 문구·주소 (build.mjs 가 페이지 끝에 넣음)
  let U = { lang: "ko", base: "/", locale: "ko-KR", none: "찾는 순위가 없어요. 제보해 주세요", copied: "링크가 복사됐어요", rank: "{r}위", langs: {} };
  try { U = { ...U, ...JSON.parse($("ui").textContent) }; } catch {}
  const B = U.base, rankTxt = r => U.rank.replace("{r}", r);
  const chips = $("chips");
  const ids = [...chips.querySelectorAll("a[data-id]")].map(a => a.dataset.id);
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // 예전 주소(/#rich)로 들어오면 새 주소(/rich/)로 옮김
  const h = decodeURIComponent(location.hash.slice(1));
  if (location.pathname === B && ids.includes(h)) { location.replace(B + h + "/"); return; }

  // 지금 보는 순위 버튼이 가로 목록 가운데 오도록 (세로 스크롤은 건드리지 않음)
  const cur = chips.querySelector("a[aria-current=page]");
  if (cur) chips.scrollLeft = cur.offsetLeft - (chips.clientWidth - cur.offsetWidth) / 2;

  // 아무 순위나 보기 (PC는 머리말 버튼, 휴대폰은 주제 버튼 줄 끝의 '랜덤')
  for (const b of document.querySelectorAll("[data-rand]")) b.addEventListener("click", () => {
    const pool = ids.filter(id => id !== (cur && cur.dataset.id));
    location.href = B + pool[Math.floor(Math.random() * pool.length)] + "/";
  });

  // ── 첫 화면: 검색 (순위 제목·탭 이름·1~3위 이름) ──
  const sq = $("sq"), sres = $("sres"), sidx = $("sidx");
  if (sq && sidx) {
    const { email, list } = JSON.parse(sidx.textContent);
    const norm = s => String(s).toLowerCase().replace(/\s+/g, "");
    const rows = list.map(x => ({ ...x, all: norm([x.t, x.b, ...x.n].join("|")) }));
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const run = () => {
      const q = norm(sq.value);
      sres.replaceChildren();
      if (!q) { sres.hidden = true; return; }
      const hit = rows.filter(x => x.all.includes(q));
      if (!hit.length) {
        const p = el("p", "none", U.none + " ");
        const a = el("a", "", email); a.href = "mailto:" + email; p.append(a);
        sres.append(p);
      } else {
        const ul = el("ul");
        for (const x of hit.slice(0, 8)) {
          const li = el("li"), a = el("a"); a.href = B + x.id + "/";
          const who = x.n.find(n => norm(n).includes(q));
          a.append(el("b", "", x.t), el("span", "", who ? `${x.b} · ${who}` : `${x.b} · ${rankTxt(1)} ${x.n[0]}`));
          li.append(a); ul.append(li);
        }
        sres.append(ul);
      }
      sres.hidden = false;
    };
    sq.addEventListener("input", run);
    sq.addEventListener("keydown", e => {
      if (e.key === "Enter") { const a = sres.querySelector("a"); if (a) location.href = a.href; }
      if (e.key === "Escape") { sq.value = ""; run(); }
    });
    document.addEventListener("click", e => { if (!e.target.closest(".search")) sres.hidden = true; });
    sq.addEventListener("focus", () => { if (sq.value) run(); });
  }

  // ── 첫 화면: 퀴즈 묶음 '더 보기' (주소가 /#quiz 면 모두 펼침) ──
  const openGroup = (btn, focus) => {
    const shown = [...btn.parentElement.querySelectorAll(".qcard[hidden]")];
    for (const c of shown) c.hidden = false;
    btn.remove();
    if (focus && shown[0]) shown[0].querySelector(".qf").focus({ preventScroll: true });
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
    $("todayDate").textContent = U.lang === "ko" ? `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일` : new Intl.DateTimeFormat(U.locale, { month: "short", day: "numeric", timeZone: "UTC" }).format(k);
  }

  // ── 첫 화면: 알고 계셨어요? (몇 초마다 바뀜, 움직임 줄이기 설정이면 멈춤) ──
  const fa = $("fact"), fj = $("facts");
  if (fa && fj) {
    const facts = JSON.parse(fj.textContent);
    let i = day % facts.length, paused = false, timer;
    const show = () => {
      const f = facts[i]; fa.href = B + f.id + "/";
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

  // ── 첫 화면: 퀴즈 카드 뒤집기 ──
  const flip = (c, on) => {
    c.classList.toggle("on", on);
    const f = c.querySelector(".qf"), b = c.querySelector(".qb");
    f.setAttribute("aria-expanded", on); f.inert = on; b.inert = !on;
    (on ? b.querySelector("a") : f).focus({ preventScroll: true });
  };
  document.addEventListener("click", e => {
    const c = e.target.closest(".qcard");
    if (!c) return;
    if (e.target.closest(".qf")) flip(c, true);
    else if (e.target.closest(".qback") || (e.target.closest(".qb") && !e.target.closest("a"))) flip(c, false);
  });

  // ── 순위 페이지: 공유하기 (휴대폰은 공유 창, 안 되면 링크 복사) ──
  const sh = $("share");
  if (sh) sh.addEventListener("click", async () => {
    const link = location.origin + location.pathname, title = sh.dataset.title + " | " + document.title.split(" | ").pop();
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title, url: link }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(link); }
    catch { const t = document.createElement("textarea"); t.value = link; t.style.position = "fixed"; t.style.opacity = "0"; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); }
    toast(U.copied);
  });

  // ── 첫 화면: 우리나라는 몇 위? (Cloudflare 가 알려 주는 접속 국가 코드, 저장하지 않음) ──
  const myc = $("myc"), mycData = $("mycData");
  if (myc && mycData) {
    const data = JSON.parse(mycData.textContent);
    const show = cc => {
      const list = data[cc];
      if (!list || !list.length) { myc.hidden = true; return; }
      const box = $("mycChips"); box.replaceChildren();
      for (const [id, tab, who, k] of list) {
        const a = document.createElement("a"); a.href = B + id + "/";
        const sp = document.createElement("span"); sp.textContent = tab + (who ? " · " + who : "");
        const b = document.createElement("b"); b.textContent = rankTxt(k);
        a.append(sp, " ", b); box.append(a);
      }
      try { $("mycName").textContent = new Intl.DisplayNames([U.locale], { type: "region" }).of(cc); } catch { $("mycName").textContent = cc; }
      myc.dataset.cc = cc; myc.hidden = false;
    };
    fetch("/cdn-cgi/trace").then(r => r.ok ? r.text() : "").then(t => {
      const m = t.match(/^loc=([A-Z]{2})$/m);
      if (m && m[1] !== myc.dataset.cc) show(m[1]);
    }).catch(() => {});
  }

  // ── 언어: 지구 아이콘에서 고르면 기억, 브라우저 언어가 다르면 안내 띠 ──
  const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  for (const a of document.querySelectorAll(".lang a[data-lang]")) a.addEventListener("click", () => LS.set("lang", a.dataset.lang));
  document.addEventListener("click", e => { const d = document.querySelector(".lang[open]"); if (d && !e.target.closest(".lang")) d.open = false; });
  const lb = $("lbanner");
  if (lb && !LS.get("lang")) {
    const want = (navigator.languages || [navigator.language]).map(l => String(l).toLowerCase().split("-")[0]).find(c => U.langs[c]);
    if (want && want !== U.lang) {
      const L = U.langs[want], link = document.querySelector(`.lang a[data-lang="${want}"]`);
      const p = document.createElement("p"); p.lang = want; p.textContent = L.q;
      const yes = document.createElement("a"); yes.lang = want; yes.textContent = L.yes; yes.href = link ? link.getAttribute("href") : L.base;
      yes.addEventListener("click", () => LS.set("lang", want));
      const no = document.createElement("button"); no.type = "button"; no.lang = want; no.textContent = L.no;
      no.addEventListener("click", () => { LS.set("lang", U.lang); lb.hidden = true; });
      lb.append(p, yes, no); lb.hidden = false;
    }
  }
})();

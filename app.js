// 세상의 모든 순위 — 화면 동작 (순위 내용은 data.js → npm run build 로 만든 HTML·data.json 에 들어 있음)
// 게임은 games.js, 이미지 저장은 card.js 가 필요할 때만 불러옴
export const $ = id => document.getElementById(id);
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 이 기기에만 저장 (사생활 보호 모드처럼 막혀 있어도 화면은 그대로 동작)
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let dp;
export const data = () => dp ||= fetch("/data.json").then(r => { if (!r.ok) throw new Error("data"); return r.json(); }).then(d => { d.by = Object.fromEntries(d.r.map(r => [r.id, r])); return d; }).catch(e => { dp = null; throw e; });
const root = document.documentElement, media = matchMedia("(prefers-reduced-motion: reduce)");
export const calm = () => media.matches || root.classList.contains("calm");
export const kday = () => Math.floor((Date.now() + 9 * 3600e3) / 86400e3); // 한국 날짜 번호
const post = (u, b) => fetch(u, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b), keepalive: true });

let tt;
export const toast = msg => { const t = $("toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2200); };
// 휴대폰은 공유 창, 안 되면 문구와 링크 복사
export async function share(link, title, text) {
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    try { await navigator.share({ title, text, url: link }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  const s = text ? text + "\n" + link : link;
  try { await navigator.clipboard.writeText(s); }
  catch { const t = el("textarea"); t.value = s; t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); }
  toast("링크가 복사됐어요");
}

const HEART = '<svg class="ico" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7.5-4.5-7.5-10A4 4 0 0 1 12 7.6 4 4 0 0 1 19.5 10C19.5 15.5 12 20 12 20z"/></svg>';
// build.mjs 의 rcard 와 같은 모양
const rcard = (D, r) => `<div class="rc" style="--gc:${D.g[r.g][1]}" data-id="${r.id}"><a href="/${r.id}/"><span class="rt">${r.ic}</span><b>${esc(r.t)}</b><span class="r1"><i>1</i>${esc(r.i[0][0])}</span></a><button type="button" class="heart" data-save="${r.id}" aria-pressed="false" aria-label="${esc(r.t)} 저장">${HEART}</button></div>`;
const cardsOf = (D, ids) => ids.filter(id => D.by[id]).map(id => rcard(D, D.by[id])).join("");
// 시상대 (넘겨보기용): 공동 등수는 같은 높이·색
const podium = r => `<div class="podium">${[1, 0, 2].map(i => { const x = r.i[i]; if (!x) return "<div></div>"; const n = Math.min(Number(x[3]) || 3, 3); return `<div class="spot p${n}${x[5] ? " kr" : ""}"><div class="who"><b>${esc(x[0])}</b>${x[1] ? `<span class="sub">${esc(x[1])}</span>` : ""}${x[2] ? `<span class="v">${esc(x[2])}</span>` : ""}</div><div class="block" aria-label="${x[4] ? "공동 " : ""}${esc(x[3])}위">${esc(x[3])}${x[4] ? "<small>공동</small>" : ""}</div></div>`; }).join("")}</div><div class="base"></div>`;

// ── 예전 주소: /#quiz → 게임, /#rich → /rich/ ──
const chips = $("chips"), ids = chips ? [...chips.querySelectorAll("a[data-id]")].map(a => a.dataset.id) : [];
const h = location.hash.slice(1);
if (location.pathname === "/" && h === "quiz") location.replace("/play/");
else if (location.pathname === "/" && ids.includes(h)) location.replace("/" + h + "/");
try { localStorage.removeItem("wr-quiz-v1"); } catch {} // 예전 '알았다/몰랐다' 기록

// ── 주제 버튼 줄: 지금 보는 순위가 가운데 오게, '랜덤' ──
if (chips) {
  const cur = chips.querySelector("a[aria-current=page]");
  if (cur) chips.scrollLeft = cur.offsetLeft - (chips.clientWidth - cur.offsetWidth) / 2;
  for (const b of document.querySelectorAll("[data-rand]")) b.addEventListener("click", () => {
    const pool = ids.filter(id => id !== (cur && cur.dataset.id));
    location.href = "/" + pool[Math.floor(Math.random() * pool.length)] + "/";
  });
}

// ── 보기 설정 (글자 크게 / 움직임 줄이기 / 한국 강조) ──
{
  const btn = $("setbtn"), box = $("setbox"), set = store.get("wr-set", {});
  const open = on => { box.hidden = !on; btn.setAttribute("aria-expanded", on); };
  const paint = () => {
    root.classList.toggle("big", !!set.big); root.classList.toggle("calm", !!set.calm); root.classList.toggle("nokr", !!set.nokr);
    for (const b of box.querySelectorAll("[data-set]")) b.setAttribute("aria-checked", String(b.dataset.set === "kr" ? !set.nokr : !!set[b.dataset.set]));
  };
  paint();
  btn.addEventListener("click", () => open(box.hidden));
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-set]"); if (!b) return;
    const k = b.dataset.set === "kr" ? "nokr" : b.dataset.set; set[k] = !set[k]; store.set("wr-set", set); paint();
  });
  document.addEventListener("click", e => { if (!e.composedPath().includes(btn.parentElement)) open(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) { open(false); btn.focus(); } });
  addEventListener("pagehide", () => open(false));
}

// ── 검색 ──
{
  const sq = $("sq"), sres = $("sres"), wrap = sq.closest(".search"), RQ = "wr-recent-q";
  const norm = s => String(s).toLowerCase().replace(/\s+/g, "");
  // 일치한 글자만 파란색 (띄어쓰기는 무시)
  const hl = (text, q) => {
    const re = new RegExp([...q].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*"), "i"), m = String(text).match(re);
    return m && q ? esc(text.slice(0, m.index)) + "<mark>" + esc(m[0]) + "</mark>" + esc(text.slice(m.index + m[0].length)) : esc(text);
  };
  let opts = [], at = -1, timer, seq = 0;
  const logged = new Set();
  const logMiss = q => { if (q.length < 2 || logged.has(q)) return; logged.add(q); post("/api/miss", { q }).catch(() => {}); };
  const remember = q => { q = q.trim(); if (q) store.set(RQ, [q, ...store.get(RQ, []).filter(x => x !== q)].slice(0, 6)); };
  const show = on => { sres.hidden = !on; sq.setAttribute("aria-expanded", on); if (!on) { at = -1; sq.removeAttribute("aria-activedescendant"); } };
  const close = () => { seq++; clearTimeout(timer); show(false); };
  const move = d => {
    if (!opts.length) return;
    at = at < 0 ? (d > 0 ? 0 : opts.length - 1) : (at + d + opts.length) % opts.length;
    opts.forEach((o, i) => { o.classList.toggle("at", i === at); o.setAttribute("aria-selected", i === at); });
    opts[at].scrollIntoView({ block: "nearest" }); sq.setAttribute("aria-activedescendant", opts[at].id);
  };
  const list = (title, rows) => rows.length ? `<h3>${title}</h3><ul role="group" aria-label="${title}">${rows.join("")}</ul>` : "";
  const li = (href, html, cls = "") => `<li><a role="option" aria-selected="false" class="${cls}" href="${href}">${html}</a></li>`;

  function suggest(q, D) {
    const box = el("div", "none"), btn = el("button", "sugbtn", "이 순위가 있었으면 좋겠어요"); btn.type = "button";
    box.append(el("p", "", "찾는 순위가 없어요."), btn);
    const mail = el("p", "mailnote", "메일 제보: "), a = el("a", "", D.email); a.href = "mailto:" + D.email; mail.append(a); box.append(mail);
    btn.addEventListener("click", () => {
      const f = el("form", "sugform"), lab = el("label", "sr", "보고 싶은 순위 한 줄"), inp = el("input"), go = el("button", "", "보내기");
      f.noValidate = true; lab.htmlFor = inp.id = "sugt"; go.type = "submit";
      Object.assign(inp, { maxLength: 100, value: q, placeholder: "예: 커피 많이 마시는 나라 (개인정보는 적지 마세요)", autocomplete: "off" });
      f.append(lab, inp, go); btn.replaceWith(f); inp.focus();
      f.addEventListener("submit", async e => {
        e.preventDefault(); const text = inp.value.trim(); if (text.length < 2) { inp.focus(); return; }
        go.disabled = true; let j = {}; try { j = await (await post("/api/suggest", { text, q })).json(); } catch {}
        if (j.error === "personal") { box.querySelector(".err")?.remove(); f.after(el("p", "err", "이메일·전화번호 같은 개인정보는 빼고 적어 주세요.")); go.disabled = false; return; }
        f.replaceWith(el("p", "thanks", j.ok ? "고마워요! 잘 받았어요." : "지금은 보내지 못했어요. 메일로 알려 주세요."));
      });
    });
    return box;
  }

  async function run() {
    const my = ++seq, raw = sq.value.trim(), q = norm(raw); clearTimeout(timer);
    let D; try { D = await data(); } catch { if (my === seq) { sres.innerHTML = `<div class="none"><p>검색 자료를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p></div>`; show(true); } return; }
    if (my !== seq) return;
    if (!q) {
      const rec = store.get(RQ, []), chip = w => `<button type="button" class="sw" data-q="${esc(w)}">${esc(w)}</button>`;
      sres.innerHTML = (rec.length ? `<h3>최근 검색어 <button type="button" class="clr">지우기</button></h3><div class="sws">${rec.map(chip).join("")}</div>` : "") + `<h3>많이 찾는 검색어</h3><div class="sws">${D.pop.map(chip).join("")}</div>`;
    } else {
      const cty = D.c.filter(c => norm(c[1]).includes(q) || norm(c[3]).includes(q)).slice(0, 2).map(c => li(`/country/${c[0]}/`, `<b>${hl(c[1], q)} 순위 ${c[2]}가지 모아 보기</b>`, "cty"));
      const rk = D.r.filter(r => norm(r.t).includes(q) || norm(r.b).includes(q)).slice(0, 6).map(r => li(`/${r.id}/`, `<b>${hl(r.t, q)}</b>${norm(r.t).includes(q) ? "" : `<span>${hl(r.b, q)}</span>`}`));
      const hit = D.r.flatMap(r => r.i.filter(x => norm(x[0]).includes(q) || norm(x[1]).includes(q)).map(x => [r, x])).sort((a, b) => a[1][3] - b[1][3]);
      const it = hit.slice(0, 40).map(([r, x]) => li(`/${r.id}/`, `<b><em>${x[4] ? "공동 " : ""}${esc(x[3])}위</em> ${hl(x[0], q)}</b><span>${esc(r.t)}${norm(x[0]).includes(q) || !x[1] ? "" : " · " + hl(x[1], q)}</span>`));
      sres.innerHTML = list("나라", cty) + list("순위", rk) + list("순위 속 이름", it);
      if (!sres.innerHTML) { sres.append(suggest(raw, D)); timer = setTimeout(() => logMiss(raw), 1500); }
    }
    opts = [...sres.querySelectorAll("[role=option]")]; opts.forEach((o, i) => { o.id = "so" + i; }); at = -1; sq.removeAttribute("aria-activedescendant");
    sres.scrollTop = 0; show(true);
  }
  sq.addEventListener("focus", run);
  sq.addEventListener("click", () => { if (sres.hidden) run(); });
  sq.addEventListener("input", run);
  sq.addEventListener("keydown", e => {
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !e.isComposing) { e.preventDefault(); if (sres.hidden) run(); else move(e.key === "ArrowDown" ? 1 : -1); }
    else if (e.key === "Enter") {
      const a = opts[at < 0 ? 0 : at];
      if (norm(sq.value) && a) { remember(sq.value); location.href = a.href; } else if (sq.value.trim()) { clearTimeout(timer); logMiss(sq.value.trim()); }
    } else if (e.key === "Escape") { e.preventDefault(); close(); }
  });
  sres.addEventListener("click", e => {
    const w = e.target.closest(".sw"), a = e.target.closest("a[role=option]");
    if (w) { sq.value = w.dataset.q; sq.focus(); run(); }
    else if (e.target.closest(".clr")) { store.set(RQ, []); sq.focus(); run(); }
    else if (a) remember(sq.value);
  });
  // 밖을 누르거나, 초점이 나가거나, 다른 화면으로 가면 닫음 (뒤로 가기로 돌아와도 닫힌 채)
  document.addEventListener("click", e => { if (!e.composedPath().includes(wrap)) close(); });
  wrap.addEventListener("focusout", e => { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) close(); });
  addEventListener("pagehide", () => { close(); sq.value = ""; sq.blur(); });
}

// ── 저장(하트) ──
const saved = () => store.get("wr-saved", []);
export function paintSaves(box = document) {
  const s = saved();
  for (const b of box.querySelectorAll("[data-save]")) {
    const on = s.includes(b.dataset.save), t = b.querySelector("span"); b.setAttribute("aria-pressed", on); if (t) t.textContent = on ? "저장됨" : "저장";
  }
}
paintSaves();
document.addEventListener("click", e => {
  const b = e.target.closest("[data-save]"); if (!b) return;
  const id = b.dataset.save, s = saved(), on = !s.includes(id);
  store.set("wr-saved", on ? [id, ...s] : s.filter(x => x !== id));
  paintSaves(); toast(on ? "내 목록에 저장했어요" : "저장을 취소했어요"); if ($("saved")) renderSaved();
});

// ── '왜 N위일까?' 말풍선 ──
document.addEventListener("click", e => {
  const wb = e.target.closest(".why"); if (!wb) return;
  const box = wb.closest(".podium"), sp = wb.closest(".spot"), on = !sp.classList.contains("open");
  for (const o of box.querySelectorAll(".spot.open")) { o.classList.remove("open"); o.querySelector(".why").setAttribute("aria-expanded", "false"); }
  if (on) { sp.classList.add("open"); wb.setAttribute("aria-expanded", "true"); }
});

// ── 순위 넘겨보기 (전체 화면 카드) ──
async function openStory(first) {
  let D; try { D = await data(); } catch { toast("순위를 불러오지 못했어요"); return; }
  const all = D.r.map(r => r.id), k = all.indexOf(first);
  const order = first === "rand" ? shuffle(all) : [...all.slice(k), ...all.slice(0, k)];
  const dlg = el("dialog", "story"); dlg.setAttribute("aria-label", "순위 넘겨보기");
  dlg.innerHTML = `<div class="stop"><div class="sprog" role="progressbar" aria-label="넘겨 본 순위" aria-valuemin="1" aria-valuemax="${order.length}"><i></i></div><div class="sbar"><span class="snum"></span><button type="button" class="sx" aria-label="닫기">✕</button></div></div><div class="scard" aria-live="polite"></div><div class="sact"><button type="button" class="more smain"></button><a class="more alt"></a></div><p class="skey">왼쪽을 누르면 이전, 오른쪽을 누르면 다음</p>`;
  const q = s => dlg.querySelector(s); let i = 0, open = false;
  const draw = () => {
    const r = D.by[order[i]], [g, c] = D.g[r.g];
    dlg.style.setProperty("--gc", c); q(".sprog i").style.width = 100 * (i + 1) / order.length + "%"; q(".sprog").setAttribute("aria-valuenow", i + 1);
    q(".snum").textContent = `${i + 1} / ${order.length}`;
    q(".scard").innerHTML = `<p class="sg"><i></i>${esc(g)}</p><h2>${esc(r.t)}, 1위는?</h2>` + (open ? podium(r) : `<div class="sq1" aria-hidden="true">?</div>`);
    q(".smain").textContent = open ? (i + 1 < order.length ? "다음 순위" : "끝내기") : "정답 보기";
    const a = q("a.alt"); a.href = `/${r.id}/`; a.textContent = "전체 순위 보기"; a.hidden = !open;
  };
  const go = d => { if (i + d < 0) return; if (i + d >= order.length) { toast("모든 순위를 다 봤어요"); shut(); return; } i += d; open = false; draw(); };
  const main = () => { if (open) go(1); else { open = true; draw(); } };
  // 휴대폰 '뒤로 가기'로도 닫히게
  const done = () => { removeEventListener("popstate", done); dlg.close(); dlg.remove(); root.classList.remove("lock"); };
  const shut = () => history.back();
  history.pushState({ story: 1 }, ""); addEventListener("popstate", done);
  dlg.addEventListener("cancel", e => { e.preventDefault(); shut(); });
  dlg.addEventListener("click", e => {
    if (e.target.closest(".sx")) return shut();
    if (e.target.closest(".smain")) return main();
    if (e.target.closest("a,button")) return;
    const x = e.clientX / innerWidth; if (x < .3) go(-1); else if (x > .7) go(1); else main();
  });
  dlg.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") go(-1); else if (e.key === "ArrowRight") go(1);
    else if (e.key === " " && !e.target.closest("a,button")) main(); else return;
    e.preventDefault();
  });
  document.body.append(dlg); root.classList.add("lock"); draw(); dlg.showModal(); q(".smain").focus();
}
document.addEventListener("click", e => { const b = e.target.closest("[data-story]"); if (b) openStory(b.dataset.story); });

// ── 이미지 저장 (1080×1350) ──
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-img]"); if (!b) return;
  b.disabled = true;
  try { const D = await data(), m = await import("/card.js"); await m.saveRanking(D.by[b.dataset.img], D); } catch { toast("이미지를 만들지 못했어요"); }
  b.disabled = false;
});

// ── 첫 화면 ──
const today = $("today");
if (today) {
  // 오늘의 순위 (한국 날짜 기준, build.mjs 와 같은 계산)
  const day = kday(), order = today.dataset.order.split(","), id = order[(day * Number(today.dataset.step || 8)) % order.length], box = $("todayBox");
  if (box.dataset.id !== id) { const tpl = today.querySelector(`template[data-id="${id}"]`); if (tpl) { box.replaceChildren(tpl.content.cloneNode(true)); box.dataset.id = id; } }
  const k = new Date(Date.now() + 9 * 3600e3); $("todayDate").textContent = `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일`;

  const fill = (sec, D, list) => { sec.querySelector(".rail").innerHTML = cardsOf(D, list); sec.hidden = !list.length; paintSaves(sec); };
  const seen = () => { const s = store.get("wr-seen", []); if (s.length) data().then(D => fill($("seen"), D, s)).catch(() => {}); else $("seen").hidden = true; };
  seen(); addEventListener("pageshow", e => { if (e.persisted) { seen(); paintSaves(); } });
  // 가장 놀라운 순위 TOP5: '놀라워요'가 많은 순 (3개 이상 모이면 보임)
  Promise.all([data(), fetch("/api/react").then(r => r.ok ? r.json() : {})]).then(([D, c]) => {
    const top = Object.entries(c).filter(([id, n]) => D.by[id] && n[0] > 0).sort((a, b) => b[1][0] - a[1][0]).slice(0, 5).map(x => x[0]);
    if (top.length >= 3) fill($("top5"), D, top);
  }).catch(() => {});

  // 알고 계셨어요? (몇 초마다 바뀜)
  const fa = $("fact"), facts = JSON.parse($("facts").textContent); let i = day % facts.length, paused = false;
  setInterval(() => {
    if (paused || document.hidden || calm()) return;
    i = (i + 1) % facts.length; fa.classList.add("out");
    setTimeout(() => { fa.href = "/" + facts[i].id + "/"; fa.replaceChildren(el("span", "ft", facts[i].tab), facts[i].t); fa.classList.remove("out"); }, 250);
  }, 5000);
  for (const [ev, v] of [["mouseenter", true], ["mouseleave", false], ["focus", true], ["blur", false]]) fa.addEventListener(ev, () => { paused = v; });
}

// ── 게임 (첫 화면 '오늘의 대결', /play/) ──
if (document.querySelector("[data-duel],[data-quiz]")) import("/games.js").then(m => m.start()).catch(() => {
  for (const p of document.querySelectorAll(".dwait")) p.textContent = "게임을 불러오지 못했어요. 새로고침해 주세요.";
});

// 퀴즈 결과 공유 페이지: 주소의 ?s=점수
const ql = $("qland");
if (ql) { const s = new URLSearchParams(location.search).get("s"); if (/^\d+$/.test(s || "") && +s >= +ql.dataset.lo && +s <= +ql.dataset.hi) $("qlandScore").textContent = `친구는 ${ql.dataset.total}문제 중 ${s}개를 맞혔어요. 나는 몇 개나 맞힐까요?`; }

// ── 순위 페이지 ──
const rank = $("rank");
if (rank) {
  const id = rank.dataset.id;
  store.set("wr-seen", [id, ...store.get("wr-seen", []).filter(x => x !== id)].slice(0, 10));
  const sh = $("share");
  sh.addEventListener("click", () => share(location.origin + location.pathname, sh.dataset.title + " | 세상의 모든 순위", sh.dataset.text));

  // 옆으로 70px 넘게 밀면 이전·다음 (가로로 넘기는 영역·화면 가장자리·확대 중에는 제외)
  let s = null;
  const sideways = t => { for (let n = t; n && n !== document.body; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true; return !!t.closest("input,textarea"); };
  document.addEventListener("touchstart", e => {
    const t = e.touches[0]; s = null;
    if (e.touches.length > 1 || (window.visualViewport && visualViewport.scale > 1.05) || t.clientX < 24 || t.clientX > innerWidth - 24 || root.classList.contains("lock") || sideways(e.target)) return;
    s = [t.clientX, t.clientY];
  }, { passive: true });
  document.addEventListener("touchend", e => {
    if (!s) return; const t = e.changedTouches[0], x = t.clientX - s[0], y = t.clientY - s[1]; s = null;
    if (Math.abs(x) > 70 && Math.abs(x) > Math.abs(y) * 1.5) location.href = "/" + (x < 0 ? rank.dataset.next : rank.dataset.prev) + "/";
  }, { passive: true });
  document.addEventListener("touchcancel", () => { s = null; }, { passive: true });

  // 놀라워요 / 알고 있었어요 (이 브라우저에서 순위당 한 번)
  const box = $("react"), mine = () => store.get("wr-react", {})[id];
  const paint = () => {
    const m = mine(); box.classList.toggle("done", !!m);
    for (const b of box.querySelectorAll("button")) { b.disabled = !!m; b.setAttribute("aria-pressed", !!m && m.k === b.dataset.k); if (m && m.n) b.querySelector("b").textContent = m.n[b.dataset.k === "wow" ? 0 : 1].toLocaleString("ko-KR"); }
  };
  paint();
  box.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || mine()) return;
    for (const x of box.querySelectorAll("button")) x.disabled = true;
    let j = {}; try { j = await (await post("/api/react", { id, k: b.dataset.k })).json(); } catch {}
    if (j.ok) { store.set("wr-react", { ...store.get("wr-react", {}), [id]: { k: b.dataset.k, n: j.n } }); toast("고마워요!"); }
    else toast(j.error === "full" ? "오늘은 반응이 다 찼어요. 내일 다시 눌러 주세요" : "지금은 저장하지 못했어요");
    paint();
  });
}

// ── 둘러보기 ──
if ($("all")) {
  const grid = $("agrid"), base = [...grid.children], p = new URLSearchParams(location.search);
  const f = { fg: /^[0-3]$/.test(p.get("g") || "") ? p.get("g") : "", fs: ["abc", "kr"].includes(p.get("s")) ? p.get("s") : "" };
  const paint = () => {
    for (const k of ["fg", "fs"]) for (const b of document.querySelectorAll(`[data-${k}]`)) b.setAttribute("aria-pressed", b.dataset[k] === f[k]);
    let l = base.filter(c => (!f.fg || c.dataset.g === f.fg) && (f.fs !== "kr" || c.dataset.kr === "1"));
    if (f.fs === "abc") l = l.sort((a, b) => a.querySelector("b").textContent.localeCompare(b.querySelector("b").textContent, "ko"));
    grid.replaceChildren(...l); $("fcount").textContent = `순위 ${l.length}가지`;
  };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-fg],[data-fs]"); if (!b) return;
    const k = "fg" in b.dataset ? "fg" : "fs"; f[k] = b.dataset[k]; paint();
    const q = new URLSearchParams(); if (f.fg) q.set("g", f.fg); if (f.fs) q.set("s", f.fs); history.replaceState(null, "", "/all/" + (q.size ? "?" + q : ""));
  });
  paint();
}

// ── 내 목록 ──
async function renderSaved() {
  const s = saved(), n = store.get("wr-seen", []), quiz = store.get("wr-best-quiz", null), st = store.get("wr-best-streak", 0);
  const empty = (t, href, a) => `<p class="empty">${t} <a href="${href}">${a}</a></p>`;
  let D; try { D = await data(); } catch { $("svlist").innerHTML = `<p class="empty">순위를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>`; return; }
  $("svlist").innerHTML = cardsOf(D, s) || empty("아직 저장한 순위가 없어요. 마음에 드는 순위에서 하트를 눌러 보세요.", "/all/", "순위 둘러보기 →");
  $("snlist").innerHTML = cardsOf(D, n) || empty("아직 본 순위가 없어요. 오늘의 순위부터 볼까요?", "/", "홈으로 가기 →");
  $("seenclr").hidden = !n.length;
  $("bestlist").innerHTML = quiz == null && !st ? empty("아직 게임 기록이 없어요. 1위 맞히기 퀴즈 한 판 어때요?", "/play/", "게임하러 가기 →")
    : `<div class="best"><a href="/play/"><span>1위 맞히기 퀴즈</span><b>${quiz == null ? "기록 없음" : quiz + " / 10"}</b></a><a href="/play/"><span>더 높은 쪽 고르기</span><b>${st ? st + "연승" : "기록 없음"}</b></a></div>`;
  paintSaves();
}
if ($("saved")) {
  renderSaved(); addEventListener("pageshow", e => { if (e.persisted) renderSaved(); });
  $("seenclr").addEventListener("click", () => { store.set("wr-seen", []); renderSaved(); toast("최근 본 순위를 지웠어요"); });
}

// ── 앱처럼 설치 (PWA) ──
if ("serviceWorker" in navigator) addEventListener("load", async () => {
  try {
    await navigator.serviceWorker.register("/sw.js"); const reg = await navigator.serviceWorker.ready;
    const keep = [location.href, ...performance.getEntriesByType("resource").map(r => r.name).filter(u => /^https:\/\/fonts\.g(oogleapis|static)\.com\//.test(u))];
    reg.active.postMessage({ keep });
  } catch {}
});
let ask = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; });
{
  // 두 번째 방문부터 휴대폰에서 '홈 화면에 추가' 안내를 한 번만
  let first = false; try { first = !sessionStorage.getItem("wr-in"); sessionStorage.setItem("wr-in", "1"); } catch {}
  const v = store.get("wr-visits", 0) + (first ? 1 : 0); if (first) store.set("wr-visits", v);
  const app = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (v >= 2 && !app && !store.get("wr-install", 0) && matchMedia("(max-width: 760px)").matches) setTimeout(() => {
    store.set("wr-install", 1);
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent), bar = el("aside", "install"); bar.setAttribute("aria-label", "홈 화면에 추가 안내");
    bar.innerHTML = `<img src="/icons/icon-192.png" alt="" width="44" height="44"><p><b>홈 화면에 추가</b><span>${ask ? "앱처럼 바로 열 수 있어요." : ios ? "아래 공유 버튼 → '홈 화면에 추가'를 누르세요." : "브라우저 메뉴 → '홈 화면에 추가'를 누르세요."}</span></p>${ask ? `<button type="button" class="iy">추가</button>` : ""}<button type="button" class="ix" aria-label="안내 닫기">✕</button>`;
    bar.addEventListener("click", async e => { if (e.target.closest(".iy") && ask) { ask.prompt(); try { await ask.userChoice; } catch {} bar.remove(); } else if (e.target.closest(".ix")) bar.remove(); });
    document.body.append(bar);
  }, 1500);
}

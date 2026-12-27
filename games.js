// 게임: 1위 맞히기 퀴즈 · 더 높은 쪽 고르기 (첫 화면 '오늘의 대결'도 같은 코드)
import { data, store, shuffle, esc, share, toast, kday, calm } from "/app.js";

const val = x => `${x[4] ? "공동 " : ""}${x[3]}위${x[2] ? " · " + x[2] : ""}`;

// ── 1위 맞히기: 항목 4개 이상인 순위에서 10문제, 보기는 1~4위를 섞어서 ──
function quiz(box, D) {
  const N = 10; let qs, i, score;
  const start = () => { qs = shuffle(D.r.filter(r => r.i.length >= 4)).slice(0, N); i = 0; score = 0; ask(true); };
  function ask(focus) {
    const r = qs[i], top = r.i[0], opts = shuffle(r.i.slice(0, 4));
    box.innerHTML = `<p class="gnum"><span>${i + 1} / ${N}</span><span>맞힌 문제 ${score}개</span></p><div class="gbar"><i style="width:${100 * i / N}%"></i></div><h3 class="gq" tabindex="-1">${esc(r.q)}</h3><div class="gopts">${opts.map((x, k) => `<button type="button" data-k="${k}">${esc(x[0])}</button>`).join("")}</div><div class="gafter" role="status"></div>`;
    if (focus) box.querySelector(".gq").focus({ preventScroll: true });
    box.querySelector(".gopts").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b || b.disabled) return;
      const ok = opts[b.dataset.k] === top; if (ok) score++;
      for (const o of box.querySelectorAll(".gopts button")) { const x = opts[o.dataset.k]; o.disabled = true; o.innerHTML = `${esc(x[0])}<small>${esc(val(x))}</small>`; if (x === top) o.classList.add("right"); else if (o === b) o.classList.add("wrong"); }
      box.querySelector(".gnum span:last-child").textContent = `맞힌 문제 ${score}개`;
      const a = box.querySelector(".gafter");
      a.innerHTML = `<p><b>${ok ? "정답이에요!" : `아쉬워요. 1위는 ${esc(top[0])}`}</b></p>${r.w[0] ? `<p class="gwhy"><b>왜 1위일까?</b> ${esc(r.w[0])}</p>` : ""}<div class="gnext"><button type="button" class="more">${i + 1 < N ? "다음 문제" : "결과 보기"}</button></div>`;
      const n = a.querySelector(".more"); n.addEventListener("click", () => { if (++i < N) ask(true); else end(); });
      n.focus({ preventScroll: true }); n.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
    });
  }
  function end() {
    const t = D.tiers.findIndex(x => score >= x.lo && score <= x.hi), T = D.tiers[t], old = store.get("wr-best-quiz", null), best = Math.max(score, old ?? 0);
    store.set("wr-best-quiz", best);
    box.innerHTML = `<div class="qresult" tabindex="-1"><p class="kick">퀴즈 결과</p><p class="qtier">${esc(T.title)}</p><p class="qline">${N}문제 중 ${score}개 맞혔어요. ${esc(T.line)}.</p><p class="kick">${old == null || score > old ? "새 최고 점수!" : `최고 점수 ${best}개`}</p><div class="qbtns"><button type="button" class="more" data-a="share">결과 공유</button><button type="button" class="qagain" data-a="img">이미지 저장</button><button type="button" class="qagain" data-a="again">다시 풀기</button></div></div>`;
    const res = box.firstElementChild; res.focus({ preventScroll: true }); res.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
    res.addEventListener("click", async e => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      if (b.dataset.a === "again") start();
      else if (b.dataset.a === "share") share(`${location.origin}/quiz/${t + 1}/?s=${score}`, "순위 퀴즈 결과 | 세상의 모든 순위", `순위 퀴즈 ${N}문제 중 ${score}개 맞혔어요! 나는 '${T.title}'`);
      else { b.disabled = true; try { await (await import("/card.js")).saveQuiz(score, N, T, D); } catch { toast("이미지를 만들지 못했어요"); } b.disabled = false; }
    });
  }
  const go = document.createElement("p"); go.className = "more-wrap"; go.innerHTML = `<button type="button" class="more">퀴즈 시작</button>`;
  go.firstChild.addEventListener("click", start); box.append(go);
}

// ── 더 높은 쪽 고르기: 등수가 다른 두 항목 ──
function duel(box, D) {
  let streak = 0, first = box.dataset.duel === "day", last = "";
  const pairs = r => r.i.flatMap((a, x) => r.i.slice(x + 1).filter(b => b[3] !== a[3]).map(b => [a, b]));
  function next(focus) {
    let r, p;
    if (first) { const d = kday(); r = D.r[(d * 11) % D.r.length]; const l = pairs(r); p = l[(d * 7) % l.length]; if (d % 2) p = [p[1], p[0]]; first = false; } // 첫 판은 오늘 모두 같은 문제
    else { do r = D.r[Math.floor(Math.random() * D.r.length)]; while (r.id === last); const l = pairs(r); p = shuffle(l[Math.floor(Math.random() * l.length)]); }
    last = r.id;
    box.innerHTML = `<p class="gnum"><span>연승 ${streak}</span><span>최고 ${store.get("wr-best-streak", 0)}연승</span></p><h3 class="gq" tabindex="-1">${esc(r.t)}<small>등수가 더 높은 쪽은?</small></h3><div class="vs">${p.map((x, k) => `<button type="button" data-k="${k}"><b>${esc(x[0])}</b><span></span></button>`).join(`<i aria-hidden="true">VS</i>`)}</div><div class="gafter" role="status"></div>`;
    if (focus) box.querySelector(".gq").focus({ preventScroll: true });
    box.querySelector(".vs").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b || b.disabled) return;
      const win = Number(p[0][3]) < Number(p[1][3]) ? 0 : 1, ok = Number(b.dataset.k) === win;
      streak = ok ? streak + 1 : 0; const best = store.get("wr-best-streak", 0), nb = streak > best; if (nb) store.set("wr-best-streak", streak);
      for (const o of box.querySelectorAll(".vs button")) { const k = Number(o.dataset.k); o.disabled = true; o.querySelector("span").textContent = val(p[k]); if (k === win) o.classList.add("right"); else if (o === b) o.classList.add("wrong"); }
      const s = box.querySelectorAll(".gnum span"); s[0].textContent = `연승 ${streak}`; s[1].textContent = `최고 ${Math.max(best, streak)}연승`;
      const a = box.querySelector(".gafter");
      a.innerHTML = `<p><b>${ok ? `맞혔어요! ${streak}연승${nb && streak > 1 ? " · 새 기록" : ""}` : `아쉬워요. ${esc(p[win][0])} 쪽이 더 높아요`}</b></p><div class="gnext"><button type="button" class="more">${ok ? "다음 대결" : "다시 도전"}</button><a class="more alt" href="/${r.id}/">전체 순위 보기</a></div>`;
      const n = a.querySelector(".more"); n.addEventListener("click", () => next(true)); n.focus({ preventScroll: true });
    });
  }
  next(false);
}

export async function start() {
  const D = await data();
  for (const b of document.querySelectorAll("[data-quiz]")) quiz(b, D);
  for (const b of document.querySelectorAll("[data-duel]")) duel(b, D);
}

// 세상의 모든 순위 — Worker (페이지는 정적 파일, 아래 주소만 이 코드가 처리)
//   POST /api/miss     { q }     검색 결과가 없던 검색어 기록 (익명, 날짜만)
//   POST /api/suggest  { text }  '이 순위가 있었으면 좋겠어요' 한 줄 제안
//   POST /api/react    { id, k } '놀라워요(wow) / 알고 있었어요(knew)' 숫자 +1 (KV, 누가 눌렀는지는 저장 안 함)
//   GET  /api/react              순위별 숫자 { id: [놀라워요, 알고 있었어요] } → 홈 '가장 놀라운 순위 TOP5'
//   GET  /admin/                 관리 페이지 (비밀번호: 환경변수 ADMIN_PASSWORD)
// 저장소: D1 데이터베이스 (wrangler.jsonc 의 DB). IP·기기 정보는 저장하지 않음.
import RANKINGS from "./rankings.json";

const DAILY_CAP = 2000; // 하루 저장 한도 (D1 무료 한도를 지키려고, 넘으면 조용히 무시)
// KV 무료 쓰기 한도(하루 1,000번)는 계정의 모든 사이트가 함께 씀 → 이 사이트는 하루 100번까지만
const REACT_CAP = 100;
const IDS = new Set(RANKINGS.map(r => r.id));
let seen = { t: 0, c: {} }; // KV 읽기를 아끼려고 10분 동안 기억
const kstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const js = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// 개인정보처럼 보이는 글(이메일·전화번호·긴 숫자)은 저장하지 않음
const looksPersonal = s => /[^\s@]+@[^\s@]+\.[^\s@]+/.test(s) || /(\d[\s-]?){8,}/.test(s);
const clean = (s, max) => String(s || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

async function readBody(req) {
  if (req.method !== "POST") return null;
  if (Number(req.headers.get("content-length") || 0) > 2000) return null;
  try { return await req.json(); } catch { return null; }
}
// 하루 한도: 날짜별 카운터를 하나 올리고, 한도를 넘었으면 false
async function underCap(db, day, cap = DAILY_CAP) {
  const row = await db.prepare("INSERT INTO daily (day, n) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1 RETURNING n").bind(day).first();
  return row && row.n <= cap;
}

// 반응 숫자: KV 의 "counts" 하나에 순위별 [놀라워요, 알고 있었어요]
async function react(req, env) {
  if (!env.REACT) return js({ ok: false }, 503);
  if (req.method === "GET") {
    if (Date.now() - seen.t > 600e3) seen = { t: Date.now(), c: (await env.REACT.get("counts", "json")) || {} };
    return new Response(JSON.stringify(seen.c), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=600" } });
  }
  const o = req.headers.get("origin");
  if (o && o !== new URL(req.url).origin) return js({ ok: false }, 403);
  const b = await readBody(req);
  if (!b || !IDS.has(b.id) || !["wow", "knew"].includes(b.k)) return js({ ok: false }, 400);
  if (!env.DB || !(await underCap(env.DB, "react:" + kstDay(), REACT_CAP))) return js({ ok: false, error: "full" }, 429);
  const c = (await env.REACT.get("counts", "json")) || {}, n = c[b.id] || [0, 0];
  n[b.k === "wow" ? 0 : 1]++; c[b.id] = n;
  await env.REACT.put("counts", JSON.stringify(c));
  seen = { t: Date.now(), c };
  return js({ ok: true, n });
}
async function api(req, env, path) {
  if (path === "/api/react") return react(req, env);
  if (!env.DB) return js({ ok: false, error: "no-db" }, 503);
  const body = await readBody(req);
  if (!body) return js({ ok: false }, 400);
  const day = kstDay();
  if (path === "/api/miss") {
    const q = clean(body.q, 40);
    if (q.length < 2 || looksPersonal(q)) return js({ ok: true, skipped: true });
    if (!(await underCap(env.DB, day))) return js({ ok: true, skipped: true });
    await env.DB.prepare("INSERT INTO misses (q, day) VALUES (?1, ?2)").bind(q, day).run();
    return js({ ok: true });
  }
  if (path === "/api/suggest") {
    const text = clean(body.text, 100), q = clean(body.q, 40);
    if (text.length < 2) return js({ ok: false, error: "short" }, 400);
    if (looksPersonal(text)) return js({ ok: false, error: "personal" }, 400);
    if (!(await underCap(env.DB, day))) return js({ ok: true, skipped: true });
    await env.DB.prepare("INSERT INTO suggestions (text, q, day) VALUES (?1, ?2, ?3)").bind(text, looksPersonal(q) ? "" : q, day).run();
    return js({ ok: true });
  }
  return js({ ok: false }, 404);
}

// 비밀번호 확인 (브라우저 기본 로그인 창, 아이디는 아무거나)
async function authed(req, env) {
  const h = req.headers.get("authorization") || "";
  if (!h.startsWith("Basic ")) return false;
  let pw = "";
  try { pw = atob(h.slice(6)).split(":").slice(1).join(":"); } catch { return false; }
  const enc = new TextEncoder(), a = await crypto.subtle.digest("SHA-256", enc.encode(pw)), b = await crypto.subtle.digest("SHA-256", enc.encode(env.ADMIN_PASSWORD));
  return crypto.subtle.timingSafeEqual(a, b);
}

async function admin(req, env) {
  const noStore = { "cache-control": "no-store", "x-robots-tag": "noindex", "content-type": "text/html; charset=utf-8" };
  if (!env.ADMIN_PASSWORD) return new Response("관리자 비밀번호(ADMIN_PASSWORD)가 아직 설정되지 않아 잠겨 있습니다. README의 '관리 페이지' 안내를 보세요.", { status: 503, headers: noStore });
  if (!(await authed(req, env))) return new Response("비밀번호가 필요합니다.", { status: 401, headers: { ...noStore, "www-authenticate": 'Basic realm="world-ranking admin", charset="UTF-8"' } });
  const today = kstDay();
  let top = [], sug = [], days = [];
  if (env.DB) {
    top = (await env.DB.prepare("SELECT q, COUNT(*) AS n, MAX(day) AS last FROM misses GROUP BY q ORDER BY n DESC, last DESC LIMIT 200").all()).results;
    sug = (await env.DB.prepare("SELECT text, q, day FROM suggestions ORDER BY id DESC LIMIT 200").all()).results;
    days = (await env.DB.prepare("SELECT day, n FROM daily WHERE day NOT LIKE 'react:%' ORDER BY day DESC LIMIT 14").all()).results;
  }
  const due = [...RANKINGS].sort((a, b) => a.nextCheck.localeCompare(b.nextCheck));
  const row = r => `<tr class="${r.nextCheck <= today ? "late" : ""}"><td><a href="/${r.id}/">${esc(r.title)}</a></td><td>${r.cycle === "monthly" ? "매달" : "매년"}</td><td>${esc(r.nextCheck)}${r.nextCheck <= today ? " · 확인할 때 지남" : ""}</td><td>${esc(r.updated)}</td><td>${esc(r.asof)}</td></tr>`;
  const late = due.filter(r => r.nextCheck <= today).length;
  return new Response(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>관리 | 세상의 모든 순위</title>
<style>body{font:15px/1.6 system-ui,"Noto Sans KR",sans-serif;margin:0;color:#17181c}main{max-width:960px;margin:0 auto;padding:20px}h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:28px 0 8px}
table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #e4e4e8;vertical-align:top}th{color:#686a72;font-weight:500}
.late td{color:#c62828;font-weight:700}.late a{color:#c62828}.muted{color:#686a72;font-size:13px}.n{text-align:right;font-variant-numeric:tabular-nums}.wrap{overflow-x:auto}a{color:inherit}</style></head><body><main>
<h1>관리</h1><p class="muted">오늘(한국 시간) ${today} · 이 페이지는 검색엔진에 나오지 않습니다.</p>
<h2>다시 확인할 순위 <span class="muted">${late ? `${late}개 지남(빨간색)` : "지난 것 없음"}</span></h2>
<div class="wrap"><table><thead><tr><th>순위</th><th>주기</th><th>다음 확인</th><th>사이트 확인</th><th>자료 기준</th></tr></thead><tbody>${due.map(row).join("")}</tbody></table></div>
<h2>많이 찾았는데 없던 검색어 <span class="muted">${top.length}개</span></h2>
<div class="wrap"><table><thead><tr><th>검색어</th><th class="n">횟수</th><th>마지막</th></tr></thead><tbody>${top.map(r => `<tr><td>${esc(r.q)}</td><td class="n">${r.n}</td><td>${esc(r.last)}</td></tr>`).join("") || `<tr><td colspan="3" class="muted">아직 없음</td></tr>`}</tbody></table></div>
<h2>순위 제안 <span class="muted">최근 ${sug.length}개</span></h2>
<div class="wrap"><table><thead><tr><th>제안</th><th>검색어</th><th>날짜</th></tr></thead><tbody>${sug.map(r => `<tr><td>${esc(r.text)}</td><td>${esc(r.q || "")}</td><td>${esc(r.day)}</td></tr>`).join("") || `<tr><td colspan="3" class="muted">아직 없음</td></tr>`}</tbody></table></div>
<h2>날짜별 저장 수 <span class="muted">하루 ${DAILY_CAP}개까지</span></h2>
<p>${days.map(d => `${esc(d.day)}: ${d.n}`).join(" · ") || "아직 없음"}</p>
</main></body></html>`, { headers: noStore });
}

export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    try {
      if (path.startsWith("/api/")) return await api(req, env, path);
      if (path === "/admin" || path.startsWith("/admin/")) return await admin(req, env);
    } catch (e) {
      return js({ ok: false, error: "server" }, 500);
    }
    return env.ASSETS.fetch(req);
  },
};

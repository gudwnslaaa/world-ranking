// config.js + data.js → index.html, <순위>/index.html, country/<코드>/, quiz/<1~4>/, about/, privacy/, 404.html,
//                       og/*.png, sitemap.xml, robots.txt, worker/rankings.json(관리 페이지용) 생성
// 실행: npm run build   (Cloudflare Workers Builds도 배포 전에 이 명령을 실행)
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE } from "../config.js";
import { SEO, R, KR, G, WHY } from "../data.js";
import { ogPng } from "./og.mjs";
import { icon, iconFor } from "./icons.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const strip = s => String(s).replace(/<[^>]+>/g, "");
const json = o => JSON.stringify(o).replace(/</g, "\\u003c");
const url = p => SITE.origin + p;
const isKr = n => KR.includes(n);
const rankOf = (it, i) => it[3] || String(i + 1);
const valTxt = (r, it) => it[2] != null && it[2] !== "" && r.fmt ? r.fmt(it[2]) : "";
const isoDate = d => { const [y, m, dd] = d.split(".").map(Number); return `${y}-${String(m).padStart(2, "0")}-${String(dd).padStart(2, "0")}`; };
function widths(r) {
  const v = r.items.map(x => x[2]).filter(x => x != null && x !== "");
  if (!v.length) return null;
  const mx = Math.max(...v), mn = Math.min(...v);
  return x => (x == null || x === "") ? null : r.inv ? Math.round(100 * mn / x) : Math.round(100 * x / mx);
}
// 같은 등수가 둘 이상이면 '공동'
const tiedSet = r => { const c = {}; r.items.forEach((it, i) => { const k = rankOf(it, i); c[k] = (c[k] || 0) + 1; }); return k => c[k] > 1; };

// 버튼 순서(묶음 순서)대로 정리한 순위 목록
const ORDER = G.flatMap(([, ids]) => ids);
const byId = Object.fromEntries(R.map(r => [r.id, r]));
const groupOf = id => G.find(([, ids]) => ids.includes(id));
{
  for (const r of R) {
    if (!SEO[r.id]) throw new Error(`data.js SEO에 "${r.id}" 제목이 없습니다`);
    if (!r.quiz) throw new Error(`data.js "${r.id}"에 quiz 질문이 없습니다`);
    if (!/^\d{4}\.\d{1,2}\.\d{1,2}$/.test(r.updated || "")) throw new Error(`data.js "${r.id}"의 updated는 2026.12.3 형식이어야 합니다`);
    if (!/\d{4}년/.test(r.asof || "")) throw new Error(`data.js "${r.id}"의 asof는 "2026년 4월 발표"처럼 써야 합니다`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.added || "")) throw new Error(`data.js "${r.id}"의 added는 2026-12-04 형식이어야 합니다`);
    if (!/^(monthly|yearly)$/.test(r.cycle || "")) throw new Error(`data.js "${r.id}"의 cycle은 "monthly" 또는 "yearly"여야 합니다`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.nextCheck || "")) throw new Error(`data.js "${r.id}"의 nextCheck는 2027-01-03 형식이어야 합니다`);
    if (r.country && r.country.length !== r.items.length) throw new Error(`data.js "${r.id}"의 country 개수(${r.country.length})가 항목 수(${r.items.length})와 다릅니다`);
    if (r.faq && !r.faq.every(x => Array.isArray(x) && x.length === 2)) throw new Error(`data.js "${r.id}"의 faq는 [["질문","답"], …] 형식이어야 합니다`);
  }
  for (const id of ORDER) if (!byId[id]) throw new Error(`data.js G에 없는 순위 id: ${id}`);
  if (ORDER.length !== R.length) throw new Error("data.js G에 빠진 순위가 있습니다");
}

// 묶음 색 (퀴즈 카드 위쪽 띠·물음표 원) — G 의 묶음 순서대로
const GROUP_COLORS = ["#2f9e62", "#7b5cd6", "#1d9aa8", "#e0573a"];
// "2026년 4월 발표" → "2026년 4월", "2026년 발표" → "2026년" (페이지 제목용)
const asofYM = r => { const m = r.asof.match(/(\d{4})년(?:\s*(\d{1,2})월)?/); return m[2] ? `${m[1]}년 ${m[2]}월` : `${m[1]}년`; };
const PAGES_DATE = "2026-12-07"; // 소개·개인정보처리방침을 마지막으로 고친 날 (sitemap)

// ── 나라 ──
const REGION = new Intl.DisplayNames("ko", { type: "region" });
const NAME_FIX = { KR: "한국", AU: "호주", HK: "홍콩", AE: "아랍에미리트" };
const cname = c => NAME_FIX[c] || REGION.of(c);
// 받침 있으면 '은', 없으면 '는'
const eunNeun = s => { const ch = s.charCodeAt(s.length - 1); return ch >= 0xac00 && ch <= 0xd7a3 && (ch - 0xac00) % 28 ? "은" : "는"; };
const codesOf = (r, i) => (r.country && r.country[i] ? r.country[i].split(",").filter(Boolean) : []);
// 나라별 항목: { KR: [{ r, i, rank }] }  (한국 안 순위 domestic 은 뺌)
const BYC = {};
for (const id of ORDER) {
  const r = byId[id]; if (r.domestic) continue;
  r.items.forEach((it, i) => { for (const c of codesOf(r, i)) (BYC[c] ||= []).push({ r, i, rank: Number(rankOf(it, i)) }); });
}
const nRankings = c => new Set((BYC[c] || []).map(x => x.r.id)).size;
const COUNTRIES = Object.keys(BYC).filter(c => nRankings(c) >= 3).sort((a, b) => nRankings(b) - nRankings(a) || cname(a).localeCompare(cname(b), "ko"));
const hasPage = c => COUNTRIES.includes(c);
const cpath = c => `/country/${c.toLowerCase()}/`;

// 오늘의 순위: 한국 날짜 기준 하루 번호 → 순위 (app.js 와 같은 계산)
const dayNo = t => Math.floor((t + 9 * 3600e3) / 86400e3);
// 순위 개수와 서로소인 걸음 수를 써야 모든 순위를 한 번씩 돎 (21개→8, 30개→7)
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const STEP = [8, 7, 11, 13, 17, 19, 23, 29, 31].find(s => gcd(s, ORDER.length) === 1);
const todayIdx = d => (d * STEP) % ORDER.length;

// ── 퀴즈 점수 칭호 (맞힌 비율 기준, 4단계) ──
const QN = ORDER.length;
const TIERS = [
  { min: 0, title: "순위 새내기", line: "이제부터 하나씩 알아 가면 돼요" },
  { min: 0.25, title: "상식 탐험가", line: "꽤 많이 알고 있네요" },
  { min: 0.5, title: "순위 고수", line: "웬만한 순위는 다 꿰고 있어요" },
  { min: 0.75, title: "순위 박사", line: "세상의 순위를 거의 다 알아요" },
];
const tierRange = k => { const lo = Math.ceil(TIERS[k].min * QN), hi = k + 1 < TIERS.length ? Math.ceil(TIERS[k + 1].min * QN) - 1 : QN; return [lo, hi]; };

// ── 공통 조각 ──
function head({ title, desc, path, og = "home", noindex = false, ld = [] }) {
  const v = SITE.verify || {};
  const verify = [
    v.google ? `<meta name="google-site-verification" content="${esc(v.google)}">` : `<!-- 구글 서치콘솔 인증: config.js SITE.verify.google 에 코드를 넣으면 여기에 들어갑니다 -->`,
    v.naver ? `<meta name="naver-site-verification" content="${esc(v.naver)}">` : `<!-- 네이버 서치어드바이저 인증: config.js SITE.verify.naver 에 코드를 넣으면 여기에 들어갑니다 -->`,
  ].join("\n");
  const img = url(`/og/${og}.png`);
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? `<meta name="robots" content="noindex">` : `<link rel="canonical" href="${url(path)}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:locale" content="ko_KR">
<meta property="og:url" content="${url(path)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${img}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${img}">
${verify}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${ld.map(o => `<script type="application/ld+json">${json(o)}</script>`).join("\n")}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Noto+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site.css">
${SITE.analytics ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token: SITE.analytics })}'></script>` : `<!-- Cloudflare Web Analytics: config.js SITE.analytics 에 토큰을 넣으면 여기에 들어갑니다 -->`}
</head>
<body>
<div class="wrap">`;
}

function header(isHome) {
  const brand = isHome ? `<h1 class="brand">${esc(SITE.name)}</h1>` : `<a class="brand" href="/">${esc(SITE.name)}</a>`;
  return `<header>
  <div>${brand}<p class="lead"><span class="long">궁금했던 순위 ${R.length}가지, 1위부터 한눈에. ${esc(SITE.updated)} 기준 최신 발표 자료로 모았습니다.</span><span class="short">궁금했던 순위 ${R.length}가지, 1위부터 한눈에.</span></p></div>
  <button class="rand" data-rand type="button">아무 순위나 보기</button>
</header>`;
}

// 주제 버튼 줄 (+ 휴대폰에서만 보이는 끝의 '랜덤' 버튼)
function chips(cur) {
  return `<div class="chipbar"><nav class="chips" id="chips" aria-label="순위 주제">` + G.map(([g, ids]) => `<span class="g">${esc(g)}</span>` + ids.map(id => {
    const r = byId[id];
    return `<a href="/${r.id}/" data-id="${r.id}"${r.id === cur ? ` aria-current="page"` : ""}>${esc(r.tab)}</a>`;
  }).join("")).join("") + `</nav><button class="dice" data-rand type="button" aria-label="아무 순위나 보기">${icon("dice")}<span>랜덤</span></button></div>`;
}

const card = (x, extra = "") => `<a class="card" href="/${x.id}/"><div class="t">${extra}${esc(x.title)}</div><div class="w"><span class="m">1</span><b>${esc(x.items[0][0])}</b></div>${WHY[x.id] ? `<div class="tip">${esc(WHY[x.id][0])}</div>` : ""}</a>`;
const cards = list => `<div class="grid">${list.map(x => card(x)).join("")}</div>`;

const mail = `<a href="mailto:${SITE.email}">${SITE.email}</a>`;
const footer = `<footer>
  <nav class="flinks" aria-label="사이트 안내"><a href="/about/">소개</a><span aria-hidden="true">·</span><a href="/privacy/">개인정보처리방침</a><span aria-hidden="true">·</span><span>문의 ${mail}</span><span aria-hidden="true">·</span><a href="/#quiz">전체 순위</a><span aria-hidden="true">·</span><a href="${cpath("KR")}">한국 순위 모음</a></nav>
  <p>순위는 각 발표 기관 자료를 바탕으로 정리했으며 기관 사정에 따라 바뀔 수 있습니다. 파란색 줄은 대한민국입니다.</p>
  <p>© 2026 ${esc(SITE.name)}</p>
</footer>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script src="/app.js" defer></script>
</body>
</html>
`;

// 시상대 (1·2·3위 + '왜 N위일까?' 말풍선). 공동 등수는 같은 높이·같은 색.
// pre = 말풍선 id 앞글자, now = 첫 화면에 바로 보이는 시상대(애니메이션 없음)
function podium(r, pre = "", now = true) {
  const top = r.items.slice(0, 3), order = [1, 0, 2], tied = tiedSet(r);
  return `<div class="podium${now ? " now" : ""}">` + order.map(i => {
    const it = top[i]; if (!it) return "<div></div>";
    const wt = WHY[r.id] && WHY[r.id][i], rk = rankOf(it, i), n = Number(rk), cls = n >= 1 && n <= 3 ? `p${n}` : "p3", tid = `${pre}tip${i}`;
    const tip = wt ? `<button class="why" type="button" aria-expanded="false" aria-controls="${tid}">왜 ${esc(rk)}위일까?</button><div class="tip" id="${tid}" role="tooltip">${esc(wt)}</div>` : "";
    const joint = tied(rk) ? `<small>공동</small>` : "";
    return `<div class="spot ${cls} ${isKr(it[0]) ? "kr" : ""}"><div class="who"><b>${esc(it[0])}</b>${it[1] ? `<span class="sub" title="${esc(it[1])}">${esc(it[1])}</span>` : ""}${valTxt(r, it) ? `<span class="v">${esc(valTxt(r, it))}</span>` : ""}${tip}</div><div class="block" aria-label="${tied(rk) ? "공동 " : ""}${esc(rk)}위">${esc(rk)}${joint}</div></div>`;
  }).join("") + `</div><div class="base"></div>`;
}

// 순위 목록 아래: 한국은? → 해설 → 자주 묻는 질문 (data.js 에 내용이 있을 때만)
function extras(r) {
  let s = "";
  if (r.korea) s += `<p class="krline"><b>한국은?</b> ${r.korea}</p>`;
  if (r.article) s += `<section class="article" aria-labelledby="ah-${r.id}"><h2 id="ah-${r.id}">해설</h2>${r.article}</section>`;
  if (r.faq && r.faq.length) s += `<section class="faq" aria-labelledby="fh-${r.id}"><h2 id="fh-${r.id}">자주 묻는 질문</h2>${r.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><div>${a}</div></details>`).join("")}</section>`;
  return s;
}

function stage(r) {
  const w = widths(r), tied = tiedSet(r);
  const rest = r.items.slice(3).map((it, j) => {
    const i = j + 3, p = w ? w(it[2]) : null, rk = rankOf(it, i);
    return `<li class="${isKr(it[0]) ? "kr" : ""}"><span class="rk">${esc(rk)}${tied(rk) ? `<small>공동</small>` : ""}</span><div class="nm">${esc(it[0])}${it[1] ? `<small>${esc(it[1])}</small>` : ""}${p != null ? `<div class="bar"><i style="width:${p}%"></i></div>` : ""}</div><span class="val">${esc(valTxt(r, it))}</span></li>`;
  }).join("");
  return `<section class="stage" id="stage"><h1 class="ttl">${esc(r.title)}</h1><div class="meta"><span class="upd">자료 기준: ${esc(r.asof)}</span><span class="upd">사이트 확인: ${esc(r.updated)}</span><button class="share" id="share" type="button" data-title="${esc(r.title)}">공유하기</button></div><p class="q">${esc(r.q)}</p>${podium(r)}<ol class="rest">${rest}</ol>${extras(r)}<p class="note">${r.note}</p><p class="src">출처: ${r.src.map(s => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(", ")}</p></section>`;
}

function describe(r) {
  const t = r.items.slice(0, 3).map((it, i) => `${rankOf(it, i)}위 ${it[0]}`).join(", ");
  const k = r.items.map((it, i) => [it, i]).find(([it, i]) => i >= 3 && isKr(it[0]));
  const kr = k ? `, ${k[0][0]} ${rankOf(k[0], k[1])}위` : "";
  return `${r.title}: ${t}${kr}. ${r.q}. 출처·기준일과 함께 한눈에 보세요.`;
}

const out = (p, s) => { const f = join(ROOT, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s); };

// ── 순위별 페이지 ──
for (const r of R) {
  const path = `/${r.id}/`, k = ORDER.indexOf(r.id);
  const prev = byId[ORDER[(k - 1 + ORDER.length) % ORDER.length]], next = byId[ORDER[(k + 1) % ORDER.length]];
  const [gName, gIds] = groupOf(r.id), gi = gIds.indexOf(r.id);
  const recs = gIds.map((_, j) => gIds[(gi + 1 + j) % gIds.length]).filter(id => id !== r.id).slice(0, 3).map(id => byId[id]);
  // 다른 묶음에서 6개: 묶음마다 돌아가며 하나씩 (페이지마다 시작점을 달리 해서 골고루)
  const lists = G.filter(([g]) => g !== gName).map(([, ids]) => ids.map((_, j) => ids[(j + k) % ids.length]));
  const others = [];
  for (let j = 0; others.length < 6 && j < 30; j++) for (const l of lists) if (l[j] && others.length < 6) others.push(byId[l[j]]);
  const title = `${SEO[r.id]} (${asofYM(r)}) | ${SITE.name}`;
  const ld = [{
    "@context": "https://schema.org", "@type": "ItemList", name: r.title, description: r.q, url: url(path), dateModified: isoDate(r.updated),
    itemListElement: r.items.map((it, i) => ({ "@type": "ListItem", position: Number(rankOf(it, i)) || i + 1, name: it[0] })),
  }, {
    "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE.name, item: url("/") },
      { "@type": "ListItem", position: 2, name: r.title, item: url(path) }],
  }];
  if (r.faq && r.faq.length) ld.push({
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: r.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: strip(a) } })),
  });
  const pn = `<nav class="pn" aria-label="이전·다음 순위"><a class="prev" href="/${prev.id}/">← 이전 순위<b>${esc(prev.title)}</b></a><a class="next" href="/${next.id}/">다음 순위 →<b>${esc(next.title)}</b></a></nav>`;
  out(`${r.id}/index.html`, head({ title, desc: describe(r), path, og: r.id, ld }) + "\n" + header(false) + "\n" + chips(r.id) +
    `\n<main>\n  ${stage(r)}\n  ${pn}\n  <h2 class="sec">${esc(gName)} 다른 순위</h2>\n  ${cards(recs)}\n  <h2 class="sec">다른 순위의 1위는?</h2>\n  ${cards(others)}\n  <p class="allr"><a href="/#quiz">전체 순위 보기 →</a></p>\n</main>\n` + footer);
}

// ── 나라별 페이지 (3개 이상 순위에 든 나라) ──
const cLabel = (x, c) => { const it = x.r.items[x.i]; return it[0] === cname(c) || it[0] === REGION.of(c) || it[0] === "대한민국" ? "" : it[0]; };
for (const c of COUNTRIES) {
  const list = [...BYC[c]].sort((a, b) => a.rank - b.rank || ORDER.indexOf(a.r.id) - ORDER.indexOf(b.r.id));
  const nm = cname(c), path = cpath(c), n = nRankings(c), best = list[0];
  const rows = list.map(x => {
    const it = x.r.items[x.i], who = cLabel(x, c), v = valTxt(x.r, it), rk = rankOf(it, x.i), tied = tiedSet(x.r)(rk);
    return `<li><a href="/${x.r.id}/"><span class="rk">${esc(rk)}${tied ? "<small>공동</small>" : ""}</span><span class="nm"><b>${esc(x.r.title)}</b><small>${esc(who ? `${who} · ` : "")}${esc(rk)}위${v ? ` · ${esc(v)}` : ""}</small></span><span class="go" aria-hidden="true">→</span></a></li>`;
  }).join("");
  const title = `${nm}${eunNeun(nm)} 세계 몇 위? 순위 모음 (${SITE.updated}) | ${SITE.name}`;
  const top3 = list.slice(0, 3).map(x => `${x.r.tab} ${rankOf(x.r.items[x.i], x.i)}위`).join(", ");
  const desc = `${nm}${eunNeun(nm) === "은" ? "이" : "가"} 들어간 세계 순위 ${n}가지를 등수 순으로 모았어요. ${top3} 등 출처와 함께 한눈에 보세요.`;
  const others = COUNTRIES.filter(x => x !== c).map(x => `<a href="${cpath(x)}">${esc(cname(x))} <small>${nRankings(x)}</small></a>`).join("");
  const ld = [{
    "@context": "https://schema.org", "@type": "ItemList", name: `${nm}${eunNeun(nm)} 세계 몇 위?`, url: url(path),
    itemListElement: list.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: `${x.r.title} ${rankOf(x.r.items[x.i], x.i)}위`, url: url(`/${x.r.id}/`) })),
  }];
  out(`country/${c.toLowerCase()}/index.html`, head({ title, desc, path, og: `country-${c.toLowerCase()}`, ld }) + "\n" + header(false) + "\n" + chips(null) +
    `\n<main>\n  <section class="stage cpage"><h1 class="ttl">${esc(nm)}${eunNeun(nm)} 세계 몇 위?</h1><p class="q">${esc(nm)}${eunNeun(nm) === "은" ? "이" : "가"} 들어간 순위 ${n}가지, 등수 순으로 모았어요. 도시·회사·사람은 소속 나라로 셉니다.</p><ol class="clist">${rows}</ol></section>\n  <h2 class="sec">다른 나라는 몇 위?</h2>\n  <nav class="cnav" aria-label="나라별 순위">${others}</nav>\n</main>\n` + footer);
  out(`og/country-${c.toLowerCase()}.png`, ogPng({
    kicker: `${SITE.name} · 순위 ${n}가지`, title: `${nm}${eunNeun(nm)} 세계 몇 위?`,
    spots: list.slice(0, 3).map(x => ({ name: x.r.tab, rank: rankOf(x.r.items[x.i], x.i), kr: c === "KR" })),
  }));
}

// ── 첫 화면 ──
// 0) 검색창 (모든 순위의 제목·탭 이름 + 모든 항목의 이름·부가설명)
const sidx = {
  email: SITE.email,
  r: ORDER.map(id => { const r = byId[id]; return [id, r.title, r.tab]; }),
  // 항목: [순위 번호, 이름, 부가설명, 등수, 공동?]
  i: ORDER.flatMap((id, k) => { const r = byId[id], t = tiedSet(r); return r.items.map((it, i) => [k, it[0], it[1] || "", rankOf(it, i), t(rankOf(it, i)) ? 1 : 0]); }),
  // 나라 페이지: [코드, 이름, 순위 수]
  c: COUNTRIES.map(c => [c.toLowerCase(), cname(c), nRankings(c), c === "KR" ? "대한민국" : REGION.of(c)]),
};
const search = `<div class="search" role="search">
  <label class="sr" for="sq">순위 찾기</label>${icon("search", "sico")}
  <input id="sq" type="search" placeholder="순위·나라·이름 찾기 (예: 일본, 삼성, 치킨)" autocomplete="off" enterkeyhint="search" aria-controls="sres">
  <div id="sres" class="sres" hidden></div>
</div>
<script type="application/json" id="sidx">${json(sidx)}</script>`;

// 1) 오늘의 순위
const now = Date.now(), d0 = dayNo(now), todayId = ORDER[todayIdx(d0)];
const todayInner = r => `<h2 class="ttl">${esc(r.title)}</h2><p class="q">${esc(r.q)}</p>${podium(r, "t-")}<p class="more-wrap"><a class="more" href="/${r.id}/">이 순위 전체 보기</a></p>`;
const kst = new Date(now + 9 * 3600e3);
const today = `<section class="stage today" id="today" data-order="${ORDER.join(",")}" data-step="${STEP}">
  <p class="kick"><span>오늘의 순위</span><time id="todayDate">${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일</time></p>
  <div id="todayBox" data-id="${todayId}">${todayInner(byId[todayId])}</div>
  ${ORDER.map(id => `<template data-id="${id}">${todayInner(byId[id])}</template>`).join("")}
</section>`;

// 2) 한국은 몇 위? (KR 목록에 있는 항목을 순위마다 하나씩)
const krChips = ORDER.map(id => {
  const r = byId[id], i = r.items.findIndex(it => isKr(it[0]));
  if (i < 0) return "";
  const it = r.items[i], who = it[0] === "대한민국" ? "" : ` · ${it[0]}`;
  return `<a href="/${id}/"><span>${esc(r.tab)}${esc(who)}</span> <b>${esc(rankOf(it, i))}위</b></a>`;
}).filter(Boolean);
const krband = `<section class="krband" aria-labelledby="krh"><h2 id="krh"><a href="${cpath("KR")}">한국은 몇 위? <small>모아 보기 →</small></a></h2><div class="krchips">${krChips.join("")}</div></section>`;

// 3) 알고 계셨어요? (순위 설명 note 에서 따로 읽어도 뜻이 통하는 문장만)
const SKIP = /^(반대로|이 |이웃 |다음 |다른 조사|같은 |기준이 다른|실제 싸움|그래도|관광 수입만|병력·|백상아리|2위와의|아시아에선|1등 기준에|세는 방법|아마존 쪽|다만 |모기가 직접)/;
const facts = ORDER.flatMap(id => strip(byId[id].note).split(/(?<=[.])\s+/).map(s => s.trim())
  .filter(s => s.length >= 18 && !SKIP.test(s)).map(s => ({ id, tab: byId[id].tab, t: s })));
const f0 = facts[d0 % facts.length];
const fact = `<p class="fact"><b>알고 계셨어요?</b><a id="fact" href="/${f0.id}/"><span class="ft">${esc(f0.tab)}</span>${esc(f0.t)}</a></p>
<script type="application/json" id="facts">${json(facts)}</script>`;

// 4) 새로 들어온 순위 (added 최근 순, 같은 날이면 나중에 넣은 것 먼저) — 옆으로 넘기는 한 줄
const fresh = R.map((r, i) => [r, i]).sort((a, b) => b[0].added.localeCompare(a[0].added) || b[1] - a[1]).slice(0, 6).map(([r]) => r);
const md = d => { const [, m, dd] = d.split("-").map(Number); return `${m}월 ${dd}일`; };
const freshSec = `<section aria-labelledby="nh"><h2 class="sec" id="nh">새로 들어온 순위</h2><div class="rail" tabindex="0" aria-label="새로 들어온 순위 (옆으로 넘겨 보기)">${fresh.map(r => card(r, `<span class="new">${md(r.added)} 추가</span>`)).join("")}</div></section>`;

// 5) 순위마다 1위는? (퀴즈 카드: 알았다/몰랐다 → 정답, 점수는 이 기기에만 저장)
const short = s => { const p = String(s).split(/(?<=\.)\s+/); return p[0].length < 15 && p[1] ? p[0] + " " + p[1] : p[0]; };
const qcard = (r, hide) => `<div class="qcard" data-id="${r.id}"${hide ? " hidden" : ""}><div class="qin">
<div class="qf"><span class="qtop"><span class="m">?</span>${iconFor(r.id)}</span><b>${esc(r.quiz)}</b><span class="qmark" aria-live="polite"></span><span class="qa"><button type="button" class="yes" data-a="1">알았다</button><button type="button" class="no" data-a="0">몰랐다</button></span></div>
<div class="qb" inert><div class="w"><span class="m">1</span><b>${esc(r.items[0][0])}</b></div><p>${esc(short(WHY[r.id] ? WHY[r.id][0] : r.items[0][1] || ""))}</p><a href="/${r.id}/">순위 보기 →</a><button class="qback" type="button" aria-label="문제 다시 보기">↺</button></div>
</div></div>`;
const SHOW = 4;
const quiz = `<section id="quiz" aria-labelledby="qh"><h2 class="sec" id="qh">순위마다 1위는?</h2><p class="qhint">1위를 알고 있었는지 고르면 정답이 나와요. 점수는 이 기기에만 저장돼요.</p>
<div class="qscore" id="qscore" data-total="${QN}"><p><b id="qknow">0</b>/${QN}문제 알고 있었어요 <span id="qdone">· 0문제 풀었어요</span></p><div class="qbar" role="progressbar" aria-label="푼 문제" aria-valuemin="0" aria-valuemax="${QN}" aria-valuenow="0"><i id="qbar"></i><i id="qbarK"></i></div></div>
<div class="qresult" id="qresult" hidden><p class="kick">퀴즈 결과</p><p class="qtier" id="qtier"></p><p class="qline" id="qline"></p><div class="qbtns"><button type="button" class="more" id="qshare">결과 공유하기</button><button type="button" class="qagain" id="qagain">다시 풀기</button></div></div>
<script type="application/json" id="qtiers">${json(TIERS)}</script>
${G.map(([g, ids], gi) => {
  const extra = ids.length - SHOW;
  return `<div class="qgroup" style="--gc:${GROUP_COLORS[gi % GROUP_COLORS.length]}"><h3 class="grp"><i aria-hidden="true"></i>${esc(g)} <small>${ids.length}개</small></h3><div class="grid qgrid">${ids.map((id, j) => qcard(byId[id], j >= SHOW)).join("")}</div>${extra > 0 ? `<button class="qmore" type="button" aria-expanded="false">이 묶음 더 보기 (${extra}개)</button>` : ""}</div>`;
}).join("\n")}</section>`;

const homeTitle = `${SITE.name} | 세계 부자·행복한 나라·여권 파워 등 순위 ${R.length}가지 (${SITE.updated})`;
const homeDesc = `세계 부자, 행복한 나라, 여권 파워, 군사력, 살기 좋은 도시, 유튜브 구독자까지 궁금했던 순위 ${R.length}가지를 시상대로 한눈에. ${SITE.updated} 기준 최신 발표 자료와 출처를 함께 정리했습니다.`;
out("index.html", head({
  title: homeTitle, desc: homeDesc, path: "/", ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: url("/"), inLanguage: "ko" }],
}) + "\n" + header(true) + "\n" + search + "\n" + chips(null) + `\n<main>\n  ${today}\n  ${krband}\n  ${fact}\n  ${freshSec}\n  ${quiz}\n</main>\n` + footer);

// ── 퀴즈 결과 공유 페이지 (/quiz/1/ ~ /quiz/4/, 점수 구간마다 썸네일 하나) ──
TIERS.forEach((t, k) => {
  const [lo, hi] = tierRange(k), path = `/quiz/${k + 1}/`;
  out(`quiz/${k + 1}/index.html`, head({ title: `순위 퀴즈 결과: '${t.title}' | ${SITE.name}`, desc: `${QN}문제 중 ${lo}~${hi}개를 알았어요. 세계 부자, 여권 파워, 행복한 나라… 1위를 얼마나 알고 있는지 나도 풀어 보세요.`, path, og: `quiz-${k + 1}`, noindex: true }) +
    "\n" + header(false) + "\n" + chips(null) +
    `\n<main>\n  <section class="stage qshare" id="qland" data-total="${QN}" data-lo="${lo}" data-hi="${hi}"><p class="kick"><span>순위 퀴즈 결과</span></p><h1 class="ttl">'${esc(t.title)}'</h1><p class="q" id="qlandScore">${QN}문제 중 ${lo}~${hi}개를 알았어요. ${esc(t.line)}.</p><p class="more-wrap"><a class="more" href="/#quiz">나도 풀어 보기</a></p></section>\n</main>\n` + footer);
  out(`og/quiz-${k + 1}.png`, ogPng({
    kicker: `${SITE.name} · 순위 퀴즈`, title: `${QN}문제 중 ${lo}~${hi}개 알았어요`,
    spots: [{ name: t.title, rank: "1", kr: false }],
  }));
});

// ── 소개·개인정보처리방침 ──
function docPage(path, title, desc, h1, body) {
  out(path.slice(1) + "index.html", head({ title: `${title} | ${SITE.name}`, desc, path,
    ld: [{ "@context": "https://schema.org", "@type": "WebPage", name: title, url: url(path), inLanguage: "ko", isPartOf: { "@type": "WebSite", name: SITE.name, url: url("/") } }] }) +
    "\n" + header(false) + "\n" + chips(null) + `\n<main>\n  <article class="stage doc"><h1 class="ttl">${esc(h1)}</h1>\n${body}\n  </article>\n</main>\n` + footer);
}
const groupsTxt = G.map(([g, ids]) => `${g} ${ids.length}개`).join(", ");
docPage("/about/", "소개", `${SITE.name}는 세계 부자, 행복한 나라, 여권 파워처럼 궁금한 순위 ${R.length}가지를 국제기구·정부·연구기관의 공식 발표 자료로 모아 시상대 모양으로 보여 주는 사이트입니다.`, "세상의 모든 순위를 소개합니다", `
<p class="lede">세계 부자, 행복한 나라, 여권 파워, 군사력처럼 한 번쯤 궁금했던 순위를 <b>공식 발표 자료</b>로 모아 1·2·3위를 시상대 모양으로 보여 주는 곳이에요. 지금 순위는 ${R.length}가지입니다(${groupsTxt}).</p>
<h2>어떤 순위를 고르나요?</h2>
<ul>
<li>많은 사람이 궁금해하고 이야기 나누기 좋은 주제를 고릅니다.</li>
<li>믿을 만한 기관이 기준을 밝히고 발표한 자료가 있는 순위만 싣습니다. 국제기구, 정부, 연구기관, 그 자료를 전하는 주요 언론 보도를 씁니다.</li>
<li>숫자로 비교할 수 있는 순위를 우선합니다. 숫자가 공개되지 않은 항목은 이름과 순위만 보여 드려요.</li>
<li>한국이 순위에 들어 있으면 파란색으로 표시하고, 첫 화면 '한국은 몇 위?'와 <a href="${cpath("KR")}">한국 순위 모음</a>에 모아 둡니다. 다른 나라도 3가지 이상 순위에 들면 나라별 모음 페이지가 있어요.</li>
</ul>
<h2>자료는 어디서 가져오고, 얼마나 자주 고치나요?</h2>
<ul>
<li>모든 순위 아래에 <b>출처 링크</b>를 달아 두었어요. 원래 자료를 바로 확인할 수 있습니다.</li>
<li>순위 페이지 제목 아래의 <b>'자료 기준'</b>은 발표 기관이 자료를 내놓은 때, <b>'사이트 확인'</b>은 이 사이트에서 마지막으로 내용을 확인한 날입니다.</li>
<li>새 발표가 나오면 확인하는 대로 고치고, 모든 순위를 한 달에 한 번 이상 다시 살펴봅니다.</li>
<li>같은 주제라도 기관마다 기준이 달라 순위가 다를 수 있어요. 기준이 다른 자료는 순위 설명에 함께 적어 둡니다.</li>
</ul>
<h2>틀린 내용을 발견했다면</h2>
<p>순위나 숫자가 틀렸거나 더 새로운 발표가 나왔다면 메일로 알려 주세요. <b>어떤 순위의 무엇이 틀렸는지</b>, 가능하면 <b>근거 자료 링크</b>를 함께 보내 주시면 확인한 뒤 바로 고치겠습니다. 다뤘으면 하는 새 순위는 첫 화면 검색창에서 '이 순위가 있었으면 좋겠어요'로 남겨 주셔도 돼요.</p>
<p class="mailbox">${mail}</p>
<p class="back"><a href="/#quiz">전체 순위 보러 가기 →</a></p>`);

docPage("/privacy/", "개인정보처리방침", `${SITE.name}는 회원가입이 없고 개인정보를 직접 모으지 않습니다. 익명 검색어·제안 저장, 쿠키 없는 방문 통계, 글꼴, 앞으로의 광고에 대해 안내합니다.`, "개인정보처리방침", `
<p class="lede">${SITE.name}(이하 '사이트')는 방문자의 개인정보를 소중히 여깁니다. 이 방침은 사이트가 어떤 정보를 다루는지 쉬운 말로 알려 드립니다.</p>
<p class="eff">시행일: 2026년 12월 7일</p>
<h2>1. 직접 모으는 개인정보는 없습니다</h2>
<p>사이트에는 회원가입, 로그인, 댓글이 없습니다. 이름, 연락처, 이메일 같은 개인정보를 사이트가 직접 모으지 않아요. '공유하기' 버튼은 휴대폰의 공유 창을 열거나 페이지 주소를 내 기기에 복사할 뿐, 어떤 정보도 사이트로 보내지 않습니다.</p>
<h2>2. 검색어와 순위 제안 (익명 저장)</h2>
<p>어떤 순위를 더 만들면 좋을지 알기 위해, <b>검색 결과가 없었던 검색어</b>와 '이 순위가 있었으면 좋겠어요'로 보내 주신 <b>제안 문구</b>를 <b>날짜와 함께 익명으로</b> 저장합니다. IP 주소, 기기 정보, 쿠키 같은 누구인지 알 수 있는 정보는 함께 저장하지 않아요. 저장한 내용은 운영자만 볼 수 있고, 새 순위를 고르는 데만 씁니다. 이메일 주소나 전화번호처럼 보이는 글은 저장하지 않으니 개인정보는 적지 말아 주세요.</p>
<h2>3. 퀴즈 점수</h2>
<p>첫 화면 퀴즈에서 고른 '알았다 / 몰랐다'와 점수는 <b>내 기기의 브라우저(localStorage)</b>에만 저장되고 사이트로 보내지 않습니다. '다시 풀기'를 누르거나 브라우저 데이터를 지우면 사라집니다.</p>
<h2>4. 방문 통계: Cloudflare Web Analytics</h2>
<p>몇 명이 어떤 페이지를 봤는지 알기 위해 <a href="https://www.cloudflare.com/web-analytics/" target="_blank" rel="noopener">Cloudflare Web Analytics</a>를 씁니다. 이 도구는 <b>쿠키를 쓰지 않고</b>, 방문자를 한 사람 한 사람 추적하지 않습니다. 페이지 조회 수, 방문한 나라, 브라우저 종류, 페이지가 열린 속도처럼 <b>모두 합친 통계</b>만 집계합니다. 자세한 내용은 <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener">Cloudflare 개인정보처리방침</a>에서 볼 수 있어요.</p>
<h2>5. 글꼴: Google Fonts</h2>
<p>화면 글꼴(Black Han Sans, Noto Sans KR)은 <a href="https://fonts.google.com/" target="_blank" rel="noopener">Google Fonts</a>에서 불러옵니다. 이때 브라우저가 구글 서버에 접속하므로 접속 IP 주소와 브라우저 정보가 구글에 전달될 수 있습니다. 구글은 글꼴을 전달하는 데 이 정보를 쓰며, 자세한 내용은 <a href="https://developers.google.com/fonts/faq/privacy" target="_blank" rel="noopener">Google Fonts 개인정보 안내</a>와 <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google 개인정보처리방침</a>에 있습니다.</p>
<h2>6. 광고 (앞으로 붙일 경우)</h2>
<p>지금은 광고가 없습니다. 앞으로 <b>Google 애드센스</b> 광고를 붙이면, 구글과 그 협력 업체가 <b>광고 쿠키</b>를 써서 이 사이트와 다른 사이트 방문 기록을 바탕으로 광고를 보여 줄 수 있습니다.</p>
<ul>
<li>맞춤 광고는 <a href="https://adssettings.google.com/" target="_blank" rel="noopener">구글 광고 설정</a>에서 끌 수 있어요.</li>
<li>구글이 광고에 쿠키를 쓰는 방식은 <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener">Google 광고 정책 안내</a>에서 볼 수 있습니다.</li>
<li>브라우저 설정에서 쿠키를 막거나 지울 수도 있습니다.</li>
</ul>
<p>광고를 붙이게 되면 이 방침을 먼저 고쳐 알려 드리겠습니다.</p>
<h2>7. 다른 사이트로 가는 링크</h2>
<p>순위마다 출처 링크가 있습니다. 링크를 눌러 이동한 사이트에서는 그 사이트의 개인정보처리방침이 적용됩니다.</p>
<h2>8. 문의</h2>
<p>개인정보와 관련해 궁금한 점이 있으면 메일로 연락해 주세요.</p>
<p class="mailbox">${mail}</p>
<h2>9. 방침이 바뀔 때</h2>
<p>이 방침을 고치면 이 페이지에 바뀐 내용과 새 시행일을 적어 알려 드립니다. (2026년 12월 7일: 익명 검색어·제안 저장과 퀴즈 점수 항목을 더했습니다.)</p>`);

// ── 404 ──
out("404.html", head({ title: `찾는 페이지가 없어요 | ${SITE.name}`, desc: homeDesc, path: "/", noindex: true }) + "\n" + header(false) + "\n" + chips(null) +
  `\n<main>\n  <section class="lost"><h1 class="ttl brand">찾는 페이지가 없어요</h1><p>주소가 바뀌었거나 없는 순위예요. 위 버튼에서 고르거나 <a href="/">첫 화면</a>으로 가 보세요.</p></section>\n  <h2 class="sec">순위마다 1위는?</h2>\n  ${cards(ORDER.map(id => byId[id]))}\n</main>\n` + footer);

// ── 공유 썸네일 ──
for (const r of R) out(`og/${r.id}.png`, ogPng({
  kicker: SITE.name, title: r.title,
  spots: r.items.slice(0, 3).map((it, i) => ({ name: it[0], rank: rankOf(it, i), kr: isKr(it[0]) })),
}));
out("og/home.png", ogPng({
  kicker: `궁금했던 순위 ${R.length}가지, 1위부터 한눈에`, title: SITE.name,
  spots: ["rich", "passport", "happy"].map((id, i) => ({ name: byId[id].tab, rank: String(i + 1), kr: false })),
}));

// ── sitemap.xml / robots.txt ──
const newest = R.map(r => isoDate(r.updated)).sort().at(-1);
out("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${url("/")}</loc><lastmod>${newest}</lastmod><priority>1.0</priority></url>
${ORDER.map(id => `  <url><loc>${url(`/${id}/`)}</loc><lastmod>${isoDate(byId[id].updated)}</lastmod><priority>0.8</priority></url>`).join("\n")}
${COUNTRIES.map(c => `  <url><loc>${url(cpath(c))}</loc><lastmod>${newest}</lastmod><priority>0.6</priority></url>`).join("\n")}
  <url><loc>${url("/about/")}</loc><lastmod>${PAGES_DATE}</lastmod><priority>0.4</priority></url>
  <url><loc>${url("/privacy/")}</loc><lastmod>${PAGES_DATE}</lastmod><priority>0.3</priority></url>
</urlset>
`);
out("robots.txt", `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${url("/sitemap.xml")}\n`);

// ── 관리 페이지(/admin/)용 순위 목록 — Worker 가 읽음 (공개 파일 아님) ──
out("worker/rankings.json", JSON.stringify(ORDER.map(id => { const r = byId[id]; return { id, title: r.title, cycle: r.cycle, nextCheck: r.nextCheck, updated: isoDate(r.updated), asof: r.asof }; }), null, 1) + "\n");

console.log(`만듦: index.html(오늘의 순위 ${byId[todayId].tab}), 순위 페이지 ${R.length}개, 나라별 페이지 ${COUNTRIES.length}개(${COUNTRIES.join(" ")}), quiz/ 4개, about/, privacy/, 404.html, 썸네일 ${R.length + COUNTRIES.length + 5}장, sitemap.xml, robots.txt, worker/rankings.json · 알고 계셨어요 문장 ${facts.length}개`);

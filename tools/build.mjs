// config.js + data.js → index.html, <순위>/index.html, 404.html, og/*.png, sitemap.xml, robots.txt 생성
// 실행: npm run build   (Cloudflare Workers Builds도 배포 전에 이 명령을 실행)
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE } from "../config.js";
import { SEO, R, KR, G, WHY } from "../data.js";
import { ogPng } from "./og.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const strip = s => String(s).replace(/<[^>]+>/g, "");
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

// 버튼 순서(묶음 순서)대로 정리한 순위 목록
const ORDER = G.flatMap(([, ids]) => ids);
const byId = Object.fromEntries(R.map(r => [r.id, r]));
const groupOf = id => G.find(([, ids]) => ids.includes(id));
{
  for (const r of R) {
    if (!SEO[r.id]) throw new Error(`data.js SEO에 "${r.id}" 제목이 없습니다`);
    if (!r.quiz) throw new Error(`data.js "${r.id}"에 quiz 질문이 없습니다`);
    if (!/^\d{4}\.\d{1,2}\.\d{1,2}$/.test(r.updated || "")) throw new Error(`data.js "${r.id}"의 updated는 2026.12.3 형식이어야 합니다`);
  }
  for (const id of ORDER) if (!byId[id]) throw new Error(`data.js G에 없는 순위 id: ${id}`);
  if (ORDER.length !== R.length) throw new Error("data.js G에 빠진 순위가 있습니다");
}

// 오늘의 순위: 한국 날짜 기준 하루 번호 → 순위 (app.js 와 같은 계산)
const dayNo = t => Math.floor((t + 9 * 3600e3) / 86400e3);
// 순위 개수와 서로소인 걸음 수를 써야 모든 순위를 한 번씩 돎 (21개→8, 30개→7)
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const STEP = [8, 7, 11, 13, 17, 19, 23, 29, 31].find(s => gcd(s, ORDER.length) === 1);
const todayIdx = d => (d * STEP) % ORDER.length;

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
${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n")}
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
  <div>${brand}<p>궁금했던 순위 ${R.length}가지, 1위부터 한눈에. ${esc(SITE.updated)} 기준 최신 발표 자료로 모았습니다.</p></div>
  <button class="rand" id="rand" type="button">아무 순위나 보기</button>
</header>`;
}

function chips(cur) {
  return `<nav class="chips" id="chips" aria-label="순위 주제">` + G.map(([g, ids]) => `<span class="g">${esc(g)}</span>` + ids.map(id => {
    const r = byId[id];
    return `<a href="/${r.id}/" data-id="${r.id}"${r.id === cur ? ` aria-current="page"` : ""}>${esc(r.tab)}</a>`;
  }).join("")).join("") + `</nav>`;
}

const card = x => `<a class="card" href="/${x.id}/"><div class="t">${esc(x.title)}</div><div class="w"><span class="m">1</span><b>${esc(x.items[0][0])}</b></div>${WHY[x.id] ? `<div class="tip">${esc(WHY[x.id][0])}</div>` : ""}</a>`;
const cards = list => `<div class="grid">${list.map(card).join("")}</div>`;

const footer = `<footer>순위는 발표 기관의 기준에 따라 달라질 수 있어요. 각 순위 아래에 출처와 기준일을 적어 두었습니다. 파란색 줄은 대한민국입니다.<br>문의: <a href="mailto:${SITE.email}">${SITE.email}</a></footer>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script src="/app.js" defer></script>
</body>
</html>
`;

// 시상대 (1·2·3위 + '왜 N위일까?' 말풍선). pre = 말풍선 id 앞글자 (한 페이지에 여러 개일 때 겹치지 않게)
function podium(r, pre = "") {
  const top = r.items.slice(0, 3), order = [1, 0, 2], cls = ["p1", "p2", "p3"];
  return `<div class="podium">` + order.map(i => {
    const it = top[i]; if (!it) return "<div></div>";
    const wt = WHY[r.id] && WHY[r.id][i], rk = rankOf(it, i), tid = `${pre}tip${i}`;
    const tip = wt ? `<button class="why" type="button" aria-expanded="false" aria-controls="${tid}">왜 ${esc(rk)}위일까?</button><div class="tip" id="${tid}" role="tooltip">${esc(wt)}</div>` : "";
    return `<div class="spot ${cls[i]} ${isKr(it[0]) ? "kr" : ""}"><div class="who"><b>${esc(it[0])}</b>${it[1] ? `<span>${esc(it[1])}</span>` : ""}${valTxt(r, it) ? `<span class="v">${esc(valTxt(r, it))}</span>` : ""}${tip}</div><div class="block" aria-label="${esc(rk)}위">${esc(rk)}</div></div>`;
  }).join("") + `</div><div class="base"></div>`;
}

function stage(r) {
  const w = widths(r);
  const rest = r.items.slice(3).map((it, j) => {
    const i = j + 3, p = w ? w(it[2]) : null;
    return `<li class="${isKr(it[0]) ? "kr" : ""}"><span class="rk">${esc(rankOf(it, i))}</span><div class="nm">${esc(it[0])}${it[1] ? `<small>${esc(it[1])}</small>` : ""}${p != null ? `<div class="bar"><i style="width:${p}%"></i></div>` : ""}</div><span class="val">${esc(valTxt(r, it))}</span></li>`;
  }).join("");
  return `<section class="stage" id="stage"><h1 class="ttl">${esc(r.title)}</h1><div class="meta"><span class="upd">마지막 업데이트 ${esc(r.updated)}</span><button class="share" id="share" type="button" data-title="${esc(r.title)}">공유하기</button></div><p class="q">${esc(r.q)}</p>${podium(r)}<ol class="rest">${rest}</ol><p class="note">${r.note}</p><p class="src">출처: ${r.src.map(s => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(", ")}</p></section>`;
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
  const others = ORDER.filter(id => id !== r.id && !recs.some(x => x.id === id)).map(id => byId[id]);
  const title = `${SEO[r.id]} (${SITE.updated}) | ${SITE.name}`;
  const ld = [{
    "@context": "https://schema.org", "@type": "ItemList", name: r.title, description: r.q, url: url(path), dateModified: isoDate(r.updated),
    itemListElement: r.items.map((it, i) => ({ "@type": "ListItem", position: Number(rankOf(it, i)) || i + 1, name: it[0] })),
  }, {
    "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE.name, item: url("/") },
      { "@type": "ListItem", position: 2, name: r.title, item: url(path) }],
  }];
  const pn = `<nav class="pn" aria-label="이전·다음 순위"><a class="prev" href="/${prev.id}/">← 이전 순위<b>${esc(prev.title)}</b></a><a class="next" href="/${next.id}/">다음 순위 →<b>${esc(next.title)}</b></a></nav>`;
  out(`${r.id}/index.html`, head({ title, desc: describe(r), path, og: r.id, ld }) + "\n" + header(false) + "\n" + chips(r.id) +
    `\n<main>\n  ${stage(r)}\n  ${pn}\n  <h2 class="sec">${esc(gName)} 다른 순위</h2>\n  ${cards(recs)}\n  <h2 class="sec">다른 순위의 1위는?</h2>\n  ${cards(others)}\n</main>\n` + footer);
}

// ── 첫 화면 ──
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
const krband = `<section class="krband" aria-labelledby="krh"><h2 id="krh">한국은 몇 위?</h2><div class="krchips">${krChips.join("")}</div></section>`;

// 3) 알고 계셨어요? (순위 설명 note 에서 따로 읽어도 뜻이 통하는 문장만)
const SKIP = /^(반대로|이 |이웃 |다음 |다른 조사|같은 |기준이 다른|실제 싸움|그래도|관광 수입만|병력·|백상아리|2위와의|아시아에선|1등 기준에|세는 방법|아마존 쪽|다만 |모기가 직접)/;
const facts = ORDER.flatMap(id => strip(byId[id].note).split(/(?<=[.])\s+/).map(s => s.trim())
  .filter(s => s.length >= 18 && !SKIP.test(s)).map(s => ({ id, tab: byId[id].tab, t: s })));
const f0 = facts[d0 % facts.length];
const fact = `<p class="fact"><b>알고 계셨어요?</b><a id="fact" href="/${f0.id}/"><span class="ft">${esc(f0.tab)}</span>${esc(f0.t)}</a></p>
<script type="application/json" id="facts">${JSON.stringify(facts).replace(/</g, "\\u003c")}</script>`;

// 4) 순위마다 1위는? (퀴즈 카드, 묶음별)
const short = s => { const p = String(s).split(/(?<=\.)\s+/); return p[0].length < 15 && p[1] ? p[0] + " " + p[1] : p[0]; };
const qcard = r => `<div class="qcard"><div class="qin">
<button class="qf" type="button" aria-expanded="false"><span class="m">?</span><b>${esc(r.quiz)}</b><small>눌러서 정답 보기</small></button>
<div class="qb" inert><div class="w"><span class="m">1</span><b>${esc(r.items[0][0])}</b></div><p>${esc(short(WHY[r.id] ? WHY[r.id][0] : r.items[0][1] || ""))}</p><a href="/${r.id}/">순위 보기 →</a><button class="qback" type="button" aria-label="문제 다시 보기">↺</button></div>
</div></div>`;
const quiz = `<section aria-labelledby="qh"><h2 class="sec" id="qh">순위마다 1위는?</h2><p class="qhint">카드를 누르면 1위가 나와요.</p>
${G.map(([g, ids]) => `<h3 class="grp">${esc(g)}</h3><div class="grid qgrid">${ids.map(id => qcard(byId[id])).join("")}</div>`).join("\n")}</section>`;

const homeTitle = `${SITE.name} | 세계 부자·행복한 나라·여권 파워 등 순위 ${R.length}가지 (${SITE.updated})`;
const homeDesc = `세계 부자, 행복한 나라, 여권 파워, 군사력, 살기 좋은 도시, 유튜브 구독자까지 궁금했던 순위 ${R.length}가지를 시상대로 한눈에. ${SITE.updated} 기준 최신 발표 자료와 출처를 함께 정리했습니다.`;
out("index.html", head({
  title: homeTitle, desc: homeDesc, path: "/", ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: url("/"), inLanguage: "ko" }],
}) + "\n" + header(true) + "\n" + chips(null) + `\n<main>\n  ${today}\n  ${krband}\n  ${fact}\n  ${quiz}\n</main>\n` + footer);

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
</urlset>
`);
out("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${url("/sitemap.xml")}\n`);

console.log(`만듦: index.html(오늘의 순위 ${byId[todayId].tab}), 404.html, 순위 페이지 ${R.length}개, 썸네일 ${R.length + 1}장, sitemap.xml, robots.txt · 알고 계셨어요 문장 ${facts.length}개`);

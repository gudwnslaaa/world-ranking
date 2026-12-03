// data.js → index.html, <순위>/index.html, 404.html, sitemap.xml, robots.txt 생성
// 실행: npm run build   (Cloudflare Workers Builds도 배포 전에 이 명령을 실행)
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, SEO, R, KR, G, WHY } from "../data.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const strip = s => String(s).replace(/<[^>]+>/g, "");
const url = p => SITE.origin + p;
const isKr = n => KR.includes(n);
const rankOf = (it, i) => it[3] || String(i + 1);
const valTxt = (r, it) => it[2] != null && it[2] !== "" && r.fmt ? r.fmt(it[2]) : "";
function widths(r) {
  const v = r.items.map(x => x[2]).filter(x => x != null && x !== "");
  if (!v.length) return null;
  const mx = Math.max(...v), mn = Math.min(...v);
  return x => (x == null || x === "") ? null : r.inv ? Math.round(100 * mn / x) : Math.round(100 * x / mx);
}
const check = () => {
  const ids = new Set(R.map(r => r.id));
  for (const r of R) if (!SEO[r.id]) throw new Error(`data.js SEO에 "${r.id}" 제목이 없습니다`);
  for (const [, g] of G) for (const id of g) if (!ids.has(id)) throw new Error(`data.js G에 없는 순위 id: ${id}`);
};
check();

// ── 공통 조각 ──
function head({ title, desc, path, noindex = false, ld = [] }) {
  const v = SITE.verify || {};
  const verify = [
    v.google ? `<meta name="google-site-verification" content="${esc(v.google)}">` : `<!-- 구글 서치콘솔 인증: data.js SITE.verify.google 에 코드를 넣으면 여기에 들어갑니다 -->`,
    v.naver ? `<meta name="naver-site-verification" content="${esc(v.naver)}">` : `<!-- 네이버 서치어드바이저 인증: data.js SITE.verify.naver 에 코드를 넣으면 여기에 들어갑니다 -->`,
  ].join("\n");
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
<meta name="twitter:card" content="summary">
${verify}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n")}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Noto+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site.css">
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
    const r = R.find(x => x.id === id);
    return `<a href="/${r.id}/" data-id="${r.id}"${r.id === cur ? ` aria-current="page"` : ""}>${esc(r.tab)}</a>`;
  }).join("")).join("") + `</nav>`;
}

function cards(except) {
  return `<div class="grid">` + R.filter(x => x.id !== except).map(x =>
    `<a class="card" href="/${x.id}/"><div class="t">${esc(x.title)}</div><div class="w"><span class="m">1</span><b>${esc(x.items[0][0])}</b></div>${WHY[x.id] ? `<div class="tip">${esc(WHY[x.id][0])}</div>` : ""}</a>`).join("") + `</div>`;
}

const footer = `<footer>순위는 발표 기관의 기준에 따라 달라질 수 있어요. 각 순위 아래에 출처와 기준일을 적어 두었습니다. 파란색 줄은 대한민국입니다.<br>문의: <a href="mailto:${SITE.email}">${SITE.email}</a></footer>
</div>
<script src="/app.js" defer></script>
</body>
</html>
`;

function stage(r) {
  const top = r.items.slice(0, 3), order = [1, 0, 2], cls = ["p1", "p2", "p3"], w = widths(r);
  const pod = order.map(i => {
    const it = top[i]; if (!it) return "<div></div>";
    const wt = WHY[r.id] && WHY[r.id][i], rk = rankOf(it, i);
    const tip = wt ? `<button class="why" type="button" aria-expanded="false" aria-controls="tip${i}">왜 ${esc(rk)}위일까?</button><div class="tip" id="tip${i}" role="tooltip">${esc(wt)}</div>` : "";
    return `<div class="spot ${cls[i]} ${isKr(it[0]) ? "kr" : ""}"><div class="who"><b>${esc(it[0])}</b>${it[1] ? `<span>${esc(it[1])}</span>` : ""}${valTxt(r, it) ? `<span class="v">${esc(valTxt(r, it))}</span>` : ""}${tip}</div><div class="block" aria-label="${esc(rankOf(it, i))}위">${esc(rankOf(it, i))}</div></div>`;
  }).join("");
  const rest = r.items.slice(3).map((it, j) => {
    const i = j + 3, p = w ? w(it[2]) : null;
    return `<li class="${isKr(it[0]) ? "kr" : ""}"><span class="rk">${esc(rankOf(it, i))}</span><div class="nm">${esc(it[0])}${it[1] ? `<small>${esc(it[1])}</small>` : ""}${p != null ? `<div class="bar"><i style="width:${p}%"></i></div>` : ""}</div><span class="val">${esc(valTxt(r, it))}</span></li>`;
  }).join("");
  return `<section class="stage" id="stage"><h1 class="ttl">${esc(r.title)}</h1><p class="q">${esc(r.q)}</p><div class="podium">${pod}</div><div class="base"></div><ol class="rest">${rest}</ol><p class="note">${r.note}</p><p class="src">출처: ${r.src.map(s => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(", ")}</p></section>`;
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
  const path = `/${r.id}/`;
  const title = `${SEO[r.id]} (${SITE.updated}) | ${SITE.name}`;
  const ld = [{
    "@context": "https://schema.org", "@type": "ItemList", name: r.title, description: r.q, url: url(path),
    itemListElement: r.items.map((it, i) => ({ "@type": "ListItem", position: Number(rankOf(it, i)) || i + 1, name: it[0] })),
  }, {
    "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE.name, item: url("/") },
      { "@type": "ListItem", position: 2, name: r.title, item: url(path) }],
  }];
  out(`${r.id}/index.html`, head({ title, desc: describe(r), path, ld }) + "\n" + header(false) + "\n" + chips(r.id) +
    `\n<main>\n  ${stage(r)}\n  <h2 class="sec">다른 순위의 1위는?</h2>\n  ${cards(r.id)}\n</main>\n` + footer);
}

// ── 첫 화면 (목차) ──
const homeTitle = `${SITE.name} | 세계 부자·행복한 나라·여권 파워 등 순위 ${R.length}가지 (${SITE.updated})`;
const homeDesc = `세계 부자, 행복한 나라, 여권 파워, 군사력, 살기 좋은 도시, 유튜브 구독자까지 궁금했던 순위 ${R.length}가지를 시상대로 한눈에. ${SITE.updated} 기준 최신 발표 자료와 출처를 함께 정리했습니다.`;
out("index.html", head({
  title: homeTitle, desc: homeDesc, path: "/", ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: url("/"), inLanguage: "ko" }],
}) + "\n" + header(true) + "\n" + chips(null) + `\n<main>\n  <h2 class="sec">순위마다 1위는?</h2>\n  ${cards(null)}\n</main>\n` + footer);

// ── 404 ──
out("404.html", head({ title: `찾는 페이지가 없어요 | ${SITE.name}`, desc: homeDesc, path: "/", noindex: true }) + "\n" + header(false) + "\n" + chips(null) +
  `\n<main>\n  <section class="lost"><h1 class="ttl brand">찾는 페이지가 없어요</h1><p>주소가 바뀌었거나 없는 순위예요. 위 버튼에서 고르거나 <a href="/">첫 화면</a>으로 가 보세요.</p></section>\n  <h2 class="sec">순위마다 1위는?</h2>\n  ${cards(null)}\n</main>\n` + footer);

// ── sitemap.xml / robots.txt ──
out("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${url("/")}</loc><lastmod>${SITE.lastmod}</lastmod><priority>1.0</priority></url>
${R.map(r => `  <url><loc>${url(`/${r.id}/`)}</loc><lastmod>${SITE.lastmod}</lastmod><priority>0.8</priority></url>`).join("\n")}
</urlset>
`);
out("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${url("/sitemap.xml")}\n`);

console.log(`만듦: index.html, 404.html, 순위 페이지 ${R.length}개, sitemap.xml, robots.txt`);

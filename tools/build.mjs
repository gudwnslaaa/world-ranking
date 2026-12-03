// config.js + data.js + i18n/<언어>.json → 언어마다 index.html, <순위>/index.html, about/, privacy/, og/*.png
//   한국어는 지금 주소 그대로(/rich/), 다른 언어는 앞에 언어 코드(/en/rich/). 404.html, sitemap.xml, robots.txt 는 하나
// 실행: npm run build   (Cloudflare Workers Builds도 배포 전에 이 명령을 실행)
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { SITE } from "../config.js";
import { R, G, NATION } from "../data.js";
import { ogPng } from "./og.mjs";
import { icon, iconFor } from "./icons.mjs";
import { ROOT, LANGS, source, translator, factsOf } from "./i18n.mjs";
import { fmtNum } from "./num.mjs";

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const json = o => JSON.stringify(o).replace(/</g, "\\u003c");
const url = p => SITE.origin + p;
const rankOf = (it, i) => it[3] || String(i + 1);
const isoDate = d => { const [y, m, dd] = d.split(".").map(Number); return `${y}-${String(m).padStart(2, "0")}-${String(dd).padStart(2, "0")}`; };
const out = (p, s) => { const f = join(ROOT, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s); };

// 버튼 순서(묶음 순서)대로 정리한 순위 목록
const ORDER = G.flatMap(([, ids]) => ids);
const byKo = Object.fromEntries(R.map(r => [r.id, r]));
{
  for (const r of R) {
    if (!r.quiz) throw new Error(`data.js "${r.id}"에 quiz 질문이 없습니다`);
    if (!/^\d{4}\.\d{1,2}\.\d{1,2}$/.test(r.updated || "")) throw new Error(`data.js "${r.id}"의 updated는 2026.12.3 형식이어야 합니다`);
    if (!/\d{4}년/.test(r.asof || "")) throw new Error(`data.js "${r.id}"의 asof는 "2026년 4월 발표"처럼 써야 합니다`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.added || "")) throw new Error(`data.js "${r.id}"의 added는 2026-12-04 형식이어야 합니다`);
    if (r.country && r.country.length !== r.items.length) throw new Error(`data.js "${r.id}"의 country 개수(${r.country.length})가 항목 수(${r.items.length})와 다릅니다`);
  }
  for (const id of ORDER) if (!byKo[id]) throw new Error(`data.js G에 없는 순위 id: ${id}`);
  if (ORDER.length !== R.length) throw new Error("data.js G에 빠진 순위가 있습니다");
}
const ccOf = (r, i) => (r.country && r.country[i]) || "";
const isKrAt = (r, i) => ccOf(r, i) === "KR";

// 묶음 색 (퀴즈 카드 위쪽 띠·물음표 원) — G 의 묶음 순서대로
const GROUP_COLORS = ["#2f9e62", "#7b5cd6", "#1d9aa8", "#e0573a"];
const PAGES_DATE = "2026-12-04"; // 소개·개인정보처리방침을 마지막으로 고친 날 (sitemap)
// 오늘의 순위: 한국 날짜 기준 하루 번호 → 순위 (app.js 와 같은 계산)
const dayNo = t => Math.floor((t + 9 * 3600e3) / 86400e3);
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const STEP = [8, 7, 11, 13, 17, 19, 23, 29, 31].find(s => gcd(s, ORDER.length) === 1);
const now = Date.now(), d0 = dayNo(now), todayId = ORDER[(d0 * STEP) % ORDER.length];
// 첫 화면 '우리나라는 몇 위?'를 미리 채워 둘 나라 (접속 국가를 알면 app.js 가 바꿈)
const HOME_CC = { ko: "KR", en: "US", ja: "JP", zh: "CN", es: "ES" };
const ymOf = s => { const m = String(s).match(/(\d{4})년(?:\s*(\d{1,2})월)?/); return m && { y: +m[1], m: m[2] ? +m[2] : 0 }; };

const src = source(), warn = new Set();
const pagesOf = id => id ? `${id}/` : "";

for (const L of LANGS) {
  const ko = L.code === "ko", t = translator(L.code, src, warn), B = L.base;
  const DF = o => new Intl.DateTimeFormat(L.locale, { timeZone: "UTC", ...o });
  const ym = ({ y, m }) => ko ? (m ? `${y}년 ${m}월` : `${y}년`) : DF(m ? { year: "numeric", month: L.code === "en" ? "short" : "long" } : { year: "numeric" }).format(Date.UTC(y, (m || 1) - 1, 1));
  const ymd = d => { const [y, m, dd] = d.split(/[.-]/).map(Number); return ko ? `${y}.${m}.${dd}` : DF({ dateStyle: "medium" }).format(Date.UTC(y, m - 1, dd)); };
  const md = d => { const [, m, dd] = d.split("-").map(Number); return ko ? `${m}월 ${dd}일` : DF({ month: "short", day: "numeric" }).format(Date.UTC(2026, m - 1, dd)); };
  const siteName = t("site.name"), updated = ym(ymOf(SITE.updated));
  const groups = G.map(([, ids], i) => [t(`g.${i}`), ids]);
  const rk = r => t("ui.rank", { r });

  // 이 언어로 옮긴 순위
  const byId = {};
  for (const r of R) {
    const k = `r.${r.id}.`, x = key => t(k + key);
    byId[r.id] = {
      id: r.id, tab: x("tab"), title: x("title"), quiz: x("quiz"), seo: x("seo"), q: x("q"), asof: x("asof"), note: x("note"), updated: r.updated, added: r.added,
      items: r.items.map((it, i) => [t(`${k}i${i}.n`), it[1] ? t(`${k}i${i}.s`) : "", it[2], it[3]]),
      kr: r.items.map((_, i) => isKrAt(r, i)), cc: r.items.map((_, i) => ccOf(r, i)),
      why: r.items.slice(0, 3).map((_, i) => t.has(`${k}why${i}`) ? t(`${k}why${i}`) : null),
      src: r.src.map((s, i) => [t(`${k}src${i}`), s[1]]),
      val: it => it[2] != null && it[2] !== "" ? (ko ? (r.fmt ? r.fmt(it[2]) : "") : fmtNum(L.code, r.num, it[2])) : "",
      inv: r.inv, ym: ym(ymOf(r.asof)),
    };
  }
  const widths = r => {
    const v = r.items.map(x => x[2]).filter(x => x != null && x !== "");
    if (!v.length) return null;
    const mx = Math.max(...v), mn = Math.min(...v);
    return x => (x == null || x === "") ? null : r.inv ? Math.round(100 * mn / x) : Math.round(100 * x / mx);
  };

  // 같은 페이지의 다른 언어 주소
  const alt = id => LANGS.map(l => ({ l, href: url(l.base + pagesOf(id)) }));
  // ── 공통 조각 ──
  function head({ title, desc, path, id = null, og = "home", noindex = false, ld = [] }) {
    const v = SITE.verify || {};
    const verify = [
      v.google ? `<meta name="google-site-verification" content="${esc(v.google)}">` : `<!-- 구글 서치콘솔 인증: config.js SITE.verify.google 에 코드를 넣으면 여기에 들어갑니다 -->`,
      v.naver ? `<meta name="naver-site-verification" content="${esc(v.naver)}">` : `<!-- 네이버 서치어드바이저 인증: config.js SITE.verify.naver 에 코드를 넣으면 여기에 들어갑니다 -->`,
    ].join("\n");
    const img = url(`/og/${ko ? "" : L.code + "/"}${og}.png`);
    const fonts = { ja: "Noto+Sans+JP:wght@400;500;700;900", zh: "Noto+Sans+SC:wght@400;500;700;900" }[L.code];
    const alts = noindex ? "" : alt(id).map(({ l, href }) => `<link rel="alternate" hreflang="${l.hreflang}" href="${href}">`).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="${url(pagesOf(id) ? "/" + pagesOf(id) : "/")}">`;
    return `<!DOCTYPE html>
<html lang="${L.hreflang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? `<meta name="robots" content="noindex">` : `<link rel="canonical" href="${url(path)}">\n${alts}`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(siteName)}">
<meta property="og:locale" content="${L.og}">
${LANGS.filter(l => l !== L).map(l => `<meta property="og:locale:alternate" content="${l.og}">`).join("\n")}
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
<link href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Noto+Sans+KR:wght@400;500;700${fonts ? "&family=" + fonts : ""}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site.css">
${SITE.analytics ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token: SITE.analytics })}'></script>` : `<!-- Cloudflare Web Analytics: config.js SITE.analytics 에 토큰을 넣으면 여기에 들어갑니다 -->`}
</head>
<body>
<div class="wrap">`;
  }

  // 언어 고르기 (지구 아이콘) + 언어 안내 띠 (브라우저 언어가 이 페이지와 다를 때 app.js 가 보여 줌)
  const langMenu = id => `<details class="lang"><summary aria-label="${esc(t("ui.langLabel"))}">${icon("globe")}<span>${esc(L.code.toUpperCase())}</span></summary><ul>${LANGS.map(l =>
    `<li><a href="${l.base}${pagesOf(id)}" hreflang="${l.hreflang}" lang="${l.hreflang}" data-lang="${l.code}"${l === L ? ` aria-current="true"` : ""}>${esc(l.name)}</a></li>`).join("")}</ul></details>`;
  function header(isHome, id = null) {
    const brand = isHome ? `<h1 class="brand">${esc(siteName)}</h1>` : `<a class="brand" href="${B}">${esc(siteName)}</a>`;
    return `<header>
  <div>${brand}<p class="lead"><span class="long">${esc(t("ui.lead", { n: R.length, updated }))}</span><span class="short">${esc(t("ui.leadShort", { n: R.length }))}</span></p></div>
  <div class="hd-r">${langMenu(id)}<button class="rand" data-rand type="button">${esc(t("ui.rand"))}</button></div>
</header>
<div class="lbanner" id="lbanner" hidden></div>`;
  }

  // 주제 버튼 줄 (+ 휴대폰에서만 보이는 끝의 '랜덤' 버튼)
  const chips = cur => `<div class="chipbar"><nav class="chips" id="chips" aria-label="${esc(t("ui.chipsLabel"))}">` + groups.map(([g, ids]) => `<span class="g">${esc(g)}</span>` + ids.map(id => {
    const r = byId[id];
    return `<a href="${B}${r.id}/" data-id="${r.id}"${r.id === cur ? ` aria-current="page"` : ""}>${esc(r.tab)}</a>`;
  }).join("")).join("") + `</nav><button class="dice" data-rand type="button" aria-label="${esc(t("ui.rand"))}">${icon("dice")}<span>${esc(t("ui.dice"))}</span></button></div>`;

  const card = (x, extra = "") => `<a class="card" href="${B}${x.id}/"><div class="t">${extra}${esc(x.title)}</div><div class="w"><span class="m">1</span><b>${esc(x.items[0][0])}</b></div>${x.why[0] ? `<div class="tip">${esc(x.why[0])}</div>` : ""}</a>`;
  const cards = list => `<div class="grid">${list.map(x => card(x)).join("")}</div>`;

  const mail = `<a href="mailto:${SITE.email}">${SITE.email}</a>`;
  // app.js 가 쓰는 문구·주소 (언어마다 다름)
  const ui = {
    lang: L.code, base: B, locale: L.locale, none: t("ui.searchNone"), copied: t("ui.copied"), rank: t("ui.rank"),
    langs: Object.fromEntries(LANGS.map(l => { const tl = translator(l.code, src, warn); return [l.code, { base: l.base, q: tl("ui.bannerQ"), yes: tl("ui.bannerYes"), no: tl("ui.bannerNo") }]; })),
  };
  const footer = `<footer>
  <nav class="flinks" aria-label="${esc(t("ui.fLabel"))}"><a href="${B}about/">${esc(t("ui.fAbout"))}</a><span aria-hidden="true">·</span><a href="${B}privacy/">${esc(t("ui.fPrivacy"))}</a><span aria-hidden="true">·</span>${esc(t("ui.fContact"))} ${mail}<span aria-hidden="true">·</span><a href="${B}#quiz">${esc(t("ui.fAll"))}</a></nav>
  <p>${esc(t("ui.disclaimer"))}</p>
  <p>© 2026 ${esc(siteName)}</p>
</footer>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script type="application/json" id="ui">${json(ui)}</script>
<script src="/app.js" defer></script>
</body>
</html>
`;

  // 시상대 (1·2·3위 + '왜 N위일까?' 말풍선). pre = 말풍선 id 앞글자 (한 페이지에 여러 개일 때 겹치지 않게)
  function podium(r, pre = "") {
    const order = [1, 0, 2], cls = ["p1", "p2", "p3"];
    return `<div class="podium">` + order.map(i => {
      const it = r.items[i]; if (!it) return "<div></div>";
      const wt = r.why[i], k = rankOf(it, i), tid = `${pre}tip${i}`, v = r.val(it);
      const tip = wt ? `<button class="why" type="button" aria-expanded="false" aria-controls="${tid}">${esc(t("ui.why", { r: k }))}</button><div class="tip" id="${tid}" role="tooltip">${esc(wt)}</div>` : "";
      return `<div class="spot ${cls[i]} ${r.kr[i] ? "kr" : ""}"><div class="who"><b>${esc(it[0])}</b>${it[1] ? `<span class="sub" title="${esc(it[1])}">${esc(it[1])}</span>` : ""}${v ? `<span class="v">${esc(v)}</span>` : ""}${tip}</div><div class="block" aria-label="${esc(rk(k))}">${esc(k)}</div></div>`;
    }).join("") + `</div><div class="base"></div>`;
  }

  function stage(r) {
    const w = widths(r);
    const rest = r.items.slice(3).map((it, j) => {
      const i = j + 3, p = w ? w(it[2]) : null;
      return `<li class="${r.kr[i] ? "kr" : ""}"><span class="rk">${esc(rankOf(it, i))}</span><div class="nm">${esc(it[0])}${it[1] ? `<small>${esc(it[1])}</small>` : ""}${p != null ? `<div class="bar"><i style="width:${p}%"></i></div>` : ""}</div><span class="val">${esc(r.val(it))}</span></li>`;
    }).join("");
    return `<section class="stage" id="stage"><h1 class="ttl">${esc(r.title)}</h1><div class="meta"><span class="upd">${esc(t("ui.asof", { v: r.asof }))}</span><span class="upd">${esc(t("ui.checked", { v: ymd(r.updated) }))}</span><button class="share" id="share" type="button" data-title="${esc(r.title)}">${esc(t("ui.share"))}</button></div><p class="q">${esc(r.q)}</p>${podium(r)}<ol class="rest">${rest}</ol><p class="note">${r.note}</p><p class="src">${esc(t("ui.source"))} ${r.src.map(s => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(", ")}</p></section>`;
  }

  function describe(r) {
    const top = r.items.slice(0, 3).map((it, i) => t("ui.topItem", { r: rankOf(it, i), name: it[0] })).join(", ");
    const k = r.items.findIndex((_, i) => i >= 3 && r.kr[i]);
    const kr = k >= 0 ? ", " + t("ui.topItem", { r: rankOf(r.items[k], k), name: r.items[k][0] }) : "";
    return t("ui.desc", { title: r.title, top, kr, q: r.q });
  }

  // ── 순위별 페이지 ──
  for (const r of ORDER.map(id => byId[id])) {
    const path = `${B}${r.id}/`, k = ORDER.indexOf(r.id);
    const prev = byId[ORDER[(k - 1 + ORDER.length) % ORDER.length]], next = byId[ORDER[(k + 1) % ORDER.length]];
    const gk = groups.findIndex(([, ids]) => ids.includes(r.id)), [gName, gIds] = groups[gk], gi = gIds.indexOf(r.id);
    const recs = gIds.map((_, j) => gIds[(gi + 1 + j) % gIds.length]).filter(id => id !== r.id).slice(0, 3).map(id => byId[id]);
    // 다른 묶음에서 6개: 묶음마다 돌아가며 하나씩 (페이지마다 시작점을 달리 해서 골고루)
    const lists = groups.filter((_, j) => j !== gk).map(([, ids]) => ids.map((_, j) => ids[(j + k) % ids.length]));
    const others = [];
    for (let j = 0; others.length < 6 && j < 30; j++) for (const l of lists) if (l[j] && others.length < 6) others.push(byId[l[j]]);
    const title = `${r.seo} (${r.ym}) | ${siteName}`;
    const ld = [{
      "@context": "https://schema.org", "@type": "ItemList", name: r.title, description: r.q, url: url(path), inLanguage: L.hreflang, dateModified: isoDate(r.updated),
      itemListElement: r.items.map((it, i) => ({ "@type": "ListItem", position: Number(rankOf(it, i)) || i + 1, name: it[0] })),
    }, {
      "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: siteName, item: url(B) },
        { "@type": "ListItem", position: 2, name: r.title, item: url(path) }],
    }];
    const pn = `<nav class="pn" aria-label="${esc(t("ui.pnLabel"))}"><a class="prev" href="${B}${prev.id}/">${esc(t("ui.prev"))}<b>${esc(prev.title)}</b></a><a class="next" href="${B}${next.id}/">${esc(t("ui.next"))}<b>${esc(next.title)}</b></a></nav>`;
    out(`${B.slice(1)}${r.id}/index.html`, head({ title, desc: describe(r), path, id: r.id, og: r.id, ld }) + "\n" + header(false, r.id) + "\n" + chips(r.id) +
      `\n<main>\n  ${stage(r)}\n  ${pn}\n  <h2 class="sec">${esc(t("ui.sameGroup", { group: gName }))}</h2>\n  ${cards(recs)}\n  <h2 class="sec">${esc(t("ui.otherTop"))}</h2>\n  ${cards(others)}\n  <p class="allr"><a href="${B}#quiz">${esc(t("ui.allRankings"))}</a></p>\n</main>\n` + footer);
  }

  // ── 첫 화면 ──
  // 0) 검색창 (순위 제목·탭 이름·1~3위 이름)
  const sidx = ORDER.map(id => { const r = byId[id]; return { id, t: r.title, b: r.tab, n: r.items.slice(0, 3).map(x => x[0]) }; });
  const search = `<div class="search" role="search">
  <label class="sr" for="sq">${esc(t("ui.searchLabel"))}</label>${icon("search", "sico")}
  <input id="sq" type="search" placeholder="${esc(t("ui.searchPh"))}" autocomplete="off" enterkeyhint="search" aria-controls="sres">
  <div id="sres" class="sres" hidden></div>
</div>
<script type="application/json" id="sidx">${json({ email: SITE.email, list: sidx })}</script>`;

  // 1) 오늘의 순위
  const todayInner = r => `<h2 class="ttl">${esc(r.title)}</h2><p class="q">${esc(r.q)}</p>${podium(r, "t-")}<p class="more-wrap"><a class="more" href="${B}${r.id}/">${esc(t("ui.seeAll"))}</a></p>`;
  const kst = new Date(now + 9 * 3600e3);
  const today = `<section class="stage today" id="today" data-order="${ORDER.join(",")}" data-step="${STEP}">
  <p class="kick"><span>${esc(t("ui.today"))}</span><time id="todayDate">${esc(md(`${kst.getUTCFullYear()}-${kst.getUTCMonth() + 1}-${kst.getUTCDate()}`))}</time></p>
  <div id="todayBox" data-id="${todayId}">${todayInner(byId[todayId])}</div>
  ${ORDER.map(id => `<template data-id="${id}">${todayInner(byId[id])}</template>`).join("")}
</section>`;

  // 2) 우리나라는 몇 위? (나라 코드마다 그 나라가 들어간 순위, 접속 국가로 app.js 가 고름)
  const byCc = {};
  for (const id of ORDER) {
    const r = byId[id], seen = new Set();
    r.cc.forEach((c, i) => {
      for (const cc of String(c).split(",").filter(Boolean)) {
        if (seen.has(cc)) continue; seen.add(cc);
        (byCc[cc] ||= []).push([id, r.tab, NATION.includes(id) ? "" : r.items[i][0], rankOf(r.items[i], i)]);
      }
    });
  }
  const ccChips = cc => (byCc[cc] || []).map(([id, tab, who, k]) => `<a href="${B}${id}/"><span>${esc(tab)}${who ? " · " + esc(who) : ""}</span> <b>${esc(rk(k))}</b></a>`).join("");
  const hcc = HOME_CC[L.code];
  const regionName = cc => { try { return new Intl.DisplayNames([L.locale], { type: "region" }).of(cc); } catch { return cc; } };
  const krband = `<section class="krband" id="myc" aria-labelledby="krh" data-cc="${hcc}"><h2 id="krh">${esc(t("ui.myCountry"))}<small id="mycName">${esc(regionName(hcc))}</small></h2><div class="krchips" id="mycChips">${ccChips(hcc)}</div></section>
<script type="application/json" id="mycData">${json(byCc)}</script>`;

  // 3) 알고 계셨어요? (순위 설명 note 에서 따로 읽어도 뜻이 통하는 문장만)
  const facts = ORDER.flatMap(id => factsOf(byKo[id]).map((_, i) => ({ id, tab: byId[id].tab, t: t(`f.${id}.${i}`) })));
  const f0 = facts[d0 % facts.length];
  const fact = `<p class="fact"><b>${esc(t("ui.didYouKnow"))}</b><a id="fact" href="${B}${f0.id}/"><span class="ft">${esc(f0.tab)}</span>${esc(f0.t)}</a></p>
<script type="application/json" id="facts">${json(facts)}</script>`;

  // 4) 새로 들어온 순위 (added 최근 순, 같은 날이면 나중에 넣은 것 먼저)
  const fresh = R.map((r, i) => [r, i]).sort((a, b) => b[0].added.localeCompare(a[0].added) || b[1] - a[1]).slice(0, 6).map(([r]) => byId[r.id]);
  const freshSec = `<section aria-labelledby="nh"><h2 class="sec" id="nh">${esc(t("ui.fresh"))}</h2><div class="grid">${fresh.map(r => card(r, `<span class="new">${esc(t("ui.added", { date: md(r.added) }))}</span>`)).join("")}</div></section>`;

  // 5) 순위마다 1위는? (퀴즈 카드, 묶음별 색·아이콘, 처음 4개만 보이고 '더 보기')
  const short = s => { const p = String(s).split(/(?<=\.)\s+|(?<=[。！？])/).filter(Boolean); return p[0].length < 15 && p[1] ? p[0] + (/[。！？]$/.test(p[0]) ? "" : " ") + p[1] : p[0]; };
  const qcard = (r, hide) => `<div class="qcard"${hide ? " hidden" : ""}><div class="qin">
<button class="qf" type="button" aria-expanded="false"><span class="qtop"><span class="m">?</span>${iconFor(r.id)}</span><b>${esc(r.quiz)}</b><small>${esc(t("ui.tap"))}</small></button>
<div class="qb" inert><div class="w"><span class="m">1</span><b>${esc(r.items[0][0])}</b></div><p>${esc(short(r.why[0] || r.items[0][1] || ""))}</p><a href="${B}${r.id}/">${esc(t("ui.viewRanking"))}</a><button class="qback" type="button" aria-label="${esc(t("ui.flipBack"))}">↺</button></div>
</div></div>`;
  const SHOW = 4;
  const quiz = `<section id="quiz" aria-labelledby="qh"><h2 class="sec" id="qh">${esc(t("ui.quizTitle"))}</h2><p class="qhint">${esc(t("ui.quizHint"))}</p>
${groups.map(([g, ids], gi) => {
    const extra = ids.length - SHOW;
    return `<div class="qgroup" style="--gc:${GROUP_COLORS[gi % GROUP_COLORS.length]}"><h3 class="grp"><i aria-hidden="true"></i>${esc(g)} <small>${esc(t("ui.count", { n: ids.length }))}</small></h3><div class="grid qgrid">${ids.map((id, j) => qcard(byId[id], j >= SHOW)).join("")}</div>${extra > 0 ? `<button class="qmore" type="button" aria-expanded="false">${esc(t("ui.more", { n: extra }))}</button>` : ""}</div>`;
  }).join("\n")}</section>`;

  const homeTitle = t("ui.homeTitle", { name: siteName, n: R.length, updated });
  const homeDesc = t("ui.homeDesc", { n: R.length, updated });
  out(`${B.slice(1)}index.html`, head({
    title: homeTitle, desc: homeDesc, path: B, ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: siteName, url: url(B), inLanguage: L.hreflang }],
  }) + "\n" + header(true) + "\n" + search + "\n" + chips(null) + `\n<main>\n  ${today}\n  ${krband}\n  ${fact}\n  ${freshSec}\n  ${quiz}\n</main>\n` + footer);

  // ── 소개·개인정보처리방침 ──
  const vars = { name: siteName, n: R.length, mail, home: B, groups: groups.map(([g, ids]) => `${g} ${t("ui.count", { n: ids.length })}`).join(", ") };
  for (const page of ["about", "privacy"]) {
    const path = `${B}${page}/`, title = t(`${page}.title`);
    out(`${B.slice(1)}${page}/index.html`, head({ title: `${title} | ${siteName}`, desc: t(`${page}.desc`, vars), path, id: page,
      ld: [{ "@context": "https://schema.org", "@type": "WebPage", name: title, url: url(path), inLanguage: L.hreflang, isPartOf: { "@type": "WebSite", name: siteName, url: url(B) } }] }) +
      "\n" + header(false, page) + "\n" + chips(null) + `\n<main>\n  <article class="stage doc"><h1 class="ttl">${esc(t(`${page}.h1`))}</h1>\n${t(`${page}.html`, vars)}\n  </article>\n</main>\n` + footer);
  }

  // ── 404 (한국어 하나만) ──
  if (ko) out("404.html", head({ title: `${t("ui.lostTitle")} | ${siteName}`, desc: homeDesc, path: "/", noindex: true }) + "\n" + header(false) + "\n" + chips(null) +
    `\n<main>\n  <section class="lost"><h1 class="ttl brand">${esc(t("ui.lost"))}</h1><p>${t("ui.lostBody", { home: B })}</p><p lang="en">Page not found. <a href="/en/">English</a> · <a href="/ja/" lang="ja">日本語</a> · <a href="/zh/" lang="zh-Hans">简体中文</a> · <a href="/es/" lang="es">Español</a></p></section>\n  <h2 class="sec">${esc(t("ui.quizTitle"))}</h2>\n  ${cards(ORDER.map(id => byId[id]))}\n</main>\n` + footer);

  // ── 공유 썸네일 ──
  const og = ko ? "og/" : `og/${L.code}/`;
  for (const r of Object.values(byId)) out(`${og}${r.id}.png`, ogPng({
    lang: L.code, kicker: siteName, title: r.title,
    spots: r.items.slice(0, 3).map((it, i) => ({ name: it[0], rank: rankOf(it, i), kr: r.kr[i] })),
  }));
  out(`${og}home.png`, ogPng({
    lang: L.code, kicker: t("ui.ogKicker", { n: R.length }), title: siteName,
    spots: ["rich", "passport", "happy"].map((id, i) => ({ name: byId[id].tab, rank: String(i + 1), kr: false })),
  }));
  console.log(`${L.code}: 첫 화면(오늘의 순위 ${byId[todayId].tab}), 순위 ${R.length}개, about, privacy, 썸네일 ${R.length + 1}장, 알고 계셨어요 ${facts.length}문장`);
}

// ── sitemap.xml (언어별 주소 + hreflang) / robots.txt ──
const newest = R.map(r => isoDate(r.updated)).sort().at(-1);
const pages = [[null, newest, "1.0"], ...ORDER.map(id => [id, isoDate(byKo[id].updated), "0.8"]), ["about", PAGES_DATE, "0.4"], ["privacy", PAGES_DATE, "0.3"]];
out("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.flatMap(([id, mod, pr]) => LANGS.map(L => `  <url><loc>${url(L.base + pagesOf(id))}</loc><lastmod>${mod}</lastmod><priority>${pr}</priority>
${LANGS.map(l => `    <xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${url(l.base + pagesOf(id))}"/>`).join("\n")}
    <xhtml:link rel="alternate" hreflang="x-default" href="${url("/" + pagesOf(id))}"/>
  </url>`)).join("\n")}
</urlset>
`);
out("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${url("/sitemap.xml")}\n`);

if (warn.size) {
  const list = [...warn], miss = list.filter(w => w.includes("번역 없음")).length;
  console.log(`번역 경고 ${list.length}개 (번역 없음 ${miss}개 → 한국어로 들어감). 'npm run translate' 로 할 일 목록을 만드세요.` + (process.env.VERBOSE ? "\n  " + list.join("\n  ") : ""));
}
console.log(`만듦: ${LANGS.length}개 언어 × (첫 화면, 순위 ${R.length}개, about, privacy), 404.html, sitemap.xml, robots.txt`);

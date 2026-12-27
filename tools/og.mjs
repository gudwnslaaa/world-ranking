// 공유 썸네일(1200×630 PNG) 그리기 — 사이트 시상대 모양 + 순위 제목 + 1·2·3위 이름
import { Resvg } from "@resvg/resvg-js";
import { fileURLToPath } from "node:url";

const FONT = fileURLToPath(new URL("./fonts/BlackHanSans-Regular.ttf", import.meta.url));
const C = { ink: "#17181c", mute: "#686a72", soft: "#f4f4f6", gold: "#e9b416", silver: "#a9b0ba", bronze: "#c47b3e", kr: "#0047a0" };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// 이 글꼴에 없는 글자 바꾸기 (가운뎃점 → 쉼표)
const fix = s => String(s).replace(/\s*·\s*/g, ", ");
// 글자 폭 어림 (em 단위)
const em = s => [...s].reduce((w, c) => w + (/[ㄱ-힣一-鿿]/.test(c) ? 1 : /[A-Z0-9]/.test(c) ? 0.66 : /[a-z]/.test(c) ? 0.56 : c === " " ? 0.3 : 0.38), 0);
const fit = (s, max, width) => Math.min(max, Math.floor(width / Math.max(em(s), 1)));

/** spec: { kicker, title, spots: [{name, rank, kr}] × 3 (1·2·3위 순서) } */
export function ogPng({ kicker, title, spots }) {
  title = fix(title);
  const ts = fit(title, 72, 1020);
  const base = 548, W = 250, G = 14, cx = 600;
  const lv = s => { const n = s ? s.lv || Number(s.rank) : 3; return n === 1 ? { h: 196, fill: C.gold } : n === 2 ? { h: 140, fill: C.silver } : { h: 104, fill: C.bronze }; };
  const lay = [ // 화면 배치: 2위 | 1위 | 3위 (공동 등수는 같은 높이·색)
    { s: spots[1], x: cx - W / 2 - G - W, ...lv(spots[1]) },
    { s: spots[0], x: cx - W / 2, ...lv(spots[0]) },
    { s: spots[2], x: cx + W / 2 + G, ...lv(spots[2]) },
  ];
  const blocks = lay.map(({ s, x, h, fill }) => {
    if (!s) return "";
    const y = base - h, name = fix(s.name), ns = fit(name, 40, W - 16), rs = h > 120 ? 88 : 72;
    return `<path d="M${x} ${base}V${y + 14}Q${x} ${y} ${x + 14} ${y}H${x + W - 14}Q${x + W} ${y} ${x + W} ${y + 14}V${base}Z" fill="${fill}"/>
<rect x="${x}" y="${y + 10}" width="${W}" height="8" fill="#fff" opacity=".28"/>
<text x="${x + W / 2}" y="${y + 14 + rs * 0.86}" font-size="${rs}" fill="#fff" text-anchor="middle">${esc(s.rank)}</text>
<text x="${x + W / 2}" y="${y - 20}" font-size="${ns}" fill="${s.kr ? C.kr : C.ink}" text-anchor="middle">${esc(name)}</text>`;
  }).join("\n");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Black Han Sans">
<rect width="1200" height="630" fill="#fff"/>
<rect x="36" y="36" width="1128" height="558" rx="30" fill="${C.soft}"/>
<text x="90" y="112" font-size="30" fill="${C.mute}">${esc(fix(kicker))}</text>
<text x="90" y="${112 + 22 + ts * 0.9}" font-size="${ts}" fill="${C.ink}">${esc(title)}</text>
${blocks}
<rect x="${cx - 410}" y="${base}" width="820" height="16" rx="4" fill="${C.ink}"/>
</svg>`;
  return new Resvg(svg, { fitTo: { mode: "original" }, font: { fontFiles: [FONT], loadSystemFonts: false, defaultFontFamily: "Black Han Sans" } }).render().asPng();
}

/** 앱 아이콘 (시상대 모양). pad = 가장자리 여백 비율 (maskable 은 넉넉하게) */
export function iconPng(size, pad = 0.12) {
  const s = 64 / (1 - 2 * pad), m = (s - 64) / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${s} ${s}"><rect width="${s}" height="${s}" fill="#fff"/><g transform="translate(${m} ${m - 3})"><rect x="4" y="30" width="18" height="30" rx="3" fill="${C.silver}"/><rect x="23" y="14" width="18" height="46" rx="3" fill="${C.gold}"/><rect x="42" y="38" width="18" height="22" rx="3" fill="${C.bronze}"/><rect x="2" y="58" width="60" height="5" rx="1.500" fill="${C.ink}"/><text x="32" y="40" font-family="Black Han Sans" font-size="24" fill="#fff" text-anchor="middle">1</text></g></svg>`;
  return new Resvg(svg, { fitTo: { mode: "width", value: size }, font: { fontFiles: [FONT], loadSystemFonts: false, defaultFontFamily: "Black Han Sans" } }).render().asPng();
}

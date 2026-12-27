// stories/*.mjs (글 하나에 파일 하나) 를 읽고 규칙에 맞는지 검사 — 어긋나면 빌드가 멈춰 배포되지 않음
import { readdirSync } from "node:fs";
const DIR = new URL("../stories/", import.meta.url);
// 쓰지 않는 상투어
const BANNED = ["알아보겠습니다", "살펴보겠습니다", "알아볼까요", "살펴볼까요", "결론적으로", "흥미롭게도", "주목할 만", "시사하는 바", "그 이상의 의미", "오늘은", "여러분", "지금까지", "도움이 되셨", "마무리하며", "다양한 측면", "단순한 숫자"];
const plain = b => b.replace(/<table[\s\S]*?<\/table>/g, "").replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();

export async function loadStories(byId) {
  const list = [];
  for (const f of readdirSync(DIR).filter(f => f.endsWith(".mjs")).sort()) {
    const s = { ...(await import(new URL(f, DIR))).default, slug: f.slice(0, -4) };
    const bad = m => { throw new Error(`stories/${f}: ${m}`); };
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.slug)) bad("파일 이름은 영어 소문자·숫자·-만");
    if (!s.title || s.title.length > 40) bad("title 은 40자 이내");
    if (!s.desc || s.desc.length < 50 || s.desc.length > 120) bad(`desc 는 50~120자 (지금 ${(s.desc || "").length}자)`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date || "") || (s.updated && !/^\d{4}-\d{2}-\d{2}$/.test(s.updated))) bad("date 는 2026-12-27 형식");
    if (!s.rel?.length || s.rel.length > 3) bad("rel(관련 순위)은 1~3개");
    for (const id of s.rel) if (!byId[id]) bad(`없는 순위 id: ${id}`);
    if (s.og?.length !== 3) bad("og 는 [이름, 등수, 높이 1~3, 한국 1/0] 3개");
    if (!(s.src?.length >= 2) || !s.src.every(x => x.length === 2 && /^https:\/\//.test(x[1]))) bad("src(출처)는 https 주소로 2개 이상");
    if (!s.rel.some(id => s.body.includes(`href="/${id}/"`))) bad("본문에 우리 순위 페이지 링크가 하나 이상 있어야 함");
    const t = plain(s.body); s.len = t.length;
    if (s.len < 1500 || s.len > 2500) bad(`본문 ${s.len}자 — 1,500~2,500자여야 함(표 제외)`);
    for (const w of BANNED) if (t.includes(w)) bad(`상투어 "${w}"`);
    list.push(s);
  }
  return list.sort((a, b) => b.date.localeCompare(a.date) || (b.order || 0) - (a.order || 0) || a.slug.localeCompare(b.slug));
}

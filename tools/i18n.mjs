// 다국어: 한국어 원본(data.js + i18n/ko.json) → 번역 키 목록, 언어별 번역 파일(i18n/<언어>.json) 읽기
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SEO, R, G, WHY } from "../data.js";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const DIR = join(ROOT, "i18n");

// 언어 목록: 한국어는 지금 주소 그대로, 나머지는 /en/ 처럼 앞에 붙음
export const LANGS = [
  { code: "ko", base: "/", hreflang: "ko", locale: "ko-KR", og: "ko_KR", name: "한국어" },
  { code: "en", base: "/en/", hreflang: "en", locale: "en-US", og: "en_US", name: "English" },
  { code: "ja", base: "/ja/", hreflang: "ja", locale: "ja-JP", og: "ja_JP", name: "日本語" },
  { code: "zh", base: "/zh/", hreflang: "zh-Hans", locale: "zh-CN", og: "zh_CN", name: "简体中文" },
  { code: "es", base: "/es/", hreflang: "es", locale: "es-ES", og: "es_ES", name: "Español" },
];
export const TARGETS = LANGS.filter(l => l.code !== "ko").map(l => l.code);

export const strip = s => String(s).replace(/<[^>]+>/g, "");

// '알고 계셨어요?' 문장: 순위 설명(note)에서 따로 읽어도 뜻이 통하는 문장만
const SKIP = /^(반대로|이 |이웃 |다음 |다른 조사|같은 |기준이 다른|실제 싸움|그래도|관광 수입만|병력·|백상아리|2위와의|아시아에선|1등 기준에|세는 방법|아마존 쪽|다만 |모기가 직접)/;
export const factsOf = r => strip(r.note).split(/(?<=[.])\s+/).map(s => s.trim()).filter(s => s.length >= 18 && !SKIP.test(s));

// 한국어 원본 전체를 { 키: 문장 } 으로
export function source() {
  const s = JSON.parse(readFileSync(join(DIR, "ko.json"), "utf8"));
  G.forEach(([g], i) => { s[`g.${i}`] = g; });
  for (const r of R) {
    const k = `r.${r.id}.`;
    Object.assign(s, { [k + "tab"]: r.tab, [k + "title"]: r.title, [k + "quiz"]: r.quiz, [k + "seo"]: SEO[r.id], [k + "q"]: r.q, [k + "asof"]: r.asof, [k + "note"]: r.note });
    r.items.forEach((it, i) => { s[`${k}i${i}.n`] = it[0]; if (it[1]) s[`${k}i${i}.s`] = it[1]; });
    (WHY[r.id] || []).forEach((w, i) => { s[`${k}why${i}`] = w; });
    r.src.forEach((x, i) => { s[`${k}src${i}`] = x[0]; });
    factsOf(r).forEach((f, i) => { s[`f.${r.id}.${i}`] = f; });
  }
  return s;
}

export const hash = s => createHash("sha1").update(String(s)).digest("hex").slice(0, 10);
export const readLang = code => {
  const f = join(DIR, `${code}.json`);
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : { _h: {} };
};

// 자리표시자 {n} 과 <b>·<a> 태그 수가 원문과 같은지
export function problems(ko, tr) {
  const out = [];
  const ph = s => (String(s).match(/\{[a-z]+\}/g) || []).sort().join(",");
  if (ph(ko) !== ph(tr)) out.push(`자리표시자 다름: ${ph(ko)} → ${ph(tr)}`);
  for (const t of ["<b>", "<a ", "<li>", "<h2>", "<p"]) {
    const c = s => String(s).split(t).length;
    if (c(ko) !== c(tr)) out.push(`${t} 개수 다름`);
  }
  return out;
}

/** 번역 함수 만들기: t("ui.share"), t("ui.rank", { r: 3 }). 번역이 없으면 한국어로, 원문이 바뀐 번역은 그대로 쓰되 경고 */
export function translator(code, src = source(), warn = new Set()) {
  const tr = code === "ko" ? null : readLang(code);
  const fill = (s, v) => String(s).replace(/\{([a-z]+)\}/g, (m, k) => (v && k in v ? v[k] : m));
  const t = (key, v) => {
    if (!(key in src)) throw new Error(`번역 키 없음: ${key}`);
    if (!tr) return fill(src[key], v);
    if (!(key in tr)) { warn.add(`${code}: 번역 없음 ${key}`); return fill(src[key], v); }
    if (tr._h[key] !== hash(src[key])) warn.add(`${code}: 원문이 바뀜 ${key}`);
    return fill(tr[key], v);
  };
  t.has = key => key in src;
  return t;
}

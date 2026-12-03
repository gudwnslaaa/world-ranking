// 번역 관리 (실시간 번역기를 쓰지 않음 — 사람이나 Claude가 번역해서 파일로 넣음)
//
//   npm run translate            → 한국어 원본에서 새로 생겼거나 바뀐 문장만 i18n/todo/<언어>.json 으로 뽑음
//   (todo 파일의 값을 번역문으로 바꿈)
//   npm run translate -- --check → todo 파일 검사만 (자리표시자 {n}·<b> 태그 수, 한글 남음)
//   npm run translate -- --apply → todo 파일을 i18n/<언어>.json 에 합치고 todo 파일을 지움
import { writeFileSync, readFileSync, existsSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DIR, TARGETS, source, readLang, hash, problems } from "./i18n.mjs";

const src = source();
const TODO = join(DIR, "todo");
const mode = process.argv.includes("--apply") ? "apply" : process.argv.includes("--check") ? "check" : "extract";
const hangul = /[가-힣]/;
// 번역해도 한글이 남아도 되는 키 (없음) / 원문 그대로여도 되는 경우는 검사하지 않음
const save = (code, o) => {
  const keys = Object.keys(o).filter(k => k !== "_h").sort();
  const out = { _h: Object.fromEntries(keys.map(k => [k, o._h[k]])) };
  for (const k of keys) out[k] = o[k];
  writeFileSync(join(DIR, `${code}.json`), JSON.stringify(out, null, 1) + "\n");
};

let bad = 0;
for (const code of TARGETS) {
  const lang = readLang(code), f = join(TODO, `${code}.json`);
  if (mode === "extract") {
    // 원본에서 사라진 키는 정리
    for (const k of Object.keys(lang)) if (k !== "_h" && !(k in src)) { delete lang[k]; delete lang._h[k]; }
    save(code, lang);
    const todo = Object.fromEntries(Object.keys(src).filter(k => !(k in lang) || lang._h[k] !== hash(src[k])).map(k => [k, src[k]]));
    const n = Object.keys(todo).length;
    if (n) { mkdirSync(TODO, { recursive: true }); writeFileSync(f, JSON.stringify(todo, null, 1) + "\n"); }
    else if (existsSync(f)) rmSync(f);
    console.log(`${code}: 번역할 문장 ${n}개${n ? ` → i18n/todo/${code}.json` : ""}`);
    continue;
  }
  if (!existsSync(f)) { console.log(`${code}: todo 없음`); continue; }
  const todo = JSON.parse(readFileSync(f, "utf8"));
  const errs = [];
  for (const [k, v] of Object.entries(todo)) {
    if (!(k in src)) { errs.push(`${k}: 원본에 없는 키`); continue; }
    for (const p of problems(src[k], v)) errs.push(`${k}: ${p}`);
    if (hangul.test(strip(v))) errs.push(`${k}: 한글이 남아 있음`);
  }
  if (errs.length) { bad++; console.log(`${code}: 문제 ${errs.length}개\n  ` + errs.slice(0, 40).join("\n  ")); continue; }
  if (mode === "check") { console.log(`${code}: ${Object.keys(todo).length}개 문제 없음`); continue; }
  for (const [k, v] of Object.entries(todo)) { lang[k] = v; lang._h[k] = hash(src[k]); }
  save(code, lang); rmSync(f);
  console.log(`${code}: ${Object.keys(todo).length}개 합침`);
}
if (mode === "apply" && existsSync(TODO) && !readdirSync(TODO).length) rmSync(TODO, { recursive: true });
if (bad) process.exit(1);

function strip(s) { return String(s).replace(/<[^>]+>/g, "").replace(/\{[a-z]+\}/g, ""); }

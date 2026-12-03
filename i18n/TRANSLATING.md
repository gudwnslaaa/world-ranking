# 번역 지침 (Translation guide)

Source: Korean. Each file `i18n/todo/<lang>.json` is a flat JSON object `{ key: "Korean text" }`.
Replace every value with the translation, keep every key, write valid JSON (UTF-8), then run
`npm run translate -- --check` and fix anything reported for your language.

## Hard rules
- Keep placeholders exactly: `{n}`, `{r}`, `{name}`, `{title}`, `{top}`, `{kr}`, `{q}`, `{updated}`, `{date}`, `{v}`, `{group}`, `{groups}`, `{mail}`, `{home}`.
- Keep HTML tags and attributes exactly (`<b>`, `<a href=... target=... rel=...>`, `<p class="...">`, `<h2>`, `<ul>`, `<li>`). Translate only the visible text. Same number of `<b>`, `<a `, `<li>`, `<h2>`, `<p` as the source.
- No Korean characters may remain (the check fails on Hangul).
- Proper nouns: use the official / standard name in the target language (people, companies, cities, universities, TV shows, publications).
  e.g. 오징어 게임 = Squid Game / イカゲーム / 鱿鱼游戏 / El juego del calamar; 종이의 집 = Money Heist / ペーパー・ハウス / 纸钞屋 / La casa de papel;
  K팝 데몬 헌터스 = KPop Demon Hunters; 이재용 = Jay Y. Lee (Forbes spelling) / イ・ジェヨン / 李在镕 / Jay Y. Lee.
  Korean media: 코리아타임스 = The Korea Times, 머니투데이 = Money Today, 한국경제 = The Korea Economic Daily, 스타뉴스 = Star News, 위키트리 = Wikitree.
  For Korea itself: South Korea / 韓国 / 韩国 / Corea del Sur.
- Numbers written inside sentences must use the target language's units and digit grouping:
  - en: "8,900억 달러" → "$890 billion", "1억 8,174만 원" → "₩181.7 million", "14억 7,700만 명" → "1.477 billion", "5,780만 대" → "57.8 million units", "1,000m" → "1,000 m".
  - ja: keep 億/万 style: "8,900億ドル", "1億8,174万ウォン", "14億7,700万人".
  - zh: keep 亿/万 style: "8,900亿美元", "1亿8,174万韩元", "14亿7,700万人".
  - es: "890.000 millones de dólares", "181,7 millones de wones", "1477 millones" → "1.477 millones", decimal comma ("44,7 km/h").
- Dates: localize ("2026년 12월 1일" → "December 1, 2026" / "2026年12月1日" / "2026年12月1日" / "1 de diciembre de 2026"; "(2026.12.1)" → "(Dec 1, 2026)" / "(2026年12月1日)" / "(1 dic 2026)").

## Style
- Friendly, plain, short — like the Korean. Similar length; button/chip texts (`*.tab`, `ui.dice`, `ui.share`, `ui.bannerYes/No` …) must stay very short (1–3 words).
- `r.<id>.seo` = search-result title (e.g. "World's Richest People: Top 10"). `r.<id>.quiz` = a question. `r.<id>.title` = the ranking's heading.
- `r.<id>.asof` = when the data was published/checked: "2026년 4월 발표" → "Published Apr 2026" / "2026年4月発表" / "2026年4月发布" / "Publicado en abril de 2026"; "확인" → "checked".
- `r.<id>.i<k>.n` = item name, `.s` = short sub-label under it, `why<k>` = short explanation, `src<k>` = source name (translate descriptive words, keep publication names).
- `f.<id>.<k>` = stand-alone "Did you know?" sentences (each must make sense alone).
- `g.<k>` = group names (Money & Work / Countries & Cities / Nature & Animals / Culture & Sports, or equivalent).

## Fixed strings
| key | en | ja | zh | es |
|---|---|---|---|---|
| site.name | All the World's Rankings | 世界のあらゆるランキング | 世界万物排行榜 | Todos los rankings del mundo |
| lang.name | English | 日本語 | 简体中文 | Español |
| ui.rank | #{r} | {r}位 | 第{r}名 | n.º {r} |
| ui.topItem | #{r} {name} | {r}位 {name} | 第{r}名 {name} | n.º {r} {name} |
| ui.why | Why #{r}? | なぜ{r}位? | 为什么是第{r}名? | ¿Por qué n.º {r}? |
| ui.bannerQ | View this page in English? | このページを日本語で表示しますか? | 要用简体中文查看此页面吗? | ¿Ver esta página en español? |
| ui.bannerYes / ui.bannerNo | Switch / Close | 切り替える / 閉じる | 切换 / 关闭 | Cambiar / Cerrar |
| ui.myCountry | How does your country rank? | あなたの国は何位? | 你的国家排第几? | ¿En qué puesto está tu país? |

- `ui.searchPh`: use examples that make sense in that language (e.g. "Search rankings (e.g. passport, Samsung, chicken)").
- `ui.disclaimer` keeps the meaning "Blue rows are South Korea."
- `ui.desc` / `ui.homeTitle` / `ui.homeDesc` are for search engines: natural, keyword-rich, keep placeholders.

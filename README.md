# 세상의 모든 순위

세계 부자, 행복한 나라, 여권 파워 등 순위 21가지를 시상대 모양으로 보여 주는 정적 사이트.

- 주소: https://world-ranking.gudwnslaaa.workers.dev
- 배포: Cloudflare Workers 정적 자산(스크립트 없음). GitHub main에 푸시하면 Workers Builds가 `npm run build` → `npx wrangler deploy` 로 자동 배포 (대시보드 world-ranking → 설정 → 빌드에서 연결됨, 수동: `npm run deploy`)

## 구조
- `config.js` — **사이트 설정 한 곳**: 주소, 문의 메일, 구글·네이버 인증 코드, Cloudflare Web Analytics 토큰
- `data.js` — **순위 데이터** (숫자·문구, 퀴즈 질문 `quiz`, 업데이트 날짜 `updated`, "왜 N위일까?" 설명 `WHY`, 페이지 제목 `SEO`)
- `tools/build.mjs` — 위 두 파일로 아래 파일을 만듦 (직접 고치지 말 것)
  - `index.html` 첫 화면(오늘의 순위·한국은 몇 위?·알고 계셨어요?·퀴즈 카드), `<순위id>/index.html` 순위별 페이지 21개, `404.html`, `sitemap.xml`, `robots.txt`
  - `og/<순위id>.png` 공유 썸네일 1200×630 (`tools/og.mjs`, 글꼴 `tools/fonts/BlackHanSans-Regular.ttf` · OFL)
- `site.css` 공용 스타일, `app.js` 화면 동작(오늘의 순위 고르기, 퀴즈 뒤집기, 공유, 말풍선 등)

## 숫자 고치기
1. `data.js` 에서 값 수정 (GitHub 웹에서 연필 아이콘으로 고쳐도 됨)
2. 고친 순위의 `updated` 날짜(예: `2026.12.3`)도 바꾸기 — 순위 페이지 "마지막 업데이트"와 sitemap 날짜에 쓰임. 기준 달이 바뀌면 `config.js` 의 `SITE.updated` 도 수정
3. main에 커밋 → 자동 배포 (1~2분)

## 검색엔진 소유 확인
`config.js` 의 `SITE.verify.google` / `SITE.verify.naver` 에 인증 코드(content 값)를 넣고 커밋하면 모든 페이지 `<head>`에 메타태그가 들어갑니다.

## 도메인을 연결할 때
`config.js` 의 `SITE.origin` 을 새 주소로 바꾸고, `wrangler.jsonc` 에 routes 추가.

## 오늘의 순위
한국 날짜 기준 하루마다 21개 중 하나가 정해집니다(같은 날엔 누구에게나 같은 순위). 순위 개수만큼의 날(지금 30일)이면 모든 순위가 한 번씩 나옵니다.

## 방문 통계
Cloudflare 대시보드 → Web Analytics → world-ranking.gudwnslaaa.workers.dev

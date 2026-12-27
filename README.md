# 세상의 모든 순위

세계 부자, 행복한 나라, 여권 파워 등 여러 순위를 시상대 모양으로 보여 주는 정적 사이트.

- 주소: https://world-ranking.gudwnslaaa.workers.dev
- 배포: Cloudflare Workers 정적 자산(스크립트 없음). GitHub main에 푸시하면 Workers Builds가 `npm run build` → `npx wrangler deploy` 로 자동 배포 (대시보드 world-ranking → 설정 → 빌드에서 연결됨, 수동: `npm run deploy`)

## 구조
- `/about/`(소개), `/privacy/`(개인정보처리방침) — `tools/build.mjs` 의 `docPage` 부분에서 문구 수정
- `stories/` — 순위 이야기 글 (쓰는 법은 `stories/README.md`, 이미 쓴 주제는 `stories/TOPICS.md`)
- `tools/icons.mjs` — 선 아이콘 (새 순위를 넣으면 `MAP` 에 id → 아이콘 추가)
- `config.js` — **사이트 설정 한 곳**: 주소, 문의 메일, 구글·네이버 인증 코드, Cloudflare Web Analytics 토큰
- `data.js` — **순위 데이터** (숫자·문구, 퀴즈 질문 `quiz`, 사이트 확인 날짜 `updated`, 자료 기준 `asof`(예: "2026년 4월 발표", 페이지 제목 괄호에도 쓰임), 추가된 날 `added`(첫 화면 "새로 들어온 순위"), "왜 N위일까?" 설명 `WHY`, 페이지 제목 `SEO`)
- `tools/build.mjs` — 위 두 파일로 아래 파일을 만듦 (직접 고치지 말 것)
  - `index.html` 첫 화면, `<순위id>/index.html` 순위별 페이지(순위 수만큼), `404.html`, `sitemap.xml`, `robots.txt`
  - `og/<순위id>.png` 공유 썸네일 1200×630 (`tools/og.mjs`, 글꼴 `tools/fonts/BlackHanSans-Regular.ttf` · OFL)
- `site.css` 공용 스타일, `app.js` 공통 동작(검색·보기 설정·저장·넘겨보기 등), `games.js` 퀴즈·대결, `card.js` 이미지 저장(1080×1350)

## 숫자 고치기
1. `data.js` 에서 값 수정 (GitHub 웹에서 연필 아이콘으로 고쳐도 됨)
2. 고친 순위의 `updated` 날짜(예: `2026.12.3`)도 바꾸기 — 순위 페이지 "사이트 확인"과 sitemap 날짜에 쓰임. 발표 자료가 새로 나왔으면 `asof` 도 바꾸기. 기준 달이 바뀌면 `config.js` 의 `SITE.updated` 도 수정
3. main에 커밋 → 자동 배포 (1~2분)

## 검색엔진 소유 확인
`config.js` 의 `SITE.verify.google` / `SITE.verify.naver` 에 인증 코드(content 값)를 넣고 커밋하면 모든 페이지 `<head>`에 메타태그가 들어갑니다.

## 도메인을 연결할 때
`config.js` 의 `SITE.origin` 을 새 주소로 바꾸고, `wrangler.jsonc` 에 routes 추가.

## 오늘의 순위
한국 날짜 기준 하루마다 순위 중 하나가 정해집니다(같은 날엔 누구에게나 같은 순위). 순위 개수만큼의 날이면 모든 순위가 한 번씩 나옵니다.

## 방문 통계
Cloudflare 대시보드 → Web Analytics → world-ranking.gudwnslaaa.workers.dev

## 나라별 페이지·검색 (2026.12.7)
- `data.js` 순위마다 `country`(항목별 나라 코드, 도시·회사·사람은 소속 나라)를 넣으면 검색과 `/country/<코드>/` 페이지에 쓰입니다.
- 3가지 이상 순위에 든 나라만 페이지가 생깁니다. 한국 안 순위(`domestic: true`)는 나라별 집계에서 빠집니다.
- 같은 등수(4번째 칸이 같은 항목)는 시상대에서 같은 높이·색으로, 목록에서는 '공동'으로 보입니다.

## 순위 확인 일정
- 순위마다 `cycle`("monthly"/"yearly")과 `nextCheck`(다음 확인일)를 둡니다. 날짜가 지나면 `/admin/`에 빨간색으로 보입니다.
- 확인하고 나면 `updated`와 `nextCheck`를 새 날짜로 바꿔 주세요.

## 해설·자주 묻는 질문 (선택)
- 순위에 `korea`(한국이 순위 밖일 때 한 줄), `article`(해설 HTML), `faq`([["질문","답"], …])를 넣으면 순위 목록 아래에 보입니다. `faq`는 FAQPage 구조화 데이터로도 들어갑니다.

## 관리 페이지 /admin/ (검색어·제안·확인 일정)
- 검색 결과가 없던 검색어와 '이 순위가 있었으면 좋겠어요' 제안이 D1 데이터베이스 `world-ranking`에 날짜와 함께 익명으로 쌓입니다(하루 2,000개까지).
- 비밀번호는 코드에 없고 Cloudflare 비밀 환경변수 `ADMIN_PASSWORD`로 둡니다. 설정 전까지 /admin/은 잠겨 있습니다.
  - 설정: 프로젝트 폴더에서 `npx wrangler secret put ADMIN_PASSWORD` 실행 → 비밀번호 입력
  - 또는 Cloudflare 대시보드 → Workers & Pages → world-ranking → 설정(Settings) → 변수 및 비밀(Variables and Secrets) → 추가 → 유형 '비밀(Secret)', 이름 `ADMIN_PASSWORD`
  - 접속: https://world-ranking.gudwnslaaa.workers.dev/admin/ → 아이디는 아무거나, 비밀번호 입력
- 내 컴퓨터에서 미리 보기: `.dev.vars` 파일에 `ADMIN_PASSWORD=아무거나` (이 파일은 git에 안 올라감), `npx wrangler d1 migrations apply world-ranking --local` 후 `npx wrangler dev`
- 표 구조를 바꾸면 `migrations/`에 새 SQL 파일을 넣고 `npx wrangler d1 migrations apply world-ranking --remote`

## 앱처럼 쓰기 (2026.12.27)
- 메뉴 5개(홈·둘러보기·게임·한국·내 목록)는 `tools/build.mjs` 의 `TABS`. 휴대폰은 아래 탭바, PC는 머리에 보입니다.
- '많이 찾는 검색어'는 `config.js` 의 `SITE.popular` 에서 직접 고릅니다.
- 저장한 순위·최근 본 순위·최근 검색어·게임 기록·보기 설정은 방문자 기기(localStorage)에만 있습니다.
- `data.json`(검색·게임·넘겨보기용)과 `sw.js`(오프라인용, 원본 `tools/sw.js`), `manifest.json`, `icons/` 는 빌드가 만듭니다.
- '놀라워요 / 알고 있었어요' 숫자는 KV `world-ranking-react` 의 `counts` 하나에 모입니다. KV 쓰기 무료 한도(하루 1,000번)는 계정의 모든 사이트가 함께 쓰므로 이 사이트는 하루 100번까지만 저장합니다(`worker/index.js` 의 `REACT_CAP`).
- '가장 놀라운 순위 TOP5'는 '놀라워요'를 받은 순위가 3개 이상일 때부터 보입니다.

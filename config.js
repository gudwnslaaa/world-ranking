// ─────────────────────────────────────────────────────────────
// 세상의 모든 순위 — 사이트 설정 (값은 여기 한 곳에서만 바꾸면 모든 페이지에 들어갑니다)
// 고친 뒤 main에 올리면 자동 배포됩니다.
// ─────────────────────────────────────────────────────────────
export const SITE = {
  // Cloudflare Web Analytics 토큰 (대시보드 → Web Analytics → 사이트의 JS 스니펫 안 token 값). 비우면 분석 스크립트를 넣지 않음
  analytics: "4848e3c62f6d49c0a0d60c17a1d3f5d8",
  name: "세상의 모든 순위",
  origin: "https://world-ranking.gudwnslaaa.workers.dev", // 도메인을 사면 여기만 바꾸고 다시 배포
  updated: "2026년 12월",       // 페이지 제목에 들어가는 기준 달
  email: "gudwnslaaa@naver.com", // 푸터 문의 메일
  // 검색창을 눌렀을 때 보이는 '많이 찾는 검색어' (직접 고른 목록, /admin/ 의 검색어를 보고 바꾸면 됨)
  popular: ["일본", "삼성", "여권", "치킨", "서울", "오징어 게임", "미국", "FIFA"],
  // 검색엔진 소유 확인 코드 — content="..." 안의 값만 넣으면 모든 페이지 <head>에 들어갑니다
  verify: {
    google: "", // 구글 서치콘솔: <meta name="google-site-verification" content="여기 값">
    naver: "",  // 네이버 서치어드바이저: <meta name="naver-site-verification" content="여기 값">
  },
};


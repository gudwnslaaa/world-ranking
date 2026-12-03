// 세상의 모든 순위 — 화면 동작 (순위 내용은 data.js → npm run build 로 만든 HTML에 이미 들어 있음)
(() => {
  const chips = document.getElementById("chips");
  const ids = [...chips.querySelectorAll("a[data-id]")].map(a => a.dataset.id);

  // 예전 주소(/#rich)로 들어오면 새 주소(/rich/)로 옮김
  const h = decodeURIComponent(location.hash.slice(1));
  if (location.pathname === "/" && ids.includes(h)) { location.replace("/" + h + "/"); return; }

  // 지금 보는 순위 버튼이 가로 목록 가운데 오도록 (세로 스크롤은 건드리지 않음)
  const cur = chips.querySelector("a[aria-current=page]");
  if (cur) chips.scrollLeft = cur.offsetLeft - (chips.clientWidth - cur.offsetWidth) / 2;

  // 아무 순위나 보기
  document.getElementById("rand").addEventListener("click", () => {
    const pool = ids.filter(id => id !== (cur && cur.dataset.id));
    location.href = "/" + pool[Math.floor(Math.random() * pool.length)] + "/";
  });
})();

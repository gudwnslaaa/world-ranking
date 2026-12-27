// 공유 이미지 1080×1350 (순위 시상대 · 퀴즈 결과) — 사이트와 같은 색·글꼴로 canvas 에 그려 내려받음
const W = 1080, H = 1350;
const C = { ink: "#17181c", mute: "#686a72", soft: "#f4f4f6", gold: "#e9b416", silver: "#a9b0ba", bronze: "#c47b3e", kr: "#0047a0" };
const BH = s => `400 ${s}px "Black Han Sans", sans-serif`, NS = (s, w = 700) => `${w} ${s}px "Noto Sans KR", sans-serif`;

async function canvas(text) {
  // 한글 글꼴은 쓰는 글자만 나눠 받으므로, 그릴 글자를 알려 주고 기다림
  await Promise.all([BH(60), NS(30), NS(30, 400)].map(f => document.fonts.load(f, text).catch(() => {})));
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  x.fillStyle = C.soft; x.beginPath(); x.roundRect(40, 40, W - 80, H - 80, 44); x.fill();
  return [c, x];
}
// 폭에 맞게 글자 크기 줄이기
const fit = (x, s, font, max, w) => { let z = max; do x.font = font(z); while (x.measureText(s).width > w && (z -= 2) > 18); return z; };
// 낱말 단위로 줄바꿈
function lines(x, s, w) { const out = []; let l = ""; for (const t of s.split(" ")) { const n = l ? l + " " + t : t; if (l && x.measureText(n).width > w) { out.push(l); l = t; } else l = n; } return [...out, l]; }
const put = (x, s, px, py, color, align = "center") => { x.fillStyle = color; x.textAlign = align; x.fillText(s, px, py); };
function foot(x, D) { put(x, "세상의 모든 순위", W / 2, H - 128, C.ink, "center"); x.font = NS(28, 400); put(x, D.origin, W / 2, H - 82, C.mute); }

function podium(x, list, base) {
  const w = 290, g = 14;
  [[list[1], W / 2 - w / 2 - g - w], [list[0], W / 2 - w / 2], [list[2], W / 2 + w / 2 + g]].forEach(([s, px]) => {
    if (!s) return;
    const n = Number(s.rank), h = n === 1 ? 480 : n === 2 ? 350 : 250, y = base - h, m = px + w / 2;
    x.fillStyle = n === 1 ? C.gold : n === 2 ? C.silver : C.bronze; x.beginPath(); x.roundRect(px, y, w, h, [20, 20, 0, 0]); x.fill();
    x.fillStyle = "rgba(255,255,255,.28)"; x.fillRect(px, y + 14, w, 12);
    x.font = BH(n === 1 ? 140 : 104); put(x, s.rank, m, y + (n === 1 ? 185 : 135), "#fff");
    if (s.tie) { x.font = NS(26); put(x, "공동", m, y + (n === 1 ? 235 : 175), "#fff"); }
    let ty = y - 26;
    if (s.val) { fit(x, s.val, NS, 34, w - 10); put(x, s.val, m, ty, C.ink); ty -= 50; }
    // 이름이 길면 두 줄
    x.font = NS(42); let l = lines(x, s.name, w - 10); if (l.length > 2) l = [l[0], l.slice(1).join(" ")];
    for (const t of l.reverse()) { fit(x, t, NS, 42, w - 10); put(x, t, m, ty, s.kr ? C.kr : C.ink); ty -= 52; }
  });
  x.fillStyle = C.ink; x.beginPath(); x.roundRect(70, base, W - 140, 22, 6); x.fill();
}

async function save(c, name) {
  const blob = await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("blob")), "image/png")), file = new File([blob], name, { type: "image/png" });
  // 아이폰은 내려받기 대신 공유 창의 '이미지 저장'이 사진첩에 들어감
  if (/iP(hone|ad|od)/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

export async function saveRanking(r, D) {
  const top = r.i.slice(0, 3).map(i => ({ name: i[0], val: i[2], rank: i[3], tie: i[4], kr: i[5] })), [g, color] = D.g[r.g];
  const [c, x] = await canvas(r.t + g + top.map(s => s.name + s.val).join("") + D.origin + "공동위세상의모든순위1234567890");
  x.fillStyle = color; x.beginPath(); x.arc(108, 128, 14, 0, 7); x.fill();
  x.font = NS(34); put(x, g, 136, 140, C.mute, "left");
  x.font = BH(88); let l = lines(x, r.t, W - 190), z = 88; if (l.length > 2) { z = 70; x.font = BH(z); l = lines(x, r.t, W - 190); }
  l.forEach((t, i) => { x.font = BH(z); put(x, t, 94, 250 + i * z * 1.18, C.ink, "left"); });
  podium(x, top, 1110); x.font = BH(40); foot(x, D);
  await save(c, `세상의모든순위-${r.id}.png`);
}

export async function saveQuiz(score, n, T, D) {
  const [c, x] = await canvas(T.title + T.line + "순위 퀴즈 결과문제 중개 맞혔어요./나도 풀어 보기세상의 모든 순위1234567890" + D.origin);
  x.font = NS(38); put(x, "순위 퀴즈 결과", W / 2, 170, C.mute);
  fit(x, T.title, BH, 130, W - 200); put(x, T.title, W / 2, 330, C.ink);
  x.font = NS(38, 400); put(x, T.line + ".", W / 2, 410, C.mute);
  // 금색 시상대 위에 점수
  x.fillStyle = C.silver; x.beginPath(); x.roundRect(110, 870, 270, 240, [20, 20, 0, 0]); x.fill();
  x.fillStyle = C.bronze; x.beginPath(); x.roundRect(700, 930, 270, 180, [20, 20, 0, 0]); x.fill();
  x.fillStyle = C.gold; x.beginPath(); x.roundRect(370, 520, 340, 590, [24, 24, 0, 0]); x.fill();
  x.fillStyle = "rgba(255,255,255,.28)"; x.fillRect(370, 536, 340, 14);
  x.font = BH(230); put(x, String(score), W / 2, 790, "#fff"); x.font = NS(40); put(x, `/ ${n}문제`, W / 2, 880, "#fff");
  x.fillStyle = C.ink; x.beginPath(); x.roundRect(70, 1110, W - 140, 22, 6); x.fill();
  x.font = BH(40); foot(x, D);
  await save(c, `순위퀴즈-${score}점.png`);
}

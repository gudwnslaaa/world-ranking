// 퀴즈 카드용 단순 선 아이콘 (24×24, 선 굵기 1.8, 색은 currentColor). 이모지 대신 사용
const P = {
  won: '<circle cx="12" cy="12" r="9"/><path d="M8 8.5l1.8 7 2.2-5 2.2 5 1.8-7M7.5 12h9"/>',
  chart: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>',
  drumstick: '<circle cx="15" cy="9" r="5"/><path d="M11.5 12.5L6.5 17.5M6.5 17.5l-2-.5M6.5 17.5l.5 2"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.3"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2.5V6M15 2.5V6M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14a4.5 4.5 0 0 0 8 0M9 9.5h.01M15 9.5h.01"/>',
  heart: '<path d="M12 20s-7.5-4.5-7.5-10A4 4 0 0 1 12 7.6 4 4 0 0 1 19.5 10C19.5 15.5 12 20 12 20z"/>',
  passport: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 16.5h6"/>',
  shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  people: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15.5 14.5c3 0 5.5 2 5.5 5.5"/>',
  map: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  suitcase: '<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V4h6v3M9 11v5M15 11v5"/>',
  city: '<path d="M3 21h18M5 21V10l5-3v14M10 21V4h9v17M13 8h3M13 12h3M13 16h3"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6"/>',
  book: '<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h13"/><path d="M8 7h7"/>',
  plane: '<path d="M21 15.5l-8-4.5V5a1 1 0 0 0-2 0v6l-8 4.5V17l8-2.5v4l-2 1.5V21l3-1 3 1v-1l-2-1.5v-4l8 2.5z"/>',
  medal: '<circle cx="12" cy="15" r="5"/><path d="M8.5 11.5L6 3h4l2 5 2-5h4l-2.5 8.5"/>',
  paw: '<circle cx="6.5" cy="10" r="1.8"/><circle cx="10" cy="6" r="1.8"/><circle cx="14" cy="6" r="1.8"/><circle cx="17.5" cy="10" r="1.8"/><path d="M12 12c-3 0-5.5 3.5-5.5 6 0 1.5 1.5 2 3 1.5s3.5-.5 5 0 3 0 3-1.5c0-2.5-2.5-6-5.5-6z"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  mountain: '<path d="M2 20l7-12 4 6 3-4 6 10z"/>',
  tower: '<path d="M12 2v3M9 21V9l3-4 3 4v12M6 21h12M10.5 12h3M10.5 16h3"/>',
  bug: '<path d="M12 8.5c-2.5 0-4 2-4 4.5v2a4 4 0 0 0 8 0v-2c0-2.5-1.5-4.5-4-4.5zM12 8.5V6.5M9.5 4.5L11 6M14.5 4.5L13 6M8 13H4M20 13h-4M8.5 17.5L5.5 20M15.5 17.5L18.5 20M8.5 10L5.5 7.5M15.5 10L18.5 7.5"/>',
  waves: '<path d="M2 8c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 13c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 18c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0"/>',
  play: '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/>',
  tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l3.8 2.8-1.4 4.4H9.6l-1.4-4.4z"/><path d="M12 3v4.5M15.8 10.3l4.5-1.5M14.4 14.7l2.6 4M9.6 14.7L7 18.7M8.2 10.3L3.7 8.8"/>',
  mug: '<path d="M5 8h10v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM15 11h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2M8.5 12v5M11.5 12v5"/><path d="M5 8a2.5 2.5 0 0 1 3-3c1-1.3 3-1.5 4.3-.2A2.5 2.5 0 0 1 15 8"/>',
  dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
};
// 순위 id → 아이콘 (없으면 chart)
const MAP = {
  "rich": "won", "korea-rich": "won", "salary": "briefcase", "gdp": "chart", "chicken": "drumstick", "pricey": "tag", "phone": "phone", "ai-jobs": "cpu",
  "happy": "smile", "life": "heart", "passport": "passport", "military": "shield", "pop": "people", "area": "map", "tour": "suitcase", "city": "city",
  "student-city": "cap", "univ": "book", "airport": "plane", "nobel": "medal",
  "bite": "paw", "fast": "bolt", "mountain": "mountain", "tower": "tower", "deadly": "bug", "river": "waves",
  "youtube": "play", "netflix": "tv", "fifa": "ball", "beer": "mug",
};
export const icon = (name, cls = "ico") => `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.chart}</svg>`;
export const iconFor = id => icon(MAP[id] || "chart");

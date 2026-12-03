// 다른 언어 페이지의 숫자 표시 (한국어는 data.js 의 fmt 그대로)
// spec = data.js 의 num: { k: "usd"|"krw"|"n"|"area"|"u", x: 배수, u: 단위, d: 소수점 자리 }
const LOC = { en: "en-US", ja: "ja-JP", zh: "zh-CN", es: "es-ES" };
const nf = (lang, max = 0, min = 0) => new Intl.NumberFormat(LOC[lang], { maximumFractionDigits: max, minimumFractionDigits: min, useGrouping: "always" });
const f = (lang, v, max = 0, min = 0) => nf(lang, max, min).format(v);

// 億/万 (일본어) · 亿/万 (중국어): 1억 8,174만 → 1億8,174万
function eastAsian(lang, a, unit) {
  const [OKU, MAN, CHO] = lang === "ja" ? ["億", "万", "兆"] : ["亿", "万", "万亿"];
  if (a >= 1e12) return f(lang, a / 1e12, 2, 2) + CHO + unit;
  const e = Math.floor(a / 1e8), m = Math.round((a % 1e8) / 1e4);
  if (!e && !m) return f(lang, a) + unit;
  return (e ? f(lang, e) + OKU : "") + (m ? f(lang, m) + MAN : "") + unit;
}

const UNIT = {
  psi: { en: " psi", ja: " psi", zh: " psi", es: " psi" },
  m: { en: " m", ja: "m", zh: "米", es: " m" },
  km: { en: " km", ja: "km", zh: "公里", es: " km" },
  kmh: { en: " km/h", ja: "km/h", zh: "公里/时", es: " km/h" },
  "%": { en: "%", ja: "%", zh: "%", es: " %" },
  L: { en: " L", ja: "L", zh: "升", es: " l" },
  yr: { en: " years", ja: "歳", zh: "岁", es: " años" },
  pt: { en: " pts", ja: "点", zh: "分", es: " pts" },
  dest: { en: " destinations", ja: "か国・地域", zh: "个目的地", es: " destinos" },
  person: { en: " laureates", ja: "人", zh: "人", es: " premiados" },
  "": { en: "", ja: "", zh: "", es: "" },
};
const COUNT = { people: { en: "", ja: "人", zh: "人", es: "" }, views: { en: " views", ja: "回", zh: "次", es: " de reproducciones" } };

export function fmtNum(lang, spec, v) {
  if (v == null || v === "" || !spec) return "";
  v = Number(v);
  const a = v * (spec.x || 1);
  const ea = lang === "ja" || lang === "zh";
  switch (spec.k) {
    case "usd":
      if (ea) return eastAsian(lang, a, lang === "ja" ? "ドル" : "美元");
      if (lang === "en") return a >= 1e12 ? `$${f(lang, a / 1e12, 2, 2)} trillion` : a >= 1e9 ? `$${f(lang, a / 1e9, 1)} billion` : `$${f(lang, a / 1e6, 1)} million`;
      return a >= 1e12 ? `${f(lang, a / 1e12, 2, 2)} billones de dólares` : `${f(lang, a / 1e6, 1)} millones de dólares`;
    case "krw":
      if (ea) return eastAsian(lang, a, lang === "ja" ? "ウォン" : "韩元");
      if (lang === "en") return a >= 1e12 ? `₩${f(lang, a / 1e12, 2)} trillion` : a >= 1e9 ? `₩${f(lang, a / 1e9, 1)} billion` : `₩${f(lang, a / 1e6, 1)} million`;
      return `${f(lang, a / 1e6, 1)} millones de wones`;
    case "n": {
      const u = COUNT[spec.u || "people"][lang];
      if (ea) return eastAsian(lang, a, u);
      if (lang === "en") return (a >= 1e9 ? `${f(lang, a / 1e9, 3)} billion` : a >= 1e6 ? `${f(lang, a / 1e6, 1)} million` : f(lang, a)) + u;
      return (a >= 1e6 ? `${f(lang, a / 1e6, 1)} millones` : f(lang, a)) + u;
    }
    case "area":
      if (ea) return eastAsian(lang, a, lang === "ja" ? "km²" : "平方公里");
      return lang === "en" ? `${f(lang, a / 1e6, 2)} million km²` : `${f(lang, a / 1e6, 2)} millones de km²`;
    default: {
      const d = spec.d || 0;
      return f(lang, v, d, d) + UNIT[spec.u ?? ""][lang];
    }
  }
}

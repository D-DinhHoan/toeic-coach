import { loadLocal, saveLocal } from "./state.js";

export const EFFECTS = { none: "Không", stars: "Sao lấp lánh", snow: "Tuyết", rain: "Mưa", fireflies: "Đom đóm", petals: "Cánh hoa" };
export const THEME_GROUPS = {
  "Cơ bản": {
    "Ánh trăng": ["#7c8cff", "#c58bff"],
    "Hoa đào": ["#ff8fb8", "#ffc3a0"],
    "Đại dương": ["#2fb8e6", "#4fe3c1"],
    "Rừng đêm": ["#4fbf7a", "#d6e36a"],
    "Hoàng hôn": ["#ff8a4c", "#ff6f9f"],
    "Claude": ["#d97757", "#f0c38e"]
  },
  "Mùa đông": {
    "Tuyết đầu mùa": ["#8fb8ff", "#e6f0ff", "snow"],
    "Hồ băng": ["#3aa8d8", "#b8f0ff", "snow"],
    "Bình minh lạnh": ["#7f9cf0", "#ffb3a7", "snow"],
    "Đêm Giáng sinh": ["#e0465c", "#2f9e68", "snow"],
    "Rừng thông": ["#3f8f8a", "#c9e4f2", "snow"],
    "Lò sưởi": ["#ff8b3d", "#b3364a", "snow"]
  },
  "Vũ trụ": {
    "Thiên hà": ["#7a4dff", "#ff5fa8", "stars"],
    "Tinh vân": ["#e0479e", "#2fc6d6", "stars"],
    "Không gian sâu": ["#3157d6", "#6a2fb8", "stars"],
    "Cực quang": ["#2fdc9c", "#8a5cff", "stars"],
    "Sao Hỏa": ["#e2603a", "#8c3b66", "stars"],
    "Nhật thực": ["#ffb13d", "#5a45b0", "stars"]
  },
  "Rừng tối": {
    "Rừng thẳm": ["#2f8a55", "#17564e", "fireflies"],
    "Đêm đom đóm": ["#b5d843", "#2a7a50", "fireflies"],
    "Sương sớm": ["#7fb0a0", "#56788a", "fireflies"],
    "Rêu phong": ["#93a63c", "#7a5a34", "petals"],
    "Nấm phát sáng": ["#2fd6c3", "#7340c8", "fireflies"],
    "Rừng mưa": ["#2f9e8f", "#35689e", "rain"]
  }
};
export const THEMES = Object.assign({}, ...Object.values(THEME_GROUPS));
export const RANGES = { dim: [0, 85], blur: [0, 30], glass: [0, 100], lightSize: [4, 40], lightSpeed: [0, 100], wallDark: [0, 255], wallBright: [0, 255] };
export const DEFAULTS = { on: true, mode: "dark", color1: "#7c8cff", color2: "#c58bff", effect: "stars", dim: 0, blur: 0, glass: 20, motion: true, light: true, lightSize: 15, lightSpeed: 90, wallId: 0, wallDark: 0, wallBright: 255 };

const CHOICES = { mode: ["dark", "light"], effect: Object.keys(EFFECTS) };
const MODES = {
  dark: { base: "#0a0b11", panel: "#17181f", tint: 0.14, ink: "#f1f1f5", red: "#ff7a6e", far: "#ffffff" },
  light: { base: "#ffffff", panel: "#ffffff", tint: 0.1, ink: "#0d0d0d", red: "#c8281e", far: "#000000" }
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (channels) => "#" + channels.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const mix = (a, b, share) => hex(rgb(a).map((v, i) => v * (1 - share) + rgb(b)[i] * share));
const luminance = (hex) => rgb(hex).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

function shade(color, toward, share) {
  const channels = rgb(color);
  const from = (Math.max(...channels) + Math.min(...channels)) / 2;
  const to = from + (rgb(toward)[0] - from) * share;
  const room = (light) => 127.5 - Math.abs(light - 127.5);
  const spread = room(from) ? room(to) / room(from) : 0;
  return hex(channels.map((v) => to + (v - from) * spread));
}

function readable(color, toward, ...backs) {
  let share = 0;
  while (share < 1 && backs.some((back) => contrast(shade(color, toward, share), back) < 4.6)) share += 0.04;
  return shade(color, toward, Math.min(share, 1));
}

export function cleanLook(raw = {}) {
  const look = { ...DEFAULTS };
  for (const [key, value] of Object.entries(raw)) {
    if (RANGES[key]) {
      if (Number.isFinite(value)) look[key] = Math.min(RANGES[key][1], Math.max(RANGES[key][0], value));
    } else if (CHOICES[key]) {
      if (CHOICES[key].includes(value)) look[key] = value;
    } else if (key.startsWith("color")) {
      if (/^#[0-9a-f]{6}$/i.test(value)) look[key] = value;
    } else if (typeof value === typeof DEFAULTS[key]) look[key] = value;
  }
  return look;
}

export function lookVars(look) {
  const { base: plainBase, panel: plain, tint, ink, red, far } = MODES[look.mode];
  const base = mix(plainBase, look.color1, tint / 2);
  const dim = look.dim / 100;
  const panel = mix(plain, look.color1, tint);
  const extreme = [look.color1, look.color2].sort((a, b) => contrast(b, base) - contrast(a, base))[0];
  const wall = look.wallId ? mix("#000000", "#ffffff", (look.mode === "dark" ? look.wallBright : look.wallDark) / 255) : mix(base, extreme, 0.65);
  const behind = (pane) => mix(mix(wall, base, dim), panel, pane);
  let clearest = 0.4;
  while (clearest < 1 && contrast(ink, behind(clearest)) < 6.5) clearest += 0.02;
  const pane = Math.min(1, clearest + (1 - clearest) * look.glass / 100);
  const worst = behind(pane);
  const surface = mix(ink, panel, 0.88);
  const accent = readable(look.color1, far, worst, panel, surface);
  const onAccent = ["#0d0e15", "#ffffff"].sort((a, b) => contrast(b, accent) - contrast(a, accent))[0];
  const ink2 = readable(mix(ink, panel, 0.35), ink, worst, panel, surface);
  return {
    worst,
    vars: {
      "--base": base, "--c1": look.color1, "--c2": look.color2,
      "--dim": `${look.dim}%`, "--glass": `${Math.round(pane * 1000) / 10}%`,
      "--paper": panel, "--ink": ink, "--ink-2": ink2, "--hint": ink2,
      "--line": mix(ink, panel, 0.6), "--divider": mix(ink, panel, 0.8), "--surface": surface, "--muted": mix(ink, panel, 0.55),
      "--blue": accent, "--blue-deep": mix(accent, ink, 0.2), "--on-blue": onAccent, "--on-blue-2": readable(mix(onAccent, accent, 0.2), onAccent, accent),
      "--red": readable(red, far, worst, panel, surface)
    }
  };
}

export const loadLook = () => {
  const still = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  return cleanLook({ motion: !still, ...loadLocal("look") });
};

export function paintLook(look) {
  const root = document.documentElement;
  const { vars } = lookVars(look);
  for (const [name, value] of Object.entries(vars)) look.on ? root.style.setProperty(name, value) : root.style.removeProperty(name);
  look.on ? root.dataset.look = look.mode : delete root.dataset.look;
  document.querySelector('meta[name="theme-color"]').content = look.on ? vars["--paper"] : "#FAFAF8";
  saveLocal("look-paint", look.on ? { mode: look.mode, css: root.style.cssText, bar: vars["--paper"] } : {});
}

export function saveLook(patch) {
  const look = cleanLook({ ...loadLook(), ...patch });
  saveLocal("look", look);
  dispatchEvent(new CustomEvent("look", { detail: look }));
  return look;
}

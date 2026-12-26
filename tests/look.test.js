import test from "node:test";
import assert from "node:assert/strict";
import { THEMES, EFFECTS, DEFAULTS, RANGES, cleanLook, lookVars, contrast } from "../js/look.js";

const TEXT = ["--ink", "--ink-2", "--hint", "--blue", "--red"];

test("chữ luôn đọc được với mọi theme, nền sáng tối, có hoặc không có ảnh", () => {
  const pairs = [...Object.values(THEMES), ["#000000", "#ffffff"], ["#ffffff", "#000000"], ["#ffff00", "#0000ff"], ["#ff0000", "#00ff00"]];
  for (const [color1, color2] of pairs) for (const mode of ["dark", "light"]) for (const [wallId, wallDark, wallBright] of [[0, 0, 255], [1, 0, 255], [1, 200, 250], [1, 0, 60]]) for (const dim of RANGES.dim) for (const glass of RANGES.glass) {
    const { vars, worst } = lookVars(cleanLook({ mode, color1, color2, wallId, wallDark, wallBright, dim, glass }));
    for (const name of TEXT) for (const back of [worst, vars["--paper"], vars["--surface"]]) assert.ok(contrast(vars[name], back) >= 4.5, `${name} ${mode} ${color1} wall${wallId} dim${dim} glass${glass}: ${contrast(vars[name], back).toFixed(2)}`);
    for (const name of ["--on-blue", "--on-blue-2"]) assert.ok(contrast(vars[name], vars["--blue"]) >= 4.5, `${name} ${mode} ${color1}`);
  }
});

test("mỗi bộ màu có mã màu và hiệu ứng hợp lệ, không trùng cặp", () => {
  const pairs = Object.values(THEMES);
  for (const [color1, color2, effect = "none"] of pairs) assert.deepEqual([cleanLook({ color1, color2, effect })].map((l) => [l.color1, l.color2, l.effect]), [[color1, color2, effect]]);
  assert.equal(new Set(pairs.map((p) => p.slice(0, 2).join())).size, pairs.length);
});

test("cài đặt hỏng thì về mặc định, số ngoài khoảng thì kẹp lại", () => {
  assert.deepEqual(cleanLook({ color1: "red;}", effect: "toString", mode: 3, dim: "9", on: "yes", lạ: 1 }), DEFAULTS);
  const look = cleanLook({ dim: 999, glass: 1, effect: "snow", color2: "#ABCDEF", on: false });
  assert.deepEqual([look.dim, look.glass, look.effect, look.color2, look.on], [85, 1, "snow", "#ABCDEF", false]);
  assert.ok(Object.keys(EFFECTS).includes(DEFAULTS.effect));
});

import test from "node:test";
import assert from "node:assert/strict";
import { wallGreys } from "../js/wall.js";

test("đo vùng tối nhất, sáng nhất của ảnh, tính cả vòng sáng phủ lên", () => {
  assert.deepEqual(wallGreys([0, 0, 0, 255, 255, 255, 255, 255]), { wallDark: 0, wallBright: 255 });
  const { wallDark, wallBright } = wallGreys([100, 100, 100, 255, 0, 255, 0, 255]);
  assert.ok(Math.abs(wallDark - 75) <= 1);
  assert.ok(wallBright >= 220 && wallBright < 235);
});

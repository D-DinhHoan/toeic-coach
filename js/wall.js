const RING = 0.25;
const MARGIN = 30;
const rand = (min, max) => min + Math.random() * (max - min);

function dot(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

const EFFECTS = {
  stars: {
    count: 200, tone: "#ffffff",
    make: () => ({ size: rand(0.4, 1.8), vx: -2, vy: 0, sway: 0 }),
    draw(ctx, p, x, y, time) {
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 1.2 + p.phase);
      dot(ctx, x, y, p.size);
    }
  },
  snow: {
    count: 150, tone: "#ffffff", light: true,
    make: () => ({ size: rand(1, 3.5), vx: rand(-8, 8), vy: rand(20, 65), sway: 18 }),
    draw(ctx, p, x, y) {
      ctx.globalAlpha = 0.75;
      dot(ctx, x, y, p.size);
    }
  },
  rain: {
    count: 220, tone: "#cfe0ff",
    make: () => ({ size: rand(10, 24), vx: -60, vy: rand(650, 1000), sway: 0 }),
    draw(ctx, p, x, y) {
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - p.size * p.vx / p.vy, y - p.size);
      ctx.stroke();
    }
  },
  fireflies: {
    count: 45,
    make: () => ({ size: rand(1.5, 3), vx: rand(-12, 12), vy: rand(-14, 6), sway: 24 }),
    draw(ctx, p, x, y, time) {
      const glow = 0.5 + 0.5 * Math.sin(time * 1.5 + p.phase);
      ctx.globalAlpha = 0.12 * glow;
      dot(ctx, x, y, p.size * 5);
      ctx.globalAlpha = 0.9 * glow;
      dot(ctx, x, y, p.size);
    }
  },
  petals: {
    count: 50, tone: "#ffb7cf", light: true,
    make: () => ({ size: rand(5, 10), vx: rand(8, 28), vy: rand(25, 60), sway: 35 }),
    draw(ctx, p, x, y, time) {
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.ellipse(x, y, p.size, p.size * 0.55 * Math.abs(Math.cos(time + p.phase)) + 1, time * 0.6 + p.phase, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

let look, calm, wall, stop;
let shown = 0;
let seeded = "";
let particles = [];
let frame = 0;
let last = 0;
let aim = 0;
let pointer;

function draw(now) {
  if (look.motion && now / 1000 - last < 0.012 && now / 1000 > last) {
    frame = requestAnimationFrame(draw);
    return;
  }
  const canvas = wall.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const ratio = Math.min(devicePixelRatio, 2);
  const w = Math.round(innerWidth * ratio);
  const h = Math.round(innerHeight * ratio);
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  const effect = !calm && EFFECTS[look.effect];
  if (!effect) return;
  if (seeded !== look.effect) {
    seeded = look.effect;
    particles = Array.from({ length: effect.count }, () => ({ x: Math.random(), y: Math.random(), phase: rand(0, Math.PI * 2), ...effect.make() }));
  }
  const time = look.motion ? now / 1000 : 0;
  const step = look.motion ? Math.min(Math.max(time - last, 0), 0.05) : 0;
  last = time;
  const width = innerWidth + MARGIN * 2;
  const height = innerHeight + MARGIN * 2;
  const count = effect.count * (Math.min(innerWidth, innerHeight) < 560 ? 0.4 : 1);
  ctx.fillStyle = ctx.strokeStyle = (look.mode === "dark" ? effect.tone : effect.light && look.color1) || document.documentElement.style.getPropertyValue("--blue");
  for (const p of particles.slice(0, count)) {
    p.x = (p.x + (p.vx + Math.sin(time + p.phase) * p.sway) * step / width + 1) % 1;
    p.y = (p.y + p.vy * step / height + 1) % 1;
    effect.draw(ctx, p, p.x * width - MARGIN, p.y * height - MARGIN, time);
  }
  if (look.motion) frame = requestAnimationFrame(draw);
}

function run() {
  cancelAnimationFrame(frame);
  if (!document.hidden) frame = requestAnimationFrame(draw);
  const video = wall.querySelector("video");
  if (!video) return;
  if (look.motion && !calm && !document.hidden) video.play().catch(() => {});
  else video.pause();
}

function follow(event) {
  if (event.pointerType === "touch" || calm || !(look.motion || look.light)) return;
  pointer = event;
  aim ||= requestAnimationFrame(() => {
    aim = 0;
    wall?.style.setProperty("--x", pointer.clientX / innerWidth);
    wall?.style.setProperty("--y", pointer.clientY / innerHeight);
  });
}

function build() {
  wall = document.createElement("div");
  wall.className = "wall";
  wall.setAttribute("aria-hidden", "true");
  wall.innerHTML = '<div class="wall-scene"><div class="wall-aurora"><i></i><i></i><i></i></div><div class="wall-media"></div></div><div class="wall-light"></div><div class="wall-dim"></div><canvas></canvas>';
  document.body.prepend(wall);
  stop = new AbortController();
  const { signal } = stop;
  addEventListener("pointermove", follow, { signal, passive: true });
  addEventListener("resize", run, { signal });
  document.addEventListener("visibilitychange", run, { signal });
}

function open(blob) {
  const node = document.createElement(blob.type.startsWith("video/") ? "video" : "img");
  if (node.tagName === "VIDEO") Object.assign(node, { muted: true, loop: true, playsInline: true, preload: "auto" });
  else node.alt = "";
  node.src = URL.createObjectURL(blob);
  return node;
}

function release(node) {
  if (!node) return;
  URL.revokeObjectURL(node.src);
  node.removeAttribute("src");
  node.load?.();
  node.remove();
}

function hide() {
  if (!wall) return;
  cancelAnimationFrame(frame);
  stop.abort();
  release(wall.querySelector(".wall-media").firstElementChild);
  wall.remove();
  wall = null;
  shown = 0;
}

async function hang() {
  const id = look.wallId;
  if (id === shown) return;
  shown = id;
  const blob = id ? await readWall() : null;
  if (id !== shown || !wall) return;
  const media = wall.querySelector(".wall-media");
  release(media.firstElementChild);
  if (!blob) return;
  media.append(open(blob));
  run();
}

export function showWall(next, { calm: quiet = false } = {}) {
  look = next;
  calm = quiet;
  if (!look.on) return hide();
  if (!wall) build();
  wall.classList.toggle("motion", look.motion && !calm);
  wall.classList.toggle("pictured", look.wallId > 0);
  wall.querySelector(".wall-light").hidden = !look.light || calm;
  wall.style.setProperty("--blur", `${look.blur}px`);
  wall.style.setProperty("--light-size", `${look.lightSize}vmax`);
  wall.style.setProperty("--light-lag", `${(100 - look.lightSpeed) * 5}ms`);
  hang();
  run();
}

function wallStore(mode, act) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("toeic-coach-wall", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("wall");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("wall", mode);
      const answer = act(tx.objectStore("wall"));
      tx.oncomplete = () => { db.close(); resolve(answer.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export function wallGreys(pixels) {
  const greys = [];
  for (let i = 0; i < pixels.length; i += 4) {
    const light = [0.2126, 0.7152, 0.0722].reduce((sum, weight, j) => {
      const v = pixels[i + j] / 255;
      return sum + weight * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    }, 0);
    greys.push(255 * (light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055));
  }
  const bright = Math.max(...greys);
  return { wallDark: Math.floor(Math.min(...greys) * (1 - RING)), wallBright: Math.min(255, Math.ceil(bright + (255 - bright) * RING)) };
}

async function measure(blob) {
  const node = open(blob);
  try {
    if (node.tagName === "VIDEO") {
      await new Promise((resolve, reject) => {
        node.onloadeddata = resolve;
        node.onerror = reject;
        setTimeout(reject, 15000);
      });
      if (!node.videoWidth) throw new Error();
      return { wallDark: 0, wallBright: 255 };
    }
    await node.decode();
    const ctx = Object.assign(document.createElement("canvas"), { width: 24, height: 24 }).getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(node, 0, 0, 24, 24);
    return wallGreys(ctx.getImageData(0, 0, 24, 24).data);
  } catch {
    throw new Error("Máy không mở được file này. Thử ảnh hoặc video khác.");
  } finally {
    release(node);
  }
}

export async function storeWall(blob) {
  if (!/^(image|video)\//.test(blob.type)) throw new Error("Chỉ nhận ảnh hoặc video.");
  const greys = await measure(blob);
  await wallStore("readwrite", (store) => store.put(blob, "current"));
  return { wallId: Date.now(), ...greys };
}

export const readWall = () => wallStore("readonly", (store) => store.get("current")).then((blob) => blob ?? null, () => null);

export async function dropWall() {
  await wallStore("readwrite", (store) => store.delete("current")).catch(() => {});
  return { wallId: 0, wallDark: 0, wallBright: 255 };
}

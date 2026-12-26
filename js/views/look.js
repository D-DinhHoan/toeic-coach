import { loadLook, saveLook, lookVars, DEFAULTS, THEMES, THEME_GROUPS, EFFECTS, RANGES } from "../look.js";
import { storeWall, readWall, dropWall } from "../wall.js";

const UNREADABLE = "Máy không mở được file này. Bạn thử JPG, PNG, WebP, GIF, MP4 hoặc WebM nha.";
const FULL = "Máy sắp hết chỗ nên chưa lưu được. Bạn xóa bớt file trên máy hoặc chọn ảnh nhẹ hơn nha.";
const UNSAVED = "Chưa lưu được. Bạn tải lại trang rồi thử lại nha.";
const UNITS = { dim: "%", blur: "px", glass: "%", lightSize: "%", lightSpeed: "%" };
const HINTS = {
  none: `<circle cx="48" cy="24" r="13"/><path d="M39 33l18-18"/>`,
  stars: `<path d="M28 12v16M20 20h16M66 22v12M60 28h12M48 9v.01M80 12v.01M44 38v.01M86 36v.01M12 36v.01"/>`,
  snow: `<path d="M30 9v16M23 13l14 8M37 13l-14 8M64 19v20M55.5 24l17 10M72.5 24l-17 10M48 12v.01M82 12v.01M14 34v.01M42 38v.01"/>`,
  rain: `<path d="M20 7l-4 12M38 13l-4 12M56 6l-4 12M74 14l-4 12M28 28l-4 12M48 30l-4 12M66 32l-4 12M86 29l-4 12"/>`,
  fireflies: `<path d="M10 36q8-14 20-6M50 40q4-14 16-8M42 10q10-4 16 4" stroke-dasharray="1 5"/><circle cx="34" cy="28" r="3"/><circle cx="70" cy="30" r="3"/><circle cx="62" cy="16" r="3"/>`,
  petals: `<path d="M20 10c9-2 15 4 13 13-9 2-15-4-13-13zM56 20c4-8 12-9 18-3-4 8-12 9-18 3zM38 34c7-4 14-1 15 6-7 4-14 1-15-6z"/>`
};

const check = `<svg class="look-check" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const picture = `<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="1"/><path d="M4 16.5l4.5-4.5 4 4 2.5-2.5 5 5M15 9v.01"/></svg>`;

const slider = (key, label, hint) => `
  <div class="look-range">
    <label for="look-${key}">${label}</label>
    <output class="mono" for="look-${key}" aria-live="off"></output>
    <input type="range" id="look-${key}" name="${key}" min="${RANGES[key][0]}" max="${RANGES[key][1]}" aria-describedby="look-${key}-hint">
    <p id="look-${key}-hint">${hint}</p>
  </div>`;

const toggle = (key, label, hint) => `
  <label class="look-switch">
    <span><b>${label}</b><small id="look-${key}-hint">${hint}</small></span>
    <input type="checkbox" role="switch" name="${key}" aria-label="${label}" aria-describedby="look-${key}-hint">
  </label>`;

const color = (key, label) => `
  <label class="look-color"><input type="color" name="${key}"><span>${label}</span><output class="mono" aria-live="off"></output></label>`;

const view = () => `
  <div class="look-page">
    <header class="look-head">
      <div>
        <h1>Giao diện</h1>
        <p>Bạn chỉnh tới đâu, cả app đổi theo tới đó. Mọi lựa chọn chỉ lưu trên máy này.</p>
      </div>
      ${toggle("on", "Dùng giao diện riêng", "Tắt đi là app về lại nền giấy trắng như cũ.")}
    </header>
    <fieldset class="look-body" aria-label="Tùy chỉnh giao diện">
      <div class="look-cols">
        <div class="look-main">
          <section aria-labelledby="look-colors-title">
            <div class="section-head">
              <h2 id="look-colors-title">Màu</h2>
              <div class="look-mode" role="radiogroup" aria-label="Nền tối hay sáng">
                <label><input type="radio" name="mode" value="dark"><span>Nền tối</span></label>
                <label><input type="radio" name="mode" value="light"><span>Nền sáng</span></label>
              </div>
            </div>
            <div role="radiogroup" aria-label="Bộ màu có sẵn">
              ${Object.entries(THEME_GROUPS).map(([group, themes]) => `
                <h3>${group}</h3>
                <div class="look-themes">${Object.entries(themes).map(([name, [a, b]]) => `
                  <label class="look-theme"><input type="radio" name="theme" value="${name}"><span class="look-name">${name}</span><span class="look-sky" style="--a:${a};--b:${b}">${check}</span></label>`).join("")}</div>`).join("")}
              <p>Mùa đông, Vũ trụ và Rừng tối đi kèm hiệu ứng hợp cảnh. Bạn đổi hiệu ứng khác ở bên dưới được nha.</p>
            </div>
            <h3>Hoặc tự chọn hai màu</h3>
            <div class="look-colors">${color("color1", "Màu chính")}${color("color2", "Màu phụ")}</div>
          </section>
          <section aria-labelledby="look-wall-title">
            <div class="section-head"><h2 id="look-wall-title">Ảnh hoặc video nền</h2></div>
            <div class="look-drop">
              <div class="look-thumb"></div>
              <div class="look-pick">
                <input type="file" id="look-file" class="sr-only" accept="image/*,video/*" aria-describedby="look-file-hint">
                <label class="secondary" for="look-file">Chọn ảnh hoặc video${picture}</label>
                <button type="button" class="secondary" data-look="drop">Bỏ hình nền</button>
                <p class="look-drag">Hoặc kéo file từ máy rồi thả vào đây.</p>
              </div>
            </div>
            <p class="look-status" role="status"></p>
            <p id="look-file-hint">File của bạn chỉ nằm trên máy này, app không gửi đi đâu cả.</p>
          </section>
          <section aria-labelledby="look-effects-title">
            <div class="section-head"><h2 id="look-effects-title">Hiệu ứng</h2></div>
            <div class="look-effects" role="radiogroup" aria-labelledby="look-effects-title">
              ${Object.entries(EFFECTS).map(([key, name]) => `
                <label><input type="radio" name="effect" value="${key}"><svg aria-hidden="true" viewBox="0 0 96 48">${HINTS[key]}</svg><span>${name}</span></label>`).join("")}
            </div>
          </section>
        </div>
        <section class="look-side" aria-labelledby="look-fine-title">
          <div class="section-head"><h2 id="look-fine-title">Tinh chỉnh</h2></div>
          ${slider("dim", "Phủ mờ nền", "Kéo lên nếu nền làm bạn rối mắt.")}
          ${slider("blur", "Làm nhòe ảnh", "Chỉ dùng được khi bạn đã chọn ảnh hoặc video.")}
          ${slider("glass", "Độ đặc của khung", "App tự giữ cho chữ luôn dễ đọc, nên khung không bao giờ trong quá.")}
          <div class="look-mouse">
            ${toggle("light", "Ánh sáng theo chuột", "Một vòng sáng đi theo con trỏ.")}
            ${slider("lightSize", "Cỡ vòng sáng", "Tính theo cạnh dài của màn hình.")}
            ${slider("lightSpeed", "Tốc độ bám", "Càng cao, vòng sáng càng sát con trỏ.")}
          </div>
          ${toggle("motion", "Chuyển động", "Tắt đi thì nền đứng yên, máy cũng đỡ tốn pin.")}
          <button type="button" class="secondary" data-look="reset">Về mặc định</button>
          <p>Ảnh hoặc video bạn đã chọn vẫn được giữ lại.</p>
        </section>
      </div>
    </fieldset>
  </div>`;

export function mountLook(root) {
  let look = loadLook();
  let url = "";
  let busy = false;
  let gone = false;
  root.innerHTML = view();
  const $ = (selector) => root.querySelector(selector);
  const [page, body, drop, thumb, status, file, clear] = [".look-page", ".look-body", ".look-drop", ".look-thumb", ".look-status", "#look-file", '[data-look="drop"]'].map($);
  const inputs = page.querySelectorAll("[name]");

  const say = (text) => { status.textContent = text; };
  const explain = (error, other) => say(error?.name === "QuotaExceededError" ? FULL : other);

  function sync() {
    body.disabled = !look.on;
    page.style.setProperty("--sky", lookVars(look).vars["--base"]);
    for (const input of inputs) {
      const value = look[input.name];
      if (input.type === "checkbox") input.checked = value;
      else if (input.name === "theme") input.checked = String(THEMES[input.value].slice(0, 2)) === String([look.color1, look.color2]);
      else if (input.type === "radio") input.checked = input.value === value;
      else {
        const text = input.type === "range" ? `${value}${UNITS[input.name]}` : value;
        input.value = value;
        input.parentElement.querySelector("output").textContent = text;
        if (input.type === "range") {
          input.style.setProperty("--p", (value - input.min) / (input.max - input.min));
          input.setAttribute("aria-valuetext", text);
        }
      }
    }
    $("#look-blur").disabled = !look.wallId;
    $("#look-lightSize").disabled = $("#look-lightSpeed").disabled = !look.light;
    clear.hidden = thumb.hidden = !look.wallId;
  }

  function apply(patch) {
    look = saveLook(patch);
    sync();
  }

  function showThumb(blob) {
    URL.revokeObjectURL(url);
    url = blob && !gone ? URL.createObjectURL(blob) : "";
    thumb.replaceChildren();
    if (!url) return;
    const video = blob.type.startsWith("video/");
    const media = document.createElement(video ? "video" : "img");
    if (video) Object.assign(media, { muted: true, playsInline: true, preload: "auto", ariaLabel: "Video nền đang dùng" });
    else media.alt = "Ảnh nền đang dùng";
    media.src = url;
    thumb.append(media);
  }

  async function keep(blob) {
    if (!blob || busy) return;
    busy = true;
    say("Đang lưu…");
    try {
      apply(await storeWall(blob));
      showThumb(blob);
      say("Đổi nền xong rồi nha.");
    } catch (error) {
      explain(error, UNREADABLE);
    }
    busy = false;
  }

  const onInput = ({ target }) => {
    if (target === file) {
      keep(file.files[0]);
      file.value = "";
      return;
    }
    const { name, type, value, checked } = target;
    try {
      if (name === "theme") {
        const [color1, color2, effect = look.effect] = THEMES[value];
        apply({ color1, color2, effect });
      }
      else apply({ [name]: type === "checkbox" ? checked : type === "range" ? Number(value) : value });
    } catch (error) {
      explain(error, UNSAVED);
    }
  };

  const onClick = async (event) => {
    const action = event.target.closest("[data-look]")?.dataset.look;
    if (!action || busy) return;
    try {
      if (action === "reset") {
        const { wallId, wallDark, wallBright } = look;
        apply({ ...DEFAULTS, motion: !matchMedia("(prefers-reduced-motion: reduce)").matches, wallId, wallDark, wallBright });
        say("Đã về mặc định.");
      }
      if (action === "drop") {
        busy = true;
        apply(await dropWall());
        showThumb(null);
        say("Đã bỏ hình nền.");
        file.focus({ preventScroll: true });
      }
    } catch (error) {
      explain(error, UNSAVED);
    }
    busy = false;
  };

  const onDrag = (event) => {
    if (!event.dataTransfer?.types.includes("Files") || (event.type === "dragleave" && event.relatedTarget)) return;
    event.preventDefault();
    const open = look.on && !busy && drop.contains(event.target);
    drop.classList.toggle("is-over", open && event.type === "dragover");
    if (event.type === "dragover") event.dataTransfer.dropEffect = open ? "copy" : "none";
    else if (event.type === "drop" && open) keep(event.dataTransfer.files[0]);
  };

  const drags = ["dragover", "dragleave", "drop"];
  root.addEventListener("input", onInput);
  root.addEventListener("click", onClick);
  drags.forEach((type) => window.addEventListener(type, onDrag));
  sync();
  if (look.wallId) {
    readWall().then((blob) => {
      if (gone || url || busy || !look.wallId) return;
      if (blob) showThumb(blob);
      else say("Không thấy ảnh nền đã lưu. Bạn chọn lại ảnh nha.");
    });
  }

  return () => {
    gone = true;
    URL.revokeObjectURL(url);
    root.removeEventListener("input", onInput);
    root.removeEventListener("click", onClick);
    drags.forEach((type) => window.removeEventListener(type, onDrag));
  };
}

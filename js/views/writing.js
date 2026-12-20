import { buildSet } from "../practice.js";
import { countWords } from "../grader.js";
import { escapeHtml, rich } from "./reading.js";

const KIND_VI = { sentence: "Viết câu", email: "Trả lời e-mail", opinion: "Nêu ý kiến" };
const paragraphs = (text) => text.split("\n\n").map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("");
const countLine = (item, text) => {
  const n = countWords(text);
  return item.kind === "sentence" ? `${n} từ` : `${n}/${item.minWords} từ${n >= item.minWords ? " · đủ" : ""}`;
};

export const WRITING = {
  part: "writing",
  title: "Viết",
  unit: "bài",
  again: "Viết 3 bài nữa",
  back: "#/reading",
  empty: "Chưa tải được đề viết. Mở lại app khi có mạng nha.",
  inputLang: "en",
  pick: (items, attempts) => [
    ...buildSet(items.filter((i) => i.kind === "sentence"), attempts, 2),
    ...buildSet(items.filter((i) => i.kind !== "sentence"), attempts, 1)
  ],
  stage(item, entry, index) {
    const task = item.kind === "sentence"
      ? `<p class="write-words" lang="en">${item.words.map((w) => `<b>${escapeHtml(w)}</b>`).join('<span aria-hidden="true"> / </span>')}</p>
         <p class="write-situation">${escapeHtml(item.situation_vi)}</p>`
      : `${item.source ? `<section class="doc write-source"><p class="doc-label mono">E-mail</p><div lang="en">${paragraphs(item.source)}</div></section>` : ""}
         <p class="${item.kind === "opinion" ? "sentence" : "write-prompt"}" lang="en">${escapeHtml(item.prompt)}</p>`;
    return `
      <section class="review-stage write-stage" aria-labelledby="write-title">
        <h1 id="write-title" class="sr-only">Viết, bài ${index + 1}: ${KIND_VI[item.kind]}</h1>
        ${task}
        <p class="write-task">${escapeHtml(item.task_vi)}</p>
        <p class="readout mono">${escapeHtml(item.id)} · ${KIND_VI[item.kind]} · ${escapeHtml(item.level)}${item.kind === "sentence" ? "" : ` · tối thiểu ${item.minWords} từ`}</p>
      </section>`;
  },
  input(item) {
    return `
      <label class="field-label mono" for="tr-input">Bài viết của bạn</label>
      <textarea id="tr-input" class="tr-input${item.kind === "sentence" ? "" : " is-long"}" rows="${item.kind === "sentence" ? 3 : 9}" lang="en" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Write in English…"></textarea>
      <p class="mono word-count" aria-live="polite">${countLine(item, "")}</p>
      <p class="answer-hint">${item.kind === "sentence" ? "Một câu là đủ, miễn đúng ngữ pháp và dùng cả hai từ." : "Viết đủ ý đề yêu cầu trước, rồi mới lo câu hay. Không cần giống bài mẫu."}</p>`;
  },
  count: countLine,
  compare(item, entry) {
    return `
      <div class="tr-compare">
        <p class="mono">Bạn viết</p>
        <p class="tr-mine" lang="en">${escapeHtml(entry.attempt.answerText)}</p>
        <p class="mono">Bài mẫu</p>
        <div class="write-sample" lang="en">${paragraphs(item.sample_en)}</div>
      </div>
      <p class="explain">${rich(item.note_vi)}</p>`;
  },
  reference(item) {
    return `
      <div class="tr-compare">
        <p class="mono">Bài mẫu</p>
        <div class="write-sample" lang="en">${paragraphs(item.sample_en)}</div>
      </div>
      <p class="explain">${rich(item.note_vi)}</p>`;
  },
  heading: (item) => (item.kind === "sentence" ? `${KIND_VI.sentence}: ${item.words.join(" / ")}` : `${KIND_VI[item.kind]}: ${item.prompt}`),
  verdicts: {
    dung: ["Đạt", "Làm đúng đề, chỉ còn lỗi nhỏ."],
    gan_dung: ["Gần đạt", "Đúng đề nhưng còn lỗi làm người đọc khựng lại."],
    sai: ["Chưa đạt", "Lạc đề, thiếu yêu cầu chính hoặc khó hiểu."]
  },
  scores: [["vocab", "Từ vựng"], ["grammar", "Ngữ pháp"], ["context", "Đúng đề"]],
  errorHead: (e) => (e.span
    ? `<span class="err-span" lang="en"><s>${escapeHtml(e.span)}</s> → ${escapeHtml(e.fix)}</span>`
    : `<span class="err-span" lang="en">${escapeHtml(e.fix)}</span>`),
  errorLine: () => "",
  aiNote: "AI chạy trên laptop nên đôi khi vẫn chấm lệch. Đối chiếu thêm với bài mẫu ở trên."
};

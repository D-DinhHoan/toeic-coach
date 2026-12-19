const SOON = {
  review: {
    title: "Ôn thẻ",
    body: "Lật thẻ, bấm Nhớ hay Quên. Từ nào nhớ thì nét đậm lên, quên thì về lại nét mảnh. Chạy được cả khi không có mạng.",
    items: [["200 thẻ từ vựng công sở", "T6"], ["20 cấu trúc câu hay nhầm", "T6"], ["Màn ôn thẻ", "T7"]]
  },
  reading: {
    title: "Reading",
    body: "Part 5, 6, 7 chấm tự động, có giải thích tiếng Việt. Dịch câu thì có AI trên laptop chấm.",
    items: [["Part 5 · 60 câu", "T8"], ["Part 6 · 8 đoạn, Part 7 · 12 bài", "T9"], ["Dịch câu · 80 câu", "T10"]]
  },
  listening: {
    title: "Listening",
    body: "Nghe Part 2, 3, 4 bằng giọng đọc của máy, chọn được giọng Mỹ, Anh, Úc và tốc độ.",
    items: [["Part 2 · 40 câu", "T12"], ["Part 3 · 10 hội thoại", "T12"], ["Part 4 · 8 bài nói", "T12"]]
  },
  progress: {
    title: "Tiến độ",
    body: "Ba cột điểm theo tuần, Part nào yếu, lỗi nào hay mắc, và nút xuất báo cáo để Claude soạn bài tiếp.",
    items: [["Dashboard ba cột điểm", "T15"], ["Xuất báo cáo Markdown", "T15"]]
  }
};

export function renderSoon(route) {
  const page = SOON[route];
  return `
    <section class="soon" aria-labelledby="soon-title">
      <h1 id="soon-title" class="word" style="--w:120;--len:${page.title.length};--wd:100">${page.title}</h1>
      <p>${page.body}</p>
      <ul>${page.items.map(([name, step]) => `<li><span>${name}</span><span class="mono">Sắp có · bước ${step.slice(1)}</span></li>`).join("")}</ul>
    </section>`;
}

export const SOON_ROUTES = Object.keys(SOON);

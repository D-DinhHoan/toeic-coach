const SOON = {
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

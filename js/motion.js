const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const easing = "cubic-bezier(.16, 1, .3, 1)";
let lastFill = 0;

export function slide(nodes, { x = 0, y = 0 }) {
  if (still()) return;
  [...nodes].forEach((node, i) => node.animate([{ offset: 0, opacity: 0, translate: `${x}px ${y}px` }], { duration: 260, delay: Math.min(i, 5) * 20, easing, fill: "backwards" }));
}

export function nextQuestion(root, parts = ".review-stage > *, .review-answer > *, .passage > *, .quiz-panel > *, .soon > *") {
  slide(root.querySelectorAll(parts), { x: 28 });
  const track = root.querySelector(".review-progress .track");
  const fill = track ? Number(track.style.getPropertyValue("--p")) : 0;
  if (fill > lastFill && !still()) track.firstElementChild.animate([{ offset: 0, transform: `scaleX(${lastFill / fill})` }], { duration: 400, easing });
  lastFill = fill;
}

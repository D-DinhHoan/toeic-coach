import { LESSONS, tagIndex, weakestTag } from "./quick.js";

const seedOf = (text) => [...text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 11);

function candidates({ deck, cards, attempts, content, today, tips, tagNames }) {
  const out = [];
  const nearly = deck.filter((e) => e.kind !== "grammar" && cards[e.id]?.box === 2 && cards[e.id].due <= today);
  if (nearly.length) {
    out.push((pick) => {
      const e = pick(nearly);
      return { kind: "nearly", text: `'${e.front}' chỉ còn một lần nhớ đúng nữa là lên hộp 3, tính là thuộc hẳn. Hôm nay nó đến hạn rồi. Để nó tụt về 0 à?`, href: `#/review/${e.id}` };
    });
  }
  const weak = weakestTag(attempts, tagIndex(content));
  if (weak && LESSONS[weak.part]) {
    const name = tagNames[weak.tag] || weak.tag;
    out.push(() => ({ kind: "weak", text: `Bạn đang sai ${weak.wrong}/${weak.total} câu dạng ${name}. Sai cùng một chỗ, hay sai mỗi lần một kiểu? Làm một bài là biết.`, href: `#/${LESSONS[weak.part].section}/${weak.part}/${weak.tag}` }));
  }
  const tricky = deck.filter((e) => e.common_vi);
  const shaky = tricky.filter((e) => cards[e.id] && cards[e.id].box <= 1);
  const fresh = tricky.filter((e) => !cards[e.id]);
  const pool = shaky.length ? shaky : fresh;
  if (pool.length) {
    out.push((pick) => {
      const e = pick(pool);
      return { kind: "polysemy", text: `Trong công sở, '${e.front}' không phải '${e.common_vi}'. Vậy là gì?`, href: `#/review/${e.id}` };
    });
  }
  if (tips.length) {
    out.push((pick) => {
      const tip = pick(tips);
      return { kind: "tip", text: tip.q, answer: tip.a, href: "#/quick" };
    });
  }
  return out;
}

export function pickHook({ deck, cards, attempts, content, today, tips = [], tagNames = {} }) {
  const list = candidates({ deck, cards, attempts, content, today, tips, tagNames });
  if (!list.length) return null;
  const seed = seedOf(today);
  return list[seed % list.length]((items) => items[Math.floor(seed / list.length) % items.length]);
}

export function shuffle(list, rng = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const needsChoice = (entry) => entry.kind === "vocab" && Boolean(entry.common_vi);

export function buildChoices(entry, deck, rng = Math.random) {
  const others = deck.filter((e) => e.kind === "vocab" && e.id !== entry.id && e.office_vi !== entry.office_vi && e.office_vi !== entry.common_vi);
  const samePos = others.filter((e) => e.pos === entry.pos);
  const decoys = shuffle(samePos.length >= 2 ? samePos : others, rng).slice(0, 2).map((e) => ({ text: e.office_vi, kind: "wrong" }));
  return shuffle([{ text: entry.office_vi, kind: "right" }, { text: entry.common_vi, kind: "trap" }, ...decoys], rng);
}

export function summarize(results, cards, today) {
  const remembered = results.filter((r) => r.correct).length;
  const tomorrow = Object.values(cards).filter((card) => card.due <= addOneDay(today)).length;
  return { total: results.length, remembered, forgotten: results.length - remembered, tomorrow };
}

function addOneDay(iso) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

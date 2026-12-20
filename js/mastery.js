export const BOX_WEIGHTS = [200, 340, 480, 620, 760, 900];
export const NEW_WEIGHT = 150;
export const MAX_BOX = BOX_WEIGHTS.length - 1;

export function weightForBox(box) {
  return box == null ? NEW_WEIGHT : BOX_WEIGHTS[Math.max(0, Math.min(MAX_BOX, box))];
}

export function progressForBox(box) {
  return (weightForBox(box) - NEW_WEIGHT) / (BOX_WEIGHTS[MAX_BOX] - NEW_WEIGHT);
}

export function widthForWord(word) {
  return Math.max(25, Math.min(125, 155 - word.length * 11));
}
export function weightForRate(correct, answered) {
  return answered ? weightForBox(Math.floor((correct / answered) * MAX_BOX)) : NEW_WEIGHT;
}

export function daysUntil(dateIso, today) {
  return Math.max(0, Math.ceil((Date.parse(dateIso) - Date.parse(today)) / 86400000));
}

// Pure scoring rules for the Class 1 "আমাদের পরিবেশ" assessment.
export const clamp = (v: number, max: number) =>
  Math.max(0, Math.min(max, Math.round(v * 1000) / 1000));

/** Item 1: each correct classification = 0.5 (max 5). */
export function scoreSort(placed: Record<string, string>, answer: Record<string, string>) {
  const correct = Object.keys(answer).filter((k) => placed[k] === answer[k]).length;
  return clamp(correct * 0.5, 5);
}

/** Items 2 & 8: each correct match = 1 (max 5). */
export function scoreMatch(pairs: Record<string, string>, answer: Record<string, string>) {
  const correct = Object.keys(answer).filter((k) => pairs[k] === answer[k]).length;
  return clamp(correct, 5);
}

/** Items 5 & 7: each correct = 1. */
export function scoreChoices(chosen: (string | undefined)[], answer: string[]) {
  return clamp(answer.filter((a, i) => chosen[i] === a).length, 5);
}

/** Item 6: blanks; each entry may accept several answers. */
export function scoreFill(chosen: (string | undefined)[], accepted: string[][]) {
  return clamp(accepted.filter((acc, i) => !!chosen[i] && acc.includes(chosen[i]!)).length, 5);
}

/** Item 9: each correct selected sentence = 0.625, at most 4 counted, max 2.5 per question. */
export function scoreSentences(selected: string[], correct: string[]) {
  const counted = selected.slice(0, 4);
  return clamp(counted.filter((s) => correct.includes(s)).length * 0.625, 2.5);
}

/** Item 3: each found element = 1, max 5. */
export function scoreExplore(found: string[]) {
  return clamp(new Set(found).size, 5);
}

/** Two-column sort with 6 cards for 5 marks: each correct ≈ 0.833, rounded to nearest 0.5. */
export function scoreBins(placed: Record<string, string>, answer: Record<string, string>, max = 5) {
  const keys = Object.keys(answer);
  const correct = keys.filter((k) => placed[k] === answer[k]).length;
  return clamp(Math.round((correct / keys.length) * max * 2) / 2, max);
}

/** Flowchart: count chosen steps that are correct and in the right relative order; ≥min → full marks, else proportional (suggestion for teacher). */
export function scoreFlow(chosen: string[], correct: string[], min: number, max = 5) {
  let idx = -1,
    n = 0;
  for (const c of chosen) {
    const i = correct.indexOf(c);
    if (i > idx) {
      n++;
      idx = i;
    }
  }
  return n >= min ? max : clamp(Math.round((n / min) * max * 2) / 2, max);
}

/** Pick-the-sentences: each correct pick (up to `need`) worth perCorrect. */
export function scorePicks(picked: { ok: boolean }[], need: number, perCorrect: number) {
  return clamp(picked.slice(0, need).filter((p) => p.ok).length * perCorrect, need * perCorrect);
}

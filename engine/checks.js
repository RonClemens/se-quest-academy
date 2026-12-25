// Scoring for knowledge checks and rate-items exercises.
export function scoreCheck(questions, answers, passMark = 0.8) {
  let correct = 0;
  questions.forEach((q, i) => {
    const a = new Set(answers[i] ?? []);
    const want = new Set(q.answer);
    if (a.size === want.size && [...want].every(x => a.has(x))) correct++;
  });
  const score = questions.length ? correct / questions.length : 0;
  return { correct, total: questions.length, score, pass: score >= passMark };
}

/** ratings: { [itemId]: { [criterionId]: option } } */
export function scoreRate(exercise, ratings) {
  let right = 0, total = 0;
  const detail = {};
  for (const item of exercise.items ?? []) {
    detail[item.id] = {};
    for (const c of exercise.criteria ?? []) {
      total++;
      const ok = ratings?.[item.id]?.[c.id] === item.expert[c.id];
      detail[item.id][c.id] = ok;
      if (ok) right++;
    }
  }
  return { right, total, score: total ? right / total : 0, detail };
}

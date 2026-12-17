import { count, entryLabel, kg, parseSet, setCount, type Draft, type SetInput } from './model.ts';

function target(set: SetInput) {
  const entry = parseSet(set);
  if (entry && !entry.reps) return entryLabel(entry);
  const weight = set.weight.trim().replace(',', '.');
  const reps = set.reps.trim();
  return [
    /^\d{1,4}(\.\d{0,3})?$/.test(weight) && +weight ? kg(+weight) : '',
    /^\d{1,4}$/.test(reps) && +reps ? count(+reps, 'rep') : '',
  ].filter(Boolean).join(' × ');
}

// Only send the next set to iOS. Never include the journal, notes or past workouts.
export function workoutActivity(draft: Draft) {
  const { start, restUntil, movements } = draft;
  for (const { name, sets } of movements) {
    const index = sets.findIndex(set => !set.done);
    if (index < 0) continue;
    const next = sets[index];
    let detail = target(next);
    if (!detail && index > 0 && !next.reps && !next.seconds && !next.metres) {
      detail = `Last: ${target(sets[index - 1])}`;
    }
    return { start, restUntil, title: name, subtitle: `Set ${index + 1} of ${sets.length}`, detail };
  }
  const total = movements.reduce((sum, item) => sum + item.sets.length, 0);
  return {
    start, restUntil, title: draft.name.trim() || 'Free workout',
    subtitle: total ? 'All sets complete' : 'Add an exercise',
    detail: total ? setCount(total) : '',
  };
}

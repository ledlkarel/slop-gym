import type { SQLiteDatabase } from 'expo-sqlite';
import { matchExercises, type HevyData } from './hevy.ts';

type WorkoutKey = { name: string; start: number; end: number };
type MeasurementKey = { metric: string; start: number; value: number };
const workoutKey = (w: WorkoutKey) => JSON.stringify([w.name, w.start, w.end]);
const measurementKey = (m: MeasurementKey) => JSON.stringify([m.metric, m.start, m.value]);

export function previewHevy(db: SQLiteDatabase, data: HevyData, includeWarmups = false) {
  const logged = new Set(data.workouts.length
    ? db.getAllSync<WorkoutKey>('SELECT name, start, end FROM workouts').map(workoutKey) : []);
  const measured = new Set(data.measurements.length
    ? db.getAllSync<MeasurementKey>('SELECT metric, start, value FROM measurements').map(measurementKey) : []);
  const existing = db.getAllSync<{ name: string }>('SELECT name FROM exercises ORDER BY name').map(e => e.name);
  const names = new Set<string>();
  const workouts = [];
  let sets = 0;
  let duplicates = 0;
  for (const workout of data.workouts) {
    const entries = workout.sets.filter(s => includeWarmups || !s.warmup);
    if (!entries.length) continue;
    if (logged.has(workoutKey(workout))) { duplicates++; continue; }
    workouts.push({ ...workout, sets: entries });
    sets += entries.length;
    for (const entry of entries) names.add(entry.exercise);
  }
  const measurements = data.measurements.filter(m => {
    const key = measurementKey(m);
    if (measured.has(key)) { duplicates++; return false; }
    measured.add(key);
    return true;
  });
  const matches = matchExercises([...names], existing);
  return { workouts, sets, measurements, matches, existing, duplicates };
}

export type HevyPreview = ReturnType<typeof previewHevy>;

export function saveHevy(db: SQLiteDatabase, preview: HevyPreview) {
  db.withTransactionSync(() => {
    // Recheck the preview inside the transaction, including on a second tap.
    const logged = new Set(db.getAllSync<WorkoutKey>('SELECT name, start, end FROM workouts').map(workoutKey));
    const measured = new Set(db.getAllSync<MeasurementKey>('SELECT metric, start, value FROM measurements').map(measurementKey));
    if (preview.workouts.some(w => logged.has(workoutKey(w))) ||
        preview.measurements.some(m => measured.has(measurementKey(m)))) {
      throw new Error('History changed since the preview.');
    }
    const existing = new Set(preview.existing);
    for (const name of new Set(preview.matches.values())) {
      if (!existing.has(name)) db.runSync("INSERT INTO exercises (name, muscle) VALUES (?, 'Other')", name);
    }
    for (const workout of preview.workouts) {
      const { lastInsertRowId } = db.runSync('INSERT INTO workouts (name, start, end, note) VALUES (?, ?, ?, ?)',
        workout.name, workout.start, workout.end, workout.note);
      // One SQLite call per group of sets instead of one per row of a large CSV.
      const rows = workout.sets.map(s => [preview.matches.get(s.exercise), s.weight, s.reps, s.seconds ?? 0, s.metres ?? 0]);
      db.runSync(`INSERT INTO sets (workout, exercise, weight, reps, seconds, metres)
        SELECT ?, json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'),
          json_extract(value, '$[3]'), json_extract(value, '$[4]')
        FROM json_each(?) ORDER BY key`, lastInsertRowId, JSON.stringify(rows));
    }
    if (preview.measurements.length) {
      db.runSync(`INSERT INTO measurements (metric, start, value)
        SELECT json_extract(value, '$.metric'), json_extract(value, '$.start'), json_extract(value, '$.value')
        FROM json_each(?)`, JSON.stringify(preview.measurements));
    }
  });
}

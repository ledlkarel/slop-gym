import type { SQLiteDatabase } from 'expo-sqlite';
import { catalog, starterPlans } from './catalog.ts';
import { completed, markRecords, movement } from './model.ts';
import type { Draft, Entry, Exercise, Measurement, Metric, Plan, Point, Workout } from './model.ts';
import { translateV1 } from './migration.ts';

export async function initialize(db: SQLiteDatabase) {
  db.execSync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  const version = db.getFirstSync<{ user_version: number }>('PRAGMA user_version')!.user_version;
  if (version >= 5) return;

  db.withTransactionSync(() => {
    if (version === 0) createJournal(db);
    if (version === 1) translateV1(db);
    if (version < 2) db.execSync(`
      CREATE TABLE measurements (
        id INTEGER PRIMARY KEY, metric TEXT NOT NULL, start INTEGER NOT NULL,
        value REAL NOT NULL CHECK (value > 0)
      );
    `);
    if (version < 3) db.execSync(`
      CREATE TABLE exercise_settings (
        exercise TEXT PRIMARY KEY NOT NULL REFERENCES exercises(name),
        rest INTEGER CHECK (rest BETWEEN 0 AND 3600),
        note TEXT NOT NULL DEFAULT ''
      );
    `);
    if (version < 4) db.execSync('DROP TABLE IF EXISTS photos;');
    // v4 required positive reps. Preserve set IDs and order while allowing
    // time and distance entries without inventing reps or lifting volume.
    if (version > 0) db.execSync('ALTER TABLE sets RENAME TO earlier_sets;');
    db.execSync(`
      CREATE TABLE sets (
        id INTEGER PRIMARY KEY,
        workout INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
        exercise TEXT NOT NULL REFERENCES exercises(name),
        weight REAL NOT NULL CHECK (weight >= 0),
        reps INTEGER NOT NULL CHECK (reps >= 0),
        seconds INTEGER NOT NULL DEFAULT 0 CHECK (seconds >= 0),
        metres REAL NOT NULL DEFAULT 0 CHECK (metres >= 0),
        CHECK (reps > 0 OR seconds > 0 OR metres > 0)
      );
    `);
    if (version > 0) db.execSync(`
      INSERT INTO sets (id, workout, exercise, weight, reps)
        SELECT id, workout, exercise, weight, reps FROM earlier_sets;
      DROP TABLE earlier_sets;
    `);
    db.execSync(`
      CREATE INDEX by_workout ON sets(workout);
      CREATE INDEX by_exercise ON sets(exercise, workout);
      PRAGMA user_version = 5;
    `);
    seedExercises(db);
  });
}

function createJournal(db: SQLiteDatabase) {
  db.execSync(`
    CREATE TABLE exercises (name TEXT PRIMARY KEY NOT NULL, muscle TEXT NOT NULL);
    CREATE TABLE plans (id INTEGER PRIMARY KEY, name TEXT NOT NULL, items TEXT NOT NULL);
    CREATE TABLE settings (id INTEGER PRIMARY KEY, rest INTEGER NOT NULL, draft TEXT);
    CREATE TABLE workouts (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, start INTEGER NOT NULL,
      end INTEGER NOT NULL, note TEXT NOT NULL
    );
  `);
  seedDefaults(db);
}

function seedDefaults(db: SQLiteDatabase) {
  db.execSync('INSERT INTO settings (id, rest, draft) VALUES (1, 90, NULL)');
  for (const plan of starterPlans) savePlan(db, plan);
}

function seedExercises(db: SQLiteDatabase) {
  for (const [muscle, names] of Object.entries(catalog)) {
    for (const name of names) {
      db.runSync('INSERT OR IGNORE INTO exercises (name, muscle) VALUES (?, ?)', name, muscle);
    }
  }
}

export function deleteAllData(db: SQLiteDatabase) {
  db.withTransactionSync(() => {
    db.execSync(`
      DELETE FROM sets;
      DELETE FROM workouts;
      DELETE FROM measurements;
      DELETE FROM exercise_settings;
      DELETE FROM plans;
      DELETE FROM settings;
      DELETE FROM exercises;
    `);
    seedExercises(db);
    seedDefaults(db);
  });
}

export type ExerciseSettings = { rest: number | null; note: string };

export function exerciseSettings(db: SQLiteDatabase, name: string): ExerciseSettings {
  return db.getFirstSync<ExerciseSettings>(
    'SELECT rest, note FROM exercise_settings WHERE exercise = ?', name
  ) ?? { rest: null, note: '' };
}

export function saveExerciseSettings(db: SQLiteDatabase, name: string, value: ExerciseSettings) {
  db.runSync('INSERT OR REPLACE INTO exercise_settings (exercise, rest, note) VALUES (?, ?, ?)',
    name, value.rest, value.note);
}

export function exercises(db: SQLiteDatabase) {
  return db.getAllSync<Exercise & { last: number | null }>(`
    SELECT e.*, MAX(w.start) AS last FROM exercises e
    LEFT JOIN sets s ON s.exercise = e.name LEFT JOIN workouts w ON w.id = s.workout
    GROUP BY e.name ORDER BY last DESC, e.name`);
}

export function addExercise(db: SQLiteDatabase, exercise: Exercise) {
  db.runSync('INSERT INTO exercises VALUES (?, ?)', exercise.name, exercise.muscle);
}

export function plans(db: SQLiteDatabase): Plan[] {
  const rows = db.getAllSync<{ id: number; name: string; items: string }>(
    'SELECT id, name, items FROM plans ORDER BY id'
  );
  return rows.map(row => ({ ...row, items: JSON.parse(row.items) }));
}

export function savePlan(db: SQLiteDatabase, plan: Plan) {
  db.runSync('INSERT OR REPLACE INTO plans (id, name, items) VALUES (?, ?, ?)',
    plan.id ?? null, plan.name.trim(), JSON.stringify(plan.items));
}

export function previousSets(db: SQLiteDatabase, name: string) {
  // Number completed sets within each workout, then pick the newest row for
  // each position. A shorter workout only supersedes the positions it has.
  return db.getAllSync<Entry>(`
    WITH numbered AS (
      SELECT workout, weight, reps, seconds, metres,
        ROW_NUMBER() OVER (PARTITION BY workout ORDER BY id) AS position
      FROM sets WHERE exercise = ?
    ), ranked AS (
      SELECT n.*, ROW_NUMBER() OVER (
        PARTITION BY position ORDER BY w.start DESC, w.id DESC
      ) AS recency
      FROM numbered n JOIN workouts w ON w.id = n.workout
    )
    SELECT weight, reps, seconds, metres FROM ranked
    WHERE recency = 1 ORDER BY position`, name);
}

// When adding an exercise without a plan, repeat the latest workout's set count.
export function lastWorkoutSets(db: SQLiteDatabase, name: string) {
  return db.getAllSync<Entry>(`
    SELECT weight, reps, seconds, metres FROM sets WHERE exercise = ? AND workout = (
      SELECT w.id FROM workouts w JOIN sets s ON w.id = s.workout
      WHERE s.exercise = ? ORDER BY w.start DESC, w.id DESC LIMIT 1
    ) ORDER BY id`, name, name);
}

export function startWorkout(db: SQLiteDatabase, plan?: Plan): Draft {
  return {
    start: Date.now(), name: plan?.name ?? 'Free workout', note: '', restUntil: 0,
    movements: (plan?.items ?? []).map(({ name, count }) => movement(name, previousSets(db, name), count)),
  };
}

export function settings(db: SQLiteDatabase) {
  const row = db.getFirstSync<{ draft: string | null; rest: number }>('SELECT * FROM settings')!;
  return { rest: row.rest, draft: row.draft ? JSON.parse(row.draft) as Draft : null };
}

export function saveDraft(db: SQLiteDatabase, draft: Draft | null) {
  db.runSync('UPDATE settings SET draft = ?', draft ? JSON.stringify(draft) : null);
}

export function finishWorkout(db: SQLiteDatabase, draft: Draft) {
  const sets = completed(draft);
  if (!sets.length) throw new Error('Complete at least one set first.');

  // Keep the entire draft if any write fails.
  db.withTransactionSync(() => {
    const result = db.runSync('INSERT INTO workouts (name, start, end, note) VALUES (?, ?, ?, ?)',
      draft.name.trim() || 'Free workout', draft.start, Date.now(), draft.note.trim());
    for (const set of sets) {
      db.runSync('INSERT INTO sets (workout, exercise, weight, reps, seconds, metres) VALUES (?, ?, ?, ?, ?, ?)',
        result.lastInsertRowId, set.name, set.weight, set.reps, set.seconds ?? 0, set.metres ?? 0);
    }
    saveDraft(db, null);
  });
}

const totals = `
  ROUND(SUM(s.weight * s.reps), 3) AS volume,
  SUM(s.reps) AS reps,
  SUM(s.seconds) AS seconds, SUM(s.metres) AS metres,
  MAX(s.weight) AS maxWeight`;

export function progress(db: SQLiteDatabase, name: string) {
  const points = db.getAllSync<Point>(`
    SELECT w.id, w.start, ${totals}
    FROM workouts w JOIN sets s ON w.id = s.workout
    WHERE s.exercise = ? GROUP BY w.id ORDER BY w.start, w.id`, name);
  return markRecords(points);
}

export function history(db: SQLiteDatabase) {
  return db.getAllSync<Workout>(`
    SELECT w.*, COUNT(*) AS sets, ${totals}
    FROM workouts w JOIN sets s ON w.id = s.workout
    GROUP BY w.id ORDER BY w.start DESC, w.id DESC`);
}

export function workoutSets(db: SQLiteDatabase, id: number) {
  return db.getAllSync<Entry & { name: string }>(
    'SELECT exercise AS name, weight, reps, seconds, metres FROM sets WHERE workout = ? ORDER BY id', id
  );
}

export function measurements(db: SQLiteDatabase) {
  return db.getAllSync<Measurement>('SELECT * FROM measurements ORDER BY start, id');
}

export function recordMeasurements(db: SQLiteDatabase, entries: { metric: Metric; value: number }[]) {
  const now = Date.now();
  db.withTransactionSync(() => {
    for (const { metric, value } of entries) {
      db.runSync('INSERT INTO measurements (start, metric, value) VALUES (?, ?, ?)', now, metric, value);
    }
  });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  finishWorkout, history, initialize, previousSets, progress,
  saveDraft, settings, startWorkout, measurements, recordMeasurements, plans,
  exerciseSettings, saveExerciseSettings, exercises,
} from '../src/database.ts';
import { bestStats, liveStats, newRecords, parseSet, parseMeasurement } from '../src/model.ts';

// Run the phone's SQL in an in-memory Node.js database.
async function database(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  const db = {
    execSync: query => sql.exec(query),
    getFirstSync: (query, ...values) => sql.prepare(query).get(...values),
    getAllSync: (query, ...values) => sql.prepare(query).all(...values),
    runSync: (query, ...values) => {
      const { lastInsertRowid } = sql.prepare(query).run(...values);
      return { lastInsertRowId: lastInsertRowid };
    },
    withTransactionSync(action) {
      sql.exec('BEGIN');
      try {
        action();
        sql.exec('COMMIT');
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    },
  };
  await initialize(db);
  return db;
}

const set = (weight, reps, done = true) => ({ weight, reps, done });

test('Accept decimal commas and zero added weight; reject invalid sets', () => {
  assert.deepEqual(parseSet(set('22,5', '12')), { weight: 22.5, reps: 12 });
  assert.deepEqual(parseSet(set('0', '8')), { weight: 0, reps: 8 });
  for (const bad of [set('', '10'), set('-5', '5'), set('5', '0'), set('1', '1.5')]) {
    assert.equal(parseSet(bad), null);
  }
});

test('Group progress by exercise and workout, excluding unchecked sets', async t => {
  const db = await database(t);
  const first = startWorkout(db);
  first.movements = [
    { name: 'Bench press', sets: [set('42,5', '10'), set('50', '5'), set('99', '20', false)] },
    { name: 'Pull-up', sets: [set('0', '9')] },
  ];
  saveDraft(db, first);
  await initialize(db);
  assert.deepEqual(settings(db).draft, first);
  assert.equal(progress(db, 'Bench press').length, 0);
  finishWorkout(db, first);
  assert.equal(settings(db).draft, null);
  assert.equal(history(db)[0].reps, 24);

  const second = startWorkout(db);
  second.movements = [{ name: 'Bench press', sets: [set('60', '5')] }];
  finishWorkout(db, second);
  const points = progress(db, 'Bench press');
  assert.deepEqual(points.map(p => [p.maxWeight, p.volume, p.reps]), [[50, 675, 15], [60, 300, 5]]);
  assert.equal(previousSets(db, 'Bench press')[0].weight, 60);
  db.runSync('DELETE FROM workouts WHERE id = ?', points[1].id);
  assert.equal(previousSets(db, 'Bench press').length, 2);
  assert.equal(progress(db, 'Bench press').length, 1);
});

test('A failed save preserves the draft and rolls back the workout', async t => {
  const db = await database(t);
  const draft = startWorkout(db);
  draft.movements = [
    { name: 'Bench press', sets: [set('55', '5')] },
    { name: 'Missing exercise', sets: [set('25', '8')] },
  ];
  saveDraft(db, draft);
  assert.throws(() => finishWorkout(db, draft), /FOREIGN KEY/);
  assert.equal(history(db).length, 0);
  assert.deepEqual(settings(db).draft, draft);
});

test('An upgrade preserves sets, plan items and the draft across name changes', async t => {
  const db = await database(t);
  db.execSync(`
    DROP TABLE exercise_settings;
    DROP TABLE measurements;
    ALTER TABLE plans ADD COLUMN cover INTEGER;
    DELETE FROM plans;
    DELETE FROM exercises;
    INSERT INTO exercises VALUES ('Shyby', 'Záda'), ('My row', 'Záda');
    INSERT INTO plans VALUES (1, 'Záda a biceps', '[{"name":"Shyby","count":2}]', 1);
    INSERT INTO workouts VALUES (1, 'Volný trénink', 1, 2, 'Personal note');
    INSERT INTO sets VALUES (1, 1, 'Shyby', 5, 6);
    PRAGMA user_version = 1;
  `);
  const draft = startWorkout(db, plans(db)[0]);
  saveDraft(db, draft);
  await initialize(db);
  assert.equal(history(db)[0].note, 'Personal note');
  assert.equal(progress(db, 'Pull-up')[0].volume, 30);
  assert.equal(plans(db)[0].items[0].name, 'Pull-up');
  assert.equal(settings(db).draft.movements[0].name, 'Pull-up');
  assert.equal(settings(db).draft.name, 'Back & biceps');
  assert.equal(db.getFirstSync("SELECT muscle FROM exercises WHERE name = 'My row'").muscle, 'Back');
  assert.deepEqual(db.getAllSync('PRAGMA foreign_key_check'), []);
});

test('Track weight and circumference independently, including repeated entries', async t => {
  const db = await database(t);
  for (const text of ['0', '-1', 'NaN', '1e3', '2.345']) assert.equal(parseMeasurement(text), null);
  recordMeasurements(db, [{ metric: 'Body weight', value: parseMeasurement('72,8') }, { metric: 'Biceps', value: 36.5 }]);
  recordMeasurements(db, [{ metric: 'Biceps', value: 37 }]);
  await initialize(db);
  const entries = measurements(db);
  assert.deepEqual(entries.map(row => row.value), [72.8, 36.5, 37]);
  assert.equal(entries[0].start, entries[1].start);
  assert.equal(history(db).length, 0);
});

test('PRs compare checked sets with all prior bests, across workouts and after deletion', async t => {
  const db = await database(t);
  const name = 'Bench press';
  const log = sets => finishWorkout(db, { ...startWorkout(db), movements: [{ name, sets }] });
  log([set('50', '5')]);
  log([set('60', '3')]);
  log([set('50', '5')]);
  const next = [set('45', '3'), set('45', '3'), set('80', '10', false)];
  assert.deepEqual(newRecords(liveStats(next), bestStats(progress(db, name))), ['reps', 'volume']);
  log(next);
  const points = progress(db, name);
  assert.deepEqual(points.map(p => p.records), [[], ['maxWeight'], [], ['reps', 'volume']]);
  db.runSync('DELETE FROM workouts WHERE id = ?', points[0].id);
  assert.deepEqual(progress(db, name).map(p => p.records), [[], ['reps', 'volume'], ['reps', 'volume']]);
});

test('Upgrading v2 adds both pulleys and keeps their notes and timers separate', async t => {
  const db = await database(t);
  const low = 'Overhead triceps extension (low pulley)';
  const high = 'Overhead triceps extension (high pulley)';
  db.execSync('DROP TABLE exercise_settings; PRAGMA user_version = 2;');
  db.runSync('DELETE FROM exercises WHERE name IN (?, ?)', low, high);
  db.runSync("INSERT INTO exercises VALUES ('My exercise', 'Other')");
  await initialize(db);
  assert.ok(exercises(db).some(e => e.name === 'My exercise'));
  saveExerciseSettings(db, low, { rest: 75, note: 'Use long rope' });
  saveExerciseSettings(db, high, { rest: 0, note: 'Pin 9' });
  await initialize(db);
  assert.deepEqual(exerciseSettings(db, low).note, 'Use long rope');
  assert.equal(exerciseSettings(db, low).rest, 75);
  assert.equal(exerciseSettings(db, high).rest, 0);
  assert.equal(exerciseSettings(db, high).note, 'Pin 9');
  assert.equal(exerciseSettings(db, 'My exercise').rest, null);
});

test('Upgrading v3 keeps exercise settings and removes personal photo storage', async t => {
  const db = await database(t);
  const low = 'Overhead triceps extension (low pulley)';
  saveExerciseSettings(db, low, { rest: 75, note: 'Use long rope' });
  db.execSync(`
    CREATE TABLE photos (
      exercise TEXT PRIMARY KEY NOT NULL REFERENCES exercises(name), jpeg TEXT NOT NULL
    );
    INSERT INTO photos VALUES ('${low}', 'not-a-real-jpeg');
    PRAGMA user_version = 3;
  `);
  await initialize(db);
  assert.equal(exerciseSettings(db, low).rest, 75);
  assert.equal(exerciseSettings(db, low).note, 'Use long rope');
  assert.equal(db.getFirstSync('PRAGMA user_version').user_version, 4);
  assert.equal(db.getFirstSync("SELECT name FROM sqlite_master WHERE name = 'photos'"), undefined);
});

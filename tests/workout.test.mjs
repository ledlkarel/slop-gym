import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import Papa from 'papaparse';
import {
  finishWorkout, history, initialize, lastWorkoutSets, previousSets, progress,
  saveDraft, settings, startWorkout, measurements, recordMeasurements, plans,
  exerciseSettings, saveExerciseSettings, exercises, workoutSets, deleteAllData, savePlan,
} from '../src/database.ts';
import { bestStats, liveStats, newRecords, parseSet, parseMeasurement, movement, entryLabel } from '../src/model.ts';
import { parseHevy } from '../src/hevy.ts';
import { previewHevy, saveHevy } from '../src/hevyImport.ts';
import { workoutActivity } from '../src/workoutActivity.ts';
import { exportCsv } from '../src/csvExport.ts';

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

test('Live Activity follows the next unchecked set, skips rest and follows reordered movements', async t => {
  const db = await database(t);
  const draft = startWorkout(db, plans(db)[0]);
  draft.note = 'Private';
  draft.movements[0].sets = [set('50', '10'), set('52,5', '8', false), set('55', '6')];
  draft.restUntil = draft.start + 90000;
  assert.deepEqual(workoutActivity(draft), {
    start: draft.start, restUntil: draft.restUntil, title: 'Bench press',
    subtitle: 'Set 2 of 3', detail: '52.5 kg × 8 reps',
  });
  draft.movements[0].sets[1] = set('', '', false);
  assert.equal(workoutActivity(draft).detail, 'Last: 50 kg × 10 reps');
  draft.restUntil = 0;
  draft.movements.unshift(movement('Plank', [{ weight: 0, reps: 0, seconds: 45 }]));
  saveDraft(db, draft);
  const next = workoutActivity(settings(db).draft);
  assert.equal(next.restUntil, 0);
  assert.equal(next.title, 'Plank');
  assert.equal(next.detail, '45 s');
  draft.movements[0].sets[0].done = true;
  assert.equal(workoutActivity(draft).title, 'Bench press');
});

test('Live Activity handles missing targets, bodyweight, distance and the last rest', async t => {
  const draft = startWorkout(await database(t));
  assert.equal(workoutActivity(draft).subtitle, 'Add an exercise');
  draft.movements = [movement('Chin-up', []), movement('Treadmill', [{ weight: 0, reps: 0, seconds: 120, metres: 500 }])];
  assert.equal(workoutActivity(draft).detail, '');
  draft.movements[0].sets[0] = set('0', '12', false);
  assert.equal(workoutActivity(draft).detail, '12 reps');
  draft.movements[0].sets[0].done = true;
  assert.equal(workoutActivity(draft).detail, '120 s · 500 m');
  draft.movements[1].sets[0].done = true;
  draft.restUntil = draft.start + 30000;
  assert.equal(workoutActivity(draft).subtitle, 'All sets complete');
  assert.equal(workoutActivity(draft).restUntil, draft.restUntil);
});

const hevyWorkouts = `\uFEFF"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Push, B","2 Jan 2026, 09:00","2 Jan 2026, 09:45","","Bench Press (Barbell)",,"",0,"normal",60,8,,,
"Push","1 Jan 2026, 09:00","1 Jan 2026, 09:45","Some ""quotes""
and text","Bench Press (Barbell)",,"",0,"warmup",20,5,,,
"Push","1 Jan 2026, 09:00","1 Jan 2026, 09:45","","Bench Press (Barbell)",,"",1,"normal",50,6,,,
"Push","1 Jan 2026, 09:00","1 Jan 2026, 09:45","","Bench Press (Barbell)",,"",2,"normal",50,6,,,
"Push","1 Jan 2026, 09:00","1 Jan 2026, 09:45","","My own exercise",,"",0,"failure",,15,,,
"Push","1 Jan 2026, 09:00","1 Jan 2026, 09:45","","Running",,"",0,"normal",,,2,600,`;

test('Hevy preview is read-only and import preserves repeated sets, dates, preferences and draft', async t => {
  const db = await database(t);
  const draft = startWorkout(db);
  saveDraft(db, draft);
  saveExerciseSettings(db, 'Bench press', { rest: 30, note: 'Local note' });
  const data = parseHevy(hevyWorkouts.replace('\n', '\r\n'));
  const preview = previewHevy(db, data);
  assert.equal(data.skipped, 0);
  assert.equal(preview.sets, 5);
  assert.equal(previewHevy(db, data, true).sets, 6);
  assert.equal(history(db).length, 0);
  assert.equal(exercises(db).some(e => e.name === 'My own exercise'), false);
  saveHevy(db, preview);
  const [last, first] = history(db);
  assert.equal(first.start, new Date(2026, 0, 1, 9).getTime());
  assert.equal(first.end - first.start, 45 * 60_000);
  assert.equal(first.note, 'Some "quotes"\nand text');
  assert.equal(entryLabel(workoutSets(db, first.id).at(-1)), '600 s · 2000 m');
  assert.equal(last.name, 'Push, B');
  assert.deepEqual(progress(db, 'Bench press').map(p => p.volume), [600, 480]);
  assert.deepEqual(progress(db, 'Bench press')[1].records, ['maxWeight']);
  assert.equal(previousSets(db, 'My own exercise')[0].weight, 0);
  assert.equal(exerciseSettings(db, 'Bench press').note, 'Local note');
  assert.deepEqual(settings(db).draft, draft);
  assert.equal(previewHevy(db, data).duplicates, 2);
  assert.throws(() => saveHevy(db, preview));
  assert.equal(history(db).length, 2);
});

test('CSV exports saved sets in order and preserves precise dates on reimport', async t => {
  const db = await database(t);
  const draft = startWorkout(db);
  draft.name = 'Čtvrtek, "A"';
  draft.note = 'First line\nSecond line';
  draft.start = Date.UTC(2026, 2, 1, 23, 55, 0, 789);
  draft.movements = [
    { name: 'Bench press', sets: [set('67,5', '7'), set('90', '4', false), set('67,5', '7')] },
    { name: 'Treadmill', sets: [{ ...set('0', '0'), seconds: '600', metres: '1234.567' }] },
  ];
  saveDraft(db, draft);
  assert.equal(exportCsv(db, 'workouts'), null);
  finishWorkout(db, draft);
  const csv = exportCsv(db, 'workouts');
  const rows = Papa.parse(csv, { header: true }).data;
  assert.deepEqual(rows.map(r => [r.exercise_title, r.set_number]), [
    ['Bench press', '1'], ['Bench press', '2'], ['Treadmill', '1'],
  ]);
  const data = parseHevy(csv);
  assert.equal(data.skipped, 0);
  assert.equal(previewHevy(db, data).duplicates, 1);
  const copy = await database(t);
  saveHevy(copy, previewHevy(copy, data));
  assert.deepEqual(history(copy), history(db));
  assert.deepEqual(workoutSets(copy, 1), workoutSets(db, 1));
});

test('Measurement CSV keeps missing values blank and repeated readings distinct', async t => {
  const db = await database(t);
  assert.equal(exportCsv(db, 'measurements'), null);
  recordMeasurements(db, [
    { metric: 'Body weight', value: 81.25 }, { metric: 'Waist', value: 91 },
    { metric: 'Waist', value: 91.5 }, { metric: 'Calf', value: 38 },
  ]);
  const csv = exportCsv(db, 'measurements');
  const rows = Papa.parse(csv, { header: true }).data;
  assert.deepEqual(rows.map(r => [r.body_weight_kg, r.waist_cm, r.calf_cm]), [
    ['81.25', '91', ''], ['', '91.5', '38'],
  ]);
  assert.equal(previewHevy(db, parseHevy(csv)).duplicates, 4);
});

test('Plan and exercise CSVs preserve order, custom exercises, notes and disabled timers', async t => {
  const db = await database(t);
  const name = 'Přítah, "A"';
  db.runSync("INSERT INTO exercises VALUES (?, 'Other')", name);
  saveExerciseSettings(db, name, { rest: 0, note: '=1+2\nCvičit pomalu' });
  savePlan(db, { name: 'Záda', items: [{ name, count: 4 }, { name: 'Pull-up', count: 3 }] });
  const plan = Papa.parse(exportCsv(db, 'plans'), { header: true }).data.filter(r => r.title === 'Záda');
  assert.deepEqual(plan.map(r => [r.position, r.exercise_title, r.sets]), [['1', name, '4'], ['2', 'Pull-up', '3']]);
  const library = Papa.parse(exportCsv(db, 'exercises'), { header: true }).data;
  const custom = library.find(r => r.exercise_title === name);
  assert.equal(custom.notes, "'=1+2\nCvičit pomalu");
  assert.equal(custom.rest_override_seconds, '0');
  assert.equal(custom.default_rest_seconds, '90');
  assert.equal(library.find(r => r.exercise_title === 'Pull-up').rest_override_seconds, '');
  assert.equal(exerciseSettings(db, name).note, '=1+2\nCvičit pomalu');
});

test('Deleting all data restores a fresh journal, including after reopening and reimporting', async t => {
  const db = await database(t);
  const original = { exercises: exercises(db), plans: plans(db), settings: settings(db) };
  const data = parseHevy(hevyWorkouts);
  saveHevy(db, previewHevy(db, data));
  saveDraft(db, startWorkout(db, plans(db)[0]));
  db.execSync('UPDATE settings SET rest = 180; DELETE FROM plans;');
  savePlan(db, { name: 'Custom', items: [{ name: 'My own exercise', count: 2 }] });
  saveExerciseSettings(db, 'Bench press', { rest: 30, note: 'Private' });
  recordMeasurements(db, [{ metric: 'Body weight', value: 80 }]);

  deleteAllData(db);
  await initialize(db);
  assert.deepEqual(history(db), []);
  assert.deepEqual(measurements(db), []);
  assert.deepEqual(progress(db, 'Bench press'), []);
  assert.equal(exerciseSettings(db, 'Bench press').note, '');
  assert.equal(exerciseSettings(db, 'Bench press').rest, null);
  assert.deepEqual({ exercises: exercises(db), plans: plans(db), settings: settings(db) }, original);
  assert.deepEqual(db.getAllSync('PRAGMA foreign_key_check'), []);
  saveHevy(db, previewHevy(db, data));
  assert.equal(history(db).length, 2);
});

test('A failed reset rolls back the deletions and restores the draft', async t => {
  const db = await database(t);
  saveHevy(db, previewHevy(db, parseHevy(hevyWorkouts)));
  const draft = startWorkout(db);
  saveDraft(db, draft);
  db.execSync(`CREATE TRIGGER reject_reset BEFORE INSERT ON plans
    BEGIN SELECT RAISE(ABORT, 'seed error'); END;`);
  assert.throws(() => deleteAllData(db), /seed error/);
  assert.equal(history(db).length, 2);
  assert.equal(previousSets(db, 'Bench press')[0].weight, 60);
  assert.deepEqual(settings(db).draft, draft);
});

test('Hevy workout errors roll back the entire batch including new exercises', async t => {
  const db = await database(t);
  db.execSync(`CREATE TRIGGER reject_test BEFORE INSERT ON sets WHEN NEW.reps = 15
    BEGIN SELECT RAISE(ABORT, 'test failure'); END;`);
  assert.throws(() => saveHevy(db, previewHevy(db, parseHevy(hevyWorkouts))), /test failure/);
  assert.equal(history(db).length, 0);
  assert.equal(exercises(db).some(e => e.name === 'My own exercise'), false);
});

test('Hevy body measurements use local dates, convert units, average sides and skip duplicates', async t => {
  const db = await database(t);
  const data = parseHevy(`date,weight_lbs,left_bicep_in,right_bicep_in,shoulder_cm,fat_percent
"Sep 5, 2026, 6:10 PM",180,12,14,110,14
"Sep 5, 2026, 6:10 PM",180,,,,
"6 Sept. 2026, 08:05",,12,,,`);
  const preview = previewHevy(db, data);
  assert.equal(preview.duplicates, 1);
  assert.deepEqual(data.ignored, ['fat_percent']);
  saveHevy(db, preview);
  const entries = measurements(db);
  assert.equal(entries[0].start, new Date(2026, 8, 5, 18, 10).getTime());
  assert.deepEqual(entries.map(m => [m.metric, m.value]), [
    ['Body weight', 81.65], ['Biceps', 33.02], ['Shoulders', 110], ['Biceps', 30.48],
  ]);
  assert.equal(previewHevy(db, data).measurements.length, 0);
});

test('Hevy rejects malformed CSV, invalid dates and negative weights; allows explicit cable matches', async t => {
  const db = await database(t);
  assert.throws(() => parseHevy('date,weight_kg\n"1 Jan 2020,80'));
  assert.throws(() => parseHevy('date,weight_kg\n2025-02-29,81'));
  assert.throws(() => parseHevy('date,fruit\n2024-01-01,apple'));
  const data = parseHevy(`title;start_time;end_time;exercise_title;reps;weight_lbs
Arms;11.12.2025, 08:10;11.12.2025, 08:30;Triceps Extension (Cable);8;100,0
Arms;11.12.2025, 08:10;11.12.2025, 08:30;Pull Up;5;-10`);
  assert.equal(data.skipped, 1);
  const preview = previewHevy(db, data);
  const target = 'Overhead triceps extension (high pulley)';
  preview.matches.set('Triceps Extension (Cable)', target);
  saveHevy(db, preview);
  assert.equal(previousSets(db, target)[0].weight, 45.359);
  assert.equal(progress(db, 'Overhead triceps extension (low pulley)').length, 0);
});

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

test('A five-set plan reuses the last completed fifth set after a four-set workout', async t => {
  const db = await database(t);
  const name = 'Bench press';
  const longer = { name: 'Heavy', items: [{ name, count: 5 }] };
  const shorter = { name: 'Light', items: [{ name, count: 4 }] };
  const first = startWorkout(db, longer);
  first.movements[0].sets = [
    set('40', '12'), set('50', '10'), set('60', '8'), set('65', '6'), set('67,5', '5'),
  ];
  finishWorkout(db, first);
  const second = startWorkout(db, shorter);
  assert.equal(second.movements[0].sets.length, 4);
  const recent = [set('45', '11'), set('55', '9'), set('62', '7'), set('70', '4')];
  second.movements[0].sets = recent;
  finishWorkout(db, second);

  assert.equal(lastWorkoutSets(db, name).length, 4);
  const next = startWorkout(db, longer).movements[0];
  assert.deepEqual(next.sets, [
    ...recent.map(s => ({ ...s, done: false })), set('67.5', '5', false),
  ]);
  assert.equal(entryLabel(previousSets(db, name)[4]), '67.5 kg × 5');
  db.runSync('DELETE FROM workouts WHERE id = ?', history(db)[1].id);
  assert.deepEqual(startWorkout(db, longer).movements[0].sets[4], set('', '', false));
});

test('Prefill uses workout dates, skips unchecked sets and keeps duration and distance paired', async t => {
  const db = await database(t);
  const name = 'Treadmill';
  const plan = { name: 'Run', items: [{ name, count: 4 }] };
  const timed = (seconds, metres, done = true) => ({ ...set('0', '0', done), seconds, metres });
  for (const [start, sets] of [
    [300, [timed('90', '250'), timed('999', '999', false)]],
    [100, [timed('10', '20'), timed('20', '40'), timed('30', '60')]],
    [200, [timed('40', '80'), timed('50', '110')]],
  ]) {
    finishWorkout(db, { ...startWorkout(db), start, movements: [{ name, sets }] });
  }
  const next = startWorkout(db, plan).movements[0];
  assert.deepEqual(next.sets.slice(0, 3), [
    timed('90', '250', false), timed('50', '110', false), timed('30', '60', false),
  ]);
  assert.equal(next.sets[3].seconds, '');
  assert.equal(next.sets[3].metres, '');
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
    INSERT INTO sets (id, workout, exercise, weight, reps) VALUES (1, 1, 'Shyby', 5, 6);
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
  assert.equal(db.getFirstSync('PRAGMA user_version').user_version, 5);
  assert.equal(db.getFirstSync("SELECT name FROM sqlite_master WHERE name = 'photos'"), undefined);
});

test('v4 upgrade retains strength history and adds separate Hevy variants plus timed and distance history', async t => {
  const db = await database(t);
  db.execSync(`
    DROP TABLE sets;
    CREATE TABLE sets (
      id INTEGER PRIMARY KEY, workout INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
      exercise TEXT NOT NULL REFERENCES exercises(name), weight REAL NOT NULL, reps INTEGER NOT NULL CHECK (reps > 0)
    );
    CREATE INDEX by_exercise ON sets(exercise, workout);
    CREATE INDEX by_workout ON sets(workout);
    DELETE FROM exercises WHERE name IN ('Plank', 'Pull-up (weighted)');
    INSERT INTO workouts VALUES (1, 'Back', 1, 2, '');
    INSERT INTO sets VALUES (44, 1, 'Pull-up', 0, 7);
    PRAGMA user_version = 4;
  `);
  await initialize(db);
  assert.equal(db.getFirstSync('SELECT id FROM sets').id, 44);
  const data = parseHevy(`title,start_time,end_time,exercise_title,weight_kg,reps,distance_km,duration_seconds
Mixed,2026-03-01,2026-03-01,Pull Up (Weighted),20,6,,
Mixed,2026-03-01,2026-03-01,Plank,,,,48
Mixed,2026-03-01,2026-03-01,Walking Lunge (Dumbbell),10,,0.02,
Mixed,2026-03-01,2026-03-01,Treadmill,,,1.93,900
Mixed,2026-03-01,2026-03-01,Spinning,,,,601`);
  const preview = previewHevy(db, data);
  assert.ok([...preview.matches.values()].every(name => preview.existing.includes(name)));
  saveHevy(db, preview);
  const [mixed] = history(db);
  assert.equal(mixed.sets, 5);
  assert.equal(mixed.volume, 120);
  assert.equal(mixed.reps, 6);
  assert.equal(progress(db, 'Pull-up')[0].reps, 7);
  assert.equal(progress(db, 'Pull-up (weighted)')[0].reps, 6);
  assert.equal(progress(db, 'Treadmill')[0].metres, 1930);
  assert.equal(progress(db, 'Plank')[0].seconds, 48);
  const next = startWorkout(db);
  for (const name of ['Plank', 'Walking lunge (dumbbell)', 'Treadmill', 'Spinning']) {
    const item = movement(name, previousSets(db, name));
    item.sets[0].done = true;
    next.movements.push(item);
  }
  finishWorkout(db, next);
  assert.deepEqual(workoutSets(db, history(db)[0].id).map(entryLabel),
    ['48 s', '10 kg · 20 m', '900 s · 1930 m', '601 s']);
  db.runSync('DELETE FROM workouts WHERE id = ?', mixed.id);
  assert.equal(progress(db, 'Treadmill').length, 1);
  assert.deepEqual(db.getAllSync('PRAGMA foreign_key_check'), []);
});

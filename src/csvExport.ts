import type { SQLiteDatabase } from 'expo-sqlite';
import Papa from 'papaparse';
import { measurements, plans } from './database.ts';
import { metrics, unit, type Metric } from './model.ts';

export type ExportKind = 'workouts' | 'measurements' | 'plans' | 'exercises';

const column = (metric: Metric) => `${metric.toLowerCase().replace(' ', '_')}_${unit(metric)}`;

function measurementRows(db: SQLiteDatabase) {
  const rows: Record<string, string | number>[] = [];
  for (const { start, metric, value } of measurements(db)) {
    const date = new Date(start).toISOString();
    const key = column(metric);
    let row = rows.at(-1);
    // Group one recording across columns without overwriting repeat readings.
    if (!row || row.date !== date || key in row) {
      row = { date };
      rows.push(row);
    }
    row[key] = value;
  }
  return rows;
}

function exportRows(db: SQLiteDatabase, kind: ExportKind) {
  switch (kind) {
    case 'workouts':
      return db.getAllSync(`
        SELECT w.id AS workout_id, w.name AS title,
          strftime('%Y-%m-%dT%H:%M:%fZ', w.start / 1000.0, 'unixepoch') AS start_time,
          strftime('%Y-%m-%dT%H:%M:%fZ', w.end / 1000.0, 'unixepoch') AS end_time,
          w.note AS description, s.exercise AS exercise_title,
          ROW_NUMBER() OVER (PARTITION BY s.workout, s.exercise ORDER BY s.id) AS set_number,
          s.weight AS weight_kg, s.reps, s.seconds AS duration_seconds,
          ROUND(s.metres / 1000.0, 6) AS distance_km
        FROM workouts w JOIN sets s ON s.workout = w.id
        ORDER BY w.start, w.id, s.id`);
    case 'measurements':
      return measurementRows(db);
    case 'plans':
      return plans(db).flatMap(plan => plan.items.map((item, index) => ({
        plan_id: plan.id, title: plan.name, position: index + 1, exercise_title: item.name, sets: item.count,
      })));
    case 'exercises':
      return db.getAllSync(`
        SELECT e.name AS exercise_title, e.muscle AS muscle_group, p.note AS notes,
          p.rest AS rest_override_seconds, s.rest AS default_rest_seconds
        FROM exercises e LEFT JOIN exercise_settings p ON p.exercise = e.name
        CROSS JOIN settings s ORDER BY e.name`);
  }
}

export function exportCsv(db: SQLiteDatabase, kind: ExportKind) {
  const rows = exportRows(db, kind);
  if (!rows.length) return null;
  // Spreadsheet apps use the BOM to recognize UTF-8. Treat notes and names as text.
  return '\uFEFF' + Papa.unparse(rows, {
    columns: kind === 'measurements' ? ['date', ...metrics.map(column)] : undefined,
    escapeFormulae: /^[\s]*[=+\-@]|^[\t\r\n]/,
  });
}

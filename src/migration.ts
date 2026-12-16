import type { SQLiteDatabase } from 'expo-sqlite';
import type { Draft, PlanItem } from './model.ts';
import type { BuiltIn } from './catalog.ts';

// Version 1 used Czech labels as foreign keys, including in the draft and plan JSON.
const renamed: Record<string, BuiltIn> = {
  'Tlaky s jednoručkami': 'Dumbbell press', 'Tlaky na šikmé lavici': 'Incline bench press',
  'Rozpažování': 'Dumbbell fly', 'Kliky': 'Push-up', 'Stahování protisměrných kladek': 'Cable crossover',
  'Shyby': 'Pull-up', 'Mrtvý tah': 'Deadlift', 'Přítahy v předklonu': 'Bent-over row',
  'Stahování horní kladky': 'Lat pulldown', 'Veslování na kladce': 'Seated cable row',
  'Přítahy jednoručky': 'One-arm dumbbell row', 'Hyperextenze': 'Back extension',
  'Dřep s činkou': 'Barbell squat', 'Rumunský mrtvý tah': 'Romanian deadlift',
  'Výpady': 'Lunge', 'Bulharský dřep': 'Bulgarian split squat', 'Předkopávání': 'Leg extension',
  'Zakopávání': 'Leg curl', 'Výpony na lýtka': 'Calf raise', 'Goblet dřep': 'Goblet squat',
  'Tlaky nad hlavu': 'Overhead press', 'Upažování': 'Lateral raise', 'Předpažování': 'Front raise',
  'Tlaky s jednoručkami vsedě': 'Seated dumbbell press', 'Obrácený pec deck': 'Reverse pec deck',
  'Bicepsový zdvih': 'Biceps curl', 'Kladivový zdvih': 'Hammer curl', 'Zdvih s EZ osou': 'EZ-bar curl',
  'Stahování kladky na triceps': 'Triceps pushdown', 'Francouzský tlak': 'Skull crusher',
  'Kliky na bradlech': 'Parallel bar dip', 'Zkracovačky': 'Crunch', 'Zvedání nohou ve visu': 'Hanging leg raise',
  'Sedy lehy': 'Sit-up', 'Rotace s kotoučem': 'Plate twist', 'Angličáky': 'Burpee',
};

const titles = new Map([
  ['Volný trénink', 'Free workout'], ['Prsa a triceps', 'Chest & triceps'],
  ['Záda a biceps', 'Back & biceps'], ['Nohy a hýždě', 'Legs & glutes'], ['Celé tělo', 'Full body'],
]);

export function translateV1(db: SQLiteDatabase) {
  db.execSync('PRAGMA defer_foreign_keys = ON');
  const names = new Set(db.getAllSync<{ name: string }>('SELECT name FROM exercises').map(e => e.name));
  const changes = new Map<string, string>();
  for (const [old, english] of Object.entries(renamed)) {
    if (!names.has(old)) continue;
    // Keep an existing custom exercise distinct from a translated built-in.
    let name: string = english;
    while (names.has(name)) name += ' (standard)';
    changes.set(old, name);
    db.runSync('UPDATE exercises SET name = ? WHERE name = ?', name, old);
    db.runSync('UPDATE sets SET exercise = ? WHERE exercise = ?', name, old);
  }
  const groups = { Hrudník: 'Chest', Záda: 'Back', Nohy: 'Legs', Ramena: 'Shoulders', Břicho: 'Core', Ostatní: 'Other' };
  for (const [old, name] of Object.entries(groups)) {
    db.runSync('UPDATE exercises SET muscle = ? WHERE muscle = ?', name, old);
  }
  for (const [old, title] of titles) {
    db.runSync('UPDATE workouts SET name = ? WHERE name = ?', title, old);
    db.runSync('UPDATE plans SET name = ? WHERE name = ?', title, old);
  }
  function translate(item: { name: string }) {
    item.name = changes.get(item.name) ?? item.name;
  }
  for (const row of db.getAllSync<{ id: number; items: string }>('SELECT id, items FROM plans')) {
    const items: PlanItem[] = JSON.parse(row.items);
    items.forEach(translate);
    db.runSync('UPDATE plans SET items = ? WHERE id = ?', JSON.stringify(items), row.id);
  }
  const json = db.getFirstSync<{ draft: string | null }>('SELECT draft FROM settings')?.draft;
  if (json) {
    const draft: Draft = JSON.parse(json);
    draft.name = titles.get(draft.name) ?? draft.name;
    draft.movements.forEach(translate);
    db.runSync('UPDATE settings SET draft = ?', JSON.stringify(draft));
  }
}

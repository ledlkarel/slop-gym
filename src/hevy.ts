import Papa from 'papaparse';
import type { BuiltIn } from './catalog.ts';
import { parseSet, searchKey, type Entry, type Measurement, type Metric } from './model.ts';

type Session = {
  name: string; start: number; end: number; note: string;
  sets: (Entry & { exercise: string; warmup: boolean })[];
};
type Reading = Omit<Measurement, 'id'>;
export type HevyData = {
  kind: 'workouts' | 'measurements';
  workouts: Session[];
  measurements: Reading[];
  warmups: number;
  skipped: number;
  ignored: string[];
};

// Keep equipment variants distinct. In particular a generic overhead cable
// extension doesn't tell us whether the high or low pulley was used.
const aliases: Record<string, BuiltIn> = {
  'bench press (barbell)': 'Bench press', 'bench press (dumbbell)': 'Dumbbell press',
  'incline bench press (barbell)': 'Incline bench press', 'incline bench press (dumbbell)': 'Incline dumbbell press',
  'decline bench press (barbell)': 'Decline bench press', 'dumbbell fly (incline)': 'Incline dumbbell fly',
  'chest fly (dumbbell)': 'Dumbbell fly', 'butterfly (pec deck)': 'Pec deck',
  'cable fly crossovers': 'Cable crossover', 'decline push up': 'Decline push-up',
  'chest press (machine)': 'Machine chest press', 'push up': 'Push-up',
  'deadlift (barbell)': 'Deadlift', 'bent over row (barbell)': 'Bent-over row',
  'bent over row (dumbbell)': 'Bent-over row (dumbbell)',
  'chest supported incline row (dumbbell)': 'Chest-supported dumbbell row',
  'chin up (assisted)': 'Chin-up (assisted)', 'chin up (weighted)': 'Chin-up (weighted)',
  'pull up (assisted)': 'Pull-up (assisted)', 'pull up (band)': 'Pull-up (band)', 'pull up (weighted)': 'Pull-up (weighted)',
  'lat pulldown - close grip (cable)': 'Close-grip lat pulldown',
  'reverse grip lat pulldown (cable)': 'Reverse-grip lat pulldown',
  'seated cable row - bar grip': 'Seated cable row (bar grip)',
  'dumbbell row': 'One-arm dumbbell row', 'lat pulldown (cable)': 'Lat pulldown',
  'seated cable row - v grip (cable)': 'Seated cable row', 'seated row (cable)': 'Seated cable row',
  'straight arm lat pulldown (cable)': 'Straight-arm pulldown', 'shrug (dumbbell)': 'Dumbbell shrug',
  'single arm lat pulldown (cable)': 'Single-arm lat pulldown', 'pull up': 'Pull-up', 'chin up': 'Chin-up',
  'squat (barbell)': 'Barbell squat', 'leg press (machine)': 'Leg press',
  'leg press horizontal (machine)': 'Horizontal leg press', 'standing leg curls': 'Standing leg curl',
  'single leg standing calf raise (machine)': 'Single-leg standing calf raise (machine)',
  'romanian deadlift (barbell)': 'Romanian deadlift', 'sumo deadlift (barbell)': 'Sumo deadlift',
  'lunge (dumbbell)': 'Lunge', 'leg extension (machine)': 'Leg extension',
  'lying leg curl (machine)': 'Leg curl', 'seated leg curl (machine)': 'Seated leg curl',
  'standing calf raise (machine)': 'Calf raise', 'seated calf raise (machine)': 'Seated calf raise',
  'hip thrust (barbell)': 'Hip thrust', 'front squat (barbell)': 'Front squat',
  'hack squat (machine)': 'Hack squat', 'squat (smith machine)': 'Smith machine squat',
  'hip abduction (machine)': 'Hip abduction', 'hip adduction (machine)': 'Hip adduction',
  'glute kickback (cable)': 'Cable kickback', 'overhead press (barbell)': 'Overhead press',
  'lateral raise (dumbbell)': 'Lateral raise', 'lateral raise (cable)': 'Cable lateral raise',
  'front raise (dumbbell)': 'Front raise', 'face pull (cable)': 'Face pull',
  'seated shoulder press (dumbbell)': 'Seated dumbbell press', 'shoulder press (machine)': 'Machine shoulder press',
  'seated shoulder press (machine)': 'Machine shoulder press', 'shoulder press (machine plates)': 'Plate-loaded shoulder press',
  'rear delt reverse fly (machine)': 'Reverse pec deck', 'single arm lateral raise (cable)': 'Single-arm cable lateral raise',
  'reverse fly (machine)': 'Reverse pec deck', 'reverse fly (dumbbell)': 'Rear delt fly',
  'arnold press (dumbbell)': 'Arnold press', 'upright row (barbell)': 'Upright row',
  'bicep curl (dumbbell)': 'Biceps curl', 'hammer curl (dumbbell)': 'Hammer curl',
  'bicep curl (barbell)': 'Barbell curl', 'bicep curl (cable)': 'Cable curl',
  'incline curl (dumbbell)': 'Incline dumbbell curl', 'concentration curl (dumbbell)': 'Concentration curl',
  'ez bar biceps curl': 'EZ-bar curl', 'hammer curl (cable)': 'Rope hammer curl',
  'rope cable curl': 'Rope hammer curl', 'single arm curl (cable)': 'Single-arm cable curl',
  'single arm triceps pushdown (cable)': 'Single-arm triceps pushdown', 'skullcrusher (dumbbell)': 'Dumbbell skull crusher',
  'triceps pushdown (cable)': 'Triceps pushdown', 'triceps rope pushdown': 'Rope pushdown',
  'triceps dip': 'Parallel bar dip', 'skullcrusher (barbell)': 'Skull crusher',
  'triceps extension (dumbbell)': 'Dumbbell overhead triceps extension',
  'bench press - close grip (barbell)': 'Close-grip bench press', 'triceps kickback (dumbbell)': 'Dumbbell kickback',
  'crunch (cable)': 'Cable crunch', 'crunch (machine)': 'Ab crunch machine',
  'cable twist (down to up)': 'Cable twist (low to high)',
  'sit up': 'Sit-up', 'burpees': 'Burpee', 'reverse curl (barbell)': 'Reverse barbell curl',
};

export function matchExercises(names: string[], existing: string[]) {
  const known = new Map(existing.map(name => [searchKey(name), name]));
  const matches = new Map<string, string>();
  for (const name of names) {
    const key = searchKey(name);
    const target = known.get(key) ?? (Object.hasOwn(aliases, key) ? aliases[key] : name);
    matches.set(name, target);
    known.set(key, target);
  }
  return matches;
}

const months = [
  'jan january led', 'feb february uno', 'mar march bre', 'apr april dub', 'may kve', 'jun june cvn',
  'jul july cvc', 'aug august srp', 'sep sept september zar', 'oct october rij', 'nov november lis', 'dec december pro',
].map(list => list.split(' '));

// Hevy mobile exports local wall time, e.g. "1 Jan 2026, 07:30".
// Parse explicitly: Hermes and browsers disagree about non-ISO dates.
function timestamp(raw: string) {
  // Slop Gym exports UTC including milliseconds, which are part of duplicate keys.
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(raw)) {
    const date = new Date(raw);
    return Number.isFinite(date.getTime()) && date.toISOString() === raw ? date.getTime() : NaN;
  }
  const text = searchKey(raw).replace(/[,.\s]+/g, ' ').trim();
  const parts = text.match(/^(.+?)(?:[ t](\d{1,2}):(\d\d)(?::(\d\d))? ?(am|pm)?)?$/);
  if (!parts) return NaN;
  const [, dayText, hh = '0', mm = '0', ss = '0', period] = parts;
  let hour = +hh;
  if (period) {
    if (hour < 1 || hour > 12) return NaN;
    hour = hour % 12 + (period === 'pm' ? 12 : 0);
  }
  const iso = dayText.match(/^(\d{4})-(\d\d)-(\d\d)$/);
  const fields = dayText.split(' ');
  if (!iso && fields.length !== 3) return NaN;
  if (!iso && !/^\d+$/.test(fields[0])) [fields[0], fields[1]] = [fields[1], fields[0]];
  const year = +(iso?.[1] ?? fields[2]);
  const month = iso ? +iso[2] - 1 : /^\d+$/.test(fields[1]) ? +fields[1] - 1 :
    months.findIndex(names => names.includes(fields[1]));
  const day = +(iso?.[3] ?? fields[0]);
  const date = new Date(year, month, day, hour, +mm, +ss);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day &&
    date.getHours() === hour && date.getMinutes() === +mm && date.getSeconds() === +ss ? date.getTime() : NaN;
}

function number(text: string) {
  return /^\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : NaN;
}

const metricNames = new Map<string, Metric>([
  ['weight', 'Body weight'], ['body_weight', 'Body weight'], ['shoulder', 'Shoulders'], ['shoulders', 'Shoulders'],
  ['chest', 'Chest'], ['bicep', 'Biceps'], ['biceps', 'Biceps'], ['forearm', 'Forearm'],
  ['waist', 'Waist'], ['hips', 'Hips'], ['thigh', 'Thigh'], ['calf', 'Calf'],
]);

function measurementColumn(header: string) {
  const match = header.match(/^(?:left_|right_)?(.+?)(?:_left|_right)?_(kg|lbs?|cm|in|inches)$/);
  if (!match) return;
  const metric = metricNames.get(match[1]);
  const unit = match[2];
  if (!metric || (metric === 'Body weight') !== /^(kg|lbs?)$/.test(unit)) return;
  return { metric, factor: unit.startsWith('lb') ? 0.45359237 : unit.startsWith('in') ? 2.54 : 1 };
}

export function parseHevy(csv: string): HevyData {
  const { data, errors } = Papa.parse<string[]>(csv.replace(/\r\n?/g, '\n'), {
    newline: '\n', delimitersToGuess: [',', ';', '\t'], skipEmptyLines: 'greedy',
  });
  const headers = data.shift()?.map(h => h.trim().toLowerCase()) ?? [];
  if (errors.length || !data.length || new Set(headers).size !== headers.length ||
      data.some(row => row.length !== headers.length)) {
    throw new Error('Empty or malformed CSV. Choose an original, unedited Hevy export.');
  }
  const weights = headers.filter(h => /^weight_(kg|lbs?)$/.test(h));
  const workout = ['title', 'start_time', 'end_time', 'exercise_title', 'reps'].every(h => headers.includes(h));
  const columns = headers.map(measurementColumn);
  if (workout ? weights.length !== 1 : !headers.includes('date') || !columns.some(Boolean)) {
    throw new Error('Choose a Hevy workout or measurement CSV with its original column names and units.');
  }
  const result: HevyData = {
    kind: workout ? 'workouts' : 'measurements', workouts: [], measurements: [], warmups: 0, skipped: 0, ignored: [],
  };
  const sessions = new Map<string, Session>();
  const ignored = new Set<string>();
  const positions = new Map(headers.map((h, i) => [h, i]));
  for (const row of data) {
    const get = (key: string) => row[positions.get(key) ?? -1]?.trim() ?? '';
    const start = timestamp(get(workout ? 'start_time' : 'date'));
    if (!Number.isFinite(start)) { result.skipped++; continue; }
    if (workout) {
      const end = timestamp(get('end_time'));
      const name = get('title') || 'Free workout';
      const exercise = get('exercise_title');
      const weight = number(get(weights[0]) || '0') * (weights[0] === 'weight_kg' ? 1 : 0.45359237);
      const reps = number(get('reps') || '0');
      const seconds = number(get('duration_seconds') || '0');
      const metres = get('distance_miles') ? number(get('distance_miles')) * 1609.344 :
        number(get('distance_km') || '0') * 1000;
      const set = parseSet({
        weight: weight.toFixed(3), reps: String(reps), done: true,
        ...(reps === 0 ? { seconds: String(seconds), metres: metres.toFixed(3) } : {}),
      });
      if (!exercise || !set || !Number.isFinite(end) || end < start) { result.skipped++; continue; }
      const key = JSON.stringify([name, start, end]);
      let session = sessions.get(key);
      if (!session) {
        session = { name, start, end, note: get('description'), sets: [] };
        sessions.set(key, session);
      }
      const warmup = /^warm[-_ ]?up$/i.test(get('set_type'));
      if (warmup) result.warmups++;
      session.sets.push({ ...set, exercise, warmup });
    } else {
      // The journal has one chart per metric, not separate left/right charts.
      const readings = new Map<Metric, number[]>();
      row.forEach((text, i) => {
        if (!text.trim() || headers[i] === 'date') return;
        const col = columns[i];
        if (!col) { ignored.add(headers[i]); return; }
        const value = number(text.trim()) * col.factor;
        if (!Number.isFinite(value) || value < 0.005 || value >= 10000) { result.skipped++; return; }
        const values = readings.get(col.metric) ?? [];
        values.push(value);
        readings.set(col.metric, values);
      });
      for (const [metric, values] of readings) {
        const avg = values.reduce((a, b) => a + b) / values.length;
        result.measurements.push({ start, metric, value: +avg.toFixed(2) });
      }
    }
  }
  result.workouts = [...sessions.values()];
  result.ignored = [...ignored];
  if (!result.workouts.length && !result.measurements.length) {
    throw new Error('No supported entries found. Check the dates, reps and units in your Hevy export.');
  }
  return result;
}

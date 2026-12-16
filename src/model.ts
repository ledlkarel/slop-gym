export type Exercise = { name: string; muscle: string };
export type PlanItem = { name: string; count: number };
export type Plan = { id?: number; name: string; items: PlanItem[] };
export type Entry = { weight: number; reps: number };
export type SetInput = { weight: string; reps: string; done: boolean };
export type Movement = { name: string; sets: SetInput[] };
export type Draft = {
  name: string;
  start: number;
  restUntil: number;
  note: string;
  movements: Movement[];
};

export type Stats = { volume: number; reps: number; maxWeight: number };
export type Point = Stats & { id: number; start: number };
export type Workout = Point & { name: string; end: number; note: string; sets: number };

const metricsForPR = ['maxWeight', 'reps', 'volume'] as const;
export type RecordMetric = typeof metricsForPR[number];

export function bestStats(points: Stats[]): Stats | null {
  if (!points.length) return null;
  const best = { maxWeight: 0, reps: 0, volume: 0 };
  for (const point of points) {
    for (const key of metricsForPR) best[key] = Math.max(best[key], point[key]);
  }
  return best;
}

export function newRecords(current: Stats, best: Stats | null): RecordMetric[] {
  return best ? metricsForPR.filter(key => current[key] > best[key]) : [];
}

// Evaluate the entire history before filtering by date. The first entry is a baseline.
export function markRecords(points: Point[]) {
  let best: Stats | null = null;
  return points.map(point => {
    const records = newRecords(point, best);
    best = bestStats(best ? [best, point] : [point]);
    return { ...point, records };
  });
}

export function liveStats(sets: SetInput[]): Stats {
  const stats = { maxWeight: 0, reps: 0, volume: 0 };
  for (const set of sets) {
    const entry = set.done && parseSet(set);
    if (!entry) continue;
    stats.maxWeight = Math.max(stats.maxWeight, entry.weight);
    stats.reps += entry.reps;
    stats.volume += entry.weight * entry.reps;
  }
  stats.volume = Math.round(stats.volume * 1000) / 1000;
  return stats;
}

// Keep raw input until confirmation so a decimal comma can be entered.
export function parseSet(input: SetInput): Entry | null {
  const weight = input.weight.trim().replace(',', '.');
  const reps = input.reps.trim();
  if (!/^\d{1,4}(\.\d{0,3})?$/.test(weight) || !/^\d{1,4}$/.test(reps) || +reps < 1) {
    return null;
  }
  return { weight: +weight, reps: +reps };
}

export function completed(draft: Draft) {
  return draft.movements.flatMap(({ name, sets }) =>
    sets.filter(set => set.done).map(set => {
      const entry = parseSet(set);
      if (!entry) throw new Error('Check the weight and rep count.');
      return { name, ...entry };
    })
  );
}

export function movement(name: string, previous: Entry[], count = previous.length || 1): Movement {
  return {
    name,
    sets: Array.from({ length: count }, (_, i) => ({
      weight: previous[i]?.weight.toString() ?? '',
      reps: previous[i]?.reps.toString() ?? '',
      done: false,
    })),
  };
}

export function searchKey(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export const kg = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 3 }) + ' kg';
export const date = (timestamp: number) => new Date(timestamp).toLocaleDateString('en-GB', {
  day: '2-digit', month: 'short', year: 'numeric',
});
export const time = (timestamp: number) => new Date(timestamp).toLocaleTimeString('en-GB', {
  hour: '2-digit', minute: '2-digit',
});
export function clock(seconds: number) {
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60];
  if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600));
  return parts.map(part => String(part).padStart(2, '0')).join(':');
}
export const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;
export const setCount = (n: number) => count(n, 'set');

export const metrics = ['Body weight', 'Shoulders', 'Chest', 'Biceps', 'Forearm', 'Waist', 'Hips', 'Thigh', 'Calf'] as const;
export type Metric = typeof metrics[number];
export type Measurement = { id: number; start: number; metric: Metric; value: number };
export const unit = (metric: Metric) => metric === 'Body weight' ? 'kg' : 'cm';

export function parseMeasurement(text: string) {
  const value = text.trim().replace(',', '.');
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(value) || +value <= 0) return null;
  return Number(value);
}

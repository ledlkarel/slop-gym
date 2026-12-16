import type { Plan } from './model.ts';

export const catalog = {
  Chest: [
    'Bench press', 'Dumbbell press', 'Incline bench press', 'Dumbbell fly', 'Push-up', 'Pec deck', 'Cable crossover',
    'Incline dumbbell press', 'Machine chest press', 'Decline bench press', 'Incline dumbbell fly', 'Chest dip',
    'Bench press (Smith machine)', 'Incline bench press (Smith machine)', 'Decline push-up',
    'Chest dip (assisted)', 'Chest dip (weighted)', 'Chest fly (machine)', 'Low cable fly crossovers',
    'Incline chest press (machine)', 'Iso-lateral chest press (machine)',
  ],
  Back: [
    'Pull-up', 'Deadlift', 'Bent-over row', 'Lat pulldown', 'Seated cable row', 'One-arm dumbbell row', 'Back extension',
    'Chin-up', 'T-bar row', 'Chest-supported dumbbell row', 'Straight-arm pulldown', 'Close-grip lat pulldown',
    'Single-arm lat pulldown', 'Dumbbell shrug',
    'Back extension (machine)', 'Back extension (weighted hyperextension)', 'Bent-over row (dumbbell)',
    'Chin-up (assisted)', 'Chin-up (weighted)', 'Dotahy', 'Iso-lateral low row', 'Iso-lateral row (machine)',
    'Lat pulldown (machine)', 'Paused deficit deadlift', 'Pull-up (assisted)', 'Pull-up (band)',
    'Pull-up (weighted)', 'Reverse-grip lat pulldown', 'Seated cable row (bar grip)', 'Seated row (machine)',
  ],
  Legs: [
    'Barbell squat', 'Leg press', 'Romanian deadlift', 'Lunge', 'Bulgarian split squat', 'Leg extension',
    'Leg curl', 'Calf raise', 'Hip thrust', 'Goblet squat', 'Front squat', 'Hack squat', 'Smith machine squat',
    'Sumo deadlift', 'Seated leg curl', 'Seated calf raise', 'Hip abduction', 'Hip adduction', 'Cable kickback',
    'Belt squat (machine)', 'Calf extension (machine)', 'Good morning (barbell)', 'Horizontal leg press',
    'Lunge (barbell)', 'Romanian deadlift (dumbbell)', 'Single-leg standing calf raise (machine)',
    'Standing leg curl', 'Walking lunge (dumbbell)',
  ],
  Shoulders: [
    'Overhead press', 'Lateral raise', 'Front raise', 'Face pull', 'Seated dumbbell press', 'Reverse pec deck',
    'Arnold press', 'Cable lateral raise', 'Machine shoulder press', 'Upright row', 'Rear delt fly',
    'Overhead press (Smith machine)', 'Plate-loaded shoulder press', 'Single-arm cable lateral raise',
  ],
  Biceps: [
    'Biceps curl', 'Hammer curl', 'EZ-bar curl', 'Barbell curl', 'Cable curl', 'Concentration curl',
    'Preacher curl', 'Incline dumbbell curl', 'Rope hammer curl',
    'Bicep curl (machine)', 'Single-arm cable curl',
  ],
  Triceps: [
    'Triceps pushdown', 'Skull crusher', 'Parallel bar dip',
    'Overhead triceps extension (low pulley)', 'Overhead triceps extension (high pulley)',
    'Dumbbell overhead triceps extension', 'Single-arm overhead cable extension',
    'Rope pushdown', 'Reverse-grip pushdown', 'Close-grip bench press', 'Dumbbell kickback', 'Bench dip',
    'Overhead triceps extension (cable)', 'Single-arm triceps pushdown', 'Dumbbell skull crusher', 'Triceps pressdown',
  ],
  Core: [
    'Crunch', 'Hanging leg raise', 'Sit-up', 'Plate twist', 'Cable crunch', 'Reverse crunch', 'Russian twist', 'Ab crunch machine',
    'Hanging knee raise', 'Cable twist (low to high)', 'Plank',
  ],
  Cardio: ['Spinning', 'Treadmill'],
  Other: ['Kettlebell swing', 'Burpee', 'Barbell wrist curl', 'Reverse barbell curl'],
} as const;

export type BuiltIn = typeof catalog[keyof typeof catalog][number];

function plan(name: string, exercises: BuiltIn[]): Plan {
  return { name, items: exercises.map(name => ({ name, count: 3 })) };
}

export const starterPlans = [
  plan('Chest & triceps', ['Bench press', 'Incline bench press', 'Dumbbell fly', 'Triceps pushdown', 'Skull crusher']),
  plan('Back & biceps', ['Pull-up', 'Bent-over row', 'Lat pulldown', 'Seated cable row', 'Biceps curl', 'Hammer curl']),
  plan('Legs & glutes', ['Barbell squat', 'Romanian deadlift', 'Leg press', 'Hip thrust', 'Calf raise']),
  plan('Full body', ['Goblet squat', 'Bench press', 'Bent-over row', 'Overhead press', 'Kettlebell swing', 'Crunch']),
];

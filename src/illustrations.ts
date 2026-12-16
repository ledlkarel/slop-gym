import type { ImageSourcePropType } from 'react-native';
import type { BuiltIn } from './catalog';

type Illustration = { thumb: ImageSourcePropType; detail: ImageSourcePropType; aspectRatio: number };

// Only verified matches are bundled. Metro needs literal paths for both sizes.
const illustrations: Partial<Record<BuiltIn, Illustration>> = {
  'Bench press': {
    thumb: require('../assets/exercises/thumb/bench-press.jpg'),
    detail: require('../assets/exercises/bench-press.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Dumbbell press': {
    thumb: require('../assets/exercises/thumb/dumbbell-chest-press.jpg'),
    detail: require('../assets/exercises/dumbbell-chest-press.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Incline bench press': {
    thumb: require('../assets/exercises/thumb/incline-bench-press.jpg'),
    detail: require('../assets/exercises/incline-bench-press.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Dumbbell fly': {
    thumb: require('../assets/exercises/thumb/dumbbell-fly.jpg'),
    detail: require('../assets/exercises/dumbbell-fly.jpg'),
    aspectRatio: 1020 / 382,
  },
  'Push-up': {
    thumb: require('../assets/exercises/thumb/push-up.jpg'),
    detail: require('../assets/exercises/push-up.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Pec deck': {
    thumb: require('../assets/exercises/thumb/pec-deck.jpg'),
    detail: require('../assets/exercises/pec-deck.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Cable crossover': {
    thumb: require('../assets/exercises/thumb/cable-crossover.jpg'),
    detail: require('../assets/exercises/cable-crossover.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Incline dumbbell press': {
    thumb: require('../assets/exercises/thumb/incline-dumbbell-press.jpg'),
    detail: require('../assets/exercises/incline-dumbbell-press.jpg'),
    aspectRatio: 1020 / 382,
  },
  'Machine chest press': {
    thumb: require('../assets/exercises/thumb/chest-press-machine.jpg'),
    detail: require('../assets/exercises/chest-press-machine.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Decline bench press': {
    thumb: require('../assets/exercises/thumb/decline-bench-press.jpg'),
    detail: require('../assets/exercises/decline-bench-press.jpg'),
    aspectRatio: 1020 / 382,
  },
  'Incline dumbbell fly': {
    thumb: require('../assets/exercises/thumb/incline-dumbbell-fly.jpg'),
    detail: require('../assets/exercises/incline-dumbbell-fly.jpg'),
    aspectRatio: 1020 / 382,
  },
  'Pull-up': {
    thumb: require('../assets/exercises/thumb/pull-up.jpg'),
    detail: require('../assets/exercises/pull-up.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Deadlift': {
    thumb: require('../assets/exercises/thumb/deadlift.jpg'),
    detail: require('../assets/exercises/deadlift.jpg'),
    aspectRatio: 1020 / 463,
  },
  'Bent-over row': {
    thumb: require('../assets/exercises/thumb/bent-over-row.jpg'),
    detail: require('../assets/exercises/bent-over-row.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Lat pulldown': {
    thumb: require('../assets/exercises/thumb/lat-pulldown.jpg'),
    detail: require('../assets/exercises/lat-pulldown.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Seated cable row': {
    thumb: require('../assets/exercises/thumb/seated-cable-row.jpg'),
    detail: require('../assets/exercises/seated-cable-row.jpg'),
    aspectRatio: 1020 / 408,
  },
  'One-arm dumbbell row': {
    thumb: require('../assets/exercises/thumb/dumbbell-row.jpg'),
    detail: require('../assets/exercises/dumbbell-row.jpg'),
    aspectRatio: 1020 / 425,
  },
  'Back extension': {
    thumb: require('../assets/exercises/thumb/back-extensions.jpg'),
    detail: require('../assets/exercises/back-extensions.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Chin-up': {
    thumb: require('../assets/exercises/thumb/chin-up.jpg'),
    detail: require('../assets/exercises/chin-up.jpg'),
    aspectRatio: 1020 / 680,
  },
  'T-bar row': {
    thumb: require('../assets/exercises/thumb/t-bar-row.jpg'),
    detail: require('../assets/exercises/t-bar-row.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Chest-supported dumbbell row': {
    thumb: require('../assets/exercises/thumb/chest-supported-dumbbell-row.jpg'),
    detail: require('../assets/exercises/chest-supported-dumbbell-row.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Straight-arm pulldown': {
    thumb: require('../assets/exercises/thumb/straight-arm-pulldown.jpg'),
    detail: require('../assets/exercises/straight-arm-pulldown.jpg'),
    aspectRatio: 1020 / 454,
  },
  'Close-grip lat pulldown': {
    thumb: require('../assets/exercises/thumb/close-grip-lat-pulldown.jpg'),
    detail: require('../assets/exercises/close-grip-lat-pulldown.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Dumbbell shrug': {
    thumb: require('../assets/exercises/thumb/dumbbell-shrug.jpg'),
    detail: require('../assets/exercises/dumbbell-shrug.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Barbell squat': {
    thumb: require('../assets/exercises/thumb/squat.jpg'),
    detail: require('../assets/exercises/squat.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Leg press': {
    thumb: require('../assets/exercises/thumb/leg-press.jpg'),
    detail: require('../assets/exercises/leg-press.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Romanian deadlift': {
    thumb: require('../assets/exercises/thumb/romanian-deadlift.jpg'),
    detail: require('../assets/exercises/romanian-deadlift.jpg'),
    aspectRatio: 1020 / 425,
  },
  'Lunge': {
    thumb: require('../assets/exercises/thumb/dumbbell-lunge.jpg'),
    detail: require('../assets/exercises/dumbbell-lunge.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Bulgarian split squat': {
    thumb: require('../assets/exercises/thumb/bulgarian-split-squat.jpg'),
    detail: require('../assets/exercises/bulgarian-split-squat.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Leg extension': {
    thumb: require('../assets/exercises/thumb/leg-extension.jpg'),
    detail: require('../assets/exercises/leg-extension.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Leg curl': {
    thumb: require('../assets/exercises/thumb/leg-curl.jpg'),
    detail: require('../assets/exercises/leg-curl.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Calf raise': {
    thumb: require('../assets/exercises/thumb/standing-calf-raise-machine.jpg'),
    detail: require('../assets/exercises/standing-calf-raise-machine.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Hip thrust': {
    thumb: require('../assets/exercises/thumb/hip-thrusts.jpg'),
    detail: require('../assets/exercises/hip-thrusts.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Goblet squat': {
    thumb: require('../assets/exercises/thumb/goblet-squat.jpg'),
    detail: require('../assets/exercises/goblet-squat.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Front squat': {
    thumb: require('../assets/exercises/thumb/front-squat.jpg'),
    detail: require('../assets/exercises/front-squat.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Hack squat': {
    thumb: require('../assets/exercises/thumb/hack-squat.jpg'),
    detail: require('../assets/exercises/hack-squat.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Smith machine squat': {
    thumb: require('../assets/exercises/thumb/smith-machine-squat.jpg'),
    detail: require('../assets/exercises/smith-machine-squat.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Sumo deadlift': {
    thumb: require('../assets/exercises/thumb/sumo-deadlift.jpg'),
    detail: require('../assets/exercises/sumo-deadlift.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Seated leg curl': {
    thumb: require('../assets/exercises/thumb/seated-leg-curl.jpg'),
    detail: require('../assets/exercises/seated-leg-curl.jpg'),
    aspectRatio: 1020 / 454,
  },
  'Seated calf raise': {
    thumb: require('../assets/exercises/thumb/seated-calf-raise-machine.jpg'),
    detail: require('../assets/exercises/seated-calf-raise-machine.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Hip abduction': {
    thumb: require('../assets/exercises/thumb/hip-abduction-machine.jpg'),
    detail: require('../assets/exercises/hip-abduction-machine.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Hip adduction': {
    thumb: require('../assets/exercises/thumb/hip-adduction-machine.jpg'),
    detail: require('../assets/exercises/hip-adduction-machine.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Cable kickback': {
    thumb: require('../assets/exercises/thumb/cable-kickback.jpg'),
    detail: require('../assets/exercises/cable-kickback.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Overhead press': {
    thumb: require('../assets/exercises/thumb/overhead-press.jpg'),
    detail: require('../assets/exercises/overhead-press.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Lateral raise': {
    thumb: require('../assets/exercises/thumb/lateral-raises.jpg'),
    detail: require('../assets/exercises/lateral-raises.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Front raise': {
    thumb: require('../assets/exercises/thumb/front-raises.jpg'),
    detail: require('../assets/exercises/front-raises.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Face pull': {
    thumb: require('../assets/exercises/thumb/face-pulls.jpg'),
    detail: require('../assets/exercises/face-pulls.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Seated dumbbell press': {
    thumb: require('../assets/exercises/thumb/dumbbell-shoulder-press.jpg'),
    detail: require('../assets/exercises/dumbbell-shoulder-press.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Reverse pec deck': {
    thumb: require('../assets/exercises/thumb/reverse-pec-deck.jpg'),
    detail: require('../assets/exercises/reverse-pec-deck.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Arnold press': {
    thumb: require('../assets/exercises/thumb/arnold-press.jpg'),
    detail: require('../assets/exercises/arnold-press.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Cable lateral raise': {
    thumb: require('../assets/exercises/thumb/cable-lateral-raise.jpg'),
    detail: require('../assets/exercises/cable-lateral-raise.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Machine shoulder press': {
    thumb: require('../assets/exercises/thumb/shoulder-press-machine.jpg'),
    detail: require('../assets/exercises/shoulder-press-machine.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Upright row': {
    thumb: require('../assets/exercises/thumb/upright-row.jpg'),
    detail: require('../assets/exercises/upright-row.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Rear delt fly': {
    thumb: require('../assets/exercises/thumb/rear-delt-fly.jpg'),
    detail: require('../assets/exercises/rear-delt-fly.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Biceps curl': {
    thumb: require('../assets/exercises/thumb/biceps-curl.jpg'),
    detail: require('../assets/exercises/biceps-curl.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Hammer curl': {
    thumb: require('../assets/exercises/thumb/hammer-curls.jpg'),
    detail: require('../assets/exercises/hammer-curls.jpg'),
    aspectRatio: 1020 / 510,
  },
  'EZ-bar curl': {
    thumb: require('../assets/exercises/thumb/ez-bar-curl.jpg'),
    detail: require('../assets/exercises/ez-bar-curl.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Barbell curl': {
    thumb: require('../assets/exercises/thumb/barbell-curl.jpg'),
    detail: require('../assets/exercises/barbell-curl.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Cable curl': {
    thumb: require('../assets/exercises/thumb/cable-curl.jpg'),
    detail: require('../assets/exercises/cable-curl.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Concentration curl': {
    thumb: require('../assets/exercises/thumb/concentration-curl.jpg'),
    detail: require('../assets/exercises/concentration-curl.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Preacher curl': {
    thumb: require('../assets/exercises/thumb/preacher-curl.jpg'),
    detail: require('../assets/exercises/preacher-curl.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Incline dumbbell curl': {
    thumb: require('../assets/exercises/thumb/incline-dumbbell-curl.jpg'),
    detail: require('../assets/exercises/incline-dumbbell-curl.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Rope hammer curl': {
    thumb: require('../assets/exercises/thumb/rope-hammer-curl.jpg'),
    detail: require('../assets/exercises/rope-hammer-curl.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Triceps pushdown': {
    thumb: require('../assets/exercises/thumb/tricep-pushdowns.jpg'),
    detail: require('../assets/exercises/tricep-pushdowns.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Skull crusher': {
    thumb: require('../assets/exercises/thumb/skull-crushers.jpg'),
    detail: require('../assets/exercises/skull-crushers.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Parallel bar dip': {
    thumb: require('../assets/exercises/thumb/dips.jpg'),
    detail: require('../assets/exercises/dips.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Dumbbell overhead triceps extension': {
    thumb: require('../assets/exercises/thumb/overhead-triceps-extension.jpg'),
    detail: require('../assets/exercises/overhead-triceps-extension.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Close-grip bench press': {
    thumb: require('../assets/exercises/thumb/close-grip-bench-press.jpg'),
    detail: require('../assets/exercises/close-grip-bench-press.jpg'),
    aspectRatio: 1020 / 382,
  },
  'Dumbbell kickback': {
    thumb: require('../assets/exercises/thumb/dumbbell-kickback.jpg'),
    detail: require('../assets/exercises/dumbbell-kickback.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Bench dip': {
    thumb: require('../assets/exercises/thumb/bench-dip.jpg'),
    detail: require('../assets/exercises/bench-dip.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Crunch': {
    thumb: require('../assets/exercises/thumb/crunches.jpg'),
    detail: require('../assets/exercises/crunches.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Hanging leg raise': {
    thumb: require('../assets/exercises/thumb/hanging-leg-raise.jpg'),
    detail: require('../assets/exercises/hanging-leg-raise.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Sit-up': {
    thumb: require('../assets/exercises/thumb/sit-up.jpg'),
    detail: require('../assets/exercises/sit-up.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Cable crunch': {
    thumb: require('../assets/exercises/thumb/cable-crunch.jpg'),
    detail: require('../assets/exercises/cable-crunch.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Reverse crunch': {
    thumb: require('../assets/exercises/thumb/reverse-crunch.jpg'),
    detail: require('../assets/exercises/reverse-crunch.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Russian twist': {
    thumb: require('../assets/exercises/thumb/russian-twists.jpg'),
    detail: require('../assets/exercises/russian-twists.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Ab crunch machine': {
    thumb: require('../assets/exercises/thumb/machine-abdominal-crunch.jpg'),
    detail: require('../assets/exercises/machine-abdominal-crunch.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Kettlebell swing': {
    thumb: require('../assets/exercises/thumb/kettlebell-swing.jpg'),
    detail: require('../assets/exercises/kettlebell-swing.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Burpee': {
    thumb: require('../assets/exercises/thumb/burpees.jpg'),
    detail: require('../assets/exercises/burpees.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Barbell wrist curl': {
    thumb: require('../assets/exercises/thumb/wrist-curl.jpg'),
    detail: require('../assets/exercises/wrist-curl.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Reverse barbell curl': {
    thumb: require('../assets/exercises/thumb/reverse-curl.jpg'),
    detail: require('../assets/exercises/reverse-curl.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Chest dip (assisted)': {
    thumb: require('../assets/exercises/thumb/assisted-dip-machine.jpg'),
    detail: require('../assets/exercises/assisted-dip-machine.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Pull-up (assisted)': {
    thumb: require('../assets/exercises/thumb/assisted-pull-up.jpg'),
    detail: require('../assets/exercises/assisted-pull-up.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Lunge (barbell)': {
    thumb: require('../assets/exercises/thumb/barbell-lunge.jpg'),
    detail: require('../assets/exercises/barbell-lunge.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Belt squat (machine)': {
    thumb: require('../assets/exercises/thumb/belt-squat.jpg'),
    detail: require('../assets/exercises/belt-squat.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Low cable fly crossovers': {
    thumb: require('../assets/exercises/thumb/cable-fly-low-to-high.jpg'),
    detail: require('../assets/exercises/cable-fly-low-to-high.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Overhead triceps extension (cable)': {
    thumb: require('../assets/exercises/thumb/cable-overhead-triceps-extension.jpg'),
    detail: require('../assets/exercises/cable-overhead-triceps-extension.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Decline push-up': {
    thumb: require('../assets/exercises/thumb/decline-push-up.jpg'),
    detail: require('../assets/exercises/decline-push-up.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Romanian deadlift (dumbbell)': {
    thumb: require('../assets/exercises/thumb/dumbbell-romanian-deadlift.jpg'),
    detail: require('../assets/exercises/dumbbell-romanian-deadlift.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Dumbbell skull crusher': {
    thumb: require('../assets/exercises/thumb/dumbbell-skull-crusher.jpg'),
    detail: require('../assets/exercises/dumbbell-skull-crusher.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Good morning (barbell)': {
    thumb: require('../assets/exercises/thumb/good-morning.jpg'),
    detail: require('../assets/exercises/good-morning.jpg'),
    aspectRatio: 1020 / 408,
  },
  'Hanging knee raise': {
    thumb: require('../assets/exercises/thumb/hanging-knee-raise.jpg'),
    detail: require('../assets/exercises/hanging-knee-raise.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Bicep curl (machine)': {
    thumb: require('../assets/exercises/thumb/machine-preacher-curl.jpg'),
    detail: require('../assets/exercises/machine-preacher-curl.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Seated row (machine)': {
    thumb: require('../assets/exercises/thumb/machine-row.jpg'),
    detail: require('../assets/exercises/machine-row.jpg'),
    aspectRatio: 1020 / 510,
  },
  'Plank': {
    thumb: require('../assets/exercises/thumb/plank.jpg'),
    detail: require('../assets/exercises/plank.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Incline chest press (machine)': {
    thumb: require('../assets/exercises/thumb/plate-loaded-incline-chest-press.jpg'),
    detail: require('../assets/exercises/plate-loaded-incline-chest-press.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Reverse-grip lat pulldown': {
    thumb: require('../assets/exercises/thumb/reverse-grip-lat-pulldown.jpg'),
    detail: require('../assets/exercises/reverse-grip-lat-pulldown.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Horizontal leg press': {
    thumb: require('../assets/exercises/thumb/seated-leg-press.jpg'),
    detail: require('../assets/exercises/seated-leg-press.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Single-arm cable curl': {
    thumb: require('../assets/exercises/thumb/single-arm-cable-curl.jpg'),
    detail: require('../assets/exercises/single-arm-cable-curl.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Bench press (Smith machine)': {
    thumb: require('../assets/exercises/thumb/smith-machine-bench-press.jpg'),
    detail: require('../assets/exercises/smith-machine-bench-press.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Incline bench press (Smith machine)': {
    thumb: require('../assets/exercises/thumb/smith-machine-incline-press.jpg'),
    detail: require('../assets/exercises/smith-machine-incline-press.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Overhead press (Smith machine)': {
    thumb: require('../assets/exercises/thumb/smith-machine-overhead-press.jpg'),
    detail: require('../assets/exercises/smith-machine-overhead-press.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Standing leg curl': {
    thumb: require('../assets/exercises/thumb/standing-leg-curl-machine.jpg'),
    detail: require('../assets/exercises/standing-leg-curl-machine.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Spinning': {
    thumb: require('../assets/exercises/thumb/stationary-bike.jpg'),
    detail: require('../assets/exercises/stationary-bike.jpg'),
    aspectRatio: 1020 / 680,
  },
  'Treadmill': {
    thumb: require('../assets/exercises/thumb/treadmill-run.jpg'),
    detail: require('../assets/exercises/treadmill-run.jpg'),
    aspectRatio: 1020 / 680,
  },
};

// Shared poses only; each variation keeps its own history and preferences.
illustrations['Chest fly (machine)'] = illustrations['Pec deck'];
illustrations['Plate-loaded shoulder press'] = illustrations['Machine shoulder press'];
illustrations['Single-arm cable lateral raise'] = illustrations['Cable lateral raise'];
illustrations['Walking lunge (dumbbell)'] = illustrations.Lunge;

export function illustration(name: string) {
  const key = name.replace(/( \(standard\))+$/, '');
  return Object.hasOwn(illustrations, key) ? illustrations[key as BuiltIn] : undefined;
}

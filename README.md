# Slop Gym

A personal iPhone workout log built with React Native, TypeScript, Expo SDK 58
and SQLite. It runs offline without a server or account.

## Try it on your iPhone

Use Node.js 24 LTS on the Mac. From the project folder run:

```sh
npm ci
npm start
```

Install [Expo Go](https://expo.dev/go) for SDK 58 on the iPhone. Connect both
devices to the same Wi-Fi, scan the QR code with Camera and allow local network
access. Expo Go, the standalone app and the browser preview each have their
own database. Uninstalling the app removes its local data.

## Install a standalone release

1. Install Xcode and CocoaPods. Add your Apple account in Xcode's account settings.
2. Connect your iPhone, trust the Mac and enable Developer Mode under
   Settings → Privacy & Security.
3. Before the first install, set a unique `ios.bundleIdentifier` in `app.json`.
   Keep that identifier for subsequent upgrades. Run `npm run ios` and select
   your phone and signing team.
4. If signing needs manual setup, open the generated `ios/*.xcworkspace` in
   Xcode, enable automatic signing and select the same team for `SlopGym`
   and `WorkoutWidget` under Signing & Capabilities. Run `npm run ios` again.

The Release build includes the code and static 3D exercise illustrations. With
a free personal team, [Apple's signing rules](https://developer.apple.com/support/compare-memberships/)
typically require reinstalling over the existing app every seven days.

### Updating an installed copy

Connect and unlock the same iPhone. Use the same Apple signing team and
`cz.osobni.slopgym` bundle ID. From the project folder run `npm ci` if
dependencies changed, then `npm run ios` and select the phone. For new
native modules, install the updated pods (`pod install` from `ios/`) before
building. Install over the existing app to keep its SQLite data. Do not
uninstall first. Rebuilding can reuse a still-valid signing profile.

When upgrading a 1.2 or earlier checkout, run `npx expo prebuild -p ios`
to generate the Live Activity extension before building. This can regenerate the
local Xcode project, so check the signing team for both targets afterwards.

### Importing Hevy history

1. In Hevy, open **Profile → Settings → Export & Import Data → Export Data**.
   Export workouts or measurements and save the original CSV to Files.
2. In Slop Gym, open **Workouts → Settings → Import from Hevy → Choose CSV file**.
   Select one file at a time. Dates are interpreted in the phone's local time.
3. Check the preview and tap a match to change it. Unmatched exercises are
   added under Other. Warm-up sets are optional and off by default. Tap
   **Confirm import** to save the batch in one local transaction.

Repeat imports skip workouts with the same title, start and end, and
measurements with the same metric, timestamp and value. To change the matches
or warm-up choice for an imported workout, delete that workout before reimporting.
Sets without reps can use duration or distance instead. Distances are
converted to metres. Blank weights count as zero. RPE, exercise notes,
set types and superset groups are not tracked. Measurements use the
existing chart categories and average paired sides. Pounds and inches are
converted to kg and cm. CSV files are processed on the device.

### Exporting CSV files

Open **Workouts → Settings → Export CSV**, choose a category and select
**Save to Files** or another app in the share sheet. The web preview downloads
the file directly. Files use UTF-8, comma separators and UTC timestamps.

- **Workouts:** one row per saved set, in workout order, with kg, reps, seconds
  and kilometres. The current draft is excluded.
- **Measurements:** one column per metric, in kg or cm.
- **Plans:** exercise order and set counts for each plan.
- **Exercises:** the library including custom exercises, notes and rest timers.
  A blank override uses the default timer; zero means Off.

The workout and measurement CSVs can be read by **Import from Hevy**. Plans
and exercises are for reference only.

## Using the app

- **Workouts:** start an empty session or tap play beside a plan. Tap a plan's
  name to edit it. Use the settings button to change the automatic rest timer.
- **Exercise order:** with at least two exercises, tap **Reorder** in the plan
  editor or the up/down arrows next to **Finish** in a workout. Drag a handle
  or use the arrows and tap **Done**. Save the plan to use the new order in
  future sessions. Reordering during a workout only changes that session.
- **Sets:** each exercise with a matching illustration has a thumbnail beside
  its name. Tap it for the full illustration and history. Enter kg and reps,
  then check off each completed set. For bodyweight
  exercises, log only added weight or enter 0. Decimal points and commas work.
  Each planned set and its **Previous** value use the last time you completed
  that set number for the exercise, even in a different plan. Editing a set
  clears its checkmark.
  Plank uses seconds, walking dumbbell lunges use kg and metres, and
  treadmill and spinning use seconds and/or metres.
- **Workout log:** open a saved workout to review exercises, sets and records.
  The newest three entries appear first; tap **Older workouts** to see more.
- **Exercise library:** tap a name to open its graphs, history and illustration when available.
  Exercise names also open this view in plans, live sessions and saved workouts.
  The `+` in the exercise picker adds that movement to the current session or plan.
- **Rest and notes:** tap the rest timer row in the exercise detail or during
  a workout. Set a custom interval in seconds, select Off or use the global
  default. Changes and notes are saved immediately for future sessions.
  The high and low pulley overhead triceps extensions are separate exercises.
- **Workout timers:** elapsed workout time stays visible beside the rest
  countdown. The standalone iOS app plays the end-of-rest chime as media,
  mixed with your music, even in Silent mode. Adjust media volume or set it
  to zero to mute the chime. Skip, finishing or discarding cancels the sound;
  a new rest replaces the old one. Notification permission is only needed for
  the silent **Rest complete** banner. Tap it to return to the workout.
- **Live Activity (standalone iOS app):** the Lock Screen and expanded Dynamic
  Island show the first unchecked set in workout order. If its fields are blank,
  `Last` shows the previous set of the same exercise when available. The clock
  counts down during rest and otherwise shows workout time. iOS can briefly
  keep `0:00` on screen until it refreshes the activity. Tap to resume the workout.
  Saving or discarding ends the activity. If disabled, enable Live Activities
  in iPhone Settings → Apps → Slop Gym. Expo Go and web use the in-app timer.
- **Progress:** one point represents one workout. The charts show the highest
  weight, total volume (sum of kg × reps) and total reps for checked sets.
  Change compares the last and first observations in the selected range.
  A trophy marks a new all-time high for max weight, total reps or volume.
  The first session sets the baseline; ties do not count. Records update live
  during a session and are recalculated from saved sets after deletion.
- **Measurements:** enter body weight in kg and any circumferences in cm.
  Leave unmeasured fields blank. Tap a measurement for its chart and history.
- **Settings → Delete all data:** after confirmation, the local journal returns
  to its initial state, including the built-in exercises, starter plans and
  90-second timer. This removes imported entries as well as manual ones. The
  original CSV in Files and your Hevy account are unaffected.

## Code and checks

- `App.tsx`, `src/Home.tsx`: navigation, workout log and plans.
- `src/Session.tsx`: logging, drafts and rest timer.
- `src/workoutActivity.ts`, `src/liveActivity.ts`, `native/`: next-set selection,
  ActivityKit sync and the WidgetKit extension generated via the Expo config plugin.
- `src/database.ts`, `src/migration.ts`: local `forma.db` schema, queries and
  upgrade of legacy Czech exercise names. The database filename is retained
  for existing installations.
- `src/Progress.tsx`, `src/Measurements.tsx`, `src/Chart.tsx`: exercise and body trends.
- `src/illustrations.ts`, `src/ExerciseImage.tsx`: bundled thumbnails and static exercise illustrations.
- `src/ExercisePreferences.tsx`: persistent rest timers and notes per exercise.

```sh
npm run typecheck
npm test
npm run web                    # local Chrome preview
npx expo export --platform ios # bundle check, not a signed build
```

The workflow draws on [Hevy's previous values](https://www.hevyapp.com/features/track-exercises/),
[exercise statistics](https://www.hevyapp.com/features/gym-performance/) and
[Strong's rest timer](https://help.strongapp.io/article/231-rest-timer).

## Exercise illustrations

109 of the 137 built-in exercises use [Open Exercise Illustrations by Marvin Nazari](https://github.com/MarvinNazari/exercise-images/tree/2786aefa4b36a08faeca8114e0d1eb0af3ef6732)
([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)). The source frames
are bundled in `assets/exercises` as small thumbnails and static start/end pairs or single poses
for offline use. Exercises without a matching illustration are shown as text only.

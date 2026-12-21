import { useCallback, useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { Dumbbell, FileInput, FileOutput, Ruler, Trash2 } from 'lucide-react-native';
import { deleteAllData, initialize, saveDraft, settings, startWorkout } from './src/database';
import type { Plan, Workout } from './src/model';
import { Button, Chip, color, confirmAction, Header, notify, Page, pressed, ui } from './src/ui';
import HevyImport from './src/HevyImportScreen';
import CsvExportScreen from './src/CsvExportScreen';
import Home, { WorkoutDetail } from './src/Home';
import PlanEditor from './src/PlanEditor';
import Exercises from './src/Exercises';
import Session from './src/Session';
import Measurements from './src/Measurements';
import { syncActivity, useWorkoutActivity } from './src/liveActivity';

const tabs = [
  { name: 'Workouts', Icon: Dumbbell },
  { name: 'Measurements', Icon: Ruler },
] as const;

function Settings({ back }: { back: () => void }) {
  const db = useSQLiteContext();
  const [rest, setRest] = useState(() => settings(db).rest);
  const [screen, open] = useState<'import' | 'export'>();
  if (screen === 'import') return <HevyImport back={() => open(undefined)} />;
  if (screen === 'export') return <CsvExportScreen back={() => open(undefined)} />;

  function reset() {
    confirmAction('Delete all Slop Gym data?', 'Delete all data', () => {
      try {
        deleteAllData(db);
      } catch {
        return notify('Could not reset Slop Gym. Your data was not deleted.');
      }
      syncActivity(null);
      back();
    }, true, 'This permanently deletes all workouts, drafts, measurements, custom exercises, plans and notes on this device. Starter plans and default settings will be restored. This cannot be undone.');
  }

  return (
    <Page>
      <Header title="Settings" back={back} />
      <Text style={ui.label}>Default rest timer</Text>
      <Text style={ui.detail}>Starts when you check off a set. You can override this for individual exercises.</Text>
      <View style={[ui.row, { flexWrap: 'wrap' }]}>
        {[0, 30, 60, 90, 120, 180].map(n => (
          <Chip key={n} label={n ? `${n}s` : 'Off'} selected={rest === n} onPress={() => {
            db.runSync('UPDATE settings SET rest = ?', n);
            setRest(n);
          }} />
        ))}
      </View>
      <Text style={ui.label}>Exercise charts</Text>
      <Text style={ui.detail}>Each point represents one saved workout. Only completed sets count.
        Volume is the sum of weight × reps. For bodyweight movements, enter added weight or 0 kg.</Text>
      <View style={{ gap: 10 }}>
        <Text style={ui.label}>Your data</Text>
        <Button kind="light" label="Import from Hevy" icon={FileInput} onPress={() => open('import')} />
        <Button kind="light" label="Export CSV" icon={FileOutput} onPress={() => open('export')} />
        <Text style={ui.detail}>Data stored locally in SQLite.</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={reset}
        style={s => [ui.button, { backgroundColor: color.panel }, pressed(s)]}>
        <Trash2 size={18} color="#f29b98" />
        <Text style={[ui.label, { color: '#f29b98' }]}>Delete all data</Text>
      </Pressable>
    </Page>
  );
}

type Screen = 'session' | 'settings' | 'exercises' | { plan: Plan } | { workout: Workout };

function Journal() {
  const db = useSQLiteContext();
  const [tab, setTab] = useState<typeof tabs[number]['name']>('Workouts');
  const [screen, open] = useState<Screen>();
  const back = () => open(undefined);
  const { draft } = settings(db);
  const resume = useCallback(() => {
    setTab('Workouts');
    open('session');
  }, []);
  useWorkoutActivity(db, resume);

  function start(plan?: Plan) {
    if (draft && plan) return notify('Finish or discard your current workout first.');
    if (!draft) {
      const session = startWorkout(db, plan);
      saveDraft(db, session);
      syncActivity(session);
    }
    open('session');
  }

  if (screen === 'session' && draft) return <Session initial={draft} close={back} />;
  if (screen === 'settings') return <Settings back={back} />;
  if (screen === 'exercises') return <Exercises back={back} />;
  if (typeof screen === 'object') {
    if ('plan' in screen) return <PlanEditor initial={screen.plan} back={back} />;
    return <WorkoutDetail workout={screen.workout} back={back} />;
  }

  return (
    <>
      {tab === 'Workouts' ?
        <Home draft={draft} start={start} edit={plan => open({ plan })} view={workout => open({ workout })}
          library={() => open('exercises')} settings={() => open('settings')} /> :
        <Measurements />}
      <View style={styles.tabs}>
        {tabs.map(({ name, Icon }) => {
          const active = name === tab;
          const tint = active ? color.green : color.muted;
          return (
            <Pressable key={name} onPress={() => setTab(name)}
              style={[ui.row, ui.grow, styles.tab, active && { borderTopColor: color.green }]}
              accessibilityRole="tab" accessibilityState={{ selected: active }}>
              <Icon size={18} strokeWidth={1.7} color={tint} />
              <Text style={[ui.link, { color: tint }]}>{name}</Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider style={{ backgroundColor: color.bg }}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.frame}>
        <SQLiteProvider databaseName="forma.db" onInit={initialize}>
          <Journal />
        </SQLiteProvider>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: color.bg },
  tabs: { backgroundColor: color.bg, flexDirection: 'row' },
  tab: { justifyContent: 'center', borderTopWidth: 2, borderTopColor: color.line, minHeight: 60 },
});

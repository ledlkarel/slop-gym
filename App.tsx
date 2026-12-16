import { useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { Dumbbell, FileInput, Ruler } from 'lucide-react-native';
import { initialize, saveDraft, settings, startWorkout } from './src/database';
import type { Plan, Workout } from './src/model';
import { Button, Chip, color, Header, notify, Page, ui } from './src/ui';
import HevyImport from './src/HevyImportScreen';
import Home, { WorkoutDetail } from './src/Home';
import PlanEditor from './src/PlanEditor';
import Exercises from './src/Exercises';
import Session from './src/Session';
import Measurements from './src/Measurements';

const tabs = [
  { name: 'Workouts', Icon: Dumbbell },
  { name: 'Measurements', Icon: Ruler },
] as const;

function Settings({ back }: { back: () => void }) {
  const db = useSQLiteContext();
  const [rest, setRest] = useState(() => settings(db).rest);
  const [importing, setImporting] = useState(false);
  if (importing) return <HevyImport back={() => setImporting(false)} />;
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
        <Button kind="light" label="Import from Hevy" icon={FileInput} onPress={() => setImporting(true)} />
        <Text style={ui.detail}>Data stored locally in SQLite.</Text>
      </View>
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

  function start(plan?: Plan) {
    if (draft && plan) return notify('Finish or discard your current workout first.');
    if (!draft) saveDraft(db, startWorkout(db, plan));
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

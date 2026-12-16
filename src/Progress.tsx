import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { progress } from './database';
import { date, kg, time } from './model';
import { Button, Header, Page, Records, Section, ui } from './ui';
import ExercisePreferences from './ExercisePreferences';
import Chart, { Range } from './Chart';
import ExerciseImage from './ExerciseImage';

type Props = { name: string; back: () => void; add?: (name: string) => void };
export default function Progress({ name, back, add }: Props) {
  const db = useSQLiteContext();
  const [days, setDays] = useState(0);
  const all = useMemo(() => progress(db, name), [db, name]);
  const points = all.filter(p => !days || p.start >= Date.now() - days * 86400000);
  const sets = useMemo(() => db.getAllSync<{ workout: number; weight: number; reps: number }>(
    'SELECT workout, weight, reps FROM sets WHERE exercise = ? ORDER BY id', name
  ), [db, name]);

  return (
    <Page>
      <Header title={name} back={back} />
      <ExerciseImage name={name} />
      <ExercisePreferences name={name} />
      {add && <Button label="Add exercise" onPress={() => add(name)} />}
      <Section title="Progress" />
      <Range days={days} change={setDays} />
      {!points.length ? (
        <Text style={ui.detail}>{all.length ? 'No entries in this range.' :
          'Complete this exercise to track max weight, volume and reps.'}</Text>
      ) : (
        <>
          <Chart title="Max weight" unit="kg" showBest points={points.map(p => ({ start: p.start, value: p.maxWeight }))} />
          <Chart title="Total volume" unit="kg" showBest points={points.map(p => ({ start: p.start, value: p.volume }))} />
          <Chart title="Total reps" unit="reps" showBest points={points.map(p => ({ start: p.start, value: p.reps }))} />
          <View>
            <Section title="Exercise history" />
            {points.slice().reverse().map(point => (
              <View key={point.id} style={[ui.item, { gap: 5 }]}>
                <Text style={ui.label}>{date(point.start)} · {time(point.start)}</Text>
                <Records records={point.records} />
                <Text style={ui.detail}>
                  {sets.filter(s => s.workout === point.id).map(s => `${kg(s.weight)} × ${s.reps}`).join('  /  ')}
                </Text>
                <Text style={ui.detail}>{kg(point.volume)} total · {point.reps} reps</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </Page>
  );
}

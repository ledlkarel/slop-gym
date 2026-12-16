import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ArrowUpRight, ChevronRight, Play, Plus, Search, Settings2, Trash2 } from 'lucide-react-native';
import { history, plans, progress, workoutSets } from './database';
import { count, date, kg, setCount, time, type Draft, type Plan, type Workout } from './model';
import { Button, color, confirmAction, Header, IconButton, mono, Page, pressed, Records, Section, ui } from './ui';
import Progress from './Progress';

type Props = {
  draft: Draft | null;
  start: (plan?: Plan) => void;
  edit: (plan: Plan) => void;
  view: (workout: Workout) => void;
  library: () => void;
  settings: () => void;
};

export default function Home({ draft, start, edit, view, library, settings }: Props) {
  const db = useSQLiteContext();
  const routines = plans(db);
  const log = history(db);
  const [limit, setLimit] = useState(3);
  return (
    <Page>
      <Header title="Workouts">
        <IconButton icon={Settings2} label="Settings" onPress={settings} />
      </Header>
      <View style={{ gap: 10 }}>
        <Button label={draft ? 'Resume workout' : 'Start workout'} icon={draft ? Play : Plus} onPress={() => start()} />
        <Button kind="light" icon={Search} label="Exercise library" onPress={library} />
      </View>
      <View>
        <Section title="Workout log">
          <Text style={ui.detail}>{count(log.length, 'workout')}</Text>
        </Section>
        {log.length === 0 && (
          <Text style={[ui.detail, ui.item, { paddingVertical: 18 }]}>No workouts logged yet.</Text>
        )}
        {log.slice(0, limit).map(workout => (
          <Pressable key={workout.id} onPress={() => view(workout)} style={s => [ui.item, ui.between, pressed(s)]}>
            <View style={[ui.grow, { gap: 3 }]}>
              <Text style={ui.detail}>{date(workout.start)}  {time(workout.start)}</Text>
              <Text style={ui.label}>{workout.name}</Text>
              <Text style={ui.detail}>
                {Math.max(1, Math.round((workout.end - workout.start) / 60000))} min · {setCount(workout.sets)} · {kg(workout.volume)}
              </Text>
            </View>
            <ChevronRight color={color.muted} size={18} />
          </Pressable>
        ))}
        {log.length > 3 && (
          <View style={[ui.between, { marginTop: 16 }]}>
            {limit < log.length && (
              <Pressable hitSlop={9} onPress={() => setLimit(limit + 10)}>
                <Text style={ui.link}>+ Older workouts</Text>
              </Pressable>
            )}
            {limit > 3 && (
              <Pressable hitSlop={9} onPress={() => setLimit(3)}>
                <Text style={ui.detail}>Show less</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
      <View>
        <Section title="Plans">
          <Pressable hitSlop={9} onPress={() => edit({ name: '', items: [] })} style={pressed}>
            <Text style={ui.link}>+ New plan</Text>
          </Pressable>
        </Section>
        {routines.map((plan, i) => (
          <View key={plan.id} style={[ui.item, ui.row]}>
            <Pressable onPress={() => edit(plan)} style={s => [ui.row, ui.grow, { gap: 15 }, pressed(s)]}>
              <Text style={[ui.detail, { fontFamily: mono, color: color.dim }]}>{String(i + 1).padStart(2, '0')}</Text>
              <View style={[ui.grow, { gap: 4 }]}>
                <Text style={ui.label}>{plan.name}</Text>
                <Text style={ui.detail}>
                  {count(plan.items.length, 'exercise')} · {setCount(plan.items.reduce((sum, item) => sum + item.count, 0))}
                </Text>
              </View>
            </Pressable>
            <Pressable accessibilityLabel={'Start ' + plan.name} onPress={() => start(plan)} hitSlop={5}
              style={s => [{ padding: 12, borderRadius: 24, backgroundColor: color.active }, pressed(s)]}>
              <Play size={16} color={color.green} fill={color.green} style={{ marginLeft: 2 }} />
            </Pressable>
          </View>
        ))}
      </View>
    </Page>
  );
}

export function WorkoutDetail({ workout, back }: { workout: Workout; back: () => void }) {
  const db = useSQLiteContext();
  const [exercise, setExercise] = useState('');
  const sets = workoutSets(db, workout.id);
  const names = [...new Set(sets.map(set => set.name))];
  if (exercise) return <Progress name={exercise} back={() => setExercise('')} />;

  function remove() {
    confirmAction('Delete this workout and all its sets?', 'Delete', () => {
      db.runSync('DELETE FROM workouts WHERE id = ?', workout.id);
      back();
    }, true);
  }
  return (
    <Page>
      <Header title={workout.name} back={back}>
        <IconButton label="Delete workout" icon={Trash2} onPress={remove} />
      </Header>
      <Text style={ui.detail}>{date(workout.start)} · {time(workout.start)} – {time(workout.end)}</Text>
      <Text style={ui.label}>{setCount(workout.sets)} · {workout.reps} reps · {kg(workout.volume)}</Text>
      {!!workout.note && <Text style={ui.detail}>{workout.note}</Text>}
      {names.map(name => (
        <Pressable key={name} onPress={() => setExercise(name)} style={s => [ui.card, pressed(s)]}>
          <View style={ui.between}>
            <Text style={[ui.label, ui.grow]}>{name}</Text>
            <ArrowUpRight color={color.muted} size={19} />
          </View>
          <Records records={progress(db, name).find(p => p.id === workout.id)?.records ?? []} />
          {sets.filter(set => set.name === name).map((set, i) => (
            <Text key={i} style={ui.detail}>Set {i + 1}   {kg(set.weight)} × {set.reps}</Text>
          ))}
        </Pressable>
      ))}
    </Page>
  );
}

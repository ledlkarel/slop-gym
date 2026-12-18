import { useEffect, useMemo, useState } from 'react';
import { AppState, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ArrowUpRight, Check, ChevronDown, Plus, Trash2, X } from 'lucide-react-native';
import { exerciseSettings, finishWorkout, lastWorkoutSets, previousSets, progress, saveDraft, settings } from './database';
import { bestStats, clock, completed, entryLabel, kg, liveStats, movement, newRecords, parseSet, setCount } from './model';
import type { Draft, Movement, SetInput } from './model';
import { Button, color, confirmAction, IconButton, mono, notify, Page, Records, ui } from './ui';
import ExercisePreferences from './ExercisePreferences';
import { Thumbnail } from './ExerciseImage';
import Exercises from './Exercises';
import Progress from './Progress';
import ReorderExercises from './ReorderExercises';
import { syncActivity } from './liveActivity';

function Timers({ start, until, skip }: { start: number; until: number; skip: () => void }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 1000);
    const state = AppState.addEventListener('change', tick);
    const expiry = until > Date.now() ? setTimeout(tick, until - Date.now()) : undefined;
    return () => {
      state.remove();
      clearInterval(timer);
      clearTimeout(expiry);
    };
  }, [until]);
  const current = Math.max(now, Date.now());
  const resting = until > current;
  return (
    <View style={[ui.row, ui.grow, { flexWrap: 'wrap', gap: 12 }]}>
      <View>
        <Text style={ui.detail}>Workout</Text>
        <Text style={[ui.label, styles.time]}>
          {clock(Math.max(0, Math.floor((current - start) / 1000)))}
        </Text>
      </View>
      {resting && (
        <View style={[ui.row, { gap: 8 }]}>
          <View>
            <Text style={ui.detail}>Rest</Text>
            <Text style={[ui.label, styles.time, { color: color.green }]}>
              {clock(Math.ceil((until - current) / 1000))}
            </Text>
          </View>
          <Pressable accessibilityRole="button" hitSlop={6} onPress={skip}>
            <Text style={ui.link}>Skip</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

type MovementProps = {
  item: Movement;
  open: () => void;
  update: (sets: SetInput[], rest?: boolean) => void;
};

const fieldLabels = { weight: 'kg', reps: 'Reps', seconds: 'Seconds', metres: 'Metres' };

function MovementCard({ item, open, update }: MovementProps) {
  const db = useSQLiteContext();
  const previous = useMemo(() => previousSets(db, item.name), [db, item.name]);
  const best = useMemo(() => bestStats(progress(db, item.name)), [db, item.name]);
  const { sets } = item;
  const timed = sets[0].seconds !== undefined;
  const distance = sets[0].metres !== undefined;
  const fields: (keyof typeof fieldLabels)[] = [
    timed ? 'seconds' : 'weight', ...(distance ? ['metres' as const] : timed ? [] : ['reps' as const]),
  ];

  function change(index: number, patch: Partial<SetInput>) {
    const next = sets.map((set, i) => i === index ? { ...set, ...patch } : set);
    update(next, patch.done);
  }

  function toggle(index: number) {
    Keyboard.dismiss();
    if (!parseSet(sets[index])) return notify(timed || distance ? 'Check the values for this set.' :
      'Enter a weight in kg (0 is valid) and a positive whole number of reps.');
    change(index, { done: !sets[index].done });
  }

  function add() {
    const last = sets[sets.length - 1];
    update([...sets, { ...last, done: false }]);
  }

  const remove = () => confirmAction(`Remove ${item.name}?`, 'Remove', () => update([]), true);

  return (
    <View style={ui.card}>
      <View style={ui.between}>
        <Pressable style={[ui.row, ui.grow]} hitSlop={8} onPress={open}>
          <Thumbnail name={item.name} />
          <Text style={[ui.label, { flexShrink: 1 }]}>{item.name}</Text>
          <ArrowUpRight size={16} color={color.muted} />
        </Pressable>
        <Pressable accessibilityLabel="Remove exercise" hitSlop={10} onPress={remove}>
          <Trash2 color={color.muted} size={19} />
        </Pressable>
      </View>
      <ExercisePreferences name={item.name} />
      <Records records={newRecords(liveStats(sets), best)} />
      <View style={styles.line}>
        <Text style={[ui.detail, styles.index]}>#</Text>
        <Text style={[ui.detail, styles.previous]}>Previous</Text>
          {fields.map(field => <Text key={field} style={[ui.detail, styles.column]}>{fieldLabels[field]}</Text>)}
        <View style={{ width: 40 }} />
      </View>
      {sets.map((set, i) => (
        <View key={i} style={styles.line}>
          <View style={[ui.row, styles.index]}>
            <Text style={ui.detail}>{i + 1}</Text>
            {sets.length > 1 && (
              <Pressable hitSlop={6} accessibilityLabel={`Remove set ${i + 1}`}
                onPress={() => {
                  const drop = () => update(sets.filter((_, n) => n !== i));
                  if (set.done) confirmAction('Remove completed set?', 'Remove', drop, true);
                  else drop();
                }}>
                <X color={color.muted} size={18} />
              </Pressable>
            )}
          </View>
          <Text style={[ui.detail, styles.previous]}>
            {previous[i] ? entryLabel(previous[i]) : '—'}
          </Text>
          {fields.map(field => (
            <TextInput key={field} keyboardAppearance="dark" accessibilityLabel={`${field === 'weight' ? 'Weight' : fieldLabels[field]} ${i + 1}`}
              style={[styles.field, styles.column, set.done && styles.done]}
              inputMode={field === 'weight' || field === 'metres' ? 'decimal' : 'numeric'}
              maxLength={field === 'reps' ? 4 : 8} selectTextOnFocus value={set[field]}
              onChangeText={value => change(i, { [field]: value, done: false })} />
          ))}
          <Pressable accessibilityRole="checkbox" aria-checked={set.done} accessibilityState={{ checked: set.done }}
            accessibilityLabel={`Set ${i + 1}`} onPress={() => toggle(i)}
            style={[styles.check, set.done && { backgroundColor: color.green }]}>
            <Check size={21} color={set.done ? color.bg : color.dim} />
          </Pressable>
        </View>
      ))}
      <Button kind="light" icon={Plus} label="Add set" onPress={add} />
    </View>
  );
}

type Props = { initial: Draft; close: () => void };
export default function Session({ initial, close }: Props) {
  const db = useSQLiteContext();
  const [draft, setDraft] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [detail, setDetail] = useState('');
  const rest = useMemo(() => settings(db).rest, [db]);
  if (detail) return <Progress name={detail} back={() => setDetail('')} />;

  function change(patch: Partial<Draft>) {
    const next = { ...draft, ...patch };
    saveDraft(db, next);
    setDraft(next);
    syncActivity(next);
  }

  function update(name: string, sets: SetInput[], startRest?: boolean) {
    const movements = draft.movements.map(m => m.name === name ? { ...m, sets } : m);
    change({
      movements: movements.filter(m => m.sets.length),
      restUntil: startRest ? Date.now() + (exerciseSettings(db, name).rest ?? rest) * 1000 : draft.restUntil,
    });
  }

  function discard() {
    confirmAction('Discard this workout?', 'Discard', () => {
      saveDraft(db, null);
      syncActivity(null);
      close();
    }, true);
  }

  function finish() {
    const count = completed(draft).length;
    if (count === 0) return notify('Check off at least one set first.');
    confirmAction(`Save workout? Only checked sets will be logged (${count}).`, 'Save', () => {
      try {
        finishWorkout(db, draft);
        syncActivity(null);
        close();
      } catch {
        notify('Could not save your workout. Please try again.');
      }
    });
  }

  if (adding) return (
    <Exercises back={() => setAdding(false)} exclude={draft.movements.map(m => m.name)}
      select={name => {
        change({ movements: [...draft.movements, movement(name, lastWorkoutSets(db, name))] });
        setAdding(false);
      }} />
  );

  const done = completed(draft);
  const volume = done.reduce((sum, set) => sum + set.weight * set.reps, 0);
  return (
    <>
      <View style={[ui.row, { paddingHorizontal: 12, paddingVertical: 8, gap: 8 }]}>
        <IconButton icon={ChevronDown} label="Minimize workout" onPress={close} />
        <Timers start={draft.start} until={draft.restUntil} skip={() => change({ restUntil: 0 })} />
        <ReorderExercises compact items={draft.movements} apply={movements => change({ movements })} />
        <Button label="Finish" onPress={finish} />
      </View>
      <Page>
        <TextInput keyboardAppearance="dark" style={ui.heading} value={draft.name} onChangeText={name => change({ name })}
          maxLength={50} placeholder="Workout name" placeholderTextColor={color.muted} />
        <Text style={ui.detail}>{setCount(done.length)} · {kg(volume)}</Text>
        {draft.movements.length === 0 &&
          <Text style={ui.detail}>Add an exercise, enter weight and reps, then check off each set. Use 0 kg for bodyweight.</Text>}
        {draft.movements.map(item =>
          <MovementCard key={item.name} item={item} open={() => setDetail(item.name)}
            update={(sets, pause) => update(item.name, sets, pause)} />
        )}
        <Button icon={Plus} label="Add exercise" onPress={() => setAdding(true)} />
        <Button label="Discard workout" kind="danger" onPress={discard} />
      </Page>
    </>
  );
}

const styles = StyleSheet.create({
  time: { fontVariant: ['tabular-nums'] },
  line: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  index: { width: 39, gap: 4, justifyContent: 'space-between' },
  previous: { flex: 1.4 },
  column: { flex: 1, textAlign: 'center' },
  field: { minWidth: 0, fontFamily: mono, fontSize: 16, height: 42, borderRadius: 5, backgroundColor: color.bg, color: color.ink },
  done: { backgroundColor: color.active, color: color.green },
  check: { width: 40, height: 42, backgroundColor: color.bg, alignItems: 'center', justifyContent: 'center', borderRadius: 5 },
});

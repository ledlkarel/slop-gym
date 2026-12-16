import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { savePlan } from './database';
import { setCount, type Plan } from './model';
import { Button, IconButton, color, confirmAction, Header, notify, Page, ui } from './ui';
import Exercises from './Exercises';
import Progress from './Progress';
import ReorderExercises from './ReorderExercises';

export default function PlanEditor({ initial, back }: { initial: Plan; back: () => void }) {
  const db = useSQLiteContext();
  const [plan, setPlan] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [exercise, setExercise] = useState('');
  if (exercise) return <Progress name={exercise} back={() => setExercise('')} />;

  function changeCount(name: string, count: number) {
    const items = plan.items.map(item => item.name === name ? { name, count } : item);
    setPlan({ ...plan, items: items.filter(item => item.count > 0) });
  }

  function save() {
    if (!plan.name.trim()) return notify('Enter a plan name.');
    if (!plan.items.length) return notify('Add at least one exercise.');
    savePlan(db, plan);
    back();
  }

  function remove() {
    confirmAction('Delete plan? Your workout log will be kept.', 'Delete', () => {
      db.runSync('DELETE FROM plans WHERE id = ?', plan.id!);
      back();
    }, true);
  }

  if (adding) return (
    <Exercises back={() => setAdding(false)} exclude={plan.items.map(i => i.name)}
      select={name => {
        setPlan({ ...plan, items: [...plan.items, { name, count: 3 }] });
        setAdding(false);
      }} />
  );

  return (
    <Page>
      <Header title={plan.id ? 'Edit plan' : 'New plan'} back={back}>
        {plan.id && <IconButton label="Delete plan" icon={Trash2} onPress={remove} />}
      </Header>
      <TextInput keyboardAppearance="dark" style={ui.input} placeholder="Plan name" placeholderTextColor={color.muted}
        maxLength={50} value={plan.name} onChangeText={name => setPlan({ ...plan, name })} />
      <View style={ui.between}>
        <Text style={ui.heading}>Exercises</Text>
        <ReorderExercises items={plan.items} apply={items => setPlan({ ...plan, items })} />
      </View>
      {plan.items.map(({ name, count }) => (
        <View key={name} style={[ui.card, ui.row]}>
          <Pressable style={ui.grow} onPress={() => setExercise(name)}>
            <Text style={ui.label}>{name} ↗</Text>
            <Text style={ui.detail}>{setCount(count)}</Text>
          </Pressable>
          <IconButton label="Decrease sets" icon={Minus} onPress={() => changeCount(name, Math.max(1, count - 1))} />
          <IconButton label="Increase sets" icon={Plus} onPress={() => changeCount(name, count + 1)} />
          <IconButton label="Remove exercise" icon={Trash2} onPress={() => changeCount(name, 0)} />
        </View>
      ))}
      <Button label="Add exercise" kind="light" icon={Plus} onPress={() => setAdding(true)} />
      <Button label="Save plan" onPress={save} />
    </Page>
  );
}

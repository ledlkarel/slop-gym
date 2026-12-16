import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ChevronRight, Plus, Search } from 'lucide-react-native';
import { catalog } from './catalog';
import { addExercise, exercises } from './database';
import { searchKey } from './model';
import { Button, Chip, color, Header, IconButton, notify, Page, pressed, ui } from './ui';
import { illustration } from './illustrations';
import Progress from './Progress';

type Props = {
  select?: (name: string) => void;
  back: () => void;
  exclude?: string[];
};

function Thumbnail({ name }: { name: string }) {
  const source = illustration(name);
  return source ? (
    <Image source={source.thumb} style={{ width: 56, height: 56, borderRadius: 10 }} />
  ) : null;
}

export default function Exercises({ select, back, exclude = [] }: Props) {
  const db = useSQLiteContext();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('All');
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState('');
  const all = useMemo(() => exercises(db), [db, creating]);
  if (detail) return <Progress name={detail} back={() => setDetail('')} add={select} />;

  function create() {
    const name = query.trim();
    if (!name) return notify('Enter an exercise name.');
    if (all.some(e => searchKey(e.name) === searchKey(name))) return notify('This exercise already exists.');
    addExercise(db, { name, muscle: muscle === 'All' ? 'Other' : muscle });
    setCreating(false);
    setQuery('');
    if (select) select(name);
    else setDetail(name);
  }

  if (creating) return (
    <Page>
      <Header title="New exercise" back={() => setCreating(false)} />
      <TextInput autoFocus keyboardAppearance="dark" style={ui.input} value={query} onChangeText={setQuery}
        placeholder="Exercise name" placeholderTextColor={color.muted} maxLength={70} />
      <Text style={ui.label}>Muscle group</Text>
      <View style={[ui.row, { flexWrap: 'wrap' }]}>
        {Object.keys(catalog).map(group => (
          <Chip key={group} label={group} selected={group === (muscle === 'All' ? 'Other' : muscle)}
            onPress={() => setMuscle(group)} />
        ))}
      </View>
      <Button label="Create exercise" onPress={create} />
    </Page>
  );

  const visible = all.filter(e => (muscle === 'All' || muscle === e.muscle) &&
    !exclude.includes(e.name) && searchKey(e.name).includes(searchKey(query)));
  return (
    <Page>
      <Header title={select ? 'Add exercise' : 'Exercise library'} back={back}>
        <IconButton label="New exercise" icon={Plus} onPress={() => setCreating(true)} />
      </Header>
      <View style={[ui.row, ui.input]}>
        <Search color={color.muted} size={20} />
        <TextInput keyboardAppearance="dark" style={[ui.grow, { minWidth: 0, fontSize: 16, color: color.ink }]} placeholder="Search exercises"
          placeholderTextColor={color.muted} value={query} onChangeText={setQuery} maxLength={70} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ui.row}
        keyboardShouldPersistTaps="handled">
        {['All', ...Object.keys(catalog)].map(group =>
          <Chip key={group} label={group} selected={muscle === group} onPress={() => setMuscle(group)} />
        )}
      </ScrollView>
      {visible.length === 0 && <>
        <Text style={ui.detail}>No matching exercises.</Text>
        <Button label="New exercise" kind="light" icon={Plus} onPress={() => setCreating(true)} />
      </>}
      {visible.length > 0 && (
        <View style={[ui.card, { gap: 0, paddingVertical: 0 }]}>
          {visible.map((exercise, index) => (
            <View key={exercise.name} style={[ui.between, { borderTopColor: color.line, borderTopWidth: index ? 1 : 0 }]}>
              <Pressable onPress={() => setDetail(exercise.name)}
                style={s => [ui.grow, ui.row, { paddingVertical: 12 }, pressed(s)]}>
                <Thumbnail name={exercise.name} />
                <View style={ui.grow}>
                  <Text style={ui.label}>{exercise.name}</Text>
                  <Text style={ui.detail}>{exercise.muscle}</Text>
                </View>
              </Pressable>
              {select ? <IconButton icon={Plus} label={'Add ' + exercise.name} onPress={() => select(exercise.name)} /> :
                <IconButton icon={ChevronRight} label={'View ' + exercise.name} onPress={() => setDetail(exercise.name)} />}
            </View>
          ))}
        </View>
      )}
    </Page>
  );
}

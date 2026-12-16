import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { getDocumentAsync, type DocumentPickerAsset } from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useSQLiteContext } from 'expo-sqlite';
import { CheckCircle, ChevronRight, FileInput } from 'lucide-react-native';
import { parseHevy, type HevyData } from './hevy';
import { previewHevy, saveHevy } from './hevyImport';
import { count, date, searchKey, setCount } from './model';
import { Button, color, Header, Page, pressed, ui } from './ui';

async function readExport(asset: DocumentPickerAsset) {
  const copy = asset.file ? undefined : new File(asset.uri);
  try {
    if ((asset.size ?? copy?.size ?? 0) > 15 * 1024 * 1024) throw new Error('Choose a CSV smaller than 15 MB.');
    return await (asset.file ?? copy!).text();
  } finally {
    if (asset.file) URL.revokeObjectURL(asset.uri);
    else if (copy?.exists) copy.delete(); // DocumentPicker cache copy only
  }
}

function MatchExercise({ source, existing, select, back }: {
  source: string; existing: string[]; select: (name: string) => void; back: () => void;
}) {
  const [query, setQuery] = useState('');
  return (
    <Page>
      <Header title="Match exercise" back={back} />
      <Text style={ui.label}>{source}</Text>
      {!existing.some(name => searchKey(name) === searchKey(source)) &&
        <Button kind="light" label="Keep as custom exercise" onPress={() => select(source)} />}
      <TextInput value={query} onChangeText={setQuery} style={ui.input} placeholder="Find an existing exercise"
        placeholderTextColor={color.muted} keyboardAppearance="dark" />
      <View>
        {existing.filter(name => searchKey(name).includes(searchKey(query))).map(name => (
          <Pressable key={name} onPress={() => select(name)} style={s => [ui.item, pressed(s)]}>
            <Text style={ui.label}>{name}</Text>
          </Pressable>
        ))}
      </View>
    </Page>
  );
}

function Review({ data, filename, cancel, done }: {
  data: HevyData; filename: string; cancel: () => void; done: (summary: string) => void;
}) {
  const db = useSQLiteContext();
  const [warmups, setWarmups] = useState(false);
  const [overrides, setOverrides] = useState(new Map<string, string>());
  const [editing, setEditing] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState(false);
  const preview = useMemo(() => previewHevy(db, data, warmups), [db, data, warmups]);
  const { existing, workouts, measurements, sets, duplicates } = preview;
  const matches = new Map(preview.matches);
  for (const [source, target] of overrides) if (matches.has(source)) matches.set(source, target);
  const custom = new Set([...matches.values()].filter(name => !existing.includes(name)));
  const dates = [...workouts, ...measurements].map(item => item.start).sort((a, b) => a - b);
  const isWorkout = data.kind === 'workouts';
  const summary = isWorkout ? `${count(workouts.length, 'workout')} · ${setCount(sets)}` :
    count(measurements.length, 'measurement');

  function save() {
    try {
      saveHevy(db, { ...preview, matches });
      done(summary);
    } catch {
      setError(true);
    }
  }

  if (editing) return <MatchExercise source={editing} existing={existing} back={() => setEditing('')}
    select={name => { setOverrides(new Map(overrides).set(editing, name)); setEditing(''); }} />;
  return (
    <Page>
      <Header title="Review import" back={cancel} />
      <View style={ui.card}>
        <Text style={ui.detail}>{filename}</Text>
        <Text style={ui.heading}>{dates.length ? summary : 'Nothing new to import'}</Text>
        {!!dates.length && <Text style={ui.detail}>{date(dates[0])} – {date(dates[dates.length - 1])}</Text>}
        {!!duplicates && <Text style={ui.detail}>Already logged: {count(duplicates, isWorkout ? 'workout' : 'measurement')}</Text>}
        {!!data.skipped && <Text style={ui.detail}>Skipped: {data.skipped} invalid or unsupported {isWorkout ? 'sets' : 'rows or values'}.</Text>}
        {!!data.ignored.length && <Text style={ui.detail}>Unsupported columns: {data.ignored.join(', ')}</Text>}
      </View>
      {!!data.warmups && <View style={ui.between}>
        <Text style={ui.label}>Include warm-up sets ({data.warmups})</Text>
        <Switch accessibilityLabel="Include warm-up sets" value={warmups} onValueChange={setWarmups}
          trackColor={{ true: color.green }} />
      </View>}
      {isWorkout ? <Text style={ui.detail}>Only sets with reps are supported. Blank weights count as 0 kg.
        Included sets count toward records. RPE, time, distance, supersets and exercise notes are omitted.</Text> :
        <Text style={ui.detail}>Values are saved in kg and cm. When both sides are recorded, their average is used.</Text>}
      {!!matches.size && <View style={{ gap: 8 }}>
        <Text style={ui.label}>Exercise matches</Text>
        <Text style={ui.detail}>{custom.size ? `${custom.size} new custom under Other. ` : ''}Tap a match to change it.</Text>
        <View style={ui.card}>
          {[...matches].filter(([, target]) => expanded || custom.has(target)).map(([source, target]) => (
            <Pressable key={source} onPress={() => setEditing(source)} style={s => [ui.between, pressed(s)]}>
              <View style={ui.grow}>
                <Text style={ui.detail}>{source}</Text>
                <Text style={ui.label}>{custom.has(target) ? 'New custom exercise' : target}</Text>
              </View>
              <ChevronRight size={18} color={color.muted} />
            </Pressable>
          ))}
          {[...matches.values()].some(name => !custom.has(name)) &&
            <Pressable onPress={() => setExpanded(!expanded)} hitSlop={6}>
              <Text style={ui.link}>{expanded ? 'Show less' : `Review all ${matches.size} matches`}</Text>
            </Pressable>}
        </View>
      </View>}
      {error && <Text style={ui.label}>Could not save. Nothing was added. Please select the file again.</Text>}
      {!!dates.length && !error && <Button label="Confirm import" onPress={save} />}
      <Button kind="light" label="Choose another file" onPress={cancel} />
    </Page>
  );
}

export default function HevyImportScreen({ back }: { back: () => void }) {
  const [selected, setSelected] = useState<{ data: HevyData; filename: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');

  async function pick() {
    setError('');
    setBusy(true);
    try {
      const result = await getDocumentAsync({ type: ['text/csv', 'text/plain'], copyToCacheDirectory: true, base64: false });
      if (result.canceled) return;
      const asset = result.assets[0];
      const csv = await readExport(asset);
      setSelected({ data: parseHevy(csv), filename: asset.name });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open this file. Try another CSV.');
    } finally {
      setBusy(false);
    }
  }

  if (selected) return <Review {...selected} cancel={() => setSelected(undefined)}
    done={text => { setSelected(undefined); setSummary(text); }} />;
  return (
    <Page>
      <Header title="Import from Hevy" back={back} />
      {summary ? <View style={ui.card}>
        <View style={ui.row}>
          <CheckCircle color={color.green} size={20} />
          <Text style={ui.label}>Import complete</Text>
        </View>
        <Text style={ui.detail}>{summary}</Text>
      </View> : <View style={ui.card}>
        <Text style={ui.label}>Export your history in Hevy</Text>
        <Text style={ui.detail}>Profile → Settings → Export &amp; Import Data → Export Data</Text>
        <Text style={ui.detail}>Choose Export Workouts or Export Measurements, then save the CSV to Files.</Text>
      </View>}
      <Text style={ui.detail}>Choose one CSV at a time. Review new entries before saving. Existing entries are skipped.
        Dates use your device’s local time.</Text>
      {error ? <Text accessibilityRole="alert" style={ui.label}>{error}</Text> : null}
      {busy ? <ActivityIndicator color={color.green} /> :
        <Button label={summary ? 'Import another CSV' : 'Choose CSV file'} icon={FileInput} onPress={pick} />}
      {!!summary && <Button label="Done" kind="light" onPress={back} />}
    </Page>
  );
}

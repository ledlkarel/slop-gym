import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ChevronRight, Plus, Trash2 } from 'lucide-react-native';
import { measurements, recordMeasurements } from './database';
import { date, metrics, parseMeasurement, time, unit, type Metric } from './model';
import { Button, color, confirmAction, Header, IconButton, notify, Page, pressed, Section, ui } from './ui';
import Chart, { Range } from './Chart';

function LogMeasurements({ back }: { back: () => void }) {
  const db = useSQLiteContext();
  const [form, setForm] = useState<Partial<Record<Metric, string>>>({});

  function save() {
    const entries = [];
    for (const metric of metrics) {
      const text = form[metric]?.trim();
      if (!text) continue;
      const value = parseMeasurement(text);
      if (!value) return notify(`${metric}: enter a positive number with up to two decimal places.`);
      entries.push({ metric, value });
    }
    if (!entries.length) return notify('Enter at least one measurement.');
    recordMeasurements(db, entries);
    back();
  }

  return (
    <Page>
      <Header title="Log measurements" back={back} />
      <Text style={ui.detail}>Fill in any values you measured today.</Text>
      {metrics.map(metric => (
        <View key={metric} style={ui.row}>
          <Text style={[ui.label, ui.grow]}>{metric}</Text>
          <TextInput style={[ui.input, { width: 112, textAlign: 'right' }]} accessibilityLabel={metric}
            placeholder="—" placeholderTextColor={color.dim} inputMode="decimal" keyboardAppearance="dark"
            value={form[metric] ?? ''} onChangeText={value => setForm({ ...form, [metric]: value })} />
          <Text style={ui.detail}>{unit(metric)}</Text>
        </View>
      ))}
      <Button label="Save measurements" onPress={save} />
    </Page>
  );
}

export default function Measurements() {
  const db = useSQLiteContext();
  const [logging, setLogging] = useState(false);
  const [selected, setSelected] = useState<Metric>();
  const [days, setDays] = useState(0);
  const [entries, setEntries] = useState(() => measurements(db));

  function remove(id: number) {
    confirmAction('Delete this measurement?', 'Delete', () => {
      db.runSync('DELETE FROM measurements WHERE id = ?', id);
      setEntries(measurements(db));
    }, true);
  }

  if (logging) return <LogMeasurements back={() => { setLogging(false); setEntries(measurements(db)); }} />;

  if (selected) {
    const points = entries.filter(e => e.metric === selected && (!days || e.start >= Date.now() - days * 86400000));
    return (
      <Page key={selected}>
        <Header title={selected} back={() => setSelected(undefined)} />
        <Range days={days} change={setDays} />
        {points.length ? <Chart title={selected} unit={unit(selected)} points={points} /> :
          <Text style={ui.detail}>No measurements in this range.</Text>}
        <Button label="Log measurements" icon={Plus} onPress={() => setLogging(true)} />
        <View>
          <Section title="History" />
          {points.slice().reverse().map(p => (
            <View style={[ui.item, ui.between]} key={p.id}>
              <Text style={ui.detail}>{date(p.start)} {time(p.start)}</Text>
              <Text style={ui.label}>{p.value} {unit(selected)}</Text>
              <IconButton icon={Trash2} label="Delete measurement" onPress={() => remove(p.id)} />
            </View>
          ))}
        </View>
      </Page>
    );
  }

  return (
    <Page>
      <Header title="Measurements" />
      <Button label="Log measurements" icon={Plus} onPress={() => setLogging(true)} />
      <View>
        <Section title="Latest values" />
        {metrics.map(metric => {
          const last = entries.filter(e => e.metric === metric).at(-1);
          return (
            <Pressable key={metric} style={s => [ui.item, ui.row, pressed(s)]}
              onPress={() => { setSelected(metric); setDays(0); }}>
              <Text style={[ui.label, ui.grow]}>{metric}</Text>
              <Text style={last ? ui.label : ui.detail}>{last?.value ?? '—'} {unit(metric)}</Text>
              <ChevronRight size={16} color={color.dim} />
            </Pressable>
          );
        })}
      </View>
    </Page>
  );
}

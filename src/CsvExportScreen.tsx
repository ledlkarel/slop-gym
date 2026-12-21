import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Share, Text, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { useSQLiteContext } from 'expo-sqlite';
import { Download, Share2 } from 'lucide-react-native';
import { exportCsv, type ExportKind } from './csvExport';
import { color, Header, Page, pressed, ui } from './ui';

const options = [
  { kind: 'workouts', title: 'Workouts', detail: 'One row per completed set in saved workouts.' },
  { kind: 'measurements', title: 'Measurements', detail: 'Body weight in kg and circumferences in cm.' },
  { kind: 'plans', title: 'Plans', detail: 'Exercises in order, with planned set counts.' },
  { kind: 'exercises', title: 'Exercises', detail: 'All exercises, muscle groups, notes and rest timers.' },
] as const;

async function shareCsv(name: string, csv: string) {
  if (Platform.OS === 'web') {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    return;
  }

  const file = new File(Paths.cache, name);
  try {
    await file.write(csv);
    await Share.share({ url: file.uri });
  } finally {
    if (file.exists) file.delete();
  }
}

export default function CsvExportScreen({ back }: { back: () => void }) {
  const db = useSQLiteContext();
  const [busy, setBusy] = useState<ExportKind>();
  const [error, setError] = useState('');
  const Icon = Platform.OS === 'web' ? Download : Share2;

  async function send(kind: ExportKind) {
    setBusy(kind);
    setError('');
    try {
      const csv = exportCsv(db, kind);
      if (!csv) return setError(`No saved ${kind} to export yet.`);
      const date = new Date().toISOString().slice(0, 10);
      await shareCsv(`slop-gym-${kind}-${date}.csv`, csv);
    } catch {
      setError('Could not export the CSV. Please try again.');
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <Page>
      <Header title="Export CSV" back={back} />
      <Text style={ui.detail}>{Platform.OS === 'web' ? 'Choose a CSV to download.' :
        'Choose a CSV, then select Save to Files or share it with another app.'}</Text>
      <View style={{ gap: 10 }}>
        {options.map(({ kind, title, detail }) => (
          <Pressable key={kind} accessibilityRole="button" accessibilityLabel={`Export ${kind}`}
            disabled={!!busy} onPress={() => send(kind)} style={s => [ui.card, ui.row, pressed(s)]}>
            <View style={[ui.grow, { gap: 4 }]}>
              <Text style={ui.label}>{title}</Text>
              <Text style={ui.detail}>{detail}</Text>
            </View>
            {busy === kind ? <ActivityIndicator color={color.green} /> : <Icon size={20} color={color.green} />}
          </Pressable>
        ))}
      </View>
      {error ? <Text accessibilityRole="alert" style={ui.label}>{error}</Text> : null}
      <Text style={ui.detail}>Dates and times are in UTC. Workouts in progress are excluded.</Text>
    </Page>
  );
}

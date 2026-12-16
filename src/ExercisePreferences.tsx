import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ChevronDown, ChevronUp, NotebookPen, Timer } from 'lucide-react-native';
import { exerciseSettings, saveExerciseSettings, settings } from './database';
import { clock } from './model';
import { Chip, color, ui } from './ui';

export default function ExercisePreferences({ name }: { name: string }) {
  const db = useSQLiteContext();
  const [value, setValue] = useState(() => exerciseSettings(db, name));
  const [defaultRest] = useState(() => settings(db).rest);
  const [expanded, setExpanded] = useState(false);
  const rest = value.rest ?? defaultRest;
  const Chevron = expanded ? ChevronUp : ChevronDown;

  function save(patch: Partial<typeof value>) {
    const next = { ...value, ...patch };
    saveExerciseSettings(db, name, next);
    setValue(next);
  }

  return (
    <View style={{ gap: 10 }}>
      <Pressable onPress={() => setExpanded(!expanded)} accessibilityRole="button"
        accessibilityLabel={`Rest and note for ${name}`} accessibilityState={{ expanded }}
        style={[ui.row, { minHeight: 34 }]}>
        <Timer size={16} color={color.green} />
        <Text style={[ui.detail, ui.grow, { color: color.green }]}>Rest {rest ? clock(rest) : 'off'}</Text>
        <NotebookPen size={15} color={color.muted} />
        <Text style={ui.detail}>{expanded ? 'Done' : value.note ? 'Edit note' : 'Add note'}</Text>
        <Chevron size={16} color={color.muted} />
      </Pressable>
      {expanded ? (
        <>
          <View style={[ui.row, { flexWrap: 'wrap', gap: 6 }]}>
            {[null, 0, 60, 90, 120, 180].map(n => (
              <Chip key={String(n)} selected={value.rest === n} onPress={() => save({ rest: n })}
                label={n === null ? `Default (${defaultRest}s)` : n ? `${n}s` : 'Off'} />
            ))}
          </View>
          <View style={ui.between}>
            <Text style={ui.detail}>Rest in seconds (0–3600)</Text>
            <TextInput style={[ui.input, { width: 90, textAlign: 'center' }]} selectTextOnFocus
              accessibilityLabel="Rest in seconds" inputMode="numeric" keyboardAppearance="dark"
              placeholder={String(defaultRest)} placeholderTextColor={color.dim} value={value.rest?.toString() ?? ''}
              onChangeText={text => {
                if (/^\d{0,4}$/.test(text) && Number(text) <= 3600) save({ rest: text ? Number(text) : null });
              }} />
          </View>
          <TextInput style={ui.input} multiline keyboardAppearance="dark" accessibilityLabel="Exercise note"
            placeholder="Note for future workouts" placeholderTextColor={color.dim}
            value={value.note} onChangeText={note => save({ note })} />
        </>
      ) : !!value.note && <Text style={[ui.detail, { color: color.ink }]}>{value.note}</Text>}
    </View>
  );
}

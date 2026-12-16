import type { ReactNode } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, Trophy, type LucideIcon } from 'lucide-react-native';
import type { RecordMetric } from './model';

export const color = {
  bg: '#161719', panel: '#202224', input: '#292b2e', line: '#333639',
  ink: '#e8eae9', muted: '#a4aaa8', dim: '#858c8a', active: '#263f35', green: '#7bd6a4',
};
export const mono = Platform.OS === 'web' ? 'Menlo, Consolas, monospace' : 'Menlo';

export const ui = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  grow: { flex: 1 },
  page: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32, gap: 18 },
  title: { color: color.ink, fontSize: 32, letterSpacing: -1, fontWeight: '700' },
  heading: { color: color.ink, fontSize: 20, letterSpacing: -0.5, fontWeight: '600' },
  label: { color: color.ink, fontSize: 16, lineHeight: 22, fontWeight: '500', letterSpacing: -0.2 },
  detail: { color: color.muted, fontSize: 13, lineHeight: 19, fontVariant: ['tabular-nums'] },
  link: { color: color.green, fontSize: 15, fontWeight: '600' },
  section: { color: color.ink, fontSize: 19, fontWeight: '600', letterSpacing: -0.4 },
  card: { backgroundColor: color.panel, borderRadius: 15, padding: 14, gap: 12, borderWidth: 1, borderColor: color.line },
  item: { borderBottomWidth: 1, borderColor: color.line, minHeight: 58, paddingVertical: 13 },
  input: {
    backgroundColor: color.input, color: color.ink, padding: 13, borderRadius: 10,
    fontSize: 16, borderColor: color.line, borderWidth: 1, minWidth: 0,
  },
  button: {
    minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: color.line,
    backgroundColor: color.panel, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
});

export const pressed = ({ pressed }: { pressed: boolean }) => ({ opacity: pressed ? 0.55 : 1 });

export function Page({ children }: { children: ReactNode }) {
  return (
    <ScrollView contentContainerStyle={ui.page} automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false} keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

type Action = { label: string; onPress: () => void };
export function Button({ label, onPress, icon: Icon, kind = 'primary' }: Action & {
  icon?: LucideIcon; kind?: 'primary' | 'light' | 'danger';
}) {
  const tint = kind === 'danger' ? color.muted : kind === 'primary' ? '#11291e' : color.ink;
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={state => [ui.button, kind === 'primary' && { backgroundColor: color.green, borderColor: color.green }, pressed(state)]}>
      {Icon && <Icon size={19} color={tint} />}
      <Text style={[ui.link, { color: tint, fontSize: 16 }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon: Icon, label, onPress }: Action & { icon: LucideIcon }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      hitSlop={5} style={state => [{ padding: 7 }, pressed(state)]}>
      <Icon color={color.muted} size={20} strokeWidth={1.7} />
    </Pressable>
  );
}

export function Header({ title, back, children }: { title: string; back?: () => void; children?: ReactNode }) {
  return (
    <View style={[ui.row, { minHeight: 46 }]}>
      {back && <IconButton label="Back" icon={ArrowLeft} onPress={back} />}
      <Text accessibilityRole="header" style={[back ? ui.heading : ui.title, ui.grow]}>{title}</Text>
      {children}
    </View>
  );
}

export function Section({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={[ui.between, { marginTop: 6, minHeight: 28 }]}>
      <Text style={ui.section}>{title}</Text>
      {children}
    </View>
  );
}

export function Chip({ label, selected, onPress }: Action & { selected: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}
      style={[ui.button, { minHeight: 38, paddingVertical: 7 }, selected && { backgroundColor: color.active }]}>
      <Text style={[ui.detail, selected && { color: color.green, fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
}

const recordLabels = { maxWeight: 'Weight', reps: 'Reps', volume: 'Volume' };

export function Records({ records }: { records: RecordMetric[] }) {
  if (!records.length) return null;
  return (
    <View style={[ui.row, { gap: 6 }]}>
      <Trophy size={16} color={color.green} />
      <Text style={[ui.detail, { color: color.green, fontWeight: '600' }]}>
        New PR · {records.map(key => recordLabels[key]).join(' · ')}
      </Text>
    </View>
  );
}

export function notify(message: string) {
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert(message);
}

export function confirmAction(question: string, label: string, action: () => void, danger = false, message?: string) {
  if (Platform.OS === 'web') {
    if (window.confirm(message ? `${question}\n\n${message}` : question)) action();
    return;
  }
  Alert.alert(question, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: label, onPress: action, style: danger ? 'destructive' : 'default' },
  ], { userInterfaceStyle: 'dark' });
}

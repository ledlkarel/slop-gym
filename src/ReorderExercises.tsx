import { useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowUpDown, ChevronDown, ChevronUp, GripVertical } from 'lucide-react-native';
import { setCount, type Movement, type PlanItem } from './model';
import { Button, color, pressed, ui } from './ui';

type Props<T> = { items: T[]; apply: (items: T[]) => void };
const rowHeight = 82;

export default function ReorderExercises<T extends PlanItem | Movement>({ items, apply, compact }: Props<T> & {
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (items.length < 2) return null;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Reorder exercises"
        onPress={() => { Keyboard.dismiss(); setOpen(true); }} style={s => [ui.row, styles.trigger, pressed(s)]}>
        <ArrowUpDown size={compact ? 21 : 17} color={color.green} />
        {!compact && <Text style={ui.link}>Reorder</Text>}
      </Pressable>
      {open && <Modal animationType="slide" onRequestClose={() => setOpen(false)}>
        <OrderEditor items={items} cancel={() => setOpen(false)}
          apply={order => { apply(order); setOpen(false); }} />
      </Modal>}
    </>
  );
}

function OrderEditor<T extends PlanItem | Movement>({ items, apply, cancel }: Props<T> & { cancel: () => void }) {
  const [order, setOrder] = useState(items);
  const [from, setFrom] = useState(-1);
  const [target, setTarget] = useState(-1);
  const [translation] = useState(() => new Animated.Value(0));
  const list = useRef<ScrollViewInstance>(null);
  const viewport = useRef(0);
  const offset = useRef(0);
  const drag = useRef<{ index: number; startY: number; top: number; to: number } | null>(null);
  const frame = useRef<number | null>(null);
  const last = items.length - 1;

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  function move(index: number, to: number) {
    if (index === to || to < 0 || to > last) return;
    const next = order.slice();
    next.splice(to, 0, ...next.splice(index, 1));
    setOrder(next);
  }

  function start(index: number, y: number) {
    const top = index * rowHeight - offset.current;
    drag.current = { index, startY: y, top, to: index };
    translation.setValue(0);
    setFrom(index);
    setTarget(index);
  }

  function track(y: number) {
    const active = drag.current;
    if (!active) return;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    // Keep the handle under the finger while scrolling past the visible rows.
    const top = active.top + y - active.startY;
    const height = viewport.current;
    const limit = Math.max(0, items.length * rowHeight - height);
    const step = top < 0 ? -6 : top + rowHeight > height ? 6 : 0;
    const scroll = Math.max(0, Math.min(limit, offset.current + step));
    if (scroll !== offset.current) {
      offset.current = scroll;
      list.current?.scrollTo({ y: scroll, animated: false });
      frame.current = requestAnimationFrame(() => track(y));
    }
    const position = Math.max(0, Math.min(last * rowHeight, top + scroll));
    translation.setValue(position - active.index * rowHeight);
    active.to = Math.round(position / rowHeight);
    setTarget(active.to);
  }

  function end(drop: boolean) {
    const active = drag.current;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    drag.current = null;
    setFrom(-1);
    if (active && drop) move(active.index, active.to);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={[ui.between, styles.header]}>
        <Text style={[ui.heading, ui.grow]} accessibilityRole="header">Reorder exercises</Text>
        <Pressable accessibilityRole="button" onPress={cancel} hitSlop={10}>
          <Text style={ui.link}>Cancel</Text>
        </Pressable>
      </View>
      <Text style={[ui.detail, styles.hint]}>Drag a handle or tap the arrows to move an exercise.</Text>
      <ScrollView ref={list} style={ui.grow} scrollEnabled={from < 0} bounces={false}
        onLayout={e => { viewport.current = e.nativeEvent.layout.height; }}
        scrollEventThrottle={16} onScroll={e => { if (!drag.current) offset.current = e.nativeEvent.contentOffset.y; }}>
        {order.map((item, index) => {
          const held = from === index;
          let shift = 0;
          if (from >= 0 && index > from && index <= target) shift = -rowHeight;
          if (from >= 0 && index < from && index >= target) shift = rowHeight;
          return (
            <Animated.View key={item.name} style={[styles.slot, {
              zIndex: held ? 1 : 0, transform: [{ translateY: held ? translation : shift }],
            }]}>
              <View style={[ui.row, styles.row, held && styles.held]}>
                <View style={styles.handle} accessibilityLabel={`Drag ${item.name}`}
                  onStartShouldSetResponder={() => !drag.current}
                  onResponderGrant={e => start(index, e.nativeEvent.pageY)}
                  onResponderMove={e => track(e.nativeEvent.pageY)}
                  onResponderTerminationRequest={() => false}
                  onResponderTerminate={() => end(false)} onResponderRelease={() => end(true)}>
                  <GripVertical size={23} color={held ? color.green : color.muted} />
                </View>
                <View style={ui.grow} pointerEvents="none">
                  <Text style={ui.label} numberOfLines={2}>{item.name}</Text>
                  <Text style={ui.detail}>{setCount('count' in item ? item.count : item.sets.length)}</Text>
                </View>
                {([ChevronUp, ChevronDown] as const).map((Icon, i) => {
                  const to = index + (i ? 1 : -1);
                  const disabled = to < 0 || to > last;
                  return (
                    <Pressable key={i} accessibilityRole="button" disabled={disabled || from >= 0}
                      accessibilityLabel={`Move ${item.name} ${i ? 'down' : 'up'}`} onPress={() => move(index, to)}
                      style={s => [styles.arrow, pressed(s)]}>
                      <Icon size={21} color={disabled ? color.line : color.ink} />
                    </Pressable>
                  );
                })}
              </View>
            </Animated.View>
          );
        })}
      </ScrollView>
      <View style={styles.footer}>
        <Button label="Done" onPress={() => apply(order)} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  trigger: { minWidth: 42, minHeight: 44, justifyContent: 'center', gap: 6 },
  screen: { flex: 1, backgroundColor: color.bg, width: '100%', maxWidth: 520, alignSelf: 'center' },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  hint: { marginHorizontal: 20, marginBottom: 14 },
  slot: { height: rowHeight, paddingVertical: 4, paddingHorizontal: 16 },
  row: { flex: 1, gap: 0, paddingRight: 4, backgroundColor: color.panel, borderRadius: 14, borderWidth: 1, borderColor: color.line },
  held: { borderColor: color.green, backgroundColor: color.active },
  handle: {
    width: 48, height: '100%', alignItems: 'center', justifyContent: 'center',
    ...Platform.select({ web: { touchAction: 'none' } }),
  },
  arrow: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 20, paddingVertical: 14 },
});

import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as AxisLabel } from 'react-native-svg';
import { date, time } from './model';
import { Chip, color, mono, ui } from './ui';

export function Range({ days, change }: { days: number; change: (days: number) => void }) {
  return (
    <View style={ui.row}>
      {[30, 90, 0].map(n => (
        <Chip key={n} label={n ? `${n} days` : 'All time'} selected={days === n} onPress={() => change(n)} />
      ))}
    </View>
  );
}

type Props = {
  title: string;
  points: { start: number; value: number }[];
  unit: string;
  showBest?: boolean;
};

// Each observation has its own x position, even for multiple workouts on the same day.
export default function Chart({ points, title, unit, showBest }: Props) {
  const values = points.map(p => p.value);
  const high = Math.max(...values);
  const low = Math.min(...values);
  const last = points.length - 1;
  const change = values[last] - values[0];
  const format = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 3 });
  const label = (n: number) => date(points[n].start);
  const sameDay = last > 0 && label(0) === label(last);
  const ticks = low === high ? [{ value: low, y: 50 }] : [{ value: high, y: 12 }, { value: low, y: 88 }];
  const coords = values.map((value, i) => ({
    x: last ? 8 + (284 * i) / last : 150,
    y: high === low ? 50 : 88 - 76 * (value - low) / (high - low),
  }));
  const line = 'M' + coords.map(({ x, y }) => `${x},${y}`).join(' L');
  return (
    <View style={ui.card}>
      <View style={ui.between}>
        <Text style={ui.label}>{title}</Text>
        {showBest && <Text style={ui.detail}>Best {format(high)} {unit}</Text>}
      </View>
      <View style={[ui.between, { flexWrap: 'wrap' }]}>
        <Text style={ui.heading}>{format(values[last])} {unit}</Text>
        {last > 0 && <Text style={ui.detail}>Change {change > 0 ? '+' : ''}{format(change)} {unit}</Text>}
      </View>
      <Svg width="100%" height={102} viewBox="-68 0 368 102" preserveAspectRatio="none">
        {ticks.map(({ value, y }) => (
          <AxisLabel key={y} x={-8} y={y + 4} fontFamily={mono} fontSize={12} textAnchor="end" fill={color.muted}>
            {format(value)}
          </AxisLabel>
        ))}
        {[12, 50, 88].map(y =>
          <Line key={y} x1="0" y1={y} x2="300" y2={y} stroke={color.active} strokeDasharray="3,4" />
        )}
        {last > 0 && <Path d={line} fill="none" stroke={color.green} strokeWidth={2} strokeLinejoin="round" />}
        {coords.map(({ x, y }, i) => (last < 25 || i === last) &&
          <Circle key={i} cx={x} cy={y} r={4} fill={color.green} stroke={color.panel} strokeWidth={1} />
        )}
      </Svg>
      <View style={ui.between}>
        <Text style={ui.detail}>{label(0)}{sameDay && ` ${time(points[0].start)}`}</Text>
        <Text style={ui.detail}>{last === 0 ? 'First entry' : sameDay ? time(points[last].start) : label(last)}</Text>
      </View>
    </View>
  );
}

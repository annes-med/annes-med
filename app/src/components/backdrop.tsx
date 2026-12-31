import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { usePalette } from './surface';

/** Coloured lights behind the glass: where each one sits, how far it reaches, and how strong it is. */
const LIGHTS = [
  { id: 'amber', cx: '96%', cy: '20%', r: '46%', color: '#7A4A1C', o: 0.75 },
  { id: 'violet', cx: '2%', cy: '40%', r: '52%', color: '#5A2FC0', o: 0.8 },
  { id: 'blue', cx: '100%', cy: '68%', r: '52%', color: '#1F48C8', o: 0.8 },
  { id: 'green', cx: '0%', cy: '96%', r: '44%', color: '#0F7A5A', o: 0.8 },
];

export function Backdrop() {
  const p = usePalette();
  if (p.flat && !p.glow) return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: p.ground }]} />;
  const lights = p.glow ? [{ id: `glow-${p.glow.slice(1)}`, cx: '50%', cy: '14%', r: '62%', color: p.glow, o: 0.75 }] : LIGHTS;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: p.ground }]}>
      <Svg width="100%" height="100%">
        <Defs>
          {lights.map((l) => (
            <RadialGradient key={l.id} id={l.id} cx={l.cx} cy={l.cy} r={l.r}>
              <Stop offset="0" stopColor={l.color} stopOpacity={l.o} />
              <Stop offset="1" stopColor={l.color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {lights.map((l) => (
          <Rect key={l.id} width="100%" height="100%" fill={`url(#${l.id})`} />
        ))}
      </Svg>
    </View>
  );
}

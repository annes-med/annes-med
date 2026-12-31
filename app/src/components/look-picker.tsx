import { createContext, useContext } from 'react';
import { StyleSheet, View } from 'react-native';

import { LOOKS, type Look } from '../theme';
import { surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

export const LookContext = createContext<{ look: Look; setLook: (look: Look) => void }>({ look: 'glass', setLook: () => {} });

/** Each look shown as its colours, the ground first. */
export function LookPicker() {
  const p = usePalette();
  const { look, setLook } = useContext(LookContext);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="الستايل" style={styles.row}>
      {(Object.keys(LOOKS) as Look[]).map((id) => {
        const on = id === look;
        return (
          <Tap key={id} haptic accessibilityRole="radio" aria-checked={on} accessibilityLabel={LOOKS[id].name} style={[surfaceStyle(p, on ? 'raisedSmall' : 'well', 18), styles.look]} onPress={() => setLook(id)}>
            <View style={[styles.colours, { borderColor: on ? p.ink : 'transparent' }]}>
              {LOOKS[id].colours.map((c, i, all) => (
                <View key={c} style={{ flex: (all.length > 3 ? [4, 2, 2, 2] : [6, 3, 1.4])[i], backgroundColor: c }} />
              ))}
            </View>
            <Txt size={11} weight={on ? 'medium' : 'regular'} tint={on ? p.ink : p.soft} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {LOOKS[id].name}
            </Txt>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  look: { flexGrow: 1, flexBasis: '17%', alignItems: 'center', gap: 5, paddingVertical: 6, paddingHorizontal: 5 },
  colours: { flexDirection: 'row', alignSelf: 'stretch', height: 22, borderRadius: 11, borderWidth: 2, overflow: 'hidden' },
});

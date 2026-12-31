import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { homeWidget, type WidgetKind } from '../../modules/home-widget';
import type { WidgetData } from '../store/widget-plan';
import { isWeb } from '../theme';
import { Plus } from './icons';
import { surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

const LINES = 5;
const KINDS: { kind: WidgetKind; name: string }[] = [
  { kind: 'apps', name: 'لوحة التطبيقات' },
  { kind: 'today', name: 'مهام اليوم' },
];
const whatIsPlaced = () => KINDS.map(({ kind }) => kind).filter((kind) => homeWidget?.placed(kind));

/** On the phone: puts the widgets on the home screen. In the browser: a picture of how it will look. */
export function WidgetCard({ data, today }: { data: WidgetData; today: string }) {
  const p = usePalette();
  const [placed, setPlaced] = useState(whatIsPlaced);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const sub = AppState.addEventListener('change', () => setPlaced(whatIsPlaced()));
    return () => sub.remove();
  }, []);

  if (!isWeb) {
    if (!homeWidget) return null;
    return KINDS.filter(({ kind }) => !placed.includes(kind)).map(({ kind, name }) => (
      <Tap key={kind} haptic style={[surfaceStyle(p, 'raised', 30), styles.button]} onPress={() => setFailed(!homeWidget!.pin(kind))}>
        <Plus size={20} color={p.accent} />
        <Txt size={15} style={{ flex: 1 }}>
          {failed ? 'طول الضغط على شاشة الهاتف، ادخل لـ «الأدوات» واختار يومي' : `حط ${name} في شاشة الهاتف`}
        </Txt>
      </Tap>
    ));
  }

  const day = data.days[today];
  if (!day) return null;
  const shown = day.tasks.length > LINES ? day.tasks.slice(0, LINES - 1) : day.tasks;
  const next = data.prayers.find((t) => t.at > Date.now());
  return (
    <View style={{ gap: 10 }}>
      <Txt size={14} tint={p.soft} style={{ paddingHorizontal: 12 }}>
        هكذا يبان الودجت في شاشة الهاتف:
      </Txt>
      <View style={[styles.widget, { ...({ backgroundImage: 'linear-gradient(135deg, #7A5443, #2B211C 50%, #8E3A1D)' } as object) }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt weight="bold" tint="#FFFFFF">{day.date}</Txt>
          <Txt size={15} weight="bold" tint="#FFFFFF">
            {day.beast}
          </Txt>
        </View>
        {next && (
          <Txt size={13} tint="#FFFFFF">
            {next.text}
          </Txt>
        )}
        {(shown.length ? shown : [day.empty]).map((line, i) => (
          <Txt key={i} size={15} tint="#FFFFFF" numberOfLines={1}>
            {line}
          </Txt>
        ))}
        {day.tasks.length > shown.length && <Txt size={15} tint="#FFFFFF">{`و ${day.tasks.length - shown.length} أخرى`}</Txt>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 20 },
  widget: { borderRadius: 26, borderWidth: 1.5, borderColor: 'rgba(255,230,214,0.35)', paddingHorizontal: 18, paddingVertical: 14, gap: 4 },
});
